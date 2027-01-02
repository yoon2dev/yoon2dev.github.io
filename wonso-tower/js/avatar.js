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

export function buildKnight({ color = C.KNIGHT_COLORS[0], hat = '', name = '' } = {}) {
  const root = new THREE.Group(); // 발바닥이 y=0
  const body = new THREE.Group(); // 통통 걷기·점프 때 살짝 움직이는 몸
  root.add(body);
  const parts = {};

  // --- 다리 (R15: 다리 길이 2) ---
  for (const side of [-1, 1]) {
    const hip = joint(body, [side * 0.5, 2, 0]);
    add(hip, 'box', [0.95, 1.05, 0.95], [0, -0.5, 0], STEEL);
    add(hip, 'box', [1.05, 1.0, 1.05], [0, -1.45, 0], SILVER); // 정강이 쇠 덮개
    add(hip, 'box', [1.1, 0.35, 1.3], [0, -1.85, -0.1], SILVER); // 쇠 신발
    parts[side < 0 ? 'legL' : 'legR'] = hip;
  }
  // --- 몸통 ---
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

  // --- 팔 ---
  for (const side of [-1, 1]) {
    const sh = joint(torso, [side * 1.5, 1.85, 0]);
    add(sh, 'box', [0.95, 1.0, 0.95], [0, -0.5, 0], STEEL);
    add(sh, 'box', [1.05, 0.95, 1.05], [0, -1.35, 0], SILVER); // 팔뚝 덮개 + 장갑
    parts[side < 0 ? 'armL' : 'armR'] = sh;
  }
  // 왼팔 방패 (은 테두리, 사람 색, 금 별)
  const shield = joint(parts.armL, [-0.62, -1.3, 0]);
  add(shield, 'box', [0.18, 2.1, 1.7], [0, 0, 0], SILVER);
  const shieldFace = add(shield, 'box', [0.2, 1.85, 1.45], [-0.03, 0, 0], color);
  add(shield, 'ball', [0.22, 0.6, 0.6], [-0.08, 0.05, 0], GOLD);
  parts.shield = shield;
  // 오른손 무기 자리
  const hand = joint(parts.armR, [0, -1.75, 0]);
  parts.hand = hand;
  const sword = new THREE.Group();
  add(sword, 'box', [0.22, 0.7, 0.22], [0, 0, 0], LEATHER); // 손잡이
  add(sword, 'box', [1.2, 0.18, 0.3], [0, 0.35, 0], GOLD); // 날밑
  add(sword, 'box', [0.14, 3.2, 0.42], [0, 2.0, 0], C.rgb(235, 240, 250), {}); // 칼날
  add(sword, 'box', [0.1, 0.35, 0.3], [0, 3.7, 0], C.rgb(235, 240, 250)); // 칼끝
  sword.rotation.x = -Math.PI / 2; // 앞(-z)으로
  sword.position.set(0, 0, -0.2);
  hand.add(sword);
  const bow = new THREE.Group();
  for (const s of [-1, 1]) add(bow, 'box', [0.18, 1.9, 0.18], [0, s * 0.95, -0.25], C.rgb(140, 95, 55), { rot: [s * 0.35, 0, 0] });
  add(bow, 'box', [0.05, 3.5, 0.05], [0, 0, 0.1], 0xfff8e0, { shadow: false });
  add(bow, 'box', [0.3, 0.3, 0.3], [0, 0, -0.35], GOLD);
  bow.visible = false;
  hand.add(bow);
  parts.sword = sword;
  parts.bow = bow;

  // --- 머리와 투구 ---
  const neck = joint(torso, [0, 2.05, 0]);
  parts.head = neck;
  const hs = 1.2;
  add(neck, 'box', [hs + 0.3, hs + 0.35, hs + 0.3], [0, 0.6 + 0.12, 0], SILVER); // 통 투구
  add(neck, 'box', [hs * 0.8, 0.14, 0.06], [0, 0.78, -(hs / 2 + 0.17)], DARK, { shadow: false }); // 눈 틈
  add(neck, 'box', [0.14, hs * 0.75, 0.06], [0, 0.65, -(hs / 2 + 0.175)], GOLD, { shadow: false });
  add(neck, 'box', [hs + 0.36, 0.18, hs + 0.36], [0, 0.6 + hs / 2 + 0.2, 0], GOLD);
  // 눈 (눈 틈 안에서 반짝이는 두 점: 웹에서 더한 귀여운 표정. 깜빡인다)
  const eyes = new THREE.Group();
  for (const s of [-1, 1]) add(eyes, 'ball', [0.16, 0.16, 0.05], [s * 0.26, 0.78, -(hs / 2 + 0.2)], 0xbfe8ff, { neon: true, shadow: false });
  neck.add(eyes);
  parts.eyes = eyes;
  const plume = add(neck, 'ball', [0.3, 1.1, 1.4], [0, 0.6 + hs / 2 + 0.75, 0.15], color); // 깃털
  parts.hatAnchor = joint(neck, [0, 0.6 + hs / 2 + 0.3, 0]);

  root.userData = { parts, colorMeshes: [tabard, cape, shieldFace, plume], plume, hat: '', color };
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
    u.plume.visible = !hat || hat === 'StarHat';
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
