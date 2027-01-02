// 효과음. 원본은 Roblox 허가 음원(APM, Pro Sound Effects) 번호를 쓰는데 웹에서는 쓸 수 없어서,
// 파일 없이 브라우저가 직접 만드는 짧고 밝은 소리로 바꿨다 (무서운 소리 없음).
let ctx = null;
let muted = localStorage.getItem('kt-mute') === '1';
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; localStorage.setItem('kt-mute', muted ? '1' : '0'); return muted; }
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
function tone(freq, start, dur, type = 'sine', vol = 0.15) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}
const SONGS = {
  wave: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.2]], // 웨이브 시작: 밝은 세 음
  clear: [[1318, 0, 0.08, 'triangle'], [1568, 0.07, 0.08, 'triangle'], [2093, 0.14, 0.18, 'triangle']], // 동전 짤랑
  victory: [[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.15], [1046, 0.45, 0.45], [784, 0.62, 0.12], [1046, 0.75, 0.6]],
  build: [[392, 0, 0.08, 'square', 0.06], [587, 0.07, 0.12, 'square', 0.06]],
  swing: [[880, 0, 0.05, 'triangle', 0.05]],
  bow: [[1200, 0, 0.05, 'sine', 0.05], [700, 0.03, 0.05, 'sine', 0.04]],
  orb: [[880, 0, 0.1], [1175, 0.08, 0.1], [1568, 0.16, 0.2]],
  join: [[660, 0, 0.1], [880, 0.1, 0.16]],
  bonk: [[300, 0, 0.08, 'triangle', 0.08]],
};
export function sfx(name) {
  if (muted || !ctx) return;
  const s = SONGS[name];
  if (!s) return;
  for (const [f, t, d, type, v] of s) tone(f, t, d, type, v);
}
