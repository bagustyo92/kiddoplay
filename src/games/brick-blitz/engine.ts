import type {
  BrickBlitzMode,
  BrickBlitzRunCheckpoint,
  BrickBlitzSettings,
} from '../../core/types';
import {
  computeOverchargeTier,
  createEconomyBag,
  type EconomyBag,
} from './economy';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BALL_BASE_RADIUS,
  BRICK_ARMOR,
  BRICK_CORE_SHIELD,
  BRICK_EMPTY,
  BRICK_GLASS,
  BRICK_KEY_BOMB,
  BRICK_LOCKED_STEEL,
  BRICK_NORMAL,
  BRICK_REGEN,
  BRICK_STEEL,
  BRICK_SWITCH,
  BRICK_TNT,
  CELL_H,
  CELL_W,
  CODE_TO_ORB_KIND,
  DANGER_LINE_Y,
  GRID_CELL_COUNT,
  GRID_COLS,
  GRID_OFFSET_X,
  GRID_OFFSET_Y,
  GRID_ROWS,
  isDebuffOrb,
  LEVELS_PER_SEGMENT,
  MAX_BALLS,
  MAX_BOSS_SHOTS,
  MAX_LASERS,
  MAX_ORBS,
  MAX_PARTICLES,
  MAX_POPUPS,
  MAX_SHOCKWAVES,
  ORB_KIND_TO_CODE,
  PADDLE_BASE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_Y,
  TOTAL_SEGMENTS,
  TRAIL_HISTORY,
  type BallPool,
  type BlitzEngineEvent,
  type BlitzGameOverSummary,
  type BlitzLevelClearSummary,
  type BlitzPhase,
  type BlitzRuntimeSnapshot,
  type BossRuntimeState,
  type BossShotPool,
  type BumperRuntimeState,
  type LaserPool,
  type LevelBlueprint,
  type OrbKind,
  type OrbPool,
  type ParticlePool,
  type PopupPool,
  type ShockwavePool,
  type ShutterRuntimeState,
} from './types';

export interface BrickBlitzEngineOptions {
  mode: BrickBlitzMode;
  level: LevelBlueprint;
  settings: BrickBlitzSettings;
  hearts?: number;
  score?: number;
  streak?: number;
  launchBalls?: number;
  bricksBrokenInRun?: number;
  peakBallsInRun?: number;
  levelsClearedInRun?: number;
  seed?: number;
}

export interface LoadLevelOptions {
  launchBalls?: number;
  resetRun?: boolean;
  hearts?: number;
  score?: number;
  streak?: number;
}

const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.033;
const STEP_EPSILON = 0.0007;

const WALL_LEFT = GRID_OFFSET_X; // 12
const WALL_RIGHT = ARENA_WIDTH - GRID_OFFSET_X; // 348
const WALL_TOP = 12;

const AIM_MIN_ANGLE = -Math.PI + 0.22;
const AIM_MAX_ANGLE = -0.22;
const DEFAULT_AIM_ANGLE = -Math.PI / 2 + 0.05;

const INV_SQRT2 = Math.SQRT1_2;
const REGEN_DELAY_SEC = 6.0;
const BOSS_SHIELD_RADIUS = 9.5;
const ORB_HIT_RADIUS = 10;
const MAX_OVERFLOW_ENERGY = 600;
const FEVER_TRIGGER_BRICKS = 35;

// Packed 0xRRGGBBAA colors for zero-allocation particle & shockwave pools
const COLOR_WHITE = 0xffffffff;
const COLOR_GOLD = 0xf5c518ff;
const COLOR_SOLAR = 0xff9f1cff;
const COLOR_NOVA = 0xfff1c1ff;
const COLOR_CYAN = 0x4cc9f0ff;
const COLOR_FIRE = 0xff5a36ff;
const COLOR_GLASS = 0xb8f2e6ff;
const COLOR_STEEL = 0x94a3b8ff;
const COLOR_CRIMSON = 0xe63946ff;
const COLOR_EMERALD = 0x2ec4b6ff;

function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

function isDestructibleKind(kind: number): boolean {
  return kind !== BRICK_EMPTY && kind !== BRICK_STEEL && kind !== BRICK_LOCKED_STEEL;
}

function brickBaseScore(kind: number): number {
  switch (kind) {
    case BRICK_NORMAL:
      return 10;
    case BRICK_GLASS:
      return 12;
    case BRICK_ARMOR:
      return 25;
    case BRICK_REGEN:
      return 30;
    case BRICK_KEY_BOMB:
    case BRICK_TNT:
    case BRICK_SWITCH:
      return 40;
    case BRICK_CORE_SHIELD:
      return 35;
    case BRICK_STEEL:
    case BRICK_LOCKED_STEEL:
      return 50;
    default:
      return 10;
  }
}

function brickParticleColor(kind: number): number {
  switch (kind) {
    case BRICK_KEY_BOMB:
      return COLOR_GOLD;
    case BRICK_TNT:
      return COLOR_FIRE;
    case BRICK_GLASS:
      return COLOR_GLASS;
    case BRICK_SWITCH:
      return COLOR_CYAN;
    case BRICK_REGEN:
      return COLOR_EMERALD;
    case BRICK_STEEL:
    case BRICK_LOCKED_STEEL:
      return COLOR_STEEL;
    case BRICK_CORE_SHIELD:
      return COLOR_SOLAR;
    default:
      return COLOR_WHITE;
  }
}

export class BrickBlitzEngine {
  private mode: BrickBlitzMode;
  private level: LevelBlueprint;
  private settings: BrickBlitzSettings;
  private phase: BlitzPhase = 'aiming';

  // Seeded PRNG state (mulberry32)
  private rngState: number;
  private readonly rngFn: () => number;
  private economyBag: EconomyBag;

  // Run & level progression state
  private hearts: number;
  private maxHearts: number;
  private heartsLostOnLevel = 0;
  private score: number;
  private levelScore = 0;
  private streak: number;
  private elapsedSec = 0;
  private animTime = 0;
  private bricksInitial = 0;
  private bricksRemaining = 0;
  private bricksBrokenInLevel = 0;
  private bricksBrokenInRun: number;
  private peakBallsInLevel = 1;
  private peakBallsInRun: number;
  private levelsClearedInRun: number;
  private nextLaunchBalls = 1;

  // Economy, combo & QoL tracking
  private bricksBrokenSinceDrop = 0;
  private comboCount = 0;
  private comboDecayTimer = 0;
  private feverProgress = 0;
  private feverSec = 0;
  private timeSinceLastBrickHit = 0;
  private fastForward = false;
  private timeAccumulator = 0;
  private descendWarnCooldown = 0;

  // Overcharge state
  private overflowEnergy = 0;
  private overchargeTier: 0 | 1 | 2 | 3 = 0;
  private overchargeProgress = 0;
  private overchargeScoreMultiplier = 1;
  private overchargeDamageMultiplier = 1;

  // Paddle & buffs
  private paddleX = ARENA_WIDTH * 0.5;
  private paddleBaseWidth = PADDLE_BASE_WIDTH;
  private paddleWidth = PADDLE_BASE_WIDTH;
  private wideSec = 0;
  private shrinkSec = 0;
  private laserSec = 0;
  private laserCooldown = 0;
  private fastSec = 0;
  private fireSec = 0;
  private megaSec = 0;
  private paddleHitFlash = 0;

  // Aiming
  private aimAngleRad = DEFAULT_AIM_ANGLE;
  private pendingLaunchBalls = 1;

  // Grid SoA state
  private gridCols = GRID_COLS;
  private gridRows = GRID_ROWS;
  private readonly brickKind = new Uint8Array(GRID_CELL_COUNT);
  private readonly brickHp = new Uint8Array(GRID_CELL_COUNT);
  private readonly brickMaxHp = new Uint8Array(GRID_CELL_COUNT);
  private readonly brickColorIdx = new Uint8Array(GRID_CELL_COUNT);
  private readonly brickRegenTimer = new Float32Array(GRID_CELL_COUNT);
  private readonly regenCells = new Uint16Array(GRID_CELL_COUNT);
  private regenCellCount = 0;
  private brickOffsetY = 0;

  // Dirty-cell tracking
  private readonly dirtyBrickCells = new Uint16Array(GRID_CELL_COUNT);
  private readonly dirtyBrickSeen = new Uint8Array(GRID_CELL_COUNT);
  private dirtyBrickCount = 0;
  private fullBrickRedraw = true;

  // Key / switch lock state
  private hadKeys = false;
  private hadSwitches = false;
  private remainingKeys = 0;
  private remainingSwitches = 0;
  private lockedSteelUnlocked = false;

  // Pre-allocated BFS buffers for chain blasts (zero allocations)
  private readonly blastQueueIdx = new Int16Array(GRID_CELL_COUNT);
  private readonly blastQueueKind = new Uint8Array(GRID_CELL_COUNT);
  private readonly blastVisited = new Uint16Array(GRID_CELL_COUNT);
  private blastEpoch = 0;

  // Homing cache
  private homingActive = false;
  private homingTargetX = ARENA_WIDTH * 0.5;
  private homingTargetY = GRID_OFFSET_Y + 60;

  // Arena dynamic features
  private bumpers: BumperRuntimeState[] = [];
  private shutters: ShutterRuntimeState[] = [];
  private boss: BossRuntimeState | null = null;
  private readonly bossShieldHp = new Float32Array(16);
  private shakeIntensity = 0;

  // Zero-allocation SoA entity pools
  private readonly balls: BallPool;
  private readonly orbs: OrbPool;
  private readonly particles: ParticlePool;
  private readonly shockwaves: ShockwavePool;
  private readonly popups: PopupPool;
  private readonly lasers: LaserPool;
  private readonly bossShots: BossShotPool;

  // Reusable event buffer & summaries
  private readonly frameEvents: BlitzEngineEvent[] = [];
  private lastClearSummary: BlitzLevelClearSummary | null = null;
  private lastGameOverSummary: BlitzGameOverSummary | null = null;

  // Pre-allocated reusable snapshot (updated in-place on getSnapshot)
  private readonly snapshot: BlitzRuntimeSnapshot;

  constructor(opts: BrickBlitzEngineOptions) {
    this.mode = opts.mode;
    this.level = opts.level;
    this.settings = {
      kidsAssist: opts.settings.kidsAssist,
      bgmEnabled: opts.settings.bgmEnabled,
    };
    this.maxHearts = opts.mode === 'ironman' ? 1 : 3;
    this.hearts = clamp(opts.hearts ?? this.maxHearts, 1, this.maxHearts);
    this.score = opts.score ?? 0;
    this.streak = opts.streak ?? 0;
    this.bricksBrokenInRun = opts.bricksBrokenInRun ?? 0;
    this.peakBallsInRun = opts.peakBallsInRun ?? 0;
    this.levelsClearedInRun = opts.levelsClearedInRun ?? 0;

    const initialSeed = opts.seed ?? ((opts.level.id * 2654435761) ^ 0x9e3779b9);
    this.rngState = initialSeed >>> 0 || 1;
    this.rngFn = () => this.nextRand();

    this.balls = {
      count: 0,
      x: new Float32Array(MAX_BALLS),
      y: new Float32Array(MAX_BALLS),
      vx: new Float32Array(MAX_BALLS),
      vy: new Float32Array(MAX_BALLS),
      radius: new Float32Array(MAX_BALLS),
      tier: new Uint8Array(MAX_BALLS),
      fireSec: new Float32Array(MAX_BALLS),
      megaSec: new Float32Array(MAX_BALLS),
      portalCd: new Float32Array(MAX_BALLS),
      gateCd: new Float32Array(MAX_BALLS),
      noHitBounces: new Uint16Array(MAX_BALLS),
      trailX: new Float32Array(MAX_BALLS * TRAIL_HISTORY),
      trailY: new Float32Array(MAX_BALLS * TRAIL_HISTORY),
      trailHead: new Uint8Array(MAX_BALLS),
      trailLen: new Uint8Array(MAX_BALLS),
    };

    this.orbs = {
      count: 0,
      x: new Float32Array(MAX_ORBS),
      y: new Float32Array(MAX_ORBS),
      vy: new Float32Array(MAX_ORBS),
      kindCode: new Uint8Array(MAX_ORBS),
      age: new Float32Array(MAX_ORBS),
    };

    this.particles = {
      count: 0,
      x: new Float32Array(MAX_PARTICLES),
      y: new Float32Array(MAX_PARTICLES),
      vx: new Float32Array(MAX_PARTICLES),
      vy: new Float32Array(MAX_PARTICLES),
      size: new Float32Array(MAX_PARTICLES),
      life: new Float32Array(MAX_PARTICLES),
      maxLife: new Float32Array(MAX_PARTICLES),
      colorRgba: new Uint32Array(MAX_PARTICLES),
      shape: new Uint8Array(MAX_PARTICLES),
    };

    this.shockwaves = {
      count: 0,
      x: new Float32Array(MAX_SHOCKWAVES),
      y: new Float32Array(MAX_SHOCKWAVES),
      radius: new Float32Array(MAX_SHOCKWAVES),
      maxRadius: new Float32Array(MAX_SHOCKWAVES),
      life: new Float32Array(MAX_SHOCKWAVES),
      maxLife: new Float32Array(MAX_SHOCKWAVES),
      colorRgba: new Uint32Array(MAX_SHOCKWAVES),
    };

    this.popups = {
      count: 0,
      x: new Float32Array(MAX_POPUPS),
      y: new Float32Array(MAX_POPUPS),
      vy: new Float32Array(MAX_POPUPS),
      life: new Float32Array(MAX_POPUPS),
      maxLife: new Float32Array(MAX_POPUPS),
      text: new Array<string>(MAX_POPUPS).fill(''),
      color: new Array<string>(MAX_POPUPS).fill('#FFFFFF'),
      isLarge: new Uint8Array(MAX_POPUPS),
    };

    this.lasers = {
      count: 0,
      x: new Float32Array(MAX_LASERS),
      y: new Float32Array(MAX_LASERS),
      vy: new Float32Array(MAX_LASERS),
    };

    this.bossShots = {
      count: 0,
      x: new Float32Array(MAX_BOSS_SHOTS),
      y: new Float32Array(MAX_BOSS_SHOTS),
      vx: new Float32Array(MAX_BOSS_SHOTS),
      vy: new Float32Array(MAX_BOSS_SHOTS),
      radius: new Float32Array(MAX_BOSS_SHOTS),
    };

    this.economyBag = createEconomyBag(opts.level, this.settings.kidsAssist, this.rngFn);

    this.snapshot = {
      mode: this.mode,
      phase: this.phase,
      level: this.level,
      segmentIndex: this.level.segmentIndex,
      levelInSegment: this.level.levelInSegment,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      score: this.score,
      levelScore: this.levelScore,
      streak: this.streak,
      streakMultiplier: this.getStreakMultiplier(),
      elapsedSec: 0,
      bricksRemaining: 0,
      bricksInitial: 0,
      bricksBrokenInLevel: 0,
      bricksBrokenInRun: this.bricksBrokenInRun,
      peakBallsInLevel: 1,
      peakBallsInRun: this.peakBallsInRun,
      overchargeTier: 0,
      overchargeProgress: 0,
      scoreMultiplier: 1,
      fastForward: false,
      suggestFastForward: false,
      homingActive: false,
      feverSec: 0,
      paddleX: this.paddleX,
      paddleWidth: this.paddleWidth,
      paddleBaseWidth: this.paddleBaseWidth,
      wideSec: 0,
      shrinkSec: 0,
      laserSec: 0,
      fastSec: 0,
      fireSec: 0,
      megaSec: 0,
      paddleHitFlash: 0,
      aimAngleRad: this.aimAngleRad,
      pendingLaunchBalls: 1,
      brickKind: this.brickKind,
      brickHp: this.brickHp,
      brickMaxHp: this.brickMaxHp,
      brickColorIdx: this.brickColorIdx,
      brickOffsetY: 0,
      dirtyBrickCells: this.dirtyBrickCells,
      dirtyBrickCount: 0,
      fullBrickRedraw: true,
      bumpers: this.bumpers,
      shutters: this.shutters,
      boss: this.boss,
      shakeIntensity: 0,
      balls: this.balls,
      orbs: this.orbs,
      particles: this.particles,
      shockwaves: this.shockwaves,
      popups: this.popups,
      lasers: this.lasers,
      bossShots: this.bossShots,
      lastClearSummary: null,
      lastGameOverSummary: null,
      settings: this.settings,
    };

    this.loadLevel(opts.level, {
      launchBalls: opts.launchBalls ?? 1,
    });
  }

