/* 부품 그림 — 가운데가 (0,0), 가로 68 × 세로 50 안에 그린 SVG 조각.
 * .glow 는 켜졌을 때만 보이고, .spin/.belt/.blink 는 켜졌을 때 움직인다 (css/style.css) */
(function () {
  'use strict';
  const S = 'stroke="#17332d" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const r = (x, y, w, h, f, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 2}" fill="${f}" ${S}/>`;
  const p = (d, f) => `<path d="${d}" fill="${f || 'none'}" ${S}/>`;
  const c = (x, y, q, f, k) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${k ? `class="${k}"` : ''} ${S}/>`;
  const glow = (x, y, q) => `<circle class="glow" cx="${x}" cy="${y}" r="${q}" fill="#ffd028"/>`;
  const win = (x, y, w, h) => `<rect class="win" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" ${S}/>`;
  const gear = (x, y) => `<g transform="translate(${x} ${y})"><g class="spin">${c(0, 0, 11, '#8fb7d9')}${p('M-7 0H7M0 -7V7')}</g></g>`;

  const ART = {
    plant: () => r(-30, -2, 60, 26, '#dfe9e6') + p('M-26 -2 -23 -22H-11L-8 -2Z', '#b9cdc7') + p('M-4 -2 -1 -22H11L14 -2Z', '#b9cdc7') +
      `<g class="steam"><circle cx="-17" cy="-25" r="5" fill="#fff"/><circle cx="5" cy="-25" r="5" fill="#fff"/></g>` + p('M21 1 12 13h6l-3 9 10-12h-6z', '#ffd028'),
    transformer: () => r(-22, -16, 44, 38, '#b9cdc7', 5) + p('M-13 -16V-24M0 -16V-24M13 -16V-24') + [-10, -2, 6, 14].map((y) => p(`M-15 ${y}q5 -5 10 0`) + p(`M5 ${y}q5 -5 10 0`)).join('') + p('M0 -11V17'),
    panel: (s) => r(-24, -23, 48, 46, '#eef4f2', 4) + r(-9, -15, 18, 30, '#fff', 3) +
      (s === 'trip' ? r(-6, 2, 12, 10, '#e5432d') : r(-6, -12, 12, 10, '#2c9c6a')) + p('M-17 -12V12M17 -12V12'),
    lamp: () => glow(0, -4, 27) + `<circle class="bulb" cx="0" cy="-5" r="16" ${S}/>` + p('M-5 -3 -2 -8 2 -3 5 -8') + r(-7, 10, 14, 11, '#b9cdc7'),
    fan: () => p('M0 8V20M-12 22H12') + c(0, -5, 18, '#e8f4fb') + `<g transform="translate(0 -5)"><g class="spin">${[0, 120, 240].map((a) => `<path transform="rotate(${a})" d="M0 0C-8 -5 -6 -15 2 -14 7 -12 5 -4 0 0Z" fill="#5aa9dd" ${S}/>`).join('')}</g></g>` + c(0, -5, 3, '#fff'),
    tv: () => r(-29, -20, 58, 36, '#2b3b38', 4) + `<rect class="win" x="-24" y="-15" width="48" height="26" rx="2"/>` + p('M-10 22H10M0 16V22'),
    microwave: () => r(-31, -18, 62, 38, '#dfe9e6', 4) + win(-25, -12, 34, 26) + c(20, -6, 4, '#fff') + p('M16 6H24M16 12H24'),
    kettle: () => `<g class="steam"><circle cx="-16" cy="-20" r="4" fill="#fff"/><circle cx="-22" cy="-26" r="3" fill="#fff"/></g>` + p('M-14 20 -10 -12H10L14 20Z', '#f08a6b') + p('M-11 -4 -21 -10') + p('M11 -6C26 -8 26 14 13 13') + p('M-6 -12q6 -8 12 0', '#fff'),
    fridge: () => r(-17, -25, 34, 49, '#e8f4fb', 4) + p('M-17 -6H17M-10 -17V-11M-10 1V9') + glow(9, -16, 7) + c(9, -16, 2.5, '#2c9c6a'),
    house: () => r(-22, -4, 44, 28, '#fff3d1') + p('M-29 -3 0 -25 29 -3Z', '#e07a5f') + win(-16, 3, 11, 11) + win(5, 3, 11, 11),
    house2: () => r(-22, -8, 44, 32, '#e8f4fb') + p('M-26 -8 -18 -23H18L26 -8Z', '#4d86b8') + win(-16, -1, 11, 11) + win(5, -1, 11, 11),
    school: () => r(-32, -6, 64, 30, '#fbe3c8') + r(-10, -18, 20, 42, '#fff3d1') + p('M0 -18V-27H10V-22H0', '#e5432d') + win(-26, 0, 9, 9) + win(17, 0, 9, 9) + win(-4.5, -11, 9, 9) + r(-5, 10, 10, 14, '#8a6a4a'),
    conveyor: () => gear(-19, 9) + gear(19, 9) + `<path class="belt" d="M-19 -2H19M19 20H-19" fill="none" stroke="#17332d" stroke-width="5" stroke-dasharray="6 4"/>` + `<g class="ride">${r(-9, -23, 18, 17, '#d9a066')}${p('M0 -23V-16')}</g>`,
    blower: () => r(-25, -22, 50, 44, '#cfdcd8', 6) + c(0, 0, 18, '#fff') + `<g class="spin">${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M0 0C-7 -4 -5 -15 2 -14 6 -11 4 -4 0 0Z" fill="#8fb7d9" ${S}/>`).join('')}</g>`,
    control: () => r(-27, -22, 54, 44, '#cfdcd8', 4) + win(-20, -15, 40, 14) + c(-13, 11, 4.5, '#2c9c6a', 'blink') + c(0, 11, 4.5, '#ffd028', 'blink b2') + c(13, 11, 4.5, '#e5432d', 'blink b3'),
    signal: () => glow(0, -2, 26) + r(-10, -25, 20, 42, '#2b3b38', 6) + `<circle class="blink" cx="0" cy="-15" r="5.5" fill="#ff6b4d"/><circle class="blink b2" cx="0" cy="-3" r="5.5" fill="#ffd028"/><circle class="blink b3" cx="0" cy="9" r="5.5" fill="#4fd394"/>` + p('M0 17V23')
  };
  window.Art = (kind, state) => (ART[kind] || ART.lamp)(state);
})();
