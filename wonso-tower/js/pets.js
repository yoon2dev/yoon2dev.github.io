// 펫 6마리 — 귀여운 3D 모형 + 주인 따라다니기. 장식일 뿐이고 특기 판정은 sim.js 가 한다.
// 발바닥 y=0, 앞쪽 -z (avatar.js 와 같은 규칙). 휴대폰을 위해 펫당 메시 20개 이하.
import * as THREE from 'three';
import { GEO, mat } from './level.js';
import * as C from './config.js';

const WHITE = 0xffffff, BLACK = C.rgb(30, 25, 35), PINK = C.rgb(255, 140, 170), ORANGE = C.rgb(255, 150, 40);

function add(parent, geo, size, pos, color, opts = {}) {
  const m = new THREE.Mesh(GEO[geo], mat(color, opts));
  m.scale.set(size[0], size[1], size[2]);
  m.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  m.castShadow = opts.shadow !== false;
  parent.add(m);
  return m;
}
function pivot(parent, pos) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  return g;
}
// 큰 웃는 눈 2개 (검은 눈 + 흰 반짝) → 메시 4개
function eyes(parent, y, z, gap, size = 0.32) {
  for (const s of [-1, 1]) {
    add(parent, 'ball', [size, size * 1.15, size * 0.6], [s * gap, y, z], BLACK, { shadow: false });
    add(parent, 'ball', [size * 0.35, size * 0.35, size * 0.2], [s * gap + 0.05, y + size * 0.2, z - size * 0.28], WHITE, { neon: true, shadow: false });
  }
}