  private nextRand(): number {
    this.rngState = (this.rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngState ^ (this.rngState >>> 15), 1 | this.rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private getStreakMultiplier(): number {
    return Math.min(3.0, Math.round((1.0 + this.streak * 0.2) * 10) / 10);
  }

  private getTargetBallSpeed(): number {
    let speed = this.level.baseBallSpeed * (this.settings.kidsAssist ? 0.78 : 1.0);
    if (this.fastSec > 0 && !this.settings.kidsAssist) {
      speed *= 1.35;
    }
    return speed;
  }

  private recomputePaddleWidth(): void {
    this.paddleBaseWidth = PADDLE_BASE_WIDTH * (this.settings.kidsAssist ? 1.35 : 1.0);
    let w = this.paddleBaseWidth;
    if (this.wideSec > 0) {
      w *= 1.4;
    } else if (this.shrinkSec > 0 && !this.settings.kidsAssist) {
      w *= 0.68;
    }
    this.paddleWidth = w;
    this.clampPaddleX();
  }

  private clampPaddleX(): void {
    const halfW = this.paddleWidth * 0.5;
    this.paddleX = clamp(this.paddleX, WALL_LEFT + halfW, WALL_RIGHT - halfW);
    if (this.phase === 'aiming' && this.balls.count > 0) {
      this.balls.x[0] = this.paddleX;
    }
  }

  public loadLevel(level: LevelBlueprint, opts?: LoadLevelOptions): void {
    this.level = level;
    if (opts?.resetRun) {
      this.hearts = clamp(opts.hearts ?? this.maxHearts, 1, this.maxHearts);
      this.score = opts.score ?? 0;
      this.streak = opts.streak ?? 0;
      this.bricksBrokenInRun = 0;
      this.peakBallsInRun = 0;
      this.levelsClearedInRun = 0;
    } else {
      if (opts?.hearts !== undefined) {
        this.hearts = clamp(opts.hearts, 1, this.maxHearts);
      }
      if (opts?.score !== undefined) {
        this.score = opts.score;
      }
      if (opts?.streak !== undefined) {
        this.streak = opts.streak;
      }
    }

    this.phase = 'aiming';
    this.heartsLostOnLevel = 0;
    this.levelScore = 0;
    this.elapsedSec = 0;
    this.animTime = 0;
    this.bricksBrokenInLevel = 0;
    this.bricksBrokenSinceDrop = 0;
    this.comboCount = 0;
    this.comboDecayTimer = 0;
    this.feverProgress = 0;
    this.feverSec = 0;
    this.timeSinceLastBrickHit = 0;
    this.timeAccumulator = 0;
    this.descendWarnCooldown = 0;
    this.homingActive = false;
    this.shakeIntensity = 0;
    this.lastClearSummary = null;
    this.lastGameOverSummary = null;

    // Reset temporary buffs cleanly between levels
    this.wideSec = 0;
    this.shrinkSec = 0;
    this.laserSec = 0;
    this.laserCooldown = 0;
    this.fastSec = 0;
    this.fireSec = 0;
    this.megaSec = 0;
    this.paddleHitFlash = 0;

    // Reset Overcharge
    this.overflowEnergy = 0;
    this.overchargeTier = 0;
    this.overchargeProgress = 0;
    this.overchargeScoreMultiplier = 1;
    this.overchargeDamageMultiplier = 1;

    // Reset entity pools
    this.balls.count = 0;
    this.orbs.count = 0;
    this.particles.count = 0;
    this.shockwaves.count = 0;
    this.popups.count = 0;
    this.lasers.count = 0;
    this.bossShots.count = 0;

    // Load grid cells
    this.gridCols = Math.min(level.cols, GRID_COLS);
    this.gridRows = Math.min(level.rows, GRID_ROWS);
    this.brickKind.fill(BRICK_EMPTY);
    this.brickHp.fill(0);
    this.brickMaxHp.fill(0);
    this.brickColorIdx.fill(0);
    this.brickRegenTimer.fill(0);
    this.dirtyBrickSeen.fill(0);
    this.dirtyBrickCount = 0;
    this.fullBrickRedraw = true;
    this.brickOffsetY = 0;
    this.regenCellCount = 0;
    this.hadKeys = false;
    this.hadSwitches = false;
    this.remainingKeys = 0;
    this.remainingSwitches = 0;
    this.lockedSteelUnlocked = false;

    let destructible = 0;
    const totalCells = Math.min(this.gridCols * this.gridRows, level.cells.length, GRID_CELL_COUNT);
    for (let i = 0; i < totalCells; i++) {
      const kind = level.cells[i];
      this.brickKind[i] = kind;
      this.brickColorIdx[i] = i < level.colorIdx.length ? level.colorIdx[i] : 0;
      if (kind !== BRICK_EMPTY) {
        const hpVal = i < level.hp.length && level.hp[i] > 0 ? level.hp[i] : isDestructibleKind(kind) ? 1 : 0;
        this.brickHp[i] = hpVal;
        this.brickMaxHp[i] = hpVal;
        if (isDestructibleKind(kind)) {
          destructible += 1;
        }
        if (kind === BRICK_KEY_BOMB) {
          this.remainingKeys += 1;
          this.hadKeys = true;
        } else if (kind === BRICK_SWITCH) {
          this.remainingSwitches += 1;
          this.hadSwitches = true;
        } else if (kind === BRICK_REGEN) {
          this.regenCells[this.regenCellCount++] = i;
        }
      }
    }

    this.bricksInitial = destructible;
    this.bricksRemaining = destructible;

    // Initialize arena features
    this.bumpers = level.bumpers.map((def) => ({
      def,
      hitCount: 0,
      pulseSec: 0,
    }));

    this.shutters = level.shutters.map((def) => {
      const offset = Math.sin(def.phase) * def.slideRange;
      return {
        def,
        currentX: def.slideAxis === 'x' ? def.x + offset : def.x,
        currentY: def.slideAxis === 'y' ? def.y + offset : def.y,
      };
    });

    if (level.boss) {
      const b = level.boss;
      const mask = b.shieldCount > 0 ? (1 << Math.min(16, b.shieldCount)) - 1 : 0;
      this.boss = {
        blueprint: b,
        x: b.x,
        y: b.y,
        hp: b.maxHp,
        maxHp: b.maxHp,
        phase: 1,
        shieldAngle: 0,
        shieldMask: mask,
        hitFlashSec: 0,
        attackTimer: b.attackIntervalSec,
        anchorIndex: 0,
        invulnSec: 0,
      };
      const shieldHp = Math.max(2, Math.round(b.maxHp * 0.08));
      for (let s = 0; s < Math.min(16, b.shieldCount); s++) {
        this.bossShieldHp[s] = shieldHp;
      }
    } else {
      this.boss = null;
    }

    this.economyBag = createEconomyBag(level, this.settings.kidsAssist, this.rngFn);

    this.paddleX = ARENA_WIDTH * 0.5;
    this.recomputePaddleWidth();
    this.aimAngleRad = DEFAULT_AIM_ANGLE;
    this.pendingLaunchBalls = clamp(opts?.launchBalls ?? 1, 1, 5);
    this.nextLaunchBalls = 1;
    this.peakBallsInLevel = this.pendingLaunchBalls;
    if (this.peakBallsInLevel > this.peakBallsInRun) {
      this.peakBallsInRun = this.peakBallsInLevel;
    }

    this.parkAimingBall();
  }

  private parkAimingBall(): void {
    this.balls.count = 0;
    const launchY = PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS - 0.5;
    this.spawnBallRaw(this.paddleX, launchY, 0, 0, BALL_BASE_RADIUS, 0, 0, 0, 0);
  }

  public setSettings(settings: BrickBlitzSettings): void {
    const prevKidsAssist = this.settings.kidsAssist;
    this.settings = {
      kidsAssist: settings.kidsAssist,
      bgmEnabled: settings.bgmEnabled,
    };

    if (prevKidsAssist !== this.settings.kidsAssist) {
      this.economyBag = createEconomyBag(this.level, this.settings.kidsAssist, this.rngFn);
      if (this.settings.kidsAssist) {
        this.shrinkSec = 0;
        this.fastSec = 0;
        // Strip any active falling debuff orbs immediately
        for (let i = this.orbs.count - 1; i >= 0; i--) {
          const kind = CODE_TO_ORB_KIND[this.orbs.kindCode[i]];
          if (isDebuffOrb(kind)) {
            this.removeOrb(i);
          }
        }
      }
      this.recomputePaddleWidth();
    }
  }

  public setPaddleTargetX(worldX: number): void {
    if (!Number.isFinite(worldX)) return;
    this.paddleX = worldX;
    this.clampPaddleX();
  }

  public movePaddleBy(deltaX: number): void {
    if (!Number.isFinite(deltaX)) return;
    this.paddleX += deltaX;
    this.clampPaddleX();
  }

  public setAimFromPoint(worldX: number, worldY: number): void {
    const launchY = PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS;
    const dx = worldX - this.paddleX;
    let dy = worldY - launchY;
    if (dy > -12) {
      dy = -12;
    }
    this.aimAngleRad = clamp(Math.atan2(dy, dx), AIM_MIN_ANGLE, AIM_MAX_ANGLE);
  }

  public setAimAngle(angleRad: number): void {
    if (!Number.isFinite(angleRad)) return;
    this.aimAngleRad = clamp(angleRad, AIM_MIN_ANGLE, AIM_MAX_ANGLE);
  }

  public launch(): boolean {
    if (this.phase !== 'aiming') {
      return false;
    }
    this.phase = 'playing';
    const speed = this.getTargetBallSpeed();
    const launchY = PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS - 0.5;
    const count = this.pendingLaunchBalls;
    this.balls.count = 0;

    if (count <= 1) {
      const vx = Math.cos(this.aimAngleRad) * speed;
      const vy = Math.sin(this.aimAngleRad) * speed;
      this.spawnBallRaw(this.paddleX, launchY, vx, vy, BALL_BASE_RADIUS, 0, 0, 0, 0);
    } else {
      const spread = 0.14;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1) - 0.5;
        const ang = clamp(this.aimAngleRad + t * spread * 2, AIM_MIN_ANGLE, AIM_MAX_ANGLE);
        const vx = Math.cos(ang) * speed;
        const vy = Math.sin(ang) * speed;
        this.spawnBallRaw(this.paddleX + t * 8, launchY, vx, vy, BALL_BASE_RADIUS, 0, 0, 0, 0);
      }
    }

    this.pendingLaunchBalls = 0;
    this.updatePeakBalls();
    return true;
  }

  public setFastForward(enabled: boolean): void {
    this.fastForward = enabled;
  }

  public toggleFastForward(): boolean {
    this.fastForward = !this.fastForward;
    return this.fastForward;
  }

  public clearDirtyBricks(): void {
    for (let i = 0; i < this.dirtyBrickCount; i++) {
      this.dirtyBrickSeen[this.dirtyBrickCells[i]] = 0;
    }
    this.dirtyBrickCount = 0;
    this.fullBrickRedraw = false;
  }

  public forceSpawnBallsForTest(count: number): void {
    const target = clamp(Math.floor(count), 1, MAX_BALLS);
    if (this.phase === 'aiming') {
      this.phase = 'playing';
      this.pendingLaunchBalls = 0;
    }
    this.balls.count = 0;
    const speed = this.getTargetBallSpeed();
    for (let i = 0; i < target; i++) {
      const frac = target > 1 ? i / (target - 1) : 0.5;
      const bx = WALL_LEFT + 18 + frac * (WALL_RIGHT - WALL_LEFT - 36);
      const by = 370 + (i % 6) * 11;
      const angle = -Math.PI * 0.8 + ((i * 37) % 100) * 0.01 * Math.PI * 0.6;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      this.spawnBallRaw(
        bx,
        by,
        vx,
        vy,
        this.megaSec > 0 ? BALL_BASE_RADIUS * 1.6 : BALL_BASE_RADIUS,
        this.fireSec,
        this.megaSec,
        0,
        0
      );
    }
    this.updatePeakBalls();
  }

  public getCheckpointState(): BrickBlitzRunCheckpoint {
    let segIdx = this.level.segmentIndex;
    let lvlIdx = this.level.levelInSegment;

    if (this.phase === 'level_clear' || this.phase === 'segment_victory') {
      if (lvlIdx + 1 < LEVELS_PER_SEGMENT) {
        lvlIdx += 1;
      } else if (this.mode === 'ironman' && segIdx + 1 < TOTAL_SEGMENTS) {
        segIdx += 1;
        lvlIdx = 0;
      }
    }

    return {
      mode: this.mode,
      segmentIndex: segIdx,
      levelInSegment: lvlIdx,
      hearts: this.hearts,
      score: this.score,
      streak: this.streak,
      nextLaunchBalls: this.nextLaunchBalls,
      bricksBrokenInRun: this.bricksBrokenInRun,
      peakBallsInRun: this.peakBallsInRun,
      levelsClearedInRun: this.levelsClearedInRun,
    };
  }

  public getAimPreviewPoints(maxPoints?: number): ReadonlyArray<{ x: number; y: number }> {
    const ptsCount = maxPoints ?? (this.settings.kidsAssist ? 26 : 16);
    const points: Array<{ x: number; y: number }> = [];
    const maxBounces = this.settings.kidsAssist ? 2 : 1;
    const stepSize = this.settings.kidsAssist ? 14 : 12;
    const r = BALL_BASE_RADIUS;

    let x = this.paddleX;
    let y = PADDLE_Y - PADDLE_HEIGHT * 0.5 - r - 0.5;
    let dx = Math.cos(this.aimAngleRad);
    let dy = Math.sin(this.aimAngleRad);
    let bounces = 0;

    const minX = WALL_LEFT + r;
    const maxX = WALL_RIGHT - r;
    const minY = WALL_TOP + r;
    const gridTopY = GRID_OFFSET_Y + this.brickOffsetY;

    for (let i = 0; i < ptsCount; i++) {
      // Sub-step along ray so we reflect accurately off walls & stop at bricks
      const subCount = 4;
      const subStep = stepSize / subCount;
      let hitSolid = false;

      for (let s = 0; s < subCount; s++) {
        x += dx * subStep;
        y += dy * subStep;

        if (x < minX) {
          x = minX + (minX - x);
          dx = Math.abs(dx);
          bounces += 1;
          if (bounces > maxBounces) {
            hitSolid = true;
            break;
          }
        } else if (x > maxX) {
          x = maxX - (x - maxX);
          dx = -Math.abs(dx);
          bounces += 1;
          if (bounces > maxBounces) {
            hitSolid = true;
            break;
          }
        }

        if (y < minY) {
          y = minY + (minY - y);
          dy = Math.abs(dy);
          bounces += 1;
          if (bounces > maxBounces) {
            hitSolid = true;
            break;
          }
        }

        // Stop if ray hits a brick
        const col = Math.floor((x - GRID_OFFSET_X) / CELL_W);
        const row = Math.floor((y - gridTopY) / CELL_H);
        if (col >= 0 && col < this.gridCols && row >= 0 && row < this.gridRows) {
          if (this.brickKind[row * this.gridCols + col] !== BRICK_EMPTY) {
            points.push({ x, y });
            hitSolid = true;
            break;
          }
        }

        // Stop if ray hits boss
        if (this.boss && this.boss.hp > 0) {
          const bdx = x - this.boss.x;
          const bdy = y - this.boss.y;
          const br = this.boss.blueprint.radius + r;
          if (bdx * bdx + bdy * bdy <= br * br) {
            points.push({ x, y });
            hitSolid = true;
            break;
          }
        }
      }

      if (hitSolid) {
        break;
      }
      points.push({ x, y });
    }

    return points;
  }

