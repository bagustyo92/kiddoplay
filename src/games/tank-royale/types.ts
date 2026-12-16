import type { TankRoyaleId, TankRoyaleProgress, TankRoyaleUpgradeKey } from '../../core/types';

export type TankRoyaleMode = 'tutorial' | 'campaign' | 'expedition' | 'rumble' | 'passplay';

export type BattleAllianceMode = 'duel' | 'ffa';

export type ChapterBiomeId = 'valley' | 'desert' | 'frost' | 'volcano' | 'moon';

export type WeaponId =
  // 3 shared base weapons (unlimited)
  | 'shell'
  | 'triple'
  | 'bouncer'
  // Scout specials
  | 'cluster'
  | 'roller'
  // Frosty specials
  | 'frost_nova'
  | 'icicle_rain'
  // Blazer specials
  | 'rocket_barrage'
  | 'lava_napalm'
  // Boing specials
  | 'super_bouncer'
  | 'hopping_mines'
  // Volt specials
  | 'plasma_laser'
  | 'shock_pulse'
  // Nova specials
  | 'sky_strike'
  | 'mega_nova';

export type WeaponProjectileKind =
  | 'ballistic'
  | 'triple'
  | 'bouncer'
  | 'cluster'
  | 'roller'
  | 'frost'
  | 'marker_rain'
  | 'barrage'
  | 'napalm'
  | 'mines'
  | 'laser'
  | 'shock'
  | 'mega';

export interface TankSkinDef {
  id: string;
  name: string;
  bodyMain: string;
  bodyDark: string;
  bodyHighlight: string;
  turretColor: string;
  stripeColor: string;
  glowColor: string;
  pattern: 'solid' | 'stripe' | 'camo' | 'chevron' | 'star' | 'neon';
}

export interface TankChassisDef {
  id: TankRoyaleId;
  name: string;
  tagline: string;
  icon: string;
  unlockCost: number;
  baseHp: number;
  baseFuel: number;
  speed: number;
  climbPower: number;
  specialWeapons: readonly [WeaponId, WeaponId];
  defaultSkinId: string;
  silhouette: 'scout' | 'frosty' | 'blazer' | 'boing' | 'volt' | 'nova';
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  kind: WeaponProjectileKind;
  isSpecial: boolean;
  cooldown: number; // 0 for base weapons, 2-3 for specials
  damage: number;
  blastRadius: number;
  craterRadius: number;
  knockback: number;
  windImmune: boolean;
  canTapMidAir: boolean;
  color: string;
  trailColor: string;
  sfxStyle: 'shell' | 'rocket' | 'laser' | 'frost' | 'bouncy' | 'mega';
}

export interface GlobalUpgradeDef {
  key: TankRoyaleUpgradeKey;
  name: string;
  icon: string;
  shortStat: string;
  costs: readonly [number, number, number, number]; // Lv 1->2, 2->3, 3->4, 4->5
}

export interface ChapterBiomeDef {
  id: ChapterBiomeId;
  chapterNumber: number; // 1..5
  name: string;
  subtitle: string;
  icon: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillBack: string;
  hillMid: string;
  groundTop: string;
  groundMid: string;
  groundDeep: string;
  accentColor: string;
  gravityScale: number;
  craterScale: number;
  windMax: number;
  aimGuideSeconds: number;
  iceSlideFactor: number; // >0 in Frosty Peaks
  lavaLevelOffset: number | null; // Height above bottom floor where lava sits (Volcano)
  particleKind: 'none' | 'leaf' | 'sand' | 'snow' | 'ember' | 'star';
  gimmickLabel: string;
}

export interface CampaignStageDef {
  id: number; // 1..20
  chapterNumber: number; // 1..5
  stageInChapter: number; // 1..4
  biomeId: ChapterBiomeId;
  name: string;
  alliance: BattleAllianceMode;
  enemyCount: number; // 1..7 (total tanks = enemyCount + 1)
  enemyTier: number; // 0..5 scaling AI HP/damage
  aiAccuracy: number; // 0.35..0.92
  bossTankId?: TankRoyaleId;
  isBossStage?: boolean;
  seed: number;
}

