import { audioManager } from '../../core/audio';
import { PROP_SPECS } from './catalog';
import type { CosmoGulpEvent, HoleLevel, MidStageEventKind, PropArchetypeId, TutorialStepId } from './types';

// Cheerful C-major pentatonic scale (C5 -> E6) for ascending gulp combos
const PENTATONIC_C5: readonly number[] = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
];

// Music has its own cap of 8, so the whole game stays a little over 20 voices
export const MAX_SFX_VOICES = 14;
// Together with the music ceiling (0.15) the sum stays under -1 dBFS whatever the events do
const SFX_KNEE = 0.5;
const SFX_CEILING = 0.72;

// Higher survives longer when the voice limit is reached
const P_DISTANT = 0;
const P_CLUTTER = 1;
const P_SPARKLE = 2;
const P_GULP = 3;
const P_FLAVOUR = 4;
const P_EVENT = 5;
const P_MILESTONE = 6;

const RIVAL_NEAR_DIST = 12;
const RIVAL_SILENT_DIST = 34;

const PLAYER_GULP_MIN_GAP_SEC = 0.058;
const STREAK_RESET_GAP_SEC = 0.72;
const RIVAL_DUCK_AFTER_PLAYER_SEC = 0.25;
const DANGER_MIN_GAP_SEC = 4;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Transparent below `knee`, then bends so that the output never reaches `ceiling`. */
export function createSoftClipper(ctx: BaseAudioContext, knee: number, ceiling: number): WaveShaperNode {
  const curve = new Float32Array(8193);
  const room = ceiling - knee;
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    const a = Math.abs(x);
    curve[i] = a <= knee ? x : Math.sign(x) * (knee + room * Math.tanh((a - knee) / room));
  }
  const shaper = ctx.createWaveShaper();
  shaper.curve = curve;
  return shaper;
}

interface Voice {
  source: AudioScheduledSourceNode;
  fade: GainNode;
  priority: number;
  start: number;
  end: number;
}

interface VoiceOpts {
  duration: number;
  volume: number;
  priority: number;
  delay?: number;
  attack?: number;
  ui?: boolean;
}

interface ToneOpts extends VoiceOpts {
  freq: number;
  endFreq?: number;
  /** Extra pitch points as [fraction of duration, Hz]; replaces `endFreq`. */
  bend?: ReadonlyArray<readonly [number, number]>;
  type: OscillatorType;
  filter?: { type: BiquadFilterType; freq: number; endFreq?: number; q: number };
}

interface NoiseOpts extends VoiceOpts {
  filterType: BiquadFilterType;
  freqStart: number;
  freqEnd: number;
  q: number;
}

export class CosmoGulpAudio {
  private bus: GainNode | null = null;
  private gameplayBus: GainNode | null = null;
  private clipper: WaveShaperNode | null = null;
  private busCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private noiseCtx: AudioContext | null = null;
  private voices: Voice[] = [];

