// 게임 설정값. 원본 C:\RobloxGame\KnightTowers\src\shared\GameConfig.luau 의 숫자를 그대로 옮겼다.
// (DOS로 치면 CONFIG.SYS 한 장. 숫자를 바꾸고 싶으면 이 파일만 고친다.)

export const rgb = (r, g, b) => (r << 16) | (g << 8) | b;
const lerpColor = (a, b, t) => {
  const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255;
  const br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
  return rgb(Math.round(ar + (br - ar) * t), Math.round(ag + (bg - ag) * t), Math.round(ab + (bb - ab) * t));
};
export const colorLerp = lerpColor;

// ===== 사람 =====
export const MAX_PLAYERS = 8; // 원본은 10명. 웹 P2P는 방장 컴퓨터가 모두를 중계하므로 8명으로 줄였다
export const START_GOLD = 120;
export const LATE_GOLD_PER_WAVE = 35;
export const WALK_SPEED = 22; // 원본 C.WALK_SPEED
export const JUMP_POWER = 50; // Roblox 기본 점프 힘
export const GRAVITY = 196.2; // Roblox 기본 중력 (스터드/초²)

// ===== 성과 웨이브 =====
export const CASTLE_HEARTS = 20;
export const GOALS = [30, 50, 70, 90, 100];
export const FIRST_BREAK = 25;
export const BREAK_SECONDS = 18;
export const RETRY_BREAK = 12;
export const VICTORY_SECONDS = 25;
export const SPAWN_GAP = 0.9;
export const WAVE_CLEAR_GOLD = 20;
export const ORB_EVERY = 4;
export const START_ORBS = 1;
export const COUNT_PER_PLAYER = 0.15;
export const HP_PER_PLAYER = 0.22;
export const crowd = (n) => 1 + COUNT_PER_PLAYER * (Math.max(n, 1) - 1);
export const spawnGap = (n) => SPAWN_GAP / crowd(n);
export const HP_PER_WAVE = 0.12;
export const HP_PER_LATE_WAVE = 0.06;
export const waveHp = (w) => 1 + HP_PER_WAVE * (w - 1) + HP_PER_LATE_WAVE * Math.max(0, w - GOALS[0]);
export const goalOf = (w) => GOALS.find((g) => w <= g) ?? GOALS[GOALS.length - 1];
export const DIFFICULTIES = [
  { Name: '보통', Desc: '지금까지와 같아요', Hp: 1, Count: 1, Color: rgb(110, 200, 110) },
  { Name: '어려움', Desc: '몬스터가 더 튼튼해요', Hp: 1.7, Count: 1.1, Color: rgb(245, 160, 60) },
  { Name: '영웅', Desc: '아주 강한 몬스터 떼!', Hp: 2.8, Count: 1.25, Color: rgb(225, 80, 110) },
];
export const FLY_HEIGHT = 9;

// ===== 길 =====  (x, z) 첫 점이 몬스터 문, 마지막 점이 성문
export const PATH = [
  [-80, -135], [-80, -80], [80, -80], [80, -25], [-80, -25],
  [-80, 30], [80, 30], [80, 85], [0, 85], [0, 122],
];
export const PATH_WIDTH = 12;
export const GROUND_Y = 0;

export const PADS = [
  [-45, -67], [0, -67], [45, -67],
  [-45, -38], [0, -38], [45, -38],
  [-45, -12], [0, -12], [45, -12],
  [-45, 17], [0, 17], [45, 17],
  [-45, 43], [0, 43], [45, 43],
  [-45, 72], [0, 72], [45, 72],
  [-67, -112], [-93, -112],
  [93, -52], [-93, 2], [93, 57],
  [-13, 105], [13, 105], [40, 98],
];
export const EXTRA_PADS = [
  { Wave: 5, Spots: [[-73, -66], [65, -66], [61, -95], [-67, -12]] },
  { Wave: 10, Spots: [[65, -12], [-67, 11], [65, 15], [-73, 43]] },
  { Wave: 15, Spots: [[65, 43], [65, 66], [20, 70], [95, 85]] },
];
// 모든 타워 자리 (기본 26 + 웨이브로 열리는 12). 번호 순서가 원본과 같다
export const ALL_PADS = [...PADS, ...EXTRA_PADS.flatMap((g) => g.Spots)];
export const padsOpen = (groups) => PADS.length + EXTRA_PADS.slice(0, groups).reduce((n, g) => n + g.Spots.length, 0);
export const PAD_SIZE = 10;
export const BUILD_REACH = 16;
export const SELL_REFUND = 0.7;

