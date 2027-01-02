// 몬스터 그리기 (v2 3단계: 귀여운 비율로 새로 그림 — 머리 크게, 눈 크게, 다리 짧게).
// 종류마다 지오메트리를 한 번만 만들어 캐시한다. 몸(파트 합친 것) 1개 + 다리 그룹(LegA/LegB) + 날개만 따로 움직인다.
// 좌표계: 앞(머리 쪽)이 -z. 숫자는 def.Scale 을 곱하기 전 크기.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as C from './config.js';
import { pathAt } from './path.js';

const WHITE = C.rgb(255, 255, 255), BLACK = C.rgb(30, 30, 40), IRON = C.rgb(180, 188, 200);
const GOLD = C.rgb(255, 205, 70), WOOD = C.rgb(160, 110, 65), PINK = C.rgb(255, 150, 170);
const RED = C.rgb(235, 70, 80), CREAM = C.rgb(250, 240, 220);
const V = (x, y, z) => [x, y, z];

// 큰 눈: 흰자 + 색 눈동자 + 검정 동공 + 반짝이
function eyes(l, y, z, gap, s, iris) {
  for (const side of [-1, 1]) {
    const x = side * gap;
    l.push({ size: V(0.66 * s, 0.72 * s, 0.5 * s), at: V(x, y, z), color: WHITE, ball: true });
    l.push({ size: V(0.46 * s, 0.52 * s, 0.3 * s), at: V(x, y - 0.03 * s, z - 0.14 * s), color: iris ?? C.rgb(90, 60, 40), ball: true });
    l.push({ size: V(0.3 * s, 0.34 * s, 0.24 * s), at: V(x, y - 0.03 * s, z - 0.22 * s), color: BLACK, ball: true });
    l.push({ size: V(0.14 * s, 0.14 * s, 0.1 * s), at: V(x + 0.09 * s, y + 0.1 * s, z - 0.33 * s), color: WHITE, ball: true });
  }
}
// 눈썹 (angry: 가운데로 내려가는 화난 눈썹)
function brows(l, y, z, gap, s, color, angry) {
  for (const side of [-1, 1]) {
    l.push({ size: V(0.45 * s, 0.1 * s, 0.12 * s), at: V(side * gap, y, z), color, rot: V(0, 0, side * (angry ? 22 : -8)) });
  }
}
// 볼터치
function cheeks(l, y, z, gap, s) {
  for (const side of [-1, 1]) l.push({ size: V(0.34 * s, 0.2 * s, 0.1 * s), at: V(side * gap, y, z), color: PINK, ball: true });
}
// 다리 하나: hip(피벗, 몸 좌표) + 파트(몸 좌표로 적는다). grp 'A' 또는 'B'
function leg(legs, grp, hip, parts) { legs.push({ grp, hip, parts }); }
// 기본 다리(통통한 다리 + 발)
function stubLeg(legs, grp, x, hipY, z, w, len, col, foot) {
  leg(legs, grp, V(x, hipY, z), [
    { size: V(w, len, w), at: V(x, hipY - len / 2, z), color: col },
    { size: V(w * 1.2, w * 0.6, w * 1.4), at: V(x, hipY - len, z - w * 0.2), color: foot ?? col, ball: true },
  ]);
}

