// 시작점: 모든 모듈을 이어 붙인다 (DOS 의 AUTOEXEC.BAT 처럼 순서대로 불러 켠다).
// - 혼자 연습 / 방장: 내 컴퓨터가 Sim(판정)을 돌린다.
// - 손님: Sim 없이 방장이 보내 주는 숫자(상태·몬스터·다른 사람 위치·효과)를 그리기만 한다.
import * as THREE from 'three';
import * as C from './config.js';
import { pathAt, pathLength } from './path.js';
import { buildLevel } from './level.js';
import { buildKnight, setKnightLook, setNameTag, setWeapon, animateKnight } from './avatar.js';
import { EnemyView } from './enemies.js';
import { TowerView } from './towers.js';
import { Controls } from './controls.js';
import { Fx } from './fx.js';
import { PetView } from './pets.js';
import { LocalPlayer, FollowCamera } from './player.js';
import { Sim } from './sim.js';
import { Net, cleanCode } from './multiplayer.js';
import { sfx, toggleMute, isMuted, unlockAudio } from './audio.js';
import { Save } from './save.js';

const $ = (id) => document.getElementById(id);
const show = (el, on = true) => { if (typeof el === 'string') el = $(el); if (el) el.classList.toggle('hidden', !on); };
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ===== 3D 기본 (무대·조명·카메라) =====
const canvas = $('view');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7ecbff);
scene.fog = new THREE.Fog(0x9bd8ff, 260, 620);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1500);
scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x6a9a50, 0.95));
const sun = new THREE.DirectionalLight(0xfff4dc, 1.6);
sun.position.set(-90, 160, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 10, far: 450 });
sun.shadow.bias = -0.0008;
scene.add(sun);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

const world = buildLevel(scene);
const towerView = new TowerView(scene, world);
const enemyView = new EnemyView(scene);
const fx = new Fx(scene, camera);
const petView = new PetView(scene);
fx.lowPower = isTouch;
const player = new LocalPlayer(world);
const cam = new FollowCamera(camera);
if (isTouch) document.body.classList.add('touch');

// ===== 꾸미기 (이름·망토 색·모자) — 브라우저에 저장 =====
const look = (() => {
  try { const s = JSON.parse(localStorage.getItem('kt-look') || 'null'); if (s && typeof s.name === 'string') return { name: s.name, color: s.color | 0, hat: String(s.hat || '') }; } catch {}
  return { name: '', color: C.KNIGHT_COLORS[Math.floor(Math.random() * C.KNIGHT_COLORS.length)], hat: '' };
})();
const hadSavedName = !!look.name;
const saveLook = () => localStorage.setItem('kt-look', JSON.stringify(look));
const myName = () => (look.name || '').trim().slice(0, 10) || '기사';

let myKnight = buildKnight({ color: look.color, hat: look.hat, name: myName(), job: Save.data.job });
scene.add(myKnight);

// ===== 게임 상태 =====
let sim = null; // 혼자·방장일 때만
let myId = 'me';
let playing = false;
let state = null; // publicState (방장이 보내 준 것 또는 내 Sim 것)
let towersList = [];
let lastVictory = 1;
const remotes = new Map(); // id → { knight, target:[...], meta }
const remotePoses = new Map(); // id → [x,y,z,yaw,bow,speed,air,swing]
const guestEnemies = new Map(); // 손님: id → { id, typeId, hp, dist, flags, net, age }
let pendingFx = [];
let towersChanged = false;

// 판정 쪽에서 나온 일 (효과·알림·튕겨 나가기)
const simHooks = {
  emit(e) { handleFx(e); if (net.role === 'host') pendingFx.push(e); },
  knock(id, dir, big) {
    if (id === myId) { player.applyKnock(dir, big); sfx('bonk'); }
    else net.sendTo(id, { t: 'knock', d: dir, b: big ? 1 : 0 });
  },
};
function handleFx(e) {
  if (!Array.isArray(e)) return;
  switch (e[0]) {
    case 'banner': return showBanner(e[1]);
    case 'sfx': return sfx(e[1]);
    case 'coins':
      Save.addCoins(e[2]); updateCoins(); showBanner('🪙 코인 +' + e[2]);
      return;
    case 'victory':
      lastVictory = e[1];
      if (e[1] > 0) fx.confetti({ x: 0, y: 0, z: 126 });
      return;
    case 'build': sfx('build'); break;
    case 'bonk': sfx('bonk'); break;
  }
  fx.play(e);
}

// ===== 네트워크 =====
const net = new Net({
  onStatus: () => updateNetChip(),
  onJoin(id) {
    if (!sim) return;
    sim.addPlayer(id, {});
    net.sendTo(id, { t: 'welcome', s: sim.publicState(), tw: sim.towersState() });
    sfx('join');
  },
  onLeave(id) {
    if (sim) {
      const p = sim.players.get(id);
      if (p) showBanner(`${p.name} 님이 나갔어요`);
      sim.removePlayer(id);
    }
    dropRemote(id);
    net.broadcast({ t: 'leave', id });
  },
  onData(id, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (net.role === 'host') hostData(id, msg);
    else if (net.role === 'guest') guestData(msg);
  },
  onHostLost(reason) { becomeSolo(reason); },
});

