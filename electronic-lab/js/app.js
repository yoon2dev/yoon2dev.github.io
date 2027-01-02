/* =========================================================
   🔌 반짝 전자 공작소 — 앱 로직
   보드 SVG 렌더 · 전자 계산 시뮬레이션 · 저장 · 자유 실험실 · 플로팅 계산기
   ========================================================= */
(function () {
  'use strict';

  var SAVE_KEY = 'electronic_lab_v1';
  function el(id) { return document.getElementById(id); }

  /* ------------------ 숫자 도우미 ------------------ */
  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    return String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function round1(n) { return Math.round(n * 10) / 10; }
  function fmtNum(n) {
    var r = round1(n);
    return (Math.abs(r - Math.round(r)) < 1e-9) ? String(Math.round(r)) : r.toFixed(1);
  }
  function trimNum(x, d) {
    var p = Math.pow(10, d);
    return String(Math.round(x * p) / p);
  }

  /* ------------------ 저장 (localStorage) ------------------ */
  var store = { stars: {}, sound: true };

  function loadSave() {
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          if (d.stars && typeof d.stars === 'object') {
            LEVELS.forEach(function (l) {
              var s = Number(d.stars[l.id]);
              if (s >= 1 && s <= 3) store.stars[l.id] = s;
            });
          }
          store.sound = d.sound !== false;
        }
      }
    } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }
  }
  function writeSave() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (e) {}
  }
  function unlocked(id) { return id === 1 || !!store.stars[id - 1]; }

  /* =========================================================
     부품 그림 (SVG, 중심 0,0 / 약 -47..47)
     ========================================================= */
  var INK = '#17332d';
  var SA = 'stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';

  function batteryArt() {
    return '<rect x="-30" y="-20" width="52" height="40" rx="7" fill="#eef4f2" ' + SA + '/>' +
      '<rect x="22" y="-8" width="9" height="16" rx="3" fill="#b9cdc7" ' + SA + '/>' +
      '<rect x="-24" y="-13" width="13" height="26" rx="3" fill="#ffd028" ' + SA + '/>' +
      '<rect x="-7" y="-13" width="13" height="26" rx="3" fill="#ffd028" fill-opacity=".72" ' + SA + '/>' +
      '<rect x="10" y="-13" width="9" height="26" rx="3" fill="#ffd028" fill-opacity=".42" ' + SA + '/>' +
      '<text x="-9" y="-2" font-size="13" font-weight="900" fill="' + INK + '" text-anchor="middle">+</text>';
  }

  function josa(word, withB, withoutB) {
    if (!word) return withoutB;
    var c = word.charCodeAt(word.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) ? withB : withoutB;
    return withoutB;
  }

  function ledArt(p, o) {
    o = o || {};
    var rev = o.polarity === 'rev';
    var b = o.bright == null ? 0 : o.bright;
    var longX = rev ? 13 : -13;
    var shortX = rev ? -13 : 13;
    var s = '';
    if (b > 0.04) {
      s += '<circle class="led-glow" cx="0" cy="-8" r="37" fill="' + p.glow + '" opacity="' + (0.55 * b).toFixed(2) + '"/>';
      s += '<g opacity="' + Math.min(1, b * 1.15).toFixed(2) + '"><g class="rays" stroke="' + p.glow + '" stroke-width="4.5" stroke-linecap="round">' +
        '<path d="M0 -37 V-47"/><path d="M-27 -29 L-34 -36"/><path d="M27 -29 L34 -36"/><path d="M-38 -8 H-47"/><path d="M38 -8 H47"/></g></g>';
    }
    s += '<path d="M-21 2 A21 21 0 0 1 21 2 Z" fill="' + (b > 0.04 ? p.color : '#cfdcd8') + '" fill-opacity="' + (b > 0.04 ? (0.4 + 0.6 * b).toFixed(2) : '1') + '" ' + SA + '/>';
    s += '<rect x="-24" y="2" width="48" height="8" rx="3" fill="#dfe9e6" ' + SA + '/>';
    s += '<line x1="' + longX + '" y1="10" x2="' + longX + '" y2="35" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>';
    s += '<line x1="' + shortX + '" y1="10" x2="' + shortX + '" y2="24" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>';
    s += '<text x="' + longX + '" y="47" text-anchor="middle" font-size="15" font-weight="900" fill="#c8321d">+</text>';
    s += '<text x="' + shortX + '" y="47" text-anchor="middle" font-size="15" font-weight="900" fill="#1769b5">−</text>';
    return s;
  }

  function resistorArt(p) {
    var bands = RES_BANDS[p.ohms] || ['#8a5a2b', '#17332d', '#8a5a2b', '#c9a227'];
    var s = '<line x1="-47" y1="0" x2="-30" y2="0" ' + SA + '/><line x1="30" y1="0" x2="47" y2="0" ' + SA + '/>';
    s += '<rect x="-30" y="-13" width="60" height="26" rx="9" fill="#ecd9b0"/>';
    var xs = [-18, -7, 4, 14];
    for (var i = 0; i < 4; i++) {
      s += '<rect x="' + xs[i] + '" y="-13" width="6.5" height="26" fill="' + bands[i] + '"/>';
    }
    s += '<rect x="-30" y="-13" width="60" height="26" rx="9" fill="none" ' + SA + '/>';
    return s;
  }

  function capArt(p, o) {
    o = o || {};
    var lv = Math.max(0, Math.min(1, o.cap == null ? 0 : o.cap));
    var s = '<line x1="-47" y1="-2" x2="-23" y2="-2" ' + SA + '/><line x1="23" y1="-2" x2="47" y2="-2" ' + SA + '/>';
    s += '<rect x="-23" y="-30" width="46" height="42" rx="8" fill="#dcefff" ' + SA + '/>';
    s += '<rect x="-20" y="-27" width="40" height="11" rx="4" fill="#58b4ea" opacity=".55"/>';
    s += '<text x="-14" y="-7" font-size="15" font-weight="900" fill="' + INK + '">+</text>';
    s += '<rect x="-19" y="18" width="38" height="11" rx="5.5" fill="#f2f7f5" stroke="' + INK + '" stroke-width="2"/>';
    s += '<rect x="-17" y="20" width="' + (34 * lv).toFixed(1) + '" height="7" rx="3.5" fill="#2c9c6a"/>';
    return s;
  }

  function trArt() {
    return '<circle cx="0" cy="0" r="26" fill="#eaf4f1" ' + SA + '/>' +
      '<line x1="-33" y1="0" x2="-9" y2="0" ' + SA + '/>' +
      '<line x1="-9" y1="-13" x2="-9" y2="13" stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line x1="-9" y1="-5" x2="11" y2="-16" ' + SA + '/><line x1="11" y1="-16" x2="11" y2="-27" ' + SA + '/>' +
      '<line x1="-9" y1="5" x2="11" y2="16" ' + SA + '/><line x1="11" y1="16" x2="11" y2="27" ' + SA + '/>' +
      '<path d="M11 16 L2 15 L7 8 Z" fill="' + INK + '"/>';
  }

  function buzzerArt(o) {
    var on = !!(o && o.buzz);
    var s = '<circle cx="0" cy="0" r="25" fill="#e8eef0" ' + SA + '/>';
    s += '<circle cx="0" cy="0" r="9" fill="' + INK + '"/><circle cx="0" cy="0" r="3" fill="#fff"/>';
    s += '<g class="buzz-waves' + (on ? ' on' : '') + '" opacity="' + (on ? 1 : 0) + '" fill="none" stroke="#c8321d" stroke-width="4" stroke-linecap="round">' +
      '<path d="M29 -10 Q37 0 29 10"/><path d="M36 -16 Q48 0 36 16"/></g>';
    return s;
  }

  function ldrArt(o) {
    var night = !!(o && o.night);
    var s = '<circle cx="0" cy="0" r="25" fill="#fff3d1" ' + SA + '/>';
    s += '<path d="M-15 5 L-8 -5 L-1 5 L6 -5 L13 5" fill="none" ' + SA + '/>';
    s += '<line x1="-16" y1="15" x2="-8" y2="15" ' + SA + '/><line x1="8" y1="15" x2="16" y2="15" ' + SA + '/>';
    if (night) {
      s += '<path d="M31 -30 A11 11 0 1 0 38 -13 A8.5 8.5 0 1 1 31 -30 Z" fill="#dfe9e6" stroke="' + INK + '" stroke-width="2.2"/>';
    } else {
      s += '<g stroke="#e0a800" stroke-width="3" stroke-linecap="round" fill="none"><path d="M27 -31 L15 -19"/><path d="M15 -19 L15 -25 M15 -19 L21 -19"/><path d="M37 -19 L29 -11"/></g>';
    }
    return s;
  }

  function partArt(p, o) {
    switch (p.kind) {
      case 'led': return ledArt(p, o);
      case 'resistor': return resistorArt(p);
      case 'capacitor': return capArt(p, o);
      case 'transistor': return trArt();
      case 'buzzer': return buzzerArt(o);
      case 'sensor': return ldrArt(o);
    }
    return '';
  }
  function miniIcon(part, opt) {
    return '<svg viewBox="-50 -50 100 100" class="mini-svg" aria-hidden="true" focusable="false">' + partArt(part, opt) + '</svg>';
  }

  var KIND_LABEL = { led: 'LED', resistor: '저항', capacitor: '콘덴서', transistor: '트랜지스터', buzzer: '부저', sensor: '센서' };

  /* =========================================================
     상태
     ========================================================= */
  var view = 'home';
  var G = null;          // 현재 스테이지 실행 상태
  var anim = 0;          // 콘덴서 충전/방전 rAF
  var modalTimer = 0;
  var toastTimer = 0;

  function newRun(L) {
    return {
      L: L, placed: {}, polarity: {}, selected: null, switchOn: false,
      mode: L.hasMode ? L.defaultMode : null,
      light: 0, powered: false, capCharge: 0,
      hintUsed: false, wrong: 0, done: false, fx: { type: 'idle' }
    };
  }
  function isNight() { return !!(G && G.L.hasLight && G.light >= 50); }
  function slotById(id) {
    for (var i = 0; i < G.L.slots.length; i++) if (G.L.slots[i].id === id) return G.L.slots[i];
    return null;
  }

  /* =========================================================
     보드 SVG
     ========================================================= */
  function starD(cx, cy, n, R, r) {
    var d = '';
    for (var i = 0; i < n * 2; i++) {
      var rad = (i % 2 === 0) ? R : r;
      var a = Math.PI * i / n - Math.PI / 2;
      d += (i ? ' L' : 'M') + (cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy + Math.sin(a) * rad).toFixed(1);
    }
    return d + ' Z';
  }

  function wiresLive() {
    var t = G.fx.type;
    if (t === 'success' || t === 'nightOn' || t === 'charged') return true;
    if (t === 'charging' || t === 'discharging') return G.capCharge > 3;
    return false;
  }

  function skySVG() {
    var night = isNight();
    if (night) {
      var s = '<g class="sky"><rect x="0" y="0" width="760" height="460" fill="#081a34" opacity=".62"/>';
      var st = [[540, 15], [470, 40], [660, 182], [35, 25], [120, 62], [700, 272], [560, 432], [30, 122], [360, 22], [25, 420]];
      st.forEach(function (p, i) {
        s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 2 ? 2.2 : 3) + '" fill="#fff3c4" opacity=".85"/>';
      });
      s += '<path d="M78 362 A24 24 0 1 0 98 400 A19 19 0 1 1 78 362 Z" fill="#fff3c4"/>';
      s += '</g>';
      return s;
    }
    var d = '<g class="sky"><rect x="0" y="0" width="760" height="460" fill="#ffe37a" opacity=".07"/>';
    d += '<g transform="translate(66,388)"><circle r="17" fill="#ffd028" stroke="#17332d" stroke-width="2.5"/>';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      d += '<line x1="' + (Math.cos(a) * 24).toFixed(1) + '" y1="' + (Math.sin(a) * 24).toFixed(1) + '" x2="' + (Math.cos(a) * 32).toFixed(1) + '" y2="' + (Math.sin(a) * 32).toFixed(1) + '" stroke="#ffd028" stroke-width="3.2" stroke-linecap="round"/>';
    }
    d += '</g></g>';
    return d;
  }

  function sourceSVG(src, live) {
    var cx = src.x + src.w / 2;
    var cyIcon = src.y + src.h * 0.40;
    var sc = Math.min(0.95, Math.max(0.55, Math.min(src.w - 36, src.h * 0.46) / 92));
    var s = '<g class="source' + (live ? ' live' : '') + '">';
    s += '<rect class="card" x="' + src.x + '" y="' + src.y + '" width="' + src.w + '" height="' + src.h + '" rx="18"/>';
    s += '<g transform="translate(' + cx + ',' + cyIcon.toFixed(1) + ') scale(' + sc.toFixed(3) + ')">' + batteryArt() + '</g>';
    s += '<text class="src-label" x="' + cx + '" y="' + (src.y + src.h - 31) + '" text-anchor="middle">' + src.label + '</text>';
    s += '<g transform="translate(' + cx + ',' + (src.y + src.h - 16) + ')"><rect class="vbadge" x="-32" y="-12" width="64" height="24" rx="12"/><text class="vbadge-t" y="5" text-anchor="middle">' + src.badge + '</text></g>';
    s += '</g>';
    return s;
  }

  function partFx(slot) {
    var pid = G.placed[slot.id];
    if (!pid) return null;
    var p = PARTS[pid], fx = G.fx;
    var out = { cls: '', bright: 0, buzz: false, cap: 0, bubble: '' };
    if (p.kind === 'capacitor') out.cap = Math.max(0, Math.min(1, G.capCharge / 100));
    var mark = function () { if (p.kind !== 'resistor') out.cls = 'live'; };
    switch (fx.type) {
      case 'success':
        if (p.kind === 'led') out.bright = 1;
        if (p.kind === 'buzzer') out.buzz = true;
        mark();
        break;
      case 'nightOn':
        if (p.kind === 'led') out.bright = 1;
        if (p.kind === 'capacitor') out.cap = 1;
        mark();
        break;
      case 'charged':
        if (p.kind === 'led') out.bright = 1;
        if (p.kind === 'capacitor') out.cap = 1;
        mark();
        break;
      case 'charging':
      case 'discharging': {
        var c = Math.max(0, Math.min(1, G.capCharge / 100));
        if (p.kind === 'led') out.bright = c;
        if (p.kind === 'capacitor') out.cap = c;
        if (c > 0.5) mark();
        break;
      }
      case 'done':
        if (p.kind === 'capacitor') out.cap = 0;
        break;
      case 'explode':
        if (slot.id === fx.slot) out.cls = 'fault';
        break;
      case 'dim':
        if (fx.slots && fx.slots.indexOf(slot.id) >= 0) {
          if (p.kind === 'led') out.bright = 0.18;
          if (p.kind === 'capacitor') out.cap = 0;
          out.cls = 'low';
        }
        break;
      case 'rev':
        if (fx.slots && fx.slots.indexOf(slot.id) >= 0) { out.cls = 'fault'; out.bubble = '극성 반대!'; }
        break;
      case 'trburn':
        if (slot.id === fx.slot) { out.cls = 'fault'; out.bubble = '지지직!'; }
        break;
      default: break;
    }
    return out;
  }

  function slotSVG(slot) {
    var pid = G.placed[slot.id] || null;
    var part = pid ? PARTS[pid] : null;
    var v = part ? partFx(slot) : null;
    var selectable = !!(G.selected && PARTS[G.selected] && PARTS[G.selected].kind === slot.kind && !G.done);
    var cls = 'slot ' + (part ? 'filled' : 'empty');
    if (selectable) cls += ' target';
    if (v && v.cls) cls += ' ' + v.cls;
    var s = '<g class="' + cls + '" data-slot="' + slot.id + '" role="button" tabindex="0" aria-label="' + slot.label + ', ' + (part ? part.name + ' 놓임' : '비어 있음') + '">';
    s += '<rect class="slot-box" x="' + slot.x + '" y="' + slot.y + '" width="' + slot.w + '" height="' + slot.h + '" rx="16"/>';
    if (part) {
      s += '<text class="slot-tag" x="' + (slot.x + 14) + '" y="' + (slot.y + 19) + '">' + slot.label + '</text>';
      var small = slot.h < 130;
      var areaTop = slot.y + 24;
      var areaBottom = slot.y + slot.h - (small ? 34 : 38) - 2;
      var areaH = Math.max(24, areaBottom - areaTop);
      var iconSize = Math.min(slot.w - 84, areaH);
      var sc = Math.min(1.05, Math.max(0.42, iconSize / 100));
      var cx = slot.x + slot.w / 2;
      var cy = (areaTop + areaBottom) / 2;
      var nameY = slot.y + slot.h - (small ? 19 : 22);
      var specY = slot.y + slot.h - (small ? 5 : 7);
      var opt = {
        bright: v.bright || 0, cap: v.cap || 0, buzz: v.buzz,
        polarity: G.polarity[slot.id] || 'ok',
        night: isNight() && part.kind === 'sensor'
      };
      s += '<g class="ic" transform="translate(' + cx + ',' + cy.toFixed(1) + ') scale(' + sc.toFixed(3) + ')">' + partArt(part, opt) + '</g>';
      s += '<text class="part-name" x="' + cx + '" y="' + nameY + '" text-anchor="middle">' + part.name + '</text>';
      s += '<text class="part-spec" x="' + cx + '" y="' + specY + '" text-anchor="middle">' + part.spec + '</text>';
      if (part.kind === 'led') {
        var rx = slot.x + slot.w - 22, ry = slot.y + 22;
        s += '<g class="rot-btn" data-rot="' + slot.id + '" role="button" tabindex="0" aria-label="' + slot.label + ' LED 방향 뒤집기"><circle cx="' + rx + '" cy="' + ry + '" r="18"/><text x="' + rx + '" y="' + (ry + 7) + '" text-anchor="middle">↻</text></g>';
      }
      if (v.bubble) {
        var bx = cx, by = slot.y + 48;
        var bw = Math.max(88, v.bubble.length * 15 + 24);
        s += '<g class="bubble"><rect x="' + (bx - bw / 2).toFixed(1) + '" y="' + (by - 16) + '" width="' + bw + '" height="30" rx="15"/><text x="' + bx + '" y="' + (by + 5) + '" text-anchor="middle">' + v.bubble + '</text></g>';
      }
    } else {
      var ex = slot.x + slot.w / 2;
      var ey = slot.y + slot.h / 2;
      s += '<text class="slot-empty-label" x="' + ex + '" y="' + (ey - 2) + '" text-anchor="middle">' + slot.label + '</text>';
      s += '<text class="slot-empty-sub" x="' + ex + '" y="' + (ey + 22) + '" text-anchor="middle">' + (KIND_LABEL[slot.kind] || slot.kind) + ' 놓는 곳</text>';
      if (selectable) s += '<text class="slot-drop" x="' + ex + '" y="' + (ey + 46) + '" text-anchor="middle">👇 여기를 누르세요</text>';
    }
    s += '</g>';
    return s;
  }

  function fxOverlaySVG() {
    var fx = G.fx;
    if (fx.type !== 'explode' && fx.type !== 'trburn') return '';
    var slot = slotById(fx.slot);
    if (!slot) return '';
    var cx = slot.x + slot.w / 2, cy = slot.y + slot.h / 2;
    var s = '<g class="boom" transform="translate(' + cx + ',' + cy + ')">';
    s += '<path class="burst" d="' + starD(0, 0, 11, 52, 25) + '"/>';
    if (fx.type === 'explode') s += '<text y="10">팡!</text>';
    else s += '<text class="small-t" y="8">지지직!</text>';
    s += '</g>';
    for (var k = 0; k < 7; k++) {
      var a = (k / 7) * Math.PI * 2;
      s += '<circle class="sparklet" style="animation-delay:' + (k * 0.07).toFixed(2) + 's" cx="' + (cx + Math.cos(a) * 58).toFixed(1) + '" cy="' + (cy + Math.sin(a) * 44).toFixed(1) + '" r="4.5"/>';
    }
    for (var j = 0; j < 4; j++) {
      s += '<circle class="smoke" style="animation-delay:' + (j * 0.22).toFixed(2) + 's" cx="' + (cx - 24 + j * 16) + '" cy="' + (cy - 18) + '" r="' + (10 + (j % 2) * 4) + '"/>';
    }
    return s;
  }

  function boardSVG() {
    var L = G.L;
    var s = '';
    if (L.hasLight) s += skySVG();
    var live = wiresLive();
    var wires = (L.id === 3 && G.mode === 'series') ? L.wiresAlt : L.wires;
    s += '<g class="wires' + (live ? ' live' : '') + '">';
    wires.forEach(function (pts) {
      var d = 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
      s += '<path class="wire-edge" d="' + d + '"/><path class="wire-core" d="' + d + '"/>';
      if (live) s += '<path class="wire-flow" d="' + d + '"/>';
    });
    s += '</g>';
    s += sourceSVG(L.source, live);
    L.slots.forEach(function (slot) { s += slotSVG(slot); });
    s += fxOverlaySVG();
    return s;
  }

  function renderBoard() { el('board').innerHTML = boardSVG(); }

  /* =========================================================
     화면 렌더 (부품함 · 도구 · 스위치)
     ========================================================= */
  function remainingTray() {
    var counts = {};
    Object.keys(G.placed).forEach(function (k) {
      var id = G.placed[k];
      counts[id] = (counts[id] || 0) + 1;
    });
    var out = [];
    G.L.tray.forEach(function (id) {
      if (counts[id] > 0) counts[id] -= 1;
      else out.push(id);
    });
    return out;
  }

  function renderTray() {
    var items = remainingTray();
    var tray = el('tray');
    if (!items.length) {
      tray.innerHTML = '<p class="tray-empty">부품을 모두 놓았어요! 이제 <b>⚡ 전원 켜기</b>를 눌러 보세요.</p>';
      return;
    }
    tray.innerHTML = items.map(function (id, idx) {
      var p = PARTS[id];
      var sel = G.selected === id;
      var opt = { polarity: 'ok', bright: 0, cap: 0.55 };
      return '<button type="button" class="tray-item' + (sel ? ' selected' : '') + '" data-part="' + id + '" data-idx="' + idx + '" aria-pressed="' + sel + '" aria-label="' + p.name + ' ' + p.spec + '">' +
        '<span class="tray-ico">' + miniIcon(p, opt) + '</span>' +
        '<span class="tray-txt"><b>' + p.name + '</b><small>' + p.spec + '</small></span></button>';
    }).join('');
  }

  function updateCapGauge() {
    var fill = el('capFill'), pct = el('capPct');
    if (!fill || !pct) return;
    var v = Math.max(0, Math.min(100, G.capCharge));
    fill.style.width = v.toFixed(1) + '%';
    pct.textContent = Math.round(v) + '%';
  }

  function renderTools() {
    var L = G.L;
    var box = el('tool-extra');
    var s = '';
    if (L.hasMode) {
      s += '<span class="tool-label">연결 방법</span>';
      s += '<button type="button" class="mat-pill' + (G.mode === 'parallel' ? ' active' : '') + '" data-mode="parallel" aria-pressed="' + (G.mode === 'parallel') + '">🔀 병렬</button>';
      s += '<button type="button" class="mat-pill' + (G.mode === 'series' ? ' active' : '') + '" data-mode="series" aria-pressed="' + (G.mode === 'series') + '">━ 직렬</button>';
    }
    if (L.hasLight) {
      s += '<div class="light-ctl"><span aria-hidden="true">☀️ 낮</span>' +
        '<input id="lightRange" type="range" min="0" max="100" step="1" value="' + G.light + '" aria-label="낮과 밤 슬라이더 (왼쪽 낮, 오른쪽 밤)"' + (G.done ? ' disabled' : '') + '>' +
        '<span aria-hidden="true">🌙 밤</span><b class="light-now" id="lightNow">지금 ' + (isNight() ? '🌙 밤' : '☀️ 낮') + '</b></div>';
    }
    var hasCap = L.slots.some(function (sl) { return sl.kind === 'capacitor'; });
    if (hasCap) {
      s += '<div class="cap-gauge" aria-label="콘덴서 충전 게이지"><span>🔋 콘덴서</span><div class="cap-track"><i id="capFill"></i></div><b id="capPct">0%</b></div>';
    }
    box.innerHTML = s;
    updateCapGauge();
  }

  function renderSwitch() {
    var btn = el('btn-switch');
    var L = G.L;
    btn.hidden = !!L.switchless;
    if (L.switchless) return;
    var lab = L.switchLabels || { off: '🔘 스위치 : 꺼짐', on: '🔘 스위치 : 켜짐' };
    btn.textContent = G.switchOn ? lab.on : lab.off;
    btn.setAttribute('aria-pressed', G.switchOn ? 'true' : 'false');
    btn.classList.toggle('on', G.switchOn);
  }

  function renderAll() {
    renderBoard();
    renderTray();
    renderTools();
    renderSwitch();
  }

  function say(type, html) {
    var m = el('msg');
    m.className = 'msg ' + type;
    m.innerHTML = html;
  }

  /* =========================================================
     화면 전환
     ========================================================= */
  function showScreen(name) {
    view = name;
    el('home').hidden = name !== 'home';
    el('game').hidden = name !== 'game';
    el('lab').hidden = name !== 'lab';
    el('btn-home').hidden = name === 'home';
    el('link-top-s1').hidden = name !== 'home';
    var t = el('top-title');
    if (name === 'home') t.textContent = '2탄 전자';
    else if (name === 'lab') t.textContent = '자유 실험실';
    else if (G) t.textContent = 'Lv.' + G.L.id + ' ' + G.L.name;
    window.scrollTo(0, 0);
  }

  function renderHome() {
    var cleared = Object.keys(store.stars).length;
    var next = LEVELS.find(function (l) { return !store.stars[l.id]; });
    var btnC = el('btn-continue');
    btnC.textContent = !cleared ? '시작하기' : next ? 'Lv.' + next.id + ' 이어서 하기' : '별 더 모으기';
    var target = next || LEVELS.find(function (l) { return (store.stars[l.id] || 0) < 3; }) || LEVELS[0];
    btnC.dataset.lv = String(target.id);
    el('level-list').innerHTML = LEVELS.map(function (l) {
      var s = store.stars[l.id] || 0;
      var open = unlocked(l.id);
      var right = s ? starsHTML(s) : '<small>' + (open ? '도전하기' : '잠김') + '</small>';
      return '<li class="' + (s ? 'lit' : '') + '"><button class="lv" type="button" data-lv="' + l.id + '"' + (open ? '' : ' disabled') + ' aria-label="Lv.' + l.id + ' ' + l.name + (open ? ' 도전하기' : ' 잠김') + '">' +
        '<span class="num">' + l.id + '</span>' +
        '<span class="lv-txt"><b>' + l.icon + ' ' + l.name + '</b><small class="lv-tag">' + l.tag + '</small></span>' +
        right + '</button></li>';
    }).join('');
  }

  function starSVG(on) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l3 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.6 6 20.7l1.2-6.6L2.3 9.4l6.7-.9z" fill="' + (on ? '#ffd028' : '#d5e0dc') + '" stroke="#17332d" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }
  function starsHTML(n) {
    return '<span class="stars" role="img" aria-label="별 ' + n + '개">' + [1, 2, 3].map(function (i) { return starSVG(i <= n); }).join('') + '</span>';
  }

  /* =========================================================
     스테이지 열기 / 조작
     ========================================================= */
  function openLevel(id) {
    var L = null;
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) L = LEVELS[i];
    if (!L) return;
    cancelAnim(); clearTimeout(modalTimer); closeDlg();
    G = newRun(L);
    el('lv-chip').textContent = 'Lv.' + L.id + ' / 6';
    el('lv-name').textContent = L.icon + ' ' + L.name;
    el('lv-story').textContent = L.story;
    showScreen('game');
    renderAll();
    say('info', L.intro);
    SFX.play('open');
  }

  function goHome() {
    cancelAnim(); clearTimeout(modalTimer); closeDlg();
    showScreen('home');
    renderHome();
  }

  function onEdit() {
    cancelAnim();
    if (G.fx.type !== 'idle') G.fx = { type: 'idle' };
    if (G.L.id === 5 || G.L.id === 6) {
      G.capCharge = 0;
      if (G.L.id === 6) G.powered = false;
    }
  }

  function selectTray(partId) {
    if (G.done) { say('good', '이미 클리어했어요! <b>처음부터</b>를 누르면 다시 해 볼 수 있어요.'); return; }
    if (G.selected === partId) {
      G.selected = null;
      SFX.play('click');
      renderBoard(); renderTray();
      say('info', '선택을 취소했어요. 다른 부품을 골라 보세요.');
      return;
    }
    G.selected = partId;
    var p = PARTS[partId];
    SFX.play('select');
    renderBoard(); renderTray();
    say('info', '<b>' + p.name + '</b>(' + p.spec + ') 선택! 기판에서 <b>' + (KIND_LABEL[p.kind] || p.kind) + '</b> 자리를 눌러 놓으세요.');
  }

  function clickSlot(slotId) {
    if (!G) return;
    if (G.done) { say('good', '이미 클리어했어요! <b>처음부터</b>로 다시 해 볼 수 있어요.'); return; }
    var slot = slotById(slotId);
    if (!slot) return;
    if (G.selected) {
      var p = PARTS[G.selected];
      if (p.kind !== slot.kind) {
        SFX.play('click');
        say('warn', '여기에는 <b>' + p.name + '</b>' + josa(p.name, '을', '를') + ' 놓을 수 없어요. 이 자리는 <b>' + (KIND_LABEL[slot.kind] || slot.kind) + '</b> 자리예요.');
        return;
      }
      onEdit();
      var pid = G.selected;
      G.placed[slot.id] = pid;
      if (p.kind === 'led') G.polarity[slot.id] = G.L.defaultPolarity || 'ok';
      else delete G.polarity[slot.id];
      G.selected = null;
      SFX.play('place');
      renderAll();
      var sl = / 자리$/.test(slot.label) ? slot.label : slot.label + ' 자리';
      var msg = '<b>' + p.name + '</b>' + josa(p.name, '을', '를') + ' <b>' + sl + '</b>에 놓았어요.';
      if (p.kind === 'led') {
        msg += G.polarity[slot.id] === 'rev'
          ? ' 지금은 <b>거꾸로(＋가 오른쪽)</b> 꽂혀 있어요! 오른쪽 위 <b>↻</b> 버튼으로 다리 방향을 바꿔 보세요.'
          : ' 긴 다리(+)가 왼쪽(＋)을 향하고 있어요. <b>↻</b> 버튼으로 뒤집을 수도 있어요.';
      }
      say('info', msg);
      return;
    }
    if (G.placed[slot.id]) {
      var old = PARTS[G.placed[slot.id]];
      onEdit();
      delete G.placed[slot.id];
      delete G.polarity[slot.id];
      SFX.play('remove');
      renderAll();
      say('info', '<b>' + old.name + '</b>' + josa(old.name, '을', '를') + ' 부품함으로 돌려놓았어요.');
    } else {
      SFX.play('click');
      say('info', '<b>' + slot.label + '</b> 자리예요. 부품함에서 <b>' + (KIND_LABEL[slot.kind] || slot.kind) + '</b> 부품을 고른 뒤 눌러 주세요.');
    }
  }

  function rotateLed(slotId) {
    if (!G) return;
    if (G.done) { say('good', '이미 클리어했어요! <b>처음부터</b>로 다시 해 볼 수 있어요.'); return; }
    var pid = G.placed[slotId];
    if (!pid || PARTS[pid].kind !== 'led') return;
    onEdit();
    G.polarity[slotId] = (G.polarity[slotId] === 'rev') ? 'ok' : 'rev';
    SFX.play('rotate');
    renderAll();
    say('info', G.polarity[slotId] === 'ok'
      ? '↻ LED 방향을 돌렸어요! 긴 다리(+)가 왼쪽(＋)을 향해요 — 이제 전류가 흐를 수 있어요.'
      : '↻ LED가 거꾸로예요! 긴 다리(+)가 오른쪽을 향하면 전류가 흐르지 않아요.');
  }

  function setMode(m) {
    if (!G || !G.L.hasMode || G.done || G.mode === m) return;
    onEdit();
    G.mode = m;
    SFX.play('rotate');
    renderAll();
    if (m === 'parallel') say('info', '🔀 <b>병렬</b> 연결로 바꿨어요! 전류 길이 두 갈래로 나뉘어 각 LED에 5V가 그대로 걸려요.');
    else say('info', '━ <b>직렬</b> 연결로 바꿨어요! 전류가 한 길로만 흘러 LED 두 개가 전압을 나눠 써요.');
  }

  function toggleSwitch() {
    if (!G) return;
    if (G.done) { say('good', '이미 클리어했어요! <b>처음부터</b>로 다시 해 볼 수 있어요.'); return; }
    if (G.L.id === 5) { lv5Switch(); return; }
    G.switchOn = !G.switchOn;
    SFX.play(G.switchOn ? 'switchOn' : 'switchOff');
    renderSwitch();
    renderBoard();
    if (G.L.switchLabels) {
      say('info', G.switchOn ? '🚪 문이 열렸어요! 이제 <b>⚡ 전원 켜기</b>로 알람을 확인해요.' : '🚪 문이 닫혔어요.');
    } else {
      say('info', G.switchOn ? '🔘 스위치를 켰어요! 이제 <b>⚡ 전원 켜기</b>를 눌러요.' : '🔘 스위치를 껐어요.');
    }
  }

  function showHint() {
    if (!G || G.done) return;
    G.hintUsed = true;
    SFX.play('hint');
    say('hint', '💡 <b>힌트</b> : ' + G.L.hint);
  }

  function resetLevel() {
    if (!G) return;
    cancelAnim(); clearTimeout(modalTimer); closeDlg();
    G = newRun(G.L);
    renderAll();
    say('info', '기판을 처음 상태로 되돌렸어요. 다시 도전!');
    SFX.play('open');
  }

  /* =========================================================
     판정 도우미
     ========================================================= */
  function warn(msg) {
    SFX.play('click');
    renderBoard();
    say('warn', msg);
  }

  function badFx(type, fx, title, lines) {
    G.wrong += 1;
    fx.type = type;
    G.fx = fx;
    renderAll();
    if (type === 'explode' || type === 'trburn') SFX.play('explode');
    else if (type === 'dim' || type === 'low') SFX.play('low');
    else SFX.play('wrong');
    var html = '<b>' + title + '</b>';
    (lines || []).forEach(function (l) { if (l) html += '<br>' + l; });
    say('bad', html);
  }

  function finish(fxType, line, sfx, extraNote) {
    G.done = true;
    G.fx = { type: fxType };
    if (fxType === 'done') G.capCharge = 0;
    var stars = Math.max(1, Math.min(3, 3 - Math.min(2, G.wrong) - (G.hintUsed ? 1 : 0)));
    var prev = store.stars[G.L.id] || 0;
    if (stars > prev) { store.stars[G.L.id] = stars; writeSave(); }
    renderAll();
    say('good', line);
    if (sfx === 'alarm') { SFX.play('buzz'); setTimeout(function () { SFX.play('success'); }, 820); }
    else if (sfx === 'win') { SFX.play('success'); setTimeout(function () { SFX.play('win'); }, 540); }
    else SFX.play('success');
    clearTimeout(modalTimer);
    var L = G.L;
    modalTimer = setTimeout(function () { openModal(L, stars, line, extraNote); }, 1600);
  }

  function polarityError(slots) {
    badFx('rev', { slots: slots }, 'LED가 거꾸로 꽂혀 있어요!', [
      'LED는 한쪽 방향으로만 전류가 흘러요! 다리를 반대로 돌려 보세요.',
      '지금은 ＋(긴 다리)가 오른쪽을 향해요. LED 자리 오른쪽 위 <b>↻</b> 버튼을 눌러 방향을 바꿔요.'
    ]);
  }

  /* =========================================================
     Lv.1 ~ Lv.6 시뮬레이션
     ========================================================= */
  function pressPower() {
    if (!G) return;
    if (G.done) { SFX.play('click'); say('good', '이미 클리어했어요! <b>처음부터</b>를 누르면 다시 해 볼 수 있어요.'); return; }
    SFX.play('power');
    var id = G.L.id;
    if (id === 1) sim1();
    else if (id === 2) sim2();
    else if (id === 3) sim3();
    else if (id === 4) sim4();
    else if (id === 5) sim5();
    else if (id === 6) sim6();
  }

  /* ---------- Lv.1 ---------- */
  function sim1() {
    var pid = G.placed.led;
    if (!pid) { warn('LED 자리가 비어 있어요! 부품함에서 <b>LED</b>를 골라 LED 자리에 놓아 보세요.'); return; }
    if (!G.switchOn) { warn('스위치가 꺼져 있어요! <b>스위치</b>를 ON으로 올린 뒤 다시 시도해요.'); return; }
    if (G.polarity.led === 'rev') { polarityError(['led']); return; }
    finish('success', '3V − LED 2V = 1V! 전류가 LED를 지나 <b>노란 불이 반짝</b> 켜졌어요.', 'success');
  }

  /* ---------- Lv.2 ---------- */
  function sim2() {
    var ledId = G.placed.led, rId = G.placed.r;
    if (!ledId) { warn('LED가 없어요! 먼저 부품함에서 <b>LED</b>를 골라 LED 자리에 놓아요.'); return; }
    if (!G.switchOn) { warn('스위치가 꺼져 있어요! <b>스위치</b>를 ON으로 올려요.'); return; }
    if (G.polarity.led === 'rev') { polarityError(['led']); return; }
    var led = PARTS[ledId], V = G.L.source.v;
    if (!rId) {
      badFx('explode', { slot: 'led' }, '앗! 과전류로 LED가 팡! 터졌어요!', [
        '저항 없이 <b>' + (V - led.vf) + 'V</b>가 LED에 그대로 걸렸어요! (저항 0Ω → 순간적으로 수백 mA가 흘러요)',
        '공식: 전류 = (9V − 2V) ÷ 0Ω = ∞(무한대)! LED는 20mA 정도만 버텨요. <b>보호 저항</b>을 꼭 넣어요!'
      ]);
      return;
    }
    var R = PARTS[rId].ohms;
    var I = (V - led.vf) / R * 1000;
    if (I > LED_MAX_MA) {
      badFx('explode', { slot: 'led' }, '앗! 과전류로 LED가 팡! 터졌어요!', [
        '전류 = (' + V + 'V − 2V) ÷ ' + fmt(R) + 'Ω = <b>' + fmtNum(I) + 'mA</b>!',
        'LED가 버틸 수 있는 한도(약 ' + LED_MAX_MA + 'mA)를 넘었어요. 더 큰 저항을 골라요.'
      ]);
      return;
    }
    if (I < LED_MIN_MA) {
      badFx('dim', { slots: ['led'] }, '전류가 너무 작아서 LED가 희미해요!', [
        '전류 = (9V − 2V) ÷ ' + fmt(R) + 'Ω = <b>' + fmtNum(I) + 'mA</b>밖에 안 흘러요.',
        fmt(R) + 'Ω은 너무 커요. <b>330Ω</b>(21.2mA)이나 <b>470Ω</b>(14.9mA)을 골라 보세요!'
      ]);
      return;
    }
    finish('success', '전류 = (9V − 2V) ÷ ' + fmt(R) + 'Ω = <b>' + fmtNum(I) + 'mA</b>! LED가 선명하게 반짝 켜졌어요.', 'success');
  }

  /* ---------- Lv.3 ---------- */
  function sim3() {
    var need = [['r1', 'LED 1 저항'], ['led1', 'LED 1'], ['r2', 'LED 2 저항'], ['led2', 'LED 2']];
    var miss = need.filter(function (x) { return !G.placed[x[0]]; }).map(function (x) { return x[1]; });
    if (miss.length) { warn('아직 비어 있는 자리가 있어요: <b>' + miss.join(', ') + '</b>'); return; }
    if (!G.switchOn) { warn('스위치가 꺼져 있어요! <b>스위치</b>를 ON으로 올려요.'); return; }
    var rev = ['led1', 'led2'].filter(function (id) { return G.polarity[id] === 'rev'; });
    if (rev.length) { polarityError(rev); return; }
    var V = G.L.source.v, R1 = PARTS[G.placed.r1].ohms, R2 = PARTS[G.placed.r2].ohms;
    if (G.mode === 'series') {
      var totalR = R1 + R2;
      var remain = V - 4;
      var Is = remain / totalR * 1000;
      badFx('dim', { slots: ['led1', 'led2'] }, '직렬 연결이에요! 전압이 나뉘어 LED가 너무 어두워요.', [
        V + 'V − (LED 2V + LED 2V) = <b>' + remain + 'V</b>만 남아요. 저항 2개 합계 ' + fmt(totalR) + 'Ω → 전류 = ' + remain + 'V ÷ ' + fmt(totalR) + 'Ω ≈ <b>' + fmtNum(Is) + 'mA</b>',
        '직렬은 LED 두 개가 전압을 나눠 써요. 도구 막대에서 연결 방법을 <b>🔀 병렬</b>로 바꿔 보세요!'
      ]);
      return;
    }
    var I1 = (V - 2) / R1 * 1000, I2 = (V - 2) / R2 * 1000;
    if (I1 > LED_MAX_MA || I2 > LED_MAX_MA) {
      badFx('explode', { slot: I1 > LED_MAX_MA ? 'led1' : 'led2' }, '앗! 과전류로 LED가 팡! 터졌어요!', [
        'LED 1: ' + fmtNum(I1) + 'mA · LED 2: ' + fmtNum(I2) + 'mA — 한도(' + LED_MAX_MA + 'mA)를 넘었어요.',
        '더 큰 저항을 골라요.'
      ]);
      return;
    }
    if (I1 < LED_MIN_MA || I2 < LED_MIN_MA) {
      var dimSlot = I1 < LED_MIN_MA ? 'led1' : 'led2';
      badFx('dim', { slots: [dimSlot] }, '전류가 너무 작아서 LED 한 개가 희미해요!', [
        'LED 1: (5V − 2V) ÷ ' + fmt(R1) + 'Ω = ' + fmtNum(I1) + 'mA · LED 2: (5V − 2V) ÷ ' + fmt(R2) + 'Ω = ' + fmtNum(I2) + 'mA',
        'LED마다 <b>220Ω</b>(13.6mA)이나 <b>330Ω</b>(9.1mA) 저항을 넣어요. (' + (dimSlot === 'led1' ? 'LED 1' : 'LED 2') + '이 너무 어두워요)'
      ]);
      return;
    }
    finish('success', '병렬 성공! 각 LED에 5V가 그대로 걸려요. I₁ = 3V ÷ ' + fmt(R1) + 'Ω = <b>' + fmtNum(I1) + 'mA</b>, I₂ = 3V ÷ ' + fmt(R2) + 'Ω = <b>' + fmtNum(I2) + 'mA</b> — 두 LED가 환하게 빛나요! (전원에서 나가는 전류 합계 ' + fmtNum(I1 + I2) + 'mA)', 'success');
  }

  /* ---------- Lv.4 ---------- */
  function sim4() {
    if (!G.placed.tr) { warn('트랜지스터가 없어요! <b>NPN 트랜지스터</b>는 작은 전류로 부저와 LED를 켜는 전자 스위치예요.'); return; }
    if (!G.placed.buz) { warn('피에조 부저가 없어요! 소리를 낼 <b>부저</b>를 놓아요.'); return; }
    if (!G.placed.led) { warn('경고 LED가 없어요! <b>경고 LED</b>를 놓아요.'); return; }
    if (!G.placed.rled) { warn('경고 LED에 넣을 저항이 없어요! <b>330Ω</b>이나 <b>470Ω</b>을 놓아요.'); return; }
    if (!G.placed.rb) {
      if (G.switchOn) {
        badFx('trburn', { slot: 'tr' }, '앗! 베이스 보호 저항이 없어 트랜지스터가 탔어요!', [
          '베이스에 저항 없이 9V가 그대로 걸려 큰 전류가 흘렀어요! (베이스는 10mA 정도까지만 버텨요)',
          '<b>베이스 저항</b> 자리에 <b>1kΩ</b> 저항을 넣어 주세요.'
        ]);
      } else {
        warn('베이스 저항 자리가 비어 있어요! 스위치를 켜면 트랜지스터가 탈 수 있어요. <b>1kΩ</b> 저항을 넣어요.');
      }
      return;
    }
    if (!G.switchOn) { warn('🚪 문이 닫혀 있어요(스위치 OFF)! <b>문 열림 스위치</b>를 ON으로 올려 알람을 켜요.'); return; }
    if (G.polarity.led === 'rev') { polarityError(['led']); return; }
    var Rb = PARTS[G.placed.rb].ohms;
    var Ib = (G.L.source.v - TR_VBE) / Rb * 1000;
    if (Ib > TR_IB_MAX_MA) {
      badFx('trburn', { slot: 'tr' }, '앗! 베이스 과전류로 트랜지스터가 탔어요!', [
        '베이스 전류 = (9V − 0.7V) ÷ ' + fmt(Rb) + 'Ω = <b>' + fmtNum(Ib) + 'mA</b>! 베이스는 10mA 정도까지만 버텨요.',
        '베이스 저항 자리에는 <b>1kΩ</b>을 넣어요. (1kΩ → 8.3mA)'
      ]);
      return;
    }
    if (Ib < TR_IB_MIN_MA) {
      badFx('dim', { slots: ['tr'] }, '트랜지스터가 완전히 켜지지 않았어요!', [
        '베이스 전류 = (9V − 0.7V) ÷ ' + fmt(Rb) + 'Ω = <b>' + fmtNum(Ib) + 'mA</b>로 너무 작아요.',
        '부저가 아주 약하게만 들려요. 베이스 저항은 <b>1kΩ</b>을 골라요.'
      ]);
      return;
    }
    var Rl = PARTS[G.placed.rled].ohms;
    var Il = (G.L.source.v - 2 - TR_VCE) / Rl * 1000;
    if (Il > LED_MAX_MA) {
      badFx('explode', { slot: 'led' }, '앗! 과전류로 경고 LED가 팡! 터졌어요!', [
        'LED 전류 = (9V − 2V − 0.2V) ÷ ' + fmt(Rl) + 'Ω = <b>' + fmtNum(Il) + 'mA</b>',
        '경고 LED 저항은 <b>330Ω</b>이나 <b>470Ω</b>을 골라요.'
      ]);
      return;
    }
    if (Il < LED_MIN_MA) {
      badFx('dim', { slots: ['led'] }, '부저는 울리지만 경고 LED가 너무 어두워요!', [
        'LED 전류 = (9V − 2V − 0.2V) ÷ ' + fmt(Rl) + 'Ω = <b>' + fmtNum(Il) + 'mA</b>',
        '경고 LED 저항 자리에는 <b>330Ω</b>(20.6mA)이나 <b>470Ω</b>(14.5mA)을 골라요.'
      ]);
      return;
    }
    finish('success', '삐~! 문이 열리면 트랜지스터가 켜져 <b>부저(삐~)</b>와 <b>경고 LED(' + fmtNum(Il) + 'mA)</b>가 동시에 작동해요! 베이스 전류 ' + fmtNum(Ib) + 'mA로 트랜지스터가 완전히 켜졌어요.', 'alarm');
  }

  /* ---------- Lv.5 ---------- */
  function lv5ChargeDur() {
    var cap = G.placed.cap && PARTS[G.placed.cap];
    return cap && cap.farad >= 1000 ? 1200 : 480;
  }

  function startCapAnim(from, to, dur, onTick, onEnd) {
    cancelAnim();
    var t0 = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      G.capCharge = from + (to - from) * t;
      if (onTick) onTick(G.capCharge, t);
      renderBoard();
      updateCapGauge();
      if (t < 1) {
        anim = requestAnimationFrame(frame);
      } else {
        anim = 0;
        G.capCharge = to;
        renderBoard();
        updateCapGauge();
        if (onEnd) onEnd();
      }
    }
    anim = requestAnimationFrame(frame);
  }
  function cancelAnim() {
    if (anim) { cancelAnimationFrame(anim); anim = 0; }
  }

  function onLv5Charged() {
    G.fx = { type: 'charged' };
    renderAll();
    SFX.play('ding');
    say('good', '🔋 콘덴서 100% 충전! LED가 환하게 빛나요. 이제 <b>스위치를 OFF</b>로 내려 보세요. LED가 바로 꺼질까요?');
  }

  function sim5() {
    if (G.fx.type === 'charging') { SFX.play('click'); say('info', '🔋 콘덴서에 전기가 차오르는 중이에요… 잠깐만 기다려요!'); return; }
    if (G.fx.type === 'charged') { SFX.play('click'); say('good', '이미 100% 충전됐어요! 이제 <b>스위치를 OFF</b>로 내려 보세요. LED가 바로 꺼질까요?'); return; }
    if (G.fx.type === 'discharging') { SFX.play('click'); say('info', '콘덴서가 전기를 내보내며 LED가 서서히 꺼지는 중이에요…'); return; }
    if (!G.placed.led) { warn('LED가 없어요! <b>LED</b>를 LED 자리에 놓아요.'); return; }
    if (!G.placed.r) { warn('보호 저항이 없어요! <b>330Ω</b>이나 <b>470Ω</b>을 놓아요.'); return; }
    if (!G.placed.cap) { warn('콘덴서가 없어요! <b>콘덴서 1000μF</b>를 놓아요.'); return; }
    if (!G.switchOn) { warn('스위치가 꺼져 있어 콘덴서에 충전되지 않아요! <b>스위치</b>를 켜고 다시 시도해요.'); return; }
    if (G.polarity.led === 'rev') { polarityError(['led']); return; }
    var V = G.L.source.v, R = PARTS[G.placed.r].ohms;
    var I = (V - 2) / R * 1000;
    if (I > LED_MAX_MA) {
      badFx('explode', { slot: 'led' }, '앗! 과전류로 LED가 팡! 터졌어요!', [
        '전류 = (9V − 2V) ÷ ' + fmt(R) + 'Ω = ' + fmtNum(I) + 'mA', '더 큰 저항을 골라요.'
      ]);
      return;
    }
    if (I < LED_MIN_MA) {
      badFx('dim', { slots: ['led'] }, '전류가 너무 작아 LED가 희미하고 콘덴서도 충전되지 않아요!', [
        '전류 = (9V − 2V) ÷ ' + fmt(R) + 'Ω = ' + fmtNum(I) + 'mA', '<b>330Ω</b>이나 <b>470Ω</b> 저항을 골라요.'
      ]);
      return;
    }
    G.capCharge = 0;
    G.fx = { type: 'charging' };
    renderAll();
    SFX.play('charge');
    say('info', G.L.source.badge + ' 전원으로 ⚡ 콘덴서에 전기가 차오르고 있어요… (충전 중)');
    startCapAnim(0, 100, lv5ChargeDur(), null, onLv5Charged);
  }

  function lv5Switch() {
    var turningOn = !G.switchOn;
    if (turningOn) {
      G.switchOn = true;
      renderSwitch();
      SFX.play('switchOn');
      if (G.fx.type === 'discharging') {
        G.fx = { type: 'charging' };
        renderBoard();
        say('info', '🔘 다시 스위치를 켰어요! 콘덴서가 다시 충전되고 있어요…');
        startCapAnim(G.capCharge, 100, lv5ChargeDur(), null, onLv5Charged);
        return;
      }
      if (G.fx.type === 'charged') {
        renderBoard();
        say('good', '🔋 콘덴서는 100% 충전되어 있어요! 이제 <b>스위치를 OFF</b>로 내려 보세요.');
        return;
      }
      renderBoard();
      say('info', '🔘 스위치를 켰어요! 이제 <b>⚡ 전원 켜기</b>로 콘덴서를 충전해요.');
      return;
    }
    G.switchOn = false;
    renderSwitch();
    SFX.play('switchOff');
    if (G.fx.type === 'charging') {
      cancelAnim();
      G.capCharge = 0;
      G.fx = { type: 'idle' };
      renderAll();
      say('info', '아직 100% 충전되기 전에 스위치를 껐어요. 다시 스위치를 켜고 <b>⚡ 전원 켜기</b>로 충전해요.');
      return;
    }
    if (G.fx.type === 'charged') {
      var cap = G.placed.cap && PARTS[G.placed.cap];
      var big = !cap || cap.farad >= 1000;
      var dur = big ? 2800 : 240;
      G.fx = { type: 'discharging' };
      renderBoard();
      SFX.play('discharge');
      var lastShown = -1;
      startCapAnim(100, 0, dur, function (v) {
        var p = Math.round(v);
        if (p !== lastShown && (p % 5 === 0 || p < 12)) {
          lastShown = p;
          if (p > 8) say('good', '✨ 스위치를 꺼도 LED가 계속 켜져 있어요! 콘덴서가 전기를 내보내고 있어요 — 남은 충전 <b>' + p + '%</b>');
        }
      }, function () {
        if (big) {
          finish('done', '💡 스위치를 꺼도 LED가 <b>서서히 꺼졌어요!</b> 콘덴서(1000μF)에 저장된 전기가 LED를 잠시 더 켜 줬어요.', 'success');
        } else {
          G.wrong += 1;
          G.fx = { type: 'idle' };
          G.capCharge = 0;
          renderAll();
          SFX.play('wrong');
          say('bad', '<b>앗! 100μF 콘덴서는 용량이 작아서 스위치를 끄자마자 순식간에 꺼졌어요!</b><br>1000μF는 100μF보다 10배 큰 탱크예요. <b>1000μF</b> 콘덴서를 골라 보세요.');
        }
      });
      return;
    }
    renderBoard();
    say('info', '🔘 스위치를 껐어요. 아직 충전 전이라 LED가 바로 꺼져 있어요.');
  }

  /* ---------- Lv.6 ---------- */
  function sim6() {
    if (!G.placed.ldr) { warn('조도 센서(CdS)가 없어요! 빛을 감지할 <b>조도 센서</b>를 놓아요.'); return; }
    if (!G.placed.tr) { warn('트랜지스터가 없어요! 센서의 작은 신호로 가로등을 켜는 <b>트랜지스터</b>를 놓아요.'); return; }
    if (!G.placed.r) { warn('보호 저항이 없어요! <b>330Ω</b>이나 <b>470Ω</b>을 놓아요.'); return; }
    if (!G.placed.led) { warn('가로등 LED가 없어요! <b>가로등 LED</b>를 놓아요.'); return; }
    if (!G.placed.cap) { warn('콘덴서가 없어요! <b>콘덴서 1000μF</b>를 놓아요.'); return; }
    if (G.polarity.led === 'rev') { polarityError(['led']); return; }
    var V = G.L.source.v, R = PARTS[G.placed.r].ohms;
    var I = (V - 2 - TR_VCE) / R * 1000;
    if (I > LED_MAX_MA) {
      badFx('explode', { slot: 'led' }, '앗! 과전류로 가로등 LED가 팡! 터졌어요!', [
        '전류 = (9V − 2V − 0.2V) ÷ ' + fmt(R) + 'Ω = ' + fmtNum(I) + 'mA', '보호 저항은 <b>330Ω</b>이나 <b>470Ω</b>을 골라요.'
      ]);
      return;
    }
    if (I < LED_MIN_MA) {
      badFx('dim', { slots: ['led'] }, '전류가 너무 작아서 가로등 LED가 희미해요!', [
        '전류 = (9V − 2V − 0.2V) ÷ ' + fmt(R) + 'Ω = <b>' + fmtNum(I) + 'mA</b>',
        '보호 저항은 <b>330Ω</b>(20.6mA)이나 <b>470Ω</b>(14.5mA)을 골라요.'
      ]);
      return;
    }
    if (PARTS[G.placed.cap].farad < 1000) {
      badFx('dim', { slots: ['cap'] }, '콘덴서가 너무 작아요!', [
        '100μF는 밤에 잠깐 빛을 유지하기에 부족해요. <b>1000μF</b> 콘덴서를 골라요.'
      ]);
      return;
    }
    G.powered = true;
    eval6(true);
  }

  function eval6(fromPower) {
    if (!G || G.done) return;
    if (!isNight()) {
      G.fx = { type: 'autoDay' };
      G.capCharge = 0;
      renderAll();
      if (fromPower) {
        SFX.play('ding');
        say('info', '<b>☀️ 낮:</b> 조도 센서가 빛을 받아 트랜지스터를 꺼 두었어요. 가로등이 자동으로 꺼져 있어요 — 정상! 이제 슬라이더를 <b>🌙 밤</b>으로 내려 보세요.');
      } else {
        say('info', '<b>☀️ 낮:</b> 밝아지자 조도 센서가 가로등을 자동으로 껐어요.');
      }
      return;
    }
    var R = PARTS[G.placed.r].ohms;
    var I = (G.L.source.v - 2 - TR_VCE) / R * 1000;
    G.capCharge = 100;
    finish('nightOn', '🌙 밤이 되자 조도 센서가 어둠을 감지 → 트랜지스터 ON → <b>가로등 LED가 자동으로 켜졌어요!</b> (전류 약 ' + fmtNum(I) + 'mA · 콘덴서 100% 충전)', 'win');
  }

  function onLightInput(v) {
    if (!G || G.done) return;
    G.light = Math.max(0, Math.min(100, v));
    var now = el('lightNow');
    if (now) now.textContent = '지금 ' + (isNight() ? '🌙 밤' : '☀️ 낮');
    if (!G.powered) {
      renderBoard();
      say('info', isNight()
        ? '🌙 밤이 되었어요! <b>⚡ 전원 켜기</b>를 눌러 자동 가로등이 작동하는지 확인해 보세요.'
        : '☀️ 낮이 되었어요. 가로등이 꺼져 있어요.');
      return;
    }
    eval6(false);
  }

  /* =========================================================
     클리어 창
     ========================================================= */
  var dlg = el('dlg');

  function openDlg(html) {
    el('dlg-body').innerHTML = html;
    if (!dlg.open) dlg.showModal();
    var f = dlg.querySelector('.go, [data-act]');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeDlg() { if (dlg && dlg.open) dlg.close(); }

  function openModal(L, stars, line, note) {
    var nx = LEVELS.find(function (l) { return l.id === L.id + 1; });
    var html = '<h2>' + (L.id === 6 ? '🏮 자동 가로등 완성! 전자 박사!' : '🎉 ' + L.name + ' 성공!') + '</h2>';
    html += '<div class="win-stars" role="img" aria-label="별 ' + stars + '개">' + [1, 2, 3].map(function (i) { return starSVG(i <= stars); }).join('') + '</div>';
    html += '<p class="modal-line">' + line + '</p>';
    if (note) html += '<p class="modal-note">' + note + '</p>';
    html += '<div class="fact"><b>🔌 전자 박사 한 줄 상식</b><p>' + L.fact + '</p></div>';
    html += '<div class="dlg-foot">';
    html += '<button class="btn quiet" type="button" data-act="again" data-key="' + L.id + '">다시 하기</button>';
    if (nx) {
      html += '<button class="btn quiet" type="button" data-act="home">단계 고르기</button>';
      html += '<button class="btn go" type="button" data-act="next" data-key="' + nx.id + '">다음 단계 →</button>';
    } else {
      html += '<button class="btn go" type="button" data-act="home">단계 고르기</button>';
    }
    html += '</div>';
    openDlg(html);
    SFX.play('star');
  }

  dlg.addEventListener('click', function (ev) {
    if (ev.target === dlg) { dlg.close(); return; }
    var b = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.dataset.act, key = b.dataset.key;
    dlg.close();
    if (act === 'next' || act === 'again') { SFX.play('click'); openLevel(Number(key)); }
    else if (act === 'home') { SFX.play('click'); goHome(); }
    else if (act === 'reset') {
      store.stars = {};
      writeSave();
      renderHome();
      SFX.play('click');
      toast('기록을 지웠어요. 처음부터 다시 도전!');
    }
  });

  /* =========================================================
     자유 실험실
     ========================================================= */
  var sb = { v: 9, color: 'red', r: 330, target: 15 };

  function sbEval() {
    var col = SB_COLORS.find(function (c) { return c.id === sb.color; }) || SB_COLORS[0];
    var v = sb.v, vf = col.vf, remain = v - vf;
    var res = { col: col, remain: Math.max(0, remain), explode: false, bright: 0, i: 0, p: 0, cls: 'good', status: '', line: '' };
    if (remain <= 0) {
      res.cls = 'warn';
      res.status = '전압이 부족해 불이 안 켜져요';
      res.line = '전원 ' + v + 'V ≤ LED ' + vf + 'V → 전류가 흐르지 않아요';
      return res;
    }
    if (sb.r === 0) {
      res.explode = true;
      res.cls = 'bad';
      res.status = '저항 없이 직결 → 과전류로 팡!';
      res.line = '(' + v + 'V − ' + vf + 'V) ÷ 0Ω = ∞!';
      return res;
    }
    var I = remain / sb.r * 1000;
    res.i = I;
    res.p = remain * remain / sb.r * 1000;
    if (I > LED_MAX_MA) { res.explode = true; res.cls = 'bad'; res.status = '과전류! LED가 팡! 터져요'; }
    else if (I < LED_MIN_MA) { res.cls = 'warn'; res.status = '전류가 너무 작아 LED가 희미해요'; res.bright = 0.18; }
    else {
      res.cls = 'good';
      res.bright = Math.min(1, Math.max(0.45, I / 22));
      res.status = I > 26 ? '🔆 아주 밝아요! (조금 셈)' : '✨ 선명하게 반짝!';
    }
    var rTxt = sb.r >= 1000 ? (sb.r / 1000) + 'kΩ' : sb.r + 'Ω';
    res.line = '(' + v + 'V − ' + vf + 'V) ÷ ' + rTxt + ' = ' + fmtNum(I) + 'mA';
    return res;
  }

  function renderSbBoard(res) {
    var live = !res.explode && res.remain > 0 && res.i >= LED_MIN_MA;
    var s = '';
    var wires = [
      [[190, 175], [270, 175]],
      [[470, 175], [540, 175]],
      [[730, 175], [748, 175], [748, 330], [80, 330], [80, 240]]
    ];
    s += '<g class="wires' + (live ? ' live' : '') + '">';
    wires.forEach(function (pts) {
      var d = 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
      s += '<path class="wire-edge" d="' + d + '"/><path class="wire-core" d="' + d + '"/>';
      if (live) s += '<path class="wire-flow" d="' + d + '"/>';
    });
    s += '</g>';

    s += '<g class="source' + (live ? ' live' : '') + '"><rect class="card" x="30" y="110" width="160" height="130" rx="18"/>' +
      '<g transform="translate(110,160) scale(0.72)">' + batteryArt() + '</g>' +
      '<text class="src-label" x="110" y="212" text-anchor="middle">전원</text>' +
      '<g transform="translate(110,226)"><rect class="vbadge" x="-32" y="-12" width="64" height="24" rx="12"/><text class="vbadge-t" y="5" text-anchor="middle">' + sb.v + 'V</text></g></g>';

    var rName = sb.r === 0 ? '저항 없음!' : (sb.r >= 1000 ? (sb.r / 1000) + 'kΩ' : sb.r + 'Ω');
    s += '<g class="slot filled"><rect class="slot-box" x="270" y="110" width="200" height="130" rx="16"/>' +
      '<text class="slot-tag" x="284" y="129">저항</text>';
    if (sb.r === 0) {
      s += '<text class="part-name" x="370" y="176" text-anchor="middle">저항 없음!</text>' +
        '<text class="part-spec" x="370" y="200" text-anchor="middle">전선으로 바로 연결 (0Ω)</text>';
    } else {
      s += '<g class="ic" transform="translate(370,164) scale(0.9)">' + resistorArt({ ohms: sb.r }) + '</g>' +
        '<text class="part-name" x="370" y="207" text-anchor="middle">' + rName + ' 저항</text>' +
        '<text class="part-spec" x="370" y="225" text-anchor="middle">' + fmt(sb.r) + 'Ω</text>';
    }
    s += '</g>';

    var ledCls = res.explode ? ' fault' : (res.cls === 'warn' ? ' low' : (live ? ' live' : ''));
    s += '<g class="slot filled' + ledCls + '"><rect class="slot-box" x="540" y="105" width="190" height="140" rx="16"/>' +
      '<text class="slot-tag" x="554" y="124">LED</text>' +
      '<g class="ic" transform="translate(635,170) scale(0.86)">' + ledArt(res.col, { polarity: 'ok', bright: res.bright || 0 }) + '</g>' +
      '<text class="part-name" x="635" y="222" text-anchor="middle">' + res.col.name + ' LED</text>' +
      '<text class="part-spec" x="635" y="238" text-anchor="middle">' + res.col.vf.toFixed(1) + 'V' + (res.remain > 0 && !res.explode ? ' · ' + fmtNum(res.i) + 'mA' : '') + '</text></g>';

    if (!res.explode && res.remain > 0) {
      s += '<g class="cur-chip" transform="translate(370,292)"><rect x="-86" y="-18" width="172" height="36" rx="18"/><text y="6" text-anchor="middle">전류 I = ' + fmtNum(res.i) + ' mA</text></g>';
    }
    if (res.explode) {
      s += '<g class="boom" transform="translate(635,170)"><path class="burst" d="' + starD(0, 0, 11, 52, 25) + '"/><text y="10">팡!</text></g>';
      for (var k = 0; k < 7; k++) {
        var a = (k / 7) * Math.PI * 2;
        s += '<circle class="sparklet" style="animation-delay:' + (k * 0.07).toFixed(2) + 's" cx="' + (635 + Math.cos(a) * 58).toFixed(1) + '" cy="' + (170 + Math.sin(a) * 44).toFixed(1) + '" r="4.5"/>';
      }
    }
    el('sbBoard').innerHTML = s;
  }

  function renderLab() {
    el('sbVoltRow').innerHTML = SB_VOLTS.map(function (v) {
      return '<button type="button" class="pill' + (sb.v === v ? ' active' : '') + '" data-sb-v="' + v + '" aria-pressed="' + (sb.v === v) + '">' + v + 'V</button>';
    }).join('');
    el('sbColorRow').innerHTML = SB_COLORS.map(function (c) {
      return '<button type="button" class="pill' + (sb.color === c.id ? ' active' : '') + '" data-sb-c="' + c.id + '" aria-pressed="' + (sb.color === c.id) + '">' + c.name + ' ' + c.vf.toFixed(1) + 'V</button>';
    }).join('');
    el('sbResRow').innerHTML = SB_RES.map(function (r) {
      return '<button type="button" class="pill' + (sb.r === r.o ? ' active' : '') + '" data-sb-r="' + r.o + '" aria-pressed="' + (sb.r === r.o) + '">' + r.name + '</button>';
    }).join('');

    var res = sbEval();
    el('sbRemain').textContent = res.remain > 0 ? fmtNum(res.remain) + ' V' : '부족! (0 V)';
    el('sbCurrent').textContent = res.explode ? (sb.r === 0 ? '∞ (무한대!)' : fmtNum(res.i) + ' mA') : (res.remain > 0 ? fmtNum(res.i) + ' mA' : '0 mA');
    el('sbPower').textContent = res.explode ? '— (위험!)' : (res.remain > 0 ? fmt(Math.round(res.p)) + ' mW' : '0 mW');
    el('sbStatus').textContent = res.status;
    el('sbFormula').textContent = res.line || '—';

    var m = el('sbMsg');
    m.className = 'msg ' + res.cls;
    if (res.explode) {
      m.innerHTML = '<b>' + (sb.r === 0 ? '앗! 저항 없이 직결하면 과전류로 LED가 팡! 터져요!' : '앗! 과전류로 LED가 팡! 터져요!') + '</b> 저항을 키워 보세요. (LED 한도 약 ' + LED_MAX_MA + 'mA)';
    } else if (res.remain <= 0) {
      m.innerHTML = '<b>전압이 부족해요!</b> LED는 ' + res.col.vf + 'V가 필요한데 전원이 ' + sb.v + 'V뿐이에요.';
    } else if (res.cls === 'warn') {
      m.innerHTML = '<b>LED가 희미해요!</b> 전류가 ' + fmtNum(res.i) + 'mA밖에 안 흘러요. 저항을 줄이거나 전압을 높여 보세요.';
    } else {
      m.innerHTML = '<b>' + res.status + '</b> 전류 ' + fmtNum(res.i) + 'mA · 저항이 받는 전력 ' + fmt(Math.round(res.p)) + 'mW';
    }

    el('sbTargetVal').textContent = sb.target + ' mA';
    var tInput = el('sbTarget');
    if (tInput.value !== String(sb.target)) tInput.value = String(sb.target);
    if (res.remain > 0) {
      var need = res.remain / (sb.target / 1000);
      var pick = SB_PICK_RES[0];
      SB_PICK_RES.forEach(function (o) { if (Math.abs(o - need) < Math.abs(pick - need)) pick = o; });
      var actual = res.remain / pick * 1000;
      el('sbNeedR').textContent = fmt(Math.round(need)) + ' Ω';
      el('sbPickR').textContent = (pick >= 1000 ? (pick / 1000) + 'kΩ' : pick + 'Ω') + ' (실제 ' + fmtNum(actual) + 'mA)';
    } else {
      el('sbNeedR').textContent = '—';
      el('sbPickR').textContent = '전압이 부족해요';
    }

    renderSbBoard(res);
  }

  function openLab() {
    cancelAnim(); clearTimeout(modalTimer); closeDlg();
    showScreen('lab');
    renderLab();
    SFX.play('open');
  }

  /* =========================================================
     플로팅 계산기 (옴·전력 / LED 저항 / 사칙연산)
     ========================================================= */
  var calc = { tab: 'ohm', open: false };
  var ohm = { order: [] };
  var arith = { expr: '', result: null };

  function toggleCalc(force) {
    calc.open = (force == null) ? !calc.open : !!force;
    var p = el('calcPanel'), b = el('calcToggle');
    p.hidden = !calc.open;
    b.setAttribute('aria-expanded', calc.open ? 'true' : 'false');
    b.textContent = calc.open ? '✕ 계산기 접기' : '🧮 계산기';
    if (calc.open) {
      clampCalc();
      if (calc.tab === 'ohm') calcOhm();
      else if (calc.tab === 'led') calcLed();
      else renderCalcScreen();
    }
  }

  function setCalcTab(t) {
    calc.tab = t;
    Array.prototype.forEach.call(document.querySelectorAll('.calc-tab'), function (b) {
      var on = b.dataset.ctab === t;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['ohm', 'led', 'arith'].forEach(function (k) { el('ctab-' + k).hidden = k !== t; });
    if (t === 'ohm') calcOhm();
    else if (t === 'led') calcLed();
    else renderCalcScreen();
  }

  function numVal(str) {
    if (str === '' || str == null) return null;
    var n = Number(str);
    return (isFinite(n) && n >= 0) ? n : null;
  }

  function calcOhm() {
    var V = numVal(el('cV').value);
    var ImA = numVal(el('cI').value);
    var R = numVal(el('cR').value);
    var out = el('cOhmOut');
    var present = { v: V != null, i: ImA != null, r: R != null };
    var count = (present.v ? 1 : 0) + (present.i ? 1 : 0) + (present.r ? 1 : 0);
    if (count < 2) {
      out.innerHTML = count === 0
        ? '세 칸 중 <b>두 칸만</b> 채워 보세요.<br>예) 전압 9V · 저항 330Ω → 전류와 전력을 계산!'
        : '한 칸 더 입력하면 나머지와 전력을 계산해 줄게요!';
      return;
    }
    var inputs = ohm.order.filter(function (k) { return present[k]; });
    if (inputs.length < 2) inputs = ['v', 'i', 'r'].filter(function (k) { return present[k]; });
    var use = inputs.slice(-2);
    var has = function (k) { return use.indexOf(k) >= 0; };
    var v = V, i = ImA, r = R, computed = '';
    if (has('v') && has('i')) {
      if (!(i > 0)) { out.innerHTML = '<span class="co-warn">전류가 0mA면 저항을 계산할 수 없어요.</span>'; return; }
      r = v / (i / 1000); computed = 'r';
    } else if (has('v') && has('r')) {
      if (!(r > 0)) { out.innerHTML = '<span class="co-warn">저항이 0Ω이면 전류가 무한대(과전류 팡!)예요. 1Ω 이상 넣어 주세요.</span>'; return; }
      i = v / r * 1000; computed = 'i';
    } else {
      v = (i / 1000) * r; computed = 'v';
    }
    var iA = i / 1000, pW = v * iA;
    var html = '';
    if (computed === 'v') html += '<span class="co-big">전압 V = ' + fmtNum(v) + ' V</span>';
    if (computed === 'i') html += '<span class="co-big">전류 I = ' + fmtNum(i) + ' mA</span>';
    if (computed === 'r') html += '<span class="co-big">저항 R = ' + fmtNum(r) + ' Ω</span>';
    html += '<span class="co-line">V = <b>' + fmtNum(v) + ' V</b></span>';
    html += '<span class="co-line">I = <b>' + fmtNum(i) + ' mA</b> (= ' + trimNum(iA, 4) + ' A)</span>';
    html += '<span class="co-line">R = <b>' + fmtNum(r) + ' Ω</b></span>';
    html += '<span class="co-line">P = V × I = <b>' + trimNum(pW, 3) + ' W</b> (= ' + fmt(Math.round(pW * 1000)) + ' mW)</span>';
    html += '<span class="co-line" style="color:#4b655e">' + (computed === 'r'
      ? 'R = V ÷ I = ' + fmtNum(v) + 'V ÷ ' + trimNum(iA, 4) + 'A'
      : computed === 'i'
        ? 'I = V ÷ R = ' + fmtNum(v) + 'V ÷ ' + fmtNum(r) + 'Ω'
        : 'V = I × R = ' + trimNum(iA, 4) + 'A × ' + fmtNum(r) + 'Ω') + '</span>';
    out.innerHTML = html;
  }

  function calcLed() {
    var vSrc = numVal(el('cLedV').value);
    var vLed = numVal(el('cLedVf').value);
    var mA = numVal(el('cLedMa').value);
    var out = el('cLedOut');
    if (vSrc == null || vLed == null || mA == null) { out.innerHTML = '세 칸을 모두 채워 주세요.'; return; }
    var remain = vSrc - vLed;
    if (remain <= 0) { out.innerHTML = '<span class="co-warn">전원 전압이 LED 전압보다 높아야 불이 켜져요! (전원 ' + fmtNum(vSrc) + 'V ≤ LED ' + fmtNum(vLed) + 'V)</span>'; return; }
    if (!(mA > 0)) { out.innerHTML = '<span class="co-warn">목표 전류는 0mA보다 커야 해요!</span>'; return; }
    var needR = remain / (mA / 1000);
    var pick = SB_PICK_RES[0];
    SB_PICK_RES.forEach(function (o) { if (Math.abs(o - needR) < Math.abs(pick - needR)) pick = o; });
    var actual = remain / pick * 1000;
    var pW = remain * (actual / 1000);
    var status;
    if (actual > LED_MAX_MA) status = '<span class="co-warn">' + fmtNum(actual) + 'mA → 과전류! 더 큰 저항을 골라요</span>';
    else if (actual < LED_MIN_MA) status = '<span class="co-warn">' + fmtNum(actual) + 'mA → 너무 어두워요</span>';
    else status = '✨ 적정! LED가 선명하게 빛나요';
    var html = '';
    html += '<span class="co-big">필요한 저항 = ' + fmtNum(needR) + ' Ω</span>';
    html += '<span class="co-line">(' + fmtNum(vSrc) + 'V − ' + fmtNum(vLed) + 'V) ÷ ' + trimNum(mA / 1000, 4) + 'A = ' + fmtNum(needR) + 'Ω</span>';
    html += '<span class="co-line">가까운 표준 저항 → <b>' + (pick >= 1000 ? (pick / 1000) + 'kΩ' : pick + 'Ω') + '</b></span>';
    html += '<span class="co-line">그 저항을 쓰면 전류 = <b>' + fmtNum(actual) + ' mA</b> (' + status + ')</span>';
    html += '<span class="co-line">저항 전력 ≈ ' + fmt(Math.round(pW * 1000)) + ' mW → ' + (pW <= 0.25 ? '1/4W(250mW) 저항이면 충분!' : '1/2W 이상 저항을 골라요!') + '</span>';
    out.innerHTML = html;
  }

  function fmtCalcResult(v) {
    var r = Math.round(v * 1e10) / 1e10;
    return String(r);
  }
  function evalExpr(expr) {
    var s = expr.replace(/×/g, '*').replace(/÷/g, '/');
    if (!/^[0-9+\-*/(). ]*$/.test(s) || !s) return null;
    var open = 0;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '(') open++;
      else if (s[i] === ')') { open--; if (open < 0) return null; }
    }
    if (open > 0) s += new Array(open + 1).join(')');
    s = s.replace(/[+\-*/.]+$/, '');
    if (!s) return null;
    try {
      var v = Function('"use strict"; return (' + s + ');')();
      if (typeof v !== 'number' || !isFinite(v)) return null;
      return v;
    } catch (e) { return null; }
  }
  function renderCalcScreen() {
    var disp = (arith.result != null) ? arith.result : (arith.expr || '0').replace(/\*/g, '×').replace(/\//g, '÷');
    el('calcScreen').textContent = disp;
  }
  function pressCalcKey(k) {
    if (k === 'C') { arith.expr = ''; arith.result = null; }
    else if (k === 'back') {
      if (arith.result != null) { arith.result = null; arith.expr = ''; }
      else arith.expr = arith.expr.slice(0, -1);
    } else if (k === '=') {
      if (!arith.expr) return;
      var val = evalExpr(arith.expr);
      if (val == null) { arith.result = '오류'; }
      else { arith.result = fmtCalcResult(val); arith.expr = String(val); }
    } else {
      if (arith.result != null) {
        if ('+-*/'.indexOf(k) >= 0) arith.expr = String(arith.expr);
        else arith.expr = '';
        arith.result = null;
      }
      arith.expr += k;
    }
    renderCalcScreen();
  }

  var calcDrag = null;
  function moveCalc(x, y) {
    var panel = el('calcPanel');
    var w = panel.offsetWidth, h = panel.offsetHeight;
    var maxX = Math.max(4, window.innerWidth - w - 4);
    var maxY = Math.max(4, window.innerHeight - h - 4);
    x = Math.max(4, Math.min(maxX, x));
    y = Math.max(4, Math.min(maxY, y));
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
  }
  function clampCalc() {
    var panel = el('calcPanel');
    if (panel.hidden || !panel.style.left) return;
    var r = panel.getBoundingClientRect();
    moveCalc(r.left, r.top);
  }
  function initCalcDrag() {
    var head = el('calcHead'), panel = el('calcPanel');
    head.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('#calcClose')) return;
      var r = panel.getBoundingClientRect();
      calcDrag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      panel.style.left = r.left + 'px';
      panel.style.top = r.top + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      try { head.setPointerCapture(e.pointerId); } catch (err) {}
    });
    head.addEventListener('pointermove', function (e) {
      if (!calcDrag || e.pointerId !== calcDrag.id) return;
      moveCalc(e.clientX - calcDrag.dx, e.clientY - calcDrag.dy);
    });
    head.addEventListener('pointerup', function () { calcDrag = null; });
    head.addEventListener('pointercancel', function () { calcDrag = null; });
    window.addEventListener('resize', clampCalc);
  }

  /* =========================================================
     토스트 · 소리
     ========================================================= */
  function toast(text) {
    var t = el('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2800);
  }
  function updateSoundBtn() {
    var b = el('btn-sound');
    b.textContent = store.sound ? '소리 켜짐' : '소리 꺼짐';
    b.setAttribute('aria-pressed', store.sound ? 'true' : 'false');
  }
  function toggleSound() {
    store.sound = !store.sound;
    SFX.setEnabled(store.sound);
    writeSave();
    updateSoundBtn();
    if (store.sound) SFX.play('click');
  }

  /* =========================================================
     이벤트 연결
     ========================================================= */
  function bindEvents() {
    document.addEventListener('pointerdown', function () { SFX.unlock(); }, { once: true });

    el('btn-home').addEventListener('click', function () { SFX.play('click'); goHome(); });
    el('btn-continue').addEventListener('click', function () {
      SFX.play('click');
      openLevel(Number(el('btn-continue').dataset.lv) || 1);
    });
    el('level-list').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-lv]') : null;
      if (!b || b.disabled) return;
      openLevel(Number(b.dataset.lv));
    });
    el('btn-lab').addEventListener('click', openLab);
    el('btn-reset').addEventListener('click', function () {
      SFX.play('click');
      openDlg('<h2>기록을 지울까요?</h2><p style="margin-top:6px;font-size:15px;color:#4b655e">모은 별과 진행도가 모두 지워져요.</p><div class="dlg-foot"><button class="btn quiet" type="button" data-act="close">취소</button><button class="btn danger" type="button" data-act="reset">지우기</button></div>');
    });

    el('btn-sound').addEventListener('click', toggleSound);

    var board = el('board');
    board.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-rot],[data-slot]') : null;
      if (!t) return;
      if (t.hasAttribute('data-rot')) rotateLed(t.getAttribute('data-rot'));
      else clickSlot(t.getAttribute('data-slot'));
    });
    board.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target.closest ? e.target.closest('[data-rot],[data-slot]') : null;
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute('data-rot')) rotateLed(t.getAttribute('data-rot'));
      else clickSlot(t.getAttribute('data-slot'));
    });

    el('tray').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-part]') : null;
      if (b) selectTray(b.getAttribute('data-part'));
    });

    el('tool-extra').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-mode]') : null;
      if (b) setMode(b.getAttribute('data-mode'));
    });
    el('tool-extra').addEventListener('input', function (e) {
      if (e.target && e.target.id === 'lightRange') onLightInput(Number(e.target.value));
    });

    el('btn-switch').addEventListener('click', toggleSwitch);
    el('btn-power').addEventListener('click', pressPower);
    el('btn-hint').addEventListener('click', showHint);
    el('btn-clear').addEventListener('click', resetLevel);

    // 자유 실험실
    el('sbVoltRow').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sb-v]') : null;
      if (!b) return;
      sb.v = Number(b.getAttribute('data-sb-v')); SFX.play('select'); renderLab();
    });
    el('sbColorRow').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sb-c]') : null;
      if (!b) return;
      sb.color = b.getAttribute('data-sb-c'); SFX.play('select'); renderLab();
    });
    el('sbResRow').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sb-r]') : null;
      if (!b) return;
      sb.r = Number(b.getAttribute('data-sb-r')); SFX.play('select'); renderLab();
    });
    el('sbTarget').addEventListener('input', function (e) {
      sb.target = Number(e.target.value); renderLab();
    });
    el('btn-sb-clear').addEventListener('click', function () {
      sb.v = 9; sb.color = 'red'; sb.r = 330; sb.target = 15;
      SFX.play('click'); renderLab();
    });

    // 플로팅 계산기
    el('calcToggle').addEventListener('click', function () { SFX.play('click'); toggleCalc(); });
    el('calcClose').addEventListener('click', function () { SFX.play('click'); toggleCalc(false); });
    document.querySelector('.calc-tabs').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ctab]') : null;
      if (!b) return;
      SFX.play('click'); setCalcTab(b.getAttribute('data-ctab'));
    });
    [['cV', 'v'], ['cI', 'i'], ['cR', 'r']].forEach(function (pair) {
      el(pair[0]).addEventListener('input', function (e) {
        var key = pair[1];
        ohm.order = ohm.order.filter(function (k) { return k !== key; });
        if (e.target.value !== '') ohm.order.push(key);
        calcOhm();
      });
    });
    ['cLedV', 'cLedVf', 'cLedMa'].forEach(function (id) {
      el(id).addEventListener('input', calcLed);
    });
    el('calcKeys').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-k]') : null;
      if (!b) return;
      SFX.play('click');
      pressCalcKey(b.getAttribute('data-k'));
    });
    initCalcDrag();
  }

  /* =========================================================
     시작
     ========================================================= */
  function init() {
    loadSave();
    SFX.setEnabled(store.sound);
    updateSoundBtn();
    bindEvents();
    renderHome();
    showScreen('home');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
