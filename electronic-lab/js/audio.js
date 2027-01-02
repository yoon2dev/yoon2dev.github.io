/* =========================================================
   🔌 반짝 전자 공작소 — 효과음 (Web Audio, 외부 파일 없음)
   클릭 · 부품 배치 · LED 팡! · 띠링! 성공음 · 부저(삐~) 알람음
   ========================================================= */
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var enabled = true;
  var audioSupported = !!(window.AudioContext || window.webkitAudioContext);

  function ensure() {
    if (!audioSupported || !enabled) return null;
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.24;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    if (!ctx) return;
    var t0 = ctx.currentTime + start;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function noise(start, dur, vol, filterFreq, q) {
    if (!ctx) return;
    var t0 = ctx.currentTime + start;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = filterFreq || 1400; f.Q.value = q || 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  var SFX = {
    click:  function () { tone(560, 0, 0.055, 'triangle', 0.28); },
    select: function () { tone(720, 0, 0.06, 'triangle', 0.3); tone(980, 0.05, 0.07, 'triangle', 0.24); },
    place:  function () { tone(380, 0, 0.07, 'square', 0.12); tone(620, 0.05, 0.11, 'triangle', 0.34); },
    remove: function () { tone(460, 0, 0.08, 'sine', 0.3, 250); },
    rotate: function () { tone(880, 0, 0.04, 'square', 0.16); tone(1320, 0.04, 0.06, 'triangle', 0.26); },
    switchOn:  function () { tone(500, 0, 0.045, 'square', 0.28); tone(860, 0.05, 0.09, 'triangle', 0.32); },
    switchOff: function () { tone(420, 0, 0.05, 'square', 0.24); tone(220, 0.05, 0.09, 'triangle', 0.28); },
    power:  function () { tone(110, 0, 0.42, 'triangle', 0.34, 620); noise(0.04, 0.22, 0.12, 1100); },
    charge: function () { tone(240, 0, 0.9, 'sine', 0.16, 880); tone(360, 0.1, 0.8, 'triangle', 0.08, 1220); },
    discharge: function () { tone(880, 0, 1.4, 'sine', 0.14, 180); },
    ding:   function () { tone(1046, 0, 0.16, 'triangle', 0.3); tone(1568, 0.1, 0.3, 'sine', 0.22); },
    success: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, i) { tone(n, i * 0.105, 0.32, 'triangle', 0.44); });
      tone(1318.5, 0.44, 0.5, 'sine', 0.28);
      tone(523.25, 0.44, 0.5, 'sine', 0.18);
    },
    star:  function () { tone(1240, 0, 0.08, 'triangle', 0.26); },
    /* 피에조 부저 알람: 삐- 삐- */
    buzz:  function () {
      [0, 0.34].forEach(function (t) {
        tone(2350, t, 0.24, 'square', 0.13);
        tone(4700, t, 0.24, 'sine', 0.04);
      });
    },
    /* LED 팡! (과전류) */
    explode: function () {
      noise(0, 0.32, 0.6, 900); tone(220, 0, 0.34, 'sawtooth', 0.36, 45);
      noise(0.03, 0.18, 0.4, 3200); tone(90, 0.06, 0.4, 'square', 0.22, 40);
    },
    wrong: function () { tone(250, 0, 0.18, 'triangle', 0.3, 170); tone(190, 0.18, 0.2, 'triangle', 0.24, 130); },
    low:   function () { tone(200, 0, 0.22, 'sine', 0.3, 150); tone(160, 0.22, 0.22, 'sine', 0.24, 110); },
    hint:  function () { tone(880, 0, 0.1, 'triangle', 0.28); tone(1180, 0.09, 0.14, 'triangle', 0.26); },
    open:  function () { tone(620, 0, 0.08, 'triangle', 0.28); tone(930, 0.07, 0.12, 'triangle', 0.28); },
    win: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
      notes.forEach(function (n, i) { tone(n, i * 0.09, 0.34, 'triangle', 0.4); });
    }
  };

  window.SFX = {
    play: function (name) {
      if (!enabled) return;
      var fn = SFX[name];
      if (!fn) return;
      if (!ensure()) return;
      try { fn(); } catch (e) {}
    },
    unlock: function () { ensure(); },
    setEnabled: function (v) { enabled = !!v; if (enabled) ensure(); },
    isEnabled: function () { return enabled; },
    supported: audioSupported
  };
})();