  public getSnapshot(): BlitzRuntimeSnapshot {
    const snap = this.snapshot;
    snap.mode = this.mode;
    snap.phase = this.phase;
    snap.level = this.level;
    snap.segmentIndex = this.level.segmentIndex;
    snap.levelInSegment = this.level.levelInSegment;
    snap.hearts = this.hearts;
    snap.maxHearts = this.maxHearts;
    snap.score = this.score;
    snap.levelScore = this.levelScore;
    snap.streak = this.streak;
    snap.streakMultiplier = this.getStreakMultiplier();
    snap.elapsedSec = this.elapsedSec;
    snap.bricksRemaining = this.bricksRemaining;
    snap.bricksInitial = this.bricksInitial;
    snap.bricksBrokenInLevel = this.bricksBrokenInLevel;
    snap.bricksBrokenInRun = this.bricksBrokenInRun;
    snap.peakBallsInLevel = this.peakBallsInLevel;
    snap.peakBallsInRun = this.peakBallsInRun;
    snap.overchargeTier = this.overchargeTier;
    snap.overchargeProgress = this.overchargeProgress;
    snap.scoreMultiplier = this.overchargeScoreMultiplier;
    snap.fastForward = this.fastForward;
    snap.suggestFastForward =
      !this.level.isBoss &&
      this.phase === 'playing' &&
      this.bricksInitial > 0 &&
      this.bricksRemaining > 0 &&
      this.bricksRemaining / this.bricksInitial < 0.1;
    snap.homingActive = this.homingActive;
    snap.feverSec = this.feverSec;
    snap.paddleX = this.paddleX;
    snap.paddleWidth = this.paddleWidth;
    snap.paddleBaseWidth = this.paddleBaseWidth;
    snap.wideSec = this.wideSec;
    snap.shrinkSec = this.shrinkSec;
    snap.laserSec = this.laserSec;
    snap.fastSec = this.fastSec;
    snap.fireSec = this.fireSec;
    snap.megaSec = this.megaSec;
    snap.paddleHitFlash = this.paddleHitFlash;
    snap.aimAngleRad = this.aimAngleRad;
    snap.pendingLaunchBalls = this.pendingLaunchBalls;
    snap.brickOffsetY = this.brickOffsetY;
    snap.dirtyBrickCount = this.dirtyBrickCount;
    snap.fullBrickRedraw = this.fullBrickRedraw;
    snap.bumpers = this.bumpers;
    snap.shutters = this.shutters;
    snap.boss = this.boss;
    snap.shakeIntensity = this.shakeIntensity;
    snap.lastClearSummary = this.lastClearSummary;
    snap.lastGameOverSummary = this.lastGameOverSummary;
    snap.settings = this.settings;
    return snap;
  }

  public step(dtSec: number): readonly BlitzEngineEvent[] {
    this.frameEvents.length = 0;
    if (!Number.isFinite(dtSec) || dtSec <= 0) {
      return this.frameEvents;
    }

    const clampedDt = dtSec > MAX_FRAME_DT ? MAX_FRAME_DT : dtSec;
    const speedMult = this.fastForward ? 2 : 1;
    this.timeAccumulator += clampedDt * speedMult;

    let steps = 0;
    const maxSteps = this.fastForward ? 4 : 2;
    while (this.timeAccumulator + STEP_EPSILON >= FIXED_DT && steps < maxSteps) {
      this.timeAccumulator -= FIXED_DT;
      if (this.timeAccumulator < 0) {
        this.timeAccumulator = 0;
      }
      this.stepFixed(FIXED_DT);
      steps += 1;
    }

    return this.frameEvents;
  }

  private stepFixed(dt: number): void {
    // Always animate passive FX pools (particles, shockwaves, popups, shake)
    this.updateEffects(dt);
    this.animTime += dt;

    if (this.phase === 'aiming') {
      // Keep moving shutters and boss shields visibly alive while player times launch
      this.updateShutters();
      if (this.boss && this.boss.hp > 0) {
        this.boss.shieldAngle += 0.65 * dt;
      }
      if (this.balls.count > 0) {
        this.balls.x[0] = this.paddleX;
        this.balls.y[0] = PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS - 0.5;
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    this.elapsedSec += dt;
    this.timeSinceLastBrickHit += dt;

    // Decay combo counter if quiet
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Update global power-up timers
    this.updateTimers(dt);

    // Update Overcharge decay
    if (this.overflowEnergy > 0 || this.overchargeTier > 0) {
      const decayRate = this.balls.count >= 280 ? 4 : this.balls.count >= 120 ? 12 : 26;
      this.overflowEnergy = Math.max(0, this.overflowEnergy - decayRate * dt);
      this.syncOverchargeState(false);
    }

    // Update regenerating bricks
    this.updateRegenBricks(dt);

    // Update sliding shutters
    this.updateShutters();

    // Update bumper pulse animations
    for (let i = 0; i < this.bumpers.length; i++) {
      if (this.bumpers[i].pulseSec > 0) {
        this.bumpers[i].pulseSec = Math.max(0, this.bumpers[i].pulseSec - dt);
      }
    }

    // Update descending wall if enabled on this level
    if (this.level.descendStepSec && this.level.descendStepSec > 0) {
      this.updateDescendingWall(dt);
      if (this.phase !== 'playing') {
        return;
      }
    }

    // Update Smart Homing target cache once per fixed step
    this.updateHomingState();

    // Update Boss movement, shields, and periodic shots
    if (this.boss && this.boss.hp > 0) {
      this.updateBoss(dt);
      if (this.phase !== 'playing') {
        return;
      }
    }

    // Fire & step paddle lasers
    this.updateLasers(dt);
    if (this.phase !== 'playing') {
      return;
    }

    // Step boss shots
    this.updateBossShots(dt);

    // Step falling orbs & catch checks
    this.updateOrbs(dt);

    // Step all active balls with sub-stepped O(1) spatial grid collision
    this.updateBalls(dt);
    if (this.phase !== 'playing') {
      return;
    }

    // Check win condition (non-boss clears when bricksRemaining <= 0)
    if (!this.boss && this.bricksRemaining <= 0) {
      this.completeLevel();
      return;
    }

    // Check ball loss condition
    if (this.balls.count === 0) {
      this.handleAllBallsLost();
    }
  }

  private updateTimers(dt: number): void {
    let widthChanged = false;

    if (this.wideSec > 0) {
      this.wideSec = Math.max(0, this.wideSec - dt);
      if (this.wideSec === 0) widthChanged = true;
    }
    if (this.shrinkSec > 0) {
      this.shrinkSec = Math.max(0, this.shrinkSec - dt);
      if (this.shrinkSec === 0) widthChanged = true;
    }
    if (widthChanged) {
      this.recomputePaddleWidth();
    }

    if (this.laserSec > 0) {
      this.laserSec = Math.max(0, this.laserSec - dt);
    }
    if (this.fastSec > 0) {
      this.fastSec = Math.max(0, this.fastSec - dt);
    }
    if (this.fireSec > 0) {
      this.fireSec = Math.max(0, this.fireSec - dt);
    }
    if (this.megaSec > 0) {
      this.megaSec = Math.max(0, this.megaSec - dt);
    }
    if (this.feverSec > 0) {
      this.feverSec = Math.max(0, this.feverSec - dt);
    }
    if (this.paddleHitFlash > 0) {
      this.paddleHitFlash = Math.max(0, this.paddleHitFlash - dt);
    }
  }

  private updateEffects(dt: number): void {
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - 18 * dt);
    }

    // Particles
    const p = this.particles;
    for (let i = p.count - 1; i >= 0; i--) {
      p.life[i] -= dt;
      if (p.life[i] <= 0) {
        this.removeParticle(i);
        continue;
      }
      p.x[i] += p.vx[i] * dt;
      p.y[i] += p.vy[i] * dt;
      p.vy[i] += 210 * dt;
    }

    // Shockwaves
    const sw = this.shockwaves;
    for (let i = sw.count - 1; i >= 0; i--) {
      sw.life[i] -= dt;
      if (sw.life[i] <= 0) {
        this.removeShockwave(i);
        continue;
      }
      const progress = 1 - sw.life[i] / sw.maxLife[i];
      sw.radius[i] = sw.maxRadius[i] * progress;
    }

    // Popups
    const pop = this.popups;
    for (let i = pop.count - 1; i >= 0; i--) {
      pop.life[i] -= dt;
      if (pop.life[i] <= 0) {
        this.removePopup(i);
        continue;
      }
      pop.y[i] += pop.vy[i] * dt;
    }
  }

  private updateRegenBricks(dt: number): void {
    for (let k = 0; k < this.regenCellCount; k++) {
      const idx = this.regenCells[k];
      if (this.brickKind[idx] !== BRICK_REGEN) continue;
      const timer = this.brickRegenTimer[idx];
      if (timer <= 0) continue;
      const next = timer - dt;
      if (next <= 0) {
        const hp = this.brickHp[idx];
        const maxHp = this.brickMaxHp[idx];
        if (hp > 0 && hp < maxHp) {
          this.brickHp[idx] = hp + 1;
          this.markBrickDirty(idx);
          const col = idx % this.gridCols;
          const row = (idx - col) / this.gridCols;
          const cx = GRID_OFFSET_X + (col + 0.5) * CELL_W;
          const cy = GRID_OFFSET_Y + this.brickOffsetY + (row + 0.5) * CELL_H;
          this.spawnParticle(cx, cy, (this.nextRand() - 0.5) * 40, -35, 3, 0.35, COLOR_EMERALD, 1);
          this.brickRegenTimer[idx] = hp + 1 < maxHp ? REGEN_DELAY_SEC : 0;
        } else {
          this.brickRegenTimer[idx] = 0;
        }
      } else {
        this.brickRegenTimer[idx] = next;
      }
    }
  }

  private updateShutters(): void {
    const t = this.animTime;
    for (let i = 0; i < this.shutters.length; i++) {
      const s = this.shutters[i];
      const period = s.def.periodSec > 0.2 ? s.def.periodSec : 0.2;
      const angle = (t / period) * Math.PI * 2 + s.def.phase;
      const offset = Math.sin(angle) * s.def.slideRange;
      if (s.def.slideAxis === 'x') {
        s.currentX = s.def.x + offset;
        s.currentY = s.def.y;
      } else {
        s.currentX = s.def.x;
        s.currentY = s.def.y + offset;
      }
    }
  }

  private updateDescendingWall(dt: number): void {
    const stepSec = this.level.descendStepSec!;
    this.brickOffsetY += (CELL_H / stepSec) * dt;

    // Scan bottom-up for lowest active destructible row
    let lowestRow = -1;
    const cols = this.gridCols;
    for (let row = this.gridRows - 1; row >= 0; row--) {
      const rowStart = row * cols;
      for (let col = 0; col < cols; col++) {
        if (isDestructibleKind(this.brickKind[rowStart + col])) {
          lowestRow = row;
          break;
        }
      }
      if (lowestRow >= 0) break;
    }

    if (lowestRow < 0) return;

    const lowestBottomY = GRID_OFFSET_Y + this.brickOffsetY + (lowestRow + 1) * CELL_H;
    if (lowestBottomY >= DANGER_LINE_Y) {
      this.triggerGameOver('wall_breached');
      return;
    }

    if (lowestBottomY >= DANGER_LINE_Y - CELL_H * 2) {
      if (this.descendWarnCooldown <= 0) {
        this.frameEvents.push({ type: 'descend_warning' });
        this.descendWarnCooldown = 2.5;
      } else {
        this.descendWarnCooldown -= dt;
      }
    }
  }

