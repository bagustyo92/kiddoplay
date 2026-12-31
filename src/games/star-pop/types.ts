export type StarPopWorldId = 'cloudy' | 'candy' | 'bubble' | 'galaxy' | 'cosmos';

export interface StarPopWorldTheme {
  id: StarPopWorldId;
  name: string;
  worldNumber: number;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  accentColor: string;
  cardBg: string;
  cardBorder: string;
  cardInk: string;
  decorTint: string;
}

export type ShipModelId =
  | 'star-rocket'
  | 'bubble-ufo'
  | 'candy-jet'
  | 'bumble-ship'
  | 'dino-shuttle'
  | 'starfish-fighter'
  | 'unicorn-jet'
  | 'dragon-rocket'
  | 'crown-cruiser'
  | 'galaxy-phoenix';

export type ShipPerkId =
  | 'balanced'
  | 'wide-magnet'
  | 'swift'
  | 'rapid-fire'
  | 'extra-heart'
  | 'graze-x2'
  | 'shield-plus'
  | 'power-shots'
  | 'start-lv2'
  | 'phoenix-wing';

export interface ShipConfig {
  id: ShipModelId;
  name: string;
  perk: ShipPerkId;
  perkBadge: string;
  unlockAtStars: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  outlineColor: string;
  windowColor: string;
}

export type ShotStyleId =
  | 'starlight'
  | 'bubble'
  | 'rainbow'
  | 'heart'
  | 'lightning'
  | 'boomerang'
  | 'firework';

export interface ShotStyleConfig {
  id: ShotStyleId;
  name: string;
  shortLabel: string;
  icon: string;
  capsuleColor: string;
  unlockAtStars: number;
  colors: readonly string[];
  outlineColor: string;
}

export type EnemyKind =
  | 'balloon-cloud'
  | 'paper-bird'
  | 'windmill-spinner'
  | 'swirl-candy'
  | 'donut-ufo'
  | 'gummy-tank'
  | 'space-jelly'
  | 'starfish'
  | 'bubble-clam'
  | 'goofy-alien'
  | 'mini-comet'
  | 'meteor-crab'
  | 'prism-drone'
  | 'crystal-captain'
  | 'bonus-pinata';

export type EnemyAttackArchetype =
  | 'puffer'
  | 'burst'
  | 'aimed-fan'
  | 'spinner'
  | 'split-orb'
  | 'mini-laser'
  | 'mini-spiral'
  | 'none';

export type EnemyBulletTier = 1 | 2 | 3 | 4 | 5;

export type BossKind =
  | 'fluffy-blimp'
  | 'king-puff'
  | 'lollipop-turret'
  | 'captain-donut'
  | 'starfish-boss'
  | 'giggle-octo'
  | 'ufo-twins'
  | 'disco-king'
  | 'prism-sentinel'
  | 'empress-nova';

export type BossPatternKind =
  | 'wide-fan'
  | 'radial-ring'
  | 'rotating-spiral'
  | 'sweeping-cross'
  | 'aimed-volley'
  | 'split-barrage'
  | 'laser-beam'
  | 'twin-laser';

export type FormationKind =
  | 'twin-flank-grid'
  | 'diving-grid'
  | 'figure-8'
  | 'carousel'
  | 'cross-sweep'
  | 'captain-escort';

export interface WaveDefinition {
  formation: FormationKind;
  enemyKind: EnemyKind;
  secondaryKind?: EnemyKind; // Escort or captain companion kind
  count: number;
  hp: number;
  speed: number;
  shoots: boolean;
  fireInterval: number;
  bulletSpeed: number;
  rippleFire?: boolean; // Staggered left-to-right wave volley!
  includesBonusPinata?: boolean;
  guaranteedPowerUp?: PowerUpKind;
  guaranteedWeaponType?: ShotStyleId;
}

export interface BossDefinition {
  kind: BossKind;
  name: string;
  isGiant: boolean;
  maxHp: number;
  radius: number;
  fireInterval: number;
  bulletSpeed: number;
  bulletCount: number;
  moveSpeed: number;
  patterns: readonly BossPatternKind[];
  phase2Patterns: readonly BossPatternKind[];
  laserColor: string;
}

export interface StarPopStageConfig {
  id: number;
  name: string;
  worldId: StarPopWorldId;
  worldIndex: number; // 1..4
  bulletTier: EnemyBulletTier; // Drives enemy shot complexity rather than sparseness!
  starThresholds: [number, number, number];
  waves: readonly WaveDefinition[];
  boss: BossDefinition;
}

export type PowerUpKind = 'weapon' | 'wingmen' | 'shield' | 'nova' | 'magnet' | 'heart';

export interface PlayerShipState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
  radius: number;
  coreHitRadius: number;
  weaponType: ShotStyleId;
  weaponLevel: number;
  fireCooldown: number;
  burstRemaining: number;
  muzzleFlashTimer: number;
  recoilOffset: number;
  invulnTimer: number;
  shieldTimer: number;
  wingmenTimer: number;
  magnetTimer: number;
  wingmenFireCooldown: number;
  feverFireCooldown: number;
  boingAnimTimer: number;
  grazeGlowTimer: number;
}

export interface PlayerBullet {
  id: number;
  kind: ShotStyleId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  age: number;
  wavePhase: number;
  waveAmp: number;
  radius: number;
  damage: number;
  pierceLeft: number;
  splashRadius: number;
  homingTurnRate: number;
  colorIndex: number;
  fromWingman?: boolean;
  isFeverShot?: boolean;
  hitIds?: number[];
  boomerangArc?: number;
  boomerangInitialVy?: number;
  spinSpeed?: number;
  fuseTimer?: number;
  fireworkShrapnel?: number;
  isShrapnel?: boolean;
  chainJumps?: number;
  chainRange?: number;
}

