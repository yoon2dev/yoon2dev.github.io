// 몬스터 그리기. 모양은 원본 src/shared/EnemyModels.luau 의 파트 목록(크기·자리·색)을 그대로 옮겼다.
// 무섭지 않게 동글동글. 몸은 파트들을 한 덩어리로 합쳐(그리기 1번) 휴대폰에서도 가볍게, 날개만 따로 파닥인다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as C from './config.js';
import { pathAt } from './path.js';

const WHITE = C.rgb(255, 255, 255), BLACK = C.rgb(30, 30, 40), IRON = C.rgb(165, 170, 180);
const GOLD = C.rgb(255, 200, 60), WOOD = C.rgb(140, 95, 55);
const V = (x, y, z) => [x, y, z];
function eyes(l, y, z, gap, s, white) {
  for (const side of [-1, 1]) {
    l.push({ size: V(0.5 * s, 0.5 * s, 0.5 * s), at: V(side * gap, y, z), color: white ?? WHITE, ball: true });
    l.push({ size: V(0.26 * s, 0.26 * s, 0.26 * s), at: V(side * gap, y, z - 0.2 * s), color: BLACK, ball: true });
  }
}
const SPECS = {
  Goblin() {
    const skin = C.rgb(120, 200, 90);
    const l = [
      { size: V(1.4, 1.3, 0.9), at: V(0, 1.6, 0), color: C.rgb(170, 70, 60) },
      { size: V(0.5, 1, 0.5), at: V(-0.35, 0.5, 0), color: C.rgb(110, 75, 50) },
      { size: V(0.5, 1, 0.5), at: V(0.35, 0.5, 0), color: C.rgb(110, 75, 50) },
      { size: V(1.6, 1.4, 1.4), at: V(0, 2.9, 0), color: skin, ball: true },
      { size: V(0.9, 0.25, 0.3), at: V(-1, 3, 0), color: skin, rot: V(0, 0, -20) },
      { size: V(0.9, 0.25, 0.3), at: V(1, 3, 0), color: skin, rot: V(0, 0, 20) },
      { size: V(1.55, 0.8, 1.55), at: V(0, 3.45, 0), color: IRON, ball: true },
      { size: V(0.4, 0.4, 0.4), at: V(0, 2.65, -0.75), color: skin, ball: true },
      { size: V(0.2, 1.4, 1.4), at: V(-0.9, 1.6, -0.2), color: WOOD, cyl: true },
      { size: V(0.25, 0.5, 0.5), at: V(-1, 1.6, -0.2), color: IRON, ball: true },
      { size: V(0.15, 3.4, 0.15), at: V(0.9, 2, -0.2), color: WOOD },
      { size: V(0.3, 0.6, 0.3), at: V(0.9, 3.9, -0.2), color: IRON },
    ];
    eyes(l, 2.95, -0.65, 0.35, 1, C.rgb(255, 240, 150));
    return [l, 3.9];
  },
  Boar() {
    const fur = C.rgb(130, 85, 55);
    const l = [
      { size: V(2.2, 1.8, 3.4), at: V(0, 1.5, 0), color: fur, ball: true },
      { size: V(2.3, 0.8, 2.2), at: V(0, 2.1, 0.2), color: IRON },
      { size: V(1.6, 1.4, 1.6), at: V(0, 1.6, -1.8), color: fur, ball: true },
      { size: V(0.9, 0.7, 0.6), at: V(0, 1.35, -2.55), color: C.rgb(240, 160, 160), ball: true },
      { size: V(0.2, 0.6, 0.2), at: V(-0.45, 1.25, -2.5), color: WHITE, rot: V(-25, 0, 0) },
      { size: V(0.2, 0.6, 0.2), at: V(0.45, 1.25, -2.5), color: WHITE, rot: V(-25, 0, 0) },
      { size: V(0.4, 0.6, 0.2), at: V(-0.55, 2.35, -1.8), color: fur },
      { size: V(0.4, 0.6, 0.2), at: V(0.55, 2.35, -1.8), color: fur },
      { size: V(0.5, 1, 0.5), at: V(-0.7, 0.5, -1), color: fur },
      { size: V(0.5, 1, 0.5), at: V(0.7, 0.5, -1), color: fur },
      { size: V(0.5, 1, 0.5), at: V(-0.7, 0.5, 1), color: fur },
      { size: V(0.5, 1, 0.5), at: V(0.7, 0.5, 1), color: fur },
      { size: V(0.1, 1.6, 0.1), at: V(0, 3.2, 0.9), color: WOOD },
      { size: V(0.06, 0.7, 1), at: V(0, 3.65, 0.4), color: C.rgb(220, 60, 60) },
    ];
    eyes(l, 1.9, -2.5, 0.4, 0.8);
    return [l, 3.6];
  },
  Wolf() {
    const fur = C.rgb(150, 155, 170), light = C.rgb(215, 215, 225);
    const l = [
      { size: V(1.5, 1.4, 3), at: V(0, 1.6, 0), color: fur, ball: true },
      { size: V(1.3, 1.2, 1.4), at: V(0, 2.2, -1.7), color: fur, ball: true },
      { size: V(0.6, 0.5, 0.8), at: V(0, 2, -2.5), color: light, ball: true },
      { size: V(0.25, 0.25, 0.25), at: V(0, 2.1, -2.9), color: BLACK, ball: true },
      { size: V(0.35, 0.6, 0.25), at: V(-0.4, 2.9, -1.6), color: fur },
      { size: V(0.35, 0.6, 0.25), at: V(0.4, 2.9, -1.6), color: fur },
      { size: V(1.4, 0.3, 0.5), at: V(0, 1.75, -1.15), color: C.rgb(220, 60, 60) },
      { size: V(0.4, 0.4, 1.6), at: V(0, 2, 1.9), color: light, rot: V(-30, 0, 0) },
      { size: V(0.4, 1.1, 0.4), at: V(-0.5, 0.55, -0.9), color: fur },
      { size: V(0.4, 1.1, 0.4), at: V(0.5, 0.55, -0.9), color: fur },
      { size: V(0.4, 1.1, 0.4), at: V(-0.5, 0.55, 0.9), color: fur },
      { size: V(0.4, 1.1, 0.4), at: V(0.5, 0.55, 0.9), color: fur },
    ];
    eyes(l, 2.4, -2.3, 0.35, 0.8, C.rgb(255, 230, 120));
    return [l, 3.3];
  },
  Gargoyle() {
    const stone = C.rgb(130, 135, 150);
    const l = [
      { size: V(1.8, 2, 1.6), at: V(0, 0, 0), color: stone, ball: true },
      { size: V(1.4, 1.4, 1.4), at: V(0, 1.3, -0.2), color: stone, ball: true },
      { size: V(0.25, 0.6, 0.25), at: V(-0.45, 2.05, -0.2), color: C.rgb(230, 220, 200), rot: V(0, 0, -15) },
      { size: V(0.25, 0.6, 0.25), at: V(0.45, 2.05, -0.2), color: C.rgb(230, 220, 200), rot: V(0, 0, 15) },
      { size: V(2.4, 0.15, 1.4), at: V(-1.8, 0.5, 0.4), color: C.rgb(100, 105, 125), wing: true },
      { size: V(2.4, 0.15, 1.4), at: V(1.8, 0.5, 0.4), color: C.rgb(100, 105, 125), wing: true },
      { size: V(0.25, 0.25, 1.2), at: V(0, -0.5, 1), color: stone, rot: V(20, 0, 0) },
    ];
    eyes(l, 1.4, -0.85, 0.32, 0.8, C.rgb(140, 230, 255));
    return [l, 2.4];
  },
  Ogre() {
    const skin = C.rgb(170, 190, 110);
    const l = [
      { size: V(0.8, 1.2, 0.8), at: V(-0.55, 0.6, 0), color: C.rgb(110, 80, 55) },
      { size: V(0.8, 1.2, 0.8), at: V(0.55, 0.6, 0), color: C.rgb(110, 80, 55) },
      { size: V(2.4, 2.2, 2), at: V(0, 2, 0), color: skin, ball: true },
      { size: V(2.5, 0.4, 2.1), at: V(0, 1.55, 0), color: C.rgb(120, 80, 45) },
      { size: V(1.4, 1.3, 1.3), at: V(0, 3.45, -0.1), color: skin, ball: true },
      { size: V(1.55, 0.6, 1.55), at: V(0, 3.95, -0.1), color: IRON, ball: true },
      { size: V(0.25, 0.7, 0.25), at: V(-0.75, 4.2, -0.1), color: C.rgb(240, 230, 210), rot: V(0, 0, -30) },
      { size: V(0.25, 0.7, 0.25), at: V(0.75, 4.2, -0.1), color: C.rgb(240, 230, 210), rot: V(0, 0, 30) },
      { size: V(0.7, 1.6, 0.7), at: V(-1.5, 2.2, 0), color: skin },
      { size: V(0.7, 1.6, 0.7), at: V(1.5, 2.2, 0), color: skin },
      { size: V(0.3, 2.4, 2.4), at: V(-1.95, 2, -0.3), color: WOOD, cyl: true },
      { size: V(0.35, 0.8, 0.8), at: V(-2.1, 2, -0.3), color: GOLD, ball: true },
      { size: V(0.15, 0.3, 0.15), at: V(-0.3, 3.05, -0.7), color: WHITE },
      { size: V(0.15, 0.3, 0.15), at: V(0.3, 3.05, -0.7), color: WHITE },
    ];
    eyes(l, 3.55, -0.6, 0.3, 0.8);
    return [l, 4.6];
  },
  TrollKing() {
    const skin = C.rgb(100, 170, 160);
    const l = [
      { size: V(0.9, 1.3, 0.9), at: V(-0.6, 0.65, 0), color: C.rgb(90, 70, 50) },
      { size: V(0.9, 1.3, 0.9), at: V(0.6, 0.65, 0), color: C.rgb(90, 70, 50) },
      { size: V(2.6, 2.6, 1.9), at: V(0, 2.5, 0), color: skin, ball: true },
      { size: V(2.8, 2.6, 0.3), at: V(0, 2.6, 1.05), color: C.rgb(150, 40, 50) },
      { size: V(3, 0.6, 2.1), at: V(0, 3.75, 0.1), color: C.rgb(245, 240, 230), ball: true },
      { size: V(1.6, 1.5, 1.5), at: V(0, 4.4, -0.1), color: skin, ball: true },
      { size: V(0.55, 1.3, 1.3), at: V(0, 5.25, -0.1), color: GOLD, cyl: true, rot: V(0, 0, 90) },
      { size: V(0.3, 0.3, 0.3), at: V(0, 5.3, -0.75), color: C.rgb(255, 80, 120), ball: true },
      { size: V(0.5, 0.5, 0.6), at: V(0, 4.25, -0.9), color: skin, ball: true },
      { size: V(0.8, 2.2, 0.8), at: V(-1.7, 2.4, 0), color: skin },
      { size: V(0.8, 2.2, 0.8), at: V(1.7, 2.4, 0), color: skin },
      { size: V(0.6, 3, 0.6), at: V(1.9, 2.4, -0.9), color: WOOD, rot: V(-30, 0, 0) },
      { size: V(1.2, 1.2, 1.2), at: V(1.9, 3.7, -1.7), color: WOOD, ball: true },
    ];
    eyes(l, 4.6, -0.65, 0.4, 0.7);
    return [l, 5.9];
  },
  Dragon() {
    const body = C.rgb(220, 70, 60), belly = C.rgb(255, 210, 120);
    const l = [
      { size: V(2.2, 2, 3), at: V(0, 0, 0.2), color: body, ball: true },
      { size: V(1.6, 1.4, 1.2), at: V(0, -0.2, -0.8), color: belly, ball: true },
      { size: V(1.8, 1.6, 1.8), at: V(0, 1, -1.7), color: body, ball: true },
      { size: V(1, 0.8, 1), at: V(0, 0.8, -2.6), color: body, ball: true },
      { size: V(0.3, 0.9, 0.3), at: V(-0.5, 2, -1.5), color: GOLD, rot: V(20, 0, 0) },
      { size: V(0.3, 0.9, 0.3), at: V(0.5, 2, -1.5), color: GOLD, rot: V(20, 0, 0) },
      { size: V(3, 0.2, 2), at: V(-2.3, 0.6, 0.3), color: C.rgb(160, 40, 50), wing: true },
      { size: V(3, 0.2, 2), at: V(2.3, 0.6, 0.3), color: C.rgb(160, 40, 50), wing: true },
      { size: V(0.6, 0.6, 2.2), at: V(0, -0.1, 2.3), color: body },
      { size: V(0.2, 0.6, 1.6), at: V(0, 1.1, 0.4), color: GOLD },
    ];
    eyes(l, 1.3, -2.5, 0.45, 0.8);
    return [l, 2.3];
  },
};

