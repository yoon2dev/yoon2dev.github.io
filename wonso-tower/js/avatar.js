// 기사 캐릭터. 원본 src/server/Knights.luau 의 dressWith(판금 기사)를 R15 블록 몸에 입힌 모양 그대로 옮겼다:
// 통 투구 + 눈 틈 + 금 띠 + 사람 색 깃털, 은 가슴판 + 사람 색 문장 조끼 + 금 문장, 어깨 받이, 망토,
// 가죽 띠, 팔다리 쇠 덮개, 왼팔 방패(사람 색 바탕 + 금 별), 오른손 장검 / 활.
// 몸 색은 사슬 갑옷 색(STEEL). 앞쪽이 -z (원본 Roblox 와 같은 방향).
import * as THREE from 'three';
import { GEO, mat } from './level.js';
import * as C from './config.js';

const SILVER = C.rgb(200, 205, 215);
const STEEL = C.rgb(150, 155, 168);
const GOLD = C.rgb(255, 200, 60);
const LEATHER = C.rgb(110, 70, 40);
const DARK = C.rgb(25, 25, 35);

function add(parent, geo, size, pos, color, opts = {}) {
  const m = new THREE.Mesh(GEO[geo], opts.material || mat(color, opts));
  m.scale.set(size[0], size[1], size[2]);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  m.castShadow = opts.shadow !== false;
  parent.add(m);
  return m;
}

// 관절: 그룹 하나를 관절 자리에 두고 그 안에 팔·다리를 매단다 (DOS 의 하위 폴더처럼)
function joint(parent, pos) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  return g;
}

const SKIN = C.rgb(255, 214, 170);
const WHITE = 0xffffff;
const BLACK = C.rgb(20, 20, 28);

// 모든 직업 공통: 큰 귀여운 눈 (흰자 + 검은 동공 + 반짝 점 + 볼터치). z 는 얼굴 앞면
function cuteEyes(neck, y, z, opts = {}) {
  const eyes = new THREE.Group();
  for (const s of [-1, 1]) {
    if (opts.glow) {
      add(eyes, 'ball', [0.34, 0.34, 0.08], [s * 0.3, y, z - 0.02], opts.glow, { neon: true, shadow: false });
      add(eyes, 'ball', [0.1, 0.1, 0.04], [s * 0.3 + 0.07, y + 0.07, z - 0.07], WHITE, { neon: true, shadow: false });
    } else {
      add(eyes, 'ball', [0.36, 0.42, 0.08], [s * 0.3, y, z - 0.02], WHITE, { shadow: false });
      add(eyes, 'ball', [0.24, 0.3, 0.06], [s * 0.3, y - 0.03, z - 0.06], BLACK, { shadow: false });
      add(eyes, 'ball', [0.09, 0.09, 0.03], [s * 0.3 + 0.05, y + 0.06, z - 0.1], WHITE, { neon: true, shadow: false });
    }
  }
  neck.add(eyes);
  if (!opts.noBlush) for (const s of [-1, 1]) add(neck, 'ball', [0.22, 0.12, 0.04], [s * 0.45, y - 0.3, z - 0.01], C.rgb(255, 150, 160), { shadow: false });
  return eyes;
}

// 활 (모든 직업 공통, 나무 색만 다르게)
function makeBow(hand, wood = C.rgb(140, 95, 55), tip = GOLD) {
  const bow = new THREE.Group();
  for (const s of [-1, 1]) add(bow, 'box', [0.18, 1.9, 0.18], [0, s * 0.95, -0.25], wood, { rot: [s * 0.35, 0, 0] });
  add(bow, 'box', [0.05, 3.5, 0.05], [0, 0, 0.1], 0xfff8e0, { shadow: false });
  add(bow, 'box', [0.3, 0.3, 0.3], [0, 0, -0.35], tip);
  bow.visible = false;
  hand.add(bow);
  return bow;
}
// 근접 무기 그룹: 손에서 +y 로 만들고 앞(-z)으로 눕힌다
function weaponGroup(hand, lay = true) {
  const g = new THREE.Group();
  if (lay) { g.rotation.x = -Math.PI / 2; g.position.set(0, 0, -0.2); }
  hand.add(g);
  return g;
}