// ===== 기사 =====
export const BOW_AIM_HELP = 6;
export const BOW_AIM_FAR = 16;
export const BLOCK_RADIUS = 4.5;
export const BLOCK_MAX = 3;
export const PUSH_EVERY = 1;
export const GATE_SAFE = 25;
export const KNOCK_HITS = 5;
export const KNOCK_SPEED = 60;
export const KNOCK_UP = 35;
export const KNIGHT_COLORS = [
  rgb(230, 70, 70), rgb(60, 120, 230), rgb(250, 200, 40),
  rgb(70, 190, 90), rgb(170, 90, 220), rgb(250, 140, 40),
  rgb(40, 200, 200), rgb(240, 110, 180), rgb(140, 100, 60),
  rgb(240, 240, 250),
];
export const WEAPONS = {
  Sword: { Id: 'Sword', Name: '칼', Kind: 'melee', Damage: 22, Range: 10, Cooldown: 0.45, Color: rgb(255, 250, 200) },
  Bow: { Id: 'Bow', Name: '활', Kind: 'shoot', Damage: 10, Range: 40, Cooldown: 0.45, Air: true, Color: rgb(255, 215, 70) },
};

// ===== 원소 =====
export const ELEMENTS = [
  { Id: 'Fire', Name: '불', Color: rgb(255, 110, 50), Emoji: '🔥' },
  { Id: 'Water', Name: '물', Color: rgb(70, 160, 255), Emoji: '💧' },
  { Id: 'Earth', Name: '땅', Color: rgb(170, 120, 60), Emoji: '🪨' },
  { Id: 'Wind', Name: '바람', Color: rgb(120, 230, 160), Emoji: '🍃' },
  { Id: 'Light', Name: '빛', Color: rgb(255, 240, 120), Emoji: '✨' },
  { Id: 'Shadow', Name: '어둠', Color: rgb(150, 90, 230), Emoji: '🌙' },
];
const elColor = (id) => (ELEMENTS.find((e) => e.Id === id) || { Color: 0xffffff }).Color;
export const elementOf = (id) => ELEMENTS.find((e) => e.Id === id);

