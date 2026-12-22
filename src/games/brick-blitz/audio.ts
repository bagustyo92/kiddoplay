import { audioManager } from '../../core/audio';
import type { BlitzEngineEvent, OrbKind } from './types';

const MAX_VOICES = 8;
/** Reserve headroom so high-frequency brick hits never starve critical events or fanfares */
const MAX_BRICK_VOICES = 5;
const BRICK_COOLDOWN_SEC = 0.028;
const CLINK_COOLDOWN_SEC = 0.042;
const PADDLE_COOLDOWN_SEC = 0.026;
const GATE_COOLDOWN_SEC = 0.036;
const BUMPER_COOLDOWN_SEC = 0.032;
const PORTAL_COOLDOWN_SEC = 0.04;
const LASER_COOLDOWN_SEC = 0.045;
const BOSS_HIT_COOLDOWN_SEC = 0.042;
const COMBO_RESET_SEC = 0.55;

interface SegmentBrickVoice {
  /** Base 1-octave scale frequencies in Hz; climbs up to 2 octaves */
  scale: readonly number[];
  wave: OscillatorType;
  harmonicWave?: OscillatorType;
  filterType?: BiquadFilterType;
  filterFreq?: number;
  decaySec: number;
  volume: number;
}

const SEGMENT_BRICK_VOICES: readonly SegmentBrickVoice[] = [
  // Seg 0: Classic Vaults - C Major Pentatonic crisp 8-bit square
  {
    scale: [523.25, 587.33, 659.25, 783.99, 880.0],
    wave: 'square',
    filterType: 'lowpass',
    filterFreq: 3600,
    decaySec: 0.075,
    volume: 0.09,
  },
  // Seg 1: Neon Splitters - A Dorian synthwave triangle/saw pluck
  {
    scale: [440.0, 523.25, 587.33, 659.25, 739.99, 783.99],
    wave: 'triangle',
    harmonicWave: 'sawtooth',
    filterType: 'lowpass',
    filterFreq: 2800,
    decaySec: 0.09,
    volume: 0.11,
  },
  // Seg 2: Blast Factory - D Phrygian Dominant metallic industrial punch
  {
    scale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25],
    wave: 'sawtooth',
    filterType: 'bandpass',
    filterFreq: 1650,
    decaySec: 0.08,
    volume: 0.11,
  },
  // Seg 3: Pinball Arcade - G Mixolydian bright cabinet bell
  {
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46],
    wave: 'triangle',
    harmonicWave: 'sine',
    decaySec: 0.095,
    volume: 0.12,
  },
  // Seg 4: Cyber Fortress - E Minor Hexatonic resonant laser-blip
  {
    scale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
    wave: 'sawtooth',
    filterType: 'lowpass',
    filterFreq: 2400,
    decaySec: 0.072,
    volume: 0.095,
  },
  // Seg 5: Portal Lab - F Lydian glassy crystal chime
  {
    scale: [349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
    wave: 'sine',
    harmonicWave: 'triangle',
    decaySec: 0.11,
    volume: 0.12,
  },
  // Seg 6: Gravity Foundry - C Minor warm sub-tinged pulse
  {
    scale: [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 466.16],
    wave: 'triangle',
    filterType: 'lowpass',
    filterFreq: 1900,
    decaySec: 0.095,
    volume: 0.125,
  },
  // Seg 7: Chaos Citadel - C Harmonic Minor imperial dual-tone
  {
    scale: [523.25, 587.33, 622.25, 739.99, 783.99, 830.61, 987.77],
    wave: 'square',
    harmonicWave: 'triangle',
    filterType: 'lowpass',
    filterFreq: 3400,
    decaySec: 0.085,
    volume: 0.09,
  },
];

interface MelodyStep {
  freq: number;
  offsetSec: number;
  durSec: number;
  gain: number;
}

/**
 * Procedural SFX engine for Brick Blitz.
 * Routes all audio through a shared DynamicsCompressorNode -> GainNode(0.85)
 * with strict voice-count capping and per-category rate limits so 300-ball
 * swarms remain crisp and musical without clipping.
 */
export class BrickBlitzAudio {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeVoices = 0;
  private brickScaleStep = 0;

  private lastBrickSec = -1;
  private lastClinkSec = -1;
  private lastPaddleSec = -1;
  private lastGateSec = -1;
  private lastBumperSec = -1;
  private lastPortalSec = -1;
  private lastLaserSec = -1;
  private lastBossHitSec = -1;

  private ensureBus(): { ctx: AudioContext; out: AudioNode } | null {
    if (!audioManager.isSfxEnabled()) return null;
    const ctx = audioManager.getSharedContext();
    if (!ctx) return null;

    if (this.ctx !== ctx || !this.compressor || !this.masterGain) {
      this.disconnectBus();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.002, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.85, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.compressor = compressor;
      this.masterGain = masterGain;
      this.noiseBuffer = null;
      this.activeVoices = 0;
    }

    if (!this.compressor) return null;
    return { ctx, out: this.compressor };
  }

