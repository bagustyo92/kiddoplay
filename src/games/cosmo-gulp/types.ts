import type { CosmoGulpDifficulty } from '../../core/types';

export type { CosmoGulpDifficulty };

export type CosmoGulpChapterId =
  | 'sunny-toytown'
  | 'golden-farmstead'
  | 'coral-boardwalk'
  | 'candy-carnival'
  | 'starlight-metro';

export type CosmoGulpMode = 'tutorial' | 'campaign' | 'free-sweep' | 'rival-scramble';

export type CosmoGulpPilotId = 'zib' | 'luma' | 'bloop' | 'kiki' | 'boto' | 'nova';
export type CosmoGulpRingId =
  | 'brass-obs'
  | 'mint-saucer'
  | 'farm-hoop'
  | 'coral-reef'
  | 'candy-swirl'
  | 'aurora-halo';
export type CosmoGulpTrailId =
  | 'teal-ripple'
  | 'solar-spark'
  | 'meadow-petals'
  | 'ocean-bubbles'
  | 'confetti-twist'
  | 'starlight-comet';
export type CosmoGulpVortexId =
  | 'cosmic-nebula'
  | 'solar-flare'
  | 'molten-lava'
  | 'candy-portal'
  | 'cyber-grid'
  | 'ocean-abyss';
export type CosmoGulpBurstId =
  | 'classic-star'
  | 'confetti-pop'
  | 'pixel-cubes'
  | 'bubble-pop'
  | 'lightning-zap'
  | 'rainbow-nova';

/** Families keep the asset library organised: one art module per family under `art/`. */
export type PropFamily =
  | 'street'
  | 'nature'
  | 'toy'
  | 'figure'
  | 'vehicle'
  | 'building'
  | 'landmark'
  | 'pickup';

/**
 * Every object in the city. Each id has one or more geometry variants, so a street of townhouses
 * is not a row of clones. Specs live in `catalog.ts`, meshes in `art/<family>.ts`.
 */
export type PropArchetypeId =
  // street
  | 'cone'
  | 'hydrant'
  | 'bollard'
  | 'mailbox'
  | 'trash-bin'
  | 'sign-post'
  | 'bench'
  | 'fence'
  | 'street-lamp'
  | 'traffic-light'
  | 'bus-stop'
  // nature
  | 'flower-patch'
  | 'bush'
  | 'hedge'
  | 'tree-round'
  | 'tree-tall'
  | 'fountain'
  // toy
  | 'toy-ball'
  | 'gift-box'
  | 'toy-block'
  | 'cupcake'
  | 'picnic-table'
  | 'balloon-cart'
  | 'slide'
  | 'pinata'
  // figure
  | 'peg-figure'
  | 'duck'
  // vehicle
  | 'scooter'
  | 'car'
  | 'taxi'
  | 'van'
  | 'ice-cream-van'
  | 'truck'
  | 'bus'
  | 'golden-truck'
  | 'golden-ufo'
  // building
  | 'kiosk'
  | 'cottage'
  | 'townhouse'
  | 'shop'
  | 'cafe'
  | 'apartment'
  | 'office'
  | 'tower'
  // landmark
  | 'landmark'
  // pickup
  | 'golden-relic'
  | 'power-magnet'
  | 'power-turbo'
  | 'star-crate';

export type PropBehavior =
  | 'static'
  | 'rolling'
  | 'domino'
  | 'pinata'
  | 'vehicle'
  | 'loot-convoy'
  | 'walker'
  | 'powerup'
  | 'relic'
  | 'landmark';

export type PropPhaseState = 'sleeping' | 'wobbling' | 'swallowing' | 'swallowed';

/** Hole level, shown on every player: 1..10. */
export type HoleLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type RivalPersona = 'grazer' | 'racer' | 'hunter' | 'sneak';

/* ---- City plan: produced by `cityLayout.ts`, drawn by `art/ground.ts` ---- */

