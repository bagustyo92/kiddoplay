import { audioManager } from '../../core/audio';
import { COSMO_GULP_CHAPTER_BY_ID } from './catalog';
import type { CosmoGulpChapterId } from './types';

type ChapterVoice = 'marimba' | 'banjo' | 'steel-drum' | 'calliope' | 'synthwave';

interface ChapterMusicRecipe {
  stepsPerBar: number;
  totalSteps: number;
  voice: ChapterVoice;
  /** Scale frequencies in Hz */
  scale: readonly number[];
  /** Melody indices into scale (-1 = rest) */
  melody: readonly number[];
  /** Base accompaniment pulse/arpeggio indices into scale (-1 = rest) */
  pulse: readonly number[];
  /** Growth layer (Tier 3+) bassline indices into scale (-1 = rest) */
  bass: readonly number[];
  /** Fever/Surge/MegaSweep sparkle counter-notes into scale (-1 = rest) */
  sparkle: readonly number[];
  leadGain: number;
  pulseGain: number;
  bassGain: number;
  sparkleGain: number;
}

// Gentle, speaker-friendly master volume (~0.056) and exact -6 dB duck ratio (10^(-6/20))
const BASE_MASTER_GAIN = 0.056;
const DUCK_GAIN_RATIO = 0.5012;