  private disconnectBus(): void {
    try {
      this.compressor?.disconnect();
    } catch {
      // Ignore already-disconnected errors in teardown
    }
    try {
      this.masterGain?.disconnect();
    } catch {
      // Ignore already-disconnected errors in teardown
    }
    this.compressor = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.ctx = null;
    this.activeVoices = 0;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private canAllocateVoice(limit = MAX_VOICES): boolean {
    return this.activeVoices < Math.min(MAX_VOICES, limit);
  }

  private trackVoice(node: AudioScheduledSourceNode): void {
    this.activeVoices++;
    node.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
  }

  private playTone(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    volume: number,
    opts?: {
      delaySec?: number;
      slideToFreq?: number;
      attackSec?: number;
      filterType?: BiquadFilterType;
      filterFreq?: number;
      filterQ?: number;
      voiceCap?: number;
      detuneCents?: number;
    }
  ): boolean {
    const bus = this.ensureBus();
    if (!bus) return false;
    const cap = opts?.voiceCap ?? MAX_VOICES;
    if (!this.canAllocateVoice(cap)) return false;

    const { ctx, out } = bus;
    const start = ctx.currentTime + (opts?.delaySec ?? 0);
    const attack = opts?.attackSec ?? 0.004;
    const dur = Math.max(0.025, durationSec);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(35, freq), start);
    if (opts?.detuneCents) {
      osc.detune.setValueAtTime(opts.detuneCents, start);
    }
    if (opts?.slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, opts.slideToFreq), start + dur);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), start + Math.min(attack, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    if (opts?.filterType) {
      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.frequency.setValueAtTime(opts.filterFreq ?? 2000, start);
      if (opts.filterQ !== undefined) {
        filter.Q.setValueAtTime(opts.filterQ, start);
      }
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(out);
    this.trackVoice(osc);
    try {
      osc.start(start);
      osc.stop(start + dur + 0.015);
      return true;
    } catch {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      return false;
    }
  }

  private playNoise(
    durationSec: number,
    volume: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    opts?: {
      delaySec?: number;
      endFilterFreq?: number;
      q?: number;
      voiceCap?: number;
    }
  ): boolean {
    const bus = this.ensureBus();
    if (!bus) return false;
    const cap = opts?.voiceCap ?? MAX_VOICES;
    if (!this.canAllocateVoice(cap)) return false;

    const { ctx, out } = bus;
    const start = ctx.currentTime + (opts?.delaySec ?? 0);
    const dur = Math.max(0.025, durationSec);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, start);
    if (opts?.q !== undefined) {
      filter.Q.setValueAtTime(opts.q, start);
    }
    if (opts?.endFilterFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.endFilterFreq), start + dur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    this.trackVoice(src);
    try {
      src.start(start);
      src.stop(start + dur + 0.015);
      return true;
    } catch {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      return false;
    }
  }

  /**
   * Schedules a multi-note melody sequence on a single oscillator voice so
   * rich victory cadences stay well within MAX_VOICES = 8.
   */
  private playMelodyVoice(
    steps: readonly MelodyStep[],
    wave: OscillatorType,
    opts?: {
      filterType?: BiquadFilterType;
      filterStartHz?: number;
      filterEndHz?: number;
      detuneCents?: number;
      attackSec?: number;
    }
  ): boolean {
    if (steps.length === 0) return false;
    const bus = this.ensureBus();
    if (!bus || !this.canAllocateVoice(MAX_VOICES)) return false;

    const { ctx, out } = bus;
    const base = ctx.currentTime;
    const attack = opts?.attackSec ?? 0.008;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    if (opts?.detuneCents) {
      osc.detune.setValueAtTime(opts.detuneCents, base);
    }

    gain.gain.setValueAtTime(0.0001, base);
    let maxEnd = 0.05;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const nextOffset = i + 1 < steps.length ? steps[i + 1].offsetSec : step.offsetSec + step.durSec + 0.02;
      const t0 = base + step.offsetSec;
      const dur = Math.max(0.03, Math.min(step.durSec, nextOffset - step.offsetSec - 0.004));
      const tPeak = t0 + Math.min(attack, dur * 0.35);
      const tEnd = t0 + dur;

      osc.frequency.setValueAtTime(Math.max(35, step.freq), t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, step.gain), tPeak);
      gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);
      if (tEnd - base > maxEnd) {
        maxEnd = tEnd - base;
      }
    }

    if (opts?.filterType) {
      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      const fStart = opts.filterStartHz ?? 1400;
      filter.frequency.setValueAtTime(fStart, base);
      if (opts.filterEndHz !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, opts.filterEndHz), base + maxEnd);
      }
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(out);
    this.trackVoice(osc);
    try {
      osc.start(base);
      osc.stop(base + maxEnd + 0.025);
      return true;
    } catch {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      return false;
    }
  }

  handleEvents(events: readonly BlitzEngineEvent[]): void {
    if (events.length === 0) return;
    const bus = this.ensureBus();
    if (!bus) return;
    const now = bus.ctx.currentTime;

    // Coalesce high-volume brick events within one frame, preferring brick_break over brick_hit
    let bestBreak: Extract<BlitzEngineEvent, { type: 'brick_break' }> | null = null;
    let bestHit: Extract<BlitzEngineEvent, { type: 'brick_hit' }> | null = null;

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'brick_break':
          if (!bestBreak || ev.combo > bestBreak.combo) {
            bestBreak = ev;
          }
          break;
        case 'brick_hit':
          if (!bestHit || ev.combo > bestHit.combo) {
            bestHit = ev;
          }
          break;
        case 'steel_clink':
          if (now - this.lastClinkSec >= CLINK_COOLDOWN_SEC) {
            this.lastClinkSec = now;
            this.playTone(1580, 0.055, 'triangle', 0.075, {
              slideToFreq: 1180,
              voiceCap: MAX_BRICK_VOICES,
            });
          }
          break;
        case 'tnt_explode':
          this.playTntExplosion(ev.chainSize);
          break;
        case 'key_unlock':
          this.playTone(659.25, 0.09, 'square', 0.11, { filterType: 'lowpass', filterFreq: 3200 });
          this.playTone(987.77, 0.18, 'triangle', 0.13, { delaySec: 0.065 });
          break;
        case 'paddle_bounce':
          if (now - this.lastPaddleSec >= PADDLE_COOLDOWN_SEC) {
            this.lastPaddleSec = now;
            const pitch = 240 + Math.abs(ev.offsetNorm) * 95;
            this.playTone(pitch, 0.065, 'triangle', 0.1, {
              slideToFreq: pitch * 1.18,
              voiceCap: MAX_BRICK_VOICES + 1,
            });
          }
          break;
        case 'orb_catch':
          this.playOrbCatch(ev.kind);
          break;
        case 'debuff_catch':
          this.playDebuffCatch(ev.kind);
          break;
        case 'split_gate':
          if (now - this.lastGateSec >= GATE_COOLDOWN_SEC) {
            this.lastGateSec = now;
            const topFreq = ev.multiplier >= 3 ? 1174.66 : 987.77;
            this.playTone(587.33, 0.08, 'triangle', 0.09, { slideToFreq: topFreq });
            this.playTone(topFreq, 0.11, 'sine', 0.08, { delaySec: 0.03 });
          }
          break;
        case 'bumper_hit':
          if (now - this.lastBumperSec >= BUMPER_COOLDOWN_SEC) {
            this.lastBumperSec = now;
            this.playTone(210, 0.07, 'sine', 0.13, { slideToFreq: 420 });
            if (ev.spawnedBall) {
              this.playTone(1046.5, 0.16, 'triangle', 0.13, { delaySec: 0.02, slideToFreq: 1318.5 });
            } else {
              this.playTone(880, 0.07, 'triangle', 0.08, { delaySec: 0.015 });
            }
          }
          break;
        case 'portal_warp':
          if (now - this.lastPortalSec >= PORTAL_COOLDOWN_SEC) {
            this.lastPortalSec = now;
            this.playTone(340, 0.13, 'sine', 0.095, { slideToFreq: 760 });
            if (ev.duplicated) {
              this.playTone(1020, 0.12, 'triangle', 0.085, { delaySec: 0.04, slideToFreq: 1360 });
            }
          }
          break;
        case 'laser_fire':
          if (now - this.lastLaserSec >= LASER_COOLDOWN_SEC) {
            this.lastLaserSec = now;
            this.playTone(980, 0.07, 'sawtooth', 0.07, {
              slideToFreq: 260,
              filterType: 'lowpass',
              filterFreq: 2600,
              voiceCap: MAX_BRICK_VOICES + 1,
            });
          }
          break;
        case 'overcharge_up':
          this.playOverchargeUp(ev.tier);
          break;
        case 'boss_hit':
          if (now - this.lastBossHitSec >= BOSS_HIT_COOLDOWN_SEC) {
            this.lastBossHitSec = now;
            const pitch = 180 + (1 - ev.hpRatio) * 160;
            this.playTone(pitch, 0.09, 'sawtooth', 0.13, {
              slideToFreq: pitch * 0.65,
              filterType: 'lowpass',
              filterFreq: 1200,
            });
          }
          break;
        case 'boss_phase':
          this.playTone(330, 0.12, 'sawtooth', 0.14, { slideToFreq: 495, filterType: 'lowpass', filterFreq: 1800 });
          this.playTone(495, 0.18, 'square', 0.12, { delaySec: 0.1, slideToFreq: 660, filterType: 'lowpass', filterFreq: 2400 });
          break;
        case 'boss_defeat':
          this.playNoise(0.45, 0.24, 'lowpass', 900, { endFilterFreq: 140 });
          this.playTone(160, 0.42, 'sawtooth', 0.2, { slideToFreq: 44, filterType: 'lowpass', filterFreq: 600 });
          this.playTone(523.25, 0.25, 'triangle', 0.14, { delaySec: 0.16, slideToFreq: 1046.5 });
          break;
        case 'heart_lost':
          this.playTone(349.23, 0.12, 'sawtooth', 0.15, { slideToFreq: 246.94, filterType: 'lowpass', filterFreq: 1400 });
          this.playTone(233.08, 0.24, 'sawtooth', 0.16, { delaySec: 0.11, slideToFreq: 130.81, filterType: 'lowpass', filterFreq: 1000 });
          break;
        case 'descend_warning':
          this.playTone(150, 0.09, 'square', 0.1, { filterType: 'lowpass', filterFreq: 750 });
          this.playTone(130, 0.12, 'square', 0.1, { delaySec: 0.11, filterType: 'lowpass', filterFreq: 650 });
          break;
        case 'level_clear':
        case 'game_over':
          // Handled explicitly via playSegmentVictoryFanfare() and playGameOver()
          break;
      }
    }

    if (now - this.lastBrickSec >= BRICK_COOLDOWN_SEC) {
      const prevBrickSec = this.lastBrickSec;
      if (bestBreak) {
        this.lastBrickSec = now;
        this.playBrickScaleNote(
          bestBreak.segmentIndex,
          bestBreak.combo,
          true,
          Boolean(bestBreak.isGlass),
          now,
          prevBrickSec
        );
      } else if (bestHit) {
        this.lastBrickSec = now;
        this.playBrickScaleNote(bestHit.segmentIndex, bestHit.combo, false, false, now, prevBrickSec);
      }
    }
  }

  private playBrickScaleNote(
    segmentIndex: number,
    combo: number,
    isBreak: boolean,
    isGlass: boolean,
    now: number,
    prevBrickSec: number
  ): void {
    const segIdx = ((segmentIndex % SEGMENT_BRICK_VOICES.length) + SEGMENT_BRICK_VOICES.length) % SEGMENT_BRICK_VOICES.length;
    const voice = SEGMENT_BRICK_VOICES[segIdx];

    if (prevBrickSec < 0 || (now - prevBrickSec > COMBO_RESET_SEC && combo <= 1)) {
      this.brickScaleStep = 0;
    } else {
      this.brickScaleStep = (this.brickScaleStep + 1) % (voice.scale.length * 2);
    }

    // Climb cleanly across 2 octaves of the segment's scale
    const step = Math.max(this.brickScaleStep, Math.min(voice.scale.length * 2 - 1, combo));
    const idx = step % voice.scale.length;
    const octave = step >= voice.scale.length ? 2 : 1;
    const freq = voice.scale[idx] * octave;

    if (isGlass) {
      this.playTone(freq * 1.5, 0.085, 'sine', 0.11, {
        slideToFreq: freq * 1.75,
        voiceCap: MAX_BRICK_VOICES,
      });
      return;
    }

    const vol = isBreak ? voice.volume : voice.volume * 0.68;
    const dur = isBreak ? voice.decaySec : voice.decaySec * 0.68;

    this.playTone(freq, dur, voice.wave, vol, {
      filterType: voice.filterType,
      filterFreq: voice.filterFreq,
      voiceCap: MAX_BRICK_VOICES,
    });

    if (isBreak && voice.harmonicWave && this.activeVoices < MAX_BRICK_VOICES - 1) {
      this.playTone(freq * 1.5, dur * 0.75, voice.harmonicWave, vol * 0.36, {
        voiceCap: MAX_BRICK_VOICES,
      });
    }
  }

  private playTntExplosion(chainSize: number): void {
    const boost = Math.min(1.4, 1 + chainSize * 0.05);
    this.playNoise(0.24, 0.18 * boost, 'lowpass', 1200, { endFilterFreq: 180 });
    this.playTone(135, 0.22, 'sawtooth', 0.15 * boost, {
      slideToFreq: 42,
      filterType: 'lowpass',
      filterFreq: 520,
    });
  }

  private playOrbCatch(kind: OrbKind): void {
    switch (kind) {
      case 'plus3':
        this.playTone(523.25, 0.08, 'triangle', 0.12);
        this.playTone(659.25, 0.08, 'triangle', 0.12, { delaySec: 0.045 });
        this.playTone(783.99, 0.12, 'triangle', 0.13, { delaySec: 0.09 });
        break;
      case 'mul3':
      case 'mul5':
        this.playTone(440, 0.09, 'square', 0.09, { filterType: 'lowpass', filterFreq: 2600 });
        this.playTone(659.25, 0.09, 'square', 0.09, { delaySec: 0.04, filterType: 'lowpass', filterFreq: 3000 });
        this.playTone(kind === 'mul5' ? 1174.66 : 880, 0.18, 'triangle', 0.14, { delaySec: 0.08 });
        break;
      case 'wide':
        this.playTone(329.63, 0.14, 'triangle', 0.12, { slideToFreq: 493.88 });
        break;
      case 'fire':
        this.playTone(392, 0.14, 'sawtooth', 0.1, { slideToFreq: 784, filterType: 'lowpass', filterFreq: 2200 });
        this.playNoise(0.11, 0.08, 'bandpass', 1800, { endFilterFreq: 3200 });
        break;
      case 'laser':
        this.playTone(620, 0.11, 'sawtooth', 0.09, { slideToFreq: 1240, filterType: 'lowpass', filterFreq: 3000 });
        break;
      case 'mega':
        this.playTone(130.81, 0.2, 'triangle', 0.16, { slideToFreq: 261.63 });
        break;
      case 'heart':
        this.playTone(587.33, 0.09, 'sine', 0.14);
        this.playTone(880, 0.18, 'sine', 0.15, { delaySec: 0.07 });
        break;
      default:
        this.playTone(587.33, 0.1, 'triangle', 0.12);
        break;
    }
  }

  private playDebuffCatch(kind: OrbKind): void {
    const startFreq = kind === 'halve' ? 311.13 : kind === 'fast' ? 392.0 : 277.18;
    this.playTone(startFreq, 0.12, 'sawtooth', 0.11, {
      slideToFreq: startFreq * 0.62,
      filterType: 'lowpass',
      filterFreq: 1300,
    });
    this.playTone(startFreq * 0.58, 0.14, 'square', 0.08, {
      delaySec: 0.08,
      slideToFreq: startFreq * 0.4,
      filterType: 'lowpass',
      filterFreq: 950,
    });
  }

  private playOverchargeUp(tier: 1 | 2 | 3): void {
    const base = tier === 1 ? 440 : tier === 2 ? 523.25 : 659.25;
    this.playTone(base, 0.11, 'sawtooth', 0.1, { filterType: 'lowpass', filterFreq: 2600 });
    this.playTone(base * 1.25, 0.12, 'triangle', 0.11, { delaySec: 0.05 });
    this.playTone(base * 1.5, 0.2, 'triangle', 0.13, { delaySec: 0.1 });
  }

  playLaunch(): void {
    this.playTone(280, 0.11, 'triangle', 0.13, { slideToFreq: 560 });
    this.playTone(560, 0.08, 'sine', 0.09, { delaySec: 0.04, slideToFreq: 740 });
  }

  playUiClick(): void {
    this.playTone(680, 0.042, 'triangle', 0.09, { slideToFreq: 860 });
  }

  /**
   * Plays one of 8 completely distinct segment victory fanfares.
   * Each cadence expands into a grander multi-bar resolution when isSegmentFinale is true.
   */
  playSegmentVictoryFanfare(segmentIndex: number, isSegmentFinale: boolean): void {
    if (!this.ensureBus()) return;
    const seg = ((segmentIndex % 8) + 8) % 8;

    switch (seg) {
      case 0: {
        // Seg 0 (Classic Vaults): Crisp 8-bit square-wave rising arcade arpeggio + octave resolve
        const lead: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 523.25, offsetSec: 0.0, durSec: 0.09, gain: 0.11 },
              { freq: 659.25, offsetSec: 0.09, durSec: 0.09, gain: 0.11 },
              { freq: 783.99, offsetSec: 0.18, durSec: 0.09, gain: 0.11 },
              { freq: 1046.5, offsetSec: 0.27, durSec: 0.14, gain: 0.12 },
              { freq: 783.99, offsetSec: 0.42, durSec: 0.09, gain: 0.11 },
              { freq: 880.0, offsetSec: 0.51, durSec: 0.09, gain: 0.11 },
              { freq: 987.77, offsetSec: 0.6, durSec: 0.09, gain: 0.12 },
              { freq: 1046.5, offsetSec: 0.7, durSec: 0.52, gain: 0.13 },
            ]
          : [
              { freq: 523.25, offsetSec: 0.0, durSec: 0.08, gain: 0.1 },
              { freq: 659.25, offsetSec: 0.08, durSec: 0.08, gain: 0.1 },
              { freq: 783.99, offsetSec: 0.16, durSec: 0.08, gain: 0.11 },
              { freq: 1046.5, offsetSec: 0.25, durSec: 0.34, gain: 0.12 },
            ];
        const bass: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 130.81, offsetSec: 0.0, durSec: 0.38, gain: 0.12 },
              { freq: 196.0, offsetSec: 0.42, durSec: 0.25, gain: 0.12 },
              { freq: 261.63, offsetSec: 0.7, durSec: 0.5, gain: 0.14 },
            ]
          : [
              { freq: 130.81, offsetSec: 0.0, durSec: 0.22, gain: 0.11 },
              { freq: 261.63, offsetSec: 0.25, durSec: 0.32, gain: 0.12 },
            ];
        this.playMelodyVoice(lead, 'square', { filterType: 'lowpass', filterStartHz: 3400 });
        this.playMelodyVoice(bass, 'triangle');
        break;
      }

      case 1: {
        // Seg 1 (Neon Splitters): Shimmering detuned triangle/saw synthwave major-9th chord swell
        const dur = isSegmentFinale ? 1.25 : 0.72;
        // Root A3, 5th E4, Maj7 G#4, 9th B4 (+ C#5 on finale)
        this.playTone(220.0, dur, 'sawtooth', 0.1, {
          attackSec: 0.09,
          filterType: 'lowpass',
          filterFreq: 1600,
          detuneCents: -7,
        });
        this.playTone(329.63, dur * 0.95, 'triangle', 0.11, {
          delaySec: 0.04,
          attackSec: 0.08,
          detuneCents: 6,
        });
        this.playTone(415.3, dur * 0.9, 'sawtooth', 0.08, {
          delaySec: 0.09,
          attackSec: 0.08,
          filterType: 'lowpass',
          filterFreq: 2200,
        });
        this.playTone(493.88, dur * 0.92, 'triangle', 0.11, {
          delaySec: 0.15,
          attackSec: 0.08,
        });
        if (isSegmentFinale) {
          this.playMelodyVoice(
            [
              { freq: 554.37, offsetSec: 0.22, durSec: 0.24, gain: 0.1 },
              { freq: 659.25, offsetSec: 0.46, durSec: 0.24, gain: 0.1 },
              { freq: 880.0, offsetSec: 0.7, durSec: 0.56, gain: 0.12 },
            ],
            'triangle',
            { attackSec: 0.04 }
          );
        }
        break;
      }

      case 2: {
        // Seg 2 (Blast Factory): Punchy industrial brass-saw stomp + crisp noise snare/drum roll
        const brass: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 146.83, offsetSec: 0.0, durSec: 0.14, gain: 0.14 },
              { freq: 146.83, offsetSec: 0.16, durSec: 0.14, gain: 0.14 },
              { freq: 220.0, offsetSec: 0.34, durSec: 0.16, gain: 0.14 },
              { freq: 293.66, offsetSec: 0.54, durSec: 0.18, gain: 0.15 },
              { freq: 440.0, offsetSec: 0.76, durSec: 0.5, gain: 0.15 },
            ]
          : [
              { freq: 146.83, offsetSec: 0.0, durSec: 0.13, gain: 0.13 },
              { freq: 220.0, offsetSec: 0.16, durSec: 0.14, gain: 0.13 },
              { freq: 293.66, offsetSec: 0.34, durSec: 0.36, gain: 0.14 },
            ];
        this.playMelodyVoice(brass, 'sawtooth', {
          filterType: 'lowpass',
          filterStartHz: 950,
          filterEndHz: 2600,
        });
        this.playNoise(0.08, 0.14, 'bandpass', 1800, { delaySec: 0.0 });
        this.playNoise(0.08, 0.14, 'bandpass', 2100, { delaySec: 0.16 });
        if (isSegmentFinale) {
          this.playNoise(0.07, 0.13, 'highpass', 2400, { delaySec: 0.34 });
          this.playNoise(0.07, 0.15, 'highpass', 2600, { delaySec: 0.44 });
          this.playNoise(0.18, 0.18, 'bandpass', 2000, { delaySec: 0.76, endFilterFreq: 1200 });
        }
        break;
      }

      case 3: {
        // Seg 3 (Pinball Arcade): Mechanical pinball jackpot bell cluster + funky FM bass riff
        const bells: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 1174.66, offsetSec: 0.0, durSec: 0.1, gain: 0.11 },
              { freq: 1479.98, offsetSec: 0.08, durSec: 0.1, gain: 0.11 },
              { freq: 1760.0, offsetSec: 0.16, durSec: 0.12, gain: 0.12 },
              { freq: 1479.98, offsetSec: 0.3, durSec: 0.09, gain: 0.11 },
              { freq: 1760.0, offsetSec: 0.4, durSec: 0.1, gain: 0.11 },
              { freq: 2093.0, offsetSec: 0.52, durSec: 0.48, gain: 0.12 },
            ]
          : [
              { freq: 1174.66, offsetSec: 0.0, durSec: 0.1, gain: 0.1 },
              { freq: 1479.98, offsetSec: 0.09, durSec: 0.1, gain: 0.1 },
              { freq: 1760.0, offsetSec: 0.18, durSec: 0.28, gain: 0.11 },
            ];
        const funkBass: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 98.0, offsetSec: 0.0, durSec: 0.11, gain: 0.14 },
              { freq: 196.0, offsetSec: 0.14, durSec: 0.1, gain: 0.13 },
              { freq: 146.83, offsetSec: 0.28, durSec: 0.11, gain: 0.13 },
              { freq: 174.61, offsetSec: 0.4, durSec: 0.1, gain: 0.13 },
              { freq: 196.0, offsetSec: 0.52, durSec: 0.42, gain: 0.15 },
            ]
          : [
              { freq: 98.0, offsetSec: 0.0, durSec: 0.1, gain: 0.13 },
              { freq: 174.61, offsetSec: 0.12, durSec: 0.09, gain: 0.12 },
              { freq: 196.0, offsetSec: 0.22, durSec: 0.24, gain: 0.14 },
            ];
        this.playMelodyVoice(bells, 'sine');
        this.playMelodyVoice(bells.map((s) => ({ ...s, freq: s.freq * 1.5, gain: s.gain * 0.35 })), 'triangle');
        this.playMelodyVoice(funkBass, 'triangle');
        break;
      }

      case 4: {
        // Seg 4 (Cyber Fortress): Tight cyber-synth power-chord lock-in with harmonic filter sweep
        const powerDur = isSegmentFinale ? 0.92 : 0.48;
        const hitStart = isSegmentFinale ? 0.34 : 0.14;
        if (isSegmentFinale) {
          this.playMelodyVoice(
            [
              { freq: 164.81, offsetSec: 0.0, durSec: 0.1, gain: 0.13 },
              { freq: 196.0, offsetSec: 0.11, durSec: 0.1, gain: 0.13 },
              { freq: 246.94, offsetSec: 0.22, durSec: 0.1, gain: 0.13 },
              { freq: 329.63, offsetSec: hitStart, durSec: powerDur, gain: 0.14 },
            ],
            'sawtooth',
            { filterType: 'lowpass', filterStartHz: 600, filterEndHz: 3600 }
          );
        } else {
          this.playTone(329.63, powerDur, 'sawtooth', 0.11, {
            delaySec: hitStart,
            filterType: 'lowpass',
            filterFreq: 2800,
          });
        }
        this.playTone(493.88, powerDur, 'square', 0.08, {
          delaySec: hitStart,
          filterType: 'lowpass',
          filterFreq: 2600,
        });
        this.playTone(659.25, powerDur, 'sawtooth', 0.09, {
          delaySec: hitStart,
          filterType: 'bandpass',
          filterFreq: 1800,
        });
        break;
      }

      case 5: {
        // Seg 5 (Portal Lab): Ethereal glass-pad fifths & shimmering harmonic crystal resolution
        const dur = isSegmentFinale ? 1.3 : 0.75;
        this.playTone(349.23, dur, 'sine', 0.12, { attackSec: 0.08 });
        this.playTone(523.25, dur * 0.95, 'sine', 0.11, { delaySec: 0.07, attackSec: 0.08 });
        this.playTone(783.99, dur * 0.9, 'triangle', 0.08, { delaySec: 0.15, attackSec: 0.08 });
        if (isSegmentFinale) {
          this.playMelodyVoice(
            [
              { freq: 1046.5, offsetSec: 0.24, durSec: 0.22, gain: 0.08 },
              { freq: 1318.51, offsetSec: 0.48, durSec: 0.24, gain: 0.09 },
              { freq: 1567.98, offsetSec: 0.74, durSec: 0.52, gain: 0.09 },
            ],
            'sine',
            { attackSec: 0.03 }
          );
        }
        break;
      }

      case 6: {
        // Seg 6 (Gravity Foundry): Deep sub-bass drop + warm heroic brass-synth ascending fanfare
        this.playTone(130.81, isSegmentFinale ? 0.85 : 0.5, 'sine', 0.2, { slideToFreq: 55 });
        const fanfare: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 261.63, offsetSec: 0.12, durSec: 0.16, gain: 0.12 },
              { freq: 311.13, offsetSec: 0.28, durSec: 0.16, gain: 0.12 },
              { freq: 392.0, offsetSec: 0.44, durSec: 0.2, gain: 0.13 },
              { freq: 523.25, offsetSec: 0.66, durSec: 0.58, gain: 0.14 },
            ]
          : [
              { freq: 261.63, offsetSec: 0.08, durSec: 0.14, gain: 0.11 },
              { freq: 392.0, offsetSec: 0.22, durSec: 0.15, gain: 0.12 },
              { freq: 523.25, offsetSec: 0.38, durSec: 0.34, gain: 0.13 },
            ];
        this.playMelodyVoice(fanfare, 'sawtooth', {
          filterType: 'lowpass',
          filterStartHz: 1000,
          filterEndHz: 2400,
          attackSec: 0.025,
        });
        this.playMelodyVoice(
          fanfare.map((s) => ({ ...s, freq: s.freq * 0.5, gain: s.gain * 0.7 })),
          'triangle',
          { attackSec: 0.025 }
        );
        break;
      }

      case 7:
      default: {
        // Seg 7 (Chaos Citadel): Full multi-voice imperial arcade triumph anthem (bass + counter + lead)
        const lead: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 523.25, offsetSec: 0.0, durSec: 0.14, gain: 0.11 },
              { freq: 659.25, offsetSec: 0.15, durSec: 0.14, gain: 0.11 },
              { freq: 783.99, offsetSec: 0.3, durSec: 0.14, gain: 0.12 },
              { freq: 1046.5, offsetSec: 0.45, durSec: 0.22, gain: 0.13 },
              { freq: 987.77, offsetSec: 0.68, durSec: 0.14, gain: 0.12 },
              { freq: 1046.5, offsetSec: 0.84, durSec: 0.55, gain: 0.14 },
            ]
          : [
              { freq: 523.25, offsetSec: 0.0, durSec: 0.12, gain: 0.1 },
              { freq: 783.99, offsetSec: 0.13, durSec: 0.12, gain: 0.11 },
              { freq: 1046.5, offsetSec: 0.27, durSec: 0.38, gain: 0.12 },
            ];
        const counter: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 392.0, offsetSec: 0.0, durSec: 0.28, gain: 0.09 },
              { freq: 493.88, offsetSec: 0.3, durSec: 0.35, gain: 0.09 },
              { freq: 659.25, offsetSec: 0.68, durSec: 0.68, gain: 0.1 },
            ]
          : [
              { freq: 392.0, offsetSec: 0.0, durSec: 0.25, gain: 0.08 },
              { freq: 659.25, offsetSec: 0.27, durSec: 0.36, gain: 0.09 },
            ];
        const bass: MelodyStep[] = isSegmentFinale
          ? [
              { freq: 130.81, offsetSec: 0.0, durSec: 0.28, gain: 0.14 },
              { freq: 196.0, offsetSec: 0.3, durSec: 0.35, gain: 0.14 },
              { freq: 130.81, offsetSec: 0.68, durSec: 0.68, gain: 0.15 },
            ]
          : [
              { freq: 130.81, offsetSec: 0.0, durSec: 0.25, gain: 0.13 },
              { freq: 196.0, offsetSec: 0.27, durSec: 0.36, gain: 0.14 },
            ];
        this.playMelodyVoice(lead, 'square', { filterType: 'lowpass', filterStartHz: 3500 });
        this.playMelodyVoice(counter, 'sawtooth', { filterType: 'lowpass', filterStartHz: 2200 });
        this.playMelodyVoice(bass, 'triangle');
        break;
      }
    }
  }

  playGameOver(reason: 'balls_lost' | 'wall_breached'): void {
    if (!this.ensureBus()) return;

    if (reason === 'wall_breached') {
      // Heavy structural slam + descending hazard klaxon
      this.playNoise(0.28, 0.2, 'lowpass', 720, { endFilterFreq: 110 });
      this.playMelodyVoice(
        [
          { freq: 220.0, offsetSec: 0.0, durSec: 0.16, gain: 0.14 },
          { freq: 185.0, offsetSec: 0.18, durSec: 0.16, gain: 0.14 },
          { freq: 146.83, offsetSec: 0.36, durSec: 0.2, gain: 0.14 },
          { freq: 110.0, offsetSec: 0.58, durSec: 0.45, gain: 0.15 },
        ],
        'sawtooth',
        { filterType: 'lowpass', filterStartHz: 1100 }
      );
      return;
    }

    // Classic arcade descending power-down
    this.playMelodyVoice(
      [
        { freq: 392.0, offsetSec: 0.0, durSec: 0.14, gain: 0.12 },
        { freq: 349.23, offsetSec: 0.15, durSec: 0.14, gain: 0.12 },
        { freq: 311.13, offsetSec: 0.3, durSec: 0.16, gain: 0.12 },
        { freq: 261.63, offsetSec: 0.48, durSec: 0.42, gain: 0.13 },
      ],
      'triangle'
    );
    this.playTone(130.81, 0.55, 'sine', 0.12, { delaySec: 0.35, slideToFreq: 75 });
  }

  dispose(): void {
    this.disconnectBus();
  }
}
