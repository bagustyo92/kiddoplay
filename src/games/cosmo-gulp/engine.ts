/**
 * Pure deterministic 60Hz game simulation & active-zone lite-physics engine
 * for Cosmo Gulp. Zero DOM imports, zero Three.js imports.
 */

import {
  COSMO_GULP_CHAPTER_BY_ID,
  PROP_ARCHETYPE_SPECS,
  TIER_RADIUS_THRESHOLDS,
} from './catalog';
import { buildLevelLayout, createSeededRng } from './levels';
import { SpatialHash2D } from './spatialHash';
import {
  MAX_ACTIVE_PHYSICS_PROPS,
  TUTORIAL_REWARD_COINS,
  type AlienRingEntity,
  type CosmoGulpEvent,
  type CosmoGulpInput,
  type CosmoGulpMatchConfig,
  type CosmoGulpState,
  type PropArchetypeId,
  type PropBehavior,
  type PropInstance,
} from './types';

const MASS_TIER_2 = 28;
const MASS_TIER_3 = 115;
const MASS_TIER_4 = 320;
const MASS_TIER_5 = 620;
const MAX_RING_RADIUS = 10.5;
const MAX_WOBBLING_ACTIVE_SLOTS = 14;

/** Smooth, strictly increasing mass -> ring radius curve matching exact tier gates. */
export function computeRadiusForMass(mass: number): number {
  const m = mass > 0 ? mass : 0;
  const [r1, r2, r3, r4, r5] = TIER_RADIUS_THRESHOLDS;
  if (m <= MASS_TIER_2) {
    return r1 + ((r2 - r1) * m) / MASS_TIER_2;
  }
  if (m <= MASS_TIER_3) {
    return r2 + ((r3 - r2) * (m - MASS_TIER_2)) / (MASS_TIER_3 - MASS_TIER_2);
  }
  if (m <= MASS_TIER_4) {
    return r3 + ((r4 - r3) * (m - MASS_TIER_3)) / (MASS_TIER_4 - MASS_TIER_3);
  }
  if (m <= MASS_TIER_5) {
    return r4 + ((r5 - r4) * (m - MASS_TIER_4)) / (MASS_TIER_5 - MASS_TIER_4);
  }
  return Math.min(MAX_RING_RADIUS, r5 + 0.08 * Math.sqrt(m - MASS_TIER_5));
}

