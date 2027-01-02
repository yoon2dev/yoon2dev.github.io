/* 5학년 탐험대! — 메인 앱 로직 (홈 · 4과목 탐험 · 다시 도전 · 스티커 도감 · 부모님 리포트) */
(function () {
  'use strict';

  var KEY = 'grade5_explorer_v1';
  var DATA = window.G5_DATA;
  var MATH = window.G5_MATH;
  var SND = window.G5_SOUND;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ───────────── 과목 정보 ───────────── */
  var SUBJECTS = {
    math: { id: 'math', name: '분수 숲', emoji: '➗', label: '수학', short: '수학', color: '#f07a4b', dark: '#c9522a', soft: '#fff0e6', desc: '약분 · 통분 · 크기 비교 · 분수 덧셈·뺄셈', line: '피자 조각과 수직선을 보며 분수 모험을 떠나요!', chips: ['약분', '통분', '크기 비교', '분수 덧셈·뺄셈', '수직선 읽기', '피자 조각'] },
    social: { id: 'social', name: '시간 여행', emoji: '🏛️', label: '사회 · 한국사', short: '사회', color: '#d9922b', dark: '#a8691a', soft: '#fff5e0', desc: '삼국~조선 인물 · 유물 퀴즈와 짝 맞추기', line: '타임머신을 타고 역사 속 인물을 만나러 가요!', chips: ['인물·유물 퀴즈 28문항', '인물-업적 짝 맞추기 22쌍', '삼국·고려·조선'] },
    science: { id: 'science', name: '실험실', emoji: '🔬', label: '과학', short: '과학', color: '#1fa97c', dark: '#137a59', soft: '#e7faf2', desc: '태양계 · 온도와 열 · 식물의 구조 · 용해와 용액', line: '호기심 돋보기로 생활 속 과학을 실험해 봐요!', chips: ['태양계', '온도와 열', '식물의 구조', '용해와 용액'] },
    english: { id: 'english', name: '영단어 섬', emoji: '🔤', label: '영어', short: '영어', color: '#3f95e6', dark: '#236db8', soft: '#e8f4ff', desc: '초5 필수 영단어 58개 · 뜻 고르기 & 카드 짝 맞추기', line: '보물지도처럼 단어를 모으는 영어 섬으로 출발!', chips: ['뜻 고르기', '카드 짝 맞추기', '필수 단어 58개'] }
  };
  var SUBJECT_ORDER = ['math', 'social', 'science', 'english'];
  var SESSION_LEN = { math: 6, social: 5, science: 6, english: 5 };
  var NO = ['①', '②', '③', '④'];
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ───────────── 스티커 도감 ───────────── */
  var STICKERS = [
    { id: 'first', emoji: '🌱', name: '첫 탐험', desc: '첫 문제를 풀면', test: function (m) { return m.t >= 1; } },
    { id: 'star10', emoji: '⭐', name: '별 수집가', desc: '별 10개를 모으면', test: function (m) { return m.stars >= 10; } },
    { id: 'star30', emoji: '🌟', name: '별 부자', desc: '별 30개를 모으면', test: function (m) { return m.stars >= 30; } },
    { id: 'star60', emoji: '✨', name: '별의 왕국', desc: '별 60개를 모으면', test: function (m) { return m.stars >= 60; } },
    { id: 'star100', emoji: '👑', name: '전설의 탐험대장', desc: '별 100개를 모으면', test: function (m) { return m.stars >= 100; } },
    { id: 'math10', emoji: '🍕', name: '분수 달인', desc: '수학 10문제를 맞히면', test: function (m) { return m.sub.math.c >= 10; } },
    { id: 'social10', emoji: '🏛️', name: '역사 탐험가', desc: '사회 10문제를 맞히면', test: function (m) { return m.sub.social.c >= 10; } },
    { id: 'science10', emoji: '🔬', name: '과학 실험왕', desc: '과학 10문제를 맞히면', test: function (m) { return m.sub.science.c >= 10; } },
    { id: 'english10', emoji: '🔤', name: '영단어 수집가', desc: '영어 10문제를 맞히면', test: function (m) { return m.sub.english.c >= 10; } },
    { id: 'streak3', emoji: '🔥', name: '3일 연속 탐험', desc: '3일 연속으로 학습하면', test: function (m) { return m.streak >= 3; } },
    { id: 'comeback', emoji: '🛡️', name: '오답 정복자', desc: '틀린 문제를 3개 해결하면', test: function (m) { return m.resolved >= 3; } },
    { id: 'perfect', emoji: '💯', name: '만점 탐험', desc: '한 세션에서 모두 맞히면', test: function (m) { return m.perfect; } },
    { id: 'all4', emoji: '🗺️', name: '전 과목 탐험', desc: '4과목 모두 도전하면', test: function (m) { return m.tried >= 4; } }
  ];

  /* ───────────── 상태 저장 ───────────── */
  function defaultState() {
    return {
      v: 1,
      days: {},
      wrong: [],
      streak: { count: 0, lastDay: null },
      stars: 0,
      stickers: [],
      sound: true,
      resolved: 0,
      flags: { perfect: false },
      parentEmail: '',
      createdAt: new Date().toISOString()
    };
  }
  function normalizeState(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    if (!s.days || typeof s.days !== 'object') s.days = {};
    if (!Array.isArray(s.wrong)) s.wrong = [];
    if (!s.streak || typeof s.streak !== 'object') s.streak = { count: 0, lastDay: null };
    if (typeof s.streak.count !== 'number') s.streak.count = 0;
    if (typeof s.stars !== 'number') s.stars = 0;
    if (!Array.isArray(s.stickers)) s.stickers = [];
    if (typeof s.resolved !== 'number') s.resolved = 0;
    if (!s.flags || typeof s.flags !== 'object') s.flags = { perfect: false };
    if (typeof s.parentEmail !== 'string') s.parentEmail = '';
    if (typeof s.sound !== 'boolean') s.sound = true;
    return s;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) { return defaultState(); }
  }
  var state = loadState();
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간이 없어도 게임은 계속 */ }
  }

  /* ───────────── 날짜 도우미 ───────────── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(dt) {
    dt = dt || new Date();
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }
  function addDays(key, delta) {
    var p = key.split('-').map(Number);
    var dt = new Date(p[0], p[1] - 1, p[2]);
    dt.setDate(dt.getDate() + delta);
    return dayKey(dt);
  }
  function koreanDate(key) {
    var p = key.split('-').map(Number);
    var dt = new Date(p[0], p[1] - 1, p[2]);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];
    return p[0] + '년 ' + p[1] + '월 ' + p[2] + '일 (' + wd + ')';
  }
  function ensureDay(k) {
    if (!state.days[k]) state.days[k] = { math: { c: 0, t: 0 }, social: { c: 0, t: 0 }, science: { c: 0, t: 0 }, english: { c: 0, t: 0 }, stars: 0 };
    var day = state.days[k];
    SUBJECT_ORDER.forEach(function (s) { if (!day[s]) day[s] = { c: 0, t: 0 }; });
    if (typeof day.stars !== 'number') day.stars = 0;
    return day;
  }

  /* ───────────── 통계·스티커 ───────────── */
  function getMetrics() {
    var sub = {};
    SUBJECT_ORDER.forEach(function (s) { sub[s] = { c: 0, t: 0 }; });
    var c = 0, t = 0;
    Object.keys(state.days).forEach(function (k) {
      var day = state.days[k] || {};
      SUBJECT_ORDER.forEach(function (s) {
        var x = day[s] || { c: 0, t: 0 };
        sub[s].c += x.c || 0; sub[s].t += x.t || 0;
        c += x.c || 0; t += x.t || 0;
      });
    });
    var tried = 0;
    SUBJECT_ORDER.forEach(function (s) { if (sub[s].t > 0) tried++; });
    return { c: c, t: t, sub: sub, stars: state.stars, streak: state.streak.count, resolved: state.resolved, perfect: !!(state.flags && state.flags.perfect), tried: tried };
  }
  function checkStickers() {
    var m = getMetrics();
    var added = [];
    STICKERS.forEach(function (st) {
      if (state.stickers.indexOf(st.id) < 0) {
        var ok = false;
        try { ok = !!st.test(m); } catch (e) { ok = false; }
        if (ok) { state.stickers.push(st.id); added.push(st); }
      }
    });
    return added;
  }
  function pctNum(c, t) { return t ? Math.round((c / t) * 100) : 0; }
  function pctText(c, t) { return t ? Math.round((c / t) * 100) + '%' : '기록 없음'; }

  function addOutcome(subject, isCorrect, opts) {
    opts = opts || {};
    var k = dayKey();
    var day = ensureDay(k);
    if (!SUBJECTS[subject]) subject = 'math';
    day[subject].t += 1;
    if (isCorrect) day[subject].c += 1;
    if (state.streak.lastDay !== k) {
      if (state.streak.lastDay && addDays(state.streak.lastDay, 1) === k) state.streak.count += 1;
      else state.streak.count = 1;
      state.streak.lastDay = k;
    }
    var stars = isCorrect ? (opts.review ? 2 : 1) : 0;
    if (stars) { state.stars += stars; day.stars += stars; }
    var unlocked = checkStickers();
    saveState();
    updateTopbar();
    return { stars: stars, unlocked: unlocked };
  }

  function addWrong(q) {
    if (!q || !q.key) return;
    var now = new Date().toISOString();
    var ex = null;
    for (var i = 0; i < state.wrong.length; i++) if (state.wrong[i].key === q.key) ex = state.wrong[i];
    if (ex) {
      ex.misses = (ex.misses || 1) + 1;
      ex.lastAt = now;
      ex.snapshot = q;
      ex.subject = q.subject;
    } else {
      state.wrong.unshift({ key: q.key, subject: q.subject, snapshot: q, misses: 1, lastAt: now });
    }
    if (state.wrong.length > 80) state.wrong = state.wrong.slice(0, 80);
  }
  function removeWrong(key) {
    var before = state.wrong.length;
    state.wrong = state.wrong.filter(function (w) { return w.key !== key; });
    if (state.wrong.length !== before) { state.resolved += 1; return true; }
    return false;
  }

  /* ───────────── HTML 도우미 ───────────── */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function plainText(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    Array.prototype.slice.call(d.querySelectorAll('.frac')).forEach(function (f) {
      var num = f.querySelector('.num'), den = f.querySelector('.den');
      var n = num ? num.textContent : '', de = den ? den.textContent : '';
      var tn = document.createTextNode(' ' + n + '/' + de + ' ');
      if (f.parentNode) f.parentNode.replaceChild(tn, f);
    });
    return d.textContent.replace(/\s+/g, ' ').trim();
  }
  function josa(name, withB, withoutB) {
    var ch = name.charCodeAt(name.length - 1);
    if (ch < 0xac00 || ch > 0xd7a3) return withoutB;
    return ((ch - 0xac00) % 28) > 0 ? withB : withoutB;
  }
  /* 영어 단어 뒤 조사: 마지막 철자가 모음(a,e,i,o,u,y)이면 받침 없는 쪽 */
  function engJosa(word, withB, withoutB) {
    var ch = String(word).toLowerCase().slice(-1);
    return 'aeiouy'.indexOf(ch) >= 0 ? withoutB : withB;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function scrollTop() { try { window.scrollTo(0, 0); } catch (e) {} }

  /* ───────────── 토스트 · 모달 ───────────── */
  var toastTimer = null;
  function toast(msg, ms) {
    var root = $('#toast-root');
    if (!root) return;
    root.innerHTML = '<div class="toast">' + msg + '</div>';
    root.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { root.classList.remove('show'); root.innerHTML = ''; }, ms || 2400);
  }
  function showUnlockToast(list) {
    if (!list || !list.length) return;
    SND.play('unlock');
    toast('🎉 새 스티커 획득! ' + list.map(function (st) { return st.emoji + ' ' + st.name; }).join(' · '), 3200);
  }
  function openModal(html) {
    var root = $('#modal-root');
    root.innerHTML = html;
    root.hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    var root = $('#modal-root');
    root.hidden = true;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function isModalOpen() { return !$('#modal-root').hidden; }

  /* ───────────── 상단바 ───────────── */
  function renderTopbar() {
    var bar = $('#topbar');
    bar.innerHTML =
      '<div class="topbar-inner">' +
        '<button class="brand" id="brandBtn" aria-label="홈으로 가기">' +
          '<span class="brand-logo" aria-hidden="true">🧭</span>' +
          '<span class="brand-text"><span class="brand-title">5학년 탐험대!</span><span class="brand-sub">초5 종합 공부 모험</span></span>' +
        '</button>' +
        '<div class="top-stats">' +
          '<span class="pill pill-star" title="모은 별">⭐ <b id="statStars">0</b></span>' +
          '<span class="pill pill-sticker" title="모은 스티커">🏅 <b id="statStickers">0/13</b></span>' +
          '<span class="pill pill-streak" title="연속 학습">🔥 <b id="statStreak">0일</b></span>' +
        '</div>' +
        '<div class="top-actions">' +
          '<button class="icon-btn" id="soundBtn" aria-label="효과음 켜기/끄기" aria-pressed="true">🔊</button>' +
          '<button class="btn btn-report" id="reportBtn">📊 부모님 리포트</button>' +
        '</div>' +
      '</div>';
    $('#brandBtn').addEventListener('click', function () { SND.play('click'); showHome(); });
    $('#reportBtn').addEventListener('click', function () { SND.play('click'); openReport(); });
    $('#soundBtn').addEventListener('click', function () {
      state.sound = !state.sound;
      SND.setEnabled(state.sound);
      if (state.sound) SND.play('click');
      saveState();
      updateTopbar();
      toast(state.sound ? '🔊 효과음을 켰어요!' : '🔇 효과음을 껐어요.', 1400);
    });
    updateTopbar();
  }
  function updateTopbar() {
    var st = $('#statStars');
    if (!st) return;
    st.textContent = state.stars;
    $('#statStickers').textContent = state.stickers.length + '/' + STICKERS.length;
    $('#statStreak').textContent = state.streak.count + '일';
    var sb = $('#soundBtn');
    if (sb) {
      sb.textContent = state.sound ? '🔊' : '🔇';
      sb.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      sb.setAttribute('aria-label', state.sound ? '효과음 끄기' : '효과음 켜기');
    }
  }

  /* ───────────── 홈 화면 ───────────── */
  function todaySummary() {
    var day = state.days[dayKey()];
    var c = 0, t = 0;
    if (day) SUBJECT_ORDER.forEach(function (s) { var x = day[s] || { c: 0, t: 0 }; c += x.c; t += x.t; });
    return { c: c, t: t, stars: day ? (day.stars || 0) : 0 };
  }
  function subjectStats(subject) {
    var m = getMetrics();
    return m.sub[subject];
  }

  function showHome() {
    clearPending();
    session = null;
    var today = todaySummary();
    var m = getMetrics();
    var wrongCount = state.wrong.length;

    var cards = SUBJECT_ORDER.map(function (id) {
      var s = SUBJECTS[id];
      var st = subjectStats(id);
      var p = pctNum(st.c, st.t);
      return '<button class="subject-card subj-' + id + '" data-subject="' + id + '" style="--sc:' + s.color + ';--sd:' + s.dark + ';--sf:' + s.soft + '">' +
        '<div class="subject-top"><span class="subject-emoji" aria-hidden="true">' + s.emoji + '</span><span class="subject-tag">' + s.label + '</span></div>' +
        '<h3 class="subject-name">' + s.name + '</h3>' +
        '<p class="subject-desc">' + s.desc + '</p>' +
        '<div class="subject-meta"><div class="mini-bar"><i style="width:' + p + '%"></i></div><span class="subject-pct">' + (st.t ? '정답률 ' + p + '%' : '첫 탐험을 기다려요') + '</span></div>' +
        '<span class="subject-go">탐험 시작 →</span>' +
      '</button>';
    }).join('');

    var stickerStrip = STICKERS.map(function (st) {
      var on = state.stickers.indexOf(st.id) >= 0;
      return '<span class="mini-sticker' + (on ? ' on' : '') + '" title="' + esc(st.name) + '">' + (on ? st.emoji : '🔒') + '</span>';
    }).join('');

    var screen = $('#screen');
    screen.innerHTML =
      '<section class="home">' +
        '<div class="hero">' +
          '<div class="hero-deco" aria-hidden="true"><span>⭐</span><span>🍕</span><span>🏛️</span><span>🔬</span><span>🔤</span><span>✨</span></div>' +
          '<div class="hero-text">' +
            '<p class="hero-hi">안녕, 탐험가! 👋</p>' +
            '<h1 class="hero-title">오늘은 어떤 <span class="hl">모험</span>을 떠날까요?</h1>' +
            '<p class="hero-sub">' + (today.t ? '오늘 ' + today.t + '문제를 풀고 ' + today.c + '문제를 맞혔어요! ' + (state.streak.count > 1 ? state.streak.count + '일 연속 탐험 중 🔥' : '좋은 출발이에요! 🌟') : '문제를 풀면 별과 스티커가 차곡차곡 모여요. 첫 모험을 시작해 볼까요?') + '</p>' +
            '<div class="hero-chips">' +
              '<span class="hero-chip">📝 오늘 푼 문제 <b>' + today.t + '</b></span>' +
              '<span class="hero-chip">🎯 오늘 정답률 <b>' + pctText(today.c, today.t) + '</b></span>' +
              '<span class="hero-chip">⭐ 오늘 모은 별 <b>' + today.stars + '</b></span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="section-head"><h2>🗺️ 오늘의 탐험 코스</h2><span class="section-sub">과목을 골라 출발해요!</span></div>' +
        '<div class="subject-grid">' + cards + '</div>' +

        '<div class="quick-row">' +
          '<button class="quick-card quick-retry" id="quickRetry">' +
            '<span class="quick-emoji" aria-hidden="true">❌</span>' +
            '<span class="quick-text"><b>다시 도전</b><small>' + (wrongCount ? '틀린 문제 ' + wrongCount + '개를 다시 풀어 봐요' : '틀린 문제가 없어요!') + '</small></span>' +
            (wrongCount ? '<span class="quick-badge">' + wrongCount + '</span>' : '') +
          '</button>' +
          '<button class="quick-card quick-sticker" id="quickStickers">' +
            '<span class="quick-emoji" aria-hidden="true">⭐</span>' +
            '<span class="quick-text"><b>스티커 도감</b><small>' + state.stickers.length + ' / ' + STICKERS.length + '개 해금</small></span>' +
            '<span class="quick-arrow">→</span>' +
          '</button>' +
          '<button class="quick-card quick-report" id="quickReport">' +
            '<span class="quick-emoji" aria-hidden="true">📊</span>' +
            '<span class="quick-text"><b>부모님 리포트</b><small>오늘·7일 기록과 정답률 한눈에</small></span>' +
            '<span class="quick-arrow">→</span>' +
          '</button>' +
        '</div>' +

        '<div class="sticker-strip-card">' +
          '<div class="sticker-strip-head"><b>🏅 내 스티커 컬렉션</b><span>' + state.stickers.length + ' / ' + STICKERS.length + '</span></div>' +
          '<div class="sticker-strip">' + stickerStrip + '</div>' +
        '</div>' +
      '</section>';

    $$('.subject-card').forEach(function (btn) {
      btn.addEventListener('click', function () { SND.play('select'); showSubjectIntro(btn.dataset.subject); });
    });
    $('#quickRetry').addEventListener('click', function () { SND.play('click'); showReviewList(); });
    $('#quickStickers').addEventListener('click', function () { SND.play('click'); openStickers(); });
    $('#quickReport').addEventListener('click', function () { SND.play('click'); openReport(); });
    scrollTop();
  }

  /* ───────────── 과목 소개 화면 ───────────── */
  var pendingTimer = null;
  function clearPending() {
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  }

  function showSubjectIntro(id) {
    clearPending();
    session = null;
    var s = SUBJECTS[id];
    var st = subjectStats(id);
    var p = pctNum(st.c, st.t);
    var wrongForSubject = state.wrong.filter(function (w) { return w.subject === id; }).length;
    var chips = s.chips.map(function (c) { return '<span class="intro-chip">' + c + '</span>'; }).join('');

    var buttons = '';
    if (id === 'social') {
      buttons =
        '<button class="btn btn-primary btn-big" id="startQuiz" style="background:' + s.color + '">📝 인물·유물 퀴즈 시작 <small>(' + SESSION_LEN.social + '문제)</small></button>' +
        '<button class="btn btn-soft btn-big" id="startMatch" style="color:' + s.dark + ';border-color:' + s.color + '">🔗 인물-업적 짝 맞추기 <small>(5쌍)</small></button>';
    } else if (id === 'english') {
      buttons =
        '<button class="btn btn-primary btn-big" id="startQuiz" style="background:' + s.color + '">📝 뜻 고르기 시작 <small>(' + SESSION_LEN.english + '문제)</small></button>' +
        '<button class="btn btn-soft btn-big" id="startMatch" style="color:' + s.dark + ';border-color:' + s.color + '">🃏 카드 짝 맞추기 <small>(6쌍)</small></button>';
    } else {
      buttons = '<button class="btn btn-primary btn-big" id="startQuiz" style="background:' + s.color + '">🚀 탐험 시작! <small>(' + SESSION_LEN[id] + '문제)</small></button>';
    }

    $('#screen').innerHTML =
      '<section class="intro" style="--sc:' + s.color + ';--sd:' + s.dark + ';--sf:' + s.soft + '">' +
        '<button class="btn btn-ghost back-btn" id="introBack">← 홈으로</button>' +
        '<div class="intro-card">' +
          '<div class="intro-hero">' +
            '<span class="intro-emoji" aria-hidden="true">' + s.emoji + '</span>' +
            '<div><span class="intro-tag">' + s.label + '</span><h1>' + s.name + '</h1><p>' + s.line + '</p></div>' +
          '</div>' +
          '<div class="intro-chips">' + chips + '</div>' +
          '<div class="intro-stats">' +
            '<div class="intro-stat"><span>지금까지 푼 문제</span><b>' + st.t + '문제</b></div>' +
            '<div class="intro-stat"><span>정답률</span><b>' + (st.t ? p + '%' : '–') + '</b></div>' +
            '<div class="intro-stat"><span>틀린 문제</span><b>' + wrongForSubject + '개</b></div>' +
          '</div>' +
          '<div class="intro-actions">' + buttons +
            (wrongForSubject ? '<button class="btn btn-retry-soft" id="introRetry">❌ 이 과목 틀린 문제 다시 도전 (' + wrongForSubject + '개)</button>' : '') +
          '</div>' +
        '</div>' +
      '</section>';

    $('#introBack').addEventListener('click', function () { SND.play('click'); showHome(); });
    $('#startQuiz').addEventListener('click', function () { startSession(id, 'quiz'); });
    var sm = $('#startMatch');
    if (sm) sm.addEventListener('click', function () { startSession(id, 'match'); });
    var ir = $('#introRetry');
    if (ir) ir.addEventListener('click', function () { SND.play('click'); startReview(id); });
    scrollTop();
  }

  /* ───────────── 문제 만들기 (퀴즈) ───────────── */
  function makeQuizQuestion(def, subject) {
    var opts = shuffle(def.options.slice());
    return {
      key: subject + ':' + def.id,
      subject: subject,
      prompt: def.q,
      choices: opts,
      answer: opts.indexOf(def.answer),
      hintSteps: def.hint ? [def.hint] : [],
      explanation: def.explain || '',
      visual: null
    };
  }
  function pickQuiz(bank, n, subject) {
    return shuffle(bank.slice()).slice(0, n).map(function (d) { return makeQuizQuestion(d, subject); });
  }
  function pickScience(n) {
    n = n || 6;
    var cats = ['태양계', '온도와 열', '식물의 구조', '용해와 용액'];
    var bank = shuffle(DATA.SCIENCE_QUIZ.slice());
    var picked = [];
    cats.forEach(function (cat) {
      for (var i = 0; i < bank.length; i++) {
        if (bank[i].cat === cat && picked.indexOf(bank[i]) < 0) { picked.push(bank[i]); break; }
      }
    });
    bank.forEach(function (q) { if (picked.length < n && picked.indexOf(q) < 0) picked.push(q); });
    return shuffle(picked.slice(0, n)).map(function (d) { return makeQuizQuestion(d, 'science'); });
  }
  function makeEnglishQuestion(word) {
    var others = shuffle(DATA.WORDS.filter(function (x) { return x.w !== word.w; })).slice(0, 3);
    var opts = shuffle(others.map(function (x) { return x.ko; }).concat([word.ko]));
    return {
      key: 'english:word:' + word.w,
      subject: 'english',
      prompt: '영어 단어 <b class="en-word">‘' + word.w + '’</b>의 뜻으로 알맞은 것은?',
      choices: opts,
      answer: opts.indexOf(word.ko),
      hintSteps: ['‘' + word.w + '’' + engJosa(word.w, '을', '를') + ' 소리 내어 읽어 보고, 뜻이 가장 잘 어울리는 보기를 골라 보세요.'],
      explanation: '‘' + word.w + '’' + engJosa(word.w, '은', '는') + ' ‘' + word.ko + '’' + josa(word.ko, '이라는', '라는') + ' 뜻이에요. ' + word.emoji,
      visual: null
    };
  }
  function makeSocialMatchQuestion(pair) {
    var others = shuffle(DATA.SOCIAL_MATCH.filter(function (p) { return p.id !== pair.id; })).slice(0, 3);
    var opts = shuffle(others.map(function (p) { return p.work; }).concat([pair.work]));
    return {
      key: 'social:match:' + pair.id,
      subject: 'social',
      prompt: '인물 ‘' + pair.person + '’' + josa(pair.person, '이', '가') + ' 한 일로 알맞은 것은?',
      choices: opts,
      answer: opts.indexOf(pair.work),
      hintSteps: [pair.person + josa(pair.person, '은', '는') + ' ' + pair.era + ' 시대 인물이에요.'],
      explanation: pair.person + ' — ' + pair.work,
      visual: null
    };
  }

  /* ───────────── 세션 시작 ───────────── */
  var session = null;

  function startSession(subject, mode) {
    clearPending();
    mode = mode || 'quiz';
    if (mode === 'match') {
      if (subject === 'social') startSocialMatch();
      else if (subject === 'english') startEnglishMatch();
      return;
    }
    var questions = [];
    if (subject === 'math') questions = MATH.generateSession(SESSION_LEN.math);
    else if (subject === 'social') questions = pickQuiz(DATA.SOCIAL_QUIZ, SESSION_LEN.social, 'social');
    else if (subject === 'science') questions = pickScience(SESSION_LEN.science);
    else if (subject === 'english') questions = shuffle(DATA.WORDS.slice()).slice(0, SESSION_LEN.english).map(makeEnglishQuestion);
    if (!questions.length) { toast('문제를 준비하지 못했어요. 다시 시도해 주세요.'); return; }
    session = { subject: subject, mode: 'quiz', questions: questions, idx: 0, correct: 0, wrong: 0, stars: 0, answered: false, isReview: false, hintShown: 0 };
    SND.play('select');
    renderPlayScreen();
    scrollTop();
  }

  function startReview(subjectFilter) {
    clearPending();
    var list = state.wrong.slice().filter(function (w) {
      return !subjectFilter || w.subject === subjectFilter;
    }).sort(function (a, b) {
      return (b.misses || 0) - (a.misses || 0) || String(b.lastAt || '').localeCompare(String(a.lastAt || ''));
    }).slice(0, 8);
    if (!list.length) { toast('틀린 문제가 없어요! 정말 멋져요 🌟'); return; }
    session = {
      subject: 'review',
      mode: 'quiz',
      questions: list.map(function (w) { return w.snapshot; }),
      idx: 0, correct: 0, wrong: 0, stars: 0, answered: false, isReview: true, hintShown: 0
    };
    SND.play('select');
    renderPlayScreen();
    scrollTop();
  }

  /* ───────────── 문제 화면 ───────────── */
  function renderPlayScreen() {
    if (!session) { showHome(); return; }
    if (session.mode === 'quiz') renderQuestionView();
    else if (session.mode === 'match-social') renderSocialMatchView();
    else if (session.mode === 'match-english') renderEnglishMatchView();
  }

  function renderQuestionView() {
    var s = session, q = s.questions[s.idx], total = s.questions.length;
    var subj = SUBJECTS[q.subject] || SUBJECTS.math;
    var pct = Math.round((s.idx / total) * 100);
    var title = s.isReview ? '❌ 다시 도전' : (subj.emoji + ' ' + subj.name);
    var hintCount = (q.hintSteps || []).length;

    $('#screen').innerHTML =
      '<section class="play-wrap" style="--accent:' + subj.color + ';--soft:' + subj.soft + ';--dark:' + subj.dark + '">' +
        '<div class="play-top">' +
          '<button class="btn btn-ghost" id="quitBtn">← ' + (s.isReview ? '그만하기' : '그만하기') + '</button>' +
          '<div class="play-info">' +
            '<span class="chip" style="background:' + subj.soft + ';color:' + subj.dark + '">' + title + '</span>' +
            '<span class="play-progress-text">' + (s.isReview ? '복습 ' : '문제 ') + (s.idx + 1) + ' / ' + total + '</span>' +
            '<span class="pill pill-star small">⭐ ' + s.stars + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track"><i style="width:' + pct + '%;background:' + subj.color + '"></i></div>' +
        '<article class="q-card">' +
          (s.isReview ? '<div class="review-tag">❌ 다시 도전 · ' + subj.label + '</div>' : '') +
          '<div class="q-prompt">' + q.prompt + '</div>' +
          (q.visual ? '<div class="q-visual">' + MATH.renderVisual(q.visual) + '</div>' : '') +
          (hintCount ? '<div class="hint-area"><button class="btn btn-hint" id="hintBtn">💡 힌트 보기' + (hintCount > 1 ? ' (1/' + hintCount + ')' : '') + '</button><div class="hint-box" id="hintBox" hidden></div></div>' : '') +
          '<div class="choices" id="choices" role="group" aria-label="보기">' +
            q.choices.map(function (c, i) {
              return '<button class="choice" data-i="' + i + '" aria-label="보기 ' + (i + 1) + ': ' + esc(plainText(c)) + '"><span class="choice-no">' + (NO[i] || (i + 1)) + '</span><span class="choice-body">' + c + '</span></button>';
            }).join('') +
          '</div>' +
          '<div class="feedback" id="feedback" hidden></div>' +
          '<div class="q-actions"><button class="btn btn-primary" id="nextBtn" hidden>' + (s.idx === total - 1 ? '결과 보기 🏁' : '다음 문제 →') + '</button></div>' +
        '</article>' +
      '</section>';

    $('#quitBtn').addEventListener('click', function () {
      SND.play('click');
      if (session && session.isReview) showReviewList();
      else if (session) showSubjectIntro(session.subject);
      else showHome();
    });

    var shown = 0;
    var hintBtn = $('#hintBtn');
    if (hintBtn) {
      hintBtn.addEventListener('click', function () {
        if (s.answered || shown >= hintCount) return;
        shown++;
        SND.play('hint');
        var box = $('#hintBox');
        box.hidden = false;
        box.innerHTML = '<div class="hint-title">💡 단계별 힌트</div>' +
          q.hintSteps.slice(0, shown).map(function (h, i) { return '<p class="hint-step"><span class="hint-num">' + (i + 1) + '</span><span>' + h + '</span></p>'; }).join('');
        if (shown >= hintCount) { hintBtn.disabled = true; hintBtn.textContent = '힌트를 모두 봤어요'; }
        else { hintBtn.textContent = '💡 다음 힌트 (' + (shown + 1) + '/' + hintCount + ')'; }
      });
    }

    $$('.choice').forEach(function (btn) {
      btn.addEventListener('click', function () { chooseAnswer(parseInt(btn.dataset.i, 10)); });
    });

    var nextBtn = $('#nextBtn');
    nextBtn.addEventListener('click', function () {
      if (!s.answered) return;
      SND.play('click');
      if (s.idx < total - 1) { s.idx += 1; s.answered = false; renderQuestionView(); scrollTop(); }
      else finishSession();
    });
  }

  function chooseAnswer(i) {
    var s = session;
    if (!s || s.answered) return;
    var q = s.questions[s.idx];
    if (i < 0 || i >= q.choices.length) return;
    s.answered = true;
    var isCorrect = i === q.answer;

    $$('.choice').forEach(function (b, j) {
      b.disabled = true;
      if (j === q.answer) b.classList.add('is-correct');
      if (j === i && !isCorrect) b.classList.add('is-wrong');
      if (j === i) b.classList.add('is-picked');
    });

    var fb = $('#feedback');
    fb.hidden = false;
    var res;
    if (isCorrect) {
      var cleared = removeWrong(q.key);
      res = addOutcome(q.subject, true, { review: s.isReview });
      s.correct += 1;
      s.stars += res.stars;
      SND.play('correct');
      fb.className = 'feedback ok';
      fb.innerHTML = '<div class="fb-title">🎉 정답이에요! <span class="fb-star">⭐ +' + res.stars + '</span>' + (cleared ? ' <span class="fb-clear">오답 정복!</span>' : '') + '</div>' +
        (q.explanation ? '<p class="fb-explain">' + q.explanation + '</p>' : '');
      if (res.unlocked.length) showUnlockToast(res.unlocked);
    } else {
      addWrong(q);
      res = addOutcome(q.subject, false, {});
      s.wrong += 1;
      SND.play('wrong');
      fb.className = 'feedback bad';
      fb.innerHTML = '<div class="fb-title">아쉬워요! 정답은 <b>' + esc(plainText(q.choices[q.answer])) + '</b></div>' +
        (q.explanation ? '<p class="fb-explain">' + q.explanation + '</p>' : '') +
        '<p class="fb-note">' + (s.isReview ? '이 문제는 다시 도전에 남아 있어요.' : '이 문제는 ❌ 다시 도전에 저장했어요!') + '</p>';
      if (res.unlocked.length) showUnlockToast(res.unlocked);
    }
    var hb = $('#hintBtn');
    if (hb) hb.disabled = true;
    var sp = $('.play-info .pill');
    if (sp) sp.textContent = '⭐ ' + s.stars;
    var nb = $('#nextBtn');
    nb.hidden = false;
    try { nb.focus({ preventScroll: true }); } catch (e) { nb.focus(); }
    updateTopbar();
  }

  /* ───────────── 사회: 인물-업적 짝 맞추기 ───────────── */
  function startSocialMatch() {
    clearPending();
    var pairs = shuffle(DATA.SOCIAL_MATCH.slice()).slice(0, 5);
    session = {
      subject: 'social', mode: 'match-social', pairs: pairs,
      left: shuffle(pairs.map(function (p) { return { id: p.id, text: p.person, side: 'L' }; })),
      right: shuffle(pairs.map(function (p) { return { id: p.id, text: p.work, side: 'R' }; })),
      selL: null, selR: null, matched: {}, correct: 0, wrong: 0, stars: 0, busy: false,
      totalPairs: pairs.length,
      msg: { text: '왼쪽 인물과 오른쪽 업적을 차례로 눌러 짝을 지어 보세요!', cls: '' }
    };
    SND.play('select');
    renderSocialMatchView();
    scrollTop();
  }

  function socialMatchCardHtml(c) {
    var s = session;
    var sel = (c.side === 'L' ? s.selL : s.selR) === c.id;
    var m = !!s.matched[c.id];
    return '<button class="match-card' + (sel ? ' selected' : '') + (m ? ' matched' : '') + '" data-side="' + c.side + '" data-id="' + c.id + '"' + (m ? ' disabled' : '') + ' aria-pressed="' + (sel ? 'true' : 'false') + '">' +
      '<span class="mc-text">' + c.text + '</span>' + (m ? '<span class="mc-check">✓</span>' : '') + '</button>';
  }

  function renderSocialMatchView() {
    var s = session;
    if (!s || s.mode !== 'match-social') return;
    var total = s.totalPairs, done = Object.keys(s.matched).length;
    var pct = Math.round((done / total) * 100);
    var subj = SUBJECTS.social;
    $('#screen').innerHTML =
      '<section class="play-wrap" style="--accent:' + subj.color + ';--soft:' + subj.soft + ';--dark:' + subj.dark + '">' +
        '<div class="play-top">' +
          '<button class="btn btn-ghost" id="quitBtn">← 그만하기</button>' +
          '<div class="play-info">' +
            '<span class="chip" style="background:' + subj.soft + ';color:' + subj.dark + '">🏛️ 인물-업적 짝 맞추기</span>' +
            '<span class="play-progress-text">' + done + ' / ' + total + '쌍</span>' +
            '<span class="pill pill-star small">⭐ ' + s.stars + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track"><i style="width:' + pct + '%;background:' + subj.color + '"></i></div>' +
        '<article class="q-card match-card-wrap">' +
          '<div class="match-instruction">인물 카드와 그 인물이 한 일 카드를 차례로 눌러 짝을 지어 보세요!</div>' +
          '<div class="match-board social-match">' +
            '<div class="match-col match-col-left">' + s.left.map(socialMatchCardHtml).join('') + '</div>' +
            '<div class="match-col match-col-right">' + s.right.map(socialMatchCardHtml).join('') + '</div>' +
          '</div>' +
          '<div class="match-msg ' + (s.msg ? s.msg.cls : '') + '" id="matchMsg">' + (s.msg ? s.msg.text : '') + '</div>' +
        '</article>' +
      '</section>';

    $('#quitBtn').addEventListener('click', function () { SND.play('click'); showSubjectIntro('social'); });
    $$('.match-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        onSocialMatchClick(btn.dataset.side, btn.dataset.id);
      });
    });
  }

  function onSocialMatchClick(side, id) {
    var s = session;
    if (!s || s.busy || s.matched[id]) return;
    if (side === 'L') s.selL = (s.selL === id ? null : id);
    else s.selR = (s.selR === id ? null : id);
    SND.play('select');

    if (!s.selL || !s.selR) { renderSocialMatchView(); return; }

    var pair = null;
    for (var i = 0; i < s.pairs.length; i++) if (s.pairs[i].id === s.selL) pair = s.pairs[i];

    if (s.selL === s.selR) {
      s.matched[s.selL] = true;
      s.selL = null; s.selR = null;
      var cleared = removeWrong('social:match:' + pair.id);
      var res = addOutcome('social', true, {});
      s.correct += 1;
      s.stars += res.stars;
      s.msg = { text: '🎉 짝을 찾았어요! ' + pair.person + ' — ' + pair.work + (cleared ? ' (오답 정복!)' : ''), cls: 'ok' };
      SND.play('correct');
      if (res.unlocked.length) showUnlockToast(res.unlocked);
      renderSocialMatchView();
      if (Object.keys(s.matched).length >= s.totalPairs) {
        s.busy = true;
        pendingTimer = setTimeout(function () { if (session === s) finishSession(); }, 850);
      }
    } else {
      var leftPair = null, rightPair = null;
      for (var j = 0; j < s.pairs.length; j++) {
        if (s.pairs[j].id === s.selL) leftPair = s.pairs[j];
        if (s.pairs[j].id === s.selR) rightPair = s.pairs[j];
      }
      var wrongQ = makeSocialMatchQuestion(leftPair);
      addWrong(wrongQ);
      var res2 = addOutcome('social', false, {});
      s.wrong += 1;
      SND.play('wrong');
      s.msg = { text: '아쉬워요! ‘' + leftPair.person + '’' + josa(leftPair.person, '이', '가') + ' 한 일을 다시 찾아보세요.', cls: 'bad' };
      s.busy = true;
      renderSocialMatchView();
      $$('.match-card').forEach(function (el) {
        if ((el.dataset.side === 'L' && el.dataset.id === s.selL) || (el.dataset.side === 'R' && el.dataset.id === s.selR)) el.classList.add('is-wrong');
      });
      if (res2.unlocked.length) showUnlockToast(res2.unlocked);
      var lId = s.selL, rId = s.selR;
      pendingTimer = setTimeout(function () {
        if (session !== s) return;
        s.selL = null; s.selR = null; s.busy = false;
        renderSocialMatchView();
      }, 900);
    }
  }

  /* ───────────── 영어: 카드 짝 맞추기 ───────────── */
  function startEnglishMatch() {
    clearPending();
    var words = shuffle(DATA.WORDS.slice()).slice(0, 6);
    var cards = [];
    words.forEach(function (w, idx) {
      cards.push({ pair: idx, word: w, side: 'word', text: w.w });
      cards.push({ pair: idx, word: w, side: 'ko', text: w.ko });
    });
    session = {
      subject: 'english', mode: 'match-english', words: words, cards: shuffle(cards),
      flipped: [], matched: {}, correct: 0, wrong: 0, stars: 0, busy: false,
      totalPairs: words.length,
      msg: { text: '카드를 눌러 뒤집고, 영어 단어와 같은 뜻의 카드를 짝지어 보세요!', cls: '' }
    };
    SND.play('select');
    renderEnglishMatchView();
    scrollTop();
  }

  function renderEnglishMatchView() {
    var s = session;
    if (!s || s.mode !== 'match-english') return;
    var total = s.totalPairs, done = Math.floor(Object.keys(s.matched).length / 2);
    var pct = Math.round((done / total) * 100);
    var subj = SUBJECTS.english;
    var cardsHtml = s.cards.map(function (c, i) {
      var isMatched = !!s.matched[i];
      var isFlipped = s.flipped.indexOf(i) >= 0;
      var show = isFlipped || isMatched;
      return '<button class="mem-card' + (show ? ' flipped' : '') + (isMatched ? ' matched' : '') + '" data-idx="' + i + '"' + (isMatched ? ' disabled' : '') + ' aria-label="' + (show ? c.text : '카드 뒤집기') + '">' +
        '<span class="mem-inner">' + (show ? (c.side === 'word' ? '<span class="mem-word">' + c.text + '</span>' : '<span class="mem-ko">' + c.text + '</span>') : '<span class="mem-back">🔤</span>') + '</span>' +
        (isMatched ? '<span class="mc-check">✓</span>' : '') +
      '</button>';
    }).join('');

    $('#screen').innerHTML =
      '<section class="play-wrap" style="--accent:' + subj.color + ';--soft:' + subj.soft + ';--dark:' + subj.dark + '">' +
        '<div class="play-top">' +
          '<button class="btn btn-ghost" id="quitBtn">← 그만하기</button>' +
          '<div class="play-info">' +
            '<span class="chip" style="background:' + subj.soft + ';color:' + subj.dark + '">🔤 카드 짝 맞추기</span>' +
            '<span class="play-progress-text">' + done + ' / ' + total + '쌍</span>' +
            '<span class="pill pill-star small">⭐ ' + s.stars + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track"><i style="width:' + pct + '%;background:' + subj.color + '"></i></div>' +
        '<article class="q-card match-card-wrap">' +
          '<div class="match-instruction">카드를 눌러 뒤집고, 영어 단어와 그 뜻을 짝지어 보세요!</div>' +
          '<div class="mem-grid">' + cardsHtml + '</div>' +
          '<div class="match-msg ' + (s.msg ? s.msg.cls : '') + '" id="matchMsg">' + (s.msg ? s.msg.text : '') + '</div>' +
        '</article>' +
      '</section>';

    $('#quitBtn').addEventListener('click', function () { SND.play('click'); showSubjectIntro('english'); });
    $$('.mem-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        onEnglishCardClick(parseInt(btn.dataset.idx, 10));
      });
    });
  }

  function onEnglishCardClick(idx) {
    var s = session;
    if (!s || s.mode !== 'match-english' || s.busy || s.matched[idx] || s.flipped.indexOf(idx) >= 0) return;
    s.flipped.push(idx);
    SND.play('flip');

    if (s.flipped.length < 2) { renderEnglishMatchView(); return; }

    var a = s.flipped[0], b = s.flipped[1];
    var ca = s.cards[a], cb = s.cards[b];
    if (ca.pair === cb.pair) {
      s.matched[a] = true; s.matched[b] = true;
      s.flipped = [];
      var cleared = removeWrong('english:word:' + ca.word.w);
      var res = addOutcome('english', true, {});
      s.correct += 1;
      s.stars += res.stars;
      s.msg = { text: '🎉 ' + ca.word.w + ' = ' + ca.word.ko + '! ' + ca.word.emoji + (cleared ? ' (오답 정복!)' : ''), cls: 'ok' };
      SND.play('correct');
      if (res.unlocked.length) showUnlockToast(res.unlocked);
      renderEnglishMatchView();
      if (Object.keys(s.matched).length >= s.totalPairs * 2) {
        s.busy = true;
        pendingTimer = setTimeout(function () { if (session === s) finishSession(); }, 850);
      }
    } else {
      s.busy = true;
      var wc = ca.side === 'word' ? ca : (cb.side === 'word' ? cb : ca);
      addWrong(makeEnglishQuestion(wc.word));
      var res2 = addOutcome('english', false, {});
      s.wrong += 1;
      SND.play('wrong');
      s.msg = { text: '아쉬워요! 두 카드가 짝이 아니에요. 다시 기억해서 찾아보세요.', cls: 'bad' };
      if (res2.unlocked.length) showUnlockToast(res2.unlocked);
      renderEnglishMatchView();
      $$('.mem-card').forEach(function (el) {
        var i = parseInt(el.dataset.idx, 10);
        if (i === a || i === b) el.classList.add('is-wrong');
      });
      pendingTimer = setTimeout(function () {
        if (session !== s) return;
        s.flipped = []; s.busy = false;
        renderEnglishMatchView();
      }, 1000);
    }
  }

  /* ───────────── 세션 결과 ───────────── */
  function finishSession() {
    clearPending();
    var s = session;
    if (!s) { showHome(); return; }
    var isReview = !!s.isReview;
    var isMatch = s.mode !== 'quiz';
    var totalQ, pct, headline, subline;

    if (!isMatch) {
      totalQ = s.questions.length;
      pct = pctNum(s.correct, totalQ);
      if (!isReview && s.wrong === 0 && s.correct > 0 && !state.flags.perfect) {
        state.flags.perfect = true;
        var extra = checkStickers();
        saveState();
        if (extra.length) showUnlockToast(extra);
      }
      headline = isReview ? '복습 완료! ' + s.correct + '문제를 해결했어요' : '정답 ' + s.correct + ' / ' + totalQ;
    } else {
      totalQ = s.correct + s.wrong;
      pct = pctNum(s.correct, totalQ);
      headline = isMatch && s.mode === 'match-social' ? '짝 ' + s.correct + ' / ' + s.totalPairs + '쌍 성공!' : '카드 짝 ' + s.correct + ' / ' + s.totalPairs + '쌍 성공!';
    }
    var emoji = pct >= 90 ? '🏆' : (pct >= 70 ? '🌟' : (pct >= 50 ? '💪' : '🌱'));
    var msg = pct >= 90 ? '최고예요! 오늘의 탐험대장이에요!' : (pct >= 70 ? '잘했어요! 한 번 더 하면 완벽해요!' : (pct >= 50 ? '좋아요! 틀린 문제는 다시 도전에서 만나요.' : '괜찮아요! 틀린 문제를 다시 풀면 쑥쑥 늘어요.'));
    if (isMatch && s.wrong > 0) subline = '실수로 짝을 잘못 지은 횟수: ' + s.wrong + '번';
    else if (isMatch) subline = '한 번에 모두 짝을 찾았어요!';
    else subline = (s.wrong ? '틀린 문제 ' + s.wrong + '개는 ❌ 다시 도전에 저장했어요.' : '모든 문제를 맞혔어요!');

    var subjForRetry = isReview ? null : s.subject;
    var modeForRetry = s.mode === 'quiz' ? 'quiz' : 'match';

    SND.play('finish');
    $('#screen').innerHTML =
      '<section class="result-wrap">' +
        '<article class="result-card">' +
          '<div class="result-emoji" aria-hidden="true">' + emoji + '</div>' +
          '<h1 class="result-title">' + (isReview ? '다시 도전 결과' : '탐험 성공!') + '</h1>' +
          '<p class="result-score">' + headline + '</p>' +
          '<div class="result-stars">이번 탐험에서 모은 별 <b>⭐ +' + s.stars + '</b></div>' +
          '<div class="result-bar"><i style="width:' + pct + '%"></i></div>' +
          '<p class="result-msg">' + msg + '</p>' +
          '<p class="result-sub">' + subline + '</p>' +
          '<div class="result-actions">' +
            '<button class="btn btn-primary btn-big" id="againBtn">🔁 한 번 더 탐험</button>' +
            '<button class="btn btn-soft btn-big" id="homeBtn">🏠 홈으로</button>' +
            (state.wrong.length ? '<button class="btn btn-retry-soft" id="resultRetry">❌ 다시 도전하기 (' + state.wrong.length + '문제)</button>' : '') +
          '</div>' +
        '</article>' +
      '</section>';

    $('#againBtn').addEventListener('click', function () {
      if (isReview) startReview();
      else startSession(subjForRetry, modeForRetry);
    });
    $('#homeBtn').addEventListener('click', function () { SND.play('click'); showHome(); });
    var rr = $('#resultRetry');
    if (rr) rr.addEventListener('click', function () { SND.play('click'); startReview(); });
    scrollTop();
  }

  /* ───────────── 다시 도전 목록 ───────────── */
  function showReviewList() {
    clearPending();
    session = null;
    var list = state.wrong.slice().sort(function (a, b) {
      return (b.misses || 0) - (a.misses || 0) || String(b.lastAt || '').localeCompare(String(a.lastAt || ''));
    });
    var listHtml;
    if (!list.length) {
      listHtml = '<div class="empty-box"><div class="empty-emoji">🌟</div><p>아직 틀린 문제가 없어요!<br>문제를 풀다가 틀리면 이곳에 자동으로 모여요.</p></div>';
    } else {
      listHtml = '<div class="review-list">' + list.map(function (w, i) {
        var q = w.snapshot; var s = SUBJECTS[q.subject] || SUBJECTS.math;
        return '<div class="review-item">' +
          '<span class="review-no">' + (i + 1) + '</span>' +
          '<div class="review-body">' +
            '<div class="review-top"><span class="top-subj" style="background:' + s.soft + ';color:' + s.dark + '">' + s.emoji + ' ' + s.short + '</span>' +
            ((w.misses || 1) > 1 ? '<span class="miss-chip">' + w.misses + '번 틀림</span>' : '') + '</div>' +
            '<div class="review-q">' + esc(plainText(q.prompt)) + '</div>' +
            '<div class="review-a">정답: <b>' + esc(plainText(q.choices[q.answer])) + '</b></div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    }
    $('#screen').innerHTML =
      '<section class="intro review-page">' +
        '<button class="btn btn-ghost back-btn" id="reviewBack">← 홈으로</button>' +
        '<div class="intro-card">' +
          '<div class="intro-hero">' +
            '<span class="intro-emoji" aria-hidden="true">❌</span>' +
            '<div><span class="intro-tag">틀린 문제 자동 저장</span><h1>다시 도전</h1><p>틀린 문제를 다시 풀어서 오답을 정복해 봐요! 맞히면 목록에서 사라져요.</p></div>' +
          '</div>' +
          (list.length ? '<div class="intro-actions"><button class="btn btn-primary btn-big btn-retry-main" id="reviewStart">❌ 다시 도전 시작! <small>(' + Math.min(list.length, 8) + '문제)</small></button></div>' : '') +
          listHtml +
        '</div>' +
      '</section>';
    $('#reviewBack').addEventListener('click', function () { SND.play('click'); showHome(); });
    var rs = $('#reviewStart');
    if (rs) rs.addEventListener('click', function () { startReview(); });
    scrollTop();
  }

  /* ───────────── 스티커 도감 모달 ───────────── */
  function openStickers() {
    var cards = STICKERS.map(function (st) {
      var on = state.stickers.indexOf(st.id) >= 0;
      return '<div class="sticker-card' + (on ? ' unlocked' : ' locked') + '">' +
        '<div class="sticker-emoji" aria-hidden="true">' + (on ? st.emoji : '🔒') + '</div>' +
        '<div class="sticker-name">' + st.name + '</div>' +
        '<div class="sticker-desc">' + st.desc + '</div>' +
      '</div>';
    }).join('');
    openModal(
      '<div class="modal-backdrop" id="modalBackdrop">' +
        '<div class="modal sticker-modal" role="dialog" aria-modal="true" aria-labelledby="stickerTitle">' +
          '<div class="modal-head"><h2 id="stickerTitle">⭐ 스티커 도감</h2><button class="modal-close" id="modalClose" aria-label="닫기">✕</button></div>' +
          '<p class="report-date">별을 모으고 문제를 맞히면 스티커가 열려요! (' + state.stickers.length + ' / ' + STICKERS.length + '개 해금)</p>' +
          '<div class="sticker-grid">' + cards + '</div>' +
        '</div>' +
      '</div>'
    );
    bindModalClose();
  }

  function bindModalClose() {
    var close = $('#modalClose');
    if (close) close.addEventListener('click', function () { SND.play('click'); closeModal(); });
    var bd = $('#modalBackdrop');
    if (bd) bd.addEventListener('click', function (e) { if (e.target === bd) closeModal(); });
  }

  /* ───────────── 부모님 리포트 ───────────── */
  function getReport() {
    var todayK = dayKey();
    var day = state.days[todayK] || null;
    var tc = 0, tt = 0, ts = 0;
    if (day) SUBJECT_ORDER.forEach(function (s) { var x = day[s] || { c: 0, t: 0 }; tc += x.c; tt += x.t; });
    if (day) ts = day.stars || 0;
    var week = { c: 0, t: 0, stars: 0, days: 0 };
    for (var i = 0; i < 7; i++) {
      var k = addDays(todayK, -i);
      var dd = state.days[k];
      if (!dd) continue;
      var dayT = 0;
      SUBJECT_ORDER.forEach(function (s) { var x = dd[s] || { c: 0, t: 0 }; week.c += x.c; week.t += x.t; dayT += x.t; });
      week.stars += dd.stars || 0;
      if (dayT > 0) week.days += 1;
    }
    var m = getMetrics();
    var top = state.wrong.slice().sort(function (a, b) {
      return (b.misses || 0) - (a.misses || 0) || String(b.lastAt || '').localeCompare(String(a.lastAt || ''));
    }).slice(0, 5);
    return { todayKey: todayK, today: { c: tc, t: tt, stars: ts }, week: week, metrics: m, top: top };
  }

  function buildShareText(r) {
    var m = r.metrics;
    var lines = [];
    lines.push('📚 5학년 탐험대! 학습 리포트');
    lines.push('(' + koreanDate(r.todayKey) + ')');
    lines.push('');
    lines.push('✅ 오늘 학습: ' + r.today.t + '문제 중 ' + r.today.c + '문제 정답 (' + pctText(r.today.c, r.today.t) + ')');
    lines.push('🗓️ 최근 7일: ' + r.week.t + '문제 중 ' + r.week.c + '문제 정답 (' + pctText(r.week.c, r.week.t) + ') · ' + r.week.days + '일 학습');
    lines.push('🔥 연속 학습: ' + state.streak.count + '일');
    lines.push('');
    lines.push('📈 과목별 정답률');
    SUBJECT_ORDER.forEach(function (s) {
      var x = m.sub[s];
      lines.push('• ' + SUBJECTS[s].emoji + ' ' + SUBJECTS[s].short + ' ' + pctText(x.c, x.t) + (x.t ? ' (' + x.t + '문제 중 ' + x.c + '문제)' : ''));
    });
    lines.push('');
    lines.push('💪 연습이 더 필요한 문제 TOP ' + (r.top.length || 0));
    if (!r.top.length) lines.push('• 아직 없어요!');
    else r.top.forEach(function (w, i) {
      var q = w.snapshot; var s = SUBJECTS[q.subject] || SUBJECTS.math;
      lines.push((i + 1) + '. [' + s.short + '] ' + plainText(q.prompt) + ' → 정답: ' + plainText(q.choices[q.answer]) + ((w.misses || 1) > 1 ? ' (' + w.misses + '번 틀림)' : ''));
    });
    lines.push('');
    var earned = state.stickers.map(function (id) { var st = null; STICKERS.forEach(function (x) { if (x.id === id) st = x; }); return st; }).filter(Boolean);
    lines.push('🏅 획득 스티커 (' + earned.length + '/' + STICKERS.length + '): ' + (earned.length ? earned.map(function (st) { return st.emoji + ' ' + st.name; }).join(', ') : '아직 없어요'));
    lines.push('');
    lines.push('오늘도 스스로 탐험을 이어 간 우리 아이, 정말 대견해요! 🌱');
    lines.push('- 5학년 탐험대! -');
    return lines.join('\n');
  }

  function buildMail(r) {
    var m = r.metrics;
    var subject = '[학습 리포트] ' + r.todayKey + ' 5학년 탐험대 결과';
    var lines = [];
    lines.push('안녕하세요, 부모님!');
    lines.push('오늘 아이가 「5학년 탐험대!」에서 공부한 기록을 보내드려요.');
    lines.push('');
    lines.push('■ 오늘 학습');
    lines.push('- 푼 문제: ' + r.today.t + '문제 / 정답 ' + r.today.c + '문제 (' + pctText(r.today.c, r.today.t) + ')');
    lines.push('- 오늘 모은 별: ⭐ ' + r.today.stars + '개');
    lines.push('');
    lines.push('■ 최근 7일 합계');
    lines.push('- 푼 문제: ' + r.week.t + '문제 / 정답 ' + r.week.c + '문제 (' + pctText(r.week.c, r.week.t) + ')');
    lines.push('- 학습한 날: ' + r.week.days + '일');
    lines.push('');
    lines.push('■ 연속 학습 일수: ' + state.streak.count + '일 🔥');
    lines.push('');
    lines.push('■ 과목별 정답률');
    SUBJECT_ORDER.forEach(function (s) {
      var x = m.sub[s];
      lines.push('- ' + SUBJECTS[s].emoji + ' ' + SUBJECTS[s].short + ': ' + (x.t ? pctText(x.c, x.t) + ' (' + x.t + '문제 중 ' + x.c + '문제 정답)' : '아직 기록 없음'));
    });
    lines.push('');
    lines.push('■ 연습이 더 필요한 문제 TOP 5');
    if (!r.top.length) lines.push('1. 아직 틀린 문제가 없어요!');
    else r.top.forEach(function (w, i) {
      var q = w.snapshot; var s = SUBJECTS[q.subject] || SUBJECTS.math;
      lines.push((i + 1) + '. [' + s.short + '] ' + plainText(q.prompt));
      lines.push('   → 정답: ' + plainText(q.choices[q.answer]) + ((w.misses || 1) > 1 ? ' (' + w.misses + '번 틀림)' : ''));
    });
    lines.push('');
    var earned = state.stickers.map(function (id) { var st = null; STICKERS.forEach(function (x) { if (x.id === id) st = x; }); return st; }).filter(Boolean);
    lines.push('■ 획득 스티커 (' + earned.length + '/' + STICKERS.length + ')');
    lines.push(earned.length ? '- ' + earned.map(function (st) { return st.emoji + ' ' + st.name; }).join(', ') : '- 아직 없어요');
    lines.push('');
    lines.push('아이의 오늘 노력을 함께 칭찬해 주세요. 감사합니다!');
    lines.push('- 5학년 탐험대! -');
    var body = lines.join('\n');
    var email = r.parentEmail || '';
    var href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    return { href: href, subject: subject, body: body };
  }

  function openReport() {
    var r = getReport();
    var m = r.metrics;
    var today = r.today, week = r.week;
    var streakDays = state.streak.count;

    var bars = SUBJECT_ORDER.map(function (s) {
      var x = m.sub[s];
      var p = pctNum(x.c, x.t);
      return '<div class="sbar-row">' +
        '<span class="sbar-name">' + SUBJECTS[s].emoji + ' ' + SUBJECTS[s].short + '</span>' +
        '<div class="sbar-track" role="img" aria-label="' + SUBJECTS[s].short + ' 정답률 ' + (x.t ? p + '%' : '기록 없음') + '"><i style="width:' + p + '%;background:' + SUBJECTS[s].color + '"></i></div>' +
        '<span class="sbar-val">' + (x.t ? p + '%' : '–') + (x.t ? '<small> (' + x.c + '/' + x.t + ')</small>' : '<small> 기록 없음</small>') + '</span>' +
      '</div>';
    }).join('');

    var topHtml;
    if (!r.top.length) {
      topHtml = '<p class="report-empty">아직 틀린 문제가 없어요! 정말 멋져요 🌟</p>';
    } else {
      topHtml = '<ol class="top-list">' + r.top.map(function (w) {
        var q = w.snapshot; var s = SUBJECTS[q.subject] || SUBJECTS.math;
        return '<li class="top-item">' +
          '<span class="top-subj" style="background:' + s.soft + ';color:' + s.dark + '">' + s.short + '</span>' +
          '<div class="top-body">' +
            '<div class="top-q">' + esc(plainText(q.prompt)) + '</div>' +
            '<div class="top-a">정답: <b>' + esc(plainText(q.choices[q.answer])) + '</b>' + ((w.misses || 1) > 1 ? ' · ' + w.misses + '번 틀림' : '') + '</div>' +
          '</div>' +
        '</li>';
      }).join('') + '</ol>';
    }

    var earned = state.stickers.map(function (id) { var st = null; STICKERS.forEach(function (x) { if (x.id === id) st = x; }); return st; }).filter(Boolean);
    var stickersHtml = earned.length
      ? earned.map(function (st) { return '<span class="report-sticker"><span class="rs-emoji">' + st.emoji + '</span>' + st.name + '</span>'; }).join('')
      : '<p class="report-empty">아직 획득한 스티커가 없어요. 문제를 풀면 스티커가 열려요!</p>';

    var emailVal = state.parentEmail || '';

    openModal(
      '<div class="modal-backdrop" id="modalBackdrop">' +
        '<div class="modal report-modal" role="dialog" aria-modal="true" aria-labelledby="reportTitle">' +
          '<div class="modal-head">' +
            '<div><h2 id="reportTitle">📊 부모님 리포트</h2><p class="report-date">' + koreanDate(r.todayKey) + ' 기준 · 우리 아이의 오늘 탐험 기록이에요</p></div>' +
            '<button class="modal-close" id="modalClose" aria-label="닫기">✕</button>' +
          '</div>' +
          '<div class="report-grid">' +
            '<div class="report-col report-col-main">' +
              '<div class="report-tiles">' +
                '<div class="rtile rtile-today"><div class="rtile-label">📅 오늘 학습</div><div class="rtile-value">' + today.t + '문제</div><div class="rtile-sub">정답 ' + today.c + '개 · ' + pctText(today.c, today.t) + '</div></div>' +
                '<div class="rtile rtile-week"><div class="rtile-label">🗓️ 최근 7일 합계</div><div class="rtile-value">' + week.t + '문제</div><div class="rtile-sub">정답 ' + week.c + '개 · ' + pctText(week.c, week.t) + ' · ' + week.days + '일 학습</div></div>' +
                '<div class="rtile rtile-streak"><div class="rtile-label">🔥 연속 학습</div><div class="rtile-value">' + streakDays + '일</div><div class="rtile-sub">' + (streakDays >= 1 ? '오늘도 탐험 중!' : '오늘부터 시작해요') + '</div></div>' +
                '<div class="rtile rtile-star"><div class="rtile-label">⭐ 모은 별 · 스티커</div><div class="rtile-value">' + state.stars + '개</div><div class="rtile-sub">🏅 스티커 ' + state.stickers.length + ' / ' + STICKERS.length + '개</div></div>' +
              '</div>' +
              '<section class="report-sec">' +
                '<h3>📈 과목별 정답률</h3>' +
                '<div class="subject-bars">' + bars + '</div>' +
              '</section>' +
              '<section class="report-sec">' +
                '<h3>🔥 연습이 더 필요한 문제 TOP 5</h3>' +
                topHtml +
              '</section>' +
            '</div>' +
            '<div class="report-col report-col-side">' +
              '<section class="report-sec">' +
                '<h3>🏅 획득 스티커</h3>' +
                '<div class="report-stickers">' + stickersHtml + '</div>' +
              '</section>' +
              '<section class="report-sec report-share">' +
                '<h3>📨 엄마아빠에게 보내기</h3>' +
                '<label class="share-label" for="parentEmail">받는 부모님 이메일</label>' +
                '<div class="email-row">' +
                  '<input type="email" id="parentEmail" class="text-input" placeholder="parent@example.com" value="' + esc(emailVal) + '" autocomplete="email" inputmode="email" spellcheck="false">' +
                  '<button class="btn btn-mail" id="mailBtn">📧 메일로 보내기</button>' +
                '</div>' +
                '<p class="email-status" id="emailStatus" role="status"></p>' +
                '<div class="share-divider"></div>' +
                '<button class="btn btn-share btn-block" id="copyBtn">📋 카톡 공유용 복사</button>' +
                '<p class="copy-status" id="copyStatus" role="status"></p>' +
                '<textarea id="shareText" class="share-text" rows="6" readonly hidden aria-label="공유용 요약 텍스트"></textarea>' +
                '<div class="share-row2">' +
                  '<button class="btn btn-json" id="jsonBtn">💾 기록 저장(JSON)</button>' +
                  '<div id="resetZone" class="reset-zone"><button class="btn btn-danger-ghost" id="resetBtn">🗑️ 초기화</button></div>' +
                '</div>' +
              '</section>' +
            '</div>' +
          '</div>' +
          '<a id="mailLink" class="mail-link-hidden" aria-hidden="true" tabindex="-1"></a>' +
        '</div>' +
      '</div>'
    );

    bindModalClose();
    var emailInput = $('#parentEmail');
    function persistEmail() {
      var v = (emailInput.value || '').trim();
      if (state.parentEmail !== v) { state.parentEmail = v; saveState(); }
    }
    emailInput.addEventListener('input', persistEmail);
    emailInput.addEventListener('blur', persistEmail);
    emailInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); handleMail(); } });

    $('#mailBtn').addEventListener('click', handleMail);
    $('#copyBtn').addEventListener('click', handleCopy);
    $('#jsonBtn').addEventListener('click', handleSaveJson);
    bindResetButton();
  }

  function bindResetButton() {
    var btn = $('#resetBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      SND.play('click');
      var zone = $('#resetZone');
      zone.innerHTML =
        '<div class="reset-confirm">' +
          '<p>정말 모든 학습 기록을 지울까요?<br><small>날짜별 기록 · 오답 · 별 · 스티커 · 저장한 이메일이 모두 사라지고 되돌릴 수 없어요.</small></p>' +
          '<div class="reset-btns"><button class="btn btn-ghost btn-sm" id="resetCancel">취소</button><button class="btn btn-danger btn-sm" id="resetOk">네, 지우기</button></div>' +
        '</div>';
      $('#resetCancel').addEventListener('click', function () {
        zone.innerHTML = '<button class="btn btn-danger-ghost" id="resetBtn">🗑️ 초기화</button>';
        bindResetButton();
      });
      $('#resetOk').addEventListener('click', function () {
        state = defaultState();
        saveState();
        SND.setEnabled(state.sound);
        closeModal();
        updateTopbar();
        showHome();
        toast('기록을 깨끗이 지웠어요. 다시 첫 탐험을 시작해요!', 2600);
      });
    });
  }

  function handleMail() {
    var emailInput = $('#parentEmail');
    var status = $('#emailStatus');
    if (!emailInput || !status) return;
    var email = (emailInput.value || '').trim();
    state.parentEmail = email;
    saveState();
    if (!email) {
      status.className = 'email-status bad';
      status.textContent = '받는 메일 주소를 먼저 입력해 주세요!';
      SND.play('wrong');
      emailInput.focus();
      return;
    }
    if (!EMAIL_RE.test(email)) {
      status.className = 'email-status bad';
      status.textContent = '이메일 주소를 다시 확인해 주세요. (예: parent@example.com)';
      SND.play('wrong');
      emailInput.focus();
      return;
    }
    var r = getReport();
    r.parentEmail = email;
    var mail = buildMail(r);
    var link = $('#mailLink');
    link.href = mail.href;
    link.setAttribute('data-subject', mail.subject);
    link.setAttribute('data-body', mail.body);
    status.className = 'email-status ok';
    status.innerHTML = '📧 메일 앱을 열고 있어요… 제목: <b>' + esc(mail.subject) + '</b>';
    SND.play('star');
    try { link.click(); } catch (e) { try { window.location.href = mail.href; } catch (e2) {} }
  }

  function handleCopy() {
    var text = buildShareText(getReport());
    var ta = $('#shareText');
    var st = $('#copyStatus');
    ta.hidden = false;
    ta.value = text;
    function done(ok) {
      if (ok) {
        st.className = 'copy-status ok';
        st.textContent = '✅ 복사했어요! 카톡이나 문자에 붙여넣어 보세요.';
        SND.play('star');
      } else {
        st.className = 'copy-status bad';
        st.textContent = '아래 글을 길게 눌러 전체 선택한 뒤 복사해 주세요.';
      }
    }
    function fallback() {
      try {
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        done(!!ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(fallback);
    } else {
      fallback();
    }
  }

  function handleSaveJson() {
    try {
      var payload = {
        app: '5학년 탐험대!',
        storageKey: KEY,
        exportedAt: new Date().toISOString(),
        record: state
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'grade5-explorer-' + dayKey() + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
      toast('💾 기록 파일을 저장했어요!', 2200);
      SND.play('star');
    } catch (e) {
      toast('저장에 문제가 생겼어요. 다시 시도해 주세요.');
    }
  }

  /* ───────────── 키보드 · 시작 ───────────── */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isModalOpen()) closeModal();
  });

  /* ───────────── 검증용 읽기 전용 도우미 ───────────── */
  window.__g5 = {
    current: function () {
      if (!session) return null;
      if (session.mode === 'quiz') {
        var q = session.questions[session.idx];
        return {
          mode: 'quiz', subject: q.subject, key: q.key, qtype: q.qtype || null,
          idx: session.idx, total: session.questions.length, answered: session.answered, isReview: !!session.isReview,
          prompt: plainText(q.prompt), choices: q.choices.map(plainText), answer: q.answer, answerText: plainText(q.choices[q.answer]),
          hintCount: (q.hintSteps || []).length,
          sessionStats: { correct: session.correct, wrong: session.wrong, stars: session.stars }
        };
      }
      if (session.mode === 'match-social') {
        return {
          mode: 'match-social', selL: session.selL, selR: session.selR, busy: session.busy,
          matched: Object.keys(session.matched),
          pairs: session.pairs.map(function (p) { return { id: p.id, person: p.person, work: p.work }; }),
          left: session.left, right: session.right,
          sessionStats: { correct: session.correct, wrong: session.wrong, stars: session.stars }
        };
      }
      if (session.mode === 'match-english') {
        return {
          mode: 'match-english', flipped: session.flipped.slice(), busy: session.busy,
          matched: Object.keys(session.matched),
          cards: session.cards.map(function (c) { return { pair: c.pair, side: c.side, text: c.text }; }),
          sessionStats: { correct: session.correct, wrong: session.wrong, stars: session.stars }
        };
      }
      return null;
    },
    state: function () { return JSON.parse(JSON.stringify(state)); },
    report: function () { var r = getReport(); r.parentEmail = state.parentEmail || 'parent@example.com'; return { share: buildShareText(r), mail: buildMail(r), summary: r }; }
  };

  /* ───────────── 부팅 ───────────── */
  SND.setEnabled(state.sound);
  renderTopbar();
  showHome();
})();
