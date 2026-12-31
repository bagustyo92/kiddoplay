import { getShotStyleById } from './hangar';
import {
  getEnemyArchetype,
  getEnemyHpMultiplier,
  getStarPopStageConfig,
  getStarPopWorldTheme,
} from './levels';
import type {
  BossEntity,
  BossPatternKind,
  EnemyEntity,
  LaserBeamEntity,
  PickupEntity,
  PlayerBullet,
  PowerUpKind,
  ShipConfig,
  ShotStyleConfig,
  ShotStyleId,
  StarPopEngineEvent,
  StarPopGameState,
  StarPopSteerInput,
  WaveDefinition,
} from './types';

const ARENA_HEIGHT = 960;
const MIN_ARENA_WIDTH = 540;
const MAX_ARENA_WIDTH = 920;

const PLAYER_RADIUS = 28;
const PLAYER_CORE_HIT_RADIUS = 10;
const BASE_GRAZE_RADIUS = 38;
const BASE_PLAYER_MAX_SPEED = 940;
const PLAYER_MIN_Y = 335;
const PLAYER_MAX_Y = ARENA_HEIGHT - 84;
const BASE_MAX_HEARTS = 5;
const MAX_WEAPON_LEVEL = 5;
const FEVER_DURATION = 5.2;
const MAX_ENEMY_BULLETS = 52;

const CONFETTI_COLORS = [
  '#FFD93D',
  '#FF6B9D',
  '#6BCB77',
  '#4D96FF',
  '#C77DFF',
  '#FF9A44',
  '#64DFDF',
];

const WEAPON_TYPES: readonly ShotStyleId[] = [
  'starlight',
  'bubble',
  'rainbow',
  'heart',
  'lightning',
  'boomerang',
  'firework',
];
const UTILITY_POWERUPS: readonly PowerUpKind[] = ['wingmen', 'shield', 'nova', 'magnet'];