// 공통 블록 몸 뼈대 (기사와 같은 크기·관절). pal: leg, shin, shoe, body, arm, hand, head
function skeleton(body, parts, pal) {
  for (const side of [-1, 1]) {
    const hip = joint(body, [side * 0.5, 2, 0]);
    add(hip, 'box', [0.95, 1.05, 0.95], [0, -0.5, 0], pal.leg);
    add(hip, 'box', [1.0, 0.95, 1.0], [0, -1.45, 0], pal.shin ?? pal.leg);
    add(hip, 'box', [1.1, 0.35, 1.3], [0, -1.85, -0.1], pal.shoe);
    parts[side < 0 ? 'legL' : 'legR'] = hip;
  }
  const torso = joint(body, [0, 2, 0]);
  parts.torso = torso;
  add(torso, 'box', [2, 0.45, 1], [0, 0.22, 0], pal.low ?? pal.body);
  add(torso, 'box', [2, 1.6, 1], [0, 1.25, 0], pal.body);
  for (const side of [-1, 1]) {
    const sh = joint(torso, [side * 1.5, 1.85, 0]);
    add(sh, 'box', [0.95, 1.0, 0.95], [0, -0.5, 0], pal.arm);
    add(sh, 'box', [1.0, 0.95, 1.0], [0, -1.35, 0], pal.hand ?? pal.arm);
    parts[side < 0 ? 'armL' : 'armR'] = sh;
  }
  parts.hand = joint(parts.armR, [0, -1.75, 0]);
  const neck = joint(torso, [0, 2.05, 0]);
  parts.head = neck;
  add(neck, 'box', [1.3, 1.3, 1.3], [0, 0.72, 0], pal.head ?? SKIN);
  return torso;
}

// 기사 (원본 판금 기사 그대로 + 귀여운 눈)
function gearKnight(body, parts, color) {
  for (const side of [-1, 1]) {
    const hip = joint(body, [side * 0.5, 2, 0]);
    add(hip, 'box', [0.95, 1.05, 0.95], [0, -0.5, 0], STEEL);
    add(hip, 'box', [1.05, 1.0, 1.05], [0, -1.45, 0], SILVER); // 정강이 쇠 덮개
    add(hip, 'box', [1.1, 0.35, 1.3], [0, -1.85, -0.1], SILVER); // 쇠 신발
    parts[side < 0 ? 'legL' : 'legR'] = hip;
  }
  const torso = joint(body, [0, 2, 0]);
  parts.torso = torso;
  add(torso, 'box', [2, 0.45, 1], [0, 0.22, 0], STEEL); // 아랫몸
  add(torso, 'box', [2.25, 0.3, 1.3], [0, 0.32, 0], LEATHER); // 가죽 띠
  add(torso, 'box', [0.4, 0.3, 0.08], [0, 0.32, -0.69], GOLD); // 띠 고리
  add(torso, 'box', [2, 1.6, 1], [0, 1.25, 0], STEEL); // 윗몸
  add(torso, 'box', [2.2, 1.52, 1.3], [0, 1.3, 0], SILVER); // 가슴판
  const tabard = add(torso, 'box', [1.5, 1.68, 0.1], [0, 1.2, -0.7], color, { shadow: false }); // 문장 조끼
  add(torso, 'cylY', [0.6, 0.12, 0.6], [0, 1.35, -0.77], GOLD, { rot: [Math.PI / 2, 0, 0], shadow: false }); // 금 문장
  for (const side of [-1, 1]) {
    add(torso, 'ball', [1.15, 0.6, 1.35], [side * 1.3, 1.9, 0], SILVER); // 어깨 받이
    add(torso, 'box', [1.2, 0.15, 1.4], [side * 1.3, 1.65, 0], GOLD, { shadow: false });
  }
  const capePivot = joint(torso, [0, 2.0, 0.72]); // 망토는 어깨에서 늘어진다
  const cape = add(capePivot, 'box', [1.9, 3.1, 0.12], [0, -1.55, 0], color);
  parts.cape = capePivot;
  for (const side of [-1, 1]) {
    const sh = joint(torso, [side * 1.5, 1.85, 0]);
    add(sh, 'box', [0.95, 1.0, 0.95], [0, -0.5, 0], STEEL);
    add(sh, 'box', [1.05, 0.95, 1.05], [0, -1.35, 0], SILVER); // 팔뚝 덮개 + 장갑
    parts[side < 0 ? 'armL' : 'armR'] = sh;
  }
  const shield = joint(parts.armL, [-0.62, -1.3, 0]);
  add(shield, 'box', [0.18, 2.1, 1.7], [0, 0, 0], SILVER);
  const shieldFace = add(shield, 'box', [0.2, 1.85, 1.45], [-0.03, 0, 0], color);
  add(shield, 'ball', [0.22, 0.6, 0.6], [-0.08, 0.05, 0], GOLD);
  parts.shield = shield;
  const hand = joint(parts.armR, [0, -1.75, 0]);
  parts.hand = hand;
  const sword = weaponGroup(hand);
  add(sword, 'box', [0.22, 0.7, 0.22], [0, 0, 0], LEATHER); // 손잡이
  add(sword, 'box', [1.2, 0.18, 0.3], [0, 0.35, 0], GOLD); // 날밑
  add(sword, 'box', [0.14, 3.2, 0.42], [0, 2.0, 0], C.rgb(235, 240, 250)); // 칼날
  add(sword, 'box', [0.1, 0.35, 0.3], [0, 3.7, 0], C.rgb(235, 240, 250)); // 칼끝
  parts.sword = sword;
  parts.bow = makeBow(hand);
  const neck = joint(torso, [0, 2.05, 0]);
  parts.head = neck;
  const hs = 1.2;
  add(neck, 'box', [hs + 0.3, hs + 0.35, hs + 0.3], [0, 0.6 + 0.12, 0], SILVER); // 통 투구
  add(neck, 'box', [hs * 0.95, 0.42, 0.06], [0, 0.78, -(hs / 2 + 0.17)], DARK, { shadow: false }); // 눈 틈 (귀여운 눈이 보이게 넓힘)
  add(neck, 'box', [0.14, 0.4, 0.06], [0, 0.35, -(hs / 2 + 0.175)], GOLD, { shadow: false });
  add(neck, 'box', [hs + 0.36, 0.18, hs + 0.36], [0, 0.6 + hs / 2 + 0.2, 0], GOLD);
  parts.eyes = cuteEyes(neck, 0.78, -(hs / 2 + 0.2), { glow: 0xbfe8ff, noBlush: true });
  const plume = add(neck, 'ball', [0.3, 1.1, 1.4], [0, 0.6 + hs / 2 + 0.75, 0.15], color); // 깃털
  parts.hatAnchor = joint(neck, [0, 0.6 + hs / 2 + 0.3, 0]);
  return { colorMeshes: [tabard, cape, shieldFace, plume], plume };
}

