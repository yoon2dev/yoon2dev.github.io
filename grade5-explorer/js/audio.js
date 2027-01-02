/* 5학년 탐험대! — 🔊 Web Audio 효과음 (외부 오디오 파일 0개, 합성음) */
(function () {
  'use strict';

  var ctx = null;
  var enabled = true;

  function getCtx() {
    if (typeof window === 'undefined') return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e2) {}
    }
    return ctx;
  }

  function tone(freq, delay, dur, type, vol, slideTo) {
    var c = getCtx();
    if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
  }

  var PATTERNS = {
    click: function () { tone(520, 0, 0.05, 'triangle', 0.045); },
    select: function () { tone(660, 0, 0.07, 'triangle', 0.05); },
    flip: function () { tone(440, 0, 0.06, 'sine', 0.05, 560); },
    correct: function () {
      tone(659, 0, 0.09, 'triangle', 0.08);
      tone(880, 0.075, 0.09, 'triangle', 0.08);
      tone(1175, 0.15, 0.16, 'triangle', 0.08);
    },
    wrong: function () {
      tone(240, 0, 0.16, 'sawtooth', 0.055, 170);
      tone(170, 0.14, 0.18, 'sawtooth', 0.045, 120);
    },
    star: function () {
      tone(1319, 0, 0.12, 'sine', 0.07);
      tone(1760, 0.08, 0.18, 'sine', 0.06);
    },
    unlock: function () {
      tone(523, 0, 0.1, 'triangle', 0.07);
      tone(659, 0.09, 0.1, 'triangle', 0.07);
      tone(784, 0.18, 0.1, 'triangle', 0.07);
      tone(1047, 0.27, 0.22, 'triangle', 0.08);
      tone(1568, 0.36, 0.25, 'sine', 0.05);
    },
    finish: function () {
      tone(523, 0, 0.12, 'triangle', 0.08);
      tone(659, 0.11, 0.12, 'triangle', 0.08);
      tone(784, 0.22, 0.12, 'triangle', 0.08);
      tone(1047, 0.33, 0.2, 'triangle', 0.09);
      tone(1319, 0.46, 0.32, 'sine', 0.07);
    },
    hint: function () { tone(880, 0, 0.06, 'sine', 0.04); }
  };

  function play(name) {
    if (!enabled) return;
    var fn = PATTERNS[name];
    if (fn) fn();
  }

  window.G5_SOUND = {
    play: play,
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; }
  };
})();
