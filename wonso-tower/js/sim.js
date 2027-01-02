// 게임 판정(몬스터·타워·웨이브·금화). 원본의 서버 쪽(GameServer, EnemySim, Towers, Knights 판정)을 옮겼다.
// 혼자 연습이면 내 컴퓨터가, 멀티면 방장 컴퓨터가 이 판정을 돌린다 (방장 권위).
// 손님은 판정을 돌리지 않고 방장이 보내 주는 숫자를 그리기만 한다.
import * as C from './config.js';
import { pathAt, pathLength } from './path.js';

const ROOT_UP = 2.5; // 발에서 몸 가운데까지 (원본은 HumanoidRootPart 위치로 판정)

export class Sim {
  constructor(hooks = {}) {
    this.hooks = hooks; // emit(fx배열), knock(id, [x,z], big)
    this.t = 0;
    this.players = new Map();
    this.enemies = [];
    this.nextId = 0;
    this.towers = C.ALL_PADS.map(([x, z], i) => ({ i, x, z, kind: null, level: 0, owner: '', ownerName: '', spent: 0, cooldown: 0 }));
    this.padGroups = 0; // 열린 추가 타워 자리 묶음 수
    this.towersDirty = true;
    this.wave = 1;
    this.difficulty = 0;
    this.hearts = C.CASTLE_HEARTS;
    this.phase = 'Break';
    this.timer = C.FIRST_BREAK;
    this.timerFull = C.FIRST_BREAK;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.fails = 0;
    this.votes = new Map();
    this.nextGoal = null;
    this.kills = 0;
  }

  // ===== 사람 =====
  addPlayer(id, meta) {
    const late = Math.max(0, this.wave - 1);
    const p = {
      id, name: meta.name || '기사', color: meta.color ?? C.KNIGHT_COLORS[0], hat: meta.hat || '',
      gold: C.START_GOLD + late * C.LATE_GOLD_PER_WAVE,
      orbs: C.START_ORBS + Math.floor(late / C.ORB_EVERY),
      el: {},
      pose: { x: C.SPAWN_POINT[0], y: 0, z: C.SPAWN_POINT[1], yaw: 0 },
      lastAttack: -9, pushCount: 0, weapon: 'Sword',
      job: C.JOB_BY_ID[meta.job] ? meta.job : C.START_JOB,
      pet: meta.pet && C.PET_BY_ID[meta.pet] ? meta.pet : '',
    };
    this.players.set(id, p);
    if (meta.gold != null) p.gold = meta.gold; // 방장이 나가서 이어받을 때
    if (meta.orbs != null) p.orbs = meta.orbs;
    if (meta.el) p.el = { ...meta.el };
    return p;
  }
  removePlayer(id) { this.players.delete(id); this.votes.delete(id); }
  setMeta(id, meta) {
    const p = this.players.get(id);
    if (!p) return;
    if (meta.name) p.name = String(meta.name).slice(0, 12);
    if (meta.color != null) p.color = meta.color | 0;
    if (meta.hat != null) p.hat = String(meta.hat);
    if (C.JOB_BY_ID[meta.job]) p.job = meta.job;
    if (meta.pet === '') p.pet = '';
    else if (C.PET_BY_ID[meta.pet]) p.pet = meta.pet;
    for (const t of this.towers) if (t.owner === id) { t.ownerName = p.name; this.towersDirty = true; }
  }
  setPose(id, pose) {
    const p = this.players.get(id);
    if (!p || !pose) return;
    p.pose.x = +pose.x || 0; p.pose.y = +pose.y || 0; p.pose.z = +pose.z || 0; p.pose.yaw = +pose.yaw || 0;
    if (pose.w === 'Bow' || pose.w === 'Sword') p.weapon = pose.w;
  }
  hasElement(p, id) { return (p.el[id] || 0) > 0; }
  emit(fx) { this.hooks.emit && this.hooks.emit(fx); }
  banner(text) { this.emit(['banner', text]); }

