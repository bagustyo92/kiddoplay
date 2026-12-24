import { audioManager } from '../../core/audio';
import type { IceBonkEvent, IceBonkPowerUpKind, IceBonkState } from './types';

const CARVE_MIN_GAP_SEC = 0.12;
const BOARD_HIT_MIN_GAP_SEC = 0.06;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class IceBonkAudio {
  private noiseBuffer: AudioBuffer | null = null;
  private noiseCtx: AudioContext | null = null;

  private masterGain: GainNode | null = null;
  private masterCtx: AudioContext | null = null;
  private activeSources = new Set<AudioScheduledSourceNode>();

  private chargeOsc: OscillatorNode | null = null;
  private chargeFilter: BiquadFilterNode | null = null;
  private chargeGain: GainNode | null = null;
  private chargeCtx: AudioContext | null = null;
  private chargeActive = false;

  private lastCarveTime = -1;
  private lastBoardHitTime = -1;

  processEvents(events: readonly IceBonkEvent[], _state: IceBonkState): void {
    if (!this.canPlaySfx() || events.length === 0) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx) return;

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'skate_carve':
          this.playSkateCarve(ctx, ev.intensity);
          break;
        case 'stick_clack':
          this.playStickClack(ctx, ev.power, ev.isRocket);
          break;
        case 'charge_start':
          this.updateChargeHum(0.05, true);
          break;
        case 'charge_max':
          this.playChargeMax(ctx, ev.kind);
          break;
        case 'bonk':
          this.playBonk(ctx, ev.severity, ev.power, ev.shieldBroken);
          break;
        case 'board_hit':
          this.playBoardHit(ctx, ev.intensity);
          break;
        case 'post_ding':
          this.playPostDing(ctx, ev.intensity);
          break;
        case 'goalie_save':
          this.playGoalieSave(ctx, ev.power);
          break;
        case 'goal':
          this.playGoalCelebration(ctx, ev.onFire);
          break;
        case 'powerup_spawn':
          this.playPowerupSpawn(ctx);
          break;
        case 'powerup_pickup':
          this.playPowerupPickup(ctx, ev.kind);
          break;
        case 'countdown_tick':
          this.playCountdownTick(ctx, ev.value);
          break;
        case 'overtime_start':
          this.playOvertimeStart(ctx);
          break;
        case 'match_end':
          break;
      }
    }
  }

  updateChargeHum(maxChargeRatio: number, active: boolean): void {
    if (!active || !this.canPlaySfx()) {
      this.fadeOutChargeHum();
      return;
    }

    const ctx = audioManager.getSharedContext();
    if (!ctx) return;

    const ratio = clamp(maxChargeRatio, 0, 1);
    const now = ctx.currentTime;

    if (!this.chargeOsc || !this.chargeGain || !this.chargeFilter || this.chargeCtx !== ctx) {
      this.teardownChargeHum();
      const master = this.ensureMasterGain(ctx);

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 + ratio * 340, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750 + ratio * 850, now);
      filter.Q.setValueAtTime(1.8, now);

      gain.gain.setValueAtTime(0.0001, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now);

      this.chargeOsc = osc;
      this.chargeFilter = filter;
      this.chargeGain = gain;
      this.chargeCtx = ctx;
    }

    const targetFreq = 220 + ratio * 340;
    const targetFilter = 750 + ratio * 850;
    const targetVol = 0.032 + ratio * 0.052;

    this.chargeOsc.frequency.setTargetAtTime(targetFreq, now, 0.025);
    this.chargeFilter.frequency.setTargetAtTime(targetFilter, now, 0.03);
    this.chargeGain.gain.setTargetAtTime(targetVol, now, 0.025);
    this.chargeActive = true;
  }

  playUiTap(): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx) return;

    this.scheduleTone(ctx, {
      freq: 520,
      endFreq: 700,
      duration: 0.06,
      type: 'triangle',
      volume: 0.11,
      attack: 0.006,
    });
  }

  playVictoryFanfare(p1Won: boolean): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx) return;

    if (p1Won) {
      // Uplifting brass + marimba trophy fanfare in C major
      const melody: Array<{ freq: number; delay: number; dur: number; vol: number }> = [
        { freq: 523.25, delay: 0.0, dur: 0.14, vol: 0.14 },
        { freq: 659.25, delay: 0.11, dur: 0.14, vol: 0.14 },
        { freq: 783.99, delay: 0.22, dur: 0.16, vol: 0.15 },
        { freq: 1046.5, delay: 0.34, dur: 0.42, vol: 0.17 },
        { freq: 783.99, delay: 0.56, dur: 0.14, vol: 0.13 },
        { freq: 1046.5, delay: 0.7, dur: 0.65, vol: 0.18 },
      ];
      for (const n of melody) {
        this.scheduleTone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: n.vol,
          delay: n.delay,
          attack: 0.012,
        });
        this.scheduleFilteredSaw(ctx, n.freq * 0.5, 1100, n.vol * 0.5, n.delay, n.dur);
      }
      // Warm final triad shimmer
      this.scheduleTone(ctx, { freq: 523.25, duration: 0.62, type: 'sine', volume: 0.08, delay: 0.7 });
      this.scheduleTone(ctx, { freq: 659.25, duration: 0.62, type: 'sine', volume: 0.08, delay: 0.7 });
    } else {
      // Friendly, encouraging marimba cadence (never a harsh buzzer)
      const cadence: Array<{ freq: number; delay: number; dur: number }> = [
        { freq: 523.25, delay: 0.0, dur: 0.16 },
        { freq: 440.0, delay: 0.15, dur: 0.16 },
        { freq: 392.0, delay: 0.3, dur: 0.18 },
        { freq: 440.0, delay: 0.48, dur: 0.18 },
        { freq: 523.25, delay: 0.66, dur: 0.42 },
      ];
      for (const n of cadence) {
        this.scheduleTone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: 0.12,
          delay: n.delay,
          attack: 0.012,
        });
        this.scheduleTone(ctx, {
          freq: n.freq * 0.5,
          duration: n.dur * 1.1,
          type: 'sine',
          volume: 0.06,
          delay: n.delay,
          attack: 0.015,
        });
      }
    }
  }

  stopAll(): void {
    this.teardownChargeHum();

    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeSources.clear();

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.masterGain = null;
      this.masterCtx = null;
    }

    this.lastCarveTime = -1;
    this.lastBoardHitTime = -1;
  }

  private canPlaySfx(): boolean {
    return !audioManager.isMuted() && audioManager.isSfxEnabled();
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
      gain.gain.setValueAtTime(1.0, ctx.currentTime);
      gain.connect(ctx.destination);
      this.masterGain = gain;
      this.masterCtx = ctx;
    }
    return this.masterGain;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseCtx === ctx) {
      return this.noiseBuffer;
    }

    // One compact 0.9s reusable noise buffer (pink-weighted for warm crowds & crisp scrapes)
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.9));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.18;
      // Blend 65% pink + 35% white so both warm crowds and crisp highpass clicks sound rich
      data[i] = clamp(pink * 0.65 + white * 0.35, -1, 1);
    }

    this.noiseBuffer = buffer;
    this.noiseCtx = ctx;
    return buffer;
  }

  private trackSource(src: AudioScheduledSourceNode): void {
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
    };
  }

  private fadeOutChargeHum(): void {
    if (!this.chargeActive || !this.chargeGain || !this.chargeCtx) return;
    const now = this.chargeCtx.currentTime;
    this.chargeGain.gain.setTargetAtTime(0.0001, now, 0.025);
    this.chargeActive = false;
  }

  private teardownChargeHum(): void {
    if (this.chargeOsc) {
      try {
        this.chargeOsc.stop();
        this.chargeOsc.disconnect();
      } catch {
        // Ignore
      }
      this.chargeOsc = null;
    }
    if (this.chargeFilter) {
      try {
        this.chargeFilter.disconnect();
      } catch {
        // Ignore
      }
      this.chargeFilter = null;
    }
    if (this.chargeGain) {
      try {
        this.chargeGain.disconnect();
      } catch {
        // Ignore
      }
      this.chargeGain = null;
    }
    this.chargeCtx = null;
    this.chargeActive = false;
  }

  private playSkateCarve(ctx: AudioContext, intensity: number): void {
    const now = ctx.currentTime;
    if (this.lastCarveTime >= 0 && now - this.lastCarveTime < CARVE_MIN_GAP_SEC) {
      return;
    }
    this.lastCarveTime = now;

    const power = clamp(intensity, 0.1, 1);
    const dur = 0.095;
    const vol = 0.018 + power * 0.045;

    this.scheduleNoiseBurst(ctx, {
      filterType: 'bandpass',
      freqStart: 1600,
      freqEnd: 900,
      q: 2.2,
      duration: dur,
      volume: vol,
      attack: 0.01,
    });
  }

  private playStickClack(ctx: AudioContext, power: number, isRocket: boolean): void {
    const p = clamp(power, 0.25, 1.2);
    const volScale = clamp(0.65 + p * 0.45, 0.6, 1.25);

    // Crisp woody knock
    this.scheduleTone(ctx, {
      freq: 340,
      endFreq: 140,
      duration: 0.068,
      type: 'triangle',
      volume: 0.14 * volScale,
      attack: 0.004,
    });

    // Highpass slap transient
    this.scheduleNoiseBurst(ctx, {
      filterType: 'highpass',
      freqStart: 1700,
      freqEnd: 1200,
      q: 1.0,
      duration: 0.028,
      volume: 0.09 * volScale,
      attack: 0.002,
    });

    if (isRocket) {
      // Bright whoosh sweep + rising fifth chime
      this.scheduleNoiseBurst(ctx, {
        filterType: 'bandpass',
        freqStart: 420,
        freqEnd: 2400,
        q: 1.6,
        duration: 0.22,
        volume: 0.13,
        attack: 0.015,
      });
      this.scheduleTone(ctx, {
        freq: 587.33,
        endFreq: 880,
        duration: 0.16,
        type: 'triangle',
        volume: 0.13,
        delay: 0.01,
        attack: 0.008,
      });
      this.scheduleTone(ctx, {
        freq: 880,
        duration: 0.18,
        type: 'sine',
        volume: 0.1,
        delay: 0.06,
        attack: 0.008,
      });
    }
  }

  private playChargeMax(ctx: AudioContext, kind: 'shot' | 'bonk'): void {
    // Crisp crystal ting: brighter for shot, slightly warmer pitch for bonk
    const pitchScale = kind === 'bonk' ? 0.89 : 1.0;
    this.scheduleTone(ctx, {
      freq: 1568 * pitchScale,
      duration: 0.16,
      type: 'sine',
      volume: 0.12,
      attack: 0.003,
    });
    this.scheduleTone(ctx, {
      freq: 2093 * pitchScale,
      duration: 0.16,
      type: 'triangle',
      volume: 0.075,
      attack: 0.003,
    });
  }

  private playBonk(
    ctx: AudioContext,
    severity: 'light' | 'heavy',
    power: number,
    shieldBroken: boolean
  ): void {
    const master = this.ensureMasterGain(ctx);
    const start = ctx.currentTime;
    const isHeavy = severity === 'heavy' || power >= 0.6;

    if (!isHeavy) {
      // Light tap bonk: cheeky toy bop/boop (240 -> 390 -> 290Hz over 0.13s)
      const boopOsc = ctx.createOscillator();
      const boopGain = ctx.createGain();
      boopOsc.type = 'sine';
      boopOsc.frequency.setValueAtTime(240, start);
      boopOsc.frequency.exponentialRampToValueAtTime(390, start + 0.055);
      boopOsc.frequency.exponentialRampToValueAtTime(290, start + 0.13);

      boopGain.gain.setValueAtTime(0.0001, start);
      boopGain.gain.linearRampToValueAtTime(0.14, start + 0.006);
      boopGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

      boopOsc.connect(boopGain);
      boopGain.connect(master);
      this.trackSource(boopOsc);
      boopOsc.start(start);
      boopOsc.stop(start + 0.16);

      // Soft wooden pop
      this.scheduleTone(ctx, {
        freq: 310,
        endFreq: 145,
        duration: 0.045,
        type: 'triangle',
        volume: 0.085,
        attack: 0.003,
      });
      this.scheduleNoiseBurst(ctx, {
        filterType: 'bandpass',
        freqStart: 900,
        freqEnd: 540,
        q: 1.4,
        duration: 0.03,
        volume: 0.04,
        attack: 0.002,
      });

      // 1 tiny glockenspiel chirp at 1046Hz
      this.scheduleTone(ctx, {
        freq: 1046,
        duration: 0.095,
        type: 'sine',
        volume: 0.075,
        delay: 0.035,
        attack: 0.004,
      });
    } else {
      // Heavy full-power mega bonk: punchy sub-thump (105 -> 42Hz over 0.14s)
      this.scheduleTone(ctx, {
        freq: 105,
        endFreq: 42,
        duration: 0.14,
        type: 'sine',
        volume: 0.24,
        attack: 0.004,
      });
      this.scheduleNoiseBurst(ctx, {
        filterType: 'lowpass',
        freqStart: 420,
        freqEnd: 150,
        q: 1.0,
        duration: 0.055,
        volume: 0.085,
        attack: 0.003,
      });

      // Elastic cartoon spring sweep: 115 -> 520 -> 150 -> 390 -> 230Hz over 0.34s
      const boingOsc = ctx.createOscillator();
      const boingGain = ctx.createGain();
      boingOsc.type = 'sine';
      boingOsc.frequency.setValueAtTime(115, start);
      boingOsc.frequency.exponentialRampToValueAtTime(520, start + 0.07);
      boingOsc.frequency.exponentialRampToValueAtTime(150, start + 0.16);
      boingOsc.frequency.exponentialRampToValueAtTime(390, start + 0.25);
      boingOsc.frequency.exponentialRampToValueAtTime(230, start + 0.34);

      boingGain.gain.setValueAtTime(0.0001, start);
      boingGain.gain.linearRampToValueAtTime(0.2, start + 0.01);
      boingGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

      boingOsc.connect(boingGain);
      boingGain.connect(master);
      this.trackSource(boingOsc);
      boingOsc.start(start);
      boingOsc.stop(start + 0.38);

      // Rapid 4-note dizzy birdie trill
      const birdNotes = [980, 1280, 1080, 1480];
      for (let i = 0; i < birdNotes.length; i++) {
        this.scheduleTone(ctx, {
          freq: birdNotes[i],
          duration: 0.105,
          type: 'sine',
          volume: 0.095,
          delay: 0.055 + i * 0.055,
          attack: 0.004,
        });
      }
    }

    if (shieldBroken) {
      // Bouncy star-pop burst
      this.scheduleNoiseBurst(ctx, {
        filterType: 'bandpass',
        freqStart: 900,
        freqEnd: 2200,
        q: 1.4,
        duration: 0.14,
        volume: 0.11,
        attack: 0.005,
      });
      this.scheduleTone(ctx, {
        freq: 523.25,
        endFreq: 1046.5,
        duration: 0.14,
        type: 'triangle',
        volume: 0.13,
        delay: 0.02,
      });
      this.scheduleTone(ctx, {
        freq: 1318.5,
        duration: 0.16,
        type: 'sine',
        volume: 0.1,
        delay: 0.08,
      });
    }
  }

  private playBoardHit(ctx: AudioContext, intensity: number): void {
    const now = ctx.currentTime;
    if (this.lastBoardHitTime >= 0 && now - this.lastBoardHitTime < BOARD_HIT_MIN_GAP_SEC) {
      return;
    }
    this.lastBoardHitTime = now;

    const power = clamp(intensity, 0.15, 1.0);
    this.scheduleTone(ctx, {
      freq: 120,
      endFreq: 58,
      duration: 0.09,
      type: 'triangle',
      volume: 0.07 + power * 0.11,
      attack: 0.004,
    });
    this.scheduleNoiseBurst(ctx, {
      filterType: 'lowpass',
      freqStart: 360,
      freqEnd: 180,
      q: 1.0,
      duration: 0.055,
      volume: 0.03 + power * 0.05,
      attack: 0.003,
    });
  }

  private playPostDing(ctx: AudioContext, intensity: number): void {
    const power = clamp(intensity, 0.3, 1.0);
    const vol = 0.09 + power * 0.06;

    // Metallic bell fundamental + inharmonic overtone
    this.scheduleTone(ctx, {
      freq: 1320,
      duration: 0.32,
      type: 'sine',
      volume: vol,
      attack: 0.003,
    });
    this.scheduleTone(ctx, {
      freq: 2780,
      duration: 0.24,
      type: 'sine',
      volume: vol * 0.45,
      attack: 0.002,
    });
  }

  private playGoalieSave(ctx: AudioContext, power: number): void {
    const p = clamp(power, 0.2, 1.1);
    // Plush pad thud
    this.scheduleTone(ctx, {
      freq: 190,
      endFreq: 110,
      duration: 0.085,
      type: 'sine',
      volume: 0.12 * clamp(p, 0.6, 1.1),
      attack: 0.005,
    });
    this.scheduleNoiseBurst(ctx, {
      filterType: 'lowpass',
      freqStart: 500,
      freqEnd: 240,
      q: 0.9,
      duration: 0.065,
      volume: 0.06,
      attack: 0.004,
    });
    // Cheerful quick bounce pop
    this.scheduleTone(ctx, {
      freq: 340,
      endFreq: 520,
      duration: 0.085,
      type: 'triangle',
      volume: 0.11,
      delay: 0.03,
      attack: 0.005,
    });
  }

  private playGoalCelebration(ctx: AudioContext, onFire: boolean): void {
    // 1. Dual-detuned brass Arena Goal Horn (146.8Hz + 185.0Hz sawtooth through 680Hz lowpass, 0.85s)
    this.scheduleFilteredSaw(ctx, 146.8, 680, 0.13, 0, 0.85);
    this.scheduleFilteredSaw(ctx, 185.0, 680, 0.12, 0.01, 0.84);

    // 2. Rising filtered noise Crowd Cheer Swell
    this.scheduleNoiseBurst(ctx, {
      filterType: 'bandpass',
      freqStart: 420,
      freqEnd: 1150,
      q: 0.8,
      duration: 1.15,
      volume: 0.11,
      attack: 0.24,
      delay: 0.08,
    });

    // 3. Cheerful 6-note Stadium Organ celebration riff
    const organNotes = [523.25, 659.25, 783.99, 880.0, 783.99, 1046.5];
    for (let i = 0; i < organNotes.length; i++) {
      const delay = 0.3 + i * 0.105;
      const dur = i === organNotes.length - 1 ? 0.34 : 0.11;
      this.scheduleTone(ctx, {
        freq: organNotes[i],
        duration: dur,
        type: 'triangle',
        volume: 0.11,
        delay,
        attack: 0.008,
      });
      this.scheduleFilteredSaw(ctx, organNotes[i] * 0.5, 1200, 0.055, delay, dur);
    }

    if (onFire) {
      // Extra Rainbow Star Fire sparkle arpeggio
      const fireNotes = [1046.5, 1318.51, 1567.98, 2093.0];
      for (let i = 0; i < fireNotes.length; i++) {
        this.scheduleTone(ctx, {
          freq: fireNotes[i],
          duration: 0.16,
          type: 'sine',
          volume: 0.09,
          delay: 0.42 + i * 0.06,
          attack: 0.006,
        });
      }
    }
  }

  private playPowerupSpawn(ctx: AudioContext): void {
    // Bubbly spawn plink
    this.scheduleTone(ctx, {
      freq: 460,
      endFreq: 740,
      duration: 0.08,
      type: 'sine',
      volume: 0.1,
      delay: 0,
      attack: 0.006,
    });
    this.scheduleTone(ctx, {
      freq: 740,
      endFreq: 1020,
      duration: 0.1,
      type: 'sine',
      volume: 0.09,
      delay: 0.055,
      attack: 0.006,
    });
  }

  private playPowerupPickup(ctx: AudioContext, kind: IceBonkPowerUpKind): void {
    switch (kind) {
      case 'rocket': {
        this.scheduleTone(ctx, {
          freq: 280,
          endFreq: 1080,
          duration: 0.24,
          type: 'triangle',
          volume: 0.15,
          attack: 0.008,
        });
        this.scheduleNoiseBurst(ctx, {
          filterType: 'bandpass',
          freqStart: 500,
          freqEnd: 2400,
          q: 1.4,
          duration: 0.22,
          volume: 0.11,
          attack: 0.015,
        });
        this.scheduleTone(ctx, {
          freq: 1046.5,
          duration: 0.16,
          type: 'sine',
          volume: 0.1,
          delay: 0.16,
        });
        break;
      }
      case 'jumbo': {
        // Comical deep boop
        this.scheduleTone(ctx, {
          freq: 230,
          endFreq: 95,
          duration: 0.14,
          type: 'sine',
          volume: 0.18,
          attack: 0.008,
        });
        this.scheduleTone(ctx, {
          freq: 110,
          endFreq: 175,
          duration: 0.15,
          type: 'triangle',
          volume: 0.15,
          delay: 0.11,
          attack: 0.008,
        });
        break;
      }
      case 'freeze': {
        // Sparkling crystal ice chime
        const crystals = [1318.51, 1760.0, 2093.0, 2637.02];
        for (let i = 0; i < crystals.length; i++) {
          this.scheduleTone(ctx, {
            freq: crystals[i],
            duration: 0.22,
            type: 'sine',
            volume: 0.095,
            delay: i * 0.045,
            attack: 0.004,
          });
        }
        this.scheduleNoiseBurst(ctx, {
          filterType: 'highpass',
          freqStart: 2800,
          freqEnd: 3600,
          q: 1.2,
          duration: 0.14,
          volume: 0.045,
          attack: 0.01,
        });
        break;
      }
      case 'turbo': {
        // Rapid ascending scale
        const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
        for (let i = 0; i < notes.length; i++) {
          this.scheduleTone(ctx, {
            freq: notes[i],
            duration: 0.09,
            type: 'triangle',
            volume: 0.12,
            delay: i * 0.042,
            attack: 0.005,
          });
        }
        break;
      }
    }
  }

  private playCountdownTick(ctx: AudioContext, value: number): void {
    const freq = value === 1 ? 780 : 520;
    this.scheduleTone(ctx, {
      freq,
      endFreq: freq * 0.78,
      duration: 0.075,
      type: 'triangle',
      volume: 0.14,
      attack: 0.004,
    });
  }

  private playOvertimeStart(ctx: AudioContext): void {
    // Exciting stadium organ brass chord sting
    const chord = [392.0, 493.88, 587.33, 783.99];
    for (let i = 0; i < chord.length; i++) {
      const delay = i * 0.045;
      this.scheduleFilteredSaw(ctx, chord[i], 1300, 0.085, delay, 0.42);
      this.scheduleTone(ctx, {
        freq: chord[i],
        duration: 0.42,
        type: 'triangle',
        volume: 0.1,
        delay,
        attack: 0.01,
      });
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    opts: {
      freq: number;
      endFreq?: number;
      duration: number;
      type: OscillatorType;
      volume: number;
      delay?: number;
      attack?: number;
    }
  ): void {
    const master = this.ensureMasterGain(ctx);
    const delay = opts.delay ?? 0;
    const attack = opts.attack ?? 0.008;
    const dur = Math.max(0.025, opts.duration);
    const start = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(40, opts.freq), start);
    if (opts.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), start + dur);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(opts.volume, start + Math.min(attack, dur * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private scheduleFilteredSaw(
    ctx: AudioContext,
    freq: number,
    cutoffHz: number,
    volume: number,
    delay: number,
    duration: number
  ): void {
    const master = this.ensureMasterGain(ctx);
    const dur = Math.max(0.04, duration);
    const start = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(Math.max(50, freq), start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    filter.Q.setValueAtTime(1.1, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.025, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private scheduleNoiseBurst(
    ctx: AudioContext,
    opts: {
      filterType: BiquadFilterType;
      freqStart: number;
      freqEnd: number;
      q: number;
      duration: number;
      volume: number;
      attack?: number;
      delay?: number;
    }
  ): void {
    const master = this.ensureMasterGain(ctx);
    const buffer = this.getNoiseBuffer(ctx);
    const dur = Math.max(0.02, opts.duration);
    const delay = opts.delay ?? 0;
    const attack = opts.attack ?? 0.008;
    const start = ctx.currentTime + delay;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (dur > buffer.duration) {
      src.loop = true;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(Math.max(40, opts.freqStart), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), start + dur);
    filter.Q.setValueAtTime(opts.q, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(opts.volume, start + Math.min(attack, dur * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    this.trackSource(src);
    src.start(start);
    src.stop(start + dur + 0.02);
  }
}
