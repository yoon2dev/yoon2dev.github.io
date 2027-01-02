// 무료 실시간 멀티: PeerJS(WebRTC P2P). 서버비 0원.
// - 방장: 피어 ID 를 'wonso-tower-<방코드>' 로 연다 → 손님들이 이 ID 로 바로 접속한다 (별 모양 연결, 방장이 중계).
// - 손님: ?room=코드 링크로 들어오면 그 ID 에 접속한다.
// - 서로 찾는 일(시그널링)만 PeerJS 공용 무료 서버가 하고, 게임 데이터는 브라우저끼리 직접 오간다.
// - PeerJS 를 못 불러오거나 연결이 실패해도 게임은 멈추지 않는다 (혼자 연습으로 넘어감).
import * as C from './config.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 는 뺐다
export const makeCode = (n = 5) => Array.from({ length: n }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const PEER_OPTS = {
  debug: 1,
  config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
};

export class Net {
  constructor(hooks) {
    this.hooks = hooks; // onStatus(kind,text) onJoin(id) onLeave(id) onData(id,msg) onHostLost(reason)
    this.role = 'solo';
    this.peer = null;
    this.conns = new Map(); // 방장: 손님 id → 연결
    this.hostConn = null; // 손님: 방장 연결
    this.code = '';
    this.myId = 'me';
    this.lastHostMsg = 0;
  }
  static available() { return typeof window.Peer === 'function'; }
  status(kind, text) { this.hooks.onStatus && this.hooks.onStatus(kind, text); }

  // ===== 방장 =====
  host(tries = 3) {
    return new Promise((resolve, reject) => {
      if (!Net.available()) return reject(new Error('PeerJS 를 불러오지 못했어요'));
      const code = makeCode();
      this.status('connecting', '방 만드는 중…');
      const peer = new window.Peer(C.PEER_PREFIX + code, PEER_OPTS);
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; peer.destroy(); reject(new Error('연결 서버가 대답하지 않아요')); } }, 12000);
      peer.on('open', (id) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.peer = peer;
        this.role = 'host';
        this.code = code;
        this.myId = id;
        this.status('host', '');
        resolve(code);
      });
      peer.on('connection', (conn) => this.acceptGuest(conn));
      peer.on('disconnected', () => {
        // 시그널링 서버와만 끊긴 것. 이미 들어온 손님과의 연결은 그대로다 → 새 손님을 위해 다시 붙는다
        if (this.role === 'host' && !peer.destroyed) { this.status('connecting', '연결 다시 잇는 중…'); setTimeout(() => { try { peer.reconnect(); } catch {} }, 1500); }
      });
      peer.on('open', () => { if (this.role === 'host') this.status('host', ''); });
      peer.on('error', (err) => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          peer.destroy();
          if (err.type === 'unavailable-id' && tries > 1) return this.host(tries - 1).then(resolve, reject); // 같은 방 코드가 이미 있으면 새 코드로
          return reject(err);
        }
        console.warn('[PeerJS 방장]', err.type, err);
      });
    });
  }
  acceptGuest(conn) {
    conn.on('open', () => {
      if (this.conns.size >= C.MAX_PLAYERS - 1) {
        conn.send({ t: 'full' });
        setTimeout(() => conn.close(), 500);
        return;
      }
      this.conns.set(conn.peer, conn);
      this.hooks.onJoin && this.hooks.onJoin(conn.peer);
    });
    conn.on('data', (msg) => this.hooks.onData && this.hooks.onData(conn.peer, msg));
    const gone = () => {
      if (!this.conns.has(conn.peer)) return;
      this.conns.delete(conn.peer);
      this.hooks.onLeave && this.hooks.onLeave(conn.peer);
    };
    conn.on('close', gone);
    conn.on('error', gone);
    // WebRTC 끊김을 늦게 알아채는 브라우저가 있어 연결 상태도 본다
    setTimeout(() => { const pc = conn.peerConnection; if (pc) pc.addEventListener('iceconnectionstatechange', () => { if (['failed', 'closed'].includes(pc.iceConnectionState)) gone(); }); }, 0);
  }
  broadcast(msg, except) {
    for (const [id, c] of this.conns) if (id !== except && c.open) { try { c.send(msg); } catch {} }
  }
  sendTo(id, msg) { const c = this.conns.get(id); if (c && c.open) { try { c.send(msg); } catch {} } }

  // ===== 손님 =====
  join(code) {
    return new Promise((resolve, reject) => {
      if (!Net.available()) return reject(new Error('PeerJS 를 불러오지 못했어요'));
      this.status('connecting', `방 ${code} 에 들어가는 중…`);
      const peer = new window.Peer(PEER_OPTS);
      let done = false;
      const fail = (e) => { if (done) return; done = true; clearTimeout(timer); try { peer.destroy(); } catch {} reject(e); };
      const timer = setTimeout(() => fail(new Error('방에 연결하지 못했어요 (시간 초과)')), 15000);
      peer.on('open', (myId) => {
        const conn = peer.connect(C.PEER_PREFIX + code, { reliable: true, serialization: 'json' });
        conn.on('open', () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          this.peer = peer;
          this.hostConn = conn;
          this.role = 'guest';
          this.code = code;
          this.myId = myId;
          this.lastHostMsg = performance.now();
          this.status('guest', '');
          resolve();
        });
        conn.on('data', (msg) => {
          this.lastHostMsg = performance.now();
          if (msg && msg.t === 'full') { this.hostLost('방이 꽉 찼어요 (최대 ' + C.MAX_PLAYERS + '명)'); return; }
          this.hooks.onData && this.hooks.onData('host', msg);
        });
        conn.on('close', () => this.hostLost('방장과 연결이 끊겼어요'));
        conn.on('error', () => this.hostLost('방장과 연결이 끊겼어요'));
      });
      peer.on('error', (err) => {
        if (!done) return fail(err.type === 'peer-unavailable' ? new Error(`방 ${code} 을(를) 찾지 못했어요`) : err);
        if (err.type === 'peer-unavailable') return;
        console.warn('[PeerJS 손님]', err.type, err);
      });
    });
  }
  send(msg) { if (this.hostConn && this.hostConn.open) { try { this.hostConn.send(msg); } catch {} } }
  // 손님: 방장이 한동안 말이 없으면 끊긴 것으로 본다
  checkHost() {
    if (this.role === 'guest' && performance.now() - this.lastHostMsg > 8000) this.hostLost('방장의 대답이 없어요');
  }
  hostLost(reason) {
    if (this.role !== 'guest') return;
    this.role = 'solo';
    try { this.hostConn && this.hostConn.close(); } catch {}
    try { this.peer && this.peer.destroy(); } catch {}
    this.hostConn = null;
    this.peer = null;
    this.status('lost', reason);
    this.hooks.onHostLost && this.hooks.onHostLost(reason);
  }
  close() {
    try { this.peer && this.peer.destroy(); } catch {}
    this.peer = null;
    this.conns.clear();
    this.hostConn = null;
    this.role = 'solo';
  }
  get count() { return this.role === 'host' ? this.conns.size + 1 : 0; }
  inviteLink() { return location.origin + location.pathname + '?room=' + this.code; }
}