  // ===== 몬스터 =====
  enemyPos(e) {
    const [x, z] = pathAt(e.dist);
    return [x, C.GROUND_Y + (e.def.Flying ? C.FLY_HEIGHT : 1), z];
  }
  spawn(kind, hpMul) {
    const def = C.ENEMIES[kind];
    this.nextId = (this.nextId % 65535) + 1;
    const hp = def.Hp * hpMul;
    this.enemies.push({
      id: this.nextId, def, dist: 0, hp, maxHp: hp, slowUntil: 0, slowMul: 1, weakUntil: 0, weakMul: 1,
      blocked: false, frozenUntil: 0, freezeReady: 0, burnUntil: 0, burnDps: 0, pushAt: 0, dead: false,
    });
  }
  removeEnemy(e, reached) {
    if (e.dead) return;
    e.dead = true;
    const [x, y, z] = this.enemyPos(e);
    if (reached) {
      this.hearts = Math.max(0, this.hearts - e.def.Hearts);
      this.emit(['reach', x, z]);
    } else {
      for (const p of this.players.values()) p.gold += e.def.Gold; // 누가 잡든 모두 똑같이 받는다
      this.kills++;
      this.emit(['poof', r1(x), r1(y), r1(z), e.def.Big ? 1 : 0]);
    }
  }
  damage(e, amount) {
    if (e.dead) return;
    e.hp -= amount * (this.t < e.weakUntil ? e.weakMul : 1);
    if (e.hp <= 0) this.removeEnemy(e, false);
  }
  slow(e, ratio, s) {
    const cur = this.t < e.slowUntil ? e.slowMul : 1;
    e.slowMul = Math.min(cur, 1 - ratio);
    e.slowUntil = this.t + s;
  }
  weaken(e, ratio, s) { e.weakUntil = this.t + s; e.weakMul = 1 + ratio; }
  freeze(e, s) {
    if (e.def.Big || this.t < e.freezeReady) return;
    e.frozenUntil = this.t + s;
    e.freezeReady = this.t + C.FREEZE_AGAIN;
  }
  burn(e, dps, s) {
    e.burnDps = this.t < e.burnUntil ? Math.max(e.burnDps, dps) : dps;
    e.burnUntil = this.t + s;
  }
  push(e, amount) { e.dist = Math.max(0, e.dist - (e.def.Big ? amount * 0.1 : amount)); }

