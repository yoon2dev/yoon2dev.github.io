/* 2탄 화면과 조작. 계산은 e-engine.js, 판정은 e-judge.js, 단계 내용은 e-levels.js 에 있다. */
(function () {
  'use strict';
  const C = window.Cap, J = window.CapJudge, { LEVELS, LAB } = window.CapData, Snd = window.Sound;
  const $ = (id) => document.getElementById(id);
  const fmt = (n, d) => Number(n).toLocaleString('ko-KR', { maximumFractionDigits: d === undefined ? 1 : d });
  const ohm = (r) => (r >= 1000 ? fmt(r / 1000) + 'kΩ' : r + 'Ω');
  const KEY = 'electronics-lab-v1', SPAN = 12;
  const PARTS = {
    vs: { name: '전지', ask: '전지 전압을 골라요.', show: (x) => x + 'V' },
    rc: { name: '충전 저항', ask: '클수록 콘덴서가 천천히 차요.', show: ohm },
    rl: { name: 'LED 저항', ask: '작을수록 전류가 많이 흘러 밝아져요.', show: ohm },
    c: { name: '콘덴서', ask: '숫자가 클수록 전기를 많이 담아요.', show: (x) => (x ? fmt(x) + 'µF' : '없음') },
    c2: { name: '콘덴서 2', ask: '숫자가 클수록 전기를 많이 담아요.', show: (x) => fmt(x) + 'µF' }
  };
  const SWS = { switch: [['off', '끄기'], ['both', '켜기']], two: [['charge', '충전'], ['off', '멈춤'], ['use', '사용']], three: [['charge', '충전'], ['off', '멈춤'], ['use', '사용'], ['both', '둘 다']] };

  const store = { stars: {}, sound: true };
  try { const r = JSON.parse(localStorage.getItem(KEY) || '{}'); LEVELS.forEach((l) => { const s = r.stars && r.stars[l.id]; if (s >= 1 && s <= 3) store.stars[l.id] = s; }); store.sound = r.sound !== false; } catch (e) { /* 저장 없이도 된다 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 무시 */ } };

  let G = null, last = 0, winTimer = 0;
  const starsFor = (m) => (m <= 1 ? 3 : m <= 4 ? 2 : 1);
  const star = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4 6 20.8l1.4-6.7-5-4.6 6.7-.8z" fill="${on ? '#ffd028' : '#fff'}" stroke="${on ? '#17332d' : '#8ba39b'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const stars = (n) => `<span class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map((i) => star(i <= n)).join('')}</span>`;

  function showHome() {
    clearTimeout(winTimer); G = null;
    $('home').hidden = false; $('game').hidden = true; $('btn-home').hidden = true; $('top-title').textContent = '2탄 전자';
    $('level-list').innerHTML = LEVELS.map((l) => { const s = store.stars[l.id] || 0; return `<li class="${s ? 'lit' : ''}"><button class="lv" data-lv="${l.id}"><span class="num">${l.id}</span><b>${l.name}</b>${s ? stars(s) : '<small>도전하기</small>'}</button></li>`; }).join('');
    const nx = LEVELS.find((l) => !store.stars[l.id]), any = Object.keys(store.stars).length;
    $('btn-continue').textContent = !any ? '시작하기' : nx ? `Lv.${nx.id} 이어서 하기` : '별 더 모으기';
    $('btn-continue').dataset.lv = (nx || LEVELS.find((l) => store.stars[l.id] < 3) || LEVELS[0]).id;
    window.scrollTo(0, 0);
  }
  function start(L) {
    clearTimeout(winTimer);
    G = { L, set: Object.assign({}, L.start), solved: (L.notes || []).map(() => false), wrong: {}, mistakes: 0, fails: 0, achieved: false, won: false, hint: null };
    $('home').hidden = true; $('game').hidden = false; $('btn-home').hidden = false; $('btn-hint').hidden = !!L.lab;
    $('top-title').textContent = L.lab ? L.name : 'Lv.' + L.id; $('lv-name').textContent = L.name; $('lv-story').textContent = L.story;
    $('sw').innerHTML = SWS[L.ui].map(([k, t]) => `<button class="btn" data-sw="${k}">${t}</button>`).join('');
    reset(); renderNotes(); window.scrollTo(0, 0);
    say(L.lab ? '부품을 눌러 값을 바꿔 보세요.' : '노란 점선 부품을 누르면 바꿀 수 있어요.');
  }
  // 부품을 바꾸거나 다시 시도할 때: 콘덴서를 비우고 처음부터
  function reset() {
    G.P = Object.assign({}, G.L.parts, G.set); G.S = C.fresh(); G.J = J.make(G.L.goal); G.sw = 'off'; G.hist = []; G.histT = 0; G.boom = false;
    draw(); frame(0);
  }
  const say = (t, k) => { $('msg').textContent = t; $('msg').className = 'msg' + (k ? ' ' + k : ''); };
  const missing = () => Object.keys(G.L.pick).find((k) => G.set[k] === null);
  const notesDone = () => G.L.lab || G.solved.every(Boolean);

  // ---------- 회로 그림 ----------
  function resistor(k, x) {
    const can = k in G.L.pick, v = G.P[k];
    return `<g class="part${can ? ' can' : ''}${G.hint === k ? ' hint' : ''}" data-part="${k}" ${can ? 'tabindex="0" role="button"' : ''} aria-label="${PARTS[k].name} ${v ? ohm(v) : '고르기'}"><rect class="card" x="${x - 45}" y="26" width="90" height="62" rx="12"/><path d="M${x - 32} 42h10l4-8 8 16 8-16 8 16 8-16 4 8h10" fill="none" stroke="#17332d" stroke-width="3" stroke-linejoin="round"/><text x="${x}" y="76">${v ? ohm(v) : '고르기'}</text></g>`;
  }
  function capacitor(k, x, w) {
    const can = k in G.L.pick || 'capOk' in G.L.pick, v = G.P[k], ok = G.P.capOk !== false, empty = v === null || v === undefined || v === 0;
    return `<g class="part${can ? ' can' : ''}${G.hint === k || (G.hint === 'capOk') ? ' hint' : ''}" data-part="${k in G.L.pick ? k : 'capOk'}" ${can ? 'tabindex="0" role="button"' : ''} aria-label="콘덴서 ${empty ? '고르기' : fmt(v) + 'µF'}${ok ? '' : ' 방향 반대'}"><rect class="card" x="${x - w / 2}" y="186" width="${w}" height="130" rx="12"/>${empty ? '' : `<rect class="tank" x="${x - 23}" y="196" width="46" height="74" rx="6"/><rect class="water" data-water x="${x - 21}" y="268" width="42" height="0"/><text class="polar" x="${x}" y="${ok ? 214 : 265}">+</text><text class="polar" x="${x}" y="${ok ? 265 : 214}">−</text>`}<text x="${x}" y="${empty ? 246 : 288}">${v === null ? '콘덴서' : v === 0 ? '콘덴서' : fmt(v) + 'µF'}</text><text class="sub" x="${x}" y="${empty ? 268 : 307}" ${empty ? '' : 'data-volt'}>${v === 0 ? '없음' : '고르기'}</text></g>`;
  }
  function draw() {
    const { L, P } = G, hasCap = 'c' in P, two = 'c2' in P, swi = L.ui === 'switch';
    const wire = (d, k) => `<path class="w" d="${d}"/><path class="w2" d="${d}"/>${k ? `<path class="fl ${k}" d="${d}"/>` : ''}`;
    const vsCan = 'vs' in L.pick, ledCan = 'ledOk' in L.pick, ok = P.ledOk !== false;
    let s = '';
    // 전지 → 충전 저항 → 스위치 → LED 저항 → LED → 전지
    s += wire('M62 160V57H188', 'c') + wire('M292 57H418V160', 'u') + wire('M62 270V344H240', hasCap ? 'cx' : 'c') + wire('M418 270V344H240', hasCap ? 'ux' : 'u');
    if (hasCap) {
      const top = two ? 'M240 120V150H190V190M240 150H290V190' : 'M240 120V190', bot = two ? 'M190 312V344M290 312V344' : 'M240 312V344';
      s += wire(top) + wire(bot);
    }
    s += `<line class="lever" id="lever" x1="240" y1="${hasCap ? 120 : 57}" x2="240" y2="57"/><line class="lever" id="lever2" x1="240" y1="57" x2="240" y2="57"/>`;
    s += `<circle class="pin" cx="188" cy="57" r="8"/><circle class="pin" cx="292" cy="57" r="8"/>${hasCap ? '<circle class="pin" cx="240" cy="120" r="8"/>' : ''}`;
    if (P.rc !== 0) s += resistor('rc', 122);
    s += resistor('rl', 354);
    s += `<g class="part${vsCan ? ' can' : ''}" ${vsCan ? 'data-part="vs" tabindex="0" role="button"' : ''} aria-label="${P.pulse ? '손발전기' : '전지'} ${P.vs}V"><rect class="card" x="16" y="160" width="92" height="110" rx="12"/>${P.pulse ? '<circle cx="62" cy="197" r="23" fill="#dfe9e6" stroke="#17332d" stroke-width="2.5"/><path class="crank" d="M62 177V217M42 197H82" stroke="#17332d" stroke-width="5" stroke-linecap="round"/>' : '<rect x="42" y="176" width="40" height="46" rx="5" fill="#f08a6b" stroke="#17332d" stroke-width="2.5"/><rect x="54" y="169" width="16" height="8" fill="#b9cdc7" stroke="#17332d" stroke-width="2.5"/><text class="polar" x="62" y="207">+</text>'}<text x="62" y="242">${P.pulse ? '손발전기' : '전지'}</text><text class="sub" x="62" y="260">${P.vs}V</text></g>`;
    if (hasCap) s += two ? capacitor('c', 190, 88) + capacitor('c2', 290, 88) : capacitor('c', 240, 104);
    s += `<g class="part${ledCan ? ' can' : ''}${G.hint === 'ledOk' ? ' hint' : ''}" ${ledCan ? 'data-part="ledOk" tabindex="0" role="button"' : ''} aria-label="LED ${ok ? '' : '방향 반대'}"><rect class="card" x="372" y="160" width="92" height="110" rx="12"/><circle id="halo" cx="418" cy="193" r="31" fill="#ffd028" opacity="0"/><path id="bulb" d="M404 211V190a14 14 0 0 1 28 0V211z" fill="#f4c9c2" stroke="#17332d" stroke-width="2.5"/><path d="M400 211H436" stroke="#17332d" stroke-width="5" stroke-linecap="round"/><text class="polar" x="390" y="${ok ? 186 : 222}">+</text><text class="polar" x="390" y="${ok ? 222 : 186}">−</text><text x="418" y="242">LED</text><text class="sub" id="ma" x="418" y="260">0mA</text></g>`;
    $('board').innerHTML = s + '<g id="boom"></g>';
    $('graph').innerHTML = `<line class="grid" x1="44" y1="98" x2="470" y2="98"/><line class="grid" x1="44" y1="14" x2="470" y2="14"/><text x="8" y="19">${P.vs}V</text><text x="8" y="102">0V</text>${G.L.goal && G.L.goal.full ? `<line class="full" x1="44" x2="470" y1="${gy(G.L.goal.full)}" y2="${gy(G.L.goal.full)}"/>` : ''}<path class="v" id="gv"/><text id="gt" x="52" y="60"></text>`;
  }
  const gy = (v) => 98 - (v / G.P.vs) * 84;

  // ---------- 매 순간 ----------
  function frame(dt) {
    const { S, P, sw, L } = G, b = $('board'), q = $('goal');
    const pct = S.v / P.vs;
    b.querySelectorAll('[data-water]').forEach((w) => { const h = 70 * Math.min(1, pct); w.setAttribute('height', h); w.setAttribute('y', 268 - h); });
    b.querySelectorAll('[data-volt]').forEach((t) => { t.textContent = P.capOk === false ? '방향 반대' : S.v.toFixed(1) + 'V'; });
    const on = sw === 'both', lv = $('lever'), l2 = $('lever2'), hasCap = 'c' in P;
    const to = sw === 'charge' ? [188, 57] : sw === 'use' ? [292, 57] : on ? [188, 57] : hasCap ? [240, 76] : [216, 30];
    if (!hasCap) { lv.setAttribute('x1', 292); lv.setAttribute('y1', 57); }
    lv.setAttribute('x2', to[0]); lv.setAttribute('y2', to[1]);
    l2.style.display = on && hasCap ? '' : 'none'; l2.setAttribute('y1', 120); l2.setAttribute('x2', 292);
    b.classList.toggle('flow-c', S.ic > 0.0001); b.classList.toggle('flow-u', S.il >= C.LIT);
    const glow = S.il < C.LIT ? 0 : Math.min(1, 0.3 + 0.7 * Math.sqrt(S.il / 0.02));
    $('halo').setAttribute('opacity', glow * 0.75);
    $('bulb').setAttribute('fill', S.burnt ? '#5a5552' : glow ? `rgb(255,${Math.round(150 + 80 * glow)},${Math.round(90 + 60 * glow)})` : '#f4c9c2');
    $('ma').textContent = S.burnt ? '망가짐' : fmt(S.il * 1000) + 'mA';
    if (S.burnt && !G.boom) { G.boom = true; Snd.trip(); $('boom').innerHTML = '<g class="boom" transform="translate(418 150)"><path d="M0-29 12-20 29-25 31-10 50-4 35 7 40 23 19 20 6 31-5 20-25 26-24 11-50 5-35-7-42-22-20-19Z"/><text y="7">퍽!</text></g>'; }
    // 그래프
    G.histT += dt;
    if (dt && G.histT >= 0.05) { G.histT = 0; G.hist.push([S.t, S.v]); while (G.hist.length && G.hist[0][0] < S.t - SPAN) G.hist.shift(); }
    $('gv').setAttribute('d', G.hist.length > 1 ? 'M' + G.hist.map(([t, v]) => `${(470 - (S.t - t) * 426 / SPAN).toFixed(1)} ${gy(v).toFixed(1)}`).join('L') : '');
    $('gt').textContent = hasCap ? '콘덴서 전압' : 'LED 쪽 전압';
    // 목표 줄
    const g = L.goal, jn = G.J;
    let live = '';
    if (g) live = G.achieved ? '목표 달성!' : g.type === 'glow' || g.type === 'steady' ? `켜진 시간 ${Math.min(jn.hold, g.hold).toFixed(1)}초 / ${g.hold}초` : jn.lit > 0 ? `불빛 ${jn.lit.toFixed(1)}초` : jn.armed ? '충전 완료! 이제 사용을 눌러요' : sw === 'charge' ? `충전 ${jn.chargeT.toFixed(1)}초째` : '충전 전';
    else live = `전압 ${S.v.toFixed(1)}V, LED ${fmt(S.il * 1000)}mA`;
    const text = g ? '목표: ' + L.goalText : '자유롭게 실험해 보세요';
    if (q.dataset.t !== text) { q.dataset.t = text; q.innerHTML = `${text}<span></span>`; }
    q.lastChild.textContent = live;
    document.querySelectorAll('[data-sw]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.sw === sw));
  }
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (G && !$('dlg').open) advance(dt);
    requestAnimationFrame(tick);
  }
  function advance(dt) {
    // 판정이 정확하도록 잘게 나눠서 계산한다
    let rest = dt;
    while (rest > 1e-6) {
      const d = Math.min(0.01, rest); rest -= d;
      C.step(G.S, G.P, G.sw, d);
      const r = G.achieved ? null : J.update(G.J, G.S, G.sw, d);
      if (r === 'win') { G.achieved = true; finish(); }
      else if (r && r.note) say(r.note);
      else if (r && r.fail) { failed(r.fail); break; }
    }
    if (G.L.lab && G.S.burnt && !G.told) { G.told = true; say('퍽! 30mA가 넘어서 LED가 망가졌어요. 부품을 바꾸면 새 LED로 시작해요.', 'bad'); }
    frame(dt);
  }
  function failed(text) {
    G.fails++; if (G.fails > (G.L.freeFails || 0)) G.mistakes++;
    Snd.wrong(); say(text, 'bad');
  }
  function finish() {
    if (!notesDone()) { Snd.right(); say('목표를 이뤘어요! 이제 계산 노트를 채우면 완성이에요.', 'good'); return; }
    if (G.won) return; G.won = true;
    const L = G.L, s = starsFor(G.mistakes), nx = LEVELS.find((l) => l.id === L.id + 1);
    store.stars[L.id] = Math.max(store.stars[L.id] || 0, s); save(); Snd.win(); say('완성!', 'good');
    winTimer = setTimeout(() => openDlg(`<h2>${nx ? L.name + ' 성공!' : '콘덴서 박사가 됐어요!'}</h2><div class="win-stars">${stars(s)}</div><p>${s === 3 ? '거의 실수 없이 해냈어요.' : '힌트와 실수를 줄이면 별을 더 받을 수 있어요.'}</p><div class="fact"><b>전자 박사 한 줄 상식</b>${L.fact}</div><div class="dlg-foot"><button class="btn quiet" data-act="again">다시 하기</button>${nx ? `<button class="btn quiet" data-act="home">단계 고르기</button><button class="btn go" data-act="next" data-key="${nx.id}">다음 단계</button>` : '<button class="btn go" data-act="home">단계 고르기</button>'}</div>`), 1400);
  }

  // ---------- 스위치와 부품 ----------
  $('sw').onclick = (ev) => {
    const b = ev.target.closest('[data-sw]'); if (!b) return;
    const k = b.dataset.sw, m = missing();
    if (m && k !== 'off') { Snd.wrong(); G.hint = m; draw(); frame(0); say(`${PARTS[m].name}부터 골라 주세요.`); return; }
    if (k === G.sw) return;
    // 실패한 뒤 다시 누르면 새로 시작한다
    if (G.J.done && !G.achieved && k !== 'off') reset();
    if (G.L.goal && G.L.goal.within && k === 'charge' && !G.J.armed) { G.S.v = 0; G.J.chargeT = 0; }
    G.sw = k; Snd.plug();
    if (!G.achieved) {
      if (k === 'charge') say(G.P.capOk === false ? '콘덴서 방향이 반대라서 충전되지 않아요. 진짜로 거꾸로 이으면 터질 수 있어 위험해요!' : '콘덴서에 전기가 차고 있어요.', G.P.capOk === false ? 'bad' : '');
      else if (k === 'use') say('콘덴서에 모은 전기를 쓰고 있어요.');
      else if (k === 'both') say(G.P.pulse ? '발전기가 돌고 있어요.' : '전원이 켜졌어요.');
      else say(G.S.v > 0.5 && G.P.c ? '끊었는데도 콘덴서에 전기가 남아 있어요.' : '멈췄어요.');
    }
    if (k === 'charge' && G.P.capOk === false && !G.revTold) { G.revTold = true; G.mistakes++; Snd.buzz(); }
    frame(0);
  };
  const dlg = $('dlg');
  function openDlg(h) { $('dlg-body').innerHTML = h; if (!dlg.open) dlg.showModal(); const m = dlg.querySelector('.go, [aria-pressed=true]'); if (m) m.focus({ focusVisible: false }); }
  function change(k, v) { G.set[k] = v; G.hint = null; G.told = false; if (!G.won) { const keep = G.achieved; reset(); G.achieved = keep; } Snd.plug(); }
  function openPart(k) {
    if (!(k in G.L.pick) || G.won) return;
    if (k === 'ledOk' || k === 'capOk') { change(k, !G.set[k]); say(k === 'ledOk' ? 'LED를 돌렸어요.' : '콘덴서를 돌렸어요.'); const el = $('board').querySelector(`[data-part="${k}"]`); if (el) el.focus({ preventScroll: true, focusVisible: false }); return; }
    const p = PARTS[k]; Snd.tap();
    openDlg(`<h2>${p.name}</h2><p>${p.ask}</p><div class="opts">${G.L.pick[k].map((v, i) => `<button data-act="pick" data-k="${k}" data-i="${i}" aria-pressed="${G.set[k] === v}">${p.show(v)}</button>`).join('')}</div><div class="dlg-foot"><button class="btn" data-act="close">닫기</button></div>`);
  }
  $('board').onclick = (ev) => { const p = ev.target.closest('.part.can'); if (p) openPart(p.dataset.part); };
  $('board').onkeydown = (ev) => { const p = ev.target.closest('.part.can'); if (p && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openPart(p.dataset.part); } };
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) { dlg.close(); return; }
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const d = b.dataset; dlg.close();
    if (d.act === 'pick') { const v = G.L.pick[d.k][+d.i]; change(d.k, v); say(`${PARTS[d.k].name}: ${PARTS[d.k].show(v)}`); }
    else if (d.act === 'next') start(LEVELS.find((l) => l.id === +d.key));
    else if (d.act === 'again') start(G.L);
    else if (d.act === 'home') showHome();
    else if (d.act === 'reset') { store.stars = {}; save(); showHome(); }
  });

  // ---------- 계산 노트 ----------
  function renderNotes() {
    if (G.L.lab) { $('notes').innerHTML = '<h3>이런 실험은 어때요?</h3><p>콘덴서를 두 배로 키우면 불빛이 얼마나 오래갈까요?</p><p>충전 저항을 10kΩ으로 바꾸면 그래프가 어떻게 될까요?</p><p>LED 저항이 50Ω이면 무슨 일이 생길까요?</p>'; return; }
    $('notes').innerHTML = '<h3>계산 노트</h3>' + G.L.notes.map((n, i) => `<form data-i="${i}" novalidate><label for="a${i}">${n.q}</label><p class="how">${n.how}</p>${G.solved[i] ? `<p class="done">정답! ${fmt(n.a)}${n.unit}</p>` : `<div class="row"><input id="a${i}" inputmode="decimal" autocomplete="off" maxlength="9"><span>${n.unit}</span><button class="btn">확인</button></div>${G.wrong[i] ? `<p class="no">${G.wrong[i]}</p>` : ''}`}</form>`).join('');
  }
  $('notes').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const i = +ev.target.dataset.i, n = G.L.notes[i], raw = $('a' + i).value.replace(/[,\s]/g, '').replace(/[^\d.]+$/, ''), v = raw === '' ? NaN : Number(raw);
    if (!isFinite(v)) { G.wrong[i] = '숫자를 적어 주세요.'; renderNotes(); $('a' + i).focus(); return; }
    if (Math.abs(v - n.a) < 0.01) { G.solved[i] = true; Snd.right(); renderNotes(); if (G.achieved && notesDone()) finish(); else if (notesDone()) say('계산을 다 했어요. 이제 회로로 목표를 이뤄 보세요.', 'good'); }
    else { G.mistakes++; G.wrong[i] = '아직 아니에요. 식을 보고 다시 계산해 봐요.'; Snd.wrong(); renderNotes(); $('a' + i).focus(); }
  });

  // ---------- 단추 ----------
  $('btn-hint').onclick = () => {
    const { L } = G; if (G.won) return;
    let k = null, text;
    if (!G.achieved) {
      const swapped = L.either && G.set.c === L.want.c2 && G.set.c2 === L.want.c;
      k = swapped ? null : Object.keys(L.want).find((x) => G.set[x] !== L.want[x]) || null; text = k ? L.hints[k] : L.hints.go;
    } else text = '계산 노트를 채워 보세요. ' + L.notes[G.solved.indexOf(false)].how;
    G.mistakes++; if (k && G.hint !== k) { const s = [G.S, G.J, G.sw, G.hist]; G.hint = k; draw(); [G.S, G.J, G.sw, G.hist] = s; }
    Snd.tap(); frame(0); say('힌트: ' + text);
  };
  $('btn-home').onclick = showHome;
  $('btn-lab').onclick = () => start(LAB);
  $('btn-continue').onclick = (ev) => start(LEVELS.find((l) => l.id === +ev.currentTarget.dataset.lv));
  $('level-list').onclick = (ev) => { const b = ev.target.closest('[data-lv]'); if (b) start(LEVELS.find((l) => l.id === +b.dataset.lv)); };
  $('btn-reset').onclick = () => openDlg('<h2>기록을 지울까요?</h2><p>2탄에서 모은 별이 모두 사라지고, 되돌릴 수 없어요.</p><div class="dlg-foot"><button class="btn quiet danger" data-act="reset">지우기</button><button class="btn" data-act="close">닫기</button></div>');
  function soundLabel() { $('btn-sound').textContent = store.sound ? '소리 켜짐' : '소리 꺼짐'; $('btn-sound').setAttribute('aria-pressed', store.sound); Snd.set(store.sound); }
  $('btn-sound').onclick = () => { store.sound = !store.sound; save(); soundLabel(); if (store.sound) Snd.tap(); };

  soundLabel(); showHome(); requestAnimationFrame(tick);
  window.__cap = { advance: (t) => { for (let i = 0; i < t / 0.05; i++) if (G) advance(0.05); } }; // 시험용: 시간을 빨리 돌린다
})();
