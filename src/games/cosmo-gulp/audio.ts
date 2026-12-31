import { audioManager } from '../../core/audio';
import type { CosmoGulpEvent, MidStageEventKind, TutorialStepId } from './types';

// Cheerful C-major pentatonic scale (C5 -> E6) for ascending gulp combos
const PENTATONIC_C5: readonly number[] = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
];

// Rate-limit gaps in seconds (prevents clipping/mud during mass gulps)
const PLAYER_GULP_MIN_GAP_SEC = 0.058;
const SUB_THUMP_MIN_GAP_SEC = 0.095;
const RIVAL_GULP_MIN_GAP_SEC = 0.22;
const RIVAL_DUCK_AFTER_PLAYER_SEC = 0.25;
const STREAK_RESET_GAP_SEC = 0.72;
const BOING_MIN_GAP_SEC = 0.22;
const DOMINO_MIN_GAP_SEC = 0.09;
const PINATA_MIN_GAP_SEC = 0.12;
const SPEED_PAD_MIN_GAP_SEC = 0.18;
const RIVAL_BUMP_MIN_GAP_SEC = 0.22;
const GRAND_FANFARE_MIN_GAP_SEC = 0.45;
const SIZE_UP_MIN_GAP_SEC = 0.24;
const GATE_OPEN_MIN_GAP_SEC = 0.24;
const SURGE_MIN_GAP_SEC = 0.25;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class CosmoGulpAudio {
  private masterGain: GainNode | null = null;
  private masterCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private noiseCtx: AudioContext | null = null;
  private activeSources = new Set<AudioScheduledSourceNode>();

  private lastPlayerGulpTime = -1;
  private lastPlayerStreakTime = -1;
  private gulpStreak = 0;
  private lastSubThumpTime = -1;
  private lastRivalGulpTime = -1;
  private lastBoingTime = -1;
  private lastDominoTime = -1;
  private dominoVariant = 0;
  private lastPinataTime = -1;
  private lastSpeedPadTime = -1;
  private lastRivalBumpTime = -1;
  private lastGrandFanfareTime = -1;
  private lastSizeUpTime = -1;
  private lastGateOpenTime = -1;
  private lastSurgeTime = -1;

  handleEvents(events: readonly CosmoGulpEvent[]): void {
    if (!this.canPlaySfx() || events.length === 0) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
      return;
    }

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'prop-gulp':
          this.playPropGulp(ctx, ev.tier, ev.combo, ev.byPlayer);
          break;
        case 'prop-boing':
          if (ev.byPlayer) this.playPropBoing(ctx);
          break;
        case 'domino-hit':
          this.playDominoHit(ctx);
          break;
        case 'pinata-burst':
          this.playPinataBurst(ctx);
          break;
        case 'relic-found':
          this.playRelicFound(ctx, ev.count);
          break;
        case 'size-up':
          if (ev.byPlayer) this.playSizeUp(ctx, ev.tier);
          break;
        case 'gate-open':
          this.playGateOpen(ctx, ev.zone);
          break;
        case 'mid-event':
          this.playMidEvent(ctx, ev.kind);
          break;
        case 'surge-start':
          if (ev.byPlayer) this.playSurgeStart(ctx);
          break;
        case 'speed-pad':
          if (ev.byPlayer) this.playSpeedPad(ctx);
          break;
        case 'rival-bump':
          this.playRivalBump(ctx, ev.playerWasSmaller);
          break;
        case 'rival-gulp':
          if (ev.byPlayer) this.playRivalGulp(ctx);
          break;
        case 'landmark-gulp':
          this.playLandmarkGulp(ctx);
          break;
        case 'mega-sweep-start':
          this.playGrandFanfare(ctx);
          break;
        case 'tutorial-step':
          this.playTutorialStep(ctx, ev.step);
          break;
        case 'stage-complete':
          this.playStageComplete(ctx, ev.stars, ev.won);
          break;
      }
    }
  }

  playUiTap(): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;

    this.scheduleTone(ctx, {
      freq: 480,
      endFreq: 660,
      duration: 0.055,
      type: 'triangle',
      volume: 0.11,
      attack: 0.005,
    });
  }

  playPurchase(): void {
    if (!this.canPlaySfx()) return;
    const ctx = audioManager.getSharedContext();
    if (!ctx || ctx.state === 'closed') return;

    const notes = [587.33, 880.0, 1174.66];
    for (let i = 0; i < notes.length; i++) {
      this.scheduleTone(ctx, {
        freq: notes[i],
        duration: i === notes.length - 1 ? 0.22 : 0.11,
        type: 'triangle',
        volume: 0.13,
        delay: i * 0.05,
        attack: 0.006,
      });
      this.scheduleTone(ctx, {
        freq: notes[i] * 1.5,
        duration: 0.1,
        type: 'sine',
        volume: 0.045,
        delay: i * 0.05 + 0.01,
        attack: 0.005,
      });
    }
  }

  dispose(): void {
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

    this.noiseBuffer = null;
    this.noiseCtx = null;
    this.resetTimers();
  }

  private resetTimers(): void {
    this.lastPlayerGulpTime = -1;
    this.lastPlayerStreakTime = -1;
    this.gulpStreak = 0;
    this.lastSubThumpTime = -1;
    this.lastRivalGulpTime = -1;
    this.lastBoingTime = -1;
    this.lastDominoTime = -1;
    this.lastPinataTime = -1;
    this.lastSpeedPadTime = -1;
    this.lastRivalBumpTime = -1;
    this.lastGrandFanfareTime = -1;
    this.lastSizeUpTime = -1;
    this.lastGateOpenTime = -1;
    this.lastSurgeTime = -1;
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

  private trackSource(src: AudioScheduledSourceNode): void {
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
    };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseCtx === ctx) {
      return this.noiseBuffer;
    }
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.6));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + white * 0.14;
      b1 = 0.92 * b1 + white * 0.35;
      data[i] = clamp((b0 + b1) * 0.25 + white * 0.35, -1, 1);
    }

    this.noiseBuffer = buffer;
    this.noiseCtx = ctx;
    return buffer;
  }

  private playPropGulp(ctx: AudioContext, tier: number, combo: number, byPlayer: boolean): void {
    const now = ctx.currentTime;

    if (!byPlayer) {
      // Keep mix uncluttered: skip rival pops while player is actively gulping
      if (
        (this.lastPlayerGulpTime >= 0 && now - this.lastPlayerGulpTime < RIVAL_DUCK_AFTER_PLAYER_SEC) ||
        (this.lastRivalGulpTime >= 0 && now - this.lastRivalGulpTime < RIVAL_GULP_MIN_GAP_SEC)
      ) {
        return;
      }
      this.lastRivalGulpTime = now;
      this.scheduleTone(ctx, {
        freq: 330,
        endFreq: 420,
        duration: 0.045,
        type: 'sine',
        volume: 0.024,
        attack: 0.005,
      });
      return;
    }

    // Tier 3/4/5 structures always earn a warm sub-thump (independently rate-limited)
    if (tier >= 3 && (this.lastSubThumpTime < 0 || now - this.lastSubThumpTime >= SUB_THUMP_MIN_GAP_SEC)) {
      this.lastSubThumpTime = now;
      const startBass = tier >= 4 ? 112 : 138;
      const endBass = tier >= 4 ? 44 : 56;
      this.scheduleTone(ctx, {
        freq: startBass,
        endFreq: endBass,
        duration: tier >= 4 ? 0.15 : 0.11,
        type: 'sine',
        volume: tier >= 4 ? 0.17 : 0.13,
        attack: 0.004,
      });
    }

    if (this.lastPlayerGulpTime >= 0 && now - this.lastPlayerGulpTime < PLAYER_GULP_MIN_GAP_SEC) {
      return;
    }
    this.lastPlayerGulpTime = now;

    if (this.lastPlayerStreakTime >= 0 && now - this.lastPlayerStreakTime < STREAK_RESET_GAP_SEC) {
      this.gulpStreak = Math.min(7, this.gulpStreak + 1);
    } else {
      this.gulpStreak = 0;
    }
    this.lastPlayerStreakTime = now;

    const comboOffset = Math.max(0, Math.min(4, Math.round(combo) - 1));
    const scaleIndex = Math.min(
      PENTATONIC_C5.length - 1,
      comboOffset + Math.floor(this.gulpStreak * 0.65)
    );
    const freq = PENTATONIC_C5[scaleIndex];

    // Juicy marimba / bubble-pop glide up into the pentatonic pitch
    this.scheduleTone(ctx, {
      freq: freq * 0.88,
      endFreq: freq,
      duration: 0.088,
      type: 'sine',
      volume: 0.135,
      attack: 0.004,
    });
    // Crisp wooden marimba overtone click
    this.scheduleTone(ctx, {
      freq: freq * 2,
      endFreq: freq * 2.02,
      duration: 0.042,
      type: 'triangle',
      volume: 0.048,
      attack: 0.003,
    });
  }

  private playPropBoing(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastBoingTime >= 0 && now - this.lastBoingTime < BOING_MIN_GAP_SEC) return;
    this.lastBoingTime = now;

    const master = this.ensureMasterGain(ctx);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.19);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.145, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(now);
    osc.stop(now + 0.22);

    // Subtle elastic triangle warmth
    this.scheduleTone(ctx, {
      freq: 140,
      endFreq: 95,
      duration: 0.09,
      type: 'triangle',
      volume: 0.06,
      attack: 0.005,
    });
  }

  private playDominoHit(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastDominoTime >= 0 && now - this.lastDominoTime < DOMINO_MIN_GAP_SEC) return;
    this.lastDominoTime = now;

    const pitches = [410, 465, 385, 510];
    const base = pitches[this.dominoVariant % pitches.length];
    this.dominoVariant = (this.dominoVariant + 1) % pitches.length;

    // Short crisp filtered wooden clack
    this.scheduleTone(ctx, {
      freq: base,
      endFreq: base * 0.52,
      duration: 0.042,
      type: 'triangle',
      volume: 0.11,
      attack: 0.002,
    });
    this.scheduleNoiseBurst(ctx, {
      filterType: 'bandpass',
      freqStart: 1550,
      freqEnd: 920,
      q: 2.6,
      duration: 0.026,
      volume: 0.065,
      attack: 0.002,
    });
  }

  private playPinataBurst(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastPinataTime >= 0 && now - this.lastPinataTime < PINATA_MIN_GAP_SEC) return;
    this.lastPinataTime = now;

    // Bright pop transient
    this.scheduleTone(ctx, {
      freq: 460,
      endFreq: 175,
      duration: 0.065,
      type: 'sine',
      volume: 0.15,
      attack: 0.003,
    });
    this.scheduleNoiseBurst(ctx, {
      filterType: 'bandpass',
      freqStart: 1850,
      freqEnd: 780,
      q: 1.5,
      duration: 0.055,
      volume: 0.09,
      attack: 0.003,
    });

    // 4-note cascading candy sparkle arpeggio
    const sparkle = [659.25, 783.99, 1046.5, 1318.51];
    for (let i = 0; i < sparkle.length; i++) {
      const delay = 0.03 + i * 0.045;
      this.scheduleTone(ctx, {
        freq: sparkle[i],
        duration: 0.14,
        type: 'triangle',
        volume: 0.115,
        delay,
        attack: 0.005,
      });
      this.scheduleTone(ctx, {
        freq: sparkle[i] * 1.5,
        duration: 0.09,
        type: 'sine',
        volume: 0.04,
        delay: delay + 0.01,
        attack: 0.004,
      });
    }
  }

  private playRelicFound(ctx: AudioContext, count: number): void {
    // Shimmering golden bell triad (G5 -> B5 -> D6 -> G6)
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    const pitchMult = count >= 3 ? 1.06 : 1.0;
    for (let i = 0; i < notes.length; i++) {
      const delay = i * 0.052;
      const dur = i === notes.length - 1 ? 0.34 : 0.18;
      const freq = notes[i] * pitchMult;
      this.scheduleTone(ctx, {
        freq,
        duration: dur,
        type: 'sine',
        volume: 0.13,
        delay,
        attack: 0.004,
      });
      this.scheduleTone(ctx, {
        freq: freq * 2,
        duration: dur * 0.55,
        type: 'triangle',
        volume: 0.035,
        delay: delay + 0.005,
        attack: 0.003,
      });
    }
  }

  private playSizeUp(ctx: AudioContext, tier: number): void {
    const now = ctx.currentTime;
    if (this.lastSizeUpTime >= 0 && now - this.lastSizeUpTime < SIZE_UP_MIN_GAP_SEC) return;
    this.lastSizeUpTime = now;

    // Warm brass-marimba rising 4-note fanfare
    const base = tier >= 4 ? [523.25, 659.25, 783.99, 1046.5] : [440.0, 554.37, 659.25, 880.0];
    for (let i = 0; i < base.length; i++) {
      const delay = i * 0.062;
      const dur = i === base.length - 1 ? 0.32 : 0.14;
      this.scheduleTone(ctx, {
        freq: base[i],
        duration: dur,
        type: 'triangle',
        volume: 0.14,
        delay,
        attack: 0.008,
      });
      this.scheduleFilteredSaw(ctx, base[i] * 0.5, 1150, 0.055, delay, dur);
    }
  }

  private playGateOpen(ctx: AudioContext, zone: 2 | 3): void {
    const now = ctx.currentTime;
    if (this.lastGateOpenTime >= 0 && now - this.lastGateOpenTime < GATE_OPEN_MIN_GAP_SEC) return;
    this.lastGateOpenTime = now;

    // Ascending sci-fi harmonic shimmer (330Hz -> 660Hz dual detuned triangle + gentle sparkle)
    const startFreq = zone === 3 ? 392.0 : 330.0;
    const endFreq = startFreq * 2;
    this.scheduleTone(ctx, {
      freq: startFreq,
      endFreq,
      duration: 0.36,
      type: 'triangle',
      volume: 0.11,
      attack: 0.02,
    });
    this.scheduleTone(ctx, {
      freq: startFreq * 1.008,
      endFreq: endFreq * 1.008,
      duration: 0.36,
      type: 'triangle',
      volume: 0.09,
      attack: 0.02,
    });
    this.scheduleTone(ctx, {
      freq: endFreq * 1.5,
      duration: 0.24,
      type: 'sine',
      volume: 0.075,
      delay: 0.14,
      attack: 0.01,
    });
    this.scheduleTone(ctx, {
      freq: endFreq * 2,
      duration: 0.26,
      type: 'sine',
      volume: 0.055,
      delay: 0.22,
      attack: 0.01,
    });
  }

  private playMidEvent(ctx: AudioContext, kind: MidStageEventKind): void {
    // Cheerful 3-note parade trumpet callout
    const callout =
      kind === 'crystal-surge'
        ? [523.25, 659.25, 1046.5]
        : [392.0, 523.25, 659.25];
    const timings = [0, 0.11, 0.22];
    const durs = [0.1, 0.1, 0.28];

    for (let i = 0; i < callout.length; i++) {
      this.scheduleFilteredSaw(ctx, callout[i], 1550, 0.085, timings[i], durs[i]);
      this.scheduleTone(ctx, {
        freq: callout[i],
        duration: durs[i],
        type: 'triangle',
        volume: 0.1,
        delay: timings[i],
        attack: 0.01,
      });
    }
  }

  private playSurgeStart(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastSurgeTime >= 0 && now - this.lastSurgeTime < SURGE_MIN_GAP_SEC) return;
    this.lastSurgeTime = now;

    // Smooth bandpass cosmic swirl whoosh
    this.scheduleNoiseBurst(ctx, {
      filterType: 'bandpass',
      freqStart: 320,
      freqEnd: 1900,
      q: 1.5,
      duration: 0.34,
      volume: 0.11,
      attack: 0.035,
    });
    // Energetic octave chime
    this.scheduleTone(ctx, {
      freq: 523.25,
      endFreq: 1046.5,
      duration: 0.22,
      type: 'sine',
      volume: 0.12,
      delay: 0.02,
      attack: 0.01,
    });
    this.scheduleTone(ctx, {
      freq: 1046.5,
      duration: 0.26,
      type: 'triangle',
      volume: 0.09,
      delay: 0.11,
      attack: 0.008,
    });
    this.scheduleTone(ctx, {
      freq: 1567.98,
      duration: 0.24,
      type: 'sine',
      volume: 0.06,
      delay: 0.16,
      attack: 0.008,
    });
  }

  private playSpeedPad(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastSpeedPadTime >= 0 && now - this.lastSpeedPadTime < SPEED_PAD_MIN_GAP_SEC) return;
    this.lastSpeedPadTime = now;

    // Zippy upward synth glide (400Hz -> 980Hz)
    this.scheduleTone(ctx, {
      freq: 400,
      endFreq: 980,
      duration: 0.18,
      type: 'triangle',
      volume: 0.125,
      attack: 0.006,
    });
    this.scheduleTone(ctx, {
      freq: 600,
      endFreq: 1470,
      duration: 0.15,
      type: 'sine',
      volume: 0.065,
      delay: 0.02,
      attack: 0.006,
    });
  }

  private playRivalBump(ctx: AudioContext, playerWasSmaller: boolean): void {
    const now = ctx.currentTime;
    if (this.lastRivalBumpTime >= 0 && now - this.lastRivalBumpTime < RIVAL_BUMP_MIN_GAP_SEC) return;
    this.lastRivalBumpTime = now;

    // Goofy bouncy bonk-boing
    const master = this.ensureMasterGain(ctx);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(playerWasSmaller ? 220 : 250, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.21);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(master);
    this.trackSource(osc);
    osc.start(now);
    osc.stop(now + 0.24);

    // Quick 2-note dizzy chirp
    this.scheduleTone(ctx, {
      freq: 880,
      duration: 0.075,
      type: 'sine',
      volume: 0.075,
      delay: 0.05,
      attack: 0.004,
    });
    this.scheduleTone(ctx, {
      freq: 1108.73,
      duration: 0.085,
      type: 'sine',
      volume: 0.07,
      delay: 0.115,
      attack: 0.004,
    });
  }

  private playRivalGulp(ctx: AudioContext): void {
    // Triumphant big gulp bass drop + sparkle chord
    this.scheduleTone(ctx, {
      freq: 195,
      endFreq: 52,
      duration: 0.22,
      type: 'sine',
      volume: 0.18,
      attack: 0.006,
    });
    this.scheduleTone(ctx, {
      freq: 290,
      endFreq: 85,
      duration: 0.16,
      type: 'triangle',
      volume: 0.11,
      attack: 0.005,
    });

    const chord = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < chord.length; i++) {
      this.scheduleTone(ctx, {
        freq: chord[i],
        duration: 0.22,
        type: 'triangle',
        volume: 0.11,
        delay: 0.04 + i * 0.04,
        attack: 0.006,
      });
    }
  }

  private playLandmarkGulp(ctx: AudioContext): void {
    // Deep satisfying landmark swallow sub-drop
    this.scheduleTone(ctx, {
      freq: 145,
      endFreq: 42,
      duration: 0.28,
      type: 'sine',
      volume: 0.2,
      attack: 0.006,
    });
    this.playGrandFanfare(ctx);
  }

  private playGrandFanfare(ctx: AudioContext): void {
    const now = ctx.currentTime;
    if (this.lastGrandFanfareTime >= 0 && now - this.lastGrandFanfareTime < GRAND_FANFARE_MIN_GAP_SEC) {
      return;
    }
    this.lastGrandFanfareTime = now;

    // Grand celebratory 5-note major-9th stadium/observatory fanfare (C5 - E5 - G5 - B5 - D6)
    const notes: Array<{ freq: number; delay: number; dur: number; vol: number }> = [
      { freq: 523.25, delay: 0.0, dur: 0.14, vol: 0.14 },
      { freq: 659.25, delay: 0.09, dur: 0.14, vol: 0.14 },
      { freq: 783.99, delay: 0.18, dur: 0.16, vol: 0.145 },
      { freq: 987.77, delay: 0.27, dur: 0.18, vol: 0.145 },
      { freq: 1174.66, delay: 0.37, dur: 0.56, vol: 0.16 },
    ];

    for (const n of notes) {
      this.scheduleTone(ctx, {
        freq: n.freq,
        duration: n.dur,
        type: 'triangle',
        volume: n.vol,
        delay: n.delay,
        attack: 0.01,
      });
      this.scheduleFilteredSaw(ctx, n.freq * 0.5, 1300, n.vol * 0.45, n.delay, n.dur);
    }

    // Warm observatory major-9th sustain shimmer
    const sustain = [523.25, 783.99, 987.77];
    for (const f of sustain) {
      this.scheduleTone(ctx, {
        freq: f,
        duration: 0.52,
        type: 'sine',
        volume: 0.055,
        delay: 0.38,
        attack: 0.02,
      });
    }
  }

  private playTutorialStep(ctx: AudioContext, step: TutorialStepId): void {
    const base = step === 2 ? [587.33, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    for (let i = 0; i < base.length; i++) {
      this.scheduleTone(ctx, {
        freq: base[i],
        duration: i === base.length - 1 ? 0.22 : 0.11,
        type: 'sine',
        volume: 0.115,
        delay: i * 0.06,
        attack: 0.008,
      });
    }
  }

  private playStageComplete(ctx: AudioContext, stars: number, won: boolean): void {
    if (!won || stars <= 0) {
      // Gentle encouraging marimba resolution (never a harsh buzzer)
      const gentle = [523.25, 587.33, 659.25, 783.99];
      for (let i = 0; i < gentle.length; i++) {
        this.scheduleTone(ctx, {
          freq: gentle[i],
          duration: i === gentle.length - 1 ? 0.38 : 0.15,
          type: 'triangle',
          volume: 0.12,
          delay: i * 0.11,
          attack: 0.012,
        });
      }
      return;
    }

    const clampedStars = clamp(Math.round(stars), 1, 3);
    if (clampedStars === 1) {
      const melody = [
        { freq: 523.25, delay: 0.0, dur: 0.14 },
        { freq: 659.25, delay: 0.11, dur: 0.14 },
        { freq: 783.99, delay: 0.22, dur: 0.16 },
        { freq: 1046.5, delay: 0.35, dur: 0.42 },
      ];
      for (const n of melody) {
        this.scheduleTone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: 0.14,
          delay: n.delay,
          attack: 0.01,
        });
      }
      return;
    }

    if (clampedStars === 2) {
      const melody = [
        { freq: 523.25, delay: 0.0, dur: 0.13 },
        { freq: 659.25, delay: 0.1, dur: 0.13 },
        { freq: 783.99, delay: 0.2, dur: 0.14 },
        { freq: 880.0, delay: 0.31, dur: 0.14 },
        { freq: 1046.5, delay: 0.43, dur: 0.5 },
      ];
      for (const n of melody) {
        this.scheduleTone(ctx, {
          freq: n.freq,
          duration: n.dur,
          type: 'triangle',
          volume: 0.145,
          delay: n.delay,
          attack: 0.01,
        });
        this.scheduleTone(ctx, {
          freq: n.freq * 0.5,
          duration: n.dur,
          type: 'sine',
          volume: 0.06,
          delay: n.delay,
          attack: 0.01,
        });
      }
      return;
    }

    // 3 Stars: full joyful victory cadence with major triad sparkle
    const melody = [
      { freq: 523.25, delay: 0.0, dur: 0.12 },
      { freq: 659.25, delay: 0.095, dur: 0.12 },
      { freq: 783.99, delay: 0.19, dur: 0.14 },
      { freq: 1046.5, delay: 0.29, dur: 0.18 },
      { freq: 1174.66, delay: 0.42, dur: 0.14 },
      { freq: 1318.51, delay: 0.54, dur: 0.58 },
    ];
    for (const n of melody) {
      this.scheduleTone(ctx, {
        freq: n.freq,
        duration: n.dur,
        type: 'triangle',
        volume: 0.15,
        delay: n.delay,
        attack: 0.01,
      });
      this.scheduleFilteredSaw(ctx, n.freq * 0.5, 1200, 0.055, n.delay, n.dur);
    }
    // Warm final triad shimmer
    this.scheduleTone(ctx, { freq: 523.25, duration: 0.56, type: 'sine', volume: 0.07, delay: 0.54 });
    this.scheduleTone(ctx, { freq: 783.99, duration: 0.56, type: 'sine', volume: 0.07, delay: 0.54 });
    this.scheduleTone(ctx, { freq: 1046.5, duration: 0.56, type: 'sine', volume: 0.065, delay: 0.54 });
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
    const dur = Math.max(0.024, opts.duration);
    const start = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(38, opts.freq), start);
    if (opts.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(38, opts.endFreq), start + dur);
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
    osc.frequency.setValueAtTime(Math.max(45, freq), start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    filter.Q.setValueAtTime(0.95, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.02, dur * 0.3));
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
    const attack = opts.attack ?? 0.006;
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