// ===== 타워 =====
export const TOWERS = {
  Arrow: { Id: 'Arrow', Name: '화살 탑', Cost: 50, Damage: 16, Range: 32, Rate: 0.6, Air: true, Color: rgb(160, 120, 80), Shot: rgb(255, 255, 255), Order: 1 },
  Cannon: { Id: 'Cannon', Name: '대포 탑', Cost: 70, Damage: 24, Range: 24, Rate: 1.6, Air: false, Splash: 7, Color: rgb(120, 120, 130), Shot: rgb(60, 60, 60), Order: 2 },
  Fire: { Id: 'Fire', Name: '불꽃 탑', Cost: 120, Damage: 34, Range: 26, Rate: 1.4, Air: false, Splash: 8, Element: 'Fire', Color: rgb(255, 110, 50), Shot: rgb(255, 170, 60), Order: 3 },
  Water: { Id: 'Water', Name: '물방울 탑', Cost: 120, Damage: 16, Range: 26, Rate: 1.0, Air: false, Splash: 6, Slow: 0.45, Element: 'Water', Color: rgb(70, 160, 255), Shot: rgb(150, 210, 255), Order: 4 },
  Earth: { Id: 'Earth', Name: '바위 탑', Cost: 120, Damage: 80, Range: 24, Rate: 2.2, Air: false, Element: 'Earth', Color: rgb(170, 120, 60), Shot: rgb(140, 100, 60), Order: 5 },
  Wind: { Id: 'Wind', Name: '바람 활 탑', Cost: 120, Damage: 13, Range: 32, Rate: 0.35, Air: true, AirBonus: 2, Element: 'Wind', Color: rgb(120, 230, 160), Shot: rgb(200, 255, 220), Order: 6 },
  Light: { Id: 'Light', Name: '빛 화살 탑', Cost: 120, Damage: 42, Range: 40, Rate: 1.2, Air: true, Element: 'Light', Color: rgb(255, 240, 120), Shot: rgb(255, 255, 200), Order: 7 },
  Shadow: { Id: 'Shadow', Name: '그림자 탑', Cost: 120, Damage: 20, Range: 28, Rate: 0.8, Air: false, Weaken: 0.3, Element: 'Shadow', Color: rgb(150, 90, 230), Shot: rgb(200, 150, 255), Order: 8 },
};
export const MIX_COST = 250;
const MIXES = [
  ['Steam', '김 구름 탑', 'Fire', 'Water', 40, 27, 1.3, false, { Splash: 9, Slow: 0.3 }],
  ['Lava', '용암 탑', 'Fire', 'Earth', 70, 26, 1.8, false, { Splash: 10 }],
  ['FlameWhirl', '불꽃 회오리 탑', 'Fire', 'Wind', 35, 30, 1.0, true, { Chain: 3 }],
  ['Sunshine', '해님 탑', 'Fire', 'Light', 90, 40, 1.6, true, {}],
  ['VioletFlame', '보랏빛 불꽃 탑', 'Fire', 'Shadow', 45, 27, 1.2, false, { Splash: 7, Weaken: 0.3 }],
  ['MudSwamp', '진흙 늪 탑', 'Water', 'Earth', 25, 26, 1.0, false, { Splash: 8, Slow: 0.6 }],
  ['Blizzard', '눈보라 탑', 'Water', 'Wind', 28, 30, 1.0, true, { Splash: 7, Slow: 0.45 }],
  ['Rainbow', '무지개 탑', 'Water', 'Light', 30, 32, 0.9, true, { Chain: 4 }],
  ['DeepSea', '깊은 바다 탑', 'Water', 'Shadow', 30, 28, 1.0, false, { Slow: 0.35, Weaken: 0.35 }],
  ['Sandstorm', '모래바람 탑', 'Earth', 'Wind', 40, 30, 1.4, true, { Splash: 8 }],
  ['Crystal', '수정 탑', 'Earth', 'Light', 120, 30, 2.0, false, { BigBonus: 3 }],
  ['ShadowRock', '그림자 바위 탑', 'Earth', 'Shadow', 90, 26, 2.0, false, { BigBonus: 2, Weaken: 0.3 }],
  ['Lightning', '번개 탑', 'Wind', 'Light', 40, 34, 1.1, true, { Chain: 5 }],
  ['NightWind', '밤바람 탑', 'Wind', 'Shadow', 30, 34, 0.4, true, { AirBonus: 2.5 }],
  ['Starlight', '별빛 탑', 'Light', 'Shadow', 60, 36, 1.0, true, { Weaken: 0.4 }],
];
MIXES.forEach((m, i) => {
  const color = lerpColor(elColor(m[2]), elColor(m[3]), 0.5);
  TOWERS[m[0]] = {
    Id: m[0], Name: m[1], Cost: MIX_COST, Damage: m[4], Range: m[5], Rate: m[6], Air: m[7],
    Color: color, Shot: lerpColor(color, 0xffffff, 0.4), Order: 10 + i, Mix: [m[2], m[3]], ...m[8],
  };
});
export const TRIPLE_COST = 500;
const TRIPLES = [
  ['HotSpring', '온천 화산 탑', 'Fire', 'Water', 'Earth', 95, 30, 1.4, false, { Splash: 12, Slow: 0.4 }],
  ['Typhoon', '태풍 탑', 'Fire', 'Water', 'Wind', 75, 34, 1.1, true, { Splash: 10, Slow: 0.35 }],
  ['Aurora', '오로라 탑', 'Fire', 'Water', 'Light', 80, 38, 0.9, true, { Chain: 5, Slow: 0.3 }],
  ['Cauldron', '보글보글 솥 탑', 'Fire', 'Water', 'Shadow', 70, 30, 1.0, false, { Splash: 11, Slow: 0.35, Weaken: 0.4 }],
  ['Meteor', '운석 탑', 'Fire', 'Earth', 'Wind', 160, 36, 1.8, true, { Splash: 11 }],
  ['SunTemple', '태양 신전 탑', 'Fire', 'Earth', 'Light', 210, 40, 1.7, true, { BigBonus: 2 }],
  ['Obsidian', '흑요석 탑', 'Fire', 'Earth', 'Shadow', 150, 30, 1.5, false, { Splash: 9, Weaken: 0.35 }],
  ['Phoenix', '불새 탑', 'Fire', 'Wind', 'Light', 100, 40, 0.9, true, { Chain: 5 }],
  ['BlackFlame', '검은 불꽃 탑', 'Fire', 'Wind', 'Shadow', 80, 36, 0.8, true, { Splash: 8, Weaken: 0.35 }],
  ['Eclipse', '일식 탑', 'Fire', 'Light', 'Shadow', 170, 42, 1.4, true, { Weaken: 0.5 }],
  ['Nature', '대자연 탑', 'Water', 'Earth', 'Wind', 70, 34, 1.0, true, { Splash: 11, Slow: 0.55 }],
  ['LifeTree', '생명의 나무 탑', 'Water', 'Earth', 'Light', 95, 36, 1.0, true, { Chain: 5, Slow: 0.45 }],
  ['MoonSwamp', '달빛 늪 탑', 'Water', 'Earth', 'Shadow', 65, 30, 0.9, false, { Splash: 12, Slow: 0.6, Weaken: 0.4 }],
  ['ThunderCloud', '천둥 구름 탑', 'Water', 'Wind', 'Light', 85, 38, 0.9, true, { Chain: 7, Slow: 0.25 }],
  ['IceStorm', '얼음 폭풍 탑', 'Water', 'Wind', 'Shadow', 65, 36, 0.8, true, { Splash: 9, Slow: 0.5, Weaken: 0.3 }],
  ['MilkyWay', '은하수 탑', 'Water', 'Light', 'Shadow', 95, 40, 0.9, true, { Chain: 5, Weaken: 0.4 }],
  ['Diamond', '다이아몬드 탑', 'Earth', 'Wind', 'Light', 200, 38, 1.5, true, { BigBonus: 3 }],
  ['Quake', '땅울림 탑', 'Earth', 'Wind', 'Shadow', 110, 32, 1.3, false, { Splash: 12, Weaken: 0.35 }],
  ['ShootingStar', '별똥별 탑', 'Earth', 'Light', 'Shadow', 150, 38, 1.4, true, { Splash: 9, BigBonus: 1.5 }],
  ['Cosmos', '우주 탑', 'Wind', 'Light', 'Shadow', 60, 42, 0.4, true, { Weaken: 0.4, AirBonus: 1.5 }],
];
TRIPLES.forEach((m, i) => {
  const color = lerpColor(lerpColor(elColor(m[2]), elColor(m[3]), 0.5), elColor(m[4]), 0.34);
  TOWERS[m[0]] = {
    Id: m[0], Name: m[1], Cost: TRIPLE_COST, Damage: m[5], Range: m[6], Rate: m[7], Air: m[8],
    Color: color, Shot: lerpColor(color, 0xffffff, 0.4), Order: 40 + i, Mix: [m[2], m[3], m[4]], ...m[9],
  };
});
for (const def of Object.values(TOWERS)) def.Needs = def.Mix || (def.Element ? [def.Element] : []);