export interface LightningArcEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  seed: number;
}

export interface EnemyBullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  ringColor: string;
  shape: 'orb' | 'diamond' | 'star' | 'split';
  age: number;
  grazed: boolean;
  splitTimer?: number; // When > 0 and hits 0, splits into 4 slow neon stars!
}

export interface LaserBeamEntity {
  id: number;
  owner: 'boss' | 'enemy';
  ownerId: number;
  offsetX: number;
  x: number;
  startY: number;
  width: number;
  color: string;
  phase: 'telegraph' | 'firing' | 'fade';
  timer: number;
  duration: number;
}

export type EnemyMotionMode =
  | 'grid-hover'
  | 'diving-grid'
  | 'figure-8'
  | 'carousel'
  | 'cross-sweep';

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  archetype: EnemyAttackArchetype;
  motionMode: EnemyMotionMode;
  isCaptain?: boolean;
  x: number;
  y: number;
  startX: number;
  startY: number;
  homeX: number;
  homeY: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitCenterX: number;
  orbitCenterY: number;
  orbitDir?: 1 | -1;
  entryTimer: number;
  entryDuration: number;
  entryDelay: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  age: number;
  phase: number;
  diveState: 'none' | 'telegraph' | 'diving' | 'returning';
  diveTimer: number;
  diveTargetX: number;
  shoots: boolean;
  fireCooldown: number;
  fireInterval: number;
  bulletSpeed: number;
  chargeTimer: number;
  burstRemaining: number;
  burstDelay: number;
  attackFlash: number;
  hitFlash: number;
  dropPowerUp?: PowerUpKind;
  dropWeaponType?: ShotStyleId;
}

export type BossMood = 'happy' | 'puff' | 'oops' | 'dizzy' | 'super';

export interface BossEntity {
  def: BossDefinition;
  x: number;
  y: number;
  targetY: number;
  vx: number;
  hp: number;
  maxHp: number;
  phase2: boolean;
  age: number;
  entering: boolean;
  fireCooldown: number;
  telegraphTimer: number;
  nextPattern: BossPatternKind;
  attackPatternIndex: number;
  activeBurstType: 'none' | 'spiral' | 'cross' | 'aimed';
  activeBurstShotsLeft: number;
  activeBurstInterval: number;
  activeBurstAngle: number;
  attackAnimTimer: number;
  phase2AnimTimer: number;
  hitFlash: number;
  mood: BossMood;
  moodTimer: number;
  dropHelperCooldown: number;
}

export interface PickupEntity {
  id: number;
  kind: 'star' | PowerUpKind;
  weaponType?: ShotStyleId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  value: number;
  age: number;
}

export interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  shape: 'circle' | 'star' | 'confetti' | 'ring';
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
}

export interface NovaWaveEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface CelebrationFriend {
  x: number;
  y: number;
  targetY: number;
  color: string;
  kind: 'star' | 'alien';
  phase: number;
}

export interface StarPopSteerInput {
  active: boolean;
  targetX: number;
  targetY: number;
  dirX?: number;
  dirY?: number;
}

export type StarPopEngineEvent =
  | { type: 'pew'; weaponLevel: number; weaponType: ShotStyleId }
  | { type: 'enemy_pop'; combo: number; isBonus: boolean }
  | { type: 'star_collect'; combo: number }
  | { type: 'graze'; x: number; y: number }
  | { type: 'powerup'; kind: PowerUpKind; weaponType?: ShotStyleId; switchedWeapon?: boolean }
  | { type: 'fever_start' }
  | { type: 'nova' }
  | { type: 'boing'; heartsLeft: number }
  | { type: 'shield_absorb' }
  | { type: 'boss_enter'; isGiant: boolean; name: string }
  | { type: 'boss_phase2' }
  | { type: 'boss_laser_warn' }
  | { type: 'boss_laser_fire' }
  | { type: 'boss_hit' }
  | { type: 'boss_pop'; isGiant: boolean }
  | { type: 'stage_clear'; stars: number; score: number }
  | { type: 'stage_retry'; score: number };

export interface StarPopGameState {
  stage: StarPopStageConfig;
  world: StarPopWorldTheme;
  ship: ShipConfig;
  shotStyle: ShotStyleConfig;
  arenaWidth: number;
  arenaHeight: number;
  elapsed: number;
  scrollOffset: number;
  shakeTimer: number;
  shakeIntensity: number;
  toddlerMode: boolean;
  hearts: number;
  maxHearts: number;
  player: PlayerShipState;
  playerBullets: PlayerBullet[];
  enemyBullets: EnemyBullet[];
  laserBeams: LaserBeamEntity[];
  enemies: EnemyEntity[];
  boss: BossEntity | null;
  pickups: PickupEntity[];
  particles: PopParticle[];
  lightningArcs: LightningArcEffect[];
  novaWaves: NovaWaveEffect[];
  celebrationFriends: CelebrationFriend[];
  waveIndex: number;
  totalWaves: number;
  waveDelayTimer: number;
  waveElapsed: number;
  stagePhase: 'waves' | 'boss' | 'celebrating' | 'complete' | 'retry';
  celebrationTimer: number;
  score: number;
  poppedCount: number;
  grazeCount: number;
  boingCount: number;
  combo: number;
  comboTimer: number;
  feverCharge: number;
  feverTimer: number;
  starsEarned: number;
  superPilotBonus: number;
}