// 그 밖의 직업 8종: 공통 뼈대 + 장비
function gearJob(job, body, parts, color) {
  const pal = {
    Fighter: { leg: color, shoe: C.rgb(60, 40, 30), body: C.rgb(255, 150, 70), low: BLACK, arm: SKIN },
    Berserker: { leg: C.rgb(90, 60, 40), shoe: C.rgb(60, 40, 30), body: C.rgb(200, 90, 70), low: LEATHER, arm: SKIN, hand: C.rgb(90, 60, 40) },
    Wizard: { leg: C.rgb(60, 90, 200), shoe: C.rgb(70, 50, 40), body: C.rgb(80, 120, 230), arm: C.rgb(80, 120, 230), hand: SKIN },
    Warlock: { leg: C.rgb(50, 35, 70), shoe: C.rgb(30, 25, 40), body: C.rgb(70, 45, 100), arm: C.rgb(140, 80, 200), hand: C.rgb(230, 205, 240) },
    Engineer: { leg: C.rgb(70, 110, 170), shoe: C.rgb(80, 55, 35), body: C.rgb(250, 170, 40), low: C.rgb(70, 110, 170), arm: C.rgb(250, 170, 40), hand: C.rgb(90, 90, 100) },
    Rider: { leg: C.rgb(200, 205, 215), shin: C.rgb(230, 200, 120), shoe: LEATHER, body: C.rgb(200, 205, 215), arm: C.rgb(200, 205, 215), hand: C.rgb(230, 200, 120) },
    Summoner: { leg: C.rgb(255, 250, 235), shoe: C.rgb(230, 190, 90), body: C.rgb(255, 235, 150), arm: C.rgb(255, 245, 210), hand: SKIN },
    Robot: { leg: C.rgb(150, 160, 175), shin: C.rgb(90, 200, 230), shoe: C.rgb(70, 75, 90), body: C.rgb(170, 180, 195), low: C.rgb(70, 75, 90), arm: C.rgb(150, 160, 175), hand: C.rgb(90, 200, 230), head: C.rgb(185, 195, 210) },
  }[job];
  const torso = skeleton(body, parts, pal);
  const neck = parts.head, hand = parts.hand;
  const F = -0.66; // 얼굴 앞면 z
  const cm = [];
  let plume = null;
  let cape = null;
  let anchorY = 1.5;
  let bowWood;
  const sword = weaponGroup(hand, job !== 'Fighter' && job !== 'Robot');
  const capeOf = (c, len = 3.0) => { cape = joint(torso, [0, 2.0, 0.55]); return add(cape, 'box', [1.9, len, 0.12], [0, -len / 2, 0], c); };

  if (job === 'Fighter') {
    add(neck, 'box', [1.36, 0.45, 1.36], [0, 1.25, 0.02], C.rgb(110, 65, 35)); // 갈색 머리카락
    for (const x of [-0.35, 0.05, 0.4]) add(neck, 'cone', [0.35, 0.45, 0.35], [x, 1.55, 0.1], C.rgb(110, 65, 35), { rot: [0.3, 0, x * 0.6] });
    add(neck, 'box', [1.4, 0.2, 1.4], [0, 1.12, 0], C.rgb(230, 40, 40)); // 빨간 머리띠
    for (const s of [-1, 1]) add(neck, 'box', [0.15, 0.6, 0.08], [s * 0.15, 0.85, 0.75], C.rgb(230, 40, 40), { rot: [0.3, 0, s * 0.3] });
    add(torso, 'box', [2.15, 0.28, 1.15], [0, 0.45, 0], BLACK); // 검은 띠
    for (const s of [-1, 1]) add(torso, 'box', [0.2, 0.5, 0.08], [s * 0.2, 0.2, -0.6], BLACK);
    cm.push(add(torso, 'box', [1.2, 0.2, 0.06], [0, 1.9, -0.52], color, { shadow: false })); // 민소매 깃
    add(parts.armL, 'ball', [1.2, 1.1, 1.2], [0, -1.8, 0], C.rgb(230, 50, 50)); // 왼손 미트
    add(sword, 'ball', [1.25, 1.15, 1.25], [0, -0.05, 0], C.rgb(230, 50, 50)); // 오른손 미트
    add(sword, 'box', [1.1, 0.3, 1.1], [0, 0.45, 0], WHITE);
    anchorY = 1.75;
  } else if (job === 'Berserker') {
    add(neck, 'box', [1.45, 0.6, 1.45], [0, 1.3, 0], C.rgb(120, 125, 135)); // 투구
    add(neck, 'box', [0.2, 0.7, 0.1], [0, 1.0, -0.74], C.rgb(120, 125, 135)); // 코 가리개
    for (const s of [-1, 1]) {
      add(neck, 'cone', [0.35, 1.0, 0.35], [s * 0.95, 1.6, 0], C.rgb(245, 235, 210), { rot: [0, 0, -s * 0.9] }); // 뿔
      add(neck, 'box', [0.42, 0.12, 0.06], [s * 0.3, 1.02, F - 0.03], BLACK, { rot: [0, 0, s * 0.45], shadow: false }); // 사나운 눈썹
      add(torso, 'ball', [1.3, 0.8, 1.4], [s * 1.25, 1.95, 0], C.rgb(130, 85, 50)); // 털 어깨
    }
    add(torso, 'box', [2.1, 0.25, 1.1], [0, 1.2, 0], LEATHER, { rot: [0, 0, 0.6] }); // 가죽 어깨끈
    cm.push(capeOf(color, 2.4));
    const h = C.rgb(110, 70, 40), blade = C.rgb(210, 215, 225);
    add(sword, 'box', [0.25, 3.4, 0.25], [0, 1.5, 0], h); // 도끼 자루
    add(sword, 'box', [0.15, 1.3, 1.3], [0, 2.9, 0.55], blade); // 도끼 날
    add(sword, 'box', [0.15, 0.9, 0.9], [0, 2.9, -0.4], blade);
    anchorY = 1.65;
    bowWood = C.rgb(90, 60, 40);
  } else if (job === 'Wizard') {
    add(neck, 'ball', [1.2, 1.1, 0.5], [0, 0.15, -0.6], WHITE); // 흰 수염
    add(neck, 'cone', [0.7, 0.9, 0.35], [0, -0.35, -0.65], WHITE, { rot: [Math.PI, 0, 0] });
    for (const s of [-1, 1]) add(neck, 'box', [0.4, 0.14, 0.06], [s * 0.3, 1.08, F - 0.02], WHITE, { shadow: false }); // 흰 눈썹
    const hatG = joint(neck, [0, 1.35, 0]);
    add(hatG, 'cylY', [2.3, 0.12, 2.3], [0, 0.05, 0], C.rgb(50, 80, 190)); // 챙
    add(hatG, 'cone', [1.4, 2.0, 1.4], [0, 1.05, 0.1], C.rgb(60, 95, 210), { rot: [-0.15, 0, 0] });
    add(hatG, 'box', [1.45, 0.2, 1.45], [0, 0.25, 0], GOLD);
    add(hatG, 'box', [0.35, 0.35, 0.1], [0, 0.9, -0.55], C.rgb(255, 235, 120), { neon: true, rot: [0, 0, 0.78] }); // 별 장식
    add(hatG, 'box', [0.2, 0.2, 0.1], [0.3, 1.4, -0.4], C.rgb(255, 235, 120), { neon: true, rot: [0, 0, 0.4] });
    plume = hatG;
    add(torso, 'box', [2.3, 1.6, 1.2], [0, -0.6, 0], C.rgb(80, 120, 230)); // 로브 치마
    cm.push(add(torso, 'box', [0.3, 2.9, 0.06], [0, 0.6, -0.62], color, { shadow: false })); // 로브 띠
    add(sword, 'box', [0.2, 4.2, 0.2], [0, 1.6, 0], C.rgb(120, 80, 45)); // 지팡이
    add(sword, 'ball', [0.6, 0.6, 0.6], [0, 3.9, 0], C.rgb(120, 220, 255), { neon: true }); // 보석
    add(sword, 'box', [0.45, 0.45, 0.12], [0, 4.5, 0], C.rgb(255, 235, 120), { neon: true, rot: [0, 0, 0.78] }); // 별
    anchorY = 1.45;
  } else if (job === 'Warlock') {
    add(neck, 'box', [1.55, 1.5, 1.5], [0, 0.82, 0.12], C.rgb(110, 60, 160)); // 보라 두건
    add(neck, 'box', [1.3, 1.2, 0.2], [0, 0.72, 0.55], C.rgb(110, 60, 160));
    add(neck, 'cone', [0.9, 0.8, 0.9], [0, 1.75, 0.3], C.rgb(110, 60, 160), { rot: [0.5, 0, 0] }); // 두건 끝
    add(neck, 'box', [1.55, 0.15, 0.1], [0, 1.5, -0.62], C.rgb(200, 160, 255), { neon: true, shadow: false }); // 두건 테두리
    add(neck, 'box', [1.3, 1.3, 0.02], [0, 0.72, -0.64], C.rgb(235, 215, 245), { shadow: false }); // 얼굴 (두건 안)
    add(torso, 'box', [2.3, 1.6, 1.2], [0, -0.6, 0], C.rgb(55, 35, 80)); // 어두운 로브
    cm.push(add(torso, 'box', [0.4, 0.4, 0.06], [0, 1.6, -0.52], color, { shadow: false })); // 목걸이 보석
    cm.push(capeOf(C.rgb(90, 50, 130), 3.2));
    add(sword, 'box', [0.16, 2.2, 0.16], [0, 1.0, 0], C.rgb(40, 30, 55)); // 마법봉
    add(sword, 'ball', [0.65, 0.65, 0.65], [0, 2.3, 0], C.rgb(190, 110, 255), { neon: true }); // 보라 구슬
    for (const s of [-1, 1]) add(sword, 'box', [0.1, 0.5, 0.1], [s * 0.3, 2.1, 0], C.rgb(200, 160, 255), { rot: [0, 0, s * 0.5] });
    anchorY = 1.75;
    bowWood = C.rgb(60, 40, 80);
  } else if (job === 'Engineer') {
    add(neck, 'ball', [1.55, 0.9, 1.55], [0, 1.38, 0], C.rgb(255, 210, 40)); // 노란 안전모
    add(neck, 'cylY', [1.75, 0.1, 1.75], [0, 1.3, -0.05], C.rgb(255, 210, 40));
    add(neck, 'box', [0.2, 0.5, 1.5], [0, 1.6, 0], C.rgb(255, 225, 90));
    add(neck, 'box', [1.4, 0.15, 1.4], [0, 1.08, 0], BLACK); // 고글 끈
    for (const s of [-1, 1]) add(neck, 'cylY', [0.42, 0.1, 0.42], [s * 0.32, 1.1, F - 0.03], C.rgb(90, 180, 255), { neon: true, rot: [Math.PI / 2, 0, 0] }); // 고글
    for (const s of [-1, 1]) add(torso, 'box', [0.3, 1.7, 0.06], [s * 0.55, 1.2, -0.52], C.rgb(70, 110, 170)); // 작업복 멜빵
    add(torso, 'box', [1.3, 0.8, 0.06], [0, 0.55, -0.52], C.rgb(70, 110, 170));
    cm.push(add(torso, 'box', [0.5, 0.35, 0.06], [0, 0.6, -0.56], color, { shadow: false })); // 주머니
    add(torso, 'box', [2.15, 0.3, 1.15], [0, 0.4, 0], LEATHER); // 공구 띠
    const steel = C.rgb(200, 205, 215);
    add(sword, 'box', [0.28, 2.6, 0.18], [0, 1.2, 0], steel); // 렌치 자루
    add(sword, 'box', [0.9, 0.3, 0.2], [0, 2.5, 0], steel);
    for (const s of [-1, 1]) add(sword, 'box', [0.22, 0.55, 0.2], [s * 0.34, 2.8, 0], steel);
    anchorY = 1.85;
  } else if (job === 'Rider') {
    const gold = C.rgb(230, 200, 120);
    add(neck, 'box', [1.45, 1.5, 1.45], [0, 0.78, 0], C.rgb(200, 205, 215)); // 투구
    add(neck, 'box', [1.3, 0.45, 0.06], [0, 0.78, -0.74], DARK, { shadow: false }); // 얼굴 틈
    add(neck, 'box', [1.5, 0.2, 1.5], [0, 1.45, 0], gold); // 금빛 띠
    add(neck, 'box', [0.2, 0.8, 1.6], [0, 1.75, 0], gold); // 금빛 볏
    add(neck, 'ball', [0.3, 0.3, 0.3], [0, 1.2, -0.76], gold);
    for (const s of [-1, 1]) {
      add(torso, 'ball', [1.2, 0.65, 1.4], [s * 1.3, 1.9, 0], gold); // 금빛 어깨 갑옷
      add(torso, 'box', [1.25, 0.15, 1.45], [s * 1.3, 1.65, 0], C.rgb(255, 225, 140), { shadow: false });
    }
    add(torso, 'box', [2.2, 1.5, 1.25], [0, 1.3, 0], C.rgb(215, 220, 230)); // 가슴판
    cm.push(add(torso, 'box', [1.4, 1.5, 0.08], [0, 1.2, -0.66], color, { shadow: false }));
    cm.push(capeOf(color, 2.8));
    add(sword, 'box', [0.22, 5.2, 0.22], [0, 2.0, 0], C.rgb(120, 80, 45)); // 긴 창
    add(sword, 'cylY', [0.7, 0.3, 0.7], [0, 0.3, 0], gold); // 손 보호대
    add(sword, 'cone', [0.42, 1.1, 0.42], [0, 5.1, 0], C.rgb(235, 240, 250)); // 창끝
    plume = add(sword, 'box', [0.06, 0.7, 1.1], [0, 4.2, 0.6], color, { shadow: false }); // 깃발
    cm.push(plume);
    plume = null;
    parts.eyes = cuteEyes(neck, 0.78, -0.74, { glow: C.rgb(255, 240, 180), noBlush: true });
    anchorY = 1.6;
  } else if (job === 'Summoner') {
    add(neck, 'box', [1.38, 0.5, 1.38], [0, 1.25, 0.05], C.rgb(250, 230, 190)); // 밝은 머리
    const halo = joint(neck, [0, 2.15, 0]); // 금빛 고리 (작은 구슬을 둥글게)
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(halo, 'ball', [0.22, 0.22, 0.22], [Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75], C.rgb(255, 215, 80), { neon: true, shadow: false }); }
    add(torso, 'box', [2.3, 1.6, 1.2], [0, -0.6, 0], C.rgb(255, 250, 235)); // 밝은 로브
    add(torso, 'box', [2.1, 0.25, 1.1], [0, 0.4, 0], C.rgb(255, 215, 80));
    cm.push(add(torso, 'box', [1.0, 0.5, 0.06], [0, 1.55, -0.52], color, { shadow: false })); // 가슴 장식
    add(sword, 'box', [0.16, 1.0, 0.16], [0, 0.3, 0], C.rgb(230, 190, 90));
    add(sword, 'ball', [0.9, 0.9, 0.9], [0, 1.2, 0], C.rgb(255, 250, 200), { neon: true }); // 빛나는 구슬
    for (const s of [-1, 1]) add(sword, 'ball', [0.25, 0.25, 0.25], [s * 0.6, 1.2, 0], C.rgb(255, 215, 80), { neon: true });
    anchorY = 1.55;
    bowWood = C.rgb(230, 190, 90);
  } else if (job === 'Robot') {
    add(neck, 'box', [1.5, 0.5, 0.05], [0, 0.78, F - 0.02], BLACK, { shadow: false }); // 얼굴 화면
    add(neck, 'box', [1.45, 0.15, 1.45], [0, 1.3, 0], C.rgb(90, 200, 230)); // 머리 띠
    for (const s of [-1, 1]) add(neck, 'box', [0.15, 0.5, 0.5], [s * 0.72, 0.75, 0], C.rgb(120, 125, 140)); // 귀 볼트
    add(neck, 'box', [0.1, 0.8, 0.1], [0, 1.75, 0], C.rgb(120, 125, 140)); // 안테나
    add(neck, 'ball', [0.3, 0.3, 0.3], [0, 2.2, 0], C.rgb(255, 80, 80), { neon: true });
    add(torso, 'box', [2.2, 1.5, 1.2], [0, 1.3, 0], C.rgb(160, 170, 185)); // 금속 몸통
    add(torso, 'box', [1.0, 0.7, 0.06], [0, 1.35, -0.62], C.rgb(90, 200, 230), { neon: true, shadow: false }); // 가슴 발광판
    for (const s of [-1, 1]) cm.push(add(torso, 'box', [0.5, 0.3, 0.06], [s * 0.7, 0.55, -0.52], color, { shadow: false }));
    for (const s of [-1, 1]) add(torso, 'box', [1.1, 0.5, 1.2], [s * 1.35, 1.95, 0], C.rgb(120, 125, 140)); // 어깨 장갑
    parts.eyes = cuteEyes(neck, 0.78, F - 0.04, { glow: C.rgb(90, 240, 255), noBlush: true });
    add(sword, 'cylY', [0.8, 1.2, 0.8], [0, -0.1, -0.1], C.rgb(110, 115, 130), { rot: [Math.PI / 2, 0, 0] }); // 팔 대포
    add(sword, 'cylY', [0.5, 0.5, 0.5], [0, -0.1, -0.85], BLACK, { rot: [Math.PI / 2, 0, 0] }); // 총구
    add(sword, 'cylY', [0.3, 0.06, 0.3], [0, -0.1, -1.12], C.rgb(90, 240, 255), { neon: true, rot: [Math.PI / 2, 0, 0] });
    anchorY = 2.0;
    bowWood = C.rgb(120, 125, 140);
  }
  if (!parts.eyes) parts.eyes = cuteEyes(neck, 0.78, F);
  parts.cape = cape || new THREE.Group();
  parts.sword = sword;
  parts.bow = makeBow(hand, bowWood);
  parts.hatAnchor = joint(neck, [0, anchorY, 0]);
  return { colorMeshes: cm, plume };
}

