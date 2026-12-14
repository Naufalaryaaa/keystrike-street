import Peer, { DataConnection } from 'peerjs';
import { CostumeDefinition } from '../data/costumes';
import { TimeOfDay, WeatherMode } from '../data/stages';
import { WordLang } from '../data/words';
import { FighterAnimState, FighterStance } from '../fighters/FighterRig';
import { HairStyleId } from '../fighters/HairStyles';
import { LeaderboardEntry } from '../core/leaderboard';

export type PvpConnectionState =
  | 'idle'
  | 'creating'
  | 'waiting'
  | 'joining'
  | 'connected'
  | 'in_match'
  | 'error';

export interface PvpFighterPayload {
  name: string;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  stance: FighterStance;
  costume: CostumeDefinition;
  leaderboard: LeaderboardEntry;
}

export type PvpPacket =
  | { type: 'hello'; fighter: PvpFighterPayload }
  | { type: 'match_config'; roundsToWin: number }
  | { type: 'start_match'; lang: WordLang; timeOfDay: TimeOfDay; weather?: WeatherMode; roundsToWin?: number }
  | {
      type: 'attack';
      kind: 'light' | 'heavy' | 'finisher';
      damage: number;
      anim: FighterAnimState;
      combo: number;
      wpm: number;
      overdrive?: number;
    }
  | {
      type: 'parry_counter';
      damage: number;
      anim: FighterAnimState;
      wpm: number;
      overdrive?: number;
    }
  | { type: 'typo'; overdrive?: number }
  | {
      type: 'hp_sync';
      hp: number;
      maxHp: number;
      wpm: number;
      combo: number;
      roundsWon: number;
      overdrive?: number;
    }
  | { type: 'round_lost'; killingBlow: FighterAnimState }
  | { type: 'rematch_request' };

export interface PvpStatusSnapshot {
  state: PvpConnectionState;
  role: 'host' | 'guest' | null;
  roomCode: string;
  transport: 'webrtc' | 'local' | null;
  statusText: string;
  opponent: PvpFighterPayload | null;
  opponentWpm: number;
  opponentCombo: number;
}

const PEER_PREFIX = 'keystrike-street-pvp-';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Hybrid Online PvP Manager:
 * - Uses PeerJS (WebRTC DataChannels) for true cross-device/internet friend duels with short 5-char room codes.
 * - Simultaneously listens on BroadcastChannel for instant zero-latency same-browser multi-tab duels/testing!
 */