const SPECS = {
  Goblin() {
    const skin = C.rgb(130, 215, 100), tunic = C.rgb(200, 90, 80), pants = C.rgb(120, 85, 60);
    const l = [
      { size: V(1.25, 1.1, 0.95), at: V(0, 1.45, 0), color: tunic, ball: true },
      { size: V(1.3, 0.2, 1.0), at: V(0, 1.15, 0), color: C.rgb(110, 70, 40) },
      { size: V(0.35, 0.3, 0.2), at: V(0, 1.15, -0.5), color: GOLD },
      { size: V(0.4, 0.4, 0.4), at: V(-0.75, 1.5, 0), color: skin, ball: true },
      { size: V(0.4, 0.4, 0.4), at: V(0.75, 1.5, -0.1), color: skin, ball: true },
      // 가방
      { size: V(0.8, 0.8, 0.45), at: V(0, 1.55, 0.6), color: C.rgb(170, 120, 70) },
      { size: V(0.8, 0.25, 0.5), at: V(0, 1.95, 0.6), color: C.rgb(140, 95, 55) },
      // 큰 머리
      { size: V(2.0, 1.8, 1.8), at: V(0, 2.85, 0), color: skin, ball: true },
      { size: V(0.35, 1.1, 0.35), at: V(-1.15, 3.0, 0), color: skin, cone: true, rot: V(0, 0, 70) },
      { size: V(0.35, 1.1, 0.35), at: V(1.15, 3.0, 0), color: skin, cone: true, rot: V(0, 0, -70) },
      { size: V(0.2, 0.55, 0.2), at: V(-1.15, 3.0, -0.08), color: PINK, cone: true, rot: V(0, 0, 70) },
      { size: V(0.2, 0.55, 0.2), at: V(1.15, 3.0, -0.08), color: PINK, cone: true, rot: V(0, 0, -70) },
      { size: V(0.38, 0.32, 0.38), at: V(0, 2.62, -0.92), color: C.rgb(110, 190, 85), ball: true },
      { size: V(0.5, 0.08, 0.1), at: V(0, 2.3, -0.86), color: C.rgb(90, 40, 40) },
      { size: V(0.14, 0.18, 0.08), at: V(-0.09, 2.2, -0.86), color: WHITE },
      { size: V(0.14, 0.18, 0.08), at: V(0.09, 2.2, -0.86), color: WHITE },
      // 쇠 투구 + 뿔 장식
      { size: V(2.05, 1.0, 2.05), at: V(0, 3.45, 0.05), color: IRON, ball: true },
      { size: V(2.1, 0.18, 2.1), at: V(0, 3.2, 0.05), color: C.rgb(140, 148, 160), cyl: true, rot: V(0, 0, 90) },
      { size: V(0.28, 0.6, 0.28), at: V(-0.6, 4.05, 0), color: CREAM, cone: true, rot: V(0, 0, 25) },
      { size: V(0.28, 0.6, 0.28), at: V(0.6, 4.05, 0), color: CREAM, cone: true, rot: V(0, 0, -25) },
      { size: V(0.3, 0.3, 0.3), at: V(0, 4.0, 0), color: RED, ball: true },
      // 작은 창
      { size: V(0.13, 2.8, 0.13), at: V(0.85, 2.0, -0.2), color: WOOD },
      { size: V(0.3, 0.55, 0.3), at: V(0.85, 3.6, -0.2), color: IRON, cone: true },
    ];
    eyes(l, 2.95, -0.78, 0.42, 1.1, C.rgb(230, 180, 60));
    brows(l, 3.42, -0.85, 0.42, 1, C.rgb(60, 110, 50));
    cheeks(l, 2.55, -0.82, 0.68, 1);
    const legs = [];
    stubLeg(legs, 'A', -0.32, 1.0, 0, 0.45, 0.85, pants, C.rgb(90, 60, 45));
    stubLeg(legs, 'B', 0.32, 1.0, 0, 0.45, 0.85, pants, C.rgb(90, 60, 45));
    return { l, legs, h: 4.2 };
  },
  Boar() {
    const fur = C.rgb(170, 115, 80), dark = C.rgb(120, 80, 55);
    const l = [
      { size: V(2.3, 2.0, 2.8), at: V(0, 1.55, 0.1), color: fur, ball: true },
      { size: V(1.9, 1.3, 2.2), at: V(0, 1.35, 0.1), color: C.rgb(200, 150, 110), ball: true },
      // 등 쇠갑옷 (작은 안장)
      { size: V(2.1, 0.7, 1.8), at: V(0, 2.4, 0.2), color: IRON, ball: true },
      { size: V(0.3, 0.3, 0.3), at: V(0, 2.75, 0.2), color: GOLD, ball: true },
      // 머리
      { size: V(1.9, 1.75, 1.7), at: V(0, 1.85, -1.55), color: fur, ball: true },
      { size: V(1.05, 0.8, 0.55), at: V(0, 1.5, -2.35), color: C.rgb(255, 170, 180), ball: true },
      { size: V(0.16, 0.22, 0.1), at: V(-0.2, 1.52, -2.62), color: C.rgb(170, 80, 90), ball: true },
      { size: V(0.16, 0.22, 0.1), at: V(0.2, 1.52, -2.62), color: C.rgb(170, 80, 90), ball: true },
      // 귀여운 엄니
      { size: V(0.16, 0.35, 0.16), at: V(-0.5, 1.3, -2.3), color: WHITE, cone: true, rot: V(0, 0, 15) },
      { size: V(0.16, 0.35, 0.16), at: V(0.5, 1.3, -2.3), color: WHITE, cone: true, rot: V(0, 0, -15) },
      // 귀
      { size: V(0.45, 0.6, 0.2), at: V(-0.65, 2.6, -1.45), color: fur, cone: true, rot: V(0, 0, 30) },
      { size: V(0.45, 0.6, 0.2), at: V(0.65, 2.6, -1.45), color: fur, cone: true, rot: V(0, 0, -30) },
      { size: V(0.25, 0.35, 0.1), at: V(-0.65, 2.58, -1.56), color: PINK, cone: true, rot: V(0, 0, 30) },
      { size: V(0.25, 0.35, 0.1), at: V(0.65, 2.58, -1.56), color: PINK, cone: true, rot: V(0, 0, -30) },
      // 꼬리 (돌돌)
      { size: V(0.3, 0.3, 0.3), at: V(0, 1.9, 1.5), color: dark, ball: true },
      // 작은 깃발
      { size: V(0.1, 1.5, 0.1), at: V(0, 3.4, 0.7), color: WOOD },
      { size: V(0.06, 0.6, 0.85), at: V(0, 3.8, 0.3), color: RED },
      { size: V(0.2, 0.2, 0.2), at: V(0, 4.17, 0.7), color: GOLD, ball: true },
    ];
    eyes(l, 2.05, -2.25, 0.42, 0.8, C.rgb(80, 50, 35));
    brows(l, 2.42, -2.28, 0.42, 0.8, dark);
    cheeks(l, 1.7, -2.3, 0.72, 0.8);
    const legs = [];
    // 앞뒤 엇갈림: A = 왼앞 + 오른뒤, B = 오른앞 + 왼뒤
    stubLeg(legs, 'A', -0.65, 0.95, -0.85, 0.55, 0.8, fur, dark);
    stubLeg(legs, 'A', 0.65, 0.95, 0.95, 0.55, 0.8, fur, dark);
    stubLeg(legs, 'B', 0.65, 0.95, -0.85, 0.55, 0.8, fur, dark);
    stubLeg(legs, 'B', -0.65, 0.95, 0.95, 0.55, 0.8, fur, dark);
    return { l, legs, h: 3.9 };
  },
  Wolf() {
    const fur = C.rgb(165, 170, 190), light = C.rgb(230, 232, 240);
    const l = [
      { size: V(1.5, 1.35, 2.4), at: V(0, 1.55, 0.2), color: fur, ball: true },
      { size: V(1.25, 1.2, 0.9), at: V(0, 1.6, -0.75), color: light, ball: true },
      // 빨간 목줄 + 금 방울
      { size: V(1.35, 0.28, 0.9), at: V(0, 1.95, -1.0), color: RED, cyl: true, rot: V(0, 90, 0) },
      { size: V(0.25, 0.25, 0.25), at: V(0, 1.78, -1.45), color: GOLD, ball: true },
      // 큰 머리
      { size: V(1.75, 1.55, 1.6), at: V(0, 2.5, -1.45), color: fur, ball: true },
      { size: V(0.65, 0.55, 0.5), at: V(-0.75, 2.2, -1.5), color: light, ball: true },
      { size: V(0.65, 0.55, 0.5), at: V(0.75, 2.2, -1.5), color: light, ball: true },
      { size: V(0.85, 0.6, 0.75), at: V(0, 2.15, -2.2), color: light, ball: true },
      { size: V(0.3, 0.24, 0.2), at: V(0, 2.38, -2.56), color: BLACK, ball: true },
      { size: V(0.22, 0.08, 0.3), at: V(0, 1.86, -2.45), color: PINK, rot: V(20, 0, 0) },
      { size: V(0.08, 0.14, 0.08), at: V(-0.18, 1.92, -2.52), color: WHITE, cone: true, rot: V(180, 0, 0) },
      { size: V(0.08, 0.14, 0.08), at: V(0.18, 1.92, -2.52), color: WHITE, cone: true, rot: V(180, 0, 0) },
      // 뾰족 귀
      { size: V(0.5, 0.8, 0.3), at: V(-0.5, 3.35, -1.35), color: fur, cone: true, rot: V(0, 0, 12) },
      { size: V(0.5, 0.8, 0.3), at: V(0.5, 3.35, -1.35), color: fur, cone: true, rot: V(0, 0, -12) },
      { size: V(0.28, 0.5, 0.1), at: V(-0.5, 3.3, -1.5), color: PINK, cone: true, rot: V(0, 0, 12) },
      { size: V(0.28, 0.5, 0.1), at: V(0.5, 3.3, -1.5), color: PINK, cone: true, rot: V(0, 0, -12) },
      // 복슬 꼬리
      { size: V(0.7, 0.7, 1.5), at: V(0, 2.1, 1.55), color: fur, ball: true, rot: V(-35, 0, 0) },
      { size: V(0.5, 0.5, 0.6), at: V(0, 2.55, 2.1), color: light, ball: true },
    ];
    eyes(l, 2.6, -2.1, 0.38, 0.8, C.rgb(255, 210, 80));
    brows(l, 2.98, -2.15, 0.38, 0.75, C.rgb(110, 115, 135));
    cheeks(l, 2.3, -2.15, 0.62, 0.7);
    const legs = [];
    stubLeg(legs, 'A', -0.45, 1.05, -0.65, 0.42, 0.9, fur, light);
    stubLeg(legs, 'A', 0.45, 1.05, 0.85, 0.42, 0.9, fur, light);
    stubLeg(legs, 'B', 0.45, 1.05, -0.65, 0.42, 0.9, fur, light);
    stubLeg(legs, 'B', -0.45, 1.05, 0.85, 0.42, 0.9, fur, light);
    return { l, legs, h: 3.7 };
  },
  Gargoyle() {
    const stone = C.rgb(150, 155, 172), pale = C.rgb(190, 195, 210), wing = C.rgb(115, 120, 145);
    const l = [
      { size: V(1.6, 1.5, 1.4), at: V(0, 0, 0), color: stone, ball: true },
      { size: V(1.1, 1.0, 0.6), at: V(0, -0.05, -0.5), color: pale, ball: true },
      { size: V(1.9, 1.7, 1.7), at: V(0, 1.35, -0.2), color: stone, ball: true },
      { size: V(0.3, 0.6, 0.3), at: V(-0.5, 2.3, -0.2), color: CREAM, cone: true, rot: V(0, 0, 18) },
      { size: V(0.3, 0.6, 0.3), at: V(0.5, 2.3, -0.2), color: CREAM, cone: true, rot: V(0, 0, -18) },
      { size: V(0.35, 0.7, 0.2), at: V(-1.0, 1.55, -0.1), color: stone, cone: true, rot: V(0, 0, 60) },
      { size: V(0.35, 0.7, 0.2), at: V(1.0, 1.55, -0.1), color: stone, cone: true, rot: V(0, 0, -60) },
      { size: V(0.45, 0.08, 0.1), at: V(0, 0.85, -1.02), color: C.rgb(70, 60, 80) },
      { size: V(0.1, 0.14, 0.08), at: V(0.12, 0.78, -1.02), color: WHITE, cone: true, rot: V(180, 0, 0) },
      // 꼬리 + 화살촉 끝
      { size: V(0.22, 0.22, 1.3), at: V(0, -0.45, 1.0), color: stone, rot: V(25, 0, 0) },
      { size: V(0.35, 0.45, 0.15), at: V(0, -0.75, 1.62), color: wing, cone: true, rot: V(115, 0, 0) },
      // 박쥐 날개 (크게)
      { size: V(3.2, 0.14, 1.9), at: V(-2.15, 0.6, 0.45), color: wing, wing: true },
      { size: V(3.2, 0.14, 1.9), at: V(2.15, 0.6, 0.45), color: wing, wing: true },
    ];
    eyes(l, 1.45, -0.92, 0.4, 0.95, C.rgb(120, 215, 255));
    brows(l, 1.92, -0.98, 0.4, 0.85, C.rgb(95, 100, 120));
    cheeks(l, 1.05, -0.95, 0.66, 0.8);
    const legs = [];
    stubLeg(legs, 'A', -0.42, -0.5, 0, 0.42, 0.55, stone, pale);
    stubLeg(legs, 'B', 0.42, -0.5, 0, 0.42, 0.55, stone, pale);
    return { l, legs, h: 2.6 };
  },
  Ogre() {
    const skin = C.rgb(185, 210, 120), belly = C.rgb(215, 230, 160), pants = C.rgb(130, 95, 65);
    const l = [
      { size: V(2.5, 2.2, 2.1), at: V(0, 2.0, 0), color: skin, ball: true },
      { size: V(1.7, 1.5, 1.0), at: V(0, 1.85, -0.6), color: belly, ball: true },
      { size: V(2.55, 0.35, 2.15), at: V(0, 1.3, 0), color: C.rgb(120, 80, 45) },
      { size: V(0.45, 0.4, 0.15), at: V(0, 1.3, -1.08), color: GOLD },
      // 팔
      { size: V(0.75, 1.4, 0.75), at: V(-1.45, 2.1, 0), color: skin, ball: true },
      { size: V(0.75, 1.4, 0.75), at: V(1.45, 2.1, 0), color: skin, ball: true },
      // 큰 머리
      { size: V(2.0, 1.8, 1.8), at: V(0, 3.6, -0.1), color: skin, ball: true },
      { size: V(0.5, 0.4, 0.4), at: V(0, 3.4, -1.0), color: C.rgb(165, 190, 105), ball: true },
      { size: V(0.6, 0.12, 0.1), at: V(0, 3.02, -0.95), color: C.rgb(90, 50, 50) },
      { size: V(0.16, 0.35, 0.16), at: V(-0.32, 3.15, -0.92), color: WHITE, cone: true },
      { size: V(0.16, 0.35, 0.16), at: V(0.32, 3.15, -0.92), color: WHITE, cone: true },
      { size: V(0.35, 0.5, 0.3), at: V(-1.05, 3.6, -0.1), color: skin, ball: true },
      { size: V(0.35, 0.5, 0.3), at: V(1.05, 3.6, -0.1), color: skin, ball: true },
      // 쇠 투구 + 작은 뿔
      { size: V(2.1, 0.95, 2.1), at: V(0, 4.2, -0.05), color: IRON, ball: true },
      { size: V(0.28, 0.6, 0.28), at: V(-0.75, 4.6, -0.05), color: CREAM, cone: true, rot: V(0, 0, 30) },
      { size: V(0.28, 0.6, 0.28), at: V(0.75, 4.6, -0.05), color: CREAM, cone: true, rot: V(0, 0, -30) },
      // 나무 방패
      { size: V(0.3, 2.3, 2.3), at: V(-1.95, 2.0, -0.35), color: WOOD, cyl: true },
      { size: V(0.32, 2.35, 0.2), at: V(-1.95, 2.0, -0.35), color: C.rgb(120, 80, 45) },
      { size: V(0.35, 0.7, 0.7), at: V(-2.12, 2.0, -0.35), color: GOLD, ball: true },
    ];
    eyes(l, 3.75, -0.82, 0.42, 1.0, C.rgb(110, 70, 40));
    brows(l, 4.2, -0.9, 0.42, 0.95, C.rgb(100, 120, 60));
    cheeks(l, 3.35, -0.88, 0.7, 0.9);
    const legs = [];
    stubLeg(legs, 'A', -0.6, 1.1, 0, 0.8, 0.9, pants, C.rgb(95, 70, 50));
    stubLeg(legs, 'B', 0.6, 1.1, 0, 0.8, 0.9, pants, C.rgb(95, 70, 50));
    return { l, legs, h: 4.9 };
  },
  TrollKing() {
    const skin = C.rgb(115, 190, 180), cape = C.rgb(200, 45, 60), fur = C.rgb(250, 248, 240);
    const l = [
      { size: V(2.6, 2.5, 2.0), at: V(0, 2.55, 0), color: skin, ball: true },
      { size: V(1.6, 1.6, 0.9), at: V(0, 2.4, -0.6), color: C.rgb(150, 215, 200), ball: true },
      { size: V(2.8, 2.9, 0.3), at: V(0, 2.5, 1.05), color: cape, rot: V(8, 0, 0) },
      { size: V(2.7, 0.35, 2.05), at: V(0, 1.6, 0), color: C.rgb(110, 75, 45) },
      { size: V(0.5, 0.45, 0.15), at: V(0, 1.6, -1.05), color: GOLD },
      // 흰 털 목도리
      { size: V(3.0, 0.75, 2.2), at: V(0, 3.75, 0.05), color: fur, ball: true },
      { size: V(0.25, 0.25, 0.25), at: V(-0.9, 3.8, -0.95), color: BLACK, ball: true },
      { size: V(0.25, 0.25, 0.25), at: V(0.9, 3.8, -0.95), color: BLACK, ball: true },
      // 팔
      { size: V(0.85, 2.0, 0.85), at: V(-1.65, 2.5, 0), color: skin, ball: true },
      { size: V(0.85, 2.0, 0.85), at: V(1.65, 2.5, -0.2), color: skin, ball: true },
      // 큰 머리
      { size: V(2.2, 2.0, 2.0), at: V(0, 4.65, -0.1), color: skin, ball: true },
      { size: V(0.6, 0.5, 0.5), at: V(0, 4.45, -1.1), color: C.rgb(95, 165, 155), ball: true },
      { size: V(0.6, 0.12, 0.1), at: V(0, 4.0, -1.02), color: C.rgb(70, 40, 50) },
      { size: V(0.35, 0.6, 0.3), at: V(-1.15, 4.75, -0.1), color: skin, cone: true, rot: V(0, 0, 75) },
      { size: V(0.35, 0.6, 0.3), at: V(1.15, 4.75, -0.1), color: skin, cone: true, rot: V(0, 0, -75) },
      // 금 왕관 + 보석
      { size: V(0.6, 1.55, 1.55), at: V(0, 5.65, -0.1), color: GOLD, cyl: true, rot: V(0, 0, 90) },
      { size: V(0.3, 0.55, 0.3), at: V(0, 6.2, -0.75), color: GOLD, cone: true },
      { size: V(0.3, 0.55, 0.3), at: V(-0.6, 6.2, -0.4), color: GOLD, cone: true },
      { size: V(0.3, 0.55, 0.3), at: V(0.6, 6.2, -0.4), color: GOLD, cone: true },
      { size: V(0.3, 0.55, 0.3), at: V(-0.6, 6.2, 0.3), color: GOLD, cone: true },
      { size: V(0.3, 0.55, 0.3), at: V(0.6, 6.2, 0.3), color: GOLD, cone: true },
      { size: V(0.32, 0.32, 0.2), at: V(0, 5.65, -0.88), color: C.rgb(255, 60, 110), ball: true },
      { size: V(0.22, 0.22, 0.15), at: V(-0.5, 5.65, -0.72), color: C.rgb(80, 160, 255), ball: true },
      { size: V(0.22, 0.22, 0.15), at: V(0.5, 5.65, -0.72), color: C.rgb(90, 230, 120), ball: true },
      // 큰 나무 망치
      { size: V(0.35, 3.0, 0.35), at: V(1.9, 2.6, -0.9), color: WOOD, rot: V(-30, 0, 0) },
      { size: V(1.5, 1.0, 1.0), at: V(1.9, 3.9, -1.65), color: C.rgb(140, 95, 55), cyl: true },
      { size: V(1.55, 0.15, 1.05), at: V(1.9, 3.9, -1.65), color: IRON, cyl: true },
    ];
    eyes(l, 4.75, -0.9, 0.45, 0.95, C.rgb(220, 60, 50));
    brows(l, 5.18, -1.0, 0.45, 1.1, C.rgb(60, 100, 95), true);
    cheeks(l, 4.3, -0.98, 0.78, 0.9);
    const legs = [];
    stubLeg(legs, 'A', -0.65, 1.35, 0, 0.9, 1.0, C.rgb(100, 75, 55), C.rgb(80, 60, 45));
    stubLeg(legs, 'B', 0.65, 1.35, 0, 0.9, 1.0, C.rgb(100, 75, 55), C.rgb(80, 60, 45));
    return { l, legs, h: 6.5 };
  },
  Dragon() {
    const body = C.rgb(240, 90, 80), belly = C.rgb(255, 220, 140), wing = C.rgb(255, 140, 110);
    const l = [
      { size: V(2.0, 1.8, 2.3), at: V(0, 0, 0.3), color: body, ball: true },
      { size: V(1.5, 1.4, 1.1), at: V(0, -0.15, -0.35), color: belly, ball: true },
      // 큰 머리
      { size: V(2.2, 2.0, 2.0), at: V(0, 1.2, -1.2), color: body, ball: true },
      { size: V(1.3, 0.95, 1.0), at: V(0, 0.8, -2.1), color: C.rgb(250, 120, 105), ball: true },
      { size: V(0.15, 0.12, 0.1), at: V(-0.25, 0.95, -2.6), color: C.rgb(150, 40, 40), ball: true },
      { size: V(0.15, 0.12, 0.1), at: V(0.25, 0.95, -2.6), color: C.rgb(150, 40, 40), ball: true },
      { size: V(0.6, 0.1, 0.1), at: V(0, 0.52, -2.55), color: C.rgb(150, 40, 40) },
      // 금 뿔 2개
      { size: V(0.32, 0.8, 0.32), at: V(-0.55, 2.35, -1.0), color: GOLD, cone: true, rot: V(-20, 0, 15) },
      { size: V(0.32, 0.8, 0.32), at: V(0.55, 2.35, -1.0), color: GOLD, cone: true, rot: V(-20, 0, -15) },
      { size: V(0.3, 0.55, 0.25), at: V(-1.1, 1.4, -1.0), color: body, cone: true, rot: V(0, 0, 70) },
      { size: V(0.3, 0.55, 0.25), at: V(1.1, 1.4, -1.0), color: body, cone: true, rot: V(0, 0, -70) },
      // 등 가시
      { size: V(0.3, 0.45, 0.3), at: V(0, 0.95, 0.0), color: GOLD, cone: true },
      { size: V(0.28, 0.4, 0.28), at: V(0, 0.9, 0.7), color: GOLD, cone: true },
      // 꼬리
      { size: V(0.7, 0.6, 1.8), at: V(0, -0.2, 1.9), color: body, ball: true, rot: V(-10, 0, 0) },
      { size: V(0.5, 0.5, 0.2), at: V(0, 0.05, 2.85), color: GOLD, cone: true, rot: V(90, 0, 0) },
      // 작은 날개
      { size: V(2.2, 0.14, 1.4), at: V(-1.65, 0.8, 0.35), color: wing, wing: true },
      { size: V(2.2, 0.14, 1.4), at: V(1.65, 0.8, 0.35), color: wing, wing: true },
    ];
    eyes(l, 1.4, -2.0, 0.5, 1.05, C.rgb(255, 180, 40));
    brows(l, 1.92, -2.05, 0.5, 0.9, C.rgb(190, 60, 55));
    cheeks(l, 0.95, -2.05, 0.8, 0.9);
    const legs = [];
    stubLeg(legs, 'A', -0.55, -0.55, 0.2, 0.5, 0.55, body, belly);
    stubLeg(legs, 'B', 0.55, -0.55, 0.2, 0.5, 0.55, body, belly);
    return { l, legs, h: 2.5 };
  },
};

