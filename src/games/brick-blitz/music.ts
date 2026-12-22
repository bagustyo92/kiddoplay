import { audioManager } from '../../core/audio';

interface SegmentMusicRecipe {
  /** Scale degrees in Hz (8 degrees spanning 1-1.5 octaves) */
  scale: readonly number[];
  /** 16-step core melody pattern (scale indices, -1 = rest) */
  melody: readonly number[];
  /** 16-step bass/sub-pulse pattern (scale indices, -1 = rest) */
  bass: readonly number[];
  /** 16-step counter-arpeggio pattern added at Lv 7+ */
  counter: readonly number[];
  /** 16-step drum pattern: 0 = none, 1 = kick/sub, 2 = hat/tick, 3 = snare/accent */
  perc: readonly number[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  counterWave: OscillatorType;
  /** Base 16th/8th step duration in ms at Lv 1 (shrinks cleanly toward Boss Lv 10) */
  baseStepMs: number;
  baseCutoffHz: number;
  leadVol: number;
  bassVol: number;
  counterVol: number;
}

const SEGMENT_RECIPES: readonly SegmentMusicRecipe[] = [
  // Seg 0: Classic Vaults - Retro Chiptune (C Major Pentatonic)
  {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    melody: [5, -1, 3, 4, 5, -1, 7, 5, 4, -1, 3, 2, 3, 4, 5, -1],
    bass: [0, -1, 0, -1, 3, -1, 3, -1, 1, -1, 3, -1, 0, -1, 2, -1],
    counter: [5, 7, 5, 3, 4, 5, 7, 5, 6, 7, 5, 4, 3, 5, 7, -1],
    perc: [1, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 1, 3, 0, 2, 2],
    leadWave: 'square',
    bassWave: 'triangle',
    counterWave: 'square',
    baseStepMs: 175,
    baseCutoffHz: 1450,
    leadVol: 0.24,
    bassVol: 0.3,
    counterVol: 0.14,
  },
  // Seg 1: Neon Splitters - Synthwave Pluck (A Dorian)
  {
    scale: [220.0, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 523.25],
    melody: [6, -1, 5, 3, 4, -1, 3, 1, 2, -1, 3, 5, 6, -1, 7, -1],
    bass: [0, 0, -1, 0, 0, 0, -1, 0, 2, 2, -1, 2, 3, 3, -1, 3],
    counter: [3, 6, 7, 6, 3, 5, 6, 5, 2, 4, 6, 4, 3, 5, 7, 6],
    perc: [1, 2, 2, 2, 3, 2, 2, 2, 1, 2, 2, 2, 3, 2, 3, 2],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    counterWave: 'triangle',
    baseStepMs: 185,
    baseCutoffHz: 1200,
    leadVol: 0.24,
    bassVol: 0.28,
    counterVol: 0.16,
  },
  // Seg 2: Blast Factory - Industrial Groove (D Phrygian Dominant)
  {
    scale: [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63, 293.66],
    melody: [4, -1, 5, 4, 2, -1, 1, 0, 4, -1, 6, 5, 4, 2, 4, -1],
    bass: [0, -1, 0, 1, 0, -1, 0, 3, 0, -1, 1, 0, 3, -1, 2, -1],
    counter: [7, 4, 5, 4, 7, 4, 2, 4, 7, 6, 5, 4, 5, 4, 2, -1],
    perc: [1, 0, 3, 0, 1, 2, 3, 2, 1, 0, 3, 1, 1, 2, 3, 3],
    leadWave: 'sawtooth',
    bassWave: 'square',
    counterWave: 'triangle',
    baseStepMs: 172,
    baseCutoffHz: 1150,
    leadVol: 0.23,
    bassVol: 0.28,
    counterVol: 0.15,
  },
  // Seg 3: Pinball Arcade - Pinball Funk (G Mixolydian)
  {
    scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0],
    melody: [4, 6, 7, -1, 6, 4, 3, -1, 4, 5, 6, 4, 7, -1, 6, 4],
    bass: [0, -1, 7, 0, -1, 6, 4, -1, 3, -1, 4, 0, -1, 2, 4, -1],
    counter: [7, -1, 6, 7, 5, -1, 4, 5, 6, -1, 5, 6, 7, 6, 4, -1],
    perc: [1, 2, 0, 2, 3, 0, 2, 1, 1, 2, 0, 2, 3, 2, 2, 3],
    leadWave: 'triangle',
    bassWave: 'triangle',
    counterWave: 'sine',
    baseStepMs: 162,
    baseCutoffHz: 1750,
    leadVol: 0.28,
    bassVol: 0.32,
    counterVol: 0.18,
  },
  // Seg 4: Cyber Fortress - Cyber Techno (E Minor Hexatonic)
  {
    scale: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0],
    melody: [5, 5, -1, 6, 5, -1, 3, 4, 5, -1, 7, 6, 5, 3, 2, -1],
    bass: [0, 5, 0, 5, 0, 5, 0, 4, 0, 5, 0, 5, 1, 4, 2, 3],
    counter: [5, 6, 7, 5, 6, 7, 5, 3, 5, 6, 7, 6, 5, 4, 3, 2],
    perc: [1, 2, 1, 2, 3, 2, 1, 2, 1, 2, 1, 2, 3, 2, 1, 3],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    counterWave: 'square',
    baseStepMs: 156,
    baseCutoffHz: 1300,
    leadVol: 0.22,
    bassVol: 0.28,
    counterVol: 0.14,
  },
  // Seg 5: Portal Lab - Sci-Fi Portal Ambient (F Lydian)
  {
    scale: [174.61, 196.0, 220.0, 246.94, 261.63, 349.23, 392.0, 440.0],
    melody: [4, -1, 5, -1, 7, -1, 6, 4, 3, -1, 4, -1, 5, -1, 6, -1],
    bass: [0, -1, -1, -1, 4, -1, -1, -1, 2, -1, -1, -1, 3, -1, 4, -1],
    counter: [5, 7, 6, 4, 5, 7, 6, 5, 4, 6, 7, 5, 6, 7, 6, 4],
    perc: [1, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 2, 3, 0, 2, 0],
    leadWave: 'sine',
    bassWave: 'triangle',
    counterWave: 'sine',
    baseStepMs: 210,
    baseCutoffHz: 1650,
    leadVol: 0.3,
    bassVol: 0.28,
    counterVol: 0.18,
  },
  // Seg 6: Gravity Foundry - Deep Gravity Pulse (C Natural Minor)
  {
    scale: [130.81, 146.83, 155.56, 174.61, 196.0, 207.65, 233.08, 261.63],
    melody: [7, -1, 4, 5, 4, -1, 2, -1, 3, -1, 4, 6, 7, -1, 4, -1],
    bass: [0, 0, 0, -1, 0, 0, 4, -1, 5, 5, 5, -1, 6, 6, 4, -1],
    counter: [4, 7, 5, 4, 2, 4, 7, 4, 3, 6, 4, 3, 4, 6, 7, -1],
    perc: [1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 1, 1, 2, 3, 0],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    counterWave: 'sawtooth',
    baseStepMs: 194,
    baseCutoffHz: 1100,
    leadVol: 0.28,
    bassVol: 0.3,
    counterVol: 0.15,
  },
  // Seg 7: Chaos Citadel - Citadel Orchestral Chiptune (C Harmonic Minor)
  {
    scale: [261.63, 293.66, 311.13, 369.99, 392.0, 415.3, 493.88, 523.25],
    melody: [7, -1, 6, 7, 4, -1, 5, 4, 2, 4, 6, 7, 5, 4, 6, -1],
    bass: [0, 4, 0, 4, 5, 4, 2, 4, 0, 4, 1, 4, 5, 4, 6, 4],
    counter: [7, 4, 6, 4, 5, 4, 2, 4, 7, 6, 4, 2, 5, 4, 6, 7],
    perc: [1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 1, 1, 3, 3, 2],
    leadWave: 'square',
    bassWave: 'triangle',
    counterWave: 'sawtooth',
    baseStepMs: 154,
    baseCutoffHz: 1500,
    leadVol: 0.22,
    bassVol: 0.28,
    counterVol: 0.15,
  },
];

