// 효과: 타워 탄알, 기사 화살, 칼 베기, 몬스터가 반짝이며 사라지기(피 없음), 밀치기 별, 짓기 반짝이, 색종이.
// 원본 src/client/Fx.luau 의 '피 없는 밝은 효과' 규칙을 따른다. 휴대폰을 위해 입자 수는 적게.
import * as THREE from 'three';
import * as C from './config.js';

const ball = new THREE.SphereGeometry(0.5, 8, 6);
const box = new THREE.BoxGeometry(1, 1, 1);
const ring = new THREE.RingGeometry(0.85, 1, 32);
const arc = new THREE.RingGeometry(3.2, 4.6, 20, 1, Math.PI * 0.15, Math.PI * 0.7);
const star = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.5 : 0.22, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
})();
const solidMats = new Map();
const solidMat = (c) => { if (!solidMats.has(c)) solidMats.set(c, new THREE.MeshBasicMaterial({ color: c })); return solidMats.get(c); };
const fadeMat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
const PASTEL = [0xff8fb8, 0xffe27a, 0x9be38a, 0x8fd0ff, 0xc9a2ff, 0xffb26b];

export class Fx {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.list = [];
    this.lowPower = false;
  }
  add(obj, life, update, onEnd) {
    this.scene.add(obj);
    this.list.push({ obj, life, age: 0, update, onEnd });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i];
      f.age += dt;
      const k = Math.min(1, f.age / f.life);
      f.update && f.update(f.obj, k, dt);
      if (k >= 1) {
        this.scene.remove(f.obj);
        f.obj.traverse((o) => { if (o.material && o.material.transparent) o.material.dispose(); });
        this.list.splice(i, 1);
        f.onEnd && f.onEnd();
      }
    }
  }
  // 서버(방장)가 보낸 효과 하나
  play(e) {
    switch (e[0]) {
      case 'shot': return this.shot(e.slice(1, 4), e.slice(4, 7), e[7], e[8]);
      case 'arrow': return this.arrow(e.slice(1, 4), e.slice(4, 7));
      case 'slash': return this.slash([e[1], e[2], e[3]], e[4]);
      case 'poof': return this.poof([e[1], e[2], e[3]], e[4]);
      case 'bonk': return this.bonk([e[1], e[2], e[3]]);
      case 'build': return this.build(e[1], e[2], e[3]);
      case 'reach': return this.reach(e[1], e[2]);
      case 'petfire': return this.petBurst([e[1], e[2], e[3]], e[4], 0xff8a2a, 0xffd040);
      case 'petflame': return this.petBurst([e[1], e[2], e[3]], e[4], 0xff3a2a, 0xff9a30);
      case 'petice': return this.petBurst([e[1], e[2], e[3]], e[4], 0x8fe0ff, 0xe8fbff);
      case 'petbolt': return this.petBolt(e.slice(1, 4), e.slice(4, 7));
      case 'petgold': return this.petRise([e[1], e[2], e[3]], 0xffd23c, 5);
      case 'petcheer': this.ringAt(new THREE.Vector3(e[1], e[2] - 4, e[3]), 4, 0xff8fc8); return this.petRise([e[1], e[2], e[3]], 0xff8fc8, 3);
    }
  }
  shot(from, to, kind, splash) {
    const def = C.TOWERS[kind];
    if (!def) return;
    const heavy = kind === 'Cannon' || def.Needs.includes('Earth');
    const size = kind === 'Cannon' ? 1.2 : heavy ? 1.5 : kind === 'Arrow' ? 0.5 : 0.9;
    const color = kind === 'Cannon' ? C.rgb(60, 60, 60) : def.Shot;
    const m = new THREE.Mesh(kind === 'Arrow' ? box : ball, solidMat(color));
    if (kind === 'Arrow') m.scale.set(0.25, 0.25, 2.2); else m.scale.setScalar(size);
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dist = a.distanceTo(b);
    const life = Math.max(0.12, dist / (heavy ? 70 : 110));
    m.position.copy(a);
    if (kind === 'Arrow') m.lookAt(b);
    this.add(m, life, (o, k) => {
      o.position.lerpVectors(a, b, k);
      if (heavy) o.position.y += Math.sin(k * Math.PI) * dist * 0.18;
    }, () => {
      if (splash > 0) this.ringAt(b, splash, color === C.rgb(60, 60, 60) ? 0xffb050 : def.Shot);
      else if (!this.lowPower) this.sparks(b, def.Shot, 3, 0.35);
    });
  }
  arrow(from, to) {
    const m = new THREE.Mesh(box, solidMat(C.rgb(255, 215, 70)));
    m.scale.set(0.3, 0.3, 2.6);
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    m.position.copy(a);
    m.lookAt(b);
    this.add(m, Math.max(0.1, a.distanceTo(b) / 130), (o, k) => o.position.lerpVectors(a, b, k), () => this.sparks(b, 0xffe080, 3, 0.3));
  }
  slash(pos, yaw) {
    const m = new THREE.Mesh(arc, fadeMat(C.rgb(255, 250, 200), 0.9));
    m.position.set(pos[0], pos[1] + 0.5, pos[2]);
    m.rotation.set(-Math.PI / 2, 0, yaw - Math.PI / 2 + Math.PI);
    this.add(m, 0.25, (o, k) => { o.material.opacity = 0.9 * (1 - k); o.scale.setScalar(0.8 + k * 0.5); o.rotation.z += 0.12; });
  }
  // ===== 펫 특기 효과 =====
  petBurst(p, radius, ringColor, sparkColor) {
    const v = new THREE.Vector3(p[0], p[1], p[2]);
    this.ringAt(v, radius, ringColor);
    this.sparks(v, sparkColor, this.lowPower ? 4 : 8, 0.5);
  }
  petBolt(a, b) {
    const from = new THREE.Vector3(a[0], a[1], a[2]), to = new THREE.Vector3(b[0], b[1], b[2]);
    const m = new THREE.Mesh(ball, fadeMat(0x9fe8ff, 1));
    m.scale.setScalar(0.9);
    this.add(m, 0.12, (o, k) => o.position.lerpVectors(from, to, k), () => this.sparks(to, 0xdaf6ff, 4, 0.3));
  }
  petRise(p, color, n) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(star, fadeMat(color, 1));
      m.position.set(p[0] + (Math.random() - 0.5) * 2, p[1], p[2] + (Math.random() - 0.5) * 2);
      const sp = 4 + Math.random() * 4;
      this.add(m, 0.9, (o, k, dt) => { o.position.y += dt * sp; o.scale.setScalar(1 + k); o.material.opacity = 1 - k; o.quaternion.copy(this.camera.quaternion); });
    }
  }
  ringAt(p, radius, color) {
    const m = new THREE.Mesh(ring, fadeMat(color, 0.8));
    m.position.set(p.x, Math.max(0.3, p.y - 0.5), p.z);
    m.rotation.x = -Math.PI / 2;
    this.add(m, 0.4, (o, k) => { o.scale.setScalar(radius * (0.3 + 0.7 * k)); o.material.opacity = 0.8 * (1 - k); });
  }
  sparks(p, color, n, life) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(box, fadeMat(color, 1));
      m.scale.setScalar(0.35);
      m.position.copy(p);
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(14);
      this.add(m, life, (o, k, dt) => { o.position.addScaledVector(v, dt); o.material.opacity = 1 - k; o.rotation.x += dt * 8; });
    }
  }
  // 몬스터가 잡히면 반짝 별이 터지며 사라진다 (피·몸 없음)
  poof(pos, big) {
    const n = big ? 22 : this.lowPower ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(star, fadeMat(PASTEL[i % PASTEL.length], 1));
      const s = big ? 2.2 : 1.1;
      m.scale.setScalar(s);
      m.position.set(pos[0], pos[1] + 1.5, pos[2]);
      const v = new THREE.Vector3(Math.random() - 0.5, 0.6 + Math.random(), Math.random() - 0.5).multiplyScalar(big ? 22 : 12);
      this.add(m, 0.7, (o, k, dt) => {
        v.y -= 30 * dt;
        o.position.addScaledVector(v, dt);
        o.material.opacity = 1 - k * k;
        o.quaternion.copy(this.camera.quaternion);
      });
    }
  }
  bonk(pos) {
    const m = new THREE.Mesh(star, fadeMat(0xffe060, 1));
    m.position.set(pos[0], pos[1], pos[2]);
    this.add(m, 0.5, (o, k) => { o.scale.setScalar(1 + k * 1.2); o.material.opacity = 1 - k; o.quaternion.copy(this.camera.quaternion); o.position.y += 0.05; });
  }
  build(x, z, color) {
    this.ringAt(new THREE.Vector3(x, 1.2, z), 7, color);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(star, fadeMat(i % 2 ? color : 0xfff3a0, 1));
      const a = (i / 10) * Math.PI * 2;
      m.position.set(x + Math.cos(a) * 4, 1, z + Math.sin(a) * 4);
      this.add(m, 1, (o, k, dt) => { o.position.y += dt * 12; o.material.opacity = 1 - k; o.quaternion.copy(this.camera.quaternion); });
    }
  }
  reach(x, z) {
    const m = new THREE.Mesh(star, fadeMat(0xff7a9a, 1));
    m.position.set(x, 4, z);
    this.add(m, 0.8, (o, k) => { o.position.y = 4 + k * 8; o.scale.setScalar(2 + k * 2); o.material.opacity = 1 - k; o.quaternion.copy(this.camera.quaternion); });
  }
  confetti(center) {
    for (let i = 0; i < (this.lowPower ? 40 : 90); i++) {
      const m = new THREE.Mesh(box, fadeMat(PASTEL[i % PASTEL.length], 1));
      m.scale.set(0.6, 0.6, 0.08);
      m.position.set(center.x + (Math.random() - 0.5) * 40, center.y + 18 + Math.random() * 14, center.z + (Math.random() - 0.5) * 40);
      const spin = new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this.add(m, 3.5, (o, k, dt) => { o.position.y -= dt * 7; o.position.x += Math.sin(k * 20 + i) * dt * 2; o.rotation.x += spin.x * dt; o.rotation.y += spin.y * dt; o.material.opacity = k > 0.8 ? (1 - k) * 5 : 1; });
    }
  }
}
