import { audioManager } from '../../core/audio';
import type { LogicWorldId } from '../../core/types';

interface BgmRecipe {
  scale: readonly number[];
  melody: readonly number[];
  bass: readonly number[];
  stepMs: number;
  leadWave: OscillatorType;
  leadVol: number;
}

const DEFAULT_RECIPE: BgmRecipe = {
  scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  melody: [5, -1, 3, 4, 5, -1, 7, -1, 6, 5, 4, -1, 3, -1, 2, -1],
  bass: [0, -1, -1, 3, 0, -1, -1, 3, 1, -1, -1, 3, 0, -1, 2, -1],
  stepMs: 360,
  leadWave: 'sine',
  leadVol: 0.026,
};

const WORLD_RECIPES: Partial<Record<LogicWorldId, BgmRecipe>> = {
  numbers: DEFAULT_RECIPE,
  letters: {
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
    melody: [3, 5, 6, -1, 5, 4, 3, -1, 4, 5, 7, -1, 6, 5, 3, -1],
    bass: [0, -1, 3, -1, 0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 0, -1],
    stepMs: 350,
    leadWave: 'triangle',
    leadVol: 0.022,
  },
  colors: {
    scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25, 739.99, 830.61],
    melody: [2, 4, 5, 4, 6, -1, 5, -1, 4, 3, 2, -1, 3, 4, 5, -1],
    bass: [0, -1, -1, 2, 0, -1, -1, 3, 1, -1, -1, 2, 0, -1, -1, -1],
    stepMs: 340,
    leadWave: 'sine',
    leadVol: 0.024,
  },
  shapes: DEFAULT_RECIPE,
  logic: {
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
    melody: [4, -1, 5, 6, 5, -1, 3, -1, 4, 6, 7, -1, 5, 4, 3, -1],
    bass: [0, -1, -1, 4, 0, -1, -1, 3, 1, -1, -1, 4, 0, -1, 2, -1],
    stepMs: 375,
    leadWave: 'sine',
    leadVol: 0.025,
  },
  art: {
    scale: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25],
    melody: [5, 4, 3, -1, 5, 6, 7, -1, 6, 5, 4, -1, 3, 4, 5, -1],
    bass: [0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 4, -1, 3, -1, 0, -1],
    stepMs: 365,
    leadWave: 'sine',
    leadVol: 0.025,
  },
  nature: {
    scale: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
    melody: [3, 5, 6, -1, 7, 6, 5, -1, 4, 5, 6, 5, 3, -1, 2, -1],
    bass: [0, -1, -1, 3, 0, -1, -1, 3, 1, -1, -1, 3, 0, -1, 2, -1],
    stepMs: 370,
    leadWave: 'triangle',
    leadVol: 0.021,
  },
  countries: {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    melody: [3, 4, 5, -1, 6, 5, 4, 3, 5, 6, 7, -1, 6, 5, 3, -1],
    bass: [0, -1, 3, -1, 0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 3, -1],
    stepMs: 345,
    leadWave: 'triangle',
    leadVol: 0.022,
  },
};

/**
 * Gentle procedural storybook BGM for Logic Land.
 * Always suspends KiddoPlay's global lullaby while active,
 * and AUTOMATICALLY silences itself when playing World 7 (Music)
 * or any musical puzzle so ear-training cues are 100% crystal clear!
 */
class LogicLandMusic {
  private active = false;
  private enabled = true;
  private duckedForAudioPuzzle = false;
  private worldId: LogicWorldId | null = null;
  private timer: number | null = null;
  private step = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stopTimer();
        else if (this.active) this.syncLoop();
      });
    }
  }

  start(worldId: LogicWorldId | null, enabled: boolean): void {
    this.worldId = worldId;
    this.enabled = enabled;
    this.active = true;
    this.step = 0;
    audioManager.suspendGlobalMusic(true);
    this.syncLoop();
  }

  setContext(worldId: LogicWorldId | null, duckForAudioPuzzle = false): void {
    const changed = this.worldId !== worldId || this.duckedForAudioPuzzle !== duckForAudioPuzzle;
    this.worldId = worldId;
    this.duckedForAudioPuzzle = duckForAudioPuzzle;
    if (changed && this.active) {
      this.step = 0;
      this.syncLoop();
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.active) this.syncLoop();
  }

  stop(): void {
    this.active = false;
    this.duckedForAudioPuzzle = false;
    this.stopTimer();
    audioManager.suspendGlobalMusic(false);
  }

  private canPlay(): boolean {
    if (!this.active || !this.enabled) return false;
    if (this.duckedForAudioPuzzle || this.worldId === 'music') return false;
    if (audioManager.isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return true;
  }

  private syncLoop(): void {
    this.stopTimer();
    if (!this.canPlay() || typeof window === 'undefined') return;
    const recipe = (this.worldId && WORLD_RECIPES[this.worldId]) || DEFAULT_RECIPE;
    this.timer = window.setInterval(() => this.tick(), recipe.stepMs);
  }

  private stopTimer(): void {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.canPlay()) {
      this.stopTimer();
      return;
    }
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return;

    const recipe = (this.worldId && WORLD_RECIPES[this.worldId]) || DEFAULT_RECIPE;
    const idx = this.step++;
    const dur = (recipe.stepMs / 1000) * 1.15;

    const mDeg = recipe.melody[idx % recipe.melody.length];
    if (mDeg >= 0) {
      const freq = recipe.scale[mDeg] ?? 440;
      this.scheduleNote(ctx, freq, recipe.leadWave, recipe.leadVol, dur);
    }

    const bDeg = recipe.bass[idx % recipe.bass.length];
    if (bDeg >= 0) {
      const bFreq = (recipe.scale[bDeg] ?? 220) * 0.5;
      this.scheduleNote(ctx, bFreq, 'sine', 0.018, dur * 1.2);
    }
  }

  private scheduleNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    volume: number,
    duration: number
  ): void {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(55, freq), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.09, duration));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + Math.max(0.11, duration + 0.03));
  }
}

export const logicLandMusic = new LogicLandMusic();