const BGM_MASTER_GAIN = 0.12;

/**
 * 100% procedural adaptive BGM engine for Brick Blitz.
 * Adapts arrangement layers, filter brightness, percussion, and tempo
 * across all 8 segments and 10 levels per segment.
 */
export class BrickBlitzMusic {
  private ctx: AudioContext | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timer: number | null = null;
  private segmentIndex = 0;
  private levelInSegment = 0;
  private isBoss = false;
  private fastForward = false;
  private enabled = true;
  private active = false;
  private step = 0;
  private boundVisHandler: (() => void) | null = null;

  start(segmentIndex: number, levelInSegment: number, enabled: boolean): void {
    this.segmentIndex = this.clampSeg(segmentIndex);
    this.levelInSegment = this.clampLevel(levelInSegment);
    this.isBoss = this.levelInSegment >= 9;
    this.enabled = enabled;
    this.active = true;
    this.step = 0;

    if (typeof document !== 'undefined' && !this.boundVisHandler) {
      this.boundVisHandler = () => {
        if (document.hidden) {
          this.stopTimer();
        } else if (this.active) {
          this.syncLoop();
        }
      };
      document.addEventListener('visibilitychange', this.boundVisHandler);
    }

    audioManager.suspendGlobalMusic(true);
    this.syncLoop();
  }

