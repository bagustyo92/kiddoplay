import { getStageConfig, getWorldTheme, TOTAL_SNAKE_LEVELS } from './levels';
import type {
  ArenaEventKind,
  EngineEvent,
  EngineState,
  FoodItem,
  FruitKind,
  LeaderboardEntry,
  Particle,
  PowerUpKind,
  SnakeEntity,
  SnakeHat,
  SnakeSkin,
  StageConfig,
  SteerInput,
  ThreatRelation,
  Vec2,
} from './types';
import { RIVAL_SKINS } from './wardrobe';

const PLAYER_BASE_SPEED = 200;
const PLAYER_START_LEVEL = 2;
const MAX_HEARTS = 3;
const WALL_PADDING = 56;
const BODY_BITE_COOLDOWN = 0.16;
const SEVERED_CHUNK_TTL = 18;

const FRUIT_COLORS: Record<FruitKind, string> = {
  apple: '#FF595E',
  berry: '#9B5DE5',
  pear: '#AACC00',
  watermelon: '#FF4D6D',
  pineapple: '#FFB703',
  coconut: '#9C6644',
  mango: '#FF9F1C',
  banana: '#FFE66D',
  starfruit: '#FFD93D',
  donut: '#FF7EB6',
  candy: '#FF8FAB',
};

const TREAT_COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#FF7EB6', '#C77DFF'];

export function xpForNextLevel(snakeLevel: number): number {
  return 6 + snakeLevel * 4;
}

export function computeSnakeRadius(snakeLevel: number, xpRatio = 0): number {
  const effective = Math.max(1, snakeLevel + Math.min(0.95, xpRatio));
  return 18 + Math.min(24, Math.sqrt(effective) * 4.9);
}

export function computeDesiredSegments(snakeLevel: number): number {
  return Math.max(5, Math.min(42, 3 + snakeLevel * 2));
}

export function levelForSegments(segmentCount: number): number {
  return Math.max(1, Math.floor((segmentCount - 3) / 2));
}

export function getRivalThreat(player: SnakeEntity, rival: SnakeEntity): ThreatRelation {
  if (player.shieldTimer > 0) return 'edible';
  if (rival.snakeLevel < player.snakeLevel) return 'edible';
  if (rival.snakeLevel === player.snakeLevel) return 'even';
  return 'danger';
}

export function canBiteBody(biter: SnakeEntity, victim: SnakeEntity): boolean {
  if (biter.isPlayer && biter.shieldTimer > 0) return true;
  if (victim.isPlayer && (victim.invulnTimer > 0 || victim.shieldTimer > 0)) return false;
  // Symmetric rule: higher OR equal level (Yellow!) can nibble/slice the other's tail/body!
  return biter.snakeLevel >= victim.snakeLevel;
}

export function canEatHead(biter: SnakeEntity, victim: SnakeEntity): boolean {
  if (biter.isPlayer && biter.shieldTimer > 0) return true;
  if (victim.isPlayer && (victim.invulnTimer > 0 || victim.shieldTimer > 0)) return false;
  // Strictly higher level eats the head!
  return biter.snakeLevel > victim.snakeLevel;
}

export function computeStarsForScore(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

export function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function rotateToward(current: number, target: number, maxDelta: number): number {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxDelta) return target;
  return normalizeAngle(current + Math.sign(diff) * maxDelta);
}

export class SnakeEngine {
  public state: EngineState;
  private nextEntityId = 1;
  private rng: () => number;
  private wasDashing = false;
  private eventCycleIndex = 0;

  constructor(
    stageId: number,
    playerSkin: SnakeSkin,
    playerHat: SnakeHat,
    rng: () => number = Math.random
  ) {
    this.rng = rng;
    const stage = getStageConfig(stageId);
    const world = getWorldTheme(stage.worldId);

    const startX = stage.arenaWidth * 0.5;
    const startY = stage.arenaHeight * 0.5;
    const player = this.createSnake(
      'player',
      true,
      playerSkin,
      playerHat,
      startX,
      startY,
      PLAYER_START_LEVEL,
      0
    );
    player.invulnTimer = 1.8;

    this.state = {
      stage,
      world,
      status: 'playing',
      elapsed: 0,
      score: 0,
      hearts: MAX_HEARTS,
      maxHearts: MAX_HEARTS,
      dashEnergy: 1,
      maxSnakeLevel: PLAYER_START_LEVEL,
      rivalsPopped: 0,
      starsEarned: 0,
      eatCombo: 0,
      eatComboTimer: 0,
      kingSnakeId: 'player',
      leaderboard: [],
      player,
      rivals: [],
      foods: [],
      powerUps: [],
      obstacles: [],
      particles: [],
      swallows: [],
      floatingPopups: [],
      pendingRivalRespawns: [],
      powerUpSpawnTimer: 4,
      arenaEventTimer: stage.eventInterval,
      shakeTimer: 0,
      shakeIntensity: 0,
      steerIndicator: { x: startX, y: startY, alpha: 0 },
    };

    this.populateInitialArena(stage);
    this.updateLeaderboard();
  }

  private createSnake(
    id: string,
    isPlayer: boolean,
    skin: SnakeSkin,
    hat: SnakeHat,
    x: number,
    y: number,
    snakeLevel: number,
    angle: number
  ): SnakeEntity {
    const lv = Math.max(1, Math.floor(snakeLevel));
    const radius = computeSnakeRadius(lv, 0);
    const segCount = computeDesiredSegments(lv);
    const spacing = radius * 0.62;
    const segments: Vec2[] = [];
    for (let i = 0; i < segCount; i++) {
      segments.push({
        x: x - Math.cos(angle) * spacing * i,
        y: y - Math.sin(angle) * spacing * i,
      });
    }
    return {
      id,
      isPlayer,
      skin,
      hat,
      x,
      y,
      angle,
      speed: isPlayer ? PLAYER_BASE_SPEED : this.state?.stage.rivalSpeed ?? 135,
      snakeLevel: lv,
      xp: 0,
      xpToNext: xpForNextLevel(lv),
      score: isPlayer ? 0 : Math.max(0, (lv - 1) * 28),
      radius,
      targetSegments: segCount,
      segments,
      invulnTimer: 0,
      bodyBiteCooldown: 0,
      panicBoostTimer: 0,
      speedTimer: 0,
      magnetTimer: 0,
      shieldTimer: 0,
      hurtFlashTimer: 0,
      chompAnimTimer: 0,
      happyTimer: 0,
      levelUpTimer: 0,
      mouthOpen: 0,
      isPanicked: false,
      isDashing: false,
      bellyBulges: [],
      lookX: x + Math.cos(angle) * 100,
      lookY: y + Math.sin(angle) * 100,
      aiTurnTimer: 0.4 + this.rng() * 1.1,
      aiWanderAngle: angle,
      aiDashTimer: 0,
    };
  }

