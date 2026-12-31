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

/** 28 modular reusable low-poly archetypes pooled once at boot. */
export type PropArchetypeId =
  // Tier 1 (Micro)
  | 'cone'
  | 'flower'
  | 'gift-box'
  | 'bollard'
  | 'snack'
  | 'crystal'
  | 'toy-ball'
  // Tier 2 (Small-Mid)
  | 'fence'
  | 'bench'
  | 'lamp'
  | 'hay-bale'
  | 'umbrella'
  | 'gumball'
  | 'barrel'
  // Tier 3 (Large)
  | 'car'
  | 'tractor'
  | 'tree'
  | 'stall'
  | 'cottage'
  | 'speed-pad'
  | 'pinata'
  // Tier 4 (Titan)
  | 'apartment'
  | 'barn-wing'
  | 'pier-arcade'
  | 'monorail'
  | 'tower'
  // Tier 5 (Landmark & Relic)
  | 'landmark-core'
  | 'golden-relic';

export type PropBehavior =
  | 'static'
  | 'rolling'
  | 'domino'
  | 'pinata'
  | 'speed-pad'
  | 'relic'
  | 'landmark';

export type PropPhaseState = 'sleeping' | 'wobbling' | 'swallowing' | 'swallowed';

export type MidStageEventKind =
  | 'pinata-rain'
  | 'rolling-convoy'
  | 'star-shower'
  | 'crystal-surge';

export type StagePhase = 1 | 2 | 3 | 4;

export type TutorialStepId = 0 | 1 | 2;

export type CosmeticSlot = 'pilot' | 'ring' | 'trail';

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
  kidsAssist: boolean;
}

export interface CosmoGulpInput {
  /** Normalized world X direction (-1..1) */
  moveX: number;
  /** Normalized world Z direction (-1..1) */
  moveZ: number;
  /** Edge or held trigger for Magnet Surge (manual in Arcade/Turbo) */
  triggerSurge: boolean;
}

export interface PropInstance {
  id: number;
  archetype: PropArchetypeId;
  behavior: PropBehavior;
  zone: 1 | 2 | 3;
  tier: 1 | 2 | 3 | 4 | 5;
  /** Minimum ring radius required to swallow */
  footprint: number;
  massValue: number;
  scoreValue: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  tiltX: number;
  tiltZ: number;
  tiltVx: number;
  tiltVz: number;
  scale: number;
  scaleY: number;
  colorHex: number;
  accentHex: number;
  styleVariant: number;
  state: PropPhaseState;
  swallowProgress: number; // 0..1
  swallowedBy: number; // -1 none, 0 player, 1+ rival
  wiggleHint: number; // 0..1
  boingTimer: number;
  activeSlot: number; // -1 sleeping in static InstancedMesh, 0..31 active lite-physics
}

export interface GateBarrier {
  id: string;
  zoneToUnlock: 2 | 3;
  requiredTier: number;
  /** Inner radius boundary that expands outward once opened */
  ringBoundaryRadius: number;
  opened: boolean;
  openAnim: number; // 0 closed -> 1 fully lowered
}

export interface AlienRingEntity {
  id: number; // 0 = player, 1..5 = rivals
  isPlayer: boolean;
  name: string;
  pilotId: CosmoGulpPilotId;
  ringId: CosmoGulpRingId;
  trailId: CosmoGulpTrailId;
  colorHex: number;
  accentHex: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facingYaw: number;
  radius: number;
  targetRadius: number;
  mass: number;
  tier: 1 | 2 | 3 | 4 | 5;
  score: number;
  combo: number; // 1..5 multiplier
  comboCount: number;
  comboTimer: number;
  bestCombo: number;
  surgeCharge: number; // 0..100
  surgeTimer: number;
  boostTimer: number;
  boingFlashTimer: number;
  dizzyTimer: number;
  celebrateTimer: number;
  swallowedCount: number;
  respawnTimer: number; // >0 only for AI rivals briefly respawning in Rival Scramble
}

export type CosmoGulpEvent =
  | {
      type: 'prop-gulp';
      x: number;
      z: number;
      tier: number;
      archetype: PropArchetypeId;
      combo: number;
      score: number;
      byPlayer: boolean;
    }
  | { type: 'prop-boing'; x: number; z: number; byPlayer: boolean }
  | { type: 'domino-hit'; x: number; z: number }
  | { type: 'pinata-burst'; x: number; z: number }
  | { type: 'relic-found'; x: number; z: number; count: number }
  | { type: 'size-up'; tier: number; byPlayer: boolean; x: number; z: number }
  | { type: 'gate-open'; zone: 2 | 3; radius: number }
  | { type: 'mid-event'; kind: MidStageEventKind; x: number; z: number }
  | { type: 'surge-start'; byPlayer: boolean; x: number; z: number }
  | { type: 'speed-pad'; x: number; z: number; byPlayer: boolean }
  | { type: 'rival-bump'; x: number; z: number; playerWasSmaller: boolean }
  | { type: 'rival-gulp'; x: number; z: number; byPlayer: boolean }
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
  worldRadius: number;
  elapsed: number;
  /** Remaining timer seconds (>0 in timed Arcade/Turbo or Rival Scramble; -1 when untimed) */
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
  relicsFound: number;
  relicsTotal: number;
  totalSwallowableProps: number;
  swallowedProps: number;
  landmarkSwallowed: boolean;
  /** Target swallowed count for parts without a landmark */
  goalPropCount: number;
  star2Score: number;
  star3Score: number;
  rings: AlienRingEntity[];
  gates: GateBarrier[];
  props: PropInstance[];
  activePropIds: number[];
  /** Monotonic version incremented whenever static props change visibility/transforms */
  staticPropsDirty: boolean;
  events: CosmoGulpEvent[];
}

export const MAX_COSMO_GULP_STARS = 70;
export const TOTAL_COSMO_GULP_LEVELS = 20;
export const TOTAL_COSMO_GULP_CHAPTERS = 5;
export const MAX_ACTIVE_PHYSICS_PROPS = 32;
export const TUTORIAL_REWARD_COINS = 100;
