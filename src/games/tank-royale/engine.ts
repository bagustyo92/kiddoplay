import type { TankRoyaleId } from '../../core/types';
import { MAX_LAUNCH_SPEED, MIN_POWER, WIND_ACCEL_SCALE, planAiTurn } from './ai';
import {
  EXPEDITION_CARDS,
  SHARED_BASE_WEAPONS,
  TANK_CHASSIS,
  getTankChassis,
  getWeaponDef,
  pickRandomSkinId,
} from './catalog';
import { CHAPTER_BIOMES, getBiomeDef, getChapterWinBonus } from './chapters';
import { DestructibleTerrain, createSeededRng } from './terrain';
import type {
  BattleStartConfig,
  ExpeditionCardDef,
  ExpeditionCardKind,
  ExpeditionRunBuffs,
  ExplosionFx,
  ProjectileEntity,
  ScoreBreakdown,
  SupplyCrate,
  TankBattleState,
  TankEngineEvent,
  TankEntity,
  WeaponId,
} from './types';

export const BASE_GRAVITY = 560;
const TANK_HITBOX_RX = 24;
const TANK_HITBOX_RY = 18;
const DIRECT_HIT_DIST = 26;
const SELF_DAMAGE_MULT = 0.5;
const SKIP_REPAIR_RATIO = 0.08;
const SKIP_SHIELD_MULT = 0.75;
const BRITTLE_FROST_MULT = 1.15;

const AI_NAMES = [
  'Rex',
  'Blitz',
  'Zapper',
  'Boomer',
  'Crater',
  'Rumble',
  'Viper',
  'Comet',
  'Spark',
  'Titan',
  'Goliath',
  'Turbo',
];

export function formatElevationDeg(aimAngleRad: number): { deg: number; facing: 1 | -1 } {
  const cx = Math.cos(aimAngleRad);
  const sy = -Math.sin(aimAngleRad);
  const facing: 1 | -1 = cx >= 0 ? 1 : -1;
  const deg = Math.round((Math.atan2(sy, Math.abs(cx)) * 180) / Math.PI);
  return { deg, facing };
}

export class TankRoyaleEngine {
  readonly terrain: DestructibleTerrain;
  readonly state: TankBattleState;
  private rng: () => number;
  private aiAccuracy: number;
  private nextEntityId = 1;
  private eventQueue: TankEngineEvent[] = [];
  private config: BattleStartConfig;
  private turnCountSinceCrate = 0;

  constructor(config: BattleStartConfig) {
    this.config = config;
    this.rng = createSeededRng(config.seed);
    this.aiAccuracy = config.aiAccuracy;

    const biome = getBiomeDef(config.biomeId);
    const totalTanks =
      config.mode === 'passplay' || config.mode === 'tutorial'
        ? 2
        : Math.max(2, Math.min(8, config.enemyCount + 1));
    const isWide = totalTanks >= 4;
    const worldWidth = isWide ? 1780 + totalTanks * 105 : 1280;
    const worldHeight = isWide ? 760 : 720;

    this.terrain = new DestructibleTerrain(worldWidth, worldHeight, biome.id, config.seed);
    const lavaY = biome.lavaLevelOffset !== null ? worldHeight - biome.lavaLevelOffset : null;
    const gravity = BASE_GRAVITY * biome.gravityScale;
    const initialWind = this.rollWind(biome.windMax);

    const tanks = this.spawnTanks(config, totalTanks, worldWidth);

    const p1 = tanks[0];
    this.state = {
      mode: config.mode,
      alliance: config.alliance,
      stageId: config.stageId ?? null,
      stageName: config.stageName,
      biome,
      worldWidth,
      worldHeight,
      lavaY,
      gravity,
      wind: initialWind,
      windChangeCounter: 0,
      roundNumber: 1,
      turnPhase: 'player_aim',
      phaseTimer: 0,
      fastForward: false,
      easyAim: config.easyAim || config.mode === 'tutorial',
      tanks,
      activeTankIndex: 0,
      initialEnemyCount: totalTanks - 1,
      projectiles: [],
      napalmZones: [],
      mines: [],
      crates: [],
      lasers: [],
      explosions: [],
      parachutes: [],
      popups: [],
      particles: [],
      pendingBurst: [],
      turnHitEnemyIds: [],
      playerStreak: 0,
      maxStreak: 0,
      shotsFired: 0,
      shotsHit: 0,
      directHits: 0,
      hitPoints: 0,
      multiHitBonus: 0,
      koPoints: 0,
      cratePoints: 0,
      enemiesEliminated: 0,
      winnerController: null,
      scoreBreakdown: null,
      expeditionBuffs: config.expeditionBuffs ? { ...config.expeditionBuffs } : null,
      draftCards: [],
      camera: {
        x: p1.x,
        y: p1.y - 60,
        zoom: 1,
        targetX: p1.x,
        targetY: p1.y - 60,
        targetZoom: 1,
        preOverviewZoom: 1,
        overview: false,
        manualPanActive: false,
        panVelX: 0,
        panVelY: 0,
        shakeTimer: 0,
        shakeMag: 0,
      },
      time: 0,
      aiPlan: null,
    };

    // Aim player 1 initially toward nearest rival
    const nearestRival = this.findNearestRival(p1);
    if (nearestRival) {
      const dir: 1 | -1 = nearestRival.x >= p1.x ? 1 : -1;
      p1.facing = dir;
      p1.aimAngleRad = dir > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4;
      p1.aimPower = 0.58;
    }
  }

  private uid(prefix: string): string {
    return `${prefix}_${this.nextEntityId++}`;
  }

  private rollWind(windMax: number): number {
    if (windMax <= 0) return 0;
    const raw = (this.rng() * 2 - 1) * windMax;
    const rounded = Math.round(raw);
    // Avoid boring 0 when biome actually has wind
    if (rounded === 0) return this.rng() < 0.5 ? -3 : 3;
    return rounded;
  }

  private spawnTanks(
    config: BattleStartConfig,
    totalTanks: number,
    worldWidth: number
  ): TankEntity[] {
    const margin = Math.max(90, worldWidth * 0.08);
    const span = worldWidth - margin * 2;
    const slotXs: number[] = [];

    for (let i = 0; i < totalTanks; i++) {
      const baseX = totalTanks === 2 ? (i === 0 ? worldWidth * 0.18 : worldWidth * 0.82) : margin + (span * i) / (totalTanks - 1);
      const jitter = totalTanks > 2 ? (this.rng() - 0.5) * Math.min(55, span / (totalTanks * 3)) : 0;
      const x = Math.max(80, Math.min(worldWidth - 80, baseX + jitter));
      this.terrain.flattenPad(x, 38);
      slotXs.push(x);
    }

    // In 4+ tank FFA, shuffle slot assignment so player can start anywhere in the fray
    const order = slotXs.map((_, idx) => idx);
    if (totalTanks >= 4 && config.alliance === 'ffa') {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }
    }

    const tanks: TankEntity[] = [];
    const prog = config.progress;
    const exp = config.expeditionBuffs;

    const cannonLv = prog.globalUpgrades.cannon ?? 1;
    const armorLv = prog.globalUpgrades.armor ?? 1;
    const engineLv = prog.globalUpgrades.engine ?? 1;
    const radarLv = prog.globalUpgrades.radar ?? 1;

    // Spawn Player 1
    const p1Chassis = getTankChassis(prog.selectedTankId);
    const p1SpecLv = prog.specialLevelByTank[p1Chassis.id] ?? 1;
    const p1MaxHp = p1Chassis.baseHp + (armorLv - 1) * 22 + (exp?.bonusMaxHp ?? 0);
    const p1Hp =
      exp && exp.carriedHpRatio !== null
        ? Math.max(Math.round(p1MaxHp * 0.25), Math.round(p1MaxHp * exp.carriedHpRatio))
        : p1MaxHp;
    const p1MaxFuel = p1Chassis.baseFuel + (engineLv - 1) * 20 + (exp?.bonusFuel ?? 0);
    const p1X = slotXs[order[0]];
    const p1Y = this.terrain.sampleHeight(p1X);

    tanks.push({
      id: 'p1',
      name: config.mode === 'passplay' ? 'Player 1' : 'You',
      controller: 'player1',
      chassisId: p1Chassis.id,
      skinId: prog.selectedSkinId,
      isBoss: false,
      x: p1X,
      y: p1Y,
      vx: 0,
      vy: 0,
      angle: this.terrain.sampleSlopeAngle(p1X),
      facing: p1X > worldWidth * 0.5 ? -1 : 1,
      aimAngleRad: p1X > worldWidth * 0.5 ? (-3 * Math.PI) / 4 : -Math.PI / 4,
      aimPower: 0.56,
      lastShotAngleRad: null,
      lastShotPower: null,
      hp: p1Hp,
      maxHp: p1MaxHp,
      displayHp: p1Hp,
      fuel: p1MaxFuel,
      maxFuel: p1MaxFuel,
      alive: true,
      koCause: null,
      selectedWeaponId: 'shell',
      weapons: [...SHARED_BASE_WEAPONS, ...p1Chassis.specialWeapons],
      cooldowns: {},
      damageMult: (1 + (cannonLv - 1) * 0.12) * (exp?.bonusDamageMult ?? 1),
      specialMult: 1 + (p1SpecLv - 1) * 0.15,
      blastMult: 1 + (radarLv - 1) * 0.06,
      shieldActive: false,
      skippedLastTurn: false,
      frozenTurns: 0,
      lastAttackerId: null,
      recoil: 0,
      hitFlash: 0,
    });