  private populateInitialArena(stage: StageConfig): void {
    for (let i = 0; i < stage.mushroomCount; i++) {
      const pos = this.findSafeSpot(240, 100);
      this.state.obstacles.push({
        id: this.nextEntityId++,
        x: pos.x,
        y: pos.y,
        kind: 'mushroom',
        radius: 34,
        wobble: 0,
        respawnTimer: 0,
      });
    }
    for (let i = 0; i < stage.puddleCount; i++) {
      const pos = this.findSafeSpot(260, 115);
      this.state.obstacles.push({
        id: this.nextEntityId++,
        x: pos.x,
        y: pos.y,
        kind: 'puddle',
        radius: 58,
        wobble: 0,
        respawnTimer: 0,
      });
    }
    for (let i = 0; i < stage.pinataCount; i++) {
      const pos = this.findSafeSpot(260, 105);
      this.state.obstacles.push({
        id: this.nextEntityId++,
        x: pos.x,
        y: pos.y,
        kind: 'pinata',
        radius: 33,
        wobble: 0,
        respawnTimer: 0,
      });
    }

    for (let i = 0; i < stage.foodCount; i++) {
      this.spawnFruit();
    }

    if (stage.powerUps.length > 0) {
      this.spawnPowerUp();
    }

    for (let i = 0; i < stage.rivalCount; i++) {
      this.spawnBalancedRival(i);
    }
  }

  private findSafeSpot(minDistFromPlayer: number, edgeMargin = 85): Vec2 {
    const { arenaWidth, arenaHeight } = this.state.stage;
    const p = this.state.player;
    for (let attempt = 0; attempt < 26; attempt++) {
      const x = edgeMargin + this.rng() * (arenaWidth - edgeMargin * 2);
      const y = edgeMargin + this.rng() * (arenaHeight - edgeMargin * 2);
      if (Math.hypot(x - p.x, y - p.y) >= minDistFromPlayer) {
        return { x, y };
      }
    }
    return {
      x: edgeMargin + this.rng() * (arenaWidth - edgeMargin * 2),
      y: edgeMargin + this.rng() * (arenaHeight - edgeMargin * 2),
    };
  }

  private spawnFruit(x?: number, y?: number, isTreat = false): void {
    const pos = x !== undefined && y !== undefined ? { x, y } : this.findSafeSpot(70, 75);
    const kinds = this.state.world.fruits;
    const kind: FruitKind = isTreat ? 'candy' : kinds[Math.floor(this.rng() * kinds.length)];
    const color = isTreat
      ? TREAT_COLORS[Math.floor(this.rng() * TREAT_COLORS.length)]
      : FRUIT_COLORS[kind];

    this.state.foods.push({
      id: this.nextEntityId++,
      x: Math.max(WALL_PADDING, Math.min(this.state.stage.arenaWidth - WALL_PADDING, pos.x)),
      y: Math.max(WALL_PADDING, Math.min(this.state.stage.arenaHeight - WALL_PADDING, pos.y)),
      kind,
      color,
      scoreValue: isTreat ? 5 : 2,
      xpValue: isTreat ? 4 : 2,
      radius: isTreat ? 15 : 14,
      bobPhase: this.rng() * Math.PI * 2,
      isTreat,
    });
  }

  private spawnSeveredChunk(
    x: number,
    y: number,
    color: string,
    outlineColor: string,
    radius: number,
    scatterAngle: number
  ): void {
    const speed = 45 + this.rng() * 75;
    this.state.foods.push({
      id: this.nextEntityId++,
      x: Math.max(WALL_PADDING, Math.min(this.state.stage.arenaWidth - WALL_PADDING, x)),
      y: Math.max(WALL_PADDING, Math.min(this.state.stage.arenaHeight - WALL_PADDING, y)),
      vx: Math.cos(scatterAngle) * speed,
      vy: Math.sin(scatterAngle) * speed,
      kind: 'candy',
      color,
      outlineColor,
      scoreValue: 8,
      xpValue: 5,
      radius: Math.max(12, Math.min(20, radius * 0.72)),
      bobPhase: this.rng() * Math.PI * 2,
      isTreat: true,
      isChunk: true,
      ttl: SEVERED_CHUNK_TTL,
      maxTtl: SEVERED_CHUNK_TTL,
    });
  }

  private spawnPowerUp(): void {
    const enabled = this.state.stage.powerUps;
    if (enabled.length === 0 || this.state.powerUps.length >= 3) return;
    const kind: PowerUpKind = enabled[Math.floor(this.rng() * enabled.length)];
    const pos = this.findSafeSpot(180, 100);
    this.state.powerUps.push({
      id: this.nextEntityId++,
      x: pos.x,
      y: pos.y,
      kind,
      radius: 23,
      bobPhase: this.rng() * Math.PI * 2,
    });
  }

  private spawnBalancedRival(slotHint = 0): void {
    const pLv = this.state.player.snakeLevel;
    const pos = this.findSafeSpot(330, 115);

    const edibleCount = this.state.rivals.filter((r) => r.snakeLevel < pLv).length;
    const dangerCount = this.state.rivals.filter((r) => r.snakeLevel > pLv).length;
    const targetEdible = Math.max(2, Math.ceil(this.state.stage.rivalCount * 0.42));
    const targetDanger = Math.max(2, Math.floor(this.state.stage.rivalCount * 0.34));

    let rivalLevel: number;
    if (edibleCount < targetEdible || slotHint % 3 === 0) {
      const drop = 1 + Math.floor(this.rng() * Math.min(3, Math.max(1, pLv - 1)));
      rivalLevel = Math.max(1, pLv - drop);
    } else if (dangerCount < targetDanger || slotHint % 3 === 1) {
      const boost = 1 + Math.floor(this.rng() * 3);
      rivalLevel = pLv + boost;
    } else {
      rivalLevel = pLv;
    }

    const skin = RIVAL_SKINS[Math.floor(this.rng() * RIVAL_SKINS.length)];
    const angle = this.rng() * Math.PI * 2;
    const rival = this.createSnake(
      `rival-${this.nextEntityId++}`,
      false,
      skin,
      { id: 'none', name: 'None', unlockAtLevel: 1, kind: 'none' },
      pos.x,
      pos.y,
      rivalLevel,
      angle
    );
    rival.speed = this.state.stage.rivalSpeed * (0.9 + this.rng() * 0.22);
    this.state.rivals.push(rival);
  }

  public grantXp(snake: SnakeEntity, xpGain: number, events: EngineEvent[]): boolean {
    snake.xp += xpGain;
    let leveledUp = false;
    while (snake.xp >= snake.xpToNext) {
      snake.xp -= snake.xpToNext;
      snake.snakeLevel += 1;
      snake.xpToNext = xpForNextLevel(snake.snakeLevel);
      snake.targetSegments = Math.min(42, Math.max(snake.targetSegments + 2, computeDesiredSegments(snake.snakeLevel)));
      snake.levelUpTimer = 0.9;
      snake.happyTimer = 0.8;
      leveledUp = true;

      if (snake.isPlayer) {
        this.state.maxSnakeLevel = Math.max(this.state.maxSnakeLevel, snake.snakeLevel);
        this.state.score += 10;
        snake.score = this.state.score;
        this.spawnBurst(snake.x, snake.y, 22, 'star', '#FFD93D');
        this.spawnPopup(snake.x, snake.y - snake.radius - 28, `Lv ${snake.snakeLevel}!`, '#FFD93D', 1.35);
        events.push({ type: 'level_up', newLevel: snake.snakeLevel });
      }
    }
    return leveledUp;
  }

