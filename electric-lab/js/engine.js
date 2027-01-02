/* 전기 계산 엔진 — 화면과 상관없이 숫자만 계산한다.
 * 회로는 나무 모양(전원 → 변압기/분전반 → 기기)이고, 기기마다 들어오는 전선은 하나뿐이다.
 * 실제 전기를 초등 눈높이로 단순하게 만든 것: 교류 위상·역률·3상·기동 전류는 계산하지 않는다. */
(function (root) {
  'use strict';

  // 전선 굵기별로 견디는 전류(A)
  const GAUGES = {
    thin: { key: 'thin', name: '가는 선', amps: 10 },
    mid: { key: 'mid', name: '중간 선', amps: 20 },
    thick: { key: 'thick', name: '굵은 선', amps: 30 }
  };
  const EPS = 1e-6;

  const hasIn = (n) => n.type !== 'source';
  const hasOut = (n) => n.type !== 'load';

  function isAncestor(edges, a, b) { // a 가 b 의 위쪽(전원 쪽)에 있나?
    let cur = b;
    for (let i = 0; i < 200; i++) {
      if (cur === a) return true;
      const e = edges.find((x) => x.to === cur);
      if (!e) return false;
      cur = e.from;
    }
    return true;
  }

  function canConnect(nodes, edges, from, to) {
    const a = nodes.find((n) => n.id === from), b = nodes.find((n) => n.id === to);
    if (!a || !b || a === b) return false;
    if (!hasOut(a) || !hasIn(b)) return false;
    return !isAncestor(edges, to, from); // 빙글빙글 도는 연결 금지
  }

  /* 돌려주는 값
   *  node[id] : { v: 들어온 전압, vout, w: 쓰는 전력, amps, live, state }
   *  edge[id] : { v, w, amps, live, burnt }
   *  faults   : [{ type, id(부품) 또는 edge }] */
  function evaluate(nodes, edges, opts) {
    opts = opts || {};
    const byId = {}, kids = {}, node = {}, edge = {}, faults = [];
    nodes.forEach((n) => { byId[n.id] = n; kids[n.id] = []; node[n.id] = { v: 0, vout: 0, w: 0, amps: 0, live: false, state: 'off' }; });
    edges.forEach((e) => { kids[e.from].push(e); });

    // 1) 전원에서 아래로 전압을 전한다
    function pushVolt(id, v, guarded) {
      const n = byId[id], r = node[id];
      r.v = v; r.guarded = guarded;
      if (n.type === 'source') r.vout = n.v;
      else if (n.type === 'transformer') {
        if (!n.pick) { r.state = 'empty'; faults.push({ type: 'empty', id }); }
        else if (v > 0 && v !== n.pick.vin) { r.state = 'vin'; faults.push({ type: 'vin', id }); }
        else r.vout = v > 0 ? n.pick.vout : 0;
      } else if (n.type === 'panel') {
        if (!n.pick) { r.state = 'empty'; faults.push({ type: 'empty', id }); }
        else r.vout = v;
        guarded = true;
      }
      kids[id].forEach((e) => pushVolt(e.to, r.vout, guarded));
    }
    nodes.filter((n) => n.type === 'source').forEach((n) => pushVolt(n.id, 0, false));

    // 2) 기기에서 위로 전력을 더한다. 끊어진 곳은 위쪽에서 0W 로 보인다
    function pullPower(id) {
      const n = byId[id], r = node[id];
      if (n.type === 'load') {
        if (r.v <= 0) return 0;
        if (r.v > n.v) { r.state = 'high'; faults.push({ type: 'high', id }); return 0; }
        if (r.v < n.v) { r.state = 'low'; faults.push({ type: 'low', id }); r.w = n.w * Math.pow(r.v / n.v, 2); }
        else { r.state = 'on'; r.w = n.w; }
        if (opts.needBreaker && !r.guarded) faults.push({ type: 'nobreaker', id });
        r.amps = r.w / r.v;
        return r.w;
      }
      let sum = 0;
      kids[id].forEach((e) => {
        const w = pullPower(e.to), v = r.vout;
        const er = edge[e.id] = { v, w, amps: v > 0 ? w / v : 0, burnt: false, live: false };
        if (v > 0 && node[e.to].tripAmps) er.amps = node[e.to].tripAmps;
        if (v > 0 && w > 0 && er.amps > GAUGES[e.gauge].amps + EPS) {
          er.burnt = true; faults.push({ type: 'wire', edge: e.id, amps: er.amps });
        } else sum += w;
      });
      r.w = sum;
      if (n.type === 'panel' && n.pick && r.v > 0) {
        r.amps = sum / r.v;
        const feed = edges.find((e) => e.to === id);
        if (r.amps > n.pick.amps + EPS) {
          r.state = 'trip'; r.tripAmps = r.amps; faults.push({ type: 'trip', id, amps: r.amps }); return 0;
        }
        r.state = 'on';
        if (feed && n.pick.amps > GAUGES[feed.gauge].amps) faults.push({ type: 'guard', id, edge: feed.id });
      } else if (n.type === 'transformer' && n.pick && r.vout > 0) {
        r.amps = sum / r.vout;
        if (sum > n.pick.cap + EPS) { r.state = 'over'; faults.push({ type: 'over', id, w: sum }); return 0; }
        r.state = 'on';
      } else if (n.type === 'source') { r.state = 'on'; r.amps = sum / n.v; }
      return sum;
    }
    nodes.filter((n) => n.type === 'source').forEach((n) => pullPower(n.id));

    // 3) 실제로 전기가 살아 있는 곳을 표시한다
    function markLive(id, live) {
      const n = byId[id], r = node[id];
      r.live = live && !(n.type === 'load' && r.state === 'high');
      const passes = live && r.vout > 0 && r.state !== 'trip' && r.state !== 'over';
      kids[id].forEach((e) => {
        const er = edge[e.id] || (edge[e.id] = { v: 0, w: 0, amps: 0 });
        er.live = passes && !er.burnt;
        markLive(e.to, er.live);
      });
    }
    nodes.filter((n) => n.type === 'source').forEach((n) => markLive(n.id, true));

    const loads = nodes.filter((n) => n.type === 'load');
    const lit = loads.filter((n) => node[n.id].live && node[n.id].state === 'on');
    loads.forEach((n) => { if (!node[n.id].live && node[n.id].state !== 'high') node[n.id].state = 'off'; });
    return { node, edge, faults, lit: lit.length, loads: loads.length, ok: faults.length === 0 && lit.length === loads.length && loads.length > 0 };
  }

  // 별: 실수(실패한 전원 켜기 + 힌트 + 틀린 계산) 횟수로 정한다
  const starsFor = (mistakes) => (mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1);

  const api = { GAUGES, hasIn, hasOut, canConnect, isAncestor, evaluate, starsFor };
  root.Engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