const BUILD = {
  Fox(g, a) {
    const c = C.rgb(255, 140, 60);
    add(g, 'ball', [1.3, 1.1, 1.6], [0, 0.75, 0.1], c);                    // 몸
    add(g, 'ball', [0.8, 0.6, 1.0], [0, 0.6, -0.2], WHITE);                 // 흰 배
    const head = pivot(g, [0, 1.6, -0.5]);
    add(head, 'ball', [1.3, 1.1, 1.1], [0, 0, 0], c);
    add(head, 'ball', [0.6, 0.45, 0.6], [0, -0.2, -0.5], WHITE);           // 흰 주둥이
    add(head, 'ball', [0.18, 0.15, 0.15], [0, -0.1, -0.82], BLACK, { shadow: false }); // 코
    for (const s of [-1, 1]) add(head, 'cone', [0.4, 0.6, 0.3], [s * 0.38, 0.65, 0], c, { rot: [0, 0, -s * 0.25] }); // 뾰족 귀
    eyes(head, 0.1, -0.45, 0.28);
    add(g, 'cone', [0.3, 0.4, 0.3], [0, 1.15, -0.75], C.rgb(255, 80, 30), { neon: true, rot: [-0.3, 0, 0] }); // 목 불꽃
    a.tail = pivot(g, [0, 0.9, 0.85]);
    add(a.tail, 'ball', [0.75, 0.75, 1.5], [0, 0.35, 0.6], c, { rot: [-0.6, 0, 0] }); // 복슬 큰 꼬리
    add(a.tail, 'ball', [0.55, 0.55, 0.6], [0, 0.85, 1.25], WHITE);        // 꼬리 끝 흰색
    a.head = head;
  },
  Penguin(g, a) {
    const navy = C.rgb(40, 60, 120), sky = C.rgb(150, 220, 255);
    add(g, 'ball', [1.5, 1.8, 1.4], [0, 1.0, 0], navy);                     // 통통 몸
    add(g, 'ball', [1.1, 1.4, 0.9], [0, 0.9, -0.3], WHITE);                 // 흰 배
    const head = pivot(g, [0, 1.95, -0.05]);
    add(head, 'ball', [1.15, 1.0, 1.05], [0, 0, 0], navy);
    add(head, 'ball', [0.85, 0.6, 0.6], [0, -0.05, -0.3], sky);             // 하늘색 얼굴
    add(head, 'cone', [0.25, 0.4, 0.25], [0, -0.1, -0.65], ORANGE, { rot: [-Math.PI / 2, 0, 0] }); // 부리
    eyes(head, 0.08, -0.55, 0.24, 0.26);
    add(head, 'ball', [0.12, 0.12, 0.12], [0.45, 0.3, -0.45], sky, { neon: true, shadow: false }); // 눈가 반짝
    a.wings = [];
    for (const s of [-1, 1]) {
      const w = pivot(g, [s * 0.72, 1.35, 0]);
      add(w, 'ball', [0.25, 1.0, 0.55], [s * 0.1, -0.4, 0], navy);          // 지느러미 날개
      a.wings.push(w);
      add(g, 'ball', [0.4, 0.15, 0.55], [s * 0.35, 0.08, -0.2], ORANGE);    // 주황 발
    }
    a.head = head;
  },
  Squirrel(g, a) {
    const mint = C.rgb(120, 230, 210), dark = C.rgb(60, 170, 160);
    add(g, 'ball', [1.1, 1.2, 1.2], [0, 0.7, 0], mint);
    add(g, 'ball', [0.7, 0.8, 0.6], [0, 0.65, -0.35], WHITE);
    const head = pivot(g, [0, 1.55, -0.25]);
    add(head, 'ball', [1.05, 0.95, 0.95], [0, 0, 0], mint);
    for (const s of [-1, 1]) {
      add(head, 'ball', [0.45, 0.4, 0.4], [s * 0.42, -0.2, -0.25], C.rgb(170, 250, 235)); // 볼록 볼주머니
      add(head, 'ball', [0.22, 0.35, 0.2], [s * 0.3, 0.52, 0.05], dark);    // 작은 귀
    }
    add(head, 'box', [0.18, 0.2, 0.06], [0, -0.33, -0.47], WHITE);          // 큰 앞니
    add(head, 'ball', [0.14, 0.12, 0.12], [0, -0.08, -0.48], PINK, { shadow: false });
    eyes(head, 0.1, -0.4, 0.22, 0.26);
    a.tail = pivot(g, [0, 0.6, 0.55]);
    add(a.tail, 'ball', [0.7, 1.4, 0.7], [0, 0.6, 0.35], dark, { rot: [0.3, 0, 0] });   // 말린 큰 꼬리
    add(a.tail, 'ball', [0.65, 0.65, 0.65], [0, 1.35, 0.05], dark);
    add(a.tail, 'box', [0.12, 0.5, 0.12], [0, 1.85, 0.0], C.rgb(255, 240, 80), { neon: true, rot: [0, 0, 0.5] }); // 번개 장식
    add(a.tail, 'box', [0.12, 0.45, 0.12], [0.1, 2.2, 0.0], C.rgb(255, 240, 80), { neon: true, rot: [0, 0, -0.5] });
    a.head = head;
  },
  Hamster(g, a) {
    const gold = C.rgb(255, 205, 90), cream = C.rgb(255, 240, 200);
    add(g, 'ball', [1.7, 1.5, 1.6], [0, 0.78, 0], gold);                    // 아주 통통
    add(g, 'ball', [1.2, 1.0, 0.9], [0, 0.7, -0.4], cream);
    const head = pivot(g, [0, 1.55, -0.15]);
    add(head, 'ball', [1.3, 1.05, 1.1], [0, 0, 0], gold);
    for (const s of [-1, 1]) {
      add(head, 'ball', [0.35, 0.35, 0.18], [s * 0.42, 0.48, 0], PINK);   // 작은 귀
      add(head, 'ball', [0.3, 0.2, 0.1], [s * 0.42, -0.15, -0.48], PINK, { opacity: 0.6, shadow: false }); // 볼터치
    }
    add(head, 'ball', [0.16, 0.13, 0.12], [0, -0.05, -0.55], PINK, { shadow: false }); // 분홍 코
    eyes(head, 0.12, -0.45, 0.26, 0.26);
    a.coin = pivot(g, [0, 0.85, -0.85]);
    add(a.coin, 'cylY', [0.9, 0.12, 0.9], [0, 0, 0], C.rgb(255, 200, 30), { rot: [Math.PI / 2, 0, 0] }); // 안고 있는 금화
    add(a.coin, 'box', [0.35, 0.35, 0.05], [0, 0, -0.07], C.rgb(255, 250, 170), { neon: true, rot: [0, 0, Math.PI / 4] }); // 별(마름모) 무늬
    for (const s of [-1, 1]) add(g, 'ball', [0.3, 0.3, 0.3], [s * 0.42, 0.9, -0.8], cream); // 금화 잡은 앞발
    a.head = head;
  },
  Rabbit(g, a) {
    const pink = C.rgb(255, 180, 215);
    add(g, 'ball', [1.2, 1.3, 1.2], [0, 0.75, 0], pink);
    add(g, 'ball', [0.8, 0.85, 0.6], [0, 0.7, -0.35], WHITE);
    add(g, 'ball', [0.5, 0.5, 0.5], [0, 0.6, 0.62], WHITE);                 // 동그란 꼬리
    const head = pivot(g, [0, 1.65, -0.15]);
    add(head, 'ball', [1.15, 1.0, 1.0], [0, 0, 0], pink);
    a.ears = [];
    for (const s of [-1, 1]) {
      const e = pivot(head, [s * 0.25, 0.4, 0.05]);
      add(e, 'ball', [0.32, 1.4, 0.22], [0, 0.65, 0], pink);                // 긴 귀
      add(e, 'ball', [0.16, 1.0, 0.1], [0, 0.65, -0.08], PINK, { shadow: false });
      a.ears.push(e);
    }
    add(head, 'ball', [0.14, 0.12, 0.12], [0, -0.1, -0.5], PINK, { shadow: false });
    eyes(head, 0.1, -0.42, 0.24, 0.26);
    a.wand = pivot(g, [0.5, 0.95, -0.5]);
    add(a.wand, 'cylY', [0.08, 0.9, 0.08], [0, 0.35, 0], C.rgb(255, 250, 200)); // 응원봉 막대
    add(a.wand, 'ball', [0.4, 0.4, 0.4], [0, 0.9, 0], C.rgb(255, 230, 80), { neon: true }); // 별 빛
    add(a.wand, 'ball', [0.22, 0.22, 0.22], [0, 0.9, -0.15], C.rgb(255, 90, 150), { neon: true, shadow: false }); // 하트
    a.head = head;
  },
  BabyDragon(g, a) {
    const red = C.rgb(230, 60, 50), belly = C.rgb(255, 220, 100);
    add(g, 'ball', [1.3, 1.3, 1.5], [0, 0.8, 0], red);
    add(g, 'ball', [0.85, 0.9, 0.7], [0, 0.75, -0.4], belly);               // 노란 배
    const head = pivot(g, [0, 1.75, -0.35]);
    add(head, 'ball', [1.2, 1.05, 1.15], [0, 0, 0], red);
    add(head, 'ball', [0.7, 0.5, 0.55], [0, -0.2, -0.45], C.rgb(245, 110, 90)); // 주둥이
    for (const s of [-1, 1]) add(head, 'cone', [0.2, 0.5, 0.2], [s * 0.3, 0.6, 0.1], belly, { rot: [0.3, 0, -s * 0.2] }); // 뿔 2개
    eyes(head, 0.15, -0.45, 0.27, 0.3);
    add(head, 'ball', [0.22, 0.22, 0.22], [0, -0.3, -0.78], C.rgb(255, 160, 40), { neon: true, shadow: false }); // 입의 불씨
    a.wings = [];
    for (const s of [-1, 1]) {
      const w = pivot(g, [s * 0.5, 1.2, 0.2]);
      add(w, 'cone', [0.9, 0.9, 0.2], [s * 0.5, 0.2, 0], C.rgb(255, 120, 90), { rot: [0, 0, -s * 1.2] }); // 작은 날개
      a.wings.push(w);
    }
    a.tail = pivot(g, [0, 0.55, 0.7]);
    add(a.tail, 'cone', [0.45, 1.2, 0.45], [0, 0, 0.45], red, { rot: [Math.PI / 2 + 0.3, 0, 0] });
    a.head = head;
    a.fly = true;
  },
};

