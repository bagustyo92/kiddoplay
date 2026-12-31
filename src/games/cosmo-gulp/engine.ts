import { HOLE_LEVELS, CITY_GRID, COSMO_GULP_CHAPTER_BY_ID, PROP_SPECS } from './catalog';
import { LANE_OFFSET, createSeededRng } from './cityLayout';
import { FIRST_TOY_WAVE, buildLevelLayout, footprintOf, laneCorridors, overlaps } from './levels';
import { EDGE_SLIP, RivalMinds, type RivalWorld } from './rivals';
import { SpatialHash2D } from './spatialHash';
import { LanePath, Traffic, Walkers, isHoleInPlay } from './traffic';
import {
  FIXED_STEP_SEC,
  MAX_ACTIVE_PHYSICS_PROPS,
  MAX_HOLE_LEVEL,
  MAX_MOVING_PROPS,
  TUTORIAL_REWARD_COINS,
  type AlienRingEntity,
  type CosmoGulpEvent,
  type CosmoGulpInput,
  type CosmoGulpMatchConfig,
  type CosmoGulpState,
  type GroundRect,
  type HoleLevel,
  type PropArchetypeId,
  type PropInstance,
  type TutorialStepId,
  type WorldViewBounds,
} from './types';

const DT = FIXED_STEP_SEC;
const EVADE_REACH = 5;
/** Part of the hole that bumps into buildings. The rim may slide under a wall, the middle may not. */
const SOLID_CONTACT = 0.7;
const SURGE_SEC = 4.8;
const MAGNET_SEC = 8;
const TURBO_SEC = 6;
const MEGA_SWEEP_SEC = 15;
const RESPAWN_SEC = 3;
const SHIELD_SEC = 2;
const TRUCE_SEC = 14;
/** No rival hunts the player this early while the player is still smaller than this level. */
const CALM_SEC = { cozy: 30, arcade: 12, turbo: 8 } as const;
const CALM_LEVEL = 2;
/** The tutorial waits this long for the Surge button before it fires by itself. */
const TUTORIAL_SURGE_WAIT_SEC = 6;
/** Share of the fall at which the bite counts: the moment the object drops out of sight. */
const BITE_AT = 0.6;
const MAX_POWERUPS_OUT = 3;
const PARADE_LEVELS = [3, 5, 6];
const CONVOY_SPEED = 7.6;
const CONVOY_DURATION_SEC = 25;
const CONVOY_COINS = 12;
const BOUNTY_COINS = 15;
const BOUNTY_SCORE = 500;
const MAX_BONUS_COINS = 120;
const MAX_FEVER_COINS = 40;
const DANGER_RADIUS_PAD = 6.5;
const DANGER_HOLD_SEC = 0.55;
const RADAR_INTERVAL_SEC = 0.2;
const LIVING_RESPAWN_INTERVAL_SEC = 0.34;

/** How fast rivals grow from what they eat, and how far above the player they may climb. */
const RIVAL_RULES = {
  cozy: { growth: 0.85, capAbovePlayer: 1, speed: 0.88 },
  arcade: { growth: 1.0, capAbovePlayer: 2, speed: 0.95 },
  turbo: { growth: 1.12, capAbovePlayer: MAX_HOLE_LEVEL, speed: 1.01 },
} as const;
const BASE_SPEED = { cozy: 8.6, arcade: 9.2, turbo: 10 } as const;

type RivalRole = 'ace' | 'peer' | 'prey';

function shuffleBucketFor(p: PropInstance): number {
  const id = p.archetype;
  if (id === 'cone' || id === 'hydrant' || id === 'bollard' || id === 'mailbox' || id === 'trash-bin') return 0;
  if ((id === 'toy-ball' || id === 'gift-box' || id === 'toy-block' || id === 'cupcake') && p.behavior !== 'domino') return 1;
  if (id === 'flower-patch') return 2;
  if (id === 'bush') return 3;
  if (id === 'tree-round' || id === 'tree-tall') return 4;
  if (id === 'car' || id === 'taxi' || id === 'van' || id === 'ice-cream-van') return 5;
  if (id === 'cottage' || id === 'townhouse' || id === 'shop' || id === 'cafe' || id === 'apartment' || id === 'office' || id === 'tower') return 6;
  return -1;
}

export function levelForXp(xp: number): HoleLevel {
  let level = 1;
  while (level < MAX_HOLE_LEVEL && xp >= HOLE_LEVELS[level].xp) level++;
  return level as HoleLevel;
}

const levelStart = (level: number): number => HOLE_LEVELS[level - 1].xp;
const levelEnd = (level: number): number => (level >= MAX_HOLE_LEVEL ? Infinity : HOLE_LEVELS[level].xp);

function progressInLevel(level: number, xp: number): number {
  if (level >= MAX_HOLE_LEVEL) return 1;
  const start = levelStart(level);
  return Math.max(0, Math.min(1, (xp - start) / (levelEnd(level) - start)));
}

/** A hole swells a little on the way to its next level, so every bite is visible. */
export function radiusForXp(xp: number): number {
  const level = levelForXp(xp);
  const own = HOLE_LEVELS[level - 1].radius;
  if (level >= MAX_HOLE_LEVEL) return own;
  return own + (HOLE_LEVELS[level].radius - own) * 0.35 * progressInLevel(level, xp);
}

