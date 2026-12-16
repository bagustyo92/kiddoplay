import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ChapterBiomeId } from './types';

// Upbeat adventurous tactical motifs per biome (Hz; 0 = rest)
const BIOME_MOTIFS: Record<ChapterBiomeId | 'menu', readonly number[]> = {
  menu: [392.0, 0, 493.88, 587.33, 0, 523.25, 493.88, 0, 440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 0],
  valley: [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25, 523.25, 0, 440.0, 523.25, 587.33, 0, 659.25, 0],
  desert: [440.0, 0, 466.16, 554.37, 0, 587.33, 554.37, 466.16, 440.0, 0, 554.37, 659.25, 587.33, 0, 466.16, 0],
  frost: [587.33, 0, 739.99, 880.0, 0, 783.99, 739.99, 0, 659.25, 0, 739.99, 880.0, 987.77, 0, 880.0, 0],
  volcano: [329.63, 392.0, 0, 440.0, 493.88, 0, 440.0, 392.0, 329.63, 0, 392.0, 493.88, 587.33, 0, 493.88, 0],
  moon: [523.25, 0, 783.99, 659.25, 0, 987.77, 880.0, 0, 659.25, 0, 783.99, 1046.5, 880.0, 0, 783.99, 0],
};

class TankRoyaleMusicController {
  private timer: number | null = null;
  private active = false;
  private mode: ChapterBiomeId | 'menu' = 'menu';
  private step = 0;

  start(mode: ChapterBiomeId | 'menu' = 'menu'): void {
    this.active = true;
    this.mode = mode;
    audioManager.suspendGlobalMusic(true);
    this.sync();
  }

  setMode(mode: ChapterBiomeId | 'menu'): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
  }

  sync(): void {
    const state = appStore.getState();
    const canPlay =
      this.active &&
      !state.audio.muted &&
      state.tankRoyaleSettings.bgmEnabled;

    if (canPlay) {
      if (this.timer === null && typeof window !== 'undefined') {
        this.timer = window.setInterval(() => this.tick(), 390);
      }
    } else {
      this.clearTimer();
    }
  }

  stop(): void {
    this.active = false;
    this.clearTimer();
    audioManager.suspendGlobalMusic(false);
  }

  private clearTimer(): void {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    const state = appStore.getState();
    if (!this.active || state.audio.muted || !state.tankRoyaleSettings.bgmEnabled) {
      this.clearTimer();
      return;
    }
    const notes = BIOME_MOTIFS[this.mode];
    const freq = notes[this.step % notes.length];
    this.step++;
    if (freq <= 0) return;

    if (this.mode === 'frost' || this.mode === 'moon') {
      audioManager.playInstrumentNote('bell', freq, 0, 0.32);
    } else if (this.mode === 'volcano') {
      audioManager.playInstrumentNote('trumpet', freq * 0.75, 0, 0.24);
    } else {
      audioManager.playInstrumentNote('xylophone', freq, 0, 0.22);
    }
  }
}

export const tankRoyaleMusic = new TankRoyaleMusicController();
