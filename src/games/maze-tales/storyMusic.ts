import { audioManager } from '../../core/audio';
import type { ChapterId, StoryMusicMood } from './types';

interface ChapterMusicRecipe {
  /** Base note frequencies (scale degrees 0..7) */
  scale: readonly number[];
  /** Melody pattern as scale indices (-1 = rest) */
  melody: readonly number[];
  /** Gentle bass/accompaniment scale indices (-1 = rest) */
  bass: readonly number[];
  /** Intro curious/surprise motif as scale indices */
  introMotif: readonly number[];
  /** Happy resolution motif as scale indices */
  outroMotif: readonly number[];
  /** Base step interval in ms during exploration */
  stepMs: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadVol: number;
  bassVol: number;
  sparkleOctave: number;
}

const CHAPTER_MUSIC: Record<ChapterId, ChapterMusicRecipe> = {
  // Ch 1: Sunny Garden — Cheerful C-major marimba bounce
  1: {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    melody: [5, 3, 4, 5, 7, 5, 4, -1, 5, 6, 7, 5, 4, 3, 2, -1],
    bass: [0, -1, 3, -1, 0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 0, -1],
    introMotif: [3, 4, 5, -1, 5, 6, 7, -1],
    outroMotif: [5, 6, 7, 7, 5, 7, -1, 7],
    stepMs: 310,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadVol: 0.048,
    bassVol: 0.032,
    sparkleOctave: 2,
  },
  // Ch 2: Honey Woods — Warm G-major cozy woodland waltz
  2: {
    scale: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
    melody: [5, -1, 6, 7, 6, 5, 3, -1, 4, 5, 6, 5, 3, 2, 3, -1],
    bass: [0, 3, 3, 0, 3, 3, 1, 4, 4, 0, 3, 3, 0, 2, 3, -1],
    introMotif: [3, 5, 6, -1, 7, 6, 5, -1],
    outroMotif: [3, 5, 6, 7, 5, 7, -1, 7],
    stepMs: 340,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadVol: 0.052,
    bassVol: 0.028,
    sparkleOctave: 2,
  },
  // Ch 3: Bubble Reef — Dreamy F-major underwater harp arpeggio
  3: {
    scale: [174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0],
    melody: [3, 5, 7, 5, 6, 5, 3, 2, 3, 5, 6, 7, 6, 5, 3, -1],
    bass: [0, -1, 2, -1, 0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 2, -1],
    introMotif: [3, 4, 5, 7, 6, 5, 7, -1],
    outroMotif: [3, 5, 7, 6, 7, 5, 7, -1],
    stepMs: 360,
    leadWave: 'sine',
    bassWave: 'sine',
    leadVol: 0.05,
    bassVol: 0.03,
    sparkleOctave: 2,
  },
  // Ch 4: Candy Village — Bouncy D-major toy xylophone
  4: {
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
    melody: [5, 5, 6, 5, 3, 4, 5, -1, 7, 6, 5, 4, 3, 5, 5, -1],
    bass: [0, -1, 3, -1, 1, -1, 3, -1, 0, -1, 2, -1, 3, -1, 0, -1],
    introMotif: [5, 7, 6, 5, 4, 5, 7, -1],
    outroMotif: [5, 6, 7, 5, 7, 6, 7, -1],
    stepMs: 280,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadVol: 0.044,
    bassVol: 0.026,
    sparkleOctave: 2,
  },
  // Ch 5: Snowy Peak — Sparkling A-major celesta / sleigh-bell chimes
  5: {
    scale: [220.0, 246.94, 277.18, 329.63, 369.99, 440.0, 493.88, 554.37],
    melody: [7, 5, 6, 5, 3, -1, 5, 6, 7, 6, 5, 3, 4, 5, 5, -1],
    bass: [0, -1, -1, 3, 0, -1, -1, 3, 1, -1, -1, 4, 0, -1, 3, -1],
    introMotif: [7, 6, 5, 3, 5, 6, 7, -1],
    outroMotif: [5, 6, 7, 5, 6, 7, 7, -1],
    stepMs: 330,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadVol: 0.048,
    bassVol: 0.024,
    sparkleOctave: 2,
  },
  // Ch 6: Firefly Hollow — Magical E-minor-pentatonic music-box glow (cozy & curious!)
  6: {
    scale: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0],
    melody: [5, 6, 7, 5, 4, 3, 5, -1, 6, 7, 6, 5, 3, 4, 5, -1],
    bass: [0, -1, 3, -1, 1, -1, 3, -1, 2, -1, 4, -1, 0, -1, 3, -1],
    introMotif: [3, 5, 6, -1, 7, 6, 5, -1],
    outroMotif: [5, 6, 7, 5, 7, 6, 7, -1],
    stepMs: 390,
    leadWave: 'sine',
    bassWave: 'sine',
    leadVol: 0.05,
    bassVol: 0.028,
    sparkleOctave: 2,
  },
  // Ch 7: Cloud Kingdom — Airy F-Lydian pastel floating chimes
  7: {
    scale: [174.61, 196.0, 220.0, 246.94, 261.63, 349.23, 392.0, 440.0],
    melody: [5, 6, 7, 6, 5, 4, 5, -1, 7, 6, 5, 3, 4, 5, 7, -1],
    bass: [0, -1, 4, -1, 2, -1, 4, -1, 0, -1, 3, -1, 2, -1, 0, -1],
    introMotif: [4, 5, 6, 7, 6, 5, 7, -1],
    outroMotif: [5, 6, 7, 7, 5, 6, 7, -1],
    stepMs: 350,
    leadWave: 'sine',
    bassWave: 'sine',
    leadVol: 0.048,
    bassVol: 0.028,
    sparkleOctave: 2,
  },
  // Ch 8: Starry Space — Friendly bubbly cosmic synth arpeggio
  8: {
    scale: [261.63, 293.66, 329.63, 392.0, 466.16, 523.25, 587.33, 659.25],
    melody: [5, 3, 5, 7, 6, 5, 3, -1, 4, 5, 6, 7, 5, 6, 7, -1],
    bass: [0, 0, 3, -1, 0, 0, 4, -1, 1, 1, 3, -1, 0, 3, 0, -1],
    introMotif: [3, 5, 6, 7, 5, 7, 6, -1],
    outroMotif: [5, 5, 6, 7, 5, 7, 7, -1],
    stepMs: 295,
    leadWave: 'triangle',
    bassWave: 'sine',
    leadVol: 0.045,
    bassVol: 0.03,
    sparkleOctave: 2,
  },
};