// 종류마다 한 번만 만들어 두고 같이 쓴다
const baseBox = new THREE.BoxGeometry(1, 1, 1);
const baseBall = new THREE.SphereGeometry(0.5, 12, 9);
const baseCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(Math.PI / 2); // Roblox 원기둥은 x 축으로 눕는다
const baseCone = new THREE.ConeGeometry(0.5, 1, 10); // 끝이 +y
// off: 피벗 위치(몸 좌표). 파트를 피벗 기준 좌표로 옮겨 굽는다.
function partGeo(spec, s, off) {
  const src = spec.cone ? baseCone : spec.cyl ? baseCyl : spec.ball ? baseBall : baseBox;
  const g = src.clone();
  g.deleteAttribute('uv');
  const o = off || [0, 0, 0];
  const m = new THREE.Matrix4();
  const r = spec.rot || [0, 0, 0];
  m.compose(
    new THREE.Vector3((spec.at[0] - o[0]) * s, (spec.at[1] - o[1]) * s, (spec.at[2] - o[2]) * s),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180)),
    new THREE.Vector3(spec.size[0] * s, spec.size[1] * s, spec.size[2] * s),
  );
  g.applyMatrix4(m);
  const col = new THREE.Color(spec.color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g; // 기본 도형은 모두 인덱스가 있어 그대로 합칠 수 있다
}
const enemyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const kinds = {};
function kindModel(def) {
  if (kinds[def.Key]) return kinds[def.Key];
  const spec = SPECS[def.Key]();
  const s = def.Scale;
  const body = mergeGeometries(spec.l.filter((p) => !p.wing).map((p) => partGeo(p, s)));
  const wings = spec.l.filter((p) => p.wing).map((p) => {
    const side = p.at[0] < 0 ? -1 : 1;
    // 날개는 몸 쪽 끝(경첩)을 중심으로 돈다
    const hingeRaw = [p.at[0] - side * p.size[0] / 2, p.at[1], p.at[2]];
    const g = partGeo(p, s, hingeRaw);
    return { g, hinge: hingeRaw.map((n) => n * s), side };
  });
  // 다리: 엉덩이(피벗)마다 지오메트리 하나. grp 로 LegA/LegB 를 구분
  const legs = (spec.legs || []).map((lg) => ({
    g: mergeGeometries(lg.parts.map((p) => partGeo(p, s, lg.hip))),
    hip: lg.hip.map((n) => n * s),
    sign: lg.grp === 'B' ? -1 : 1,
  }));
  kinds[def.Key] = { body, wings, legs, height: spec.h * s };
  return kinds[def.Key];
}
// 모형 한 벌 조립 (몸 + 다리 + 날개)
function buildModel(k) {
  const body = new THREE.Mesh(k.body, enemyMat);
  body.castShadow = true;
  const wings = k.wings.map((w) => {
    const pivot = new THREE.Group();
    pivot.position.set(w.hinge[0], w.hinge[1], w.hinge[2]);
    const m = new THREE.Mesh(w.g, enemyMat);
    m.castShadow = true;
    pivot.add(m);
    body.add(pivot);
    return { pivot, side: w.side };
  });
  const legs = (k.legs || []).map((lg) => {
    const pivot = new THREE.Group();
    pivot.name = lg.sign > 0 ? 'LegA' : 'LegB';
    pivot.position.set(lg.hip[0], lg.hip[1], lg.hip[2]);
    const m = new THREE.Mesh(lg.g, enemyMat);
    m.castShadow = true;
    pivot.add(m);
    body.add(pivot);
    return { pivot, sign: lg.sign };
  });
  return { body, wings, legs };
}

