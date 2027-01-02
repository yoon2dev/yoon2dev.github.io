// 조작: PC(WASD/방향키, Space 점프, 마우스 끌기로 시점, 휠 줌, 클릭·F 공격, 1·2 무기, E 타워)
// 휴대폰(왼쪽 아래 조이스틱, 오른쪽 큰 점프·공격 버튼, 화면 밀기로 시점, 여러 손가락 동시에)
export class Controls {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.keys = new Set();
    this.move = { x: 0, y: 0 };
    this.joy = { x: 0, y: 0 };
    this.camDX = 0;
    this.camDY = 0;
    this.zoom = 0;
    this.jumpHeld = false;
    this.attackHeld = false;
    this.enabled = false; // 시작 화면에서는 끈다
    this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.pointers = new Map();
    this.bindKeys();
    this.bindPointer();
    this.bindTouchUi();
  }
  bindKeys() {
    const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    addEventListener('keydown', (e) => {
      if (typing(e) || !this.enabled) return;
      const k = e.code;
      this.keys.add(k);
      if (k === 'Space') { this.jumpHeld = true; e.preventDefault(); }
      if (k === 'KeyF') this.attackHeld = true;
      if (k === 'Digit1') this.hooks.onWeapon('Sword');
      if (k === 'Digit2') this.hooks.onWeapon('Bow');
      if (k === 'KeyE') this.hooks.onInteract();
      if (k.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.jumpHeld = false;
      if (e.code === 'KeyF') this.attackHeld = false;
    });
    addEventListener('blur', () => { this.keys.clear(); this.jumpHeld = false; this.attackHeld = false; this.joy.x = this.joy.y = 0; });
  }
  bindPointer() {
    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      c.setPointerCapture(e.pointerId);
      const touch = e.pointerType !== 'mouse';
      const joyZone = touch && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.35 && !this.joyId;
      const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), joy: joyZone, moved: 0 };
      this.pointers.set(e.pointerId, p);
      if (joyZone) { this.joyId = e.pointerId; this.showJoy(e.clientX, e.clientY); }
    });
    c.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.joy) {
        const R = 55;
        let jx = (e.clientX - p.sx) / R, jy = (e.clientY - p.sy) / R;
        const m = Math.hypot(jx, jy);
        if (m > 1) { jx /= m; jy /= m; }
        this.joy.x = jx; this.joy.y = -jy;
        this.knob.style.transform = `translate(${jx * R}px, ${jy * R}px)`;
      } else {
        const k = e.pointerType === 'mouse' ? 0.0045 : 0.007;
        this.camDX += dx * k;
        this.camDY += dy * k;
      }
    });
    const end = (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      this.pointers.delete(e.pointerId);
      if (p.joy) { this.joyId = null; this.joy.x = this.joy.y = 0; this.hideJoy(); return; }
      // 거의 안 움직이고 짧게 누르면 '클릭' → 그곳을 향해 공격 (원본: 누른 곳으로 활 조준)
      if (e.type === 'pointerup' && p.moved < 8 && performance.now() - p.t < 350 && e.pointerType === 'mouse' && e.button === 0) {
        this.hooks.onAttack(e.clientX, e.clientY);
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }
  bindTouchUi() {
    this.joyBase = document.getElementById('joy');
    this.knob = document.getElementById('joy-knob');
    const hold = (id, on, off) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('down'); on(); });
      const up = (e) => { el.classList.remove('down'); off && off(); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
    };
    hold('btn-jump', () => (this.jumpHeld = true), () => (this.jumpHeld = false));
    hold('btn-attack', () => (this.attackHeld = true), () => (this.attackHeld = false));
  }
  showJoy(x, y) {
    if (!this.joyBase) return;
    this.joyBase.style.left = x + 'px';
    this.joyBase.style.top = y + 'px';
    this.joyBase.classList.add('on');
    this.knob.style.transform = 'translate(0,0)';
  }
  hideJoy() { if (this.joyBase) this.joyBase.classList.remove('on'); }
  // 매 프레임: 이동 방향 (x 오른쪽, y 앞)
  read() {
    const k = this.keys;
    let x = 0, y = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; }
    else { x = this.joy.x; y = this.joy.y; }
    this.move.x = x; this.move.y = y;
    return this.move;
  }
  takeCamera() { const r = [this.camDX, this.camDY, this.zoom]; this.camDX = this.camDY = this.zoom = 0; return r; }
  reset() { this.keys.clear(); this.jumpHeld = false; this.attackHeld = false; this.joy.x = this.joy.y = 0; this.hideJoy(); this.pointers.clear(); this.joyId = null; }
}
