// 맵 만들기: 풀밭 섬, 몬스터 길, 몬스터 문, 성, 타워 자리, 나무·바위, 먼 풍경.
// 원본 src/server/MapBuilder.luau 의 크기·자리·색을 그대로 옮겼다 (1 스터드 = 1 단위).
import * as THREE from 'three';
import * as C from './config.js';
import { distToPath } from './path.js';

const G = C.GROUND_Y;
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + '|' + (opts.neon ? 1 : 0) + '|' + (opts.opacity ?? '');
  if (!matCache.has(key)) {
    const m = opts.neon
      ? new THREE.MeshBasicMaterial({ color, transparent: opts.opacity != null, opacity: opts.opacity ?? 1 })
      : new THREE.MeshLambertMaterial({ color, transparent: opts.opacity != null, opacity: opts.opacity ?? 1 });
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(0.5, 16, 12),
  cylY: new THREE.CylinderGeometry(0.5, 0.5, 1, 20), // 세운 원기둥 (지름 1, 높이 1)
  cone: new THREE.ConeGeometry(0.5, 1, 14),
};
export { GEO };

// 작은 도우미: 크기·자리·색으로 메시 하나
export function mesh(parent, geo, size, pos, color, opts = {}) {
  const m = new THREE.Mesh(GEO[geo] || geo, opts.material || mat(color, opts));
  m.scale.set(size[0], size[1], size[2]);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  m.castShadow = !!opts.shadow;
  m.receiveShadow = !!opts.receive;
  parent.add(m);
  return m;
}

// 같은 씨앗이면 늘 같은 숫자 (방장과 손님이 똑같은 숲을 본다)
function seeded(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { n: (lo = 0, hi = 1) => lo + (hi - lo) * next(), i: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)) };
}

