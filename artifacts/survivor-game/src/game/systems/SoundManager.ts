/**
 * SoundManager — procedural audio via Web Audio API.
 * All sounds are synthesized at runtime; no external files needed.
 *
 * Two independent audio paths:
 *   SFX  → masterGain (gain 0.35) → destination
 *   Music → musicMasterGain       → destination
 *
 * Music phases (driven by elapsed run time in seconds):
 *   Phase 0 — Calm   (  0–120 s) : BPM 112, full rests, bass A2
 *   Phase 1 — Tense  (120–240 s) : BPM 132, fewer rests, bass slightly raised
 *   Phase 2 — Frantic (240 s+)   : BPM 158, minimal rests, bass raised more
 */
export class SoundManager {
  private static _instance: SoundManager | null = null;
  private static readonly MUTE_STORAGE_KEY = 'survivor_muted';
  private static readonly MUSIC_MUTE_STORAGE_KEY = 'survivor_music_muted';

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private _muted = false;

  private lastHitTime = 0;
  private lastXPTime = 0;
  private readonly HIT_THROTTLE_MS = 60;
  private readonly XP_THROTTLE_MS = 120;

  // ── Music state ────────────────────────────────────────────────────────────
  private musicMasterGain: GainNode | null = null;
  private _musicMuted = false;
  private musicActive = false;
  /** Target gain when music is playing (not muted) */
  private readonly MUSIC_VOLUME = 0.22;

  // Continuous drone oscillators
  private musicBassOsc: OscillatorNode | null = null;
  private musicPad1: OscillatorNode | null = null;
  private musicPad2: OscillatorNode | null = null;
  private musicPadGain: GainNode | null = null;
  private musicBassGain: GainNode | null = null;
  // LFO oscillators (must be tracked for proper teardown)
  private musicLfoBass: OscillatorNode | null = null;
  private musicLfoPad: OscillatorNode | null = null;

  // Melody step-sequencer
  private musicSchedulerTimer: ReturnType<typeof setTimeout> | null = null;
  private musicNextNoteTime = 0;
  private musicStepIndex = 0;

  // ── Dynamic BPM / rhythm (mutated as phases evolve) ──────────────────────
  /** Current 8th-note duration in seconds — interpolates toward _targetStep */
  private _step = (60 / 112) / 2;
  /** Target 8th-note step the scheduler is moving toward */
  private _targetStep = (60 / 112) / 2;
  /** Current rest-fill probability — interpolates toward _targetRestFill */
  private _restFill = 0;
  /** Target rest-fill the scheduler is moving toward */
  private _targetRestFill = 0;
  /**
   * Interpolation alpha per scheduler tick (every ~80 ms).
   * ~0.012 means ≈85 % of the way there in ~10 seconds of real time.
   */
  private readonly INTERP_ALPHA = 0.012;

  private readonly LOOKAHEAD = 0.1;           // schedule this far ahead (s)
  private readonly SCHED_INTERVAL_MS = 80;    // re-schedule every N ms

  // Phase tracking
  private _musicPhase = -1;  // -1 = not started

  /** BPM targets for each phase */
  private readonly PHASE_BPM   = [112, 132, 158] as const;
  /** Bass root frequency (Hz) for each phase */
  private readonly PHASE_BASS  = [110.0, 116.5, 123.5] as const;
  /** Target rest-fill probability for each phase (higher = denser melody) */
  private readonly PHASE_REST_FILL = [0.0, 0.45, 0.80] as const;
  /** Phase thresholds in elapsed seconds */
  private readonly PHASE_AT    = [0, 120, 240] as const;