  public step(rawDt: number, steer: SteerInput): EngineEvent[] {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const events: EngineEvent[] = [];

    this.state.elapsed += dt;
    this.updateParticles(dt);
    this.updateSwallows(dt);
    this.updatePopups(dt);
    this.updateFoodPhysics(dt);

    if (this.state.shakeTimer > 0) {
      this.state.shakeTimer = Math.max(0, this.state.shakeTimer - dt);
    }

    if (this.state.status === 'finished') {
      return events;
    }

    if (this.state.eatComboTimer > 0) {
      this.state.eatComboTimer -= dt;
      if (this.state.eatComboTimer <= 0) {
        this.state.eatCombo = 0;
      }
    }

    if (steer.active) {
      this.state.steerIndicator = { x: steer.worldX, y: steer.worldY, alpha: 1 };
    } else {
      this.state.steerIndicator.alpha = Math.max(0, this.state.steerIndicator.alpha - dt * 3.2);
    }

    // 1. Player Dash & steering
    this.updatePlayerDash(dt, Boolean(steer.dash), events);
    this.updatePlayerSteering(dt, steer);
    this.updateSnakeTimers(this.state.player, dt);
    this.moveSnake(this.state.player, dt);

    // 2. Competitive AI rivals
    for (const rival of this.state.rivals) {
      this.updateRivalAI(rival, dt);
      this.updateSnakeTimers(rival, dt);
      this.moveSnake(rival, dt);
    }

    // 3. Mouth anticipation
    this.updateMouthAnticipation(dt);

    // 4. Obstacles
    this.handleObstacles(dt, events);

    // 5. Food, severed chunks & power-ups
    this.handleFoodAndPowerUps(dt, events);

    // 6. Symmetric piece-by-piece Tail Biting, Slicing & Head Gulping!
    this.handleSnakeCombat(events);

    // 7. Arena events & balanced respawns
    this.maintainSpawnsAndEvents(dt, events);

    // 8. Live Leaderboard & Star Milestones
    this.state.player.score = this.state.score;
    this.updateLeaderboard();
    this.checkMilestones(events);

    return events;
  }

  private updateFoodPhysics(dt: number): void {
    const maxW = this.state.stage.arenaWidth - WALL_PADDING;
    const maxH = this.state.stage.arenaHeight - WALL_PADDING;

    for (let i = this.state.foods.length - 1; i >= 0; i--) {
      const f = this.state.foods[i];
      if (f.vx !== undefined && f.vy !== undefined) {
        f.x = Math.max(WALL_PADDING, Math.min(maxW, f.x + f.vx * dt));
        f.y = Math.max(WALL_PADDING, Math.min(maxH, f.y + f.vy * dt));
        f.vx *= 0.88;
        f.vy *= 0.88;
        if (Math.abs(f.vx) < 1 && Math.abs(f.vy) < 1) {
          f.vx = 0;
          f.vy = 0;
        }
      }
      if (f.ttl !== undefined) {
        f.ttl -= dt;
        if (f.ttl <= 0) {
          this.state.foods.splice(i, 1);
        }
      }
    }
  }

  private updatePlayerDash(dt: number, wantDash: boolean, events: EngineEvent[]): void {
    const p = this.state.player;
    const canDash = wantDash && (this.wasDashing ? this.state.dashEnergy > 0.02 : this.state.dashEnergy > 0.14);

    if (canDash) {
      p.isDashing = true;
      this.state.dashEnergy = Math.max(0, this.state.dashEnergy - dt * 0.46);
      if (!this.wasDashing) {
        events.push({ type: 'dash_start' });
      }
    } else {
      p.isDashing = false;
      this.state.dashEnergy = Math.min(1, this.state.dashEnergy + dt * 0.28);
    }
    this.wasDashing = p.isDashing;
  }

  private updatePlayerSteering(dt: number, steer: SteerInput): void {
    const p = this.state.player;
    if (steer.dirX !== undefined && steer.dirY !== undefined && (steer.dirX !== 0 || steer.dirY !== 0)) {
      const targetAngle = Math.atan2(steer.dirY, steer.dirX);
      p.angle = rotateToward(p.angle, targetAngle, 6.5 * dt);
      p.lookX = p.x + Math.cos(targetAngle) * 140;
      p.lookY = p.y + Math.sin(targetAngle) * 140;
      return;
    }

    if (steer.active) {
      const dx = steer.worldX - p.x;
      const dy = steer.worldY - p.y;
      const dist = Math.hypot(dx, dy);
      p.lookX = steer.worldX;
      p.lookY = steer.worldY;
      if (dist > p.radius * 0.8) {
        const targetAngle = Math.atan2(dy, dx);
        p.angle = rotateToward(p.angle, targetAngle, 6.4 * dt);
      }
    } else {
      p.lookX = p.x + Math.cos(p.angle) * 120;
      p.lookY = p.y + Math.sin(p.angle) * 120;
    }
  }

  private updateRivalAI(rival: SnakeEntity, dt: number): void {
    const stage = this.state.stage;
    const allSnakes: SnakeEntity[] = [this.state.player, ...this.state.rivals];

    let fleeX = 0;
    let fleeY = 0;
    let threatenedBySnake = false;
    let hasDanger = false;

    for (const other of allSnakes) {
      if (other.id === rival.id) continue;
      const otherThreatens = canEatHead(other, rival);

      if (otherThreatens) {
        const dx = rival.x - other.x;
        const dy = rival.y - other.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 250 && dist > 1) {
          const weight = (1 - dist / 250) * 1.45;
          fleeX += (dx / dist) * weight;
          fleeY += (dy / dist) * weight;
          threatenedBySnake = true;
          hasDanger = true;
        }
      }
    }

    rival.isPanicked = threatenedBySnake || rival.panicBoostTimer > 0;

    // Wall avoidance
    const margin = 125;
    if (rival.x < margin) {
      fleeX += 1.3;
      hasDanger = true;
    } else if (rival.x > stage.arenaWidth - margin) {
      fleeX -= 1.3;
      hasDanger = true;
    }
    if (rival.y < margin) {
      fleeY += 1.3;
      hasDanger = true;
    } else if (rival.y > stage.arenaHeight - margin) {
      fleeY -= 1.3;
      hasDanger = true;
    }

    rival.aiDashTimer = Math.max(0, rival.aiDashTimer - dt);
    rival.isDashing = false;