export function buildLevel(scene) {
  const world = {
    solids: [], // 부딪히는 상자 {x0,x1,y0,y1,z0,z1}
    ramps: [], // 경사로 {x0,x1,z0,z1,h}  (z1 쪽이 높다)
    pads: [], // 타워 자리 메시
    rings: [],
    clouds: [],
    swirl: null,
  };
  const solid = (cx, cy, cz, sx, sy, sz) => world.solids.push({ x0: cx - sx / 2, x1: cx + sx / 2, y0: cy - sy / 2, y1: cy + sy / 2, z0: cz - sz / 2, z1: cz + sz / 2 });
  const block = (parent, size, pos, color, opts = {}) => {
    const m = mesh(parent, 'box', size, pos, color, { shadow: true, receive: true, ...opts });
    if (opts.solid !== false) solid(pos[0], pos[1], pos[2], size[0], size[1], size[2]);
    return m;
  };
  const root = new THREE.Group();
  scene.add(root);

  // ===== 바다와 풀밭 섬 =====
  const sea = mesh(root, new THREE.PlaneGeometry(2400, 2400), [1, 1, 1], [0, -3, 0], 0x7fd3f0, { rot: [-Math.PI / 2, 0, 0] });
  sea.material = new THREE.MeshLambertMaterial({ color: 0x86d8f2 });
  mesh(root, 'box', [360, 4, 360], [0, G - 2, 0], 0x6ec85a, { receive: true });
  mesh(root, 'box', [364, 3, 364], [0, G - 3.2, 0], 0xe8d49a, {}); // 모래 테두리

  // ===== 몬스터 길 (구간마다 납작한 판 + 모서리마다 네모) =====
  const road = C.rgb(235, 205, 140);
  const P = C.PATH;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const m = mesh(root, 'box', [C.PATH_WIDTH, 0.2, len], [(ax + bx) / 2, G + 0.1, (az + bz) / 2], road, { receive: true });
    m.rotation.y = Math.atan2(bx - ax, bz - az);
  }
  for (const [x, z] of P) mesh(root, 'box', [C.PATH_WIDTH, 0.22, C.PATH_WIDTH], [x, G + 0.11, z], road, { receive: true });
  // 길 가장자리 작은 돌 (원본에 없음: 길이 잘 보이게 웹에서 더함)
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let d = 4; d < len - 4; d += 8) {
      for (const s of [-1, 1]) {
        mesh(root, 'box', [1, 0.35, 1], [ax + ux * d - uz * s * 6.6, G + 0.17, az + uz * d + ux * s * 6.6], 0xd8c39a, {});
      }
    }
  }

  // ===== 몬스터 문 (무섭지 않게 보라·분홍 소용돌이) =====
  {
    const [gx, gz0] = P[0];
    const gz = gz0 - 4;
    const rock = C.rgb(110, 100, 120);
    block(root, [6, 18, 6], [gx - 10, G + 9, gz], rock);
    block(root, [6, 18, 6], [gx + 10, G + 9, gz], rock);
    block(root, [26, 5, 7], [gx, G + 19, gz], rock);
    const swirl = mesh(root, 'cylY', [15, 1, 15], [gx, G + 8.5, gz], C.rgb(200, 120, 255), { neon: true, opacity: 0.75, rot: [Math.PI / 2, 0, 0] });
    world.swirl = swirl;
    const inner = mesh(root, 'cylY', [9, 1.2, 9], [gx, G + 8.5, gz], C.rgb(255, 170, 230), { neon: true, opacity: 0.8, rot: [Math.PI / 2, 0, 0] });
    world.swirlInner = inner;
  }

  // ===== 성 =====
  buildCastle(root, block, world, 0, P[P.length - 1][1] + 4);

  // ===== 타워 자리 (둥근 돌판 + 빛나는 테두리) =====
  C.ALL_PADS.forEach(([x, z], i) => {
    const pad = mesh(root, 'cylY', [C.PAD_SIZE, 1, C.PAD_SIZE], [x, G + 0.5, z], C.rgb(200, 200, 215), { receive: true, shadow: true });
    const ring = mesh(root, 'cylY', [C.PAD_SIZE + 1, 0.4, C.PAD_SIZE + 1], [x, G + 0.25, z], C.rgb(255, 220, 90), { neon: true });
    pad.visible = ring.visible = i < C.PADS.length;
    world.pads.push(pad);
    world.rings.push(ring);
  });

  // ===== 기사가 나타나는 곳 =====
  mesh(root, 'box', [10, 1, 10], [C.SPAWN_POINT[0], G + 0.5, C.SPAWN_POINT[1]], C.rgb(255, 220, 90), { receive: true });
  solid(C.SPAWN_POINT[0], G + 0.5, C.SPAWN_POINT[1], 10, 1, 10);

  // ===== 나무와 바위 (원본 규칙: 길·타워 자리·성 앞을 피해서, 안쪽은 듬성듬성) =====
  const rng = seeded(7);
  const placed = [];
  const trees = [];
  const rocks = [];
  for (let k = 0; k < 1500 && placed.length < 130; k++) {
    const x = rng.n(-170, 170), z = rng.n(-170, 170);
    let free = distToPath(x, z) > 12 && !(z > 95 && Math.abs(x) < 60);
    if (Math.max(Math.abs(x), Math.abs(z)) < 125 && rng.n() < 0.6) free = false;
    for (const [px, pz] of placed) if (Math.hypot(x - px, z - pz) < 9) free = false;
    for (const [px, pz] of C.ALL_PADS) if (Math.hypot(x - px, z - pz) < 12) free = false;
    if (Math.abs(x - C.SPAWN_POINT[0]) < 9 && Math.abs(z - C.SPAWN_POINT[1]) < 9) free = false;
    if (!free) continue;
    placed.push([x, z]);
    const roll = rng.n();
    if (roll < 0.65) {
      const kind = ['Oak', 'Oak', 'Pine', 'Pine', 'Blossom'][rng.i(0, 4)];
      trees.push({ x, z, kind, s: rng.n(0.85, 1.35), h: rng.n(7, 11), r: rng.n(6, 9), leaf: rng.i(0, 2) });
      solid(x, G + 4, z, 1.8, 8, 1.8);
    } else {
      rocks.push({ x, z, s: rng.n(3, 6), rot: rng.n(0, 6), bush: roll >= 0.82 });
    }
  }
  plantForest(root, trees, rocks, world);

  // ===== 먼 풍경: 섬과 산, 흘러가는 구름 (원본 client/Scenery.luau 를 가볍게) =====
  const far = [[-420, -260, 90, 0x9fd6a0], [380, -320, 120, 0xa8dcb0], [-360, 320, 70, 0xb3e0a8], [420, 260, 100, 0x9ccf9a], [0, -520, 150, 0xa5d4b8], [0, 520, 110, 0xb0dca4]];
  for (const [x, z, h, c] of far) {
    mesh(root, 'cone', [h * 1.6, h, h * 1.6], [x, h / 2 - 3, z], c, {});
    mesh(root, 'cone', [h * 0.5, h * 0.3, h * 0.5], [x, h - h * 0.15 - 3 + 0.5, z], 0xffffff, {});
  }
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x777777 });
  const r2 = seeded(11);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const b = new THREE.Mesh(GEO.ball, cloudMat);
      const s = r2.n(14, 26);
      b.scale.set(s * 1.5, s * 0.8, s);
      b.position.set(j * 14 - 20, r2.n(-3, 3), r2.n(-6, 6));
      g.add(b);
    }
    g.position.set(r2.n(-350, 350), r2.n(95, 140), r2.n(-350, 350));
    root.add(g);
    world.clouds.push(g);
  }

  world.update = (dt, time) => {
    if (world.swirl) { world.swirl.rotation.y += dt * 1.5; world.swirlInner.rotation.y -= dt * 2.5; world.swirlInner.material.opacity = 0.6 + 0.25 * Math.sin(time * 3); }
    for (const c of world.clouds) { c.position.x += dt * 3; if (c.position.x > 420) c.position.x = -420; }
    for (const r of world.rings) if (r.visible) r.material.opacity = 0.65 + 0.3 * Math.sin(time * 3);
  };
  // 타워 자리 열기 (웨이브 5·10·15 를 깨면 새 자리)
  world.setOpenPads = (n) => world.pads.forEach((p, i) => { p.visible = i < n; world.rings[i].visible = i < n && !world.rings[i].userData.taken; });
  world.setTaken = (i, taken) => { world.rings[i].userData.taken = taken; world.rings[i].visible = world.pads[i].visible && !taken; };
  return world;
}

