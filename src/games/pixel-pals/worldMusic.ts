import { audioManager } from '../../core/audio';
import type { WorldId } from './types';

interface WorldMusicRecipe {
  scale: readonly number[];
  melody: readonly number[];
  bass: readonly number[];
  stepMs: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadVol: number;
  bassVol: number;
}

/** 6 cheerful, soft lo-fi chiptune loops (gentle volume so painting notes shine on top). */
const WORLD_MUSIC: Record<WorldId, WorldMusicRecipe> = {
  // 1. Sunny Farm — bouncy C-major pentatonic chiptune
  1: {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    melody: [2, 3, 5, -1, 4, 3, 2, -1, 3, 4, 5, 7, 5, 4, 3, -1],
    bass: [0, -1, 3, -1, 0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 0, -1],
    stepMs: 320,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadVol: 0.036,
    bassVol: 0.024,
  },
  // 2. Ocean Splash — airy F-major bubbling arpeggio
  2: {
    scale: [174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0],
    melody: [3, 5, 6, 5, 7, 5, 3, -1, 4, 5, 7, 6, 5, 3, 2, -1],
    bass: [0, -1, 2, -1, 0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 2, -1],
    stepMs: 350,
    leadWave: 'sine',
    bassWave: 'sine',
    leadVol: 0.038,
    bassVol: 0.024,
  },
  // 3. Jungle Friends — playful G-major marimba groove
  3: {
    scale: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
    melody: [5, -1, 5, 6, 7, 5, 3, -1, 4, 5, 6, -1, 5, 3, 2, -1],
    bass: [0, -1, 3, 0, 1, -1, 3, -1, 0, -1, 4, 0, 3, -1, 0, -1],
    stepMs: 295,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadVol: 0.034,
    bassVol: 0.022,
  },
  // 4. Candy Land — sweet D-major toy music-box chiptune
  4: {
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
    melody: [5, 7, 6, 5, 4, 5, 3, -1, 5, 6, 7, 5, 6, 4, 5, -1],
    bass: [0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 2, -1, 3, -1, 0, -1],
    stepMs: 285,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadVol: 0.032,
    bassVol: 0.022,
  },
  // 5. Snowy Fun — sparkling A-major celesta winter loop
  5: {
    scale: [220.0, 246.94, 277.18, 329.63, 369.99, 440.0, 493.88, 554.37],
    melody: [7, 5, 6, -1, 5, 3, 4, -1, 5, 6, 7, 6, 5, 3, 5, -1],
    bass: [0, -1, -1, 3, 0, -1, -1, 3, 1, -1, -1, 4, 0, -1, 3, -1],
    stepMs: 340,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadVol: 0.036,
    bassVol: 0.02,
  },
  // 6. Space Adventure — dreamy cosmic square/sine synth loop
  6: {
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
    melody: [4, 5, 6, -1, 7, 6, 5, -1, 4, 6, 7, 6, 5, 4, 3, -1],
    bass: [0, -1, 4, -1, 1, -1, 4, -1, 2, -1, 4, -1, 0, -1, 3, -1],
    stepMs: 310,
    leadWave: 'square',
    bassWave: 'sine',
    leadVol: 0.018,
    bassVol: 0.024,
  },
};

class PixelWorldMusic {
  private worldId: WorldId = 1;
  private enabled = true;
  private active = false;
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

  start(worldId: WorldId, enabled: boolean): void {
    this.worldId = worldId;
    this.enabled = enabled;
    this.active = true;
    this.step = 0;
    audioManager.suspendGlobalMusic(true);
    this.syncLoop();
  }

  setWorld(worldId: WorldId): void {
    if (this.worldId === worldId) return;
    this.worldId = worldId;
    this.step = 0;
    if (this.active) this.syncLoop();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.active) this.syncLoop();
  }

  stop(): void {
    this.active = false;
    this.stopTimer();
    audioManager.suspendGlobalMusic(false);
  }

  private canPlay(): boolean {
    if (!this.active || !this.enabled) return false;
    if (audioManager.isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return true;
  }

  private syncLoop(): void {
    this.stopTimer();
    if (!this.canPlay() || typeof window === 'undefined') return;
    const ms = WORLD_MUSIC[this.worldId].stepMs;
    this.timer = window.setInterval(() => this.tick(), ms);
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

    const recipe = WORLD_MUSIC[this.worldId];
    const idx = this.step++;
    const dur = (recipe.stepMs / 1000) * 1.1;

    const mDeg = recipe.melody[idx % recipe.melody.length];
    if (mDeg >= 0) {
      const freq = recipe.scale[mDeg] ?? 440;
      this.scheduleNote(ctx, freq, recipe.leadWave, recipe.leadVol, 0, dur);
    }

    const bDeg = recipe.bass[idx % recipe.bass.length];
    if (bDeg >= 0) {
      const bFreq = (recipe.scale[bDeg] ?? 220) * 0.5;
      this.scheduleNote(ctx, bFreq, recipe.bassWave, recipe.bassVol, 0, dur * 1.25);
    }
  }

  private scheduleNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    duration: number
  ): void {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(55, freq), start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.08, duration));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + Math.max(0.1, duration + 0.03));
  }
}

export const pixelWorldMusic = new PixelWorldMusic();