const remoteAnim = new Map(); // 방장: 손님 동작 (속도·공중·휘두르기)
function hostData(id, msg) {
  if (!sim || !sim.players.has(id)) return;
  if (msg.t === 'hello' || msg.t === 'meta') {
    const had = sim.players.get(id).name;
    sim.setMeta(id, msg.meta || {});
    if (msg.t === 'hello') { showBanner(`${sim.players.get(id).name} 님이 들어왔어요!`); sfx('join'); }
    else if (had !== sim.players.get(id).name) towersChanged = true;
  } else if (msg.t === 'pose') {
    sim.setPose(id, msg.p);
    const p = msg.p || {};
    remoteAnim.set(id, { s: +p.s || 0, a: p.a ? 1 : 0, sw: +p.sw || 0 });
  } else if (msg.t === 'act') {
    sim.action(id, msg.m);
  }
}
function guestData(msg) {
  if (msg.t === 'welcome' || msg.t === 's') {
    if (msg.s) { state = msg.s; onState(); }
    if (msg.tw) { towersList = msg.tw; applyTowers(); }
    if (msg.e) readEnemySnapshot(msg.e);
  } else if (msg.t === 'p') {
    if (msg.p) for (const [id, v] of Object.entries(msg.p)) if (id !== myId) remotePoses.set(id, v);
    if (Array.isArray(msg.fx)) for (const e of msg.fx) handleFx(e);
  } else if (msg.t === 'knock') {
    player.applyKnock(msg.d || [1, 0], !!msg.b);
    sfx('bonk');
  } else if (msg.t === 'leave') {
    dropRemote(msg.id);
  }
}
function readEnemySnapshot(a) {
  const seen = new Set();
  for (let i = 0; i + 4 < a.length; i += 5) {
    const id = a[i], dist = a[i + 3] / 8;
    seen.add(id);
    const e = guestEnemies.get(id);
    if (e) { e.hp = a[i + 2] / 255; e.flags = a[i + 4]; e.net = dist; e.age = 0; if (Math.abs(e.dist - dist) > 25) e.dist = dist; }
    else guestEnemies.set(id, { id, typeId: a[i + 1], hp: a[i + 2] / 255, dist, flags: a[i + 4], net: dist, age: 0 });
  }
  for (const id of [...guestEnemies.keys()]) if (!seen.has(id)) guestEnemies.delete(id);
}

// 방장이 나갔거나 연결이 끊김 → 마지막 상태로 혼자 연습을 이어간다
function becomeSolo(reason) {
  const oldId = myId;
  const me = state && state.players ? state.players[oldId] : null;
  net.close();
  sim = state ? Sim.fromState(state, towersList, simHooks) : new Sim(simHooks);
  myId = 'me';
  for (const t of sim.towers) if (t.owner === oldId) t.owner = 'me';
  sim.towersDirty = true;
  sim.addPlayer('me', { name: myName(), color: look.color, hat: look.hat, job: Save.data.job, pet: Save.data.pet, gold: me ? me.g : null, orbs: me ? me.o : null, el: me ? me.el : null });
  for (const id of [...remotes.keys()]) dropRemote(id);
  remotePoses.clear();
  guestEnemies.clear();
  enemyView.clear();
  petView.clear();
  showBanner((reason || '연결이 끊겼어요') + ' — 혼자 연습으로 계속해요');
  updateNetChip();
  show('btn-invite', false);
}

// ===== 시작 화면 =====
function buildLookPickers(colorRowId, hatRowId, nameId) {
  const colorRow = $(colorRowId), hatRow = $(hatRowId), nameIn = $(nameId);
  colorRow.innerHTML = C.KNIGHT_COLORS.map((c) => `<button type="button" data-c="${c}" style="background:${hex(c)}" aria-label="색"></button>`).join('');
  hatRow.innerHTML = C.HATS.map((h) => `<button type="button" data-h="${h.Id}">${esc(h.Name)}</button>`).join('');
  colorRow.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { look.color = +b.dataset.c; lookChanged(); } });
  hatRow.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { look.hat = b.dataset.h; lookChanged(); } });
  nameIn.addEventListener('input', () => { look.name = nameIn.value.slice(0, 10); lookChanged(true); });
}
function markLook() {
  for (const row of ['color-row', 'color-row2']) for (const b of $(row).children) b.classList.toggle('on', +b.dataset.c === look.color);
  for (const row of ['hat-row', 'hat-row2']) for (const b of $(row).children) b.classList.toggle('on', b.dataset.h === look.hat);
  for (const id of ['in-name', 'in-name2']) if (document.activeElement !== $(id)) $(id).value = look.name;
}
let metaTimer = 0;
function myMeta() { return { name: myName(), color: look.color, hat: look.hat, job: Save.data.job, pet: Save.data.pet }; }
function lookChanged(nameOnly) {
  saveLook();
  markLook();
  if (!nameOnly) setKnightLook(myKnight, { color: look.color, hat: look.hat });
  setNameTag(myKnight, myName(), look.color);
  clearTimeout(metaTimer);
  metaTimer = setTimeout(() => {
    const meta = myMeta();
    if (sim) sim.setMeta(myId, meta);
    else if (net.role === 'guest') net.send({ t: 'meta', meta });
  }, 250);
}
buildLookPickers('color-row', 'hat-row', 'in-name');
buildLookPickers('color-row2', 'hat-row2', 'in-name2');
markLook();

