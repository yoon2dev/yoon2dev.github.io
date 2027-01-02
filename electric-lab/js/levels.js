/* 단계 자료. 숫자나 글을 바꾸고 싶으면 이 파일만 고치면 된다.
 * 부품 자리: c = 전원에서 몇 번째 칸, r = 몇 번째 줄 (0부터, 소수 가능)
 * W 는 나누어떨어지게 골랐다 (220V: 220W = 1A). tests/test.cjs 가 답과 정답 회로를 검사한다. */
(function (root) {
  'use strict';
  const T = (vin, vout, cap) => ({ key: vin + '-' + vout + '-' + cap, vin, vout, cap });
  const B = (amps) => ({ key: 'b' + amps, amps });
  const BREAKERS = [B(10), B(20), B(30)];

  const src = (id, c, r, v, name) => ({ id, type: 'source', art: 'plant', c, r, v, name: name || '발전소' });
  const tr = (id, c, r, options, name) => ({ id, type: 'transformer', art: 'transformer', c, r, options, name: name || '변압기' });
  const panel = (id, c, r, name, pick) => ({ id, type: 'panel', art: 'panel', c, r, options: BREAKERS, name: name || '분전반', pick: pick ? pick.key : null });
  const load = (id, c, r, art, name, v, w) => ({ id, type: 'load', art, c, r, name, v, w });

  const LEVELS = [
    {
      id: 1, name: '첫 불 켜기', rows: 1, cols: 2,
      story: '공작소의 첫 전등이에요. 발전소의 노란 단자에서 전등의 파란 단자까지 전선을 이어 주세요.',
      nodes: [src('p', 0, 0, 220), load('lamp', 1, 0, 'lamp', '전등', 220, 220)],
      edges: [],
      notes: [{ q: '220V 전등이 220W를 써요. 흐르는 전류는?', how: '전류(A) = 전력(W) ÷ 전압(V)', a: 1, unit: 'A' }],
      answer: { picks: {}, edges: [['p', 'lamp', 'thin']] },
      fact: '전압은 전기를 미는 힘, 전류는 흐르는 전기의 양이에요. 물로 치면 수압과 물의 양이지요.'
    },
    {
      id: 2, name: '우리 집 거실', rows: 3, cols: 3, needBreaker: true,
      story: '분전반은 집에 들어온 전기를 나눠 주는 상자예요. 차단기를 고르고, 거실 기기 세 개를 모두 켜 보세요.',
      nodes: [src('p', 0, 1, 220), panel('b', 1, 1),
        load('lamp', 2, 0, 'lamp', '거실등', 220, 60), load('fan', 2, 1, 'fan', '선풍기', 220, 50), load('tv', 2, 2, 'tv', 'TV', 220, 110)],
      edges: [],
      notes: [
        { q: '거실 기기 세 개가 쓰는 전력을 모두 더하면?', how: '60W + 50W + 110W', a: 220, unit: 'W' },
        { q: '그때 차단기에 흐르는 전류는?', how: '전체 전력(W) ÷ 220V', a: 1, unit: 'A' }
      ],
      answer: { picks: { b: 'b10' }, edges: [['p', 'b', 'thin'], ['b', 'lamp', 'thin'], ['b', 'fan', 'thin'], ['b', 'tv', 'thin']] },
      fact: '차단기는 전기가 너무 많이 흐르면 스스로 “딱!” 내려가서 불이 나는 것을 막아요.'
    },
    {
      id: 3, name: '주방 과부하 탈출', rows: 3, cols: 3, needBreaker: true, freeFails: 1,
      story: '주방 기기를 한꺼번에 쓰면 차단기가 내려가요! 먼저 전원을 켜서 무슨 일이 생기는지 보고, 차단기와 전선을 바꿔 보세요.',
      nodes: [src('p', 0, 1, 220), panel('b', 1, 1, '분전반', B(10)),
        load('mw', 2, 0, 'microwave', '전자레인지', 220, 1100), load('ket', 2, 1, 'kettle', '전기포트', 220, 1760), load('fr', 2, 2, 'fridge', '냉장고', 220, 220)],
      edges: [['p', 'b', 'thin'], ['b', 'mw', 'thin'], ['b', 'ket', 'thin'], ['b', 'fr', 'thin']],
      notes: [
        { q: '주방 기기 세 개의 전력을 모두 더하면?', how: '1,100W + 1,760W + 220W', a: 3080, unit: 'W' },
        { q: '그때 차단기에 흐르는 전류는?', how: '전체 전력(W) ÷ 220V', a: 14, unit: 'A' }
      ],
      answer: { picks: { b: 'b20' }, edges: [['p', 'b', 'mid'], ['b', 'mw', 'thin'], ['b', 'ket', 'thin'], ['b', 'fr', 'thin']] },
      fact: '차단기만 큰 것으로 바꾸면 전선이 먼저 뜨거워져요. 차단기는 전선이 견디는 전류보다 크면 안 돼요.'
    },
    {
      id: 4, name: '동네 변압기 설치', rows: 2, cols: 3,
      story: '발전소에서 22,900V가 와요. 집은 220V만 쓸 수 있어요. 전압과 용량이 모두 맞는 변압기를 골라 주세요.',
      nodes: [src('p', 0, 0.5, 22900), tr('t', 1, 0.5, [T(22900, 220, 5000), T(22900, 220, 10000), T(22900, 380, 10000), T(220, 24, 200)], '주상 변압기'),
        load('h1', 2, 0, 'house', '민준이네', 220, 3300), load('h2', 2, 1, 'house2', '서연이네', 220, 2640)],
      edges: [],
      notes: [
        { q: '두 집이 쓰는 전력을 모두 더하면?', how: '3,300W + 2,640W', a: 5940, unit: 'W' },
        { q: '민준이네로 흐르는 전류는?', how: '3,300W ÷ 220V', a: 15, unit: 'A' }
      ],
      answer: { picks: { t: '22900-220-10000' }, edges: [['p', 't', 'thin'], ['t', 'h1', 'mid'], ['t', 'h2', 'mid']] },
      fact: '같은 전력이라도 전압이 높으면 전류가 작아져요. 그래서 먼 곳까지는 높은 전압으로 보내요.'
    },
    {
      id: 5, name: '공장 모터 설비', rows: 4, cols: 4, needBreaker: true,
      story: '공장에는 전기가 두 가지로 들어와요. 큰 모터는 380V, 조명은 220V, 제어 상자와 표시등은 24V가 필요해요.',
      nodes: [src('p3', 0, 0.5, 380, '동력 전원'), src('p2', 0, 2.5, 220, '일반 전원'),
        panel('b3', 1, 0.5, '모터 분전반'), panel('b2', 1, 2.5, '조명 분전반'),
        load('m1', 2, 0, 'conveyor', '컨베이어', 380, 5700), load('m2', 2, 1, 'blower', '환풍 모터', 380, 3800),
        load('light', 2, 2, 'lamp', '공장 조명', 220, 880),
        tr('t', 2, 3, [T(220, 24, 100), T(220, 24, 200), T(380, 24, 200), T(22900, 220, 10000)], '제어 변압기'),
        load('ctl', 3, 2, 'control', '제어 상자', 24, 72), load('sig', 3, 3, 'signal', '안전 표시등', 24, 48)],
      edges: [],
      notes: [
        { q: '380V 모터 두 대에 흐르는 전류는 모두 얼마?', how: '(5,700W + 3,800W) ÷ 380V', a: 25, unit: 'A' },
        { q: '제어 상자와 안전 표시등의 전력을 더하면?', how: '72W + 48W', a: 120, unit: 'W' },
        { q: '220V 쪽 코일을 1,100번 감았어요. 24V를 만들려면 반대쪽은 몇 번?', how: '1,100번 × 24V ÷ 220V', a: 120, unit: '번' }
      ],
      answer: { picks: { b3: 'b30', b2: 'b10', t: '220-24-200' }, edges: [['p3', 'b3', 'thick'], ['b3', 'm1', 'mid'], ['b3', 'm2', 'thin'], ['p2', 'b2', 'thin'], ['b2', 'light', 'thin'], ['b2', 't', 'thin'], ['t', 'ctl', 'thin'], ['t', 'sig', 'thin']] },
      fact: '변압기는 코일을 감은 수의 비율만큼 전압을 바꿔요. 감은 수가 10분의 1이면 전압도 10분의 1이 돼요.'
    },
    {
      id: 6, name: '반짝 마을 전력왕', rows: 5, cols: 5, needBreaker: true,
      story: '마지막 임무! 발전소 하나로 집, 학교, 신호등, 공장 모터까지 온 마을을 밝혀 주세요.',
      nodes: [src('p', 0, 2, 22900),
        tr('t2', 1, 1, [T(22900, 220, 5000), T(22900, 220, 10000), T(22900, 380, 5000), T(22900, 380, 10000)], '마을 변압기'),
        tr('t3', 1, 4, [T(22900, 220, 5000), T(22900, 220, 10000), T(22900, 380, 5000), T(22900, 380, 10000)], '공장 변압기'),
        panel('b2', 2, 1, '마을 분전반'), panel('b3', 2, 4, '공장 분전반'),
        load('h1', 3, 0, 'house', '주택 1', 220, 1760), load('h2', 3, 1, 'house2', '주택 2', 220, 1200), load('sch', 3, 2, 'school', '학교', 220, 2640),
        tr('t', 3, 3, [T(220, 24, 100), T(220, 24, 200), T(380, 24, 200)], '신호 변압기'),
        load('mot', 3, 4, 'conveyor', '공장 모터', 380, 5700), load('sig', 4, 3, 'signal', '신호등', 24, 120)],
      edges: [],
      notes: [
        { q: '마을(220V) 쪽 전력을 모두 더하면? 신호등도 잊지 마세요.', how: '1,760W + 1,200W + 2,640W + 120W', a: 5720, unit: 'W' },
        { q: '마을 분전반에 흐르는 전류는?', how: '마을 전체 전력(W) ÷ 220V', a: 26, unit: 'A' },
        { q: '공장 모터에 흐르는 전류는?', how: '5,700W ÷ 380V', a: 15, unit: 'A' }
      ],
      answer: { picks: { t2: '22900-220-10000', t3: '22900-380-10000', b2: 'b30', b3: 'b20', t: '220-24-200' },
        edges: [['p', 't2', 'thin'], ['p', 't3', 'thin'], ['t2', 'b2', 'thick'], ['t3', 'b3', 'mid'], ['b2', 'h1', 'thin'], ['b2', 'h2', 'thin'], ['b2', 'sch', 'mid'], ['b2', 't', 'thin'], ['t', 'sig', 'thin'], ['b3', 'mot', 'mid']] },
      fact: '발전소는 지금 쓰는 만큼만 전기를 만들어요. 그래서 전력 회사는 사람들이 얼마나 쓸지 늘 미리 계산해요.'
    }
  ];

  // 자유 실험실 부품
  const LAB_TR = [T(22900, 220, 5000), T(22900, 220, 10000), T(22900, 380, 10000), T(380, 220, 5000), T(380, 24, 200), T(220, 24, 200), T(24, 220, 200)];
  const LAB_PARTS = [
    { key: 's220', label: '220V 전원', node: { type: 'source', art: 'plant', name: '220V 전원', v: 220 } },
    { key: 's380', label: '380V 전원', node: { type: 'source', art: 'plant', name: '380V 전원', v: 380 } },
    { key: 'sHigh', label: '고압 발전소', node: { type: 'source', art: 'plant', name: '고압 발전소', v: 22900 } },
    { key: 'tr', label: '변압기', node: { type: 'transformer', art: 'transformer', name: '변압기', options: LAB_TR } },
    { key: 'panel', label: '분전반', node: { type: 'panel', art: 'panel', name: '분전반', options: BREAKERS } },
    { key: 'lamp', label: '전등', node: { type: 'load', art: 'lamp', name: '전등', v: 220, w: 60 } },
    { key: 'fan', label: '선풍기', node: { type: 'load', art: 'fan', name: '선풍기', v: 220, w: 50 } },
    { key: 'tv', label: 'TV', node: { type: 'load', art: 'tv', name: 'TV', v: 220, w: 110 } },
    { key: 'mw', label: '전자레인지', node: { type: 'load', art: 'microwave', name: '전자레인지', v: 220, w: 1100 } },
    { key: 'ket', label: '전기포트', node: { type: 'load', art: 'kettle', name: '전기포트', v: 220, w: 1760 } },
    { key: 'house', label: '주택', node: { type: 'load', art: 'house', name: '주택', v: 220, w: 3300 } },
    { key: 'motor', label: '380V 모터', node: { type: 'load', art: 'conveyor', name: '380V 모터', v: 380, w: 5700 } },
    { key: 'sig', label: '24V 표시등', node: { type: 'load', art: 'signal', name: '24V 표시등', v: 24, w: 48 } }
  ];

  root.GameData = { LEVELS, LAB_PARTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GameData;
})(typeof window !== 'undefined' ? window : globalThis);