const barBg = new THREE.MeshBasicMaterial({ color: 0x322850, depthTest: false, transparent: true, opacity: 0.8 });
const barFg = new THREE.MeshBasicMaterial({ color: 0x78e65a, depthTest: false });
const barGeo = new THREE.PlaneGeometry(1, 1);
const iceMat = new THREE.MeshLambertMaterial({ color: 0xb4e6ff, transparent: true, opacity: 0.45 });
const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 });
const weakMat = new THREE.MeshBasicMaterial({ color: 0xb478ff, transparent: true, opacity: 0.7 });
// 날개 파닥임: [빠르기, 크기]
const FLAP = { Dragon: [16, 0.75], Gargoyle: [11, 0.95] };

export class EnemyView {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map();
  }
  // list: [{id, typeId, hp(0~1), dist, flags}]
  sync(list, dt, time, camera) {
    const seen = new Set();
    for (const e of list) {
      seen.add(e.id);
      let v = this.map.get(e.id);
      if (!v) v = this.create(e);
      this.place(v, e, dt, time, camera);
    }
    for (const [id, v] of this.map) if (!seen.has(id)) { this.scene.remove(v.root); this.map.delete(id); }
  }
  create(e) {
    const def = C.ENEMY_BY_ID[e.typeId];
    const k = kindModel(def);
    const root = new THREE.Group();
    const { body, wings, legs } = buildModel(k);
    root.add(body);
    const bar = new THREE.Group();
    const bw = 2.6 + def.Scale * 0.8;
    const bg = new THREE.Mesh(barGeo, barBg); bg.scale.set(bw + 0.3, 0.55, 1);
    const fg = new THREE.Mesh(barGeo, barFg); fg.scale.set(bw, 0.35, 1); fg.position.z = 0.01;
    bg.renderOrder = fg.renderOrder = 5;
    bar.add(bg, fg);
    bar.position.y = k.height + 0.9;
    root.add(bar);
    this.scene.add(root);
    const v = { root, body, wings, legs, bar, fg, bw, def, k, phase: Math.random() * 6, legSwing: 0, fx: {} };
    this.map.set(e.id, v);
    return v;
  }
  status(v, key, on, make) {
    if (on && !v.fx[key]) { v.fx[key] = make(); v.root.add(v.fx[key]); }
    if (v.fx[key]) v.fx[key].visible = on;
    return v.fx[key];
  }
  place(v, e, dt, time, camera) {
    const [x, z, dx, dz] = pathAt(e.dist);
    const def = v.def;
    const frozen = (e.flags & 16) !== 0;
    const moving = !(e.flags & 2) && !frozen;
    v.phase += dt * (moving ? def.Speed * 0.9 / Math.max(def.Scale, 1) : 0);
    const y = def.Flying ? C.FLY_HEIGHT + Math.sin(time * 2 + v.phase * 0.1) * 0.6 : 0;
    v.root.position.set(x, y, z);
    v.body.rotation.y = Math.atan2(-dx, -dz);
    // 통통 걷기: 위아래로 튀고 좌우로 살짝 뒤뚱
    if (!def.Flying) {
      v.body.position.y = moving ? Math.abs(Math.sin(v.phase)) * 0.3 * def.Scale : 0;
      v.body.rotation.z = moving ? Math.sin(v.phase) * 0.08 : 0;
    }
    // 다리 엇갈려 걷기: LegA = +sin, LegB = -sin. 멈추면 부드럽게 0으로
    if (v.legs && v.legs.length) {
      const target = frozen ? 0 : def.Flying ? 0.3 : moving ? 0.6 : 0;
      v.legSwing += (target - v.legSwing) * Math.min(1, dt * 8);
      const wave = def.Flying ? Math.sin(time * 3 + v.phase) : Math.sin(v.phase);
      for (const lg of v.legs) lg.pivot.rotation.x = lg.sign * wave * v.legSwing + (def.Flying ? 0.35 : 0);
    }
    // 날개 파닥파닥 (얼면 멈춤)
    if (!frozen) {
      const [sp, amp] = FLAP[def.Key] || [12, 0.8];
      for (const w of v.wings) w.pivot.rotation.z = w.side * (Math.sin(time * sp + v.phase) * amp + 0.15);
    }
    // 체력 막대 (다쳤을 때만)
    v.bar.visible = e.hp < 0.999;
    v.fg.scale.x = Math.max(0.001, v.bw * e.hp);
    v.fg.position.x = -(v.bw * (1 - e.hp)) / 2;
    v.fg.material = barFg;
    v.bar.quaternion.copy(camera.quaternion);
    // 상태: 꽁꽁(얼음), 불타기, 약해짐
    const h = v.k.height;
    const ice = this.status(v, 'ice', frozen, () => { const m = new THREE.Mesh(baseBox, iceMat); m.scale.set(2.6 * def.Scale, h * 1.05, 2.6 * def.Scale); m.position.y = h / 2; return m; });
    if (ice && frozen) ice.rotation.y = v.body.rotation.y;
    const fire = this.status(v, 'fire', (e.flags & 8) !== 0, () => { const m = new THREE.Mesh(baseBall, fireMat); m.scale.setScalar(0.9 * def.Scale); m.position.y = h + 0.2; return m; });
    if (fire && fire.visible) { const f = 0.7 + Math.random() * 0.5; fire.scale.set(f * def.Scale, f * 1.4 * def.Scale, f * def.Scale); }
    const weak = this.status(v, 'weak', (e.flags & 4) !== 0, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.4 * def.Scale, 0.15, 6, 20), weakMat); m.rotation.x = Math.PI / 2; m.position.y = 0.3; return m; });
    if (weak && weak.visible) weak.rotation.z += dt * 3;
  }
  clear() { for (const v of this.map.values()) this.scene.remove(v.root); this.map.clear(); }
}

// 작은 모형 (시작 화면 장식용) — 몸 메시에 다리·날개가 자식으로 붙어 있다
export function enemyMesh(key) {
  return buildModel(kindModel(C.ENEMIES[key])).body;
}
