/**
 * SoundManager — procedural audio via Web Audio API.
 * All sounds are synthesized at runtime; no external files needed.
 */
export class SoundManager {
  private static _instance: SoundManager | null = null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private _muted = false;

  private lastHitTime = 0;
  private lastXPTime = 0;
  private readonly HIT_THROTTLE_MS = 60;
  private readonly XP_THROTTLE_MS = 120;

  private constructor() {}

  static get instance(): SoundManager {
    if (!SoundManager._instance) {
      SoundManager._instance = new SoundManager();
    }
    return SoundManager._instance;
  }

  private getCtx(): AudioContext | null {
    if (this.ctx?.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
    }
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.35;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private out(): AudioNode | null {
    this.getCtx();
    return this._muted ? null : this.masterGain;
  }

  get muted() { return this._muted; }
  set muted(v: boolean) { this._muted = v; }

  /** Short zap — Magic Bolt fires */
  playAttack() {
    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.12);
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  /** Soft thud — enemy hit (throttled so rapid hits don't spam) */
  playHit() {
    const ms = Date.now();
    if (ms - this.lastHitTime < this.HIT_THROTTLE_MS) return;
    this.lastHitTime = ms;

    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const bufSize = ctx.sampleRate * 0.06;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(t);
    noise.stop(t + 0.08);
  }

  /** Sharp crack — critical hit */
  playCrit() {
    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(700, t);
    osc.frequency.exponentialRampToValueAtTime(1400, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.15);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.17);

    const snapSize = ctx.sampleRate * 0.04;
    const snapBuf = ctx.createBuffer(1, snapSize, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapSize; i++) snapData[i] = Math.random() * 2 - 1;
    const snap = ctx.createBufferSource();
    snap.buffer = snapBuf;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.3, t);
    snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    snap.connect(snapGain);
    snapGain.connect(dest);
    snap.start(t);
    snap.stop(t + 0.05);
  }

  /** Bright chime — XP gem collected (throttled) */
  playXPCollect() {
    const ms = Date.now();
    if (ms - this.lastXPTime < this.XP_THROTTLE_MS) return;
    this.lastXPTime = ms;

    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const freqs = [1046.5, 1318.5];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = t + i * 0.06;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.35, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(at);
      osc.stop(at + 0.2);
    });
  }

  /** Ascending fanfare — level up */
  playLevelUp() {
    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      const at = t + i * 0.12;

      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = freq;

      harm.type = 'sine';
      harm.frequency.value = freq * 2;

      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.4, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.3);

      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.3;

      osc.connect(gain);
      harm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(dest);

      osc.start(at);
      harm.start(at);
      osc.stop(at + 0.35);
      harm.stop(at + 0.35);
    });
  }

  /** Descending drone — death / game over */
  playDeath() {
    const ctx = this.getCtx();
    const dest = this.out();
    if (!ctx || !dest) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 1.4);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.setValueAtTime(0.5, t + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 1.7);

    const bufSize = ctx.sampleRate * 0.15;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(t);
    noise.stop(t + 0.2);
  }
}