export function buildKnight({ color = C.KNIGHT_COLORS[0], hat = '', name = '', job = C.START_JOB } = {}) {
  const root = new THREE.Group(); // 발바닥이 y=0
  const body = new THREE.Group(); // 통통 걷기·점프 때 살짝 움직이는 몸
  root.add(body);
  const parts = {};
  const J = C.JOB_BY_ID[job] ? job : C.START_JOB;
  const g = J === 'Knight' ? gearKnight(body, parts, color) : gearJob(J, body, parts, color);
  root.userData = { parts, colorMeshes: g.colorMeshes, plume: g.plume, hat: '', color, job: J };
  setKnightLook(root, { color, hat });
  if (name) setNameTag(root, name, color);
  return root;
}

// 색·모자 바꾸기 (꾸미기 창, 다른 사람이 바꿨을 때)
export function setKnightLook(knight, { color, hat }) {
  const u = knight.userData;
  if (color != null && color !== u.appliedColor) {
    u.appliedColor = color;
    const m = mat(color);
    for (const cm of u.colorMeshes) cm.material = m;
  }
  if (hat != null && hat !== u.hat) {
    u.hat = hat;
    const a = u.parts.hatAnchor;
    while (a.children.length) a.remove(a.children[0]);
    buildHat(a, hat, 1.5);
    if (u.plume) u.plume.visible = !hat || hat === 'StarHat';
  }
}

