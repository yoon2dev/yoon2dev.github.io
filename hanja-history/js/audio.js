/* =========================================================
   조선 실록 한자 수사대 — Web Audio 효과음 (외부 파일 없음)
   브라우저 자동재생 정책 때문에 첫 사용자 동작 이후에 초기화됩니다.
   ========================================================= */
(function () {
  'use strict';

  var ctx = null;
  var enabled = true;

  function getCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, peak) {
    var c = getCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      var osc = c.createOscillator();
      var gain = c.createGain();
      var t0 = c.currentTime + (startOffset || 0);
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak || 0.06, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.03);
    } catch (e) { /* 소리 실패는 게임 진행에 영향 없음 */ }
  }

  function sequence(notes, type, peak) {
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i][0], notes[i][1], notes[i][2], type || 'triangle', peak || 0.06);
    }
  }

  var SOUNDS = {
    click: function () { tone(520, 0, 0.06, 'sine', 0.045); },
    select: function () { tone(660, 0, 0.07, 'triangle', 0.05); },
    correct: function () { sequence([[659.25, 0, 0.11], [880, 0.09, 0.16]], 'triangle', 0.07); },
    wrong: function () { sequence([[233.08, 0, 0.14], [185, 0.12, 0.22]], 'sawtooth', 0.045); },
    hint: function () { tone(783.99, 0, 0.09, 'sine', 0.05); },
    star: function () { sequence([[880, 0, 0.07], [1174.66, 0.06, 0.12]], 'sine', 0.055); },
    stamp: function () { tone(146.83, 0, 0.16, 'square', 0.04); tone(110, 0.02, 0.2, 'sine', 0.06); },
    finish: function () { sequence([[523.25, 0, 0.12], [659.25, 0.11, 0.12], [783.99, 0.22, 0.12], [1046.5, 0.33, 0.3]], 'triangle', 0.07); },
    graduate: function () { sequence([[783.99, 0, 0.1], [987.77, 0.08, 0.1], [1174.66, 0.16, 0.22]], 'sine', 0.06); }
  };

  window.Sfx = {
    setEnabled: function (v) {
      enabled = !!v;
      if (!enabled && ctx) {
        try { if (ctx.state === 'running') ctx.suspend(); } catch (e) {}
      } else if (enabled && ctx) {
        try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
      }
    },
    isEnabled: function () { return enabled; },
    play: function (name) {
      if (!enabled) return;
      try {
        if (!getCtx()) return;
        var fn = SOUNDS[name] || SOUNDS.click;
        fn();
      } catch (e) {}
    }
  };
})();
