import { audioManager } from '../../core/audio';
import type { IceBonkAmbienceId, IceBonkArenaId } from './types';

interface ArenaLoopRecipe {
  bpm: number;
  /** 10-note scale spanning root..10th */
  scale: readonly number[];
  /** 16-step melody indices into scale (-1 = rest) */
  melody: readonly number[];
  /** 16-step bass indices into scale (-1 = rest) */
  bass: readonly number[];
  /** Optional 16-step accent/sparkle indices (-1 = rest) */
  accent: readonly number[];
  leadType: 'organ' | 'marimba' | 'calliope' | 'celesta' | 'chip';
  bassWave: OscillatorType;
  leadGain: number;
  bassGain: number;
}

// Base master gain keeps background music soft, warm, and non-fatiguing (~0.055)
const BASE_MASTER_GAIN = 0.055;
const DUCK_RATIO = 0.3;

const ARENA_RECIPES: Record<IceBonkArenaId, ArenaLoopRecipe> = {
  // Toybox Stadium: bouncy classic hockey organ & bassline in C major (124 BPM)
  'toybox-stadium': {
    bpm: 124,
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
    melody: [0, 2, 4, 7, 5, 4, 2, -1, 3, 5, 7, 8, 7, 5, 4, -1],
    bass: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 0, -1, 4, -1, 0, -1],
    accent: [-1, -1, -1, 7, -1, -1, -1, -1, -1, -1, -1, 9, -1, -1, 7, -1],
    leadType: 'organ',
    bassWave: 'triangle',
    leadGain: 0.72,
    bassGain: 0.56,
  },
  // Pinewood Pond: cozy sleigh-bell marimba & warm triangle bass in G major (114 BPM)
  'pinewood-pond': {
    bpm: 114,
    scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88],
    melody: [4, -1, 5, 7, 5, 4, 2, -1, 3, 4, 5, 7, 8, 7, 4, -1],
    bass: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 0, -1, 4, -1, 0, -1],
    accent: [-1, 7, -1, 9, -1, 7, -1, 9, -1, 7, -1, 9, -1, 7, -1, -1],
    leadType: 'marimba',
    bassWave: 'triangle',
    leadGain: 0.78,
    bassGain: 0.52,
  },
  // Candy Carnival: playful waltz-bounce calliope melody in F major (128 BPM)
  'candy-carnival': {
    bpm: 128,
    scale: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0],
    melody: [4, 5, 4, 2, 4, 7, 5, -1, 3, 4, 5, 7, 6, 4, 2, -1],
    bass: [0, 4, 2, 0, 4, 2, 3, 5, 3, 0, 4, 2, 4, 2, 0, -1],
    accent: [7, -1, -1, 7, -1, -1, 9, -1, -1, 7, -1, -1, 8, -1, 7, -1],
    leadType: 'calliope',
    bassWave: 'sine',
    leadGain: 0.66,
    bassGain: 0.52,
  },
  // Polar Igloo: sparkling celesta / crystalline kalimba groove in D major (118 BPM)
  'polar-igloo': {
    bpm: 118,
    scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99],
    melody: [2, 4, 7, 4, 5, 4, 2, 0, 2, 4, 6, 7, 9, 7, 4, -1],
    bass: [0, -1, -1, 4, 0, -1, 4, -1, 3, -1, 4, -1, 0, -1, 4, -1],
    accent: [7, -1, 9, -1, 7, -1, 9, -1, 8, -1, 9, -1, 7, -1, -1, -1],
    leadType: 'celesta',
    bassWave: 'sine',
    leadGain: 0.74,
    bassGain: 0.5,
  },
  // Starlight Dome: bright playful retro chip-synth adventure melody in Eb major (126 BPM)
  'starlight-dome': {
    bpm: 126,
    scale: [311.13, 349.23, 392.0, 415.3, 466.16, 523.25, 587.33, 622.25, 698.46, 783.99],
    melody: [0, 2, 4, 7, 9, 7, 4, 2, 3, 5, 7, 8, 7, 6, 4, -1],
    bass: [0, 4, 0, 4, 0, 4, 2, 4, 3, 5, 3, 5, 4, 2, 0, -1],
    accent: [7, -1, 9, -1, 7, -1, 9, -1, 8, -1, 7, -1, 9, -1, 7, -1],
    leadType: 'chip',
    bassWave: 'triangle',
    leadGain: 0.56,
    bassGain: 0.54,
  },
};