// 꾸미기 모자 (원본 src/shared/LookModels.luau 의 모양)
function buildHat(parent, id, w) {
  const A = (geo, size, pos, color, opts) => add(parent, geo, size.map((v) => v * w), pos.map((v) => v * w), color, opts);
  const around = (n, radius, f) => { for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI * 2; f(Math.sin(a) * -radius, Math.cos(a) * -radius, i, a); } };
  if (id === 'Party') {
    for (let i = 0; i < 5; i++) { const s = 0.8 - i * 0.15; A('cylY', [s, 0.26, s], [0, 0.1 + i * 0.25, 0], i % 2 === 0 ? C.rgb(255, 110, 165) : C.rgb(255, 235, 120)); }
    A('ball', [0.32, 0.32, 0.32], [0, 1.35, 0], 0xffffff);
  } else if (id === 'Flower') {
    A('cylY', [1.12, 0.12, 1.12], [0, -0.1, 0], C.rgb(95, 180, 90));
    const cs = [C.rgb(255, 140, 180), C.rgb(255, 220, 110), C.rgb(190, 160, 255), 0xffffff];
    around(8, 0.55, (x, z, i) => { A('ball', [0.32, 0.32, 0.32], [x, 0, z], cs[i % 4]); A('ball', [0.15, 0.15, 0.15], [x * 1.2, 0.05, z * 1.2], C.rgb(255, 190, 60)); });
  } else if (id === 'Bunny') {
    for (const x of [-0.28, 0.28]) {
      A('ball', [0.3, 1.2, 0.2], [x, 0.6, 0], C.rgb(250, 246, 252), { rot: [0, 0, -x * 0.6] });
      A('ball', [0.16, 0.85, 0.1], [x, 0.58, -0.08], C.rgb(255, 170, 200), { rot: [0, 0, -x * 0.6] });
    }
  } else if (id === 'Chef') {
    A('cylY', [0.95, 0.5, 0.95], [0, 0.15, 0], 0xffffff);
    A('cylY', [0.99, 0.12, 0.99], [0, 0, 0], C.rgb(255, 150, 110));
    around(5, 0.3, (x, z) => A('ball', [0.68, 0.68, 0.68], [x, 0.6, z], C.rgb(248, 248, 255)));
  } else if (id === 'Crown') {
    A('cylY', [1, 0.3, 1], [0, 0.1, 0], C.rgb(255, 205, 60));
    around(6, 0.43, (x, z, i) => { A('box', [0.2, 0.5, 0.1], [x, 0.4, z], C.rgb(255, 215, 80)); A('ball', [0.18, 0.18, 0.18], [x, 0.7, z], i % 2 === 0 ? C.rgb(255, 90, 110) : C.rgb(90, 190, 255)); });
  } else if (id === 'StarHat') {
    around(10, 0.7, (x, z, i) => { const s = i % 2 === 0 ? 0.26 : 0.16; A('box', [s, s, s], [x, 0.55, z], C.rgb(255, 235, 130), { neon: true, rot: [0.8, 0.8, 0] }); });
  }
}