export function evolutions(kind) {
  const now = TOWERS[kind].Needs;
  if (now.length === 0) return [];
  return Object.values(TOWERS)
    .filter((d) => d.Needs.length === now.length + 1 && now.every((e) => d.Needs.includes(e)))
    .sort((a, b) => a.Order - b.Order);
}
export const evolveCost = (from, to, level) => Math.floor((to.Cost - from.Cost) * level * (level + 1) / 2);
export const SAME_ELEMENT_BONUS = 0.25;
export const BURN_SECONDS = 2;
export const BURN_RATIO = 0.12;
export const FREEZE_SECONDS = 0.7;
export const FREEZE_AGAIN = 3.5;
export const TOWER_MAX_LEVEL = 3;
export const LEVEL_DAMAGE = 1.8;
export const LEVEL_RANGE = 3;
export const SLOW_SECONDS = 2;
export const WEAKEN_SECONDS = 3;
export const upgradeCost = (def, nextLevel) => def.Cost * nextLevel;
export const towerDamage = (def, level) => def.Damage * Math.pow(LEVEL_DAMAGE, level - 1);
export const towerRange = (def, level) => def.Range + LEVEL_RANGE * (level - 1);

// ===== 몬스터 =====
export const ENEMIES = {
  Goblin: { Id: 1, Key: 'Goblin', Name: '고블린 병사', Hp: 40, Speed: 10, Gold: 2, Hearts: 1, Flying: false, Big: false, Scale: 1 },
  Boar: { Id: 2, Key: 'Boar', Name: '갑옷 멧돼지', Hp: 75, Speed: 8, Gold: 3, Hearts: 1, Flying: false, Big: false, Scale: 1 },
  Wolf: { Id: 3, Key: 'Wolf', Name: '회색 늑대', Hp: 35, Speed: 16, Gold: 2, Hearts: 1, Flying: false, Big: false, Scale: 1 },
  Gargoyle: { Id: 4, Key: 'Gargoyle', Name: '꼬마 가고일', Hp: 35, Speed: 11, Gold: 3, Hearts: 1, Flying: true, Big: false, Scale: 1 },
  Ogre: { Id: 5, Key: 'Ogre', Name: '오우거 방패병', Hp: 260, Speed: 6, Gold: 8, Hearts: 2, Flying: false, Big: false, Scale: 1.6 },
  TrollKing: { Id: 6, Key: 'TrollKing', Name: '트롤 왕', Hp: 3000, Speed: 4, Gold: 80, Hearts: 10, Flying: false, Big: true, Scale: 4 },
  Dragon: { Id: 7, Key: 'Dragon', Name: '아기 용', Hp: 1600, Speed: 6, Gold: 70, Hearts: 8, Flying: true, Big: true, Scale: 3 },
};
export const ENEMY_BY_ID = {};
for (const d of Object.values(ENEMIES)) ENEMY_BY_ID[d.Id] = d;

