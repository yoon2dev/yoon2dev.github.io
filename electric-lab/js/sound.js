/* 효과음 — 소리 파일 없이 브라우저가 직접 만든다 */
(function () {
  'use strict';
  let ctx = null, on = true, hum = null;
  function ac() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!on || !A) return null;
    try { ctx = ctx || new A(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; }
  }
  function tone(freq, at, len, type, vol, to) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function noise(at, len, vol, freq) {
    const c = ac(); if (!c) return;
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq || 2000; g.gain.value = vol || 0.2;
    s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + at);
  }
  function stopHum() { if (hum) { try { hum.stop(); } catch (e) { /* 이미 멈춤 */ } hum = null; } }
  window.Sound = {
    get on() { return on; },
    set(v) { on = v; if (!v) stopHum(); },
    tap() { tone(520, 0, 0.06, 'triangle', 0.08); },
    plug() { tone(300, 0, 0.07, 'square', 0.05); tone(620, 0.06, 0.09, 'triangle', 0.1); },
    cut() { tone(420, 0, 0.12, 'triangle', 0.08, 180); },
    power() { noise(0, 0.04, 0.3, 900); tone(90, 0.03, 0.5, 'sawtooth', 0.04, 220); },
    trip() { noise(0, 0.05, 0.7, 1400); tone(160, 0, 0.14, 'square', 0.16, 60); },
    spark() { for (let i = 0; i < 5; i++) noise(i * 0.09, 0.06, 0.28, 3200 + i * 300); },
    buzz() {
      stopHum(); const c = ac(); if (!c) return;
      const g = c.createGain(); hum = c.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 120;
      g.gain.setValueAtTime(0.05, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.9);
      hum.connect(g).connect(c.destination); hum.start(); hum.stop(c.currentTime + 0.95);
    },
    right() { tone(660, 0, 0.1, 'triangle', 0.12); tone(880, 0.09, 0.16, 'triangle', 0.12); },
    wrong() { tone(260, 0, 0.16, 'triangle', 0.1, 200); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.13)); }
  };
})();