function shuffleArray<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export class StarPopEngine {
  public state: StarPopGameState;
  private nextId = 1;
  private pewSoundCounter = 0;
  private diveCoordinatorTimer = 2.4;
  private randomDropCooldown = 4.5 + Math.random() * 4.0;
  private carrierWaveIndices = new Set<number>();
  private pinataWaveIndex = 1;
  private weaponDropsSpawned = 0;
  private utilityDropsSpawned = 0;
  private minWeaponDropsTarget = 2;
  private readonly minUtilityDropsTarget = 1;
  private skyCapsuleTimer = 9 + Math.random() * 8;
  private skyCapsulesSpawned = 0;
  private readonly maxSkyCapsules = 2;

  constructor(
    stageId: number,
    ship: ShipConfig,
    shotStyle: ShotStyleConfig,
    viewportAspect = 0.72,
    toddlerMode = false
  ) {
    const stage = getStarPopStageConfig(stageId);
    const world = getStarPopWorldTheme(stage.worldId);
    const arenaWidth = clamp(
      Math.round(ARENA_HEIGHT * viewportAspect),
      MIN_ARENA_WIDTH,
      MAX_ARENA_WIDTH
    );

    const maxHearts = ship.perk === 'extra-heart' ? BASE_MAX_HEARTS + 1 : BASE_MAX_HEARTS;
    const startWeaponLv = ship.perk === 'start-lv2' || ship.perk === 'phoenix-wing' ? 2 : 1;
    const startShield = ship.perk === 'shield-plus' ? 4.0 : 0;

    this.state = {
      stage,
      world,
      ship,
      shotStyle,
      arenaWidth,
      arenaHeight: ARENA_HEIGHT,
      elapsed: 0,
      scrollOffset: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      toddlerMode,
      hearts: maxHearts,
      maxHearts,
      player: {
        x: arenaWidth * 0.5,
        y: ARENA_HEIGHT - 145,
        vx: 0,
        vy: 0,
        tilt: 0,
        radius: PLAYER_RADIUS,
        coreHitRadius: PLAYER_CORE_HIT_RADIUS,
        weaponType: shotStyle.id,
        weaponLevel: startWeaponLv,
        fireCooldown: 0.2,
        burstRemaining: 0,
        muzzleFlashTimer: 0,
        recoilOffset: 0,
        invulnTimer: 1.2,
        shieldTimer: startShield,
        wingmenTimer: 0,
        magnetTimer: 0,
        wingmenFireCooldown: 0.35,
        feverFireCooldown: 0.15,
        boingAnimTimer: 0,
        grazeGlowTimer: 0,
      },
      playerBullets: [],
      enemyBullets: [],
      laserBeams: [],
      enemies: [],
      boss: null,
      pickups: [],
      particles: [],
      lightningArcs: [],
      novaWaves: [],
      celebrationFriends: [],
      waveIndex: 0,
      totalWaves: stage.waves.length,
      waveDelayTimer: 0.15,
      waveElapsed: 0,
      stagePhase: 'waves',
      celebrationTimer: 0,
      score: 0,
      poppedCount: 0,
      grazeCount: 0,
      boingCount: 0,
      combo: 0,
      comboTimer: 0,
      feverCharge: 0,
      feverTimer: 0,
      starsEarned: 0,
      superPilotBonus: 0,
    };

    this.buildStageDropPlan(stage.waves.length);
  }

  private buildStageDropPlan(totalWaves: number): void {
    const waveSlots = shuffleArray(Array.from({ length: totalWaves }, (_, i) => i));
    const carrierCount =
      totalWaves >= 5 ? (Math.random() < 0.5 ? 2 : 3) : Math.min(2, totalWaves);
    this.carrierWaveIndices = new Set(waveSlots.slice(0, carrierCount));
    this.minWeaponDropsTarget = 2 + Math.floor(Math.random() * 2); // 2 or 3 weapon upgrades before boss
    this.pinataWaveIndex =
      totalWaves > 1 ? 1 + Math.floor(Math.random() * (totalWaves - 1)) : 0;
    this.weaponDropsSpawned = 0;
    this.utilityDropsSpawned = 0;
    this.skyCapsulesSpawned = 0;
    this.skyCapsuleTimer = 9 + Math.random() * 8;
    this.randomDropCooldown = 4.5 + Math.random() * 4.0;
  }

  private randomWeaponType(): ShotStyleId {
    return WEAPON_TYPES[Math.floor(Math.random() * WEAPON_TYPES.length)];
  }

  private randomUtilityKind(): PowerUpKind {
    return UTILITY_POWERUPS[Math.floor(Math.random() * UTILITY_POWERUPS.length)];
  }

  private pickAdaptivePowerUp(
    prefer?: 'weapon' | 'utility'
  ): { kind: PowerUpKind; weaponType?: ShotStyleId } {
    const s = this.state;
    if (prefer === 'weapon') {
      return { kind: 'weapon', weaponType: this.randomWeaponType() };
    }
    if (prefer === 'utility') {
      if (!s.toddlerMode && s.hearts < s.maxHearts && Math.random() < 0.4) {
        return { kind: 'heart' };
      }
      return { kind: this.randomUtilityKind() };
    }
    if (!s.toddlerMode && s.hearts < s.maxHearts) {
      const heartChance = s.hearts <= s.maxHearts - 2 ? 0.38 : 0.2;
      if (Math.random() < heartChance) {
        return { kind: 'heart' };
      }
    }
    const weaponWeight = s.player.weaponLevel < 4 ? 0.68 : 0.48;
    if (Math.random() < weaponWeight) {
      return { kind: 'weapon', weaponType: this.randomWeaponType() };
    }
    return { kind: this.randomUtilityKind() };
  }

  public setToddlerMode(enabled: boolean): void {
    this.state.toddlerMode = enabled;
    if (enabled && this.state.hearts < this.state.maxHearts) {
      this.state.hearts = this.state.maxHearts;
    }
  }

  public setViewportAspect(aspect: number): void {
    const nextWidth = clamp(
      Math.round(ARENA_HEIGHT * aspect),
      MIN_ARENA_WIDTH,
      MAX_ARENA_WIDTH
    );
    if (Math.abs(nextWidth - this.state.arenaWidth) < 2) return;
    const ratio = nextWidth / this.state.arenaWidth;
    this.state.arenaWidth = nextWidth;
    this.state.player.x = clamp(this.state.player.x * ratio, 42, nextWidth - 42);
    for (const e of this.state.enemies) {
      e.x = clamp(e.x * ratio, 34, nextWidth - 34);
      e.homeX = clamp(e.homeX * ratio, 42, nextWidth - 42);
      e.startX = e.startX * ratio;
      e.orbitCenterX = clamp(e.orbitCenterX * ratio, 90, nextWidth - 90);
    }
    if (this.state.boss) {
      this.state.boss.x = clamp(this.state.boss.x * ratio, 90, nextWidth - 90);
    }
    for (const lb of this.state.laserBeams) {
      lb.x = clamp(lb.x * ratio, 36, nextWidth - 36);
    }
    for (const p of this.state.pickups) {
      p.x = clamp(p.x * ratio, 28, nextWidth - 28);
    }
    for (const arc of this.state.lightningArcs) {
      arc.x1 = clamp(arc.x1 * ratio, 0, nextWidth);
      arc.x2 = clamp(arc.x2 * ratio, 0, nextWidth);
    }
  }

  public step(dt: number, input: StarPopSteerInput): StarPopEngineEvent[] {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const s = this.state;
    const events: StarPopEngineEvent[] = [];

    if (s.stagePhase === 'complete' || s.stagePhase === 'retry') {
      return events;
    }

    s.elapsed += safeDt;
    s.scrollOffset += safeDt * 82;
    this.randomDropCooldown = Math.max(0, this.randomDropCooldown - safeDt);
    if (s.shakeTimer > 0) {
      s.shakeTimer = Math.max(0, s.shakeTimer - safeDt);
    }

    if (s.comboTimer > 0) {
      s.comboTimer = Math.max(0, s.comboTimer - safeDt);
      if (s.comboTimer === 0) s.combo = 0;
    }

    if (s.feverTimer > 0) {
      s.feverTimer = Math.max(0, s.feverTimer - safeDt);
    }

    this.updatePlayer(safeDt, input, events);
    this.updatePlayerBullets(safeDt, events);
    this.updateEnemyBullets(safeDt);
    this.updateLaserBeams(safeDt, events);
    this.updatePickups(safeDt, events);
    this.updateParticles(safeDt);
    this.updateLightningArcs(safeDt);
    this.updateNovaWaves(safeDt);

    if (s.stagePhase === 'waves') {
      this.updateSkyCapsules(safeDt);
      this.updateWaveSpawning(safeDt, events);
      this.updateEnemies(safeDt, events);
      this.resolveCombatCollisions(events);
    } else if (s.stagePhase === 'boss') {
      this.updateEnemies(safeDt, events);
      this.updateBoss(safeDt, events);
      this.resolveCombatCollisions(events);
    } else if (s.stagePhase === 'celebrating') {
      this.updateCelebration(safeDt, events);
    }

    return events;
  }

  private triggerShake(duration: number, intensity: number): void {
    this.state.shakeTimer = Math.max(this.state.shakeTimer, duration);
    this.state.shakeIntensity = Math.max(this.state.shakeIntensity, intensity);
  }

  private updatePlayer(dt: number, input: StarPopSteerInput, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.wingmenTimer = Math.max(0, p.wingmenTimer - dt);
    p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    p.boingAnimTimer = Math.max(0, p.boingAnimTimer - dt);
    p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
    p.grazeGlowTimer = Math.max(0, p.grazeGlowTimer - dt);
    p.recoilOffset = Math.max(0, p.recoilOffset - dt * 36);

    const swiftMult = s.ship.perk === 'swift' ? 1.22 : 1.0;
    const maxSpeed = BASE_PLAYER_MAX_SPEED * swiftMult;
    const marginX = 40;
    let desiredVx = 0;
    let desiredVy = 0;

    if (input.dirX || input.dirY) {
      const dx = input.dirX ?? 0;
      const dy = input.dirY ?? 0;
      const len = Math.hypot(dx, dy) || 1;
      desiredVx = (dx / len) * 560 * swiftMult;
      desiredVy = (dy / len) * 560 * swiftMult;
    } else if (input.active) {
      const clampedTargetX = clamp(input.targetX, marginX, s.arenaWidth - marginX);
      const clampedTargetY = clamp(input.targetY, PLAYER_MIN_Y, PLAYER_MAX_Y);
      const dx = clampedTargetX - p.x;
      const dy = clampedTargetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const speed = Math.min(maxSpeed, dist * 16.5 * swiftMult);
        desiredVx = (dx / dist) * speed;
        desiredVy = (dy / dist) * speed;
      }
    }

    const blend = Math.min(1, dt * (s.ship.perk === 'swift' ? 22 : 18));
    p.vx += (desiredVx - p.vx) * blend;
    p.vy += (desiredVy - p.vy) * blend;

    p.x = clamp(p.x + p.vx * dt, marginX, s.arenaWidth - marginX);
    p.y = clamp(p.y + p.vy * dt, PLAYER_MIN_Y, PLAYER_MAX_Y);

    const targetTilt = clamp(p.vx / 460, -1, 1);
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 12);

    if (s.stagePhase === 'waves' || s.stagePhase === 'boss') {
      p.fireCooldown -= dt;
      if (p.fireCooldown <= 0) {
        this.firePlayerWeapon(events);
      }

      if (p.wingmenTimer > 0) {
        p.wingmenFireCooldown -= dt;
        if (p.wingmenFireCooldown <= 0) {
          this.fireWingmen();
          p.wingmenFireCooldown = s.ship.perk === 'rapid-fire' ? 0.34 : 0.38;
        }
      }

      if (s.feverTimer > 0) {
        p.feverFireCooldown -= dt;
        if (p.feverFireCooldown <= 0) {
          this.fireFeverMissiles();
          p.feverFireCooldown = 0.34;
        }
      }
    }
  }

  private addFeverCharge(amount: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    if (s.stagePhase !== 'waves' && s.stagePhase !== 'boss') return;
    if (s.feverTimer > 0) {
      // Slightly extend active fever on big plays (capped at FEVER_DURATION)
      s.feverTimer = Math.min(FEVER_DURATION, s.feverTimer + amount * 0.015);
      return;
    }
    s.feverCharge = Math.min(100, s.feverCharge + amount);
    if (s.feverCharge >= 100) {
      s.feverCharge = 0;
      s.feverTimer = FEVER_DURATION;
      s.player.feverFireCooldown = 0.05;
      this.spawnConfettiBurst(s.player.x, s.player.y, 20);
      this.triggerShake(0.24, 4);
      events.push({ type: 'fever_start' });
    }
  }

  private fireFeverMissiles(): void {
    const s = this.state;
    const p = s.player;
    const damageMult = s.ship.perk === 'power-shots' ? 1.2 : 1.0;
    for (const side of [-1, 1]) {
      s.playerBullets.push({
        id: this.nextId++,
        kind: 'heart',
        x: p.x + side * 34,
        y: p.y - 4,
        baseX: p.x + side * 34,
        vx: side * 210,
        vy: -560,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 9,
        damage: 0.85 * damageMult,
        pierceLeft: 0,
        splashRadius: 28,
        homingTurnRate: 7.2,
        colorIndex: side > 0 ? 1 : 3,
        isFeverShot: true,
      });
    }
  }

  private firePlayerWeapon(events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;
    const lv = clamp(p.weaponLevel, 1, MAX_WEAPON_LEVEL);
    const kind = p.weaponType;
    const noseY = p.y - p.radius - 6;

    const feverRateMult = s.feverTimer > 0 ? 0.8 : 1.0;
    const fireRateMult = (s.ship.perk === 'rapid-fire' ? 0.87 : 1.0) * feverRateMult;
    const damageMult = s.ship.perk === 'power-shots' ? 1.15 : 1.0;

    p.muzzleFlashTimer = s.feverTimer > 0 ? 0.11 : 0.085;
    p.recoilOffset = kind === 'bubble' ? 5.2 : kind === 'rainbow' ? 3.5 : 4.2;

    const pushShot = (opts: Partial<PlayerBullet> & { x: number; y: number; vx: number; vy: number }) => {
      const baseDmg = opts.damage ?? 1;
      s.playerBullets.push({
        id: this.nextId++,
        kind,
        baseX: opts.x,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 10,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        ...opts,
        damage: baseDmg * damageMult,
      });
    };

    if (kind === 'starlight') {
      // Balanced Spread Stars: Lv1 (~4.4 DPS) -> Lv5 SUPER (~15.6 spread / ~10 focused)
      const speed = 810;
      const dmgByLv = [1.05, 0.78, 0.68, 0.52, 0.45][lv - 1];
      const fireAngle = (ox: number, oy: number, angle: number, ci: number, radiusOverride?: number, dmgMult = 1) =>
        pushShot({
          x: p.x + ox,
          y: noseY + oy,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          radius: radiusOverride ?? (lv >= 4 ? 10.5 : 9.8),
          damage: dmgByLv * dmgMult,
          colorIndex: ci,
        });

      if (lv === 1) {
        fireAngle(0, 0, 0, 0, 10.2);
      } else if (lv === 2) {
        fireAngle(-14, 4, -0.05, 0);
        fireAngle(14, 4, 0.05, 1);
      } else if (lv === 3) {
        fireAngle(0, -3, 0, 0, 10.8);
        fireAngle(-18, 6, -0.21, 1);
        fireAngle(18, 6, 0.21, 2);
      } else if (lv === 4) {
        fireAngle(0, -4, 0, 0, 11);
        fireAngle(-16, 2, -0.15, 1);
        fireAngle(16, 2, 0.15, 2);
        fireAngle(-26, 10, -0.31, 3);
        fireAngle(26, 10, 0.31, 4);
      } else {
        // Lv 5 SUPER: 7-way golden storm + bright center star!
        fireAngle(0, -6, 0, 0, 12.8, 1.28);
        fireAngle(-14, 0, -0.12, 1, 10.5);
        fireAngle(14, 0, 0.12, 2, 10.5);
        fireAngle(-24, 6, -0.24, 3, 10);
        fireAngle(24, 6, 0.24, 4, 10);
        fireAngle(-32, 12, -0.38, 1, 9.6);
        fireAngle(32, 12, 0.38, 2, 9.6);
      }
      p.fireCooldown = [0.24, 0.24, 0.23, 0.22, 0.21][lv - 1] * fireRateMult;
    } else if (kind === 'bubble') {
      // Glossy Bubble Wave: balanced splash bubbles up to Lv 5 SUPER 5-wave
      const speed = 665;
      const dmgByLv = [1.3, 0.95, 0.8, 0.68, 0.6][lv - 1];
      const splash = [52, 56, 60, 66, 74][lv - 1];
      const count = lv;
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
        const ox = frac * (count * 9.5);
        pushShot({
          x: p.x + ox,
          y: noseY,
          vx: frac * 60,
          vy: -speed,
          radius: lv >= 5 ? 14 : lv >= 3 ? 12.8 : 11.2,
          damage: dmgByLv,
          splashRadius: splash,
          wavePhase: i * Math.PI * 0.75,
          waveAmp: 18 + lv * 3,
          colorIndex: i,
        });
      }
      p.fireCooldown = [0.31, 0.3, 0.29, 0.28, 0.27][lv - 1] * fireRateMult;
    } else if (kind === 'rainbow') {
      // Prismatic Rainbow Laser: crisp 2-shot burst + controlled pierce up to Lv 5 SUPER 5-lane
      const speed = 1050;
      const dmgByLv = [0.92, 0.68, 0.56, 0.48, 0.42][lv - 1];
      const pierce = lv >= 4 ? 2 : 1;
      const cols =
        lv === 1
          ? [0]
          : lv === 2
            ? [-13, 13]
            : lv === 3
              ? [-18, 0, 18]
              : lv === 4
                ? [-24, -8, 8, 24]
                : [-30, -15, 0, 15, 30];
      cols.forEach((ox, idx) => {
        pushShot({
          x: p.x + ox,
          y: noseY - 6,
          vx: 0,
          vy: -speed,
          radius: lv >= 5 ? 9.4 : 8.6,
          damage: dmgByLv,
          pierceLeft: pierce,
          colorIndex: (idx + this.pewSoundCounter) % 5,
        });
      });

      if (p.burstRemaining <= 0) {
        p.burstRemaining = 1;
        p.fireCooldown = 0.095 * fireRateMult;
      } else {
        p.burstRemaining = 0;
        p.fireCooldown = [0.33, 0.32, 0.31, 0.295, 0.28][lv - 1] * fireRateMult;
      }
    } else if (kind === 'heart') {
      // Homing Hearts: reliable tracking hearts up to Lv 5 SUPER (5 homing + twin center lances)
      const speed = 655;
      const dmgByLv = [1.28, 0.92, 0.76, 0.66, 0.58][lv - 1];
      const shots = lv;
      for (let i = 0; i < shots; i++) {
        const spread = shots === 1 ? 0 : (i / (shots - 1) - 0.5) * 0.82;
        pushShot({
          x: p.x + spread * 26,
          y: noseY + 2,
          vx: Math.sin(spread) * speed * 0.68,
          vy: -Math.cos(spread) * speed,
          radius: lv >= 5 ? 11.2 : 10.5,
          damage: dmgByLv,
          homingTurnRate: 5.2 + lv * 0.55,
          colorIndex: i,
        });
      }
      if (lv >= 5) {
        // Bonus twin forward heart lances at Lv 5 SUPER
        for (const side of [-1, 1]) {
          pushShot({
            x: p.x + side * 12,
            y: noseY - 4,
            vx: 0,
            vy: -speed * 1.15,
            radius: 9.6,
            damage: 0.42,
            homingTurnRate: 3.0,
            colorIndex: side > 0 ? 0 : 2,
          });
        }
      }
      p.fireCooldown = [0.31, 0.3, 0.29, 0.28, 0.27][lv - 1] * fireRateMult;
    } else if (kind === 'lightning') {
      // Chain Lightning: fast electric bolts jumping across nearby targets
      const speed = 960;
      const dmgByLv = [1.05, 0.72, 0.7, 0.56, 0.58][lv - 1];
      const jumpsByLv = [1, 2, 3, 3, 4][lv - 1];
      const cols =
        lv === 1
          ? [0]
          : lv === 2
            ? [-14, 14]
            : lv === 3
              ? [-18, 18]
              : lv === 4
                ? [-22, 0, 22]
                : [-26, 0, 26];
      p.recoilOffset = 3.2;
      cols.forEach((ox, idx) => {
        pushShot({
          x: p.x + ox,
          y: noseY - 4,
          vx: 0,
          vy: -speed,
          radius: lv >= 5 ? 11.2 : 9.8,
          damage: dmgByLv,
          chainJumps: jumpsByLv,
          chainRange: 210,
          colorIndex: (idx + this.pewSoundCounter) % 3,
        });
      });
      p.fireCooldown = [0.29, 0.28, 0.27, 0.255, 0.24][lv - 1] * fireRateMult;
    } else if (kind === 'boomerang') {
      // Moon Boomerang: sweeping curved crescents that pierce multiple enemies
      const dmgByLv = [1.15, 0.88, 0.72, 0.6, 0.54][lv - 1];
      const pierceByLv = [2, 2, 3, 3, 4][lv - 1];
      const curves =
        lv === 1
          ? [this.pewSoundCounter % 2 === 0 ? -105 : 105]
          : lv === 2
            ? [-125, 125]
            : lv === 3
              ? [-145, this.pewSoundCounter % 2 === 0 ? -52 : 52, 145]
              : lv === 4
                ? [-160, -82, 82, 160]
                : [-170, -92, this.pewSoundCounter % 2 === 0 ? -42 : 42, 92, 170];
      curves.forEach((arc, idx) => {
        const dir = arc < 0 ? -1 : 1;
        pushShot({
          x: p.x + dir * Math.min(20, Math.abs(arc) * 0.14),
          y: noseY,
          vx: dir * 240,
          vy: -840,
          baseX: p.x,
          boomerangArc: arc,
          boomerangInitialVy: -840,
          spinSpeed: 14 * dir,
          radius: lv >= 5 ? 13 : 11.8,
          damage: dmgByLv,
          pierceLeft: pierceByLv,
          colorIndex: idx,
        });
      });
      p.fireCooldown = [0.38, 0.37, 0.35, 0.33, 0.31][lv - 1] * fireRateMult;
    } else {
      // Firework Rocket: festive rockets bursting into radiating mini star sparks
      const speed = 690;
      const dmgByLv = [1.0, 1.25, 0.85, 0.95, 0.92][lv - 1];
      const shrapnelByLv = [4, 6, 5, 6, 8][lv - 1];
      const fuseByLv = [0.72, 0.72, 0.7, 0.68, 0.68][lv - 1];
      const rockets =
        lv <= 2
          ? [{ ox: 0, angle: 0 }]
          : lv === 3
            ? [
                { ox: -16, angle: -0.08 },
                { ox: 16, angle: 0.08 },
              ]
            : lv === 4
              ? [
                  { ox: -20, angle: -0.1 },
                  { ox: 20, angle: 0.1 },
                ]
              : [
                  { ox: -26, angle: -0.14 },
                  { ox: 0, angle: 0 },
                  { ox: 26, angle: 0.14 },
                ];
      rockets.forEach((r, idx) => {
        pushShot({
          x: p.x + r.ox,
          y: noseY - 2,
          vx: Math.sin(r.angle) * speed,
          vy: -Math.cos(r.angle) * speed,
          radius: lv >= 5 ? 12.2 : lv === 2 ? 11.6 : 10.6,
          damage: dmgByLv,
          fuseTimer: fuseByLv,
          fireworkShrapnel: shrapnelByLv,
          colorIndex: idx,
        });
      });
      p.fireCooldown = [0.38, 0.36, 0.35, 0.33, 0.31][lv - 1] * fireRateMult;
    }

    this.pewSoundCounter++;
    if (this.pewSoundCounter % 2 === 1) {
      events.push({ type: 'pew', weaponLevel: lv, weaponType: kind });
    }
  }

  private fireWingmen(): void {
    const s = this.state;
    const p = s.player;
    const damageMult = s.ship.perk === 'power-shots' ? 1.15 : 1.0;
    for (const side of [-1, 1]) {
      const wx = clamp(p.x + side * 56, 24, s.arenaWidth - 24);
      const wy = p.y + 12;
      s.playerBullets.push({
        id: this.nextId++,
        kind: p.weaponType,
        x: wx,
        y: wy - 16,
        baseX: wx,
        vx: 0,
        vy: -760,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 7.5,
        damage: 0.42 * damageMult,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: p.weaponType === 'heart' ? 3.8 : 0,
        colorIndex: side < 0 ? 1 : 2,
        fromWingman: true,
        ...(p.weaponType === 'lightning' ? { chainJumps: 1, chainRange: 180 } : {}),
        ...(p.weaponType === 'boomerang' ? { spinSpeed: side * 14 } : {}),
        ...(p.weaponType === 'firework' ? { fuseTimer: 0.65, fireworkShrapnel: 3 } : {}),
      });
    }
  }

  private updateSkyCapsules(dt: number): void {
    const s = this.state;
    if (this.skyCapsulesSpawned >= this.maxSkyCapsules) return;
    this.skyCapsuleTimer -= dt;
    if (this.skyCapsuleTimer <= 0) {
      this.skyCapsulesSpawned++;
      this.skyCapsuleTimer = 9 + Math.random() * 8;
      const x = clamp(s.arenaWidth * (0.16 + Math.random() * 0.68), 44, s.arenaWidth - 44);
      const preferWeapon =
        this.skyCapsulesSpawned === this.maxSkyCapsules &&
        this.weaponDropsSpawned < this.minWeaponDropsTarget;
      const drop = this.pickAdaptivePowerUp(preferWeapon ? 'weapon' : undefined);
      this.spawnPowerUpPickup(
        x,
        -28,
        drop.kind,
        drop.weaponType,
        (Math.random() - 0.5) * 90,
        52
      );
    }
  }

  private resolveWaveCarrierPowerUp(
    wave: WaveDefinition,
    waveIdx: number
  ): { kind: PowerUpKind; weaponType?: ShotStyleId } | null {
    const s = this.state;
    if (wave.guaranteedPowerUp) {
      return {
        kind: wave.guaranteedPowerUp,
        weaponType:
          wave.guaranteedPowerUp === 'weapon'
            ? wave.guaranteedWeaponType ?? this.randomWeaponType()
            : undefined,
      };
    }

    const liveWeaponCarriers = s.enemies.filter((e) => e.dropPowerUp === 'weapon').length;
    const liveUtilityCarriers = s.enemies.filter(
      (e) => e.dropPowerUp && e.dropPowerUp !== 'weapon'
    ).length;
    const weaponCommitted = this.weaponDropsSpawned + liveWeaponCarriers;
    const utilityCommitted = this.utilityDropsSpawned + liveUtilityCarriers;
    const wavesRemainingAfter = s.stage.waves.length - 1 - waveIdx;

    if (wavesRemainingAfter <= 1) {
      if (weaponCommitted < this.minWeaponDropsTarget) {
        return this.pickAdaptivePowerUp('weapon');
      }
      if (utilityCommitted < this.minUtilityDropsTarget) {
        return this.pickAdaptivePowerUp('utility');
      }
    }

    if (!this.carrierWaveIndices.has(waveIdx)) {
      return null;
    }

    if (weaponCommitted < this.minWeaponDropsTarget && s.player.weaponLevel < 4) {
      return this.pickAdaptivePowerUp('weapon');
    }
    if (
      weaponCommitted >= this.minWeaponDropsTarget &&
      utilityCommitted < this.minUtilityDropsTarget
    ) {
      return this.pickAdaptivePowerUp('utility');
    }
    return this.pickAdaptivePowerUp();
  }

  private updateWaveSpawning(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    s.waveElapsed += dt;

    const regularCount = s.enemies.filter((e) => e.kind !== 'bonus-pinata').length;

    if (s.waveIndex < s.stage.waves.length) {
      // Auto-chain next wave seamlessly when <= 2 regular enemies remain (or wave ran > 14s) so screen is NEVER empty!
      const readyToChain =
        s.waveIndex === 0
          ? s.enemies.length === 0
          : regularCount <= 2 || (s.waveElapsed > 14 && regularCount <= 4);

      if (readyToChain) {
        s.waveDelayTimer -= dt;
        if (s.waveDelayTimer <= 0) {
          const wave = s.stage.waves[s.waveIndex];
          this.spawnWave(wave, s.waveIndex);
          s.waveIndex++;
          s.waveElapsed = 0;
          s.waveDelayTimer = 0.4;
        }
      }
      return;
    }

    // All waves spawned — once cleared, summon this stage's Boss (and honor pity budget)!
    if (s.enemies.length === 0) {
      while (this.weaponDropsSpawned < this.minWeaponDropsTarget) {
        const dropX = clamp(s.arenaWidth * (0.2 + Math.random() * 0.6), 44, s.arenaWidth - 44);
        this.spawnPowerUpPickup(dropX, -28, 'weapon', this.randomWeaponType(), (Math.random() - 0.5) * 70, 56);
      }
      if (this.utilityDropsSpawned < this.minUtilityDropsTarget) {
        const dropX = clamp(s.arenaWidth * (0.2 + Math.random() * 0.6), 44, s.arenaWidth - 44);
        const bossReadyUtilities: PowerUpKind[] = ['shield', 'wingmen', 'magnet'];
        const kind = bossReadyUtilities[Math.floor(Math.random() * bossReadyUtilities.length)];
        this.spawnPowerUpPickup(dropX, -28, kind, undefined, (Math.random() - 0.5) * 70, 56);
      }
      this.spawnBoss(events);
    }
  }

  private spawnWave(wave: WaveDefinition, waveIdx = 0): void {
    const s = this.state;
    const w = s.arenaWidth;
    const count = wave.count;
    const carrierDrop = this.resolveWaveCarrierPowerUp(wave, waveIdx);
    const powerUpCarrierIdx = carrierDrop ? Math.floor(Math.random() * count) : -1;

    const padX = Math.max(58, w * 0.11);
    const usableW = w - padX * 2;

    if (wave.formation === 'twin-flank-grid' || wave.formation === 'diving-grid') {
      const cols = Math.min(7, Math.max(4, Math.ceil(count / 2)));
      const rows = Math.ceil(count / cols);
      const motionMode = wave.formation === 'diving-grid' ? 'diving-grid' : 'grid-hover';
      const entryStyles = [
        'left-to-right',
        'right-to-left',
        'outside-in',
        'inside-out',
        'top-drop',
        'shuffled',
      ] as const;
      const entryStyle = entryStyles[Math.floor(Math.random() * entryStyles.length)];
      const rippleModes = ['ltr', 'rtl', 'center-out'] as const;
      const rippleMode = rippleModes[Math.floor(Math.random() * rippleModes.length)];
      const flipFlanks = Math.random() < 0.5;
      const shuffledOrder = shuffleArray(Array.from({ length: count }, (_, i) => i));

      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const rowCount = row === rows - 1 ? count - row * cols : cols;
        const frac = rowCount === 1 ? 0.5 : col / (rowCount - 1);
        const homeX = padX + frac * usableW;
        const homeY = 232 + row * 70;

        let startX: number;
        let startY: number;
        let entryDelay: number;
        const fromLeftFlank = flipFlanks ? col >= rowCount / 2 : col < rowCount / 2;

        if (entryStyle === 'top-drop') {
          startX = clamp(homeX + (Math.random() - 0.5) * 90, 20, w - 20);
          startY = -55 - row * 48;
          entryDelay = Math.random() * 0.55 + row * 0.14;
        } else if (entryStyle === 'left-to-right') {
          startX = -45;
          startY = 175 + row * 52;
          entryDelay = col * 0.08 + row * 0.16;
        } else if (entryStyle === 'right-to-left') {
          startX = w + 45;
          startY = 175 + row * 52;
          entryDelay = (rowCount - 1 - col) * 0.08 + row * 0.16;
        } else if (entryStyle === 'outside-in') {
          startX = fromLeftFlank ? -45 : w + 45;
          startY = 175 + row * 52;
          entryDelay = Math.min(col, rowCount - 1 - col) * 0.09 + row * 0.16;
        } else if (entryStyle === 'inside-out') {
          startX = fromLeftFlank ? -45 : w + 45;
          startY = 175 + row * 52;
          entryDelay = Math.abs(col - (rowCount - 1) * 0.5) * 0.12 + row * 0.16;
        } else {
          startX = Math.random() < 0.5 ? -45 : w + 45;
          startY = 165 + row * 52 + (Math.random() - 0.5) * 28;
          entryDelay = shuffledOrder[i] * 0.07;
        }

        const kind =
          row === 0 && wave.secondaryKind ? wave.secondaryKind : wave.enemyKind;
        const archetype = getEnemyArchetype(kind);

        // Ripple fire direction flips randomly between ltr, rtl, and center-out!
        const fireCooldown = wave.rippleFire
          ? rippleMode === 'rtl'
            ? 1.15 + (rowCount - 1 - col) * 0.28 + row * 0.45
            : rippleMode === 'center-out'
              ? 1.15 + Math.abs(col - (rowCount - 1) * 0.5) * 0.34 + row * 0.45
              : 1.15 + col * 0.28 + row * 0.45
          : 1.2 + (i % 4) * 0.48 + Math.random() * 0.45;

        const enemyHp = Math.round(wave.hp * getEnemyHpMultiplier(kind));
        s.enemies.push({
          id: this.nextId++,
          kind,
          archetype,
          motionMode,
          x: startX,
          y: startY,
          startX,
          startY,
          homeX,
          homeY,
          orbitAngle: 0,
          orbitRadius: 0,
          orbitCenterX: w * 0.5,
          orbitCenterY: 300,
          entryTimer: 0,
          entryDuration: 1.05,
          entryDelay,
          vx: 0,
          vy: 0,
          radius: kind === 'gummy-tank' || kind === 'crystal-captain' ? 32 : 26,
          hp: enemyHp,
          maxHp: enemyHp,
          age: 0,
          phase: col * 0.45 + row * 0.8,
          diveState: 'none',
          diveTimer: 0,
          diveTargetX: homeX,
          shoots: wave.shoots,
          fireCooldown,
          fireInterval: wave.fireInterval,
          bulletSpeed: wave.bulletSpeed,
          chargeTimer: 0,
          burstRemaining: 0,
          burstDelay: 0,
          attackFlash: 0,
          hitFlash: 0,
          dropPowerUp: i === powerUpCarrierIdx ? carrierDrop?.kind : undefined,
          dropWeaponType: i === powerUpCarrierIdx ? carrierDrop?.weaponType : undefined,
        });
      }
    } else if (wave.formation === 'figure-8') {
      const centerX = w * 0.5;
      const centerY = 305;
      const figDir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      const startFlip = Math.random() < 0.5 ? 1 : 0;
      for (let i = 0; i < count; i++) {
        const kind = i % 3 === 0 && wave.secondaryKind ? wave.secondaryKind : wave.enemyKind;
        const archetype = getEnemyArchetype(kind);
        const startX = (i + startFlip) % 2 === 0 ? -40 : w + 40;
        const startY = 210 + (Math.random() - 0.5) * 32;
        const enemyHp = Math.round(wave.hp * getEnemyHpMultiplier(kind));
        s.enemies.push({
          id: this.nextId++,
          kind,
          archetype,
          motionMode: 'figure-8',
          x: startX,
          y: startY,
          startX,
          startY,
          homeX: centerX,
          homeY: centerY,
          orbitAngle: (i / count) * Math.PI * 2,
          orbitRadius: Math.min(230, w * 0.37),
          orbitCenterX: centerX,
          orbitCenterY: centerY,
          orbitDir: figDir,
          entryTimer: 0,
          entryDuration: 0.9,
          entryDelay: i * 0.11,
          vx: 0,
          vy: 0,
          radius: 26,
          hp: enemyHp,
          maxHp: enemyHp,
          age: 0,
          phase: (i / count) * Math.PI * 2,
          diveState: 'none',
          diveTimer: 0,
          diveTargetX: centerX,
          shoots: wave.shoots,
          fireCooldown: 1.2 + (i % 5) * 0.38,
          fireInterval: wave.fireInterval,
          bulletSpeed: wave.bulletSpeed,
          chargeTimer: 0,
          burstRemaining: 0,
          burstDelay: 0,
          attackFlash: 0,
          hitFlash: 0,
          dropPowerUp: i === powerUpCarrierIdx ? carrierDrop?.kind : undefined,
          dropWeaponType: i === powerUpCarrierIdx ? carrierDrop?.weaponType : undefined,
        });
      }
    } else if (wave.formation === 'carousel' || wave.formation === 'captain-escort') {
      const isCaptainWave = wave.formation === 'captain-escort';
      const centerX = w * 0.5;
      const centerY = 325;
      const orbitR = isCaptainWave ? Math.min(130, w * 0.23) : Math.min(155, w * 0.26);
      const orbitDir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      const escortCount = Math.max(6, count - 1);
      // Randomly place the carrier on either the captain (slot 0) OR a random escort (1..escortCount)!
      const carrierSlot = carrierDrop ? Math.floor(Math.random() * (1 + escortCount)) : -1;
      const capEntryPick = Math.random();
      const capStartX = capEntryPick < 0.34 ? -45 : capEntryPick < 0.67 ? w + 45 : centerX;
      const capStartY = capEntryPick < 0.67 ? 200 : -50;

      // Center Captain (or center star enemy)
      const capKind = wave.enemyKind;
      const capArch = isCaptainWave ? 'mini-spiral' : getEnemyArchetype(capKind);
      const capHp = Math.round(
        wave.hp * (isCaptainWave ? 3.4 : Math.max(1.8, getEnemyHpMultiplier(capKind)))
      );
      s.enemies.push({
        id: this.nextId++,
        kind: capKind,
        archetype: capArch,
        motionMode: 'grid-hover',
        isCaptain: isCaptainWave,
        x: capStartX,
        y: capStartY,
        startX: capStartX,
        startY: capStartY,
        homeX: centerX,
        homeY: centerY,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: centerX,
        orbitCenterY: centerY,
        orbitDir,
        entryTimer: 0,
        entryDuration: 1.0,
        entryDelay: 0,
        vx: 0,
        vy: 0,
        radius: isCaptainWave ? 36 : 30,
        hp: capHp,
        maxHp: capHp,
        age: 0,
        phase: 0,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: centerX,
        shoots: wave.shoots,
        fireCooldown: 1.4,
        fireInterval: wave.fireInterval * 1.05,
        bulletSpeed: wave.bulletSpeed,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
        dropPowerUp: carrierSlot === 0 ? carrierDrop?.kind : undefined,
        dropWeaponType: carrierSlot === 0 ? carrierDrop?.weaponType : undefined,
      });

      // Orbiting Escort Ring!
      const escortKind = wave.secondaryKind ?? wave.enemyKind;
      const escortArch = getEnemyArchetype(escortKind);
      const escortFlip = Math.random() < 0.5 ? 1 : 0;
      for (let i = 0; i < escortCount; i++) {
        const ang = (i / escortCount) * Math.PI * 2;
        const startX = (i + escortFlip) % 2 === 0 ? -40 : w + 40;
        const startY = 225;
        const escortHp = Math.round(wave.hp * getEnemyHpMultiplier(escortKind));
        const isEscortCarrier = carrierSlot === i + 1;
        s.enemies.push({
          id: this.nextId++,
          kind: escortKind,
          archetype: escortArch,
          motionMode: 'carousel',
          x: startX,
          y: startY,
          startX,
          startY,
          homeX: centerX + Math.cos(ang) * orbitR,
          homeY: centerY + Math.sin(ang) * (orbitR * 0.68),
          orbitAngle: ang,
          orbitRadius: orbitR,
          orbitCenterX: centerX,
          orbitCenterY: centerY,
          orbitDir,
          entryTimer: 0,
          entryDuration: 1.0,
          entryDelay: 0.12 + i * 0.08,
          vx: 0,
          vy: 0,
          radius: 24,
          hp: escortHp,
          maxHp: escortHp,
          age: 0,
          phase: ang,
          diveState: 'none',
          diveTimer: 0,
          diveTargetX: centerX,
          shoots: wave.shoots,
          fireCooldown: 1.3 + (i % 4) * 0.45,
          fireInterval: wave.fireInterval * 1.08,
          bulletSpeed: wave.bulletSpeed,
          chargeTimer: 0,
          burstRemaining: 0,
          burstDelay: 0,
          attackFlash: 0,
          hitFlash: 0,
          dropPowerUp: isEscortCarrier ? carrierDrop?.kind : undefined,
          dropWeaponType: isEscortCarrier ? carrierDrop?.weaponType : undefined,
        });
      }
    } else {
      // cross-sweep: Twin diagonal swooping squadrons crossing from top-left & top-right!
      const half = Math.ceil(count / 2);
      const swapSides = Math.random() < 0.5;
      const leadDelay = swapSides ? 0.18 : 0;
      const laneOffsets = [0, 34, 62];
      const baseOffset = laneOffsets[Math.floor(Math.random() * laneOffsets.length)];
      for (let i = 0; i < count; i++) {
        const fromLeft = swapSides ? i >= half : i < half;
        const idxInSide = i < half ? i : i - half;
        const startX = fromLeft ? -36 : w + 36;
        const startY = 176 + ((idxInSide + (swapSides ? 1 : 0)) % 2) * 38 + baseOffset * 0.35;
        const vx = (fromLeft ? 1 : -1) * (wave.speed * 1.45);
        const vy = wave.speed * 0.72;
        const kind = wave.enemyKind;
        const sweepHp = Math.round(wave.hp * getEnemyHpMultiplier(kind));
        s.enemies.push({
          id: this.nextId++,
          kind,
          archetype: getEnemyArchetype(kind),
          motionMode: 'cross-sweep',
          x: startX,
          y: startY,
          startX,
          startY,
          homeX: w * 0.5,
          homeY: 280,
          orbitAngle: 0,
          orbitRadius: 0,
          orbitCenterX: w * 0.5,
          orbitCenterY: 280,
          entryTimer: 0,
          entryDuration: 0.1,
          entryDelay: idxInSide * 0.24 + (fromLeft ? 0 : leadDelay),
          vx,
          vy,
          radius: 26,
          hp: sweepHp,
          maxHp: sweepHp,
          age: 0,
          phase: idxInSide * 0.7,
          diveState: 'none',
          diveTimer: 0,
          diveTargetX: w * 0.5,
          shoots: wave.shoots,
          fireCooldown: 0.85 + (idxInSide % 3) * 0.42,
          fireInterval: wave.fireInterval,
          bulletSpeed: wave.bulletSpeed,
          chargeTimer: 0,
          burstRemaining: 0,
          burstDelay: 0,
          attackFlash: 0,
          hitFlash: 0,
          dropPowerUp: i === powerUpCarrierIdx ? carrierDrop?.kind : undefined,
          dropWeaponType: i === powerUpCarrierIdx ? carrierDrop?.weaponType : undefined,
        });
      }
    }

    if (wave.includesBonusPinata || waveIdx === this.pinataWaveIndex) {
      const pinataHomeX = clamp(w * (0.18 + Math.random() * 0.64), 64, w - 64);
      const sidePick = Math.random();
      const pinataStartX =
        sidePick < 0.34 ? -50 : sidePick < 0.67 ? w + 50 : pinataHomeX;
      const pinataStartY = sidePick < 0.67 ? 140 : -70;
      const pinataDrop =
        !s.toddlerMode && s.hearts < s.maxHearts && Math.random() < 0.7
          ? { kind: 'heart' as PowerUpKind, weaponType: undefined }
          : this.pickAdaptivePowerUp();
      const pinataHp = Math.round(wave.hp * getEnemyHpMultiplier('bonus-pinata'));
      s.enemies.push({
        id: this.nextId++,
        kind: 'bonus-pinata',
        archetype: 'none',
        motionMode: 'grid-hover',
        x: pinataStartX,
        y: pinataStartY,
        startX: pinataStartX,
        startY: pinataStartY,
        homeX: pinataHomeX,
        homeY: 235 + Math.random() * 55,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: pinataHomeX,
        orbitCenterY: 258,
        entryTimer: 0,
        entryDuration: 1.1,
        entryDelay: 0.35 + Math.random() * 0.35,
        vx: 0,
        vy: 0,
        radius: 38,
        hp: pinataHp,
        maxHp: pinataHp,
        age: 0,
        phase: Math.random() * Math.PI * 2,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: pinataHomeX,
        shoots: false,
        fireCooldown: 99,
        fireInterval: 99,
        bulletSpeed: 180,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
        dropPowerUp: pinataDrop.kind,
        dropWeaponType: pinataDrop.weaponType,
      });
    }
  }

  private spawnBoss(events: StarPopEngineEvent[]): void {
    const s = this.state;
    const def = s.stage.boss;

    s.stagePhase = 'boss';
    s.boss = {
      def,
      x: s.arenaWidth * 0.5,
      y: -def.radius - 40,
      targetY: def.isGiant ? 268 : 252,
      vx: def.moveSpeed,
      hp: def.maxHp,
      maxHp: def.maxHp,
      phase2: false,
      age: 0,
      entering: true,
      fireCooldown: 1.15,
      telegraphTimer: 0,
      nextPattern: def.patterns[0],
      attackPatternIndex: 0,
      activeBurstType: 'none',
      activeBurstShotsLeft: 0,
      activeBurstInterval: 0,
      activeBurstAngle: 0,
      attackAnimTimer: 0,
      phase2AnimTimer: 0,
      hitFlash: 0,
      mood: 'happy',
      moodTimer: 0,
      dropHelperCooldown: 8.5 + Math.random() * 6.5,
    };

    events.push({ type: 'boss_enter', isGiant: def.isGiant, name: def.name });
  }

  private updateEnemies(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const keep: EnemyEntity[] = [];

    // Periodically trigger a Galaga-style diving swooper from 'diving-grid' enemies!
    const divingCandidates = s.enemies.filter(
      (e) =>
        e.motionMode === 'diving-grid' &&
        e.entryDelay <= 0 &&
        e.entryTimer >= e.entryDuration &&
        e.diveState === 'none'
    );
    const activeDivers = s.enemies.filter((e) => e.diveState !== 'none').length;
    if (divingCandidates.length > 0 && activeDivers < 2) {
      this.diveCoordinatorTimer -= dt;
      if (this.diveCoordinatorTimer <= 0) {
        const pick = divingCandidates[Math.floor(Math.random() * divingCandidates.length)];
        pick.diveState = 'telegraph';
        pick.diveTimer = 0.65;
        pick.diveTargetX = clamp(s.player.x, 60, s.arenaWidth - 60);
        this.diveCoordinatorTimer = Math.max(1.7, 2.7 - s.stage.bulletTier * 0.18);
      }
    }

    const globalSwayX = Math.sin(s.elapsed * 1.35) * Math.min(44, s.arenaWidth * 0.065);

    for (const e of s.enemies) {
      if (e.entryDelay > 0) {
        e.entryDelay -= dt;
        keep.push(e);
        continue;
      }

      e.age += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackFlash = Math.max(0, e.attackFlash - dt);

      if (e.motionMode === 'cross-sweep') {
        e.x += e.vx * dt;
        e.y += e.vy * dt + Math.sin(e.age * 3.5 + e.phase) * 42 * dt;
        // Gently keep on-screen for a bit; exits cleanly past bottom/sides
        if (e.y > s.arenaHeight + 50 || e.x < -90 || e.x > s.arenaWidth + 90) {
          continue;
        }
      } else if (e.entryTimer < e.entryDuration) {
        // Curved sweeping flight into formation slot!
        e.entryTimer = Math.min(e.entryDuration, e.entryTimer + dt);
        const t = easeOutCubic(e.entryTimer / e.entryDuration);
        const targetX = this.computeSlotX(e, globalSwayX);
        const targetY = this.computeSlotY(e);
        const ctrlX = s.arenaWidth * 0.5;
        const ctrlY = Math.max(e.startY, targetY) + 90;
        const inv = 1 - t;
        e.x = inv * inv * e.startX + 2 * inv * t * ctrlX + t * t * targetX;
        e.y = inv * inv * e.startY + 2 * inv * t * ctrlY + t * t * targetY;
      } else if (e.diveState !== 'none') {
        // Galaga-style Diving Swooper choreography!
        if (e.diveState === 'telegraph') {
          e.diveTimer -= dt;
          e.x = this.computeSlotX(e, globalSwayX) + Math.sin(s.elapsed * 45) * 4;
          e.y = this.computeSlotY(e) - 6;
          if (e.diveTimer <= 0) {
            e.diveState = 'diving';
            e.diveTimer = 2.1;
          }
        } else if (e.diveState === 'diving') {
          e.diveTimer -= dt;
          const dx = e.diveTargetX - e.x;
          e.x = clamp(e.x + clamp(dx * 2.2, -210, 210) * dt, 34, s.arenaWidth - 34);
          e.y += 245 * dt;
          if (e.y > s.arenaHeight - 165 || e.diveTimer <= 0) {
            e.diveState = 'returning';
          }
        } else {
          // Returning smoothly to upper formation slot
          const tx = this.computeSlotX(e, globalSwayX);
          const ty = this.computeSlotY(e);
          const dx = tx - e.x;
          const dy = ty - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 14) {
            e.x = tx;
            e.y = ty;
            e.diveState = 'none';
          } else {
            e.x += (dx / dist) * 280 * dt;
            e.y += (dy / dist) * 280 * dt;
          }
        }
      } else {
        // Choreographed in-formation movement!
        if (e.motionMode === 'carousel') {
          e.orbitAngle += dt * 1.15 * (e.orbitDir ?? 1);
          e.orbitCenterX = s.arenaWidth * 0.5 + globalSwayX * 0.7;
          e.x = clamp(
            e.orbitCenterX + Math.cos(e.orbitAngle) * e.orbitRadius,
            34,
            s.arenaWidth - 34
          );
          e.y = e.orbitCenterY + Math.sin(e.orbitAngle) * (e.orbitRadius * 0.64);
        } else if (e.motionMode === 'figure-8') {
          const theta = e.age * 1.15 * (e.orbitDir ?? 1) + e.phase;
          e.x = clamp(
            e.orbitCenterX + Math.sin(theta) * e.orbitRadius,
            36,
            s.arenaWidth - 36
          );
          e.y = e.orbitCenterY + Math.sin(theta * 2) * 86;
        } else {
          // Grid Hover with lively bobbing & Meteor Crab scuttling!
          const crabExtra =
            e.kind === 'meteor-crab' ? Math.sin(e.age * 3.8 + e.phase) * 26 : 0;
          e.x = clamp(this.computeSlotX(e, globalSwayX) + crabExtra, 34, s.arenaWidth - 34);
          e.y = this.computeSlotY(e);
        }
      }

      // Active varied enemy attacks with pre-shot charge telegraphing!
      if (e.shoots && e.archetype !== 'none' && e.y > 50 && e.y < s.arenaHeight * 0.62) {
        if (e.burstRemaining > 0) {
          e.burstDelay -= dt;
          if (e.burstDelay <= 0) {
            this.fireEnemyBurstFollowUp(e);
            e.burstRemaining--;
            e.burstDelay = 0.16;
          }
        } else if (e.chargeTimer > 0) {
          e.chargeTimer -= dt;
          if (e.chargeTimer <= 0) {
            this.executeEnemyAttack(e, events);
            e.attackFlash = 0.24;
            e.fireCooldown = e.fireInterval + Math.random() * 0.65;
          }
        } else {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && s.enemyBullets.length < MAX_ENEMY_BULLETS) {
            e.chargeTimer = 0.42;
          }
        }
      }

      keep.push(e);
    }

    s.enemies = keep;
  }

  private computeSlotX(e: EnemyEntity, globalSwayX: number): number {
    return clamp(e.homeX + globalSwayX, 36, this.state.arenaWidth - 36);
  }

  private computeSlotY(e: EnemyEntity): number {
    return e.homeY + Math.sin(this.state.elapsed * 2.4 + e.phase) * 11;
  }

  private executeEnemyAttack(e: EnemyEntity, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;
    const spd = e.bulletSpeed;
    const tier = s.stage.bulletTier;

    if (e.archetype === 'puffer') {
      if (tier >= 2) {
        this.fireEnemyBullet(e.x - 10, e.y + 18, -32, spd * 0.92, '#FF5D8F', '#FF1E6E', 'orb', 12.5);
        this.fireEnemyBullet(e.x + 10, e.y + 18, 32, spd * 0.92, '#FF5D8F', '#FF1E6E', 'orb', 12.5);
      } else {
        const drift = clamp((p.x - e.x) * 0.14, -40, 40);
        this.fireEnemyBullet(e.x, e.y + 20, drift, spd * 0.9, '#FF5D8F', '#FF1E6E', 'orb', 12.5);
      }
    } else if (e.archetype === 'burst') {
      this.fireEnemyBullet(e.x, e.y + 20, 0, spd * 1.08, '#FF922B', '#FF4D00', 'diamond', 11);
      e.burstRemaining = 1;
      e.burstDelay = 0.16;
    } else if (e.archetype === 'aimed-fan') {
      const aimAngle = clamp(Math.atan2(p.x - e.x, Math.max(100, p.y - e.y)), -0.75, 0.75);
      const offsets =
        e.kind === 'bubble-clam' || tier >= 3 ? [-0.26, 0, 0.26] : [-0.14, 0.14];
      for (const off of offsets) {
        const ang = aimAngle + off;
        this.fireEnemyBullet(
          e.x,
          e.y + 18,
          Math.sin(ang) * spd,
          Math.cos(ang) * spd,
          '#C77DFF',
          '#7B2CBF',
          'star',
          11
        );
      }
    } else if (e.archetype === 'spinner') {
      const arms = tier >= 3 ? 4 : 3;
      const baseRot = Math.floor(e.age) % 2 === 0 ? 0 : Math.PI / 4;
      for (let k = 0; k < arms; k++) {
        const ang =
          arms === 3 ? -0.45 + k * 0.45 : baseRot + (k * Math.PI) / 2;
        this.fireEnemyBullet(
          e.x,
          e.y + 8,
          Math.sin(ang) * spd * 0.85,
          Math.cos(ang) * spd * 0.85,
          '#FF6B6B',
          '#D90429',
          'orb',
          11
        );
      }
    } else if (e.archetype === 'split-orb') {
      // Big pulsing Split Orb that bursts into 4 diagonal neon stars mid-screen!
      this.fireEnemyBullet(
        e.x,
        e.y + 22,
        0,
        spd * 0.72,
        '#FFD93D',
        '#E85D04',
        'split',
        16,
        1.25
      );
    } else if (e.archetype === 'mini-laser') {
      // Prism Drone: slim telegraphed crystal mini-laser!
      const alreadyHasDroneLaser = s.laserBeams.some((l) => l.owner === 'enemy');
      if (!alreadyHasDroneLaser) {
        s.laserBeams.push({
          id: this.nextId++,
          owner: 'enemy',
          ownerId: e.id,
          offsetX: 0,
          x: e.x,
          startY: e.y + e.radius * 0.6,
          width: 24,
          color: '#72EFDD',
          phase: 'telegraph',
          timer: 1.0,
          duration: 1.0,
        });
        events.push({ type: 'boss_laser_warn' });
      } else {
        // Fallback aimed crystal star if another drone is already firing a laser
        const ang = clamp(Math.atan2(p.x - e.x, Math.max(100, p.y - e.y)), -0.6, 0.6);
        this.fireEnemyBullet(e.x, e.y + 18, Math.sin(ang) * spd, Math.cos(ang) * spd, '#72EFDD', '#0077B6', 'diamond', 11.5);
      }
    } else if (e.archetype === 'mini-spiral') {
      // Captain Mini-Spiral: 6 glowing neon stars in a rotating ring!
      const count = 6;
      const offset = e.age * 0.9;
      for (let i = 0; i < count; i++) {
        const ang = offset + (i / count) * Math.PI * 2;
        this.fireEnemyBullet(
          e.x,
          e.y + 10,
          Math.sin(ang) * spd * 0.84,
          Math.cos(ang) * spd * 0.84,
          i % 2 === 0 ? '#FF5D8F' : '#72EFDD',
          i % 2 === 0 ? '#C9184A' : '#0077B6',
          'star',
          11.5
        );
      }
    }
  }

  private fireEnemyBurstFollowUp(e: EnemyEntity): void {
    this.fireEnemyBullet(
      e.x,
      e.y + 20,
      e.kind === 'meteor-crab' ? (Math.random() - 0.5) * 70 : 0,
      e.bulletSpeed * 1.08,
      '#FF922B',
      '#FF4D00',
      'diamond',
      11
    );
  }

  private updateBoss(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const b = s.boss;
    if (!b) return;

    b.age += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.attackAnimTimer = Math.max(0, b.attackAnimTimer - dt);
    b.phase2AnimTimer = Math.max(0, b.phase2AnimTimer - dt);

    if (b.moodTimer > 0) {
      b.moodTimer = Math.max(0, b.moodTimer - dt);
      if (b.moodTimer === 0) {
        b.mood = b.hp < b.maxHp * 0.35 ? 'dizzy' : b.phase2 ? 'super' : 'happy';
      }
    }

    if (b.entering) {
      b.y += 180 * dt;
      if (b.y >= b.targetY) {
        b.y = b.targetY;
        b.entering = false;
      }
      return;
    }

    if (!b.phase2 && b.hp <= b.maxHp * 0.5) {
      b.phase2 = true;
      b.phase2AnimTimer = 1.0;
      b.mood = 'super';
      b.moodTimer = 1.2;
      this.spawnConfettiBurst(b.x, b.y, 18);
      this.triggerShake(0.28, 4.5);
      events.push({ type: 'boss_phase2' });
    }

    const hasActiveLaser = s.laserBeams.some((l) => l.owner === 'boss' && l.phase === 'firing');
    const speedMult = (b.phase2 ? 1.2 : 1.0) * (hasActiveLaser ? 0.32 : 1.0);
    const margin = b.def.radius + 34;
    b.x += b.vx * speedMult * dt;
    if (b.x < margin) {
      b.x = margin;
      b.vx = Math.abs(b.def.moveSpeed);
    } else if (b.x > s.arenaWidth - margin) {
      b.x = s.arenaWidth - margin;
      b.vx = -Math.abs(b.def.moveSpeed);
    }
    const phaseJump = b.phase2AnimTimer > 0 ? -Math.sin(b.phase2AnimTimer * Math.PI * 2) * 18 : 0;
    b.y = b.targetY + Math.sin(b.age * (b.phase2 ? 2.8 : 2.1)) * 16 + phaseJump;

    b.dropHelperCooldown -= dt;
    if (b.dropHelperCooldown <= 0) {
      b.dropHelperCooldown = 8.5 + Math.random() * 6.5;
      const dropX = clamp(s.arenaWidth * (0.16 + Math.random() * 0.68), 60, s.arenaWidth - 60);
      if (!s.toddlerMode && s.hearts <= s.maxHearts - 2 && Math.random() < 0.55) {
        this.spawnPowerUpPickup(dropX, b.y + b.def.radius * 0.4, 'heart');
      } else {
        const drop = this.pickAdaptivePowerUp();
        this.spawnPowerUpPickup(dropX, b.y + b.def.radius * 0.4, drop.kind, drop.weaponType);
      }
    }

    if (b.activeBurstShotsLeft > 0) {
      b.activeBurstInterval -= dt;
      if (b.activeBurstInterval <= 0) {
        this.tickBossBurst(b);
      }
      return;
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) {
        this.executeBossPattern(b, b.nextPattern, events);
        b.attackAnimTimer = 0.34;
        b.mood = b.hp < b.maxHp * 0.35 ? 'dizzy' : b.phase2 ? 'super' : 'happy';
        const baseInterval = b.def.fireInterval * (b.phase2 ? 0.76 : 1.0);
        b.fireCooldown = Math.max(1.1, baseInterval);
      }
    } else {
      b.fireCooldown -= dt;
      if (b.fireCooldown <= 0) {
        const list = b.phase2 ? b.def.phase2Patterns : b.def.patterns;
        b.nextPattern = list[b.attackPatternIndex % list.length];
        b.attackPatternIndex++;
        b.telegraphTimer =
          b.nextPattern === 'laser-beam' || b.nextPattern === 'twin-laser' ? 0.55 : 0.7;
        b.mood = 'puff';
      }
    }
  }

  private executeBossPattern(
    b: BossEntity,
    pattern: BossPatternKind,
    events: StarPopEngineEvent[]
  ): void {
    const baseSpeed = b.def.bulletSpeed * (b.phase2 ? 1.08 : 1.0);
    const count = b.def.bulletCount + (b.phase2 ? 2 : 0);

    if (pattern === 'wide-fan') {
      const spread = Math.min(1.85, 0.25 * (count - 1));
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const angle = -spread * 0.5 + frac * spread;
        this.fireEnemyBullet(
          b.x,
          b.y + b.def.radius * 0.58,
          Math.sin(angle) * baseSpeed,
          Math.cos(angle) * baseSpeed,
          i % 2 === 0 ? '#FF5D8F' : '#FF922B',
          i % 2 === 0 ? '#D90429' : '#E85D04',
          'orb',
          12.5
        );
      }
    } else if (pattern === 'radial-ring') {
      const ringCount = Math.max(8, Math.min(12, count + 3));
      const rotOffset = (b.attackPatternIndex % 2) * (Math.PI / ringCount);
      for (let i = 0; i < ringCount; i++) {
        const ang = rotOffset + (i / ringCount) * Math.PI * 2;
        this.fireEnemyBullet(
          b.x,
          b.y + 8,
          Math.sin(ang) * baseSpeed * 0.86,
          Math.cos(ang) * baseSpeed * 0.86,
          i % 2 === 0 ? '#C77DFF' : '#4D96FF',
          i % 2 === 0 ? '#7B2CBF' : '#1D4ED8',
          'star',
          12
        );
      }
    } else if (pattern === 'split-barrage') {
      // Launches 2-3 giant Split Orbs that pop mid-screen into 4 diagonal neon stars each!
      const orbs = b.phase2 ? 3 : 2;
      for (let i = 0; i < orbs; i++) {
        const frac = (i / (orbs - 1) - 0.5) * 2;
        this.fireEnemyBullet(
          b.x + frac * 34,
          b.y + b.def.radius * 0.55,
          frac * 85,
          baseSpeed * 0.72,
          '#FFD93D',
          '#E85D04',
          'split',
          16.5,
          1.2
        );
      }
    } else if (pattern === 'rotating-spiral') {
      b.activeBurstType = 'spiral';
      b.activeBurstShotsLeft = b.phase2 ? 7 : 5;
      b.activeBurstInterval = 0.02;
      b.activeBurstAngle = -0.7;
    } else if (pattern === 'sweeping-cross') {
      b.activeBurstType = 'cross';
      b.activeBurstShotsLeft = b.phase2 ? 5 : 4;
      b.activeBurstInterval = 0.02;
      b.activeBurstAngle = 0;
    } else if (pattern === 'aimed-volley') {
      b.activeBurstType = 'aimed';
      b.activeBurstShotsLeft = b.phase2 ? 3 : 2;
      b.activeBurstInterval = 0.02;
      b.activeBurstAngle = 0;
    } else if (pattern === 'laser-beam') {
      this.spawnBossLaser(b, 0, b.def.isGiant ? 56 : 42, events);
      for (const side of [-1, 1]) {
        this.fireEnemyBullet(
          b.x + side * 40,
          b.y + 30,
          side * 90,
          baseSpeed * 0.85,
          '#FF922B',
          '#D9480F',
          'orb',
          12
        );
      }
    } else if (pattern === 'twin-laser') {
      const sep = Math.min(110, b.def.radius * 1.18);
      this.spawnBossLaser(b, -sep, 40, events);
      this.spawnBossLaser(b, sep, 40, events);
    }
  }

  private tickBossBurst(b: BossEntity): void {
    const baseSpeed = b.def.bulletSpeed * (b.phase2 ? 1.08 : 1.0);
    b.attackAnimTimer = 0.16;

    if (b.activeBurstType === 'spiral') {
      const arms = b.phase2 ? 4 : 3;
      for (let i = 0; i < arms; i++) {
        const ang = b.activeBurstAngle + (i * Math.PI * 2) / arms;
        this.fireEnemyBullet(
          b.x,
          b.y + 18,
          Math.sin(ang) * baseSpeed * 0.88,
          Math.cos(ang) * baseSpeed * 0.88,
          i % 2 === 0 ? '#FF5D8F' : '#FFD93D',
          i % 2 === 0 ? '#C9184A' : '#D97706',
          'star',
          11.5
        );
      }
      b.activeBurstAngle += 0.34;
      b.activeBurstShotsLeft--;
      b.activeBurstInterval = 0.22;
    } else if (b.activeBurstType === 'cross') {
      const step = b.activeBurstAngle;
      const sweep = -0.8 + (step % 4) * 0.52;
      for (const sign of [-1, 1]) {
        const ang = sweep * sign;
        this.fireEnemyBullet(
          b.x + sign * 26,
          b.y + b.def.radius * 0.52,
          Math.sin(ang) * baseSpeed * 0.94,
          Math.cos(ang) * baseSpeed * 0.94,
          sign < 0 ? '#FF922B' : '#C77DFF',
          sign < 0 ? '#D9480F' : '#6D28D9',
          'diamond',
          12
        );
      }
      b.activeBurstAngle++;
      b.activeBurstShotsLeft--;
      b.activeBurstInterval = 0.24;
    } else if (b.activeBurstType === 'aimed') {
      const p = this.state.player;
      const aim = clamp(Math.atan2(p.x - b.x, Math.max(120, p.y - b.y)), -0.7, 0.7);
      const offsets = [-0.28, 0, 0.28];
      for (const off of offsets) {
        const ang = aim + off;
        this.fireEnemyBullet(
          b.x,
          b.y + b.def.radius * 0.6,
          Math.sin(ang) * baseSpeed,
          Math.cos(ang) * baseSpeed,
          '#FF5D8F',
          '#D90429',
          'orb',
          12
        );
      }
      b.activeBurstShotsLeft--;
      b.activeBurstInterval = 0.34;
    }

    if (b.activeBurstShotsLeft <= 0) {
      b.activeBurstType = 'none';
    }
  }

  private spawnBossLaser(
    b: BossEntity,
    offsetX: number,
    width: number,
    events: StarPopEngineEvent[]
  ): void {
    this.state.laserBeams.push({
      id: this.nextId++,
      owner: 'boss',
      ownerId: 0,
      offsetX,
      x: clamp(b.x + offsetX, 36, this.state.arenaWidth - 36),
      startY: b.y + b.def.radius * 0.5,
      width,
      color: b.def.laserColor,
      phase: 'telegraph',
      timer: 1.15,
      duration: 1.15,
    });
    events.push({ type: 'boss_laser_warn' });
  }

  private updateLaserBeams(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const keep: LaserBeamEntity[] = [];

    for (const lb of s.laserBeams) {
      lb.timer -= dt;

      if (lb.owner === 'boss') {
        if (s.boss && lb.phase === 'telegraph' && lb.timer > 0.45) {
          lb.x = clamp(s.boss.x + lb.offsetX, 36, s.arenaWidth - 36);
          lb.startY = s.boss.y + s.boss.def.radius * 0.5;
        } else if (s.boss && lb.phase === 'firing') {
          lb.startY = s.boss.y + s.boss.def.radius * 0.5;
        }
      } else {
        const ownerEnemy = s.enemies.find((e) => e.id === lb.ownerId);
        if (!ownerEnemy) {
          // If the Prism Drone was popped before firing, cancel its laser immediately!
          continue;
        }
        if (lb.phase === 'telegraph' && lb.timer > 0.4) {
          lb.x = ownerEnemy.x;
        }
        lb.startY = ownerEnemy.y + ownerEnemy.radius * 0.6;
      }

      if (lb.timer <= 0) {
        if (lb.phase === 'telegraph') {
          lb.phase = 'firing';
          lb.duration = lb.owner === 'boss' ? 1.05 : 0.72;
          lb.timer = lb.duration;
          if (lb.owner === 'boss') {
            this.triggerShake(0.3, 3.8);
          }
          events.push({ type: 'boss_laser_fire' });
          keep.push(lb);
        } else if (lb.phase === 'firing') {
          lb.phase = 'fade';
          lb.duration = 0.22;
          lb.timer = 0.22;
          keep.push(lb);
        }
      } else {
        keep.push(lb);
      }
    }

    s.laserBeams = keep;
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    ringColor: string,
    shape: 'orb' | 'diamond' | 'star' | 'split',
    radius: number,
    splitTimer?: number
  ): void {
    this.state.enemyBullets.push({
      id: this.nextId++,
      x,
      y,
      vx,
      vy,
      radius,
      color,
      ringColor,
      shape,
      age: 0,
      grazed: false,
      splitTimer,
    });
  }

  private updatePlayerBullets(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const keep: PlayerBullet[] = [];
    const toDetonate: PlayerBullet[] = [];

    for (const b of s.playerBullets) {
      b.age += dt;

      if (b.kind === 'firework' && b.isShrapnel) {
        if (b.fuseTimer !== undefined) {
          b.fuseTimer -= dt;
          if (b.fuseTimer <= 0) continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y > -40 && b.y < s.arenaHeight + 40 && b.x > -40 && b.x < s.arenaWidth + 40) {
          keep.push(b);
        }
        continue;
      }

      if (b.boomerangArc !== undefined && b.boomerangInitialVy !== undefined) {
        const prevX = b.x;
        b.vy = Math.min(520, b.boomerangInitialVy + 620 * b.age);
        b.x = b.baseX + Math.sin(b.age * 2.95) * b.boomerangArc;
        b.vx = (b.x - prevX) / dt;
        b.y += b.vy * dt;
        if (
          b.age <= 3.2 &&
          b.y > -110 &&
          b.y < s.arenaHeight + 60 &&
          b.x > -140 &&
          b.x < s.arenaWidth + 140
        ) {
          keep.push(b);
        }
        continue;
      }

      if (b.homingTurnRate > 0) {
        let targetX: number | null = null;
        let targetY: number | null = null;
        let bestDist = Infinity;

        for (const e of s.enemies) {
          if (e.entryDelay > 0 || e.y < 10) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestDist) {
            bestDist = d;
            targetX = e.x;
            targetY = e.y;
          }
        }
        if (s.boss && !s.boss.entering) {
          const d = Math.hypot(s.boss.x - b.x, s.boss.y - b.y);
          if (d < bestDist) {
            targetX = s.boss.x;
            targetY = s.boss.y;
          }
        }

        if (targetX !== null && targetY !== null) {
          const curSpeed = Math.hypot(b.vx, b.vy) || 640;
          const desiredAngle = Math.atan2(targetY - b.y, targetX - b.x);
          const curAngle = Math.atan2(b.vy, b.vx);
          let diff = desiredAngle - curAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAngle = curAngle + clamp(diff, -b.homingTurnRate * dt, b.homingTurnRate * dt);
          b.vx = Math.cos(nextAngle) * curSpeed;
          b.vy = Math.sin(nextAngle) * curSpeed;
        }
      }

      if (b.waveAmp > 0) {
        b.baseX += b.vx * dt;
        b.x = b.baseX + Math.sin(b.age * 11 + b.wavePhase) * b.waveAmp;
        b.y += b.vy * dt;
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }

      if (b.kind === 'firework' && !b.isShrapnel) {
        if (s.particles.length < 170 && Math.random() < dt * 16) {
          const ang = Math.atan2(-b.vy, -b.vx) + (Math.random() - 0.5) * 0.7;
          const spd = 45 + Math.random() * 55;
          s.particles.push({
            x: b.x,
            y: b.y + 6,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 3 + Math.random() * 2,
            color: Math.random() < 0.5 ? '#FFD93D' : '#FF8FAB',
            shape: 'circle',
            life: 0.22,
            maxLife: 0.22,
            rotation: 0,
            vRot: 0,
          });
        }
        if (b.fuseTimer !== undefined) {
          b.fuseTimer -= dt;
        }
        if ((b.fuseTimer !== undefined && b.fuseTimer <= 0) || b.y <= 185) {
          toDetonate.push(b);
          continue;
        }
      }

      if (b.y > -40 && b.y < s.arenaHeight + 40 && b.x > -40 && b.x < s.arenaWidth + 40) {
        keep.push(b);
      }
    }

    s.playerBullets = keep;
    for (const fw of toDetonate) {
      this.detonateFirework(fw, undefined, events);
    }
  }

  private updateEnemyBullets(dt: number): void {
    const s = this.state;
    const keep = [];
    const newlySplit: Array<{ x: number; y: number }> = [];

    for (const b of s.enemyBullets) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.splitTimer !== undefined) {
        b.splitTimer -= dt;
        if (b.splitTimer <= 0) {
          newlySplit.push({ x: b.x, y: b.y });
          this.spawnHitSpark(b.x, b.y, '#FFD93D');
          continue;
        }
      }

      if (b.y < s.arenaHeight + 40 && b.y > -40 && b.x > -40 && b.x < s.arenaWidth + 40) {
        keep.push(b);
      }
    }
    s.enemyBullets = keep;

    // Pop Split Orbs into 4 crisp diagonal neon stars!
    for (const pt of newlySplit) {
      const spd = 178 + s.stage.bulletTier * 6;
      const diagAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
      for (const ang of diagAngles) {
        this.fireEnemyBullet(
          pt.x,
          pt.y,
          Math.sin(ang) * spd,
          Math.cos(ang) * spd,
          '#FFD93D',
          '#E85D04',
          'star',
          11
        );
      }
    }
  }

  private resolveCombatCollisions(events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;
    const grazeRadius = s.ship.perk === 'graze-x2' ? BASE_GRAZE_RADIUS + 10 : BASE_GRAZE_RADIUS;
    const grazePoints = s.ship.perk === 'graze-x2' ? 20 : 10;

    // 1. Player bullets vs enemies & boss
    const survivingBullets: PlayerBullet[] = [];
    const newShrapnel: Array<{ bullet: PlayerBullet; skipId?: number }> = [];
    for (const b of s.playerBullets) {
      let consumed = false;

      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        if (e.entryDelay > 0 || b.hitIds?.includes(e.id)) continue;
        const dist = Math.hypot(b.x - e.x, b.y - e.y);
        if (dist <= b.radius + e.radius) {
          const hitId = e.id;
          const hitX = e.x;
          const hitY = e.y;
          e.hp -= b.damage;
          e.hitFlash = 0.12;
          this.spawnHitSpark(b.x, b.y, '#FFF3B0');

          if (b.splashRadius > 0) {
            this.applySplashDamage(b.x, b.y, b.splashRadius, hitId, b.damage * 0.45, events);
          }

          if (e.hp <= 0) {
            this.popEnemy(e, events);
            s.enemies.splice(i, 1);
          }

          if (b.kind === 'firework' && !b.isShrapnel) {
            newShrapnel.push({ bullet: b, skipId: hitId });
            consumed = true;
            break;
          }

          if (b.kind === 'lightning' && (b.chainJumps ?? 0) > 0) {
            this.triggerChainLightning(
              hitId,
              hitX,
              hitY,
              b.chainJumps ?? 1,
              b.chainRange ?? 210,
              b.damage * 0.65,
              events
            );
            consumed = true;
            break;
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft--;
            b.hitIds = [...(b.hitIds ?? []), hitId];
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && s.boss && !s.boss.entering && !b.hitIds?.includes(-1)) {
        const boss = s.boss;
        const dist = Math.hypot(b.x - boss.x, b.y - boss.y);
        if (dist <= b.radius + boss.def.radius * 0.92) {
          boss.hp -= b.damage;
          boss.hitFlash = 0.1;
          if (boss.mood !== 'puff' && boss.mood !== 'super') {
            boss.mood = 'oops';
            boss.moodTimer = 0.22;
          }
          this.spawnHitSpark(b.x, b.y, '#FFD93D');
          this.addFeverCharge(0.45, events);
          events.push({ type: 'boss_hit' });

          if (b.kind === 'firework' && !b.isShrapnel) {
            newShrapnel.push({ bullet: b, skipId: -1 });
            consumed = true;
          } else if (b.kind === 'lightning' && (b.chainJumps ?? 0) > 0) {
            this.triggerBossChainLightning(
              boss,
              b.x,
              b.y,
              b.chainJumps ?? 1,
              b.chainRange ?? 240,
              b.damage * 0.65,
              b.damage * 0.28,
              events
            );
            consumed = true;
          } else if (b.kind === 'boomerang' && b.pierceLeft > 0) {
            b.pierceLeft--;
            b.hitIds = [...(b.hitIds ?? []), -1];
          } else {
            consumed = true;
          }

          if (boss.hp <= 0) {
            this.popBoss(boss, events);
          }
        }
      }

      if (!consumed) {
        survivingBullets.push(b);
      }
    }
    s.playerBullets = survivingBullets;
    for (const item of newShrapnel) {
      this.detonateFirework(item.bullet, item.skipId, events);
    }

    // 2. Enemy bullets vs player (Tight Core Hitbox + Graze Sparkle!)
    const survivingEnemyBullets = [];
    for (const eb of s.enemyBullets) {
      const dist = Math.hypot(eb.x - p.x, eb.y - p.y);
      const hitDist =
        p.shieldTimer > 0
          ? p.radius + 16 + eb.radius
          : p.coreHitRadius + eb.radius * 0.72;

      if (dist <= hitDist) {
        if (p.shieldTimer > 0) {
          this.spawnConfettiBurst(eb.x, eb.y, 7);
          events.push({ type: 'shield_absorb' });
        } else if (p.invulnTimer <= 0) {
          this.triggerPlayerHit(events);
        }
      } else {
        if (!eb.grazed && dist <= grazeRadius + eb.radius && p.invulnTimer <= 0) {
          eb.grazed = true;
          s.grazeCount++;
          s.score += grazePoints;
          p.grazeGlowTimer = 0.35;
          this.spawnHitSpark((p.x + eb.x) * 0.5, (p.y + eb.y) * 0.5, '#64DFDF');
          this.addFeverCharge(4, events);
          events.push({ type: 'graze', x: p.x, y: p.y });
        }
        survivingEnemyBullets.push(eb);
      }
    }
    s.enemyBullets = survivingEnemyBullets;

    // 3. Laser Beams vs player
    for (const lb of s.laserBeams) {
      if (lb.phase !== 'firing') continue;
      if (p.y >= lb.startY && Math.abs(p.x - lb.x) <= lb.width * 0.44 + p.coreHitRadius) {
        if (p.shieldTimer > 0) {
          p.shieldTimer = Math.max(0, p.shieldTimer - 0.15);
          this.spawnHitSpark(p.x, p.y - 14, '#FFFFFF');
          events.push({ type: 'shield_absorb' });
        } else if (p.invulnTimer <= 0) {
          this.triggerPlayerHit(events);
        }
      }
    }

    // 4. Enemies colliding with player
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      if (e.entryDelay > 0) continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      const hitDist =
        p.shieldTimer > 0 ? p.radius + 16 + e.radius : p.coreHitRadius + e.radius * 0.74;
      if (dist <= hitDist) {
        if (p.shieldTimer > 0) {
          this.popEnemy(e, events);
          s.enemies.splice(i, 1);
          events.push({ type: 'shield_absorb' });
        } else if (p.invulnTimer <= 0) {
          this.triggerPlayerHit(events);
          e.y -= 45;
        }
      }
    }

    // 5. Boss colliding with player
    if (s.boss && !s.boss.entering) {
      const dist = Math.hypot(s.boss.x - p.x, s.boss.y - p.y);
      if (dist <= p.radius * 0.7 + s.boss.def.radius * 0.85) {
        if (p.shieldTimer > 0) {
          p.vy = 260;
          events.push({ type: 'shield_absorb' });
        } else if (p.invulnTimer <= 0) {
          this.triggerPlayerHit(events);
        }
      }
    }
  }

  private triggerChainLightning(
    sourceId: number,
    startX: number,
    startY: number,
    maxJumps: number,
    chainRange: number,
    chainDamage: number,
    events: StarPopEngineEvent[]
  ): void {
    const s = this.state;
    const visited = new Set<number>([sourceId]);
    let curX = startX;
    let curY = startY;

    for (let jump = 0; jump < maxJumps; jump++) {
      let bestIdx = -1;
      let bestDist = chainRange;
      for (let i = 0; i < s.enemies.length; i++) {
        const candidate = s.enemies[i];
        if (candidate.entryDelay > 0 || visited.has(candidate.id)) continue;
        const d = Math.hypot(candidate.x - curX, candidate.y - curY);
        if (d <= bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;

      const target = s.enemies[bestIdx];
      visited.add(target.id);
      s.lightningArcs.push({
        x1: curX,
        y1: curY,
        x2: target.x,
        y2: target.y,
        color: jump % 2 === 0 ? '#48CAE4' : '#FFE66D',
        life: 0.22,
        maxLife: 0.22,
        seed: this.nextId++,
      });

      curX = target.x;
      curY = target.y;
      target.hp -= chainDamage;
      target.hitFlash = 0.14;
      this.spawnHitSpark(target.x, target.y, '#90E0EF');

      if (target.hp <= 0) {
        this.popEnemy(target, events);
        s.enemies.splice(bestIdx, 1);
      }
    }
  }

  private triggerBossChainLightning(
    boss: BossEntity,
    hitX: number,
    hitY: number,
    maxJumps: number,
    chainRange: number,
    chainDamage: number,
    bonusBossDamage: number,
    events: StarPopEngineEvent[]
  ): void {
    const s = this.state;
    const hasNearbyAdds = s.enemies.some(
      (e) => e.entryDelay <= 0 && Math.hypot(e.x - hitX, e.y - hitY) <= chainRange
    );
    if (hasNearbyAdds) {
      this.triggerChainLightning(-1, hitX, hitY, maxJumps, chainRange, chainDamage, events);
      return;
    }

    // Bonus crackling arc zaps around the boss body when no adds are nearby
    boss.hp -= bonusBossDamage;
    const sparkCount = Math.min(2, Math.max(1, maxJumps));
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = boss.def.radius * (0.6 + Math.random() * 0.35);
      s.lightningArcs.push({
        x1: hitX,
        y1: hitY,
        x2: boss.x + Math.cos(ang) * r,
        y2: boss.y + Math.sin(ang) * r,
        color: i % 2 === 0 ? '#48CAE4' : '#FFE66D',
        life: 0.22,
        maxLife: 0.22,
        seed: this.nextId++,
      });
    }
  }

  private detonateFirework(
    rocket: PlayerBullet,
    skipEnemyId: number | undefined,
    _events: StarPopEngineEvent[]
  ): void {
    const s = this.state;
    const count = rocket.fireworkShrapnel ?? 6;
    const sparkSpeed = 420;
    const sparkDamage = Math.max(0.32, rocket.damage * 0.48);

    s.particles.push({
      x: rocket.x,
      y: rocket.y,
      vx: 0,
      vy: 0,
      radius: 16,
      color: '#FFD93D',
      shape: 'ring',
      life: 0.3,
      maxLife: 0.3,
      rotation: 0,
      vRot: 0,
    });

    const room = Math.max(0, 190 - s.particles.length);
    const burstCount = Math.min(8, room);
    for (let i = 0; i < burstCount; i++) {
      const ang = (i / Math.max(1, burstCount)) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 90 + Math.random() * 110;
      s.particles.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 4 + Math.random() * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape: i % 2 === 0 ? 'star' : 'confetti',
        life: 0.38 + Math.random() * 0.16,
        maxLife: 0.54,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }

    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (i / count) * Math.PI * 2;
      s.playerBullets.push({
        id: this.nextId++,
        kind: 'firework',
        x: rocket.x,
        y: rocket.y,
        baseX: rocket.x,
        vx: Math.cos(ang) * sparkSpeed,
        vy: Math.sin(ang) * sparkSpeed,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 7.5,
        damage: sparkDamage,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: i % 3,
        isShrapnel: true,
        fuseTimer: 0.42,
        hitIds: skipEnemyId !== undefined ? [skipEnemyId] : undefined,
      });
    }
  }

  private applySplashDamage(
    cx: number,
    cy: number,
    radius: number,
    skipEnemyId: number,
    damage: number,
    events: StarPopEngineEvent[]
  ): void {
    const s = this.state;
    s.particles.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      radius: 12,
      color: '#7BDFF2',
      shape: 'ring',
      life: 0.25,
      maxLife: 0.25,
      rotation: 0,
      vRot: 0,
    });
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const other = s.enemies[i];
      if (other.id === skipEnemyId || other.entryDelay > 0) continue;
      if (Math.hypot(other.x - cx, other.y - cy) <= radius + other.radius) {
        other.hp -= damage;
        other.hitFlash = 0.1;
        if (other.hp <= 0) {
          this.popEnemy(other, events);
          s.enemies.splice(i, 1);
        }
      }
    }
  }

  private triggerPlayerHit(events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;
    p.invulnTimer = 2.1;
    p.boingAnimTimer = 0.45;
    p.vy = 220;
    // Kid-friendly balance: keep weapon upgrades on hit so kids never feel stuck at Lv 1!
    s.boingCount++;
    s.combo = 0;
    s.comboTimer = 0;
    this.spawnConfettiBurst(p.x, p.y, 12);
    this.triggerShake(0.22, 4.5);

    if (!s.toddlerMode) {
      s.hearts = Math.max(0, s.hearts - 1);
    }

    events.push({ type: 'boing', heartsLeft: s.hearts });

    if (!s.toddlerMode && s.hearts <= 0) {
      s.stagePhase = 'retry';
      s.enemyBullets = [];
      s.laserBeams = [];
      events.push({ type: 'stage_retry', score: s.score });
    }
  }

  private popEnemy(e: EnemyEntity, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const isBonus = e.kind === 'bonus-pinata' || Boolean(e.isCaptain);
    s.poppedCount++;
    s.combo++;
    s.comboTimer = 3.2;

    const basePoints = e.kind === 'bonus-pinata' ? 140 : e.isCaptain ? 120 : 40;
    const comboBonus = Math.min(40, (s.combo - 1) * 4);
    s.score += basePoints + comboBonus;

    this.spawnConfettiBurst(e.x, e.y, isBonus ? 22 : 10);

    const starDrops = e.kind === 'bonus-pinata' ? 5 : e.isCaptain ? 4 : 1;
    for (let i = 0; i < starDrops; i++) {
      this.spawnStarPickup(e.x, e.y, isBonus ? 35 : 25);
    }

    if (e.dropPowerUp) {
      this.spawnPowerUpPickup(e.x, e.y, e.dropPowerUp, e.dropWeaponType);
    } else if (!isBonus && this.randomDropCooldown <= 0 && Math.random() < 0.13) {
      this.randomDropCooldown = 4.5 + Math.random() * 4.0;
      const drop = this.pickAdaptivePowerUp();
      this.spawnPowerUpPickup(e.x, e.y, drop.kind, drop.weaponType);
    }

    this.addFeverCharge(isBonus ? 9 : 3.5, events);
    events.push({ type: 'enemy_pop', combo: s.combo, isBonus });
  }

  private popBoss(boss: BossEntity, events: StarPopEngineEvent[]): void {
    const s = this.state;
    s.score += boss.def.isGiant ? 550 : 350;
    s.poppedCount += boss.def.isGiant ? 6 : 4;

    this.spawnConfettiBurst(boss.x, boss.y, boss.def.isGiant ? 48 : 34);
    this.triggerShake(0.4, 6);
    s.novaWaves.push({
      x: boss.x,
      y: boss.y,
      radius: 30,
      maxRadius: Math.max(s.arenaWidth, s.arenaHeight) * 0.9,
      alpha: 1,
    });

    for (const eb of s.enemyBullets) {
      this.spawnStarPickup(eb.x, eb.y, 30);
    }
    s.enemyBullets = [];
    s.laserBeams = [];

    const starCount = boss.def.isGiant ? 10 : 7;
    for (let i = 0; i < starCount; i++) {
      this.spawnStarPickup(
        boss.x + (Math.random() - 0.5) * 140,
        boss.y + (Math.random() - 0.5) * 90,
        35
      );
    }

    const isGiant = boss.def.isGiant;
    s.boss = null;
    events.push({ type: 'boss_pop', isGiant });
    this.beginCelebration();
  }

  private beginCelebration(): void {
    const s = this.state;
    if (s.stagePhase === 'celebrating' || s.stagePhase === 'complete') return;

    s.stagePhase = 'celebrating';
    s.celebrationTimer = 2.0;
    s.enemyBullets = [];
    s.laserBeams = [];
    s.player.magnetTimer = Math.max(s.player.magnetTimer, 2.5);

    const friendColors = ['#FFD93D', '#FF8FAB', '#64DFDF', '#6BCB77', '#C77DFF'];
    s.celebrationFriends = friendColors.map((color, idx) => {
      const frac = (idx + 1) / (friendColors.length + 1);
      return {
        x: s.arenaWidth * frac,
        y: -50 - idx * 18,
        targetY: 220 + (idx % 2) * 58,
        color,
        kind: idx % 2 === 0 ? 'star' : 'alien',
        phase: idx * 0.9,
      };
    });
  }

  private updateCelebration(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    s.celebrationTimer -= dt;

    for (const f of s.celebrationFriends) {
      f.y += (f.targetY - f.y) * Math.min(1, dt * 4.5);
    }

    if (Math.random() < dt * 8) {
      this.spawnConfettiBurst(
        60 + Math.random() * (s.arenaWidth - 120),
        140 + Math.random() * 260,
        6
      );
    }

    if (s.celebrationTimer <= 0) {
      this.finishStage(events);
    }
  }

  private finishStage(events: StarPopEngineEvent[]): void {
    const s = this.state;
    if (s.stagePhase === 'complete') return;
    s.stagePhase = 'complete';

    if (s.boingCount === 0) {
      s.superPilotBonus = 380;
    } else if (s.boingCount <= 1) {
      s.superPilotBonus = 240;
    } else if (s.boingCount <= 3) {
      s.superPilotBonus = 110;
    } else {
      s.superPilotBonus = 0;
    }
    s.score += s.superPilotBonus;

    const [, star2, star3] = s.stage.starThresholds;
    let stars = 1;
    if (s.score >= star2) stars = 2;
    if (s.score >= star3 && s.boingCount <= 2) stars = 3;
    s.starsEarned = stars;

    events.push({ type: 'stage_clear', stars, score: s.score });
  }

  private spawnStarPickup(x: number, y: number, value: number): void {
    this.state.pickups.push({
      id: this.nextId++,
      kind: 'star',
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -70 - Math.random() * 60,
      radius: 17,
      value,
      age: 0,
    });
  }

  private spawnPowerUpPickup(
    x: number,
    y: number,
    kind: PowerUpKind,
    weaponType?: ShotStyleId,
    initialVx?: number,
    initialVy?: number
  ): void {
    const resolvedWeapon =
      kind === 'weapon' ? weaponType ?? this.randomWeaponType() : undefined;
    if (kind === 'weapon') {
      this.weaponDropsSpawned++;
    } else {
      this.utilityDropsSpawned++;
    }
    this.state.pickups.push({
      id: this.nextId++,
      kind,
      weaponType: resolvedWeapon,
      x,
      y,
      vx: initialVx ?? (Math.random() - 0.5) * 45,
      vy: initialVy ?? 68,
      radius: 26,
      value: 80,
      age: 0,
    });
  }

  private updatePickups(dt: number, events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;
    const keep: PickupEntity[] = [];
    const perkMagnetBonus = s.ship.perk === 'wide-magnet' ? 150 : 0;

    for (const item of s.pickups) {
      item.age += dt;
      if (item.kind === 'star') {
        item.vx *= Math.pow(0.18, dt);
        item.vy = Math.min(185, item.vy + 290 * dt);
      } else {
        item.vx *= Math.pow(0.3, dt);
        item.vy = Math.min(115, item.vy + 70 * dt);
      }

      const dx = p.x - item.x;
      const dy = p.y - item.y;
      const dist = Math.hypot(dx, dy);

      const feverMagnetBonus = s.feverTimer > 0 ? 260 : 0;
      const magnetRadius =
        p.magnetTimer > 0
          ? 1100
          : (item.kind === 'star' ? 230 : 205) + perkMagnetBonus + feverMagnetBonus;
      if (dist > 1 && dist < magnetRadius) {
        const pullSpeed = p.magnetTimer > 0 || s.feverTimer > 0 ? 640 : 390;
        item.x += (dx / dist) * pullSpeed * dt;
        item.y += (dy / dist) * pullSpeed * dt;
      } else {
        item.x = clamp(item.x + item.vx * dt, 26, s.arenaWidth - 26);
        item.y += item.vy * dt;
      }

      if (Math.hypot(p.x - item.x, p.y - item.y) <= p.radius + item.radius + 12) {
        if (item.kind === 'star') {
          s.score += item.value;
          s.comboTimer = Math.max(s.comboTimer, 2.3);
          this.spawnHitSpark(item.x, item.y, '#FFD93D');
          this.addFeverCharge(1, events);
          events.push({ type: 'star_collect', combo: s.combo });
        } else {
          this.applyPowerUp(item.kind, item.weaponType, events);
        }
        continue;
      }

      if (item.y < s.arenaHeight + 45) {
        keep.push(item);
      }
    }

    s.pickups = keep;
  }

  private applyPowerUp(
    kind: PowerUpKind,
    weaponType: ShotStyleId | undefined,
    events: StarPopEngineEvent[]
  ): void {
    const s = this.state;
    const p = s.player;
    s.score += 80;

    if (kind === 'weapon') {
      const targetType = weaponType ?? p.weaponType;
      const switchedWeapon = targetType !== p.weaponType;
      if (switchedWeapon) {
        p.weaponType = targetType;
        s.shotStyle = getShotStyleById(targetType);
        p.burstRemaining = 0;
      }
      // Every weapon capsule levels up the player's ship up to Lv 5 SUPER!
      if (p.weaponLevel < MAX_WEAPON_LEVEL) {
        p.weaponLevel++;
      } else {
        s.score += 150;
        this.addFeverCharge(28, events);
      }
      this.spawnConfettiBurst(p.x, p.y, 16);
      events.push({ type: 'powerup', kind, weaponType: targetType, switchedWeapon });
      return;
    }

    if (kind === 'wingmen') {
      p.wingmenTimer = s.ship.perk === 'phoenix-wing' ? 15 : 11;
    } else if (kind === 'shield') {
      p.shieldTimer = s.ship.perk === 'shield-plus' ? 12 : 9;
    } else if (kind === 'magnet') {
      p.magnetTimer = 9;
    } else if (kind === 'heart') {
      s.hearts = Math.min(s.maxHearts, s.hearts + 1);
      s.score += 50;
    } else if (kind === 'nova') {
      this.triggerStarNova(events);
      return;
    }

    this.spawnConfettiBurst(p.x, p.y, 14);
    events.push({ type: 'powerup', kind });
  }

  public triggerStarNova(events: StarPopEngineEvent[]): void {
    const s = this.state;
    const p = s.player;

    this.triggerShake(0.35, 5.5);
    s.novaWaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: Math.max(s.arenaWidth, s.arenaHeight) * 1.1,
      alpha: 1,
    });

    for (const eb of s.enemyBullets) {
      this.spawnStarPickup(eb.x, eb.y, 30);
    }
    s.enemyBullets = [];
    s.laserBeams = [];

    const poppedEnemies = s.enemies.filter((e) => e.entryDelay <= 0);
    s.enemies = s.enemies.filter((e) => e.entryDelay > 0);
    for (const e of poppedEnemies) {
      this.popEnemy(e, events);
    }

    if (s.boss && !s.boss.entering) {
      const novaBossDmg = Math.max(10, Math.round(s.boss.maxHp * 0.08));
      s.boss.hp -= novaBossDmg;
      s.boss.hitFlash = 0.25;
      s.boss.mood = 'oops';
      s.boss.moodTimer = 0.5;
      this.spawnConfettiBurst(s.boss.x, s.boss.y, 20);
      if (s.boss.hp <= 0) {
        this.popBoss(s.boss, events);
      }
    }

    events.push({ type: 'nova' });
  }

  private spawnHitSpark(x: number, y: number, color: string): void {
    const s = this.state;
    if (s.particles.length > 170) return;
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 110;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 3 + Math.random() * 3,
        color,
        shape: 'star',
        life: 0.28,
        maxLife: 0.28,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnConfettiBurst(x: number, y: number, count: number): void {
    const s = this.state;
    const room = Math.max(0, 190 - s.particles.length);
    const n = Math.min(count, room);

    s.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 14,
      color: '#FFFFFF',
      shape: 'ring',
      life: 0.34,
      maxLife: 0.34,
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, n) + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 210;
      const shape = i % 3 === 0 ? 'star' : i % 3 === 1 ? 'confetti' : 'circle';
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 5 + Math.random() * 5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        shape,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

  private updateParticles(dt: number): void {
    const keep = [];
    for (const pt of this.state.particles) {
      pt.life -= dt;
      if (pt.life <= 0) continue;
      if (pt.shape === 'ring') {
        pt.radius += 190 * dt;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 120 * dt;
        pt.rotation += pt.vRot * dt;
      }
      keep.push(pt);
    }
    this.state.particles = keep;
  }

  private updateLightningArcs(dt: number): void {
    const keep = [];
    for (const arc of this.state.lightningArcs) {
      arc.life -= dt;
      if (arc.life > 0) {
        keep.push(arc);
      }
    }
    this.state.lightningArcs = keep;
  }

  private updateNovaWaves(dt: number): void {
    const keep = [];
    for (const w of this.state.novaWaves) {
      w.radius += 1150 * dt;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      if (w.alpha > 0.02) {
        keep.push(w);
      }
    }
    this.state.novaWaves = keep;
  }
}