export function waveList(n) {
  const base = Math.min(10 + n * 2, 44);
  if (n % 10 === 0) {
    const boss = n % 20 === 0 ? 'Dragon' : 'TrollKing';
    const list = [{ kind: 'Ogre', count: Math.floor(base / 4) }, { kind: boss, count: n >= 60 ? 2 : 1 }];
    if (n >= 30) list.push({ kind: boss === 'Dragon' ? 'TrollKing' : 'Dragon', count: n >= 90 ? 2 : 1 });
    return list;
  }
  if (n % 5 === 0) return [{ kind: 'Gargoyle', count: base }];
  const cycle = ['Goblin', 'Boar', 'Wolf', 'Goblin'];
  const list = [{ kind: cycle[(n - 1) % 4], count: base }];
  if (n >= 6) list.push({ kind: 'Ogre', count: Math.floor(n / 4) });
  if (n >= 12 && n % 3 === 0) list.push({ kind: 'Gargoyle', count: Math.floor(base / 3) });
  return list;
}

// ===== 꾸미기 모자 (원본 C.LOOKS 의 Hat. 웹에서는 코인 없이 고를 수 있다) =====
export const HATS = [
  { Id: '', Name: '없음' },
  { Id: 'Party', Name: '고깔모자' },
  { Id: 'Flower', Name: '꽃 화관' },
  { Id: 'Bunny', Name: '토끼 귀' },
  { Id: 'Chef', Name: '요리사 모자' },
  { Id: 'Crown', Name: '금 왕관' },
  { Id: 'StarHat', Name: '별 고리' },
];

// ===== 성 =====
export const WALL_TOP = 16;
export const CASTLE_GUNS = [
  { Id: 'BallistaL', Kind: 'Ballista', Pos: [-17, 16, 125] },
  { Id: 'Cannon', Kind: 'Cannon', Pos: [0, 16, 125] },
  { Id: 'BallistaR', Kind: 'Ballista', Pos: [17, 16, 125] },
];
export const SPAWN_POINT = [45, 113];

// ===== 네트워크 =====
export const NET_RATE = 15; // 사람 위치를 1초에 몇 번 보내는지 (10~20Hz)
export const SNAPSHOT_RATE = 10; // 몬스터 위치 (원본 C.SNAPSHOT_RATE)
export const PEER_PREFIX = 'wonso-tower-'; // 방장 피어 ID = 이것 + 방 코드