/** Seconds from tipping over to out of sight. */
export function fallSeconds(id: PropArchetypeId): number {
  if (id === 'landmark') return 0.95;
  const height = PROP_SPECS[id].height;
  return 0.28 + 0.42 * Math.pow(Math.min(1, Math.max(0, height - 0.9) / 9), 0.7);
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const cool = (v: number): number => (v > DT ? v - DT : 0);

export class CosmoGulpEngine {
  readonly state: CosmoGulpState;

  private readonly rng: () => number;
  private readonly hash = new SpatialHash2D(6);
  private readonly corridors: GroundRect[];
  private readonly traffic: Traffic;
  private readonly walkers: Walkers;
  private readonly minds: RivalMinds;
  /** Cozy rules for the player: never eaten, never loses a level, untimed. */
  private readonly gentle: boolean;
  private readonly firstSpare: number;

  private events: CosmoGulpEvent[] = [];
  private drained: CosmoGulpEvent[] = [];

  private readonly nearby: number[] = [];
  private readonly nudged: number[] = [];
  private readonly probe: number[] = [];

  /** Things a hole cannot slide under: buildings, vehicles, fountains. */
  private readonly solid: Uint8Array;
  /** Vehicles and walkers stay on the active list for as long as they are on the street. */
  private readonly permanent: Uint8Array;
  private readonly dirtyMark: Uint8Array;
  private readonly freeSlots: number[] = [];
  private physicsCount = 0;
  private readonly touchedAt: Float64Array;
  private stepCount = 0;

  /** Direction in which a prop should lean this step, in world space. */
  private readonly leanX: Float32Array;
  private readonly leanZ: Float32Array;
  private readonly fallX: Float32Array;
  private readonly fallZ: Float32Array;
  private readonly fallSide: Float32Array;
  private readonly bitten: Uint8Array;
  private readonly toppled: Uint8Array;

  private readonly wallX: Float32Array;
  private readonly wallZ: Float32Array;
  private readonly wallFor: Float32Array;
  /** Pushes from walls in this step: their sum per axis, and their total size. */
  private readonly pushX: Float32Array;
  private readonly pushZ: Float32Array;
  private readonly pushSize: Float32Array;
  /** 0..1. A hole that grew inside an alley slips further under both walls until it is out. */
  private readonly squeeze: Float32Array;
  private readonly bumpCooldown: Float32Array;
  /** How hard the player steers into a wall, 0 to 1. */
  private playerPress = 0;

  private powerupIn: number;
  private powerupTurn: number;
  private dominoCooldown = 0;
  private dangerCooldown = 0;
  private rankIn = 0;
  private toyWaves = 0;
  private toysEaten = 0;
  /** Rivals do not hunt the player until this time, so nobody is eaten twice in a row. */
  private truceUntil = 0;
  /** True while little is left for the player's goal. In Cozy, rivals then only nibble. */
  private scarce = false;
  private restockIn = 1;
  private restockAt = 0;
  /** x, z and yaw at the start of the stage, for putting things back. */
  private readonly home: Float32Array;
  private readonly respawnAt: Float32Array;
  private readonly isTrafficProp: Uint8Array;
  private readonly isWalkerProp: Uint8Array;
  private readonly shuffleKey: Int32Array;
  private readonly shuffleBuckets: number[][] = [[], [], [], [], [], [], []];
  private readonly respawnPool: Int32Array;
  private readonly respawnWeight: Float32Array;
  private livingRespawnIn = LIVING_RESPAWN_INTERVAL_SEC;
  private currentViewBounds: WorldViewBounds | null = null;
  private feverCoins = 0;
  private readonly lanePaths: LanePath[];
  private convoyPropId = -1;
  private convoyLane = 0;
  private convoyDist = 0;
  private convoyTimer = 0;
  private convoyNextIn = 0;
  private convoySpawns = 0;
  private radarIn = 0;
  private readonly blockEdibleWorth: Float32Array;
  private readonly blockEdibleX: Float32Array;
  private readonly blockEdibleZ: Float32Array;
  private readonly blockEdibleCount: Uint16Array;
  private surgeBites = 0;
  private stepClock = 0;
  private readonly spot = { x: 0, z: 0 };

  constructor(config: CosmoGulpMatchConfig) {
    const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
    const layout = buildLevelLayout(config);
    const { props, rings, plan } = layout;
    const n = props.length;
    this.rng = createSeededRng((config.seed || 1600) ^ 0x9e3779b9);
    // Decoupled: kidsAssist never forces gentle mode on Arcade or Turbo.
    this.gentle = config.difficulty === 'cozy' || config.mode === 'tutorial';
    this.firstSpare = n - layout.spareCount;
    this.corridors = laneCorridors(plan);
    this.lanePaths = plan.lanes.map((l) => new LanePath(l));
    this.blockEdibleWorth = new Float32Array(plan.blocks.length);
    this.blockEdibleX = new Float32Array(plan.blocks.length);
    this.blockEdibleZ = new Float32Array(plan.blocks.length);
    this.blockEdibleCount = new Uint16Array(plan.blocks.length);

    this.solid = new Uint8Array(n);
    this.permanent = new Uint8Array(n);
    this.dirtyMark = new Uint8Array(n);
    this.touchedAt = new Float64Array(n).fill(-1);
    this.leanX = new Float32Array(n);
    this.leanZ = new Float32Array(n);
    this.fallX = new Float32Array(n);
    this.fallZ = new Float32Array(n);
    this.fallSide = new Float32Array(n);
    this.bitten = new Uint8Array(n);
    this.toppled = new Uint8Array(n);
    this.respawnAt = new Float32Array(n);
    this.isTrafficProp = new Uint8Array(n);
    this.isWalkerProp = new Uint8Array(n);
    this.shuffleKey = new Int32Array(n).fill(-1);
    this.respawnPool = new Int32Array(n);
    this.respawnWeight = new Float32Array(n);
    this.wallX = new Float32Array(rings.length);
    this.wallZ = new Float32Array(rings.length);
    this.wallFor = new Float32Array(rings.length);
    this.pushX = new Float32Array(rings.length);
    this.pushZ = new Float32Array(rings.length);
    this.pushSize = new Float32Array(rings.length);
    this.squeeze = new Float32Array(rings.length);
    this.bumpCooldown = new Float32Array(rings.length);
    for (let i = MAX_MOVING_PROPS - 1; i >= 0; i--) this.freeSlots.push(i);

    this.home = new Float32Array(n * 3);
    let relicsTotal = 0;
    for (const p of props) {
      this.home.set([p.x, p.z, p.yaw], p.id * 3);
      const { family } = PROP_SPECS[p.archetype];
      const solid =
        family === 'building' ||
        family === 'landmark' ||
        p.archetype === 'fountain' ||
        (family === 'vehicle' && p.archetype !== 'scooter' && p.archetype !== 'golden-ufo');
      this.solid[p.id] = solid ? 1 : 0;
      if (p.behavior === 'relic') relicsTotal++;
      if (p.id < this.firstSpare && !(layout.goal.kind === 'collect' && p.archetype === layout.goal.archetype)) {
        const bucket = shuffleBucketFor(p);
        if (bucket >= 0 && p.behavior !== 'vehicle' && p.behavior !== 'walker') {
          this.shuffleKey[p.id] = bucket;
          this.shuffleBuckets[bucket].push(p.id);
        }
      }
    }

    this.state = {
      config: { ...config },
      plan,
      elapsed: 0,
      timeRemaining: layout.timeLimitSec,
      phase: 1,
      megaSweepTimer: 0,
      midEventTriggered: false,
      midEventKind: chapter.midEventKind,
      midEventBannerTimer: 0,
      tutorialStep: 0,
      tutorialDragDist: 0,
      finished: false,
      won: false,
      earnedStars: 0,
      coinsEarned: 0,
      bonusCoins: 0,
      relicsFound: 0,
      relicsTotal,
      swallowedProps: 0,
      landmarkSwallowed: false,
      goal: layout.goal,
      goalProgress: 0,
      star2Score: layout.star2Score,
      star3Score: layout.star3Score,
      rings,
      ranking: rings.map((r) => r.id),
      radarTargets: [],
      props,
      activePropIds: [],
      dirtyPropIds: [],
    };

    this.traffic = new Traffic(plan, props, layout.traffic);
    for (const p of props) if (p.state !== 'swallowed') this.hash.insert(p.id, p.x, p.z, this.hashRadius(p));
    this.walkers = new Walkers(plan, props, this.rng, (x, z, r) => !this.hitsSolid(x, z, r, 0));
    for (const id of this.traffic.vehicleIds) {
      this.isTrafficProp[id] = 1;
      this.shuffleKey[id] = -1;
      this.keepMoving(props[id]);
    }
    for (const id of this.walkers.walkerIds) {
      this.isWalkerProp[id] = 1;
      this.shuffleKey[id] = -1;
      this.keepMoving(props[id]);
    }

    const world: RivalWorld = {
      plan,
      props,
      rings,
      hash: this.hash,
      difficulty: config.difficulty,
      gentle: this.gentle,
      mayHuntPlayer: () =>
        !this.gentle &&
        this.state.elapsed >= this.truceUntil &&
        (this.state.elapsed >= CALM_SEC[config.difficulty] || rings[0].level >= CALM_LEVEL),
      rng: this.rng,
      canTake: (ring, prop) => this.canTake(ring, prop),
      isBlocked: (x, z, ring) => this.blocksHole(x, z, ring),
      getCrownId: () => this.state.ranking[0] ?? -1,
    };
    this.minds = new RivalMinds(world);

    this.powerupIn = 8 + this.rng() * 4;
    this.powerupTurn = Math.floor(this.rng() * 3);
    this.convoyNextIn = 40 + this.rng() * 5;
    if (config.mode === 'tutorial') rings[1].shieldTimer = Infinity;
    else this.updateRadarTargets(rings[0]);
  }

  getPlayerRing(): AlienRingEntity {
    return this.state.rings[0];
  }

  /** Events since the last call. The array stays valid until the call after that. */
  drainEvents(): CosmoGulpEvent[] {
    const out = this.events;
    this.events = this.drained;
    this.events.length = 0;
    this.drained = out;
    return out;
  }

  clearDirtyProps(): void {
    const dirty = this.state.dirtyPropIds;
    for (let i = 0; i < dirty.length; i++) this.dirtyMark[dirty[i]] = 0;
    dirty.length = 0;
  }

  /** Advances exactly FIXED_STEP_SEC. */
  step(input: CosmoGulpInput): void {
    const s = this.state;
    if (s.finished) return;
    this.currentViewBounds = input.viewBounds ?? null;
    const { rings } = s;
    const player = rings[0];
    this.stepCount++;
    s.elapsed += DT;
    this.stepClock += DT;
    s.midEventBannerTimer = cool(s.midEventBannerTimer);
    this.dominoCooldown = cool(this.dominoCooldown);
    this.dangerCooldown = cool(this.dangerCooldown);
    if (s.timeRemaining > 0 && s.phase < 4) s.timeRemaining = cool(s.timeRemaining);

    for (let i = 0; i < s.activePropIds.length; i++) {
      const p = s.props[s.activePropIds[i]];
      p.prevX = p.x;
      p.prevZ = p.z;
      p.prevYaw = p.yaw;
    }

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      ring.prevX = ring.x;
      ring.prevZ = ring.z;
      ring.prevRadius = ring.radius;
      this.bumpCooldown[i] = cool(this.bumpCooldown[i]);
      this.wallFor[i] = cool(this.wallFor[i]);
      if (ring.eliminated) continue;
      if (ring.respawnTimer > 0) {
        ring.respawnTimer = cool(ring.respawnTimer);
        if (ring.respawnTimer === 0) this.bringBack(ring);
        continue;
      }
      this.tickRing(ring);
      const auto = s.config.mode === 'tutorial' ? s.tutorialStep === 2 && this.stepClock >= TUTORIAL_SURGE_WAIT_SEC : !ring.isPlayer || this.gentle;
      if (ring.surgeCharge >= 100 && ring.surgeTimer <= 0 && (auto || input.triggerSurge)) this.startSurge(ring, SURGE_SEC);
      if (ring.isPlayer) this.steerPlayer(ring, input);
      else if (s.config.mode === 'tutorial') this.idleBuddy(ring);
      else {
        this.minds.think(ring);
        this.move(ring, this.minds.moveX, this.minds.moveZ);
      }
    }

    this.meetHoles();
    this.traffic.step(rings);
    this.walkers.step(rings);
    if (s.config.mode !== 'tutorial') this.stepConvoy(player);
    this.rehash(this.traffic.vehicleIds);
    this.rehash(this.walkers.walkerIds);

    const eaters = s.config.mode === 'tutorial' ? 1 : rings.length;
    for (let i = 0; i < eaters; i++) if (isHoleInPlay(rings[i])) this.feed(rings[i]);
    this.updateActive();
    for (let i = 0; i < rings.length; i++) this.grow(rings[i]);

    if (s.config.mode === 'tutorial') {
      this.stepTutorial(player);
      return;
    }
    this.stepLivingRespawn(player);
    this.stepPowerups();
    this.updateDangerTimers();
    this.warnOfDanger(player);
    this.rankIn -= DT;
    if (this.rankIn <= 0) {
      this.rankIn = 0.25;
      this.updateRanking();
    }
    this.radarIn -= DT;
    if (this.radarIn <= 0) {
      this.radarIn = RADAR_INTERVAL_SEC;
      this.updateRadarTargets(player);
    }
    this.stepGoal(player);
  }

  /* ---- Holes ---- */

  private tickRing(ring: AlienRingEntity): void {
    ring.comboTimer = cool(ring.comboTimer);
    if (ring.comboTimer === 0) {
      ring.comboCount = 0;
      ring.combo = 1;
      this.setFever(ring, false);
    }
    ring.surgeTimer = cool(ring.surgeTimer);
    ring.magnetTimer = cool(ring.magnetTimer);
    ring.turboTimer = cool(ring.turboTimer);
    ring.boingFlashTimer = cool(ring.boingFlashTimer);
    ring.dizzyTimer = cool(ring.dizzyTimer);
    ring.celebrateTimer = cool(ring.celebrateTimer);
    ring.dangerTimer = cool(ring.dangerTimer);
    ring.shieldTimer = cool(ring.shieldTimer);
  }

  private setFever(ring: AlienRingEntity, active: boolean): void {
    if (ring.feverActive === active) return;
    ring.feverActive = active;
    if (ring.isPlayer) this.events.push({ type: 'fever-change', active });
  }

  private topSpeed(ring: AlienRingEntity): number {
    const { difficulty } = this.state.config;
    let speed = BASE_SPEED[difficulty] * (1 + (ring.radius - HOLE_LEVELS[0].radius) * 0.07);
    if (ring.feverActive) speed *= 1.08;
    if (ring.surgeTimer > 0) speed *= 1.18;
    if (ring.turboTimer > 0) speed *= 1.45;
    if (ring.dizzyTimer > 0) speed *= 0.6;
    if (!ring.isPlayer) speed *= RIVAL_RULES[difficulty].speed;
    else if (this.state.phase === 4) speed *= 1.15;
    return speed;
  }

  private steerPlayer(ring: AlienRingEntity, input: CosmoGulpInput): void {
    let x = Number.isFinite(input.moveX) ? input.moveX : 0;
    let z = Number.isFinite(input.moveZ) ? input.moveZ : 0;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    this.move(ring, x, z);
    this.state.tutorialDragDist += Math.hypot(ring.x - ring.prevX, ring.z - ring.prevZ);
  }

  private move(ring: AlienRingEntity, dirX: number, dirZ: number): void {
    const amount = Math.hypot(dirX, dirZ);
    if (ring.isPlayer) this.playerPress = 0;
    if (this.wallFor[ring.id] > 0 && amount > 0.02) {
      // Against a wall the push turns into sliding along it, at nearly full speed.
      const wx = this.wallX[ring.id];
      const wz = this.wallZ[ring.id];
      const into = dirX * wx + dirZ * wz;
      if (into > 0) {
        if (ring.isPlayer) this.playerPress = into;
        const sx = dirX - wx * into;
        const sz = dirZ - wz * into;
        const slide = Math.hypot(sx, sz);
        const boost = slide > 0.02 ? Math.min(amount, slide * 1.7) / slide : 0;
        dirX = sx * boost;
        dirZ = sz * boost;
      }
    }

    const speed = this.topSpeed(ring);
    const rate = ring.boingFlashTimer > 0 ? 3.5 : amount > 0.02 ? 19 : 13;
    const blend = 1 - Math.exp(-rate * DT);
    ring.vx += (dirX * speed - ring.vx) * blend;
    ring.vz += (dirZ * speed - ring.vz) * blend;

    // The city edge slows a hole down over its last stretch instead of stopping it dead.
    const limit = this.edgeFor(ring);
    const soft = 1.8;
    const roomX = limit - Math.abs(ring.x);
    const roomZ = limit - Math.abs(ring.z);
    if (roomX < soft && ring.vx * ring.x > 0) ring.vx *= clamp(roomX / soft, 0, 1);
    if (roomZ < soft && ring.vz * ring.z > 0) ring.vz *= clamp(roomZ / soft, 0, 1);
    ring.x = clamp(ring.x + ring.vx * DT, -limit, limit);
    ring.z = clamp(ring.z + ring.vz * DT, -limit, limit);

    if (ring.vx * ring.vx + ring.vz * ring.vz > 0.2) {
      let turn = Math.atan2(ring.vx, ring.vz) - ring.facingYaw;
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      ring.facingYaw += turn * Math.min(1, DT * 14);
    }
  }

  private edgeFor(ring: AlienRingEntity): number {
    return this.state.plan.half - ring.radius * EDGE_SLIP;
  }

  private startSurge(ring: AlienRingEntity, seconds: number): void {
    ring.surgeCharge = 0;
    ring.surgeTimer = seconds;
    if (ring.isPlayer) this.surgeBites = 0;
    this.events.push({ type: 'surge-start', byPlayer: ring.isPlayer, x: ring.x, z: ring.z });
  }

  private rivalRole(ringId: number): RivalRole {
    const totalRivals = Math.max(0, this.state.rings.length - 1);
    const aceCount = this.state.config.difficulty === 'turbo' ? 3 : 2;
    const peerCount = Math.max(2, Math.min(4, Math.floor(Math.max(0, totalRivals - aceCount) * 0.5)));
    const idx = ringId - 1;
    if (idx < aceCount) return 'ace';
    if (idx < aceCount + peerCount) return 'peer';
    return 'prey';
  }

  private gainXp(ring: AlienRingEntity, amount: number): void {
    if (ring.isPlayer) {
      ring.xp += amount;
      return;
    }
    const { difficulty } = this.state.config;
    const rules = RIVAL_RULES[difficulty];
    const player = this.getPlayerRing();
    const role = this.rivalRole(ring.id);
    const roleCap =
      role === 'prey' && player.level >= 2
        ? player.level
        : role === 'peer' && difficulty === 'cozy'
          ? player.level
          : player.level + rules.capAbovePlayer;
    const cap = Math.min(MAX_HOLE_LEVEL, roleCap);
    const top = levelEnd(cap) - 0.01;
    const targetLevel =
      role === 'ace'
        ? Math.min(MAX_HOLE_LEVEL, player.level + (difficulty === 'turbo' ? 2 : 1))
        : role === 'peer'
          ? player.level
          : Math.max(1, player.level - 1);
    const diff = ring.level - targetLevel;
    let pace = 1;
    if (role === 'ace') {
      pace = diff < 0 ? 1 + clamp(-diff, 0, 5) * 0.55 : diff === 0 ? (difficulty === 'cozy' ? 0.55 : 0.85) : difficulty === 'cozy' ? 0.2 : 0.35;
    } else if (role === 'peer') {
      pace = diff < 0 ? 1 + clamp(-diff, 0, 4) * 0.35 : diff === 0 ? (difficulty === 'cozy' ? 0.45 : 0.72) : 0.2;
    } else {
      pace = diff < 0 ? 1 + clamp(-diff, 0, 3) * 0.25 : ring.level >= player.level ? 0.12 : 0.55;
    }
    // Once the player is big enough to win, Cozy rivals let themselves be overtaken.
    const { goal } = this.state;
    if (this.gentle && goal.kind === 'lead' && player.level >= goal.target) pace = 0;
    if (ring.xp < top) ring.xp = Math.min(top, ring.xp + amount * rules.growth * pace);
  }

  private grow(ring: AlienRingEntity): void {
    const level = levelForXp(ring.xp);
    if (level > ring.level && isHoleInPlay(ring)) {
      ring.celebrateTimer = 1.2;
      this.events.push({ type: 'level-up', level, byPlayer: ring.isPlayer, ringId: ring.id, x: ring.x, z: ring.z });
    }
    ring.level = level;
    ring.levelProgress = progressInLevel(level, ring.xp);
    ring.targetRadius = radiusForXp(ring.xp);
    ring.radius += (ring.targetRadius - ring.radius) * (1 - Math.exp(-8 * DT));
  }

  private meetHoles(): void {
    const { rings } = this.state;
    for (let i = 0; i < rings.length; i++) {
      const a = rings[i];
      if (!isHoleInPlay(a)) continue;
      for (let j = i + 1; j < rings.length; j++) {
        const b = rings[j];
        if (!isHoleInPlay(b)) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d > a.radius + b.radius) continue;

        const big = a.level >= b.level ? a : b;
        const small = big === a ? b : a;
        if (big.level > small.level && small.shieldTimer <= 0) {
          if (d < big.radius) {
            if (small.isPlayer && this.gentle) this.bumpPlayer(big, small);
            else this.eatHole(big, small);
            if (!isHoleInPlay(a)) break;
          }
          continue;
        }
        if (d < (a.radius + b.radius) * 0.85) this.bounceApart(a, b, dx, dz, d);
      }
    }
  }

  private bounceApart(a: AlienRingEntity, b: AlienRingEntity, dx: number, dz: number, d: number): void {
    const nx = d > 0.01 ? dx / d : 1;
    const nz = d > 0.01 ? dz / d : 0;
    const overlap = ((a.radius + b.radius) * 0.85 - d) * 0.5;
    const push = Math.min(overlap, 0.12);
    a.x -= nx * push;
    a.z -= nz * push;
    b.x += nx * push;
    b.z += nz * push;
    if (this.bumpCooldown[a.id] > 0 || this.bumpCooldown[b.id] > 0) return;
    this.bumpCooldown[a.id] = this.bumpCooldown[b.id] = 0.5;
    const kick = 7.5;
    a.vx = -nx * kick;
    a.vz = -nz * kick;
    b.vx = nx * kick;
    b.vz = nz * kick;
    a.boingFlashTimer = b.boingFlashTimer = 0.22;
    if (a.isPlayer) {
      this.events.push({ type: 'rival-bump', x: a.x + nx * a.radius, z: a.z + nz * a.radius, playerWasSmaller: false });
    }
  }

  /** Cozy: a bigger rival only bounces the player away. A little XP is lost, never a level. */
  private bumpPlayer(rival: AlienRingEntity, player: AlienRingEntity): void {
    const dx = player.x - rival.x;
    const dz = player.z - rival.z;
    const d = Math.hypot(dx, dz);
    const nx = d > 0.01 ? dx / d : 0;
    const nz = d > 0.01 ? dz / d : 1;
    player.vx = nx * 16;
    player.vz = nz * 16;
    player.boingFlashTimer = 0.4;
    player.dizzyTimer = 0.6;
    player.shieldTimer = 1.5;
    const start = levelStart(player.level);
    const band = Math.min(levelEnd(player.level), start + 200) - start;
    player.xp = Math.max(start, player.xp - band * 0.06);
    this.minds.reset(rival);
    this.events.push({ type: 'rival-bump', x: player.x, z: player.z, playerWasSmaller: true });
  }

  private eatHole(eater: AlienRingEntity, eaten: AlienRingEntity): void {
    const s = this.state;
    const baseScore = Math.round((100 + eaten.level * 40) * (s.config.difficulty === 'turbo' ? 1.25 : 1));
    const baseXp = 6 + eaten.level * 4 + eaten.xp * 0.12;
    const isCrownBounty = eaten.id === s.ranking[0] && eaten.level >= 2;
    const chompXp = isCrownBounty ? baseXp * 1.75 : baseXp;
    const totalScore = baseScore + (isCrownBounty ? BOUNTY_SCORE : 0);

    eater.score += totalScore;
    eater.rivalsEaten++;
    eater.celebrateTimer = 1.2;
    if (eater.surgeTimer <= 0) eater.surgeCharge = Math.min(100, eater.surgeCharge + 25);
    this.gainXp(eater, chompXp);
    this.events.push({ type: 'hole-eaten', eaterId: eater.id, eatenId: eaten.id, score: baseScore, x: eaten.x, z: eaten.z });

    if (isCrownBounty) {
      const awarded = eater.isPlayer ? Math.min(BOUNTY_COINS, MAX_BONUS_COINS - s.bonusCoins) : 0;
      if (awarded > 0) s.bonusCoins += awarded;
      this.events.push({
        type: 'crown-bounty',
        eaterId: eater.id,
        eatenId: eaten.id,
        bonusCoins: awarded,
        score: BOUNTY_SCORE,
        x: eaten.x,
        z: eaten.z,
      });
    }

    eaten.vx = 0;
    eaten.vz = 0;
    eaten.combo = 1;
    eaten.comboCount = 0;
    eaten.comboTimer = eaten.surgeTimer = eaten.magnetTimer = eaten.turboTimer = 0;
    this.setFever(eaten, false);
    this.rankIn = 0;
    if (s.config.mode === 'rival-scramble') {
      eaten.eliminated = true;
      return;
    }
    eaten.respawnTimer = RESPAWN_SEC;
    if (eaten.isPlayer) {
      this.truceUntil = s.elapsed + RESPAWN_SEC + TRUCE_SEC;
      const level = Math.max(1, eaten.level - 1);
      // Halfway into the lower level, so the way back up is short.
      eaten.xp = Math.min(eaten.xp, levelStart(level) + (levelEnd(level) - levelStart(level)) * 0.5);
    } else {
      const isAce = this.rivalRole(eaten.id) === 'ace';
      const targetLvl = clamp(this.getPlayerRing().level - (isAce ? 1 : 2), 1, MAX_HOLE_LEVEL - 1);
      eaten.xp = levelStart(targetLvl) + (levelEnd(targetLvl) - levelStart(targetLvl)) * 0.5;
    }
  }

  private bringBack(ring: AlienRingEntity): void {
    this.findSafeSpot(ring);
    ring.x = ring.prevX = this.spot.x;
    ring.z = ring.prevZ = this.spot.z;
    ring.radius = ring.prevRadius = ring.targetRadius;
    ring.shieldTimer = SHIELD_SEC;
    if (!ring.isPlayer) this.minds.reset(ring);
    this.events.push({ type: 'hole-return', ringId: ring.id, x: ring.x, z: ring.z });
  }

  /** The closest crossing that no bigger hole can reach during the protection. */
  private findSafeSpot(ring: AlienRingEntity): void {
    const { plan, rings } = this.state;
    const edge = this.edgeFor(ring);
    let bestScore = -Infinity;
    for (const j of plan.junctions) {
      if (Math.abs(j.x) > edge - 2 || Math.abs(j.z) > edge - 2) continue;
      let nearest = 60;
      for (const other of rings) {
        if (other.id === ring.id || !isHoleInPlay(other) || other.level < ring.level) continue;
        nearest = Math.min(nearest, Math.hypot(other.x - j.x, other.z - j.z) - other.radius);
      }
      const score = Math.min(nearest, 30) * 3 - Math.hypot(j.x - ring.x, j.z - ring.z) * 0.5;
      if (score > bestScore) {
        bestScore = score;
        this.spot.x = j.x;
        this.spot.z = j.z;
      }
    }
  }

  private updateDangerTimers(): void {
    const { rings } = this.state;
    for (let i = 0; i < rings.length; i++) {
      const a = rings[i];
      if (!isHoleInPlay(a)) continue;
      if (a.isPlayer && this.gentle) continue;
      for (let j = 0; j < rings.length; j++) {
        if (i === j) continue;
        const b = rings[j];
        if (!isHoleInPlay(b) || b.level <= a.level) continue;
        if (Math.hypot(b.x - a.x, b.z - a.z) <= b.radius + a.radius + DANGER_RADIUS_PAD) {
          a.dangerTimer = DANGER_HOLD_SEC;
          break;
        }
      }
    }
  }

  private warnOfDanger(player: AlienRingEntity): void {
    if (this.dangerCooldown > 0 || !isHoleInPlay(player) || player.shieldTimer > 0) return;
    const { rings } = this.state;
    for (let i = 1; i < rings.length; i++) {
      const r = rings[i];
      if (!isHoleInPlay(r) || r.level <= player.level) continue;
      if (Math.hypot(r.x - player.x, r.z - player.z) > r.radius + player.radius + EVADE_REACH) continue;
      this.dangerCooldown = 4;
      this.events.push({ type: 'danger-near', ringId: r.id, x: r.x, z: r.z });
      return;
    }
  }

  private standsAbove(a: AlienRingEntity, b: AlienRingEntity): boolean {
    if (a.eliminated !== b.eliminated) return b.eliminated;
    return a.xp !== b.xp ? a.xp > b.xp : a.score > b.score;
  }

  private updateRanking(): void {
    const { ranking, rings } = this.state;
    const leader = ranking[0];
    for (let i = 1; i < ranking.length; i++) {
      const id = ranking[i];
      let j = i - 1;
      while (j >= 0 && this.standsAbove(rings[id], rings[ranking[j]])) {
        ranking[j + 1] = ranking[j];
        j--;
      }
      ranking[j + 1] = id;
    }
    if (ranking[0] !== leader) this.events.push({ type: 'lead-change', ringId: ranking[0] });
  }

  /* ---- Holes and props ---- */

  private hashRadius(p: PropInstance): number {
    const spec = PROP_SPECS[p.archetype];
    return this.solid[p.id] ? Math.hypot(spec.halfX, spec.halfZ) : p.radius;
  }

  private rehash(ids: readonly number[]): void {
    for (let i = 0; i < ids.length; i++) {
      const p = this.state.props[ids[i]];
      if (p.state !== 'swallowing' && p.state !== 'swallowed') this.hash.update(p.id, p.x, p.z, this.hashRadius(p));
    }
  }

  private canTake(ring: AlienRingEntity, p: PropInstance): boolean {
    if (ring.level < p.level) return false;
    if (ring.isPlayer) return true;
    if (p.behavior === 'landmark' || p.behavior === 'relic') return false;
    if (this.gentle && this.scarce && p.level > 1) return false;
    const player = this.getPlayerRing();
    if (this.gentle && ring.level > player.level && p.level >= player.level) return false;
    const { goal } = this.state;
    return goal.kind !== 'collect' || p.archetype !== goal.archetype;
  }

  /** True when a circle touches something solid that a hole of this level cannot eat. Level 0 means anything solid. */
  private hitsSolid(x: number, z: number, radius: number, level: number): boolean {
    const count = this.hash.queryCircle(x, z, radius, this.probe);
    for (let i = 0; i < count; i++) {
      const p = this.state.props[this.probe[i]];
      if (!this.solid[p.id] || p.level <= level || p.state === 'swallowing' || p.state === 'swallowed') continue;
      const spec = PROP_SPECS[p.archetype];
      const c = Math.abs(Math.cos(p.yaw));
      const s = Math.abs(Math.sin(p.yaw));
      const gapX = Math.abs(x - p.x) - (c * spec.halfX + s * spec.halfZ);
      const gapZ = Math.abs(z - p.z) - (s * spec.halfX + c * spec.halfZ);
      if (gapX < radius && gapZ < radius) return true;
    }
    return false;
  }

  /** True when a building or vehicle this hole cannot eat keeps its middle away from the point. */
  blocksHole(x: number, z: number, ring: AlienRingEntity): boolean {
    return this.hitsSolid(x, z, this.contactRadius(ring), ring.level);
  }

  private pullReach(ring: AlienRingEntity): number {
    let reach = ring.isPlayer && this.gentle ? 0.35 : 0.1;
    if (ring.surgeTimer > 0) reach = 2.2;
    if (ring.magnetTimer > 0) reach = 4;
    if (ring.isPlayer && this.state.phase === 4) reach = 4.5;
    if (ring.feverActive) reach = (ring.radius + reach) * 1.15 - ring.radius;
    return reach;
  }

  private feed(ring: AlienRingEntity): void {
    const { props, phase } = this.state;
    const pull = this.pullReach(ring);
    this.pushX[ring.id] = this.pushZ[ring.id] = this.pushSize[ring.id] = 0;
    const count = this.hash.queryCircle(ring.x, ring.z, ring.radius + pull + 0.8, this.nearby);
    const sweeping = ring.isPlayer && phase === 4;

    for (let i = 0; i < count; i++) {
      const p = props[this.nearby[i]];
      if (p.state === 'swallowing' || p.state === 'swallowed') continue;
      const dx = p.x - ring.x;
      const dz = p.z - ring.z;
      const d = Math.hypot(dx, dz);

      if (!this.canTake(ring, p)) {
        if (this.solid[p.id]) this.slideAlong(ring, p, dx, dz);
        else if (d < ring.radius && this.wake(p)) {
          // Too big to fall, but it shivers over the gap.
          const w = 0.07 * Math.sin(this.state.elapsed * 22 + p.id);
          this.leanX[p.id] += w;
          this.leanZ[p.id] += w * 0.6;
        }
        continue;
      }

      if (d < ring.radius) {
        this.startFall(p, ring, dx, dz, d);
        continue;
      }
      const edge = d - ring.radius;
      const reach = Math.max(0.35, p.radius * 0.75);
      if (edge < reach && this.wake(p)) {
        // The rim is under its base: it leans towards the middle before it lets go.
        const lean = 0.34 * (1 - edge / reach) + 0.04;
        this.leanX[p.id] -= (dx / d) * lean;
        this.leanZ[p.id] -= (dz / d) * lean;
        p.wiggleHint = Math.min(1, p.wiggleHint + DT * 5);
        this.touchedAt[p.id] = this.stepCount;
      }
      if (edge < pull && p.behavior !== 'vehicle' && p.behavior !== 'landmark') {
        if (PROP_SPECS[p.archetype].family === 'building' && !sweeping) continue;
        if (!this.wake(p)) continue;
        const speed = (sweeping ? 13 : pull > 1 ? 10 : 3) * DT;
        const step = Math.min(speed, edge + 0.05);
        p.x -= (dx / d) * step;
        p.z -= (dz / d) * step;
        this.touchedAt[p.id] = this.stepCount;
        this.hash.update(p.id, p.x, p.z, this.hashRadius(p));
      }
    }

    const pushed = this.pushSize[ring.id];
    const pinched = pushed > 0.004 && Math.hypot(this.pushX[ring.id], this.pushZ[ring.id]) < pushed * 0.6;
    this.squeeze[ring.id] = clamp(this.squeeze[ring.id] + (pinched ? 4 : -0.25) * DT, 0, 1);
  }

  private contactRadius(ring: AlienRingEntity): number {
    return ring.radius * SOLID_CONTACT * (1 - 0.6 * this.squeeze[ring.id]);
  }

  private slideAlong(ring: AlienRingEntity, p: PropInstance, dx: number, dz: number): void {
    const spec = PROP_SPECS[p.archetype];
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    // The hole's centre in the prop's own frame.
    const lx = -(dx * c - dz * s);
    const lz = -(dx * s + dz * c);
    const cx = clamp(lx, -spec.halfX, spec.halfX);
    const cz = clamp(lz, -spec.halfZ, spec.halfZ);
    let nx = lx - cx;
    let nz = lz - cz;
    let d = Math.hypot(nx, nz);
    const contact = this.contactRadius(ring);
    if (d >= contact) return;
    let depth: number;
    if (d > 1e-4) {
      nx /= d;
      nz /= d;
      depth = contact - d;
    } else {
      const outX = spec.halfX - Math.abs(lx);
      const outZ = spec.halfZ - Math.abs(lz);
      nx = outX < outZ ? Math.sign(lx) || 1 : 0;
      nz = outX < outZ ? 0 : Math.sign(lz) || 1;
      d = Math.min(outX, outZ);
      depth = contact + d;
    }
    // Back to world axes, pointing away from the prop.
    const wx = nx * c + nz * s;
    const wz = -nx * s + nz * c;
    const push = Math.min(depth, 0.35);
    this.pushX[ring.id] += wx * push;
    this.pushZ[ring.id] += wz * push;
    this.pushSize[ring.id] += push;
    const limit = this.edgeFor(ring);
    ring.x = clamp(ring.x + wx * push, -limit, limit);
    ring.z = clamp(ring.z + wz * push, -limit, limit);
    this.wallX[ring.id] = -wx;
    this.wallZ[ring.id] = -wz;
    this.wallFor[ring.id] = 0.06;

    const into = -(ring.vx * wx + ring.vz * wz);
    if (into > 0) {
      ring.vx += wx * into;
      ring.vz += wz * into;
    }
    // Leaning on it repeats the cue, so a player who keeps pushing sees why nothing happens.
    const leaning = ring.isPlayer && this.playerPress > 0.5;
    if ((into < 4 && !leaning) || this.bumpCooldown[ring.id] > 0) return;
    this.bumpCooldown[ring.id] = leaning ? 1.1 : 0.7;
    if (this.wake(p)) p.boingTimer = 0.45;
    this.events.push({ type: 'prop-boing', x: p.x - dx * 0.5, z: p.z - dz * 0.5, level: p.level, byPlayer: ring.isPlayer });
  }

  /* ---- Moving props ---- */

  private keepMoving(p: PropInstance): void {
    this.permanent[p.id] = 1;
    p.activeSlot = this.freeSlots.pop()!;
    this.state.activePropIds.push(p.id);
  }

  /** Puts a resting prop on the active list. False when the budget is used up. */
  private wake(p: PropInstance): boolean {
    if (p.activeSlot >= 0) return true;
    if (this.physicsCount >= MAX_ACTIVE_PHYSICS_PROPS || this.freeSlots.length === 0) return false;
    p.activeSlot = this.freeSlots.pop()!;
    p.state = 'wobbling';
    p.prevX = p.x;
    p.prevZ = p.z;
    p.prevYaw = p.yaw;
    this.physicsCount++;
    this.state.activePropIds.push(p.id);
    return true;
  }

  /** Falling matters more than wobbling, so it may take a wobbling prop's place. */
  private wakeForFall(p: PropInstance): boolean {
    if (this.wake(p)) return true;
    const active = this.state.activePropIds;
    for (let i = 0; i < active.length; i++) {
      const other = this.state.props[active[i]];
      if (other.state !== 'wobbling' || this.permanent[other.id]) continue;
      this.settle(other);
      return this.wake(p);
    }
    return false;
  }

  private markDirty(p: PropInstance): void {
    if (this.dirtyMark[p.id]) return;
    this.dirtyMark[p.id] = 1;
    this.state.dirtyPropIds.push(p.id);
  }

  private leaveActive(p: PropInstance): void {
    if (p.activeSlot < 0) return;
    const active = this.state.activePropIds;
    const i = active.indexOf(p.id);
    active[i] = active[active.length - 1];
    active.pop();
    this.freeSlots.push(p.activeSlot);
    p.activeSlot = -1;
    if (this.permanent[p.id]) this.permanent[p.id] = 0;
    else this.physicsCount--;
    p.prevX = p.x;
    p.prevZ = p.z;
    p.prevYaw = p.yaw;
    this.markDirty(p);
  }

  private settle(p: PropInstance): void {
    p.state = 'sleeping';
    p.vx = p.vz = 0;
    p.tiltX = p.tiltZ = p.tiltVx = p.tiltVz = 0;
    p.wiggleHint = 0;
    p.boingTimer = 0;
    this.toppled[p.id] = 0;
    this.leaveActive(p);
  }

  /** Writes a lean in world space as the prop's own tilt. */
  private setLean(p: PropInstance, worldX: number, worldZ: number): void {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    p.tiltX = worldX * s + worldZ * c;
    p.tiltZ = -(worldX * c - worldZ * s);
  }

  private startFall(p: PropInstance, ring: AlienRingEntity, dx: number, dz: number, d: number): void {
    if (!this.wakeForFall(p)) return;
    const wasStanding = p.behavior === 'domino' || p.behavior === 'rolling' || p.level >= 3;
    p.state = 'swallowing';
    p.swallowedBy = ring.id;
    p.swallowProgress = 0;
    p.vx = p.vz = 0;
    p.boingTimer = 0;
    this.bitten[p.id] = 0;
    this.fallX[p.id] = dx;
    this.fallZ[p.id] = dz;
    this.fallSide[p.id] = (p.id & 1 ? 1 : -1) * (0.7 + this.rng() * 0.6);
    // The lean always points at the middle. Dead centre, it goes the way the hole is moving.
    const speed = Math.hypot(ring.vx, ring.vz);
    if (d > 0.08) {
      this.leanX[p.id] = -dx / d;
      this.leanZ[p.id] = -dz / d;
    } else {
      this.leanX[p.id] = speed > 0.1 ? -ring.vx / speed : 0;
      this.leanZ[p.id] = speed > 0.1 ? -ring.vz / speed : 1;
    }
    this.hash.remove(p.id);
    if (wasStanding) this.nudgeNeighbours(p);
  }

  private nudgeNeighbours(p: PropInstance): void {
    const count = this.hash.queryCircle(p.x, p.z, p.radius + 1.3, this.nudged);
    let any = false;
    for (let i = 0; i < count; i++) {
      const n = this.state.props[this.nudged[i]];
      if (n.level > 2 || this.solid[n.id] || this.permanent[n.id] || n.behavior === 'powerup' || n.behavior === 'relic') continue;
      if (n.state === 'swallowing' || n.state === 'swallowed' || !this.wake(n)) continue;
      const dx = n.x - p.x;
      const dz = n.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      this.shove(n, dx / d, dz / d, n.behavior === 'rolling' ? 4.6 : 1.3);
      any = true;
    }
    if (any && this.dominoCooldown <= 0) {
      this.dominoCooldown = 0.18;
      this.events.push({ type: 'domino-hit', x: p.x, z: p.z });
    }
  }

  private shove(p: PropInstance, dirX: number, dirZ: number, speed: number): void {
    p.vx += dirX * speed;
    p.vz += dirZ * speed;
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const kick = p.behavior === 'domino' ? 11 : 5;
    p.tiltVx += (dirX * s + dirZ * c) * kick;
    p.tiltVz -= (dirX * c - dirZ * s) * kick;
  }

  private updateActive(): void {
    const { activePropIds, props } = this.state;
    for (let i = activePropIds.length - 1; i >= 0; i--) {
      const p = props[activePropIds[i]];
      if (p.state === 'swallowing') this.fall(p);
      else this.wobble(p);
    }
  }

  private wobble(p: PropInstance): void {
    const { id } = p;
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const goalX = this.leanX[id] * s + this.leanZ[id] * c;
    const goalZ = -(this.leanX[id] * c - this.leanZ[id] * s);
    const leaning = this.leanX[id] !== 0 || this.leanZ[id] !== 0;
    this.leanX[id] = this.leanZ[id] = 0;
    p.tiltVx += ((goalX - p.tiltX) * 120 - p.tiltVx * 13) * DT;
    p.tiltVz += ((goalZ - p.tiltZ) * 120 - p.tiltVz * 13) * DT;
    p.tiltX = clamp(p.tiltX + p.tiltVx * DT, -1.1, 1.1);
    p.tiltZ = clamp(p.tiltZ + p.tiltVz * DT, -1.1, 1.1);
    p.boingTimer = cool(p.boingTimer);
    if (this.touchedAt[id] < this.stepCount) p.wiggleHint = Math.max(0, p.wiggleHint - DT * 4);
    if (this.permanent[id]) return;

    if (p.vx !== 0 || p.vz !== 0) {
      const drag = Math.exp(-(p.behavior === 'rolling' ? 1.7 : 5.5) * DT);
      p.vx *= drag;
      p.vz *= drag;
      const limit = this.state.plan.half - 1;
      const x = clamp(p.x + p.vx * DT, -limit, limit);
      const z = clamp(p.z + p.vz * DT, -limit, limit);
      if (this.hitsSolid(x, z, 0.35, 0)) {
        p.vx *= -0.45;
        p.vz *= -0.45;
      } else {
        p.x = x;
        p.z = z;
        if (p.behavior === 'rolling') p.yaw += Math.hypot(p.vx, p.vz) * DT * 1.6;
        this.hash.update(id, x, z, this.hashRadius(p));
      }
      if (p.vx * p.vx + p.vz * p.vz < 0.01) p.vx = p.vz = 0;
    }

    if (p.behavior === 'domino' && !this.toppled[id] && Math.hypot(p.tiltX, p.tiltZ) > 0.22) {
      this.toppled[id] = 1;
      this.passDomino(p);
    }

    const calm =
      !leaning && p.vx === 0 && p.vz === 0 && p.boingTimer <= 0 && p.wiggleHint <= 0 &&
      Math.abs(p.tiltX) + Math.abs(p.tiltZ) < 0.012 && Math.abs(p.tiltVx) + Math.abs(p.tiltVz) < 0.06;
    if (calm) this.settle(p);
  }

  private passDomino(p: PropInstance): void {
    const count = this.hash.queryCircle(p.x, p.z, 1.3, this.nudged);
    for (let i = 0; i < count; i++) {
      const n = this.state.props[this.nudged[i]];
      if (n.id === p.id || n.behavior !== 'domino' || this.toppled[n.id]) continue;
      if (n.state === 'swallowing' || n.state === 'swallowed' || !this.wake(n)) continue;
      const dx = n.x - p.x;
      const dz = n.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      this.shove(n, dx / d, dz / d, 0.5);
      if (this.dominoCooldown <= 0) {
        this.dominoCooldown = 0.12;
        this.events.push({ type: 'domino-hit', x: n.x, z: n.z });
      }
    }
  }

  private fall(p: PropInstance): void {
    const { id } = p;
    const spec = PROP_SPECS[p.archetype];
    const ring = this.state.rings[p.swallowedBy];
    const t = Math.min(1, p.swallowProgress + DT / fallSeconds(p.archetype));
    p.swallowProgress = t;

    // While it tips it still rests on the street. Once it drops, the hole takes it along.
    let ox = this.fallX[id];
    let oz = this.fallZ[id];
    if (isHoleInPlay(ring)) {
      const carried = Math.min(1, 0.35 + t * 2.2);
      ox -= (ring.x - ring.prevX) * (1 - carried);
      oz -= (ring.z - ring.prevZ) * (1 - carried);
      const inward = Math.exp(-(2 + t * 9) * DT);
      ox *= inward;
      oz *= inward;
      const far = Math.hypot(ox, oz);
      const most = ring.radius * 0.95;
      if (far > most) {
        ox *= most / far;
        oz *= most / far;
      }
      p.x = ring.x + ox;
      p.z = ring.z + oz;
      this.fallX[id] = ox;
      this.fallZ[id] = oz;
    }

    const heavy = spec.family === 'building' || spec.family === 'landmark' || spec.height > 6;
    const tip = Math.min(1, t / 0.34);
    const drop = Math.max(0, (t - 0.22) / 0.78);
    const angle = (heavy ? 0.3 : 0.8) * tip * tip * (3 - 2 * tip) + (heavy ? 0.28 : 1.5) * drop * drop;
    p.yaw += this.fallSide[id] * (heavy ? 0.5 : 5) * drop * DT;
    this.setLean(p, this.leanX[id] * angle, this.leanZ[id] * angle);
    const depth = spec.height * p.scale * p.scaleY * 1.12 + Math.max(spec.halfX, spec.halfZ) + 0.6;
    p.y = -depth * Math.pow(drop, 1.9);
    p.wiggleHint = 0;

    if (t >= BITE_AT && !this.bitten[id]) {
      this.bitten[id] = 1;
      this.bite(p, ring);
    }
    if (t >= 1) {
      p.state = 'swallowed';
      this.leanX[id] = this.leanZ[id] = 0;
      this.leaveActive(p);
      this.scheduleRespawn(p);
    }
  }

  private bite(p: PropInstance, ring: AlienRingEntity): void {
    const s = this.state;
    const { difficulty, mode } = s.config;
    s.swallowedProps++;
    ring.swallowedCount++;
    ring.comboCount = ring.comboTimer > 0 ? ring.comboCount + 1 : 1;
    ring.comboTimer = ring.isPlayer && (this.gentle || s.config.kidsAssist) ? 3 : 2.3;
    ring.combo = Math.min(5, 1 + Math.floor((ring.comboCount - 1) / 4));
    ring.bestCombo = Math.max(ring.bestCombo, ring.combo);
    this.setFever(ring, ring.combo >= 5 && ring.comboTimer > 0);
    if (
      mode !== 'tutorial' &&
      ring.isPlayer &&
      ring.feverActive &&
      this.feverCoins < MAX_FEVER_COINS &&
      s.bonusCoins < MAX_BONUS_COINS
    ) {
      this.feverCoins++;
      s.bonusCoins++;
    }

    const score = Math.round(p.scoreValue * ring.combo * (difficulty === 'turbo' ? 1.25 : 1));
    ring.score += score;
    this.gainXp(ring, p.xpValue);
    if (ring.surgeTimer <= 0) ring.surgeCharge = Math.min(100, ring.surgeCharge + 2 + p.level * 0.6);
    else if (ring.isPlayer) this.surgeBites++;

    this.events.push({
      type: 'prop-gulp',
      x: p.x,
      z: p.z,
      level: p.level,
      archetype: p.archetype,
      combo: ring.combo,
      score,
      byPlayer: ring.isPlayer,
      ringId: ring.id,
    });

    if (p.behavior === 'powerup') this.usePowerup(p, ring);
    else if (p.behavior === 'loot-convoy') {
      this.burst(p.x, p.z, 8, ring.radius);
      const awarded = ring.isPlayer ? Math.min(CONVOY_COINS, MAX_BONUS_COINS - s.bonusCoins) : 0;
      if (awarded > 0) s.bonusCoins += awarded;
      this.events.push({
        type: 'convoy-gulp',
        kind: p.archetype as 'golden-truck' | 'golden-ufo',
        byPlayer: ring.isPlayer,
        bonusCoins: awarded,
        score,
        x: p.x,
        z: p.z,
      });
    } else if (p.behavior === 'pinata') {
      this.burst(p.x, p.z, 6, ring.radius);
      this.events.push({ type: 'pinata-burst', x: p.x, z: p.z });
    } else if (p.behavior === 'relic' && ring.isPlayer) {
      s.relicsFound++;
      this.events.push({ type: 'relic-found', x: p.x, z: p.z, count: s.relicsFound });
    } else if (p.behavior === 'landmark' && ring.isPlayer) {
      s.landmarkSwallowed = true;
      this.events.push({ type: 'landmark-gulp', x: p.x, z: p.z });
    }

    if (!ring.isPlayer) return;
    if (s.goal.kind === 'collect' && p.archetype === s.goal.archetype) this.toysEaten++;
    if (mode === 'tutorial' && s.tutorialStep === 1 && PROP_SPECS[p.archetype].family === 'vehicle') this.goToTutorialStep(2);
  }

  /* ---- Things that appear during play ---- */

  /** Takes a hidden spare of this kind and puts it on the street. */
  private bringIn(asked: PropArchetypeId, x: number, z: number, parade = false): PropInstance | null {
    const { props, goal } = this.state;
    // Bonus sweets never count as the wanted toy, or one pinata would finish a collecting stage.
    const spoiler = goal.kind === 'collect' && !parade && asked === goal.archetype;
    const kind = !spoiler ? asked : asked === 'gift-box' ? 'cupcake' : 'gift-box';
    for (let i = this.firstSpare; i < props.length; i++) {
      const p = props[i];
      if (p.archetype !== kind || p.state !== 'swallowed' || p.activeSlot >= 0) continue;
      this.stand(p, x, z, this.rng() * Math.PI * 2);
      if (this.wake(p)) p.boingTimer = 0.4;
      else this.markDirty(p);
      return p;
    }
    return null;
  }

  private stand(p: PropInstance, x: number, z: number, yaw: number): void {
    p.state = 'sleeping';
    p.x = p.prevX = x;
    p.z = p.prevZ = z;
    p.y = 0;
    p.yaw = p.prevYaw = yaw;
    p.vx = p.vz = p.tiltX = p.tiltZ = p.tiltVx = p.tiltVz = 0;
    p.swallowProgress = 0;
    p.swallowedBy = -1;
    p.wiggleHint = 0;
    this.toppled[p.id] = 0;
    this.leanX[p.id] = this.leanZ[p.id] = 0;
    this.hash.insert(p.id, x, z, this.hashRadius(p));
  }

  private isVisible(x: number, z: number, pad = 0): boolean {
    const vb = this.currentViewBounds;
    if (vb && Number.isFinite(vb.minX) && Number.isFinite(vb.maxX) && Number.isFinite(vb.minZ) && Number.isFinite(vb.maxZ)) {
      const m = 5 + pad;
      return x >= vb.minX - m && x <= vb.maxX + m && z >= vb.minZ - m && z <= vb.maxZ + m;
    }
    const player = this.state.rings[0];
    return Math.hypot(x - player.x, z - player.z) < 24 + player.radius * 3 + pad;
  }

  private scheduleRespawn(p: PropInstance): void {
    const s = this.state;
    if (
      s.config.mode === 'tutorial' ||
      p.id >= this.firstSpare ||
      p.behavior === 'landmark' ||
      p.behavior === 'relic' ||
      p.behavior === 'loot-convoy' ||
      p.behavior === 'powerup' ||
      (s.goal.kind === 'collect' && p.archetype === s.goal.archetype)
    ) {
      this.respawnAt[p.id] = Infinity;
      return;
    }
    const highLevel = this.getPlayerRing().level >= 6 || s.config.mode === 'free-sweep' || s.phase === 4;
    const pace = highLevel ? 0.65 : 1;
    let cooldown: number;
    if (this.isTrafficProp[p.id]) cooldown = (12 + this.rng() * 4) * pace;
    else if (this.isWalkerProp[p.id]) cooldown = (16 + this.rng() * 6) * pace;
    else if (p.level <= 2) cooldown = (14 + this.rng() * 6) * pace;
    else if (p.level <= 5 || PROP_SPECS[p.archetype].family === 'vehicle') cooldown = (20 + this.rng() * 8) * pace;
    else cooldown = (32 + this.rng() * 12) * pace;
    this.respawnAt[p.id] = s.elapsed + cooldown;
  }

  private canOccupySpot(p: PropInstance, spotId: number): boolean {
    const spotProp = this.state.props[spotId];
    const spec = PROP_SPECS[p.archetype];
    const sSpec = PROP_SPECS[spotProp.archetype];
    const pMax = Math.max(spec.halfX, spec.halfZ);
    const pMin = Math.min(spec.halfX, spec.halfZ);
    const sMax = Math.max(sSpec.halfX, sSpec.halfZ);
    const sMin = Math.min(sSpec.halfX, sSpec.halfZ);
    return sMax >= pMax - 1e-4 && sMin >= pMin - 1e-4;
  }

  private overlapsExisting(p: PropInstance, x: number, z: number, yaw: number): boolean {
    const box = footprintOf(p.archetype, x, z, yaw);
    const queryR = Math.hypot(box.halfX, box.halfZ) + 0.05;
    const count = this.hash.queryCircle(x, z, queryR, this.probe);
    for (let i = 0; i < count; i++) {
      const other = this.state.props[this.probe[i]];
      if (other.id === p.id || other.state === 'swallowed' || other.state === 'swallowing') continue;
      if (overlaps(box, footprintOf(other.archetype, other.x, other.z, other.yaw), -1e-4)) return true;
    }
    return false;
  }

  private tryRespawnStatic(p: PropInstance): boolean {
    const { props } = this.state;
    const bucketIdx = this.shuffleKey[p.id];
    if (bucketIdx >= 0) {
      const bucket = this.shuffleBuckets[bucketIdx];
      for (let attempt = 0; attempt < 5; attempt++) {
        const spotId = bucket[Math.floor(this.rng() * bucket.length)];
        if (spotId === p.id || !this.canOccupySpot(p, spotId)) continue;
        const sx = this.home[spotId * 3];
        const sz = this.home[spotId * 3 + 1];
        const syaw = this.home[spotId * 3 + 2];
        if (this.isVisible(sx, sz) || this.underHole(sx, sz, p.radius)) continue;
        if (this.overlapsExisting(p, sx, sz, syaw)) continue;
        this.stand(p, sx, sz, syaw);
        this.markDirty(p);
        this.respawnAt[p.id] = 0;
        return true;
      }
    }
    const hx = this.home[p.id * 3];
    const hz = this.home[p.id * 3 + 1];
    const hyaw = this.home[p.id * 3 + 2];
    if (!this.isVisible(hx, hz) && !this.underHole(hx, hz, p.radius) && !this.overlapsExisting(p, hx, hz, hyaw)) {
      if (props[p.id].state !== 'swallowed') return false;
      this.stand(p, hx, hz, hyaw);
      this.markDirty(p);
      this.respawnAt[p.id] = 0;
      return true;
    }
    // If another shuffled prop currently occupies our home spot, claim any empty compatible spot in the bucket.
    if (bucketIdx >= 0) {
      const bucket = this.shuffleBuckets[bucketIdx];
      const start = Math.floor(this.rng() * bucket.length);
      for (let i = 0; i < bucket.length; i++) {
        const spotId = bucket[(start + i) % bucket.length];
        if (spotId === p.id || !this.canOccupySpot(p, spotId)) continue;
        const sx = this.home[spotId * 3];
        const sz = this.home[spotId * 3 + 1];
        const syaw = this.home[spotId * 3 + 2];
        if (this.isVisible(sx, sz) || this.underHole(sx, sz, p.radius)) continue;
        if (this.overlapsExisting(p, sx, sz, syaw)) continue;
        this.stand(p, sx, sz, syaw);
        this.markDirty(p);
        this.respawnAt[p.id] = 0;
        return true;
      }
    }
    return false;
  }

  /** Continuous off-camera respawn across Campaign (including Mega Sweep), Scramble, and Free Sweep. */
  private stepLivingRespawn(player: AlienRingEntity): void {
    this.livingRespawnIn -= DT;
    if (this.livingRespawnIn > 0) return;
    this.livingRespawnIn = LIVING_RESPAWN_INTERVAL_SEC;

    const { props, rings, elapsed } = this.state;
    const isVis = (x: number, z: number, pad = 0): boolean => this.isVisible(x, z, pad);

    let trafficBack = 0;
    for (const id of this.traffic.vehicleIds) {
      if (trafficBack >= 3 || this.freeSlots.length === 0) break;
      const p = props[id];
      if (p.state !== 'swallowed' || this.respawnAt[id] > elapsed) continue;
      if (!this.traffic.respawnVehicle(id, rings, isVis)) continue;
      this.toppled[id] = 0;
      this.leanX[id] = this.leanZ[id] = 0;
      this.hash.insert(id, p.x, p.z, this.hashRadius(p));
      if (p.activeSlot < 0) this.keepMoving(p);
      this.markDirty(p);
      this.respawnAt[id] = 0;
      trafficBack++;
    }

    let walkersBack = 0;
    for (const id of this.walkers.walkerIds) {
      if (walkersBack >= 2 || this.freeSlots.length === 0) break;
      const p = props[id];
      if (p.state !== 'swallowed' || this.respawnAt[id] > elapsed) continue;
      if (!this.walkers.respawnWalker(id, rings, isVis)) continue;
      this.toppled[id] = 0;
      this.leanX[id] = this.leanZ[id] = 0;
      this.hash.insert(id, p.x, p.z, this.hashRadius(p));
      if (p.activeSlot < 0) this.keepMoving(p);
      this.markDirty(p);
      this.respawnAt[id] = 0;
      walkersBack++;
    }

    let poolLen = 0;
    const lowTier = Math.max(1, player.level - 3);
    for (let i = 0; i < this.firstSpare; i++) {
      const p = props[i];
      if (p.state !== 'swallowed' || this.isTrafficProp[i] || this.isWalkerProp[i]) continue;
      const readyAt = this.respawnAt[i];
      if (readyAt <= 0 || readyAt > elapsed || !Number.isFinite(readyAt)) continue;
      const tierWeight = p.level >= lowTier && p.level <= player.level ? 3.0 : p.level <= 3 ? 1.3 : p.level > player.level ? 0.9 : 0.55;
      const overdueBonus = Math.min(1.5, (elapsed - readyAt) * 0.08);
      this.respawnPool[poolLen] = i;
      this.respawnWeight[poolLen] = tierWeight + overdueBonus + this.rng() * 0.35;
      poolLen++;
    }

    const highLevel = player.level >= 6 || this.state.config.mode === 'free-sweep' || this.state.phase === 4;
    let brought = 0;
    const maxBatch = highLevel ? 11 : 6;
    const tries = Math.min(poolLen, highLevel ? 24 : 16);
    for (let t = 0; t < tries && brought < maxBatch; t++) {
      let bestIdx = t;
      for (let j = t + 1; j < poolLen; j++) {
        if (this.respawnWeight[j] > this.respawnWeight[bestIdx]) bestIdx = j;
      }
      if (bestIdx !== t) {
        const tmpId = this.respawnPool[t];
        this.respawnPool[t] = this.respawnPool[bestIdx];
        this.respawnPool[bestIdx] = tmpId;
        const tmpW = this.respawnWeight[t];
        this.respawnWeight[t] = this.respawnWeight[bestIdx];
        this.respawnWeight[bestIdx] = tmpW;
      }
      if (this.tryRespawnStatic(props[this.respawnPool[t]])) brought++;
    }
  }

  private stepConvoy(player: AlienRingEntity): void {
    const s = this.state;
    if (this.lanePaths.length === 0) return;

    if (this.convoyPropId >= 0) {
      const p = s.props[this.convoyPropId];
      if (p.state === 'swallowed') {
        this.convoyPropId = -1;
        this.convoyNextIn = 45 + this.rng() * 10;
        return;
      }
      if (p.state === 'swallowing') return;
      const path = this.lanePaths[this.convoyLane];
      this.convoyDist = (this.convoyDist + CONVOY_SPEED * DT) % path.length;
      path.locate(this.convoyDist);
      p.x = path.x;
      p.z = path.z;
      p.yaw = path.yaw;
      if (p.archetype === 'golden-ufo') p.y = 0.55 + Math.sin(s.elapsed * 4.5) * 0.14;
      this.hash.update(p.id, p.x, p.z, this.hashRadius(p));
      this.convoyTimer -= DT;
      if (this.convoyTimer <= 0 && (!this.isVisible(p.x, p.z, 2) || this.convoyTimer <= -6)) {
        this.hash.remove(p.id);
        p.state = 'swallowed';
        p.y = -40;
        this.leaveActive(p);
        this.convoyPropId = -1;
        this.convoyNextIn = 45 + this.rng() * 10;
      }
      return;
    }

    if (this.convoyNextIn > 0) this.convoyNextIn -= DT;
    if (this.convoyNextIn > 0 || player.level < 3) return;

    const chapterIdx = COSMO_GULP_CHAPTER_BY_ID[s.config.chapterId].index;
    const kind: 'golden-truck' | 'golden-ufo' =
      chapterIdx >= 4 ? 'golden-ufo' : this.convoySpawns >= 1 && this.convoySpawns % 2 === 1 ? 'golden-ufo' : 'golden-truck';
    let chosen: PropInstance | null = null;
    for (let i = this.firstSpare; i < s.props.length; i++) {
      const p = s.props[i];
      if (p.archetype === kind && p.state === 'swallowed' && p.activeSlot < 0) {
        chosen = p;
        break;
      }
    }
    if (!chosen) return;

    let lane = 0;
    let bestDist = 0;
    let bestScore = -1;
    for (let li = 0; li < this.lanePaths.length; li++) {
      const candidate = this.lanePaths[li];
      for (let k = 0; k < 6; k++) {
        const d = ((k + this.rng() * 0.5) / 6) * candidate.length;
        candidate.locate(d);
        const offBonus = this.isVisible(candidate.x, candidate.z, 2) ? 0 : 100;
        const score = offBonus + Math.hypot(candidate.x - player.x, candidate.z - player.z);
        if (score > bestScore) {
          bestScore = score;
          lane = li;
          bestDist = d;
        }
      }
    }
    const path = this.lanePaths[lane];
    path.locate(bestDist);
    chosen.level = clamp(Math.min(player.level, Math.max(3, player.level - 1)), 3, 8) as HoleLevel;
    this.stand(chosen, path.x, path.z, path.yaw);
    if (chosen.archetype === 'golden-ufo') chosen.y = 0.55;
    if (this.freeSlots.length > 0) this.keepMoving(chosen);
    else this.markDirty(chosen);
    this.convoyPropId = chosen.id;
    this.convoyLane = lane;
    this.convoyDist = bestDist;
    this.convoyTimer = CONVOY_DURATION_SEC;
    this.convoySpawns++;
    this.events.push({ type: 'convoy-spawn', kind, x: chosen.x, z: chosen.z });
  }

  private updateRadarTargets(player: AlienRingEntity): void {
    const s = this.state;
    const targets = s.radarTargets;
    targets.length = 0;
    if (!isHoleInPlay(player)) return;

    // 1. Danger: closest live bigger rival within 28 units (skipped in gentle/Cozy mode).
    if (!this.gentle) {
      let bestDanger: AlienRingEntity | null = null;
      let bestDist = 28;
      for (let i = 1; i < s.rings.length; i++) {
        const r = s.rings[i];
        if (!isHoleInPlay(r) || r.level <= player.level) continue;
        const d = Math.hypot(r.x - player.x, r.z - player.z);
        if (d <= bestDist) {
          bestDist = d;
          bestDanger = r;
        }
      }
      if (bestDanger) targets.push({ kind: 'danger', x: bestDanger.x, z: bestDanger.z, label: `LV${bestDanger.level}` });
    }

    // 2. Special: active Golden Convoy/UFO, else Landmark at LV 8+, else closest Relic within 40 units.
    if (this.convoyPropId >= 0 && s.props[this.convoyPropId].state === 'sleeping') {
      const p = s.props[this.convoyPropId];
      targets.push({ kind: 'special', x: p.x, z: p.z, label: p.archetype === 'golden-ufo' ? 'UFO' : 'GOLD' });
    } else {
      let addedSpecial = false;
      if (player.level >= 8 && !s.landmarkSwallowed) {
        const landmark = s.props.find((p) => p.behavior === 'landmark' && p.state !== 'swallowed' && p.state !== 'swallowing');
        if (landmark) {
          targets.push({ kind: 'special', x: landmark.x, z: landmark.z, label: 'GOAL' });
          addedSpecial = true;
        }
      }
      if (!addedSpecial) {
        let bestRelic: PropInstance | null = null;
        let bestDist = 40;
        for (const p of s.props) {
          if (p.behavior !== 'relic' || p.state === 'swallowed' || p.state === 'swallowing') continue;
          const d = Math.hypot(p.x - player.x, p.z - player.z);
          if (d <= bestDist) {
            bestDist = d;
            bestRelic = p;
          }
        }
        if (bestRelic) targets.push({ kind: 'special', x: bestRelic.x, z: bestRelic.z, label: 'RELIC' });
      }
    }

    // 3. Crown: #1 leader when player isn't #1.
    const leaderId = s.ranking[0];
    if (leaderId !== undefined && leaderId !== 0 && isHoleInPlay(s.rings[leaderId])) {
      const leader = s.rings[leaderId];
      targets.push({ kind: 'crown', x: leader.x, z: leader.z, label: '#1' });
    }

    // 4. Edible cluster: centroid of highest-value block containing edible props (preferring dist > 14).
    const { blocks, half } = s.plan;
    const cols = Math.max(1, Math.round(Math.sqrt(blocks.length)));
    const pitch = CITY_GRID.block + CITY_GRID.road;
    this.blockEdibleWorth.fill(0);
    this.blockEdibleX.fill(0);
    this.blockEdibleZ.fill(0);
    this.blockEdibleCount.fill(0);
    const lowTier = Math.max(1, player.level - 2);
    for (let i = 0; i < s.props.length; i++) {
      const p = s.props[i];
      if (p.state !== 'sleeping' || p.level > player.level) continue;
      const col = clamp(Math.floor((p.x + half - CITY_GRID.road / 2) / pitch), 0, cols - 1);
      const row = clamp(Math.floor((p.z + half - CITY_GRID.road / 2) / pitch), 0, cols - 1);
      const idx = row * cols + col;
      if (idx >= blocks.length) continue;
      let w = p.xpValue;
      if (s.goal.kind === 'collect' && p.archetype === s.goal.archetype) w *= 8;
      else if (p.level >= lowTier && p.level <= player.level) w *= 2.2;
      this.blockEdibleWorth[idx] += w;
      this.blockEdibleX[idx] += p.x;
      this.blockEdibleZ[idx] += p.z;
      this.blockEdibleCount[idx]++;
    }

    let farIdx = -1;
    let farWorth = 0;
    let anyIdx = -1;
    let anyWorth = 0;
    for (let i = 0; i < blocks.length; i++) {
      const cnt = this.blockEdibleCount[i];
      if (cnt === 0) continue;
      const cx = this.blockEdibleX[i] / cnt;
      const cz = this.blockEdibleZ[i] / cnt;
      const d = Math.hypot(cx - player.x, cz - player.z);
      const worth = this.blockEdibleWorth[i] / (1 + d * 0.015);
      if (worth > anyWorth) {
        anyWorth = worth;
        anyIdx = i;
      }
      if (d > 14 && worth > farWorth) {
        farWorth = worth;
        farIdx = i;
      }
    }
    const pickIdx = farIdx >= 0 ? farIdx : anyIdx;
    if (pickIdx >= 0) {
      const cnt = this.blockEdibleCount[pickIdx];
      targets.push({
        kind: 'edible',
        x: this.blockEdibleX[pickIdx] / cnt,
        z: this.blockEdibleZ[pickIdx] / cnt,
      });
    }
  }

  /**
   * Keeps every goal within reach. When too little is left that the player can eat, things come
   * back to their old places, one by one and well outside the player's view.
   */
  private restock(player: AlienRingEntity): void {
    this.restockIn -= DT;
    if (this.restockIn > 0) return;
    this.restockIn = 0.5;
    const { props, goal } = this.state;
    const wanted = goal.kind === 'landmark' ? PROP_SPECS.landmark.level : goal.kind === 'collect' ? PARADE_LEVELS[PARADE_LEVELS.length - 1] : goal.target;
    let missing = levelStart(wanted) - player.xp;
    if (goal.kind === 'lead') missing = Math.max(missing, this.state.rings[this.state.ranking[0]].xp - player.xp);
    this.scarce = false;
    if (missing <= 0) return;
    let left = 0;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.state === 'sleeping' && p.level <= player.level) left += p.xpValue;
    }
    this.scarce = left < missing * 2 + 100;
    if (!this.scarce) return;

    let back = 0;
    for (let i = 0; i < this.firstSpare && back < 8; i++) {
      this.restockAt = (this.restockAt + 1) % this.firstSpare;
      const p = props[this.restockAt];
      if (p.state !== 'swallowed' || p.level > player.level || p.behavior === 'vehicle' || p.behavior === 'walker') continue;
      if (p.behavior === 'relic' || p.behavior === 'landmark' || (goal.kind === 'collect' && p.archetype === goal.archetype)) continue;
      const x = this.home[p.id * 3];
      const z = this.home[p.id * 3 + 1];
      const yaw = this.home[p.id * 3 + 2];
      if (this.isVisible(x, z, -2) || this.underHole(x, z, p.radius)) continue;
      if (this.overlapsExisting(p, x, z, yaw)) continue;
      this.stand(p, x, z, yaw);
      this.markDirty(p);
      this.respawnAt[p.id] = 0;
      back++;
    }
  }

  private underHole(x: number, z: number, radius: number): boolean {
    for (const r of this.state.rings) {
      if (isHoleInPlay(r) && Math.hypot(r.x - x, r.z - z) < r.radius + radius + 2) return true;
    }
    return false;
  }

  private isFree(x: number, z: number, radius: number): boolean {
    const limit = this.state.plan.half - radius - 0.5;
    if (Math.abs(x) > limit || Math.abs(z) > limit) return false;
    for (const c of this.corridors) if (Math.abs(x - c.x) < c.halfX + radius && Math.abs(z - c.z) < c.halfZ + radius) return false;
    if (this.hitsSolid(x, z, radius, 0)) return false;
    return this.hash.queryCircle(x, z, radius, this.probe) === 0;
  }

  /** Looks for an empty place in a ring round a point. The result is in `spot`. */
  private findFree(x: number, z: number, from: number, to: number, radius: number): boolean {
    for (let i = 0; i < 24; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = from + (to - from) * this.rng();
      this.spot.x = x + Math.cos(a) * r;
      this.spot.z = z + Math.sin(a) * r;
      if (this.isFree(this.spot.x, this.spot.z, radius)) return true;
    }
    return false;
  }

  /** Sweets fly out of a pinata or a crate and land just outside the hole. */
  private burst(x: number, z: number, count: number, holeRadius: number): void {
    const turn = this.rng() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2;
      const r = holeRadius + 0.9;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (Math.abs(px) > this.state.plan.half - 1 || Math.abs(pz) > this.state.plan.half - 1 || this.hitsSolid(px, pz, 0.4, 0)) continue;
      const p = this.bringIn(i % 2 === 0 ? 'cupcake' : 'gift-box', px, pz);
      if (p && p.activeSlot >= 0) {
        p.vx = Math.cos(a) * 7;
        p.vz = Math.sin(a) * 7;
      }
    }
  }

  private usePowerup(p: PropInstance, ring: AlienRingEntity): void {
    const kind = p.archetype === 'power-magnet' ? 'magnet' : p.archetype === 'power-turbo' ? 'turbo' : 'star-crate';
    if (kind === 'magnet') ring.magnetTimer = MAGNET_SEC;
    else if (kind === 'turbo') ring.turboTimer = TURBO_SEC;
    else this.burst(p.x, p.z, 6, ring.radius);
    this.events.push({ type: 'powerup', kind, byPlayer: ring.isPlayer, ringId: ring.id, x: p.x, z: p.z });
  }

  private stepPowerups(): void {
    this.powerupIn -= DT;
    if (this.powerupIn > 0) return;
    this.powerupIn = 11 + this.rng() * 6;
    const { props, plan } = this.state;
    let out = 0;
    for (let i = this.firstSpare; i < props.length; i++) if (props[i].behavior === 'powerup' && props[i].state !== 'swallowed') out++;
    if (out >= MAX_POWERUPS_OUT) return;

    const player = this.getPlayerRing();
    for (let i = 0; i < 40; i++) {
      const road = plan.roads[Math.floor(this.rng() * plan.roads.length)];
      const along = (this.rng() * 2 - 1) * (plan.half - 5);
      const side = this.rng() < 0.5 ? -LANE_OFFSET : LANE_OFFSET;
      const x = road.axis === 'x' ? along : road.x + side;
      const z = road.axis === 'x' ? road.z + side : along;
      const away = Math.hypot(x - player.x, z - player.z);
      // The later tries accept any distance, so a crowded corner never blocks the timer.
      if (i < 28 && (away < 9 || away > 34)) continue;
      if (!this.isFree(x, z, 0.7)) continue;
      const kind = (['power-magnet', 'power-turbo', 'star-crate'] as const)[this.powerupTurn++ % 3];
      this.bringIn(kind, x, z);
      return;
    }
  }

  private runMidEvent(player: AlienRingEntity): void {
    const s = this.state;
    s.midEventTriggered = true;
    s.midEventBannerTimer = 3.5;
    if (s.phase < 2) s.phase = 2;
    this.events.push({ type: 'mid-event', kind: s.midEventKind, x: player.x, z: player.z });
    const near = player.radius + 4;
    switch (s.midEventKind) {
      case 'pinata-rain':
        this.drop('pinata', 6, player, near, near + 12, 1);
        this.drop('cupcake', 4, player, near, near + 9, 0.6);
        break;
      case 'rolling-convoy':
        for (let i = 0; i < 8; i++) {
          if (!this.findFree(player.x, player.z, near, near + 10, 0.6)) continue;
          const ball = this.bringIn('toy-ball', this.spot.x, this.spot.z);
          if (!ball || ball.activeSlot < 0) continue;
          const d = Math.hypot(ball.x - player.x, ball.z - player.z) || 1;
          ball.vx = (-(ball.z - player.z) / d) * 6;
          ball.vz = ((ball.x - player.x) / d) * 6;
        }
        break;
      case 'star-shower':
        this.drop('gift-box', 7, player, near, near + 11, 0.6);
        this.drop('cupcake', 7, player, near, near + 11, 0.6);
        break;
      case 'crystal-surge':
        this.drop('star-crate', 2, player, near, near + 10, 0.8);
        this.drop('gift-box', 8, player, near, near + 11, 0.6);
        break;
    }
  }

  private drop(
    kind: PropArchetypeId, count: number, player: AlienRingEntity, from: number, to: number, radius: number, parade = false,
  ): number {
    let placed = 0;
    for (let i = 0; i < count; i++) {
      if (this.findFree(player.x, player.z, from, to, radius) && this.bringIn(kind, this.spot.x, this.spot.z, parade)) placed++;
    }
    return placed;
  }

  /* ---- Goal and finish ---- */

  private stepGoal(player: AlienRingEntity): void {
    const s = this.state;
    if (s.config.mode === 'free-sweep') {
      s.goalProgress = clamp(player.xp / levelStart(MAX_HOLE_LEVEL), 0, 1);
      return;
    }
    if (s.config.mode === 'rival-scramble') {
      this.stepScramble(player);
      return;
    }

    if (s.phase === 4) {
      s.megaSweepTimer = cool(s.megaSweepTimer);
      if (s.megaSweepTimer === 0) this.finishStage(true);
      return;
    }

    this.restock(player);
    if (!s.midEventTriggered && player.level >= 4 && isHoleInPlay(player)) this.runMidEvent(player);

    const { goal } = s;
    let progress = 0;
    switch (goal.kind) {
      case 'level':
        progress = player.xp / levelStart(goal.target);
        break;
      case 'lead': {
        const grown = Math.min(1, player.xp / levelStart(goal.target));
        progress = s.ranking[0] === 0 ? grown : grown * 0.9;
        break;
      }
      case 'collect':
        this.sendToys(player, goal.archetype, goal.target);
        progress = this.toysEaten / goal.target;
        break;
      case 'landmark': {
        const need = PROP_SPECS.landmark.level;
        if (player.level >= need && s.phase < 3) s.phase = 3;
        progress = s.landmarkSwallowed ? 1 : Math.min(0.95, (player.xp / levelStart(need)) * 0.95);
        break;
      }
    }
    s.goalProgress = clamp(progress, 0, 1);

    if (s.goalProgress >= 1 && isHoleInPlay(player)) {
      s.phase = 4;
      s.megaSweepTimer = MEGA_SWEEP_SEC;
      this.startSurge(player, MEGA_SWEEP_SEC);
      this.events.push({ type: 'mega-sweep-start' });
    } else if (s.timeRemaining === 0) {
      this.finishStage(false);
    }
  }

  /** The toy parade: a new group of the wanted toys lands near the player at LV 3, 5 and 6. */
  private sendToys(player: AlienRingEntity, toy: PropArchetypeId, target: number): void {
    if (this.toyWaves >= PARADE_LEVELS.length || player.level < PARADE_LEVELS[this.toyWaves] || !isHoleInPlay(player)) return;
    this.toyWaves++;
    const rest = target - FIRST_TOY_WAVE;
    // The last group brings two extra, so nobody has to hunt for the very last toy.
    const wanted = this.toyWaves < PARADE_LEVELS.length ? Math.round(rest * 0.36) : rest - Math.round(rest * 0.36) * 2 + 2;
    let placed = 0;
    for (let reach = 34; placed < wanted && reach < 200; reach += 20) {
      placed += this.drop(toy, wanted - placed, player, player.radius + 12, reach, 0.6, true);
    }
  }

  private stepScramble(player: AlienRingEntity): void {
    const s = this.state;
    let standing = 0;
    let above = 0;
    for (const r of s.rings) {
      if (r.isPlayer || r.eliminated) continue;
      standing++;
      if (this.standsAbove(r, player)) above++;
    }
    s.goalProgress = clamp(1 - standing / Math.max(1, s.rings.length - 1), 0, 1);
    if (standing > 0 && !player.eliminated && s.timeRemaining > 0) return;

    const rank = above + 1;
    const won = !player.eliminated && rank === 1;
    let stars = 0;
    if (won) stars = player.score >= s.star3Score || standing === 0 ? 3 : 2;
    else if (rank <= 3) stars = 1;
    this.finish(won, stars, (won ? 25 + stars * 15 : 10 + stars * 10) + s.relicsFound * 10);
  }

  private starsFor(player: AlienRingEntity): number {
    const s = this.state;
    if (player.score >= s.star3Score || (s.relicsFound >= 3 && player.score >= s.star2Score)) return 3;
    return player.score >= s.star2Score ? 2 : 1;
  }

  private finishStage(won: boolean): void {
    const s = this.state;
    const stars = won ? this.starsFor(s.rings[0]) : 0;
    this.finish(won, stars, (won ? 25 + stars * 15 : 10) + s.relicsFound * 10);
  }

  forceFinishFreeSweep(): void {
    const s = this.state;
    if (s.finished) return;
    const player = s.rings[0];
    const won = player.swallowedCount > 0;
    const stars = !won ? 0 : player.swallowedCount < 12 && player.score < s.star2Score ? 0 : this.starsFor(player);
    this.finish(won, stars, 15 + stars * 10 + s.relicsFound * 10);
  }

  private finish(won: boolean, stars: number, coins: number): void {
    const s = this.state;
    const totalCoins = coins + s.bonusCoins;
    s.finished = true;
    s.won = won;
    s.earnedStars = stars;
    s.coinsEarned = totalCoins;
    this.events.push({
      type: 'stage-complete',
      stars,
      score: s.rings[0].score,
      coinsEarned: totalCoins,
      relicsFound: s.relicsFound,
      won,
    });
  }

  /* ---- Tutorial ---- */

  advanceTutorialStepManual(): void {
    const s = this.state;
    if (s.config.mode !== 'tutorial' || s.finished || s.tutorialStep >= 3) return;
    this.goToTutorialStep((s.tutorialStep + 1) as TutorialStepId);
  }

  private goToTutorialStep(step: TutorialStepId): void {
    const s = this.state;
    const player = s.rings[0];
    s.tutorialStep = step;
    this.stepClock = 0;
    // Each lesson starts with the size it needs, whatever was eaten before.
    const level = step === 1 ? 2 : 3;
    player.xp = Math.max(player.xp, levelStart(level) + 0.5);
    if (step === 2) {
      player.surgeCharge = 100;
      player.surgeTimer = 0;
      this.surgeBites = 0;
    }
    if (step === 3) s.rings[1].shieldTimer = 0;
    this.events.push({ type: 'tutorial-step', step });
  }

  private stepTutorial(player: AlienRingEntity): void {
    const s = this.state;
    // The button only comes alive in its own lesson.
    if (s.tutorialStep < 2) player.surgeCharge = 0;
    if (s.tutorialStep === 0 && s.tutorialDragDist > 4 && player.swallowedCount >= 4) this.goToTutorialStep(1);
    else if (s.tutorialStep === 2 && this.surgeBites >= 3 && this.stepClock > 1.5) this.goToTutorialStep(3);
    else if (s.tutorialStep === 2 && player.surgeCharge < 100 && player.surgeTimer <= 0) this.goToTutorialStep(3);
    else if (s.tutorialStep === 3 && player.rivalsEaten > 0) {
      s.goalProgress = 1;
      this.finish(true, 3, TUTORIAL_REWARD_COINS);
      return;
    }
    s.goalProgress = s.tutorialStep / 4;
  }

  /** The tutorial's rival strolls along the south street and never eats, so it is easy to find and catch. */
  private idleBuddy(ring: AlienRingEntity): void {
    const lane = this.state.plan.half - CITY_GRID.road / 2;
    const goal = Math.sin(this.state.elapsed * 0.35) * 6;
    this.move(ring, clamp((goal - ring.x) * 0.3, -0.25, 0.25), clamp((lane - ring.z) * 0.3, -0.25, 0.25));
  }
}