export class StoryMusicPlayer {
  private timer: number | null = null;
  private chapterId: ChapterId = 1;
  private mood: StoryMusicMood = 'map';
  private enabled = true;
  private active = false;
  private step = 0;
  private boundVisHandler: (() => void) | null = null;

  start(chapterId: ChapterId, mood: StoryMusicMood, enabled: boolean): void {
    this.chapterId = chapterId;
    this.mood = mood;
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

  setChapterAndMood(chapterId: ChapterId, mood: StoryMusicMood): void {
    const changed = this.chapterId !== chapterId || this.mood !== mood;
    this.chapterId = chapterId;
    this.mood = mood;
    if (changed) {
      this.step = 0;
      if (this.active) {
        this.stopTimer();
        this.syncLoop();
      }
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
    audioManager.suspendGlobalMusic(false);
    if (typeof document !== 'undefined' && this.boundVisHandler) {
      document.removeEventListener('visibilitychange', this.boundVisHandler);
      this.boundVisHandler = null;
    }
  }

  /** Plays a short 1.2s musical story jingle for Story Album stickers! */
  playEpisodeJingle(chapterId: ChapterId, episodeNum: number): void {
    if (audioManager.isMuted() || !this.enabled) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx) return;

    const recipe = CHAPTER_MUSIC[chapterId];
    const pattern = episodeNum === 5 ? recipe.outroMotif : recipe.introMotif;
    const pitchShift = 1 + (episodeNum - 1) * 0.03;

    pattern.slice(0, 6).forEach((deg, i) => {
      if (deg < 0) return;
      const freq = (recipe.scale[deg] ?? 440) * pitchShift;
      this.scheduleNote(ctx, freq, recipe.leadWave, recipe.leadVol * 1.4, i * 0.14, 0.24);
      if (i % 2 === 0) {
        this.scheduleNote(ctx, freq * 0.5, recipe.bassWave, recipe.bassVol, i * 0.14, 0.26);
      }
    });
  }

  private canPlay(): boolean {
    if (!this.active || !this.enabled) return false;
    if (audioManager.isMuted()) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    return true;
  }

  private currentStepMs(): number {
    const base = CHAPTER_MUSIC[this.chapterId].stepMs;
    switch (this.mood) {
      case 'map':
        return Math.round(base * 1.35);
      case 'intro_curious':
        return Math.round(base * 0.92);
      case 'intro_surprise':
        return Math.round(base * 0.8);
      case 'chase':
        return Math.round(base * 0.78);
      case 'rainbow_power':
        return Math.round(base * 0.68);
      case 'near_goal':
        return Math.round(base * 0.9);
      case 'outro_happy':
        return Math.round(base * 0.82);
      case 'cliffhanger':
        return Math.round(base * 1.05);
      default:
        return base;
    }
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
      this.stopTimer();
      return;
    }
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return;

    const recipe = CHAPTER_MUSIC[this.chapterId];
    const stepIdx = this.step++;

    let pattern = recipe.melody;
    let volMult = 1;
    let octaveBoost = 1;

    if (this.mood === 'intro_curious' || this.mood === 'intro_surprise') {
      pattern = recipe.introMotif;
      volMult = 1.12;
      octaveBoost = this.mood === 'intro_surprise' ? 1.12 : 1.0;
    } else if (this.mood === 'chase') {
      pattern = [3, 5, 4, 6, 5, 7, 6, 4];
      volMult = 1.12;
    } else if (this.mood === 'rainbow_power') {
      pattern = [5, 6, 7, 5, 7, 6, 7, 7];
      volMult = 1.24;
      octaveBoost = 1.12;
    } else if (this.mood === 'outro_happy') {
      pattern = recipe.outroMotif;
      volMult = 1.25;
    } else if (this.mood === 'cliffhanger') {
      pattern = [3, 4, 5, -1, 5, 6, 7, -1];
      volMult = 1.05;
    } else if (this.mood === 'map') {
      volMult = 0.72;
    }

    const deg = pattern[stepIdx % pattern.length];
    if (deg >= 0) {
      const freq = (recipe.scale[deg] ?? 440) * octaveBoost;
      const dur = this.currentStepMs() / 1000 * 1.15;
      this.scheduleNote(ctx, freq, recipe.leadWave, recipe.leadVol * volMult, 0, dur);

      // Gentle storybook music-box shimmer overtone
      if (
        this.mood === 'rainbow_power' ||
        this.mood === 'near_goal' ||
        this.mood === 'outro_happy' ||
        this.chapterId === 5 ||
        this.chapterId === 6 ||
        this.chapterId === 7
      ) {
        const sparkVol =
          this.mood === 'rainbow_power'
            ? 0.032
            : this.mood === 'near_goal' || this.mood === 'outro_happy'
              ? 0.022
              : 0.012;
        this.scheduleNote(ctx, freq * recipe.sparkleOctave, 'sine', sparkVol, 0.015, dur * 0.75);
      }
    }

    // Bass voice on exploration / chase / rainbow_power / near_goal / outro
    if (
      this.mood === 'explore' ||
      this.mood === 'chase' ||
      this.mood === 'rainbow_power' ||
      this.mood === 'near_goal' ||
      this.mood === 'outro_happy'
    ) {
      const bDeg = recipe.bass[stepIdx % recipe.bass.length];
      if (bDeg >= 0) {
        const bFreq = (recipe.scale[bDeg] ?? 220) * 0.5;
        const bDur = this.currentStepMs() / 1000 * 1.4;
        this.scheduleNote(ctx, bFreq, recipe.bassWave, recipe.bassVol, 0, bDur);
      }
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
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.08, duration));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + Math.max(0.1, duration + 0.03));
  }
}

export const storyMusic = new StoryMusicPlayer();