  setContext(
    segmentIndex: number,
    levelInSegment: number,
    isBoss?: boolean,
    fastForward?: boolean
  ): void {
    const nextSeg = this.clampSeg(segmentIndex);
    const nextLvl = this.clampLevel(levelInSegment);
    const nextBoss = isBoss ?? nextLvl >= 9;
    const nextFast = fastForward ?? this.fastForward;

    const timingChanged =
      this.segmentIndex !== nextSeg ||
      this.levelInSegment !== nextLvl ||
      this.isBoss !== nextBoss ||
      this.fastForward !== nextFast;

    if (this.segmentIndex !== nextSeg) {
      this.step = 0;
    }

    this.segmentIndex = nextSeg;
    this.levelInSegment = nextLvl;
    this.isBoss = nextBoss;
    this.fastForward = nextFast;

    if (timingChanged && this.active) {
      this.updateMasterFilter();
      this.syncLoop();
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.active) {
      this.syncLoop();
    }
  }

  stop(): void {
    this.active = false;
    this.stopTimer();
    this.disconnectBus();
    audioManager.suspendGlobalMusic(false);
    if (typeof document !== 'undefined' && this.boundVisHandler) {
      document.removeEventListener('visibilitychange', this.boundVisHandler);
      this.boundVisHandler = null;
    }
  }

  dispose(): void {
    this.stop();
  }

  private clampSeg(idx: number): number {
    return Math.max(0, Math.min(SEGMENT_RECIPES.length - 1, Math.floor(idx)));
  }

  private clampLevel(lvl: number): number {
    return Math.max(0, Math.min(9, Math.floor(lvl)));
  }