  // Minor-pentatonic scale (A): A3 C4 D4 E4 G4 A4 C5
  private readonly SCALE = [220, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

  // Melody pattern: indices into SCALE; -1 = rest
  private readonly MELODY_PATTERN = [
    0, -1,  2,  4,  2, -1,  1,  4,
    3,  5,  4,  2,  6,  4,  2,  1,
    0, -1,  4,  2,  3, -1,  2,  5,
    4,  2,  0, -1,  3,  5,  4,  2,
  ];

  private constructor() {
    try {
      this._muted = localStorage.getItem(SoundManager.MUTE_STORAGE_KEY) === 'true';
      this._musicMuted = localStorage.getItem(SoundManager.MUSIC_MUTE_STORAGE_KEY) === 'true';
    } catch { /* localStorage unavailable */ }
  }

  static get instance(): SoundManager {
    if (!SoundManager._instance) {
      SoundManager._instance = new SoundManager();
    }
    return SoundManager._instance;
  }

  // ── Context / routing helpers ───────────────────────────────────────────────

  private getCtx(): AudioContext | null {
    if (this.ctx?.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
      this.musicMasterGain = null;
    }
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();

        // SFX path
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.35;
        this.masterGain.connect(this.ctx.destination);

        // Music path (independent gain node)
        this.musicMasterGain = this.ctx.createGain();
        this.musicMasterGain.gain.value = 0;
        this.musicMasterGain.connect(this.ctx.destination);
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

  private musicDest(): GainNode | null {
    this.getCtx();
    return this.musicMasterGain;
  }

  // ── SFX mute ────────────────────────────────────────────────────────────────

  get muted() { return this._muted; }
  set muted(v: boolean) {
    this._muted = v;
    try { localStorage.setItem(SoundManager.MUTE_STORAGE_KEY, String(v)); } catch {}
  }

  // ── Music mute ─────────────────────────────────────────────────────────────

  get musicMuted() { return this._musicMuted; }
  set musicMuted(v: boolean) {
    this._musicMuted = v;
    if (this.musicMasterGain && this.ctx) {
      const t = this.ctx.currentTime;
      if (v) {
        this.musicMasterGain.gain.linearRampToValueAtTime(0, t + 0.3);
      } else if (this.musicActive) {
        this.musicMasterGain.gain.linearRampToValueAtTime(this.MUSIC_VOLUME, t + 0.3);
      }
    }
    try { localStorage.setItem(SoundManager.MUSIC_MUTE_STORAGE_KEY, String(v)); } catch {}
  }

  // ── Music playback ─────────────────────────────────────────────────────────

  /** Start the background music with a fade-in.
   *  Always initializes audio nodes regardless of mute state —
   *  mute is handled by setting musicMasterGain to 0, not by skipping init.
   */
  startMusic() {
    const ctx = this.getCtx();
    const dest = this.musicDest();
    if (!ctx || !dest || this.musicActive) return;

    this.musicActive = true;

    // Reset phase state for a fresh run
    this._musicPhase = -1;
    const initialStep = (60 / this.PHASE_BPM[0]) / 2;
    this._step = initialStep;
    this._targetStep = initialStep;
    this._restFill = this.PHASE_REST_FILL[0];
    this._targetRestFill = this.PHASE_REST_FILL[0];

    const t = ctx.currentTime;
    dest.gain.cancelScheduledValues(t);
    dest.gain.setValueAtTime(0, t);
    // Only ramp up if music is not muted (SFX mute is independent)
    if (!this._musicMuted) {
      dest.gain.linearRampToValueAtTime(this.MUSIC_VOLUME, t + 2.0);
    }

    // ── Bass drone ────────────────────────────────────────────────────────────
    this.musicBassGain = ctx.createGain();
    this.musicBassGain.gain.value = 0.55;
    this.musicBassGain.connect(dest);

    this.musicBassOsc = ctx.createOscillator();
    this.musicBassOsc.type = 'sine';
    this.musicBassOsc.frequency.value = this.PHASE_BASS[0]; // A2
    this.musicBassOsc.connect(this.musicBassGain);
    this.musicBassOsc.start(t);

    // Slow LFO on bass for subtle movement (tracked for teardown)
    this.musicLfoBass = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    this.musicLfoBass.type = 'sine';
    this.musicLfoBass.frequency.value = 0.15;
    lfoGain.gain.value = 2.5; // ±2.5 Hz detune
    this.musicLfoBass.connect(lfoGain);
    lfoGain.connect(this.musicBassOsc.frequency);
    this.musicLfoBass.start(t);

    // ── Ambient pad (two slightly detuned oscillators) ────────────────────────
    this.musicPadGain = ctx.createGain();
    this.musicPadGain.gain.value = 0.22;

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 900;
    padFilter.Q.value = 0.7;

    this.musicPadGain.connect(padFilter);
    padFilter.connect(dest);

    this.musicPad1 = ctx.createOscillator();
    this.musicPad1.type = 'triangle';
    this.musicPad1.frequency.value = 220.0; // A3
    this.musicPad1.connect(this.musicPadGain);
    this.musicPad1.start(t);

    this.musicPad2 = ctx.createOscillator();
    this.musicPad2.type = 'triangle';
    this.musicPad2.frequency.value = 220.4; // A3 slightly detuned → chorus
    this.musicPad2.connect(this.musicPadGain);
    this.musicPad2.start(t);

    // Slow volume LFO on pad (tracked for teardown)
    this.musicLfoPad = ctx.createOscillator();
    const padLfoGain = ctx.createGain();
    this.musicLfoPad.type = 'sine';
    this.musicLfoPad.frequency.value = 0.08;
    padLfoGain.gain.value = 0.06;
    this.musicLfoPad.connect(padLfoGain);
    padLfoGain.connect(this.musicPadGain.gain);
    this.musicLfoPad.start(t);

    // ── Melody step sequencer ─────────────────────────────────────────────────
    this.musicStepIndex = 0;
    this.musicNextNoteTime = ctx.currentTime + 2.0; // wait for fade-in
    this._scheduleMelodyLoop(ctx, dest);
  }

  /**
   * Call every game frame (when not paused) with the elapsed run time in seconds.
   * Transitions the music through calm → tense → frantic phases smoothly.
   */
  updateMusicPhase(elapsedSeconds: number) {
    if (!this.musicActive || !this.ctx || !this.musicBassOsc) return;

    // Determine which phase we're in
    let targetPhase = 0;
    for (let i = this.PHASE_AT.length - 1; i >= 0; i--) {
      if (elapsedSeconds >= this.PHASE_AT[i]) {
        targetPhase = i;
        break;
      }
    }

    if (targetPhase === this._musicPhase) return; // no change needed
    this._musicPhase = targetPhase;

    const ctx = this.ctx;
    const t = ctx.currentTime;

    // ── Set target BPM/density — scheduler will interpolate gradually ─────────
    this._targetStep = (60 / this.PHASE_BPM[targetPhase]) / 2;
    this._targetRestFill = this.PHASE_REST_FILL[targetPhase];

    // ── Glide bass frequency up for rising tension ────────────────────────────
    const targetBassFreq = this.PHASE_BASS[targetPhase];
    this.musicBassOsc.frequency.cancelScheduledValues(t);
    this.musicBassOsc.frequency.setValueAtTime(this.musicBassOsc.frequency.value, t);
    this.musicBassOsc.frequency.linearRampToValueAtTime(targetBassFreq, t + 4.0);

    // ── Gradually raise LFO speed for agitation in later phases ──────────────
    if (this.musicLfoBass) {
      const lfoTarget = targetPhase === 0 ? 0.15 : targetPhase === 1 ? 0.22 : 0.32;
      this.musicLfoBass.frequency.cancelScheduledValues(t);
      this.musicLfoBass.frequency.setValueAtTime(this.musicLfoBass.frequency.value, t);
      this.musicLfoBass.frequency.linearRampToValueAtTime(lfoTarget, t + 4.0);
    }

    // ── Raise pad gain slightly in later phases for density ───────────────────
    if (this.musicPadGain) {
      const padTarget = targetPhase === 0 ? 0.22 : targetPhase === 1 ? 0.28 : 0.34;
      this.musicPadGain.gain.cancelScheduledValues(t);
      this.musicPadGain.gain.setValueAtTime(this.musicPadGain.gain.value, t);
      this.musicPadGain.gain.linearRampToValueAtTime(padTarget, t + 4.0);
    }
  }

  private _scheduleMelodyLoop(ctx: AudioContext, dest: GainNode) {
    const schedule = () => {
      if (!this.musicActive) return;

      // ── Gradually interpolate tempo and density toward phase targets ──────────
      this._step     += (this._targetStep     - this._step)     * this.INTERP_ALPHA;
      this._restFill += (this._targetRestFill - this._restFill) * this.INTERP_ALPHA;

      const now = ctx.currentTime;
      const until = now + this.LOOKAHEAD + this._step;

      while (this.musicNextNoteTime < until) {
        const stepFreqIdx = this.MELODY_PATTERN[
          this.musicStepIndex % this.MELODY_PATTERN.length
        ];
        this.musicStepIndex++;

        const isRest = stepFreqIdx < 0;

        // In higher phases, some rests become notes (raises density gradually)
        if (!isRest || (isRest && Math.random() < this._restFill)) {
          const freqIdx = isRest
            ? Math.floor(Math.random() * this.SCALE.length) // fill rest with random scale note
            : stepFreqIdx;
          this._playMelodyNote(ctx, dest, this.SCALE[freqIdx], this.musicNextNoteTime);
        }

        this.musicNextNoteTime += this._step;
      }

      this.musicSchedulerTimer = setTimeout(schedule, this.SCHED_INTERVAL_MS);
    };

    schedule();
  }

  private _playMelodyNote(ctx: AudioContext, dest: GainNode, freq: number, at: number) {
    // Smoothly scale note gain as rest-fill increases (0 → max 0.34)
    const phaseGain = 0.28 + this._restFill * 0.075;

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0, at);
    noteGain.gain.linearRampToValueAtTime(phaseGain, at + 0.02);
    noteGain.gain.setValueAtTime(phaseGain, at + this._step * 0.55);
    noteGain.gain.exponentialRampToValueAtTime(0.001, at + this._step * 0.95);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq * 1.8;
    filter.Q.value = 1.2;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    // Slight pitch "pluck" sweep
    osc.frequency.setValueAtTime(freq * 1.04, at);
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.06);

    osc.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(dest);

    const stop = at + this._step * 1.1;
    osc.start(at);
    osc.stop(stop);
  }