    let desiredAngle: number | null = null;
    if (hasDanger && (fleeX !== 0 || fleeY !== 0)) {
      desiredAngle = Math.atan2(fleeY, fleeX);
      if (threatenedBySnake && rival.aiDashTimer <= 0 && this.rng() < 0.035) {
        rival.aiDashTimer = 0.85;
      }
      if (rival.aiDashTimer > 0) rival.isDashing = true;
    } else {
      // Hunt prey (bite tails or chase heads of lower/equal snakes!)
      let bestTarget: Vec2 | null = null;
      let bestPreyDist = 290 + stage.rivalAggression * 170;

      for (const other of allSnakes) {
        if (other.id === rival.id) continue;
        if (other.isPlayer && (other.invulnTimer > 0 || other.shieldTimer > 0)) continue;

        if (canEatHead(rival, other)) {
          // Aim at closer of head or mid-tail!
          const midSeg = other.segments[Math.min(other.segments.length - 1, 2)] ?? other;
          const dHead = Math.hypot(other.x - rival.x, other.y - rival.y);
          const dTail = Math.hypot(midSeg.x - rival.x, midSeg.y - rival.y);
          const d = Math.min(dHead, dTail);
          if (d < bestPreyDist) {
            bestPreyDist = d;
            bestTarget = dTail < dHead ? midSeg : { x: other.x, y: other.y };
          }
        } else if (canBiteBody(rival, other) && other.segments.length > 2) {
          // Equal-level Yellow duel: sneak up behind their tail!
          const tail = other.segments[other.segments.length - 1];
          const d = Math.hypot(tail.x - rival.x, tail.y - rival.y);
          if (d < bestPreyDist * 0.75) {
            bestPreyDist = d;
            bestTarget = tail;
          }
        }
      }

      if (bestTarget) {
        desiredAngle = Math.atan2(bestTarget.y - rival.y, bestTarget.x - rival.x);
        rival.lookX = bestTarget.x;
        rival.lookY = bestTarget.y;
        if (bestPreyDist < 195 && stage.rivalAggression > 0.45) {
          rival.isDashing = true;
        }
      } else {
        // Prioritize fallen severed snake chunks & glowing candy treats!
        let bestFood: FoodItem | null = null;
        let bestScore = Infinity;
        for (const f of this.state.foods) {
          const d = Math.hypot(f.x - rival.x, f.y - rival.y);
          const weight = f.isChunk ? 0.35 : f.isTreat ? 0.5 : 1;
          const score = d * weight;
          if (score < bestScore && d < 420) {
            bestScore = score;
            bestFood = f;
          }
        }
        if (bestFood) {
          desiredAngle = Math.atan2(bestFood.y - rival.y, bestFood.x - rival.x);
          rival.lookX = bestFood.x;
          rival.lookY = bestFood.y;
        } else {
          rival.aiTurnTimer -= dt;
          if (rival.aiTurnTimer <= 0) {
            rival.aiTurnTimer = 0.9 + this.rng() * 1.6;
            rival.aiWanderAngle = rival.angle + (this.rng() - 0.5) * 1.7;
          }
          desiredAngle = rival.aiWanderAngle;
          rival.lookX = rival.x + Math.cos(desiredAngle) * 100;
          rival.lookY = rival.y + Math.sin(desiredAngle) * 100;
        }
      }
    }