export type ExpeditionCardKind =
  | 'heal_40'
  | 'damage_15'
  | 'points_30'
  | 'reset_cd'
  | 'max_hp_25'
  | 'fuel_boost';

export interface ExpeditionCardDef {
  id: ExpeditionCardKind;
  name: string;
  icon: string;
  description: string;
  accent: string;
}

export interface TankEntity {
  id: string;
  name: string;
  controller: 'player1' | 'player2' | 'ai';
  chassisId: TankRoyaleId;
  skinId: string;
  isBoss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number; // Terrain tilt radians
  facing: 1 | -1;
  aimAngleRad: number; // Standard world radians (-PI/4 = right-up 45°)
  aimPower: number; // 0.12..1.0
  lastShotAngleRad: number | null;
  lastShotPower: number | null;
  hp: number;
  maxHp: number;
  displayHp: number; // Smoothly trailing HP bar
  fuel: number;
  maxFuel: number;
  alive: boolean;
  koCause: 'damage' | 'pit' | 'lava' | null;
  selectedWeaponId: WeaponId;
  weapons: WeaponId[];
  cooldowns: Partial<Record<WeaponId, number>>;
  /** Global + expedition + chassis multipliers */
  damageMult: number;
  specialMult: number;
  blastMult: number;
  /** Tactical status flags */
  shieldActive: boolean; // From Skip Turn (-25% incoming dmg until next turn)
  skippedLastTurn: boolean;
  frozenTurns: number; // Cannot move while > 0; takes +15% brittle dmg
  lastAttackerId: string | null;
  recoil: number; // 0..1 visual turret recoil
  hitFlash: number; // 0..1 white flash
}

export interface ProjectileEntity {
  id: string;
  ownerId: string;
  weaponId: WeaponId;
  kind: WeaponProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  blastRadius: number;
  craterRadius: number;
  knockback: number;
  windImmune: boolean;
  canTapMidAir: boolean;
  hasSplit: boolean;
  bouncesLeft: number;
  rollerTimeLeft: number;
  age: number;
  maxAge: number;
  color: string;
  trailColor: string;
  trail: Array<{ x: number; y: number }>;
  isChild: boolean;
}

export interface NapalmZone {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  radius: number;
  turnsRemaining: number;
  damage: number;
}

export interface MineEntity {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  armed: boolean;
  radius: number;
  damage: number;
  blastRadius: number;
  craterRadius: number;
  ttlTurns: number;
}

export interface SupplyCrate {
  id: string;
  kind: 'heal' | 'points' | 'charge';
  x: number;
  y: number;
  vy: number;
  landed: boolean;
  bobPhase: number;
}

export interface LaserBeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ExplosionFx {
  x: number;
  y: number;
  radius: number;
  color: string;
  ringColor: string;
  life: number;
  maxLife: number;
  kind: 'normal' | 'frost' | 'shock' | 'mega' | 'lava';
}

export interface ParachuteEjectFx {
  x: number;
  y: number;
  vy: number;
  swayPhase: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface BattleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravityScale: number;
}

export type TurnPhase =
  | 'player_aim'
  | 'ai_thinking'
  | 'firing_burst'
  | 'projectiles_active'
  | 'resolving'
  | 'expedition_draft'
  | 'victory'
  | 'defeat';

export interface ScoreBreakdown {
  hitPoints: number;
  directHits: number;
  multiHitBonus: number;
  koPoints: number;
  cratePoints: number;
  maxStreak: number;
  chapterWinBonus: number;
  crowdWinBonus: number;
  starWinBonus: number;
  sharpshooterBonus: number;
  totalPoints: number;
  starsEarned: number;
  shotsFired: number;
  shotsHit: number;
  enemiesEliminated: number;
}

export interface ExpeditionRunBuffs {
  wave: number;
  carriedHpRatio: number | null;
  bonusDamageMult: number;
  bonusMaxHp: number;
  bonusPointsMult: number;
  bonusFuel: number;
  accumulatedPoints: number;
  accumulatedKos: number;
}

