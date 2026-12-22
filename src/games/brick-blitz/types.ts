import type { BrickBlitzMode, BrickBlitzSettings } from '../../core/types';

// ============================================================================
// Brick Blitz Shared Constants & Contracts (Single Source of Truth)
// ============================================================================

export const TOTAL_SEGMENTS = 8;
export const LEVELS_PER_SEGMENT = 10;
export const TOTAL_BRICK_BLITZ_LEVELS = TOTAL_SEGMENTS * LEVELS_PER_SEGMENT; // 80
export const MAX_BRICK_BLITZ_STARS = TOTAL_BRICK_BLITZ_LEVELS * 3; // 240

/** Logical portrait-first playfield dimensions (consistent across iPhone/iPad/Desktop) */
export const ARENA_WIDTH = 360;
export const ARENA_HEIGHT = 520;

/** Brick grid geometry: 12 + 28*12 + 12 = 360px wide, y = 24..354 */
export const GRID_COLS = 28;
export const GRID_ROWS = 30;
export const GRID_CELL_COUNT = GRID_COLS * GRID_ROWS; // 840
export const GRID_OFFSET_X = 12;
export const GRID_OFFSET_Y = 24;
export const CELL_W = 12;
export const CELL_H = 11;

/** Paddle & danger floor coordinates */
export const PADDLE_Y = 472;
export const PADDLE_HEIGHT = 11;
export const PADDLE_BASE_WIDTH = 66;
export const DANGER_LINE_Y = 422;
export const BALL_BASE_RADIUS = 4.2;

/** Fixed zero-allocation pool capacities */
export const MAX_BALLS = 300;
export const MAX_ORBS = 48;
export const MAX_PARTICLES = 240;
export const MAX_SHOCKWAVES = 24;
export const MAX_POPUPS = 32;
export const MAX_LASERS = 32;
export const MAX_BOSS_SHOTS = 16;
export const TRAIL_HISTORY = 5;

/** Brick kind numeric enum stored in Uint8Array for O(1) hot-loop collision */
export const BRICK_EMPTY = 0;
export const BRICK_NORMAL = 1;
export const BRICK_ARMOR = 2;
export const BRICK_STEEL = 3;
export const BRICK_KEY_BOMB = 4;
export const BRICK_TNT = 5;
export const BRICK_GLASS = 6;
export const BRICK_REGEN = 7;
export const BRICK_SWITCH = 8;
export const BRICK_LOCKED_STEEL = 9;
export const BRICK_CORE_SHIELD = 10;

export type BrickKind =
  | typeof BRICK_EMPTY
  | typeof BRICK_NORMAL
  | typeof BRICK_ARMOR
  | typeof BRICK_STEEL
  | typeof BRICK_KEY_BOMB
  | typeof BRICK_TNT
  | typeof BRICK_GLASS
  | typeof BRICK_REGEN
  | typeof BRICK_SWITCH
  | typeof BRICK_LOCKED_STEEL
  | typeof BRICK_CORE_SHIELD;

export type OrbKind =
  | 'plus3'
  | 'mul3'
  | 'wide'
  | 'fire'
  | 'laser'
  | 'mega'
  | 'mul5'
  | 'heart'
  | 'shrink'
  | 'fast'
  | 'halve';

export const ORB_KIND_TO_CODE: Record<OrbKind, number> = {
  plus3: 0,
  mul3: 1,
  wide: 2,
  fire: 3,
  laser: 4,
  mega: 5,
  mul5: 6,
  heart: 7,
  shrink: 8,
  fast: 9,
  halve: 10,
};

export const CODE_TO_ORB_KIND: readonly OrbKind[] = [
  'plus3',
  'mul3',
  'wide',
  'fire',
  'laser',
  'mega',
  'mul5',
  'heart',
  'shrink',
  'fast',
  'halve',
];

export function isDebuffOrb(kind: OrbKind): boolean {
  return kind === 'shrink' || kind === 'fast' || kind === 'halve';
}

export type LevelDensityClass =
  | 'puzzle_armor'
  | 'mid_tactical'
  | 'dense_vault'
  | 'boss_arena';

export type LevelTwistKind =
  | 'key_vault'
  | 'split_gate'
  | 'chain_tnt'
  | 'bumper_lock'
  | 'sliding_gate'
  | 'portal_loop'
  | 'descend_wall'
  | 'vortex_core'
  | 'chaos_mashup'
  | 'boss_core';

export type BossArchetype =
  | 'vault-lock'
  | 'prism-monolith'
  | 'furnace-reactor'
  | 'tilt-kingpin'
  | 'aegis-gatekeeper'
  | 'chrono-singularity'
  | 'titan-press'
  | 'omni-core';

