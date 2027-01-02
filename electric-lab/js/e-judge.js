/* 2탄: 목표를 이뤘는지 본다. update 를 부를 때마다 'win' / { fail: 글 } / null 을 돌려준다. */
(function (root) {
  'use strict';
  const C = typeof require !== 'undefined' ? require('./e-engine.js') : root.Cap;
  const sec = (n) => (Math.round(n * 10) / 10).toLocaleString('ko-KR') + '초';
  function make(goal) { return { goal, hold: 0, lit: 0, armed: false, prev: 'off', chargeT: 0, flicker: 0, wasLit: false, done: false }; }
  function update(J, S, sw, dt) {
    const g = J.goal; if (!g || J.done) return null;
    const end = (r) => { J.done = true; return r; };
    if (S.burnt) return end({ fail: 'LED가 견디지 못하고 망가졌어요. 전류가 30mA를 넘었어요. 더 큰 저항이 필요해요.' });
    if (g.type === 'glow') {
      J.hold = S.il >= C.GOOD ? J.hold + dt : 0;
      J.on = sw === 'both' ? (J.on || 0) + dt : 0;
      if (J.hold >= g.hold) return end('win');
      if (J.on > 1.2) return end({ fail: S.il > 0 ? 'LED가 너무 어두워요. 저항이 너무 커서 전류가 조금만 흘러요.' : 'LED가 안 켜져요. 방향이 반대인 것 같아요.' });
      return null;
    }
    if (g.type === 'steady') {
      if (sw !== 'both') { J.hold = 0; J.flicker = 0; J.wasLit = false; return null; }
      const lit = S.il >= C.LIT;
      if (lit) { J.hold += dt; J.wasLit = true; } else { if (J.wasLit) J.flicker++; J.hold = 0; J.wasLit = false; }
      if (J.hold >= g.hold) return end('win');
      if (J.flicker >= 4) return end({ fail: 'LED가 자꾸 깜빡여요. 끊긴 사이를 메워 줄 만큼 큰 콘덴서가 필요해요.' });
      return null;
    }
    // last, flash: 충전했다가 쓰기
    if (sw === 'charge') {
      J.chargeT += dt;
      if (S.v >= g.full && !J.armed) { J.armed = true; J.took = J.chargeT; }
      J.lit = 0; J.prev = sw;
      if (g.within && !J.armed && J.chargeT > g.within) return end({ fail: `10초가 지났는데 아직 ${S.v.toFixed(1)}V예요. 더 빨리 충전해야 해요.` });
      return null;
    }
    if (sw === 'use') {
      if (!J.armed) { const first = J.prev !== 'use'; J.prev = 'use'; return first ? { note: `먼저 ${g.full}V가 넘게 충전해 주세요.` } : null; }
      J.prev = 'use';
      const on = S.il >= (g.type === 'flash' ? C.GOOD : C.LIT);
      if (on) { J.lit += dt; if (g.max === 99 && J.lit >= g.min) return end('win'); return null; }
      const t = J.lit;
      if (t >= g.min && (!g.max || t <= g.max)) return end('win');
      return end({ fail: t < g.min ? `${sec(t)} 만에 꺼졌어요. 목표보다 짧아요.` : `${sec(t)}나 켜졌어요. 목표보다 길어요.` });
    }
    J.prev = sw; return null;
  }
  root.CapJudge = { make, update };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CapJudge;
})(typeof window !== 'undefined' ? window : globalThis);