    if (config.mode === 'passplay') {
      const p2Chassis = getTankChassis(config.player2TankId ?? 'blazer');
      const p2Skin = config.player2SkinId ?? pickRandomSkinId([prog.selectedSkinId], this.rng);
      const p2X = slotXs[order[1]];
      const p2Y = this.terrain.sampleHeight(p2X);
      tanks.push({
        id: 'p2',
        name: 'Player 2',
        controller: 'player2',
        chassisId: p2Chassis.id,
        skinId: p2Skin,
        isBoss: false,
        x: p2X,
        y: p2Y,
        vx: 0,
        vy: 0,
        angle: this.terrain.sampleSlopeAngle(p2X),
        facing: -1,
        aimAngleRad: (-3 * Math.PI) / 4,
        aimPower: 0.56,
        lastShotAngleRad: null,
        lastShotPower: null,
        hp: p1MaxHp, // Fair mirrored HP in 2P Pass-and-Play
        maxHp: p1MaxHp,
        displayHp: p1MaxHp,
        fuel: p1MaxFuel,
        maxFuel: p1MaxFuel,
        alive: true,
        koCause: null,
        selectedWeaponId: 'shell',
        weapons: [...SHARED_BASE_WEAPONS, ...p2Chassis.specialWeapons],
        cooldowns: {},
        damageMult: 1 + (cannonLv - 1) * 0.12,
        specialMult: 1 + (p1SpecLv - 1) * 0.15,
        blastMult: 1 + (radarLv - 1) * 0.06,
        shieldActive: false,
        skippedLastTurn: false,
        frozenTurns: 0,
        lastAttackerId: null,
        recoil: 0,
        hitFlash: 0,
      });
      return tanks;
    }

    // Spawn AI Tanks with diverse chassis & randomized distinct high-contrast skins
    const usedSkins: string[] = [prog.selectedSkinId];
    const maxChassisIdx = Math.min(TANK_CHASSIS.length - 1, Math.max(1, config.enemyTier + 1));

    for (let i = 1; i < totalTanks; i++) {
      const isBoss = Boolean(config.bossTankId && i === totalTanks - 1);
      const chassisId: TankRoyaleId = isBoss
        ? config.bossTankId!
        : TANK_CHASSIS[Math.floor(this.rng() * (maxChassisIdx + 1))].id;
      const chassis = getTankChassis(chassisId);
      const skinId = pickRandomSkinId(usedSkins, this.rng);
      usedSkins.push(skinId);

      // Gentle HP scaling so early chapters feel crisp & rewarding while later bosses feel epic
      const tierHpScale = 0.78 + config.enemyTier * 0.12;
      const bossMult = isBoss ? 1.35 : 1.0;
      const maxHp =
        config.mode === 'tutorial' ? 30 : Math.round(chassis.baseHp * tierHpScale * bossMult);
      const dmgMult = 0.74 + config.enemyTier * 0.08 + (isBoss ? 0.1 : 0);

      const ex = slotXs[order[i]];
      const ey = this.terrain.sampleHeight(ex);
      const facing: 1 | -1 = ex >= p1X ? -1 : 1;

      tanks.push({
        id: `ai_${i}`,
        name:
          config.mode === 'tutorial'
            ? '🎯 Target'
            : isBoss
              ? `Boss ${chassis.name}`
              : AI_NAMES[(i + config.seed) % AI_NAMES.length],
        controller: 'ai',
        chassisId,
        skinId,
        isBoss,
        x: ex,
        y: ey,
        vx: 0,
        vy: 0,
        angle: this.terrain.sampleSlopeAngle(ex),
        facing,
        aimAngleRad: facing > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4,
        aimPower: 0.55,
        lastShotAngleRad: null,
        lastShotPower: null,
        hp: maxHp,
        maxHp,
        displayHp: maxHp,
        fuel: chassis.baseFuel,
        maxFuel: chassis.baseFuel,
        alive: true,
        koCause: null,
        selectedWeaponId: 'shell',
        weapons: [...SHARED_BASE_WEAPONS, ...chassis.specialWeapons],
        cooldowns: {},
        damageMult: dmgMult,
        specialMult: 1 + config.enemyTier * 0.06,
        blastMult: 1,
        shieldActive: false,
        skippedLastTurn: false,
        frozenTurns: 0,
        lastAttackerId: null,
        recoil: 0,
        hitFlash: 0,
      });
    }

