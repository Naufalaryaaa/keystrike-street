import { AudioMode } from '../core/persistence';
import { TimeOfDay, WeatherMode } from '../data/stages';
import type { HitFxTheme } from '../data/monetization';

export type CrowdReactionKind = 'hype' | 'parry' | 'ko' | 'start';

export class StreetAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceBusGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private alleySend: GainNode | null = null;
  private alleyConvolver: ConvolverNode | null = null;
  private saturatorCurve: Float32Array<ArrayBuffer> | null = null;

  // Clean, noise-free street ambience bed (only gentle warmth + soft rain at night — NO static hiss!)
  private bedGain: GainNode | null = null;
  private bedFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;

  private audioMode: AudioMode = 'adaptive';
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherMode = 'clear';
  private hitFxTheme: HitFxTheme = 'classic';
  private muted = false;
  private masterVol = 0.8;
  private sfxVol = 0.9;
  private ambienceVol = 0.5;

  private beatTimer = 0;
  private beatStep = 0;
  private muffledTimer = 0;
  private ambientEventTimer = 3.2;
  private rainDropTimer = 0.35;
  private cricketTimer = 0.9;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Clean mixing architecture:
      // sfxGain --------\
      //                  +-> masterFilter -> gentle limiter -> masterGain -> destination
      // ambienceBusGain /
      this.masterFilter = this.ctx.createBiquadFilter();
      this.masterFilter.type = 'lowpass';
      this.masterFilter.frequency.value = 18500;
      this.masterFilter.Q.value = 0.7;

      // Gentle safety limiter only (high threshold so quiet ambience is NEVER pumped up!)
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -6;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 3.0;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVol;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;

      this.ambienceBusGain = this.ctx.createGain();
      this.ambienceBusGain.gain.value = this.ambienceVol;

      this.sfxGain.connect(this.masterFilter);
      this.ambienceBusGain.connect(this.masterFilter);
      this.masterFilter.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Subtle outdoor concrete alley slapback (short & clean, no metallic hiss)
      this.alleyConvolver = this.ctx.createConvolver();
      this.alleyConvolver.buffer = this.createStreetAlleyImpulse(0.38);
      this.alleySend = this.ctx.createGain();
      this.alleySend.gain.value = 0.22;
      this.alleySend.connect(this.alleyConvolver);
      this.alleyConvolver.connect(this.masterFilter);

      this.saturatorCurve = this.createWarmSaturatorCurve(2.4);
      this.createNoiseBuffers();
      this.startAmbienceBed();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createWarmSaturatorCurve(drive: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  private createStreetAlleyImpulse(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const decay = Math.pow(1 - t, 3.6);
        // Low-pass smoothed reflection tail so reverb never adds high-frequency static
        const raw = (Math.random() * 2 - 1) * 0.35 * decay;
        prev = prev * 0.65 + raw * 0.35;
        const slap = i === Math.floor(ctx.sampleRate * (0.045 + ch * 0.012)) ? 0.65 : 0;
        data[i] = (prev + slap) * 0.58;
      }
    }
    return buf;
  }

  private createNoiseBuffers(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 3.0);

    // Smooth brown/pink outdoor air buffer (warm, zero harsh hiss)
    const pink = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const pData = pink.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.025;
      b1 = 0.985 * b1 + white * 0.028;
      b2 = 0.95 * b2 + white * 0.036;
      pData[i] = (b0 + b1 + b2) * 0.58;
    }
    this.noiseBuffer = pink;

    // Short crisp burst noise buffer for impact cracks, claps & whooshes ONLY (not looped!)
    const whiteBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const wData = whiteBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = (Math.random() * 2 - 1) * 0.65;
    }
    this.whiteNoiseBuffer = whiteBuf;
  }

  private startAmbienceBed(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambienceBusGain) return;

    // Very subtle warm distant city air (heavily low-passed < 220Hz -> zero TV-static noise!)
    const src1 = this.ctx.createBufferSource();
    src1.buffer = this.noiseBuffer;
    src1.loop = true;

    this.bedFilter = this.ctx.createBiquadFilter();
    this.bedFilter.type = 'lowpass';
    this.bedFilter.frequency.value = 190;
    this.bedFilter.Q.value = 0.5;

    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.04;

    src1.connect(this.bedFilter);
    this.bedFilter.connect(this.bedGain);
    this.bedGain.connect(this.ambienceBusGain);
    src1.start();

    // Soft night-rain layer (muted to 0 in Day/Dusk so Day & Dusk are 100% hiss-free!)
    const src2 = this.ctx.createBufferSource();
    src2.buffer = this.noiseBuffer;
    src2.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 820;
    this.rainFilter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    src2.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceBusGain);
    src2.start();

    this.applyAmbienceProfile();
  }

  private applyAmbienceProfile(): void {
    if (!this.ctx || !this.bedFilter || !this.bedGain || !this.rainFilter || !this.rainGain) {
      return;
    }
    const now = this.ctx.currentTime;
    // Subtle time-of-day city air bed (heavily low-passed, zero hiss)
    if (this.timeOfDay === 'night') {
      this.bedFilter.frequency.setTargetAtTime(210, now, 0.25);
      this.bedGain.gain.setTargetAtTime(0.048, now, 0.25);
    } else if (this.timeOfDay === 'dusk') {
      this.bedFilter.frequency.setTargetAtTime(175, now, 0.25);
      this.bedGain.gain.setTargetAtTime(0.032, now, 0.25);
    } else {
      this.bedFilter.frequency.setTargetAtTime(210, now, 0.25);
      this.bedGain.gain.setTargetAtTime(0.038, now, 0.25);
    }

    // Independent rain/storm layer (muted to 0 in Clear weather even at Night!)
    if (this.weather === 'storm') {
      this.rainFilter.frequency.setTargetAtTime(680, now, 0.25);
      this.rainGain.gain.setTargetAtTime(0.125, now, 0.25);
    } else if (this.weather === 'rain') {
      this.rainFilter.frequency.setTargetAtTime(780, now, 0.25);
      this.rainGain.gain.setTargetAtTime(0.082, now, 0.25);
    } else {
      this.rainGain.gain.setTargetAtTime(0.0, now, 0.25);
    }
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.timeOfDay = mode;
    this.applyAmbienceProfile();
  }

  public setWeather(weather: WeatherMode): void {
    this.weather = weather;
    this.applyAmbienceProfile();
  }

  public setAudioMode(mode: AudioMode): void {
    this.audioMode = mode;
  }

  public setHitFxTheme(theme: HitFxTheme): void {
    this.hitFxTheme = theme;
  }

  /** Instant live sound preview when selecting a Hit Impact FX pack in Settings! */
  public playHitFxPreview(theme: HitFxTheme): void {
    this.hitFxTheme = theme;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    this.playKeystroke(4, false);
    window.setTimeout(() => this.playKeystroke(8, false), 95);
    window.setTimeout(() => this.playImpact('heavy'), 195);
  }

  public setVolumes(master: number, sfx: number, ambience: number): void {
    this.masterVol = Math.max(0, Math.min(1, master));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.ambienceVol = Math.max(0, Math.min(1, ambience));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, now, 0.03);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.03);
    }
    if (this.ambienceBusGain) {
      this.ambienceBusGain.gain.setTargetAtTime(this.ambienceVol, now, 0.03);
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : this.masterVol, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private connectBus(node: AudioNode, bus: 'sfx' | 'ambience', pan = 0, reverbMix = 0): void {
    if (!this.ctx) return;
    const targetBus = bus === 'sfx' ? this.sfxGain : this.ambienceBusGain;
    if (!targetBus) return;
    let out: AudioNode = node;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      out = panner;
    }
    out.connect(targetBus);
    if (reverbMix > 0 && this.alleySend) {
      const send = this.ctx.createGain();
      send.gain.value = reverbMix * (bus === 'sfx' ? this.sfxVol : this.ambienceVol);
      out.connect(send);
      send.connect(this.alleySend);
    }
  }

  // ---------- LIVING INDONESIAN STREET AMBIENCE EVENTS ----------

  private playPassingScooter(): void {
    if (!this.ctx || !this.ambienceBusGain) return;
    const now = this.ctx.currentTime;
    const dur = 2.5 + Math.random() * 1.0;
    const dir = Math.random() < 0.5 ? 1 : -1;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const basePitch = 74 + Math.random() * 24;
    osc.frequency.setValueAtTime(basePitch * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 1.28, now + dur * 0.42);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.76, now + dur);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    lp.frequency.exponentialRampToValueAtTime(480, now + dur * 0.45);
    lp.frequency.exponentialRampToValueAtTime(180, now + dur);
    lp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.065, now + dur * 0.44);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(lp);
    lp.connect(gain);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(-dir * 0.9, now);
      panner.pan.linearRampToValueAtTime(dir * 0.9, now + dur);
      gain.connect(panner);
      panner.connect(this.ambienceBusGain);
    } else {
      gain.connect(this.ambienceBusGain);
    }

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playDistantHorn(): void {
    if (!this.ctx || !this.ambienceBusGain) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.5;
    const doubleBeep = Math.random() < 0.72;
    const beeps = doubleBeep ? [0, 0.17] : [0];
    const rootFreq = 395 + Math.random() * 85;

    for (const offset of beeps) {
      const t0 = now + offset;
      const len = 0.095 + Math.random() * 0.035;
      for (const ratio of [1, 1.25]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(rootFreq * ratio, t0);

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 880;
        bp.Q.value = 2.0;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.04, t0 + 0.012);
        g.gain.setValueAtTime(0.036, t0 + len - 0.02);
        g.gain.exponentialRampToValueAtTime(0.0005, t0 + len);

        osc.connect(bp);
        bp.connect(g);
        this.connectBus(g, 'ambience', pan, 0.45);
        osc.start(t0);
        osc.stop(t0 + len + 0.02);
      }
    }
  }

  public playDistantThunder(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambienceBusGain || this.muted || this.ambienceVol <= 0.01) return;
    const now = this.ctx.currentTime;
    const dur = 2.3 + Math.random() * 1.0;
    const pan = (Math.random() - 0.5) * 1.2;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(52, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.18);
    g.gain.linearRampToValueAtTime(0.15, now + 0.72);
    g.gain.linearRampToValueAtTime(0.22, now + 1.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(lp);
    lp.connect(g);
    this.connectBus(g, 'ambience', pan, 0.65);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  private playRainDropPing(): void {
    if (!this.ctx || !this.ambienceBusGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const f = 1350 + Math.random() * 1500;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.028);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.015, now);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.032);

    osc.connect(g);
    this.connectBus(g, 'ambience', (Math.random() - 0.5) * 1.5, 0.2);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  private playDuskCricketChirp(): void {
    if (!this.ctx || !this.ambienceBusGain) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.6;
    const f = 3800 + Math.random() * 480;
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.068;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0005, t0);
      g.gain.linearRampToValueAtTime(0.012, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.045);
      osc.connect(g);
      this.connectBus(g, 'ambience', pan, 0.12);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    }
  }

  // ---------- DRAMATIC STREET CROWD & COMBAT SFX ----------

  public playRoundBell(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const partials = [520, 1085, 1690, 2410];
    partials.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 0.7);
      const g = this.ctx!.createGain();
      const amp = idx === 0 ? 0.22 : 0.11 / (idx + 0.5);
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (0.75 - idx * 0.12));
      osc.connect(g);
      this.connectBus(g, 'sfx', 0, 0.65);
      osc.start(now);
      osc.stop(now + 0.8);
    });
    this.playCrowdReaction('start');
  }

  public playCrowdReaction(kind: CrowdReactionKind): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const isBig = kind === 'ko' || kind === 'parry';
    const dur = kind === 'ko' ? 1.85 : kind === 'parry' ? 0.9 : kind === 'start' ? 0.85 : 0.58;
    const peak = kind === 'ko' ? 0.34 : kind === 'parry' ? 0.22 : 0.14;

    const formants = kind === 'ko' ? [500, 1120, 1950] : [460, 1020];
    formants.forEach((f, idx) => {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer!;
      src.loop = true;

      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f * 0.82, now);
      bp.frequency.exponentialRampToValueAtTime(f * (kind === 'ko' ? 1.25 : 1.1), now + dur * 0.28);
      bp.frequency.exponentialRampToValueAtTime(f * 0.75, now + dur);
      bp.Q.value = idx === 0 ? 3.5 : 4.2;

      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak / (idx + 1), now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp);
      bp.connect(g);
      this.connectBus(g, 'sfx', idx % 2 === 0 ? -0.35 : 0.35, 0.45);
      src.start(now);
      src.stop(now + dur + 0.05);
    });

    if (isBig || kind === 'hype') {
      const claps = kind === 'ko' ? 7 : 3;
      for (let i = 0; i < claps; i++) {
        const t0 = now + 0.08 + i * (0.075 + Math.random() * 0.07);
        const src = this.ctx.createBufferSource();
        src.buffer = this.whiteNoiseBuffer ?? this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1350 + Math.random() * 550;
        bp.Q.value = 2.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.085, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.05);
        src.connect(bp);
        bp.connect(g);
        this.connectBus(g, 'sfx', (Math.random() - 0.5) * 1.4, 0.3);
        src.start(t0);
        src.stop(t0 + 0.055);
      }
    }
  }

  public playTelegraphWarn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    this.connectBus(g, 'sfx', 0.25, 0.4);
    osc.start(now);
    osc.stop(now + 0.24);

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.24, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(sg);
    this.connectBus(sg, 'sfx', 0, 0.18);
    sub.start(now);
    sub.stop(now + 0.22);
  }

  public playStrikeWhoosh(heavy = false): void {
    if (!this.ctx || !this.whiteNoiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 0.17 : 0.1;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 320 : 620, now);
    bp.frequency.exponentialRampToValueAtTime(heavy ? 1350 : 2100, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(heavy ? 240 : 460, now + dur);
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(heavy ? 0.22 : 0.13, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(g);
    this.connectBus(g, 'sfx', 0, 0.15);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  public playKeystroke(combo: number, isParry: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const theme = this.hitFxTheme;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = isParry ? 660 : 280 + Math.min(24, combo) * 16;

    if (theme === 'gold') {
      // Crystalline 24K golden bell-chime keystroke!
      const bellFreq = isParry ? 1046 : 740 + Math.min(20, combo) * 28;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bellFreq, now);
      osc.frequency.exponentialRampToValueAtTime(bellFreq * 1.015, now + 0.085);
      gain.gain.setValueAtTime(isParry ? 0.16 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.24);
      osc.start(now);
      osc.stop(now + 0.12);

      // Shimmer overtone (2.5x harmonic)
      const ov = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      ov.type = 'triangle';
      ov.frequency.setValueAtTime(bellFreq * 2.5, now);
      og.gain.setValueAtTime(0.055, now);
      og.gain.exponentialRampToValueAtTime(0.0006, now + 0.075);
      ov.connect(og);
      this.connectBus(og, 'sfx', 0, 0.22);
      ov.start(now);
      ov.stop(now + 0.085);
    } else if (theme === 'neon') {
      // Sleek cyberpunk synth-blip keystroke pitching up cleanly with combo!
      const synthFreq = isParry ? 920 : 420 + Math.min(24, combo) * 26;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(synthFreq * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(synthFreq * 0.72, now + 0.055);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(synthFreq * 2.2, now);
      bp.Q.value = 3.2;
      gain.gain.setValueAtTime(isParry ? 0.15 : 0.105, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);
      osc.connect(bp);
      bp.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.2);
      osc.start(now);
      osc.stop(now + 0.068);
    } else if (theme === 'crimson') {
      // Crisp Japanese hyoshigi woodblock + metallic steel click!
      const woodFreq = isParry ? 1180 : 620 + Math.min(20, combo) * 20;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(woodFreq, now);
      osc.frequency.exponentialRampToValueAtTime(woodFreq * 0.62, now + 0.036);
      gain.gain.setValueAtTime(isParry ? 0.18 : 0.135, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.16);
      osc.start(now);
      osc.stop(now + 0.05);

      const blade = this.ctx.createBufferSource();
      blade.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4600, now);
      bp.Q.value = 5.0;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.06, now);
      bg.gain.exponentialRampToValueAtTime(0.0006, now + 0.028);
      blade.connect(bp);
      bp.connect(bg);
      this.connectBus(bg, 'sfx', 0, 0.14);
      blade.start(now);
      blade.stop(now + 0.032);
    } else if (theme === 'repulsor') {
      // Iron Man HUD servo plasma chirp pitching cleanly with combo!
      const f = isParry ? 1280 : 580 + Math.min(24, combo) * 32;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.048);
      gain.gain.setValueAtTime(isParry ? 0.15 : 0.105, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.22);
      osc.start(now);
      osc.stop(now + 0.068);
    } else if (theme === 'web_zap') {
      // Spider-Man snappy mini-THWIP + crisp bio-electric spark!
      const thwip = this.ctx.createBufferSource();
      thwip.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isParry ? 3200 : 1800 + Math.min(20, combo) * 65, now);
      bp.frequency.exponentialRampToValueAtTime(5200, now + 0.032);
      bp.Q.value = 4.2;
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.14, now);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);
      thwip.connect(bp);
      bp.connect(tg);
      this.connectBus(tg, 'sfx', 0, 0.16);
      thwip.start(now);
      thwip.stop(now + 0.042);

      osc.type = 'square';
      osc.frequency.setValueAtTime(isParry ? 1020 : 520 + Math.min(20, combo) * 24, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.03);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.034);
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.14);
      osc.start(now);
      osc.stop(now + 0.038);
    } else if (theme === 'shield_clang') {
      // Captain Sentinel crisp Vibranium metallic rim tap!
      const ringF = isParry ? 1320 : 880 + Math.min(20, combo) * 26;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(ringF, now);
      osc.frequency.exponentialRampToValueAtTime(ringF * 0.96, now + 0.075);
      gain.gain.setValueAtTime(isParry ? 0.15 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.28);
      osc.start(now);
      osc.stop(now + 0.09);

      const ov = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      ov.type = 'sine';
      ov.frequency.setValueAtTime(ringF * 2.74, now);
      og.gain.setValueAtTime(0.06, now);
      og.gain.exponentialRampToValueAtTime(0.0006, now + 0.065);
      ov.connect(og);
      this.connectBus(og, 'sfx', 0, 0.25);
      ov.start(now);
      ov.stop(now + 0.07);
    } else {
      osc.type = isParry ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.042);

      gain.gain.setValueAtTime(isParry ? 0.16 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, isParry ? 0.16 : 0.04);
      osc.start(now);
      osc.stop(now + 0.052);
    }

    const tick = this.ctx.createBufferSource();
    tick.buffer = this.whiteNoiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = isParry ? 3800 : 2800;
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.04, now);
    tg.gain.exponentialRampToValueAtTime(0.0006, now + 0.014);
    tick.connect(hp);
    hp.connect(tg);
    this.connectBus(tg, 'sfx');
    tick.start(now);
    tick.stop(now + 0.018);
  }

  public playTypoWhiff(): void {
    if (!this.ctx || !this.sfxGain || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(860, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(bp);
    bp.connect(ng);
    this.connectBus(ng, 'sfx', -0.2, 0.18);
    src.start(now);
    src.stop(now + 0.16);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    this.connectBus(g, 'sfx', -0.2, 0.12);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playImpact(strength: 'light' | 'heavy' | 'finisher' | 'ko'): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;

    this.playStrikeWhoosh(strength !== 'light');

    const mul =
      strength === 'ko' ? 1.55 : strength === 'finisher' ? 1.32 : strength === 'heavy' ? 1.05 : 0.72;
    const reverbAmt =
      strength === 'ko' ? 0.85 : strength === 'finisher' ? 0.6 : strength === 'heavy' ? 0.38 : 0.18;

    const bodyOsc = this.ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(
      strength === 'ko' ? 165 : strength === 'light' ? 175 : 142,
      now
    );
    bodyOsc.frequency.exponentialRampToValueAtTime(
      strength === 'ko' ? 24 : 34,
      now + (strength === 'ko' ? 0.56 : strength === 'finisher' ? 0.34 : 0.18)
    );

    const shaper = this.ctx.createWaveShaper();
    if (this.saturatorCurve) shaper.curve = this.saturatorCurve;

    const bodyGain = this.ctx.createGain();
    bodyGain.gain.setValueAtTime(0.52 * mul, now);
    bodyGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + (strength === 'ko' ? 0.6 : strength === 'finisher' ? 0.36 : 0.2)
    );

    bodyOsc.connect(shaper);
    shaper.connect(bodyGain);
    this.connectBus(bodyGain, 'sfx', 0, reverbAmt * 0.45);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.65);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.whiteNoiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(strength === 'light' ? 2000 : 1300, now);
    bp.frequency.exponentialRampToValueAtTime(460, now + 0.14);
    bp.Q.value = 0.95;

    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.36 * mul, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + (strength === 'light' ? 0.08 : 0.17));

    crack.connect(bp);
    bp.connect(cGain);
    this.connectBus(cGain, 'sfx', 0, reverbAmt);
    crack.start(now);
    crack.stop(now + 0.2);

    if (strength !== 'light') {
      const crunch = this.ctx.createBufferSource();
      crunch.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(600, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.32 * mul, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      crunch.connect(lp);
      lp.connect(cg);
      this.connectBus(cg, 'sfx', 0, reverbAmt * 0.65);
      crunch.start(now);
      crunch.stop(now + 0.26);
    }

    if (strength === 'ko' || strength === 'finisher') {
      const shock = this.ctx.createOscillator();
      shock.type = 'sawtooth';
      shock.frequency.setValueAtTime(strength === 'ko' ? 260 : 220, now + 0.02);
      shock.frequency.exponentialRampToValueAtTime(32, now + (strength === 'ko' ? 0.85 : 0.42));

      const slp = this.ctx.createBiquadFilter();
      slp.type = 'lowpass';
      slp.frequency.setValueAtTime(920, now + 0.02);
      slp.frequency.exponentialRampToValueAtTime(85, now + (strength === 'ko' ? 0.85 : 0.42));
      slp.Q.value = 3.0;

      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(strength === 'ko' ? 0.35 : 0.19, now + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.001, now + (strength === 'ko' ? 0.9 : 0.45));

      shock.connect(slp);
      slp.connect(sg);
      this.connectBus(sg, 'sfx', 0, 0.8);
      shock.start(now);
      shock.stop(now + 0.95);

      if (strength === 'ko') this.playCrowdReaction('ko');
      else this.playCrowdReaction('hype');
    } else if (strength === 'heavy') {
      this.playCrowdReaction('hype');
    }

    // Exclusive VIP Hit Impact FX Signature Sound Layers!
    this.playHitFxSignature(strength, now, mul);
  }

  /**
   * Bespoke cinematic KO audio sting differentiated by costume tier:
   * - standard: Deep street-brawler sub-bass cinema drop
   * - vip:      Imperial resonant golden gong + cascading royal pentatonic chime + taiko boom
   * - hero:     Blockbuster BRAAAM low-brass sub-drop + heroic rising power chord + plasma shimmer!
   */
  public playKoCutsceneSting(tier: 'standard' | 'vip' | 'hero'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Universal sub-bass cinema boom
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(tier === 'hero' ? 115 : tier === 'vip' ? 98 : 88, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (tier === 'standard' ? 0.72 : 1.15));
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(tier === 'standard' ? 0.34 : 0.44, now + 0.025);
    subG.gain.exponentialRampToValueAtTime(0.0008, now + (tier === 'standard' ? 0.78 : 1.25));
    sub.connect(subG);
    this.connectBus(subG, 'sfx', 0, 0.72);
    sub.start(now);
    sub.stop(now + 1.3);

    if (tier === 'vip') {
      // Imperial Resonant Gong + Shimmering Royal Golden Pentatonic Cascade!
      const gongPartials = [164.81, 246.94, 329.63, 493.88, 659.25];
      gongPartials.forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + 1.65);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, now + 0.04);
        g.gain.linearRampToValueAtTime(0.14 / (1 + i * 0.35), now + 0.075);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.65);
        osc.connect(g);
        this.connectBus(g, 'sfx', (i - 2) * 0.2, 0.8);
        osc.start(now + 0.04);
        osc.stop(now + 1.7);
      });

      const chimeNotes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      chimeNotes.forEach((freq, idx) => {
        const t0 = now + 0.22 + idx * 0.068;
        const osc = this.ctx!.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.11, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.85);
        osc.connect(g);
        this.connectBus(g, 'sfx', idx % 2 === 0 ? -0.35 : 0.35, 0.72);
        osc.start(t0);
        osc.stop(t0 + 0.9);
      });
    } else if (tier === 'hero') {
      // Blockbuster Superhero BRAAAM Brass Saw Stack + Rising Heroic 5th Chord!
      const braamFreqs = [65.41, 98.0, 130.81, 131.65]; // C2 + G2 + C3 detuned brass
      braamFreqs.forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.03, now + 0.03);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.22);
        const lp = this.ctx!.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1650, now + 0.03);
        lp.frequency.exponentialRampToValueAtTime(340, now + 1.4);
        lp.Q.value = 2.6;
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, now + 0.03);
        g.gain.linearRampToValueAtTime(0.13 / (1 + i * 0.2), now + 0.09);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
        osc.connect(lp);
        lp.connect(g);
        this.connectBus(g, 'sfx', (i - 1.5) * 0.25, 0.78);
        osc.start(now + 0.03);
        osc.stop(now + 1.5);
      });

      // Rising Heroic Victory Fanfare Power-Chord (C4 -> G4 -> C5 -> E5)
      const heroNotes = [261.63, 392.0, 523.25, 659.25];
      heroNotes.forEach((freq, idx) => {
        const t0 = now + 0.32 + idx * 0.07;
        const osc = this.ctx!.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.12, t0 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.05);
        osc.connect(g);
        this.connectBus(g, 'sfx', idx % 2 === 0 ? -0.3 : 0.3, 0.75);
        osc.start(t0);
        osc.stop(t0 + 1.1);
      });
    }
  }

  private playHitFxSignature(
    strength: 'light' | 'heavy' | 'finisher' | 'ko',
    now: number,
    mul: number
  ): void {
    if (!this.ctx || !this.sfxGain || !this.whiteNoiseBuffer) return;
    const theme = this.hitFxTheme;
    if (theme === 'classic') return;

    const isBig = strength === 'finisher' || strength === 'ko';

    if (theme === 'gold') {
      // 24K GOLD: Radiant royal bell harmonics + shimmering arpeggio cascade + golden gong on KO!
      const notes =
        strength === 'light'
          ? [1046.5, 1568.0]
          : isBig
            ? [523.25, 1046.5, 1318.5, 1568.0, 2093.0, 2637.0]
            : [880.0, 1318.5, 1760.0];
      notes.forEach((freq, i) => {
        const t0 = now + (isBig ? i * 0.032 : i * 0.012);
        const dur = isBig ? 0.72 : strength === 'heavy' ? 0.38 : 0.2;
        const osc = this.ctx!.createOscillator();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.008, t0 + dur);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime((0.14 / (1 + i * 0.25)) * Math.min(1.25, mul), t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
        osc.connect(g);
        this.connectBus(g, 'sfx', i % 2 === 0 ? -0.2 : 0.2, 0.65);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      });
    } else if (theme === 'neon') {
      // CYBER NEON: High-tech plasma laser sweep + resonant synth zap + electric discharge!
      const zap = this.ctx.createOscillator();
      zap.type = 'sawtooth';
      zap.frequency.setValueAtTime(isBig ? 2800 : strength === 'heavy' ? 2100 : 1550, now);
      zap.frequency.exponentialRampToValueAtTime(isBig ? 95 : 220, now + (isBig ? 0.42 : 0.16));

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isBig ? 3400 : 2400, now);
      bp.frequency.exponentialRampToValueAtTime(320, now + (isBig ? 0.42 : 0.16));
      bp.Q.value = 4.2;

      const zg = this.ctx.createGain();
      zg.gain.setValueAtTime(0.24 * Math.min(1.3, mul), now);
      zg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.46 : 0.18));

      zap.connect(bp);
      bp.connect(zg);
      this.connectBus(zg, 'sfx', 0, 0.52);
      zap.start(now);
      zap.stop(now + (isBig ? 0.48 : 0.2));

      const chirp = this.ctx.createOscillator();
      chirp.type = 'square';
      chirp.frequency.setValueAtTime(isBig ? 740 : 540, now + 0.015);
      chirp.frequency.exponentialRampToValueAtTime(isBig ? 1480 : 980, now + (isBig ? 0.22 : 0.09));
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.08 * Math.min(1.25, mul), now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.26 : 0.11));
      chirp.connect(cg);
      this.connectBus(cg, 'sfx', 0.15, 0.45);
      chirp.start(now + 0.015);
      chirp.stop(now + (isBig ? 0.28 : 0.13));
    } else if (theme === 'crimson') {
      // BLOOD INK: Razor anime katana SHING! slash + deep resonant Taiko war-drum!
      const slash = this.ctx.createBufferSource();
      slash.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(isBig ? 6200 : 4800, now + (isBig ? 0.22 : 0.11));
      bp.Q.value = 6.5;

      const slg = this.ctx.createGain();
      slg.gain.setValueAtTime(0.001, now);
      slg.gain.linearRampToValueAtTime(0.32 * Math.min(1.3, mul), now + 0.018);
      slg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.34 : 0.16));

      slash.connect(bp);
      bp.connect(slg);
      this.connectBus(slg, 'sfx', -0.15, 0.58);
      slash.start(now);
      slash.stop(now + (isBig ? 0.36 : 0.18));

      const steel = this.ctx.createOscillator();
      steel.type = 'triangle';
      steel.frequency.setValueAtTime(isBig ? 2450 : 2120, now + 0.01);
      steel.frequency.exponentialRampToValueAtTime(1680, now + (isBig ? 0.42 : 0.19));
      const stg = this.ctx.createGain();
      stg.gain.setValueAtTime(0.11 * Math.min(1.25, mul), now + 0.01);
      stg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.45 : 0.21));
      steel.connect(stg);
      this.connectBus(stg, 'sfx', 0.15, 0.62);
      steel.start(now + 0.01);
      steel.stop(now + (isBig ? 0.48 : 0.23));

      if (strength !== 'light') {
        const taiko = this.ctx.createOscillator();
        taiko.type = 'sine';
        taiko.frequency.setValueAtTime(135, now);
        taiko.frequency.exponentialRampToValueAtTime(52, now + (isBig ? 0.48 : 0.26));
        const tg = this.ctx.createGain();
        tg.gain.setValueAtTime(0.34 * Math.min(1.3, mul), now);
        tg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.52 : 0.28));
        taiko.connect(tg);
        this.connectBus(tg, 'sfx', 0, 0.7);
        taiko.start(now);
        taiko.stop(now + (isBig ? 0.55 : 0.3));
      }
    } else if (theme === 'repulsor') {
      // REPULSOR BLAST: Iconic Iron Man rising turbine charge-whine + concussive plasma cannon blast!
      const charge = this.ctx.createOscillator();
      charge.type = 'sine';
      charge.frequency.setValueAtTime(isBig ? 480 : 620, now);
      charge.frequency.exponentialRampToValueAtTime(isBig ? 2850 : 2100, now + 0.065);
      charge.frequency.exponentialRampToValueAtTime(140, now + (isBig ? 0.44 : 0.2));
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.24 * Math.min(1.3, mul), now + 0.035);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.46 : 0.22));
      charge.connect(cg);
      this.connectBus(cg, 'sfx', 0, 0.58);
      charge.start(now);
      charge.stop(now + (isBig ? 0.48 : 0.24));

      // Plasma cannon air-burst
      const blast = this.ctx.createBufferSource();
      blast.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isBig ? 2600 : 1900, now + 0.025);
      bp.frequency.exponentialRampToValueAtTime(240, now + (isBig ? 0.42 : 0.18));
      bp.Q.value = 2.4;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.28 * Math.min(1.3, mul), now + 0.025);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.44 : 0.2));
      blast.connect(bp);
      bp.connect(bg);
      this.connectBus(bg, 'sfx', 0, 0.62);
      blast.start(now + 0.025);
      blast.stop(now + (isBig ? 0.46 : 0.22));
    } else if (theme === 'web_zap') {
      // WEB ZAP: Snappy high-tension THWIP! + crackling Spider-Sense bio-electric discharge!
      const thwip = this.ctx.createBufferSource();
      thwip.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(isBig ? 6400 : 4900, now + 0.075);
      bp.Q.value = 5.2;
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.3 * Math.min(1.3, mul), now);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + (isBig ? 0.22 : 0.11));
      thwip.connect(bp);
      bp.connect(tg);
      this.connectBus(tg, 'sfx', -0.1, 0.48);
      thwip.start(now);
      thwip.stop(now + (isBig ? 0.24 : 0.13));

      // Bio-electric rapid double-crackle arcs
      const pulses = isBig ? [0.02, 0.08, 0.15] : strength === 'heavy' ? [0.02, 0.07] : [0.015];
      pulses.forEach((delay, idx) => {
        const z = this.ctx!.createOscillator();
        z.type = 'sawtooth';
        z.frequency.setValueAtTime(1950 - idx * 320, now + delay);
        z.frequency.exponentialRampToValueAtTime(280, now + delay + 0.09);
        const zg = this.ctx!.createGain();
        zg.gain.setValueAtTime(0.14 * Math.min(1.25, mul), now + delay);
        zg.gain.exponentialRampToValueAtTime(0.0008, now + delay + 0.1);
        z.connect(zg);
        this.connectBus(zg, 'sfx', idx % 2 === 0 ? 0.18 : -0.18, 0.5);
        z.start(now + delay);
        z.stop(now + delay + 0.11);
      });
    } else if (theme === 'shield_clang') {
      // SHIELD CLANG: Iconic resonant Vibranium Shield metallic bell-ring + heroic impact boom!
      const partials =
        strength === 'light'
          ? [784, 1568, 2150]
          : isBig
            ? [440, 880, 1212, 1860, 2640, 3420]
            : [587, 1175, 1615, 2480];
      partials.forEach((freq, i) => {
        const dur = isBig ? 0.85 : strength === 'heavy' ? 0.48 : 0.24;
        const osc = this.ctx!.createOscillator();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + dur);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime((0.17 / (1 + i * 0.35)) * Math.min(1.3, mul), now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
        osc.connect(g);
        this.connectBus(g, 'sfx', i % 2 === 0 ? -0.15 : 0.15, 0.72);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      });
    }
  }

  public playCountdownBeep(step: 3 | 2 | 1 | 0): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (step === 0) {
      // FIGHT! Energetic arcade go-chime + boxing ring bell!
      for (const [i, freq] of [784, 1174.6, 1568].entries()) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18 / (1 + i * 0.35), now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
        osc.connect(g);
        this.connectBus(g, 'sfx', 0, 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      }
      this.playRoundBell();
      return;
    }

    // Crisp 3 -> 2 -> 1 arcade ready beep stepping upward in pitch
    const freq = step === 3 ? 520 : step === 2 ? 600 : 690;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.16);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
    osc.connect(g);
    this.connectBus(g, 'sfx', 0, 0.28);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playParryDeflect(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const freqs =
      this.hitFxTheme === 'gold'
        ? [880, 1318.5, 1760, 2637]
        : this.hitFxTheme === 'neon'
          ? [620, 1240, 2480]
          : this.hitFxTheme === 'crimson'
            ? [1180, 2340, 3680]
            : this.hitFxTheme === 'repulsor'
              ? [740, 1480, 2960]
              : this.hitFxTheme === 'web_zap'
                ? [920, 1640, 2880]
                : this.hitFxTheme === 'shield_clang'
                  ? [587, 1175, 1615, 2480, 3320]
                  : [780, 1320, 2140];
    freqs.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type =
        this.hitFxTheme === 'neon' || this.hitFxTheme === 'web_zap'
          ? 'sawtooth'
          : i === 0
            ? 'triangle'
            : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(
        this.hitFxTheme === 'neon' || this.hitFxTheme === 'repulsor'
          ? f * 1.38
          : this.hitFxTheme === 'shield_clang'
            ? f * 0.99
            : f * 0.72,
        now + (this.hitFxTheme === 'shield_clang' ? 0.55 : 0.34)
      );
      gain.gain.setValueAtTime(0.22 / (i * 0.6 + 1), now);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + (this.hitFxTheme === 'shield_clang' ? 0.62 : 0.38)
      );
      osc.connect(gain);
      this.connectBus(gain, 'sfx', 0, 0.7);
      osc.start(now);
      osc.stop(now + (this.hitFxTheme === 'shield_clang' ? 0.65 : 0.4));
    });

    this.playImpact('heavy');
    this.playCrowdReaction('parry');
  }

  public playShutterRattle(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    for (const delay of [0, 0.11]) {
      const t0 = now + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(460 - delay * 400, t0);
      bp.Q.value = 5.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(delay === 0 ? 0.26 : 0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);

      src.connect(bp);
      bp.connect(gain);
      this.connectBus(gain, 'sfx', (Math.random() - 0.5) * 0.8, 0.65);
      src.start(t0);
      src.stop(t0 + 0.38);
    }
  }

  public playGroundSlam(intensity = 1.0): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const mul = Math.min(1.45, Math.max(0.45, intensity));

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(104, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.32);
    g.gain.setValueAtTime(0.54 * mul, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(g);
    this.connectBus(g, 'sfx', 0, 0.6);
    osc.start(now);
    osc.stop(now + 0.36);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1050, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + 0.28);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.3 * mul, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(lp);
    lp.connect(ng);
    this.connectBus(ng, 'sfx', 0, 0.5);
    src.start(now);
    src.stop(now + 0.3);
  }

  public playFootScuff(): void {
    if (!this.ctx || !this.sfxGain || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteNoiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2500, now);
    bp.frequency.exponentialRampToValueAtTime(1050, now + 0.08);
    bp.Q.value = 1.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(bp);
    bp.connect(gain);
    this.connectBus(gain, 'sfx', (Math.random() - 0.5) * 0.4, 0.2);
    src.start(now);
    src.stop(now + 0.1);
  }

  public triggerMuffledPlayerHit(): void {
    this.playImpact('heavy');
    this.muffledTimer = 0.92;
    if (this.ctx && this.masterFilter) {
      const now = this.ctx.currentTime;
      this.masterFilter.frequency.cancelScheduledValues(now);
      this.masterFilter.frequency.setValueAtTime(420, now);
      this.masterFilter.frequency.exponentialRampToValueAtTime(18500, now + 0.92);
    }
  }

  public update(dt: number, inCombat: boolean, wpm: number): void {
    if (!this.ctx || !this.masterFilter || this.muted) return;

    if (this.muffledTimer > 0) {
      this.muffledTimer = Math.max(0, this.muffledTimer - dt);
    }

    if (this.ambienceVol > 0.01) {
      this.ambientEventTimer -= dt;
      if (this.ambientEventTimer <= 0) {
        this.ambientEventTimer = 4.2 + Math.random() * 5.2;
        const r = Math.random();
        if (this.weather === 'storm') {
          if (r < 0.35) this.playDistantThunder();
          else if (r < 0.72) this.playPassingScooter();
          else this.playDistantHorn();
        } else if (this.weather === 'rain') {
          if (r < 0.16) this.playDistantThunder();
          else if (r < 0.65) this.playPassingScooter();
          else this.playDistantHorn();
        } else if (this.timeOfDay === 'dusk') {
          if (r < 0.48) this.playPassingScooter();
          else this.playDistantHorn();
        } else {
          if (r < 0.52) this.playPassingScooter();
          else this.playDistantHorn();
        }
      }

      if (this.weather !== 'clear') {
        this.rainDropTimer -= dt;
        if (this.rainDropTimer <= 0) {
          this.rainDropTimer =
            this.weather === 'storm' ? 0.14 + Math.random() * 0.28 : 0.24 + Math.random() * 0.48;
          this.playRainDropPing();
        }
      }

      if (this.timeOfDay === 'dusk' && this.weather === 'clear') {
        this.cricketTimer -= dt;
        if (this.cricketTimer <= 0) {
          this.cricketTimer = 1.8 + Math.random() * 2.6;
          this.playDuskCricketChirp();
        }
      }
    }

    if (this.audioMode === 'adaptive' && inCombat && this.sfxVol > 0.01) {
      const bpm = 94 + Math.min(48, wpm * 0.45);
      const stepDur = 60 / bpm / 2;
      this.beatTimer += dt;
      if (this.beatTimer >= stepDur) {
        this.beatTimer -= stepDur;
        this.triggerAdaptiveStep(this.beatStep, wpm);
        this.beatStep = (this.beatStep + 1) % 8;
      }
    }
  }

  private triggerAdaptiveStep(step: number, wpm: number): void {
    if (!this.ctx || !this.sfxGain || !this.whiteNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const intensity = Math.min(1, 0.38 + wpm / 105);

    if (step === 0 || step === 5 || (wpm >= 55 && step === 3)) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.13);
      g.gain.setValueAtTime(0.17 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      this.connectBus(g, 'sfx', 0, 0.1);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    if (step === 2 || step === 6) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      bp.Q.value = 1.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(bp);
      bp.connect(g);
      this.connectBus(g, 'sfx', 0, 0.22);
      src.start(now);
      src.stop(now + 0.095);
    }

    if (wpm >= 20 && step % 2 === 1) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.whiteNoiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5600;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.028 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      src.connect(hp);
      hp.connect(g);
      this.connectBus(g, 'sfx', step === 3 ? -0.25 : 0.25, 0.06);
      src.start(now);
      src.stop(now + 0.04);
    }

    if (wpm >= 35 && (step === 0 || step === 4 || step === 6)) {
      const notes = [55, 55, 65.4, 49];
      const f = notes[(step >> 1) % notes.length];
      const bass = this.ctx.createOscillator();
      bass.type = 'triangle';
      bass.frequency.value = f;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 240;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.075 * intensity, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      bass.connect(lp);
      lp.connect(bg);
      this.connectBus(bg, 'sfx');
      bass.start(now);
      bass.stop(now + 0.18);
    }
  }
}