const CHAPTER_RECIPES: Record<CosmoGulpChapterId, ChapterMusicRecipe> = {
  // 1. Sunny Toytown: Bouncy wooden marimba/xylophone in C major (8 bars x 8 steps = 64)
  // Scale: C4(0) D4(1) E4(2) F4(3) G4(4) A4(5) B4(6) C5(7) D5(8) E5(9) G5(10)
  'sunny-toytown': {
    stepsPerBar: 8,
    totalSteps: 64,
    voice: 'marimba',
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    melody: [
      // Bar 1 (C)     Bar 2 (F)       Bar 3 (G)       Bar 4 (C)
      7, -1, 9, 7, 10, -1, 9, -1,
      8, -1, 9, 10, 8, -1, 7, -1,
      6, -1, 8, 9, 10, -1, 8, -1,
      7, -1, 4, 7, 9, -1, 7, -1,
      // Bar 5 (Am)    Bar 6 (F)       Bar 7 (G)       Bar 8 (C)
      5, -1, 7, 9, 10, -1, 9, -1,
      8, -1, 7, 5, 7, -1, 8, -1,
      9, -1, 8, 6, 4, -1, 8, -1,
      7, -1, 9, 10, 7, -1, -1, -1,
    ],
    pulse: [
      2, 4, -1, 4, 2, 4, -1, 4,
      3, 5, -1, 5, 3, 5, -1, 5,
      4, 6, -1, 6, 4, 6, -1, 6,
      2, 4, -1, 4, 2, 4, -1, -1,
      2, 5, -1, 5, 2, 5, -1, 5,
      3, 5, -1, 5, 3, 5, -1, 5,
      4, 6, -1, 6, 4, 6, -1, 6,
      2, 4, -1, 4, 7, -1, 4, -1,
    ],
    bass: [
      0, -1, -1, 0, 4, -1, 0, -1,
      3, -1, -1, 3, 0, -1, 3, -1,
      4, -1, -1, 4, 1, -1, 4, -1,
      0, -1, 2, -1, 4, -1, 0, -1,
      5, -1, -1, 5, 2, -1, 5, -1,
      3, -1, -1, 3, 0, -1, 3, -1,
      4, -1, -1, 4, 1, -1, 4, -1,
      0, -1, 4, -1, 0, -1, -1, -1,
    ],
    sparkle: [
      -1, 10, -1, -1, -1, 9, -1, 10,
      -1, 8, -1, -1, -1, 10, -1, 8,
      -1, 9, -1, -1, -1, 10, -1, 9,
      -1, 10, -1, 9, -1, 10, -1, -1,
      -1, 9, -1, -1, -1, 10, -1, 9,
      -1, 8, -1, -1, -1, 10, -1, 8,
      -1, 10, -1, -1, -1, 9, -1, 10,
      -1, 10, -1, -1, 10, -1, -1, -1,
    ],
    leadGain: 0.78,
    pulseGain: 0.34,
    bassGain: 0.54,
    sparkleGain: 0.28,
  },

  // 2. Golden Farmstead: Warm plucked acoustic/banjo arpeggio in G major (8 bars x 8 steps = 64)
  // Scale: G3(0) A3(1) B3(2) C4(3) D4(4) E4(5) F#4(6) G4(7) A4(8) B4(9) D5(10)
  'golden-farmstead': {
    stepsPerBar: 8,
    totalSteps: 64,
    voice: 'banjo',
    scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 587.33],
    melody: [
      // Bar 1 (G)     Bar 2 (C)       Bar 3 (G)       Bar 4 (D)
      7, -1, 9, 10, 9, 7, 4, -1,
      5, -1, 7, 8, 7, 5, 3, -1,
      4, -1, 7, 9, 10, -1, 9, -1,
      8, -1, 6, 4, 6, -1, 8, -1,
      // Bar 5 (G)     Bar 6 (C)       Bar 7 (D)       Bar 8 (G)
      7, -1, 9, 10, 7, -1, 9, -1,
      10, -1, 8, 7, 5, -1, 7, -1,
      8, -1, 6, 4, 6, -1, 8, -1,
      7, -1, 4, 7, 9, -1, 7, -1,
    ],
    pulse: [
      0, 2, 4, 7, 4, 2, 4, 7,
      3, 5, 7, 10, 7, 5, 3, 5,
      0, 2, 4, 7, 4, 2, 4, 7,
      4, 6, 8, 10, 8, 6, 4, 6,
      0, 2, 4, 7, 4, 2, 4, 7,
      3, 5, 7, 8, 7, 5, 3, 5,
      4, 6, 8, 10, 8, 6, 4, 6,
      0, 2, 4, 7, 4, 2, 7, -1,
    ],
    bass: [
      0, -1, 4, -1, 0, -1, 4, -1,
      3, -1, 0, -1, 3, -1, 0, -1,
      0, -1, 4, -1, 0, -1, 4, -1,
      4, -1, 1, -1, 4, -1, 1, -1,
      0, -1, 4, -1, 0, -1, 4, -1,
      3, -1, 0, -1, 3, -1, 0, -1,
      4, -1, 1, -1, 4, -1, 1, -1,
      0, -1, 4, -1, 0, -1, -1, -1,
    ],
    sparkle: [
      -1, 10, -1, 9, -1, 10, -1, 7,
      -1, 8, -1, 10, -1, 8, -1, 7,
      -1, 9, -1, 10, -1, 9, -1, 7,
      -1, 10, -1, 8, -1, 10, -1, 8,
      -1, 10, -1, 9, -1, 10, -1, 7,
      -1, 8, -1, 10, -1, 8, -1, 7,
      -1, 10, -1, 8, -1, 10, -1, 8,
      -1, 9, -1, 10, 10, -1, -1, -1,
    ],
    leadGain: 0.72,
    pulseGain: 0.36,
    bassGain: 0.54,
    sparkleGain: 0.25,
  },

  // 3. Coral Boardwalk: Sunny island steel-drum + syncopated marimba groove in F major (8 bars x 8 steps = 64)
  // Scale: F3(0) G3(1) A3(2) Bb3(3) C4(4) D4(5) E4(6) F4(7) G4(8) A4(9) C5(10)
  'coral-boardwalk': {
    stepsPerBar: 8,
    totalSteps: 64,
    voice: 'steel-drum',
    scale: [174.61, 196.0, 220.0, 233.08, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25],
    melody: [
      // Bar 1 (F)     Bar 2 (Bb)      Bar 3 (C)       Bar 4 (F)
      7, -1, 9, 10, -1, 9, 7, -1,
      8, -1, 10, -1, 9, 8, 7, -1,
      8, -1, 9, 10, -1, 8, 6, -1,
      7, -1, 9, -1, 7, -1, 4, -1,
      // Bar 5 (Dm)    Bar 6 (Bb)      Bar 7 (C)       Bar 8 (F)
      9, -1, 10, 9, -1, 7, 5, -1,
      7, -1, 8, 10, -1, 8, 7, -1,
      8, -1, 6, 8, -1, 10, 8, -1,
      7, -1, 9, 10, -1, 7, -1, -1,
    ],
    pulse: [
      4, -1, -1, 7, -1, 4, 7, -1,
      3, -1, -1, 7, -1, 5, 7, -1,
      4, -1, -1, 8, -1, 4, 8, -1,
      4, -1, -1, 7, -1, 4, -1, -1,
      5, -1, -1, 9, -1, 5, 9, -1,
      3, -1, -1, 7, -1, 5, 7, -1,
      4, -1, -1, 8, -1, 6, 8, -1,
      4, -1, -1, 7, -1, 4, 7, -1,
    ],
    bass: [
      0, -1, -1, 4, -1, 0, 4, -1,
      3, -1, -1, 0, -1, 3, 0, -1,
      4, -1, -1, 1, -1, 4, 1, -1,
      0, -1, -1, 4, -1, 0, -1, -1,
      5, -1, -1, 2, -1, 5, 2, -1,
      3, -1, -1, 0, -1, 3, 0, -1,
      4, -1, -1, 1, -1, 4, 1, -1,
      0, -1, -1, 4, 0, -1, -1, -1,
    ],
    sparkle: [
      -1, 10, -1, -1, 9, -1, -1, 10,
      -1, 10, -1, -1, 8, -1, -1, 10,
      -1, 10, -1, -1, 8, -1, -1, 9,
      -1, 10, -1, 9, -1, -1, 10, -1,
      -1, 9, -1, -1, 10, -1, -1, 9,
      -1, 10, -1, -1, 8, -1, -1, 10,
      -1, 10, -1, -1, 9, -1, -1, 10,
      -1, 10, -1, -1, 10, -1, -1, -1,
    ],
    leadGain: 0.75,
    pulseGain: 0.34,
    bassGain: 0.56,
    sparkleGain: 0.27,
  },

  // 4. Candy Carnival: Playful carousel calliope waltz/bounce in D major (8 bars x 6 steps = 48)
  // Scale: D4(0) E4(1) F#4(2) G4(3) A4(4) B4(5) C#5(6) D5(7) E5(8) F#5(9) A5(10)
  'candy-carnival': {
    stepsPerBar: 6,
    totalSteps: 48,
    voice: 'calliope',
    scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99, 880.0],
    melody: [
      // Bar 1 (D)     Bar 2 (A)     Bar 3 (G)     Bar 4 (A)
      7, -1, 9, 10, 9, 7,
      8, -1, 6, 4, 6, 8,
      7, -1, 5, 3, 5, 7,
      8, -1, 9, 8, 6, 4,
      // Bar 5 (D)     Bar 6 (G)     Bar 7 (A)     Bar 8 (D)
      7, -1, 9, 10, 9, 7,
      9, -1, 10, 9, 7, 5,
      8, -1, 6, 4, 6, 8,
      7, -1, 9, 7, -1, -1,
    ],
    pulse: [
      -1, -1, 2, 4, 2, 4,
      -1, -1, 4, 6, 4, 6,
      -1, -1, 3, 5, 3, 5,
      -1, -1, 4, 6, 4, 6,
      -1, -1, 2, 4, 2, 4,
      -1, -1, 3, 5, 3, 5,
      -1, -1, 4, 6, 4, 6,
      -1, -1, 2, 4, 7, -1,
    ],
    bass: [
      0, -1, -1, -1, 4, -1,
      4, -1, -1, -1, 1, -1,
      3, -1, -1, -1, 0, -1,
      4, -1, -1, -1, 1, -1,
      0, -1, -1, -1, 4, -1,
      3, -1, -1, -1, 0, -1,
      4, -1, -1, -1, 1, -1,
      0, -1, 4, -1, 0, -1,
    ],
    sparkle: [
      -1, -1, 10, -1, 9, -1,
      -1, -1, 10, -1, 8, -1,
      -1, -1, 9, -1, 7, -1,
      -1, -1, 10, -1, 8, -1,
      -1, -1, 10, -1, 9, -1,
      -1, -1, 10, -1, 9, -1,
      -1, -1, 10, -1, 8, -1,
      -1, -1, 10, -1, 10, -1,
    ],
    leadGain: 0.64,
    pulseGain: 0.34,
    bassGain: 0.54,
    sparkleGain: 0.24,
  },

  // 5. Starlight Metro: Energetic crisp retro-synthwave pulse in A dorian / C lydian (8 bars x 8 steps = 64)
  // Scale: A3(0) B3(1) C4(2) D4(3) E4(4) F#4(5) G4(6) A4(7) B4(8) C5(9) D5(10) E5(11)
  'starlight-metro': {
    stepsPerBar: 8,
    totalSteps: 64,
    voice: 'synthwave',
    scale: [220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
    melody: [
      // Bar 1 (Am)    Bar 2 (G)       Bar 3 (C lyd)   Bar 4 (D)
      7, -1, 9, 11, 10, -1, 9, -1,
      8, -1, 10, 11, 8, -1, 6, -1,
      9, -1, 10, 11, 10, -1, 9, 8,
      10, -1, 8, 7, 5, -1, 7, -1,
      // Bar 5 (C lyd) Bar 6 (D)       Bar 7 (Em)      Bar 8 (Am/G)
      9, -1, 11, 10, 9, -1, 8, -1,
      10, -1, 8, 10, 11, -1, 10, -1,
      11, -1, 9, 8, 7, -1, 8, -1,
      7, -1, 9, 11, 7, -1, -1, -1,
    ],
    pulse: [
      0, 4, 7, 4, 0, 4, 7, 4,
      6, 1, 8, 1, 6, 1, 8, 1,
      2, 5, 9, 5, 2, 5, 9, 5,
      3, 5, 7, 5, 3, 5, 7, 5,
      2, 6, 9, 6, 2, 6, 9, 6,
      3, 5, 10, 5, 3, 5, 10, 5,
      4, 8, 11, 8, 4, 8, 11, 8,
      0, 4, 7, 4, 6, 8, 7, -1,
    ],
    bass: [
      0, 0, -1, 0, 0, 0, -1, 0,
      6, 6, -1, 6, 6, 6, -1, 6,
      2, 2, -1, 2, 2, 2, -1, 2,
      3, 3, -1, 3, 3, 3, -1, 3,
      2, 2, -1, 2, 2, 2, -1, 2,
      3, 3, -1, 3, 3, 3, -1, 3,
      4, 4, -1, 4, 4, 4, -1, 4,
      0, 0, -1, 0, 6, -1, 0, -1,
    ],
    sparkle: [
      -1, 11, -1, 9, -1, 11, -1, 9,
      -1, 10, -1, 11, -1, 10, -1, 8,
      -1, 11, -1, 10, -1, 11, -1, 9,
      -1, 10, -1, 9, -1, 10, -1, 8,
      -1, 11, -1, 9, -1, 11, -1, 9,
      -1, 10, -1, 11, -1, 10, -1, 11,
      -1, 11, -1, 9, -1, 11, -1, 8,
      -1, 11, -1, 9, 11, -1, -1, -1,
    ],
    leadGain: 0.56,
    pulseGain: 0.34,
    bassGain: 0.54,
    sparkleGain: 0.25,
  },
};