    return tanks;
  }

  consumeEvents(): TankEngineEvent[] {
    if (this.eventQueue.length === 0) return [];
    const copy = this.eventQueue;
    this.eventQueue = [];
    return copy;
  }

  private emit(ev: TankEngineEvent): void {
    this.eventQueue.push(ev);
  }

  getActiveTank(): TankEntity {
    return this.state.tanks[this.state.activeTankIndex] ?? this.state.tanks[0];
  }

  getPlayerTank(): TankEntity {
    return this.state.tanks[0];
  }

  private findNearestRival(tank: TankEntity): TankEntity | null {
    let best: TankEntity | null = null;
    let bestDist = Infinity;
    for (const t of this.state.tanks) {
      if (!t.alive || t.id === tank.id) continue;
      const d = Math.abs(t.x - tank.x);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  setFastForward(enabled: boolean): void {
    this.state.fastForward = enabled;
  }

  setEasyAim(enabled: boolean): void {
    this.state.easyAim = enabled;
  }

  setCameraOverview(overview: boolean): void {
    const cam = this.state.camera;
    if (overview && !cam.overview) {
      cam.preOverviewZoom = cam.targetZoom;
    } else if (!overview && cam.overview) {
      cam.targetZoom = Math.max(0.3, cam.preOverviewZoom || 1);
    }
    cam.overview = overview;
    cam.panVelX = 0;
    cam.panVelY = 0;
    if (overview) {
      cam.manualPanActive = false;
    }
  }

  panCameraBy(dxWorld: number, dyWorld = 0): void {
    const cam = this.state.camera;
    cam.overview = false;
    cam.manualPanActive = true;
    cam.panVelX = 0;
    cam.panVelY = 0;
    cam.targetX = Math.max(0, Math.min(this.state.worldWidth, cam.targetX + dxWorld));
    cam.targetY = Math.max(60, Math.min(this.state.worldHeight, cam.targetY + dyWorld));
    cam.x = cam.targetX;
    cam.y = cam.targetY;
  }

  setPanInertia(vxWorld: number, vyWorld = 0): void {
    const cam = this.state.camera;
    cam.panVelX = Math.max(-2400, Math.min(2400, vxWorld));
    cam.panVelY = Math.max(-1200, Math.min(1200, vyWorld));
  }

  panCameraTo(worldX: number, worldY?: number): void {
    const cam = this.state.camera;
    cam.overview = false;
    cam.manualPanActive = true;
    cam.panVelX = 0;
    cam.panVelY = 0;
    cam.targetX = Math.max(0, Math.min(this.state.worldWidth, worldX));
    if (typeof worldY === 'number') {
      cam.targetY = Math.max(60, Math.min(this.state.worldHeight, worldY));
    }
  }

  setCameraZoom(newZoom: number, minZoom = 0.25, instant = false): void {
    const cam = this.state.camera;
    const clampedMin = Math.max(0.2, Math.min(1.0, minZoom));
    const clamped = Math.max(clampedMin, Math.min(1.85, newZoom));
    cam.overview = clamped <= clampedMin + 0.015;
    cam.targetZoom = clamped;
    if (instant) {
      cam.zoom = clamped;
    }
    if (!cam.overview) {
      cam.preOverviewZoom = clamped;
    }
  }

  zoomCameraBy(factor: number, minZoom = 0.25): void {
    const cam = this.state.camera;
    const base = cam.overview ? minZoom : cam.targetZoom;
    this.setCameraZoom(base * factor, minZoom, false);
  }

  focusActiveTank(): void {
    const active = this.getActiveTank();
    const cam = this.state.camera;
    cam.manualPanActive = false;
    cam.panVelX = 0;
    cam.panVelY = 0;
    if (cam.overview) {
      cam.overview = false;
      cam.targetZoom = Math.max(0.55, cam.preOverviewZoom || 1);
    }
    cam.targetX = active.x;
    cam.targetY = active.y - 60;
  }

  setAim(angleRad: number, power: number): void {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' || active.controller === 'ai') return;
    // Clamp slightly below horizon so turret doesn't aim straight down into treads
    let a = angleRad;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    if (a > 0.32 && a <= Math.PI / 2) a = 0.32;
    if (a > Math.PI / 2 && a < Math.PI - 0.32) a = Math.PI - 0.32;

    active.aimAngleRad = a;
    active.facing = Math.cos(a) >= 0 ? 1 : -1;
    active.aimPower = Math.max(MIN_POWER, Math.min(1.0, power));
  }

  nudgeAim(dElevationDeg: number, dPower: number): void {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' || active.controller === 'ai') return;
    const { deg, facing } = formatElevationDeg(active.aimAngleRad);
    const nextDeg = Math.max(-15, Math.min(89, deg + dElevationDeg));
    const rad = (nextDeg * Math.PI) / 180;
    const nextAngle = facing > 0 ? -rad : -(Math.PI - rad);
    this.setAim(nextAngle, active.aimPower + dPower);
  }

  flipFacing(): void {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' || active.controller === 'ai') return;
    const { deg, facing } = formatElevationDeg(active.aimAngleRad);
    const rad = (deg * Math.PI) / 180;
    const nextFacing: 1 | -1 = facing > 0 ? -1 : 1;
    const nextAngle = nextFacing > 0 ? -rad : -(Math.PI - rad);
    this.setAim(nextAngle, active.aimPower);
  }

  selectWeapon(weaponId: WeaponId): boolean {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' || active.controller === 'ai') return false;
    if (!active.weapons.includes(weaponId)) return false;
    if ((active.cooldowns[weaponId] ?? 0) > 0) return false;
    active.selectedWeaponId = weaponId;
    return true;
  }

  moveActiveTank(throttle: number, dt: number): void {
    if (Math.abs(throttle) < 0.05) return;
    const clampedThrottle = Math.max(-1, Math.min(1, throttle));
    const dir: -1 | 1 = clampedThrottle > 0 ? 1 : -1;
    const active = this.getActiveTank();
    if (
      (this.state.turnPhase !== 'player_aim' && this.state.turnPhase !== 'ai_thinking') ||
      !active.alive
    ) {
      return;
    }
    if (active.fuel <= 0 || active.frozenTurns > 0) return;

    const chassis = getTankChassis(active.chassisId);
    const engineLv = active.controller === 'ai' ? 1 : (this.config.progress.globalUpgrades.engine ?? 1);
    const baseSpeed = chassis.speed + (engineLv - 1) * 12;
    const rawStepX = clampedThrottle * baseSpeed * dt;
    const probeX = Math.max(32, Math.min(this.state.worldWidth - 32, active.x + rawStepX));

    // Evaluate terrain slope ahead:
    // - Going downhill / over a cliff or crater edge -> ALWAYS allowed, smoothly drops with gravity!
    // - Going uphill -> slows gracefully on steep crater walls instead of getting stuck on tiny spikes!
    const curY = this.terrain.sampleHeight(active.x);
    const probeY = this.terrain.sampleHeight(probeX);
    const rise = curY - probeY; // positive when climbing uphill
    const drop = probeY - curY; // positive when going downhill / over cliff edge
    const absDx = Math.max(0.5, Math.abs(probeX - active.x));
    const slopeRatio = rise / absDx;

    let speedScale = 1.0;
    if (rise > 0) {
      const hardWallLimit = 4.4 * chassis.climbPower + (engineLv - 1) * 0.35;
      if (slopeRatio > hardWallLimit && rise > 24) {
        return;
      }
      if (slopeRatio > 0.9) {
        // Visibly chug slower on steep crater climbs while still letting the tank escape!
        speedScale = Math.max(0.42, 1.0 - (slopeRatio - 0.9) * 0.22);
      }
    }

    const actualStepX = rawStepX * speedScale;
    const nextX = Math.max(32, Math.min(this.state.worldWidth - 32, active.x + actualStepX));
    const nextY = this.terrain.sampleHeight(nextX);

    active.x = nextX;
    active.facing = dir;
    if (drop > 12) {
      // Driving over a cliff/crater lip -> launch gently over edge so gravity pulls tank down smoothly!
      active.vx = dir * Math.max(70, Math.abs(clampedThrottle) * baseSpeed * 0.55);
      active.vy = Math.min(active.vy, 18);
    } else {
      active.y = nextY;
      active.angle = this.terrain.sampleSlopeAngle(active.x);
      if (this.state.biome.iceSlideFactor > 0) {
        active.vx = clampedThrottle * baseSpeed * 0.35 * this.state.biome.iceSlideFactor;
      }
    }

    if (this.state.mode !== 'tutorial') {
      active.fuel = Math.max(0, active.fuel - Math.abs(actualStepX) * 0.45);
    }

    this.checkCratePickupsForTank(active);
    this.checkMineTriggersForTank(active);
  }

  /**
   * Computes trajectory preview dots for the active tank's current aim & weapon.
   */
  computeTrajectoryPreview(): { points: Array<{ x: number; y: number }>; isLaser: boolean } {
    const active = this.getActiveTank();
    const wDef = getWeaponDef(active.selectedWeaponId);
    const start = this.getMuzzlePosition(active);

    if (wDef.kind === 'laser') {
      const hit = this.traceLaser(start.x, start.y, active.aimAngleRad, active.id);
      const pts: Array<{ x: number; y: number }> = [];
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        pts.push({
          x: start.x + (hit.endX - start.x) * f,
          y: start.y + (hit.endY - start.y) * f,
        });
      }
      return { points: pts, isLaser: true };
    }

    const radarLv = active.controller === 'ai' ? 1 : (this.config.progress.globalUpgrades.radar ?? 1);
    const maxSeconds = this.state.easyAim
      ? 1.32
      : this.state.biome.aimGuideSeconds + (radarLv - 1) * 0.09;

    const speed = active.aimPower * MAX_LAUNCH_SPEED;
    const vx = Math.cos(active.aimAngleRad) * speed;
    const vy = Math.sin(active.aimAngleRad) * speed;
    const windAccel = wDef.windImmune ? 0 : this.state.wind * WIND_ACCEL_SCALE;
    const g = this.state.gravity;

    const pts: Array<{ x: number; y: number }> = [];
    const dtStep = 0.055;
    for (let t = dtStep; t <= maxSeconds; t += dtStep) {
      const x = start.x + vx * t + 0.5 * windAccel * t * t;
      const y = start.y + vy * t + 0.5 * g * t * t;
      if (x < 0 || x > this.state.worldWidth || y > this.state.worldHeight) break;
      pts.push({ x, y });
      if (this.terrain.isSolid(x, y)) break;
    }
    return { points: pts, isLaser: false };
  }

  getMuzzlePosition(tank: TankEntity): { x: number; y: number } {
    const pivotY = tank.y - 16;
    const barrelLen = tank.isBoss ? 34 : 28;
    return {
      x: tank.x + Math.cos(tank.aimAngleRad) * barrelLen,
      y: pivotY + Math.sin(tank.aimAngleRad) * barrelLen,
    };
  }

  /** Optional Skip Turn: grants mini-shield, +8% field repair, lowers AI aggro, advances turn */
  skipActiveTankTurn(): boolean {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' || active.controller === 'ai') return false;

    active.shieldActive = true;
    active.skippedLastTurn = true;
    const healAmt = Math.max(6, Math.round(active.maxHp * SKIP_REPAIR_RATIO));
    const prevHp = active.hp;
    active.hp = Math.min(active.maxHp, active.hp + healAmt);
    const actualHeal = active.hp - prevHp;

    this.spawnPopup(
      active.x,
      active.y - 46,
      actualHeal > 0 ? `🛡️ GUARD +${actualHeal}` : '🛡️ GUARD!',
      '#69DBFF',
      1.1
    );
    this.emit({ type: 'shield' });

    this.state.turnPhase = 'resolving';
    this.state.phaseTimer = 0.32;
    this.state.camera.manualPanActive = false;
    return true;
  }

  fireActiveTank(): boolean {
    const active = this.getActiveTank();
    if (this.state.turnPhase !== 'player_aim' && this.state.turnPhase !== 'ai_thinking') {
      return false;
    }
    if (!active.alive) return false;

    // Fallback to shell if selected weapon is somehow on cooldown
    if ((active.cooldowns[active.selectedWeaponId] ?? 0) > 0) {
      active.selectedWeaponId = 'shell';
    }

    const weapon = getWeaponDef(active.selectedWeaponId);
    active.lastShotAngleRad = active.aimAngleRad;
    active.lastShotPower = active.aimPower;
    active.recoil = 1;
    active.skippedLastTurn = false;
    active.shieldActive = false;

    if (weapon.cooldown > 0) {
      // +1 because decrement runs at end of shooter's own turn or start of next cycle
      active.cooldowns[weapon.id] = weapon.cooldown + 1;
    }

    this.state.turnHitEnemyIds = [];
    this.state.camera.manualPanActive = false;
    this.state.camera.panVelX = 0;
    this.state.camera.panVelY = 0;

    if (active.controller === 'player1') {
      this.state.shotsFired++;
    }

    const baseDamage =
      weapon.damage * active.damageMult * (weapon.isSpecial ? active.specialMult : 1);
    const blastRadius = weapon.blastRadius * active.blastMult;
    const muzzle = this.getMuzzlePosition(active);
    const speed = active.aimPower * MAX_LAUNCH_SPEED;

    this.emit({ type: 'fire', style: weapon.sfxStyle });

    // Muzzle flash smoke burst
    for (let i = 0; i < 8; i++) {
      const a = active.aimAngleRad + (this.rng() - 0.5) * 0.7;
      const spd = 60 + this.rng() * 140;
      this.state.particles.push({
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 4 + this.rng() * 5,
        color: i % 2 === 0 ? weapon.color : '#FFFFFF',
        life: 0.35 + this.rng() * 0.2,
        maxLife: 0.55,
        gravityScale: 0.1,
      });
    }

    if (weapon.kind === 'laser') {
      this.firePlasmaLaser(active, weapon, baseDamage, blastRadius);
      this.state.turnPhase = 'resolving';
      this.state.phaseTimer = 0.55;
      return true;
    }

    if (weapon.kind === 'triple') {
      const spreads = [-0.09, 0, 0.09];
      for (const da of spreads) {
        this.spawnProjectile(active, weapon, muzzle.x, muzzle.y, active.aimAngleRad + da, speed, {
          damage: baseDamage,
          blastRadius,
          craterRadius: weapon.craterRadius,
        });
      }
      this.state.turnPhase = 'projectiles_active';
      return true;
    }

    if (weapon.kind === 'barrage') {
      const count = 5;
      for (let i = 0; i < count; i++) {
        const da = (i - 2) * 0.035;
        const spdMult = 0.96 + i * 0.02;
        this.state.pendingBurst.push({
          delay: i * 0.11,
          spawn: () => {
            const m = this.getMuzzlePosition(active);
            active.recoil = 0.85;
            this.emit({ type: 'fire', style: 'rocket' });
            this.spawnProjectile(active, weapon, m.x, m.y, active.aimAngleRad + da, speed * spdMult, {
              damage: baseDamage,
              blastRadius,
              craterRadius: weapon.craterRadius,
            });
          },
        });
      }
      this.state.turnPhase = 'firing_burst';
      return true;
    }

    if (weapon.kind === 'mines') {
      const spreads = [-0.12, 0, 0.12];
      for (const da of spreads) {
        const a = active.aimAngleRad + da;
        const spd = speed * (0.72 + Math.abs(da) * 0.5);
        this.state.mines.push({
          id: this.uid('mine'),
          ownerId: active.id,
          x: muzzle.x,
          y: muzzle.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          armed: false,
          radius: 10,
          damage: baseDamage,
          blastRadius,
          craterRadius: weapon.craterRadius,
          ttlTurns: 4,
        });
      }
      this.state.turnPhase = 'projectiles_active';
      return true;
    }

    // Standard single launch (shell, bouncer, super_bouncer, cluster, roller, frost, marker_rain, napalm, shock, mega)
    this.spawnProjectile(active, weapon, muzzle.x, muzzle.y, active.aimAngleRad, speed, {
      damage: baseDamage,
      blastRadius,
      craterRadius: weapon.craterRadius,
      bouncesLeft:
        weapon.id === 'super_bouncer' ? 4 : weapon.kind === 'bouncer' ? 2 : 0,
      rollerTimeLeft: weapon.kind === 'roller' ? 2.5 : 0,
    });
    this.state.turnPhase = 'projectiles_active';
    return true;
  }

  private spawnProjectile(
    owner: TankEntity,
    weapon: ReturnType<typeof getWeaponDef>,
    x: number,
    y: number,
    angleRad: number,
    speed: number,
    overrides: Partial<ProjectileEntity> = {}
  ): ProjectileEntity {
    const proj: ProjectileEntity = {
      id: this.uid('proj'),
      ownerId: owner.id,
      weaponId: weapon.id,
      kind: weapon.kind,
      x,
      y,
      vx: Math.cos(angleRad) * speed,
      vy: Math.sin(angleRad) * speed,
      radius: weapon.kind === 'mega' ? 10 : 7,
      damage: overrides.damage ?? weapon.damage,
      blastRadius: overrides.blastRadius ?? weapon.blastRadius,
      craterRadius: overrides.craterRadius ?? weapon.craterRadius,
      knockback: overrides.knockback ?? weapon.knockback,
      windImmune: weapon.windImmune,
      canTapMidAir: weapon.canTapMidAir,
      hasSplit: false,
      bouncesLeft: overrides.bouncesLeft ?? 0,
      rollerTimeLeft: overrides.rollerTimeLeft ?? 0,
      age: 0,
      maxAge: 7.5,
      color: weapon.color,
      trailColor: weapon.trailColor,
      trail: [{ x, y }],
      isChild: overrides.isChild ?? false,
    };
    this.state.projectiles.push(proj);
    return proj;
  }

  /** Mid-air tap trigger (e.g., split Cluster Bomb into 5 mini-bombs!) */
  triggerMidAirAction(): boolean {
    if (this.state.turnPhase !== 'projectiles_active') return false;
    let triggered = false;
    const toSplit = this.state.projectiles.filter((p) => p.canTapMidAir && !p.hasSplit);
    for (const proj of toSplit) {
      this.splitClusterProjectile(proj);
      triggered = true;
    }
    return triggered;
  }

  private splitClusterProjectile(proj: ProjectileEntity): void {
    proj.hasSplit = true;
    const owner = this.state.tanks.find((t) => t.id === proj.ownerId) ?? this.getActiveTank();
    const weapon = getWeaponDef(proj.weaponId);

    this.emit({ type: 'explosion', scale: 0.65, kind: 'normal' });
    this.state.explosions.push({
      x: proj.x,
      y: proj.y,
      radius: 26,
      color: '#FFE066',
      ringColor: proj.color,
      life: 0.25,
      maxLife: 0.25,
      kind: 'normal',
    });

    const spreadVx = [-155, -75, 0, 75, 155];
    for (const dvx of spreadVx) {
      const child: ProjectileEntity = {
        id: this.uid('child'),
        ownerId: owner.id,
        weaponId: weapon.id,
        kind: 'ballistic',
        x: proj.x,
        y: proj.y,
        vx: proj.vx * 0.85 + dvx,
        vy: Math.min(proj.vy, 60) - 95,
        radius: 5.5,
        damage: proj.damage,
        blastRadius: proj.blastRadius,
        craterRadius: proj.craterRadius,
        knockback: proj.knockback,
        windImmune: false,
        canTapMidAir: false,
        hasSplit: true,
        bouncesLeft: 0,
        rollerTimeLeft: 0,
        age: 0,
        maxAge: 5.0,
        color: '#FFE066',
        trailColor: proj.trailColor,
        trail: [{ x: proj.x, y: proj.y }],
        isChild: true,
      };
      this.state.projectiles.push(child);
    }

    // Remove parent shell
    this.state.projectiles = this.state.projectiles.filter((p) => p.id !== proj.id);
  }

  private traceLaser(
    sx: number,
    sy: number,
    angleRad: number,
    ownerId: string
  ): { endX: number; endY: number; hitTankId: string | null } {
    const dx = Math.cos(angleRad);
    const dy = Math.sin(angleRad);
    const step = 6;
    const maxDist = Math.max(this.state.worldWidth, 1800);
    let terrainPierceRemaining = 130; // Slices through medium hill crests!

    for (let d = 12; d <= maxDist; d += step) {
      const x = sx + dx * d;
      const y = sy + dy * d;
      if (x < 0 || x > this.state.worldWidth || y < -200 || y > this.state.worldHeight) {
        return { endX: x, endY: y, hitTankId: null };
      }

      for (const t of this.state.tanks) {
        if (!t.alive || t.id === ownerId) continue;
        if (Math.hypot(x - t.x, y - (t.y - 14)) <= 26) {
          return { endX: x, endY: y, hitTankId: t.id };
        }
      }

      if (this.terrain.isSolid(x, y)) {
        terrainPierceRemaining -= step;
        if (terrainPierceRemaining <= 0) {
          return { endX: x, endY: y, hitTankId: null };
        }
      }
    }
    return {
      endX: sx + dx * maxDist,
      endY: sy + dy * maxDist,
      hitTankId: null,
    };
  }

  private firePlasmaLaser(
    owner: TankEntity,
    weapon: ReturnType<typeof getWeaponDef>,
    damage: number,
    blastRadius: number
  ): void {
    const start = this.getMuzzlePosition(owner);
    const hit = this.traceLaser(start.x, start.y, owner.aimAngleRad, owner.id);

    this.state.lasers.push({
      x1: start.x,
      y1: start.y,
      x2: hit.endX,
      y2: hit.endY,
      color: weapon.color,
      life: 0.48,
      maxLife: 0.48,
    });

    this.detonateAt(
      hit.endX,
      hit.endY,
      owner.id,
      damage,
      blastRadius,
      weapon.craterRadius,
      weapon.knockback,
      'shock',
      weapon.color
    );
  }

  /** Main fixed-step simulation tick */
  step(rawDt: number): void {
    const baseDt = Math.min(0.05, Math.max(0.001, rawDt));
    const speedMult =
      this.state.fastForward && this.state.turnPhase !== 'player_aim' ? 2.1 : 1.0;
    const dt = baseDt * speedMult;
    this.state.time += dt;

    // Smoothly animate HP bars, recoils, hit flashes & FX
    this.updateVisualTimers(dt);

    // Update tank gravity/sliding/pit-KO
    this.updateTankPhysics(dt);

    // Update supply crates falling
    this.updateCrates(dt);

    // Process pending burst shots
    if (this.state.pendingBurst.length > 0) {
      for (let i = this.state.pendingBurst.length - 1; i >= 0; i--) {
        const item = this.state.pendingBurst[i];
        item.delay -= dt;
        if (item.delay <= 0) {
          item.spawn();
          this.state.pendingBurst.splice(i, 1);
        }
      }
      if (this.state.pendingBurst.length === 0 && this.state.turnPhase === 'firing_burst') {
        this.state.turnPhase = 'projectiles_active';
      }
    }

    // Update flying mines & check arming
    this.updateMines(dt);

    // Update projectiles
    if (this.state.projectiles.length > 0) {
      this.updateProjectiles(dt);
    }

    // Phase state machine
    if (this.state.turnPhase === 'ai_thinking') {
      this.stepAiThinking(dt);
    } else if (this.state.turnPhase === 'projectiles_active') {
      const movingMines = this.state.mines.some((m) => !m.armed);
      if (
        this.state.projectiles.length === 0 &&
        this.state.pendingBurst.length === 0 &&
        !movingMines
      ) {
        this.state.turnPhase = 'resolving';
        this.state.phaseTimer = 0.45;
      }
    } else if (this.state.turnPhase === 'resolving') {
      this.state.phaseTimer -= dt;
      if (this.state.phaseTimer <= 0 && !this.anyTankFalling()) {
        this.finishCurrentTurn();
      }
    }

    this.updateCamera(baseDt);
  }

  private updateVisualTimers(dt: number): void {
    for (const t of this.state.tanks) {
      t.displayHp += (t.hp - t.displayHp) * Math.min(1, dt * 7);
      if (Math.abs(t.displayHp - t.hp) < 0.25) t.displayHp = t.hp;
      t.recoil = Math.max(0, t.recoil - dt * 4.5);
      t.hitFlash = Math.max(0, t.hitFlash - dt * 4);
    }

    for (let i = this.state.lasers.length - 1; i >= 0; i--) {
      this.state.lasers[i].life -= dt;
      if (this.state.lasers[i].life <= 0) this.state.lasers.splice(i, 1);
    }
    for (let i = this.state.explosions.length - 1; i >= 0; i--) {
      this.state.explosions[i].life -= dt;
      if (this.state.explosions[i].life <= 0) this.state.explosions.splice(i, 1);
    }
    for (let i = this.state.parachutes.length - 1; i >= 0; i--) {
      const p = this.state.parachutes[i];
      p.life -= dt;
      p.y += p.vy * dt;
      p.swayPhase += dt * 4;
      if (p.life <= 0) this.state.parachutes.splice(i, 1);
    }
    for (let i = this.state.popups.length - 1; i >= 0; i--) {
      const pop = this.state.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      if (pop.life <= 0) this.state.popups.splice(i, 1);
    }
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const pt = this.state.particles[i];
      pt.life -= dt;
      pt.vy += this.state.gravity * pt.gravityScale * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.state.particles.splice(i, 1);
    }
    if (this.state.camera.shakeTimer > 0) {
      this.state.camera.shakeTimer = Math.max(0, this.state.camera.shakeTimer - dt);
    }
  }

  private anyTankFalling(): boolean {
    return this.state.tanks.some(
      (t) => t.alive && (Math.abs(t.vy) > 15 || t.y < this.terrain.sampleHeight(t.x) - 4)
    );
  }

  private updateTankPhysics(dt: number): void {
    for (const t of this.state.tanks) {
      if (!t.alive) continue;

      // Horizontal velocity from knockback or ice sliding
      if (Math.abs(t.vx) > 2) {
        const nextX = Math.max(24, Math.min(this.state.worldWidth - 24, t.x + t.vx * dt));
        t.x = nextX;
        const friction = this.state.biome.iceSlideFactor > 0 ? 1.8 : 5.5;
        t.vx *= Math.max(0, 1 - friction * dt);
      } else {
        t.vx = 0;
      }

      const newGroundY = this.terrain.sampleHeight(t.x);
      if (t.y < newGroundY - 1 || t.vy < 0) {
        t.vy += this.state.gravity * dt;
        t.y += t.vy * dt;
        if (t.y >= newGroundY) {
          t.y = newGroundY;
          t.vy = 0;
        }
      } else {
        t.y = newGroundY;
        t.vy = 0;
        // Ice slopes add gentle downhill slide when steep
        if (this.state.biome.iceSlideFactor > 0) {
          const slope = this.terrain.sampleSlopeAngle(t.x);
          if (Math.abs(slope) > 0.42) {
            t.vx += Math.sin(slope) * 90 * this.state.biome.iceSlideFactor * dt;
          }
        }
      }

      t.angle = this.terrain.sampleSlopeAngle(t.x);

      // Check lava or bottom pit instant KO!
      if (this.state.lavaY !== null && t.y >= this.state.lavaY) {
        this.eliminateTank(t, 'lava', t.lastAttackerId);
        continue;
      }
      if (t.y >= this.terrain.pitKillY) {
        this.eliminateTank(t, 'pit', t.lastAttackerId);
        continue;
      }

      // Check mine or crate collisions if moved by knockback
      if (Math.abs(t.vx) > 10) {
        this.checkCratePickupsForTank(t);
        this.checkMineTriggersForTank(t);
      }
    }
  }

  private updateCrates(dt: number): void {
    for (const c of this.state.crates) {
      c.bobPhase += dt * 3;
      const gy = this.terrain.sampleHeight(c.x);
      if (!c.landed) {
        c.y += c.vy * dt;
        if (c.y >= gy - 10) {
          c.y = gy - 10;
          c.landed = true;
        }
      } else {
        c.y = gy - 10;
      }
      for (const t of this.state.tanks) {
        if (!t.alive) continue;
        if (Math.hypot(t.x - c.x, t.y - 12 - c.y) <= 32) {
          this.collectCrate(t, c);
          break;
        }
      }
    }
  }

  private checkCratePickupsForTank(tank: TankEntity): void {
    for (const c of [...this.state.crates]) {
      if (Math.hypot(tank.x - c.x, tank.y - 12 - c.y) <= 34) {
        this.collectCrate(tank, c);
      }
    }
  }

  private collectCrate(tank: TankEntity, crate: SupplyCrate): void {
    this.state.crates = this.state.crates.filter((c) => c.id !== crate.id);
    this.emit({ type: 'crate_pickup', kind: crate.kind });

    if (crate.kind === 'heal') {
      const heal = Math.round(tank.maxHp * 0.3);
      tank.hp = Math.min(tank.maxHp, tank.hp + heal);
      this.spawnPopup(tank.x, tank.y - 48, `❤️ +${heal} HP`, '#5CFF8D', 1.15);
    } else if (crate.kind === 'charge') {
      tank.cooldowns = {};
      this.spawnPopup(tank.x, tank.y - 48, '⚡ SPECIAL READY!', '#6CF2FF', 1.15);
    } else {
      if (tank.controller === 'player1') {
        const pts = Math.round(35 * (this.state.expeditionBuffs?.bonusPointsMult ?? 1));
        this.state.cratePoints += pts;
        this.spawnPopup(tank.x, tank.y - 48, `🪙 +${pts} PTS`, '#FFD54F', 1.2);
      } else {
        // AI gains mini heal from points crate
        tank.hp = Math.min(tank.maxHp, tank.hp + 15);
        this.spawnPopup(tank.x, tank.y - 48, '📦 BONUS!', '#FFD54F', 1.0);
      }
    }
  }

  private updateMines(dt: number): void {
    for (let i = this.state.mines.length - 1; i >= 0; i--) {
      const m = this.state.mines[i];
      if (!m.armed) {
        m.vy += this.state.gravity * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < 10 || m.x > this.state.worldWidth - 10 || m.y > this.state.worldHeight) {
          this.state.mines.splice(i, 1);
          continue;
        }
        const gy = this.terrain.sampleHeight(m.x);
        if (m.y >= gy - 6) {
          m.y = gy - 6;
          m.vx = 0;
          m.vy = 0;
          m.armed = true;
        }
      } else {
        m.y = this.terrain.sampleHeight(m.x) - 6;
      }

      // Trigger if any enemy tank is near an armed mine (or direct drop onto rival!)
      for (const t of this.state.tanks) {
        if (!t.alive) continue;
        if (m.armed && Math.hypot(t.x - m.x, t.y - 12 - m.y) <= 38) {
          this.state.mines.splice(i, 1);
          this.detonateAt(
            m.x,
            m.y,
            m.ownerId,
            m.damage,
            m.blastRadius,
            m.craterRadius,
            170,
            'normal',
            '#D57CFF'
          );
          break;
        }
      }
    }
  }

  private checkMineTriggersForTank(tank: TankEntity): void {
    for (let i = this.state.mines.length - 1; i >= 0; i--) {
      const m = this.state.mines[i];
      if (!m.armed) continue;
      if (Math.hypot(tank.x - m.x, tank.y - 12 - m.y) <= 38) {
        this.state.mines.splice(i, 1);
        this.detonateAt(
          m.x,
          m.y,
          m.ownerId,
          m.damage,
          m.blastRadius,
          m.craterRadius,
          170,
          'normal',
          '#D57CFF'
        );
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const substeps = 2;
    const sdt = dt / substeps;

    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const p = this.state.projectiles[i];
      if (!p) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.state.projectiles.splice(i, 1);
        continue;
      }

      let removed = false;
      for (let s = 0; s < substeps; s++) {
        // Automatic apex fallback for Cluster Bomb (kids never waste it if they forget to tap!)
        if (p.kind === 'cluster' && !p.hasSplit && p.vy > 48 && p.age > 0.32) {
          this.splitClusterProjectile(p);
          removed = true;
          break;
        }

        // Ground Roller physics once touching terrain
        if (p.kind === 'roller' && p.rollerTimeLeft > 0 && p.y >= this.terrain.sampleHeight(p.x) - 10) {
          const slope = this.terrain.sampleSlopeAngle(p.x);
          const dir = p.vx >= 0 ? 1 : -1;
          // Accelerate downhill, maintain steady roll speed
          p.vx += Math.sin(slope) * 420 * sdt;
          if (Math.abs(p.vx) < 155) p.vx = dir * 155;
          p.vx = Math.max(-420, Math.min(420, p.vx));
          p.x += p.vx * sdt;
          p.y = this.terrain.sampleHeight(p.x) - 7;
          p.vy = 0;
          p.rollerTimeLeft -= sdt;

          if (p.x < 12 || p.x > this.state.worldWidth - 12 || p.rollerTimeLeft <= 0) {
            this.explodeProjectile(p);
            removed = true;
            break;
          }
        } else {
          // Standard ballistic flight with wind & gravity
          const windAccel = p.windImmune ? 0 : this.state.wind * WIND_ACCEL_SCALE;
          p.vx += windAccel * sdt;
          p.vy += this.state.gravity * sdt;
          p.x += p.vx * sdt;
          p.y += p.vy * sdt;
        }

        if (p.x < -80 || p.x > this.state.worldWidth + 80 || p.y > this.state.worldHeight + 60) {
          this.state.projectiles = this.state.projectiles.filter((item) => item.id !== p.id);
          removed = true;
          break;
        }

        // Check Supply Crate hit (shooting a crate collects it for shooter!)
        const hitCrate = this.state.crates.find((c) => Math.hypot(p.x - c.x, p.y - c.y) <= 22);
        if (hitCrate) {
          const shooter = this.state.tanks.find((t) => t.id === p.ownerId);
          if (shooter && shooter.alive) {
            this.collectCrate(shooter, hitCrate);
          }
        }

        // Check direct tank collision (small grace age so shell clears own barrel)
        const hitTank = this.state.tanks.find((t) => {
          if (!t.alive) return false;
          if (t.id === p.ownerId && p.age < 0.14) return false;
          const dx = (p.x - t.x) / TANK_HITBOX_RX;
          const dy = (p.y - (t.y - 13)) / TANK_HITBOX_RY;
          return dx * dx + dy * dy <= 1.0;
        });

        if (hitTank) {
          this.explodeProjectile(p);
          removed = true;
          break;
        }

        // Check terrain impact
        if (p.kind !== 'roller' && this.terrain.isSolid(p.x, p.y)) {
          if (p.bouncesLeft > 0) {
            // Bounce off terrain surface normal!
            const slope = this.terrain.sampleSlopeAngle(p.x);
            const nx = Math.sin(slope);
            const ny = -Math.cos(slope);
            const dot = p.vx * nx + p.vy * ny;
            p.vx = (p.vx - 2 * dot * nx) * 0.72;
            p.vy = (p.vy - 2 * dot * ny) * 0.68;
            p.y = this.terrain.sampleHeight(p.x) - 8;
            p.bouncesLeft--;
            if (p.weaponId === 'super_bouncer') {
              p.damage *= 1.14;
              p.blastRadius *= 1.1;
              p.radius = Math.min(13, p.radius + 1.2);
            }
            this.emit({ type: 'bounce' });
          } else {
            this.explodeProjectile(p);
            removed = true;
            break;
          }
        }
      }

      if (!removed) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 18) p.trail.shift();
      }
    }
  }

  private explodeProjectile(p: ProjectileEntity): void {
    this.state.projectiles = this.state.projectiles.filter((item) => item.id !== p.id);

    // Marker rain (Icicle Rain / Sky Strike) summons falling ordnance from the sky!
    if (p.kind === 'marker_rain' && !p.isChild) {
      const owner = this.state.tanks.find((t) => t.id === p.ownerId) ?? this.getActiveTank();
      const weapon = getWeaponDef(p.weaponId);
      const isIcicle = p.weaponId === 'icicle_rain';
      const count = isIcicle ? 5 : 6;
      const spread = isIcicle ? 150 : 190;

      this.spawnPopup(p.x, p.y - 36, isIcicle ? '🌨️ ICICLE RAIN!' : '🌠 SKY STRIKE!', p.color, 1.15);
      this.state.explosions.push({
        x: p.x,
        y: p.y,
        radius: 28,
        color: p.color,
        ringColor: '#FFFFFF',
        life: 0.3,
        maxLife: 0.3,
        kind: isIcicle ? 'frost' : 'normal',
      });

      for (let i = 0; i < count; i++) {
        const offsetX = -spread * 0.5 + (spread * i) / (count - 1) + (this.rng() - 0.5) * 18;
        const dropX = Math.max(40, Math.min(this.state.worldWidth - 40, p.x + offsetX));
        this.state.pendingBurst.push({
          delay: 0.12 + i * 0.12,
          spawn: () => {
            this.emit({ type: 'fire', style: isIcicle ? 'frost' : 'rocket' });
            const child: ProjectileEntity = {
              id: this.uid('rain'),
              ownerId: owner.id,
              weaponId: weapon.id,
              kind: isIcicle ? 'frost' : 'ballistic',
              x: dropX,
              y: -30,
              vx: (this.rng() - 0.5) * 24,
              vy: 420 + this.rng() * 90,
              radius: 6.5,
              damage: p.damage,
              blastRadius: p.blastRadius,
              craterRadius: p.craterRadius,
              knockback: p.knockback,
              windImmune: true,
              canTapMidAir: false,
              hasSplit: true,
              bouncesLeft: 0,
              rollerTimeLeft: 0,
              age: 0,
              maxAge: 4,
              color: p.color,
              trailColor: p.trailColor,
              trail: [{ x: dropX, y: -30 }],
              isChild: true,
            };
            this.state.projectiles.push(child);
          },
        });
      }
      return;
    }

    // Lava Napalm creates a burning fire zone for 2 turns
    if (p.kind === 'napalm') {
      this.state.napalmZones.push({
        id: this.uid('napalm'),
        ownerId: p.ownerId,
        x: p.x,
        y: this.terrain.sampleHeight(p.x),
        radius: Math.max(46, p.blastRadius * 0.9),
        turnsRemaining: 2,
        damage: Math.round(p.damage * 0.55),
      });
    }

    const fxKind: ExplosionFx['kind'] =
      p.kind === 'frost'
        ? 'frost'
        : p.kind === 'shock'
          ? 'shock'
          : p.kind === 'mega'
            ? 'mega'
            : p.kind === 'napalm'
              ? 'lava'
              : 'normal';

    this.detonateAt(
      p.x,
      p.y,
      p.ownerId,
      p.damage,
      p.blastRadius,
      p.craterRadius,
      p.knockback,
      fxKind,
      p.color
    );
  }

  private detonateAt(
    cx: number,
    cy: number,
    ownerId: string,
    damage: number,
    blastRadius: number,
    craterRadius: number,
    knockback: number,
    kind: ExplosionFx['kind'],
    color: string
  ): void {
    // Carve destructible terrain crater
    this.terrain.carveCrater(cx, cy, craterRadius, this.state.biome.craterScale);

    const scale = Math.max(0.7, blastRadius / 46);
    this.emit({ type: 'explosion', scale, kind });
    if (kind === 'frost') this.emit({ type: 'frost' });

    this.state.explosions.push({
      x: cx,
      y: cy,
      radius: blastRadius,
      color,
      ringColor: kind === 'frost' ? '#D6F8FF' : kind === 'mega' ? '#FFE66D' : '#FFFFFF',
      life: kind === 'mega' ? 0.62 : 0.42,
      maxLife: kind === 'mega' ? 0.62 : 0.42,
      kind,
    });

    // Screen micro-shake scaled by explosion size
    this.state.camera.shakeTimer = Math.max(this.state.camera.shakeTimer, kind === 'mega' ? 0.42 : 0.22);
    this.state.camera.shakeMag = Math.max(this.state.camera.shakeMag, Math.min(18, blastRadius * 0.16));

    // Cartoon burst particles
    const partCount = kind === 'mega' ? 28 : 14;
    for (let i = 0; i < partCount; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 75 + this.rng() * (blastRadius * 4.2);
      this.state.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3.5 + this.rng() * (kind === 'mega' ? 7 : 4.5),
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? color : '#FFCE45',
        life: 0.45 + this.rng() * 0.35,
        maxLife: 0.8,
        gravityScale: 0.55,
      });
    }

    const shooter = this.state.tanks.find((t) => t.id === ownerId);
    const isPlayer1Shot = shooter?.controller === 'player1';

    // Apply blast damage, knockback, frost & scoring to tanks inside radius
    for (const target of this.state.tanks) {
      if (!target.alive) continue;
      const dist = Math.hypot(target.x - cx, target.y - 14 - cy);
      const effectiveRadius = blastRadius + 18;
      if (dist > effectiveRadius) continue;

      const isDirect = dist <= DIRECT_HIT_DIST;
      const falloff = isDirect ? 1.0 : Math.max(0.28, 1 - (dist / effectiveRadius) * 0.72);
      let finalDmg = damage * falloff;

      // Self-damage = 50% (locked design decision!)
      if (target.id === ownerId) {
        finalDmg *= SELF_DAMAGE_MULT;
      }
      // Guard shield from Skip Turn (-25% damage)
      if (target.shieldActive) {
        finalDmg *= SKIP_SHIELD_MULT;
      }
      // Brittle bonus on frozen tanks
      if (target.frozenTurns > 0 && kind !== 'frost') {
        finalDmg *= BRITTLE_FROST_MULT;
      }

      const dmgInt = Math.max(2, Math.round(finalDmg));
      target.hp = Math.max(0, target.hp - dmgInt);
      target.hitFlash = 1;
      if (target.id !== ownerId) {
        target.lastAttackerId = ownerId;
      }

      if (kind === 'frost' && target.id !== ownerId) {
        target.frozenTurns = 1;
        this.spawnPopup(target.x, target.y - 62, '❄️ FROZEN!', '#7CE8FF', 1.05);
      }

      // Knockback impulse
      if (knockback > 0) {
        const pushDir = target.x >= cx ? 1 : -1;
        const pushStrength = knockback * falloff * (this.state.biome.iceSlideFactor > 0 ? 1.3 : 1);
        target.vx += pushDir * pushStrength * 0.85;
        target.vy = Math.min(target.vy, -pushStrength * 0.65);
      }

      this.spawnPopup(
        target.x,
        target.y - 36,
        isDirect ? `-${dmgInt}!` : `-${dmgInt}`,
        target.id === ownerId ? '#FFB085' : isDirect ? '#FF4F5E' : '#FFE066',
        isDirect ? 1.25 : 1.0
      );

      // Award Player 1 live Hit & KO points!
      if (isPlayer1Shot && target.id !== ownerId) {
        const isFirstTimeThisTurn = !this.state.turnHitEnemyIds.includes(target.id);
        if (isFirstTimeThisTurn) {
          this.state.turnHitEnemyIds.push(target.id);
        }

        const nextStreak = this.state.playerStreak + 1;
        const streakMult = this.getStreakMultiplier(nextStreak);
        const expMult = this.state.expeditionBuffs?.bonusPointsMult ?? 1;
        const baseHitPts = isDirect ? 18 : 10;
        const earnedHitPts = Math.round(baseHitPts * streakMult * expMult);

        this.state.hitPoints += earnedHitPts;
        if (isDirect) this.state.directHits++;

        this.emit({ type: 'hit', isDirect, streak: nextStreak });
        this.spawnPopup(
          target.x + 18,
          target.y - 54,
          streakMult > 1 ? `+${earnedHitPts} ×${streakMult.toFixed(1)}` : `+${earnedHitPts}`,
          '#FFD54F',
          0.95
        );
      }

      if (target.hp <= 0) {
        this.eliminateTank(target, 'damage', ownerId);
      }
    }
  }

  private eliminateTank(
    tank: TankEntity,
    cause: 'damage' | 'pit' | 'lava',
    attackerId: string | null
  ): void {
    if (!tank.alive) return;
    tank.alive = false;
    tank.hp = 0;
    tank.koCause = cause;

    // Comic kids-friendly confetti + mini parachute eject!
    this.state.parachutes.push({
      x: tank.x,
      y: Math.min(tank.y - 16, this.state.worldHeight - 40),
      vy: -54,
      swayPhase: this.rng() * Math.PI * 2,
      color: '#FF6B9D',
      life: 2.3,
      maxLife: 2.3,
    });
    for (let i = 0; i < 20; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 80 + this.rng() * 210;
      const confettiPalette = ['#FF5E7E', '#FFD54F', '#5CEEFF', '#6BF178', '#B37FEB'];
      this.state.particles.push({
        x: tank.x,
        y: Math.min(tank.y - 12, this.state.worldHeight - 25),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 120,
        size: 5 + this.rng() * 4,
        color: confettiPalette[i % confettiPalette.length],
        life: 0.8 + this.rng() * 0.5,
        maxLife: 1.3,
        gravityScale: 0.35,
      });
    }

    const isRingOut = cause === 'pit' || cause === 'lava';
    this.spawnPopup(
      tank.x,
      Math.min(tank.y - 52, this.state.worldHeight - 60),
      cause === 'lava' ? '🌋 LAVA KO!' : cause === 'pit' ? '⬇️ RING OUT!' : '💥 KO!',
      '#FF7875',
      1.35
    );
    this.emit({ type: 'ko', isPlayer: tank.controller === 'player1' });

    if (tank.controller !== 'player1') {
      this.state.enemiesEliminated++;
      const attacker = this.state.tanks.find((t) => t.id === attackerId);
      if (attacker?.controller === 'player1') {
        const expMult = this.state.expeditionBuffs?.bonusPointsMult ?? 1;
        const koPts = Math.round((isRingOut ? 45 : 30) * expMult);
        this.state.koPoints += koPts;
        this.spawnPopup(tank.x, Math.min(tank.y - 78, this.state.worldHeight - 86), `🏆 +${koPts}`, '#FFD54F', 1.15);
      }
    }
  }

  private getStreakMultiplier(streak: number): number {
    if (streak <= 1) return 1.0;
    if (streak === 2) return 1.5;
    if (streak === 3) return 2.0;
    if (streak === 4) return 2.5;
    return 3.0;
  }

  private spawnPopup(x: number, y: number, text: string, color: string, scale = 1): void {
    this.state.popups.push({
      x,
      y,
      vy: -42,
      text,
      color,
      scale,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  private stepAiThinking(dt: number): void {
    const active = this.getActiveTank();
    if (!active.alive || active.controller !== 'ai') {
      this.state.turnPhase = 'resolving';
      this.state.phaseTimer = 0.1;
      return;
    }
    // Practice dummy in interactive tutorial never attacks back — passes right back to player!
    if (this.state.mode === 'tutorial') {
      this.finishCurrentTurn();
      return;
    }

    if (!this.state.aiPlan) {
      const plan = planAiTurn(this.state, this.terrain, active, this.aiAccuracy, this.rng);
      if (!plan) {
        this.finishCurrentTurn();
        return;
      }
      this.state.aiPlan = { ...plan, decided: true };
      active.selectedWeaponId = plan.weaponId;
      this.state.phaseTimer = 0.45;
    }

    const plan = this.state.aiPlan;
    if (plan.moveTime > 0 && plan.moveDir !== 0 && active.frozenTurns <= 0) {
      const stepTime = Math.min(dt, plan.moveTime);
      this.moveActiveTank(plan.moveDir, stepTime);
      plan.moveTime -= stepTime;
      return;
    }

    // Smoothly rotate turret toward planned angle
    const diff = plan.aimAngleRad - active.aimAngleRad;
    active.aimAngleRad += diff * Math.min(1, dt * 10);
    active.aimPower += (plan.aimPower - active.aimPower) * Math.min(1, dt * 10);
    active.facing = Math.cos(active.aimAngleRad) >= 0 ? 1 : -1;

    this.state.phaseTimer -= dt;
    if (this.state.phaseTimer <= 0) {
      active.aimAngleRad = plan.aimAngleRad;
      active.aimPower = plan.aimPower;
      this.state.aiPlan = null;
      this.fireActiveTank();
    }
  }

  private finishCurrentTurn(): void {
    const prevTank = this.getActiveTank();

    // Resolve Player 1 hit streak & Multi-Hit bonus!
    if (prevTank.controller === 'player1' && !prevTank.skippedLastTurn) {
      const hitCount = this.state.turnHitEnemyIds.length;
      if (hitCount > 0) {
        this.state.shotsHit++;
        this.state.playerStreak++;
        this.state.maxStreak = Math.max(this.state.maxStreak, this.state.playerStreak);
        if (hitCount >= 2) {
          const expMult = this.state.expeditionBuffs?.bonusPointsMult ?? 1;
          const multiPts = Math.round(15 * (hitCount - 1) * expMult);
          this.state.multiHitBonus += multiPts;
          this.spawnPopup(
            prevTank.x,
            prevTank.y - 64,
            `🔥 MULTI-HIT ×${hitCount}! +${multiPts}`,
            '#FF9F43',
            1.25
          );
        }
      } else {
        this.state.playerStreak = 0;
      }
    }

    // Decrement cooldowns & frost on tank that just finished
    for (const w of Object.keys(prevTank.cooldowns) as WeaponId[]) {
      const cd = prevTank.cooldowns[w] ?? 0;
      if (cd > 0) prevTank.cooldowns[w] = cd - 1;
    }
    if (prevTank.frozenTurns > 0) {
      prevTank.frozenTurns--;
    }

    // Check Win / Loss conditions
    if (this.checkEndOfMatch()) return;

    // Advance to next living tank
    const total = this.state.tanks.length;
    let nextIdx = this.state.activeTankIndex;
    let wrappedRound = false;
    for (let step = 1; step <= total; step++) {
      const candidate = (this.state.activeTankIndex + step) % total;
      if (candidate <= this.state.activeTankIndex) wrappedRound = true;
      if (this.state.tanks[candidate].alive) {
        nextIdx = candidate;
        break;
      }
    }

    this.state.activeTankIndex = nextIdx;
    const nextTank = this.state.tanks[nextIdx];
    nextTank.fuel = nextTank.maxFuel;
    nextTank.shieldActive = false;

    // Apply start-of-round hazards, wind shifts & supply crate drops when round wraps!
    if (wrappedRound) {
      this.state.roundNumber++;
      this.processRoundTick();
      if (this.checkEndOfMatch()) return;
      // Ensure active tank didn't just die to napalm
      if (!nextTank.alive) {
        this.finishCurrentTurn();
        return;
      }
    }

    // Ensure selected weapon is not on cooldown
    if ((nextTank.cooldowns[nextTank.selectedWeaponId] ?? 0) > 0) {
      nextTank.selectedWeaponId = 'shell';
    }

    this.state.turnPhase = nextTank.controller === 'ai' ? 'ai_thinking' : 'player_aim';
    this.state.aiPlan = null;
    this.state.camera.manualPanActive = false;
    this.emit({
      type: 'turn_changed',
      activeTankId: nextTank.id,
      controller: nextTank.controller,
    });
  }

  private processRoundTick(): void {
    // 1. Napalm damage over time
    for (let i = this.state.napalmZones.length - 1; i >= 0; i--) {
      const z = this.state.napalmZones[i];
      for (const t of this.state.tanks) {
        if (!t.alive) continue;
        if (Math.abs(t.x - z.x) <= z.radius && Math.abs(t.y - z.y) <= 46) {
          const dmg = Math.max(4, Math.round(z.damage * (t.id === z.ownerId ? SELF_DAMAGE_MULT : 1)));
          t.hp = Math.max(0, t.hp - dmg);
          t.hitFlash = 0.8;
          this.spawnPopup(t.x, t.y - 38, `🔥 -${dmg}`, '#FF8A2B', 1.0);
          if (t.hp <= 0) {
            this.eliminateTank(t, 'damage', z.ownerId);
          }
        }
      }
      z.turnsRemaining--;
      if (z.turnsRemaining <= 0) {
        this.state.napalmZones.splice(i, 1);
      }
    }

    // 2. Age mines
    for (let i = this.state.mines.length - 1; i >= 0; i--) {
      this.state.mines[i].ttlTurns--;
      if (this.state.mines[i].ttlTurns <= 0) {
        this.state.mines.splice(i, 1);
      }
    }

    // 3. Wind shifts every 2 rounds in windy chapters
    this.state.windChangeCounter++;
    if (this.state.biome.windMax > 0 && this.state.windChangeCounter >= 2) {
      this.state.windChangeCounter = 0;
      this.state.wind = this.rollWind(this.state.biome.windMax);
    }

    // 4. Drop parachute Supply Crate every 2 rounds (max 2 on map)
    this.turnCountSinceCrate++;
    if (this.turnCountSinceCrate >= 2 && this.state.crates.length < 2) {
      this.turnCountSinceCrate = 0;
      const kinds: Array<SupplyCrate['kind']> = ['heal', 'points', 'charge'];
      const kind = kinds[Math.floor(this.rng() * kinds.length)];
      const cx = 140 + this.rng() * (this.state.worldWidth - 280);
      this.state.crates.push({
        id: this.uid('crate'),
        kind,
        x: cx,
        y: -24,
        vy: 95,
        landed: false,
        bobPhase: 0,
      });
    }
  }

  private checkEndOfMatch(): boolean {
    if (this.state.turnPhase === 'victory' || this.state.turnPhase === 'defeat') return true;

    const p1 = this.state.tanks[0];
    const aliveTanks = this.state.tanks.filter((t) => t.alive);

    if (this.state.mode === 'passplay') {
      if (aliveTanks.length <= 1) {
        const winner = aliveTanks[0];
        this.state.winnerController = winner?.controller ?? 'player1';
        this.state.turnPhase = 'victory';
        this.state.scoreBreakdown = this.computeScoreBreakdown(true);
        this.emit({ type: 'victory' });
        return true;
      }
      return false;
    }

    // Player 1 defeated -> Defeat (still keeps ALL hit/multi/ko/crate points!)
    if (!p1.alive) {
      this.state.winnerController = 'ai';
      this.state.turnPhase = 'defeat';
      this.state.scoreBreakdown = this.computeScoreBreakdown(false);
      this.emit({ type: 'defeat' });
      return true;
    }

    // All enemies defeated -> Victory (or Expedition Wave Draft!)
    const aliveEnemies = this.state.tanks.filter((t) => t.alive && t.controller !== 'player1');
    if (aliveEnemies.length === 0) {
      this.state.winnerController = 'player1';
      this.state.scoreBreakdown = this.computeScoreBreakdown(true);

      if (this.state.mode === 'expedition') {
        this.state.draftCards = this.rollExpeditionDraftCards();
        this.state.turnPhase = 'expedition_draft';
        this.emit({ type: 'victory' });
        return true;
      }

      this.state.turnPhase = 'victory';
      this.emit({ type: 'victory' });
      return true;
    }

    return false;
  }

  private rollExpeditionDraftCards(): ExpeditionCardDef[] {
    const pool = [...EXPEDITION_CARDS];
    const picked: ExpeditionCardDef[] = [];
    while (picked.length < 3 && pool.length > 0) {
      const idx = Math.floor(this.rng() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  /** Builds the next wave's BattleStartConfig for Expedition Long-Run after picking a Power-Up Card */
  buildNextExpeditionWaveConfig(pickedCard: ExpeditionCardKind): BattleStartConfig {
    const p1 = this.getPlayerTank();
    const curBuffs: ExpeditionRunBuffs = this.state.expeditionBuffs ?? {
      wave: 1,
      carriedHpRatio: 1,
      bonusDamageMult: 1,
      bonusMaxHp: 0,
      bonusPointsMult: 1,
      bonusFuel: 0,
      accumulatedPoints: 0,
      accumulatedKos: 0,
    };

    const wavePts = this.state.scoreBreakdown?.totalPoints ?? 0;
    let nextHpRatio = p1.hp / Math.max(1, p1.maxHp);
    let bonusDamageMult = curBuffs.bonusDamageMult;
    let bonusMaxHp = curBuffs.bonusMaxHp;
    let bonusPointsMult = curBuffs.bonusPointsMult;
    let bonusFuel = curBuffs.bonusFuel;

    if (pickedCard === 'heal_40') {
      nextHpRatio = Math.min(1, nextHpRatio + 0.4);
    } else if (pickedCard === 'damage_15') {
      bonusDamageMult *= 1.15;
    } else if (pickedCard === 'points_30') {
      bonusPointsMult += 0.3;
    } else if (pickedCard === 'reset_cd') {
      nextHpRatio = Math.min(1, nextHpRatio + 0.15);
    } else if (pickedCard === 'max_hp_25') {
      bonusMaxHp += 25;
      nextHpRatio = Math.min(1, nextHpRatio + 0.2);
    } else if (pickedCard === 'fuel_boost') {
      bonusFuel += 35;
      nextHpRatio = Math.min(1, nextHpRatio + 0.2);
    }

    const nextWave = curBuffs.wave + 1;
    const biomeIdx = Math.floor((nextWave - 1) / 2) % CHAPTER_BIOMES.length;
    const biome = CHAPTER_BIOMES[biomeIdx];
    const enemyCount = Math.min(7, 2 + Math.floor(nextWave * 0.85)); // Wave 1: 2 -> Wave 7+: 7 enemies (8 tanks!)
    const enemyTier = Math.min(5, Math.floor((nextWave - 1) / 2));
    const aiAccuracy = Math.min(0.92, 0.42 + nextWave * 0.06);

    return {
      ...this.config,
      mode: 'expedition',
      biomeId: biome.id,
      alliance: enemyCount >= 3 ? 'ffa' : 'duel',
      stageId: null,
      stageName: `Expedition Wave ${nextWave}`,
      enemyCount,
      enemyTier,
      aiAccuracy,
      bossTankId: nextWave % 3 === 0 ? TANK_CHASSIS[Math.min(5, Math.floor(nextWave / 2))].id : undefined,
      seed: this.config.seed + nextWave * 97,
      expeditionBuffs: {
        wave: nextWave,
        carriedHpRatio: nextHpRatio,
        bonusDamageMult,
        bonusMaxHp,
        bonusPointsMult,
        bonusFuel,
        accumulatedPoints: curBuffs.accumulatedPoints + wavePts,
        accumulatedKos: curBuffs.accumulatedKos + this.state.enemiesEliminated,
      },
    };
  }

  private computeScoreBreakdown(won: boolean): ScoreBreakdown {
    const p1 = this.getPlayerTank();
    const hpRatio = p1.alive ? p1.hp / Math.max(1, p1.maxHp) : 0;
    const starsEarned = !won ? 0 : hpRatio >= 0.65 ? 3 : hpRatio >= 0.3 ? 2 : 1;

    const expMult = this.state.expeditionBuffs?.bonusPointsMult ?? 1;
    const chapterWinBonus = won
      ? Math.round(getChapterWinBonus(this.state.biome.chapterNumber) * expMult)
      : 0;
    const crowdWinBonus = won
      ? Math.round(this.state.initialEnemyCount * 18 * expMult)
      : 0;
    const starWinBonus = won
      ? Math.round((starsEarned === 3 ? 60 : starsEarned === 2 ? 30 : 10) * expMult)
      : 0;
    const accuracy = this.state.shotsFired > 0 ? this.state.shotsHit / this.state.shotsFired : 0;
    const sharpshooterBonus = won && this.state.shotsFired >= 2 && accuracy >= 0.7 ? 40 : 0;

    const baseActionPts =
      this.state.hitPoints +
      this.state.multiHitBonus +
      this.state.koPoints +
      this.state.cratePoints;

    const totalPoints =
      baseActionPts + chapterWinBonus + crowdWinBonus + starWinBonus + sharpshooterBonus;

    return {
      hitPoints: this.state.hitPoints,
      directHits: this.state.directHits,
      multiHitBonus: this.state.multiHitBonus,
      koPoints: this.state.koPoints,
      cratePoints: this.state.cratePoints,
      maxStreak: this.state.maxStreak,
      chapterWinBonus,
      crowdWinBonus,
      starWinBonus,
      sharpshooterBonus,
      totalPoints,
      starsEarned,
      shotsFired: this.state.shotsFired,
      shotsHit: this.state.shotsHit,
      enemiesEliminated: this.state.enemiesEliminated,
    };
  }

  private updateCamera(dt: number): void {
    const cam = this.state.camera;

    if (cam.overview) {
      cam.targetX = this.state.worldWidth * 0.5;
      cam.targetY = this.state.worldHeight * 0.5;
    } else if (cam.manualPanActive) {
      // Silky inertial pan glide when user flings the battlefield to scout enemies
      if (Math.abs(cam.panVelX) > 4 || Math.abs(cam.panVelY) > 4) {
        cam.targetX = Math.max(0, Math.min(this.state.worldWidth, cam.targetX + cam.panVelX * dt));
        cam.targetY = Math.max(60, Math.min(this.state.worldHeight, cam.targetY + cam.panVelY * dt));
        const decay = Math.exp(-6.5 * dt);
        cam.panVelX *= decay;
        cam.panVelY *= decay;
      } else {
        cam.panVelX = 0;
        cam.panVelY = 0;
      }
    } else {
      // Automatically track lead flying projectile -> impact explosion -> active tank centered!
      if (this.state.projectiles.length > 0) {
        const lead = this.state.projectiles[0];
        cam.targetX = lead.x + lead.vx * 0.14;
        cam.targetY = Math.min(this.state.worldHeight * 0.55, Math.max(150, lead.y));
      } else if (this.state.explosions.length > 0) {
        const ex = this.state.explosions[this.state.explosions.length - 1];
        cam.targetX = ex.x;
        cam.targetY = ex.y - 40;
      } else {
        const active = this.getActiveTank();
        cam.targetX = active.x;
        cam.targetY = active.y - 60;
      }
    }

    const lerpRate = Math.min(1, dt * 7.5);
    cam.x += (cam.targetX - cam.x) * lerpRate;
    cam.y += (cam.targetY - cam.y) * lerpRate;
    cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 10);
  }
}