const params = new URLSearchParams(location.search);
const roomFromLink = cleanCode(params.get('room'));
if (roomFromLink) {
  show('join-box');
  $('join-code-label').textContent = roomFromLink;
  $('in-code').value = roomFromLink;
}
const startMsg = (t) => { $('start-msg').textContent = t || ''; };
let busy = false;
async function begin(mode, code) {
  if (busy) return;
  busy = true;
  unlockAudio();
  look.name = $('in-name').value.trim().slice(0, 10);
  saveLook();
  setNameTag(myKnight, myName(), look.color);
  const meta = myMeta();
  net.close();
  sim = null;
  try {
    if (mode === 'host') {
      startMsg('방 만드는 중…');
      await net.host();
      myId = net.myId;
      sim = new Sim(simHooks);
      sim.addPlayer(myId, meta);
      enterGame();
      openInvite();
    } else if (mode === 'join') {
      startMsg(`방 ${code} 에 들어가는 중…`);
      await net.join(code);
      myId = net.myId;
      net.send({ t: 'hello', meta });
      enterGame();
    } else {
      myId = 'me';
      sim = new Sim(simHooks);
      sim.addPlayer(myId, meta);
      enterGame();
    }
  } catch (err) {
    console.warn(err);
    const why = (err && err.message) || String(err);
    myId = 'me';
    net.close();
    sim = new Sim(simHooks);
    sim.addPlayer(myId, meta);
    enterGame();
    showBanner(`${why} — 혼자 연습으로 시작해요`);
  } finally { busy = false; startMsg(''); }
}
$('btn-solo').onclick = () => begin('solo');
$('btn-host').onclick = () => begin('host');
$('btn-join').onclick = () => { const c = cleanCode($('in-code').value); if (c.length >= 4) begin('join', c); else startMsg('방 코드를 넣어 주세요'); };
$('in-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btn-join').click(); });
$('btn-join-link').onclick = () => begin('join', roomFromLink);

function enterGame() {
  playing = true;
  show('start', false);
  show('hud', true);
  controls.enabled = true;
  controls.reset();
  player.respawn();
  cam.first = true;
  cam.yaw = 0;
  state = sim ? sim.publicState() : null;
  towersList = sim ? sim.towersState() : [];
  applyTowers();
  guestEnemies.clear();
  enemyView.clear();
  petView.clear();
  for (const id of [...remotes.keys()]) dropRemote(id);
  remotePoses.clear();
  pendingFx = [];
  setWeaponUi(player.weapon);
  updateNetChip();
  show('btn-invite', net.role === 'host');
  onState();
  updateHud();
  sfx('join');
}

// ===== 조작 =====
const controls = new Controls(canvas, {
  onWeapon: (w) => setWeaponUi(w),
  onInteract: () => { if (anyPanelOpen()) closePanels(); else openTowerPanel(); },
  onAttack: (x, y) => doAttack(x, y),
});
function setWeaponUi(w) {
  player.weapon = w;
  setWeapon(myKnight, w);
  $('btn-sword').classList.toggle('on', w === 'Sword');
  $('btn-bow').classList.toggle('on', w === 'Bow');
  show('crosshair', w === 'Bow' && !isTouch && playing);
}
$('btn-sword').onclick = () => setWeaponUi('Sword');
$('btn-bow').onclick = () => setWeaponUi('Bow');

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let lastAttack = -9;
function doAttack(sx, sy) {
  if (!playing) return;
  const w = C.WEAPONS[player.weapon];
  const now = performance.now() / 1000;
  if (now - lastAttack < w.Cooldown) return;
  lastAttack = now;
  let from = null, dir = null;
  if (player.weapon === 'Bow' || sx != null) {
    // 누른 곳(또는 화면 가운데)을 향해 겨눈다
    ndc.set(sx != null ? (sx / innerWidth) * 2 - 1 : 0, sx != null ? -(sy / innerHeight) * 2 + 1 : 0);
    raycaster.setFromCamera(ndc, camera);
    const d = raycaster.ray.direction;
    if (Math.hypot(d.x, d.z) > 0.05) player.yaw = Math.atan2(-d.x, -d.z);
    if (player.weapon === 'Bow') { from = [camera.position.x, camera.position.y, camera.position.z]; dir = [d.x, d.y, d.z]; }
  }
  player.swing = 1;
  sfx(player.weapon === 'Bow' ? 'bow' : 'swing');
  sendPoseNow();
  sendAct({ a: 'attack', w: player.weapon, from, dir });
}
function sendAct(m) {
  if (sim) { sim.setPose(myId, poseOf()); sim.action(myId, m); }
  else if (net.role === 'guest') net.send({ t: 'act', m });
}
function poseOf() {
  return { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, w: player.weapon, s: player.speed01, a: player.onGround ? 0 : 1, sw: player.swing };
}
function sendPoseNow() { if (net.role === 'guest') net.send({ t: 'pose', p: roundPose(poseOf()) }); }
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
function roundPose(p) { return { x: r1(p.x), y: r1(p.y), z: r1(p.z), yaw: r2(p.yaw), w: p.w, s: r2(p.s), a: p.a, sw: r2(p.sw) }; }

