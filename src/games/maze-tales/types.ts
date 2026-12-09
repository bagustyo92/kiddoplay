import type { ProfileId } from '../../core/types';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type EpisodeNum = 1 | 2 | 3 | 4 | 5;
export type Direction = 'up' | 'down' | 'left' | 'right';

export type FriendId =
  | 'pip-bunny'
  | 'barnaby-bear'
  | 'lulu-whale'
  | 'mochi-cat'
  | 'pingu-penguin'
  | 'bubo-owl'
  | 'draco-rainbow'
  | 'bip-robot';

export type PropId =
  | 'seed'
  | 'watering-can'
  | 'sprout'
  | 'giant-carrot'
  | 'picnic-basket'
  | 'flower-star'
  | 'bee'
  | 'honey-jar'
  | 'berry-bunch'
  | 'beehive'
  | 'honey-cake'
  | 'bubble-orb'
  | 'sea-shell'
  | 'pearl'
  | 'coral-crown'
  | 'mama-whale'
  | 'donut'
  | 'cherry'
  | 'candy-cane'
  | 'birthday-candle'
  | 'birthday-cake'
  | 'winter-hat'
  | 'snowflake'
  | 'snow-scarf'
  | 'sled'
  | 'snowman'
  | 'firefly'
  | 'lantern'
  | 'crystal'
  | 'moon-key'
  | 'star-nest'
  | 'cloud-red'
  | 'cloud-yellow'
  | 'cloud-blue'
  | 'cloud-purple'
  | 'rainbow-arch'
  | 'battery'
  | 'wrench'
  | 'star-fuel'
  | 'rocket-nose'
  | 'rocket-ship'
  | 'gold-star';

export type WallStyle =
  | 'hedge'
  | 'woodland'
  | 'coral'
  | 'candy'
  | 'ice'
  | 'crystal-cave'
  | 'cloud'
  | 'space-hull';

export type AmbientKind =
  | 'petals'
  | 'pollen'
  | 'bubbles'
  | 'sprinkles'
  | 'snow'
  | 'fireflies'
  | 'sparkles'
  | 'stars';

export type StoryMusicMood =
  | 'map'
  | 'intro_curious'
  | 'intro_surprise'
  | 'explore'
  | 'chase'
  | 'rainbow_power'
  | 'near_goal'
  | 'outro_happy'
  | 'cliffhanger';

export type CritterKind =
  | 'caterpillar'
  | 'bee'
  | 'crab'
  | 'donut-monster'
  | 'snowball'
  | 'bat'
  | 'storm-cloud'
  | 'mini-ufo';

export type ChaserRole = 'wanderer' | 'chaser' | 'ambusher' | 'boss';

export type ChaserMode = 'patrol' | 'chase' | 'flee' | 'napping';

export type CutsceneIntroAction =
  | 'friend-waves'
  | 'wind-blow'
  | 'item-rolls'
  | 'trail-sparkles'
  | 'dark-dim'
  | 'rainbow-fades'
  | 'rocket-shakes'
  | 'yummy-craving';

export type CutsceneOutroAction =
  | 'joy-hop'
  | 'hug'
  | 'party'
  | 'launch'
  | 'rainbow-burst';

export type CliffhangerAction =
  | 'bounce-away'
  | 'sparkle-ahead'
  | 'friend-points'
  | 'portal-opens'
  | 'clouds-drift'
  | 'none';

export interface StoryCutsceneSpec {
  introAction: CutsceneIntroAction;
  introMood: 'intro_curious' | 'intro_surprise';
  focusProp: PropId;
  secondaryProp?: PropId;
  outroAction: CutsceneOutroAction;
  rewardProp: PropId;
  cliffhangerAction: CliffhangerAction;
  cliffhangerProp?: PropId;
}

export interface ChapterPalette {
  skyTop: string;
  skyBottom: string;
  floorLight: string;
  floorAlt: string;
  pathDot: string;
  wallTop: string;
  wallSide: string;
  wallBorder: string;
  wallAccent: string;
  cardGradient: string;
  accentColor: string;
  dimColor: string;
}

