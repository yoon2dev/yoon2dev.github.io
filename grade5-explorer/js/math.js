/* 5학년 탐험대! — ➗ 분수 숲: 분수 문제 자동 생성기 (20유형) + 도움 그림 SVG */
(function () {
  'use strict';

  /* ───────────── 기본 수학 도우미 ───────────── */
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  function redFrac(n, d) { var g = gcd(n, d); return { kind: 'frac', n: n / g, d: d / g }; }
  /* 숫자 뒤에 알맞은 한국어 조사 붙이기 (한자어 수 읽기 기준) */
  function numHasBatchim(n) { var last = Math.abs(n) % 10; return last === 0 || last === 1 || last === 3 || last === 6 || last === 7 || last === 8; }
  function numIeyo(n) { return n + (numHasBatchim(n) ? '이에요' : '예요'); }
  function numRo(n) { var last = Math.abs(n) % 10; return n + ((numHasBatchim(n) && last !== 1 && last !== 7 && last !== 8) ? '으로' : '로'); }
  function numI(n) { return n + (numHasBatchim(n) ? '이' : '가'); }
  function numEul(n) { return n + (numHasBatchim(n) ? '을' : '를'); }
  function numWa(n) { return n + (numHasBatchim(n) ? '과' : '와'); }

  /* ───────────── 분수 표기 렌더링 ───────────── */
  function fracHtml(n, d) {
    return '<span class="frac" aria-label="' + d + '분의 ' + n + '"><span class="num">' + n + '</span><span class="den">' + d + '</span></span>';
  }
  function blankNumFrac(d) {
    return '<span class="frac" aria-label="분자를 모르는 분수"><span class="num blank">□</span><span class="den">' + d + '</span></span>';
  }
  function blankDenFrac(n) {
    return '<span class="frac" aria-label="분모를 모르는 분수"><span class="num">' + n + '</span><span class="den blank">□</span></span>';
  }
  function renderSpec(spec) {
    if (!spec) return '';
    switch (spec.kind) {
      case 'frac':
        if (spec.d === 1) return String(spec.n);
        return fracHtml(spec.n, spec.d);
      case 'mixed':
        return '<span class="mixed"><span class="whole">' + spec.q + '</span>' + fracHtml(spec.n, spec.d) + '</span>';
      case 'int': return String(spec.n);
      case 'text': return spec.text;
      case 'sym': return '<span class="sym">' + (spec.ch === '<' ? '&lt;' : spec.ch === '>' ? '&gt;' : spec.ch) + '</span>';
      case 'seq': return spec.items.map(renderSpec).join('<span class="seq-op"> &lt; </span>');
      default: return '';
    }
  }
  function canon(spec) {
    if (!spec) return '?';
    switch (spec.kind) {
      case 'frac': {
        var g = gcd(spec.n, spec.d);
        var n = spec.n / g, d = spec.d / g;
        return d === 1 ? String(n) : n + '/' + d;
      }
      case 'mixed': return canon({ kind: 'frac', n: spec.q * spec.d + spec.n, d: spec.d });
      case 'int': return String(spec.n);
      case 'text': return 'T:' + (spec.val !== undefined ? spec.val : spec.text);
      case 'sym': return 'S:' + spec.ch;
      case 'seq': return 'Q:' + spec.items.map(canon).join(',');
      default: return '?';
    }
  }
  function validSpec(spec) {
    if (!spec) return false;
    if (spec.kind === 'frac') return spec.n > 0 && spec.d >= 2 && spec.n < 500 && spec.d < 500;
    if (spec.kind === 'mixed') return spec.q >= 0 && spec.n > 0 && spec.n < spec.d;
    if (spec.kind === 'int') return spec.n > 0;
    return true;
  }
  function buildChoices(correctSpec, wrongSpecs) {
    var opts = [{ spec: correctSpec, correct: true }];
    var seen = {};
    seen[canon(correctSpec)] = true;
    for (var i = 0; i < wrongSpecs.length && opts.length < 4; i++) {
      var w = wrongSpecs[i];
      if (!validSpec(w)) continue;
      var c = canon(w);
      if (seen[c]) continue;
      seen[c] = true;
      opts.push({ spec: w, correct: false });
    }
    if (opts.length < 3) return null;
    var sh = shuffle(opts);
    var answer = -1;
    for (var k = 0; k < sh.length; k++) if (sh[k].correct) answer = k;
    return { choices: sh.map(function (o) { return renderSpec(o.spec); }), answer: answer };
  }
  function F(n, d) { return { kind: 'frac', n: n, d: d }; }
  function I(n) { return { kind: 'int', n: n }; }
  function M(q, n, d) { return { kind: 'mixed', q: q, n: n, d: d }; }
  function SYM(ch) { return { kind: 'sym', ch: ch }; }
  function SEQ(arr) { return { kind: 'seq', items: arr }; }

  /* ───────────── 문제 생성기 20유형 ───────────── */
  var GENERATORS = {

    /* 1. 약분하기 */
    simplify: function () {
      var p, q;
      do { q = randInt(3, 9); p = randInt(1, q - 1); } while (gcd(p, q) !== 1);
      var k = randInt(2, 4);
      var n = p * k, d = q * k;
      var correct = F(p, q);
      return {
        prompt: '분수 ' + fracHtml(n, d) + '를 기약분수로 약분하면?',
        correct: correct,
        wrongs: [F(p * k, q), F(p, q * k), F(n - 1, d), F(p + 1, q), F(n, d - 1), F(p + 2, q)],
        hintSteps: [
          numWa(n) + ' ' + d + '의 공약수를 찾아보세요.',
          numWa(n) + ' ' + d + '의 최대공약수는 ' + numIeyo(gcd(n, d)) + '. 분자와 분모를 모두 ' + numRo(gcd(n, d)) + ' 나누어요.',
          n + ' ÷ ' + gcd(n, d) + ' = ' + p + ', ' + d + ' ÷ ' + gcd(n, d) + ' = ' + q + ' → 답은 ' + renderSpec(correct)
        ],
        explanation: '분자와 분모를 최대공약수 ' + numRo(gcd(n, d)) + ' 나누면 ' + renderSpec(correct) + '가 돼요.',
        visual: { kind: 'bar', denom: d, shaded: n }
      };
    },

    /* 2. 크기가 같은 분수 만들기 */
    equivalent_find: function () {
      var p, q;
      do { q = randInt(2, 7); p = randInt(1, q - 1); } while (gcd(p, q) !== 1);
      var k = randInt(2, 4);
      var d2 = q * k, n2 = p * k;
      var askNum = Math.random() < 0.6;
      var prompt, correct, wrongs, hint;
      if (askNum) {
        prompt = '분수 ' + fracHtml(p, q) + '와 크기가 같은 분수를 만들려고 해요.<br>' + blankNumFrac(d2) + ' 에서 □ 안에 들어갈 수는?';
        correct = I(n2);
        wrongs = [I(p + k), I(n2 + 1), I(n2 - 1), I(p + k + 1), I(q + k)];
        hint = '분모에 ' + numEul(k) + ' 곱했으니 분자에도 같은 수 ' + numEul(k) + ' 곱해요. ' + p + ' × ' + k + ' = ' + n2;
      } else {
        prompt = '분수 ' + fracHtml(p, q) + '와 크기가 같은 분수를 만들려고 해요.<br>' + blankDenFrac(n2) + ' 에서 □ 안에 들어갈 수는?';
        correct = I(d2);
        wrongs = [I(q + k), I(d2 + 1), I(d2 - 1), I(d2 + k), I(d2 + 2), I(q * k + 2)];
        hint = '분자에 ' + numEul(k) + ' 곱했으니 분모에도 같은 수 ' + numEul(k) + ' 곱해요. ' + q + ' × ' + k + ' = ' + d2;
      }
      return {
        prompt: prompt,
        correct: correct,
        wrongs: wrongs,
        hintSteps: [hint],
        explanation: '분자와 분모에 같은 수 ' + numEul(k) + ' 곱하면 크기가 같은 분수가 돼요. ' + fracHtml(p, q) + ' = ' + fracHtml(n2, d2),
        visual: { kind: 'two_bar', denomA: q, shadedA: p, denomB: d2, shadedB: n2 }
      };
    },

    /* 3. 통분과 공통분모 */
    common_denom: function () {
      var b, d;
      do { b = randInt(2, 8); d = randInt(2, 9); } while (b === d || gcd(b, d) === 1);
      var l = lcm(b, d);
      var a = randInt(1, b - 1), c = randInt(1, d - 1);
      var cands = [b + d, l + 1, l + 2, l + b, l + d, l * 2 + 1, l + 3];
      var wrongs = [];
      cands.forEach(function (x) {
        if (x > 1 && x !== l && !(x % b === 0 && x % d === 0)) wrongs.push(I(x));
      });
      return {
        prompt: '분수 ' + fracHtml(a, b) + '와 ' + fracHtml(c, d) + '를 통분할 때 공통분모로 알맞은 것은?',
        correct: I(l),
        wrongs: wrongs,
        hintSteps: [
          '통분은 분모를 같게 만드는 거예요. ' + numWa(b) + ' ' + d + '의 최소공배수를 찾아보세요.',
          b + '의 배수와 ' + d + '의 배수 중 가장 작은 공배수는 ' + numIeyo(l) + '.',
          '공통분모로 ' + numEul(l) + ' 쓰면 ' + fracHtml(a * (l / b), l) + ', ' + fracHtml(c * (l / d), l) + '로 나타낼 수 있어요.'
        ],
        explanation: numWa(b) + ' ' + d + '의 최소공배수는 ' + numIeyo(l) + '. 이 수를 공통분모로 정해요.',
        visual: { kind: 'two_bar', denomA: b, shadedA: a, denomB: d, shadedB: c }
      };
    },

    /* 4. 크기 비교: 분모 같음 */
    compare_same_den: function () {
      var d = randInt(5, 12), a, b;
      do { a = randInt(1, d - 1); b = randInt(1, d - 1); } while (a === b);
      var sym = a > b ? '>' : '<';
      return {
        prompt: fracHtml(a, d) + ' <span class="cmp-circle">◯</span> ' + fracHtml(b, d) + '<br>크기를 비교해 ◯ 안에 알맞은 기호는?',
        correct: SYM(sym),
        wrongs: [SYM('>'), SYM('<'), SYM('=')],
        hintSteps: ['분모가 같으면 분자가 큰 분수가 더 커요. ' + numWa(a) + ' ' + b + ' 중 어느 쪽이 큰가요?'],
        explanation: '분모가 같으므로 분자가 ' + (a > b ? a : b) + '인 분수가 더 커요. → ' + sym,
        visual: { kind: 'two_bar', denomA: d, shadedA: a, denomB: d, shadedB: b }
      };
    },

    /* 5. 크기 비교: 분자 같음 */
    compare_same_num: function () {
      var a = randInt(1, 5), b, d;
      do { b = randInt(a + 2, 12); d = randInt(a + 2, 12); } while (b === d);
      var sym = b < d ? '>' : '<';
      return {
        prompt: fracHtml(a, b) + ' <span class="cmp-circle">◯</span> ' + fracHtml(a, d) + '<br>크기를 비교해 ◯ 안에 알맞은 기호는?',
        correct: SYM(sym),
        wrongs: [SYM('>'), SYM('<'), SYM('=')],
        hintSteps: ['분자가 같으면 분모가 작은 분수가 더 커요. ' + numWa(b) + ' ' + d + ' 중 작은 분모를 찾아보세요.'],
        explanation: '분자가 같으므로 분모가 ' + (b < d ? b : d) + '인 분수가 더 커요. → ' + sym,
        visual: { kind: 'two_bar', denomA: b, shadedA: a, denomB: d, shadedB: a }
      };
    },

    /* 6. 크기 비교: 분모 다름 (통분) */
    compare_diff: function () {
      var b, d, a, c, guard = 0;
      while (true) {
        b = randInt(2, 9); d = randInt(2, 9);
        guard++;
        if (b === d && guard < 500) continue;
        if (b === d) { b = 2; d = 3; }
        a = randInt(1, b - 1); c = randInt(1, d - 1);
        if (a * d !== c * b || guard >= 500) break;
      }
      if (a * d === c * b) { b = 2; d = 3; a = 1; c = 1; }
      var left = a * d, right = c * b;
      var sym = left > right ? '>' : (left < right ? '<' : '=');
      var l = lcm(b, d), qa = a * (l / b), qc = c * (l / d);
      return {
        prompt: fracHtml(a, b) + ' <span class="cmp-circle">◯</span> ' + fracHtml(c, d) + '<br>크기를 비교해 ◯ 안에 알맞은 기호는?',
        correct: SYM(sym),
        wrongs: [SYM('>'), SYM('<'), SYM('=')],
        hintSteps: [
          '분모가 다르면 먼저 통분해서 비교해요.',
          numWa(b) + ' ' + d + '의 최소공배수는 ' + numIeyo(l) + ' → ' + fracHtml(qa, l) + ' 와 ' + fracHtml(qc, l),
          '분자가 ' + numWa(qa) + ' ' + qc + '이므로 ' + (qa > qc ? '왼쪽' : '오른쪽') + ' 분수가 더 커요 → ' + sym
        ],
        explanation: '통분하면 ' + fracHtml(qa, l) + ' ' + sym + ' ' + fracHtml(qc, l) + ' 이에요.',
        visual: { kind: 'two_bar', denomA: b, shadedA: a, denomB: d, shadedB: c }
      };
    },

    /* 7. 가분수 → 대분수 */
    improper_to_mixed: function () {
      var d = pick([3, 4, 5, 6, 7, 8, 9]), r;
      do { r = randInt(1, d - 1); } while (gcd(r, d) !== 1);
      var q = randInt(1, 2);
      var n = q * d + r;
      var correct = M(q, r, d);
      var wrongs = [M(q + 1, r, d), M(q, d - r, d), F(n, d), F(n + 1, d)];
      if (r + 1 < d) wrongs.push(M(q, r + 1, d));
      if (d - 1 > r) wrongs.push(M(q, r, d - 1));
      if (q > 1) wrongs.push(M(q - 1, r, d));
      return {
        prompt: '가분수 ' + fracHtml(n, d) + '를 대분수로 나타내면?',
        correct: correct,
        wrongs: wrongs,
        hintSteps: [
          '가분수를 대분수로 바꿀 때는 분자를 분모로 나누어요.',
          n + ' ÷ ' + d + ' = ' + q + ' … 나머지 ' + r,
          '몫 ' + numI(q) + ' 자연수, 나머지 ' + numI(r) + ' 분자가 돼요 → ' + renderSpec(correct)
        ],
        explanation: n + ' ÷ ' + d + ' = ' + q + ' … ' + r + ' 이므로 ' + renderSpec(correct) + '예요.',
        visual: { kind: 'mixed_circles', whole: q, denom: d, shaded: r }
      };
    },

    /* 8. 대분수 → 가분수 */
    mixed_to_improper: function () {
      var d = randInt(3, 9), r;
      do { r = randInt(1, d - 1); } while (gcd(r, d) !== 1);
      var q = randInt(1, 3);
      var n = q * d + r;
      var correct = F(n, d);
      return {
        prompt: '대분수 ' + renderSpec(M(q, r, d)) + '를 가분수로 나타내면?',
        correct: correct,
        wrongs: [F(q * d, d), F(q + r, d), F(q * d - r, d), F(n + 1, d), F(n, d + 1)],
        hintSteps: [
          '자연수 ' + q + '에 분모 ' + numEul(d) + ' 곱해요: ' + q + ' × ' + d + ' = ' + q * d,
          '여기에 분자 ' + numEul(r) + ' 더해요: ' + q * d + ' + ' + r + ' = ' + n,
          '분모는 그대로 ' + d + ' → ' + renderSpec(correct)
        ],
        explanation: q + ' × ' + d + ' + ' + r + ' = ' + n + ' 이므로 ' + renderSpec(correct) + '예요.',
        visual: { kind: 'mixed_circles', whole: q, denom: d, shaded: r }
      };
    },

    /* 9. 가분수 찾기 */
    classify_improper: function () {
      var d1 = randInt(3, 9), n1 = randInt(d1 + 1, d1 + 2);
      var correct = F(n1, d1);
      var seen = {}; seen[canon(correct)] = true;
      var wrongs = [];
      var guard = 0;
      while (wrongs.length < 3 && guard++ < 200) {
        var dd = randInt(3, 10), nn = randInt(1, dd - 1);
        var f = F(nn, dd);
        if (seen[canon(f)]) continue;
        seen[canon(f)] = true;
        wrongs.push(f);
      }
      return {
        prompt: '다음 중 <b>가분수</b>는?',
        correct: correct,
        wrongs: wrongs,
        hintSteps: ['가분수는 분자가 분모와 같거나 더 큰 분수예요.', '진분수는 분자가 분모보다 작은 분수예요.'],
        explanation: renderSpec(correct) + '는 분자 ' + numI(n1) + ' 분모 ' + d1 + '보다 커서 가분수예요.',
        visual: null
      };
    },

    /* 10. 분모가 같은 분수 덧셈 */
    add_like: function () {
      var d = randInt(4, 10), a = randInt(1, d - 1), b = randInt(1, d - 1);
      var sum = a + b, g = gcd(sum, d);
      var correct = redFrac(sum, d);
      return {
        prompt: fracHtml(a, d) + ' + ' + fracHtml(b, d) + ' = ?',
        correct: correct,
        wrongs: [F(sum, 2 * d), F(sum + 1, d), F(sum - 1, d), F(Math.abs(a - b) || 1, d), F(sum + 2, d), F(sum, d + 1)],
        hintSteps: [
          '분모가 같으면 분자끼리 더하고 분모는 그대로예요.',
          a + ' + ' + b + ' = ' + sum + ' → ' + fracHtml(sum, d),
          g > 1 ? '약분할 수 있어요! 분자와 분모를 ' + numRo(g) + ' 나누면 ' + renderSpec(correct) : '더 이상 약분되지 않아요. → 답은 ' + renderSpec(correct)
        ],
        explanation: fracHtml(a, d) + ' + ' + fracHtml(b, d) + ' = ' + fracHtml(sum, d) + (g > 1 ? ' = ' + renderSpec(correct) : '') + ' 이에요.',
        visual: { kind: 'two_bar', denomA: d, shadedA: a, denomB: d, shadedB: b }
      };
    },

    /* 11. 분모가 같은 분수 뺄셈 */
    sub_like: function () {
      var d = randInt(4, 10), a = randInt(2, d - 1), b = randInt(1, a - 1);
      var diff = a - b, g = gcd(diff, d);
      var correct = redFrac(diff, d);
      return {
        prompt: fracHtml(a, d) + ' − ' + fracHtml(b, d) + ' = ?',
        correct: correct,
        wrongs: [F(a + b, d), F(diff + 1, d), F(diff - 1, d), F(diff, 2 * d), F(d - diff, d), F(diff, d + 1)],
        hintSteps: [
          '분모가 같으면 분자끼리 빼고 분모는 그대로예요.',
          a + ' − ' + b + ' = ' + diff + ' → ' + fracHtml(diff, d),
          g > 1 ? '약분할 수 있어요! 분자와 분모를 ' + numRo(g) + ' 나누면 ' + renderSpec(correct) : '더 이상 약분되지 않아요. → 답은 ' + renderSpec(correct)
        ],
        explanation: fracHtml(a, d) + ' − ' + fracHtml(b, d) + ' = ' + fracHtml(diff, d) + (g > 1 ? ' = ' + renderSpec(correct) : '') + ' 이에요.',
        visual: { kind: 'two_bar', denomA: d, shadedA: a, denomB: d, shadedB: b }
      };
    },

    /* 12. 분모가 다른 분수 덧셈 (통분) */
    add_unlike: function () {
      var b, d;
      do { b = randInt(2, 7); d = randInt(2, 7); } while (b === d);
      var l = lcm(b, d);
      var a = randInt(1, b - 1), c = randInt(1, d - 1);
      var qa = a * (l / b), qc = c * (l / d);
      var sumN = qa + qc, g = gcd(sumN, l);
      var correct = redFrac(sumN, l);
      return {
        prompt: fracHtml(a, b) + ' + ' + fracHtml(c, d) + ' = ?',
        correct: correct,
        wrongs: [F(a + c, b + d), F(a + c, l), F(qa + c, l), F(sumN + 1, l), F(sumN - 1, l), F(a * (l / d) + c * (l / b), l)],
        hintSteps: [
          '분모가 다르면 먼저 통분해요.',
          numWa(b) + ' ' + d + '의 최소공배수는 ' + numIeyo(l) + ' → ' + fracHtml(qa, l) + ' + ' + fracHtml(qc, l),
          '분자끼리 더하면 ' + fracHtml(sumN, l) + (g > 1 ? ' → 약분하면 ' + renderSpec(correct) : ' → 답은 ' + renderSpec(correct))
        ],
        explanation: '통분해서 계산하면 ' + fracHtml(qa, l) + ' + ' + fracHtml(qc, l) + ' = ' + renderSpec(correct) + ' 이에요.',
        visual: { kind: 'two_bar', denomA: b, shadedA: a, denomB: d, shadedB: c }
      };
    },

    /* 13. 분모가 다른 분수 뺄셈 (통분) */
    sub_unlike: function () {
      var b, d, a, c, l, qa, qc, guard = 0;
      while (true) {
        b = randInt(2, 7); d = randInt(2, 7); guard++;
        if (b === d && guard < 500) continue;
        if (b === d) { b = 2; d = 3; }
        l = lcm(b, d);
        a = randInt(1, b - 1); c = randInt(1, d - 1);
        qa = a * (l / b); qc = c * (l / d);
        if (qa > qc || guard >= 500) break;
      }
      if (qa <= qc) { b = 2; d = 3; l = 6; a = 1; c = 1; qa = 3; qc = 2; }
      var diffN = qa - qc, g = gcd(diffN, l);
      var correct = redFrac(diffN, l);
      return {
        prompt: fracHtml(a, b) + ' − ' + fracHtml(c, d) + ' = ?',
        correct: correct,
        wrongs: [F(qa + qc, l), F(Math.max(1, qa - c), l), F(diffN + 1, l), F(diffN - 1, l), F(Math.max(1, Math.abs(a - c)), Math.max(2, Math.abs(b - d))), F(diffN, l + 1)],
        hintSteps: [
          '분모가 다르면 먼저 통분해요.',
          numWa(b) + ' ' + d + '의 최소공배수는 ' + numIeyo(l) + ' → ' + fracHtml(qa, l) + ' − ' + fracHtml(qc, l),
          '분자끼리 빼면 ' + fracHtml(diffN, l) + (g > 1 ? ' → 약분하면 ' + renderSpec(correct) : ' → 답은 ' + renderSpec(correct))
        ],
        explanation: '통분해서 계산하면 ' + fracHtml(qa, l) + ' − ' + fracHtml(qc, l) + ' = ' + renderSpec(correct) + ' 이에요.',
        visual: { kind: 'two_bar', denomA: b, shadedA: a, denomB: d, shadedB: c }
      };
    },

    /* 14. 분모가 같은 세 분수 덧셈 */
    add_three_like: function () {
      var d = randInt(5, 10), a = randInt(1, d - 1), b = randInt(1, d - 1), c = randInt(1, d - 1);
      var sum = a + b + c, g = gcd(sum, d);
      var correct = redFrac(sum, d);
      return {
        prompt: fracHtml(a, d) + ' + ' + fracHtml(b, d) + ' + ' + fracHtml(c, d) + ' = ?',
        correct: correct,
        wrongs: [F(sum, 3 * d), F(sum + 1, d), F(sum - 1, d), F(sum + 2, d), F(sum, d + 1), F(a + b, d)],
        hintSteps: [
          '분모가 같으니 분자 세 개를 한꺼번에 더해요.',
          a + ' + ' + b + ' + ' + c + ' = ' + sum + ' → ' + fracHtml(sum, d),
          g > 1 ? '약분할 수 있어요! → ' + renderSpec(correct) : '더 이상 약분되지 않아요. → ' + renderSpec(correct)
        ],
        explanation: '분자끼리 더하면 ' + fracHtml(sum, d) + (g > 1 ? ' = ' + renderSpec(correct) : '') + ' 이에요.',
        visual: { kind: 'three_bar', denom: d, shaded: [a, b, c] }
      };
    },

    /* 15. 세 분수의 크기 순서 */
    order_three: function () {
      var list = [], guard = 0;
      while (list.length < 3 && guard++ < 300) {
        var d = randInt(2, 8), n = randInt(1, d - 1);
        var ok = true;
        for (var i = 0; i < list.length; i++) if (list[i].n * d === n * list[i].d) ok = false;
        if (ok) list.push({ n: n, d: d });
      }
      while (list.length < 3) list.push({ n: 1, d: 3 + list.length });
      var sorted = list.slice().sort(function (x, y) { return x.n * y.d - y.n * x.d; });
      var correct = SEQ(sorted.map(function (f) { return F(f.n, f.d); }));
      var perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      var wrongs = [];
      perms.forEach(function (p) {
        var seq = SEQ([p[0], p[1], p[2]].map(function (idx) { return F(list[idx].n, list[idx].d); }));
        if (canon(seq) !== canon(correct)) wrongs.push(seq);
      });
      wrongs = shuffle(wrongs).slice(0, 3);
      var l = lcm(lcm(list[0].d, list[1].d), list[2].d);
      var scaled = list.map(function (f) { return f.n * (l / f.d); });
      return {
        prompt: '세 분수를 작은 것부터 차례대로 늘어놓은 것은?<br><span class="order-fracs">' + list.map(function (f) { return fracHtml(f.n, f.d); }).join('<span class="comma">,</span>') + '</span>',
        correct: correct,
        wrongs: wrongs,
        hintSteps: [
          '분모가 다르면 통분해서 크기를 비교해요.',
          list[0].d + ', ' + list[1].d + ', ' + list[2].d + '의 최소공배수는 ' + l + ' → ' + scaled.map(function (n) { return fracHtml(n, l); }).join(', '),
          '분자가 작은 것부터 늘어놓으면 ' + renderSpec(correct)
        ],
        explanation: '통분하면 ' + scaled.map(function (n) { return fracHtml(n, l); }).join(', ') + ' 이므로 ' + renderSpec(correct) + ' 순서예요.',
        visual: null
      };
    },

    /* 16. 수직선 위의 분수 읽기 */
    numberline: function () {
      var d, k, guard = 0;
      do { d = randInt(4, 10); k = randInt(1, d - 1); guard++; } while (gcd(k, d) !== 1 && guard < 100);
      var correct = F(k, d);
      var wrongs = [];
      if (k > 1) wrongs.push(F(k - 1, d));
      if (k + 1 < d) wrongs.push(F(k + 1, d));
      wrongs.push(F(k, d + 1), F(k + 1, d + 1), F(d - k, d));
      if (k < d - 1) wrongs.push(F(k, d - 1));
      return {
        prompt: '수직선에서 빨간 점 ●이 가리키는 분수는?',
        correct: correct,
        wrongs: wrongs,
        hintSteps: [
          '0과 1 사이를 똑같이 ' + d + '칸으로 나누었어요.',
          '0부터 오른쪽으로 ' + k + '칸 간 곳이에요 → ' + renderSpec(correct)
        ],
        explanation: '전체를 ' + d + '칸으로 나누고 ' + k + '칸만큼 간 곳이므로 ' + renderSpec(correct) + '예요.',
        visual: { kind: 'numberline', denom: d, index: k }
      };
    },

    /* 17. 피자 그림 분수 덧셈 */
    pizza_sum: function () {
      var d = randInt(4, 8), a, b;
      do { a = randInt(1, d - 2); b = randInt(1, d - 1); } while (a + b >= d || a + b < 2);
      var sum = a + b, g = gcd(sum, d);
      var correct = redFrac(sum, d);
      return {
        prompt: '피자 그림을 보고, 두 사람이 먹은 피자의 양을 분수의 덧셈으로 구해 보세요.',
        correct: correct,
        wrongs: [F(sum, 2 * d), F(sum + 1, d), F(sum - 1, d), F(sum, d + 1), F(sum + 2, d), F(Math.abs(a - b) || 1, d)],
        hintSteps: [
          '피자 한 판은 ' + d + '조각이에요. 색칠한 조각을 세어 보세요.',
          a + ' + ' + b + ' = ' + sum + '조각 → ' + fracHtml(sum, d),
          g > 1 ? '약분하면 ' + renderSpec(correct) : '답은 ' + renderSpec(correct)
        ],
        explanation: fracHtml(a, d) + ' + ' + fracHtml(b, d) + ' = ' + renderSpec(correct) + ' 이에요.',
        visual: { kind: 'two_pizza', denom: d, shadedA: a, shadedB: b }
      };
    },

    /* 18. 자연수 1을 분수로 */
    whole_fraction: function () {
      var d = randInt(3, 9);
      var correct = F(d, d);
      return {
        prompt: '자연수 1을 분모가 ' + d + '인 분수로 나타내면?',
        correct: correct,
        wrongs: [F(1, d), F(d, d + 1), F(d + 1, d), F(d - 1, d), F(1, d + 1)],
        hintSteps: ['1은 분자와 분모가 같은 분수로 나타낼 수 있어요.', '분모가 ' + d + '이면 분자도 ' + d + ' → ' + renderSpec(correct)],
        explanation: '1 = ' + fracHtml(d, d) + '처럼 분자와 분모가 같은 분수예요.',
        visual: null
      };
    },

    /* 19. 생활 문제: 남은 양 */
    word_left: function () {
      var b = randInt(4, 10), a = randInt(1, b - 1);
      var left = b - a, g = gcd(left, b);
      var correct = redFrac(left, b);
      var wrongs = [F(a, b), F(left, 2 * b), F(left + 1, b), F(left, b + 1), F(b + a, b)];
      if (left - 1 > 0) wrongs.push(F(left - 1, b));
      return {
        prompt: '주스가 1 L 있어요. 그중 ' + fracHtml(a, b) + ' L를 마셨다면 남은 주스는 몇 L일까요?',
        correct: correct,
        wrongs: wrongs,
        hintSteps: [
          '전체 주스 1 L는 ' + fracHtml(b, b) + ' L예요.',
          fracHtml(b, b) + ' − ' + fracHtml(a, b) + ' = ' + fracHtml(left, b),
          g > 1 ? '약분하면 ' + renderSpec(correct) : '답은 ' + renderSpec(correct)
        ],
        explanation: '1 − ' + fracHtml(a, b) + ' = ' + renderSpec(correct) + ' L 남아요.',
        visual: { kind: 'bar_remain', denom: b, shaded: a }
      };
    },

    /* 20. 1/2보다 큰 분수 찾기 */
    benchmark_half: function () {
      var d = randInt(3, 9), n = randInt(Math.floor(d / 2) + 1, d - 1);
      var correct = F(n, d);
      var seen = {}; seen[canon(correct)] = true;
      var wrongs = [];
      var guard = 0;
      while (wrongs.length < 3 && guard++ < 200) {
        var dd = randInt(3, 10), nn = randInt(1, Math.max(1, Math.floor(dd / 2)));
        if (2 * nn > dd) continue;
        var f = F(nn, dd);
        if (seen[canon(f)]) continue;
        seen[canon(f)] = true;
        wrongs.push(f);
      }
      return {
        prompt: '다음 중 ' + fracHtml(1, 2) + '보다 큰 분수는?',
        correct: correct,
        wrongs: wrongs,
        hintSteps: ['분자가 분모의 절반보다 크면 ' + fracHtml(1, 2) + '보다 커요.', '분모의 절반과 분자를 비교해 보세요.'],
        explanation: renderSpec(correct) + '는 분자 ' + numI(n) + ' 분모 ' + d + '의 절반보다 커서 ' + fracHtml(1, 2) + '보다 커요.',
        visual: null
      };
    }
  };

  var TYPES = Object.keys(GENERATORS);
  var VISUAL_RICH = ['pizza_sum', 'add_like', 'sub_like', 'numberline', 'word_left', 'improper_to_mixed', 'add_unlike', 'three'];

  function makeQuestion(type) {
    for (var attempt = 0; attempt < 10; attempt++) {
      try {
        var g = GENERATORS[type]();
        var res = buildChoices(g.correct, g.wrongs || []);
        if (!res || res.choices.length < 3) continue;
        var okAnswer = res.answer >= 0 && res.answer < res.choices.length;
        if (!okAnswer) continue;
        return {
          key: 'm-' + type + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36),
          subject: 'math',
          qtype: type,
          prompt: g.prompt,
          choices: res.choices,
          answer: res.answer,
          hintSteps: g.hintSteps || [],
          explanation: g.explanation || '',
          visual: g.visual || null
        };
      } catch (e) { /* 다시 시도 */ }
    }
    return null;
  }

  function generateSession(count) {
    count = count || 6;
    var others = shuffle(TYPES.filter(function (t) { return t !== 'pizza_sum'; })).slice(0, Math.max(0, count - 1));
    var types = shuffle(others.concat(['pizza_sum']));
    // 첫 문제는 그림 도움이 있는 유형으로
    var fi = -1;
    for (var i = 0; i < types.length; i++) { if (VISUAL_RICH.indexOf(types[i]) >= 0) { fi = i; break; } }
    if (fi > 0) { var tmp = types[0]; types[0] = types[fi]; types[fi] = tmp; }
    var qs = [];
    types.forEach(function (t) {
      var q = makeQuestion(t);
      if (q) { qs.push(q); }
    });
    // 혹시 생성에 실패한 유형이 있으면 다른 유형으로 채우기
    var fill = shuffle(TYPES);
    var k = 0;
    while (qs.length < count && k < fill.length) {
      if (types.indexOf(fill[k]) < 0) {
        var q2 = makeQuestion(fill[k]);
        if (q2) qs.push(q2);
      }
      k++;
    }
    return qs;
  }

  /* ───────────── 도움 그림 SVG ───────────── */
  function f1(x) { return Math.round(x * 10) / 10; }
  function sector(cx, cy, r, a0, a1, fill, stroke) {
    var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    var large = (a1 - a0) > Math.PI ? 1 : 0;
    return '<path d="M' + cx + ' ' + cy + ' L' + f1(x0) + ' ' + f1(y0) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + f1(x1) + ' ' + f1(y1) + ' Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2" stroke-linejoin="round"/>';
  }
  var PAL_A = { fill: '#ffb347', empty: '#fff5da', stroke: '#d98c3f', crust: '#f0b25c', dot: '#e2553d' };
  var PAL_B = { fill: '#74c0fc', empty: '#eaf6ff', stroke: '#3b8fd4', crust: '#8cc9f5', dot: '#2f6fb0' };
  function pizzaShape(cx, cy, r, denom, shaded, pal) {
    var out = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 4) + '" fill="' + pal.crust + '"/>';
    var start = -Math.PI / 2;
    for (var i = 0; i < denom; i++) {
      var a0 = start + (i / denom) * Math.PI * 2;
      var a1 = start + ((i + 1) / denom) * Math.PI * 2;
      out += sector(cx, cy, r, a0, a1, i < shaded ? pal.fill : pal.empty, pal.stroke);
    }
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + pal.stroke + '" stroke-width="3"/>';
    if (denom <= 8) {
      for (var j = 0; j < shaded; j++) {
        var mid = start + ((j + 0.5) / denom) * Math.PI * 2;
        var px = cx + r * 0.58 * Math.cos(mid), py = cy + r * 0.58 * Math.sin(mid);
        out += '<circle cx="' + f1(px) + '" cy="' + f1(py) + '" r="' + f1(Math.max(2.5, r * 0.085)) + '" fill="' + pal.dot + '" opacity="0.9"/>';
      }
    }
    return out;
  }
  function barRow(x, y, w, h, denom, shaded, pal) {
    var out = '';
    var seg = w / denom;
    for (var i = 0; i < denom; i++) {
      out += '<rect x="' + f1(x + i * seg) + '" y="' + y + '" width="' + f1(seg + 0.5) + '" height="' + h + '" fill="' + (i < shaded ? pal.fill : pal.empty) + '" stroke="' + pal.stroke + '" stroke-width="1.5"/>';
    }
    return out;
  }
  function svgWrap(vb, inner, label) {
    return '<svg class="visual-svg" viewBox="' + vb + '" role="img" aria-label="' + label + '">' + inner + '</svg>';
  }
  function renderVisual(v) {
    if (!v) return '';
    if (v.kind === 'pizza') {
      var inner = pizzaShape(150, 80, 60, v.denom, v.shaded, PAL_A);
      return svgWrap('0 0 300 160', inner, '분모가 ' + v.denom + '인 피자 ' + v.shaded + '조각이 색칠되어 있어요');
    }
    if (v.kind === 'two_pizza') {
      var inner2 = pizzaShape(76, 80, 56, v.denom, v.shadedA, PAL_A)
        + '<text x="150" y="90" text-anchor="middle" font-size="34" font-weight="800" fill="#3b6b7a">+</text>'
        + pizzaShape(224, 80, 56, v.denom, v.shadedB, PAL_B);
      return svgWrap('0 0 300 160', inner2, '두 피자: 각각 ' + v.denom + '조각 중 ' + v.shadedA + '조각, ' + v.shadedB + '조각이 색칠되어 있어요');
    }
    if (v.kind === 'mixed_circles') {
      var total = v.whole + 1;
      var r = total >= 3 ? 40 : 56;
      var gap = 16;
      var stepX = 2 * r + gap;
      var startX = 160 - ((total - 1) * stepX) / 2;
      var inner3 = '';
      for (var i = 0; i < total; i++) {
        var sh = i < v.whole ? v.denom : v.shaded;
        inner3 += pizzaShape(f1(startX + i * stepX), 80, r, v.denom, sh, i < v.whole ? PAL_A : PAL_B);
      }
      return svgWrap('0 0 320 160', inner3, '피자 ' + v.whole + '판과 ' + v.denom + '조각 중 ' + v.shaded + '조각이 색칠되어 있어요');
    }
    if (v.kind === 'bar') {
      var inner4 = barRow(10, 18, 280, 40, v.denom, v.shaded, PAL_A);
      inner4 += '<rect x="10" y="18" width="280" height="40" rx="8" fill="none" stroke="' + PAL_A.stroke + '" stroke-width="2.5"/>';
      return svgWrap('0 0 300 76', inner4, '막대를 ' + v.denom + '칸으로 나누고 ' + v.shaded + '칸이 색칠되어 있어요');
    }
    if (v.kind === 'bar_remain') {
      var inner5 = '';
      var seg = 280 / v.denom;
      for (var b = 0; b < v.denom; b++) {
        var col = b < v.shaded ? '#ffb4a2' : '#8fe3cf';
        inner5 += '<rect x="' + f1(10 + b * seg) + '" y="18" width="' + f1(seg + 0.5) + '" height="40" fill="' + col + '" stroke="#4f8f95" stroke-width="1.5"/>';
      }
      inner5 += '<rect x="10" y="18" width="280" height="40" rx="8" fill="none" stroke="#3b6b7a" stroke-width="2.5"/>';
      return svgWrap('0 0 300 76', inner5, '전체 ' + v.denom + '칸 중 ' + v.shaded + '칸이 주황색, 나머지가 초록색이에요');
    }
    if (v.kind === 'two_bar') {
      var inner6 = '<text x="14" y="42" font-size="15" font-weight="800" fill="#5b7c8a">가</text>'
        + '<text x="14" y="100" font-size="15" font-weight="800" fill="#5b7c8a">나</text>'
        + barRow(34, 16, 254, 38, v.denomA, v.shadedA, PAL_A)
        + barRow(34, 74, 254, 38, v.denomB, v.shadedB, PAL_B)
        + '<rect x="34" y="16" width="254" height="38" rx="7" fill="none" stroke="' + PAL_A.stroke + '" stroke-width="2.5"/>'
        + '<rect x="34" y="74" width="254" height="38" rx="7" fill="none" stroke="' + PAL_B.stroke + '" stroke-width="2.5"/>';
      return svgWrap('0 0 300 130', inner6, '가 막대는 ' + v.denomA + '칸 중 ' + v.shadedA + '칸, 나 막대는 ' + v.denomB + '칸 중 ' + v.shadedB + '칸이 색칠되어 있어요');
    }
    if (v.kind === 'three_bar') {
      var cols = [PAL_A, PAL_B, { fill: '#95e1a8', empty: '#f0fff4', stroke: '#4fa36a', crust: '#a8e6b8', dot: '#3b8f58' }];
      var labels = ['가', '나', '다'];
      var inner7 = '';
      for (var t = 0; t < 3; t++) {
        var yy = 14 + t * 58;
        inner7 += '<text x="14" y="' + (yy + 25) + '" font-size="15" font-weight="800" fill="#5b7c8a">' + labels[t] + '</text>'
          + barRow(34, yy, 254, 36, v.denom, v.shaded[t], cols[t])
          + '<rect x="34" y="' + yy + '" width="254" height="36" rx="7" fill="none" stroke="' + cols[t].stroke + '" stroke-width="2.5"/>';
      }
      return svgWrap('0 0 300 184', inner7, '세 막대가 각각 ' + v.denom + '칸 중 ' + v.shaded.join(', ') + '칸 색칠되어 있어요');
    }
    if (v.kind === 'numberline') {
      var x0 = 24, x1 = 296, y = 64;
      var inner8 = '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#3b6b7a" stroke-width="3" stroke-linecap="round"/>';
      for (var n = 0; n <= v.denom; n++) {
        var tx = x0 + (n * (x1 - x0)) / v.denom;
        inner8 += '<line x1="' + f1(tx) + '" y1="' + (y - 8) + '" x2="' + f1(tx) + '" y2="' + (y + 8) + '" stroke="#3b6b7a" stroke-width="2.5"/>';
      }
      inner8 += '<text x="' + (x0 - 4) + '" y="96" font-size="16" font-weight="800" fill="#3b6b7a">0</text>'
        + '<text x="' + (x1 - 4) + '" y="96" font-size="16" font-weight="800" fill="#3b6b7a">1</text>';
      var mx = x0 + (v.index * (x1 - x0)) / v.denom;
      inner8 += '<line x1="' + f1(mx) + '" y1="22" x2="' + f1(mx) + '" y2="' + y + '" stroke="#ff6b6b" stroke-width="2.5" stroke-dasharray="5 4"/>'
        + '<path d="M' + f1(mx - 8) + ' 18 L' + f1(mx + 8) + ' 18 L' + f1(mx) + ' 32 Z" fill="#ff6b6b"/>'
        + '<circle cx="' + f1(mx) + '" cy="' + y + '" r="8" fill="#ff6b6b" stroke="#ffffff" stroke-width="3"/>';
      return svgWrap('0 0 320 110', inner8, '0과 1 사이를 ' + v.denom + '칸으로 나눈 수직선, ' + v.index + '번째 눈금에 점이 있어요');
    }
    return '';
  }

  window.G5_MATH = {
    generateSession: generateSession,
    generateOne: makeQuestion,
    renderVisual: renderVisual,
    renderSpec: renderSpec,
    TYPES: TYPES,
    _generators: GENERATORS,
    _canon: canon
  };
})();
