export type RollWorldId = 'sky' | 'candy' | 'ocean' | 'galaxy' | 'frost' | 'lava';

export interface RollWorldTheme {
  id: RollWorldId;
  name: string;
  worldNumber: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  trackMain: string;
  trackStripe: string;
  trackTrim: string;
  guardColorLeft: string;
  guardColorRight: string;
  cardBg: string;
  cardBorder: string;
  cardInk: string;
  ambientLight: number;
  sunLight: number;
  decorKind: 'clouds' | 'candy' | 'islands' | 'stars' | 'frost' | 'lava';
}

export type SegmentKind =
  | 'start'
  | 'normal'
  | 'halfpipe'
  | 'moving'
  | 'ice'
  | 'beam'
  | 'crumble'
  | 'finish';

export interface TrackSegment {
  id: string;
  kind: SegmentKind;
  zStart: number;
  zEnd: number;
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
  widthStart: number;
  widthEnd: number;
  curveType?: 'linear' | 'smooth';
  guardLeft: boolean;
  guardRight: boolean;
  /** Depth of U-curve for halfpipe segments (world units at outer edge) */
  pipeDepth?: number;
  /** Lateral slope dy/dx for banked/tilted tracks (positive = right side higher, pulls ball left) */
  tiltSlope?: number;
  /** Marks a beam/ramp segment as icy (low grip + frost visual) */
  icy?: boolean;
  /** Horizontal oscillation amplitude for moving platforms */
  moveAmp?: number;
  /** Angular speed (rad/s) for moving platforms */
  moveSpeed?: number;
  /** Phase offset (rad) for moving platforms */
  movePhase?: number;
}

export interface BoostPadDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  boostSpeed: number;
  /** Optional upward velocity kick for boost-assisted safe jumps */
  launchVy?: number;
  yHint?: number;
}

export interface BouncePadDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  bounceVy: number;
  yHint?: number;
}

export interface SwingPillowDef {
  id: string;
  pivotX: number;
  z: number;
  armLength: number;
  speed: number;
  maxAngle: number;
  phase: number;
  pillowRadius: number;
  color: string;
}

export interface SmashingHammerDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  period: number;
  phase: number;
  color: string;
  yHint?: number;
}

export interface SpikeStripDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  popup: boolean;
  period?: number;
  phase?: number;
  yHint?: number;
}

export interface SpinningSweeperDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  speed: number;
  phase: number;
  color: string;
  yHint?: number;
}

export interface SidePusherDef {
  id: string;
  side: 'left' | 'right';
  anchorX: number;
  z: number;
  width: number;
  depth: number;
  extendDist: number;
  speed: number;
  phase: number;
  color: string;
  yHint?: number;
}

export interface FoamBlockDef {
  id: string;
  x: number;
  yOffset: number;
  z: number;
  size: number;
  color: string;
  yHint?: number;
}

export type CoinKind = 'coin' | 'gem' | 'giant_star';

export interface CoinDef {
  id: string;
  x: number;
  yOffset: number;
  z: number;
  kind: CoinKind;
  isGiantStar: boolean;
  value: number;
  /** Explicit surface base Y when placed on upper/lower elevated tiers */
  yHint?: number;
}

export interface BonusGateDef {
  id: string;
  x: number;
  z: number;
  bonusCoins: number;
}

export interface RollLevelConfig {
  id: number;
  name: string;
  worldId: RollWorldId;
  worldIndex: number;
  cruiseSpeed: number;
  maxSpeed: number;
  /** Magnet pickup radius (shrinks gradually in higher worlds for precision challenge) */
  magnetRadius: number;
  /** World 1 stays toddler-safe; Worlds 2–6 enforce full one-try failure */
  oneTryEnabled: boolean;
  finishZ: number;
  /** Regular bowling pins (10..28); +1 Golden King Pin is added at the back! */
  pinCount: number;
  segments: TrackSegment[];
  boostPads: BoostPadDef[];
  bouncePads: BouncePadDef[];
  swingPillows: SwingPillowDef[];
  hammers: SmashingHammerDef[];
  spikes: SpikeStripDef[];
  sweepers: SpinningSweeperDef[];
  pushers: SidePusherDef[];
  foamBlocks: FoamBlockDef[];
  coins: CoinDef[];
  bonusGates: BonusGateDef[];
}

export type BallSkinId =
  | 'rainbow'
  | 'watermelon'
  | 'donut'
  | 'soccer'
  | 'basketball'
  | 'dino_egg'
  | 'smiley'
  | 'strawberry'
  | 'galaxy'
  | 'icecream'
  | 'frost_crystal'
  | 'lava_magma'
  | 'froggy'
  | 'lollipop'
  | 'royal_gold'
  | 'cyber_neon';

export interface BallSkinDef {
  id: BallSkinId;
  name: string;
  previewBg: string;
  borderColor: string;
  sparkleColors: readonly string[];
}

export interface RollInput {
  /** Horizontal steer in [-1, 1] (-1 left, +1 right) */
  steerX: number;
  /** Vertical speed control in [-1, 1] (-1 full brake to stop, +1 turbo boost) */
  speedInput: number;
}

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  grounded: boolean;
  onIce: boolean;
  boostTimer: number;
  squash: number; // 1 = normal, <1 squashed, >1 stretched, ~0.2 pancake squish
  popped: boolean;
  /** Normalized quaternion [x, y, z, w] for physically accurate 3D sphere roll */
  quat: [number, number, number, number];
}