// 종류마다 한 번만 만들어 두고 같이 쓴다
const baseBox = new THREE.BoxGeometry(1, 1, 1);
const baseBall = new THREE.SphereGeometry(0.5, 12, 9);
const baseCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(Math.PI / 2); // Roblox 원기둥은 x 축으로 눕는다
function partGeo(spec, s) {
  const src = spec.cyl ? baseCyl : spec.ball ? baseBall : baseBox;
  const g = src.clone();
  g.deleteAttribute('uv');
  const m = new THREE.Matrix4();
  const r = spec.rot || [0, 0, 0];
  m.compose(
    new THREE.Vector3(spec.at[0] * s, spec.at[1] * s, spec.at[2] * s),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180)),
    new THREE.Vector3(spec.size[0] * s, spec.size[1] * s, spec.size[2] * s),
  );
  g.applyMatrix4(m);
  const col = new THREE.Color(spec.color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const enemyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const kinds = {};
function kindModel(def) {
  if (kinds[def.Key]) return kinds[def.Key];
  const [specs, height] = SPECS[def.Key]();
  const s = def.Scale;
  const body = mergeGeometries(specs.filter((p) => !p.wing).map((p) => partGeo(p, s)));
  const wings = specs.filter((p) => p.wing).map((p) => {
    const side = p.at[0] < 0 ? -1 : 1;
    // 날개는 몸 쪽 끝(경첩)을 중심으로 돈다
    const hinge = [(p.at[0] - side * p.size[0] / 2) * s, p.at[1] * s, p.at[2] * s];
    const g = partGeo({ ...p, at: [p.at[0] - hinge[0] / s, 0, 0] }, s);
    return { g, hinge, side };
  });
  kinds[def.Key] = { body, wings, height: height * s };
  return kinds[def.Key];
}

const barBg = new THREE.MeshBasicMaterial({ color: 0x322850, depthTest: false, transparent: true, opacity: 0.8 });
const barFg = new THREE.MeshBasicMaterial({ color: 0x78e65a, depthTest: false });
const barGeo = new THREE.PlaneGeometry(1, 1);
const iceMat = new THREE.MeshLambertMaterial({ color: 0xb4e6ff, transparent: true, opacity: 0.45 });
const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 });
const weakMat = new THREE.MeshBasicMaterial({ color: 0xb478ff, transparent: true, opacity: 0.7 });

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
    const body = new THREE.Mesh(k.body, enemyMat);
    body.castShadow = true;
    root.add(body);
    const wings = k.wings.map((w) => {
      const pivot = new THREE.Group();
      pivot.position.set(w.hinge[0], w.hinge[1], w.hinge[2]);
      const m = new THREE.Mesh(w.g, enemyMat);
      pivot.add(m);
      body.add(pivot);
      return { pivot, side: w.side };
    });
    const bar = new THREE.Group();
    const bw = 2.6 + def.Scale * 0.8;
    const bg = new THREE.Mesh(barGeo, barBg); bg.scale.set(bw + 0.3, 0.55, 1);
    const fg = new THREE.Mesh(barGeo, barFg); fg.scale.set(bw, 0.35, 1); fg.position.z = 0.01;
    bg.renderOrder = fg.renderOrder = 5;
    bar.add(bg, fg);
    bar.position.y = k.height + 0.9 + (def.Flying ? 0 : 0);
    root.add(bar);
    this.scene.add(root);
    const v = { root, body, wings, bar, fg, bw, def, k, phase: Math.random() * 6, fx: {} };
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
      v.body.position.y = moving ? Math.abs(Math.sin(v.phase)) * 0.35 * def.Scale : 0;
      v.body.rotation.z = moving ? Math.sin(v.phase) * 0.08 : 0;
    }
    for (const w of v.wings) w.pivot.rotation.z = w.side * Math.sin(time * 10 + v.phase) * 0.6;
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

// 작은 모형 (시작 화면 장식용)
export function enemyMesh(key) {
  const k = kindModel(C.ENEMIES[key]);
  return new THREE.Mesh(k.body, enemyMat);
}
