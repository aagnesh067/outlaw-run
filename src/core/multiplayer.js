// =============================================================================
// WASTELAND RUN — Real Cross-PC Online Multiplayer via WebRTC Room Codes
// Uses PeerJS signaling broker + direct P2P WebRTC DataChannel (~20Hz sync).
// Friends on separate PCs simply share a 6-character Room Code and race live!
// =============================================================================
import { Peer } from 'peerjs';

const PEER_PREFIX = 'wastelandrun-gsc-';

function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export class OnlineMultiplayer {
  constructor(callbacks = {}) {
    this.peer = null;
    this.conn = null;
    this.role = null;       // 'host' | 'guest' | null
    this.roomCode = null;
    this.connected = false;
    this.remoteState = null;
    this.remoteCarChoice = 'razor';
    this.sendTimer = 0;
    this.onStatus = callbacks.onStatus || (() => {});
    this.onConnected = callbacks.onConnected || (() => {});
    this.onStartRace = callbacks.onStartRace || (() => {});
    this.onDisconnect = callbacks.onDisconnect || (() => {});
  }

  hostRoom(localCarChoice = 'razor') {
    this.disconnect();
    this.role = 'host';
    this.roomCode = makeRoomCode();
    this.localCarChoice = localCarChoice;
    this.onStatus(`Creating room ${this.roomCode}...`, 'pending');

    try {
      this.peer = new Peer(PEER_PREFIX + this.roomCode);
    } catch (err) {
      this.onStatus(`WebRTC error: ${err.message}`, 'error');
      return null;
    }

    this.peer.on('open', () => {
      this.onStatus(`Room ready! Share code: ${this.roomCode} — waiting for friend...`, 'waiting');
    });
    this.peer.on('connection', conn => {
      if (this.conn) { conn.close(); return; }
      this._wireConnection(conn);
    });
    this.peer.on('error', err => {
      this.onStatus(`Connection error: ${err.type || err.message}`, 'error');
    });
    return this.roomCode;
  }

  joinRoom(code, localCarChoice = 'razor') {
    const clean = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (clean.length < 4) {
      this.onStatus('Enter a valid 6-character room code.', 'error');
      return false;
    }
    this.disconnect();
    this.role = 'guest';
    this.roomCode = clean;
    this.localCarChoice = localCarChoice;
    this.onStatus(`Joining room ${clean}...`, 'pending');

    try {
      this.peer = new Peer();
    } catch (err) {
      this.onStatus(`WebRTC error: ${err.message}`, 'error');
      return false;
    }

    this.peer.on('open', () => {
      const conn = this.peer.connect(PEER_PREFIX + clean, { reliable: false });
      this._wireConnection(conn);
    });
    this.peer.on('error', err => {
      this.onStatus(`Could not join ${clean}: ${err.type || err.message}`, 'error');
    });
    return true;
  }

  _wireConnection(conn) {
    this.conn = conn;
    conn.on('open', () => {
      this.connected = true;
      conn.send({ t: 'hello', car: this.localCarChoice });
      this.onStatus(`Connected in room ${this.roomCode}! Ready to race!`, 'connected');
      this.onConnected({ role: this.role, roomCode: this.roomCode });
    });
    conn.on('data', data => {
      if (!data || typeof data !== 'object') return;
      if (data.t === 'hello') {
        this.remoteCarChoice = data.car || 'razor';
      } else if (data.t === 'start') {
        this.onStartRace({ role: this.role, roomCode: this.roomCode });
      } else if (data.t === 'state') {
        this.remoteState = { ...data, rxTime: performance.now() };
      }
    });
    conn.on('close', () => {
      this.connected = false;
      this.conn = null;
      this.remoteState = null;
      this.onStatus('Friend disconnected.', 'error');
      this.onDisconnect();
    });
    conn.on('error', () => {
      this.onStatus('Connection lost.', 'error');
    });
  }

  broadcastStart() {
    if (this.conn && this.connected) {
      this.conn.send({ t: 'start' });
    }
  }

  sendLocalState(dt, car, isNitro) {
    if (!this.conn || !this.connected || !car) return;
    this.sendTimer -= dt;
    if (this.sendTimer > 0) return;
    this.sendTimer = 0.05; // 20Hz smooth P2P sync

    try {
      this.conn.send({
        t: 'state',
        x: +car.x.toFixed(2),
        y: +car.y.toFixed(2),
        z: +car.z.toFixed(2),
        vx: +car.vx.toFixed(2),
        vz: +car.vz.toFixed(2),
        h: +car.heading.toFixed(3),
        s: +car.steerAngle.toFixed(3),
        sp: +car.speed.toFixed(1),
        p: +car.pitch.toFixed(3),
        r: +car.roll.toFixed(3),
        hp: Math.round(car.hp),
        u: +car.u.toFixed(4),
        lap: car.lap,
        prog: +car.progress.toFixed(4),
        n: isNitro ? 1 : 0,
        a: car.alive ? 1 : 0
      });
    } catch (_) {}
  }

  disconnect() {
    this.connected = false;
    this.remoteState = null;
    if (this.conn) { try { this.conn.close(); } catch (_) {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch (_) {} this.peer = null; }
    this.role = null;
    this.roomCode = null;
  }
}