export type SegmentBackdropKind =
  | 'vault-grid'
  | 'prism-beams'
  | 'foundry-embers'
  | 'pinball-marquee'
  | 'cyber-radar'
  | 'portal-rings'
  | 'gravity-orbit'
  | 'citadel-pillars';

export type PaddleSkinId =
  | 'vault-terracotta'
  | 'prism-cyan'
  | 'foundry-brass'
  | 'arcade-crimson'
  | 'cyber-titanium'
  | 'portal-alloy'
  | 'gravity-obsidian'
  | 'citadel-imperial';

export type BallTrailId =
  | 'kinetic-white'
  | 'prism-beam'
  | 'ember-spark'
  | 'marquee-gold'
  | 'cyber-pulse'
  | 'ion-ribbon'
  | 'solar-comet'
  | 'citadel-crown';

export const ALL_PADDLE_SKIN_IDS: readonly PaddleSkinId[] = [
  'vault-terracotta',
  'prism-cyan',
  'foundry-brass',
  'arcade-crimson',
  'cyber-titanium',
  'portal-alloy',
  'gravity-obsidian',
  'citadel-imperial',
];

export const ALL_BALL_TRAIL_IDS: readonly BallTrailId[] = [
  'kinetic-white',
  'prism-beam',
  'ember-spark',
  'marquee-gold',
  'cyber-pulse',
  'ion-ribbon',
  'solar-comet',
  'citadel-crown',
];

export interface SplitGateDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  multiplier: 2 | 3;
  orientation: 'horizontal' | 'vertical';
}

export interface BumperDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  hitsToSpawnBall: number;
  scoreBonus: number;
}

export interface WedgeDef {
  id: string;
  x: number;
  y: number;
  size: number;
  /** Which corner of the bounding square holds the 90-degree right angle */
  corner: 'tl' | 'tr' | 'bl' | 'br';
}

export interface ShutterDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  slideAxis: 'x' | 'y';
  slideRange: number;
  periodSec: number;
  phase: number;
}

export interface PortalPairDef {
  id: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  radius: number;
  duplicate: boolean;
  colorSlot: 0 | 1;
}

export interface VortexDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  pullStrength: number;
  swirlStrength: number;
}

export interface FluxLaneDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  forceX: number;
  forceY: number;
}

export interface BossBlueprint {
  archetype: BossArchetype;
  name: string;
  x: number;
  y: number;
  radius: number;
  maxHp: number;
  shieldCount: number;
  orbitRadius: number;
  attackIntervalSec: number;
  descendSpeed?: number;
  portalAnchors?: ReadonlyArray<{ x: number; y: number }>;
}

export interface LevelAmbienceStep {
  /** 0 (Lv 1) .. 9 (Boss Lv 10) */
  stepIndex: number;
  /** Subtle hue shift in degrees from segment base palette (-16..+24) */
  hueShiftDeg: number;
  /** Background lighting intensity (0.55..1.35) */
  ambientEnergy: number;
  /** Backdrop motif speed multiplier (0.75..1.65) */
  motionScale: number;
  /** Floating ambient mote density (0.5..1.4) */
  particleDensity: number;
  /** Music harmonic intensity tier (1..10) */
  musicIntensity: number;
  /** Short mood label for subtle HUD telemetry (2 words max) */
  moodLabel: string;
}

export interface LevelBlueprint {
  /** Global level ID 1..80 */
  id: number;
  /** Segment index 0..7 */
  segmentIndex: number;
  /** Level index within segment 0..9 */
  levelInSegment: number;
  title: string;
  twistTag: string;
  twistKind: LevelTwistKind;
  isBoss: boolean;
  cols: number;
  rows: number;
  /** Flat row-major Uint8Array (length = cols * rows) of BrickKind */
  cells: Uint8Array;
  /** Initial HP per cell (0 for empty/steel) */
  hp: Uint8Array;
  /** Color slot 0..3 per cell mapped by segment theme */
  colorIdx: Uint8Array;
  destructibleCount: number;
  totalEffectiveHp: number;
  densityClass: LevelDensityClass;
  baseBallSpeed: number;
  parTimeSec: number;
  starSwarmTarget: number;
  /** Seconds between downward brick row marches (Seg 7 / Seg 8) */
  descendStepSec?: number;
  splitGates: readonly SplitGateDef[];
  bumpers: readonly BumperDef[];
  wedges: readonly WedgeDef[];
  shutters: readonly ShutterDef[];
  portals: readonly PortalPairDef[];
  vortexes: readonly VortexDef[];
  fluxLanes: readonly FluxLaneDef[];
  boss: BossBlueprint | null;
  ambience: LevelAmbienceStep;
}