// 소리 잠금 풀기 (브라우저는 처음 누를 때까지 소리를 막는다)
addEventListener('pointerdown', unlockAudio, { once: false, passive: true });
addEventListener('keydown', unlockAudio);

// ===== 창 (타워·원소·초대·꾸미기·도움말·승리) =====
const MODALS = ['panel-tower', 'panel-element', 'panel-invite', 'panel-look', 'panel-help', 'panel-jobs', 'panel-pets'];
function openPanel(id) { closePanels(); show(id); show('modal-back'); }
function closePanels() { for (const id of MODALS) show(id, false); show('modal-back', false); }
function anyPanelOpen() { return MODALS.some((id) => !$(id).classList.contains('hidden')); }
$('modal-back').onclick = closePanels;
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = closePanels));
$('btn-help').onclick = () => openPanel('panel-help');
$('btn-look').onclick = () => { markLook(); openPanel('panel-look'); };

// ===== 코인 · 직업 · 펫 =====
function updateCoins() {
  const n = Save.coins();
  $('chip-coins').querySelector('b').textContent = n;
  $('jobs-coins').textContent = `🪙 ${n}`;
  $('pets-coins').textContent = `🪙 ${n}`;
  $('start-coins').textContent = `🪙 코인 ${n}`;
}
// 직업이 바뀌면 내 3D 모형을 다시 그린다 (자리·방향은 그대로)
function refreshMyKnightLook() {
  if (myKnight.userData.job === (Save.data.job || C.START_JOB)) return;
  const k = buildKnight({ color: look.color, hat: look.hat, name: myName(), job: Save.data.job });
  k.position.copy(myKnight.position);
  k.rotation.y = myKnight.rotation.y;
  scene.remove(myKnight);
  scene.add(k);
  myKnight = k;
  setWeapon(myKnight, player.weapon);
  setNameTag(myKnight, myName(), look.color);
}
function shopButton(has, on, cost) {
  if (on) return '<span class="cost">✔ 장착 중</span>';
  if (has) return '<span class="cost">장착하기</span>';
  return `<span class="cost${Save.coins() < cost ? ' off' : ''}">💰 ${cost} 구매</span>`;
}
function renderJobs() {
  $('job-grid').innerHTML = C.JOBS.map((j) => {
    const has = Save.hasJob(j.Id), on = Save.data.job === j.Id;
    return `<button type="button" class="tcard${on ? ' on' : ''}" data-id="${j.Id}"><span class="dot" style="background:${hex(j.Color)}"></span>`
      + `<span class="big">${j.Emoji} ${esc(j.Name)}</span><small>${esc(j.Desc)}</small>${shopButton(has, on, j.Cost)}</button>`;
  }).join('');
  updateCoins();
}
function renderPets() {
  $('pet-grid').innerHTML = C.PETS.map((p) => {
    const has = Save.hasPet(p.Id), on = Save.data.pet === p.Id;
    return `<button type="button" class="tcard${on ? ' on' : ''}" data-id="${p.Id}"><span class="dot" style="background:${hex(p.Color)}"></span>`
      + `<span class="big">${p.Emoji} ${esc(p.Name)}</span><small>${esc(p.Desc)} · ${p.Interval}초마다</small>${shopButton(has, on, p.Cost)}</button>`;
  }).join('');
  $('btn-pet-rest').classList.toggle('off', !Save.data.pet);
  updateCoins();
}
// 직업·펫이 바뀌면 모두에게 알린다
function shareMeta() {
  const meta = myMeta();
  if (sim) sim.setMeta(myId, meta);
  else if (net.role === 'guest') net.send({ t: 'meta', meta });
}
$('btn-jobs').onclick = () => { renderJobs(); openPanel('panel-jobs'); };
$('btn-pets').onclick = () => { renderPets(); openPanel('panel-pets'); };
$('job-grid').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-id]');
  if (!b) return;
  const id = b.dataset.id;
  if (Save.data.job === id) return;
  if (!Save.hasJob(id)) {
    if (!Save.buyJob(id)) { showBanner('코인이 부족해요'); return; }
    showBanner('새 직업을 얻었어요!');
  }
  Save.equipJob(id);
  updateCoins(); renderJobs(); refreshMyKnightLook(); shareMeta();
});
$('pet-grid').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-id]');
  if (!b) return;
  const id = b.dataset.id;
  if (Save.data.pet === id) return;
  if (!Save.hasPet(id)) {
    if (!Save.buyPet(id)) { showBanner('코인이 부족해요'); return; }
    showBanner('새 펫을 얻었어요!');
  }
  Save.equipPet(id);
  updateCoins(); renderPets(); shareMeta();
});
$('btn-pet-rest').onclick = () => {
  if (!Save.data.pet) return;
  Save.restPet();
  updateCoins(); renderPets(); shareMeta();
};
updateCoins();
$('btn-sound').onclick = () => { unlockAudio(); toggleMute(); $('btn-sound').textContent = isMuted() ? '🔇' : '🔊'; };
$('btn-sound').textContent = isMuted() ? '🔇' : '🔊';
$('btn-start-now').onclick = () => sendAct({ a: 'start' });