export function buildPet(petId) {
  const build = BUILD[petId];
  if (!build) return null;
  const root = new THREE.Group();
  const body = new THREE.Group(); // 튀기·숨쉬기는 body 에만 (root 는 자리·방향)
  root.add(body);
  const a = {};
  build(body, a);
  root.userData = { petId, body, a, ready: false, phase: Math.random() * 6 };
  return root;
}

const OFFSET = [1.8, 0, 2.4]; // 주인 기준 오른쪽 + 뒤
const tmp = new THREE.Vector3();

export class PetView {
  constructor(scene) {
    this.scene = scene;
    this.pets = new Map(); // 주인 id → Group
  }
  sync(list, dt, time) {
    const seen = new Set();
    for (const o of list) {
      if (!o || !o.petId) continue;
      seen.add(o.id);
      let g = this.pets.get(o.id);
      if (g && g.userData.petId !== o.petId) { this.scene.remove(g); g = null; this.pets.delete(o.id); }
      if (!g) {
        g = buildPet(o.petId);
        if (!g) continue;
        this.scene.add(g);
        this.pets.set(o.id, g);
      }
      this.step(g, o, dt, time);
    }
    for (const [id, g] of this.pets) if (!seen.has(id)) { this.scene.remove(g); this.pets.delete(id); }
  }
  step(g, o, dt, time) {
    const u = g.userData, a = u.a;
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
    // 주인 yaw 기준: 앞 = (-sin, -cos), 오른쪽 = (cos, -sin)
    tmp.set(o.x + OFFSET[0] * c + OFFSET[2] * s, o.y + (a.fly ? 4.5 : 0), o.z - OFFSET[0] * s + OFFSET[2] * c);
    if (!u.ready) { g.position.copy(tmp); g.rotation.y = o.yaw; u.ready = true; }
    const dist = g.position.distanceTo(tmp);
    const k = 1 - Math.exp(-dt * (dist > 14 ? 7 : 3.5)); // 멀면 조금 빨리
    const px = g.position.x, pz = g.position.z;
    g.position.lerp(tmp, k);
    const vx = g.position.x - px, vz = g.position.z - pz;
    const moving = o.moving || Math.hypot(vx, vz) > dt * 1.5;
    const want = Math.hypot(vx, vz) > dt * 0.8 ? Math.atan2(-vx, -vz) : o.yaw;
    let d = want - g.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, dt * 8);

