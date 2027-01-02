// 타워 그리기. 원본 src/server/Towers.luau 의 buildModel(파트 모형)을 그대로 옮겼다:
// 돌 받침 + 원소 색 몸통(단계가 오를수록 높아지고 금 띠가 는다) + 꼭대기 장식
// (화살 탑=빨간 지붕·깃발, 대포 탑=포신, 원소 탑=빛나는 구슬, 섞은 탑=원소 구슬 2~3개 + 금 왕관 고리, 3색=떠 있는 수정 + 금 첨탑)
// 위에는 지은 사람 이름과 단계 별.
import * as THREE from 'three';
import * as C from './config.js';
import { mesh, mat, GEO } from './level.js';

export class TowerView {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.models = new Map(); // 자리 번호 → { key, group }
  }
  // list: [[자리, 종류, 단계, 주인id, 주인이름]]
  sync(list) {
    const seen = new Set();
    for (const [i, kind, level, , ownerName] of list) {
      seen.add(i);
      const key = `${kind}|${level}|${ownerName}`;
      const cur = this.models.get(i);
      if (cur && cur.key === key) continue;
      if (cur) this.removeModel(i);
      const group = buildTower(i, C.TOWERS[kind], level, ownerName);
      this.scene.add(group);
      this.models.set(i, { key, group, kind, level });
      this.world.setTaken(i, true);
      // 부딪히는 기둥
      const [x, z] = C.ALL_PADS[i];
      const h = 2 + 7 + level * 2;
      const box = { x0: x - 3.5, x1: x + 3.5, y0: 0, y1: 1 + h, z0: z - 3.5, z1: z + 3.5, tower: i };
      this.world.solids.push(box);
    }
    for (const i of [...this.models.keys()]) if (!seen.has(i)) this.removeModel(i);
  }
  removeModel(i) {
    const cur = this.models.get(i);
    if (!cur) return;
    this.scene.remove(cur.group);
    cur.group.traverse((o) => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } });
    this.models.delete(i);
    this.world.setTaken(i, false);
    const k = this.world.solids.findIndex((b) => b.tower === i);
    if (k >= 0) this.world.solids.splice(k, 1);
  }
  update(time) {
    for (const { group } of this.models.values()) {
      const u = group.userData;
      if (u.spin) for (const s of u.spin) s.rotation.y = time * 1.2;
      if (u.float) u.float.position.y = u.floatY + Math.sin(time * 2) * 0.4;
    }
  }
}

function buildTower(i, def, level, ownerName) {
  const [x, z] = C.ALL_PADS[i];
  const g = new THREE.Group();
  g.position.set(x, 1, z); // 받침 바닥 = 타워 자리 윗면
  const u = (g.userData = { spin: [] });
  const h = 7 + level * 2;
  const S = { shadow: true };
  mesh(g, 'box', [7, 2, 7], [0, 1, 0], C.rgb(180, 175, 170), S);
  mesh(g, 'box', [4.5, h, 4.5], [0, 2 + h / 2, 0], def.Color, S);
  for (let l = 1; l <= level; l++) mesh(g, 'box', [5.2, 0.6, 5.2], [0, 2 + (l * h) / (level + 1), 0], C.rgb(255, 210, 60), S);
  const topY = 2 + h;
  mesh(g, 'box', [6.5, 1.2, 6.5], [0, topY + 0.6, 0], C.rgb(200, 195, 190), S);
  if (def.Mix) {
    const n = def.Mix.length;
    const spin = new THREE.Group();
    spin.position.y = topY + 2.6;
    g.add(spin);
    u.spin.push(spin);
    def.Mix.forEach((id, k) => {
      const turn = (k / n) * Math.PI * 2;
      const spread = n === 3 ? 1.6 : 1.3;
      mesh(spin, 'ball', [2.4, 2.4, 2.4], [Math.cos(turn) * spread, 0, Math.sin(turn) * spread], C.elementOf(id).Color, { neon: true });
    });
    mesh(g, 'cylY', [5.5, 0.5, 5.5], [0, topY + 1.4, 0], C.rgb(255, 210, 60), {});
    if (n === 3) {
      const gem = mesh(g, 'box', [1.8, 3.6, 1.8], [0, topY + 6, 0], def.Shot, { neon: true, rot: [0, Math.PI / 4, 0.2] });
      u.float = gem; u.floatY = topY + 6;
      for (const sx of [-2.9, 2.9]) for (const sz of [-2.9, 2.9]) mesh(g, 'box', [0.8, 3.4, 0.8], [sx, topY + 2.4, sz], C.rgb(255, 210, 60), S);
    }
  } else if (def.Element) {
    const orb = mesh(g, 'ball', [3, 3, 3], [0, topY + 3, 0], def.Color, { neon: true });
    u.float = orb; u.floatY = topY + 3;
  } else if (def.Id === 'Cannon') {
    mesh(g, 'box', [1.6, 1.6, 4], [0, topY + 2, -0.6], C.rgb(60, 60, 70), { ...S, rot: [0.35, 0, 0] });
  } else {
    mesh(g, 'box', [5, 1.5, 5], [0, topY + 2.2, 0], C.rgb(200, 60, 60), S);
    mesh(g, 'box', [0.3, 4, 0.3], [0, topY + 4.5, 0], C.rgb(90, 70, 50), {});
    mesh(g, 'box', [0.2, 1.4, 2.2], [0, topY + 5.6, 1.1], C.rgb(255, 220, 80), {});
  }
  // 원소 타워는 은은하게 빛난다 (원본 PointLight 대신 가벼운 빛 고리)
  if (def.Needs.length) {
    const glow = mesh(g, 'cylY', [8.5, 0.15, 8.5], [0, 0.1, 0], def.Shot, { neon: true, opacity: 0.35 });
    glow.renderOrder = 1;
  }
  if (ownerName) {
    const tag = textSprite(`${ownerName} ${'★'.repeat(level)}`);
    tag.position.y = topY + 5.5 + (def.Mix && def.Mix.length === 3 ? 3 : 0);
    g.add(tag);
  }
  return g;
}

export function textSprite(text, color = '#ffffff', scale = 7) {
  const cv = document.createElement('canvas');
  cv.width = 320; cv.height = 64;
  const x = cv.getContext('2d');
  x.font = 'bold 34px "Jua", "Malgun Gothic", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 7; x.strokeStyle = 'rgba(50,40,80,0.85)';
  x.strokeText(text, 160, 33);
  x.fillStyle = color;
  x.fillText(text, 160, 33);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(scale, scale / 5, 1);
  return sp;
}