export type DistrictKind = 'park' | 'plaza' | 'homes' | 'shops' | 'parking' | 'downtown';

/** Axis-aligned rectangle on the ground, centre plus half sizes. */
export interface GroundRect {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

export interface CityBlock extends GroundRect {
  col: number;
  row: number;
  district: DistrictKind;
}

export type GroundFeatureKind =
  | 'pond'
  | 'path'
  | 'flowerbed'
  | 'sandpit'
  | 'plaza-tiles'
  | 'parking-bay'
  | 'driveway'
  | 'playground-mat';

export interface GroundFeature extends GroundRect {
  kind: GroundFeatureKind;
  yaw: number;
}

export interface CityRoad extends GroundRect {
  /** Direction the lanes run along. */
  axis: 'x' | 'z';
}

/** Closed driving loop on the right-hand lane. Points are corners, driven in order. */
export interface LaneLoop {
  points: ReadonlyArray<{ x: number; z: number }>;
}

export interface CityPlan {
  /** Playable half size: the city spans -half..half on both axes. */
  half: number;
  blocks: CityBlock[];
  roads: CityRoad[];
  /** Road crossings, for zebra stripes and corner kerbs. */
  junctions: GroundRect[];
  features: GroundFeature[];
  lanes: LaneLoop[];
  spawn: { x: number; z: number };
}

export type MidStageEventKind =
  | 'pinata-rain'
  | 'rolling-convoy'
  | 'star-shower'
  | 'crystal-surge';

/** 1 = playing, 2 = city event has fired, 3 = landmark in reach, 4 = Mega Sweep. */
export type StagePhase = 1 | 2 | 3 | 4;

/** 0 drag, 1 eat a car, 2 surge, 3 eat a smaller rival. */
export type TutorialStepId = 0 | 1 | 2 | 3;

export type StageGoal =
  | { kind: 'level'; target: HoleLevel }
  | { kind: 'collect'; archetype: PropArchetypeId; target: number }
  | { kind: 'lead'; target: HoleLevel }
  | { kind: 'landmark' };

export type CosmeticSlot = 'pilot' | 'ring' | 'trail' | 'vortex' | 'burst';

export type RadarTargetKind = 'edible' | 'crown' | 'danger' | 'special';

export interface RadarTarget {
  kind: RadarTargetKind;
  x: number;
  z: number;
  label?: string;
}

export interface WorldViewBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ChapterDef {
  id: CosmoGulpChapterId;
  index: number; // 1..5
  name: string;
  shortName: string;
  ambienceId: 'morning' | 'sunset' | 'tropical' | 'twilight' | 'aurora';
  landmarkName: string;
  accentHex: string;
  skyTopHex: string;
  skyBottomHex: string;
  groundTintHex: string;
  propPalette: readonly number[];
  buildingPalette: readonly number[];
  midEventKind: MidStageEventKind;
  musicBpm: number;
}

export interface PartDef {
  levelId: number; // 1..20
  chapterId: CosmoGulpChapterId;
  chapterIndex: number; // 1..5
  partIndex: 1 | 2 | 3 | 4;
  name: string;
  kind: 'explore' | 'twist' | 'rival' | 'landmark';
  targetTimeSec: number; // Soft pacing target (Arcade/Turbo timer; Cozy is untimed)
  star2Score: number;
  star3Score: number;
  rivalCount: number;
  hasLandmark: boolean;
  goal: StageGoal;
  seed: number;
}

export interface CosmeticItemDef<TId extends string = string> {
  id: TId;
  slot: CosmeticSlot;
  name: string;
  cost: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
}

export interface CosmoGulpMatchConfig {
  mode: CosmoGulpMode;
  chapterId: CosmoGulpChapterId;
  partIndex: 1 | 2 | 3 | 4;
  levelId: number; // 1..20 for campaign, 0 for tutorial/free-sweep/rival-scramble
  difficulty: CosmoGulpDifficulty;
  seed: number;
  pilotId: CosmoGulpPilotId;
  ringId: CosmoGulpRingId;
  trailId: CosmoGulpTrailId;
  vortexId?: CosmoGulpVortexId;
  burstId?: CosmoGulpBurstId;
  kidsAssist: boolean;
}

export interface CosmoGulpInput {
  /** Normalized world X direction (-1..1) */
  moveX: number;
  /** Normalized world Z direction (-1..1) */
  moveZ: number;
  /** Edge or held trigger for Magnet Surge (manual in Arcade/Turbo) */
  triggerSurge: boolean;
  /** Optional world-space visible camera bounds for off-camera respawn gating. */
  viewBounds?: WorldViewBounds;
}

export interface PropInstance {
  id: number;
  archetype: PropArchetypeId;
  behavior: PropBehavior;
  /** Hole level needed to swallow it (copied from the spec, may be lowered by a layout). */
  level: HoleLevel;
  /** Radius used for contact, spacing and nudging. */
  radius: number;
  xpValue: number;
  scoreValue: number;
  x: number;
  y: number;
  z: number;
  /** Pose at the previous fixed step. The renderer blends prev -> current. */
  prevX: number;
  prevZ: number;
  prevYaw: number;
  vx: number;
  vz: number;
  yaw: number;
  tiltX: number;
  tiltZ: number;
  tiltVx: number;
  tiltVz: number;
  scale: number;
  scaleY: number;
  /** Paints vertices marked PAINT.PRIMARY. */
  colorHex: number;
  /** Paints vertices marked PAINT.ACCENT. Index into ACCENT_PALETTE. */
  accentIndex: number;
  /** Any integer >= 0. The renderer uses it modulo the number of geometry variants. */
  variant: number;
  state: PropPhaseState;
  swallowProgress: number; // 0..1
  swallowedBy: number; // -1 none, 0 player, 1+ rival
  wiggleHint: number; // 0..1
  boingTimer: number;
  activeSlot: number; // -1 resting, 0.. moving
}

export interface AlienRingEntity {
  id: number; // 0 = player, 1.. = rivals
  isPlayer: boolean;
  name: string;
  persona: RivalPersona | null; // null for the player
  pilotId: CosmoGulpPilotId;
  ringId: CosmoGulpRingId;
  trailId: CosmoGulpTrailId;
  vortexId: CosmoGulpVortexId;
  burstId: CosmoGulpBurstId;
  colorHex: number;
  accentHex: number;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  facingYaw: number;
  radius: number;
  prevRadius: number;
  targetRadius: number;
  level: HoleLevel;
  xp: number;
  /** 0..1 towards the next level, 1 at LV 10. */
  levelProgress: number;
  score: number;
  combo: number; // 1..5 multiplier
  comboCount: number;
  comboTimer: number;
  bestCombo: number;
  surgeCharge: number; // 0..100
  surgeTimer: number;
  magnetTimer: number;
  turboTimer: number;
  boingFlashTimer: number;
  dizzyTimer: number;
  celebrateTimer: number;
  /** > 0 while a bigger rival is dangerously close (drives reactive pilot face). */
  dangerTimer: number;
  /** True when combo === 5 and active (Golden Frenzy mode). */
  feverActive: boolean;
  swallowedCount: number;
  rivalsEaten: number;
  /** > 0 while waiting to come back after being eaten. */
  respawnTimer: number;
  /** > 0 while protected after coming back. */
  shieldTimer: number;
  /** Rival Scramble only: out for the rest of the match. */
  eliminated: boolean;
}

export type CosmoGulpEvent =
  | {
      type: 'prop-gulp';
      x: number;
      z: number;
      level: HoleLevel;
      archetype: PropArchetypeId;
      combo: number;
      score: number;
      byPlayer: boolean;
      ringId: number;
    }
  | { type: 'prop-boing'; x: number; z: number; level: number; byPlayer: boolean }
  | { type: 'domino-hit'; x: number; z: number }
  | { type: 'pinata-burst'; x: number; z: number }
  | { type: 'relic-found'; x: number; z: number; count: number }
  | { type: 'level-up'; level: HoleLevel; byPlayer: boolean; ringId: number; x: number; z: number }
  | { type: 'powerup'; kind: 'magnet' | 'turbo' | 'star-crate'; byPlayer: boolean; ringId: number; x: number; z: number }
  | { type: 'mid-event'; kind: MidStageEventKind; x: number; z: number }
  | { type: 'surge-start'; byPlayer: boolean; x: number; z: number }
  | { type: 'rival-bump'; x: number; z: number; playerWasSmaller: boolean }
  /** One hole ate another. `eaterId` / `eatenId` are ring ids; 0 is the player. */
  | { type: 'hole-eaten'; eaterId: number; eatenId: number; score: number; x: number; z: number }
  | { type: 'crown-bounty'; eaterId: number; eatenId: number; bonusCoins: number; score: number; x: number; z: number }
  | { type: 'fever-change'; active: boolean }
  | { type: 'convoy-spawn'; kind: 'golden-truck' | 'golden-ufo'; x: number; z: number }
  | { type: 'convoy-gulp'; kind: 'golden-truck' | 'golden-ufo'; byPlayer: boolean; bonusCoins: number; score: number; x: number; z: number }
  | { type: 'hole-return'; ringId: number; x: number; z: number }
  /** A hole that can eat the player came close. Rate limited by the engine. */
  | { type: 'danger-near'; ringId: number; x: number; z: number }
  | { type: 'lead-change'; ringId: number }
  | { type: 'landmark-gulp'; x: number; z: number }
  | { type: 'mega-sweep-start' }
  | { type: 'tutorial-step'; step: TutorialStepId }
  | {
      type: 'stage-complete';
      stars: number;
      score: number;
      coinsEarned: number;
      relicsFound: number;
      won: boolean;
    };

export interface CosmoGulpState {
  config: CosmoGulpMatchConfig;
  plan: CityPlan;
  elapsed: number;
  /** Remaining timer seconds; -1 when untimed */
  timeRemaining: number;
  phase: StagePhase;
  megaSweepTimer: number;
  midEventTriggered: boolean;
  midEventKind: MidStageEventKind;
  midEventBannerTimer: number;
  tutorialStep: TutorialStepId;
  tutorialDragDist: number;
  finished: boolean;
  won: boolean;
  earnedStars: number;
  coinsEarned: number;
  /** Mid-match bonus coins from Crown Bounties, Golden Convoys, and Fever bites. */
  bonusCoins: number;
  relicsFound: number;
  relicsTotal: number;
  swallowedProps: number;
  landmarkSwallowed: boolean;
  goal: StageGoal;
  /** 0..1 */
  goalProgress: number;
  star2Score: number;
  star3Score: number;
  rings: AlienRingEntity[];
  /** Ring ids sorted best first, updated by the engine a few times per second. */
  ranking: number[];
  /** Off-screen radar points of interest (edible cluster, #1 crown, nearby danger, UFO/landmark). */
  radarTargets: RadarTarget[];
  props: PropInstance[];
  /** Props moving this step: vehicles, walkers, wobbling and falling things. */
  activePropIds: number[];
  /**
   * Resting props whose pose or visibility changed since the renderer last read this list.
   * The engine appends, the renderer applies them, then the view calls `engine.clearDirtyProps()`.
   */
  dirtyPropIds: number[];
}

export const MAX_COSMO_GULP_STARS = 70;
export const TOTAL_COSMO_GULP_LEVELS = 20;
export const TOTAL_COSMO_GULP_CHAPTERS = 5;
export const MAX_ACTIVE_PHYSICS_PROPS = 32;
export const MAX_MOVING_PROPS = 88;
export const FIXED_STEP_SEC = 1 / 60;
export const MAX_HOLE_LEVEL = 10;
export const TUTORIAL_REWARD_COINS = 100;