export class CosmoGulpMusic {
  private active = false;
  private enabled = true;
  private chapterId: CosmoGulpChapterId = 'sunny-toytown';

  // Intensity layers
  private tier = 1;
  private combo = 1;
  private surgeActive = false;
  private megaSweep = false;

  private step = 0;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private masterCtx: AudioContext | null = null;
  private activeSources = new Set<AudioScheduledSourceNode>();

  private hatBuffer: AudioBuffer | null = null;
  private hatCtx: AudioContext | null = null;

  private visibilityBound = false;
  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.pauseForBackground();
    } else {
      this.resumeFromBackground();
    }
  };

  start(chapterId: CosmoGulpChapterId): void {
    this.chapterId = chapterId;
    this.active = true;
    this.step = 0;

    this.attachVisibilityListener();

    if (this.enabled) {
      audioManager.suspendGlobalMusic(true);
      this.syncLoop();
    } else {
      audioManager.suspendGlobalMusic(false);
      this.stopTimerAndNodes();
    }
  }

  setIntensity(tier: number, combo: number, surgeActive: boolean, megaSweep: boolean): void {
    this.tier = Math.max(1, tier);
    this.combo = Math.max(1, combo);
    this.surgeActive = surgeActive;
    this.megaSweep = megaSweep;
  }

  duck(durationMs = 900): void {
    if (!this.canPlay() || !this.masterGain || !this.masterCtx) return;
    const ctx = this.masterCtx;
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const holdSec = Math.max(0.15, durationMs / 1000);
    const gainParam = this.masterGain.gain;

    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
    gainParam.linearRampToValueAtTime(BASE_MASTER_GAIN * DUCK_GAIN_RATIO, now + 0.05);
    gainParam.setValueAtTime(BASE_MASTER_GAIN * DUCK_GAIN_RATIO, now + holdSec);
    gainParam.linearRampToValueAtTime(BASE_MASTER_GAIN, now + holdSec + 0.32);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!this.active) return;

    if (enabled) {
      audioManager.suspendGlobalMusic(true);
      this.syncLoop();
    } else {
      audioManager.suspendGlobalMusic(false);
      this.stopTimerAndNodes();
    }
  }

  stop(): void {
    this.active = false;
    this.detachVisibilityListener();
    this.stopTimerAndNodes();

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.masterGain = null;
      this.masterCtx = null;
    }

    audioManager.suspendGlobalMusic(false);
  }

  dispose(): void {
    this.stop();
    this.hatBuffer = null;
    this.hatCtx = null;
  }

  private canPlay(): boolean {
    if (!this.active || !this.enabled) return false;
    if (audioManager.isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return true;
  }

  private attachVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityBound = true;
  }

  private detachVisibilityListener(): void {
    if (!this.visibilityBound || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityBound = false;
  }

  private pauseForBackground(): void {
    this.stopTimerAndNodes();
  }

  private resumeFromBackground(): void {
    if (this.active && this.enabled) {
      audioManager.suspendGlobalMusic(true);
      this.syncLoop();
    }
  }

  private syncLoop(): void {
    this.stopTimerOnly();
    if (!this.active || !this.enabled || typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const bpm = COSMO_GULP_CHAPTER_BY_ID[this.chapterId].musicBpm;
    const stepMs = Math.max(90, Math.round((60 / bpm / 2) * 1000));
    this.timer = window.setInterval(() => this.tick(), stepMs);
  }

  private stopTimerOnly(): void {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private stopTimerAndNodes(): void {
    this.stopTimerOnly();
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeSources.clear();
  }

  private ensureMasterGain(ctx: AudioContext): GainNode {
    if (!this.masterGain || this.masterCtx !== ctx) {
      if (this.masterGain) {
        try {
          this.masterGain.disconnect();
        } catch {
          // Ignore
        }
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(BASE_MASTER_GAIN, ctx.currentTime);
      gain.connect(ctx.destination);
      this.masterGain = gain;
      this.masterCtx = ctx;
    }
    return this.masterGain;
  }

  private trackSource(src: AudioScheduledSourceNode): void {
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
    };
  }

  private getHatBuffer(ctx: AudioContext): AudioBuffer {
    if (this.hatBuffer && this.hatCtx === ctx) {
      return this.hatBuffer;
    }
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.12));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.hatBuffer = buffer;
    this.hatCtx = ctx;
    return buffer;
  }

  private tick(): void {
    if (!this.canPlay()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return;

    const recipe = CHAPTER_RECIPES[this.chapterId];
    const bpm = COSMO_GULP_CHAPTER_BY_ID[this.chapterId].musicBpm;
    const stepSec = 60 / bpm / 2;
    const stepIdx = this.step % recipe.totalSteps;
    this.step = (this.step + 1) % recipe.totalSteps;

    // 1. Base Layer (Tier 1-2+): Light airy melody + gentle accompaniment pulse
    const melIdx = recipe.melody[stepIdx];
    if (melIdx >= 0) {
      const freq = recipe.scale[melIdx] ?? 440;
      this.playLeadNote(ctx, recipe, freq, stepSec * 1.15);
    }

    const pulseIdx = recipe.pulse[stepIdx];
    if (pulseIdx >= 0) {
      const pFreq = recipe.scale[pulseIdx] ?? 261.63;
      this.playPulseNote(ctx, recipe, pFreq, stepSec * 0.72);
    }

    // 2. Growth Layer (Tier 3+): Warm bouncy triangle bassline
    if (this.tier >= 3) {
      const bassIdx = recipe.bass[stepIdx];
      if (bassIdx >= 0) {
        const bFreq = (recipe.scale[bassIdx] ?? 220) * 0.5;
        this.scheduleNote(ctx, bFreq, 'triangle', recipe.bassGain, 0, stepSec * 1.32, 0.015);
      }
    }

    // 3. Fever / Surge / Mega Sweep Layer: Crisp filtered noise hi-hat + bright sparkle counter-notes
    const feverActive = this.combo >= 3 || this.surgeActive || this.megaSweep;
    if (feverActive) {
      const barStep = stepIdx % recipe.stepsPerBar;
      const isOffbeat = recipe.stepsPerBar === 6 ? barStep === 2 || barStep === 4 : barStep % 2 === 1;
      if (isOffbeat) {
        this.scheduleHiHat(ctx, this.megaSweep ? 0.22 : 0.16);
      }

      const spIdx = recipe.sparkle[stepIdx];
      if (spIdx >= 0) {
        const spFreq = (recipe.scale[spIdx] ?? 523.25) * 2;
        const boost = this.megaSweep ? 1.15 : 1.0;
        this.scheduleNote(ctx, spFreq, 'sine', recipe.sparkleGain * boost, 0.008, stepSec * 0.68, 0.008);
      }
    }
  }

  private playLeadNote(
    ctx: AudioContext,
    recipe: ChapterMusicRecipe,
    freq: number,
    duration: number
  ): void {
    switch (recipe.voice) {
      case 'marimba': {
        this.scheduleNote(ctx, freq, 'sine', recipe.leadGain, 0, duration * 0.85, 0.008);
        this.scheduleNote(ctx, freq * 2, 'triangle', recipe.leadGain * 0.26, 0, duration * 0.34, 0.005);
        break;
      }
      case 'banjo': {
        this.scheduleFilteredPluck(ctx, freq, 'triangle', 2100, 650, recipe.leadGain, duration * 0.9);
        this.scheduleNote(ctx, freq * 2, 'sine', recipe.leadGain * 0.18, 0, duration * 0.38, 0.005);
        break;
      }
      case 'steel-drum': {
        this.scheduleNote(ctx, freq, 'sine', recipe.leadGain, 0, duration * 0.95, 0.01);
        this.scheduleNote(ctx, freq * 2.004, 'sine', recipe.leadGain * 0.28, 0, duration * 0.52, 0.01);
        this.scheduleNote(ctx, freq * 3, 'triangle', recipe.leadGain * 0.1, 0, duration * 0.26, 0.006);
        break;
      }
      case 'calliope': {
        this.scheduleNote(ctx, freq, 'triangle', recipe.leadGain * 0.78, 0, duration, 0.018);
        this.scheduleNote(ctx, freq * 1.004, 'sine', recipe.leadGain * 0.42, 0, duration, 0.02);
        break;
      }
      case 'synthwave': {
        this.scheduleFilteredPluck(ctx, freq, 'sawtooth', 1850, 820, recipe.leadGain * 0.72, duration * 0.92);
        this.scheduleNote(ctx, freq, 'sine', recipe.leadGain * 0.42, 0, duration * 0.9, 0.012);
        break;
      }
    }
  }

  private playPulseNote(
    ctx: AudioContext,
    recipe: ChapterMusicRecipe,
    freq: number,
    duration: number
  ): void {
    switch (recipe.voice) {
      case 'marimba':
        this.scheduleNote(ctx, freq, 'sine', recipe.pulseGain, 0, duration * 0.65, 0.008);
        break;
      case 'banjo':
        this.scheduleFilteredPluck(ctx, freq, 'triangle', 1500, 520, recipe.pulseGain, duration * 0.75);
        break;
      case 'steel-drum':
        this.scheduleNote(ctx, freq, 'triangle', recipe.pulseGain, 0, duration * 0.6, 0.008);
        break;
      case 'calliope':
        this.scheduleNote(ctx, freq, 'sine', recipe.pulseGain, 0, duration * 0.75, 0.014);
        break;
      case 'synthwave':
        this.scheduleFilteredPluck(ctx, freq, 'square', 1200, 480, recipe.pulseGain * 0.68, duration * 0.7);
        break;
    }
  }

  private scheduleNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    duration: number,
    attack = 0.014
  ): void {
    const master = this.ensureMasterGain(ctx);
    const dur = Math.max(0.05, duration);
    const start = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(55, freq), start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private scheduleFilteredPluck(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    cutoffStartHz: number,
    cutoffEndHz: number,
    volume: number,
    duration: number
  ): void {
    const master = this.ensureMasterGain(ctx);
    const dur = Math.max(0.05, duration);
    const start = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(55, freq), start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffStartHz, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoffEndHz), start + dur);
    filter.Q.setValueAtTime(1.1, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private scheduleHiHat(ctx: AudioContext, volume: number): void {
    const master = this.ensureMasterGain(ctx);
    const buffer = this.getHatBuffer(ctx);
    const start = ctx.currentTime;
    const dur = 0.045;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5400, start);
    filter.Q.setValueAtTime(0.8, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(src);
    src.start(start);
    src.stop(start + dur + 0.015);
  }
}