// 머리 위 이름표 (캔버스 글씨 → 스프라이트)
export function setNameTag(knight, name, color) {
  const u = knight.userData;
  if (u.tag) { knight.remove(u.tag); u.tag.material.map.dispose(); u.tag.material.dispose(); }
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  g.font = 'bold 34px "Jua", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = Math.min(250, g.measureText(name).width + 30);
  g.fillStyle = 'rgba(50,40,80,0.55)';
  roundRect(g, 128 - w / 2, 6, w, 52, 24);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = 'rgba(50,40,80,0.9)';
  g.strokeText(name, 128, 33);
  g.fillStyle = '#fff';
  g.fillText(name, 128, 33);
  g.fillStyle = '#' + (color ?? 0xffffff).toString(16).padStart(6, '0');
  g.beginPath(); g.arc(128 - w / 2 + 16, 32, 7, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(6, 1.5, 1);
  sp.position.y = 7.8;
  sp.renderOrder = 10;
  knight.add(sp);
  u.tag = sp;
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// 무기 바꾸기
export function setWeapon(knight, weapon) {
  const p = knight.userData.parts;
  p.sword.visible = weapon !== 'Bow';
  p.bow.visible = weapon === 'Bow';
}

// 걷기·점프·공격 동작. state: { speed(0~1), air(bool), swing(0~1 남은 비율), t(시간) }
export function animateKnight(knight, s, dt) {
  const u = knight.userData;
  const p = u.parts;
  u.phase = (u.phase || 0) + dt * (4 + 8 * s.speed);
  const walk = s.air ? 0 : s.speed;
  const swingA = Math.sin(u.phase) * 0.9 * walk;
  const target = (o, key, v, k = 12) => { o.rotation[key] += (v - o.rotation[key]) * Math.min(1, dt * k); };
  target(p.legL, 'x', s.air ? -0.5 : swingA);
  target(p.legR, 'x', s.air ? 0.3 : -swingA);
  target(p.armL, 'x', s.air ? -0.6 : -swingA * 0.8);
  target(p.armL, 'z', s.air ? -0.4 : -0.08);
  // 오른팔: 공격이면 크게 휘두르기(칼) / 앞으로 겨누기(활)
  if (s.swing > 0) {
    const k = 1 - s.swing;
    if (s.weapon === 'Bow') { p.armR.rotation.x = -1.5; p.armR.rotation.z = 0; p.armL.rotation.x = -1.4; }
    else { p.armR.rotation.x = -2.6 + k * 3.2; p.armR.rotation.z = 0.3 - k * 0.6; }
  } else {
    target(p.armR, 'x', s.weapon === 'Bow' ? -0.3 : (s.air ? -0.6 : swingA * 0.8));
    target(p.armR, 'z', s.air ? 0.4 : 0.08);
  }
  // 통통 걷기 (원본 client/Cheer.luau 의 통통 걸음), 망토 펄럭임
  knightBob(u, p, walk, s, dt);
}
function knightBob(u, p, walk, s, dt) {
  knightBody(u).position.y = walk > 0.05 ? Math.abs(Math.sin(u.phase)) * 0.35 * walk : 0;
  p.torso.rotation.z = Math.sin(u.phase) * 0.05 * walk;
  p.cape.rotation.x = 0.15 + walk * 0.45 + (s.air ? 0.5 : 0) + Math.sin(u.phase * 1.3) * 0.08;
  // 깜빡이는 눈 (원본 Cheer 의 '몇 초마다 눈 깜빡임')
  u.blink = (u.blink ?? 2 + Math.random() * 3) - dt;
  p.eyes.scale.y = u.blink < 0.12 ? 0.15 : 1;
  if (u.blink < 0) u.blink = 2 + Math.random() * 3;
  // 춤 (완주 때): 빙글
  if (s.dance) { p.armL.rotation.x = p.armR.rotation.x = -2.8 + Math.sin(s.t * 8) * 0.3; }
}
const knightBody = (u) => u.parts.torso.parent;