// 초대
function openInvite() {
  if (net.role !== 'host') return;
  $('invite-code').textContent = net.code;
  $('invite-link').value = net.inviteLink();
  $('copy-msg').textContent = '';
  show('btn-share', !!navigator.share);
  openPanel('panel-invite');
}
$('btn-invite').onclick = openInvite;
$('btn-copy').onclick = async () => {
  const link = net.inviteLink();
  let ok = false;
  try { await navigator.clipboard.writeText(link); ok = true; } catch {}
  if (!ok) { const inp = $('invite-link'); inp.focus(); inp.select(); try { ok = document.execCommand('copy'); } catch {} }
  $('copy-msg').textContent = ok ? '복사했어요! 친구에게 붙여 넣어 보내 주세요 📨' : '위 링크를 길게 눌러 복사해 주세요';
};
$('btn-share').onclick = () => { navigator.share({ title: '원소 기사단', text: '같이 성을 지키자! 방 코드 ' + net.code, url: net.inviteLink() }).catch(() => {}); };

// 원소
$('btn-orb').onclick = () => {
  const me = myData();
  $('element-grid').innerHTML = C.ELEMENTS.map((el) => {
    const n = (me && me.el && me.el[el.Id]) || 0;
    return `<button class="tcard${me && me.o > 0 ? '' : ' off'}" data-el="${el.Id}"><span class="dot" style="background:${hex(el.Color)}"></span>${el.Emoji} ${esc(el.Name)}<small>${n ? '가진 것 ' + n : '새로 고르기'}</small></button>`;
  }).join('');
  openPanel('panel-element');
};
$('element-grid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-el]');
  const me = myData();
  if (!b || !me || me.o <= 0) return;
  sendAct({ a: 'element', id: b.dataset.el });
  sfx('orb');
  closePanels();
});

// 타워
// 펫 목록: 나 + 다른 사람 (state.players[id].pt). 장식만 — 특기 판정은 sim.js
function petList() {
  const list = [];
  const ps = state && state.players;
  if (!ps) return list;
  const mine = ps[myId] && ps[myId].pt;
  if (mine) list.push({ id: myId, petId: mine, x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, moving: player.speed01 > 0.05 });
  for (const [id, d] of Object.entries(ps)) {
    if (id === myId || !d || !d.pt) continue;
    const v = remotePoses.get(id);
    if (!v) continue;
    list.push({ id, petId: d.pt, x: v[0], y: v[1], z: v[2], yaw: v[3], moving: (v[5] || 0) > 0.05 });
  }
  return list;
}
function myData() { return state && state.players ? state.players[myId] : null; }
function nearPad() {
  if (!state) return -1;
  const open = C.padsOpen(state.pads || 0);
  let best = -1, bestD = C.BUILD_REACH;
  for (let i = 0; i < open; i++) {
    const [x, z] = C.ALL_PADS[i];
    const d = Math.hypot(player.pos.x - x, player.pos.z - z);
    if (d <= bestD) { best = i; bestD = d; }
  }
  return best;
}
const hasEl = (me, id) => !!(me && me.el && me.el[id] > 0);
function card(def, cost, label, action, can) {
  const info = `공격 ${Math.round(def.Damage)} · 거리 ${def.Range}${def.Air ? ' · 하늘 ✓' : ''}`;
  return `<button class="tcard${can ? '' : ' off'}" data-act="${action}" data-kind="${def.Id}"><span class="dot" style="background:${hex(def.Color)}"></span>${esc(label || def.Name)}<small>💰${cost} · ${info}</small></button>`;
}
let panelPad = -1;
function openTowerPanel() {
  const i = nearPad();
  if (i < 0) { showBanner('빛나는 타워 자리 가까이 가요'); return; }
  panelPad = i;
  const me = myData();
  const gold = me ? me.g : 0;
  const t = towersList.find((x) => x[0] === i);
  let html = '';
  if (!t) {
    const list = Object.values(C.TOWERS).filter((d) => d.Needs.length < 3 && d.Needs.every((n) => hasEl(me, n))).sort((a, b) => a.Order - b.Order);
    html = `<h2>🏰 타워 짓기 <small class="tiny">💰 ${gold}</small></h2><div class="grid3">${list.map((d) => card(d, d.Cost, '', 'build', gold >= d.Cost)).join('')}</div>`;
    if (!list.some((d) => d.Needs.length)) html += '<p class="tiny">🔮 원소 구슬로 원소를 고르면 불·물·땅·바람·빛·어둠 타워도 지을 수 있어요!</p>';
  } else {
    const [, kind, level, owner, ownerName] = t;
    const def = C.TOWERS[kind];
    html = `<h2>${esc(def.Name)} ${'★'.repeat(level)} <small class="tiny">${esc(ownerName)} · 💰 ${gold}</small></h2>`;
    if (owner === myId) {
      let cards = '';
      if (level < C.TOWER_MAX_LEVEL) { const c = C.upgradeCost(def, level + 1); cards += card(def, c, `⬆ ${level + 1}단계로 강화`, 'upgrade', gold >= c); }
      for (const to of C.evolutions(kind)) {
        if (!to.Needs.every((n) => hasEl(me, n))) continue;
        const c = C.evolveCost(def, to, level);
        cards += card(to, c, `✨ ${to.Name}(으)로 진화`, 'evolve', gold >= c);
      }
      cards += `<button class="tcard" data-act="sell" data-kind="${kind}"><span class="dot" style="background:#ccc"></span>💸 팔기<small>쓴 금화의 ${Math.round(C.SELL_REFUND * 100)}% 돌려받기</small></button>`;
      html += `<div class="grid3">${cards}</div>`;
    } else {
      html += '<p class="tiny">친구가 지은 타워예요. 지은 사람만 강화하거나 팔 수 있어요.</p>';
    }
  }
  html += '<button class="btn close" data-close>닫기</button>';
  const p = $('panel-tower');
  p.innerHTML = html;
  p.querySelector('[data-close]').onclick = closePanels;
  openPanel('panel-tower');
}
$('panel-tower').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.classList.contains('off') || panelPad < 0) return;
  sendAct({ a: b.dataset.act, i: panelPad, kind: b.dataset.kind });
  closePanels();
});
$('btn-build').onclick = openTowerPanel;