  private updateHomingState(): void {
    if (
      !this.level.isBoss &&
      this.bricksRemaining > 0 &&
      this.bricksRemaining <= 3 &&
      this.timeSinceLastBrickHit > 8.0
    ) {
      this.homingActive = true;
      // Locate first remaining destructible brick for O(1) steering
      const cols = this.gridCols;
      const total = cols * this.gridRows;
      for (let idx = 0; idx < total; idx++) {
        if (isDestructibleKind(this.brickKind[idx])) {
          const col = idx % cols;
          const row = (idx - col) / cols;
          this.homingTargetX = GRID_OFFSET_X + (col + 0.5) * CELL_W;
          this.homingTargetY = GRID_OFFSET_Y + this.brickOffsetY + (row + 0.5) * CELL_H;
          break;
        }
      }
    } else {
      this.homingActive = false;
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss!;
    const bp = boss.blueprint;

    if (boss.hitFlashSec > 0) {
      boss.hitFlashSec = Math.max(0, boss.hitFlashSec - dt);
    }
    if (boss.invulnSec > 0) {
      boss.invulnSec = Math.max(0, boss.invulnSec - dt);
    }

    const phaseMult = 1 + (boss.phase - 1) * 0.35;

    switch (bp.archetype) {
      case 'vault-lock':
        boss.x = bp.x + Math.sin(this.elapsedSec * 0.75 * phaseMult) * 20;
        boss.shieldAngle += 0.9 * phaseMult * dt;
        break;
      case 'prism-monolith': {
        const dir = boss.phase === 2 ? -1 : 1;
        boss.x = bp.x + Math.sin(this.elapsedSec * 0.9) * 28;
        boss.shieldAngle += 1.25 * dir * phaseMult * dt;
        break;
      }
      case 'furnace-reactor':
        boss.x = bp.x + Math.sin(this.elapsedSec * 1.05) * 24;
        boss.shieldAngle += 1.05 * phaseMult * dt;
        break;
      case 'tilt-kingpin':
        boss.x = bp.x + Math.sin(this.elapsedSec * 1.2) * 34;
        boss.shieldAngle += 1.65 * phaseMult * dt;
        break;
      case 'aegis-gatekeeper':
        boss.x = bp.x + Math.sin(this.elapsedSec * 0.85) * 26;
        boss.shieldAngle = Math.sin(this.elapsedSec * (1.2 + boss.phase * 0.35)) * 1.15;
        break;
      case 'chrono-singularity':
        boss.shieldAngle += 1.3 * phaseMult * dt;
        break;
      case 'titan-press': {
        const descendRate = (bp.descendSpeed ?? 4.5) * (1 + (boss.phase - 1) * 0.22);
        boss.y += descendRate * dt;
        boss.x = bp.x + Math.sin(this.elapsedSec * 0.6) * 16;
        boss.shieldAngle += 0.95 * phaseMult * dt;
        if (boss.y + bp.radius >= DANGER_LINE_Y) {
          this.triggerGameOver('wall_breached');
          return;
        }
        break;
      }
      case 'omni-core':
        if (boss.phase === 1) {
          boss.x = bp.x + Math.sin(this.elapsedSec * 0.85) * 26;
          boss.shieldAngle += 1.1 * dt;
        } else if (boss.phase === 2) {
          boss.x = bp.x + Math.sin(this.elapsedSec * 1.3) * 44;
          boss.y = bp.y + Math.sin(this.elapsedSec * 2.6) * 12;
          boss.shieldAngle -= 1.5 * dt;
        } else {
          boss.x = bp.x + Math.sin(this.elapsedSec * 1.6) * 38;
          boss.y = bp.y + Math.cos(this.elapsedSec * 1.4) * 14;
          boss.shieldAngle += 2.0 * dt;
        }
        break;
    }

    // Periodic downward attacks (and Chrono anchor teleport)
    boss.attackTimer -= dt;
    if (boss.attackTimer <= 0) {
      boss.attackTimer = Math.max(1.2, bp.attackIntervalSec * (1 - (boss.phase - 1) * 0.16));

      if (bp.archetype === 'chrono-singularity' && bp.portalAnchors && bp.portalAnchors.length > 1) {
        boss.anchorIndex = (boss.anchorIndex + 1) % bp.portalAnchors.length;
        const anchor = bp.portalAnchors[boss.anchorIndex];
        boss.x = anchor.x;
        boss.y = anchor.y;
        this.spawnShockwave(boss.x, boss.y, bp.radius + 26, 0.35, COLOR_CYAN);
        this.frameEvents.push({
          type: 'portal_warp',
          x: boss.x,
          y: boss.y,
          duplicated: false,
        });
      }

      this.fireBossAttack(boss);
    }
  }

  private fireBossAttack(boss: BossRuntimeState): void {
    const bp = boss.blueprint;
    const shotSpeed = this.settings.kidsAssist ? 120 : 160 + boss.phase * 15;
    const dx = this.paddleX - boss.x;
    const dy = PADDLE_Y - boss.y;
    const baseAngle = Math.atan2(dy, dx);

    const shotCount =
      bp.archetype === 'omni-core' && boss.phase === 3
        ? 3
        : boss.phase >= 2 && (bp.archetype === 'furnace-reactor' || bp.archetype === 'aegis-gatekeeper')
          ? 2
          : 1;

    if (shotCount === 1) {
      this.spawnBossShot(
        boss.x,
        boss.y + bp.radius * 0.6,
        Math.cos(baseAngle) * shotSpeed,
        Math.sin(baseAngle) * shotSpeed,
        5.5
      );
    } else {
      const spread = 0.24;
      for (let i = 0; i < shotCount; i++) {
        const offset = (i / (shotCount - 1) - 0.5) * spread * 2;
        const ang = baseAngle + offset;
        this.spawnBossShot(
          boss.x,
          boss.y + bp.radius * 0.6,
          Math.cos(ang) * shotSpeed,
          Math.sin(ang) * shotSpeed,
          5.0
        );
      }
    }
  }

  private updateBossShots(dt: number): void {
    const shots = this.bossShots;
    const halfW = this.paddleWidth * 0.5;
    const pTop = PADDLE_Y - PADDLE_HEIGHT * 0.5;
    const pBot = PADDLE_Y + PADDLE_HEIGHT * 0.5;

    for (let i = shots.count - 1; i >= 0; i--) {
      shots.x[i] += shots.vx[i] * dt;
      shots.y[i] += shots.vy[i] * dt;
      const sx = shots.x[i];
      const sy = shots.y[i];
      const sr = shots.radius[i];

      if (sy - sr > ARENA_HEIGHT + 12 || sx < WALL_LEFT - 16 || sx > WALL_RIGHT + 16) {
        this.removeBossShot(i);
        continue;
      }

      if (
        sx + sr >= this.paddleX - halfW &&
        sx - sr <= this.paddleX + halfW &&
        sy + sr >= pTop &&
        sy - sr <= pBot
      ) {
        this.removeBossShot(i);
        this.paddleHitFlash = 0.24;
        this.shakeIntensity = Math.max(this.shakeIntensity, 3.0);
        this.spawnBurstParticles(sx, PADDLE_Y, 6, COLOR_CRIMSON, 1);
        if (!this.settings.kidsAssist) {
          this.shrinkSec = Math.max(this.shrinkSec, 4.5);
          this.wideSec = 0;
          this.recomputePaddleWidth();
          this.spawnPopup(this.paddleX, PADDLE_Y - 14, 'STUNNED!', '#E63946', false);
          this.frameEvents.push({ type: 'debuff_catch', kind: 'shrink', x: sx, y: PADDLE_Y });
        }
      }
    }
  }

  private updateLasers(dt: number): void {
    if (this.laserSec > 0) {
      this.laserCooldown -= dt;
      if (this.laserCooldown <= 0) {
        this.laserCooldown = 0.28;
        const offsetX = this.paddleWidth * 0.36;
        const ly = PADDLE_Y - PADDLE_HEIGHT * 0.5 - 4;
        this.spawnLaser(this.paddleX - offsetX, ly, -440);
        this.spawnLaser(this.paddleX + offsetX, ly, -440);
        this.frameEvents.push({ type: 'laser_fire' });
      }
    }

    const lasers = this.lasers;
    const gridTopY = GRID_OFFSET_Y + this.brickOffsetY;

    for (let i = lasers.count - 1; i >= 0; i--) {
      lasers.y[i] += lasers.vy[i] * dt;
      const lx = lasers.x[i];
      const ly = lasers.y[i];

      if (ly < WALL_TOP) {
        this.removeLaser(i);
        continue;
      }

      // Check boss shield & core hits
      if (this.boss && this.boss.hp > 0) {
        if (this.tryLaserHitBoss(lx, ly)) {
          this.removeLaser(i);
          if (this.phase !== 'playing') return;
          continue;
        }
      }

      // Check brick hit
      const col = Math.floor((lx - GRID_OFFSET_X) / CELL_W);
      const row = Math.floor((ly - gridTopY) / CELL_H);
      if (col >= 0 && col < this.gridCols && row >= 0 && row < this.gridRows) {
        const idx = row * this.gridCols + col;
        const kind = this.brickKind[idx];
        if (kind !== BRICK_EMPTY) {
          this.removeLaser(i);
          if (kind === BRICK_STEEL || kind === BRICK_LOCKED_STEEL) {
            this.frameEvents.push({ type: 'steel_clink', x: lx, y: ly });
            this.spawnParticle(lx, ly, (this.nextRand() - 0.5) * 60, 40, 2.5, 0.2, COLOR_STEEL, 1);
          } else {
            this.damageBrick(idx, this.overchargeDamageMultiplier, false);
            if (!this.boss && this.bricksRemaining <= 0) {
              this.completeLevel();
              return;
            }
          }
          continue;
        }
      }
    }
  }

  private tryLaserHitBoss(lx: number, ly: number): boolean {
    const boss = this.boss!;
    const bp = boss.blueprint;

    // Check intact orbiting shields first
    if (bp.shieldCount > 0 && boss.shieldMask !== 0) {
      const stepAng = (Math.PI * 2) / bp.shieldCount;
      for (let s = 0; s < bp.shieldCount; s++) {
        if ((boss.shieldMask & (1 << s)) === 0) continue;
        const ang = boss.shieldAngle + s * stepAng;
        const sx = boss.x + Math.cos(ang) * bp.orbitRadius;
        const sy = boss.y + Math.sin(ang) * bp.orbitRadius;
        const dx = lx - sx;
        const dy = ly - sy;
        if (dx * dx + dy * dy <= (BOSS_SHIELD_RADIUS + 3) * (BOSS_SHIELD_RADIUS + 3)) {
          this.damageBossShield(s, 1, sx, sy);
          return true;
        }
      }
    }

    const dx = lx - boss.x;
    const dy = ly - boss.y;
    const r = bp.radius + 3;
    if (dx * dx + dy * dy <= r * r) {
      this.damageBossCore(this.overchargeDamageMultiplier, false);
      return true;
    }
    return false;
  }

  private updateOrbs(dt: number): void {
    const orbs = this.orbs;
    const halfW = this.paddleWidth * 0.5 + ORB_HIT_RADIUS;
    const pTop = PADDLE_Y - PADDLE_HEIGHT * 0.5 - ORB_HIT_RADIUS;
    const pBot = PADDLE_Y + PADDLE_HEIGHT * 0.5 + ORB_HIT_RADIUS * 0.5;

    for (let i = orbs.count - 1; i >= 0; i--) {
      orbs.y[i] += orbs.vy[i] * dt;
      orbs.age[i] += dt;
      const ox = orbs.x[i];
      const oy = orbs.y[i];

      if (oy > ARENA_HEIGHT + 16) {
        this.removeOrb(i);
        continue;
      }

      if (Math.abs(ox - this.paddleX) <= halfW && oy >= pTop && oy <= pBot) {
        const kind = CODE_TO_ORB_KIND[orbs.kindCode[i]];
        this.removeOrb(i);
        this.applyOrbCatch(kind, ox, PADDLE_Y - 12);
      }
    }
  }

  private applyOrbCatch(kind: OrbKind, x: number, y: number): void {
    if (isDebuffOrb(kind)) {
      if (this.settings.kidsAssist) {
        // Safety guard: debuffs never penalize in Kids Assist
        return;
      }
      this.frameEvents.push({ type: 'debuff_catch', kind, x, y });
      this.shakeIntensity = Math.max(this.shakeIntensity, 2.5);
      this.spawnBurstParticles(x, y, 6, COLOR_CRIMSON, 1);

      if (kind === 'shrink') {
        this.shrinkSec = 10;
        this.wideSec = 0;
        this.recomputePaddleWidth();
        this.spawnPopup(x, y, 'SHRINK!', '#E63946', false);
      } else if (kind === 'fast') {
        this.fastSec = 8;
        this.spawnPopup(x, y, 'SPEED UP!', '#E63946', false);
      } else if (kind === 'halve') {
        const targetCount = Math.max(1, Math.ceil(this.balls.count / 2));
        while (this.balls.count > targetCount) {
          this.removeBall(this.balls.count - 1);
        }
        this.overflowEnergy *= 0.5;
        this.syncOverchargeState(false);
        this.spawnPopup(x, y, 'HALVED!', '#E63946', true);
      }
      return;
    }

    this.frameEvents.push({ type: 'orb_catch', kind, x, y });
    this.spawnBurstParticles(x, y, 6, COLOR_CYAN, 1);

    switch (kind) {
      case 'plus3': {
        const speed = this.getTargetBallSpeed();
        const launchY = PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS - 2;
        let overflowed = 0;
        for (let k = -1; k <= 1; k++) {
          const ang = -Math.PI * 0.5 + k * 0.28;
          const spawned = this.spawnOrOverflowBall(
            this.paddleX + k * 6,
            launchY,
            Math.cos(ang) * speed,
            Math.sin(ang) * speed,
            6
          );
          if (!spawned) overflowed += 1;
        }
        this.spawnPopup(x, y, overflowed > 0 ? '+3 CHARGE!' : '+3 BALLS', '#4CC9F0', false);
        break;
      }
      case 'mul3':
        this.multiplyAllBalls(3);
        this.spawnPopup(x, y, 'x3 SWARM!', '#B8F2E6', true);
        break;
      case 'mul5':
        this.multiplyAllBalls(5);
        this.spawnPopup(x, y, 'x5 FRENZY!', '#F7D060', true);
        break;
      case 'wide':
        this.wideSec = 12;
        this.shrinkSec = 0;
        this.recomputePaddleWidth();
        this.spawnPopup(x, y, 'WIDE PADDLE', '#2EC4B6', false);
        break;
      case 'fire':
        this.fireSec = 7;
        for (let i = 0; i < this.balls.count; i++) {
          if (this.balls.fireSec[i] < 7) this.balls.fireSec[i] = 7;
        }
        this.spawnPopup(x, y, 'FIREBALL!', '#FF5A36', false);
        break;
      case 'laser':
        this.laserSec = 8;
        this.laserCooldown = 0.05;
        this.spawnPopup(x, y, 'TWIN LASER', '#FF9F1C', false);
        break;
      case 'mega':
        this.megaSec = 6;
        for (let i = 0; i < this.balls.count; i++) {
          if (this.balls.megaSec[i] < 6) this.balls.megaSec[i] = 6;
          this.balls.radius[i] = BALL_BASE_RADIUS * 1.6;
        }
        this.spawnPopup(x, y, 'MEGA BALL!', '#F5C518', true);
        break;
      case 'heart':
        if (this.hearts < this.maxHearts) {
          this.hearts += 1;
          this.spawnPopup(x, y, '+1 HEART', '#F28482', true);
        } else {
          this.addScore(500);
          this.spawnPopup(x, y, '+500 BONUS', '#F28482', false);
        }
        break;
    }
    this.updatePeakBalls();
  }

  private multiplyAllBalls(factor: 3 | 5): void {
    const prevCount = this.balls.count;
    if (prevCount === 0) return;

    const copiesPerBall = factor - 1;
    const baseSpread = factor === 3 ? 0.24 : 0.17;
    const b = this.balls;
    let totalOverflow = 0;

    for (let i = 0; i < prevCount; i++) {
      const bx = b.x[i];
      const by = b.y[i];
      const vx = b.vx[i];
      const vy = b.vy[i];
      const speed = Math.hypot(vx, vy) || this.getTargetBallSpeed();
      const baseAngle = Math.atan2(vy, vx);
      const fire = b.fireSec[i];
      const mega = b.megaSec[i];
      const rad = b.radius[i];
      const gCd = b.gateCd[i];
      const pCd = b.portalCd[i];

      for (let c = 0; c < copiesPerBall; c++) {
        if (b.count >= MAX_BALLS) {
          totalOverflow += 1;
          continue;
        }
        const side = (c & 1) === 0 ? 1 : -1;
        const ring = (c >> 1) + 1;
        const ang = baseAngle + side * ring * baseSpread;
        this.spawnBallRaw(
          bx,
          by,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          rad,
          fire,
          mega,
          pCd,
          gCd
        );
      }
    }

    if (totalOverflow > 0) {
      this.addOverflowEnergy(totalOverflow);
    }
    this.updatePeakBalls();
  }

  private spawnOrOverflowBall(
    x: number,
    y: number,
    vx: number,
    vy: number,
    overflowWeight = 1,
    portalCd = 0,
    gateCd = 0
  ): boolean {
    if (this.balls.count >= MAX_BALLS) {
      this.addOverflowEnergy(overflowWeight);
      return false;
    }
    const radius = this.megaSec > 0 ? BALL_BASE_RADIUS * 1.6 : BALL_BASE_RADIUS;
    this.spawnBallRaw(x, y, vx, vy, radius, this.fireSec, this.megaSec, portalCd, gateCd);
    this.updatePeakBalls();
    return true;
  }

  private addOverflowEnergy(amount: number): void {
    if (amount <= 0) return;
    this.overflowEnergy = Math.min(MAX_OVERFLOW_ENERGY, this.overflowEnergy + amount);
    this.syncOverchargeState(true);
  }

  private syncOverchargeState(emitUpgrade: boolean): void {
    const prevTier = this.overchargeTier;
    const next = computeOverchargeTier(this.overflowEnergy);
    this.overchargeTier = next.tier;
    this.overchargeProgress = next.progress;
    this.overchargeScoreMultiplier = next.scoreMultiplier;
    this.overchargeDamageMultiplier = next.damageMultiplier;

    if (next.tier !== prevTier) {
      const b = this.balls;
      for (let i = 0; i < b.count; i++) {
        b.tier[i] = next.tier;
      }
      if (emitUpgrade && next.tier > prevTier && next.tier > 0) {
        const tier = next.tier as 1 | 2 | 3;
        this.frameEvents.push({ type: 'overcharge_up', tier });
        const label = tier === 1 ? 'GOLD 2X!' : tier === 2 ? 'SOLAR 3X!' : 'NOVA 5X!';
        const color = tier === 1 ? '#F5C518' : tier === 2 ? '#FF9F1C' : '#FFF1C1';
        const rgba = tier === 1 ? COLOR_GOLD : tier === 2 ? COLOR_SOLAR : COLOR_NOVA;
        this.spawnPopup(ARENA_WIDTH * 0.5, 290, label, color, true);
        this.spawnShockwave(ARENA_WIDTH * 0.5, 290, 96, 0.4, rgba);
        this.shakeIntensity = Math.max(this.shakeIntensity, 2.5 + tier);
      }
    }
  }

  private updateBalls(dt: number): void {
    const b = this.balls;
    const targetSpeed = this.getTargetBallSpeed();
    const gridTopY = GRID_OFFSET_Y + this.brickOffsetY;
    const cols = this.gridCols;
    const rows = this.gridRows;
    const splitGates = this.level.splitGates;
    const splitGateLen = splitGates.length;
    const bumpers = this.bumpers;
    const bumperLen = bumpers.length;
    const wedges = this.level.wedges;
    const wedgeLen = wedges.length;
    const shutters = this.shutters;
    const shutterLen = shutters.length;
    const portals = this.level.portals;
    const portalLen = portals.length;
    const vortexes = this.level.vortexes;
    const vortexLen = vortexes.length;
    const fluxLanes = this.level.fluxLanes;
    const fluxLen = fluxLanes.length;
    const halfPaddleW = this.paddleWidth * 0.5;
    const paddleTop = PADDLE_Y - PADDLE_HEIGHT * 0.5;
    const paddleBot = PADDLE_Y + PADDLE_HEIGHT * 0.5;

    let i = 0;
    while (i < b.count) {
      let bx = b.x[i];
      let by = b.y[i];
      let vx = b.vx[i];
      let vy = b.vy[i];
      let r = b.radius[i];

      // Per-ball timers
      if (b.fireSec[i] > 0) {
        b.fireSec[i] = Math.max(0, b.fireSec[i] - dt);
      }
      if (b.megaSec[i] > 0) {
        b.megaSec[i] = Math.max(0, b.megaSec[i] - dt);
        if (b.megaSec[i] === 0 && this.megaSec === 0) {
          r = BALL_BASE_RADIUS;
          b.radius[i] = r;
        }
      } else if (this.megaSec > 0 && r < BALL_BASE_RADIUS * 1.5) {
        r = BALL_BASE_RADIUS * 1.6;
        b.radius[i] = r;
      } else if (this.megaSec === 0 && r > BALL_BASE_RADIUS + 0.1) {
        r = BALL_BASE_RADIUS;
        b.radius[i] = r;
      }

      if (b.portalCd[i] > 0) {
        b.portalCd[i] = Math.max(0, b.portalCd[i] - dt);
      }
      if (b.gateCd[i] > 0) {
        b.gateCd[i] = Math.max(0, b.gateCd[i] - dt);
      }

      // Record trail sample in fixed ring buffer
      const head = b.trailHead[i];
      const trailSlot = i * TRAIL_HISTORY + head;
      b.trailX[trailSlot] = bx;
      b.trailY[trailSlot] = by;
      b.trailHead[i] = (head + 1) % TRAIL_HISTORY;
      if (b.trailLen[i] < TRAIL_HISTORY) {
        b.trailLen[i] += 1;
      }

      // Normalize speed smoothly toward targetSpeed (allows temporary bumper surges)
      let speed = Math.hypot(vx, vy);
      if (speed < 1e-3) {
        vx = Math.cos(DEFAULT_AIM_ANGLE) * targetSpeed;
        vy = Math.sin(DEFAULT_AIM_ANGLE) * targetSpeed;
        speed = targetSpeed;
      } else if (Math.abs(speed - targetSpeed) > 1) {
        const nextSpeed =
          speed > targetSpeed
            ? Math.max(targetSpeed, speed - 70 * dt)
            : Math.min(targetSpeed, speed + 140 * dt);
        const scale = nextSpeed / speed;
        vx *= scale;
        vy *= scale;
        speed = nextSpeed;
      }

      // Smooth field forces: Vortexes
      for (let vIdx = 0; vIdx < vortexLen; vIdx++) {
        const v = vortexes[vIdx];
        const dx = v.x - bx;
        const dy = v.y - by;
        const distSq = dx * dx + dy * dy;
        const rSq = v.radius * v.radius;
        if (distSq < rSq && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / v.radius;
          const invD = 1 / dist;
          const rx = dx * invD;
          const ry = dy * invD;
          const tx = -ry;
          const ty = rx;
          vx += (rx * v.pullStrength + tx * v.swirlStrength) * falloff * dt;
          vy += (ry * v.pullStrength + ty * v.swirlStrength) * falloff * dt;
          const newSpd = Math.hypot(vx, vy);
          if (newSpd > 1e-3) {
            const s = speed / newSpd;
            vx *= s;
            vy *= s;
          }
        }
      }

      // Omni-Core Phase 3 built-in gravity pull
      if (this.boss && this.boss.hp > 0 && this.boss.blueprint.archetype === 'omni-core' && this.boss.phase === 3) {
        const dx = this.boss.x - bx;
        const dy = this.boss.y - by;
        const distSq = dx * dx + dy * dy;
        if (distSq < 130 * 130 && distSq > 16) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / 130;
          vx += (dx / dist) * 140 * falloff * dt;
          vy += (dy / dist) * 140 * falloff * dt;
          const newSpd = Math.hypot(vx, vy);
          if (newSpd > 1e-3) {
            const s = speed / newSpd;
            vx *= s;
            vy *= s;
          }
        }
      }

      // Smooth field forces: Flux Lanes
      for (let fIdx = 0; fIdx < fluxLen; fIdx++) {
        const f = fluxLanes[fIdx];
        if (bx >= f.x && bx <= f.x + f.width && by >= f.y && by <= f.y + f.height) {
          vx += f.forceX * dt;
          vy += f.forceY * dt;
          const newSpd = Math.hypot(vx, vy);
          const maxSpd = targetSpeed * 1.18;
          if (newSpd > maxSpd) {
            const s = maxSpd / newSpd;
            vx *= s;
            vy *= s;
          }
          speed = Math.hypot(vx, vy);
        }
      }

      // QoL Smart Homing toward final <=3 bricks after 8s idle
      if (this.homingActive) {
        const tx = this.homingTargetX - bx;
        const ty = this.homingTargetY - by;
        const dist = Math.hypot(tx, ty);
        if (dist > 4) {
          const desiredVx = (tx / dist) * speed;
          const desiredVy = (ty / dist) * speed;
          const steer = Math.min(1, 2.4 * dt);
          vx += (desiredVx - vx) * steer;
          vy += (desiredVy - vy) * steer;
          const newSpd = Math.hypot(vx, vy);
          if (newSpd > 1e-3) {
            const s = speed / newSpd;
            vx *= s;
            vy *= s;
          }
        }
      }

      // Sub-stepping anti-tunneling check
      const stepDist = speed * dt;
      const maxStepDist = 0.45 * r;
      let subSteps = stepDist > maxStepDist ? Math.ceil(stepDist / maxStepDist) : 1;
      if (subSteps > 6) subSteps = 6;
      const subDt = dt / subSteps;

      const isFire = b.fireSec[i] > 0 || this.fireSec > 0;
      const isMega = b.megaSec[i] > 0 || this.megaSec > 0;
      let ballRemoved = false;

      for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
        bx += vx * subDt;
        by += vy * subDt;

        // 1. Arena Walls
        let hitWall = false;
        if (bx - r < WALL_LEFT) {
          bx = WALL_LEFT + r;
          vx = Math.abs(vx);
          hitWall = true;
        } else if (bx + r > WALL_RIGHT) {
          bx = WALL_RIGHT - r;
          vx = -Math.abs(vx);
          hitWall = true;
        }
        if (by - r < WALL_TOP) {
          by = WALL_TOP + r;
          vy = Math.abs(vy);
          hitWall = true;
        }
        if (hitWall) {
          b.noHitBounces[i] += 1;
          if (b.noHitBounces[i] >= 6) {
            const curSpd = Math.hypot(vx, vy) || targetSpeed;
            if (Math.abs(vy) < curSpd * 0.35) {
              const dirY = by < ARENA_HEIGHT * 0.5 ? 1 : -1;
              vy = dirY * curSpd * 0.44;
              const remX = Math.sqrt(Math.max(1, curSpd * curSpd - vy * vy));
              vx = (vx >= 0 ? 1 : -1) * remX;
            } else {
              const ang = Math.atan2(vy, vx) + (this.nextRand() < 0.5 ? 0.24 : -0.24);
              vx = Math.cos(ang) * curSpd;
              vy = Math.sin(ang) * curSpd;
            }
            b.noHitBounces[i] = 0;
          }
        }

        // 2. Bottom pit check
        if (by - r > ARENA_HEIGHT) {
          this.removeBall(i);
          ballRemoved = true;
          break;
        }

        // 3. Paddle bounce
        if (
          vy > 0 &&
          by + r >= paddleTop &&
          by - r <= paddleBot &&
          bx + r >= this.paddleX - halfPaddleW &&
          bx - r <= this.paddleX + halfPaddleW
        ) {
          by = paddleTop - r;
          const offsetNorm = clamp((bx - this.paddleX) / halfPaddleW, -1, 1);
          const bounceAngle = -Math.PI * 0.5 + offsetNorm * 1.12;
          const bounceSpd = Math.max(targetSpeed, Math.hypot(vx, vy));
          vx = Math.cos(bounceAngle) * bounceSpd;
          vy = Math.sin(bounceAngle) * bounceSpd;
          this.paddleHitFlash = 0.14;
          this.frameEvents.push({ type: 'paddle_bounce', offsetNorm });
        }

        // 4. O(1) Spatial Grid Brick Collision
        const minColRaw = Math.floor((bx - r - GRID_OFFSET_X) / CELL_W);
        const maxColRaw = Math.floor((bx + r - GRID_OFFSET_X) / CELL_W);
        const minRowRaw = Math.floor((by - r - gridTopY) / CELL_H);
        const maxRowRaw = Math.floor((by + r - gridTopY) / CELL_H);

        const minCol = minColRaw < 0 ? 0 : minColRaw;
        const maxCol = maxColRaw >= cols ? cols - 1 : maxColRaw;
        const minRow = minRowRaw < 0 ? 0 : minRowRaw;
        const maxRow = maxRowRaw >= rows ? rows - 1 : maxRowRaw;

        if (minCol <= maxCol && minRow <= maxRow) {
          let bestIdx = -1;
          let bestCol = 0;
          let bestRow = 0;
          let bestDistSq = r * r;
          let bestCx = 0;
          let bestCy = 0;

          for (let row = minRow; row <= maxRow; row++) {
            const rowStart = row * cols;
            const cellTop = gridTopY + row * CELL_H;
            const cellBot = cellTop + CELL_H;
            const cy = by < cellTop ? cellTop : by > cellBot ? cellBot : by;
            const dy = by - cy;
            const dySq = dy * dy;
            if (dySq >= bestDistSq) continue;

            for (let col = minCol; col <= maxCol; col++) {
              const idx = rowStart + col;
              if (this.brickKind[idx] === BRICK_EMPTY) continue;
              const cellLeft = GRID_OFFSET_X + col * CELL_W;
              const cellRight = cellLeft + CELL_W;
              const cx = bx < cellLeft ? cellLeft : bx > cellRight ? cellRight : bx;
              const dx = bx - cx;
              const distSq = dx * dx + dySq;
              if (distSq < bestDistSq) {
                bestDistSq = distSq;
                bestIdx = idx;
                bestCol = col;
                bestRow = row;
                bestCx = cx;
                bestCy = cy;
              }
            }
          }

          if (bestIdx >= 0) {
            const hitKind = this.brickKind[bestIdx];
            const isSteelLike = hitKind === BRICK_STEEL || hitKind === BRICK_LOCKED_STEEL;
            const dmg = (isMega ? 10 : 1) * this.overchargeDamageMultiplier;

            // Determine whether ball pierces cleanly without bouncing
            const willPierce =
              hitKind === BRICK_GLASS ||
              isMega ||
              (isFire && !isSteelLike && (hitKind !== BRICK_ARMOR || this.brickHp[bestIdx] <= dmg));

            if (!willPierce) {
              let nx: number;
              let ny: number;
              let pen: number;

              if (bestDistSq > 1e-8) {
                const dist = Math.sqrt(bestDistSq);
                nx = (bx - bestCx) / dist;
                ny = (by - bestCy) / dist;
                pen = r - dist;
              } else {
                const cellLeft = GRID_OFFSET_X + bestCol * CELL_W;
                const cellRight = cellLeft + CELL_W;
                const cellTop = gridTopY + bestRow * CELL_H;
                const cellBot = cellTop + CELL_H;
                const oL = bx - cellLeft;
                const oR = cellRight - bx;
                const oT = by - cellTop;
                const oB = cellBot - by;
                if (oL <= oR && oL <= oT && oL <= oB) {
                  nx = -1;
                  ny = 0;
                  pen = oL + r;
                } else if (oR <= oT && oR <= oB) {
                  nx = 1;
                  ny = 0;
                  pen = oR + r;
                } else if (oT <= oB) {
                  nx = 0;
                  ny = -1;
                  pen = oT + r;
                } else {
                  nx = 0;
                  ny = 1;
                  pen = oB + r;
                }
              }

              // Prevent seam catches along flat solid walls
              if (Math.abs(nx) > 0.1 && Math.abs(ny) > 0.1) {
                if (nx < 0 && bestCol > 0 && this.brickKind[bestIdx - 1] !== BRICK_EMPTY) {
                  nx = 0;
                  ny = ny >= 0 ? 1 : -1;
                } else if (
                  nx > 0 &&
                  bestCol + 1 < cols &&
                  this.brickKind[bestIdx + 1] !== BRICK_EMPTY
                ) {
                  nx = 0;
                  ny = ny >= 0 ? 1 : -1;
                } else if (
                  ny < 0 &&
                  bestRow > 0 &&
                  this.brickKind[bestIdx - cols] !== BRICK_EMPTY
                ) {
                  ny = 0;
                  nx = nx >= 0 ? 1 : -1;
                } else if (
                  ny > 0 &&
                  bestRow + 1 < rows &&
                  this.brickKind[bestIdx + cols] !== BRICK_EMPTY
                ) {
                  ny = 0;
                  nx = nx >= 0 ? 1 : -1;
                }
              }

              bx += nx * (pen + 0.05);
              by += ny * (pen + 0.05);
              const dot = vx * nx + vy * ny;
              if (dot < 0) {
                vx -= 2 * dot * nx;
                vy -= 2 * dot * ny;
              }
            }

            if (isSteelLike && !isMega) {
              this.frameEvents.push({ type: 'steel_clink', x: bestCx, y: bestCy });
              if (this.particles.count < MAX_PARTICLES - 4) {
                this.spawnParticle(
                  bestCx,
                  bestCy,
                  (this.nextRand() - 0.5) * 90,
                  (this.nextRand() - 0.5) * 90,
                  2.4,
                  0.2,
                  COLOR_STEEL,
                  1
                );
              }
              b.noHitBounces[i] += 1;
              if (b.noHitBounces[i] >= 6) {
                const curSpd = Math.hypot(vx, vy) || targetSpeed;
                const ang = Math.atan2(vy, vx) + (this.nextRand() < 0.5 ? 0.28 : -0.28);
                vx = Math.cos(ang) * curSpd;
                vy = Math.sin(ang) * curSpd;
                b.noHitBounces[i] = 0;
              }
            } else {
              b.noHitBounces[i] = 0;
              const wasArmored =
                hitKind === BRICK_ARMOR ||
                hitKind === BRICK_REGEN ||
                hitKind === BRICK_CORE_SHIELD;
              this.damageBrick(bestIdx, dmg, isMega);

              // Tier 3 Nova Overcharge mini splash shockwave on armored bricks
              if (this.overchargeTier === 3 && wasArmored) {
                this.applyNovaSplash(bestCol, bestRow);
              }
              if (!this.boss && this.bricksRemaining <= 0) {
                b.x[i] = bx;
                b.y[i] = by;
                b.vx[i] = vx;
                b.vy[i] = vy;
                this.completeLevel();
                return;
              }
            }
          }
        }

        // 5. Split Gates
        if (splitGateLen > 0 && b.gateCd[i] <= 0) {
          for (let gIdx = 0; gIdx < splitGateLen; gIdx++) {
            const g = splitGates[gIdx];
            if (
              bx + r >= g.x &&
              bx - r <= g.x + g.width &&
              by + r >= g.y &&
              by - r <= g.y + g.height
            ) {
              b.gateCd[i] = 0.35;
              const extra = g.multiplier - 1;
              const curSpd = Math.hypot(vx, vy) || targetSpeed;
              const baseAng = Math.atan2(vy, vx);
              for (let c = 0; c < extra; c++) {
                const side = (c & 1) === 0 ? 1 : -1;
                const ang = baseAng + side * (0.18 + (c >> 1) * 0.12);
                this.spawnOrOverflowBall(
                  bx,
                  by,
                  Math.cos(ang) * curSpd,
                  Math.sin(ang) * curSpd,
                  2,
                  b.portalCd[i],
                  0.35
                );
              }
              this.frameEvents.push({
                type: 'split_gate',
                x: bx,
                y: by,
                multiplier: g.multiplier,
              });
              break;
            }
          }
        }

        // 6. Pinball Bumpers
        for (let bmIdx = 0; bmIdx < bumperLen; bmIdx++) {
          const bm = bumpers[bmIdx];
          const dx = bx - bm.def.x;
          const dy = by - bm.def.y;
          const minDist = r + bm.def.radius;
          const distSq = dx * dx + dy * dy;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            const nx = dist > 1e-4 ? dx / dist : 0;
            const ny = dist > 1e-4 ? dy / dist : -1;
            bx = bm.def.x + nx * (minDist + 0.5);
            by = bm.def.y + ny * (minDist + 0.5);
            const kickSpeed = Math.max(Math.hypot(vx, vy), targetSpeed * 1.2);
            vx = nx * kickSpeed;
            vy = ny * kickSpeed;
            bm.hitCount += 1;
            bm.pulseSec = 0.22;
            b.noHitBounces[i] = 0;
            this.addScore(bm.def.scoreBonus);

            let spawnedBall = false;
            if (bm.def.hitsToSpawnBall > 0 && bm.hitCount % bm.def.hitsToSpawnBall === 0) {
              const ang = Math.atan2(ny, nx) + 0.32;
              this.spawnOrOverflowBall(
                bm.def.x + Math.cos(ang) * (minDist + 2),
                bm.def.y + Math.sin(ang) * (minDist + 2),
                Math.cos(ang) * targetSpeed,
                Math.sin(ang) * targetSpeed,
                4
              );
              spawnedBall = true;
              this.spawnShockwave(bm.def.x, bm.def.y, bm.def.radius + 22, 0.28, COLOR_GOLD);
            }
            this.frameEvents.push({
              type: 'bumper_hit',
              x: bm.def.x,
              y: bm.def.y,
              spawnedBall,
            });
          }
        }

        // 7. 45-Degree Deflector Wedges
        for (let wIdx = 0; wIdx < wedgeLen; wIdx++) {
          const w = wedges[wIdx];
          const x0 = w.x;
          const y0 = w.y;
          const s = w.size;
          const x1 = x0 + s;
          const y1 = y0 + s;
          if (bx + r < x0 || bx - r > x1 || by + r < y0 || by - r > y1) {
            continue;
          }

          let ax: number, ay: number, bpx: number, bpy: number, cpx: number, cpy: number;
          let hnx: number, hny: number;
          let inside: boolean;

          if (w.corner === 'tl') {
            ax = x0;
            ay = y0;
            bpx = x1;
            bpy = y0;
            cpx = x0;
            cpy = y1;
            hnx = INV_SQRT2;
            hny = INV_SQRT2;
            inside = bx >= x0 && by >= y0 && bx - x0 + (by - y0) <= s;
          } else if (w.corner === 'tr') {
            ax = x1;
            ay = y0;
            bpx = x0;
            bpy = y0;
            cpx = x1;
            cpy = y1;
            hnx = -INV_SQRT2;
            hny = INV_SQRT2;
            inside = bx <= x1 && by >= y0 && x1 - bx + (by - y0) <= s;
          } else if (w.corner === 'bl') {
            ax = x0;
            ay = y1;
            bpx = x0;
            bpy = y0;
            cpx = x1;
            cpy = y1;
            hnx = INV_SQRT2;
            hny = -INV_SQRT2;
            inside = bx >= x0 && by <= y1 && bx - x0 + (y1 - by) <= s;
          } else {
            ax = x1;
            ay = y1;
            bpx = x1;
            bpy = y0;
            cpx = x0;
            cpy = y1;
            hnx = -INV_SQRT2;
            hny = -INV_SQRT2;
            inside = bx <= x1 && by <= y1 && x1 - bx + (y1 - by) <= s;
          }

          // Closest point on 3 edges: e0 = a->b, e1 = a->c, e2 = b->c (hypotenuse)
          let minEdgeDistSq = Infinity;
          let bestQx = bx;
          let bestQy = by;
          let bestEdge = 2;
          let bestT = 0.5;

          // Edge 0: a -> b
          {
            const ex = bpx - ax;
            const ey = bpy - ay;
            const lenSq = ex * ex + ey * ey;
            const t = clamp(((bx - ax) * ex + (by - ay) * ey) / lenSq, 0, 1);
            const qx = ax + ex * t;
            const qy = ay + ey * t;
            const dSq = (bx - qx) * (bx - qx) + (by - qy) * (by - qy);
            if (dSq < minEdgeDistSq) {
              minEdgeDistSq = dSq;
              bestQx = qx;
              bestQy = qy;
              bestEdge = 0;
              bestT = t;
            }
          }
          // Edge 1: a -> c
          {
            const ex = cpx - ax;
            const ey = cpy - ay;
            const lenSq = ex * ex + ey * ey;
            const t = clamp(((bx - ax) * ex + (by - ay) * ey) / lenSq, 0, 1);
            const qx = ax + ex * t;
            const qy = ay + ey * t;
            const dSq = (bx - qx) * (bx - qx) + (by - qy) * (by - qy);
            if (dSq < minEdgeDistSq) {
              minEdgeDistSq = dSq;
              bestQx = qx;
              bestQy = qy;
              bestEdge = 1;
              bestT = t;
            }
          }
          // Edge 2: b -> c (hypotenuse)
          {
            const ex = cpx - bpx;
            const ey = cpy - bpy;
            const lenSq = ex * ex + ey * ey;
            const t = clamp(((bx - bpx) * ex + (by - bpy) * ey) / lenSq, 0, 1);
            const qx = bpx + ex * t;
            const qy = bpy + ey * t;
            const dSq = (bx - qx) * (bx - qx) + (by - qy) * (by - qy);
            if (dSq < minEdgeDistSq) {
              minEdgeDistSq = dSq;
              bestQx = qx;
              bestQy = qy;
              bestEdge = 2;
              bestT = t;
            }
          }

          if (inside || minEdgeDistSq < r * r) {
            const dist = Math.sqrt(minEdgeDistSq);
            let nx: number;
            let ny: number;

            if (bestEdge === 2 && (inside || (bestT > 0.01 && bestT < 0.99))) {
              nx = hnx;
              ny = hny;
            } else if (!inside && dist > 1e-4) {
              nx = (bx - bestQx) / dist;
              ny = (by - bestQy) / dist;
            } else if (bestEdge === 0) {
              // Outward normal of edge a->b
              if (w.corner === 'tl' || w.corner === 'tr') {
                nx = 0;
                ny = -1;
              } else if (w.corner === 'bl') {
                nx = -1;
                ny = 0;
              } else {
                nx = 1;
                ny = 0;
              }
            } else {
              // Outward normal of edge a->c
              if (w.corner === 'tl') {
                nx = -1;
                ny = 0;
              } else if (w.corner === 'tr') {
                nx = 1;
                ny = 0;
              } else {
                nx = 0;
                ny = 1;
              }
            }

            const push = inside ? dist + r + 0.2 : r - dist + 0.1;
            bx += nx * push;
            by += ny * push;
            const dot = vx * nx + vy * ny;
            if (dot < 0) {
              vx -= 2 * dot * nx;
              vy -= 2 * dot * ny;
            }
            this.frameEvents.push({ type: 'steel_clink', x: bestQx, y: bestQy });
          }
        }

        // 8. Sliding Steel Shutters
        for (let shIdx = 0; shIdx < shutterLen; shIdx++) {
          const sh = shutters[shIdx];
          const sx0 = sh.currentX;
          const sy0 = sh.currentY;
          const sx1 = sx0 + sh.def.width;
          const sy1 = sy0 + sh.def.height;
          const cx = bx < sx0 ? sx0 : bx > sx1 ? sx1 : bx;
          const cy = by < sy0 ? sy0 : by > sy1 ? sy1 : by;
          const dx = bx - cx;
          const dy = by - cy;
          const distSq = dx * dx + dy * dy;
          if (distSq < r * r) {
            let nx: number;
            let ny: number;
            let pen: number;
            if (distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              nx = dx / dist;
              ny = dy / dist;
              pen = r - dist;
            } else {
              nx = 0;
              ny = by < (sy0 + sy1) * 0.5 ? -1 : 1;
              pen = r;
            }
            bx += nx * (pen + 0.2);
            by += ny * (pen + 0.2);
            const dot = vx * nx + vy * ny;
            if (dot < 0) {
              vx -= 2 * dot * nx;
              vy -= 2 * dot * ny;
            }
            b.noHitBounces[i] += 1;
            this.frameEvents.push({ type: 'steel_clink', x: cx, y: cy });
          }
        }

        // 9. Wormhole Portals
        if (portalLen > 0 && b.portalCd[i] <= 0) {
          for (let pIdx = 0; pIdx < portalLen; pIdx++) {
            const p = portals[pIdx];
            const hitR = p.radius + r;
            const hitRSq = hitR * hitR;

            const daX = bx - p.ax;
            const daY = by - p.ay;
            if (daX * daX + daY * daY <= hitRSq) {
              const curSpd = Math.hypot(vx, vy) || targetSpeed;
              const baseAng = Math.atan2(vy, vx);
              const exitOffset = p.radius + r + 1.5;
              if (p.duplicate) {
                const ang1 = baseAng - 0.12;
                const ang2 = baseAng + 0.22;
                vx = Math.cos(ang1) * curSpd;
                vy = Math.sin(ang1) * curSpd;
                bx = p.bx + Math.cos(ang1) * exitOffset;
                by = p.by + Math.sin(ang1) * exitOffset;
                b.portalCd[i] = 0.4;
                this.spawnOrOverflowBall(
                  p.bx + Math.cos(ang2) * exitOffset,
                  p.by + Math.sin(ang2) * exitOffset,
                  Math.cos(ang2) * curSpd,
                  Math.sin(ang2) * curSpd,
                  3,
                  0.4,
                  b.gateCd[i]
                );
              } else {
                bx = p.bx + (vx / curSpd) * exitOffset;
                by = p.by + (vy / curSpd) * exitOffset;
                b.portalCd[i] = 0.4;
              }
              this.frameEvents.push({
                type: 'portal_warp',
                x: p.bx,
                y: p.by,
                duplicated: p.duplicate,
              });
              break;
            }

            const dbX = bx - p.bx;
            const dbY = by - p.by;
            if (dbX * dbX + dbY * dbY <= hitRSq) {
              const curSpd = Math.hypot(vx, vy) || targetSpeed;
              const baseAng = Math.atan2(vy, vx);
              const exitOffset = p.radius + r + 1.5;
              if (p.duplicate) {
                const ang1 = baseAng - 0.12;
                const ang2 = baseAng + 0.22;
                vx = Math.cos(ang1) * curSpd;
                vy = Math.sin(ang1) * curSpd;
                bx = p.ax + Math.cos(ang1) * exitOffset;
                by = p.ay + Math.sin(ang1) * exitOffset;
                b.portalCd[i] = 0.4;
                this.spawnOrOverflowBall(
                  p.ax + Math.cos(ang2) * exitOffset,
                  p.ay + Math.sin(ang2) * exitOffset,
                  Math.cos(ang2) * curSpd,
                  Math.sin(ang2) * curSpd,
                  3,
                  0.4,
                  b.gateCd[i]
                );
              } else {
                bx = p.ax + (vx / curSpd) * exitOffset;
                by = p.ay + (vy / curSpd) * exitOffset;
                b.portalCd[i] = 0.4;
              }
              this.frameEvents.push({
                type: 'portal_warp',
                x: p.ax,
                y: p.ay,
                duplicated: p.duplicate,
              });
              break;
            }
          }
        }

        // 10. Boss Orbiting Shields & Core
        if (this.boss && this.boss.hp > 0) {
          const boss = this.boss;
          const bp = boss.blueprint;

          // Check orbiting shields
          if (bp.shieldCount > 0 && boss.shieldMask !== 0) {
            const stepAng = (Math.PI * 2) / bp.shieldCount;
            for (let s = 0; s < bp.shieldCount; s++) {
              if ((boss.shieldMask & (1 << s)) === 0) continue;
              const ang = boss.shieldAngle + s * stepAng;
              const sx = boss.x + Math.cos(ang) * bp.orbitRadius;
              const sy = boss.y + Math.sin(ang) * bp.orbitRadius;
              const dx = bx - sx;
              const dy = by - sy;
              const minD = r + BOSS_SHIELD_RADIUS;
              const distSq = dx * dx + dy * dy;
              if (distSq < minD * minD) {
                const dist = Math.sqrt(distSq);
                const nx = dist > 1e-4 ? dx / dist : Math.cos(ang);
                const ny = dist > 1e-4 ? dy / dist : Math.sin(ang);
                if (!isMega) {
                  bx = sx + nx * (minD + 0.5);
                  by = sy + ny * (minD + 0.5);
                  const dot = vx * nx + vy * ny;
                  if (dot < 0) {
                    vx -= 2 * dot * nx;
                    vy -= 2 * dot * ny;
                  }
                  if (bp.archetype === 'tilt-kingpin') {
                    const kick = Math.max(Math.hypot(vx, vy), targetSpeed * 1.18);
                    vx = nx * kick;
                    vy = ny * kick;
                  }
                }
                const shieldDmg = (isMega ? 10 : 1) * this.overchargeDamageMultiplier;
                this.damageBossShield(s, shieldDmg, sx, sy);
                b.noHitBounces[i] = 0;
                break;
              }
            }
          }

          // Check Boss Core
          const dx = bx - boss.x;
          const dy = by - boss.y;
          const minD = r + bp.radius;
          const distSq = dx * dx + dy * dy;
          if (distSq < minD * minD) {
            const dist = Math.sqrt(distSq);
            const nx = dist > 1e-4 ? dx / dist : 0;
            const ny = dist > 1e-4 ? dy / dist : 1;
            bx = boss.x + nx * (minD + 0.6);
            by = boss.y + ny * (minD + 0.6);
            const dot = vx * nx + vy * ny;
            if (dot < 0) {
              vx -= 2 * dot * nx;
              vy -= 2 * dot * ny;
            }
            b.noHitBounces[i] = 0;
            const coreDmg = (isMega ? 3 : 1) * this.overchargeDamageMultiplier;
            this.damageBossCore(coreDmg, isMega);
            if (this.phase !== 'playing') {
              b.x[i] = bx;
              b.y[i] = by;
              b.vx[i] = vx;
              b.vy[i] = vy;
              return;
            }
          }
        }
      }