function buildCastle(root, block, world, x, z) {
  const stone = C.rgb(225, 215, 195);
  const roof = C.rgb(70, 110, 220);
  const top = G + C.WALL_TOP;
  // 앞벽 (가운데 성문)
  block(root, [26, 16, 4], [x - 21, G + 8, z], stone);
  block(root, [26, 16, 4], [x + 21, G + 8, z], stone);
  block(root, [16, 5, 4], [x, G + 13.5, z], stone);
  block(root, [14, 11, 1], [x, G + 5.5, z - 1.6], C.rgb(150, 95, 55)); // 성문 (바깥쪽에 보이게)
  // 성문 쇠 띠
  for (const y of [2.5, 8]) mesh(root, 'box', [14.2, 0.6, 0.3], [x, G + y, z - 2.2], 0x6b6b78, {});
  // 뒤쪽 큰 성
  block(root, [60, 22, 26], [x, G + 11, z + 17], stone);
  for (const dx of [-34, 34]) {
    block(root, [10, 30, 10], [x + dx, G + 15, z + 2], stone);
    mesh(root, 'ball', [12, 12, 12], [x + dx, G + 33, z + 2], roof, { shadow: true });
  }
  block(root, [16, 36, 16], [x, G + 18, z + 22], stone);
  mesh(root, 'ball', [18, 18, 18], [x, G + 40, z + 22], roof, { shadow: true });
  // 성 창문 (웹에서 더함: 밝고 귀엽게)
  for (const dx of [-20, -10, 10, 20]) mesh(root, 'box', [3, 4, 0.3], [x + dx, G + 12, z + 3.9], 0x5a78c8, {});
  // 성벽 위 걷는 길
  block(root, [60, 1, 5], [x, top - 0.5, z + 3.5], stone);
  // 낮은 성가퀴 (무기 자리는 비운다)
  for (let mx = -30; mx <= 30; mx += 6) {
    const nearGun = C.CASTLE_GUNS.some((g) => Math.abs(g.Pos[0] - (x + mx)) < 5);
    if (!nearGun) block(root, [3, 1.6, 1], [x + mx, top + 0.8, z - 1.5], stone);
  }
  // 성벽으로 올라가는 경사로 둘
  for (const side of [-1, 1]) {
    const cx = x + side * 27;
    const z0 = z - 2 - 32, z1 = z - 2;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(32, 0); shape.lineTo(32, C.WALL_TOP); shape.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 8, bevelEnabled: false });
    const ramp = new THREE.Mesh(geo, mat(C.rgb(205, 190, 165)));
    ramp.rotation.y = -Math.PI / 2; // 모양의 x 가 +z 쪽으로, 두께(z)는 -x 쪽으로
    ramp.position.set(cx + 4, G, z0);
    ramp.castShadow = ramp.receiveShadow = true;
    root.add(ramp);
    world.ramps.push({ x0: cx - 4, x1: cx + 4, z0, z1, h: C.WALL_TOP });
    block(root, [8, 1, 4], [cx, top - 0.5, z - 1], stone);
  }
  // 성벽 위 무기 (장식: 발리스타 둘, 성 대포 하나)
  for (const gun of C.CASTLE_GUNS) {
    const [gx, gy, gz] = gun.Pos;
    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    root.add(g);
    if (gun.Kind === 'Ballista') {
      mesh(g, 'box', [2.2, 0.5, 2.2], [0, 1.9, 0], C.rgb(92, 58, 36), { shadow: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(g, 'box', [0.45, 2, 0.45], [sx * 1.2, 0.95, sz * 1.2], C.rgb(92, 58, 36), {});
      mesh(g, 'box', [0.9, 0.5, 6.4], [0, 2.5, -0.6], C.rgb(150, 98, 56), { shadow: true });
      mesh(g, 'box', [1.7, 0.9, 0.7], [0, 2.5, -2.7], C.rgb(52, 88, 190), {});
      for (const sx of [-1, 1]) {
        const arm = mesh(g, 'box', [3.4, 0.45, 0.45], [sx * 1.9, 2.7, -2.8], C.rgb(205, 212, 225), {});
        arm.rotation.y = sx * 0.35;
      }
      mesh(g, 'box', [0.24, 0.24, 5], [0, 3, -1.5], C.rgb(205, 160, 100), {});
      mesh(g, 'ball', [0.6, 0.35, 1.5], [0, 3, -4.3], C.rgb(205, 212, 225), {});
    } else {
      mesh(g, 'box', [3, 1.2, 3], [0, 0.6, 0], C.rgb(140, 95, 55), { shadow: true });
      mesh(g, 'cylY', [1.6, 4, 1.6], [0, 2, -1], C.rgb(60, 60, 70), { rot: [Math.PI / 2 - 0.17, 0, 0], shadow: true });
      for (const sx of [-1, 1]) mesh(g, 'cylY', [1.8, 0.4, 1.8], [sx * 1.2, 1.3, 0], C.rgb(140, 95, 55), { rot: [0, 0, Math.PI / 2] });
    }
  }
  // 깃발
  [-34, 0, 34].forEach((dx, i) => {
    const zz = dx === 0 ? z + 22 : z + 2;
    const flagTop = dx === 0 ? G + 49 : G + 42;
    mesh(root, 'box', [0.6, 10, 0.6], [x + dx, flagTop + 5, zz], C.rgb(90, 70, 50), {});
    const flag = mesh(root, 'box', [0.3, 3, 5], [x + dx, flagTop + 8.5, zz + 2.6], C.KNIGHT_COLORS[i], {});
    world.flags = world.flags || [];
    world.flags.push(flag);
  });
}

function plantForest(root, trees, rocks, world) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const trunkMesh = new THREE.InstancedMesh(GEO.cylY, new THREE.MeshLambertMaterial({ color: C.rgb(120, 80, 50) }), trees.length);
  const balls = trees.filter((t) => t.kind !== 'Pine');
  const pines = trees.filter((t) => t.kind === 'Pine');
  const ballMesh = new THREE.InstancedMesh(GEO.ball, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, balls.length * 2));
  const coneMesh = new THREE.InstancedMesh(GEO.cone, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, pines.length * 3));
  const leafColors = [C.rgb(80, 190, 90), C.rgb(110, 210, 80), C.rgb(60, 170, 120)];
  let bi = 0, ci = 0;
  trees.forEach((t, i) => {
    const h = t.h * (t.kind === 'Pine' ? 0.6 : 1) * t.s;
    dummy.position.set(t.x, h / 2, t.z);
    dummy.scale.set(1.6 * t.s, h, 1.6 * t.s);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    if (t.kind === 'Pine') {
      for (let k = 0; k < 3; k++) {
        const w = (8 - k * 2) * t.s, hh = 6 * t.s;
        dummy.position.set(t.x, h + k * 3.2 * t.s + hh / 2 - 1, t.z);
        dummy.scale.set(w, hh, w);
        dummy.updateMatrix();
        coneMesh.setMatrixAt(ci, dummy.matrix);
        coneMesh.setColorAt(ci++, color.setHex(k === 2 ? C.rgb(70, 170, 100) : C.rgb(50, 150, 90)));
      }
    } else {
      const r = t.r * t.s;
      const c = t.kind === 'Blossom' ? C.rgb(240, 150, 190) : leafColors[t.leaf];
      dummy.position.set(t.x, h + r * 0.25, t.z);
      dummy.scale.set(r, r * 0.9, r);
      dummy.updateMatrix();
      ballMesh.setMatrixAt(bi, dummy.matrix);
      ballMesh.setColorAt(bi++, color.setHex(c));
      dummy.position.set(t.x + r * 0.3, h + r * 0.6, t.z - r * 0.2);
      dummy.scale.set(r * 0.6, r * 0.55, r * 0.6);
      dummy.updateMatrix();
      ballMesh.setMatrixAt(bi, dummy.matrix);
      ballMesh.setColorAt(bi++, color.setHex(c).offsetHSL(0, 0, 0.06));
    }
  });
  ballMesh.count = bi;
  coneMesh.count = ci;
  for (const m of [trunkMesh, ballMesh, coneMesh]) { m.castShadow = true; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; root.add(m); }

  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), Math.max(1, rocks.length));
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.bush ? r.s * 0.35 : r.s * 0.3, r.z);
    dummy.rotation.set(0, r.rot, 0);
    dummy.scale.set(r.s, r.s * (r.bush ? 0.8 : 0.7), r.s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
    rockMesh.setColorAt(i, color.setHex(r.bush ? C.rgb(90, 180, 80) : C.rgb(150, 150, 165)));
  });
  rockMesh.castShadow = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  root.add(rockMesh);
  // 바위는 낮아서 밟고 올라설 수 있다
  for (const r of rocks) if (!r.bush) world.solids.push({ x0: r.x - r.s * 0.45, x1: r.x + r.s * 0.45, y0: 0, y1: r.s * 0.6, z0: r.z - r.s * 0.45, z1: r.z + r.s * 0.45 });
}

// 발 아래 높이 (바닥·상자 윗면·경사로). feetY 보다 step 이상 높은 곳은 벽이다
export function groundAt(world, x, z, feetY, radius, step) {
  let best = G;
  for (const b of world.solids) {
    if (x + radius > b.x0 && x - radius < b.x1 && z + radius > b.z0 && z - radius < b.z1 && b.y1 <= feetY + step && b.y1 > best) best = b.y1;
  }
  for (const r of world.ramps) {
    if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) {
      const h = ((z - r.z0) / (r.z1 - r.z0)) * r.h;
      if (h <= feetY + step + 1 && h > best) best = h;
    }
  }
  return best;
}
