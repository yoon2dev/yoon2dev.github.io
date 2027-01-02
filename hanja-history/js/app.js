/* =========================================================
   조선 실록 한자 수사대 — 게임 로직
   - 한자 단서 수사 (객관식 6유형)
   - 연표 수사 (4장 시대순 배열)
   - 사자성어·유사한자 대결
   - 오답 수사 수첩 (틀린 문제 자동 저장 → 다시 풀기 → 맞히면 졸업)
   - 부모님 리포트 (localStorage hanja_history_v1, 카톡 공유, JSON 저장, mailto, 초기화)
   외부 의존성 없음.
   ========================================================= */
(function () {
  'use strict';

  var D = window.HANJA_DATA;
  var STORE_KEY = 'hanja_history_v1';
  var OPT_LABELS = ['甲', '乙', '丙', '丁'];
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  var LEVELS = [
    { min: 0, title: '수사 견습생' },
    { min: 5, title: '실록 서기관' },
    { min: 15, title: '한자 수사관' },
    { min: 30, title: '수석 수사관' },
    { min: 50, title: '실록 탐정' },
    { min: 80, title: '조선 최고 명탐정' }
  ];

  var MODE_INFO = {
    clue: { name: '한자 단서 수사', icon: '🕵️', short: '한자 단서 수사' },
    timeline: { name: '연표 수사', icon: '📜', short: '연표 수사' },
    idiom: { name: '사자성어·유사한자 대결', icon: '⚔️', short: '사자성어 대결' },
    notebook: { name: '오답 수사 수첩', icon: '❌', short: '오답 수첩' }
  };

  /* ───────────── 기본 유틸 ───────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateToStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return dateToStr(new Date()); }
  function parseDate(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function shiftDate(s, delta) { var d = parseDate(s); d.setDate(d.getDate() + delta); return dateToStr(d); }
  function shortDate(s) { var p = s.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }

  /* ───────────── 저장소 (localStorage: hanja_history_v1) ───────────── */
  function defaultStore() {
    return {
      version: 1,
      records: [],       /* [{date, mode, total, correct}] — 날짜·모드별 누적 */
      eraStats: {},      /* {시대: {total, correct}} */
      wrongBook: {},     /* {qid: 문항 스냅샷 + wrongCount, lastWrong} */
      missLog: {},       /* {qid: {label, count, mode, lastWrong}} — 졸업 후에도 TOP5용 누적 */
      graduated: 0,
      activeDates: [],   /* 학습한 날짜들 (연속 학습 일수 계산) */
      stars: 0,
      starsByDate: {},
      totalAnswered: 0,
      totalCorrect: 0,
      sound: true,
      parentEmail: ''
    };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      var obj = JSON.parse(raw);
      var base = defaultStore();
      for (var k in base) { if (Object.prototype.hasOwnProperty.call(base, k) && obj[k] === undefined) obj[k] = base[k]; }
      return obj;
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  var store = loadStore();

  /* ───────────── 통계 헬퍼 ───────────── */
  function levelInfo(stars) {
    var idx = 0;
    for (var i = 0; i < LEVELS.length; i++) { if (stars >= LEVELS[i].min) idx = i; }
    var cur = LEVELS[idx];
    var next = LEVELS[idx + 1] || null;
    var progress = next ? Math.min(1, Math.max(0, (stars - cur.min) / (next.min - cur.min))) : 1;
    return {
      level: idx + 1, title: cur.title, min: cur.min,
      next: next ? next.min : null, nextTitle: next ? next.title : null,
      progress: progress
    };
  }

  function todayStat() {
    var d = todayStr(), total = 0, correct = 0;
    store.records.forEach(function (r) { if (r.date === d) { total += r.total; correct += r.correct; } });
    return { date: d, total: total, correct: correct, rate: total ? Math.round(correct / total * 100) : 0, stars: store.starsByDate[d] || 0 };
  }

  function rangeStat(days) {
    var dates = [];
    for (var i = days - 1; i >= 0; i--) dates.push(shiftDate(todayStr(), -i));
    var set = {};
    dates.forEach(function (d) { set[d] = true; });
    var total = 0, correct = 0;
    store.records.forEach(function (r) { if (set[r.date]) { total += r.total; correct += r.correct; } });
    return { dates: dates, total: total, correct: correct, rate: total ? Math.round(correct / total * 100) : 0 };
  }

  function dailySeries(days) {
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var d = shiftDate(todayStr(), -i), total = 0, correct = 0;
      store.records.forEach(function (r) { if (r.date === d) { total += r.total; correct += r.correct; } });
      out.push({ date: d, total: total, correct: correct, rate: total ? Math.round(correct / total * 100) : 0 });
    }
    return out;
  }

  function modeStat(mode) {
    var total = 0, correct = 0;
    store.records.forEach(function (r) { if (r.mode === mode) { total += r.total; correct += r.correct; } });
    return { total: total, correct: correct, rate: total ? Math.round(correct / total * 100) : 0 };
  }

  function streakCount() {
    var set = {};
    store.activeDates.forEach(function (d) { set[d] = true; });
    var cur = todayStr();
    if (!set[cur]) {
      cur = shiftDate(cur, -1);
      if (!set[cur]) return 0;
    }
    var n = 0;
    while (set[cur]) { n++; cur = shiftDate(cur, -1); }
    return n;
  }

  function wrongList() {
    return Object.keys(store.wrongBook).map(function (k) { return store.wrongBook[k]; });
  }

  function topMistakes(n) {
    return Object.keys(store.missLog).map(function (k) { return store.missLog[k]; })
      .sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return String(b.lastWrong || '').localeCompare(String(a.lastWrong || ''));
      })
      .slice(0, n);
  }

  /* ───────────── 정답 기록 ───────────── */
  function recordAnswer(mode, era, correct, q) {
    var d = todayStr();
    var rec = null;
    for (var i = 0; i < store.records.length; i++) {
      if (store.records[i].date === d && store.records[i].mode === mode) { rec = store.records[i]; break; }
    }
    if (!rec) { rec = { date: d, mode: mode, total: 0, correct: 0 }; store.records.push(rec); }
    rec.total++;
    if (correct) rec.correct++;

    if (era) {
      if (!store.eraStats[era]) store.eraStats[era] = { total: 0, correct: 0 };
      store.eraStats[era].total++;
      if (correct) store.eraStats[era].correct++;
    }

    if (store.activeDates.indexOf(d) < 0) { store.activeDates.push(d); store.activeDates.sort(); }
    store.totalAnswered++;
    if (correct) {
      store.totalCorrect++;
      store.stars++;
      store.starsByDate[d] = (store.starsByDate[d] || 0) + 1;
    } else {
      addWrong(q);
    }
    saveStore();
    updateTopBadges();
  }

  function addStars(n) {
    if (!n) return;
    var d = todayStr();
    store.stars += n;
    store.starsByDate[d] = (store.starsByDate[d] || 0) + n;
    saveStore();
    updateTopBadges();
  }

  function addWrong(q) {
    var d = todayStr();
    var prev = store.wrongBook[q.qid];
    var snap = JSON.parse(JSON.stringify(q));
    snap.wrongCount = (prev && prev.wrongCount ? prev.wrongCount : 0) + 1;
    snap.lastWrong = d;
    store.wrongBook[q.qid] = snap;

    var m = store.missLog[q.qid] || { label: q.label, count: 0, mode: q.origMode || q.mode };
    m.count++;
    m.lastWrong = d;
    m.label = q.label;
    m.mode = q.origMode || q.mode;
    store.missLog[q.qid] = m;
  }

  /* ───────────── 문제 생성: 공통 ───────────── */
  var ALL_CHARS = (function () {
    var arr = [], seen = {};
    D.CLUE_ITEMS.forEach(function (it) {
      it.chars.forEach(function (c) {
        if (!seen[c[0]]) { seen[c[0]] = true; arr.push(c); }
      });
    });
    return arr;
  })();

  function pickTexts(pool, item, field, n, preferEra) {
    var seen = {};
    seen[item[field]] = true;
    var same = [], other = [];
    shuffle(pool).forEach(function (x) {
      if (x.id === item.id || !x[field]) return;
      if (preferEra && x.era === item.era) same.push(x); else other.push(x);
    });
    var out = [];
    same.concat(other).forEach(function (x) {
      if (out.length >= n) return;
      var t = x[field];
      if (!seen[t]) { seen[t] = true; out.push(t); }
    });
    return out;
  }

  /* ───────────── 1) 한자 단서 수사 문제 ───────────── */
  var CLUE_TYPE_NAMES = { meaning: '뜻', reading: '음', era: '시대', event: '역사 사실', hanja: '한자어', charhun: '훈·음' };

  function buildClueQuestion(item, type) {
    var list = D.CLUE_ITEMS;
    var charsHint = item.chars.map(function (c) { return c[0] + '(' + c[1] + ')'; }).join(' · ');
    var base = {
      kind: 'mcq', mode: 'clue', origMode: 'clue', era: item.era,
      hanja: '', reading: item.reading, sub: '', display: 'none', optionsStyle: '',
      hint: charsHint, explain: item.explain
    };

    if (type === 'meaning') {
      base.qid = 'clue:' + item.id + ':meaning';
      base.type = 'meaning';
      base.tag = '한자 단서 수사 · 뜻';
      base.label = item.hanja + '(' + item.reading + ') 뜻';
      base.prompt = '다음 한자어의 뜻으로 알맞은 것은?';
      base.display = 'hanja';
      base.hanja = item.hanja;
      base.options = shuffle([item.meaning].concat(pickTexts(list, item, 'meaning', 3, true)));
      base.answer = item.meaning;
      base.hint = '훈·음 힌트: ' + charsHint;
      base.explain = item.meaning + '. ' + item.explain;
      return base;
    }
    if (type === 'reading') {
      base.qid = 'clue:' + item.id + ':reading';
      base.type = 'reading';
      base.tag = '한자 단서 수사 · 음';
      base.label = item.hanja + '(' + item.reading + ') 읽기';
      base.prompt = '다음 한자어의 음을 바르게 읽은 것은?';
      base.display = 'hanja';
      base.hanja = item.hanja;
      base.options = shuffle([item.reading].concat(pickTexts(list, item, 'reading', 3, false)));
      base.answer = item.reading;
      base.hint = '첫 글자 ' + item.chars[0][0] + '의 훈·음: ' + item.chars[0][1];
      base.explain = item.hanja + '는 「' + item.reading + '」라고 읽어요. ' + item.meaning + '.';
      return base;
    }
    if (type === 'era') {
      base.qid = 'clue:' + item.id + ':era';
      base.type = 'era';
      base.tag = '한자 단서 수사 · 시대';
      base.label = item.hanja + '(' + item.reading + ') 시대';
      base.prompt = '이 한자어가 등장한 시대(시기)로 알맞은 것은?';
      base.display = 'hanja';
      base.hanja = item.hanja;
      base.sub = item.meaning;
      var eras = shuffle(D.ERAS.filter(function (e) { return e !== item.era; })).slice(0, 3);
      base.options = shuffle([item.era].concat(eras));
      base.answer = item.era;
      base.hint = '음 힌트: ' + item.reading;
      base.explain = item.hanja + '(' + item.reading + ')은 ' + item.era + '의 단서예요. ' + item.event + '.';
      return base;
    }
    if (type === 'event') {
      base.qid = 'clue:' + item.id + ':event';
      base.type = 'event';
      base.tag = '한자 단서 수사 · 역사 사실';
      base.label = item.hanja + '(' + item.reading + ') 역사 사실';
      base.prompt = '다음 한자어와 가장 관계 깊은 역사적 사실은?';
      base.display = 'hanja';
      base.hanja = item.hanja;
      base.options = shuffle([item.event].concat(pickTexts(list, item, 'event', 3, false)));
      base.answer = item.event;
      base.hint = '음 힌트: ' + item.reading;
      base.explain = item.event + '. ' + item.explain;
      return base;
    }
    if (type === 'hanja') {
      base.qid = 'clue:' + item.id + ':hanja';
      base.type = 'hanja';
      base.tag = '한자 단서 수사 · 한자어';
      base.label = item.hanja + '(' + item.reading + ') 쓰기';
      base.prompt = '다음 뜻과 음에 해당하는 한자어는?';
      base.sub = '「' + item.reading + '」 — ' + item.meaning;
      base.optionsStyle = 'hanja';
      base.options = shuffle([item.hanja].concat(pickTexts(list, item, 'hanja', 3, true)));
      base.answer = item.hanja;
      base.hint = '훈·음 힌트: ' + charsHint;
      base.explain = item.hanja + '(' + item.reading + ') — ' + item.meaning + '. ' + item.explain;
      return base;
    }
    /* charhun */
    var ch = item.chars[Math.floor(Math.random() * item.chars.length)];
    base.qid = 'clue:' + item.id + ':charhun:' + ch[0];
    base.type = 'charhun';
    base.tag = '한자 단서 수사 · 훈·음';
    base.label = '「' + ch[0] + '」 훈·음 (' + item.hanja + ')';
    base.prompt = '「' + ch[0] + '」 자의 훈과 음으로 알맞은 것은?';
    base.display = 'char';
    base.hanja = ch[0];
    base.optionsStyle = 'char';
    var seenOpt = {}; seenOpt[ch[1]] = true;
    var distract = [];
    shuffle(ALL_CHARS).forEach(function (c) {
      if (distract.length >= 3) return;
      if (!seenOpt[c[1]]) { seenOpt[c[1]] = true; distract.push(c[1]); }
    });
    base.options = shuffle([ch[1]].concat(distract));
    base.answer = ch[1];
    base.hint = '이 글자는 ' + item.hanja + '(' + item.reading + ')에 쓰여요.';
    base.explain = ch[0] + ' — ' + ch[1] + '. ' + item.hanja + '(' + item.reading + '): ' + item.meaning + '.';
    return base;
  }

  function genClueRound() {
    var items = shuffle(D.CLUE_ITEMS).slice(0, 10);
    var types = shuffle(['meaning', 'reading', 'era', 'event', 'hanja', 'charhun', 'meaning', 'reading', 'era', 'event']);
    return items.map(function (it, i) { return buildClueQuestion(it, types[i]); });
  }

  /* ───────────── 2) 연표 수사 문제 ───────────── */
  function buildTimelineQuestion(set) {
    var sorted = set.events.slice().sort(function (a, b) { return a.year - b.year; });
    return {
      qid: 'timeline:' + set.id, kind: 'timeline', mode: 'timeline', origMode: 'timeline',
      era: set.era, type: 'order', title: set.title,
      tag: '연표 수사 · 시대순 배열',
      label: '연표 · ' + set.title,
      prompt: '다음 사건 카드 4장을 시대순으로 배열하세요.',
      sub: set.title,
      events: set.events.map(function (e) { return { name: e.name, date: e.date, year: e.year }; }),
      order: sorted.map(function (e) { return e.name; }),
      answer: sorted.map(function (e) { return e.name; }).join(' → '),
      hint: '가장 이른 사건의 시기: ' + sorted[0].date + ' — 이 시기의 사건을 맨 앞에 놓아 보세요.',
      explain: sorted.map(function (e) { return e.date + ' ' + e.name; }).join(' · ')
    };
  }

  function genTimelineRound() {
    return shuffle(D.TIMELINE_SETS).slice(0, 6).map(buildTimelineQuestion);
  }

  /* ───────────── 3) 사자성어·유사한자 문제 ───────────── */
  function buildIdiomQuestion(it, type) {
    var list = D.IDIOMS;
    var base = {
      kind: 'mcq', mode: 'idiom', origMode: 'idiom', era: null,
      hanja: '', sub: '', display: 'none', optionsStyle: ''
    };
    if (type === 'meaning2hanja') {
      base.qid = 'idiom:' + it.id + ':m2h';
      base.type = type;
      base.tag = '사자성어 대결 · 뜻 → 성어';
      base.label = it.hanja + '(' + it.reading + ') 뜻';
      base.prompt = '다음 뜻에 알맞은 사자성어는?';
      base.sub = it.meaning;
      base.optionsStyle = 'hanja';
      base.options = shuffle([it.hanja].concat(pickTexts(list, it, 'hanja', 3, false)));
      base.answer = it.hanja;
      base.hint = '음의 첫 글자: 「' + it.reading.charAt(0) + '」';
      base.explain = it.hanja + '(' + it.reading + ') — ' + it.meaning + '. ' + it.origin;
      return base;
    }
    if (type === 'hanja2meaning') {
      base.qid = 'idiom:' + it.id + ':h2m';
      base.type = type;
      base.tag = '사자성어 대결 · 성어 → 뜻';
      base.label = it.hanja + '(' + it.reading + ') 뜻';
      base.prompt = '다음 사자성어의 뜻으로 알맞은 것은?';
      base.display = 'hanja';
      base.hanja = it.hanja;
      base.options = shuffle([it.meaning].concat(pickTexts(list, it, 'meaning', 3, false)));
      base.answer = it.meaning;
      base.hint = '음 힌트: ' + it.reading;
      base.explain = it.hanja + '(' + it.reading + ') — ' + it.meaning + '. ' + it.origin;
      return base;
    }
    /* writing */
    base.qid = 'idiom:' + it.id + ':write';
    base.type = type;
    base.tag = '사자성어 대결 · 바른 표기';
    base.label = it.hanja + '(' + it.reading + ') 바른 표기';
    base.prompt = '다음 사자성어를 바르게 쓴 것은?';
    base.sub = '「' + it.reading + '」 — ' + it.meaning;
    base.optionsStyle = 'hanja';
    base.options = shuffle([it.hanja].concat(it.wrong.slice(0, 3)));
    base.answer = it.hanja;
    base.hint = '음 힌트: ' + it.reading + ' · 첫 글자: ' + it.hanja.charAt(0);
    base.explain = '바른 표기는 ' + it.hanja + '(' + it.reading + ')예요. ' + it.wrong[0] + '처럼 쓰면 틀려요. ' + it.origin;
    return base;
  }

  function buildLookalikeQuestion(lk) {
    return {
      qid: 'lookalike:' + lk.id, kind: 'mcq', mode: 'idiom', origMode: 'idiom', era: null,
      type: 'lookalike', tag: '유사한자 대결 · 헷갈리는 한자',
      label: '유사한자 · ' + lk.topic,
      prompt: lk.prompt, display: 'none', hanja: '', sub: '',
      optionsStyle: 'char',
      options: shuffle(lk.options.slice()),
      answer: lk.answer,
      hint: lk.hint,
      explain: lk.tip
    };
  }

  function genIdiomRound() {
    var idioms = shuffle(D.IDIOMS).slice(0, 7);
    var types = shuffle(['meaning2hanja', 'hanja2meaning', 'writing', 'meaning2hanja', 'hanja2meaning', 'writing', 'meaning2hanja']);
    var qs = idioms.map(function (it, i) { return buildIdiomQuestion(it, types[i]); });
    var lks = shuffle(D.LOOKALIKES).slice(0, 3).map(buildLookalikeQuestion);
    return shuffle(qs.concat(lks));
  }

  /* ───────────── 세션 관리 ───────────── */
  var session = null;
  var tlState = null;

  function startSession(mode) {
    var qs;
    if (mode === 'clue') qs = genClueRound();
    else if (mode === 'timeline') qs = genTimelineRound();
    else if (mode === 'idiom') qs = genIdiomRound();
    else if (mode === 'notebook') {
      var wb = wrongList();
      if (!wb.length) { showToast('오답 수첩이 비어 있어요! 멋져요 ✨'); return; }
      qs = shuffle(wb).slice(0, 10).map(function (q) {
        var copy = JSON.parse(JSON.stringify(q));
        copy.mode = 'notebook';
        return copy;
      });
    } else return;

    if (!qs || !qs.length) { showToast('문제를 준비하지 못했어요. 다시 시도해 주세요.'); return; }

    session = {
      mode: mode, questions: qs, idx: 0,
      correct: 0, total: 0, combo: 0, bestCombo: 0,
      starsEarned: 0, bonus: 0, wrongNew: 0, graduated: 0,
      answered: false, hintShown: false
    };
    showScreen('play');
    renderQuestion();
  }

  function currentQ() { return session.questions[session.idx]; }

  function updatePlayHeader() {
    var info = MODE_INFO[session.mode];
    $('#play-mode-icon').textContent = info.icon;
    $('#play-mode-name').textContent = info.name;
    $('#play-progress-text').textContent = (session.idx + 1) + ' / ' + session.questions.length;
    var pct = Math.round((session.idx) / session.questions.length * 100);
    $('#play-progress-fill').style.width = Math.max(4, pct) + '%';
    updatePlayStats();
  }

  function updatePlayStats() {
    if (!session) return;
    var combo = $('#play-combo');
    combo.textContent = '🔥 연속 ' + session.combo;
    combo.classList.toggle('hot', session.combo >= 2);
    $('#play-stars').textContent = '⭐ +' + session.starsEarned;
  }

  function renderQuestion() {
    session.answered = false;
    session.hintShown = false;
    var q = currentQ();
    updatePlayHeader();
    var area = $('#question-area');
    if (q.kind === 'timeline') renderTimeline(q, area);
    else renderMcq(q, area);
    window.scrollTo(0, 0);
  }

  /* ───────────── 객관식 렌더 ───────────── */
  function renderMcq(q, area) {
    var html = '';
    html += '<article class="question-card" data-qid="' + esc(q.qid) + '">';
    html += '<div class="q-top"><span class="q-tag">' + esc(q.tag) + '</span><span class="q-count">' + (session.idx + 1) + ' / ' + session.questions.length + '</span></div>';
    html += '<h2 class="q-prompt">' + esc(q.prompt) + '</h2>';
    if (q.display === 'hanja' && q.hanja) html += '<div class="hanja-display" lang="ko-Hani">' + esc(q.hanja) + '</div>';
    if (q.display === 'char' && q.hanja) html += '<div class="hanja-display char" lang="ko-Hani">' + esc(q.hanja) + '</div>';
    if (q.sub) html += '<p class="q-sub">' + esc(q.sub) + '</p>';
    html += '<div class="options ' + esc(q.optionsStyle || '') + '" id="options" role="group" aria-label="선택지">';
    q.options.forEach(function (opt, i) {
      var isChar = q.optionsStyle === 'char';
      html += '<button class="option" type="button" data-index="' + i + '">' +
        '<span class="opt-label">' + OPT_LABELS[i] + '</span>' +
        '<span class="opt-text"' + (isChar ? ' lang="ko-Hani"' : '') + '>' + esc(opt) + '</span>' +
        '</button>';
    });
    html += '</div>';
    html += '<div class="q-actions"><span></span><button id="hint-btn" class="btn ghost" type="button">🔍 훈·음 힌트</button></div>';
    html += '<div id="hint-box" class="hint-box" hidden></div>';
    html += '<div id="feedback" class="feedback" hidden></div>';
    html += '</article>';
    area.innerHTML = html;

    $$('#options .option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (session.answered) return;
        var idx = Number(btn.getAttribute('data-index'));
        chooseOption(q, idx);
      });
    });
    var hb = $('#hint-btn');
    if (hb) hb.addEventListener('click', function () { showHint(q); });
  }

  function chooseOption(q, idx) {
    if (session.answered) return;
    var correct = q.options[idx] === q.answer;
    window.Sfx.play('select');
    commitAnswer(q, correct);

    $$('#options .option').forEach(function (btn, i) {
      btn.disabled = true;
      if (q.options[i] === q.answer) btn.classList.add('correct');
      else if (i === idx && !correct) btn.classList.add('wrong');
      else btn.classList.add('dim');
    });
    var hb = $('#hint-btn');
    if (hb) hb.disabled = true;

    window.Sfx.play(correct ? 'correct' : 'wrong');
    if (correct && session.mode === 'notebook') window.Sfx.play('graduate');
    renderMcqFeedback(q, correct);
  }

  function renderMcqFeedback(q, correct) {
    var fb = $('#feedback');
    if (!fb) return;
    var isLast = session.idx >= session.questions.length - 1;
    var grad = (correct && session.mode === 'notebook') ? '<span class="grad-badge">🎓 오답 수첩 졸업!</span>' : '';
    var title;
    if (correct) title = session.mode === 'notebook' ? '정답! 오답 수첩에서 졸업했어요 🎓' : '정답입니다!';
    else title = session.mode === 'notebook' ? '아쉬워요! 다시 수첩에 남겨 둘게요' : '아쉬워요! 오답 수첩에 저장했어요';
    fb.className = 'feedback ' + (correct ? 'ok' : 'bad');
    fb.hidden = false;
    fb.innerHTML =
      '<div class="fb-head"><span class="fb-icon">' + (correct ? '○' : '✕') + '</span><strong>' + esc(title) + '</strong>' + grad + '</div>' +
      (correct ? '' : '<p class="fb-answer">정답: <b>' + esc(q.answer) + '</b></p>') +
      '<p class="fb-explain">' + esc(q.explain) + '</p>' +
      '<button id="next-btn" class="btn primary" type="button">' + (isLast ? '결과 보기 →' : '다음 단서 →') + '</button>';
    $('#next-btn').addEventListener('click', nextQuestion);
  }

  function showHint(q) {
    var box = $('#hint-box');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '🔍 <b>힌트</b> — ' + esc(q.hint);
    if (!session.hintShown) { session.hintShown = true; window.Sfx.play('hint'); }
  }

  /* ───────────── 연표 수사 렌더 ───────────── */
  function renderTimeline(q, area) {
    var pool = shuffle(q.events.map(function (e, i) { return i; }));
    tlState = { q: q, slots: [null, null, null, null], pool: pool, locked: false };

    var html = '';
    html += '<article class="question-card timeline-card" data-qid="' + esc(q.qid) + '">';
    html += '<div class="q-top"><span class="q-tag">' + esc(q.tag) + '</span><span class="q-count">' + (session.idx + 1) + ' / ' + session.questions.length + '</span></div>';
    html += '<h2 class="q-prompt">' + esc(q.prompt) + '</h2>';
    html += '<p class="q-sub">' + esc(q.sub) + ' — 카드를 눌러 <b>① → ④</b> 순서대로 놓아 보세요. 놓인 칸을 누르면 다시 집을 수 있어요.</p>';
    html += '<div class="tl-slots" id="tl-slots">';
    for (var i = 0; i < 4; i++) {
      html += '<button class="tl-slot" type="button" data-slot="' + i + '" aria-label="' + (i + 1) + '번째 칸">' +
        '<span class="slot-num">' + (i + 1) + '</span>' +
        '<span class="slot-text">비어 있음</span>' +
        '</button>';
    }
    html += '</div>';
    html += '<div class="tl-pool" id="tl-pool">';
    pool.forEach(function (evIdx) {
      var ev = q.events[evIdx];
      html += '<button class="tl-card" type="button" data-ev="' + evIdx + '" lang="ko">' +
        '<span class="tl-card-mark" aria-hidden="true">史</span><span>' + esc(ev.name) + '</span></button>';
    });
    html += '</div>';
    html += '<div class="q-actions">' +
      '<button id="tl-reset" class="btn ghost" type="button">↺ 다시 놓기</button>' +
      '<span style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="tl-hint" class="btn ghost" type="button">🔍 힌트</button>' +
      '<button id="tl-submit" class="btn primary" type="button" disabled>✅ 순서 확인</button>' +
      '</span></div>';
    html += '<div id="hint-box" class="hint-box" hidden></div>';
    html += '<div id="feedback" class="feedback" hidden></div>';
    html += '</article>';
    area.innerHTML = html;

    $$('#tl-pool .tl-card').forEach(function (card) {
      card.addEventListener('click', function () {
        if (!tlState || tlState.locked) return;
        var evIdx = Number(card.getAttribute('data-ev'));
        if (tlState.slots.indexOf(evIdx) >= 0) return;
        var empty = tlState.slots.indexOf(null);
        if (empty < 0) return;
        tlState.slots[empty] = evIdx;
        window.Sfx.play('select');
        paintTimeline();
      });
    });
    $$('#tl-slots .tl-slot').forEach(function (slot) {
      slot.addEventListener('click', function () {
        if (!tlState || tlState.locked) return;
        var si = Number(slot.getAttribute('data-slot'));
        if (tlState.slots[si] === null) return;
        tlState.slots[si] = null;
        // 빈칸을 당겨서 채우기 (중간을 비우면 뒤 카드가 앞으로)
        var compact = tlState.slots.filter(function (x) { return x !== null; });
        while (compact.length < 4) compact.push(null);
        tlState.slots = compact;
        window.Sfx.play('click');
        paintTimeline();
      });
    });
    $('#tl-reset').addEventListener('click', function () {
      if (!tlState || tlState.locked) return;
      tlState.slots = [null, null, null, null];
      window.Sfx.play('click');
      paintTimeline();
    });
    $('#tl-hint').addEventListener('click', function () { showHint(q); });
    $('#tl-submit').addEventListener('click', submitTimeline);

    paintTimeline();
  }

  function paintTimeline() {
    var q = tlState.q;
    $$('#tl-slots .tl-slot').forEach(function (slot, i) {
      var evIdx = tlState.slots[i];
      var textEl = slot.querySelector('.slot-text');
      var oldDate = slot.querySelector('.slot-date');
      if (oldDate) oldDate.remove();
      if (evIdx === null) {
        slot.classList.remove('filled', 'ok', 'bad', 'locked');
        slot.disabled = true;
        textEl.textContent = '비어 있음';
      } else {
        slot.classList.add('filled');
        slot.disabled = tlState.locked;
        textEl.textContent = q.events[evIdx].name;
        if (tlState.locked) {
          var ok = q.order[i] === q.events[evIdx].name;
          slot.classList.add(ok ? 'ok' : 'bad');
          slot.classList.add('locked');
          var dt = document.createElement('span');
          dt.className = 'slot-date';
          dt.textContent = (ok ? '✓ ' : '✗ ') + q.events[evIdx].date;
          slot.appendChild(dt);
        }
      }
    });
    $$('#tl-pool .tl-card').forEach(function (card) {
      var evIdx = Number(card.getAttribute('data-ev'));
      var placed = tlState.slots.indexOf(evIdx) >= 0;
      card.classList.toggle('placed', placed);
      card.disabled = placed || tlState.locked;
      if (tlState.locked) {
        var pos = -1;
        for (var i = 0; i < 4; i++) { if (tlState.slots[i] === evIdx) pos = i; }
        if (pos >= 0) card.classList.add(q.order[pos] === q.events[evIdx].name ? 'ok' : 'bad');
      }
    });
    var submit = $('#tl-submit');
    if (submit) submit.disabled = tlState.locked || tlState.slots.indexOf(null) >= 0;
    var reset = $('#tl-reset');
    if (reset) reset.disabled = tlState.locked;
    var hintBtn = $('#tl-hint');
    if (hintBtn) hintBtn.disabled = tlState.locked;
  }

  function submitTimeline() {
    if (!tlState || tlState.locked) return;
    if (tlState.slots.indexOf(null) >= 0) return;
    var q = tlState.q;
    tlState.locked = true;
    var chosen = tlState.slots.map(function (evIdx) { return q.events[evIdx].name; });
    var correct = chosen.every(function (name, i) { return name === q.order[i]; });

    commitAnswer(q, correct);
    paintTimeline();
    window.Sfx.play(correct ? 'correct' : 'wrong');
    if (correct && session.mode === 'notebook') window.Sfx.play('graduate');

    var fb = $('#feedback');
    if (!fb) return;
    var isLast = session.idx >= session.questions.length - 1;
    var grad = (correct && session.mode === 'notebook') ? '<span class="grad-badge">🎓 오답 수첩 졸업!</span>' : '';
    var title;
    if (correct) title = session.mode === 'notebook' ? '정답! 오답 수첩에서 졸업했어요 🎓' : '정답입니다! 시간 순서가 딱 맞아요';
    else title = session.mode === 'notebook' ? '아쉬워요! 다시 수첩에 남겨 둘게요' : '아쉬워요! 올바른 시대순을 확인해요';
    fb.className = 'feedback ' + (correct ? 'ok' : 'bad');
    fb.hidden = false;
    fb.innerHTML =
      '<div class="fb-head"><span class="fb-icon">' + (correct ? '○' : '✕') + '</span><strong>' + esc(title) + '</strong>' + grad + '</div>' +
      '<ol class="tl-solution">' +
      q.order.map(function (name, i) {
        var ev = null;
        for (var k = 0; k < q.events.length; k++) { if (q.events[k].name === name) { ev = q.events[k]; break; } }
        return '<li><span class="sol-rank">' + (i + 1) + '</span><span>' + esc(name) + '</span><span class="sol-date">' + esc(ev ? ev.date : '') + '</span></li>';
      }).join('') +
      '</ol>' +
      '<button id="next-btn" class="btn primary" type="button" style="margin-top:12px">' + (isLast ? '결과 보기 →' : '다음 단서 →') + '</button>';
    $('#next-btn').addEventListener('click', nextQuestion);
  }

  /* ───────────── 공통 정답 처리 ───────────── */
  function commitAnswer(q, isCorrect) {
    session.answered = true;
    session.total++;
    if (isCorrect) {
      session.correct++;
      session.combo++;
      if (session.combo > session.bestCombo) session.bestCombo = session.combo;
      session.starsEarned++;
    } else {
      session.combo = 0;
      session.wrongNew++;
    }
    recordAnswer(session.mode, q.era || null, isCorrect, q);

    if (isCorrect && session.mode === 'notebook') {
      if (store.wrongBook[q.qid]) {
        delete store.wrongBook[q.qid];
        store.graduated++;
        session.graduated++;
        saveStore();
      }
    }
    updatePlayStats();
  }

  function nextQuestion() {
    if (!session) return;
    window.Sfx.play('click');
    if (session.idx >= session.questions.length - 1) {
      finishSession();
    } else {
      session.idx++;
      renderQuestion();
    }
  }

  /* ───────────── 결과 화면 ───────────── */
  function finishSession() {
    var total = session.total || 1;
    var rate = Math.round(session.correct / total * 100);
    var bonus = 0;
    if (session.total >= 5) {
      if (rate === 100) bonus = 3; else if (rate >= 80) bonus = 1;
    }
    session.bonus = bonus;
    if (bonus) { addStars(bonus); session.starsEarned += bonus; }

    var info = MODE_INFO[session.mode];
    var msg;
    if (rate >= 90) msg = '완벽한 수사! 실록에 이름을 남겼어요 🏆';
    else if (rate >= 70) msg = '훌륭해요! 단서가 척척 맞아떨어졌어요 ✨';
    else if (rate >= 50) msg = '좋아요! 조금만 더 다듬으면 돼요 💪';
    else msg = '오답 수첩에 단서를 모아 두었어요. 다시 도전해 봐요!';

    var lv = levelInfo(store.stars);
    var wrongLeft = wrongList().length;
    var showNotebookBtn = (session.mode === 'notebook') ? wrongLeft > 0 : (session.wrongNew > 0 || wrongLeft > 0);

    var html = '';
    html += '<div class="result-card">';
    html += '<p class="eyebrow">수사 완료</p>';
    html += '<h2>' + (rate >= 90 ? '🏆 ' : '') + esc(info.name) + ' 결과</h2>';
    html += '<p class="result-mode">' + esc(todayStr()) + ' · ' + esc(shortDate(todayStr())) + '</p>';
    html += '<div class="score-ring" style="--rate:' + rate + '"><div><strong>' + rate + '%</strong><span>' + session.correct + ' / ' + session.total + ' 정답</span></div></div>';
    html += '<p class="result-msg">' + esc(msg) + '</p>';
    html += '<div class="result-badges">';
    html += '<span class="res-badge gold">⭐ 획득 별 +' + session.starsEarned + (bonus ? ' (보너스 +' + bonus + ')' : '') + '</span>';
    html += '<span class="res-badge">🔥 최고 연속 ' + session.bestCombo + '문제</span>';
    if (session.wrongNew > 0) html += '<span class="res-badge red">❌ 새 오답 ' + session.wrongNew + '개</span>';
    if (session.graduated > 0) html += '<span class="res-badge green">🎓 오답 수첩 졸업 ' + session.graduated + '개</span>';
    html += '<span class="res-badge">' + esc('Lv.' + lv.level + ' ' + lv.title) + '</span>';
    html += '</div>';

    if (session.mode === 'notebook' && session.graduated > 0) {
      html += '<div class="result-wrong">🎓 오늘 수첩에서 <b>' + session.graduated + '문제</b>를 졸업했어요! 수첩에 <b>' + wrongLeft + '문제</b>가 남았어요.</div>';
    } else if (session.mode === 'notebook' && wrongLeft === 0) {
      html += '<div class="result-wrong">✨ 오답 수첩이 모두 비었어요! 완벽하게 졸업했어요.</div>';
    } else if (session.wrongNew > 0) {
      html += '<div class="result-wrong">이번에 틀린 문제는 <b>❌ 오답 수사 수첩</b>에 자동 저장됐어요. 수첩에서 다시 풀어 맞히면 졸업 도장이 찍혀요!</div>';
    } else if (wrongLeft > 0) {
      html += '<div class="result-wrong">수첩에 아직 <b>' + wrongLeft + '문제</b>가 기다리고 있어요. 다시 풀어 졸업해 볼까요?</div>';
    }

    html += '<div class="result-actions">';
    html += '<button id="res-again" class="btn primary" type="button">🔁 한 번 더</button>';
    if (showNotebookBtn) html += '<button id="res-notebook" class="btn gold" type="button">❌ 오답 수첩 (' + wrongLeft + ')</button>';
    html += '<button id="res-report" class="btn" type="button">📊 부모님 리포트</button>';
    html += '<button id="res-home" class="btn ghost" type="button">🏠 홈으로</button>';
    html += '</div>';
    html += '</div>';

    $('#result-area').innerHTML = html;
    showScreen('result');
    window.Sfx.play('finish');
    window.scrollTo(0, 0);

    var againBtn = $('#res-again');
    if (againBtn) againBtn.addEventListener('click', function () {
      window.Sfx.play('click');
      var m = session.mode;
      if (m === 'notebook' && wrongList().length === 0) { showToast('수첩이 비었어요! 홈에서 다른 수사를 골라요 ✨'); return; }
      startSession(m);
    });
    var nbBtn = $('#res-notebook');
    if (nbBtn) nbBtn.addEventListener('click', function () { window.Sfx.play('click'); openNotebook(); });
    var rpBtn = $('#res-report');
    if (rpBtn) rpBtn.addEventListener('click', function () { openReport(); });
    var homeBtn = $('#res-home');
    if (homeBtn) homeBtn.addEventListener('click', function () { window.Sfx.play('click'); goHome(); });
  }

  /* ───────────── 화면 전환 & 홈 ───────────── */
  function showScreen(name) {
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
  }

  function goHome() {
    session = null;
    showScreen('home');
    refreshHome();
    window.scrollTo(0, 0);
  }

  function updateTopBadges() {
    var streak = streakCount();
    var lv = levelInfo(store.stars);
    var bs = $('#badge-streak'), bst = $('#badge-stars'), bl = $('#badge-level');
    if (bs) bs.textContent = '🔥 연속 ' + streak + '일';
    if (bst) bst.textContent = '⭐ 별 ' + store.stars + '개';
    if (bl) bl.textContent = 'Lv.' + lv.level + ' ' + lv.title;
    var fill = $('#level-fill');
    if (fill) fill.style.width = Math.round(lv.progress * 100) + '%';
    var note = $('#level-note');
    if (note) {
      note.textContent = lv.next ? (lv.nextTitle + '까지 별 ' + (lv.next - store.stars) + '개') : '최고 레벨 달성! 🏆';
    }
  }

  function refreshHome() {
    updateTopBadges();
    var t = todayStat();
    var streak = streakCount();
    var ht = $('#hero-today'), hs = $('#hero-today-sub');
    if (ht) ht.textContent = t.total ? ('오늘 ' + t.total + '문제 · 정답률 ' + t.rate + '%') : '아직 기록이 없어요';
    if (hs) hs.textContent = t.total ? ('정답 ' + t.correct + '문제 · 별 +' + t.stars + '개 · 연속 ' + streak + '일째') : '첫 단서를 찾아볼까요?';

    var mc = $('#meta-clue'); if (mc) mc.textContent = D.CLUE_ITEMS.length + '개 단서 · 회당 10문제';
    var mt = $('#meta-timeline'); if (mt) mt.textContent = D.TIMELINE_SETS.length + '개 세트 · 회당 6라운드';
    var mi = $('#meta-idiom'); if (mi) mi.textContent = D.IDIOMS.length + '개 성어 + ' + D.LOOKALIKES.length + '개 유사한자 · 회당 10문제';
    var mn = $('#meta-notebook');
    var n = wrongList().length;
    if (mn) mn.textContent = n ? ('남은 오답 ' + n + '개 · 졸업 ' + (store.graduated || 0) + '개') : '남은 오답 0개 — 수첩이 비어 있어요';
  }

  /* ───────────── 오답 수첩 화면 ───────────── */
  function openNotebook() {
    showScreen('notebook');
    renderNotebook();
    window.scrollTo(0, 0);
  }

  function renderNotebook() {
    var wb = wrongList().sort(function (a, b) {
      var c = (b.wrongCount || 0) - (a.wrongCount || 0);
      if (c !== 0) return c;
      return String(b.lastWrong || '').localeCompare(String(a.lastWrong || ''));
    });
    var list = $('#notebook-list');
    var start = $('#notebook-start');
    var countEl = $('#notebook-count');
    if (countEl) countEl.textContent = wb.length + '개';
    var grad = $('#notebook-graduated');
    if (grad) grad.textContent = String(store.graduated || 0);

    if (!wb.length) {
      list.innerHTML = '<li class="empty-state"><span class="big-emoji">🎉</span><strong>오답 수첩이 비어 있어요!</strong>' +
        (store.graduated ? '지금까지 ' + store.graduated + '문제를 졸업했어요. 멋져요!' : '문제를 틀리면 여기에 자동으로 모여요. 자신 있게 도전해 봐요!') + '</li>';
      if (start) start.disabled = true;
      return;
    }
    if (start) start.disabled = false;
    list.innerHTML = wb.map(function (q) {
      var m = MODE_INFO[q.origMode || q.mode] || MODE_INFO.clue;
      return '<li class="nb-item">' +
        '<span class="nb-tag">' + esc(m.short) + '</span>' +
        '<strong>' + esc(q.label) + '</strong>' +
        '<small>' + (q.wrongCount || 1) + '번 틀림' + (q.lastWrong ? ' · 마지막 ' + esc(shortDate(q.lastWrong)) : '') + '</small>' +
        '</li>';
    }).join('');
  }

  /* ───────────── 📊 부모님 리포트 ───────────── */
  function statRate(stat) {
    if (!stat || !stat.total) return 0;
    return Math.round(stat.correct / stat.total * 100);
  }

  function barRow(name, stat, tone) {
    var has = stat && stat.total > 0;
    var rate = statRate(stat);
    return '<div class="bar-row">' +
      '<span class="bar-name">' + esc(name) + '</span>' +
      '<span class="bar-track"><span class="bar-fill ' + (tone || '') + (has ? '' : ' no') + '" style="width:' + (has ? rate : 0) + '%"></span></span>' +
      '<span class="bar-num">' + (has ? (rate + '% <small>(' + stat.correct + '/' + stat.total + ')</small>') : '– <small>기록 없음</small>') + '</span>' +
      '</div>';
  }

  function renderReport() {
    var body = $('#report-body');
    if (!body) return;
    var t = todayStat();
    var r7 = rangeStat(7);
    var streak = streakCount();
    var lv = levelInfo(store.stars);
    var series = dailySeries(7);
    var today = todayStr();

    var html = '';

    /* 요약 타일 4개 */
    html += '<div class="report-tiles">';
    html += '<div class="rtile"><span class="rtile-label">오늘 학습</span><span class="rtile-val">' + (t.total ? (t.total + '문제 · ' + t.rate + '%') : '아직 없음') + '</span><span class="rtile-sub">' + (t.total ? ('정답 ' + t.correct + ' · 별 +' + t.stars + '개') : '오늘의 첫 수사를 기다려요') + '</span></div>';
    html += '<div class="rtile"><span class="rtile-label">최근 7일 합계</span><span class="rtile-val">' + (r7.total ? (r7.total + '문제 · ' + r7.rate + '%') : '아직 없음') + '</span><span class="rtile-sub">' + (r7.total ? ('정답 ' + r7.correct + ' / ' + r7.total) : '최근 7일 기록이 없어요') + '</span></div>';
    html += '<div class="rtile"><span class="rtile-label">연속 학습 일수</span><span class="rtile-val">' + streak + '일' + (streak > 0 ? ' 🔥' : '') + '</span><span class="rtile-sub">총 학습 ' + store.activeDates.length + '일</span></div>';
    html += '<div class="rtile"><span class="rtile-label">별 · 레벨</span><span class="rtile-val">Lv.' + lv.level + ' ' + esc(lv.title) + '</span><span class="rtile-sub">⭐ 총 ' + store.stars + '개</span></div>';
    html += '</div>';

    /* 최근 7일 그래프 */
    html += '<div class="report-block"><h3>📈 최근 7일 정답률 <small>일별 문제 수 · 정답률</small></h3><div class="chart7">';
    series.forEach(function (d) {
      var dow = WEEKDAYS[parseDate(d.date).getDay()];
      var cls = 'c7-col' + (d.total === 0 ? ' empty' : '') + (d.date === today ? ' today' : '');
      var h = d.total ? Math.max(4, d.rate) : 4;
      html += '<div class="' + cls + '">' +
        '<span class="c7-val">' + (d.total ? d.rate + '%' : '–') + '</span>' +
        '<span class="c7-track"><span class="c7-fill" style="height:' + h + '%"></span></span>' +
        '<span class="c7-day">' + dow + (d.date === today ? '·오늘' : '') + '</span>' +
        '<span class="c7-n">' + (d.total ? (d.correct + '/' + d.total) : '') + '</span>' +
        '</div>';
    });
    html += '</div></div>';

    /* 영역별 정답률 (모드별) + 시대별 정답률 */
    var modes = ['clue', 'timeline', 'idiom', 'notebook'];
    var modeBars = modes.map(function (m) { return barRow(MODE_INFO[m].icon + ' ' + MODE_INFO[m].short, modeStat(m), ''); }).join('');
    var eraBars = '';
    D.ERAS.forEach(function (era) {
      var st = store.eraStats[era];
      if (st && st.total > 0) eraBars += barRow(era, st, 'gold');
    });
    if (!eraBars) eraBars = '<p class="muted-line">아직 시대별 기록이 없어요. 한자 단서 수사·연표 수사를 풀면 시대별 정답률이 쌓여요.</p>';

    html += '<div class="report-block"><h3>🎯 영역별 정답률</h3>' +
      '<div class="bars-cols"><div><p class="muted-line" style="margin-bottom:6px">모드별</p><div class="bars">' + modeBars + '</div></div>' +
      '<div><p class="muted-line" style="margin-bottom:6px">시대별 (역사)</p><div class="bars">' + eraBars + '</div></div></div></div>';

    /* 자주 틀린 문제 TOP 5 */
    var top5 = topMistakes(5);
    html += '<div class="report-block"><h3>🔁 자주 틀린 문제 TOP 5</h3>';
    if (top5.length) {
      html += '<ol class="top5">' + top5.map(function (m, i) {
        return '<li><span class="rank">' + (i + 1) + '</span><span class="t5-label">' + esc(m.label) + '</span><span class="t5-count">' + m.count + '회 틀림</span></li>';
      }).join('') + '</ol>';
    } else {
      html += '<p class="muted-line">아직 틀린 문제가 없어요! 완벽해요 ✨</p>';
    }
    html += '</div>';

    html += '<p class="report-foot-line">오답 수첩 남은 문제 ' + wrongList().length + '개 · 졸업 ' + (store.graduated || 0) + '개 · 전체 ' + store.totalAnswered + '문제 중 ' + store.totalCorrect + '문제 정답</p>';

    body.innerHTML = html;
    var ta = $('#share-text');
    if (ta) ta.value = buildShareText();
  }

  /* ───────────── 공유 텍스트 (카톡·문자·메일 본문) ───────────── */
  function buildShareText() {
    var t = todayStat();
    var r7 = rangeStat(7);
    var streak = streakCount();
    var lv = levelInfo(store.stars);
    var lines = [];

    lines.push('📜 조선 실록 한자 수사대 — 학습 리포트 (' + todayStr() + ')');
    lines.push('');
    lines.push('■ 오늘 학습');
    if (t.total) lines.push('· ' + t.total + '문제 중 ' + t.correct + '문제 정답 (' + t.rate + '%) · 획득한 별 ⭐' + t.stars + '개');
    else lines.push('· 아직 오늘 학습 기록이 없어요.');
    lines.push('· 연속 학습: ' + streak + '일째' + (streak > 0 ? ' 🔥' : ''));
    lines.push('');
    lines.push('■ 최근 7일 합계');
    lines.push('· ' + r7.total + '문제 중 ' + r7.correct + '문제 정답 (' + r7.rate + '%)');
    lines.push('');
    lines.push('■ 모드별 정답률');
    var modeLines = 0;
    ['clue', 'timeline', 'idiom', 'notebook'].forEach(function (m) {
      var st = modeStat(m);
      if (st.total > 0) {
        lines.push('· ' + MODE_INFO[m].short + ': ' + st.rate + '% (' + st.correct + '/' + st.total + '문제)');
        modeLines++;
      }
    });
    if (!modeLines) lines.push('· 아직 기록이 없어요.');
    lines.push('');
    lines.push('■ 시대별 정답률');
    var eraLines = 0;
    D.ERAS.forEach(function (era) {
      var st = store.eraStats[era];
      if (st && st.total > 0) {
        lines.push('· ' + era + ': ' + statRate(st) + '% (' + st.correct + '/' + st.total + '문제)');
        eraLines++;
      }
    });
    if (!eraLines) lines.push('· 아직 기록이 없어요.');
    lines.push('');
    lines.push('■ 자주 틀린 문제 TOP 5');
    var top5 = topMistakes(5);
    if (top5.length) top5.forEach(function (m, i) { lines.push((i + 1) + '. ' + m.label + ' — ' + m.count + '회'); });
    else lines.push('· 없음 (완벽해요!)');
    lines.push('');
    lines.push('■ 레벨');
    lines.push('· Lv.' + lv.level + ' ' + lv.title + ' (⭐ 총 ' + store.stars + '개) · 오답 수첩 남은 문제 ' + wrongList().length + '개');
    lines.push('');
    lines.push('오늘도 스스로 공부하는 모습이 대견해요!');
    return lines.join('\n');
  }

  /* ───────────── 모달 열기/닫기 ───────────── */
  function syncBodyLock() {
    var anyOpen = !$('#report-modal').hidden || !$('#confirm-modal').hidden;
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function openReport() {
    window.Sfx.play('click');
    renderReport();
    var emailInput = $('#parent-email');
    if (emailInput) emailInput.value = store.parentEmail || '';
    var msg = $('#mail-msg');
    if (msg) { msg.textContent = ''; msg.className = 'mail-msg'; }
    $('#report-modal').hidden = false;
    syncBodyLock();
    window.scrollTo(0, 0);
  }

  function closeReport() {
    $('#report-modal').hidden = true;
    syncBodyLock();
  }

  function openConfirm() {
    $('#confirm-modal').hidden = false;
    syncBodyLock();
    window.Sfx.play('click');
  }

  function closeConfirm() {
    $('#confirm-modal').hidden = true;
    syncBodyLock();
  }

  /* ───────────── 카톡 공유용 복사 ───────────── */
  function copyShareText() {
    var ta = $('#share-text');
    if (!ta) return;
    ta.value = buildShareText();
    var copied = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      copied = document.execCommand('copy');
    } catch (e) { copied = false; }

    if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ta.value).then(function () {
        showToast('📋 복사했어요! 카톡이나 문자에 붙여넣으세요.');
      }, function () {
        showToast('요약을 선택해 두었어요. 길게 눌러 복사해 주세요.');
      });
      window.Sfx.play('star');
      return;
    }
    showToast(copied ? '📋 복사했어요! 카톡이나 문자에 붙여넣으세요.' : '요약을 선택해 두었어요. 길게 눌러 복사해 주세요.');
    window.Sfx.play('star');
  }

  /* ───────────── JSON 기록 저장 ───────────── */
  function saveJson() {
    var payload = {
      app: '조선 실록 한자 수사대',
      storageKey: STORE_KEY,
      exportedAt: new Date().toISOString(),
      data: store
    };
    var text = JSON.stringify(payload, null, 2);
    var filename = 'hanja-history-' + todayStr() + '.json';
    try {
      var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
      showToast('💾 기록 파일을 저장했어요 (' + filename + ')');
    } catch (e) {
      showToast('이 브라우저에서는 파일 저장이 막혀 있어요.');
    }
    window.Sfx.play('star');
  }

  /* ───────────── 📧 메일로 보내기 (mailto) ───────────── */
  function isValidEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  }

  function sendMail() {
    var input = $('#parent-email');
    var msg = $('#mail-msg');
    var email = (input && input.value ? input.value : '').trim();

    if (!email) {
      msg.textContent = '받는 메일 주소를 먼저 입력해 주세요!';
      msg.className = 'mail-msg err';
      if (input) input.focus();
      window.Sfx.play('wrong');
      return;
    }
    if (!isValidEmail(email)) {
      msg.textContent = '이메일 주소 형식이 올바르지 않아요. 예: parent@example.com';
      msg.className = 'mail-msg err';
      if (input) input.focus();
      window.Sfx.play('wrong');
      return;
    }

    store.parentEmail = email;
    saveStore();

    var subject = '[학습 리포트] ' + todayStr() + ' 조선 실록 한자 수사대 결과';
    var bodyText = buildShareText();
    var href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);

    var link = $('#mail-link');
    link.href = href;
    link.setAttribute('data-subject', subject);
    link.setAttribute('data-to', email);

    msg.textContent = '📧 메일 앱에 새 메일을 준비했어요. 메일 앱이 열리지 않으면 기본 메일 앱을 확인해 주세요.';
    msg.className = 'mail-msg ok';
    window.Sfx.play('star');

    try { link.click(); } catch (e) {}
  }

  /* ───────────── 초기화 ───────────── */
  function resetAll() {
    var keepEmail = store.parentEmail || '';
    var keepSound = store.sound !== false;
    store = defaultStore();
    store.parentEmail = keepEmail;
    store.sound = keepSound;
    saveStore();
    closeConfirm();
    if (!session) { /* 세션 중이면 결과 화면 등은 그대로 두고 홈 갱신 */ }
    refreshHome();
    renderReport();
    if ($('#screen-notebook').classList.contains('active')) renderNotebook();
    showToast('학습 기록을 초기화했어요.');
    window.Sfx.play('click');
  }

  /* ───────────── 사운드 토글 ───────────── */
  function updateSoundBtn() {
    var btn = $('#sound-btn');
    if (!btn) return;
    var on = store.sound !== false;
    btn.textContent = on ? '🔔' : '🔇';
    btn.classList.toggle('off', !on);
    btn.setAttribute('aria-label', on ? '효과음 끄기' : '효과음 켜기');
    btn.setAttribute('title', on ? '효과음 켜짐' : '효과음 꺼짐');
  }

  function toggleSound() {
    store.sound = !(store.sound !== false);
    saveStore();
    window.Sfx.setEnabled(store.sound);
    updateSoundBtn();
    if (store.sound) window.Sfx.play('click');
  }

  /* ───────────── 토스트 ───────────── */
  var toastTimer = null;
  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ───────────── 이벤트 바인딩 ───────────── */
  function bindEvents() {
    $('#brand-btn').addEventListener('click', function () { window.Sfx.play('click'); goHome(); });
    $('#sound-btn').addEventListener('click', toggleSound);
    $('#report-btn').addEventListener('click', openReport);

    $$('.mode-card').forEach(function (card) {
      card.addEventListener('click', function () {
        var mode = card.getAttribute('data-mode');
        if (mode === 'notebook') { window.Sfx.play('click'); openNotebook(); }
        else { window.Sfx.play('click'); startSession(mode); }
      });
    });

    $('#play-back').addEventListener('click', function () { window.Sfx.play('click'); goHome(); });
    $('#notebook-back').addEventListener('click', function () { window.Sfx.play('click'); goHome(); });
    $('#notebook-start').addEventListener('click', function () {
      window.Sfx.play('click');
      startSession('notebook');
    });

    /* 리포트 모달 */
    $('#report-close').addEventListener('click', function () { window.Sfx.play('click'); closeReport(); });
    $('#report-close-2').addEventListener('click', function () { window.Sfx.play('click'); closeReport(); });
    $$('#report-modal [data-close="report"]').forEach(function (el) { el.addEventListener('click', closeReport); });
    $('#copy-btn').addEventListener('click', copyShareText);
    $('#save-json-btn').addEventListener('click', saveJson);
    $('#mail-btn').addEventListener('click', sendMail);
    $('#parent-email').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendMail(); }
    });
    $('#reset-btn').addEventListener('click', openConfirm);

    /* 초기화 확인 모달 */
    $('#confirm-cancel').addEventListener('click', function () { window.Sfx.play('click'); closeConfirm(); });
    $('#confirm-ok').addEventListener('click', resetAll);
    $$('#confirm-modal [data-close="confirm"]').forEach(function (el) { el.addEventListener('click', closeConfirm); });

    /* ESC 닫기 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#confirm-modal').hidden) { closeConfirm(); return; }
      if (!$('#report-modal').hidden) { closeReport(); }
    });
  }

  /* ───────────── 시작 ───────────── */
  function init() {
    if (store.sound === undefined || store.sound === null) store.sound = true;
    window.Sfx.setEnabled(store.sound !== false);
    updateSoundBtn();
    bindEvents();
    refreshHome();
    showScreen('home');
  }

  init();

  /* 검증용 읽기 전용 핸들 (게임 동작에는 쓰이지 않음) */
  window.__hanjaDebug = {
    genClueRound: genClueRound,
    genIdiomRound: genIdiomRound,
    genTimelineRound: genTimelineRound,
    buildShareText: buildShareText,
    getStore: function () { return store; },
    getSession: function () {
      if (!session) return null;
      return {
        mode: session.mode, idx: session.idx, total: session.total, correct: session.correct,
        starsEarned: session.starsEarned, combo: session.combo, answered: session.answered,
        question: currentQ()
      };
    },
    todayStat: todayStat,
    streakCount: streakCount
  };
})();