      if (!ballRemoved) {
        b.x[i] = bx;
        b.y[i] = by;
        b.vx[i] = vx;
        b.vy[i] = vy;
        i += 1;
      }
    }
  }

  private damageBossShield(shieldIndex: number, dmg: number, sx: number, sy: number): void {
    const boss = this.boss;
    if (!boss) return;
    this.timeSinceLastBrickHit = 0;
    this.bossShieldHp[shieldIndex] -= dmg;
    if (this.bossShieldHp[shieldIndex] <= 0) {
      boss.shieldMask &= ~(1 << shieldIndex);
      this.addScore(120);
      this.spawnBurstParticles(sx, sy, 8, COLOR_SOLAR, 1);
      this.spawnShockwave(sx, sy, 24, 0.28, COLOR_SOLAR);
      this.frameEvents.push({
        type: 'brick_break',
        x: sx,
        y: sy,
        segmentIndex: this.level.segmentIndex,
        combo: this.comboCount + 1,
      });
    } else {
      this.spawnParticle(sx, sy, (this.nextRand() - 0.5) * 80, (this.nextRand() - 0.5) * 80, 2.5, 0.2, COLOR_WHITE, 1);
      this.frameEvents.push({
        type: 'brick_hit',
        x: sx,
        y: sy,
        segmentIndex: this.level.segmentIndex,
        combo: this.comboCount + 1,
      });
    }
  }

  private damageBossCore(dmg: number, isMega: boolean): void {
    const boss = this.boss;
    if (!boss || boss.hp <= 0 || boss.invulnSec > 0) return;

    this.timeSinceLastBrickHit = 0;
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlashSec = 0.14;
    this.addScore(isMega ? 150 : 60);

    // Titan Press gets pushed upward slightly on every hit
    if (boss.blueprint.archetype === 'titan-press') {
      boss.y = Math.max(boss.blueprint.y - 24, boss.y - 3.5);
    }

    const hpRatio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
    this.frameEvents.push({ type: 'boss_hit', hpRatio });
    this.spawnBurstParticles(boss.x, boss.y, 4, COLOR_GOLD, 1);

    if (boss.hp <= 0) {
      this.defeatBoss();
      return;
    }

    // Phase transitions at 66% and 33% HP
    let nextPhase: 1 | 2 | 3 = boss.phase;
    if (hpRatio <= 0.33 && boss.phase < 3) {
      nextPhase = 3;
    } else if (hpRatio <= 0.66 && boss.phase < 2) {
      nextPhase = 2;
    }

    if (nextPhase !== boss.phase) {
      boss.phase = nextPhase;
      boss.invulnSec = 0.45;
      const bp = boss.blueprint;
      if (bp.shieldCount > 0) {
        boss.shieldMask = (1 << Math.min(16, bp.shieldCount)) - 1;
        const shieldHp = Math.max(2, Math.round(bp.maxHp * 0.08));
        for (let s = 0; s < Math.min(16, bp.shieldCount); s++) {
          this.bossShieldHp[s] = shieldHp;
        }
      }
      this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
      this.spawnShockwave(boss.x, boss.y, bp.radius + 48, 0.42, COLOR_GOLD);
      this.spawnPopup(boss.x, boss.y - bp.radius - 10, `PHASE ${nextPhase}!`, '#F5C518', true);
      this.frameEvents.push({ type: 'boss_phase', phase: nextPhase });

      // Drop a momentum orb on phase break
      this.spawnOrb(boss.x, boss.y + bp.radius, nextPhase === 2 ? 'plus3' : 'fire');
    }
  }

  private defeatBoss(): void {
    const boss = this.boss!;
    this.bossShots.count = 0;

    // Dramatically shatter all remaining destructible bricks
    const cols = this.gridCols;
    const total = cols * this.gridRows;
    for (let idx = 0; idx < total; idx++) {
      const kind = this.brickKind[idx];
      if (isDestructibleKind(kind)) {
        this.brickKind[idx] = BRICK_EMPTY;
        this.brickHp[idx] = 0;
        this.markBrickDirty(idx);
        this.bricksBrokenInLevel += 1;
        this.bricksBrokenInRun += 1;
        if (this.particles.count < MAX_PARTICLES - 2) {
          const col = idx % cols;
          const row = (idx - col) / cols;
          const cx = GRID_OFFSET_X + (col + 0.5) * CELL_W;
          const cy = GRID_OFFSET_Y + this.brickOffsetY + (row + 0.5) * CELL_H;
          this.spawnParticle(
            cx,
            cy,
            (this.nextRand() - 0.5) * 160,
            (this.nextRand() - 0.5) * 160 - 40,
            3.5,
            0.55,
            COLOR_GOLD,
            0
          );
        }
      }
    }
    this.bricksRemaining = 0;

    this.addScore(1500 * (this.level.segmentIndex + 1));
    this.shakeIntensity = 6;
    this.spawnShockwave(boss.x, boss.y, 130, 0.55, COLOR_GOLD);
    this.spawnShockwave(boss.x, boss.y, 85, 0.4, COLOR_WHITE);
    this.spawnPopup(boss.x, boss.y, 'BOSS DEFEATED!', '#F5C518', true);
    this.frameEvents.push({ type: 'boss_defeat', segmentIndex: this.level.segmentIndex });
    this.completeLevel();
  }

  private damageBrick(idx: number, dmg: number, allowSteelCrush: boolean): void {
    const kind = this.brickKind[idx];
    if (kind === BRICK_EMPTY) return;

    const isSteelLike = kind === BRICK_STEEL || kind === BRICK_LOCKED_STEEL;
    if (isSteelLike && !allowSteelCrush) return;

    const col = idx % this.gridCols;
    const row = (idx - col) / this.gridCols;
    const cx = GRID_OFFSET_X + (col + 0.5) * CELL_W;
    const cy = GRID_OFFSET_Y + this.brickOffsetY + (row + 0.5) * CELL_H;

    this.timeSinceLastBrickHit = 0;
    this.comboCount += 1;
    this.comboDecayTimer = 2.0;

    if (isSteelLike) {
      // Crushed by Mega Ball!
      this.brickKind[idx] = BRICK_EMPTY;
      this.brickHp[idx] = 0;
      this.markBrickDirty(idx);
      this.addScore(brickBaseScore(kind));
      this.spawnBrickShards(cx, cy, COLOR_STEEL);
      this.frameEvents.push({
        type: 'brick_break',
        x: cx,
        y: cy,
        segmentIndex: this.level.segmentIndex,
        combo: this.comboCount,
      });
      return;
    }

    const remainingHp = this.brickHp[idx] - dmg;
    if (remainingHp > 0) {
      this.brickHp[idx] = remainingHp;
      if (kind === BRICK_REGEN) {
        this.brickRegenTimer[idx] = REGEN_DELAY_SEC;
      }
      this.markBrickDirty(idx);
      this.addScore(5);
      this.frameEvents.push({
        type: 'brick_hit',
        x: cx,
        y: cy,
        segmentIndex: this.level.segmentIndex,
        combo: this.comboCount,
      });
      return;
    }

    // Brick destroyed!
    this.destroyBrickCell(idx, cx, cy, kind, true);
  }

  private destroyBrickCell(
    idx: number,
    cx: number,
    cy: number,
    kind: number,
    allowOrbAndChain: boolean
  ): void {
    this.brickKind[idx] = BRICK_EMPTY;
    this.brickHp[idx] = 0;
    this.brickRegenTimer[idx] = 0;
    this.markBrickDirty(idx);

    if (isDestructibleKind(kind)) {
      if (this.bricksRemaining > 0) {
        this.bricksRemaining -= 1;
      }
      this.bricksBrokenInLevel += 1;
      this.bricksBrokenInRun += 1;
      this.bricksBrokenSinceDrop += 1;
    }

    this.addScore(brickBaseScore(kind));
    this.spawnBrickShards(cx, cy, brickParticleColor(kind));
    this.frameEvents.push({
      type: 'brick_break',
      x: cx,
      y: cy,
      segmentIndex: this.level.segmentIndex,
      combo: this.comboCount,
      isGlass: kind === BRICK_GLASS ? true : undefined,
    });

    if (kind === BRICK_KEY_BOMB) {
      if (this.remainingKeys > 0) this.remainingKeys -= 1;
    } else if (kind === BRICK_SWITCH) {
      if (this.remainingSwitches > 0) this.remainingSwitches -= 1;
    }

    // Segment 8 Chaos Citadel Overdrive Fever
    if (this.level.segmentIndex === 7 && this.feverSec <= 0) {
      this.feverProgress += 1;
      if (this.feverProgress >= FEVER_TRIGGER_BRICKS) {
        this.feverProgress = 0;
        this.feverSec = 6.0;
        this.fireSec = Math.max(this.fireSec, 5.0);
        for (let i = 0; i < this.balls.count; i++) {
          if (this.balls.fireSec[i] < 5.0) this.balls.fireSec[i] = 5.0;
        }
        this.multiplyAllBalls(3);
        this.spawnPopup(ARENA_WIDTH * 0.5, 250, 'OVERDRIVE FEVER!', '#FFB703', true);
        this.spawnShockwave(ARENA_WIDTH * 0.5, 250, 110, 0.45, COLOR_GOLD);
      }
    }

    if (!allowOrbAndChain) {
      return;
    }

    // Trigger Key Bomb or TNT blast chain
    if (kind === BRICK_KEY_BOMB || kind === BRICK_TNT) {
      this.triggerChainBlast(idx, kind, cx, cy);
    }

    // Check switch / key unlock condition
    if (
      kind === BRICK_SWITCH &&
      this.hadSwitches &&
      this.remainingSwitches === 0 &&
      !this.lockedSteelUnlocked
    ) {
      this.unlockLockedSteel(cx, cy);
    } else if (
      kind === BRICK_KEY_BOMB &&
      this.hadKeys &&
      this.remainingKeys === 0 &&
      this.remainingSwitches === 0 &&
      !this.lockedSteelUnlocked
    ) {
      this.unlockLockedSteel(cx, cy);
    }

    // Economy orb drop check
    const orbKind = this.economyBag.shouldDropOrb(
      this.bricksBrokenSinceDrop,
      this.balls.count,
      this.orbs.count,
      this.hearts,
      this.maxHearts,
      this.mode === 'campaign'
    );
    if (orbKind) {
      this.bricksBrokenSinceDrop = 0;
      this.spawnOrb(cx, cy, orbKind);
    }
  }

  private triggerChainBlast(originIdx: number, originKind: number, originX: number, originY: number): void {
    this.blastEpoch += 1;
    if (this.blastEpoch >= 65535) {
      this.blastVisited.fill(0);
      this.blastEpoch = 1;
    }
    const epoch = this.blastEpoch;

    let head = 0;
    let tail = 0;
    this.blastQueueIdx[tail] = originIdx;
    this.blastQueueKind[tail] = originKind;
    tail += 1;
    this.blastVisited[originIdx] = epoch;

    const cols = this.gridCols;
    const rows = this.gridRows;
    const gridTopY = GRID_OFFSET_Y + this.brickOffsetY;
    let chainDestroyed = 1;
    let tntTriggered = originKind === BRICK_TNT ? 1 : 0;

    while (head < tail) {
      const srcIdx = this.blastQueueIdx[head];
      const srcKind = this.blastQueueKind[head];
      head += 1;

      const srcCol = srcIdx % cols;
      const srcRow = (srcIdx - srcCol) / cols;
      const srcX = GRID_OFFSET_X + (srcCol + 0.5) * CELL_W;
      const srcY = gridTopY + (srcRow + 0.5) * CELL_H;
      const radius = srcKind === BRICK_KEY_BOMB ? 2.8 : 2.3;
      const rSq = radius * radius;
      const rInt = Math.ceil(radius);

      this.spawnShockwave(
        srcX,
        srcY,
        radius * CELL_W,
        0.32,
        srcKind === BRICK_KEY_BOMB ? COLOR_GOLD : COLOR_FIRE
      );

      const minC = Math.max(0, srcCol - rInt);
      const maxC = Math.min(cols - 1, srcCol + rInt);
      const minR = Math.max(0, srcRow - rInt);
      const maxR = Math.min(rows - 1, srcRow + rInt);

      for (let nr = minR; nr <= maxR; nr++) {
        const dr = nr - srcRow;
        const drSq = dr * dr;
        const rowStart = nr * cols;
        for (let nc = minC; nc <= maxC; nc++) {
          const dc = nc - srcCol;
          if (dc * dc + drSq > rSq) continue;

          const nIdx = rowStart + nc;
          const nKind = this.brickKind[nIdx];
          if (!isDestructibleKind(nKind)) continue;

          const nx = GRID_OFFSET_X + (nc + 0.5) * CELL_W;
          const ny = gridTopY + (nr + 0.5) * CELL_H;

          // Blast deals heavy 3 damage (instantly triggers adjacent TNT/Key Bombs)
          const instantChain = nKind === BRICK_TNT || nKind === BRICK_KEY_BOMB;
          const nextHp = instantChain ? 0 : this.brickHp[nIdx] - 3;

          if (nextHp <= 0) {
            this.destroyBrickCell(nIdx, nx, ny, nKind, false);
            chainDestroyed += 1;
            if (instantChain && this.blastVisited[nIdx] !== epoch) {
              this.blastVisited[nIdx] = epoch;
              this.blastQueueIdx[tail] = nIdx;
              this.blastQueueKind[tail] = nKind;
              tail += 1;
              if (nKind === BRICK_TNT) {
                tntTriggered += 1;
              }
            }
          } else {
            this.brickHp[nIdx] = nextHp;
            if (nKind === BRICK_REGEN) {
              this.brickRegenTimer[nIdx] = REGEN_DELAY_SEC;
            }
            this.markBrickDirty(nIdx);
          }
        }
      }
    }

    this.shakeIntensity = Math.max(this.shakeIntensity, Math.min(6, 2.2 + chainDestroyed * 0.14));
    this.frameEvents.push({
      type: 'tnt_explode',
      x: originX,
      y: originY,
      chainSize: chainDestroyed,
    });

    // TNT cascade bonus orb drop every 10-brick chain
    if (tntTriggered > 0 && chainDestroyed >= 10) {
      const bonusOrbs = Math.min(3, Math.floor(chainDestroyed / 10));
      for (let k = 0; k < bonusOrbs; k++) {
        const dropKind: OrbKind = (k & 1) === 0 ? 'plus3' : 'mul3';
        this.spawnOrb(originX + (k - (bonusOrbs - 1) * 0.5) * 18, originY, dropKind);
      }
      this.spawnPopup(originX, originY - 10, `CHAIN ${chainDestroyed}!`, '#FFF1C1', true);
    }

    // Unlock locked steel if blast cleared remaining keys/switches
    if (!this.lockedSteelUnlocked && (this.hadKeys || this.hadSwitches)) {
      const switchesCleared = this.hadSwitches && this.remainingSwitches === 0;
      const keysCleared = this.hadKeys && this.remainingKeys === 0 && this.remainingSwitches === 0;
      if (switchesCleared || keysCleared) {
        this.unlockLockedSteel(originX, originY);
      }
    }
  }

  private unlockLockedSteel(originX: number, originY: number): void {
    let unlockedCount = 0;
    const cols = this.gridCols;
    const total = cols * this.gridRows;
    const gridTopY = GRID_OFFSET_Y + this.brickOffsetY;

    for (let idx = 0; idx < total; idx++) {
      if (this.brickKind[idx] === BRICK_LOCKED_STEEL) {
        this.brickKind[idx] = BRICK_EMPTY;
        this.brickHp[idx] = 0;
        this.markBrickDirty(idx);
        unlockedCount += 1;
        if (this.particles.count < MAX_PARTICLES - 2) {
          const col = idx % cols;
          const row = (idx - col) / cols;
          const cx = GRID_OFFSET_X + (col + 0.5) * CELL_W;
          const cy = gridTopY + (row + 0.5) * CELL_H;
          this.spawnParticle(
            cx,
            cy,
            (this.nextRand() - 0.5) * 110,
            -40 - this.nextRand() * 60,
            3.2,
            0.45,
            COLOR_GOLD,
            1
          );
        }
      }
    }

    this.lockedSteelUnlocked = true;
    if (unlockedCount > 0) {
      this.spawnShockwave(originX, originY, 72, 0.38, COLOR_GOLD);
      this.spawnPopup(originX, originY - 12, 'VAULT UNLOCKED!', '#F5C518', true);
      this.frameEvents.push({ type: 'key_unlock', x: originX, y: originY });
    }
  }

  private applyNovaSplash(col: number, row: number): void {
    const cols = this.gridCols;
    const rows = this.gridRows;
    const cx = GRID_OFFSET_X + (col + 0.5) * CELL_W;
    const cy = GRID_OFFSET_Y + this.brickOffsetY + (row + 0.5) * CELL_H;
    this.spawnShockwave(cx, cy, CELL_W * 1.8, 0.22, COLOR_NOVA);

    if (col > 0) {
      const idx = row * cols + (col - 1);
      if (isDestructibleKind(this.brickKind[idx])) this.damageBrick(idx, 2, false);
    }
    if (col + 1 < cols) {
      const idx = row * cols + (col + 1);
      if (isDestructibleKind(this.brickKind[idx])) this.damageBrick(idx, 2, false);
    }
    if (row > 0) {
      const idx = (row - 1) * cols + col;
      if (isDestructibleKind(this.brickKind[idx])) this.damageBrick(idx, 2, false);
    }
    if (row + 1 < rows) {
      const idx = (row + 1) * cols + col;
      if (isDestructibleKind(this.brickKind[idx])) this.damageBrick(idx, 2, false);
    }
  }

  private handleAllBallsLost(): void {
    this.hearts -= 1;
    this.heartsLostOnLevel += 1;
    this.streak = 0;
    this.frameEvents.push({
      type: 'heart_lost',
      heartsRemaining: Math.max(0, this.hearts),
    });

    if (this.hearts <= 0) {
      this.triggerGameOver('balls_lost');
      return;
    }

    // Reset temporary buffs and return to aiming with 1 fresh ball
    this.wideSec = 0;
    this.shrinkSec = 0;
    this.laserSec = 0;
    this.fastSec = 0;
    this.fireSec = 0;
    this.megaSec = 0;
    this.feverSec = 0;
    this.overflowEnergy = 0;
    this.syncOverchargeState(false);
    this.orbs.count = 0;
    this.lasers.count = 0;
    this.bossShots.count = 0;
    this.recomputePaddleWidth();

    this.phase = 'aiming';
    this.pendingLaunchBalls = 1;
    this.aimAngleRad = DEFAULT_AIM_ANGLE;
    this.parkAimingBall();
  }

  private completeLevel(): void {
    const remainingBalls = this.balls.count;
    const swarmClearBonus = remainingBalls >= 100;
    if (swarmClearBonus) {
      const bonus = 1000 + remainingBalls * 5;
      this.levelScore += bonus;
      this.score += bonus;
      this.nextLaunchBalls = 2;
      this.spawnPopup(ARENA_WIDTH * 0.5, 220, 'SWARM BONUS!', '#F5C518', true);
    } else {
      this.nextLaunchBalls = 1;
    }

    this.streak += 1;
    this.levelsClearedInRun += 1;

    const hitTarget =
      this.elapsedSec <= this.level.parTimeSec ||
      this.peakBallsInLevel >= this.level.starSwarmTarget;
    let starsEarned = 1;
    if (hitTarget) {
      starsEarned = this.heartsLostOnLevel === 0 ? 3 : 2;
    }

    const segmentCompleted = this.level.levelInSegment === LEVELS_PER_SEGMENT - 1;
    const campaignCompleted = segmentCompleted && this.level.segmentIndex === TOTAL_SEGMENTS - 1;

    this.phase = segmentCompleted ? 'segment_victory' : 'level_clear';

    const summary: BlitzLevelClearSummary = {
      levelId: this.level.id,
      segmentIndex: this.level.segmentIndex,
      levelInSegment: this.level.levelInSegment,
      starsEarned,
      elapsedSec: this.elapsedSec,
      parTimeSec: this.level.parTimeSec,
      peakBalls: this.peakBallsInLevel,
      remainingBalls,
      swarmClearBonus,
      levelScore: this.levelScore,
      runScore: this.score,
      heartsRemaining: this.hearts,
      streak: this.streak,
      segmentCompleted,
      campaignCompleted,
      bricksBroken: this.bricksBrokenInLevel,
    };

    this.lastClearSummary = summary;
    this.frameEvents.push({ type: 'level_clear', summary });
  }

  private triggerGameOver(reason: 'balls_lost' | 'wall_breached'): void {
    this.phase = 'game_over';
    this.hearts = 0;
    this.nextLaunchBalls = 1;
    const summary: BlitzGameOverSummary = {
      mode: this.mode,
      segmentIndex: this.level.segmentIndex,
      levelInSegment: this.level.levelInSegment,
      levelId: this.level.id,
      reason,
      runScore: this.score,
      peakBalls: this.peakBallsInRun,
      totalBricksBroken: this.bricksBrokenInRun,
      levelsClearedInRun: this.levelsClearedInRun,
    };
    this.lastGameOverSummary = summary;
    this.frameEvents.push({ type: 'game_over', summary });
  }

  private addScore(basePoints: number): void {
    const pts = Math.round(basePoints * this.overchargeScoreMultiplier * this.getStreakMultiplier());
    this.levelScore += pts;
    this.score += pts;
  }

  private updatePeakBalls(): void {
    if (this.balls.count > this.peakBallsInLevel) {
      this.peakBallsInLevel = this.balls.count;
    }
    if (this.balls.count > this.peakBallsInRun) {
      this.peakBallsInRun = this.balls.count;
    }
  }

  private markBrickDirty(idx: number): void {
    if (this.dirtyBrickSeen[idx] === 0 && this.dirtyBrickCount < GRID_CELL_COUNT) {
      this.dirtyBrickSeen[idx] = 1;
      this.dirtyBrickCells[this.dirtyBrickCount++] = idx;
    }
  }

  // ============================================================================
  // Zero-Allocation SoA Pool Spawn & O(1) Swap-Remove Helpers
  // ============================================================================

  private spawnBallRaw(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    fireSec: number,
    megaSec: number,
    portalCd: number,
    gateCd: number
  ): void {
    const b = this.balls;
    if (b.count >= MAX_BALLS) return;
    const i = b.count++;
    b.x[i] = x;
    b.y[i] = y;
    b.vx[i] = vx;
    b.vy[i] = vy;
    b.radius[i] = radius;
    b.tier[i] = this.overchargeTier;
    b.fireSec[i] = fireSec;
    b.megaSec[i] = megaSec;
    b.portalCd[i] = portalCd;
    b.gateCd[i] = gateCd;
    b.noHitBounces[i] = 0;
    b.trailHead[i] = 0;
    b.trailLen[i] = 0;
  }

  private removeBall(idx: number): void {
    const b = this.balls;
    const last = b.count - 1;
    if (idx !== last) {
      b.x[idx] = b.x[last];
      b.y[idx] = b.y[last];
      b.vx[idx] = b.vx[last];
      b.vy[idx] = b.vy[last];
      b.radius[idx] = b.radius[last];
      b.tier[idx] = b.tier[last];
      b.fireSec[idx] = b.fireSec[last];
      b.megaSec[idx] = b.megaSec[last];
      b.portalCd[idx] = b.portalCd[last];
      b.gateCd[idx] = b.gateCd[last];
      b.noHitBounces[idx] = b.noHitBounces[last];
      b.trailHead[idx] = b.trailHead[last];
      b.trailLen[idx] = b.trailLen[last];
      const dstBase = idx * TRAIL_HISTORY;
      const srcBase = last * TRAIL_HISTORY;
      for (let k = 0; k < TRAIL_HISTORY; k++) {
        b.trailX[dstBase + k] = b.trailX[srcBase + k];
        b.trailY[dstBase + k] = b.trailY[srcBase + k];
      }
    }
    b.count = last;
  }

  private spawnOrb(x: number, y: number, kind: OrbKind): void {
    if (this.settings.kidsAssist && isDebuffOrb(kind)) return;
    const o = this.orbs;
    if (o.count >= MAX_ORBS) return;
    const i = o.count++;
    o.x[i] = clamp(x, WALL_LEFT + 14, WALL_RIGHT - 14);
    o.y[i] = y;
    o.vy[i] = this.settings.kidsAssist ? 82 : 98;
    o.kindCode[i] = ORB_KIND_TO_CODE[kind];
    o.age[i] = 0;
  }

  private removeOrb(idx: number): void {
    const o = this.orbs;
    const last = o.count - 1;
    if (idx !== last) {
      o.x[idx] = o.x[last];
      o.y[idx] = o.y[last];
      o.vy[idx] = o.vy[last];
      o.kindCode[idx] = o.kindCode[last];
      o.age[idx] = o.age[last];
    }
    o.count = last;
  }

  private spawnBrickShards(x: number, y: number, colorRgba: number): void {
    const count = this.balls.count > 120 ? 1 : 3;
    for (let k = 0; k < count; k++) {
      this.spawnParticle(
        x + (this.nextRand() - 0.5) * 6,
        y + (this.nextRand() - 0.5) * 4,
        (this.nextRand() - 0.5) * 130,
        -35 - this.nextRand() * 75,
        2.5 + this.nextRand() * 1.8,
        0.32 + this.nextRand() * 0.18,
        colorRgba,
        0
      );
    }
  }

  private spawnBurstParticles(
    x: number,
    y: number,
    count: number,
    colorRgba: number,
    shape: number
  ): void {
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + this.nextRand() * 0.4;
      const spd = 55 + this.nextRand() * 90;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 20,
        2.8,
        0.34,
        colorRgba,
        shape
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    colorRgba: number,
    shape: number
  ): void {
    const p = this.particles;
    if (p.count >= MAX_PARTICLES) return;
    const i = p.count++;
    p.x[i] = x;
    p.y[i] = y;
    p.vx[i] = vx;
    p.vy[i] = vy;
    p.size[i] = size;
    p.life[i] = maxLife;
    p.maxLife[i] = maxLife;
    p.colorRgba[i] = colorRgba;
    p.shape[i] = shape;
  }

  private removeParticle(idx: number): void {
    const p = this.particles;
    const last = p.count - 1;
    if (idx !== last) {
      p.x[idx] = p.x[last];
      p.y[idx] = p.y[last];
      p.vx[idx] = p.vx[last];
      p.vy[idx] = p.vy[last];
      p.size[idx] = p.size[last];
      p.life[idx] = p.life[last];
      p.maxLife[idx] = p.maxLife[last];
      p.colorRgba[idx] = p.colorRgba[last];
      p.shape[idx] = p.shape[last];
    }
    p.count = last;
  }

  private spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    maxLife: number,
    colorRgba: number
  ): void {
    const sw = this.shockwaves;
    if (sw.count >= MAX_SHOCKWAVES) return;
    const i = sw.count++;
    sw.x[i] = x;
    sw.y[i] = y;
    sw.radius[i] = 4;
    sw.maxRadius[i] = maxRadius;
    sw.life[i] = maxLife;
    sw.maxLife[i] = maxLife;
    sw.colorRgba[i] = colorRgba;
  }

  private removeShockwave(idx: number): void {
    const sw = this.shockwaves;
    const last = sw.count - 1;
    if (idx !== last) {
      sw.x[idx] = sw.x[last];
      sw.y[idx] = sw.y[last];
      sw.radius[idx] = sw.radius[last];
      sw.maxRadius[idx] = sw.maxRadius[last];
      sw.life[idx] = sw.life[last];
      sw.maxLife[idx] = sw.maxLife[last];
      sw.colorRgba[idx] = sw.colorRgba[last];
    }
    sw.count = last;
  }

  private spawnPopup(
    x: number,
    y: number,
    text: string,
    color: string,
    isLarge: boolean
  ): void {
    const pop = this.popups;
    if (pop.count >= MAX_POPUPS) return;
    const i = pop.count++;
    pop.x[i] = clamp(x, WALL_LEFT + 34, WALL_RIGHT - 34);
    pop.y[i] = y;
    pop.vy[i] = -36;
    pop.life[i] = isLarge ? 1.1 : 0.8;
    pop.maxLife[i] = pop.life[i];
    pop.text[i] = text;
    pop.color[i] = color;
    pop.isLarge[i] = isLarge ? 1 : 0;
  }

  private removePopup(idx: number): void {
    const pop = this.popups;
    const last = pop.count - 1;
    if (idx !== last) {
      pop.x[idx] = pop.x[last];
      pop.y[idx] = pop.y[last];
      pop.vy[idx] = pop.vy[last];
      pop.life[idx] = pop.life[last];
      pop.maxLife[idx] = pop.maxLife[last];
      pop.text[idx] = pop.text[last];
      pop.color[idx] = pop.color[last];
      pop.isLarge[idx] = pop.isLarge[last];
    }
    pop.count = last;
  }

  private spawnLaser(x: number, y: number, vy: number): void {
    const l = this.lasers;
    if (l.count >= MAX_LASERS) return;
    const i = l.count++;
    l.x[i] = x;
    l.y[i] = y;
    l.vy[i] = vy;
  }

  private removeLaser(idx: number): void {
    const l = this.lasers;
    const last = l.count - 1;
    if (idx !== last) {
      l.x[idx] = l.x[last];
      l.y[idx] = l.y[last];
      l.vy[idx] = l.vy[last];
    }
    l.count = last;
  }

  private spawnBossShot(x: number, y: number, vx: number, vy: number, radius: number): void {
    const s = this.bossShots;
    if (s.count >= MAX_BOSS_SHOTS) return;
    const i = s.count++;
    s.x[i] = x;
    s.y[i] = y;
    s.vx[i] = vx;
    s.vy[i] = vy;
    s.radius[i] = radius;
  }

  private removeBossShot(idx: number): void {
    const s = this.bossShots;
    const last = s.count - 1;
    if (idx !== last) {
      s.x[idx] = s.x[last];
      s.y[idx] = s.y[last];
      s.vx[idx] = s.vx[last];
      s.vy[idx] = s.vy[last];
      s.radius[idx] = s.radius[last];
    }
    s.count = last;
  }
}