export class IceBonkMusic {
  private active = false;
  private enabled = true;
  private arenaId: IceBonkArenaId = 'toybox-stadium';
  private ambienceId: IceBonkAmbienceId = 'sunny';

  private step = 0;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private masterCtx: AudioContext | null = null;
  private activeSources = new Set<AudioScheduledSourceNode>();

  private breezeBuffer: AudioBuffer | null = null;
  private breezeCtx: AudioContext | null = null;

  private visibilityBound = false;
  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.pauseForBackground();
    } else {
      this.resumeFromBackground();
    }
  };

  start(arenaId: IceBonkArenaId, ambienceId: IceBonkAmbienceId): void {
    this.arenaId = arenaId;
    this.ambienceId = ambienceId;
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

  duck(durationSec = 1.2): void {
    if (!this.canPlay() || !this.masterGain || !this.masterCtx) return;
    const ctx = this.masterCtx;
    const now = ctx.currentTime;
    const hold = Math.max(0.15, durationSec);
    const gainParam = this.masterGain.gain;

    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
    gainParam.linearRampToValueAtTime(BASE_MASTER_GAIN * DUCK_RATIO, now + 0.06);
    gainParam.setValueAtTime(BASE_MASTER_GAIN * DUCK_RATIO, now + hold);
    gainParam.linearRampToValueAtTime(BASE_MASTER_GAIN, now + hold + 0.35);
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

    const recipe = ARENA_RECIPES[this.arenaId];
    const stepMs = Math.round((60 / recipe.bpm / 2) * 1000);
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

  private tick(): void {
    if (!this.canPlay()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return;

    const recipe = ARENA_RECIPES[this.arenaId];
    const stepSec = 60 / recipe.bpm / 2;
    const stepIdx = this.step % 16;
    this.step = (this.step + 1) % 16;

    const melIdx = recipe.melody[stepIdx];
    if (melIdx >= 0) {
      const freq = recipe.scale[melIdx] ?? 440;
      this.playLeadNote(ctx, recipe, freq, stepSec * 1.12);
    }

    const bassIdx = recipe.bass[stepIdx];
    if (bassIdx >= 0) {
      const bFreq = (recipe.scale[bassIdx] ?? 220) * 0.5;
      this.scheduleNote(ctx, bFreq, recipe.bassWave, recipe.bassGain, 0, stepSec * 1.35);
    }

    const accIdx = recipe.accent[stepIdx];
    if (accIdx >= 0) {
      const aFreq = (recipe.scale[accIdx] ?? 523.25) * 2;
      const accentVol = recipe.leadType === 'marimba' ? 0.16 : 0.22;
      this.scheduleNote(ctx, aFreq, 'sine', accentVol, 0.01, stepSec * 0.72);
    }

    this.playAmbienceTexture(ctx, recipe, stepIdx, stepSec);
  }

  private playLeadNote(
    ctx: AudioContext,
    recipe: ArenaLoopRecipe,
    freq: number,
    duration: number
  ): void {
    switch (recipe.leadType) {
      case 'organ': {
        this.scheduleNote(ctx, freq, 'triangle', recipe.leadGain, 0, duration);
        this.scheduleFilteredNote(ctx, freq * 2, 'sawtooth', 1400, recipe.leadGain * 0.24, 0, duration);
        break;
      }
      case 'marimba': {
        this.scheduleNote(ctx, freq, 'sine', recipe.leadGain, 0, duration * 0.78);
        this.scheduleNote(ctx, freq * 2, 'triangle', recipe.leadGain * 0.28, 0, duration * 0.35);
        break;
      }
      case 'calliope': {
        this.scheduleNote(ctx, freq, 'triangle', recipe.leadGain * 0.8, 0, duration);
        this.scheduleNote(ctx, freq * 1.004, 'sine', recipe.leadGain * 0.45, 0, duration);
        break;
      }
      case 'celesta': {
        this.scheduleNote(ctx, freq, 'sine', recipe.leadGain, 0, duration * 1.15);
        this.scheduleNote(ctx, freq * 3, 'sine', recipe.leadGain * 0.16, 0, duration * 0.55);
        break;
      }
      case 'chip': {
        this.scheduleFilteredNote(ctx, freq, 'square', 1850, recipe.leadGain, 0, duration * 0.85);
        break;
      }
    }
  }

  private playAmbienceTexture(
    ctx: AudioContext,
    recipe: ArenaLoopRecipe,
    stepIdx: number,
    stepSec: number
  ): void {
    switch (this.ambienceId) {
      case 'sunny': {
        // Light air sparkle on offbeats
        if (stepIdx % 4 === 2) {
          const base = recipe.scale[7] ?? 523.25;
          this.scheduleNote(ctx, base * 2, 'sine', 0.13, 0.02, stepSec * 0.85);
        }
        break;
      }
      case 'sunset': {
        // Warm pad chord sustain pulsing gently on beat 0 and beat 8
        if (stepIdx === 0 || stepIdx === 8) {
          const root = recipe.scale[0] ?? 261.63;
          const fifth = recipe.scale[4] ?? 392.0;
          const padDur = stepSec * 7.5;
          this.scheduleNote(ctx, root, 'sine', 0.18, 0, padDur, 0.18);
          this.scheduleNote(ctx, fifth, 'triangle', 0.14, 0, padDur, 0.18);
        }
        break;
      }
      case 'aurora': {
        // Gentle shimmering high harmonic
        if (stepIdx % 4 === 0) {
          const deg = stepIdx % 8 === 0 ? 4 : 7;
          const harm = (recipe.scale[deg] ?? 440) * 2;
          this.scheduleNote(ctx, harm, 'sine', 0.16, 0.01, stepSec * 2.6, 0.14);
        }
        break;
      }
      case 'snowy': {
        // Very soft winter breeze filter pulse every half-bar
        if (stepIdx % 4 === 0) {
          this.scheduleBreezePulse(ctx, stepSec * 3.6);
        }
        break;
      }
    }
  }

  private scheduleNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    volume: number,
    delay: number,
    duration: number,
    attack = 0.018
  ): void {
    const master = this.ensureMasterGain(ctx);
    const dur = Math.max(0.06, duration);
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

  private scheduleFilteredNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    cutoffHz: number,
    volume: number,
    delay: number,
    duration: number
  ): void {
    const master = this.ensureMasterGain(ctx);
    const dur = Math.max(0.06, duration);
    const start = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(55, freq), start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    filter.Q.setValueAtTime(0.9, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.016, dur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private scheduleBreezePulse(ctx: AudioContext, duration: number): void {
    const master = this.ensureMasterGain(ctx);
    const buffer = this.getBreezeBuffer(ctx);
    const dur = Math.max(0.2, duration);
    const start = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (dur > buffer.duration) {
      src.loop = true;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, start);
    filter.frequency.exponentialRampToValueAtTime(660, start + dur * 0.5);
    filter.frequency.exponentialRampToValueAtTime(360, start + dur);
    filter.Q.setValueAtTime(1.4, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(src);
    src.start(start);
    src.stop(start + dur + 0.03);
  }

  private getBreezeBuffer(ctx: AudioContext): AudioBuffer {
    if (this.breezeBuffer && this.breezeCtx === ctx) {
      return this.breezeBuffer;
    }

    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 1.8;
    }

    this.breezeBuffer = buffer;
    this.breezeCtx = ctx;
    return buffer;
  }
}