export interface BattleStartConfig {
  mode: TankRoyaleMode;
  biomeId: ChapterBiomeId;
  alliance: BattleAllianceMode;
  stageId?: number | null;
  stageName: string;
  enemyCount: number;
  enemyTier: number;
  aiAccuracy: number;
  bossTankId?: TankRoyaleId;
  seed: number;
  progress: TankRoyaleProgress;
  easyAim: boolean;
  /** Optional Pass-and-Play Player 2 tank/skin */
  player2TankId?: TankRoyaleId;
  player2SkinId?: string;
  /** Optional Expedition carry-over state */
  expeditionBuffs?: ExpeditionRunBuffs;
}

export type TankEngineEvent =
  | { type: 'fire'; style: WeaponDef['sfxStyle'] }
  | { type: 'explosion'; scale: number; kind: ExplosionFx['kind'] }
  | { type: 'hit'; isDirect: boolean; streak: number }
  | { type: 'bounce' }
  | { type: 'frost' }
  | { type: 'shield' }
  | { type: 'crate_pickup'; kind: SupplyCrate['kind'] }
  | { type: 'ko'; isPlayer: boolean }
  | { type: 'victory' }
  | { type: 'defeat' }
  | { type: 'turn_changed'; activeTankId: string; controller: TankEntity['controller'] };

export interface CameraState {
  x: number; // World center X
  y: number; // World center Y
  /** User-controlled zoom multiplier (minZoom fit-all .. 1.85 close-up), preserved across turns */
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  /** Remembered zoom before toggling full-map overview shortcut */
  preOverviewZoom: number;
  overview: boolean;
  /** True while user has panned away to scout; stays put until Fire or Center button! */
  manualPanActive: boolean;
  /** Inertial glide velocity after a touch swipe pan */
  panVelX: number;
  panVelY: number;
  shakeTimer: number;
  shakeMag: number;
}

export interface TankBattleState {
  mode: TankRoyaleMode;
  alliance: BattleAllianceMode;
  stageId: number | null;
  stageName: string;
  biome: ChapterBiomeDef;
  worldWidth: number;
  worldHeight: number;
  lavaY: number | null;
  gravity: number;
  wind: number; // -30..+30
  windChangeCounter: number;
  roundNumber: number;
  turnPhase: TurnPhase;
  phaseTimer: number;
  fastForward: boolean;
  easyAim: boolean;
  tanks: TankEntity[];
  activeTankIndex: number;
  initialEnemyCount: number;
  projectiles: ProjectileEntity[];
  napalmZones: NapalmZone[];
  mines: MineEntity[];
  crates: SupplyCrate[];
  lasers: LaserBeamFx[];
  explosions: ExplosionFx[];
  parachutes: ParachuteEjectFx[];
  popups: FloatingPopup[];
  particles: BattleParticle[];
  /** Pending burst shots (Rocket Barrage / Sky Strike / Icicle Rain) */
  pendingBurst: Array<{
    delay: number;
    spawn: () => void;
  }>;
  /** Per-turn tracking for streak & multi-hit scoring */
  turnHitEnemyIds: string[];
  playerStreak: number;
  maxStreak: number;
  shotsFired: number;
  shotsHit: number;
  directHits: number;
  hitPoints: number;
  multiHitBonus: number;
  koPoints: number;
  cratePoints: number;
  enemiesEliminated: number;
  winnerController: 'player1' | 'player2' | 'ai' | null;
  scoreBreakdown: ScoreBreakdown | null;
  /** Expedition run state */
  expeditionBuffs: ExpeditionRunBuffs | null;
  draftCards: ExpeditionCardDef[];
  /** Camera & visual tick */
  camera: CameraState;
  time: number;
  /** AI planned shot during ai_thinking */
  aiPlan: {
    targetId: string;
    moveDir: -1 | 0 | 1;
    moveTime: number;
    aimAngleRad: number;
    aimPower: number;
    weaponId: WeaponId;
    decided: boolean;
  } | null;
}
