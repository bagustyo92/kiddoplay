import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetStationId } from '../../core/types';

// Gentle acoustic music-box / kalimba storybook phrases per room (Hz; 0 = rest)
const ROOM_MELODIES: Record<PetStationId | 'lullaby', readonly number[]> = {
  // Bubbly playful C major pentatonic
  bath: [523.25, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 0, 587.33, 659.25, 783.99, 0, 1046.5, 0, 783.99, 0],
  // Warm cheerful kitchen marimba
  bento: [392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0, 440.0, 523.25, 659.25, 0, 587.33, 0, 493.88, 0],
  // Crisp fresh minty dental groove
  care: [587.33, 0, 739.99, 880.0, 0, 739.99, 659.25, 0, 587.33, 659.25, 739.99, 0, 880.0, 0, 739.99, 0],
  // Bouncy happy playroom melody
  play: [523.25, 587.33, 659.25, 783.99, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 523.25, 0, 659.25, 0],
  // Soft starry bedtime lullaby
  lullaby: [392.0, 0, 493.88, 0, 587.33, 0, 0, 493.88, 440.0, 0, 523.25, 0, 392.0, 0, 0, 0],
};

class PetPalsMusicController {
  private timer: number | null = null;
  private active = false;
  private mode: PetStationId | 'lullaby' = 'bath';
  private step = 0;

  start(mode: PetStationId | 'lullaby' = 'bath'): void {
    this.active = true;
    this.mode = mode;
    audioManager.suspendGlobalMusic(true);
    this.sync();
  }

  setMode(mode: PetStationId | 'lullaby'): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
  }

  sync(): void {
    const state = appStore.getState();
    const canPlay =
      this.active &&
      !state.audio.muted &&
      state.petPalsSettings.bgmEnabled;

    if (canPlay) {
      if (this.timer === null && typeof window !== 'undefined') {
        this.timer = window.setInterval(() => this.tick(), 560);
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
    if (!this.active || state.audio.muted || !state.petPalsSettings.bgmEnabled) {
      this.clearTimer();
      return;
    }
    const notes = ROOM_MELODIES[this.mode];
    const freq = notes[this.step % notes.length];
    this.step++;
    if (freq <= 0) return;

    if (this.mode === 'lullaby') {
      audioManager.playInstrumentNote('bell', freq, 0, 0.5);
    } else if (this.mode === 'bath') {
      audioManager.playInstrumentNote('xylophone', freq, 0, 0.24);
    } else {
      audioManager.playInstrumentNote('piano', freq, 0, 0.34);
    }
  }
}

export const petPalsMusic = new PetPalsMusicController();
