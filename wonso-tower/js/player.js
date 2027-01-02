// 내 기사: 걷기(속도 22), 중력(196.2)·점프(힘 50) — Roblox 기본값과 같다.
// 성벽·경사로·타워·나무 줄기와 부딪히고, 낮은 턱(타워 자리, 바위)은 저절로 올라선다. 튕겨 나가기(넉백)도 여기서.
import * as C from './config.js';
import { groundAt } from './level.js';

const RADIUS = 1.1;
const HEIGHT = 5.2;
const STEP = 1.3;
const LIMIT = 177;

export class LocalPlayer {
  constructor(world) {
    this.world = world;
    this.pos = { x: C.SPAWN_POINT[0], y: 1, z: C.SPAWN_POINT[1] };
    this.vel = { x: 0, y: 0, z: 0 };
    this.knock = { x: 0, z: 0 };
    this.yaw = 0; // 0 이면 앞(-z)을 본다
    this.onGround = true;
    this.speed01 = 0;
    this.weapon = 'Sword';
    this.swing = 0;
    this.jumpLatch = false;
  }
  respawn() {
    this.pos = { x: C.SPAWN_POINT[0], y: 1, z: C.SPAWN_POINT[1] };
    this.vel = { x: 0, y: 0, z: 0 };
    this.knock = { x: 0, z: 0 };
    this.yaw = 0;
  }
  applyKnock(dir, big) {
    const s = C.KNOCK_SPEED * (big ? 1.2 : 1);
    this.knock.x = dir[0] * s;
    this.knock.z = dir[1] * s;
    this.vel.y = C.KNOCK_UP;
    this.onGround = false;
  }
  // move: {x, y}(입력), camYaw: 카메라 방향
  update(dt, move, jump, camYaw) {
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw); // 카메라 앞
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw); // 카메라 오른쪽
    let wx = fx * move.y + rx * move.x, wz = fz * move.y + rz * move.x;
    const mag = Math.min(1, Math.hypot(wx, wz));
    if (mag > 0.05) {
      const target = Math.atan2(-wx, -wz);
      let d = target - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 14);
    }
    this.speed01 += (mag - this.speed01) * Math.min(1, dt * 10);
    const sp = C.WALK_SPEED * mag;
    const len = Math.hypot(wx, wz) || 1;
    let vx = (wx / len) * sp + this.knock.x;
    let vz = (wz / len) * sp + this.knock.z;
    // 넉백은 땅에 닿으면 빨리 줄어든다
    const damp = this.onGround ? 8 : 1.2;
    this.knock.x -= this.knock.x * Math.min(1, dt * damp);
    this.knock.z -= this.knock.z * Math.min(1, dt * damp);

    if (jump && this.onGround) { // 누르고 있으면 땅에 닿을 때마다 또 뛴다 (Roblox 와 같음)
      this.vel.y = C.JUMP_POWER;
      this.onGround = false;
    }
    this.vel.y -= C.GRAVITY * dt;

    // 작은 걸음으로 나눠 움직인다 (빨리 튕겨 나가도 벽을 뚫지 않게)
    const steps = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / 0.8));
    const h = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.moveAxis(vx * h, vz * h);
    }
    this.pos.x = Math.max(-LIMIT, Math.min(LIMIT, this.pos.x));
    this.pos.z = Math.max(-LIMIT, Math.min(LIMIT, this.pos.z));
    // 위아래
    const floor = groundAt(this.world, this.pos.x, this.pos.z, this.pos.y, RADIUS * 0.7, STEP);
    this.pos.y += this.vel.y * dt;
    // 머리 위 천장
    if (this.vel.y > 0) {
      for (const b of this.world.solids) {
        if (this.overlapXZ(b, this.pos.x, this.pos.z) && b.y0 > this.pos.y && b.y0 < this.pos.y + HEIGHT) { this.vel.y = 0; this.pos.y = b.y0 - HEIGHT; }
      }
    }
    if (this.pos.y <= floor) {
      // 낮은 턱은 부드럽게 올라선다
      this.pos.y = floor;
      this.vel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = this.pos.y - floor < 0.05;
    }
    if (this.swing > 0) this.swing = Math.max(0, this.swing - dt / 0.35);
  }
  overlapXZ(b, x, z) { return x + RADIUS > b.x0 && x - RADIUS < b.x1 && z + RADIUS > b.z0 && z - RADIUS < b.z1; }
  moveAxis(dx, dz) {
    const p = this.pos;
    const blocked = (x, z) => {
      for (const b of this.world.solids) {
        if (this.overlapXZ(b, x, z) && b.y1 > p.y + STEP && b.y0 < p.y + HEIGHT) return b;
      }
      // 경사로 옆면 (높이 차가 크면 벽)
      for (const r of this.world.ramps) {
        if (x + RADIUS > r.x0 && x - RADIUS < r.x1 && z > r.z0 && z < r.z1) {
          const hh = ((z - r.z0) / (r.z1 - r.z0)) * r.h;
          const inside = x > r.x0 && x < r.x1;
          if (!inside && hh > p.y + STEP) return r;
        }
      }
      return null;
    };
    if (!blocked(p.x + dx, p.z)) p.x += dx;
    else this.knock.x *= 0.3;
    if (!blocked(p.x, p.z + dz)) p.z += dz;
    else this.knock.z *= 0.3;
    // 혹시 몸이 벽 안에 끼면 밖으로 밀어낸다
    const b = blocked(p.x, p.z);
    if (b && b.y0 !== undefined) {
      const l = p.x + RADIUS - b.x0, r = b.x1 - (p.x - RADIUS), f = p.z + RADIUS - b.z0, k = b.z1 - (p.z - RADIUS);
      const m = Math.min(l, r, f, k);
      if (m === l) p.x -= l; else if (m === r) p.x += r; else if (m === f) p.z -= f; else p.z += k;
    }
  }
}

// 3인칭 카메라: 캐릭터 뒤를 부드럽게 따라간다. 끌기·밀기로 돌리고 휠로 줌
export class FollowCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = 0.42;
    this.dist = 24;
    this.focus = { x: 0, y: 0, z: 0 };
    this.first = true;
  }
  update(dt, target, [dx, dy, zoom]) {
    this.yaw -= dx;
    this.pitch = Math.max(-0.15, Math.min(1.25, this.pitch + dy));
    this.dist = Math.max(10, Math.min(70, this.dist * (1 + zoom * 0.1)));
    const k = this.first ? 1 : Math.min(1, dt * 10);
    this.first = false;
    this.focus.x += (target.x - this.focus.x) * k;
    this.focus.y += (target.y + 4 - this.focus.y) * k;
    this.focus.z += (target.z - this.focus.z) * k;
    const cp = Math.cos(this.pitch);
    const cam = this.camera;
    cam.position.set(
      this.focus.x + Math.sin(this.yaw) * cp * this.dist,
      Math.max(1.5, this.focus.y + Math.sin(this.pitch) * this.dist),
      this.focus.z + Math.cos(this.yaw) * cp * this.dist,
    );
    cam.lookAt(this.focus.x, this.focus.y, this.focus.z);
  }
}