function computeTierForRadius(radius: number): 1 | 2 | 3 | 4 | 5 {
  if (radius >= TIER_RADIUS_THRESHOLDS[4]) return 5;
  if (radius >= TIER_RADIUS_THRESHOLDS[3]) return 4;
  if (radius >= TIER_RADIUS_THRESHOLDS[2]) return 3;
  if (radius >= TIER_RADIUS_THRESHOLDS[1]) return 2;
  return 1;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export class CosmoGulpEngine {
  readonly state: CosmoGulpState;

  private readonly spatialHash = new SpatialHash2D(5);
  private readonly rng: () => number;
  private readonly slotUsed: boolean[] = new Array(MAX_ACTIVE_PHYSICS_PROPS).fill(false);
  private readonly queryBuf: number[] = [];
  private readonly nudgeBuf: number[] = [];
  private readonly aiQueryBuf: number[] = [];
  private readonly ringBoingCooldowns: number[] = [];
  private readonly aiTargetIds: number[] = [];
  private readonly aiRetargetTimers: number[] = [];
  private readonly nearRingPropIds = new Set<number>();
  private dominoEventCooldown = 0;
  private nextPropId = 0;
  private readonly hasLandmark: boolean;
  private readonly chapterPalette: readonly number[];

  constructor(config: CosmoGulpMatchConfig) {
    const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
    this.chapterPalette = chapter.propPalette;
    this.rng = createSeededRng((config.seed || 1600) ^ 0x9e3779b9);

    const layout = buildLevelLayout(config);
    this.hasLandmark = layout.props.some((p) => p.behavior === 'landmark');

    let totalSwallowable = 0;
    let relicsTotal = 0;
    let maxId = -1;
    for (let i = 0; i < layout.props.length; i++) {
      const p = layout.props[i];
      if (p.id > maxId) maxId = p.id;
      if (p.behavior !== 'speed-pad') {
        totalSwallowable++;
      }
      if (p.behavior === 'relic') {
        relicsTotal++;
      }
      this.spatialHash.insert(p.id, p.x, p.z, Math.max(0.5, p.footprint * 0.5));
    }
    this.nextPropId = maxId + 1;

    for (let i = 0; i < layout.rings.length; i++) {
      this.ringBoingCooldowns.push(0);
      this.aiTargetIds.push(-1);
      this.aiRetargetTimers.push(0);
    }

    this.state = {
      config: { ...config },
      worldRadius: layout.worldRadius,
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
      relicsFound: 0,
      relicsTotal,
      totalSwallowableProps: totalSwallowable,
      swallowedProps: 0,
      landmarkSwallowed: false,
      goalPropCount: layout.goalPropCount,
      star2Score: layout.star2Score,
      star3Score: layout.star3Score,
      rings: layout.rings,
      gates: layout.gates,
      props: layout.props,
      activePropIds: [],
      staticPropsDirty: true,
      events: [],
    };
  }

  getPlayerRing(): AlienRingEntity {
    return this.state.rings[0];
  }

  getProgressPercent(): number {
    const s = this.state;
    if (s.config.mode === 'tutorial') {
      if (s.finished) return 100;
      return Math.round((s.tutorialStep / 3) * 100);
    }
    if (this.hasLandmark) {
      if (s.landmarkSwallowed) return 100;
      const byMass = (this.getPlayerRing().mass / MASS_TIER_5) * 100;
      const byCount = (s.swallowedProps / Math.max(1, s.totalSwallowableProps)) * 100;
      return clamp(Math.round(Math.max(byMass, byCount)), 0, 99);
    }
    return clamp(Math.round((s.swallowedProps / Math.max(1, s.goalPropCount)) * 100), 0, 100);
  }

  advanceTutorialStepManual(): void {
    if (this.state.config.mode !== 'tutorial' || this.state.finished) return;
    const player = this.getPlayerRing();
    if (this.state.tutorialStep === 0) {
      this.boostPlayerToMass(MASS_TIER_2);
      this.state.tutorialStep = 1;
      this.state.events.push({ type: 'tutorial-step', step: 1 });
    } else if (this.state.tutorialStep === 1) {
      this.boostPlayerToMass(88);
      player.surgeCharge = 100;
      this.state.tutorialStep = 2;
      this.state.events.push({ type: 'tutorial-step', step: 2 });
    }
  }

  forceFinishFreeSweep(): void {
    if (this.state.finished) return;
    const s = this.state;
    const player = this.getPlayerRing();
    const won = player.swallowedCount > 0;
    let stars = 0;
    if (won) {
      stars = player.swallowedCount >= 12 ? 1 : 0;
      if (player.score >= s.star2Score) stars = 2;
      if (player.score >= s.star3Score || (s.relicsFound >= 3 && player.score >= s.star2Score)) {
        stars = 3;
      }
    }
    const coins = 15 + stars * 10 + s.relicsFound * 10;
    s.finished = true;
    s.won = won;
    s.earnedStars = stars;
    s.coinsEarned = coins;
    const evt: CosmoGulpEvent = {
      type: 'stage-complete',
      stars,
      score: player.score,
      coinsEarned: coins,
      relicsFound: s.relicsFound,
      won,
    };
    s.events = [evt];
  }

  step(rawDt: number, input: CosmoGulpInput): CosmoGulpEvent[] {
    const dt = clamp(rawDt, 0, 0.05);
    const events: CosmoGulpEvent[] = [];
    this.state.events = events;

    if (dt === 0 || this.state.finished) {
      return events;
    }

    const s = this.state;
    s.elapsed += dt;
    if (s.midEventBannerTimer > 0) {
      s.midEventBannerTimer = Math.max(0, s.midEventBannerTimer - dt);
    }
    if (this.dominoEventCooldown > 0) {
      this.dominoEventCooldown = Math.max(0, this.dominoEventCooldown - dt);
    }
    for (let i = 0; i < this.ringBoingCooldowns.length; i++) {
      if (this.ringBoingCooldowns[i] > 0) {
        this.ringBoingCooldowns[i] = Math.max(0, this.ringBoingCooldowns[i] - dt);
      }
    }

    // Countdown match timer when timed
    if (s.timeRemaining > 0 && s.phase < 4) {
      s.timeRemaining = Math.max(0, s.timeRemaining - dt);
    }

    // Animate unfolding gates
    for (let i = 0; i < s.gates.length; i++) {
      const gate = s.gates[i];
      if (gate.opened && gate.openAnim < 1) {
        gate.openAnim = Math.min(1, gate.openAnim + dt * 1.4);
      }
    }

    const player = this.getPlayerRing();
    this.updateRingTimers(player, dt);

    // Handle Magnet Surge trigger for player
    const autoSurge = s.config.difficulty === 'cozy' || s.config.kidsAssist;
    if (
      player.surgeCharge >= 100 &&
      player.surgeTimer <= 0 &&
      (autoSurge || input.triggerSurge)
    ) {
      this.activateSurge(player, events);
    }

    // Update player steering & clamping
    this.updatePlayerMovement(player, input, dt);
    if (s.config.mode === 'tutorial') {
      s.tutorialDragDist += Math.hypot(player.vx, player.vz) * dt;
    }

    // Update AI Rivals
    for (let i = 1; i < s.rings.length; i++) {
      const rival = s.rings[i];
      if (rival.respawnTimer > 0) {
        rival.respawnTimer = Math.max(0, rival.respawnTimer - dt);
        if (rival.respawnTimer === 0) {
          this.respawnRival(rival);
        }
        continue;
      }
      this.updateRingTimers(rival, dt);
      if (rival.surgeCharge >= 100 && rival.surgeTimer <= 0) {
        this.activateSurge(rival, events);
      }
      this.updateRivalMovement(rival, dt);
    }

    // Ring vs Ring friendly interactions
    this.resolveRingCollisions(events);

    // Clear near-ring hint tracker for this frame
    this.nearRingPropIds.clear();

    // Spatial hash prop interaction for every active ring
    for (let i = 0; i < s.rings.length; i++) {
      const ring = s.rings[i];
      if (ring.respawnTimer > 0) continue;
      this.processRingPropInteractions(ring, dt, events);
    }

    // Update active lite-physics props (swallowing spiral + wobble decay + neighbor scattering)
    this.updateActiveProps(dt, events);

    // Update smooth ring growth & tier checks
    for (let i = 0; i < s.rings.length; i++) {
      const ring = s.rings[i];
      if (ring.respawnTimer > 0) continue;
      this.updateRingGrowth(ring, dt, events);
    }

    // Check Mid-Stage Event (Campaign Phase 2 midpoint)
    if (
      s.config.mode === 'campaign' &&
      !s.midEventTriggered &&
      s.phase >= 2 &&
      s.swallowedProps >= Math.floor(s.goalPropCount * 0.42)
    ) {
      this.triggerMidStageEvent(events);
    }

    // Check Phase 4 Mega Sweep trigger for parts without a Landmark
    if (
      s.config.mode === 'campaign' &&
      !this.hasLandmark &&
      s.phase < 4 &&
      s.swallowedProps >= s.goalPropCount
    ) {
      this.startMegaSweep(15, events);
    }

    // Count down Mega Sweep victory lap
    if (s.phase === 4) {
      s.megaSweepTimer = Math.max(0, s.megaSweepTimer - dt);
      if (s.megaSweepTimer <= 0) {
        this.completeStage(true, events);
        return events;
      }
    }

    // Check timed match expiry (Arcade/Turbo Campaign or Rival Scramble)
    if (s.timeRemaining === 0 && s.phase < 4) {
      if (s.config.mode === 'rival-scramble') {
        this.completeRivalScramble(events);
      } else {
        this.completeStage(false, events);
      }
    }

    return events;
  }

  private updateRingTimers(ring: AlienRingEntity, dt: number): void {
    if (ring.comboTimer > 0) {
      ring.comboTimer = Math.max(0, ring.comboTimer - dt);
      if (ring.comboTimer === 0) {
        ring.comboCount = 0;
        ring.combo = 1;
      }
    }
    if (ring.surgeTimer > 0) {
      ring.surgeTimer = Math.max(0, ring.surgeTimer - dt);
    }
    if (ring.boostTimer > 0) {
      ring.boostTimer = Math.max(0, ring.boostTimer - dt);
    }
    if (ring.boingFlashTimer > 0) {
      ring.boingFlashTimer = Math.max(0, ring.boingFlashTimer - dt);
    }
    if (ring.dizzyTimer > 0) {
      ring.dizzyTimer = Math.max(0, ring.dizzyTimer - dt);
    }
    if (ring.celebrateTimer > 0) {
      ring.celebrateTimer = Math.max(0, ring.celebrateTimer - dt);
    }
  }

  private getBaseSpeed(ring: AlienRingEntity): number {
    const diff = this.state.config.difficulty;
    const base = diff === 'turbo' ? 9.6 : diff === 'arcade' ? 8.6 : 7.8;
    const sizeScale = Math.min(1.85, 1 + (ring.radius - TIER_RADIUS_THRESHOLDS[0]) * 0.14);
    let mult = 1;
    if (ring.surgeTimer > 0) mult *= 1.25;
    if (ring.boostTimer > 0) mult *= 1.45;
    if (ring.isPlayer && this.state.phase === 4) mult *= 1.22;
    if (ring.dizzyTimer > 0) mult *= 0.55;
    if (!ring.isPlayer) mult *= 0.86;
    return base * sizeScale * mult;
  }

  private updatePlayerMovement(ring: AlienRingEntity, input: CosmoGulpInput, dt: number): void {
    let mx = Number.isFinite(input.moveX) ? input.moveX : 0;
    let mz = Number.isFinite(input.moveZ) ? input.moveZ : 0;
    const mag = Math.hypot(mx, mz);
    if (mag > 1) {
      mx /= mag;
      mz /= mag;
    }

    const maxSpeed = this.getBaseSpeed(ring);
    const targetVx = mx * maxSpeed;
    const targetVz = mz * maxSpeed;
    const accelRate = mag > 0.02 ? 12 : 9;
    const blend = 1 - Math.exp(-accelRate * dt);

    ring.vx += (targetVx - ring.vx) * blend;
    ring.vz += (targetVz - ring.vz) * blend;
    ring.x += ring.vx * dt;
    ring.z += ring.vz * dt;

    const speed = Math.hypot(ring.vx, ring.vz);
    if (speed > 0.25) {
      ring.facingYaw = Math.atan2(ring.vx, ring.vz);
    }

    const maxBoundary = this.getActiveMaxRadius() - ring.radius * 0.55;
    this.clampRingToCircle(ring, 0, Math.max(0.5, maxBoundary));
  }

  private getActiveMaxRadius(): number {
    let maxR = this.state.worldRadius;
    for (let i = 0; i < this.state.gates.length; i++) {
      const gate = this.state.gates[i];
      if (!gate.opened && gate.ringBoundaryRadius < maxR) {
        maxR = gate.ringBoundaryRadius;
      }
    }
    return maxR;
  }

  private clampRingToCircle(ring: AlienRingEntity, minR: number, maxR: number): void {
    const distSq = ring.x * ring.x + ring.z * ring.z;
    if (distSq > maxR * maxR) {
      const dist = Math.sqrt(distSq);
      const nx = ring.x / dist;
      const nz = ring.z / dist;
      ring.x = nx * maxR;
      ring.z = nz * maxR;
      const outward = ring.vx * nx + ring.vz * nz;
      if (outward > 0) {
        ring.vx -= outward * nx * 1.15;
        ring.vz -= outward * nz * 1.15;
      }
    } else if (minR > 0 && distSq < minR * minR) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = ring.x / dist;
      const nz = ring.z / dist;
      ring.x = nx * minR;
      ring.z = nz * minR;
      const inward = ring.vx * nx + ring.vz * nz;
      if (inward < 0) {
        ring.vx -= inward * nx * 1.15;
        ring.vz -= inward * nz * 1.15;
      }
    }
  }

  private updateRivalMovement(rival: AlienRingEntity, dt: number): void {
    const idx = rival.id;
    this.aiRetargetTimers[idx] = Math.max(0, (this.aiRetargetTimers[idx] ?? 0) - dt);
    const swallowRadius = this.getEffectiveSwallowRadius(rival);

    let desiredX = 0;
    let desiredZ = 0;
    let hasGoal = false;

    // 1. Seek best nearby swallowable prop via spatial hash
    let targetId = this.aiTargetIds[idx] ?? -1;
    let targetProp = targetId >= 0 ? this.state.props[targetId] : undefined;
    if (
      !targetProp ||
      targetProp.state === 'swallowed' ||
      targetProp.state === 'swallowing' ||
      targetProp.footprint > swallowRadius ||
      targetProp.behavior === 'relic' ||
      targetProp.behavior === 'landmark' ||
      targetProp.behavior === 'speed-pad' ||
      this.aiRetargetTimers[idx] <= 0
    ) {
      this.aiRetargetTimers[idx] = 0.45 + this.rng() * 0.25;
      const queryR = rival.radius * 3.5 + 8;
      const count = this.spatialHash.queryCircle(rival.x, rival.z, queryR, this.aiQueryBuf);
      let bestScore = -1;
      let bestId = -1;
      for (let i = 0; i < count; i++) {
        const p = this.state.props[this.aiQueryBuf[i]];
        if (!p || p.state === 'swallowed' || p.state === 'swallowing') continue;
        if (p.behavior === 'relic' || p.behavior === 'landmark' || p.behavior === 'speed-pad') {
          continue;
        }
        if (p.footprint > swallowRadius) continue;
        const dist = Math.hypot(p.x - rival.x, p.z - rival.z);
        const value = p.scoreValue / (dist + 2.0);
        if (value > bestScore) {
          bestScore = value;
          bestId = p.id;
        }
      }
      if (bestId === -1) {
        // Fallback scan to find nearest swallowable prop anywhere in active world
        let bestDistSq = Infinity;
        for (let i = 0; i < this.state.props.length; i++) {
          const p = this.state.props[i];
          if (p.state === 'swallowed' || p.state === 'swallowing') continue;
          if (p.behavior === 'relic' || p.behavior === 'landmark' || p.behavior === 'speed-pad') {
            continue;
          }
          if (p.footprint > swallowRadius) continue;
          const dSq = (p.x - rival.x) ** 2 + (p.z - rival.z) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestId = p.id;
          }
        }
      }
      this.aiTargetIds[idx] = bestId;
      targetProp = bestId >= 0 ? this.state.props[bestId] : undefined;
    }

    if (targetProp) {
      const dx = targetProp.x - rival.x;
      const dz = targetProp.z - rival.z;
      const d = Math.hypot(dx, dz) || 1;
      desiredX = dx / d;
      desiredZ = dz / d;
      hasGoal = true;
    }

    // 2. Flee larger rings gently; in Rival Scramble lightly chase smaller rings
    for (let i = 0; i < this.state.rings.length; i++) {
      const other = this.state.rings[i];
      if (other.id === rival.id || other.respawnTimer > 0) continue;
      const dx = rival.x - other.x;
      const dz = rival.z - other.z;
      const dist = Math.hypot(dx, dz);
      const safeDist = other.radius + rival.radius + 5.0;
      if (other.radius >= rival.radius * 1.15 && dist < safeDist && dist > 0.001) {
        const w = (1 - dist / safeDist) * 2.2;
        desiredX += (dx / dist) * w;
        desiredZ += (dz / dist) * w;
        hasGoal = true;
      } else if (
        this.state.config.mode === 'rival-scramble' &&
        rival.radius >= other.radius * 1.15 &&
        dist < 10 &&
        dist > 0.001
      ) {
        desiredX -= (dx / dist) * 0.9;
        desiredZ -= (dz / dist) * 0.9;
        hasGoal = true;
      }
    }

    if (!hasGoal) {
      // Orbit gently inside the plaza
      const angle = Math.atan2(rival.z, rival.x) + 0.6;
      desiredX = Math.cos(angle);
      desiredZ = Math.sin(angle);
    }

    const mag = Math.hypot(desiredX, desiredZ) || 1;
    const maxSpeed = this.getBaseSpeed(rival);
    const blend = 1 - Math.exp(-6.5 * dt);
    rival.vx += ((desiredX / mag) * maxSpeed - rival.vx) * blend;
    rival.vz += ((desiredZ / mag) * maxSpeed - rival.vz) * blend;
    rival.x += rival.vx * dt;
    rival.z += rival.vz * dt;

    if (Math.hypot(rival.vx, rival.vz) > 0.25) {
      rival.facingYaw = Math.atan2(rival.vx, rival.vz);
    }

    const gate1Closed = this.state.gates.some((g) => g.zoneToUnlock === 2 && !g.opened);
    const gate2Closed = this.state.gates.some((g) => g.zoneToUnlock === 3 && !g.opened);
    const minR = gate1Closed ? 18.5 + rival.radius * 0.65 : 0;
    const maxR = gate2Closed
      ? 38.5 - rival.radius * 0.65
      : this.state.worldRadius - rival.radius * 0.55;
    this.clampRingToCircle(rival, minR, Math.max(minR + 1, maxR));
  }

  private resolveRingCollisions(events: CosmoGulpEvent[]): void {
    const rings = this.state.rings;
    const player = rings[0];

    for (let i = 1; i < rings.length; i++) {
      const rival = rings[i];
      if (rival.respawnTimer > 0) continue;

      const dx = player.x - rival.x;
      const dz = player.z - rival.z;
      const dist = Math.hypot(dx, dz);
      const touchDist = (player.radius + rival.radius) * 0.72;
      if (dist < touchDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;

        if (player.radius >= rival.radius * 1.15) {
          // Player gulps smaller rival!
          const gainMass = Math.max(10, rival.mass * 0.25);
          player.mass += gainMass;
          player.targetRadius = computeRadiusForMass(player.mass);
          player.score += Math.round(250 * player.combo);
          player.celebrateTimer = 1.2;
          player.surgeCharge = Math.min(100, player.surgeCharge + 25);
          events.push({ type: 'rival-gulp', x: rival.x, z: rival.z, byPlayer: true });
          rival.respawnTimer = this.state.config.mode === 'rival-scramble' ? 4.0 : 9999;
        } else if (
          rival.radius >= player.radius * 1.15 &&
          player.dizzyTimer <= 0
        ) {
          // Non-lethal friendly bump: bounce away + dizzy + drop 3 collectible bonus stars
          player.x = rival.x + nx * (touchDist + 1.2);
          player.z = rival.z + nz * (touchDist + 1.2);
          player.vx = nx * 12;
          player.vz = nz * 12;
          player.dizzyTimer = 0.85;
          player.boingFlashTimer = 0.35;
          this.spawnRadialBonusProps(player.x, player.z, 3, 'snack', 5.5, false);
          events.push({
            type: 'rival-bump',
            x: player.x,
            z: player.z,
            playerWasSmaller: true,
          });
        } else if (player.dizzyTimer <= 0) {
          // Equal-size friendly bounce
          const push = (touchDist - dist) * 0.52;
          player.x += nx * push;
          player.z += nz * push;
          rival.x -= nx * push;
          rival.z -= nz * push;
          if (this.ringBoingCooldowns[0] <= 0) {
            this.ringBoingCooldowns[0] = 0.35;
            events.push({
              type: 'rival-bump',
              x: (player.x + rival.x) * 0.5,
              z: (player.z + rival.z) * 0.5,
              playerWasSmaller: false,
            });
          }
        }
      }

      // Rival vs Rival soft separation
      for (let j = i + 1; j < rings.length; j++) {
        const other = rings[j];
        if (other.respawnTimer > 0) continue;
        const rx = other.x - rival.x;
        const rz = other.z - rival.z;
        const rd = Math.hypot(rx, rz);
        const minSep = (rival.radius + other.radius) * 0.9;
        if (rd < minSep && rd > 0.001) {
          const push = (minSep - rd) * 0.5;
          const rnx = rx / rd;
          const rnz = rz / rd;
          rival.x -= rnx * push;
          rival.z -= rnz * push;
          other.x += rnx * push;
          other.z += rnz * push;
        }
      }
    }
  }

  private respawnRival(rival: AlienRingEntity): void {
    const angle = this.rng() * Math.PI * 2;
    const dist = Math.max(16, this.state.worldRadius - 10);
    rival.x = Math.cos(angle) * dist;
    rival.z = Math.sin(angle) * dist;
    rival.vx = 0;
    rival.vz = 0;
    rival.mass = Math.max(0, rival.mass * 0.5);
    rival.targetRadius = computeRadiusForMass(rival.mass);
    rival.radius = rival.targetRadius;
    rival.tier = computeTierForRadius(rival.radius);
  }

  private getEffectiveSwallowRadius(ring: AlienRingEntity): number {
    if (ring.isPlayer && this.state.phase === 4) {
      return ring.radius * 1.35;
    }
    if (ring.surgeTimer > 0) {
      return ring.radius * 1.18;
    }
    if (ring.isPlayer && this.state.config.kidsAssist) {
      return ring.radius * 1.12;
    }
    return ring.radius * 1.03;
  }

  private getPullAssist(ring: AlienRingEntity): number {
    const base =
      ring.isPlayer && (this.state.config.difficulty === 'cozy' || this.state.config.kidsAssist)
        ? 0.34
        : 0.18;
    const surgeBonus = ring.surgeTimer > 0 ? ring.radius * 0.4 : 0;
    const megaBonus = ring.isPlayer && this.state.phase === 4 ? ring.radius * 0.35 : 0;
    return base + surgeBonus + megaBonus;
  }

  private processRingPropInteractions(
    ring: AlienRingEntity,
    dt: number,
    events: CosmoGulpEvent[]
  ): void {
    const queryRadius = ring.radius * 2.2 + 2.5;
    const count = this.spatialHash.queryCircle(ring.x, ring.z, queryRadius, this.queryBuf);
    const effectiveSwallowR = this.getEffectiveSwallowRadius(ring);
    const pullAssist = this.getPullAssist(ring);

    for (let i = 0; i < count; i++) {
      const prop = this.state.props[this.queryBuf[i]];
      if (!prop || prop.state === 'swallowed' || prop.state === 'swallowing') continue;

      const dx = prop.x - ring.x;
      const dz = prop.z - ring.z;
      const dist = Math.hypot(dx, dz);

      // Speed Pad: boost glide speed, never swallowed
      if (prop.behavior === 'speed-pad') {
        if (dist < ring.radius + 1.4 && prop.boingTimer <= 0) {
          ring.boostTimer = 3.0;
          prop.boingTimer = 0.8;
          events.push({
            type: 'speed-pad',
            x: prop.x,
            z: prop.z,
            byPlayer: ring.isPlayer,
          });
        }
        continue;
      }

      // Only player collects Golden Relics and Giant Landmarks
      if (!ring.isPlayer && (prop.behavior === 'relic' || prop.behavior === 'landmark')) {
        continue;
      }

      const fits = prop.footprint <= effectiveSwallowR;
      if (fits) {
        if (dist < ring.radius * 1.9) {
          prop.wiggleHint = Math.min(1, prop.wiggleHint + dt * 5.0);
          this.nearRingPropIds.add(prop.id);
          if (prop.state === 'sleeping' && dist < ring.radius * 1.55) {
            this.tryPromoteToWobbling(prop);
          }
        }
        if (dist < ring.radius + pullAssist) {
          this.beginSwallow(prop, ring, dx, dz, dist, events);
        }
      } else {
        // Oversized prop: soft slide-around deflection + rubbery boing wobble
        const minSep = ring.radius + prop.footprint * 0.48;
        if (dist < minSep && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const push = minSep - dist;
          ring.x -= nx * push;
          ring.z -= nz * push;
          const intoProp = ring.vx * nx + ring.vz * nz;
          if (intoProp > 0) {
            ring.vx -= intoProp * nx * 1.15;
            ring.vz -= intoProp * nz * 1.15;
          }
          prop.boingTimer = 0.35;
          prop.tiltVx += nx * 3.8;
          prop.tiltVz += nz * 3.8;
          this.tryPromoteToWobbling(prop);
          ring.boingFlashTimer = 0.28;
          if (this.ringBoingCooldowns[ring.id] <= 0) {
            this.ringBoingCooldowns[ring.id] = 0.35;
            events.push({
              type: 'prop-boing',
              x: prop.x,
              z: prop.z,
              byPlayer: ring.isPlayer,
            });
          }
        }
      }
    }
  }

  private beginSwallow(
    prop: PropInstance,
    ring: AlienRingEntity,
    dxFromRing: number,
    dzFromRing: number,
    dist: number,
    events: CosmoGulpEvent[]
  ): void {
    const acquired = this.acquireActiveSlot(prop, true);
    prop.state = 'swallowing';
    prop.swallowedBy = ring.id;
    prop.swallowProgress = 0.001;
    this.state.staticPropsDirty = true;

    const invDist = dist > 0.001 ? 1 / dist : 0;
    const toRingX = -dxFromRing * invDist;
    const toRingZ = -dzFromRing * invDist;
    const tipPower = 4.2 + prop.tier * 0.8;
    prop.tiltVx = toRingX * tipPower;
    prop.tiltVz = toRingZ * tipPower;

    if (!acquired) {
      // Fallback: even under extreme saturation, ensure prop still resolves next tick
      this.state.activePropIds.push(prop.id);
    }

    // Domino / Rolling / Tier 3+ neighbor nudge reaction
    if (prop.behavior === 'domino' || prop.behavior === 'rolling' || prop.tier >= 3) {
      const nCount = this.spatialHash.queryCircle(prop.x, prop.z, 3.2, this.nudgeBuf);
      let nudgedAny = false;
      for (let i = 0; i < nCount; i++) {
        const nb = this.state.props[this.nudgeBuf[i]];
        if (!nb || nb.id === prop.id || nb.state === 'swallowed' || nb.state === 'swallowing') {
          continue;
        }
        if (nb.behavior === 'speed-pad' || nb.behavior === 'landmark') continue;
        const ndx = nb.x - prop.x;
        const ndz = nb.z - prop.z;
        const nd = Math.hypot(ndx, ndz) || 1;
        const force = nb.behavior === 'domino' ? 4.8 : 2.8;
        nb.vx += (ndx / nd) * force + toRingX * 1.1;
        nb.vz += (ndz / nd) * force + toRingZ * 1.1;
        nb.tiltVx += (ndx / nd) * 4.5;
        nb.tiltVz += (ndz / nd) * 4.5;
        this.tryPromoteToWobbling(nb);
        nudgedAny = true;
      }
      if (nudgedAny && this.dominoEventCooldown <= 0) {
        this.dominoEventCooldown = 0.18;
        events.push({ type: 'domino-hit', x: prop.x, z: prop.z });
      }
    }
  }

  private countWobblingSlots(): number {
    let count = 0;
    for (let i = 0; i < this.state.activePropIds.length; i++) {
      const p = this.state.props[this.state.activePropIds[i]];
      if (p && p.state === 'wobbling') count++;
    }
    return count;
  }

  private tryPromoteToWobbling(prop: PropInstance): void {
    if (prop.activeSlot !== -1) {
      if (prop.state === 'sleeping') {
        prop.state = 'wobbling';
        this.state.staticPropsDirty = true;
      }
      return;
    }
    if (this.countWobblingSlots() >= MAX_WOBBLING_ACTIVE_SLOTS) return;
    if (this.acquireActiveSlot(prop, false)) {
      prop.state = 'wobbling';
      this.state.staticPropsDirty = true;
    }
  }

  private acquireActiveSlot(prop: PropInstance, allowEvictWobbling: boolean): boolean {
    if (prop.activeSlot !== -1) return true;
    for (let s = 0; s < MAX_ACTIVE_PHYSICS_PROPS; s++) {
      if (!this.slotUsed[s]) {
        this.slotUsed[s] = true;
        prop.activeSlot = s;
        this.state.activePropIds.push(prop.id);
        return true;
      }
    }
    if (allowEvictWobbling) {
      for (let i = 0; i < this.state.activePropIds.length; i++) {
        const cand = this.state.props[this.state.activePropIds[i]];
        if (cand && cand.state === 'wobbling' && cand.activeSlot !== -1) {
          const slot = cand.activeSlot;
          cand.activeSlot = -1;
          cand.state = 'sleeping';
          cand.tiltX = 0;
          cand.tiltZ = 0;
          cand.tiltVx = 0;
          cand.tiltVz = 0;
          this.state.activePropIds.splice(i, 1);
          prop.activeSlot = slot;
          this.state.activePropIds.push(prop.id);
          this.state.staticPropsDirty = true;
          return true;
        }
      }
    }
    return false;
  }

  private releaseActiveSlot(prop: PropInstance): void {
    if (prop.activeSlot !== -1) {
      this.slotUsed[prop.activeSlot] = false;
      prop.activeSlot = -1;
    }
    const idx = this.state.activePropIds.indexOf(prop.id);
    if (idx !== -1) {
      this.state.activePropIds.splice(idx, 1);
    }
  }

  private updateActiveProps(dt: number, events: CosmoGulpEvent[]): void {
    // Also decay speed-pad cooldown timers even though they stay static
    for (let i = 0; i < this.state.props.length; i++) {
      const p = this.state.props[i];
      if (p.behavior === 'speed-pad' && p.boingTimer > 0) {
        p.boingTimer = Math.max(0, p.boingTimer - dt);
      }
    }

    const active = this.state.activePropIds;
    for (let i = active.length - 1; i >= 0; i--) {
      const prop = this.state.props[active[i]];
      if (!prop) {
        active.splice(i, 1);
        continue;
      }

      if (prop.boingTimer > 0) {
        prop.boingTimer = Math.max(0, prop.boingTimer - dt);
      }

      if (prop.state === 'swallowing') {
        const ring = this.state.rings[prop.swallowedBy] ?? this.getPlayerRing();
        const rate =
          prop.behavior === 'landmark'
            ? 1.72
            : prop.tier === 4
              ? 2.1
              : prop.tier === 3
                ? 2.8
                : prop.tier === 2
                  ? 3.6
                  : 4.5;
        prop.swallowProgress = Math.min(1, prop.swallowProgress + dt * rate);

        const pull = Math.min(1, dt * (8 + prop.swallowProgress * 12));
        prop.x += (ring.x - prop.x) * pull;
        prop.z += (ring.z - prop.z) * pull;
        prop.y = -prop.swallowProgress * (0.9 + prop.tier * 0.5);
        prop.tiltX = clamp(prop.tiltX + prop.tiltVx * dt, -1.25, 1.25);
        prop.tiltZ = clamp(prop.tiltZ + prop.tiltVz * dt, -1.25, 1.25);
        prop.wiggleHint = Math.max(0, prop.wiggleHint - dt * 6);

        if (prop.swallowProgress >= 1) {
          this.finishSwallow(prop, ring, events);
        }
      } else if (prop.state === 'wobbling') {
        const damp = Math.exp(-5.0 * dt);
        prop.vx *= damp;
        prop.vz *= damp;
        if (Math.abs(prop.vx) > 0.01 || Math.abs(prop.vz) > 0.01) {
          prop.x += prop.vx * dt;
          prop.z += prop.vz * dt;
          const maxR = this.state.worldRadius - 1.2;
          const dSq = prop.x * prop.x + prop.z * prop.z;
          if (dSq > maxR * maxR) {
            const d = Math.sqrt(dSq);
            prop.x = (prop.x / d) * maxR;
            prop.z = (prop.z / d) * maxR;
            prop.vx *= -0.45;
            prop.vz *= -0.45;
          }
          this.spatialHash.update(prop.id, prop.x, prop.z, Math.max(0.5, prop.footprint * 0.5));
        }

        // Spring-damper tilt wobble back to upright
        const spring = 28;
        const tiltDamp = 6.5;
        prop.tiltVx += (-spring * prop.tiltX - tiltDamp * prop.tiltVx) * dt;
        prop.tiltVz += (-spring * prop.tiltZ - tiltDamp * prop.tiltVz) * dt;
        prop.tiltX = clamp(prop.tiltX + prop.tiltVx * dt, -0.65, 0.65);
        prop.tiltZ = clamp(prop.tiltZ + prop.tiltVz * dt, -0.65, 0.65);

        if (!this.nearRingPropIds.has(prop.id)) {
          prop.wiggleHint = Math.max(0, prop.wiggleHint - dt * 3.5);
        }

        const settled =
          prop.boingTimer <= 0 &&
          prop.wiggleHint <= 0.01 &&
          Math.abs(prop.vx) < 0.04 &&
          Math.abs(prop.vz) < 0.04 &&
          Math.abs(prop.tiltX) < 0.02 &&
          Math.abs(prop.tiltZ) < 0.02 &&
          Math.abs(prop.tiltVx) < 0.08 &&
          Math.abs(prop.tiltVz) < 0.08;
        if (settled) {
          prop.state = 'sleeping';
          prop.vx = 0;
          prop.vz = 0;
          prop.tiltX = 0;
          prop.tiltZ = 0;
          prop.tiltVx = 0;
          prop.tiltVz = 0;
          this.releaseActiveSlot(prop);
          this.state.staticPropsDirty = true;
        }
      }
    }
  }

  private finishSwallow(
    prop: PropInstance,
    ring: AlienRingEntity,
    events: CosmoGulpEvent[]
  ): void {
    const s = this.state;
    prop.state = 'swallowed';
    this.spatialHash.remove(prop.id);
    this.releaseActiveSlot(prop);
    s.staticPropsDirty = true;

    s.swallowedProps++;
    ring.swallowedCount++;

    // Combo progression
    const windowSec =
      ring.isPlayer && (s.config.difficulty === 'cozy' || s.config.kidsAssist) ? 3.4 : 2.6;
    if (ring.comboTimer > 0) {
      ring.comboCount++;
    } else {
      ring.comboCount = 1;
    }
    ring.comboTimer = windowSec;
    ring.combo = Math.min(5, 1 + Math.floor((ring.comboCount - 1) / 2));
    if (ring.combo > ring.bestCombo) {
      ring.bestCombo = ring.combo;
    }

    // Score & Mass
    const diffMult = s.config.difficulty === 'turbo' ? 1.25 : 1.0;
    const pts = Math.round(prop.scoreValue * ring.combo * diffMult);
    ring.score += pts;
    ring.mass += prop.massValue;
    ring.targetRadius = computeRadiusForMass(ring.mass);

    // Surge charge
    if (ring.surgeTimer <= 0) {
      const gain = prop.archetype === 'crystal' ? 22 : 5 + prop.tier * 2.5;
      ring.surgeCharge = Math.min(100, ring.surgeCharge + gain);
    }

    events.push({
      type: 'prop-gulp',
      x: prop.x,
      z: prop.z,
      tier: prop.tier,
      archetype: prop.archetype,
      combo: ring.combo,
      score: pts,
      byPlayer: ring.isPlayer,
    });

    // Special Prop Behaviors
    if (prop.behavior === 'pinata') {
      this.spawnRadialBonusProps(prop.x, prop.z, 8, 'snack', 6.5, true);
      events.push({ type: 'pinata-burst', x: prop.x, z: prop.z });
    } else if (prop.behavior === 'relic' && ring.isPlayer) {
      s.relicsFound++;
      events.push({ type: 'relic-found', x: prop.x, z: prop.z, count: s.relicsFound });
    } else if (prop.behavior === 'landmark' && ring.isPlayer) {
      s.landmarkSwallowed = true;
      events.push({ type: 'landmark-gulp', x: prop.x, z: prop.z });
      this.startMegaSweep(16, events);
    }

    // Interactive 3-Step Tutorial progression
    if (s.config.mode === 'tutorial' && ring.isPlayer) {
      if (s.tutorialStep === 0 && ring.swallowedCount >= 4) {
        this.boostPlayerToMass(MASS_TIER_2);
        s.tutorialStep = 1;
        events.push({ type: 'tutorial-step', step: 1 });
      } else if (s.tutorialStep === 1 && (prop.archetype === 'car' || prop.tier >= 2)) {
        this.boostPlayerToMass(88);
        ring.surgeCharge = 100;
        s.tutorialStep = 2;
        events.push({ type: 'tutorial-step', step: 2 });
      } else if (s.tutorialStep === 2 && prop.archetype === 'cottage') {
        s.finished = true;
        s.won = true;
        s.earnedStars = 3;
        s.coinsEarned = TUTORIAL_REWARD_COINS;
        events.push({
          type: 'stage-complete',
          stars: 3,
          score: ring.score,
          coinsEarned: TUTORIAL_REWARD_COINS,
          relicsFound: 0,
          won: true,
        });
      }
    }
  }

  private boostPlayerToMass(minMass: number): void {
    const player = this.getPlayerRing();
    if (player.mass < minMass) {
      player.mass = minMass;
      player.targetRadius = computeRadiusForMass(player.mass);
    }
  }

  private updateRingGrowth(
    ring: AlienRingEntity,
    dt: number,
    events: CosmoGulpEvent[]
  ): void {
    ring.radius += (ring.targetRadius - ring.radius) * Math.min(1, dt * 6.5);
    const nextTier = computeTierForRadius(Math.max(ring.radius, ring.targetRadius));
    if (nextTier > ring.tier) {
      ring.tier = nextTier;
      ring.celebrateTimer = 1.4;
      events.push({
        type: 'size-up',
        tier: nextTier,
        byPlayer: ring.isPlayer,
        x: ring.x,
        z: ring.z,
      });

      if (ring.isPlayer) {
        for (let i = 0; i < this.state.gates.length; i++) {
          const gate = this.state.gates[i];
          if (!gate.opened && ring.tier >= gate.requiredTier) {
            gate.opened = true;
            if (gate.zoneToUnlock === 2 && this.state.phase < 2) {
              this.state.phase = 2;
            }
            if (gate.zoneToUnlock === 3 && this.state.phase < 3) {
              this.state.phase = 3;
            }
            events.push({
              type: 'gate-open',
              zone: gate.zoneToUnlock,
              radius: gate.ringBoundaryRadius,
            });
          }
        }
      }
    }
  }

  private activateSurge(ring: AlienRingEntity, events: CosmoGulpEvent[]): void {
    ring.surgeCharge = 0;
    ring.surgeTimer = 4.8;
    events.push({
      type: 'surge-start',
      byPlayer: ring.isPlayer,
      x: ring.x,
      z: ring.z,
    });
  }

  private startMegaSweep(durationSec: number, events: CosmoGulpEvent[]): void {
    this.state.phase = 4;
    this.state.megaSweepTimer = durationSec;
    const player = this.getPlayerRing();
    this.activateSurge(player, events);
    player.surgeTimer = durationSec;
    events.push({ type: 'mega-sweep-start' });
  }

  private spawnRadialBonusProps(
    cx: number,
    cz: number,
    count: number,
    archetype: PropArchetypeId,
    burstSpeed: number,
    alternateGift: boolean
  ): void {
    for (let i = 0; i < count; i++) {
      const arch: PropArchetypeId = alternateGift && i % 2 === 1 ? 'gift-box' : archetype;
      const spec = PROP_ARCHETYPE_SPECS[arch];
      const angle = (i / count) * Math.PI * 2 + this.rng() * 0.3;
      const vx = Math.cos(angle) * (burstSpeed + this.rng() * 2.0);
      const vz = Math.sin(angle) * (burstSpeed + this.rng() * 2.0);
      const x = cx + Math.cos(angle) * 0.7;
      const z = cz + Math.sin(angle) * 0.7;
      const prop: PropInstance = {
        id: this.nextPropId++,
        archetype: arch,
        behavior: 'static',
        zone: 2,
        tier: spec.tier,
        footprint: spec.footprint,
        massValue: spec.massValue * 1.1,
        scoreValue: spec.scoreValue * 2,
        x,
        y: 0,
        z,
        vx,
        vz,
        yaw: angle,
        tiltX: 0,
        tiltZ: 0,
        tiltVx: Math.cos(angle) * 3,
        tiltVz: Math.sin(angle) * 3,
        scale: 0.95 + this.rng() * 0.14,
        scaleY: 0.95 + this.rng() * 0.14,
        colorHex: this.chapterPalette[i % this.chapterPalette.length],
        accentHex: 0xffd659,
        styleVariant: i % 4,
        state: 'sleeping',
        swallowProgress: 0,
        swallowedBy: -1,
        wiggleHint: 0,
        boingTimer: 0.25,
        activeSlot: -1,
      };
      this.state.props.push(prop);
      this.state.totalSwallowableProps++;
      this.spatialHash.insert(prop.id, prop.x, prop.z, Math.max(0.5, prop.footprint * 0.5));
      this.tryPromoteToWobbling(prop);
    }
    this.state.staticPropsDirty = true;
  }

  private triggerMidStageEvent(events: CosmoGulpEvent[]): void {
    const s = this.state;
    const player = this.getPlayerRing();
    s.midEventTriggered = true;
    s.midEventBannerTimer = 3.5;

    const kind = s.midEventKind;
    events.push({ type: 'mid-event', kind, x: player.x, z: player.z });

    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = 24 + (i % 2) * 3.5;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      let arch: PropArchetypeId = 'snack';
      let behavior: PropBehavior = 'static';
      let vx = 0;
      let vz = 0;

      if (kind === 'pinata-rain') {
        arch = i % 2 === 0 ? 'pinata' : 'snack';
        behavior = arch === 'pinata' ? 'pinata' : 'static';
      } else if (kind === 'rolling-convoy') {
        arch = s.config.chapterId === 'golden-farmstead' ? 'hay-bale' : 'toy-ball';
        behavior = 'rolling';
        vx = -Math.sin(angle) * 4.5;
        vz = Math.cos(angle) * 4.5;
      } else if (kind === 'crystal-surge') {
        arch = 'crystal';
        behavior = 'static';
      } else {
        // star-shower
        arch = i % 2 === 0 ? 'snack' : 'gift-box';
        behavior = 'static';
      }

      const spec = PROP_ARCHETYPE_SPECS[arch];
      const prop: PropInstance = {
        id: this.nextPropId++,
        archetype: arch,
        behavior,
        zone: 2,
        tier: spec.tier,
        footprint: spec.footprint,
        massValue: spec.massValue,
        scoreValue: spec.scoreValue * 2,
        x,
        y: 0,
        z,
        vx,
        vz,
        yaw: angle,
        tiltX: 0,
        tiltZ: 0,
        tiltVx: 0,
        tiltVz: 0,
        scale: 1.0,
        scaleY: 1.0,
        colorHex: this.chapterPalette[i % this.chapterPalette.length],
        accentHex: 0xffd659,
        styleVariant: i % 4,
        state: 'sleeping',
        swallowProgress: 0,
        swallowedBy: -1,
        wiggleHint: 0,
        boingTimer: behavior === 'rolling' ? 0.5 : 0,
        activeSlot: -1,
      };
      s.props.push(prop);
      s.totalSwallowableProps++;
      this.spatialHash.insert(prop.id, prop.x, prop.z, Math.max(0.5, prop.footprint * 0.5));
      if (behavior === 'rolling') {
        this.tryPromoteToWobbling(prop);
      }
    }
    s.staticPropsDirty = true;
  }

  private completeStage(won: boolean, events: CosmoGulpEvent[]): void {
    const s = this.state;
    const player = this.getPlayerRing();
    let stars = 0;
    let coins = 10 + s.relicsFound * 10;
    if (won) {
      stars = 1;
      if (player.score >= s.star2Score) stars = 2;
      if (player.score >= s.star3Score || (s.relicsFound >= 3 && player.score >= s.star2Score)) {
        stars = 3;
      }
      coins = 25 + stars * 15 + s.relicsFound * 10;
    }

    s.finished = true;
    s.won = won;
    s.earnedStars = stars;
    s.coinsEarned = coins;
    events.push({
      type: 'stage-complete',
      stars,
      score: player.score,
      coinsEarned: coins,
      relicsFound: s.relicsFound,
      won,
    });
  }

  private completeRivalScramble(events: CosmoGulpEvent[]): void {
    const s = this.state;
    const player = this.getPlayerRing();
    let rank = 1;
    for (let i = 1; i < s.rings.length; i++) {
      if (s.rings[i].score > player.score) rank++;
    }
    const won = rank === 1;
    let stars = 0;
    if (rank === 1) {
      stars = player.score >= s.star3Score ? 3 : 2;
    } else if (rank <= 3) {
      stars = 1;
    }
    const coins = won
      ? 25 + stars * 15 + s.relicsFound * 10
      : 10 + stars * 10 + s.relicsFound * 10;

    s.finished = true;
    s.won = won;
    s.earnedStars = stars;
    s.coinsEarned = coins;
    events.push({
      type: 'stage-complete',
      stars,
      score: player.score,
      coinsEarned: coins,
      relicsFound: s.relicsFound,
      won,
    });
  }
}