export interface ChapterTheme {
  id: ChapterId;
  title: string;
  friendId: FriendId;
  critterKind: CritterKind;
  hatId: string;
  wallStyle: WallStyle;
  ambient: AmbientKind;
  palette: ChapterPalette;
  footstepSurface: 'normal' | 'ice' | 'syrup' | 'water';
}

export interface EpisodeMechanicSpec {
  /** Number of bonus collectibles placed on side branches (determines 2★ / 3★) */
  bonusCount: number;
  /** Whether player must pick up a story item before reaching the goal */
  requiredItem?: PropId;
  /** Number of color portal pairs (0..2) */
  portalPairs?: number;
  /** Number of color key + matching gate pairs (0..2) */
  keyGates?: number;
  /** Number of floor switch + retracting bridge pairs (0..1) */
  switchBridges?: number;
  /** Number of sticky syrup / slow puddles */
  syrupCount?: number;
  /** Number of speed boost pads */
  boostCount?: number;
  /** Number of slippery ice slide strips */
  iceStrips?: number;
  /** Whether soft firefly lantern fog is active */
  lanternFog?: boolean;
  /** Extra firefly lanterns inside fog levels that expand glow */
  fireflyCount?: number;
  /** Pac-Man style mischievous critters progressing across episodes */
  chasers?: readonly ChaserRole[];
  /** Number of Rainbow Power Stars (Pac-Man turn-the-tables counterplay!) */
  powerStars?: number;
  /** Extra loop openings (0 = pure tree maze, higher = Pac-Man escape loops) */
  braidRatio?: number;
}

export interface EpisodeConfig {
  levelId: number;
  chapterId: ChapterId;
  episodeNum: EpisodeNum;
  seed: number;
  cols: number;
  rows: number;
  goalProp: PropId;
  bonusProp: PropId;
  mechanics: EpisodeMechanicSpec;
  story: StoryCutsceneSpec;
}

export interface CellCoord {
  c: number;
  r: number;
}

export interface MazeCell {
  c: number;
  r: number;
  walls: Record<Direction, boolean>;
}

export type GateColor = 'gold' | 'coral' | 'aqua' | 'violet';

export interface PortalPair {
  id: number;
  color: GateColor;
  a: CellCoord;
  b: CellCoord;
}

export interface KeyGate {
  id: number;
  color: GateColor;
  keyCell: CellCoord;
  gateFrom: CellCoord;
  gateTo: CellCoord;
  gateDir: Direction;
  unlocked: boolean;
}

export interface SwitchBridge {
  id: number;
  color: GateColor;
  switchCell: CellCoord;
  bridgeFrom: CellCoord;
  bridgeTo: CellCoord;
  bridgeDir: Direction;
  activated: boolean;
}

export interface BonusItem {
  id: number;
  cell: CellCoord;
  prop: PropId;
  collected: boolean;
}

export interface RequiredStoryItem {
  cell: CellCoord;
  prop: PropId;
  collected: boolean;
}

export interface FireflyPickup {
  id: number;
  cell: CellCoord;
  collected: boolean;
}

export interface RainbowPowerStar {
  id: number;
  cell: CellCoord;
  collected: boolean;
}

export interface MazeChaser {
  id: number;
  role: ChaserRole;
  kind: CritterKind;
  homeCell: CellCoord;
  x: number;
  y: number;
  facing: Direction;
  baseSpeed: number;
  mode: ChaserMode;
  /** Brief wake-up / post-reset grace timer so hero always starts safely */
  graceTimer: number;
  /** Floating "!" alert badge timer */
  alertTimer: number;
  /** Floating "?" confused badge timer when wanderer loses hero */
  confusedTimer: number;
  /** Remaining nap seconds at homeCell after being popped in Rainbow Power mode */
  napTimer: number;
  /** Mini-boss telegraphed dash timers */
  dashCooldown: number;
  dashTelegraph: number;
  dashTimer: number;
  dashDir: Direction | null;
  path: CellCoord[];
  repathTimer: number;
}