export interface SegmentDef {
  /** 0..7 */
  index: number;
  /** 1..8 */
  number: number;
  id: string;
  name: string;
  subtitle: string;
  inspiration: string;
  signatureMechanic: string;
  signatureOrb: OrbKind;
  backdropKind: SegmentBackdropKind;
  bossName: string;
  rewardPaddleId: PaddleSkinId;
  rewardTrailId: BallTrailId;
}

export interface SegmentTheme {
  segmentIndex: number;
  /** Deep playfield ground */
  ground: string;
  /** Slightly lifted panel surface for HUD / frame */
  surface: string;
  /** Border line with >=3:1 separation */
  border: string;
  /** Core brick material color 1 */
  primary: string;
  /** Core brick material color 2 (armored / contrast brick) */
  secondary: string;
  /** Single deliberate high-contrast focal accent */
  accent: string;
  /** Secondary highlight for steel walls */
  steelFill: string;
  steelEdge: string;
  /** High-contrast primary HUD text (>=4.5:1 on surface) */
  textPrimary: string;
  /** Muted secondary HUD text (>=4.5:1 on surface) */
  textMuted: string;
  /** Brick shade variants derived from primary & secondary (4 slots) */
  brickColors: readonly [string, string, string, string];
  /** Backdrop tint color (low opacity on ground) */
  backdropTint: string;
  /** One-line design reason (R-31) */
  paletteReason: string;
}

export interface PaddleSkinDef {
  id: PaddleSkinId;
  name: string;
  unlockHint: string;
  unlockSegmentClear: number; // 0 = unlocked from start, 1..7 = clear segment N
  bodyFill: string;
  edgeStroke: string;
  coreAccent: string;
  chassisStyle: 'chamfer' | 'prism' | 'riveted' | 'bumper' | 'fortress' | 'ringed' | 'heavy' | 'imperial';
}

export interface BallTrailDef {
  id: BallTrailId;
  name: string;
  unlockHint: string;
  unlockStarsRequired: number;
  headColor: string;
  tailColor: string;
  sparkColor: string;
  style: 'crisp' | 'prism' | 'ember' | 'gold-dot' | 'pulse' | 'ribbon' | 'comet' | 'crown';
}

// ============================================================================
// Zero-Allocation Runtime Pools (TypedArray SoA)
// ============================================================================

export interface BallPool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  radius: Float32Array;
  /** 0 = normal, 1 = gold (2x), 2 = solar (3x), 3 = nova (5x) */
  tier: Uint8Array;
  fireSec: Float32Array;
  megaSec: Float32Array;
  portalCd: Float32Array;
  gateCd: Float32Array;
  noHitBounces: Uint16Array;
  /** Ring buffer for trails: index = ballIdx * TRAIL_HISTORY + slot */
  trailX: Float32Array;
  trailY: Float32Array;
  trailHead: Uint8Array;
  trailLen: Uint8Array;
}

export interface OrbPool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vy: Float32Array;
  kindCode: Uint8Array;
  age: Float32Array;
}

export interface ParticlePool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  size: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  /** Hex palette color table lookup index or RGB packed uint32 */
  colorRgba: Uint32Array;
  /** 0 = square brick shard, 1 = spark diamond, 2 = ember */
  shape: Uint8Array;
}

export interface ShockwavePool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  radius: Float32Array;
  maxRadius: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  colorRgba: Uint32Array;
}

export interface PopupPool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vy: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  text: string[];
  color: string[];
  isLarge: Uint8Array;
}

export interface LaserPool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vy: Float32Array;
}

export interface BossShotPool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  radius: Float32Array;
}

export interface BumperRuntimeState {
  def: BumperDef;
  hitCount: number;
  pulseSec: number;
}

export interface ShutterRuntimeState {
  def: ShutterDef;
  currentX: number;
  currentY: number;
}

export interface BossRuntimeState {
  blueprint: BossBlueprint;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  shieldAngle: number;
  /** Bitmask of intact orbiting shields */
  shieldMask: number;
  hitFlashSec: number;
  attackTimer: number;
  anchorIndex: number;
  invulnSec: number;
}

export type BlitzPhase =
  | 'aiming'
  | 'playing'
  | 'level_clear'
  | 'segment_victory'
  | 'game_over';

export interface BlitzLevelClearSummary {
  levelId: number;
  segmentIndex: number;
  levelInSegment: number;
  starsEarned: number;
  elapsedSec: number;
  parTimeSec: number;
  peakBalls: number;
  remainingBalls: number;
  swarmClearBonus: boolean;
  levelScore: number;
  runScore: number;
  heartsRemaining: number;
  streak: number;
  segmentCompleted: boolean;
  campaignCompleted: boolean;
  bricksBroken: number;
}