  stepEnemies(dt) {
    const now = this.t;
    const knights = [...this.players.values()];
    const holding = knights.map(() => 0);
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.blocked = false;
      if (now < e.burnUntil) {
        this.damage(e, e.burnDps * dt);
        if (e.dead) continue;
      }
      if (now < e.frozenUntil) continue;
      if (!e.def.Flying && e.dist > C.GATE_SAFE) {
        const p = this.enemyPos(e);
        const reach = C.BLOCK_RADIUS + e.def.Scale;
        for (let i = 0; i < knights.length; i++) {
          const k = knights[i].pose;
          const dx = k.x - p[0], dz = k.z - p[2];
          const near = dx * dx + dz * dz < reach * reach && Math.abs(k.y + ROOT_UP - p[1]) < 8 + e.def.Scale * 2;
          if (near && e.def.Big) {
            if (now >= e.pushAt) { e.pushAt = now + C.PUSH_EVERY; this.onPush(knights[i], p, true); }
          } else if (near && holding[i] < C.BLOCK_MAX) {
            holding[i]++;
            e.blocked = true;
            if (now >= e.pushAt) { e.pushAt = now + C.PUSH_EVERY; this.onPush(knights[i], p, false); }
            break;
          }
        }
      }
      if (!e.blocked) {
        e.dist += e.def.Speed * (now < e.slowUntil ? e.slowMul : 1) * dt;
        if (e.dist >= pathLength) this.removeEnemy(e, true);
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }
  // 막힌 몬스터가 기사를 밀친다. 5번(거대 몬스터는 바로)이면 뒤로 튕겨 나간다. 기사는 무적
  onPush(k, enemyPos, big) {
    k.pushCount++;
    this.emit(['bonk', r1(k.pose.x), r1(k.pose.y + 5.5), r1(k.pose.z)]);
    if (big || k.pushCount >= C.KNOCK_HITS) {
      k.pushCount = 0;
      let ax = k.pose.x - enemyPos[0], az = k.pose.z - enemyPos[2];
      const m = Math.hypot(ax, az);
      if (m < 0.1) { ax = 1; az = 0; } else { ax /= m; az /= m; }
      this.hooks.knock && this.hooks.knock(k.id, [ax, az], big);
    }
  }

  // ===== 타워 =====
  towerTop(t) {
    const h = 7 + t.level * 2;
    return [t.x, 1 + 2 + h + 3, t.z];
  }
  stepTowers(dt) {
    const open = C.padsOpen(this.padGroups);
    for (let ti = 0; ti < open; ti++) {
      const t = this.towers[ti];
      if (!t.kind) continue;
      t.cooldown -= dt * (this.t < (t.hasteUntil || 0) ? 2 : 1);
      if (t.cooldown > 0) continue;
      const def = C.TOWERS[t.kind];
      const range = C.towerRange(def, t.level);
      const top = this.towerTop(t);
      let best = null, bestPos = null;
      for (const e of this.enemies) {
        if (e.dead || (e.def.Flying && !def.Air)) continue;
        if (best && e.dist <= best.dist) continue; // 성에 가장 가까운 몬스터
        const p = this.enemyPos(e);
        const dx = p[0] - top[0], dz = p[2] - top[2];
        if (dx * dx + dz * dz <= range * range) { best = e; bestPos = p; }
      }
      if (!best) { t.cooldown = 0; continue; }
      t.cooldown = def.Rate;
      let damage = C.towerDamage(def, t.level);
      const owner = this.players.get(t.owner);
      let extra = 0;
      for (const id of def.Needs) extra += Math.max(((owner && owner.el[id]) || 1) - 1, 0);
      damage *= 1 + extra * C.SAME_ELEMENT_BONUS;
      const hitList = [best];
      if (def.Splash) {
        for (const e of this.enemies) {
          if (e !== best && !e.dead && e.def.Flying === best.def.Flying) {
            const p = this.enemyPos(e);
            if (Math.hypot(p[0] - bestPos[0], p[1] - bestPos[1], p[2] - bestPos[2]) <= def.Splash) hitList.push(e);
          }
        }
      }
      if (def.Chain) {
        let from = bestPos;
        for (let c = 0; c < def.Chain; c++) {
          let nextE = null, nextD = 12;
          for (const e of this.enemies) {
            if (!e.dead && !hitList.includes(e) && (def.Air || !e.def.Flying)) {
              const p = this.enemyPos(e);
              const d = Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]);
              if (d < nextD) { nextE = e; nextD = d; }
            }
          }
          if (!nextE) break;
          hitList.push(nextE);
          const p = this.enemyPos(nextE);
          this.emit(['shot', r1(from[0]), r1(from[1]), r1(from[2]), r1(p[0]), r1(p[1]), r1(p[2]), t.kind, 0]);
          from = p;
        }
      }
      const fire = def.Needs.includes('Fire');
      const water = def.Needs.includes('Water');
      for (const e of hitList) {
        if (def.Slow) this.slow(e, def.Slow, C.SLOW_SECONDS);
        if (def.Weaken) this.weaken(e, def.Weaken, C.WEAKEN_SECONDS);
        if (fire) this.burn(e, damage * C.BURN_RATIO, C.BURN_SECONDS);
        if (water) this.freeze(e, C.FREEZE_SECONDS);
        const amount = damage * (e.def.Flying && def.AirBonus ? def.AirBonus : 1) * (e.def.Big && def.BigBonus ? def.BigBonus : 1);
        this.damage(e, amount);
      }
      this.emit(['shot', r1(top[0]), r1(top[1]), r1(top[2]), r1(bestPos[0]), r1(bestPos[1]), r1(bestPos[2]), t.kind, def.Splash || 0]);
    }
  }

  // ===== 기사 공격 (원본 Knights.attack) =====
  attack(p, weaponId, aimFrom, aimDir) {
    const w = C.WEAPONS[weaponId];
    if (!w) return;
    if (this.t - p.lastAttack < w.Cooldown - 0.08) return; // 네트워크 흔들림만큼 조금 봐준다
    p.lastAttack = this.t;
    const pos = [p.pose.x, p.pose.y + ROOT_UP, p.pose.z];
    const look = [-Math.sin(p.pose.yaw), 0, -Math.cos(p.pose.yaw)];
    if (w.Kind === 'shoot') {
      const [target, to] = this.pickTarget(pos, look, w.Range, !!w.Air, aimFrom, aimDir);
      if (target) this.damage(target, w.Damage);
      const from = [pos[0] + look[0] * 2, pos[1] + 1.5, pos[2] + look[2] * 2];
      this.emit(['arrow', r1(from[0]), r1(from[1]), r1(from[2]), r1(to[0]), r1(to[1]), r1(to[2])]);
      return;
    }
    // 앞쪽 반원 베기 (땅 몬스터만)
    for (const e of this.enemies) {
      if (e.dead || e.def.Flying) continue;
      const ep = this.enemyPos(e);
      const dx = ep[0] - pos[0], dz = ep[2] - pos[2];
      const dist = Math.hypot(dx, dz);
      const reach = w.Range + e.def.Scale * 1.2;
      if (dist <= reach && Math.abs(ep[1] - pos[1]) < 10 + e.def.Scale) {
        if (dist < 4 || (dx * look[0] + dz * look[2]) / dist > -0.1) this.damage(e, w.Damage);
      }
    }
    this.emit(['slash', r1(pos[0] + look[0] * 4), r1(pos[1]), r1(pos[2] + look[2] * 4), r2(p.pose.yaw)]);
  }
  pickTarget(pos, look, range, air, aimFrom, aimDir) {
    let dir = null, origin = pos;
    if (aimDir && aimFrom) {
      const m = Math.hypot(aimDir[0], aimDir[1], aimDir[2]);
      if (m > 0.1 && Math.hypot(aimFrom[0] - pos[0], aimFrom[1] - pos[1], aimFrom[2] - pos[2]) < 150) {
        dir = [aimDir[0] / m, aimDir[1] / m, aimDir[2] / m];
        origin = aimFrom;
      }
    }
    let best = null, bestScore = Infinity, bestPos = null;
    for (const e of this.enemies) {
      if (e.dead || (e.def.Flying && !air)) continue;
      const ep = this.enemyPos(e);
      const p = [ep[0], ep[1] + e.def.Scale, ep[2]];
      const fx = p[0] - pos[0], fz = p[2] - pos[2];
      const flat = Math.hypot(fx, fz);
      if (flat > range) continue;
      if (dir) {
        const v = [p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]];
        const along = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2];
        if (along > 0) {
          const off = Math.hypot(v[0] - dir[0] * along, v[1] - dir[1] * along, v[2] - dir[2] * along);
          const help = C.BOW_AIM_HELP + e.def.Scale * 1.5;
          const score = off < help ? off : off + 100;
          if (off < C.BOW_AIM_FAR + e.def.Scale * 1.5 && score < bestScore) { best = e; bestScore = score; bestPos = p; }
        }
      } else if (flat < 5 || (fx * look[0] + fz * look[2]) / flat > -0.2) {
        if (flat < bestScore) { best = e; bestScore = flat; bestPos = p; }
      }
    }
    const miss = dir || look;
    return [best, best ? bestPos : [pos[0] + miss[0] * range, pos[1] + 1.5 + miss[1] * range, pos[2] + miss[2] * range]];
  }

  // ===== 사람의 요청 (짓기·강화·진화·팔기·원소·바로 시작·투표·공격) — 원본 서버 검사 그대로 =====
  action(id, m) {
    const p = this.players.get(id);
    if (!p || !m || typeof m.a !== 'string') return;
    if (m.a === 'attack') return this.attack(p, m.w, arr3(m.from), arr3(m.dir));
    if (m.a === 'element') {
      if (!C.elementOf(m.id) || p.orbs <= 0) return;
      p.orbs--;
      p.el[m.id] = (p.el[m.id] || 0) + 1;
      return;
    }
    if (m.a === 'start') { if (this.phase === 'Break' && this.timer > 1) this.timer = 1; return; }
    if (m.a === 'vote') {
      if (this.phase !== 'Victory') return;
      const i = m.i | 0;
      if (!C.DIFFICULTIES[i - 1] && !(i === 4 && this.nextGoal)) return;
      this.votes.set(id, i);
      return;
    }
    const t = this.towers[m.i | 0];
    if (!t || (m.i | 0) >= C.padsOpen(this.padGroups)) return;
    const d = Math.hypot(p.pose.x - t.x, p.pose.z - t.z);
    if (d > C.BUILD_REACH + 2) return; // 원본 nearPad (손님 위치 지연만큼 +2)
    if (m.a === 'build') {
      const def = C.TOWERS[m.kind];
      if (t.kind || !def || def.Needs.length >= 3) return;
      if (!def.Needs.every((n) => this.hasElement(p, n))) return;
      if (p.gold < def.Cost) return;
      p.gold -= def.Cost;
      Object.assign(t, { kind: def.Id, level: 1, owner: id, ownerName: p.name, spent: def.Cost, cooldown: 0.3 });
      this.emit(['build', t.x, t.z, def.Color]);
    } else if (m.a === 'upgrade') {
      if (!t.kind || t.owner !== id || t.level >= C.TOWER_MAX_LEVEL) return;
      const cost = C.upgradeCost(C.TOWERS[t.kind], t.level + 1);
      if (p.gold < cost) return;
      p.gold -= cost;
      t.level++;
      t.spent += cost;
      this.emit(['build', t.x, t.z, 0xffd23c]);
    } else if (m.a === 'evolve') {
      if (!t.kind || t.owner !== id) return;
      const to = C.evolutions(t.kind).find((d2) => d2.Id === m.kind);
      if (!to || !to.Needs.every((n) => this.hasElement(p, n))) return;
      const cost = C.evolveCost(C.TOWERS[t.kind], to, t.level);
      if (p.gold < cost) return;
      p.gold -= cost;
      t.kind = to.Id;
      t.spent += cost;
      this.emit(['build', t.x, t.z, to.Shot]);
    } else if (m.a === 'sell') {
      if (!t.kind || t.owner !== id) return;
      p.gold += Math.floor(t.spent * C.SELL_REFUND);
      Object.assign(t, { kind: null, level: 0, owner: '', ownerName: '', spent: 0 });
    } else return;
    this.towersDirty = true;
  }

  // ===== 웨이브 진행 (원본 GameServer 의 while 반복을 '상태 + 타이머'로 바꿨다) =====
  startWave() {
    this.phase = 'Wave';
    this.hearts = C.CASTLE_HEARTS;
    const n = Math.max(this.players.size, 1);
    const diff = C.DIFFICULTIES[this.difficulty];
    const countMul = diff.Count * C.crowd(n);
    const gap = C.spawnGap(n);
    this.hpMul = C.waveHp(this.wave) * (1 + C.HP_PER_PLAYER * (n - 1)) * diff.Hp;
    this.spawnQueue = [];
    const list = C.waveList(this.wave);
    this.banner(`웨이브 ${this.wave} 몬스터가 와요!`);
    this.emit(['sfx', 'wave']);
    for (const g of list) {
      const def = C.ENEMIES[g.kind];
      if (def.Flying && !def.Big) this.banner('날아오는 몬스터예요! 화살로 맞혀요');
      const count = def.Big ? g.count : Math.max(1, Math.round(g.count * countMul));
      for (let k = 0; k < count; k++) this.spawnQueue.push({ kind: g.kind, wait: def.Big ? 2 : gap, boss: def.Big && k === 0 });
    }
    this.spawnTimer = 0;
  }
  clearEnemies() { this.enemies = []; this.spawnQueue = []; }
  waveCleared() {
    const w = this.wave;
    this.fails = 0;
    const bonus = C.WAVE_CLEAR_GOLD + w * 3;
    for (const p of this.players.values()) p.gold += bonus;
    this.banner(`웨이브 ${w} 클리어! +${bonus} 금화`);
    this.emit(['coins', w, C.waveCoins(w)]);
    this.emit(['sfx', 'clear']);
    // 새 타워 자리
    while (this.padGroups < C.EXTRA_PADS.length && w >= C.EXTRA_PADS[this.padGroups].Wave) {
      this.padGroups++;
      this.towersDirty = true;
      this.banner(`새 타워 자리가 ${C.EXTRA_PADS[this.padGroups - 1].Spots.length}곳 생겼어요!`);
    }
    if (w % C.ORB_EVERY === 0) {
      for (const p of this.players.values()) p.orbs++;
      this.banner('원소 구슬을 받았어요!');
    }
    const gi = C.GOALS.indexOf(w);
    if (gi >= 0) {
      this.nextGoal = C.GOALS[gi + 1] || null;
      this.phase = 'Victory';
      this.timer = this.timerFull = C.VICTORY_SECONDS;
      this.votes.clear();
      this.banner(this.nextGoal ? `${w}웨이브까지 지켜 냈어요!` : '성을 끝까지 지켜 냈어요!');
      this.emit(['sfx', 'victory']);
      this.emit(['victory', w]);
    } else {
      this.wave++;
      this.setBreak(C.BREAK_SECONDS);
    }
  }
  setBreak(s) { this.phase = 'Break'; this.timer = this.timerFull = s; }
  resolveVote() {
    const counts = [0, 0, 0, 0, 0];
    for (const [id, i] of this.votes) if (this.players.has(id)) counts[i]++;
    let best = this.difficulty + 1, bestN = 0;
    for (let i = 1; i <= 3; i++) if (counts[i] > bestN) { best = i; bestN = counts[i]; }
    if (this.nextGoal && counts[4] >= bestN) {
      this.banner(`계속 가요! ${this.nextGoal}웨이브까지 지켜요`);
      this.wave++;
      this.setBreak(C.BREAK_SECONDS);
    } else {
      this.difficulty = best - 1;
      this.banner(`난이도 ${C.DIFFICULTIES[this.difficulty].Name}! 1웨이브부터 시작해요`);
      this.restart();
    }
    this.nextGoal = null;
  }
  restart() {
    this.clearEnemies();
    for (const t of this.towers) Object.assign(t, { kind: null, level: 0, owner: '', ownerName: '', spent: 0 });
    this.padGroups = 0;
    this.towersDirty = true;
    this.wave = 1;
    for (const p of this.players.values()) { p.gold = C.START_GOLD; p.orbs = C.START_ORBS; p.el = {}; }
    this.setBreak(C.FIRST_BREAK);
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    if (this.phase === 'Break') {
      this.timer -= dt;
      if (this.timer <= 0) this.startWave();
    } else if (this.phase === 'Wave') {
      if (this.spawnQueue.length) {
        this.spawnTimer -= dt;
        while (this.spawnQueue.length && this.spawnTimer <= 0) {
          const s = this.spawnQueue.shift();
          if (s.boss) this.banner(`${C.ENEMIES[s.kind].Name} 등장!`);
          this.spawn(s.kind, this.hpMul);
          this.spawnTimer += s.wait;
        }
      }
      if (this.hearts <= 0) {
        this.clearEnemies();
        this.banner('성이 위험해요! 이 웨이브를 다시 해요');
        this.hearts = C.CASTLE_HEARTS;
        this.fails++;
        this.setBreak(C.RETRY_BREAK);
        if (this.wave > C.GOALS[0] && this.fails >= 3) {
          // 원본 RETRY_VOTE: 같은 웨이브에서 3번 지면 다시 묻는다
          this.fails = 0;
          this.nextGoal = C.goalOf(this.wave);
          this.wave--; // 투표에서 '계속'을 고르면 이 웨이브를 다시 한다
          this.phase = 'Victory';
          this.timer = this.timerFull = 20;
          this.votes.clear();
          this.emit(['victory', 0]);
        }
      } else if (!this.spawnQueue.length && this.enemies.length === 0) {
        this.waveCleared();
      }
    } else if (this.phase === 'Victory') {
      this.timer -= dt;
      let voted = 0;
      for (const id of this.votes.keys()) if (this.players.has(id)) voted++;
      if (this.timer <= 0 || (voted > 0 && voted >= this.players.size && this.timer < this.timerFull - 1)) this.resolveVote();
    }
    this.stepEnemies(dt);
    this.stepTowers(dt);
    this.stepPets(dt);
  }

  // ===== 펫 자동 특기 (원본 src/server/Pets.luau) — 혼자·방장 컴퓨터가 판정 =====
  stepPets(dt) {
    if (this.phase !== 'Wave') { for (const p of this.players.values()) p.petCd = 1; return; } // 웨이브 시작 1초 뒤 첫 발동
    for (const p of this.players.values()) {
      const pet = p.pet && C.PET_BY_ID[p.pet];
      if (!pet || !p.pose) continue;
      if (p.petCd == null) p.petCd = 1;
      p.petCd -= dt;
      if (p.petCd > 0) continue;
      p.petCd = this.petSkill(p, pet) ? pet.Interval : 0.5; // 못 쓰면 0.5초 뒤 다시
    }
  }
  petNearest(px, pz, range) {
    let best = null, bd = range, bp = null;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ep = this.enemyPos(e);
      const d = Math.hypot(ep[0] - px, ep[2] - pz);
      if (d <= bd) { bd = d; best = e; bp = ep; }
    }
    return best ? [best, bp] : null;
  }
  petBlast(cx, cz, radius, amount, fire) {
    for (const e of this.enemies.slice()) {
      if (e.dead) continue;
      const ep = this.enemyPos(e);
      if (Math.hypot(ep[0] - cx, ep[2] - cz) > radius) continue;
      if (fire) this.burn(e, amount * C.BURN_RATIO, C.BURN_SECONDS);
      this.damage(e, amount);
    }
  }
  petSkill(p, pet) {
    const px = p.pose.x, pz = p.pose.z;
    switch (pet.Id) {
      case 'Fox':
      case 'BabyDragon': {
        const hit = this.petNearest(px, pz, pet.Range);
        if (!hit) return false;
        const [x, y, z] = hit[1];
        this.petBlast(x, z, pet.Radius, pet.Damage, pet.Id === 'Fox');
        this.emit([pet.Id === 'Fox' ? 'petfire' : 'petflame', r1(x), r1(y), r1(z), pet.Radius]);
        return true;
      }
      case 'Penguin': {
        const list = this.enemies.filter((e) => {
          if (e.dead) return false;
          const ep = this.enemyPos(e);
          return Math.hypot(ep[0] - px, ep[2] - pz) <= pet.Radius;
        });
        if (!list.length) return false;
        for (const e of list) {
          this.slow(e, 0.4, 3);
          this.freeze(e, 1.2);
          this.damage(e, pet.Damage);
        }
        this.emit(['petice', r1(px), 1, r1(pz), pet.Radius]);
        return true;
      }
      case 'Squirrel': {
        const first = this.petNearest(px, pz, pet.Range);
        if (!first) return false;
        const hits = [first];
        const used = new Set([first[0]]);
        while (hits.length < 4) {
          const [, lp] = hits[hits.length - 1];
          let nb = null, nd = pet.Radius, np = null;
          for (const e of this.enemies) {
            if (e.dead || used.has(e)) continue;
            const ep = this.enemyPos(e);
            const d = Math.hypot(ep[0] - lp[0], ep[2] - lp[2]);
            if (d <= nd) { nd = d; nb = e; np = ep; }
          }
          if (!nb) break;
          used.add(nb); hits.push([nb, np]);
        }
        let from = [r1(px), 4, r1(pz)];
        for (const [e, ep] of hits) {
          const to = [r1(ep[0]), r1(ep[1]), r1(ep[2])];
          this.emit(['petbolt', ...from, ...to]);
          this.damage(e, pet.Damage);
          from = to;
        }
        return true;
      }
      case 'Hamster':
        p.gold += 4;
        this.emit(['petgold', r1(px), 4, r1(pz)]);
        return true;
      case 'Rabbit': {
        const open = C.padsOpen(this.padGroups);
        let n = 0;
        for (let ti = 0; ti < open; ti++) {
          const t = this.towers[ti];
          if (!t || !t.kind || Math.hypot(t.x - px, t.z - pz) > pet.Range) continue;
          t.hasteUntil = this.t + 6;
          this.emit(['petcheer', r1(t.x), 6, r1(t.z)]);
          n++;
        }
        return n > 0;
      }
    }
    return false;
  }

  // ===== 보내기용 숫자 묶음 =====
  publicState() {
    const players = {};
    for (const p of this.players.values()) players[p.id] = { g: p.gold, o: p.orbs, el: p.el, n: p.name, c: p.color, h: p.hat, j: p.job, pt: p.pet };
    const counts = [0, 0, 0, 0, 0];
    for (const i of this.votes.values()) counts[i]++;
    return {
      wave: this.wave, phase: this.phase, hearts: this.hearts, timer: r1(this.timer), timerFull: this.timerFull,
      goal: C.goalOf(this.wave), nextGoal: this.nextGoal, diff: this.difficulty, alive: this.enemies.length + this.spawnQueue.length,
      pads: this.padGroups, votes: counts, players,
    };
  }
  towersState() {
    return this.towers.filter((t) => t.kind).map((t) => [t.i, t.kind, t.level, t.owner, t.ownerName]);
  }
  // 한 마리 = [번호, 종류, 체력(0~255), 거리×8, 상태]
  enemySnapshot() {
    const out = [];
    const now = this.t;
    for (const e of this.enemies) {
      const flags = (now < e.slowUntil ? 1 : 0) | (e.blocked ? 2 : 0) | (now < e.weakUntil ? 4 : 0) | (now < e.burnUntil ? 8 : 0) | (now < e.frozenUntil ? 16 : 0);
      out.push(e.id, e.def.Id, Math.max(0, Math.min(255, Math.ceil((e.hp / e.maxHp) * 255))), Math.round(e.dist * 8), flags);
    }
    return out;
  }
  // 방장이 나갔을 때 손님이 이어받는다: 마지막으로 받은 상태에서 시작 (몬스터는 비우고 이 웨이브를 다시)
  static fromState(state, towers, hooks) {
    const s = new Sim(hooks);
    s.wave = state.wave || 1;
    s.difficulty = state.diff || 0;
    s.padGroups = state.pads || 0;
    for (const [i, kind, level, owner, ownerName] of towers || []) {
      if (s.towers[i] && C.TOWERS[kind]) Object.assign(s.towers[i], { kind, level, owner, ownerName, spent: C.TOWERS[kind].Cost * level, cooldown: 0.5 });
    }
    s.setBreak(10);
    return s;
  }
}

function r1(v) { return Math.round(v * 10) / 10; }
function r2(v) { return Math.round(v * 100) / 100; }
function arr3(a) { return Array.isArray(a) && a.length === 3 && a.every((v) => typeof v === 'number' && isFinite(v)) ? a : null; }
