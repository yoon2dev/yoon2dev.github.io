/* 2탄 전자: 콘덴서 회로 계산. 화면과 상관없이 숫자만 계산한다.
 *   전지 ─ 충전 저항(rc) ─┬─ LED 저항(rl) ─ LED
 *                        콘덴서(c)
 * sw: 'charge' 전지→콘덴서, 'use' 콘덴서→LED, 'both' 셋 다 연결, 'off' 끊김
 * 단순화: LED 는 2V 를 쓰고 나머지 전압은 저항이 맡는다. 전지·전선 저항, 콘덴서 누설은 없다. */
(function (root) {
  'use strict';
  const LED_V = 2, LIT = 0.0005, GOOD = 0.01, BURN = 0.03, STEP = 0.0005;
  const fresh = () => ({ t: 0, v: 0, il: 0, ic: 0, burnt: false });
  const source = (P, t) => (P.pulse && t % 0.5 >= 0.25 ? 0 : P.vs); // 손발전기는 1초에 두 번 끊긴다

  function step(S, P, sw, dt) {
    const C = P.capOk === false ? 0 : ((P.c || 0) + (P.c2 || 0)) * 1e-6;
    const ch = sw === 'charge' || sw === 'both', use = (sw === 'use' || sw === 'both') && P.ledOk !== false;
    for (let n = Math.max(1, Math.round(dt / STEP)); n > 0; n--) {
      const src = ch ? source(P, S.t) : 0;
      if (C > 0) {
        S.ic = ch ? Math.max(0, (src - S.v) / P.rc) : 0;
        S.il = use && !S.burnt ? Math.max(0, (S.v - LED_V) / P.rl) : 0;
        S.v = Math.max(0, S.v + (S.ic - S.il) * STEP / C);
      } else { // 콘덴서가 없으면 전기를 모아 둘 곳이 없다
        S.il = S.ic = sw === 'both' && use && !S.burnt ? Math.max(0, (src - LED_V) / ((P.rc || 0) + P.rl)) : 0;
        S.v = sw === 'both' ? src - S.ic * (P.rc || 0) : 0;
      }
      if (S.il > BURN) S.burnt = true;
      S.t += STEP;
    }
    return S;
  }
  root.Cap = { LED_V, LIT, GOOD, BURN, STEP, fresh, step };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Cap;
})(typeof window !== 'undefined' ? window : globalThis);
