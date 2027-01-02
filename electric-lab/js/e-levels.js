/* 2탄 단계 자료.
 * parts: 고정 값 / pick: 고를 수 있는 것 { 이름: [보기...] } / want: 정답 / start: 처음 값
 * 단위: rc·rl 은 Ω, c·c2 는 µF. goal 은 e-main.js 의 judge 가 본다. */
(function (root) {
  'use strict';
  const LEVELS = [
    {
      id: 1, name: 'LED 지키기', ui: 'switch',
      story: 'LED는 작은 전등이에요. 전기가 너무 많이 흐르면 망가져요. 저항을 고르고 LED 방향도 맞춰 보세요.',
      parts: { vs: 6, rc: 0 }, pick: { rl: [50, 200, 2000], ledOk: [false, true] }, start: { rl: null, ledOk: false }, want: { rl: 200, ledOk: true },
      goal: { type: 'glow', hold: 1 }, goalText: 'LED를 1초 동안 밝고 안전하게 켜기',
      notes: [{ q: '6V 전지에서 LED가 2V를 써요. 저항이 맡는 전압은?', how: '6V − 2V', a: 4, unit: 'V' },
        { q: '그 전압을 200Ω 저항에 걸면 전류는 몇 mA?', how: '4V ÷ 200Ω = 0.02A, 1A = 1,000mA', a: 20, unit: 'mA' }],
      hints: { rl: '저항이 작으면 전류가 커져요. LED에는 20mA쯤이 알맞아요.', ledOk: 'LED는 한쪽 방향으로만 전기가 흘러요. LED를 눌러 돌려 보세요.', go: '전원을 켜 보세요.' },
      fact: 'LED의 긴 다리가 + 쪽이에요. 저항은 전류를 알맞게 줄여 LED를 지켜 줘요.'
    },
    {
      id: 2, name: '전기를 담는 통', ui: 'two',
      story: '콘덴서(캐패시터)는 전기를 잠깐 담아 두는 통이에요. 가득 충전한 다음, 전지 없이 LED를 켜 보세요!',
      parts: { vs: 6, rc: 300, rl: 1000, c: 2200, ledOk: true }, pick: { capOk: [false, true] }, start: { capOk: false }, want: { capOk: true },
      goal: { type: 'last', full: 5, min: 1, max: 99 }, goalText: '5V 넘게 충전한 뒤, 콘덴서만으로 LED 켜기',
      notes: [{ q: '콘덴서에 6V까지 담을 수 있어요. 지금 3V라면 몇 % 찼을까요?', how: '3V ÷ 6V × 100', a: 50, unit: '%' }],
      hints: { capOk: '이 콘덴서는 +와 − 방향이 있어요. 콘덴서를 눌러 +가 위로 오게 돌려 보세요.', go: '“충전”을 눌러 통을 채운 다음 “사용”을 눌러 보세요.' },
      fact: '전원을 꺼도 작은 불빛이 잠깐 남는 기기가 있지요? 안에 있는 콘덴서에 전기가 남아 있기 때문이에요.'
    },
    {
      id: 3, name: '5초 불빛', ui: 'two',
      story: '계단 불이 5초쯤 켜졌다가 저절로 꺼지면 좋겠어요. 통의 크기(µF)를 골라 시간을 맞춰 보세요.',
      parts: { vs: 6, rc: 300, rl: 1000, capOk: true, ledOk: true }, pick: { c: [470, 2200, 4700] }, start: { c: null }, want: { c: 2200 },
      goal: { type: 'last', full: 5.7, min: 4, max: 6 }, goalText: '가득 충전한 뒤, LED를 4~6초 켜 두기',
      notes: [{ q: '1,000µF와 1kΩ이면 1초씩 느려져요. 2,200µF와 1kΩ이면 몇 초?', how: '2,200 ÷ 1,000 × 1초', a: 2.2, unit: '초' }],
      hints: { c: '통이 클수록 불빛이 오래가요. 너무 짧으면 큰 것, 너무 길면 작은 것으로 바꿔요.', go: '5.7V가 넘게 충전한 다음 “사용”을 누르고 꺼질 때까지 기다려요.' },
      fact: '저항(Ω)과 콘덴서(F)를 곱하면 시간이 나와요. 이것을 시정수라고 하고, 타이머를 만들 때 써요.'
    },
    {
      id: 4, name: '통 두 개 합치기', ui: 'two',
      story: '이번에는 7초쯤 켜져야 해요. 콘덴서 두 개를 나란히 이으면 통이 합쳐져요.',
      parts: { vs: 6, rc: 300, rl: 1000, capOk: true, ledOk: true }, pick: { c: [470, 1000, 2200], c2: [470, 1000, 2200] }, start: { c: null, c2: null }, want: { c: 2200, c2: 1000 }, either: ['c', 'c2'],
      goal: { type: 'last', full: 5.7, min: 6, max: 8 }, goalText: '가득 충전한 뒤, LED를 6~8초 켜 두기',
      notes: [{ q: '2,200µF와 1,000µF를 나란히 이으면 모두 몇 µF?', how: '나란히(병렬) 이으면 더해요', a: 3200, unit: 'µF' }],
      hints: { c: '5초 불빛은 2,200µF였어요. 7초쯤 되려면 모두 3,000µF가 조금 넘어야 해요.', c2: '두 콘덴서를 더해서 3,000µF가 조금 넘게 맞춰 보세요.', go: '가득 충전한 다음 “사용”을 누르고 꺼질 때까지 기다려요.' },
      fact: '콘덴서는 나란히 이으면 용량이 더해져요. 저항은 한 줄로 이을 때 더해지니 서로 반대예요.'
    },
    {
      id: 5, name: '깜빡임 없애기', ui: 'switch',
      story: '손발전기 전기는 나왔다 끊겼다 해요. 콘덴서를 골라 LED가 깜빡이지 않게 해 주세요.',
      parts: { vs: 6, rc: 100, rl: 1000, pulse: true, capOk: true, ledOk: true }, pick: { c: [0, 10, 470] }, start: { c: 0 }, want: { c: 470 }, freeFails: 1,
      goal: { type: 'steady', hold: 3 }, goalText: 'LED를 3초 동안 깜빡임 없이 켜기',
      notes: [{ q: '1초에 2번 깜빡여요. 한 번 깜빡이는 데 걸리는 시간은?', how: '1초 ÷ 2번', a: 0.5, unit: '초' }],
      hints: { c: '전기가 끊긴 사이에 콘덴서가 대신 전기를 내보내요. 더 큰 통이 필요해요.', go: '발전기를 돌리고 3초를 기다려 보세요.' },
      fact: '휴대폰 충전기 안에도 콘덴서가 있어서, 울퉁불퉁한 전기를 평평하게 다려 줘요.'
    },
    {
      id: 6, name: '카메라 플래시', ui: 'two',
      story: '천천히 모은 전기를 한꺼번에 쓰면 번쩍! 충전 저항과 콘덴서를 골라 플래시를 만들어 보세요.',
      parts: { vs: 6, rl: 200, capOk: true, ledOk: true }, pick: { rc: [1000, 10000], c: [470, 1000, 4700] }, start: { rc: null, c: null }, want: { rc: 1000, c: 4700 },
      goal: { type: 'flash', full: 5, within: 10, min: 0.3 }, goalText: '10초 안에 5V를 모아, 0.3초 넘게 밝게(10mA) 번쩍이기',
      notes: [{ q: '10kΩ으로 충전하면 1kΩ보다 몇 배 느릴까요?', how: '10kΩ ÷ 1kΩ', a: 10, unit: '배' }],
      hints: { rc: '충전 저항이 크면 통이 아주 천천히 차요.', c: '번쩍이는 시간이 짧다면 더 큰 통이 필요해요.', go: '빈 통에서 “충전”을 눌러 10초 안에 5V를 넘긴 다음 “사용”을 눌러요.' },
      fact: '진짜 카메라 플래시는 콘덴서에 300V쯤을 모아요. 전원을 꺼도 위험하니 절대 뜯으면 안 돼요!'
    }
  ];
  const LAB = {
    lab: true, ui: 'three', name: '콘덴서 실험실', story: '값을 마음대로 바꾸고, 충전하고 쓰면서 그래프가 어떻게 달라지는지 보세요.',
    parts: { capOk: true, ledOk: true }, pick: { vs: [3, 6, 9], rc: [300, 1000, 10000], c: [0, 100, 470, 1000, 2200, 4700], rl: [50, 200, 1000, 5000], ledOk: [true, false] }, start: { vs: 6, rc: 1000, c: 1000, rl: 1000, ledOk: true }
  };
  root.CapData = { LEVELS, LAB };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CapData;
})(typeof window !== 'undefined' ? window : globalThis);
