import type { AudioSettings } from './types';

// Gentle C-major pentatonic music-box melody (frequencies in Hz)
const LULLABY_NOTES = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 659.25, 523.25, 0,
  440.0, 523.25, 659.25, 523.25,
  587.33, 0, 783.99, 659.25,
];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = {
    muted: false,
    sfxEnabled: true,
    musicEnabled: false,
  };
  private musicTimer: number | null = null;
  private musicStep = 0;
  private unlocked = false;
  private globalMusicSuspended = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopMusicLoop();
        } else {
          this.syncMusicLoop();
        }
      });
    }
  }

  applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    this.syncMusicLoop();
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.syncMusicLoop();
  }

  private canPlaySfx(): boolean {
    return !this.settings.muted && this.settings.sfxEnabled;
  }

  private canPlayMusic(): boolean {
    return (
      !this.settings.muted &&
      this.settings.musicEnabled &&
      !this.globalMusicSuspended &&
      this.unlocked &&
      (typeof document === 'undefined' || !document.hidden)
    );
  }

  /** Allows a mini-game with its own adaptive soundtrack (e.g. Maze Tales) to temporarily pause the global lullaby. */
  suspendGlobalMusic(suspended: boolean): void {
    this.globalMusicSuspended = suspended;
    this.syncMusicLoop();
  }

  getSharedContext(): AudioContext | null {
    return this.getContext();
  }

  isMuted(): boolean {
    return this.settings.muted;
  }

  isSfxEnabled(): boolean {
    return !this.settings.muted && this.settings.sfxEnabled;
  }

  private getContext(): AudioContext | null {
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    slideToFreq?: number
  ): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playTap(): void {
    this.playTone(460, 0.075, 'triangle', 0.13, 0, 620);
  }

  playEatFruit(combo = 0): void {
    const pitchBoost = Math.min(combo, 6) * 35;
    this.playTone(500 + pitchBoost, 0.09, 'sine', 0.14, 0, 760 + pitchBoost);
    this.playTone(760 + pitchBoost, 0.07, 'triangle', 0.08, 0.045, 920 + pitchBoost);
  }

  playEatRival(): void {
    // Joyful sparkling candy-pop arpeggio (head gulp!)
    this.playTone(523.25, 0.12, 'triangle', 0.16, 0, 659.25);
    this.playTone(659.25, 0.12, 'triangle', 0.16, 0.06, 783.99);
    this.playTone(783.99, 0.18, 'sine', 0.18, 0.12, 1046.5);
    this.playTone(1046.5, 0.22, 'sine', 0.12, 0.19);
  }

  playBiteSegment(sliced: boolean): void {
    // Crisp playful cartoon CHOMP / SLICE crunch!
    if (sliced) {
      this.playTone(420, 0.09, 'sawtooth', 0.09, 0, 220);
      this.playTone(540, 0.11, 'triangle', 0.15, 0.04, 780);
      this.playTone(720, 0.1, 'sine', 0.11, 0.08, 960);
    } else {
      this.playTone(380, 0.08, 'triangle', 0.15, 0, 600);
      this.playTone(620, 0.07, 'sine', 0.1, 0.035, 800);
    }
  }

  playTailBitten(): void {
    // Funny alarmed squeak-boing when a bigger snake nibbles OUR tail!
    this.playTone(360, 0.1, 'sine', 0.14, 0, 210);
    this.playTone(230, 0.11, 'triangle', 0.11, 0.06, 330);
  }

  playBump(): void {
    // Funny playful cartoon boing (gentle, never scary!)
    this.playTone(270, 0.14, 'sine', 0.16, 0, 165);
    this.playTone(185, 0.16, 'triangle', 0.12, 0.09, 310);
  }

  playBounce(): void {
    // Mushroom trampoline boing
    this.playTone(260, 0.16, 'sine', 0.15, 0, 580);
  }

  playPowerUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.15, 'sine', 0.13, i * 0.055);
    });
  }

  playPinataPop(): void {
    const notes = [587.33, 739.99, 880, 1174.66, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.14, i * 0.045);
    });
  }

  playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.16, i * 0.055);
      this.playTone(n * 0.5, 0.14, 'sine', 0.07, i * 0.055);
    });
  }

  playDash(): void {
    this.playTone(320, 0.12, 'sine', 0.1, 0, 680);
  }

  playEvent(): void {
    const notes = [659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.15, 'sine', 0.12, i * 0.06);
    });
  }

  playPew(weaponLevel = 1): void {
    // Soft cheerful bubble-star pew (gentle volume for auto-fire)
    const base = 540 + Math.min(4, weaponLevel) * 55;
    this.playTone(base, 0.055, 'sine', 0.045, 0, base * 1.45);
  }

  playEnemyPop(combo = 0): void {
    const boost = Math.min(combo, 8) * 32;
    this.playTone(460 + boost, 0.085, 'triangle', 0.12, 0, 740 + boost);
    this.playTone(720 + boost, 0.07, 'sine', 0.07, 0.03, 980 + boost);
  }

  playStarCollect(combo = 0): void {
    const boost = Math.min(combo, 6) * 45;
    this.playTone(680 + boost, 0.08, 'sine', 0.1, 0, 1020 + boost);
  }

  playBossHit(): void {
    this.playTone(220, 0.08, 'triangle', 0.09, 0, 320);
  }

  playBossAlert(): void {
    // Playful "ta-da!" entrance fanfare (never scary)
    const notes: Array<[number, number, number]> = [
      [392.0, 0, 0.14],
      [523.25, 0.12, 0.14],
      [659.25, 0.24, 0.18],
      [783.99, 0.38, 0.32],
    ];
    for (const [freq, delay, dur] of notes) {
      this.playTone(freq, dur, 'triangle', 0.14, delay);
    }
  }

  playNova(): void {
    // Sparkling rainbow shockwave sweep
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'sine', 0.13, i * 0.04, n * 1.2);
    });
  }

  playLaserWarn(): void {
    this.playTone(620, 0.09, 'sine', 0.08, 0, 860);
    this.playTone(620, 0.09, 'sine', 0.08, 0.16, 860);
  }

  playLaserBeam(): void {
    this.playTone(300, 0.42, 'triangle', 0.11, 0, 190);
    this.playTone(600, 0.38, 'sine', 0.07, 0.02, 420);
  }

  playGraze(): void {
    this.playTone(980, 0.055, 'sine', 0.06, 0, 1320);
  }

  playBossPhase2(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.14, i * 0.065);
    });
  }

  playHeartPickup(): void {
    this.playTone(587.33, 0.12, 'sine', 0.14, 0, 783.99);
    this.playTone(783.99, 0.18, 'triangle', 0.14, 0.08, 1046.5);
  }

  playStar(index: number): void {
    const notes = [587.33, 739.99, 987.77];
    const freq = notes[Math.max(0, Math.min(2, index))];
    this.playTone(freq, 0.25, 'triangle', 0.16, 0);
    this.playTone(freq * 1.5, 0.22, 'sine', 0.08, 0.04);
  }

  playVictory(): void {
    const melody: Array<[number, number, number]> = [
      [523.25, 0, 0.16],
      [659.25, 0.13, 0.16],
      [783.99, 0.26, 0.16],
      [1046.5, 0.4, 0.38],
      [783.99, 0.52, 0.25],
      [1046.5, 0.68, 0.5],
    ];
    for (const [freq, delay, dur] of melody) {
      this.playTone(freq, dur, 'triangle', 0.16, delay);
      this.playTone(freq * 0.5, dur, 'sine', 0.07, delay);
    }
  }

  playCoin(combo = 0): void {
    const step = Math.min(combo, 8);
    const scale = [587.33, 659.25, 739.99, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5];
    const freq = scale[step] ?? 880;
    this.playTone(freq, 0.11, 'sine', 0.13, 0, freq * 1.18);
    this.playTone(freq * 1.5, 0.09, 'triangle', 0.07, 0.035);
  }

  playGiantStar(): void {
    const notes = [659.25, 783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.15, i * 0.045);
    });
  }

  playBoostPad(): void {
    this.playTone(300, 0.22, 'sine', 0.14, 0, 920);
    this.playTone(460, 0.18, 'triangle', 0.09, 0.04, 1180);
  }

  playBumperBoing(): void {
    this.playTone(240, 0.12, 'sine', 0.14, 0, 390);
    this.playTone(390, 0.11, 'triangle', 0.08, 0.07, 290);
  }

  playTrampoline(): void {
    this.playTone(230, 0.22, 'sine', 0.17, 0, 680);
    this.playTone(420, 0.18, 'triangle', 0.11, 0.08, 920);
  }

  playBlockScatter(): void {
    this.playTone(380, 0.07, 'triangle', 0.13, 0, 240);
    this.playTone(520, 0.06, 'sine', 0.09, 0.04, 340);
  }

  playCheckpoint(): void {
    this.playTone(587.33, 0.14, 'triangle', 0.13, 0);
    this.playTone(880, 0.22, 'sine', 0.14, 0.09);
  }

  playCapsulePop(): void {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.15, i * 0.055);
      this.playTone(n * 0.5, 0.14, 'sine', 0.07, i * 0.055);
    });
  }

  playGemCoin(combo = 0): void {
    const boost = Math.min(combo, 6) * 40;
    this.playTone(880 + boost, 0.12, 'triangle', 0.14, 0, 1174 + boost);
    this.playTone(1318 + boost, 0.16, 'sine', 0.12, 0.045, 1760 + boost);
  }

  playHammerSlam(): void {
    // Deep cartoon toy mallet thud
    this.playTone(145, 0.18, 'triangle', 0.18, 0, 52);
    this.playTone(95, 0.2, 'sine', 0.15, 0.02, 42);
  }

  playFailSquish(): void {
    // Funny cartoon pancake boing-squish (never scary!)
    this.playTone(390, 0.16, 'sine', 0.16, 0, 120);
    this.playTone(220, 0.22, 'triangle', 0.14, 0.1, 85);
  }

  playFailPop(): void {
    // Playful balloon confetti pop
    this.playTone(520, 0.07, 'sine', 0.16, 0, 180);
    this.playTone(300, 0.14, 'triangle', 0.13, 0.05, 110);
  }

  playTileCrack(): void {
    this.playTone(320, 0.06, 'triangle', 0.11, 0, 190);
    this.playTone(260, 0.06, 'triangle', 0.09, 0.055, 150);
  }

  playPinKnock(index = 0): void {
    const pitch = 380 + (index % 5) * 55;
    this.playTone(pitch, 0.08, 'triangle', 0.12, 0, pitch * 0.65);
  }

  playKingPinStrike(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.16, i * 0.05);
      this.playTone(n * 0.5, 0.16, 'sine', 0.08, i * 0.05);
    });
  }

  playBlockMove(): void {
    this.playTone(360, 0.045, 'sine', 0.06, 0, 420);
  }

  playBlockRotate(): void {
    this.playTone(520, 0.07, 'triangle', 0.11, 0, 740);
  }

  playBlockPlace(): void {
    // Soft bouncy jelly plop
    this.playTone(280, 0.09, 'sine', 0.14, 0, 440);
    this.playTone(460, 0.065, 'triangle', 0.08, 0.035, 360);
  }

  playLineClear(linesCount = 1, combo = 1): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const baseOffset = Math.min(3, Math.max(0, combo - 1));
    const noteCount = Math.min(6, 3 + Math.max(1, linesCount));
    for (let i = 0; i < noteCount; i++) {
      const freq = scale[Math.min(scale.length - 1, baseOffset + i)];
      this.playTone(freq, 0.18, 'triangle', 0.15, i * 0.052);
      this.playTone(freq * 1.5, 0.12, 'sine', 0.06, i * 0.052 + 0.015);
    }
  }

  playFeverStart(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.16, i * 0.045);
      this.playTone(n * 0.5, 0.16, 'sine', 0.08, i * 0.045);
    });
  }

  playBombPop(): void {
    this.playTone(210, 0.14, 'triangle', 0.16, 0, 80);
    this.playTone(540, 0.12, 'sine', 0.12, 0.05, 920);
    this.playTone(880, 0.14, 'triangle', 0.11, 0.1, 1240);
  }

  playSnowSlow(): void {
    const notes = [1046.5, 880, 783.99, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'sine', 0.1, i * 0.06);
    });
  }

  playHintSparkle(): void {
    this.playTone(783.99, 0.11, 'sine', 0.11, 0, 1046.5);
    this.playTone(1046.5, 0.15, 'triangle', 0.1, 0.06, 1318.5);
  }

  playRescueMagic(): void {
    const notes = [440, 587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'sine', 0.13, i * 0.055, n * 1.08);
    });
  }

  playTimerTick(): void {
    this.playTone(720, 0.05, 'triangle', 0.09, 0, 580);
  }

  // ---- Tiny Turbo (short clips only, never a continuous engine drone) ----

  playCountdownBeep(isGo: boolean): void {
    if (isGo) {
      // Bright rising "GO!" chord
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.32, 'triangle', 0.13, i * 0.03, n * 1.12);
        this.playTone(n * 0.5, 0.26, 'sine', 0.06, i * 0.03);
      });
    } else {
      // Warm round beep
      this.playTone(440, 0.16, 'sine', 0.15, 0);
      this.playTone(880, 0.12, 'triangle', 0.05, 0.01);
    }
  }

  playEngineVroom(intensity = 1): void {
    const k = Math.max(0, Math.min(1, intensity));
    const dur = 0.18 + 0.14 * k;
    const base = 110 + 50 * k;
    this.playTone(base, dur, 'sawtooth', 0.05 + 0.03 * k, 0, base * (2.2 + k));
    this.playTone(base * 1.5, dur * 0.85, 'triangle', 0.07 + 0.03 * k, 0.02, base * (3 + k));
  }

  playDriftSpark(): void {
    this.playTone(1567.98, 0.06, 'sine', 0.045, 0, 2093);
    this.playTone(2093, 0.05, 'triangle', 0.03, 0.03, 2637);
  }

  playGooSplash(): void {
    this.playTone(340, 0.14, 'sine', 0.14, 0, 150);
    this.playTone(520, 0.1, 'sine', 0.08, 0.06, 260);
    this.playTone(260, 0.12, 'triangle', 0.06, 0.1, 420);
  }

  playRaceFinish(): void {
    const melody: Array<[number, number, number]> = [
      [392.0, 0, 0.14],
      [523.25, 0.11, 0.14],
      [659.25, 0.22, 0.14],
      [783.99, 0.33, 0.2],
      [659.25, 0.5, 0.12],
      [783.99, 0.6, 0.14],
      [1046.5, 0.72, 0.5],
    ];
    for (const [freq, delay, dur] of melody) {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
      this.playTone(freq * 0.5, dur, 'square', 0.03, delay);
      this.playTone(freq * 2, dur * 0.6, 'sine', 0.04, delay + 0.02);
    }
  }

  // ---- Math Play (playful xylophone, toy sounds, soft retry, egg & piñata) ----

  playCountNote(step: number): void {
    // Ascending C-major scale across 1..10 (C5 -> E6)
    const scale = [
      523.25, 587.33, 659.25, 698.46, 783.99,
      880.0, 987.77, 1046.5, 1174.66, 1318.51,
    ];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.round(step) - 1));
    const freq = scale[idx];
    this.playTone(freq, 0.16, 'sine', 0.16, 0);
    this.playTone(freq * 2, 0.08, 'triangle', 0.05, 0.01);
  }

  playGentleBoing(): void {
    // Friendly rubbery boing — used for playful resets
    this.playTone(310, 0.12, 'sine', 0.13, 0, 220);
    this.playTone(230, 0.14, 'triangle', 0.1, 0.08, 330);
  }

  /** Classic playful cartoon game-show "TET-TOT!" buzzer for wrong choices */
  playWrongTetot(): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const triggerHonk = (
      freq: number,
      endFreq: number,
      delay: number,
      duration: number,
      vol: number
    ) => {
      const start = ctx.currentTime + delay;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1050, start);
      filter.Q.setValueAtTime(2.4, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.setValueAtTime(vol * 0.9, start + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, start);
      if (endFreq !== freq) {
        osc1.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
      }

      const osc2 = ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(freq * 0.5, start);
      if (endFreq !== freq) {
        osc2.frequency.exponentialRampToValueAtTime(endFreq * 0.5, start + duration);
      }

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.45, start);

      osc1.connect(filter);
      osc2.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + duration + 0.02);
      osc2.stop(start + duration + 0.02);
    };

    // "TET!" (short nasal honk) -> "TOOT!" (lower comic droop)
    triggerHonk(311.13, 300, 0, 0.11, 0.13);
    triggerHonk(225, 192, 0.13, 0.27, 0.15);
  }

  /** Playful cartoon "wah-wah-waaah" when hearts reach 0 (friendly try-again cue) */
  playTryAgainJingle(): void {
    const notes: Array<[number, number, number, number?]> = [
      [349.23, 0, 0.16],
      [329.63, 0.17, 0.16],
      [311.13, 0.34, 0.16],
      [277.18, 0.51, 0.38, 238],
    ];
    for (const [freq, delay, dur, slideTo] of notes) {
      this.playTone(freq, dur, 'triangle', 0.14, delay, slideTo);
      this.playTone(freq * 0.5, dur, 'sawtooth', 0.045, delay, slideTo ? slideTo * 0.5 : undefined);
    }
  }

  /** Joyful pure-SFX celebration fanfare (replaces robotic TTS cheers) */
  playCheerFanfare(): void {
    const notes: Array<[number, number, number]> = [
      [523.25, 0, 0.12],
      [659.25, 0.07, 0.12],
      [783.99, 0.14, 0.14],
      [1046.5, 0.22, 0.28],
      [1318.51, 0.29, 0.32],
    ];
    for (const [freq, delay, dur] of notes) {
      this.playTone(freq, dur, 'triangle', 0.14, delay);
      this.playTone(freq * 2, dur * 0.55, 'sine', 0.045, delay + 0.015);
    }
  }

  playCorrectPop(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.14, i * 0.045, n * 1.04);
      this.playTone(n * 2, 0.08, 'sine', 0.045, i * 0.045 + 0.02);
    });
  }

  playTraceSparkle(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    const freq = 580 + clamped * 620;
    this.playTone(freq, 0.075, 'sine', 0.07, 0, freq * 1.12);
  }

  playEggCrack(tapIndex: number): void {
    const base = 360 + Math.min(3, Math.max(1, tapIndex)) * 110;
    this.playTone(base, 0.09, 'triangle', 0.15, 0, base * 1.35);
    this.playTone(base * 1.5, 0.07, 'sine', 0.08, 0.04, base * 1.8);
  }

  playPinataBurst(): void {
    const notes: Array<[number, number, number]> = [
      [523.25, 0, 0.15],
      [659.25, 0.06, 0.16],
      [783.99, 0.12, 0.18],
      [1046.5, 0.18, 0.25],
      [1318.51, 0.26, 0.34],
      [1567.98, 0.34, 0.42],
    ];
    for (const [freq, delay, dur] of notes) {
      this.playTone(freq, dur, 'triangle', 0.14, delay);
      this.playTone(freq * 1.5, dur * 0.6, 'sine', 0.045, delay + 0.02);
    }
  }

  playFishSplash(): void {
    this.playTone(420, 0.1, 'sine', 0.13, 0, 740);
    this.playTone(760, 0.08, 'triangle', 0.08, 0.06, 520);
    this.playTone(580, 0.12, 'sine', 0.1, 0.12, 920);
  }

  playTrainToot(): void {
    this.playTone(440, 0.14, 'triangle', 0.12, 0);
    this.playTone(554.37, 0.14, 'triangle', 0.1, 0);
    this.playTone(440, 0.22, 'triangle', 0.12, 0.18);
    this.playTone(554.37, 0.22, 'triangle', 0.1, 0.18);
  }

  playStickerBoop(variant = 0): void {
    const bases = [523.25, 659.25, 783.99, 880, 587.33];
    const f = bases[Math.abs(variant) % bases.length];
    this.playTone(f, 0.1, 'sine', 0.13, 0, f * 1.28);
    this.playTone(f * 1.5, 0.09, 'triangle', 0.07, 0.055, f * 1.65);
  }

  // ---- Maze Tales (storybook chimes, footsteps, portals, keys, switches, fireflies) ----

  playFootstep(surface: 'normal' | 'ice' | 'syrup' | 'water' = 'normal'): void {
    if (surface === 'ice') {
      this.playTone(980, 0.08, 'sine', 0.055, 0, 1420);
      this.playTone(1320, 0.06, 'triangle', 0.035, 0.02, 1680);
      return;
    }
    if (surface === 'syrup') {
      this.playTone(250, 0.09, 'sine', 0.09, 0, 150);
      this.playTone(190, 0.07, 'triangle', 0.05, 0.04, 290);
      return;
    }
    if (surface === 'water') {
      this.playTone(460, 0.08, 'sine', 0.07, 0, 720);
      return;
    }
    // Soft padded tap
    this.playTone(320, 0.04, 'sine', 0.045, 0, 260);
  }

  playPortalWhoosh(): void {
    const notes = [392, 523.25, 659.25, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.14, 'sine', 0.1, i * 0.035, n * 1.18);
    });
  }

  playKeyPickup(): void {
    const notes = [783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.13, i * 0.045);
      this.playTone(n * 1.5, 0.1, 'sine', 0.05, i * 0.045 + 0.015);
    });
  }

  playGateUnlock(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.14, i * 0.055);
      this.playTone(n * 0.5, 0.14, 'sine', 0.06, i * 0.055);
    });
  }

  playSwitchPress(): void {
    this.playTone(420, 0.08, 'triangle', 0.14, 0, 620);
    this.playTone(660, 0.14, 'sine', 0.12, 0.06, 880);
  }

  playFireflyChime(): void {
    this.playTone(1046.5, 0.16, 'sine', 0.1, 0, 1318.5);
    this.playTone(1567.98, 0.2, 'sine', 0.08, 0.05, 1760);
  }

  playStoryBeat(mood: 'curious' | 'surprise' | 'happy' | 'cliffhanger'): void {
    if (mood === 'surprise') {
      this.playTone(440, 0.08, 'triangle', 0.12, 0, 680);
      this.playTone(680, 0.12, 'sine', 0.12, 0.07, 940);
      return;
    }
    if (mood === 'curious') {
      this.playTone(523.25, 0.12, 'sine', 0.1, 0);
      this.playTone(587.33, 0.12, 'sine', 0.1, 0.11);
      this.playTone(659.25, 0.16, 'triangle', 0.1, 0.22);
      return;
    }
    if (mood === 'cliffhanger') {
      this.playTone(587.33, 0.14, 'triangle', 0.1, 0);
      this.playTone(659.25, 0.14, 'triangle', 0.1, 0.12);
      this.playTone(783.99, 0.22, 'sine', 0.11, 0.24, 880);
      return;
    }
    // happy
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.12, i * 0.055);
    });
  }

  playStickerPop(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.15, 'triangle', 0.13, i * 0.045, n * 1.06);
    });
  }

  playChaserAlert(): void {
    // Cheeky playful "!" chirp when a critter spots the hero
    this.playTone(540, 0.07, 'triangle', 0.11, 0, 820);
    this.playTone(860, 0.09, 'sine', 0.09, 0.055, 980);
  }

  playRainbowPower(): void {
    // Sparkling Pac-Man Rainbow Super Star fanfare!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', 0.14, i * 0.042, n * 1.05);
      this.playTone(n * 1.5, 0.14, 'sine', 0.055, i * 0.042 + 0.015);
    });
  }

  playChaserPop(): void {
    // Joyful cartoon bubble-POP when catching a scared blue critter!
    this.playTone(320, 0.08, 'sine', 0.16, 0, 880);
    this.playTone(783.99, 0.14, 'triangle', 0.14, 0.05, 1174.66);
    this.playTone(1318.5, 0.18, 'sine', 0.1, 0.11);
  }

  playCaughtPoof(): void {
    // Silly cartoon slide-whistle boing back to Start (playful, never scary!)
    this.playTone(560, 0.16, 'sine', 0.14, 0, 240);
    this.playTone(320, 0.18, 'triangle', 0.12, 0.1, 180);
    this.playTone(260, 0.14, 'sine', 0.1, 0.22, 420);
  }

  // ---- Pixel Pals Procedural SFX ----

  playPaintNote(step: number): void {
    // Ascending C-major pentatonic xylophone notes so long drags sing!
    const scale = [
      392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
    ];
    const idx = Math.abs(step) % scale.length;
    const freq = scale[idx];
    this.playTone(freq, 0.11, 'triangle', 0.12, 0, freq * 1.03);
    this.playTone(freq * 2, 0.07, 'sine', 0.045, 0.01);
  }

  playWrongBoop(): void {
    // Gentle soft woodblock boop — never scary or jarring
    this.playTone(240, 0.1, 'sine', 0.12, 0, 185);
    this.playTone(195, 0.09, 'triangle', 0.08, 0.045, 165);
  }

  playColorClear(): void {
    // Cheerful swatch pop + bell triad!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.13, i * 0.045);
      this.playTone(n * 2, 0.1, 'sine', 0.04, i * 0.045 + 0.01);
    });
  }

  playSparkle(): void {
    // Magical bling shimmer for hidden Sparkle Hunt cells
    const notes = [880, 1174.66, 1567.98, 2093.0];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'sine', 0.12, i * 0.04, n * 1.04);
    });
  }

  playPowerUpGet(): void {
    // Bouncy rising chime when combo meter awards a power-up
    const notes = [440, 587.33, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.15, 'triangle', 0.14, i * 0.05, n * 1.06);
    });
  }

  playPowerUpUse(kind: 'bucket' | 'row' | 'bomb' | 'rainbow'): void {
    if (kind === 'bucket') {
      // Splashy liquid fill arpeggio
      this.playTone(340, 0.12, 'sine', 0.14, 0, 680);
      this.playTone(520, 0.14, 'triangle', 0.13, 0.06, 920);
      this.playTone(760, 0.16, 'sine', 0.11, 0.12, 1120);
    } else if (kind === 'row') {
      // Fast paint roller zip across the row
      this.playTone(380, 0.18, 'triangle', 0.13, 0, 960);
      this.playTone(560, 0.14, 'sine', 0.09, 0.05, 1180);
    } else if (kind === 'bomb') {
      // Fun cartoon confetti pop!
      this.playTone(220, 0.12, 'triangle', 0.18, 0, 95);
      this.playTone(540, 0.12, 'sine', 0.14, 0.04, 1040);
      this.playTone(880, 0.16, 'triangle', 0.1, 0.09, 1320);
    } else {
      // Rainbow burst glissando
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.51];
      notes.forEach((n, i) => {
        this.playTone(n, 0.18, 'triangle', 0.13, i * 0.036);
      });
    }
  }

  playRevealWhoosh(): void {
    // Shimmering reveal sweep (Mystery 50%, Layer Stage 2, finished art reveal)
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'sine', 0.11, i * 0.045, n * 1.06);
    });
  }

  playStarDing(index: number): void {
    // Ascending "ding-ding-DING!" for 1st, 2nd, 3rd star drop
    const freqs = [659.25, 783.99, 1046.5];
    const f = freqs[Math.max(0, Math.min(2, index))];
    this.playTone(f, 0.24, 'triangle', 0.16, 0, f * 1.02);
    this.playTone(f * 2, 0.22, 'sine', 0.08, 0.02);
    if (index === 2) {
      this.playTone(1318.51, 0.3, 'sine', 0.11, 0.09);
      this.playTone(1567.98, 0.34, 'triangle', 0.11, 0.15);
    }
  }

  playPictureJingle(worldId = 1): void {
    // Playful short victory jingle tuned per world
    const motifs: Record<number, number[]> = {
      1: [523.25, 659.25, 783.99, 1046.5],
      2: [349.23, 440.0, 523.25, 698.46],
      3: [392.0, 493.88, 587.33, 783.99],
      4: [587.33, 739.99, 880.0, 1174.66],
      5: [440.0, 554.37, 659.25, 880.0],
      6: [440.0, 523.25, 659.25, 880.0, 1046.5],
    };
    const notes = motifs[worldId] ?? motifs[1];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.14, i * 0.09);
      this.playTone(n * 0.5, 0.2, 'sine', 0.06, i * 0.09);
    });
  }

  // ---- Magic Trace Procedural SFX (100% Pure Web Audio, zero TTS) ----

  playTraceNote(step: number): void {
    // Ascending warm C-major pentatonic marimba/xylophone notes while dragging along a path
    const scale = [
      392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
    ];
    const idx = Math.abs(step) % scale.length;
    const freq = scale[idx];
    this.playTone(freq, 0.12, 'triangle', 0.11, 0, freq * 1.025);
    this.playTone(freq * 2, 0.07, 'sine', 0.04, 0.01);
  }

  playTraceStrokeDone(strokeIndex = 0): void {
    // Sparkling dual-note bell chime on stroke or dot completion
    const base = 587.33 + Math.min(strokeIndex, 5) * 65;
    this.playTone(base, 0.14, 'triangle', 0.13, 0);
    this.playTone(base * 1.25, 0.18, 'sine', 0.12, 0.055, base * 1.3);
    this.playTone(base * 2, 0.1, 'sine', 0.05, 0.07);
  }

  playMagicScrub(step: number): void {
    // Gentle sparkling harp shimmer during Magic Paint Reveal scrubbing
    const scale = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    const freq = scale[Math.abs(step) % scale.length];
    this.playTone(freq, 0.15, 'sine', 0.085, 0, freq * 1.04);
    this.playTone(freq * 1.5, 0.1, 'triangle', 0.04, 0.018);
  }

  playTraceCelebrate(): void {
    // Bright cheerful arpeggio + sparkle chord when artwork comes alive!
    const melody: Array<[number, number, number]> = [
      [523.25, 0, 0.13],
      [659.25, 0.08, 0.13],
      [783.99, 0.16, 0.14],
      [1046.5, 0.25, 0.24],
      [880.0, 0.38, 0.12],
      [1046.5, 0.47, 0.14],
      [1318.51, 0.56, 0.42],
    ];
    for (const [freq, delay, dur] of melody) {
      this.playTone(freq, dur, 'triangle', 0.14, delay);
      this.playTone(freq * 0.5, dur * 0.85, 'sine', 0.06, delay);
      this.playTone(freq * 2, dur * 0.5, 'sine', 0.04, delay + 0.02);
    }
  }

  playBalloonPop(index = 0): void {
    // Playful pitch-varied pop when tapping celebration balloons/stars
    const pitch = 420 + (Math.abs(index) % 6) * 85;
    this.playTone(pitch, 0.06, 'sine', 0.15, 0, pitch * 2.1);
    this.playTone(pitch * 1.5, 0.1, 'triangle', 0.09, 0.03, pitch * 1.85);
  }

  playChestKnock(tapIndex: number): void {
    // Taps 1 & 2: bouncy wooden anticipation knock; Tap 3: grand Surprise Chest pop!
    if (tapIndex < 2) {
      const f = tapIndex === 0 ? 320 : 420;
      this.playTone(f, 0.1, 'triangle', 0.16, 0, f * 1.35);
      this.playTone(f * 0.6, 0.08, 'sine', 0.12, 0.02, f * 0.45);
    } else {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, i) => {
        this.playTone(n, 0.26, 'triangle', 0.15, i * 0.055);
        this.playTone(n * 2, 0.16, 'sine', 0.05, i * 0.055 + 0.015);
      });
    }
  }

  playMagicStickerBoop(variant = 0): void {
    // 6 playful procedural sound motifs for Living Stickers
    const kind = Math.abs(variant) % 6;
    if (kind === 0) {
      // Bouncy boing
      this.playTone(280, 0.16, 'sine', 0.14, 0, 620);
      this.playTone(540, 0.12, 'triangle', 0.09, 0.09, 760);
    } else if (kind === 1) {
      // Happy bird chirp
      this.playTone(920, 0.08, 'sine', 0.12, 0, 1420);
      this.playTone(1040, 0.1, 'sine', 0.12, 0.1, 1580);
    } else if (kind === 2) {
      // Magic sparkle chime
      this.playTone(784, 0.14, 'triangle', 0.12, 0);
      this.playTone(1046.5, 0.16, 'sine', 0.11, 0.06);
      this.playTone(1568, 0.2, 'sine', 0.08, 0.12);
    } else if (kind === 3) {
      // Bubbly water bloop
      this.playTone(340, 0.1, 'sine', 0.13, 0, 740);
      this.playTone(480, 0.11, 'sine', 0.12, 0.08, 920);
    } else if (kind === 4) {
      // Cute rocket zoom
      this.playTone(240, 0.24, 'triangle', 0.13, 0, 880);
      this.playTone(480, 0.18, 'sine', 0.07, 0.06, 1240);
    } else {
      // Cheerful toy toot-toot
      this.playTone(523.25, 0.1, 'triangle', 0.13, 0, 587.33);
      this.playTone(659.25, 0.16, 'triangle', 0.14, 0.11, 783.99);
    }
  }

  // ---- Logic Land Procedural Instruments, Puzzle & Achievement SFX ----

  playInstrumentNote(
    instrument: 'piano' | 'xylophone' | 'drum' | 'guitar' | 'trumpet' | 'bell',
    freq: number,
    delay = 0,
    duration = 0.36
  ): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;

    if (instrument === 'drum') {
      // Warm resonant toy drum + snappy stick transient
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(85, freq), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(46, freq * 0.42), start + 0.18);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.18, duration * 0.65));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + Math.max(0.2, duration * 0.7));

      // Crisp skin slap
      this.playTone(freq * 2.1, 0.045, 'triangle', 0.09, delay, freq * 0.8);
      return;
    }

    if (instrument === 'xylophone') {
      // Bright woody bar tone + ringing 3rd harmonic overtone
      this.playTone(freq, Math.min(0.28, duration), 'sine', 0.18, delay);
      this.playTone(freq * 3, 0.075, 'triangle', 0.055, delay);
      return;
    }

    if (instrument === 'bell') {
      // Shimmering metallic chimes with glassy harmonics
      this.playTone(freq, Math.max(0.45, duration * 1.4), 'sine', 0.15, delay);
      this.playTone(freq * 2.0, Math.max(0.32, duration), 'sine', 0.07, delay + 0.005);
      this.playTone(freq * 3.01, 0.22, 'triangle', 0.035, delay + 0.01);
      return;
    }

    if (instrument === 'guitar') {
      // Warm plucked string via lowpass-filtered sawtooth sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(480, start + duration);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
      return;
    }

    if (instrument === 'trumpet') {
      // Cheerful brassy toy horn with bright formant swell
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(700, start);
      filter.frequency.linearRampToValueAtTime(2100, start + 0.08);
      filter.frequency.exponentialRampToValueAtTime(1100, start + duration);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.045);
      gain.gain.setValueAtTime(0.11, start + duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
      return;
    }

    // Default: warm toy piano
    this.playTone(freq, duration, 'triangle', 0.16, delay);
    this.playTone(freq * 2, duration * 0.55, 'sine', 0.055, delay);
    this.playTone(freq * 0.5, duration * 0.7, 'sine', 0.045, delay);
  }

  playAchievementUnlock(): void {
    // Gleaming trophy milestone fanfare (sparkling golden chord cascade!)
    const notes: Array<[number, number, number]> = [
      [523.25, 0, 0.14],
      [659.25, 0.065, 0.14],
      [783.99, 0.13, 0.16],
      [1046.5, 0.2, 0.34],
      [1318.51, 0.26, 0.36],
      [1567.98, 0.32, 0.44],
    ];
    for (const [freq, delay, dur] of notes) {
      this.playTone(freq, dur, 'triangle', 0.14, delay);
      this.playTone(freq * 2, dur * 0.55, 'sine', 0.045, delay + 0.015);
    }
  }

  playMixSplash(): void {
    // Bubbly color-mixing cauldron swirl & splash
    this.playTone(320, 0.1, 'sine', 0.13, 0, 560);
    this.playTone(460, 0.11, 'sine', 0.13, 0.06, 780);
    this.playTone(640, 0.14, 'triangle', 0.14, 0.12, 1046.5);
    this.playTone(1046.5, 0.2, 'sine', 0.1, 0.18);
  }

  playSlotSnap(): void {
    // Satisfying crisp wooden puzzle-piece snap
    this.playTone(540, 0.075, 'triangle', 0.14, 0, 820);
    this.playTone(880, 0.08, 'sine', 0.09, 0.03, 1046.5);
  }

  playToyBoop(variant = 0): void {
    const idx = Math.abs(variant) % 8;
    if (idx === 0) {
      this.playInstrumentNote('piano', 523.25, 0, 0.22);
      this.playInstrumentNote('piano', 659.25, 0.09, 0.22);
      this.playInstrumentNote('piano', 783.99, 0.18, 0.3);
    } else if (idx === 1) {
      this.playInstrumentNote('xylophone', 587.33, 0, 0.16);
      this.playInstrumentNote('xylophone', 783.99, 0.07, 0.16);
      this.playInstrumentNote('xylophone', 1046.5, 0.14, 0.24);
    } else if (idx === 2) {
      this.playInstrumentNote('drum', 165, 0, 0.2);
      this.playInstrumentNote('drum', 210, 0.11, 0.22);
    } else if (idx === 3) {
      this.playInstrumentNote('bell', 880, 0, 0.45);
      this.playInstrumentNote('bell', 1318.51, 0.08, 0.45);
    } else if (idx === 4) {
      this.playInstrumentNote('trumpet', 523.25, 0, 0.16);
      this.playInstrumentNote('trumpet', 659.25, 0.14, 0.24);
    } else if (idx === 5) {
      this.playInstrumentNote('guitar', 392.0, 0, 0.26);
      this.playInstrumentNote('guitar', 493.88, 0.08, 0.26);
      this.playInstrumentNote('guitar', 587.33, 0.16, 0.3);
    } else if (idx === 6) {
      this.playMixSplash();
    } else {
      this.playMagicStickerBoop(variant);
    }
  }

  // ---- Pet Pals Cozy Tactile SFX & Synthesized Pet Voices ----

  playPetVoice(
    petId: 'mochi' | 'bobo' | 'lulu' | 'pipi' | 'koko' | 'dodo',
    mood: 'happy' | 'giggle' | 'sneeze' | 'sleepy' | 'yum' = 'happy'
  ): void {
    if (mood === 'sneeze') {
      // Cute tiny cartoon "ah... choo!"
      this.playTone(460, 0.08, 'sine', 0.1, 0, 620);
      this.playTone(920, 0.11, 'triangle', 0.14, 0.12, 340);
      return;
    }
    if (mood === 'sleepy') {
      // Warm gentle downward sigh/purr
      this.playTone(390, 0.24, 'sine', 0.08, 0, 270);
      this.playTone(310, 0.28, 'triangle', 0.055, 0.12, 230);
      return;
    }
    if (mood === 'yum') {
      this.playTone(420, 0.08, 'triangle', 0.11, 0, 580);
      this.playTone(580, 0.12, 'sine', 0.12, 0.09, 760);
      return;
    }

    const lift = mood === 'giggle' ? 1.12 : 1.0;
    if (petId === 'mochi') {
      // Soft melodic cat "mew~"
      this.playTone(580 * lift, 0.11, 'triangle', 0.13, 0, 790 * lift);
      this.playTone(790 * lift, 0.18, 'sine', 0.11, 0.09, 540 * lift);
    } else if (petId === 'bobo') {
      // Playful puppy double "woof-yip!"
      this.playTone(310 * lift, 0.085, 'triangle', 0.14, 0, 440 * lift);
      this.playTone(350 * lift, 0.1, 'triangle', 0.13, 0.11, 520 * lift);
    } else if (petId === 'lulu') {
      // Sweet bunny high chirp-squeak
      this.playTone(740 * lift, 0.075, 'sine', 0.11, 0, 1020 * lift);
      this.playTone(880 * lift, 0.09, 'sine', 0.1, 0.08, 1140 * lift);
    } else if (petId === 'pipi') {
      // Tiny rapid hamster "squeak-squeak!"
      this.playTone(960 * lift, 0.055, 'sine', 0.1, 0, 1260 * lift);
      this.playTone(1040 * lift, 0.06, 'sine', 0.1, 0.07, 1340 * lift);
      this.playTone(1120 * lift, 0.07, 'sine', 0.09, 0.14, 1420 * lift);
    } else if (petId === 'koko') {
      // Cozy round panda "mhm-boo!"
      this.playTone(280 * lift, 0.12, 'sine', 0.13, 0, 380 * lift);
      this.playTone(360 * lift, 0.16, 'triangle', 0.11, 0.1, 460 * lift);
    } else {
      // Cheerful duckling "quack-quack!"
      this.playTone(520 * lift, 0.075, 'sawtooth', 0.075, 0, 680 * lift);
      this.playTone(560 * lift, 0.09, 'sawtooth', 0.075, 0.1, 720 * lift);
    }
  }

  playBubblePop(): void {
    const jitter = 0.92 + Math.random() * 0.24;
    this.playTone(540 * jitter, 0.065, 'sine', 0.13, 0, 1180 * jitter);
    this.playTone(980 * jitter, 0.05, 'triangle', 0.07, 0.02, 1420 * jitter);
  }

  playWaterSplash(): void {
    const ctx = this.getContext();
    if (!ctx || !this.canPlaySfx()) return;
    const now = ctx.currentTime;
    const dur = 0.14;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    const dropPitch = 780 + Math.random() * 340;
    this.playTone(dropPitch, 0.06, 'sine', 0.07, 0.02, dropPitch * 1.45);
  }

  playSoapSquish(): void {
    const jitter = 0.9 + Math.random() * 0.22;
    this.playTone(340 * jitter, 0.075, 'sine', 0.1, 0, 620 * jitter);
    this.playTone(580 * jitter, 0.065, 'triangle', 0.07, 0.04, 420 * jitter);
  }

  playCrunchyMunch(): void {
    this.playTone(250, 0.055, 'triangle', 0.13, 0, 390);
    this.playTone(360, 0.06, 'triangle', 0.12, 0.085, 510);
    this.playTone(480, 0.07, 'sine', 0.09, 0.16, 620);
  }

  playBrushScrub(): void {
    const jitter = 0.92 + Math.random() * 0.18;
    this.playTone(620 * jitter, 0.06, 'triangle', 0.085, 0, 880 * jitter);
    this.playTone(1040 * jitter, 0.055, 'sine', 0.06, 0.03, 1320 * jitter);
  }

  playHairdryerPuff(): void {
    const ctx = this.getContext();
    if (!ctx || !this.canPlaySfx()) return;
    const now = ctx.currentTime;
    const dur = 0.2;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.playTone(660, 0.1, 'sine', 0.065, 0.05, 980);
  }

  playCameraShutter(): void {
    // Crisp Polaroid mechanical click + warm chime
    this.playTone(960, 0.035, 'square', 0.08, 0, 420);
    this.playTone(640, 0.04, 'triangle', 0.1, 0.045, 320);
    this.playTone(1046.5, 0.16, 'sine', 0.11, 0.09, 1318.5);
  }

  playHeartbeat(): void {
    // Cozy rhythmic lub-dub heartbeat
    this.playTone(135, 0.09, 'sine', 0.16, 0, 95);
    this.playTone(165, 0.11, 'sine', 0.14, 0.14, 105);
    this.playTone(523.25, 0.12, 'triangle', 0.06, 0.24, 659.25);
  }

  // ---- Tank Royale Procedural Artillery SFX ----

  playCannonFire(style: 'shell' | 'rocket' | 'laser' | 'frost' | 'bouncy' | 'mega' = 'shell'): void {
    const ctx = this.getContext();
    if (!ctx || !this.canPlaySfx()) return;
    if (style === 'laser') {
      this.playLaserZap();
      return;
    }
    if (style === 'frost') {
      this.playTone(880, 0.12, 'triangle', 0.13, 0, 1480);
      this.playTone(540, 0.14, 'sine', 0.11, 0.02, 260);
      return;
    }
    if (style === 'bouncy') {
      this.playTone(260, 0.14, 'sine', 0.16, 0, 560);
      this.playTone(420, 0.1, 'triangle', 0.1, 0.05, 760);
      return;
    }
    if (style === 'rocket') {
      this.playTone(320, 0.18, 'sawtooth', 0.1, 0, 680);
      this.playTone(180, 0.16, 'triangle', 0.12, 0, 90);
      return;
    }
    const heavy = style === 'mega';
    const dur = heavy ? 0.28 : 0.18;
    this.playTone(heavy ? 120 : 185, dur, 'triangle', heavy ? 0.24 : 0.19, 0, 46);
    this.playTone(heavy ? 220 : 320, dur * 0.65, 'square', 0.09, 0, 75);
    // Punchy filtered noise burst
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * (heavy ? 0.18 : 0.1));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(heavy ? 650 : 1100, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.18 : 0.1));
    src.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  playExplosion(scale = 1): void {
    const ctx = this.getContext();
    if (!ctx || !this.canPlaySfx()) return;
    const s = Math.max(0.5, Math.min(2.2, scale));
    const now = ctx.currentTime;
    const dur = 0.22 + s * 0.14;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(950 / Math.sqrt(s), now);
    filt.frequency.exponentialRampToValueAtTime(110, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.28, 0.16 * s), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    this.playTone(130 / Math.sqrt(s), dur * 0.85, 'sine', Math.min(0.24, 0.16 * s), 0, 38);
  }

  playTankHit(isDirect: boolean): void {
    if (isDirect) {
      this.playTone(587.33, 0.08, 'triangle', 0.16, 0, 880);
      this.playTone(880, 0.12, 'sine', 0.15, 0.055, 1174.66);
    } else {
      this.playTone(440, 0.08, 'triangle', 0.12, 0, 587.33);
    }
  }

  playLaserZap(): void {
    this.playTone(1520, 0.22, 'sawtooth', 0.11, 0, 240);
    this.playTone(980, 0.18, 'sine', 0.13, 0.02, 420);
  }

  playFrostShatter(): void {
    this.playTone(1320, 0.09, 'triangle', 0.12, 0, 1980);
    this.playTone(1680, 0.11, 'sine', 0.1, 0.04, 1180);
    this.playTone(2100, 0.12, 'sine', 0.08, 0.08, 1520);
  }

  playBounceBoing(): void {
    this.playTone(220, 0.14, 'sine', 0.14, 0, 520);
  }

  playCrateLand(): void {
    this.playTone(523.25, 0.08, 'triangle', 0.12, 0, 659.25);
    this.playTone(783.99, 0.13, 'sine', 0.13, 0.06, 1046.5);
  }

  playShieldUp(): void {
    this.playTone(392, 0.12, 'sine', 0.13, 0, 587.33);
    this.playTone(587.33, 0.18, 'triangle', 0.12, 0.08, 783.99);
  }

  playComboChime(streak: number): void {
    const base = 523.25 * Math.pow(1.12, Math.min(6, Math.max(0, streak - 1)));
    this.playTone(base, 0.09, 'triangle', 0.13, 0);
    this.playTone(base * 1.25, 0.12, 'sine', 0.13, 0.06);
  }

  private syncMusicLoop(): void {
    if (this.canPlayMusic()) {
      if (this.musicTimer === null && typeof window !== 'undefined') {
        this.musicTimer = window.setInterval(() => this.tickMusicNote(), 520);
      }
    } else {
      this.stopMusicLoop();
    }
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tickMusicNote(): void {
    if (!this.canPlayMusic()) {
      this.stopMusicLoop();
      return;
    }
    const ctx = this.getContext();
    if (!ctx) return;

    const freq = LULLABY_NOTES[this.musicStep % LULLABY_NOTES.length];
    this.musicStep++;
    if (freq <= 0) return;

    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.032, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.44);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.46);
  }
}

export const audioManager = new AudioManager();
