import { audioManager } from '../../core/audio';
import type { DiscoveryAudioBridge, DiscoveryScreenId } from './types';

interface ZoneBgmRecipe {
  scale: readonly number[];
  melody: readonly number[];
  bass: readonly number[];
  sparkle: readonly number[];
  stepMs: number;
  leadWave: OscillatorType;
  leadVol: number;
  bassVol: number;
  noteDurFactor: number;
  attack: number;
}

const ZONE_BGM_RECIPES: Record<DiscoveryScreenId, ZoneBgmRecipe> = {
  // Cheerful curious marimba / kalimba melody (C major pentatonic)
  hub: {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
    melody: [5, -1, 7, 5, 6, -1, 4, -1, 5, 6, 7, 8, 7, -1, 5, -1],
    bass: [0, -1, -1, 3, 0, -1, -1, 4, 1, -1, -1, 3, 0, -1, 3, -1],
    sparkle: [-1, -1, -1, -1, -1, -1, -1, 7, -1, -1, -1, -1, -1, -1, -1, 8],
    stepMs: 340,
    leadWave: 'sine',
    leadVol: 0.028,
    bassVol: 0.016,
    noteDurFactor: 1.05,
    attack: 0.012,
  },
  // Warm playful bouncy plucked melody (G major)
  'human-body': {
    scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
    melody: [3, 5, 6, -1, 5, 4, 3, -1, 4, 5, 7, 6, 5, -1, 3, -1],
    bass: [0, -1, 3, -1, 0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 3, -1],
    sparkle: [-1, -1, -1, 8, -1, -1, -1, -1, -1, -1, -1, 8, -1, -1, -1, -1],
    stepMs: 315,
    leadWave: 'triangle',
    leadVol: 0.023,
    bassVol: 0.017,
    noteDurFactor: 0.88,
    attack: 0.01,
  },
  // Dreamy twinkling space music-box (F major / Lydian shimmer)
  'solar-system': {
    scale: [349.23, 392.0, 440.0, 493.88, 523.25, 659.25, 698.46, 783.99, 880.0],
    melody: [4, -1, 6, -1, 7, 6, 4, -1, 5, -1, 8, -1, 7, 5, 4, -1],
    bass: [0, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1, 0, -1, -1, -1],
    sparkle: [-1, 8, -1, -1, -1, -1, -1, 7, -1, 8, -1, -1, -1, -1, -1, 6],
    stepMs: 440,
    leadWave: 'sine',
    leadVol: 0.024,
    bassVol: 0.014,
    noteDurFactor: 1.45,
    attack: 0.024,
  },
  // Airy zero-G crystalline synth arpeggio (D major airy)
  'space-station': {
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0],
    melody: [3, 5, 7, 5, 4, 6, 8, 6, 3, 5, 7, 8, 7, 5, 4, -1],
    bass: [0, -1, -1, -1, 1, -1, -1, -1, 0, -1, -1, -1, 3, -1, -1, -1],
    sparkle: [-1, -1, -1, 8, -1, -1, -1, -1, -1, -1, -1, 8, -1, -1, -1, 7],
    stepMs: 380,
    leadWave: 'sine',
    leadVol: 0.022,
    bassVol: 0.013,
    noteDurFactor: 1.32,
    attack: 0.022,
  },
  // Upbeat cheerful toy-workshop march (C major bouncy)
  construction: {
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25],
    melody: [4, -1, 4, 6, 7, -1, 6, 4, 5, -1, 4, 2, 4, 6, 6, -1],
    bass: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 4, -1, 0, -1, 4, -1],
    sparkle: [-1, 8, -1, -1, -1, 8, -1, -1, -1, 7, -1, -1, -1, -1, 8, -1],
    stepMs: 295,
    leadWave: 'triangle',
    leadVol: 0.023,
    bassVol: 0.018,
    noteDurFactor: 0.85,
    attack: 0.01,
  },
};

// 8-note cosmic pentatonic scale for the 8 planets (Mercury -> Neptune)
const PLANET_PENTATONIC_HZ = [
  392.0, // Mercury (G4)
  440.0, // Venus (A4)
  523.25, // Earth (C5)
  587.33, // Mars (D5)
  659.25, // Jupiter (E5)
  783.99, // Saturn (G5)
  880.0, // Uranus (A5)
  1046.5, // Neptune (C6)
] as const;

