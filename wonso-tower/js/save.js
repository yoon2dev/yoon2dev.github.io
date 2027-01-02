// 브라우저 저장 (localStorage) — 코인·해금한 직업/펫·장착 중인 직업/펫
import * as C from './config.js';

const KEY = 'kt-save-v2';
const fresh = () => ({ coins: 0, jobs: [C.START_JOB], pets: [], job: C.START_JOB, pet: '' });

export const Save = {
  data: fresh(),
  load() {
    const d = fresh();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const n = Math.floor(Number(raw.coins));
        if (Number.isFinite(n) && n > 0) d.coins = n;
        if (Array.isArray(raw.jobs)) for (const id of raw.jobs) if (C.JOB_BY_ID[id] && !d.jobs.includes(id)) d.jobs.push(id);
        if (Array.isArray(raw.pets)) for (const id of raw.pets) if (C.PET_BY_ID[id] && !d.pets.includes(id)) d.pets.push(id);
        if (d.jobs.includes(raw.job)) d.job = raw.job;
        if (d.pets.includes(raw.pet)) d.pet = raw.pet;
      }
    } catch (e) { /* 깨진 값·막힌 저장소 → 기본값 */ }
    this.data = d;
    return d;
  },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 저장소가 막혀도 게임은 계속 */ }
  },
  coins() { return this.data.coins; },
  addCoins(n) {
    n = Math.floor(Number(n));
    if (Number.isFinite(n)) this.data.coins = Math.max(0, this.data.coins + n);
    this.save();
    return this.data.coins;
  },
  hasJob(id) { return this.data.jobs.includes(id); },
  hasPet(id) { return this.data.pets.includes(id); },
  buyJob(id) {
    const j = C.JOB_BY_ID[id];
    if (!j || this.hasJob(id) || this.data.coins < j.Cost) return false;
    this.data.coins -= j.Cost;
    this.data.jobs.push(id);
    this.save();
    return true;
  },
  buyPet(id) {
    const p = C.PET_BY_ID[id];
    if (!p || this.hasPet(id) || this.data.coins < p.Cost) return false;
    this.data.coins -= p.Cost;
    this.data.pets.push(id);
    this.save();
    return true;
  },
  equipJob(id) {
    if (!C.JOB_BY_ID[id] || !this.hasJob(id)) return false;
    this.data.job = id;
    this.save();
    return true;
  },
  equipPet(id) {
    if (id !== '' && (!C.PET_BY_ID[id] || !this.hasPet(id))) return false;
    this.data.pet = id;
    this.save();
    return true;
  },
  restPet() { return this.equipPet(''); },
};
Save.load();