export class OnlinePvpManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private bc: BroadcastChannel | null = null;
  private localTabId = Math.random().toString(36).slice(2, 10);

  private state: PvpConnectionState = 'idle';
  private role: 'host' | 'guest' | null = null;
  private roomCode = '';
  private transport: 'webrtc' | 'local' | null = null;
  private statusText = 'Create a room or enter your friend’s code to battle live.';
  private localFighter: PvpFighterPayload | null = null;
  private opponent: PvpFighterPayload | null = null;
  private opponentWpm = 0;
  private opponentCombo = 0;

  private statusListeners = new Set<(snap: PvpStatusSnapshot) => void>();
  private packetListeners = new Set<(pkt: PvpPacket) => void>();

  public onStatusChange(cb: (snap: PvpStatusSnapshot) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  public onPacket(cb: (pkt: PvpPacket) => void): () => void {
    this.packetListeners.add(cb);
    return () => this.packetListeners.delete(cb);
  }

  public getStatus(): PvpStatusSnapshot {
    return {
      state: this.state,
      role: this.role,
      roomCode: this.roomCode,
      transport: this.transport,
      statusText: this.statusText,
      opponent: this.opponent,
      opponentWpm: this.opponentWpm,
      opponentCombo: this.opponentCombo,
    };
  }

  public isConnected(): boolean {
    return this.state === 'connected' || this.state === 'in_match';
  }

  public setLocalFighter(payload: PvpFighterPayload): void {
    this.localFighter = payload;
    if (this.isConnected()) {
      this.send({ type: 'hello', fighter: payload });
    }
  }

  public setInMatch(active: boolean): void {
    if (active && this.isConnected()) {
      this.state = 'in_match';
      this.emitStatus();
    } else if (!active && this.state === 'in_match') {
      this.state = 'connected';
      this.emitStatus();
    }
  }

  private emitStatus(): void {
    const snap = this.getStatus();
    for (const cb of this.statusListeners) cb(snap);
  }

  private handleIncomingPacket(pkt: PvpPacket): void {
    if (pkt.type === 'hello') {
      this.opponent = pkt.fighter;
      if (this.state === 'waiting' || this.state === 'joining') {
        this.state = 'connected';
        this.statusText = `Connected to ${pkt.fighter.name}!`;
      }
      this.emitStatus();
    } else if (pkt.type === 'hp_sync') {
      this.opponentWpm = pkt.wpm;
      this.opponentCombo = pkt.combo;
    } else if (pkt.type === 'attack') {
      this.opponentWpm = pkt.wpm;
      this.opponentCombo = pkt.combo;
    } else if (pkt.type === 'parry_counter') {
      this.opponentWpm = pkt.wpm;
    }
    for (const cb of this.packetListeners) cb(pkt);
  }

  public createRoom(fighter: PvpFighterPayload): string {
    this.disconnect(false);
    this.localFighter = fighter;
    this.role = 'host';
    this.roomCode = generateRoomCode();
    this.state = 'creating';
    this.statusText = `Opening room ${this.roomCode}...`;
    this.emitStatus();

    // Open same-browser BroadcastChannel fallback immediately so local multi-tab testing always works!
    this.setupLocalChannel(this.roomCode, true);

    try {
      const peer = new Peer(`${PEER_PREFIX}${this.roomCode}`, {
        debug: 0,
      });
      this.peer = peer;

      peer.on('open', () => {
        if (this.state === 'creating') {
          this.state = 'waiting';
          this.statusText = `Room ${this.roomCode} ready! Share the code or invite link with your friend.`;
          this.emitStatus();
        }
      });

      peer.on('connection', (conn) => {
        if (this.conn && this.conn.open) {
          conn.close();
          return;
        }
        this.bindPeerConnection(conn);
      });

      peer.on('error', (err) => {
        // Keep BroadcastChannel active even if PeerJS cloud broker is offline/blocked
        if (this.state === 'creating' || this.state === 'waiting') {
          this.state = 'waiting';
          this.statusText = `Room ${this.roomCode} ready (local link active; WebRTC: ${err.type || 'offline'}).`;
          this.emitStatus();
        }
      });
    } catch {
      this.state = 'waiting';
      this.statusText = `Room ${this.roomCode} ready (local browser tab link).`;
      this.emitStatus();
    }

    return this.roomCode;
  }

  public joinRoom(rawCode: string, fighter: PvpFighterPayload): void {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) {
      this.state = 'error';
      this.statusText = 'Enter a valid 5-character room code.';
      this.emitStatus();
      return;
    }

    this.disconnect(false);
    this.localFighter = fighter;
    this.role = 'guest';
    this.roomCode = code;
    this.state = 'joining';
    this.statusText = `Connecting to room ${code}...`;
    this.emitStatus();

    // Try same-browser BroadcastChannel instantly first!
    this.setupLocalChannel(code, false);

    try {
      const peer = new Peer({ debug: 0 });
      this.peer = peer;

      peer.on('open', () => {
        if (this.transport === 'local') return; // already connected locally!
        const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });
        this.bindPeerConnection(conn);
      });

      peer.on('error', (err) => {
        if (this.transport === 'local') return;
        this.state = 'error';
        this.statusText = `Could not reach room ${code} (${err.type || 'network error'}). Check the code and try again.`;
        this.emitStatus();
      });
    } catch {
      if (this.transport !== 'local') {
        this.state = 'error';
        this.statusText = 'WebRTC unavailable in this browser.';
        this.emitStatus();
      }
    }
  }

  private setupLocalChannel(code: string, isHost: boolean): void {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(`keystrike-local-pvp-${code}`);
    this.bc = bc;

    bc.onmessage = (ev) => {
      const msg = ev.data as { from?: string; ctrl?: string; pkt?: PvpPacket };
      if (!msg || msg.from === this.localTabId) return;

      if (msg.ctrl === 'ping' && isHost && this.transport !== 'webrtc') {
        this.transport = 'local';
        this.state = 'connected';
        this.statusText = 'Friend connected!';
        bc.postMessage({ from: this.localTabId, ctrl: 'pong' });
        if (this.localFighter) {
          bc.postMessage({ from: this.localTabId, pkt: { type: 'hello', fighter: this.localFighter } });
        }
        this.emitStatus();
        return;
      }

      if (msg.ctrl === 'pong' && !isHost && this.transport !== 'webrtc') {
        this.transport = 'local';
        this.state = 'connected';
        this.statusText = 'Connected to host!';
        if (this.localFighter) {
          bc.postMessage({ from: this.localTabId, pkt: { type: 'hello', fighter: this.localFighter } });
        }
        this.emitStatus();
        return;
      }

      if (msg.ctrl === 'bye') {
        if (this.transport === 'local') {
          this.handlePeerDisconnected();
        }
        return;
      }

      if (msg.pkt && this.transport === 'local') {
        this.handleIncomingPacket(msg.pkt);
      }
    };

    if (!isHost) {
      bc.postMessage({ from: this.localTabId, ctrl: 'ping' });
    }
  }

  private bindPeerConnection(conn: DataConnection): void {
    this.conn = conn;

    conn.on('open', () => {
      this.transport = 'webrtc';
      this.state = 'connected';
      this.statusText = 'Connected via WebRTC! Ready to fight.';
      if (this.localFighter) {
        this.send({ type: 'hello', fighter: this.localFighter });
      }
      this.emitStatus();
    });

    conn.on('data', (data) => {
      if (data && typeof data === 'object' && 'type' in data) {
        this.handleIncomingPacket(data as PvpPacket);
      }
    });

    conn.on('close', () => {
      if (this.transport === 'webrtc') {
        this.handlePeerDisconnected();
      }
    });

    conn.on('error', () => {
      if (this.transport === 'webrtc') {
        this.handlePeerDisconnected();
      }
    });
  }

  private handlePeerDisconnected(): void {
    this.opponent = null;
    this.transport = null;
    this.state = 'idle';
    this.statusText = 'Opponent disconnected from room.';
    this.emitStatus();
  }

  public send(pkt: PvpPacket): void {
    if (this.transport === 'webrtc' && this.conn?.open) {
      this.conn.send(pkt);
    } else if (this.transport === 'local' && this.bc) {
      this.bc.postMessage({ from: this.localTabId, pkt });
    }
  }

  public disconnect(notify = true): void {
    if (notify && this.bc) {
      this.bc.postMessage({ from: this.localTabId, ctrl: 'bye' });
    }
    this.conn?.close();
    this.conn = null;
    this.peer?.destroy();
    this.peer = null;
    this.bc?.close();
    this.bc = null;

    this.state = 'idle';
    this.role = null;
    this.roomCode = '';
    this.transport = null;
    this.opponent = null;
    this.opponentWpm = 0;
    this.opponentCombo = 0;
    this.statusText = 'Create a room or enter your friend’s code to battle live.';
    if (notify) this.emitStatus();
  }
}