// 승리·투표
let victoryOpen = false;
function renderVictory() {
  const s = state;
  $('victory-title').textContent = lastVictory > 0 ? `🎉 ${lastVictory}웨이브까지 지켜 냈어요!` : '😢 같은 웨이브에서 세 번 졌어요';
  $('victory-sub').textContent = '다음에 어떻게 할지 골라요. 가장 많이 고른 쪽으로 가요!';
  const votes = s.votes || [];
  let html = '';
  if (s.nextGoal) html += `<button class="btn green" data-vote="4">▶ 계속 (${s.nextGoal}웨이브까지) <small>${votes[4] || 0}표</small></button>`;
  C.DIFFICULTIES.forEach((d, k) => {
    html += `<button class="btn" style="background:${hex(d.Color)}" data-vote="${k + 1}">🔁 ${esc(d.Name)} — 처음부터<br><small>${esc(d.Desc)} · ${votes[k + 1] || 0}표</small></button>`;
  });
  $('victory-buttons').innerHTML = html;
  $('victory-timer').textContent = `${Math.max(0, Math.ceil(s.timer))}초 뒤에 정해져요`;
}
$('victory-buttons').addEventListener('click', (e) => {
  const b = e.target.closest('[data-vote]');
  if (!b) return;
  sendAct({ a: 'vote', i: +b.dataset.vote });
  $('victory-sub').textContent = '골랐어요! 다른 친구를 기다려요…';
});

// ===== 화면 위 정보 =====
const bannerBox = $('banner');
function showBanner(text) {
  const d = document.createElement('div');
  d.textContent = text;
  bannerBox.appendChild(d);
  while (bannerBox.children.length > 3) bannerBox.firstChild.remove();
  setTimeout(() => d.remove(), 3200);
}
function updateNetChip() {
  const chip = $('net-chip');
  chip.classList.toggle('lost', false);
  if (net.role === 'host') chip.textContent = `🏠 방 ${net.code} · 👥 ${net.count}명`;
  else if (net.role === 'guest') chip.textContent = `🔗 방 ${net.code} · 👥 ${state && state.players ? Object.keys(state.players).length : 1}명`;
  else chip.textContent = '🛡️ 혼자 연습';
}
const chipB = (id) => $(id).querySelector('b');
function onState() {
  if (!state) return;
  world.setOpenPads(C.padsOpen(state.pads || 0));
  // 사람 목록에서 빠진 친구는 지운다
  if (state.players) for (const id of [...remotes.keys()]) if (!state.players[id]) dropRemote(id);
  const vic = state.phase === 'Victory';
  if (vic && !victoryOpen) { victoryOpen = true; show('panel-victory'); }
  if (!vic && victoryOpen) { victoryOpen = false; show('panel-victory', false); }
  if (vic) renderVictory();
}
function updateHud() {
  if (!state) { chipB('chip-wave').textContent = '…'; return; }
  const me = myData();
  chipB('chip-wave').textContent = `${state.wave} / ${state.goal}`;
  chipB('chip-hearts').textContent = state.hearts;
  chipB('chip-gold').textContent = me ? me.g : 0;
  chipB('chip-orbs').textContent = me ? me.o : 0;
  chipB('chip-alive').textContent = state.alive;
  chipB('chip-coins').textContent = Save.coins();
  const brk = state.phase === 'Break';
  show('timerbar', brk);
  if (brk) $('timer-text').textContent = `다음 웨이브까지 ${Math.max(0, Math.ceil(state.timer))}초`;
  show('btn-orb', !!me && me.o > 0);
  show('btn-build', nearPad() >= 0);
  updateNetChip();
}

