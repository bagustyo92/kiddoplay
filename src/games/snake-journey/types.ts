export type WorldId = 'meadow' | 'beach' | 'jungle' | 'space';

export type FruitKind =
  | 'apple'
  | 'berry'
  | 'pear'
  | 'watermelon'
  | 'pineapple'
  | 'coconut'
  | 'mango'
  | 'banana'
  | 'starfruit'
  | 'donut'
  | 'candy';

export type PowerUpKind = 'speed' | 'magnet' | 'shield';

export type ObstacleKind = 'mushroom' | 'puddle' | 'pinata';

export type ThreatRelation = 'edible' | 'even' | 'danger';

export type ArenaEventKind = 'candy_rain' | 'mega_pinata' | 'power_drop';

export interface WorldTheme {
  id: WorldId;
  name: string;
  worldNumber: number;
  groundPrimary: string;
  groundSecondary: string;
  borderColor: string;
  cardBg: string;
  cardBorder: string;
  cardInk: string;
  fruits: FruitKind[];
  decorAccent: string;
}

export interface StageConfig {
  id: number;
  name: string;
  worldId: WorldId;
  worldIndex: number; // 1..2 inside world
  arenaWidth: number;
  arenaHeight: number;
  starThresholds: [number, number, number];
  foodCount: number;
  rivalCount: number;
  rivalSpeed: number;
  rivalAggression: number; // 0..1
  powerUps: PowerUpKind[];
  mushroomCount: number;
  puddleCount: number;
  pinataCount: number;
  eventInterval: number; // seconds between arena fun events
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface SnakeSkin {
  id: string;
  name: string;
  unlockAtLevel: number;
  bodyColors: string[];
  outlineColor: string;
  cheekColor: string;
  pattern: 'solid' | 'stripe' | 'spots' | 'rainbow';
}

export interface SnakeHat {
  id: string;
  name: string;
  unlockAtLevel: number;
  kind: 'none' | 'sunhat' | 'bow' | 'party' | 'crown' | 'astro';
}

export interface BellyBulge {
  /** 0 = head/neck, 1 = tail tip */
  progress: number;
  strength: number;
}

export interface SnakeEntity {
  id: string;
  isPlayer: boolean;
  skin: SnakeSkin;
  hat: SnakeHat;
  x: number;
  y: number;
  angle: number;
  speed: number;
  snakeLevel: number;
  xp: number;
  xpToNext: number;
  score: number;
  radius: number;
  targetSegments: number;
  segments: Vec2[];
  invulnTimer: number;
  bodyBiteCooldown: number;
  panicBoostTimer: number;
  speedTimer: number;
  magnetTimer: number;
  shieldTimer: number;
  hurtFlashTimer: number;
  chompAnimTimer: number;
  happyTimer: number;
  levelUpTimer: number;
  mouthOpen: number; // 0..1 smooth wide-open mouth anticipation!
  isPanicked: boolean;
  isDashing: boolean;
  bellyBulges: BellyBulge[];
  lookX: number;
  lookY: number;
  aiTurnTimer: number;
  aiWanderAngle: number;
  aiDashTimer: number;
}

export interface FoodItem {
  id: number;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  kind: FruitKind;
  color: string;
  outlineColor?: string;
  scoreValue: number;
  xpValue: number;
  radius: number;
  bobPhase: number;
  isTreat: boolean;
  isChunk?: boolean;
  ttl?: number;
  maxTtl?: number;
}

export interface PowerUpItem {
  id: number;
  x: number;
  y: number;
  kind: PowerUpKind;
  radius: number;
  bobPhase: number;
}

export interface ObstacleItem {
  id: number;
  x: number;
  y: number;
  kind: ObstacleKind;
  radius: number;
  wobble: number;
  respawnTimer: number;
  isMega?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'confetti';
  rotation: number;
  vRot: number;
}

export interface SwallowAnim {
  startX: number;
  startY: number;
  targetSnakeId: string;
  color: string;
  outlineColor: string;
  radius: number;
  isRival: boolean;
  elapsed: number;
  duration: number;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface LeaderboardEntry {
  id: string;
  isPlayer: boolean;
  color: string;
  snakeLevel: number;
  score: number;
}

export interface SteerInput {
  active: boolean;
  worldX: number;
  worldY: number;
  dirX?: number;
  dirY?: number;
  dash?: boolean;
}

export type EngineEvent =
  | { type: 'eat_fruit'; combo: number }
  | { type: 'bite_segment'; x: number; y: number; slicedCount: number; points: number }
  | { type: 'tail_bitten'; lostSegments: number; newLevel: number }
  | { type: 'eat_rival'; x: number; y: number; points: number }
  | { type: 'level_up'; newLevel: number }
  | { type: 'bump'; heartsLeft: number }
  | { type: 'bounce' }
  | { type: 'powerup'; kind: PowerUpKind }
  | { type: 'pinata_pop'; x: number; y: number; mega: boolean }
  | { type: 'dash_start' }
  | { type: 'arena_event'; kind: ArenaEventKind }
  | { type: 'milestone'; stars: number; unlockedNextStage: boolean }
  | { type: 'run_end'; score: number; stars: number; maxSnakeLevel: number; rivalsPopped: number };

export interface EngineState {
  stage: StageConfig;
  world: WorldTheme;
  status: 'playing' | 'finished';
  elapsed: number;
  score: number;
  hearts: number;
  maxHearts: number;
  dashEnergy: number; // 0..1
  maxSnakeLevel: number;
  rivalsPopped: number;
  starsEarned: number;
  eatCombo: number;
  eatComboTimer: number;
  kingSnakeId: string;
  leaderboard: LeaderboardEntry[];
  player: SnakeEntity;
  rivals: SnakeEntity[];
  foods: FoodItem[];
  powerUps: PowerUpItem[];
  obstacles: ObstacleItem[];
  particles: Particle[];
  swallows: SwallowAnim[];
  floatingPopups: FloatingPopup[];
  pendingRivalRespawns: number[];
  powerUpSpawnTimer: number;
  arenaEventTimer: number;
  shakeTimer: number;
  shakeIntensity: number;
  steerIndicator: { x: number; y: number; alpha: number };
}
