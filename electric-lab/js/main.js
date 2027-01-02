/* 화면과 조작. 계산은 engine.js, 단계 내용은 levels.js 에 있다. */
(function () {
  'use strict';
  const E = window.Engine, { LEVELS, LAB_PARTS } = window.GameData, Art = window.Art, Snd = window.Sound;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
  const cap = (w) => (w >= 1000 ? fmt(w / 1000) + 'kW' : fmt(w) + 'W');
  const SAVE_KEY = 'electric-lab-v1', LAB_MAX = 16;
  const CARD_W = 104;
  let CARD_H = 118; // 좁은 화면에서는 단자가 위아래에 붙으므로 카드를 더 길게 쓴다

  // ---------- 저장 ----------
  const store = { stars: {}, sound: true, lab: null };
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    LEVELS.forEach((l) => { const s = raw.stars && raw.stars[l.id]; if (s >= 1 && s <= 3) store.stars[l.id] = s; });
    store.sound = raw.sound !== false;
    store.lab = raw.lab || null;
  } catch (e) { /* 저장을 못 쓰는 브라우저에서도 게임은 된다 */ }
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (e) { /* 무시 */ } };
  const unlocked = (id) => id === 1 || !!store.stars[id - 1];

  // ---------- 지금 판 ----------
  let G = null;      // { lab, L, nodes, edges, solved, mistakes, fails, res, hint, sel }
  let gauge = 'thin', portrait = false, seq = 1, drag = null, winTimer = 0;
  const nodeOf = (id) => G.nodes.find((n) => n.id === id);
  const nameOf = (id) => nodeOf(id).name;
  // 받침에 맞춰 조사를 고른다 (숫자·영문으로 끝나면 받침 없음으로 본다)
  const josa = (w, a, b) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return w + (k >= 0 && k < 11172 && k % 28 ? a : b); };

  // ---------- 첫 화면 ----------
  const star = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4 6 20.8l1.4-6.7-5-4.6 6.7-.8z" fill="${on ? '#ffd028' : '#fff'}" stroke="${on ? '#17332d' : '#8ba39b'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const stars = (n) => `<span class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map((i) => star(i <= n)).join('')}</span>`;
  function showHome() {
    clearTimeout(winTimer); G = null; drag = null;
    $('home').hidden = false; $('game').hidden = true; $('btn-home').hidden = true;
    $('top-title').textContent = '1탄 전기';
    $('level-list').innerHTML = LEVELS.map((l) => {
      const s = store.stars[l.id] || 0, open = unlocked(l.id);
      return `<li class="${s ? 'lit' : ''}"><button class="lv" data-lv="${l.id}" ${open ? '' : 'disabled'}><span class="num">${l.id}</span><b>${l.name}</b>${s ? stars(s) : `<small>${open ? '도전하기' : '잠김'}</small>`}</button></li>`;
    }).join('');
    const next = LEVELS.find((l) => !store.stars[l.id]);
    $('btn-continue').textContent = !Object.keys(store.stars).length ? '시작하기' : next ? `Lv.${next.id} 이어서 하기` : '별 더 모으기';
    $('btn-continue').dataset.lv = next ? next.id : (LEVELS.find((l) => store.stars[l.id] < 3) || LEVELS[0]).id;
    window.scrollTo(0, 0);
  }

  const copyNode = (n) => Object.assign({}, n, { pick: n.options ? n.options.find((o) => o.key === (n.pick && n.pick.key || n.pick)) || null : undefined });
  function openBoard() {
    $('home').hidden = true; $('game').hidden = false; $('btn-home').hidden = false;
    $('lab-parts').hidden = !G.lab;
    $('btn-hint').hidden = G.lab;
    $('btn-clear').textContent = G.lab ? '모두 치우기' : '처음부터';
    gauge = 'thin'; renderGauges(); renderNotes(); layout(true); window.scrollTo(0, 0);
  }
  function startLevel(id) {
    clearTimeout(winTimer);
    const L = LEVELS.find((l) => l.id === id);
    G = { lab: false, L, nodes: L.nodes.map(copyNode), edges: L.edges.map(([from, to, g]) => ({ id: 'w' + seq++, from, to, gauge: g })), solved: L.notes.map(() => false), wrong: {}, mistakes: 0, fails: 0, res: null, hint: null, sel: null };
    $('top-title').textContent = `Lv.${L.id}`;
    $('lv-name').textContent = L.name; $('lv-story').textContent = L.story;
    openBoard();
    say(L.edges.length ? '전원을 먼저 켜 보세요.' : '노란 단자를 누른 채 파란 단자까지 끌면 전선이 이어져요.');
  }
  function startLab() {
    clearTimeout(winTimer);
    G = { lab: true, L: { rows: 5, cols: 5 }, nodes: [], edges: [], res: null, hint: null, sel: null };
    const s = store.lab;
    if (s && Array.isArray(s.nodes) && Array.isArray(s.edges)) {
      s.nodes.slice(0, LAB_MAX).forEach((n) => {
        const part = LAB_PARTS.find((p) => p.key === n.part);
        if (!part || !isFinite(n.c) || !isFinite(n.r)) return;
        G.nodes.push(copyNode(Object.assign({}, part.node, { id: String(n.id), part: n.part, c: clamp(+n.c, 0, 4), r: clamp(+n.r, 0, 4), pick: n.pick })));
      });
      s.edges.forEach((e) => { if (E.GAUGES[e.gauge] && E.canConnect(G.nodes, G.edges, e.from, e.to) && !G.edges.some((x) => x.to === e.to)) G.edges.push({ id: 'w' + seq++, from: e.from, to: e.to, gauge: e.gauge }); });
    }
    $('top-title').textContent = '자유 실험실';
    $('lv-name').textContent = '자유 실험실'; $('lv-story').textContent = '부품을 눌러 설계판에 놓고, 끌어서 옮기고, 전선으로 이어 보세요.';
    $('lab-parts').innerHTML = LAB_PARTS.map((p) => `<button data-part="${p.key}"><svg viewBox="-36 -28 72 54" aria-hidden="true">${Art(p.node.art)}</svg>${p.label}</button>`).join('');
    openBoard();
    say(G.nodes.length ? '지난번에 만든 회로예요.' : '위에서 전원과 기기를 골라 놓아 보세요.');
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function saveLab() {
    if (!G || !G.lab) return;
    store.lab = { nodes: G.nodes.map((n) => ({ id: n.id, part: n.part, c: n.c, r: n.r, pick: n.pick ? n.pick.key : null })), edges: G.edges.map(({ from, to, gauge: g }) => ({ from, to, gauge: g })) };
    save();
  }

  function say(text, kind) { const m = $('msg'); m.textContent = text; m.className = 'msg' + (kind ? ' ' + kind : ''); }

  // ---------- 배치: 넓은 화면은 왼→오른쪽, 좁은 화면은 위→아래 ----------
  let VB = { w: 1000, h: 400 };
  function layout(force) {
    const was = portrait; portrait = $('board').parentElement.clientWidth < 620;
    if (!force && was === portrait) return;
    const { rows, cols } = G.L;
    CARD_H = portrait ? 144 : 118;
    VB = portrait ? { w: Math.max(350, rows * 112 + 8), h: 176 + (cols - 1) * 196 } : { w: 1000, h: Math.max(330, rows * 130) };
    $('board').setAttribute('viewBox', `0 0 ${VB.w} ${VB.h}`);
    render();
  }
  function pos(n) {
    const a = n.c / Math.max(1, G.L.cols - 1), b = (n.r + 0.5) / G.L.rows;
    return portrait ? { x: b * VB.w, y: 88 + a * (VB.h - 176) } : { x: 86 + a * 828, y: b * VB.h };
  }
  function unpos(x, y) {
    const a = portrait ? (y - 88) / (VB.h - 176) : (x - 86) / 828, b = portrait ? x / VB.w : y / VB.h;
    return { c: clamp(a, 0, 1) * (G.L.cols - 1), r: clamp(b * G.L.rows - 0.5, 0, G.L.rows - 1) };
  }
  function term(n, side) {
    const p = pos(n), s = side === 'out' ? 1 : -1;
    return portrait ? { x: p.x, y: p.y + s * CARD_H / 2 } : { x: p.x + s * CARD_W / 2, y: p.y };
  }
  function curve(a, b) {
    const k = Math.max(28, Math.abs(portrait ? b.y - a.y : b.x - a.x) / 2);
    const c1 = portrait ? { x: a.x, y: a.y + k } : { x: a.x + k, y: a.y }, c2 = portrait ? { x: b.x, y: b.y - k } : { x: b.x - k, y: b.y };
    const t = 0.62, u = 1 - t, at = (q) => u * u * u * a[q] + 3 * u * u * t * c1[q] + 3 * u * t * t * c2[q] + t * t * t * b[q];
    return { d: `M${a.x} ${a.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`, x: at('x'), y: at('y') };
  }

  // ---------- 그리기 ----------
  const SPEC = {
    source: (n) => [fmt(n.v) + 'V', '나가는 전기'],
    transformer: (n) => (n.pick ? [`${fmt(n.pick.vin)}→${fmt(n.pick.vout)}V`, cap(n.pick.cap) + '까지'] : ['눌러서', '고르기']),
    panel: (n) => (n.pick ? ['차단기', n.pick.amps + 'A'] : ['차단기', '고르기']),
    load: (n) => [fmt(n.v) + 'V', fmt(n.w) + 'W']
  };
  const notesDone = () => G.lab || G.solved.every(Boolean);
  function render() {
    if (!G) return;
    const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fid : null;
    const R = G.res, bad = new Set(), h = G.hint || {};
    if (R) R.faults.forEach((f) => f.id && bad.add(f.id));
    const wires = G.edges.map((e) => {
      const q = curve(term(nodeOf(e.from), 'out'), term(nodeOf(e.to), 'in')), er = R && R.edge[e.id];
      const label = er && er.v > 0 && notesDone() ? fmt(er.amps) + 'A' : E.GAUGES[e.gauge].amps + 'A선', w = label.length * 10 + 14;
      const cls = `wire g-${e.gauge}${er && er.live && er.w > 0 ? ' live' : ''}${er && er.burnt ? ' burnt' : ''}${h.edge === e.id ? ' hint' : ''}`;
      return `<g class="${cls}" data-wire="${e.id}" data-fid="${e.id}" tabindex="0" role="button" aria-label="${nameOf(e.from)}에서 ${nameOf(e.to)}까지 ${E.GAUGES[e.gauge].name}"><path class="hitline" d="${q.d}"/><path class="edge" d="${q.d}"/><path class="core" d="${q.d}"/><path class="flow" d="${q.d}"/><g class="chip"><rect x="${q.x - w / 2}" y="${q.y - 12}" width="${w}" height="24" rx="7"/><text x="${q.x}" y="${q.y + 5}">${label}</text></g></g>`;
    }).join('');
    const nodes = G.nodes.map((n) => {
      const p = pos(n), r = R && R.node[n.id], sp = SPEC[n.type](n), can = n.options || G.lab;
      const on = r && r.live && (n.type !== 'load' || r.state === 'on') && !['trip', 'over', 'vin', 'empty'].includes(r.state) && (n.type === 'source' || r.v > 0);
      const cls = `node${can ? ' can' : ''}${n.options && !n.pick ? ' pickable' : ''}${on ? ' live' : ''}${r && r.live && r.state === 'low' ? ' low' : ''}${bad.has(n.id) ? ' fault' : ''}${(h.nodes || []).includes(n.id) ? ' hint' : ''}`;
      return `<g class="${cls}" data-node="${n.id}" ${can ? `data-fid="${n.id}" tabindex="0" role="button"` : 'role="img"'} aria-label="${n.name} ${sp.join(' ')}" transform="translate(${p.x} ${p.y})"><rect class="card" x="${-CARD_W / 2}" y="${-CARD_H / 2}" width="${CARD_W}" height="${CARD_H}" rx="12"/><g class="art" transform="translate(0 -28) scale(.94)">${Art(n.art, r && r.state)}</g><text class="name" y="18">${n.name}</text><text class="spec" y="36" ${sp[0].length > 10 ? 'textLength="94" lengthAdjust="spacingAndGlyphs"' : ''}>${sp[0]}</text><text class="spec" y="51">${sp[1]}</text></g>`;
    }).join('');
    const terms = G.nodes.map((n) => ['in', 'out'].filter((s) => (s === 'in' ? E.hasIn(n) : E.hasOut(n))).map((s) => {
      const t = term(n, s), me = n.id + ':' + s, sel = G.sel === me;
      const target = G.sel && !sel && pair(G.sel, me);
      return `<g class="term ${s}${sel ? ' sel' : ''}${target ? ' target' : ''}" data-term="${me}" data-fid="${me}" tabindex="0" role="button" aria-label="${n.name} ${s === 'in' ? '들어오는' : '나가는'} 단자"><circle class="hit" cx="${t.x}" cy="${t.y}" r="25"/><circle class="dot" cx="${t.x}" cy="${t.y}" r="11"/></g>`;
    }).join('')).join('');
    $('board').classList.toggle('lab', G.lab);
    $('board').innerHTML = wires + nodes + terms + booms() + '<path class="ghost" d="" id="ghost"/>';
    if (keep) { const el = [...$('board').querySelectorAll('[data-fid]')].find((x) => x.dataset.fid === keep); if (el) el.focus({ preventScroll: true }); }
    const on = !!G.res; $('btn-power').textContent = on ? '전원 끄기' : '전원 켜기'; $('btn-power').classList.toggle('on', on);
    if (G.lab) renderMeter();
  }
  function booms() {
    if (!G.res) return '';
    const word = { trip: '딱!', wire: '치직!', over: '웅웅!', vin: '안 맞아!', high: '삐-!' };
    return G.res.faults.filter((f) => word[f.type]).map((f) => {
      let x, y;
      if (f.edge) { const e = G.edges.find((q) => q.id === f.edge), q = curve(term(nodeOf(e.from), 'out'), term(nodeOf(e.to), 'in')); x = q.x; y = q.y - 44; }
      else { const p = pos(nodeOf(f.id)); x = p.x; y = p.y - 56; }
      x = clamp(x, 56, VB.w - 56); y = clamp(y, 32, VB.h - 32);
      return `<g class="boom" transform="translate(${x} ${y})"><path d="M0-29 12-20 29-25 31-10 50-4 35 7 40 23 19 20 6 31-5 20-25 26-24 11-50 5-35-7-42-22-20-19Z"/><text y="7">${word[f.type]}</text></g>`;
    }).join('');
  }
  function renderGauges() {
    $('gauges').innerHTML = Object.values(E.GAUGES).map((g) => `<button class="gauge" role="radio" aria-checked="${g.key === gauge}" data-gauge="${g.key}"><i style="height:${{ thin: 5, mid: 9, thick: 14 }[g.key]}px;background:var(--${g.key})"></i>${g.name} ${g.amps}A</button>`).join('');
  }

  // ---------- 계산 노트 ----------
  function renderNotes() {
    if (G.lab) { renderMeter(); return; }
    $('notes').innerHTML = '<h3>계산 노트</h3>' + G.L.notes.map((n, i) => `<form data-i="${i}" novalidate><label for="a${i}">${n.q}</label><p class="how">${n.how}</p>${G.solved[i] ? `<p class="done">정답! ${fmt(n.a)}${n.unit}</p>` : `<div class="row"><input id="a${i}" inputmode="decimal" autocomplete="off" maxlength="9"><span>${n.unit}</span><button class="btn">확인</button></div>${G.wrong[i] ? `<p class="no">${G.wrong[i]}</p>` : ''}`}</form>`).join('');
  }
  function renderMeter() {
    const R = G.res; let w = 0;
    if (R) G.nodes.forEach((n) => { if (n.type === 'source') w += R.node[n.id].w; });
    $('notes').innerHTML = `<h3>계기판</h3><dl><dt>전체 전력</dt><dd>${R ? fmt(w) + 'W' : '꺼짐'}</dd><dt>켜진 기기</dt><dd>${R ? R.lit : 0} / ${G.nodes.filter((n) => n.type === 'load').length}</dd></dl><p class="how">전원을 켜면 전선마다 흐르는 전류(A)가 보여요.</p><p class="how">부품이나 전선을 누르면 바꾸거나 뺄 수 있어요.</p>`;
  }
  $('notes').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const i = +ev.target.dataset.i, n = G.L.notes[i], raw = $('a' + i).value.replace(/[,\s]/g, '').replace(/[^\d.]+$/, '');
    const v = raw === '' ? NaN : Number(raw);
    if (!isFinite(v)) { G.wrong[i] = '숫자를 적어 주세요.'; renderNotes(); $('a' + i).focus(); return; }
    if (Math.abs(v - n.a) < 0.05) {
      G.solved[i] = true; Snd.right(); renderNotes();
      const nx = $('notes').querySelector('input');
      if (nx) nx.focus({ preventScroll: true });
      if (G.res) render();
      if (!tryWin() && notesDone() && !G.res) say('계산을 다 했어요. 이제 회로를 완성하고 전원을 켜 보세요.', 'good');
    } else { G.mistakes++; G.wrong[i] = `${fmt(v)}${n.unit}은 아니에요. 식을 보고 다시 계산해 봐요.`; Snd.wrong(); renderNotes(); $('a' + i).focus(); }
  });

  // ---------- 회로 고치기 ----------
  function changed() { clearTimeout(winTimer); G.res = null; G.hint = null; G.sel = null; saveLab(); render(); }
  function pair(a, b) { // 두 단자를 (나가는, 들어오는) 순서로 맞춘다. 이을 수 없으면 null
    const cut = (s) => [s.slice(0, s.lastIndexOf(':')), s.slice(s.lastIndexOf(':') + 1)];
    const [ai, as] = cut(a), [bi, bs] = cut(b);
    if (as === bs) return null;
    const from = as === 'out' ? ai : bi, to = as === 'out' ? bi : ai;
    return E.canConnect(G.nodes, G.edges.filter((e) => e.to !== to), from, to) ? { from, to } : null;
  }
  function connect(a, b) {
    const q = pair(a, b);
    if (!q) { G.sel = null; Snd.wrong(); render(); say('노란 단자(나가는 곳)와 파란 단자(들어오는 곳)를 이어 주세요.'); return; }
    G.edges = G.edges.filter((e) => e.to !== q.to);
    G.edges.push({ id: 'w' + seq++, from: q.from, to: q.to, gauge });
    Snd.plug(); changed(); say(`${nameOf(q.from)}에서 ${nameOf(q.to)}까지 ${josa(E.GAUGES[gauge].name, '을', '를')} 이었어요.`);
  }
  function tapTerm(id) {
    if (G.sel === id) { G.sel = null; render(); return; }
    if (G.sel) { connect(G.sel, id); return; }
    G.sel = id; Snd.tap(); render(); say('이제 이을 단자를 누르세요. 흰 테두리가 생긴 곳에 이을 수 있어요.');
  }

  const dlg = $('dlg');
  function openDlg(html) { $('dlg-body').innerHTML = html; if (!dlg.open) dlg.showModal(); const m = dlg.querySelector('.go, [aria-pressed=true]'); if (m) m.focus({ focusVisible: false }); }
  const foot = (x) => `<div class="dlg-foot">${x || ''}<button class="btn" data-act="close">닫기</button></div>`;
  function openNode(id) {
    const n = nodeOf(id); Snd.tap();
    const del = G.lab ? `<button class="btn quiet danger" data-act="del-node" data-id="${n.id}">부품 빼기</button>` : '';
    if (!n.options) { openDlg(`<h2>${n.name}</h2><p>${SPEC[n.type](n).join(' · ')}</p>${foot(del)}`); return; }
    const isT = n.type === 'transformer';
    openDlg(`<h2>${n.name}</h2><p>${isT ? '들어오는 전압, 나가는 전압, 견디는 전력을 모두 확인하세요.' : '이 전류보다 많이 흐르면 차단기가 내려가요.'}</p><div class="opts">${n.options.map((o) => `<button data-act="pick" data-id="${n.id}" data-key="${o.key}" aria-pressed="${!!n.pick && n.pick.key === o.key}">${isT ? `${fmt(o.vin)}V → ${fmt(o.vout)}V<small>${cap(o.cap)}까지</small>` : `${o.amps}A 차단기<small>${o.amps}A까지</small>`}</button>`).join('')}</div>${foot(del)}`);
  }
  function openWire(id) {
    const e = G.edges.find((x) => x.id === id); Snd.tap();
    openDlg(`<h2>${nameOf(e.from)} → ${nameOf(e.to)}</h2><p>전선 굵기를 골라요. 굵을수록 많은 전류를 견뎌요.</p><div class="opts">${Object.values(E.GAUGES).map((g) => `<button data-act="wire" data-id="${id}" data-key="${g.key}" aria-pressed="${e.gauge === g.key}">${g.name}<small>${g.amps}A까지</small></button>`).join('')}</div>${foot(`<button class="btn quiet danger" data-act="del-wire" data-id="${id}">전선 빼기</button>`)}`);
  }
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) { dlg.close(); return; }
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const { act, id, key } = b.dataset; dlg.close();
    if (act === 'pick') { const n = nodeOf(id); n.pick = n.options.find((o) => o.key === key); Snd.plug(); changed(); say(`${josa(n.name, '을', '를')} 골랐어요: ${SPEC[n.type](n).join(' ')}`); }
    else if (act === 'wire') { G.edges.find((e) => e.id === id).gauge = key; Snd.plug(); changed(); say(`${josa(E.GAUGES[key].name, '으로', '로')} 바꿨어요.`); }
    else if (act === 'del-wire') { G.edges = G.edges.filter((e) => e.id !== id); Snd.cut(); changed(); say('전선을 뺐어요.'); }
    else if (act === 'del-node') { G.nodes = G.nodes.filter((n) => n.id !== id); G.edges = G.edges.filter((e) => e.from !== id && e.to !== id); Snd.cut(); changed(); say('부품을 뺐어요.'); }
    else if (act === 'next') startLevel(+key);
    else if (act === 'again') startLevel(G.L.id);
    else if (act === 'home') showHome();
    else if (act === 'reset') { store.stars = {}; store.lab = null; save(); showHome(); }
    else if (act === 'clear-lab') { G.nodes = []; G.edges = []; changed(); say('설계판을 비웠어요.'); }
  });

  // ---------- 손가락·마우스 ----------
  const board = $('board');
  function pt(ev) { const m = board.getScreenCTM(); return m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function nearTerm(p, from) { // 가까운 단자를 넉넉하게 찾아 준다. 카드 위에 놓아도 이어진다
    let best = null, bd = 1e9;
    G.nodes.forEach((n) => ['in', 'out'].forEach((s) => {
      const id = n.id + ':' + s; if (id === from || (s === 'in' ? !E.hasIn(n) : !E.hasOut(n)) || !pair(from, id)) return;
      const t = term(n, s), c = pos(n), over = Math.abs(p.x - c.x) < CARD_W / 2 && Math.abs(p.y - c.y) < CARD_H / 2;
      const d = over ? 0 : Math.hypot(p.x - t.x, p.y - t.y);
      if (d < 48 && d < bd) { bd = d; best = id; }
    }));
    return best;
  }
  board.addEventListener('pointerdown', (ev) => {
    if (!G || drag || ev.button > 0) return;
    const t = ev.target.closest('[data-term]'), n = ev.target.closest('[data-node]'), p = pt(ev);
    if (t) drag = { kind: 'term', id: t.dataset.term, x: p.x, y: p.y, moved: false, pid: ev.pointerId };
    else if (n && G.lab) { const nn = nodeOf(n.dataset.node), c = pos(nn); drag = { kind: 'node', id: nn.id, x: p.x, y: p.y, dx: c.x - p.x, dy: c.y - p.y, moved: false, pid: ev.pointerId }; }
    if (drag) board.setPointerCapture(ev.pointerId);
  });
  // 휴대폰에서 단자나 실험실 부품을 끌 때 화면이 같이 밀리지 않게 한다
  board.addEventListener('touchstart', (ev) => { if (ev.target.closest('[data-term]') || (G && G.lab && ev.target.closest('[data-node]'))) ev.preventDefault(); }, { passive: false });
  board.addEventListener('pointermove', (ev) => {
    if (!drag || drag.pid !== ev.pointerId) return;
    const p = pt(ev);
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 9) return;
    drag.moved = true;
    if (drag.kind === 'term') {
      const k = drag.id.lastIndexOf(':'), n = nodeOf(drag.id.slice(0, k)), side = drag.id.slice(k + 1), a = term(n, side), hit = nearTerm(p, drag.id);
      let b = p; if (hit) { const j = hit.lastIndexOf(':'); b = term(nodeOf(hit.slice(0, j)), hit.slice(j + 1)); }
      $('ghost').setAttribute('d', side === 'out' ? curve(a, b).d : curve(b, a).d);
    } else { Object.assign(nodeOf(drag.id), unpos(p.x + drag.dx, p.y + drag.dy)); render(); }
  });
  let eatUntil = 0; // 끌기가 끝난 직후 따라오는 click 은 무시
  board.addEventListener('pointerup', (ev) => {
    if (!drag || drag.pid !== ev.pointerId) return;
    const d = drag; drag = null; eatUntil = performance.now() + 80;
    if (d.kind === 'term') {
      if (!d.moved) { tapTerm(d.id); return; }
      const hit = nearTerm(pt(ev), d.id);
      if (hit) connect(d.id, hit); else { $('ghost').setAttribute('d', ''); say('단자 가까이에서 손을 떼면 이어져요.'); }
    } else if (d.moved) saveLab(); else openNode(d.id);
  });
  board.addEventListener('pointercancel', () => { if (drag) { drag = null; render(); } });
  board.addEventListener('click', (ev) => {
    if (performance.now() < eatUntil || !G) return;
    const w = ev.target.closest('[data-wire]'), n = ev.target.closest('[data-node]');
    if (w) openWire(w.dataset.wire);
    else if (n) { if (nodeOf(n.dataset.node).options) openNode(n.dataset.node); }
    else if (G.sel) { G.sel = null; render(); }
  });
  board.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const el = ev.target.closest('[data-fid]'); if (!el) return;
    ev.preventDefault();
    if (el.dataset.term) tapTerm(el.dataset.term); else if (el.dataset.wire) openWire(el.dataset.wire); else openNode(el.dataset.node);
  });

  // ---------- 전원 ----------
  function explain(f) {
    const known = notesDone(), n = f.id && nodeOf(f.id), e = f.edge && G.edges.find((x) => x.id === f.edge);
    switch (f.type) {
      case 'empty': return `${josa(n.name, '이', '가')} 비어 있어요. 눌러서 알맞은 것을 골라 주세요.`;
      case 'trip': return known ? `딱! ${n.name}에 ${fmt(f.amps)}A가 흘러서 ${n.pick.amps}A 차단기가 내려갔어요.` : `딱! ${n.name}의 ${n.pick.amps}A 차단기가 내려갔어요. 전류가 몇 A인지 계산해 봐요.`;
      case 'wire': return `치직! ${nameOf(e.from)}에서 ${nameOf(e.to)}까지의 전선은 ${E.GAUGES[e.gauge].amps}A까지만 견뎌요.${known ? ` 지금은 ${fmt(f.amps)}A예요.` : ''} 더 굵은 선이 필요해요.`;
      case 'guard': return `${n.name} 차단기(${n.pick.amps}A)가 들어오는 전선(${E.GAUGES[e.gauge].amps}A)보다 커요. 전선이 먼저 뜨거워져서 위험해요.`;
      case 'over': return `${josa(n.name, '이', '가')} 너무 힘들어해요. ${cap(n.pick.cap)}보다 큰 용량이 필요해요.`;
      case 'vin': return `${n.name}에 맞지 않는 전압이 들어왔어요. ${fmt(G.res.node[n.id].v)}V를 받는 변압기를 골라 주세요.`;
      case 'high': return `${josa(n.name, '은', '는')} ${fmt(n.v)}V용인데 ${fmt(G.res.node[n.id].v)}V가 들어왔어요. 보호 장치가 꺼 줬어요.`;
      case 'low': return `${josa(n.name, '은', '는')} ${fmt(n.v)}V가 필요한데 ${fmt(G.res.node[n.id].v)}V뿐이라 힘이 없어요.`;
      case 'nobreaker': return `${josa(n.name, '이', '가')} 차단기 없이 연결됐어요. 분전반을 거쳐야 안전해요.`;
    }
    return '';
  }
  const ORDER = ['trip', 'wire', 'over', 'vin', 'high', 'low', 'nobreaker', 'guard', 'empty'];
  const topFault = (r) => r.faults.slice().sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))[0];
  function power() {
    if (G.res) { clearTimeout(winTimer); G.res = null; G.hint = null; Snd.cut(); render(); say('전원을 껐어요.'); return; }
    if (G.lab && !G.nodes.some((n) => n.type === 'source')) { Snd.wrong(); say('먼저 전원을 하나 놓아 주세요.'); return; }
    G.sel = null; G.hint = null;
    const r = G.res = E.evaluate(G.nodes, G.edges, { needBreaker: G.L.needBreaker });
    Snd.power();
    const f = topFault(r);
    render();
    if (f) {
      if (f.type === 'trip') Snd.trip(); else if (f.type === 'wire') Snd.spark(); else if (f.type !== 'empty') Snd.buzz();
      say(explain(f), 'bad');
    } else if (!r.ok) say(G.lab && !r.loads ? '전원이 켜졌어요. 기기를 이어 보세요.' : `아직 꺼진 기기가 ${r.loads - r.lit}개 있어요. 전선을 이어 주세요.`);
    else if (G.lab) say('좋아요! 모든 기기가 안전하게 켜졌어요.', 'good');
    if (!G.lab && !r.ok) { G.fails++; if (G.fails > (G.L.freeFails || 0)) G.mistakes++; }
    tryWin();
  }
  function tryWin() {
    if (G.lab || !G.res || !G.res.ok) return false;
    if (!notesDone()) { say('불이 모두 켜졌어요! 이제 계산 노트를 채우면 완성이에요.', 'good'); return true; }
    say('완성! 전기가 안전하게 흐르고 있어요.', 'good');
    const L = G.L, s = E.starsFor(G.mistakes), nx = LEVELS.find((l) => l.id === L.id + 1);
    store.stars[L.id] = Math.max(store.stars[L.id] || 0, s); save(); Snd.win();
    clearTimeout(winTimer);
    winTimer = setTimeout(() => openDlg(`<h2>${nx ? `${L.name} 성공!` : '반짝 마을 전력왕이 됐어요!'}</h2><div class="win-stars">${stars(s)}</div><p>${s === 3 ? '거의 실수 없이 해냈어요.' : '힌트와 실수를 줄이면 별을 더 받을 수 있어요.'}</p><div class="fact"><b>전기 박사 한 줄 상식</b>${L.fact}</div><div class="dlg-foot"><button class="btn quiet" data-act="again">다시 하기</button>${nx ? `<button class="btn quiet" data-act="home">단계 고르기</button><button class="btn go" data-act="next" data-key="${nx.id}">다음 단계</button>` : '<button class="btn go" data-act="home">단계 고르기</button>'}</div>`), 1500);
    return true;
  }

  // ---------- 힌트: 아직 안 된 것 하나만 알려 준다 ----------
  function nextHint() {
    const { picks, edges } = G.L.answer;
    for (const [f, t] of edges) {
      if (!G.edges.some((e) => e.from === f && e.to === t)) return { nodes: [f, t], text: `${nameOf(f)}의 노란 단자에서 ${nameOf(t)}의 파란 단자까지 이어 보세요.` };
    }
    const empty = G.nodes.find((n) => n.options && !n.pick);
    if (empty) return { nodes: [empty.id], text: `${josa(empty.name, '을', '를')} 눌러 골라 보세요. 이어진 기기의 전압(V)과 전력(W)을 먼저 살펴봐요.` };
    const r = E.evaluate(G.nodes, G.edges, { needBreaker: G.L.needBreaker });
    if (!r.ok) {
      for (const id of Object.keys(picks)) { // 전압이 틀린 변압기부터
        const n = nodeOf(id), want = n.options.find((o) => o.key === picks[id]);
        if (n.type === 'transformer' && (n.pick.vin !== want.vin || n.pick.vout !== want.vout)) return { nodes: [id], text: `${josa(n.name, '은', '는')} ${fmt(want.vin)}V를 받아 ${fmt(want.vout)}V로 바꿔야 해요.` };
        if (n.type === 'transformer' && n.pick.cap < want.cap) return { nodes: [id], text: `${n.name}에 이어진 전력을 더해 보세요. ${cap(n.pick.cap)}보다 커요.` };
        if (n.type === 'panel' && n.pick.amps < want.amps) return { nodes: [id], text: `${n.name}에 흐르는 전류를 계산해 보세요. ${n.pick.amps}A보다 많아요.` };
      }
      for (const [f, t, g] of edges) {
        const e = G.edges.find((x) => x.from === f && x.to === t), need = Math.max(E.GAUGES[g].amps, nodeOf(t).type === 'panel' ? nodeOf(t).pick.amps : 0);
        if (E.GAUGES[e.gauge].amps < need) return { edge: e.id, text: `${nameOf(f)}에서 ${nameOf(t)}까지의 전선을 눌러 ${need}A를 견디는 선으로 바꿔 보세요.` };
      }
    }
    const i = G.solved.indexOf(false);
    if (i >= 0) return { text: `계산 노트를 채워 보세요. ${G.L.notes[i].how}${/=/.test(G.L.notes[i].how) ? '' : ' 를 계산하면 돼요.'}`, note: i };
    return { text: G.res ? '다 됐어요!' : '준비가 끝났어요. 전원을 켜 보세요!', free: true };
  }

  // ---------- 단추 ----------
  $('btn-hint').onclick = () => {
    const h = nextHint(); if (!h.free) G.mistakes++;
    G.hint = h; G.sel = null; Snd.tap(); render(); say('힌트: ' + h.text);
    if (h.note !== undefined) $('a' + h.note).scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  $('btn-power').onclick = power;
  $('btn-home').onclick = showHome;
  $('btn-clear').onclick = () => {
    if (!G.lab) { startLevel(G.L.id); return; }
    if (G.nodes.length) openDlg('<h2>설계판을 비울까요?</h2><p>놓아 둔 부품과 전선이 모두 사라져요.</p>' + foot('<button class="btn quiet danger" data-act="clear-lab">모두 치우기</button>'));
  };
  $('btn-reset').onclick = () => openDlg('<h2>기록을 지울까요?</h2><p>모은 별과 실험실 회로가 모두 사라지고, 되돌릴 수 없어요.</p>' + foot('<button class="btn quiet danger" data-act="reset">지우기</button>'));
  $('btn-continue').onclick = (ev) => startLevel(+ev.currentTarget.dataset.lv);
  $('btn-lab').onclick = startLab;
  $('level-list').onclick = (ev) => { const b = ev.target.closest('[data-lv]'); if (b && !b.disabled) startLevel(+b.dataset.lv); };
  $('gauges').onclick = (ev) => { const b = ev.target.closest('[data-gauge]'); if (b) { gauge = b.dataset.gauge; Snd.tap(); renderGauges(); $('gauges').querySelector('[aria-checked=true]').focus(); } };
  $('lab-parts').onclick = (ev) => {
    const b = ev.target.closest('[data-part]'); if (!b) return;
    if (G.nodes.length >= LAB_MAX) { say(`부품은 ${LAB_MAX}개까지 놓을 수 있어요.`); return; }
    const part = LAB_PARTS.find((p) => p.key === b.dataset.part), c0 = { source: 0, transformer: 1, panel: 2, load: 3 }[part.node.type];
    const free = (c, r) => !G.nodes.some((n) => Math.abs(n.c - c) < 0.6 && Math.abs(n.r - r) < 0.95);
    let spot = null;
    [c0, 4, 2, 1, 3, 0].some((c) => [2, 1, 3, 0, 4].some((r) => free(c, r) && (spot = { c, r })));
    spot = spot || { c: 2, r: 2 };
    let k = 1; while (G.nodes.some((n) => n.id === 'n' + k)) k++;
    G.nodes.push(copyNode(Object.assign({}, part.node, spot, { id: 'n' + k, part: part.key, pick: null })));
    Snd.plug(); changed(); say(`${josa(part.label, '을', '를')} 놓았어요.`);
  };
  function soundLabel() { $('btn-sound').textContent = store.sound ? '소리 켜짐' : '소리 꺼짐'; $('btn-sound').setAttribute('aria-pressed', store.sound); Snd.set(store.sound); }
  $('btn-sound').onclick = () => { store.sound = !store.sound; save(); soundLabel(); if (store.sound) Snd.tap(); };
  window.addEventListener('resize', () => { if (G && !drag) layout(); });

  soundLabel(); showHome();
})();