export interface CrumbleTileRuntime {
  id: string;
  segmentId: string;
  x: number;
  y: number;
  baseY: number;
  z: number;
  width: number;
  length: number;
  state: 'solid' | 'shaking' | 'falling';
  timer: number;
  vy: number;
}

export interface SmashingHammerRuntime {
  id: string;
  x: number;
  groundY: number;
  z: number;
  width: number;
  length: number;
  period: number;
  phase: number;
  color: string;
  /** Current bottom height of mallet head above groundY (0 = slammed on deck, 5.2 = raised high) */
  headHeight: number;
  /** 0..1 warning glow intensity on floor before slam */
  warningLevel: number;
  slammed: boolean;
}

export interface SpikeStripRuntime {
  id: string;
  x: number;
  groundY: number;
  z: number;
  width: number;
  length: number;
  popup: boolean;
  period: number;
  phase: number;
  /** 0 = fully retracted/safe, 1 = fully extended sharp cones */
  extended: number;
  /** 0..1 warning glow right before popping up */
  warningLevel: number;
}

export interface SpinningSweeperRuntime {
  id: string;
  x: number;
  groundY: number;
  z: number;
  radius: number;
  speed: number;
  phase: number;
  angle: number;
  color: string;
  cooldown: number;
}

export interface SidePusherRuntime {
  id: string;
  side: 'left' | 'right';
  anchorX: number;
  groundY: number;
  z: number;
  width: number;
  depth: number;
  extendDist: number;
  speed: number;
  phase: number;
  color: string;
  /** Current world X center of pusher block */
  currentX: number;
  /** Current extension 0..1 */
  extension: number;
  cooldown: number;
}

export interface FoamBlockRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  size: number;
  color: string;
  hit: boolean;
}

export interface BowlingPinRuntime {
  id: string;
  x: number;
  y: number;
  baseY: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  stripeColor: string;
  isKingPin: boolean;
  hit: boolean;
}

export interface CoinRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  baseY: number;
  kind: CoinKind;
  isGiantStar: boolean;
  value: number;
  collected: boolean;
  collectAnim: number; // 0..1 when flying into ball
}

export interface SwingPillowRuntime {
  id: string;
  pivotX: number;
  pivotY: number;
  z: number;
  armLength: number;
  angle: number;
  x: number;
  y: number;
  pillowRadius: number;
  color: string;
  cooldown: number;
}

export interface BouncePadRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  bounceVy: number;
  bounceAnim: number; // 0..1 spring animation
}

export interface BoostPadRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  slopeY: number;
  width: number;
  length: number;
  boostSpeed: number;
  launchVy: number;
  cooldown: number;
}

export interface BonusGateRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  bonusCoins: number;
  reached: boolean;
}

export type FailReason = 'fall' | 'spike' | 'squish';

export type RollEngineEvent =
  | { type: 'coin'; combo: number; kind: CoinKind; isGiantStar: boolean; x: number; y: number; z: number }
  | { type: 'boost'; x: number; y: number; z: number }
  | { type: 'trampoline'; x: number; y: number; z: number }
  | { type: 'bumper'; x: number; y: number; z: number }
  | { type: 'block_hit'; x: number; y: number; z: number }
  | { type: 'bonus_gate'; bonusCoins: number; x: number; y: number; z: number }
  | { type: 'tile_crack'; x: number; y: number; z: number }
  | { type: 'hammer_slam'; x: number; y: number; z: number }
  | { type: 'pin_knock'; count: number; isKingPin: boolean; x: number; y: number; z: number }
  | { type: 'fail_hit'; reason: FailReason; x: number; y: number; z: number }
  | { type: 'fail'; reason: FailReason }
  | {
      type: 'finish';
      starsEarned: number;
      coinsCollected: number;
      totalCoins: number;
      pinsKnocked: number;
      totalPins: number;
      kingPinKnocked: boolean;
      isStrike: boolean;
    };

export interface RollWorldState {
  level: RollLevelConfig;
  time: number;
  ball: BallState;
  coins: CoinRuntime[];
  foamBlocks: FoamBlockRuntime[];
  bowlingPins: BowlingPinRuntime[];
  swingPillows: SwingPillowRuntime[];
  hammers: SmashingHammerRuntime[];
  spikes: SpikeStripRuntime[];
  sweepers: SpinningSweeperRuntime[];
  pushers: SidePusherRuntime[];
  crumbleTiles: CrumbleTileRuntime[];
  bouncePads: BouncePadRuntime[];
  boostPads: BoostPadRuntime[];
  bonusGates: BonusGateRuntime[];
  collectedCoins: number;
  totalPossibleCoins: number;
  giantStarsCollected: number;
  coinCombo: number;
  coinComboTimer: number;
  pinsKnocked: number;
  kingPinKnocked: boolean;
  isStrike: boolean;
  failed: boolean;
  failReason: FailReason | null;
  failTimer: number;
  failReported: boolean;
  finishTriggered: boolean;
  finishTimer: number;
  completed: boolean;
  starsEarned: number;
  progressRatio: number; // 0..1 along course
}