export class DiscoveryAudioController implements DiscoveryAudioBridge {
  private bgmTimer: number | null = null;
  private currentZone: DiscoveryScreenId | null = null;
  private bgmEnabled = false;
  private globalMusicSuspended = false;
  private bgmStep = 0;
  private disposed = false;

  private noiseBuffer: AudioBuffer | null = null;
  private noiseBufferCtx: AudioContext | null = null;
  private readonly handleVisibilityChange: () => void;

  constructor() {
    this.handleVisibilityChange = () => {
      if (this.disposed) return;
      if (typeof document !== 'undefined' && document.hidden) {
        this.clearBgmTimer();
      } else {
        this.syncBgmLoop();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  /* -----------------------------------------------------------------------
   * Zone-Themed Gentle Procedural BGM Controls
   * -------------------------------------------------------------------- */

  setZoneMusic(zone: DiscoveryScreenId | null, enabled: boolean): void {
    if (this.disposed) return;
    const zoneChanged = this.currentZone !== zone;
    this.currentZone = zone;
    this.bgmEnabled = enabled && zone !== null;

    if (zoneChanged) {
      this.bgmStep = 0;
    }

    if (this.bgmEnabled) {
      this.setGlobalMusicSuspended(true);
      this.syncBgmLoop();
    } else {
      this.clearBgmTimer();
      this.setGlobalMusicSuspended(false);
    }
  }

  stopMusic(): void {
    this.bgmEnabled = false;
    this.currentZone = null;
    this.bgmStep = 0;
    this.clearBgmTimer();
    this.setGlobalMusicSuspended(false);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopMusic();
    this.noiseBuffer = null;
    this.noiseBufferCtx = null;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private setGlobalMusicSuspended(suspended: boolean): void {
    if (this.globalMusicSuspended === suspended) return;
    this.globalMusicSuspended = suspended;
    audioManager.suspendGlobalMusic(suspended);
  }

  private clearBgmTimer(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private syncBgmLoop(): void {
    this.clearBgmTimer();
    if (this.disposed || !this.bgmEnabled || !this.currentZone) return;
    if (typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const recipe = ZONE_BGM_RECIPES[this.currentZone];
    this.bgmTimer = window.setInterval(() => this.tickBgm(), recipe.stepMs);
  }

  private tickBgm(): void {
    if (this.disposed || !this.bgmEnabled || !this.currentZone) {
      this.clearBgmTimer();
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearBgmTimer();
      return;
    }
    if (audioManager.isMuted()) return;

    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state !== 'running') return;

    const recipe = ZONE_BGM_RECIPES[this.currentZone];
    const step = this.bgmStep++;
    const stepSec = recipe.stepMs / 1000;
    const dur = stepSec * recipe.noteDurFactor;

    const melodyDeg = recipe.melody[step % recipe.melody.length];
    if (melodyDeg >= 0) {
      const freq = recipe.scale[melodyDeg] ?? 523.25;
      this.scheduleSoftTone(ctx, freq, dur, recipe.leadWave, recipe.leadVol, 0, undefined, recipe.attack);
      // Warm gentle harmonic overtone for marimba/music-box character
      const overtoneVol =
        this.currentZone === 'solar-system' || this.currentZone === 'space-station'
          ? recipe.leadVol * 0.32
          : recipe.leadVol * 0.24;
      this.scheduleSoftTone(ctx, freq * 2, dur * 0.55, 'sine', overtoneVol, 0.008, undefined, recipe.attack);
    }

    const bassDeg = recipe.bass[step % recipe.bass.length];
    if (bassDeg >= 0) {
      const bassFreq = (recipe.scale[bassDeg] ?? 261.63) * 0.5;
      this.scheduleSoftTone(ctx, bassFreq, dur * 1.25, 'sine', recipe.bassVol, 0, undefined, 0.02);
    }

    const sparkleDeg = recipe.sparkle[step % recipe.sparkle.length];
    if (sparkleDeg >= 0) {
      const spFreq = (recipe.scale[sparkleDeg] ?? 783.99) * 1.5;
      this.scheduleSoftTone(ctx, spFreq, stepSec * 0.7, 'sine', 0.01, 0.04, undefined, 0.015);
    }
  }

  /* -----------------------------------------------------------------------
   * Low-Level Safe Web Audio Primitives (Zero Clipping, Zero External Files)
   * -------------------------------------------------------------------- */

  private getSfxContext(): AudioContext | null {
    if (this.disposed || !audioManager.isSfxEnabled()) return null;
    return audioManager.getSharedContext();
  }

  private getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBufferCtx === ctx) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    this.noiseBufferCtx = ctx;
    return buffer;
  }

  private scheduleSoftTone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    slideToFreq?: number,
    attack = 0.012
  ): void {
    const safeDur = Math.max(0.035, duration);
    const safeAttack = Math.min(safeDur * 0.45, Math.max(0.006, attack));
    const start = ctx.currentTime + Math.max(0, delay);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(35, freq), start);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, slideToFreq), start + safeDur);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.min(0.22, Math.max(0.0002, volume)), start + safeAttack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + safeDur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + safeDur + 0.025);
  }

  private scheduleFilteredNoise(
    ctx: AudioContext,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q = 1.2,
    delay = 0,
    attack = 0.015
  ): void {
    const safeDur = Math.max(0.04, duration);
    const safeAttack = Math.min(safeDur * 0.45, Math.max(0.006, attack));
    const start = ctx.currentTime + Math.max(0, delay);

    const src = ctx.createBufferSource();
    src.buffer = this.getWhiteNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, start);
    filter.frequency.setValueAtTime(Math.max(50, startFreq), start);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(50, endFreq), start + safeDur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.min(0.18, Math.max(0.0002, volume)), start + safeAttack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + safeDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + safeDur + 0.03);
  }

  /* -----------------------------------------------------------------------
   * DiscoveryAudioBridge Procedural SFX Methods
   * -------------------------------------------------------------------- */

  playPop(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    this.scheduleSoftTone(ctx, 360, 0.085, 'sine', 0.14, 0, 760, 0.008);
    this.scheduleSoftTone(ctx, 840, 0.06, 'triangle', 0.06, 0.03, 1080, 0.008);
  }

  playSnap(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Tactile toy magnetic lock + happy rising fifth
    this.scheduleSoftTone(ctx, 320, 0.055, 'triangle', 0.12, 0, 520, 0.006);
    this.scheduleSoftTone(ctx, 523.25, 0.12, 'sine', 0.12, 0.03, 540, 0.008);
    this.scheduleSoftTone(ctx, 783.99, 0.16, 'triangle', 0.11, 0.075, undefined, 0.01);
  }

  playStarChime(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const notes = [659.25, 880.0, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const delay = i * 0.055;
      this.scheduleSoftTone(ctx, freq, 0.24, 'triangle', 0.11, delay, undefined, 0.01);
      this.scheduleSoftTone(ctx, freq * 2, 0.16, 'sine', 0.045, delay + 0.012, undefined, 0.01);
    });
  }

  playExperimentDiscover(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Magical ascending major-9th sparkle chord!
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const delay = i * 0.058;
      this.scheduleSoftTone(ctx, freq, 0.34, 'sine', 0.1, delay, freq * 1.015, 0.012);
      this.scheduleSoftTone(ctx, freq * 1.5, 0.22, 'triangle', 0.04, delay + 0.02, undefined, 0.014);
    });
    // Warm grounding chord underneath
    this.scheduleSoftTone(ctx, 261.63, 0.55, 'sine', 0.06, 0.04, undefined, 0.05);
    this.scheduleSoftTone(ctx, 392.0, 0.52, 'sine', 0.05, 0.08, undefined, 0.05);
  }

  playChew(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Playful soft crunch ticks (two cute bites)
    const bites = [0, 0.115];
    bites.forEach((delay, idx) => {
      const fBase = idx === 0 ? 1500 : 1750;
      this.scheduleFilteredNoise(ctx, 0.055, 0.09, 'bandpass', fBase, fBase * 0.65, 2.2, delay, 0.006);
      this.scheduleSoftTone(ctx, idx === 0 ? 290 : 340, 0.065, 'triangle', 0.09, delay, 190, 0.007);
    });
  }

  playGurgle(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Bubbly filtered sine wobble (friendly tummy sound)
    const start = ctx.currentTime;
    const dur = 0.36;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, start);
    osc.frequency.exponentialRampToValueAtTime(340, start + dur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(250, start + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(17, start);
    lfoGain.gain.setValueAtTime(52, start);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, start);
    filter.Q.setValueAtTime(2.6, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    lfo.start(start);
    osc.stop(start + dur + 0.03);
    lfo.stop(start + dur + 0.03);

    // Extra cute tiny bubble blips
    this.scheduleSoftTone(ctx, 430, 0.075, 'sine', 0.07, 0.12, 690, 0.008);
    this.scheduleSoftTone(ctx, 510, 0.08, 'sine', 0.065, 0.22, 810, 0.008);
  }

  playBurp(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Funny cartoon pitch-drop boing (silly & kid-friendly!)
    const start = ctx.currentTime;
    const dur = 0.3;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, start);
    osc.frequency.exponentialRampToValueAtTime(125, start + dur * 0.72);
    osc.frequency.exponentialRampToValueAtTime(210, start + dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(22, start);
    lfoGain.gain.setValueAtTime(22, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, start);
    filter.Q.setValueAtTime(2.2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.15, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    lfo.start(start);
    osc.stop(start + dur + 0.03);
    lfo.stop(start + dur + 0.03);

    // Tiny comedic upward boing squeak at the end
    this.scheduleSoftTone(ctx, 260, 0.09, 'sine', 0.08, 0.21, 440, 0.01);
  }

  playBubbleMerge(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Watery upward bloop
    this.scheduleSoftTone(ctx, 290, 0.12, 'sine', 0.14, 0, 740, 0.008);
    this.scheduleSoftTone(ctx, 560, 0.1, 'sine', 0.08, 0.055, 1080, 0.008);
  }

  playThruster(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Soft airy zero-G puff
    this.scheduleFilteredNoise(ctx, 0.19, 0.085, 'bandpass', 1400, 680, 1.1, 0, 0.02);
    this.scheduleSoftTone(ctx, 190, 0.14, 'sine', 0.045, 0, 130, 0.02);
  }

  playPlanetChime(index: number): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const safeIdx = ((Math.round(index) % PLANET_PENTATONIC_HZ.length) + PLANET_PENTATONIC_HZ.length) % PLANET_PENTATONIC_HZ.length;
    const base = PLANET_PENTATONIC_HZ[safeIdx];
    // Cosmic crystalline chime with fifth & octave shimmer
    this.scheduleSoftTone(ctx, base, 0.34, 'sine', 0.13, 0, undefined, 0.012);
    this.scheduleSoftTone(ctx, base * 1.5, 0.26, 'triangle', 0.055, 0.02, undefined, 0.014);
    this.scheduleSoftTone(ctx, base * 2, 0.22, 'sine', 0.04, 0.045, base * 2.02, 0.014);
  }

  playEclipseAwe(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Warm shimmering C-major-9th space pad swell
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
    chord.forEach((freq, i) => {
      this.scheduleSoftTone(ctx, freq, 1.25, 'sine', 0.048, i * 0.05, freq * 1.008, 0.28);
    });
    // Delicate high celestial twinkle over the swell
    const sparkles = [1046.5, 1318.51, 1567.98, 1975.53];
    sparkles.forEach((freq, i) => {
      this.scheduleSoftTone(ctx, freq, 0.35, 'sine', 0.045, 0.24 + i * 0.11, undefined, 0.02);
    });
  }

  playExcavatorDig(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Toy hydraulic hum + soft scoop thump
    this.scheduleSoftTone(ctx, 155, 0.16, 'triangle', 0.095, 0, 230, 0.02);
    this.scheduleSoftTone(ctx, 230, 0.14, 'sine', 0.075, 0.12, 140, 0.015);
    this.scheduleSoftTone(ctx, 135, 0.13, 'sine', 0.14, 0.16, 62, 0.008);
    this.scheduleFilteredNoise(ctx, 0.12, 0.075, 'lowpass', 720, 260, 1.0, 0.16, 0.01);
  }

  playRockPush(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Low muffled toy rumble
    this.scheduleFilteredNoise(ctx, 0.24, 0.09, 'lowpass', 380, 170, 0.9, 0, 0.025);
    this.scheduleSoftTone(ctx, 118, 0.22, 'triangle', 0.085, 0, 84, 0.02);
    this.scheduleSoftTone(ctx, 88, 0.2, 'sine', 0.08, 0.03, 68, 0.02);
  }

  playCraneLift(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Gentle cheerful mechanical pulley whine + crisp magnetic ping
    this.scheduleSoftTone(ctx, 280, 0.2, 'triangle', 0.075, 0, 460, 0.025);
    this.scheduleSoftTone(ctx, 420, 0.16, 'sine', 0.045, 0.03, 640, 0.025);
    this.scheduleSoftTone(ctx, 880, 0.15, 'sine', 0.11, 0.14, 1174.66, 0.008);
  }

  playCrashSafe(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Cartoon wooden-block clatter (playful, never harsh or startling)
    const clacks: ReadonlyArray<readonly [number, number, number]> = [
      [420, 0, 0.075],
      [340, 0.06, 0.075],
      [510, 0.11, 0.07],
      [270, 0.165, 0.09],
    ];
    for (const [freq, delay, dur] of clacks) {
      this.scheduleSoftTone(ctx, freq, dur, 'triangle', 0.11, delay, freq * 0.72, 0.006);
    }
    this.scheduleFilteredNoise(ctx, 0.14, 0.065, 'lowpass', 620, 220, 0.8, 0.02, 0.01);
  }

  playCelebration(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Happy marimba & bell fanfare
    const melody: ReadonlyArray<readonly [number, number, number]> = [
      [523.25, 0, 0.14],
      [659.25, 0.09, 0.14],
      [783.99, 0.18, 0.15],
      [1046.5, 0.28, 0.26],
      [783.99, 0.42, 0.14],
      [1046.5, 0.52, 0.42],
    ];
    for (const [freq, delay, dur] of melody) {
      this.scheduleSoftTone(ctx, freq, dur, 'triangle', 0.13, delay, undefined, 0.01);
      this.scheduleSoftTone(ctx, freq * 0.5, dur * 0.9, 'sine', 0.055, delay, undefined, 0.012);
      this.scheduleSoftTone(ctx, freq * 2, dur * 0.55, 'sine', 0.04, delay + 0.015, undefined, 0.01);
    }
  }

  playUiTap(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    this.scheduleSoftTone(ctx, 510, 0.07, 'triangle', 0.11, 0, 690, 0.007);
    this.scheduleSoftTone(ctx, 780, 0.05, 'sine', 0.05, 0.02, 920, 0.007);
  }

  playHatchWhoosh(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Smooth pneumatic space-hatch air sweep + friendly 2-note chime
    this.scheduleFilteredNoise(ctx, 0.28, 0.095, 'bandpass', 420, 1550, 1.4, 0, 0.035);
    this.scheduleSoftTone(ctx, 440, 0.12, 'sine', 0.08, 0.08, 587.33, 0.012);
    this.scheduleSoftTone(ctx, 659.25, 0.16, 'sine', 0.085, 0.16, 783.99, 0.012);
  }

  playSleepLullaby(): void {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    // Cozy sleepy starlight music-box phrase
    const phrase: ReadonlyArray<readonly [number, number, number]> = [
      [659.25, 0, 0.34],
      [587.33, 0.22, 0.34],
      [523.25, 0.44, 0.38],
      [392.0, 0.68, 0.52],
    ];
    for (const [freq, delay, dur] of phrase) {
      this.scheduleSoftTone(ctx, freq, dur, 'sine', 0.085, delay, undefined, 0.024);
      this.scheduleSoftTone(ctx, freq * 2, dur * 0.6, 'sine', 0.025, delay + 0.02, undefined, 0.02);
    }
  }
}

export function createDiscoveryAudioController(): DiscoveryAudioController {
  return new DiscoveryAudioController();
}