  private canPlay(): boolean {
    if (!this.active || !this.enabled) return false;
    if (audioManager.isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return true;
  }

  private currentStepMs(): number {
    const recipe = SEGMENT_RECIPES[this.segmentIndex];
    // Gradual tempo lift from Lv 1 (0) to Lv 10 (9), plus boss lift
    const levelFactor = 1 - this.levelInSegment * 0.013;
    const bossFactor = this.isBoss ? 0.94 : 1;
    const ffFactor = this.fastForward ? 0.9 : 1;
    return Math.max(105, Math.round(recipe.baseStepMs * levelFactor * bossFactor * ffFactor));
  }

  private ensureBus(): { ctx: AudioContext; out: AudioNode } | null {
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return null;

    if (this.ctx !== ctx || !this.filterNode || !this.masterGain) {
      this.disconnectBus();
      this.ctx = ctx;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(0.9, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(BGM_MASTER_GAIN, ctx.currentTime);

      filter.connect(gain);
      gain.connect(ctx.destination);

      this.filterNode = filter;
      this.masterGain = gain;
      this.noiseBuffer = null;
      this.updateMasterFilter();
    }

    if (!this.filterNode) return null;
    return { ctx, out: this.filterNode };
  }

  private updateMasterFilter(): void {
    if (!this.ctx || !this.filterNode) return;
    const recipe = SEGMENT_RECIPES[this.segmentIndex];
    // Open filter brightness progressively from Lv 1 to Boss Lv 10
    const brightness = 1 + this.levelInSegment * 0.14 + (this.isBoss ? 0.35 : 0);
    const cutoff = Math.min(5200, recipe.baseCutoffHz * brightness);
    this.filterNode.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.06);
  }

  private disconnectBus(): void {
    try {
      this.filterNode?.disconnect();
    } catch {
      // Ignore already-disconnected errors
    }
    try {
      this.masterGain?.disconnect();
    } catch {
      // Ignore already-disconnected errors
    }
    this.filterNode = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.ctx = null;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private syncLoop(): void {
    this.stopTimer();
    if (!this.canPlay() || typeof window === 'undefined') return;
    this.timer = window.setInterval(() => this.tick(), this.currentStepMs());
  }

  private stopTimer(): void {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.canPlay()) {
      return;
    }
    const bus = this.ensureBus();
    if (!bus) return;

    const { ctx, out } = bus;
    const recipe = SEGMENT_RECIPES[this.segmentIndex];
    const stepIdx = this.step++ % 16;
    const stepDurSec = this.currentStepMs() / 1000;

    // Layer 1 (Lv 1-10): Core motif
    const mDeg = recipe.melody[stepIdx];
    if (mDeg >= 0) {
      const freq = recipe.scale[mDeg] ?? 440;
      this.scheduleTone(ctx, out, freq, recipe.leadWave, recipe.leadVol, stepDurSec * 1.05);
    }

    // Layer 2 (Lv 4-10, i.e. levelInSegment >= 3): Bass / sub-pulse
    if (this.levelInSegment >= 3 || this.isBoss) {
      const bDeg = recipe.bass[stepIdx];
      if (bDeg >= 0) {
        const bFreq = (recipe.scale[bDeg] ?? 196) * 0.5;
        this.scheduleTone(ctx, out, bFreq, recipe.bassWave, recipe.bassVol, stepDurSec * 1.2);
      }
    }

    // Layer 3 (Lv 7-10, i.e. levelInSegment >= 6): Melodic counter-arpeggio
    if (this.levelInSegment >= 6 || this.isBoss) {
      const cDeg = recipe.counter[stepIdx];
      if (cDeg >= 0) {
        const cFreq = (recipe.scale[cDeg] ?? 392) * 1.5;
        this.scheduleTone(ctx, out, cFreq, recipe.counterWave, recipe.counterVol, stepDurSec * 0.72);
      }
    }

    // Layer 4 (Lv 9-10 or Boss, i.e. levelInSegment >= 8): Driving percussive pulse
    if (this.levelInSegment >= 8 || this.isBoss) {
      const pType = recipe.perc[stepIdx];
      if (pType === 1) {
        this.scheduleKick(ctx, out);
      } else if (pType === 2) {
        this.scheduleHat(ctx, out, 0.14);
      } else if (pType === 3) {
        this.scheduleHat(ctx, out, 0.24, true);
      }
    } else if (this.levelInSegment >= 4 && (this.segmentIndex === 2 || this.segmentIndex === 4)) {
      // Subtle groove tick mid-segment for Industrial & Cyber Techno
      if (recipe.perc[stepIdx] === 2) {
        this.scheduleHat(ctx, out, 0.08);
      }
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    wave: OscillatorType,
    volume: number,
    durationSec: number
  ): void {
    const start = ctx.currentTime;
    const dur = Math.max(0.05, durationSec);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(45, freq), start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.015);
  }

  private scheduleKick(ctx: AudioContext, out: AudioNode): void {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, start);
    osc.frequency.exponentialRampToValueAtTime(44, start + 0.09);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.38, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + 0.125);
  }

  private scheduleHat(ctx: AudioContext, out: AudioNode, volume: number, isSnare = false): void {
    const start = ctx.currentTime;
    const dur = isSnare ? 0.085 : 0.04;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = isSnare ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(isSnare ? 1900 : 3600, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(start);
    src.stop(start + dur + 0.015);
  }
}