export interface BlitzGameOverSummary {
  mode: BrickBlitzMode;
  segmentIndex: number;
  levelInSegment: number;
  levelId: number;
  reason: 'balls_lost' | 'wall_breached';
  runScore: number;
  peakBalls: number;
  totalBricksBroken: number;
  levelsClearedInRun: number;
}

export type BlitzEngineEvent =
  | { type: 'brick_hit'; x: number; y: number; segmentIndex: number; combo: number }
  | { type: 'brick_break'; x: number; y: number; segmentIndex: number; combo: number; isGlass?: boolean }
  | { type: 'steel_clink'; x: number; y: number }
  | { type: 'tnt_explode'; x: number; y: number; chainSize: number }
  | { type: 'key_unlock'; x: number; y: number }
  | { type: 'paddle_bounce'; offsetNorm: number }
  | { type: 'orb_catch'; kind: OrbKind; x: number; y: number }
  | { type: 'debuff_catch'; kind: OrbKind; x: number; y: number }
  | { type: 'split_gate'; x: number; y: number; multiplier: number }
  | { type: 'bumper_hit'; x: number; y: number; spawnedBall: boolean }
  | { type: 'portal_warp'; x: number; y: number; duplicated: boolean }
  | { type: 'laser_fire' }
  | { type: 'overcharge_up'; tier: 1 | 2 | 3 }
  | { type: 'boss_hit'; hpRatio: number }
  | { type: 'boss_phase'; phase: number }
  | { type: 'boss_defeat'; segmentIndex: number }
  | { type: 'heart_lost'; heartsRemaining: number }
  | { type: 'descend_warning' }
  | { type: 'level_clear'; summary: BlitzLevelClearSummary }
  | { type: 'game_over'; summary: BlitzGameOverSummary };

export interface BlitzRuntimeSnapshot {
  mode: BrickBlitzMode;
  phase: BlitzPhase;
  level: LevelBlueprint;
  segmentIndex: number;
  levelInSegment: number;
  hearts: number;
  maxHearts: number;
  score: number;
  levelScore: number;
  streak: number;
  streakMultiplier: number;
  elapsedSec: number;
  bricksRemaining: number;
  bricksInitial: number;
  bricksBrokenInLevel: number;
  bricksBrokenInRun: number;
  peakBallsInLevel: number;
  peakBallsInRun: number;
  overchargeTier: 0 | 1 | 2 | 3;
  overchargeProgress: number; // 0..1 toward next tier
  scoreMultiplier: number; // 1, 2, 4, 8
  fastForward: boolean;
  suggestFastForward: boolean;
  homingActive: boolean;
  feverSec: number;
  /** Paddle state */
  paddleX: number;
  paddleWidth: number;
  paddleBaseWidth: number;
  wideSec: number;
  shrinkSec: number;
  laserSec: number;
  fastSec: number;
  fireSec: number;
  megaSec: number;
  paddleHitFlash: number;
  /** Aim state while phase === 'aiming' */
  aimAngleRad: number;
  pendingLaunchBalls: number;
  /** Grid state */
  brickKind: Uint8Array;
  brickHp: Uint8Array;
  brickMaxHp: Uint8Array;
  brickColorIdx: Uint8Array;
  brickOffsetY: number;
  /** Dirty brick cells for O(1) offscreen canvas partial redraw */
  dirtyBrickCells: Uint16Array;
  dirtyBrickCount: number;
  fullBrickRedraw: boolean;
  /** Live feature states */
  bumpers: readonly BumperRuntimeState[];
  shutters: readonly ShutterRuntimeState[];
  boss: BossRuntimeState | null;
  /** Screen micro-shake (0..6px) */
  shakeIntensity: number;
  /** Active entity pools */
  balls: BallPool;
  orbs: OrbPool;
  particles: ParticlePool;
  shockwaves: ShockwavePool;
  popups: PopupPool;
  lasers: LaserPool;
  bossShots: BossShotPool;
  /** Summaries when cleared or game over */
  lastClearSummary: BlitzLevelClearSummary | null;
  lastGameOverSummary: BlitzGameOverSummary | null;
  /** Effective settings */
  settings: BrickBlitzSettings;
}

export interface EconomyProfile {
  targetDrops: number;
  bricksPerDrop: number;
  earlyGuaranteeBreak: number;
  maxSimultaneousOrbs: number;
  /** Weight multipliers scaled by level density */
  swarmWeight: number;
  pierceWeight: number;
  debuffWeight: number;
}

export interface VictoryAnimState {
  segmentIndex: number;
  isSegmentFinale: boolean;
  elapsedSec: number;
  durationSec: number;
  reducedMotion: boolean;
}