  /** Fade out music (game over or scene change). */
  stopMusic(fadeDuration = 1.5) {
    if (!this.musicActive) return;
    this.musicActive = false;
    this._musicPhase = -1;

    if (this.musicSchedulerTimer !== null) {
      clearTimeout(this.musicSchedulerTimer);
      this.musicSchedulerTimer = null;
    }

    // Capture the current session's oscillators NOW (before class fields
    // could be reassigned by a new run starting during the fade-out).
    const bassOsc = this.musicBassOsc;
    const pad1    = this.musicPad1;
    const pad2    = this.musicPad2;
    const lfoBass = this.musicLfoBass;
    const lfoPad  = this.musicLfoPad;

    // Clear class fields immediately so a new startMusic() call gets a clean slate.
    this.musicBassOsc  = null;
    this.musicPad1     = null;
    this.musicPad2     = null;
    this.musicBassGain = null;
    this.musicPadGain  = null;
    this.musicLfoBass  = null;
    this.musicLfoPad   = null;

    const ctx  = this.ctx;
    const dest = this.musicMasterGain;
    if (!ctx || !dest) {
      // No audio context — kill captured nodes directly.
      try { bassOsc?.stop(); } catch { /* already stopped */ }
      try { pad1?.stop();    } catch { /* already stopped */ }
      try { pad2?.stop();    } catch { /* already stopped */ }
      try { lfoBass?.stop(); } catch { /* already stopped */ }
      try { lfoPad?.stop();  } catch { /* already stopped */ }
      return;
    }

    const t = ctx.currentTime;
    dest.gain.cancelScheduledValues(t);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.linearRampToValueAtTime(0, t + fadeDuration);

    // Stop ALL captured oscillators (not class fields) after the fade.
    setTimeout(() => {
      try { bassOsc?.stop(); } catch { /* already stopped */ }
      try { pad1?.stop();    } catch { /* already stopped */ }
      try { pad2?.stop();    } catch { /* already stopped */ }
      try { lfoBass?.stop(); } catch { /* already stopped */ }
      try { lfoPad?.stop();  } catch { /* already stopped */ }
    }, (fadeDuration + 0.1) * 1000);
  }