    const t = time + u.phase, body = u.body;
    if (a.fly) {
      body.position.y = Math.sin(t * 2.2) * 0.5;                 // 둥실둥실
      body.rotation.x = moving ? 0.2 : 0;
      const flap = Math.sin(t * 16) * 0.6;
      a.wings[0].rotation.z = flap; a.wings[1].rotation.z = -flap;
      body.scale.set(1, 1, 1);
    } else if (moving) {
      body.position.y = Math.abs(Math.sin(t * 9)) * 0.55;        // 깡충깡충
      body.rotation.x = Math.sin(t * 9) * 0.12;
      body.rotation.z = Math.sin(t * 4.5) * 0.06;
      body.scale.set(1, 1, 1);
    } else {
      body.position.y = 0; body.rotation.x = 0; body.rotation.z = 0;
      const b = 1 + Math.sin(t * 2.5) * 0.04;                    // 숨쉬기
      body.scale.set(1 / Math.sqrt(b), b, 1 / Math.sqrt(b));
    }
    if (a.tail) a.tail.rotation.y = Math.sin(t * (moving ? 8 : 3)) * 0.35;
    if (a.wings && !a.fly) { const f = Math.sin(t * (moving ? 12 : 3)) * 0.35; a.wings[0].rotation.z = -f; a.wings[1].rotation.z = f; }
    if (a.ears) { a.ears[0].rotation.z = 0.15 + Math.sin(t * 3) * 0.08; a.ears[1].rotation.z = -0.15 - Math.sin(t * 3) * 0.08; }
    if (a.wand) a.wand.rotation.z = Math.sin(t * 6) * 0.4;       // 응원봉 흔들기
    if (a.coin) a.coin.rotation.z = Math.sin(t * 2) * 0.15;
    if (a.head) a.head.rotation.z = Math.sin(t * 1.7) * 0.06;
  }
  clear() {
    for (const g of this.pets.values()) this.scene.remove(g);
    this.pets.clear();
  }
}