    if (desiredAngle !== null) {
      rival.angle = rotateToward(rival.angle, desiredAngle, 4.2 * dt);
    }
  }

  private updateMouthAnticipation(dt: number): void {
    const allSnakes: SnakeEntity[] = [this.state.player, ...this.state.rivals];

    for (const snake of allSnakes) {
      let targetOpen = 0;

      // Open mouth wide when close to ANY biteable snake head OR tail segment!
      for (const other of allSnakes) {
        if (other.id === snake.id) continue;
        if (!canBiteBody(snake, other) && !canEatHead(snake, other)) continue;

        let minD = Math.hypot(other.x - snake.x, other.y - snake.y);
        for (let s = 1; s < other.segments.length; s += 2) {
          const seg = other.segments[s];
          const d = Math.hypot(seg.x - snake.x, seg.y - snake.y);
          if (d < minD) minD = d;
        }
        if (minD < 185) {
          targetOpen = Math.max(targetOpen, 1 - minD / 210);
        }
      }

      // Open mouth near yummy fruits or severed chunks
      for (const food of this.state.foods) {
        const dist = Math.hypot(food.x - snake.x, food.y - snake.y);
        if (dist < 105) {
          targetOpen = Math.max(targetOpen, (1 - dist / 115) * 0.78);
        }
      }

      if (snake.chompAnimTimer > 0) {
        targetOpen = 1;
      }

      snake.mouthOpen += (targetOpen - snake.mouthOpen) * Math.min(1, dt * 15);
    }
  }

  private updateSnakeTimers(snake: SnakeEntity, dt: number): void {
    snake.invulnTimer = Math.max(0, snake.invulnTimer - dt);
    snake.bodyBiteCooldown = Math.max(0, snake.bodyBiteCooldown - dt);
    snake.panicBoostTimer = Math.max(0, snake.panicBoostTimer - dt);
    snake.speedTimer = Math.max(0, snake.speedTimer - dt);
    snake.magnetTimer = Math.max(0, snake.magnetTimer - dt);
    snake.shieldTimer = Math.max(0, snake.shieldTimer - dt);
    snake.hurtFlashTimer = Math.max(0, snake.hurtFlashTimer - dt);
    snake.chompAnimTimer = Math.max(0, snake.chompAnimTimer - dt);
    snake.happyTimer = Math.max(0, snake.happyTimer - dt);
    snake.levelUpTimer = Math.max(0, snake.levelUpTimer - dt);
    snake.radius = computeSnakeRadius(snake.snakeLevel, snake.xp / Math.max(1, snake.xpToNext));

    for (let i = snake.bellyBulges.length - 1; i >= 0; i--) {
      snake.bellyBulges[i].progress += dt * 1.45;
      if (snake.bellyBulges[i].progress >= 1.1) {
        snake.bellyBulges.splice(i, 1);
      }
    }
  }

  private moveSnake(snake: SnakeEntity, dt: number): void {
    let puddleFactor = 1;
    for (const obs of this.state.obstacles) {
      if (obs.kind === 'puddle') {
        if (Math.hypot(snake.x - obs.x, snake.y - obs.y) < obs.radius + snake.radius * 0.5) {
          puddleFactor = 0.6;
          break;
        }
      }
    }

    const boostFactor =
      snake.speedTimer > 0
        ? 1.52
        : snake.panicBoostTimer > 0
          ? 1.32
          : snake.isDashing
            ? snake.isPlayer
              ? 1.58
              : 1.24
            : 1;
    const speed = snake.speed * boostFactor * puddleFactor;

    snake.x += Math.cos(snake.angle) * speed * dt;
    snake.y += Math.sin(snake.angle) * speed * dt;

    // Gentle bouncy walls
    const minX = WALL_PADDING + snake.radius * 0.5;
    const maxX = this.state.stage.arenaWidth - WALL_PADDING - snake.radius * 0.5;
    const minY = WALL_PADDING + snake.radius * 0.5;
    const maxY = this.state.stage.arenaHeight - WALL_PADDING - snake.radius * 0.5;

    if (snake.x < minX) {
      snake.x = minX;
      snake.angle = normalizeAngle(Math.PI - snake.angle);
    } else if (snake.x > maxX) {
      snake.x = maxX;
      snake.angle = normalizeAngle(Math.PI - snake.angle);
    }
    if (snake.y < minY) {
      snake.y = minY;
      snake.angle = normalizeAngle(-snake.angle);
    } else if (snake.y > maxY) {
      snake.y = maxY;
      snake.angle = normalizeAngle(-snake.angle);
    }

    const desiredCount = Math.max(1, Math.min(42, snake.targetSegments));
    const spacing = snake.radius * 0.62;

    if (snake.segments.length === 0) {
      snake.segments.push({ x: snake.x, y: snake.y });
    } else {
      snake.segments[0].x = snake.x;
      snake.segments[0].y = snake.y;
    }

    for (let i = 1; i < snake.segments.length; i++) {
      const prev = snake.segments[i - 1];
      const curr = snake.segments[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0001) {
        curr.x = prev.x + (dx / dist) * spacing;
        curr.y = prev.y + (dy / dist) * spacing;
      }
    }

    while (snake.segments.length < desiredCount) {
      const last = snake.segments[snake.segments.length - 1];
      snake.segments.push({ x: last.x, y: last.y });
    }
    while (snake.segments.length > desiredCount) {
      snake.segments.pop();
    }
  }

  private handleObstacles(dt: number, events: EngineEvent[]): void {
    const allSnakes: SnakeEntity[] = [this.state.player, ...this.state.rivals];

    for (let idx = this.state.obstacles.length - 1; idx >= 0; idx--) {
      const obs = this.state.obstacles[idx];
      if (obs.wobble > 0) {
        obs.wobble = Math.max(0, obs.wobble - dt * 3.5);
      }

      if (obs.kind === 'pinata' && obs.respawnTimer > 0) {
        obs.respawnTimer -= dt;
        if (obs.respawnTimer <= 0) {
          const pos = this.findSafeSpot(240, 110);
          obs.x = pos.x;
          obs.y = pos.y;
          obs.wobble = 1;
        }
        continue;
      }

      if (obs.kind === 'mushroom') {
        for (const snake of allSnakes) {
          const dx = snake.x - obs.x;
          const dy = snake.y - obs.y;
          const dist = Math.hypot(dx, dy);
          const minDist = obs.radius + snake.radius;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            snake.x = obs.x + nx * (minDist + 6);
            snake.y = obs.y + ny * (minDist + 6);
            snake.angle = Math.atan2(ny, nx);
            obs.wobble = 1;
            if (snake.isPlayer) {
              this.spawnBurst(obs.x + nx * obs.radius, obs.y + ny * obs.radius, 9, 'star');
              events.push({ type: 'bounce' });
            }
          }
        }
      } else if (obs.kind === 'pinata') {
        for (const snake of allSnakes) {
          if (Math.hypot(snake.x - obs.x, snake.y - obs.y) < obs.radius + snake.radius) {
            const isMega = Boolean(obs.isMega);
            const treatCount = isMega ? 18 : 10;
            for (let i = 0; i < treatCount; i++) {
              const a = (Math.PI * 2 * i) / treatCount + this.rng() * 0.3;
              const r = 34 + this.rng() * (isMega ? 90 : 62);
              this.spawnFruit(obs.x + Math.cos(a) * r, obs.y + Math.sin(a) * r, true);
            }
            this.spawnBurst(obs.x, obs.y, isMega ? 36 : 24, 'confetti');
            snake.chompAnimTimer = 0.32;
            snake.bellyBulges.push({ progress: 0, strength: 0.4 });
            if (snake.isPlayer) {
              const pts = isMega ? 30 : 12;
              this.state.score += pts;
              this.grantXp(snake, isMega ? 10 : 5, events);
              this.triggerShake(0.16, isMega ? 9 : 6);
              this.spawnPopup(obs.x, obs.y - 24, `+${pts}`, '#FF7EB6', isMega ? 1.4 : 1.15);
              events.push({ type: 'pinata_pop', x: obs.x, y: obs.y, mega: isMega });
            }
            if (isMega) {
              this.state.obstacles.splice(idx, 1);
            } else {
              obs.respawnTimer = 11;
            }
            break;
          }
        }
      }
    }
  }

  private handleFoodAndPowerUps(dt: number, events: EngineEvent[]): void {
    const p = this.state.player;
    const allSnakes: SnakeEntity[] = [p, ...this.state.rivals];

    if (p.magnetTimer > 0) {
      for (const food of this.state.foods) {
        const dx = p.x - food.x;
        const dy = p.y - food.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 265 && dist > 1) {
          const pull = 390 * dt;
          food.x += (dx / dist) * pull;
          food.y += (dy / dist) * pull;
        }
      }
    }

    for (let i = this.state.foods.length - 1; i >= 0; i--) {
      const food = this.state.foods[i];
      for (const snake of allSnakes) {
        const eatReach = snake.radius + food.radius + (snake.isPlayer ? 10 : 3);
        if (Math.hypot(snake.x - food.x, snake.y - food.y) < eatReach) {
          snake.chompAnimTimer = food.isChunk ? 0.28 : 0.22;
          snake.score += food.scoreValue;

          // Eating food/chunks regrows bitten tail back up toward current level's full length!
          const fullLen = computeDesiredSegments(snake.snakeLevel);
          if (snake.targetSegments < fullLen) {
            snake.targetSegments = Math.min(fullLen, snake.targetSegments + (food.isChunk ? 2 : 1));
          }

          if (food.isTreat || food.isChunk) {
            snake.bellyBulges.push({ progress: 0, strength: food.isChunk ? 0.36 : 0.26 });
          }

          this.state.swallows.push({
            startX: food.x,
            startY: food.y,
            targetSnakeId: snake.id,
            color: food.color,
            outlineColor: food.outlineColor ?? '#FFFFFF',
            radius: food.radius,
            isRival: false,
            elapsed: 0,
            duration: 0.14,
          });

          this.spawnBurst(
            food.x,
            food.y,
            food.isChunk ? 10 : food.isTreat ? 8 : 5,
            food.isTreat ? 'star' : 'circle',
            food.color
          );

          if (snake.isPlayer) {
            this.state.score += food.scoreValue;
            this.state.eatCombo = Math.min(8, this.state.eatCombo + 1);
            this.state.eatComboTimer = 1.4;
            if (food.isChunk) {
              this.spawnPopup(food.x, food.y - 16, `+${food.scoreValue}`, '#52E07A', 1.05);
            } else if (food.isTreat) {
              this.spawnPopup(food.x, food.y - 14, `+${food.scoreValue}`, '#FFD93D', 0.95);
            }
            this.grantXp(snake, food.xpValue, events);
            events.push({ type: 'eat_fruit', combo: this.state.eatCombo });
          } else {
            this.grantXp(snake, food.xpValue, events);
          }

          this.state.foods.splice(i, 1);
          break;
        }
      }
    }

    for (let i = this.state.powerUps.length - 1; i >= 0; i--) {
      const item = this.state.powerUps[i];
      if (Math.hypot(p.x - item.x, p.y - item.y) < p.radius + item.radius + 10) {
        if (item.kind === 'speed') p.speedTimer = 6;
        if (item.kind === 'magnet') p.magnetTimer = 7;
        if (item.kind === 'shield') p.shieldTimer = 6.5;
        p.chompAnimTimer = 0.3;
        p.happyTimer = 0.6;
        this.spawnBurst(item.x, item.y, 20, 'star');
        events.push({ type: 'powerup', kind: item.kind });
        this.state.powerUps.splice(i, 1);
      }
    }
  }

  private handleSnakeCombat(events: EngineEvent[]): void {
    const deadRivalIds = new Set<string>();
    const allSnakes: SnakeEntity[] = [this.state.player, ...this.state.rivals];

    for (let i = 0; i < allSnakes.length; i++) {
      const a = allSnakes[i];
      if (deadRivalIds.has(a.id)) continue;

      for (let j = i + 1; j < allSnakes.length; j++) {
        const b = allSnakes[j];
        if (deadRivalIds.has(b.id)) continue;
        if (this.state.status === 'finished') return;

        this.resolvePairCombat(a, b, deadRivalIds, events);
        if (deadRivalIds.has(a.id)) break;
      }
    }

    if (deadRivalIds.size > 0) {
      this.state.rivals = this.state.rivals.filter((r) => !deadRivalIds.has(r.id));
      for (let k = 0; k < deadRivalIds.size; k++) {
        this.state.pendingRivalRespawns.push(2.2 + this.rng() * 1.5);
      }
    }
  }

  private resolvePairCombat(
    a: SnakeEntity,
    b: SnakeEntity,
    deadRivalIds: Set<string>,
    events: EngineEvent[]
  ): void {
    const headDist = Math.hypot(a.x - b.x, a.y - b.y);
    const headTouch = headDist < a.radius + b.radius * 0.88;

    const hitAOnB = this.findClosestBodyHit(a, b);
    const hitBOnA = this.findClosestBodyHit(b, a);

    // 1. Genuine Head-to-Head (direct head overlap OR closer to head than body, or 1-segment head-only snake!)
    const directHeadOverlap = headDist < (a.radius + b.radius) * 0.62;
    const isGenuineHeadEncounter =
      directHeadOverlap ||
      (headTouch &&
        (b.segments.length <= 1 || headDist <= hitAOnB.dist * 1.15) &&
        (a.segments.length <= 1 || headDist <= hitBOnA.dist * 1.15));

    if (isGenuineHeadEncounter) {
      if (canEatHead(a, b)) {
        this.eatSnakeHead(a, b, deadRivalIds, events);
        return;
      }
      if (canEatHead(b, a)) {
        this.eatSnakeHead(b, a, deadRivalIds, events);
        return;
      }
      // Equal level (Yellow) head-to-head -> playful boing bounce!
      const away = Math.atan2(a.y - b.y, a.x - b.x);
      a.angle = away;
      b.angle = normalizeAngle(away + Math.PI);
      a.x += Math.cos(away) * 16;
      a.y += Math.sin(away) * 16;
      b.x -= Math.cos(away) * 16;
      b.y -= Math.sin(away) * 16;
      if (a.isPlayer || b.isPlayer) {
        this.spawnBurst((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 8, 'star', '#FFD93D');
        events.push({ type: 'bounce' });
      }
      return;
    }

    // 2. A's mouth hits B's body segment (index >= 1)
    if (hitAOnB.index >= 1) {
      if (canBiteBody(a, b)) {
        if (b.bodyBiteCooldown <= 0) {
          this.biteSnakeBody(a, b, hitAOnB.index, events);
        }
      } else {
        // Smaller snake bumps into bigger snake's body -> harmless boing bounce!
        this.bounceOffBody(a, b.segments[hitAOnB.index], events);
      }
    }

    // 3. Symmetric: B's mouth hits A's body segment (index >= 1)
    if (hitBOnA.index >= 1 && !deadRivalIds.has(a.id) && !deadRivalIds.has(b.id)) {
      if (canBiteBody(b, a)) {
        if (a.bodyBiteCooldown <= 0) {
          this.biteSnakeBody(b, a, hitBOnA.index, events);
        }
      } else {
        this.bounceOffBody(b, a.segments[hitBOnA.index], events);
      }
    }
  }

  private findClosestBodyHit(
    biter: SnakeEntity,
    victim: SnakeEntity
  ): { index: number; dist: number } {
    let bestIdx = -1;
    let bestDist = Infinity;
    const reach = biter.radius * 0.92 + victim.radius * 0.84;

    for (let i = 1; i < victim.segments.length; i++) {
      const seg = victim.segments[i];
      const d = Math.hypot(biter.x - seg.x, biter.y - seg.y);
      if (d < reach && d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return { index: bestIdx, dist: bestDist };
  }

  private bounceOffBody(snake: SnakeEntity, seg: Vec2, events: EngineEvent[]): void {
    const away = Math.atan2(snake.y - seg.y, snake.x - seg.x);
    snake.angle = away;
    snake.x = Math.max(
      WALL_PADDING + snake.radius,
      Math.min(this.state.stage.arenaWidth - WALL_PADDING - snake.radius, snake.x + Math.cos(away) * 14)
    );
    snake.y = Math.max(
      WALL_PADDING + snake.radius,
      Math.min(this.state.stage.arenaHeight - WALL_PADDING - snake.radius, snake.y + Math.sin(away) * 14)
    );
    if (snake.isPlayer) {
      events.push({ type: 'bounce' });
    }
  }

  private biteSnakeBody(
    biter: SnakeEntity,
    victim: SnakeEntity,
    hitIdx: number,
    events: EngineEvent[]
  ): void {
    const seg = victim.segments[hitIdx];
    const segColor = victim.skin.bodyColors[hitIdx % victim.skin.bodyColors.length];

    // 1. Biter swallows the bitten segment right into its mouth!
    biter.chompAnimTimer = 0.34;
    biter.bellyBulges.push({ progress: 0, strength: 0.44 });
    this.state.swallows.push({
      startX: seg.x,
      startY: seg.y,
      targetSnakeId: biter.id,
      color: segColor,
      outlineColor: victim.skin.outlineColor,
      radius: victim.radius * 0.82,
      isRival: false,
      elapsed: 0,
      duration: 0.16,
    });

    // 2. Tail Slice! Any segments BEHIND hitIdx detach onto the ground as glowing severed chunks!
    const slicedCount = Math.max(0, victim.segments.length - 1 - hitIdx);
    for (let i = hitIdx + 1; i < victim.segments.length; i++) {
      const tailSeg = victim.segments[i];
      const chunkColor = victim.skin.bodyColors[i % victim.skin.bodyColors.length];
      const taper = Math.max(0.55, 1 - (i / victim.segments.length) * 0.42);
      const scatterAngle = this.rng() * Math.PI * 2;
      this.spawnSeveredChunk(
        tailSeg.x,
        tailSeg.y,
        chunkColor,
        victim.skin.outlineColor,
        victim.radius * taper,
        scatterAngle
      );
    }

    const totalLost = victim.segments.length - hitIdx;

    // 3. Victim stays ALIVE with its front half (Head + remaining segments 0..hitIdx-1)!
    victim.segments = victim.segments.slice(0, hitIdx);
    victim.targetSegments = Math.max(1, victim.segments.length);
    victim.bodyBiteCooldown = BODY_BITE_COOLDOWN;
    victim.hurtFlashTimer = 0.38;
    victim.panicBoostTimer = 0.38;
    victim.isPanicked = true;

    // 4. Victim's Snake Level drops dynamically to match remaining body length!
    const prevLevel = victim.snakeLevel;
    const newLevel = Math.min(prevLevel, levelForSegments(victim.targetSegments));
    if (newLevel < prevLevel) {
      victim.snakeLevel = newLevel;
      victim.xpToNext = xpForNextLevel(newLevel);
      victim.xp = Math.min(victim.xp, victim.xpToNext - 1);
      if (biter.isPlayer || victim.isPlayer) {
        this.spawnPopup(
          victim.x,
          victim.y - victim.radius - 26,
          `Lv ${newLevel}`,
          '#FF8A65',
          1.05
        );
      }
    }

    this.spawnBurst(seg.x, seg.y, slicedCount > 0 ? 16 : 9, 'star', segColor);

    // 5. Reward biter!
    const points = slicedCount > 0 ? 12 : 8;
    const xpGain = slicedCount > 0 ? 6 : 4;
    biter.score += points;

    const fullLen = computeDesiredSegments(biter.snakeLevel);
    if (biter.targetSegments < fullLen) {
      biter.targetSegments = Math.min(fullLen, biter.targetSegments + 1);
    }

    if (biter.isPlayer) {
      this.state.score += points;
      this.triggerShake(0.11, slicedCount > 0 ? 6.5 : 4);
      this.spawnPopup(
        seg.x,
        seg.y - 18,
        slicedCount > 0 ? `SLICE! +${points}` : `CHOMP! +${points}`,
        slicedCount > 0 ? '#FFD93D' : '#52E07A',
        slicedCount > 0 ? 1.2 : 1.05
      );
      this.grantXp(biter, xpGain, events);
      events.push({ type: 'bite_segment', x: seg.x, y: seg.y, slicedCount, points });
    } else {
      this.grantXp(biter, xpGain, events);
    }

    // 6. Symmetric feedback when OUR tail gets bitten (Hearts stay intact!)
    if (victim.isPlayer) {
      this.triggerShake(0.14, 6.5);
      this.spawnPopup(
        seg.x,
        seg.y - 18,
        slicedCount > 0 ? 'TAIL SLICED!' : 'CHOMPED!',
        '#FF6B6B',
        1.12
      );
      events.push({ type: 'tail_bitten', lostSegments: totalLost, newLevel: victim.snakeLevel });
    }
  }

  private eatSnakeHead(
    eater: SnakeEntity,
    victim: SnakeEntity,
    deadRivalIds: Set<string>,
    events: EngineEvent[]
  ): void {
    if (victim.isPlayer) {
      this.damagePlayerHead(eater, events);
      return;
    }

    // Rival's HEAD is actually eaten -> GULP! Defeated!
    eater.chompAnimTimer = 0.45;
    eater.happyTimer = 0.8;
    eater.bellyBulges.push({ progress: 0, strength: 0.6 });

    this.state.swallows.push({
      startX: victim.x,
      startY: victim.y,
      targetSnakeId: eater.id,
      color: victim.skin.bodyColors[0],
      outlineColor: victim.skin.outlineColor,
      radius: victim.radius,
      isRival: true,
      elapsed: 0,
      duration: 0.24,
    });

    // Any remaining body segments behind the eaten head detach onto the ground as severed chunks!
    for (let i = 1; i < victim.segments.length; i++) {
      const seg = victim.segments[i];
      const chunkColor = victim.skin.bodyColors[i % victim.skin.bodyColors.length];
      const taper = Math.max(0.55, 1 - (i / victim.segments.length) * 0.42);
      this.spawnSeveredChunk(
        seg.x,
        seg.y,
        chunkColor,
        victim.skin.outlineColor,
        victim.radius * taper,
        this.rng() * Math.PI * 2
      );
    }

    this.spawnBurst(victim.x, victim.y, 28, 'confetti');

    const xpReward = 10 + victim.snakeLevel * 5;
    const scoreReward = 25 + victim.snakeLevel * 15;
    eater.score += scoreReward;

    const fullLen = computeDesiredSegments(eater.snakeLevel);
    if (eater.targetSegments < fullLen) {
      eater.targetSegments = Math.min(fullLen, eater.targetSegments + 2);
    }

    if (eater.isPlayer) {
      this.state.score += scoreReward;
      this.state.rivalsPopped += 1;
      this.triggerShake(0.18, 8);
      this.spawnPopup(victim.x, victim.y - 22, `GULP! +${scoreReward}`, '#52E07A', 1.3);
      this.grantXp(eater, xpReward, events);
      events.push({ type: 'eat_rival', x: victim.x, y: victim.y, points: scoreReward });
    } else {
      this.grantXp(eater, xpReward, events);
    }

    deadRivalIds.add(victim.id);
  }

  private damagePlayerHead(attacker: SnakeEntity, events: EngineEvent[]): void {
    const p = this.state.player;
    if (p.invulnTimer > 0 || p.shieldTimer > 0) return;

    attacker.chompAnimTimer = 0.4;
    attacker.bellyBulges.push({ progress: 0, strength: 0.5 });

    this.state.hearts = Math.max(0, this.state.hearts - 1);
    this.triggerShake(0.24, 10);
    this.spawnBurst(p.x, p.y, 20, 'star', '#FF595E');

    if (this.state.hearts <= 0) {
      this.state.status = 'finished';
      this.spawnBurst(p.x, p.y, 34, 'confetti');
      events.push({ type: 'bump', heartsLeft: 0 });
      events.push({
        type: 'run_end',
        score: this.state.score,
        stars: this.state.starsEarned,
        maxSnakeLevel: this.state.maxSnakeLevel,
        rivalsPopped: this.state.rivalsPopped,
      });
      return;
    }

    // Still has hearts left! Gentle bounce + 2.6s golden protective shield
    p.invulnTimer = 2.6;
    p.hurtFlashTimer = 0.55;
    const away = Math.atan2(p.y - attacker.y, p.x - attacker.x);
    p.angle = away;
    p.x = Math.max(
      WALL_PADDING + p.radius,
      Math.min(this.state.stage.arenaWidth - WALL_PADDING - p.radius, p.x + Math.cos(away) * 36)
    );
    p.y = Math.max(
      WALL_PADDING + p.radius,
      Math.min(this.state.stage.arenaHeight - WALL_PADDING - p.radius, p.y + Math.sin(away) * 36)
    );

    this.spawnPopup(p.x, p.y - p.radius - 24, 'BOING!', '#FF8A65', 1.2);
    events.push({ type: 'bump', heartsLeft: this.state.hearts });
  }

  private maintainSpawnsAndEvents(dt: number, events: EngineEvent[]): void {
    const regularFoodCount = this.state.foods.filter((f) => !f.isTreat && !f.isChunk).length;
    if (regularFoodCount < this.state.stage.foodCount) {
      this.spawnFruit();
    }

    if (this.state.foods.length > this.state.stage.foodCount + 65) {
      const idx = this.state.foods.findIndex((f) => f.isTreat && !f.isChunk);
      if (idx >= 0) this.state.foods.splice(idx, 1);
    }

    if (this.state.stage.powerUps.length > 0) {
      this.state.powerUpSpawnTimer -= dt;
      if (this.state.powerUpSpawnTimer <= 0) {
        this.spawnPowerUp();
        this.state.powerUpSpawnTimer = 6.5 + this.rng() * 3.5;
      }
    }

    for (let i = this.state.pendingRivalRespawns.length - 1; i >= 0; i--) {
      this.state.pendingRivalRespawns[i] -= dt;
      if (this.state.pendingRivalRespawns[i] <= 0) {
        this.state.pendingRivalRespawns.splice(i, 1);
        if (this.state.rivals.length < this.state.stage.rivalCount) {
          this.spawnBalancedRival(this.state.rivals.length);
        }
      }
    }

    this.state.arenaEventTimer -= dt;
    if (this.state.arenaEventTimer <= 0) {
      this.state.arenaEventTimer = this.state.stage.eventInterval;
      const cycle: ArenaEventKind[] = ['candy_rain', 'mega_pinata', 'power_drop'];
      const kind = cycle[this.eventCycleIndex % cycle.length];
      this.eventCycleIndex++;
      this.triggerArenaEvent(kind, events);
    }
  }

  private triggerArenaEvent(kind: ArenaEventKind, events: EngineEvent[]): void {
    const p = this.state.player;
    if (kind === 'candy_rain') {
      for (let i = 0; i < 16; i++) {
        const angle = this.rng() * Math.PI * 2;
        const dist = 110 + this.rng() * 340;
        this.spawnFruit(p.x + Math.cos(angle) * dist, p.y + Math.sin(angle) * dist, true);
      }
      this.spawnPopup(p.x, p.y - 68, '🍬 CANDY RAIN!', '#FF7EB6', 1.35);
    } else if (kind === 'mega_pinata') {
      const hasMega = this.state.obstacles.some((o) => o.isMega);
      if (!hasMega) {
        const angle = this.rng() * Math.PI * 2;
        const dist = 260 + this.rng() * 140;
        const x = Math.max(120, Math.min(this.state.stage.arenaWidth - 120, p.x + Math.cos(angle) * dist));
        const y = Math.max(120, Math.min(this.state.stage.arenaHeight - 120, p.y + Math.sin(angle) * dist));
        this.state.obstacles.push({
          id: this.nextEntityId++,
          x,
          y,
          kind: 'pinata',
          radius: 44,
          wobble: 1,
          respawnTimer: 0,
          isMega: true,
        });
        this.spawnBurst(x, y, 18, 'star', '#FFD93D');
        this.spawnPopup(p.x, p.y - 68, '🎉 MEGA PIÑATA!', '#FFD93D', 1.35);
      }
    } else {
      this.spawnPowerUp();
      this.spawnPowerUp();
      this.spawnPopup(p.x, p.y - 68, '⭐ POWER BONUS!', '#4D96FF', 1.3);
    }
    events.push({ type: 'arena_event', kind });
  }

  private updateLeaderboard(): void {
    const entries: LeaderboardEntry[] = [this.state.player, ...this.state.rivals].map((s) => ({
      id: s.id,
      isPlayer: s.isPlayer,
      color: s.skin.bodyColors[0],
      snakeLevel: s.snakeLevel,
      score: s.score,
    }));

    entries.sort((a, b) => {
      if (b.snakeLevel !== a.snakeLevel) return b.snakeLevel - a.snakeLevel;
      return b.score - a.score;
    });

    this.state.leaderboard = entries.slice(0, 3);
    this.state.kingSnakeId = entries[0]?.id ?? 'player';
  }

  private checkMilestones(events: EngineEvent[]): void {
    const newStars = computeStarsForScore(this.state.score, this.state.stage.starThresholds);
    if (newStars > this.state.starsEarned) {
      const prevStars = this.state.starsEarned;
      this.state.starsEarned = newStars;
      const unlockedNextStage = prevStars === 0 && newStars >= 1 && this.state.stage.id < TOTAL_SNAKE_LEVELS;
      this.spawnBurst(this.state.player.x, this.state.player.y, 32, 'confetti');
      events.push({ type: 'milestone', stars: newStars, unlockedNextStage });
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.state.shakeTimer = Math.max(this.state.shakeTimer, duration);
    this.state.shakeIntensity = Math.max(this.state.shakeIntensity, intensity);
  }

  private spawnPopup(x: number, y: number, text: string, color: string, scale = 1): void {
    this.state.floatingPopups.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
    if (this.state.floatingPopups.length > 26) {
      this.state.floatingPopups.shift();
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    shape: Particle['shape'],
    fixedColor?: string
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 60 + this.rng() * 195;
      const maxLife = 0.45 + this.rng() * 0.48;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: shape === 'confetti' ? 6 + this.rng() * 4.5 : 4 + this.rng() * 4.5,
        color: fixedColor ?? TREAT_COLORS[Math.floor(this.rng() * TREAT_COLORS.length)],
        life: maxLife,
        maxLife,
        shape,
        rotation: this.rng() * Math.PI * 2,
        vRot: (this.rng() - 0.5) * 9,
      });
    }
    if (this.state.particles.length > 220) {
      this.state.particles.splice(0, this.state.particles.length - 220);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const pt = this.state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.rotation += pt.vRot * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.state.particles.splice(i, 1);
      }
    }
  }

  private updateSwallows(dt: number): void {
    for (let i = this.state.swallows.length - 1; i >= 0; i--) {
      const sw = this.state.swallows[i];
      sw.elapsed += dt;
      if (sw.elapsed >= sw.duration) {
        this.state.swallows.splice(i, 1);
      }
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.state.floatingPopups.length - 1; i >= 0; i--) {
      const pop = this.state.floatingPopups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) {
        this.state.floatingPopups.splice(i, 1);
      }
    }
  }
}