  /** Fade music out during a pause (level-up screen, etc.). */
  pauseMusic() {
    if (!this.musicActive) return;

    if (this.musicSchedulerTimer !== null) {
      clearTimeout(this.musicSchedulerTimer);
      this.musicSchedulerTimer = null;
    }

    const ctx = this.ctx;
    const dest = this.musicMasterGain;
    if (!ctx || !dest) return;

    const t = ctx.currentTime;
    dest.gain.cancelScheduledValues(t);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.linearRampToValueAtTime(0, t + 0.4);
  }

  /** Fade music back in after a pause (only if not muted). */
  resumeMusic() {
    if (!this.musicActive) return;

    const ctx = this.getCtx();
    const dest = this.musicDest();
    if (!ctx || !dest) return;

    if (!this._musicMuted) {
      const t = ctx.currentTime;
      dest.gain.cancelScheduledValues(t);
      dest.gain.setValueAtTime(dest.gain.value, t);
      dest.gain.linearRampToValueAtTime(this.MUSIC_VOLUME, t + 0.5);
    }

    // Restart scheduler
    const t = ctx.currentTime;
    this.musicNextNoteTime = Math.max(this.musicNextNoteTime, t + 0.5);
    this._scheduleMelodyLoop(ctx, dest);
  }


  // ── SFX methods ────────────────────────────────────────────────────────────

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