export interface GeneratedMaze {
  cols: number;
  rows: number;
  cells: MazeCell[][];
  start: CellCoord;
  goal: CellCoord;
  bonuses: BonusItem[];
  requiredItem: RequiredStoryItem | null;
  portals: PortalPair[];
  keyGates: KeyGate[];
  switchBridges: SwitchBridge[];
  syrupCells: CellCoord[];
  boostCells: CellCoord[];
  iceCells: CellCoord[];
  fireflies: FireflyPickup[];
  powerStars: RainbowPowerStar[];
  chasers: MazeChaser[];
  lanternFog: boolean;
}

export type GamePhase = 'intro' | 'playing' | 'outro' | 'victory';

export interface MagicBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  progress: number;
}

export interface FloatingBurst {
  x: number;
  y: number;
  color: string;
  prop?: PropId;
  age: number;
  maxAge: number;
}

export interface GuideButterfly {
  active: boolean;
  autoPeek: boolean;
  path: CellCoord[];
  x: number;
  y: number;
  pathIndex: number;
  timer: number;
}

export type MazeEvent =
  | { type: 'footstep'; surface: 'normal' | 'ice' | 'syrup' | 'water' }
  | { type: 'bonus_collect'; count: number; total: number; x: number; y: number }
  | { type: 'required_collect'; prop: PropId; x: number; y: number }
  | { type: 'key_gate_open'; color: GateColor; x: number; y: number }
  | { type: 'switch_bridge_open'; color: GateColor; x: number; y: number }
  | { type: 'portal_warp'; color: GateColor; x: number; y: number }
  | { type: 'boost_pad'; x: number; y: number }
  | { type: 'syrup_splash'; x: number; y: number }
  | { type: 'firefly_catch'; x: number; y: number }
  | { type: 'chaser_alert'; x: number; y: number }
  | { type: 'rainbow_power_start'; duration: number; x: number; y: number }
  | { type: 'chaser_pop'; x: number; y: number }
  | { type: 'caught_reset'; x: number; y: number }
  | { type: 'boss_dash'; x: number; y: number }
  | { type: 'hint_appear'; auto: boolean }
  | { type: 'story_beat'; mood: 'curious' | 'surprise' | 'happy' | 'cliffhanger' }
  | { type: 'phase_change'; phase: GamePhase }
  | { type: 'goal_locked_nudge' }
  | { type: 'episode_complete'; stars: number };

export interface MazeRuntimeState {
  profileId: ProfileId;
  hatId: string;
  episode: EpisodeConfig;
  theme: ChapterTheme;
  maze: GeneratedMaze;
  phase: GamePhase;
  phaseTime: number;
  elapsed: number;
  /** Zoom blend 0 = close-up story vignette, 1 = full maze board */
  cameraZoom: number;
  /** Hero continuous position in cell coordinates (center of (c,r) is (c+0.5, r+0.5)) */
  playerX: number;
  playerY: number;
  facing: Direction;
  walkCycle: number;
  isMoving: boolean;
  /** Slippery ice sliding direction if currently gliding */
  slidingDir: Direction | null;
  boostTimer: number;
  rainbowTimer: number;
  rainbowMaxDuration: number;
  caughtFlashTimer: number;
  portalCooldown: number;
  invulnTimer: number;
  boingTimer: number;
  goalNudgeTimer: number;
  /** Whether a chaser is actively chasing close by (drives adaptive chase music!) */
  chaserThreat: boolean;
  /** Tap-to-go waypoint queue */
  tapQueue: CellCoord[];
  /** Visited cell keys `"c,r"` */
  visitedCells: Set<string>;
  /** Ordered recent footprint positions */
  footprints: Array<{ x: number; y: number; alpha: number }>;
  /** Dead-end cell keys `"c,r"` dimmed after visiting */
  dimmedDeadEnds: Set<string>;
  /** Permanently lit cells for Lantern Fog levels */
  litCells: Set<string>;
  lanternRadius: number;
  /** Time since hero last made progress toward a new cell */
  idleTimer: number;
  butterfly: GuideButterfly;
  beams: MagicBeam[];
  bursts: FloatingBurst[];
  starsEarned: number;
  /** Whether hero is near goal (drives adaptive music sparkle!) */
  nearGoal: boolean;
  toddlerAssist: boolean;
  compactMazes: boolean;
  peacefulMode: boolean;
}