// 작은 지도
const mini = $('minimap').getContext('2d');
function drawMinimap() {
  const S = 160 / 360, X = (x) => (x + 180) * S, Z = (z) => (z + 180) * S;
  mini.clearRect(0, 0, 160, 160);
  mini.fillStyle = 'rgba(110,200,90,0.85)';
  mini.fillRect(0, 0, 160, 160);
  mini.strokeStyle = '#ebcd8c';
  mini.lineWidth = C.PATH_WIDTH * S;
  mini.lineJoin = 'round';
  mini.beginPath();
  C.PATH.forEach(([x, z], i) => (i ? mini.lineTo(X(x), Z(z)) : mini.moveTo(X(x), Z(z))));
  mini.stroke();
  const open = state ? C.padsOpen(state.pads || 0) : C.PADS.length;
  for (let i = 0; i < open; i++) {
    const [x, z] = C.ALL_PADS[i];
    const t = towersList.find((q) => q[0] === i);
    mini.fillStyle = t ? hex(C.TOWERS[t[1]].Color) : 'rgba(255,255,255,0.6)';
    mini.fillRect(X(x) - 2.5, Z(z) - 2.5, 5, 5);
  }
  mini.fillStyle = '#c050ff';
  for (const e of currentEnemies) {
    const [x, z] = pathAtSafe(e.dist);
    mini.fillRect(X(x) - 1.5, Z(z) - 1.5, 3, 3);
  }
  for (const [, r] of remotes) { mini.fillStyle = hex(r.meta.c); mini.beginPath(); mini.arc(X(r.knight.position.x), Z(r.knight.position.z), 3, 0, 7); mini.fill(); }
  mini.fillStyle = '#fff';
  mini.strokeStyle = '#322850';
  mini.lineWidth = 2;
  mini.beginPath(); mini.arc(X(player.pos.x), Z(player.pos.z), 4, 0, 7); mini.fill(); mini.stroke();
}
const pathAtSafe = (d) => pathAt(Math.max(0, Math.min(pathLength, d)));

// ===== 다른 사람 기사 =====
function dropRemote(id) {
  const r = remotes.get(id);
  if (r) { scene.remove(r.knight); remotes.delete(id); }
  remotePoses.delete(id);
  remoteAnim.delete(id);
}
function updateRemotes(dt) {
  if (!state || !state.players) return;
  for (const [id, pose] of remotePoses) {
    if (id === myId) continue;
    const meta = state.players[id];
    if (!meta) continue;
    let r = remotes.get(id);
    if (!r) {
      const knight = buildKnight({ color: meta.c, hat: meta.h, name: meta.n, job: meta.j || C.START_JOB });
      knight.position.set(pose[0], pose[1], pose[2]);
      scene.add(knight);
      r = { knight, meta: { ...meta } };
      remotes.set(id, r);
    }
    if ((r.meta.j || C.START_JOB) !== (meta.j || C.START_JOB)) { // 직업이 바뀌면 다시 만든다
      const old = r.knight;
      const knight = buildKnight({ color: meta.c, hat: meta.h, name: meta.n, job: meta.j || C.START_JOB });
      knight.position.copy(old.position);
      knight.rotation.y = old.rotation.y;
      scene.remove(old);
      scene.add(knight);
      r.knight = knight; // userData.weapon 이 비어 있어 아래에서 현재 무기를 다시 입힌다
    }
    if (r.meta.c !== meta.c || r.meta.h !== meta.h) setKnightLook(r.knight, { color: meta.c, hat: meta.h });
    if (r.meta.n !== meta.n || r.meta.c !== meta.c) setNameTag(r.knight, meta.n, meta.c);
    r.meta = { ...meta };
    const k = r.knight;
    const far = Math.hypot(pose[0] - k.position.x, pose[2] - k.position.z) > 30;
    const f = far ? 1 : Math.min(1, dt * 12);
    k.position.x += (pose[0] - k.position.x) * f;
    k.position.y += (pose[1] - k.position.y) * f;
    k.position.z += (pose[2] - k.position.z) * f;
    let d = pose[3] - k.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    k.rotation.y += d * f;
    const weapon = pose[4] ? 'Bow' : 'Sword';
    if (k.userData.weapon !== weapon) { k.userData.weapon = weapon; setWeapon(k, weapon); }
    animateKnight(k, { speed: pose[5] || 0, air: !!pose[6], swing: pose[7] || 0, weapon, t: clock }, dt);
  }
}
// 방장: 모두의 위치 묶음
function hostPoses() {
  const out = {};
  for (const p of sim.players.values()) {
    const a = p.id === myId ? { s: player.speed01, a: player.onGround ? 0 : 1, sw: player.swing } : remoteAnim.get(p.id) || { s: 0, a: 0, sw: 0 };
    out[p.id] = [r1(p.pose.x), r1(p.pose.y), r1(p.pose.z), r2(p.pose.yaw), p.weapon === 'Bow' ? 1 : 0, r2(a.s), a.a, r2(a.sw)];
  }
  return out;
}