// ===== 직업(캐릭터) 9종 — 원본 C.JOBS. 이번 단계는 외형·선택·해금만 (특기 판정은 다음 단계) =====
// 무기 수치는 원본 C.WEAPONS (지팡이·마법봉 간격은 원본대로 0.5)
export const JOBS = [
  { Id: 'Knight',    Name: '기사',        Cost: 0,   Color: rgb(200, 205, 215), Emoji: '🛡️', Desc: '칼과 활, 든든한 기본 기사', Weapon: { Name: '칼', Damage: 22, Range: 10, Cooldown: 0.45 } },
  { Id: 'Fighter',   Name: '격투가',      Cost: 100, Color: rgb(255, 150, 70),  Emoji: '🥊', Desc: '빠른 주먹 연타', Weapon: { Name: '주먹', Damage: 11, Range: 9.5, Cooldown: 0.24 } },
  { Id: 'Berserker', Name: '버서커',      Cost: 120, Color: rgb(200, 90, 70),   Emoji: '🪓', Desc: '묵직한 큰 도끼', Weapon: { Name: '도끼', Damage: 27, Range: 11, Cooldown: 0.55 } },
  { Id: 'Wizard',    Name: '마법사',      Cost: 150, Color: rgb(80, 120, 230),  Emoji: '🧙', Desc: '뾰족 모자와 지팡이', Weapon: { Name: '지팡이', Damage: 11, Range: 40, Cooldown: 0.5 } },
  { Id: 'Warlock',   Name: '워록',        Cost: 150, Color: rgb(140, 80, 200),  Emoji: '🪄', Desc: '두건과 망토의 어둠 마법', Weapon: { Name: '마법봉', Damage: 8, Range: 40, Cooldown: 0.5 } },
  { Id: 'Engineer',  Name: '기술자',      Cost: 150, Color: rgb(250, 170, 40),  Emoji: '🔧', Desc: '안전모와 렌치', Weapon: { Name: '렌치', Damage: 15, Range: 8, Cooldown: 0.45 } },
  { Id: 'Rider',     Name: '기사 라이더', Cost: 200, Color: rgb(230, 200, 120), Emoji: '🐴', Desc: '긴 창을 든 기사', Weapon: { Name: '창', Damage: 26, Range: 17, Cooldown: 0.55 } },
  { Id: 'Summoner',  Name: '소환사',      Cost: 200, Color: rgb(255, 235, 150), Emoji: '👑', Desc: '금빛 고리와 구슬', Weapon: { Name: '구슬', Damage: 9, Range: 40, Cooldown: 0.45 } },
  { Id: 'Robot',     Name: '변신로봇',    Cost: 300, Color: rgb(90, 200, 230),  Emoji: '🤖', Desc: '철 머리와 안테나', Weapon: { Name: '팔 대포', Damage: 11, Range: 40, Cooldown: 0.45 } },
];
export const JOB_BY_ID = Object.fromEntries(JOBS.map((j) => [j.Id, j]));
export const START_JOB = 'Knight';

// ===== 펫 6마리 — 원본 C.PETS / src\server\Pets.luau (응원 토끼 Radius는 원본대로 28) =====
export const PETS = [
  { Id: 'Fox',        Name: '불씨 여우',   Cost: 80,  Color: rgb(255, 140, 60),  Emoji: '🦊', Desc: '불씨가 펑 터져요',        Interval: 3.5, Damage: 22, Range: 32, Radius: 6 },
  { Id: 'Penguin',    Name: '꽁꽁 펭귄',   Cost: 100, Color: rgb(150, 220, 255), Emoji: '🐧', Desc: '주변을 꽁꽁 얼려요',       Interval: 6,   Damage: 10, Range: 26, Radius: 9 },
  { Id: 'Squirrel',   Name: '번개 다람쥐', Cost: 120, Color: rgb(120, 255, 230), Emoji: '🐿️', Desc: '번개가 4마리에게 번져요', Interval: 4,   Damage: 16, Range: 34, Radius: 12 },
  { Id: 'Hamster',    Name: '금화 햄스터', Cost: 150, Color: rgb(255, 215, 80),  Emoji: '🐹', Desc: '금화 +4를 물어 와요',      Interval: 10,  Damage: 0,  Range: 0,  Radius: 0 },
  { Id: 'Rabbit',     Name: '응원 토끼',   Cost: 180, Color: rgb(255, 170, 220), Emoji: '🐰', Desc: '주변 타워가 빨라져요',     Interval: 14,  Damage: 0,  Range: 28, Radius: 28 },
  { Id: 'BabyDragon', Name: '꼬마 붉은 용', Cost: 300, Color: rgb(255, 90, 60),  Emoji: '🐲', Desc: '날며 불을 뿜어요',         Interval: 5,   Damage: 34, Range: 30, Radius: 7 },
];
export const PET_BY_ID = Object.fromEntries(PETS.map((p) => [p.Id, p]));

// 웨이브를 깨면 받는 코인 (원본: 8 + 웨이브, 웨이브 몫은 30까지만 — C.COINS_WAVE_CAP)
export const COINS_WAVE_CAP = 30;
export const waveCoins = (wave) => 8 + Math.min(wave, COINS_WAVE_CAP);