  private lastPlayed = new Map<string, number>();
  private gulpStreak = 0;
  private dominoVariant = 0;
  private playerLeads = false;
  private playerPos: { x: number; z: number } | null = null;
  private paused = false;
  private feverActive = false;

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (this.gameplayBus && this.busCtx && this.busCtx.state === 'running') {
      const now = this.busCtx.currentTime;
      const g = this.gameplayBus.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(paused ? 0 : 1, now + 0.05);
    }
  }

  setFever(active: boolean): void {
    if (this.feverActive === active) return;
    this.feverActive = active;
    if (active) {
      this.playFeverStart();
    }
  }

  handleEvents(events: readonly CosmoGulpEvent[]): void {
    if (events.length === 0) return;
    // Lead and position are tracked even while muted/paused, so unmuting never plays a stale cue
    for (const ev of events) {
      this.trackPlayer(ev);
      if (ev.type === 'fever-change') {
        this.feverActive = ev.active;
      } else if (ev.type === 'stage-complete') {
        this.playerLeads = false;
        this.feverActive = false;
      }
    }

    if (!this.canPlaySfx() || this.paused) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return;
    }

    for (const ev of events) this.playEvent(ctx, ev);
  }

  private trackPlayer(ev: CosmoGulpEvent): void {
    if ((ev.type === 'prop-gulp' || ev.type === 'level-up' || ev.type === 'powerup') && ev.byPlayer) {
      this.playerPos = { x: ev.x, z: ev.z };
    }
  }

  private playEvent(ctx: AudioContext, ev: CosmoGulpEvent): void {
    switch (ev.type) {
      case 'prop-gulp':
        if (ev.byPlayer) this.playPropGulp(ctx, ev.level, ev.archetype, ev.combo);
        else this.playRivalPropGulp(ctx, ev.level, ev.x, ev.z);
        break;
      case 'prop-boing':
        if (ev.byPlayer) this.playPropBoing(ctx);
        break;
      case 'domino-hit':
        this.playDominoHit(ctx);
        break;
      case 'pinata-burst':
        this.playPinataBurst(ctx);
        break;
      case 'relic-found':
        this.playRelicFound(ctx, ev.count);
        break;
      case 'level-up':
        if (ev.byPlayer) this.playLevelUp(ctx, ev.level);
        else this.playDistant(ctx, 'rival-level', 0.6, ev.x, ev.z, 392, 523.25);
        break;
      case 'powerup':
        if (ev.byPlayer) this.playPowerup(ctx, ev.kind);
        else this.playDistant(ctx, 'rival-power', 0.5, ev.x, ev.z, 660, 880);
        break;
      case 'mid-event':
        this.playMidEvent(ctx, ev.kind);
        break;
      case 'surge-start':
        if (ev.byPlayer) this.playSurgeStart(ctx);
        break;
      case 'rival-bump':
        this.playRivalBump(ctx, ev.playerWasSmaller);
        break;
      case 'hole-eaten':
        if (ev.eaterId === 0) this.playPlayerChomp(ctx);
        else if (ev.eatenId === 0) this.playPlayerEaten(ctx);
        else this.playDistant(ctx, 'rival-eats', 0.4, ev.x, ev.z, 220, 110);
        break;
      case 'crown-bounty':
        if (ev.eaterId === 0) this.triggerCrownBounty(ctx);
        break;
      case 'fever-change':
        if (ev.active) this.triggerFeverStart(ctx);
        break;
      case 'convoy-spawn':
        this.triggerConvoySpawn(ctx);
        break;
      case 'convoy-gulp':
        if (ev.byPlayer) this.triggerConvoyJackpot(ctx);
        else this.playDistant(ctx, 'rival-convoy', 0.5, ev.x, ev.z, 660, 987.77);
        break;
      case 'hole-return':
        if (ev.ringId === 0) this.playPlayerReturn(ctx);
        else this.playDistant(ctx, 'rival-return', 0.5, ev.x, ev.z, 300, 450);
        break;
      case 'danger-near':
        this.playDangerNear(ctx);
        break;
      case 'lead-change':
        this.playLeadChange(ctx, ev.ringId === 0);
        break;
      case 'landmark-gulp':
        this.playLandmarkGulp(ctx);
        break;
      case 'mega-sweep-start':
        this.playGrandFanfare(ctx);
        break;
      case 'tutorial-step':
        this.playTutorialStep(ctx, ev.step);
        break;
      case 'stage-complete':
        this.playerLeads = false;
        this.playStageComplete(ctx, ev.stars, ev.won);
        break;
    }
  }

  playUiTap(): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;

    this.tone(ctx, {
      freq: 480,
      endFreq: 660,
      duration: 0.055,
      type: 'triangle',
      volume: 0.11,
      attack: 0.005,
      priority: P_EVENT,
      ui: true,
    });
  }

  playPurchase(): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;

    const notes = [587.33, 880.0, 1174.66];
    for (let i = 0; i < notes.length; i++) {
      this.tone(ctx, {
        freq: notes[i],
        duration: i === notes.length - 1 ? 0.22 : 0.11,
        type: 'triangle',
        volume: 0.13,
        delay: i * 0.05,
        attack: 0.006,
        priority: P_EVENT,
        ui: true,
      });
      this.tone(ctx, {
        freq: notes[i] * 1.5,
        duration: 0.1,
        type: 'sine',
        volume: 0.045,
        delay: i * 0.05 + 0.01,
        attack: 0.005,
        priority: P_SPARKLE,
        ui: true,
      });
    }
  }

  playCrownBounty(): void {
    const ctx = this.getActiveSfxContext();
    if (ctx) this.triggerCrownBounty(ctx);
  }

  playFeverStart(): void {
    const ctx = this.getActiveSfxContext();
    if (ctx) this.triggerFeverStart(ctx);
  }

  playConvoySpawn(): void {
    const ctx = this.getActiveSfxContext();
    if (ctx) this.triggerConvoySpawn(ctx);
  }

  playConvoyJackpot(): void {
    const ctx = this.getActiveSfxContext();
    if (ctx) this.triggerConvoyJackpot(ctx);
  }

  dispose(): void {
    for (const voice of this.voices) {
      try {
        voice.source.stop();
        voice.source.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.voices = [];
    this.gameplayBus?.disconnect();
    this.bus?.disconnect();
    this.clipper?.disconnect();
    this.gameplayBus = null;
    this.bus = null;
    this.clipper = null;
    this.busCtx = null;
    this.noiseBuffer = null;
    this.noiseCtx = null;
    this.lastPlayed.clear();
    this.gulpStreak = 0;
    this.playerLeads = false;
    this.playerPos = null;
    this.paused = false;
    this.feverActive = false;
  }

  private getActiveSfxContext(): AudioContext | null {
    if (!this.canPlaySfx() || this.paused) return null;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return null;
    }
    return ctx;
  }

  private canPlaySfx(): boolean {
    return !audioManager.isMuted() && audioManager.isSfxEnabled();
  }

  /** True, and stamps the time, when `key` has not played within `gap` seconds. */
  private gate(ctx: AudioContext, key: string, gap: number): boolean {
    const last = this.lastPlayed.get(key);
    if (last !== undefined && ctx.currentTime - last < gap) return false;
    this.lastPlayed.set(key, ctx.currentTime);
    return true;
  }

  private getBus(ctx: AudioContext): GainNode {
    if (!this.bus || this.busCtx !== ctx) {
      this.gameplayBus?.disconnect();
      this.bus?.disconnect();
      this.clipper?.disconnect();
      this.gameplayBus = null;
      this.voices = [];
      this.bus = ctx.createGain();
      this.clipper = createSoftClipper(ctx, SFX_KNEE, SFX_CEILING);
      this.bus.connect(this.clipper);
      this.clipper.connect(ctx.destination);
      this.busCtx = ctx;
    }
    return this.bus;
  }

  private getGameplayBus(ctx: AudioContext): GainNode {
    const mainBus = this.getBus(ctx);
    if (!this.gameplayBus) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(this.paused ? 0 : 1, ctx.currentTime);
      g.connect(mainBus);
      this.gameplayBus = g;
    }
    return this.gameplayBus;
  }

  /** Frees a slot for a voice spanning start..end, or returns false if everything there matters more. */
  private makeRoom(ctx: AudioContext, priority: number, start: number, end: number): boolean {
    const now = ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    for (;;) {
      const overlapping = this.voices.filter((v) => v.start < end && v.end > start);
      const busiest = [start, ...overlapping.map((v) => v.start).filter((t) => t > start)].reduce(
        (max, t) => Math.max(max, overlapping.filter((v) => v.start <= t && v.end > t).length),
        0
      );
      if (busiest < MAX_SFX_VOICES) return true;

      let victim = overlapping[0];
      for (const v of overlapping) {
        if (v.priority < victim.priority || (v.priority === victim.priority && v.start < victim.start)) {
          victim = v;
        }
      }
      if (victim.priority > priority) return false;
      this.cut(ctx, victim);
    }
  }

  // Stopping a sounding oscillator outright clicks, so fade it over a few milliseconds
  private cut(ctx: AudioContext, voice: Voice): void {
    const now = ctx.currentTime;
    this.voices.splice(this.voices.indexOf(voice), 1);
    voice.fade.gain.setValueAtTime(1, now);
    voice.fade.gain.linearRampToValueAtTime(0, now + 0.012);
    voice.source.stop(voice.start > now ? now : now + 0.014);
  }

  private startVoice(
    ctx: AudioContext,
    source: AudioScheduledSourceNode,
    filter: BiquadFilterNode | null,
    start: number,
    dur: number,
    opts: VoiceOpts
  ): void {
    const targetBus = opts.ui ? this.getBus(ctx) : this.getGameplayBus(ctx);
    const attack = Math.min(opts.attack ?? 0.008, dur * 0.45);
    const env = ctx.createGain();
    const fade = ctx.createGain();
    // Noise can start a frame ahead of the first automation event, at the default gain of 1
    env.gain.value = 0;
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(opts.volume, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    env.gain.linearRampToValueAtTime(0, start + dur + 0.008);

    if (filter) {
      source.connect(filter);
      filter.connect(env);
    } else {
      source.connect(env);
    }
    env.connect(fade);
    fade.connect(targetBus);

    const end = start + dur + 0.012;
    this.voices.push({ source, fade, priority: opts.priority, start, end });
    source.onended = () => {
      fade.disconnect();
    };
    source.start(start);
    source.stop(end);
  }

  private tone(ctx: AudioContext, opts: ToneOpts): void {
    this.getBus(ctx);
    const dur = Math.max(0.024, opts.duration);
    const start = ctx.currentTime + (opts.delay ?? 0);
    if (!this.makeRoom(ctx, opts.priority, start, start + dur + 0.012)) return;

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(38, opts.freq), start);
    const bend = opts.bend ?? (opts.endFreq !== undefined ? ([[1, opts.endFreq]] as const) : []);
    for (const [at, hz] of bend) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(38, hz), start + dur * at);
    }

    let filter: BiquadFilterNode | null = null;
    if (opts.filter) {
      filter = ctx.createBiquadFilter();
      filter.type = opts.filter.type;
      filter.Q.setValueAtTime(opts.filter.q, start);
      filter.frequency.setValueAtTime(opts.filter.freq, start);
      if (opts.filter.endFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(opts.filter.endFreq, start + dur);
      }
    }
    this.startVoice(ctx, osc, filter, start, dur, opts);
  }

  private saw(
    ctx: AudioContext,
    freq: number,
    cutoffHz: number,
    volume: number,
    delay: number,
    duration: number,
    priority: number
  ): void {
    this.tone(ctx, {
      freq,
      duration,
      type: 'sawtooth',
      volume,
      delay,
      attack: 0.02,
      priority,
      filter: { type: 'lowpass', freq: cutoffHz, q: 0.95 },
    });
  }

  private noise(ctx: AudioContext, opts: NoiseOpts): void {
    this.getBus(ctx);
    const dur = Math.max(0.02, opts.duration);
    const start = ctx.currentTime + (opts.delay ?? 0);
    if (!this.makeRoom(ctx, opts.priority, start, start + dur + 0.012)) return;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = dur > src.buffer.duration;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.setValueAtTime(opts.q, start);
    filter.frequency.setValueAtTime(Math.max(40, opts.freqStart), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), start + dur);
    this.startVoice(ctx, src, filter, start, dur, opts);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseCtx === ctx) {
      return this.noiseBuffer;
    }
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.6));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + white * 0.14;
      b1 = 0.92 * b1 + white * 0.35;
      data[i] = clamp((b0 + b1) * 0.25 + white * 0.35, -1, 1);
    }

    this.noiseBuffer = buffer;
    this.noiseCtx = ctx;
    return buffer;
  }

  private playPropGulp(ctx: AudioContext, level: HoleLevel, archetype: PropArchetypeId, combo: number): void {
    const now = ctx.currentTime;
    const weight = (level - 1) / 9;

    // Body thump has its own gate so a building is still felt in the middle of a cone streak.
    // The triangle octave keeps it audible on phone speakers, which drop the sub.
    if (level >= 3 && this.gate(ctx, 'thump', 0.095)) {
      this.tone(ctx, {
        freq: 165 - 60 * weight,
        endFreq: 62 - 20 * weight,
        duration: 0.1 + 0.16 * weight,
        type: 'sine',
        volume: 0.1 + 0.14 * weight,
        attack: 0.006,
        priority: P_GULP,
      });
      if (level >= 6) {
        this.tone(ctx, {
          freq: 250 - 80 * weight,
          endFreq: 95,
          duration: 0.09 + 0.08 * weight,
          type: 'triangle',
          volume: 0.075,
          attack: 0.008,
          priority: P_SPARKLE,
        });
        this.noise(ctx, {
          filterType: 'lowpass',
          freqStart: 700,
          freqEnd: 140,
          q: 0.7,
          duration: 0.18 + 0.14 * weight,
          volume: 0.09,
          attack: 0.012,
          priority: P_CLUTTER,
        });
      }
    }

    this.playArchetypeFlavour(ctx, archetype);

    if (!this.gate(ctx, 'gulp', PLAYER_GULP_MIN_GAP_SEC)) return;

    const lastStreak = this.lastPlayed.get('streak');
    this.gulpStreak =
      lastStreak !== undefined && now - lastStreak < STREAK_RESET_GAP_SEC ? Math.min(7, this.gulpStreak + 1) : 0;
    this.lastPlayed.set('streak', now);

    const comboOffset = clamp(Math.round(combo) - 1, 0, 4);
    const step = Math.min(PENTATONIC_C5.length - 1, comboOffset + Math.floor(this.gulpStreak * 0.65));
    // Big things drop an octave but keep climbing the same scale
    const freq = PENTATONIC_C5[step] * (level >= 6 ? 0.5 : 1);

    this.tone(ctx, {
      freq: freq * 0.88,
      endFreq: freq,
      duration: 0.088 + 0.07 * weight,
      type: 'sine',
      volume: 0.135,
      attack: 0.004 + 0.01 * weight,
      priority: P_GULP,
    });
    if (level <= 5) {
      this.tone(ctx, {
        freq: freq * 2,
        endFreq: freq * 2.02,
        duration: 0.042,
        type: 'triangle',
        volume: level <= 2 ? 0.055 : 0.03,
        attack: 0.003,
        priority: P_SPARKLE,
      });
    }
    if (this.feverActive) {
      this.tone(ctx, {
        freq: freq * (level >= 6 ? 2 : 2.5),
        endFreq: freq * (level >= 6 ? 2.02 : 2.52),
        duration: 0.055,
        type: 'sine',
        volume: 0.032,
        delay: 0.012,
        attack: 0.004,
        priority: P_SPARKLE,
      });
    }
  }

  private playArchetypeFlavour(ctx: AudioContext, archetype: PropArchetypeId): void {
    if (archetype === 'duck') {
      if (!this.gate(ctx, 'quack', 0.25)) return;
      for (let i = 0; i < 2; i++) {
        this.tone(ctx, {
          freq: 520,
          bend: [
            [0.3, 610],
            [1, 330],
          ],
          duration: 0.1,
          type: 'sawtooth',
          volume: 0.13,
          delay: 0.03 + i * 0.12,
          attack: 0.012,
          priority: P_FLAVOUR,
          filter: { type: 'bandpass', freq: 1150, q: 3 },
        });
      }
    } else if (archetype === 'fountain') {
      if (!this.gate(ctx, 'plop', 0.25)) return;
      this.tone(ctx, {
        freq: 240,
        endFreq: 920,
        duration: 0.12,
        type: 'sine',
        volume: 0.14,
        delay: 0.03,
        attack: 0.008,
        priority: P_FLAVOUR,
      });
      this.noise(ctx, {
        filterType: 'bandpass',
        freqStart: 2400,
        freqEnd: 700,
        q: 0.9,
        duration: 0.28,
        volume: 0.07,
        delay: 0.09,
        attack: 0.02,
        priority: P_SPARKLE,
      });
    } else if (archetype === 'landmark') {
      // Inharmonic partials are what make it read as a bell rather than a chord
      const partials = [1, 2.76, 5.4];
      for (let i = 0; i < partials.length; i++) {
        this.tone(ctx, {
          freq: 392 * partials[i],
          duration: 1.3 - i * 0.35,
          type: 'sine',
          volume: 0.14 / (i + 1),
          delay: 0.06,
          attack: 0.004,
          priority: P_MILESTONE,
        });
      }
    } else if (PROP_SPECS[archetype].family === 'vehicle') {
      if (!this.gate(ctx, 'toot', 0.3)) return;
      for (let i = 0; i < 2; i++) {
        this.tone(ctx, {
          freq: 415.3,
          duration: i === 0 ? 0.07 : 0.13,
          type: 'square',
          volume: 0.05,
          delay: 0.04 + i * 0.09,
          attack: 0.01,
          priority: P_FLAVOUR,
          filter: { type: 'lowpass', freq: 1800, q: 0.8 },
        });
      }
    }
  }

  /** 0 when far from the player, 1 when next to them. */
  private nearness(x: number, z: number): number {
    if (!this.playerPos) return 0.5;
    const dist = Math.hypot(x - this.playerPos.x, z - this.playerPos.z);
    return clamp((RIVAL_SILENT_DIST - dist) / (RIVAL_SILENT_DIST - RIVAL_NEAR_DIST), 0, 1);
  }

  private playRivalPropGulp(ctx: AudioContext, level: HoleLevel, x: number, z: number): void {
    const near = this.nearness(x, z);
    const lastGulp = this.lastPlayed.get('gulp');
    if (near <= 0 || (lastGulp !== undefined && ctx.currentTime - lastGulp < RIVAL_DUCK_AFTER_PLAYER_SEC)) return;
    if (!this.gate(ctx, 'rival-gulp', 0.22)) return;
    this.tone(ctx, {
      freq: 360 - level * 18,
      endFreq: 440 - level * 18,
      duration: 0.05,
      type: 'sine',
      volume: 0.028 * near,
      attack: 0.006,
      priority: P_DISTANT,
    });
  }

  private playDistant(
    ctx: AudioContext,
    key: string,
    gap: number,
    x: number,
    z: number,
    from: number,
    to: number
  ): void {
    const near = this.nearness(x, z);
    if (near <= 0 || !this.gate(ctx, key, gap)) return;
    this.tone(ctx, {
      freq: from,
      endFreq: to,
      duration: 0.16,
      type: 'sine',
      volume: 0.04 * near,
      attack: 0.02,
      priority: P_DISTANT,
    });
  }

  private playLevelUp(ctx: AudioContext, level: HoleLevel): void {
    if (!this.gate(ctx, 'level-up', 0.24)) return;

    // Higher levels: longer climb, more bass, then a held chord
    const count = level <= 3 ? 3 : level <= 6 ? 4 : 5;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51].slice(0, count);
    const volume = 0.1 + level * 0.006;
    for (let i = 0; i < notes.length; i++) {
      this.tone(ctx, {
        freq: notes[i],
        duration: i === count - 1 ? 0.2 + level * 0.035 : 0.13,
        type: 'triangle',
        volume,
        delay: i * 0.065,
        attack: 0.008,
        priority: P_MILESTONE,
      });
    }
    const top = (count - 1) * 0.065;
    if (level >= 4) {
      this.tone(ctx, {
        freq: 130.81,
        endFreq: 261.63,
        duration: 0.3 + level * 0.02,
        type: 'triangle',
        volume: 0.08 + level * 0.008,
        attack: 0.02,
        priority: P_MILESTONE,
      });
    }
    if (level >= 6) {
      this.noise(ctx, {
        filterType: 'highpass',
        freqStart: 3000,
        freqEnd: 7000,
        q: 0.7,
        duration: 0.45,
        volume: 0.035 + level * 0.003,
        delay: top,
        attack: 0.05,
        priority: P_SPARKLE,
      });
    }
    if (level >= 8) {
      for (const freq of [523.25, 783.99, level >= 10 ? 1567.98 : 1318.51]) {
        this.tone(ctx, {
          freq,
          duration: 0.7,
          type: 'sine',
          volume: 0.07,
          delay: top + 0.06,
          attack: 0.03,
          priority: P_MILESTONE,
        });
      }
    }
  }

  private playPlayerChomp(ctx: AudioContext): void {
    for (let i = 0; i < 2; i++) {
      const delay = i * 0.14;
      this.tone(ctx, {
        freq: 230,
        endFreq: 60,
        duration: 0.13,
        type: 'triangle',
        volume: 0.22,
        delay,
        attack: 0.005,
        priority: P_MILESTONE,
      });
      this.noise(ctx, {
        filterType: 'bandpass',
        freqStart: 1500,
        freqEnd: 420,
        q: 1.2,
        duration: 0.09,
        volume: 0.13,
        delay,
        attack: 0.004,
        priority: P_EVENT,
      });
    }
    const chord = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < chord.length; i++) {
      this.tone(ctx, {
        freq: chord[i],
        duration: i === chord.length - 1 ? 0.4 : 0.22,
        type: 'triangle',
        volume: 0.12,
        delay: 0.29 + i * 0.055,
        attack: 0.008,
        priority: P_MILESTONE,
      });
    }
  }

  private playPlayerEaten(ctx: AudioContext): void {
    // Slide whistle down with a wobble, then a soft bounce: a cartoon "whoops"
    this.tone(ctx, {
      freq: 740,
      bend: [
        [0.2, 620],
        [0.3, 660],
        [0.5, 460],
        [0.6, 495],
        [1, 230],
      ],
      duration: 0.6,
      type: 'sine',
      volume: 0.15,
      attack: 0.03,
      priority: P_MILESTONE,
    });
    this.tone(ctx, {
      freq: 180,
      bend: [
        [0.35, 290],
        [1, 200],
      ],
      duration: 0.22,
      type: 'triangle',
      volume: 0.1,
      delay: 0.6,
      attack: 0.012,
      priority: P_MILESTONE,
    });
  }

  private playPlayerReturn(ctx: AudioContext): void {
    const notes = [392.0, 523.25, 783.99];
    for (let i = 0; i < notes.length; i++) {
      this.tone(ctx, {
        freq: notes[i] * 0.75,
        endFreq: notes[i],
        duration: i === notes.length - 1 ? 0.3 : 0.12,
        type: 'sine',
        volume: 0.13,
        delay: i * 0.085,
        attack: 0.012,
        priority: P_EVENT,
      });
    }
  }

  private playDangerNear(ctx: AudioContext): void {
    if (!this.gate(ctx, 'danger', DANGER_MIN_GAP_SEC)) return;
    const notes = [329.63, 277.18];
    for (let i = 0; i < notes.length; i++) {
      this.tone(ctx, {
        freq: notes[i],
        duration: 0.24,
        type: 'triangle',
        volume: 0.13,
        delay: i * 0.22,
        attack: 0.035,
        priority: P_EVENT,
      });
    }
  }

  private playLeadChange(ctx: AudioContext, playerFirst: boolean): void {
    if (playerFirst === this.playerLeads) return;
    this.playerLeads = playerFirst;
    if (!this.gate(ctx, 'lead', 1.2)) return;

    const notes = playerFirst ? [783.99, 1046.5, 1567.98] : [440.0, 349.23];
    for (let i = 0; i < notes.length; i++) {
      this.tone(ctx, {
        freq: notes[i],
        duration: i === notes.length - 1 ? 0.28 : 0.11,
        type: playerFirst ? 'triangle' : 'sine',
        volume: playerFirst ? 0.12 : 0.09,
        delay: i * (playerFirst ? 0.08 : 0.14),
        attack: 0.012,
        priority: P_EVENT,
      });
    }
  }

  private playPowerup(ctx: AudioContext, kind: 'magnet' | 'turbo' | 'star-crate'): void {
    if (!this.gate(ctx, `power-${kind}`, 0.25)) return;

    if (kind === 'magnet') {
      // Two slightly detuned tones beat against each other like a humming coil
      for (const detune of [1, 1.035]) {
        this.tone(ctx, {
          freq: 220 * detune,
          endFreq: 660 * detune,
          duration: 0.55,
          type: 'triangle',
          volume: 0.1,
          attack: 0.05,
          priority: P_EVENT,
        });
      }
    } else if (kind === 'turbo') {
      this.noise(ctx, {
        filterType: 'bandpass',
        freqStart: 500,
        freqEnd: 4200,
        q: 1.8,
        duration: 0.35,
        volume: 0.12,
        attack: 0.08,
        priority: P_EVENT,
      });
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      for (let i = 0; i < notes.length; i++) {
        this.tone(ctx, {
          freq: notes[i],
          duration: 0.07,
          type: 'square',
          volume: 0.045,
          delay: i * 0.04,
          attack: 0.005,
          priority: P_EVENT,
          filter: { type: 'lowpass', freq: 2600, q: 0.8 },
        });
      }
    } else {
      // Wooden knock on the lid, then stars spill out
      this.tone(ctx, {
        freq: 260,
        endFreq: 130,
        duration: 0.07,
        type: 'triangle',
        volume: 0.19,
        attack: 0.003,
        priority: P_EVENT,
      });
      const stars = [1318.51, 1046.5, 1567.98, 2093.0];
      for (let i = 0; i < stars.length; i++) {
        this.tone(ctx, {
          freq: stars[i],
          duration: 0.18,
          type: 'sine',
          volume: 0.09,
          delay: 0.08 + i * 0.07,
          attack: 0.005,
          priority: P_EVENT,
        });
      }
    }
  }

  private playPropBoing(ctx: AudioContext): void {
    if (!this.gate(ctx, 'boing', 0.22)) return;
    this.tone(ctx, {
      freq: 190,
      bend: [
        [0.3, 310],
        [1, 150],
      ],
      duration: 0.2,
      type: 'sine',
      volume: 0.145,
      priority: P_FLAVOUR,
    });
    this.tone(ctx, {
      freq: 140,
      endFreq: 95,
      duration: 0.09,
      type: 'triangle',
      volume: 0.06,
      attack: 0.005,
      priority: P_CLUTTER,
    });
  }

  private playDominoHit(ctx: AudioContext): void {
    if (!this.gate(ctx, 'domino', 0.09)) return;

    const pitches = [410, 465, 385, 510];
    const base = pitches[this.dominoVariant % pitches.length];
    this.dominoVariant = (this.dominoVariant + 1) % pitches.length;

    this.tone(ctx, {
      freq: base,
      endFreq: base * 0.52,
      duration: 0.042,
      type: 'triangle',
      volume: 0.11,
      attack: 0.002,
      priority: P_CLUTTER,
    });
    this.noise(ctx, {
      filterType: 'bandpass',
      freqStart: 1550,
      freqEnd: 920,
      q: 2.6,
      duration: 0.026,
      volume: 0.065,
      attack: 0.002,
      priority: P_CLUTTER,
    });
  }

  private playPinataBurst(ctx: AudioContext): void {
    if (!this.gate(ctx, 'pinata', 0.12)) return;

    this.tone(ctx, {
      freq: 460,
      endFreq: 175,
      duration: 0.065,
      type: 'sine',
      volume: 0.15,
      attack: 0.003,
      priority: P_EVENT,
    });
    this.noise(ctx, {
      filterType: 'bandpass',
      freqStart: 1850,
      freqEnd: 780,
      q: 1.5,
      duration: 0.055,
      volume: 0.09,
      attack: 0.003,
      priority: P_FLAVOUR,
    });

    const sparkle = [659.25, 783.99, 1046.5, 1318.51];
    for (let i = 0; i < sparkle.length; i++) {
      this.tone(ctx, {
        freq: sparkle[i],
        duration: 0.14,
        type: 'triangle',
        volume: 0.115,
        delay: 0.03 + i * 0.045,
        attack: 0.005,
        priority: P_FLAVOUR,
      });
    }
  }

  private playRelicFound(ctx: AudioContext, count: number): void {
    // Shimmering golden bell triad (G5 -> B5 -> D6 -> G6)
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    const pitchMult = count >= 3 ? 1.06 : 1.0;
    for (let i = 0; i < notes.length; i++) {
      const delay = i * 0.052;
      const dur = i === notes.length - 1 ? 0.34 : 0.18;
      const freq = notes[i] * pitchMult;
      this.tone(ctx, {
        freq,
        duration: dur,
        type: 'sine',
        volume: 0.13,
        delay,
        attack: 0.004,
        priority: P_EVENT,
      });
      this.tone(ctx, {
        freq: freq * 2,
        duration: dur * 0.55,
        type: 'triangle',
        volume: 0.035,
        delay: delay + 0.005,
        attack: 0.003,
        priority: P_EVENT,
      });
    }
  }

  private playMidEvent(ctx: AudioContext, kind: MidStageEventKind): void {
    // Cheerful 3-note parade trumpet callout
    const callout =
      kind === 'crystal-surge'
        ? [523.25, 659.25, 1046.5]
        : [392.0, 523.25, 659.25];
    const timings = [0, 0.11, 0.22];
    const durs = [0.1, 0.1, 0.28];

    for (let i = 0; i < callout.length; i++) {
      this.saw(ctx, callout[i], 1550, 0.085, timings[i], durs[i], P_EVENT);
      this.tone(ctx, {
        freq: callout[i],
        duration: durs[i],
        type: 'triangle',
        volume: 0.1,
        delay: timings[i],
        attack: 0.01,
        priority: P_EVENT,
      });
    }
  }

  private playSurgeStart(ctx: AudioContext): void {
    if (!this.gate(ctx, 'surge', 0.25)) return;

    // Smooth bandpass cosmic swirl whoosh
    this.noise(ctx, {
      filterType: 'bandpass',
      freqStart: 320,
      freqEnd: 1900,
      q: 1.5,
      duration: 0.34,
      volume: 0.11,
      attack: 0.035,
      priority: P_EVENT,
    });
    // Energetic octave chime
    this.tone(ctx, {
      freq: 523.25,
      endFreq: 1046.5,
      duration: 0.22,
      type: 'sine',
      volume: 0.12,
      delay: 0.02,
      attack: 0.01,
      priority: P_EVENT,
    });
    this.tone(ctx, {
      freq: 1046.5,
      duration: 0.26,
      type: 'triangle',
      volume: 0.09,
      delay: 0.11,
      attack: 0.008,
      priority: P_EVENT,
    });
    this.tone(ctx, {
      freq: 1567.98,
      duration: 0.24,
      type: 'sine',
      volume: 0.06,
      delay: 0.16,
      attack: 0.008,
      priority: P_EVENT,
    });
  }

  private playRivalBump(ctx: AudioContext, playerWasSmaller: boolean): void {
    if (!this.gate(ctx, 'bump', 0.22)) return;

    this.tone(ctx, {
      freq: playerWasSmaller ? 220 : 250,
      bend: [
        [0.25, 125],
        [0.55, 295],
        [1, 175],
      ],
      duration: 0.22,
      type: 'sine',
      volume: 0.15,
      priority: P_EVENT,
    });
    const chirp = [880, 1108.73];
    for (let i = 0; i < chirp.length; i++) {
      this.tone(ctx, {
        freq: chirp[i],
        duration: 0.08,
        type: 'sine',
        volume: 0.072,
        delay: 0.05 + i * 0.065,
        attack: 0.004,
        priority: P_SPARKLE,
      });
    }
  }

  private playLandmarkGulp(ctx: AudioContext): void {
    this.tone(ctx, {
      freq: 145,
      endFreq: 42,
      duration: 0.28,
      type: 'sine',
      volume: 0.2,
      attack: 0.006,
      priority: P_MILESTONE,
    });
    this.playGrandFanfare(ctx);
  }

  private playGrandFanfare(ctx: AudioContext): void {
    if (!this.gate(ctx, 'fanfare', 0.45)) return;

    // Grand celebratory 5-note major-9th stadium/observatory fanfare (C5 - E5 - G5 - B5 - D6)
    const notes: Array<{ freq: number; delay: number; dur: number; vol: number }> = [
      { freq: 523.25, delay: 0.0, dur: 0.14, vol: 0.14 },
      { freq: 659.25, delay: 0.09, dur: 0.14, vol: 0.14 },
      { freq: 783.99, delay: 0.18, dur: 0.16, vol: 0.145 },
      { freq: 987.77, delay: 0.27, dur: 0.18, vol: 0.145 },
      { freq: 1174.66, delay: 0.37, dur: 0.56, vol: 0.16 },
    ];

    for (const n of notes) {
      this.tone(ctx, {
        freq: n.freq,
        duration: n.dur,
        type: 'triangle',
        volume: n.vol,
        delay: n.delay,
        attack: 0.01,
        priority: P_MILESTONE,
      });
      this.saw(ctx, n.freq * 0.5, 1300, n.vol * 0.45, n.delay, n.dur, P_MILESTONE);
    }

    // Warm observatory major-9th sustain shimmer
    const sustain = [523.25, 783.99, 987.77];
    for (const f of sustain) {
      this.tone(ctx, {
        freq: f,
        duration: 0.52,
        type: 'sine',
        volume: 0.055,
        delay: 0.38,
        attack: 0.02,
        priority: P_MILESTONE,
      });
    }
  }

  private playTutorialStep(ctx: AudioContext, step: TutorialStepId): void {
    const base = step === 2 ? [587.33, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    for (let i = 0; i < base.length; i++) {
      this.tone(ctx, {
        freq: base[i],
        duration: i === base.length - 1 ? 0.22 : 0.11,
        type: 'sine',
        volume: 0.115,
        delay: i * 0.06,
        attack: 0.008,
        priority: P_MILESTONE,
      });
    }
  }

  private playStageComplete(ctx: AudioContext, stars: number, won: boolean): void {
    if (!won || stars <= 0) {
      // Gentle encouraging marimba resolution (never a harsh buzzer)
      const gentle = [523.25, 587.33, 659.25, 783.99];
      for (let i = 0; i < gentle.length; i++) {
        this.tone(ctx, {
          freq: gentle[i],
          duration: i === gentle.length - 1 ? 0.38 : 0.15,
          type: 'triangle',
          volume: 0.12,
          delay: i * 0.11,
          attack: 0.012,
          priority: P_MILESTONE,
        });
      }
      return;
    }

    const clampedStars = clamp(Math.round(stars), 1, 3);
    if (clampedStars === 1) {
      const melody = [
        { freq: 523.25, delay: 0.0, dur: 0.14 },
        { freq: 659.25, delay: 0.11, dur: 0.14 },
        { freq: 783.99, delay: 0.22, dur: 0.16 },
        { freq: 1046.5, delay: 0.35, dur: 0.42 },
      ];
      for (const n of melody) {
        this.tone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: 0.14,
          delay: n.delay,
          attack: 0.01,
          priority: P_MILESTONE,
        });
      }
      return;
    }

    if (clampedStars === 2) {
      const melody = [
        { freq: 523.25, delay: 0.0, dur: 0.13 },
        { freq: 659.25, delay: 0.1, dur: 0.13 },
        { freq: 783.99, delay: 0.2, dur: 0.14 },
        { freq: 880.0, delay: 0.31, dur: 0.14 },
        { freq: 1046.5, delay: 0.43, dur: 0.5 },
      ];
      for (const n of melody) {
        this.tone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: 0.145,
          delay: n.delay,
          attack: 0.01,
          priority: P_MILESTONE,
        });
        this.tone(ctx, {
          freq: n.freq * 0.5,
          duration: n.dur,
          type: 'sine',
          volume: 0.06,
          delay: n.delay,
          attack: 0.01,
          priority: P_MILESTONE,
        });
      }
      return;
    }

    // 3 Stars: full joyful victory cadence with major triad sparkle
    const melody = [
      { freq: 523.25, delay: 0.0, dur: 0.12 },
      { freq: 659.25, delay: 0.095, dur: 0.12 },
      { freq: 783.99, delay: 0.19, dur: 0.14 },
      { freq: 1046.5, delay: 0.29, dur: 0.18 },
      { freq: 1174.66, delay: 0.42, dur: 0.14 },
      { freq: 1318.51, delay: 0.54, dur: 0.58 },
    ];
    for (const n of melody) {
      this.tone(ctx, {
        freq: n.freq,
        duration: n.dur,
        type: 'triangle',
        volume: 0.15,
        delay: n.delay,
        attack: 0.01,
        priority: P_MILESTONE,
      });
      this.saw(ctx, n.freq * 0.5, 1200, 0.055, n.delay, n.dur, P_MILESTONE);
    }
    // Warm final triad shimmer
    this.tone(ctx, { freq: 523.25, duration: 0.56, type: 'sine', volume: 0.07, delay: 0.54, priority: P_MILESTONE });
    this.tone(ctx, { freq: 783.99, duration: 0.56, type: 'sine', volume: 0.07, delay: 0.54, priority: P_MILESTONE });
    this.tone(ctx, { freq: 1046.5, duration: 0.56, type: 'sine', volume: 0.065, delay: 0.54, priority: P_MILESTONE });
  }

  private triggerCrownBounty(ctx: AudioContext): void {
    if (!this.gate(ctx, 'crown-bounty', 0.35)) return;

    // Triumphant 3-note brass/bell fanfare (C5 -> G5 -> C6)
    const fanfare: ReadonlyArray<{ freq: number; delay: number; dur: number }> = [
      { freq: 523.25, delay: 0.0, dur: 0.1 },
      { freq: 783.99, delay: 0.095, dur: 0.1 },
      { freq: 1046.5, delay: 0.19, dur: 0.28 },
    ];
    for (const note of fanfare) {
      this.saw(ctx, note.freq * 0.5, 1750, 0.065, note.delay, note.dur, P_MILESTONE);
      this.tone(ctx, {
        freq: note.freq,
        duration: note.dur,
        type: 'triangle',
        volume: 0.105,
        delay: note.delay,
        attack: 0.006,
        priority: P_MILESTONE,
      });
      this.tone(ctx, {
        freq: note.freq * 2,
        duration: note.dur * 0.75,
        type: 'sine',
        volume: 0.04,
        delay: note.delay + 0.004,
        attack: 0.004,
        priority: P_EVENT,
      });
    }
    this.tone(ctx, {
      freq: 783.99,
      duration: 0.26,
      type: 'sine',
      volume: 0.055,
      delay: 0.19,
      attack: 0.008,
      priority: P_EVENT,
    });

    // Bright sparkling coin-cascade jingle
    const coins = [1318.51, 1567.98, 1760.0, 2093.0, 2637.02];
    for (let i = 0; i < coins.length; i++) {
      const delay = 0.31 + i * 0.046;
      const isLast = i === coins.length - 1;
      this.tone(ctx, {
        freq: coins[i],
        duration: isLast ? 0.24 : 0.13,
        type: 'sine',
        volume: 0.08,
        delay,
        attack: 0.003,
        priority: P_EVENT,
      });
      if (isLast) {
        this.tone(ctx, {
          freq: 1567.98,
          duration: 0.22,
          type: 'triangle',
          volume: 0.04,
          delay: delay + 0.01,
          attack: 0.005,
          priority: P_SPARKLE,
        });
      }
    }
  }

  private triggerFeverStart(ctx: AudioContext): void {
    if (!this.gate(ctx, 'fever-start', 0.45)) return;

    // Subtle ascending shimmer whoosh
    this.noise(ctx, {
      filterType: 'bandpass',
      freqStart: 420,
      freqEnd: 2800,
      q: 1.4,
      duration: 0.34,
      volume: 0.08,
      attack: 0.035,
      priority: P_EVENT,
    });

    // Energetic ascending major-9th synth shimmer chord (C5 - E5 - G5 - B5 - D6)
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    for (let i = 0; i < chord.length; i++) {
      const delay = i * 0.038;
      const dur = 0.24 + i * 0.035;
      this.saw(ctx, chord[i], 2100, 0.042, delay, dur, P_EVENT);
      this.tone(ctx, {
        freq: chord[i],
        duration: dur,
        type: 'triangle',
        volume: 0.072,
        delay,
        attack: 0.008,
        priority: P_EVENT,
      });
    }

    // Airy top shimmer tail
    this.tone(ctx, {
      freq: 1567.98,
      duration: 0.32,
      type: 'sine',
      volume: 0.05,
      delay: 0.18,
      attack: 0.012,
      priority: P_SPARKLE,
    });
  }

  private triggerConvoySpawn(ctx: AudioContext): void {
    if (!this.gate(ctx, 'convoy-spawn', 0.4)) return;

    // Playful double-tone UFO warble / golden horn chime in the clear presence band
    this.tone(ctx, {
      freq: 740,
      bend: [
        [0.25, 920],
        [0.55, 790],
        [1, 1046.5],
      ],
      duration: 0.13,
      type: 'sine',
      volume: 0.105,
      attack: 0.006,
      priority: P_EVENT,
    });
    this.tone(ctx, {
      freq: 1108.73,
      endFreq: 1567.98,
      duration: 0.12,
      type: 'triangle',
      volume: 0.042,
      attack: 0.008,
      priority: P_SPARKLE,
      filter: { type: 'lowpass', freq: 2400, q: 0.9 },
    });

    this.tone(ctx, {
      freq: 987.77,
      bend: [
        [0.25, 1244.5],
        [0.55, 1046.5],
        [1, 1318.51],
      ],
      duration: 0.22,
      type: 'sine',
      volume: 0.11,
      delay: 0.145,
      attack: 0.006,
      priority: P_EVENT,
    });
    this.tone(ctx, {
      freq: 1567.98,
      duration: 0.22,
      type: 'triangle',
      volume: 0.04,
      delay: 0.175,
      attack: 0.008,
      priority: P_SPARKLE,
      filter: { type: 'lowpass', freq: 2600, q: 0.8 },
    });
  }

  private triggerConvoyJackpot(ctx: AudioContext): void {
    if (!this.gate(ctx, 'convoy-jackpot', 0.35)) return;

    // Crisp pop onset
    this.tone(ctx, {
      freq: 320,
      endFreq: 780,
      duration: 0.08,
      type: 'triangle',
      volume: 0.11,
      attack: 0.004,
      priority: P_MILESTONE,
    });
    this.noise(ctx, {
      filterType: 'bandpass',
      freqStart: 1600,
      freqEnd: 3600,
      q: 1.3,
      duration: 0.085,
      volume: 0.06,
      attack: 0.004,
      priority: P_FLAVOUR,
    });

    // Celebratory chime arpeggio (G5 - B5 - D6 - G6)
    const arpeggio = [783.99, 987.77, 1174.66, 1567.98];
    for (let i = 0; i < arpeggio.length; i++) {
      this.tone(ctx, {
        freq: arpeggio[i],
        duration: i === arpeggio.length - 1 ? 0.3 : 0.15,
        type: 'triangle',
        volume: 0.095,
        delay: 0.035 + i * 0.05,
        attack: 0.005,
        priority: P_MILESTONE,
      });
    }

    // Sparkling multi-coin jackpot burst
    const coins = [1046.5, 1318.51, 1567.98, 1760.0, 2093.0, 2637.02];
    for (let i = 0; i < coins.length; i++) {
      const delay = 0.21 + i * 0.04;
      const isLast = i === coins.length - 1;
      this.tone(ctx, {
        freq: coins[i],
        duration: isLast ? 0.28 : 0.12,
        type: 'sine',
        volume: isLast ? 0.09 : 0.075,
        delay,
        attack: 0.003,
        priority: P_EVENT,
      });
    }
    this.tone(ctx, {
      freq: 1567.98,
      duration: 0.28,
      type: 'sine',
      volume: 0.05,
      delay: 0.41,
      attack: 0.008,
      priority: P_SPARKLE,
    });
  }
}