function applyTowers() { towerView.sync(towersList); }

// ===== 몬스터 목록 (그리기용) =====
let currentEnemies = [];
function enemiesFromSim() {
  const a = sim.enemySnapshot(), out = [];
  for (let i = 0; i + 4 < a.length; i += 5) out.push({ id: a[i], typeId: a[i + 1], hp: a[i + 2] / 255, dist: a[i + 3] / 8, flags: a[i + 4] });
  return out;
}
function enemiesFromGuest(dt) {
  const out = [];
  for (const e of guestEnemies.values()) {
    const def = C.ENEMY_BY_ID[e.typeId];
    if (!def) continue;
    const stop = (e.flags & 2) || (e.flags & 16);
    const sp = stop ? 0 : def.Speed * (e.flags & 1 ? 0.6 : 1);
    e.age += dt;
    const predicted = e.net + sp * Math.min(e.age, 0.5);
    e.dist += (predicted - e.dist) * Math.min(1, dt * 8);
    out.push(e);
  }
  return out;
}

// ===== 매 프레임 =====
let last = performance.now();
let clock = 0;
let hudT = 0, stateT = 0, poseT = 0, snapT = 0, checkT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  clock += dt;

  if (playing) {
    const move = controls.read();
    const camIn = controls.takeCamera();
    player.update(dt, move, controls.jumpHeld, cam.yaw);
    if (player.pos.y < -30 || !isFinite(player.pos.x)) player.respawn(); // 떨어지면 다시 태어나기
    if (controls.attackHeld) doAttack();
    cam.update(dt, player.pos, camIn);
  } else {
    cam.update(dt, player.pos, [dt * 0.08, 0, 0]); // 시작 화면: 천천히 둘러보기
  }
  myKnight.position.set(player.pos.x, player.pos.y, player.pos.z);
  myKnight.rotation.y = player.yaw;
  animateKnight(myKnight, { speed: player.speed01, air: !player.onGround, swing: player.swing, weapon: player.weapon, t: clock }, dt);

  // 판정 (혼자·방장)
  if (sim) {
    sim.setPose(myId, poseOf());
    sim.update(dt);
    if (sim.towersDirty) { sim.towersDirty = false; towersList = sim.towersState(); applyTowers(); towersChanged = true; }
    stateT += dt;
    if (stateT >= 0.1) { stateT = 0; state = sim.publicState(); onState(); }
    currentEnemies = enemiesFromSim();
    if (net.role === 'host') {
      const all = hostPoses();
      for (const id of Object.keys(all)) if (id !== myId) remotePoses.set(id, all[id]);
    }
  } else if (net.role === 'guest') {
    currentEnemies = enemiesFromGuest(dt);
  } else {
    currentEnemies = [];
  }

  // 네트워크 보내기
  poseT += dt; snapT += dt;
  if (net.role === 'host' && sim) {
    if (poseT >= 1 / C.NET_RATE) { poseT = 0; net.broadcast({ t: 'p', p: hostPoses(), fx: pendingFx }); pendingFx = []; }
    if (snapT >= 1 / C.SNAPSHOT_RATE) {
      snapT = 0;
      const msg = { t: 's', s: sim.publicState(), e: sim.enemySnapshot() };
      if (towersChanged) { msg.tw = towersList; towersChanged = false; }
      net.broadcast(msg);
    }
  } else if (net.role === 'guest') {
    pendingFx = [];
    if (poseT >= 1 / C.NET_RATE) { poseT = 0; sendPoseNow(); }
    checkT += dt;
    if (checkT >= 1) { checkT = 0; net.checkHost(); }
  } else {
    pendingFx = [];
    towersChanged = false;
  }

  enemyView.sync(currentEnemies, dt, clock, camera);
  petView.sync(petList(), dt, clock);
  updateRemotes(dt);
  world.update(dt, clock);
  towerView.update(clock);
  fx.update(dt);

  hudT += dt;
  if (playing && hudT >= 0.1) { hudT = 0; updateHud(); drawMinimap(); }
  renderer.render(scene, camera);
}

// 준비 끝: 불러오는 화면을 닫고 시작 화면을 보여 준다
show('loading', false);
$('loading').style.display = 'none';
requestAnimationFrame(frame);
// 초대 링크로 왔고 이름이 저장돼 있으면 바로 친구 방에 들어간다
if (roomFromLink && hadSavedName) begin('join', roomFromLink);
else if (!look.name) $('in-name').focus();
