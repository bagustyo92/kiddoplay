import { getRollLevel } from './levels';
import type {
  BonusGateRuntime,
  BoostPadRuntime,
  BouncePadRuntime,
  BowlingPinRuntime,
  CoinRuntime,
  CrumbleTileRuntime,
  FailReason,
  FoamBlockRuntime,
  RollEngineEvent,
  RollInput,
  RollWorldState,
  SidePusherRuntime,
  SmashingHammerRuntime,
  SpikeStripRuntime,
  SpinningSweeperRuntime,
  SwingPillowRuntime,
  TrackSegment,
} from './types';

export const BALL_RADIUS = 0.65;
export const PIN_COIN_VALUE = 2;
export const KING_PIN_COIN_VALUE = 10;

const GRAVITY = 28;
const EDGE_FORGIVENESS = 0.24;
const CRUMBLE_SHAKE_TIME = 0.85;
const FAIL_OVERLAY_DELAY = 0.65;
const FINISH_CELEBRATE_DELAY = 1.85;

const PIN_STRIPE_COLORS = ['#FF595E', '#4D96FF', '#6BCB77', '#FFD93D', '#C77DFF', '#FF8FAB'];

export interface SurfaceSample {
  segment: TrackSegment;
  centerX: number;
  halfWidth: number;
  baseY: number;
  surfaceY: number;
  slopeZ: number;
  lateralSlopeX: number; // Combined halfpipe + tilted bank dy/dx
  platformVx: number;
  crumbleTile?: CrumbleTileRuntime;
}

export function evaluateSegmentAt(
  seg: TrackSegment,
  z: number,
  time: number
): { centerX: number; halfWidth: number; baseY: number; slopeZ: number; platformVx: number } {
  const len = Math.max(0.001, seg.zEnd - seg.zStart);
  const rawT = Math.max(0, Math.min(1, (z - seg.zStart) / len));
  const t = seg.curveType === 'smooth' ? rawT * rawT * (3 - 2 * rawT) : rawT;

  let centerX = seg.xStart + (seg.xEnd - seg.xStart) * t;
  let platformVx = 0;
  if (seg.kind === 'moving' && seg.moveAmp && seg.moveSpeed) {
    const phase = time * seg.moveSpeed + (seg.movePhase ?? 0);
    centerX += Math.sin(phase) * seg.moveAmp;
    platformVx = Math.cos(phase) * seg.moveAmp * seg.moveSpeed;
  }

  const width = seg.widthStart + (seg.widthEnd - seg.widthStart) * rawT;
  const baseY = seg.yStart + (seg.yEnd - seg.yStart) * rawT;
  const slopeZ = (seg.yEnd - seg.yStart) / len;

  return {
    centerX,
    halfWidth: width * 0.5,
    baseY,
    slopeZ,
    platformVx,
  };
}

export function sampleTrackSurface(
  segments: readonly TrackSegment[],
  x: number,
  z: number,
  time: number,
  edgeMargin = EDGE_FORGIVENESS,
  maxSurfaceY = Infinity,
  crumbleTiles?: readonly CrumbleTileRuntime[]
): SurfaceSample | null {
  let best: SurfaceSample | null = null;

  for (const seg of segments) {
    if (z < seg.zStart - 0.12 || z > seg.zEnd + 0.12) continue;
    const evald = evaluateSegmentAt(seg, z, time);
    const dx = x - evald.centerX;
    if (Math.abs(dx) > evald.halfWidth + edgeMargin) continue;

    let surfaceY = evald.baseY;
    let lateralSlopeX = 0;

    if (seg.kind === 'halfpipe' && seg.pipeDepth && evald.halfWidth > 0.1) {
      const clampedNorm = Math.max(-1, Math.min(1, dx / evald.halfWidth));
      surfaceY += seg.pipeDepth * clampedNorm * clampedNorm;
      lateralSlopeX += (2 * seg.pipeDepth * clampedNorm) / evald.halfWidth;
    }

    if (seg.tiltSlope) {
      surfaceY += dx * seg.tiltSlope;
      lateralSlopeX += seg.tiltSlope;
    }

    if (surfaceY > maxSurfaceY) continue;

    // For crumbling bridges, verify the specific tile underfoot has not already dropped away!
    let matchedTile: CrumbleTileRuntime | undefined;
    if (seg.kind === 'crumble' && crumbleTiles && crumbleTiles.length > 0) {
      let foundSolid: CrumbleTileRuntime | undefined;
      for (const tile of crumbleTiles) {
        if (tile.segmentId !== seg.id) continue;
        if (
          Math.abs(x - tile.x) <= tile.width * 0.5 + edgeMargin &&
          Math.abs(z - tile.z) <= tile.length * 0.5 + 0.15
        ) {
          if (tile.state !== 'falling') {
            foundSolid = tile;
            break;
          }
        }
      }
      if (!foundSolid) continue;
      matchedTile = foundSolid;
    }

    if (!best || surfaceY > best.surfaceY) {
      best = {
        segment: seg,
        centerX: evald.centerX,
        halfWidth: evald.halfWidth,
        baseY: evald.baseY,
        surfaceY,
        slopeZ: evald.slopeZ,
        lateralSlopeX,
        platformVx: evald.platformVx,
        crumbleTile: matchedTile,
      };
    }
  }

  return best;
}

function resolvePropGroundY(
  segments: readonly TrackSegment[],
  x: number,
  z: number,
  yHint?: number
): number {
  if (yHint !== undefined) return yHint;
  const surf = sampleTrackSurface(segments, x, z, 0, 3.8);
  if (surf) return surf.surfaceY;
  return getLowestReferenceTrackY(segments, z);
}

/** Finds lowest track surface Y around z to detect true abyss falls cleanly */
function getLowestReferenceTrackY(segments: readonly TrackSegment[], z: number): number {
  let closestDist = Infinity;
  let refY = 0;
  for (const seg of segments) {
    const clampedZ = Math.max(seg.zStart, Math.min(seg.zEnd, z));
    const dist = Math.abs(z - clampedZ);
    const len = Math.max(0.001, seg.zEnd - seg.zStart);
    const t = (clampedZ - seg.zStart) / len;
    const segY = seg.yStart + (seg.yEnd - seg.yStart) * t;
    if (dist < closestDist - 0.1 || (Math.abs(dist - closestDist) <= 0.1 && segY < refY)) {
      closestDist = dist;
      refY = segY;
    }
  }
  return refY;
}

function buildCrumbleTiles(segments: readonly TrackSegment[]): CrumbleTileRuntime[] {
  const tiles: CrumbleTileRuntime[] = [];
  let seq = 0;
  for (const seg of segments) {
    if (seg.kind !== 'crumble') continue;
    const len = seg.zEnd - seg.zStart;
    const rows = Math.max(3, Math.round(len / 3.4));
    const tileLen = len / rows;
    const cols = seg.widthStart >= 5.0 ? 2 : 1;

    for (let r = 0; r < rows; r++) {
      const z = seg.zStart + (r + 0.5) * tileLen;
      const evald = evaluateSegmentAt(seg, z, 0);
      const tileW = (evald.halfWidth * 2) / cols;
      for (let c = 0; c < cols; c++) {
        seq += 1;
        const x = evald.centerX - evald.halfWidth + (c + 0.5) * tileW;
        tiles.push({
          id: `ctile_${seq}`,
          segmentId: seg.id,
          x,
          y: evald.baseY,
          baseY: evald.baseY,
          z,
          width: tileW - 0.12,
          length: tileLen - 0.12,
          state: 'solid',
          timer: CRUMBLE_SHAKE_TIME,
          vy: 0,
        });
      }
    }
  }
  return tiles;
}

function buildBowlingPins(
  pinCount: number,
  finishZ: number,
  centerX: number,
  surfaceY: number
): BowlingPinRuntime[] {
  const pins: BowlingPinRuntime[] = [];
  const spacingX = 1.24;
  const spacingZ = 1.32;
  let created = 0;
  let row = 0;
  let lastRowZ = finishZ + 2.8;

  while (created < pinCount) {
    const remaining = pinCount - created;
    // Cap max columns per row to 7 so 24–28 pin formations fit majestically inside the wide alley
    const cols = Math.min(Math.min(row + 1, 7), remaining);
    const z = finishZ + 2.8 + row * spacingZ;
    lastRowZ = z;
    const startX = centerX - ((cols - 1) * spacingX) / 2;
    for (let col = 0; col < cols; col++) {
      pins.push({
        id: `pin_${created + 1}`,
        x: startX + col * spacingX,
        y: surfaceY + 0.85,
        baseY: surfaceY + 0.85,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        stripeColor: PIN_STRIPE_COLORS[created % PIN_STRIPE_COLORS.length],
        isKingPin: false,
        hit: false,
      });
      created += 1;
    }
    row += 1;
  }

  // Add the giant Golden King Pin right behind the center of the formation!
  pins.push({
    id: 'pin_king',
    x: centerX,
    y: surfaceY + 1.15,
    baseY: surfaceY + 1.15,
    z: lastRowZ + spacingZ * 1.15,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    stripeColor: '#FFD93D',
    isKingPin: true,
    hit: false,
  });

  return pins;
}

function multiplyQuat(
  a: [number, number, number, number],
  b: [number, number, number, number]
): [number, number, number, number] {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  const x = aw * bx + ax * bw + ay * bz - az * by;
  const y = aw * by - ax * bz + ay * bw + az * bx;
  const z = aw * bz + ax * by - ay * bx + az * bw;
  const w = aw * bw - ax * bx - ay * by - az * bz;
  const invLen = 1 / Math.hypot(x, y, z, w);
  return [x * invLen, y * invLen, z * invLen, w * invLen];
}

function axisAngleQuat(
  ax: number,
  ay: number,
  az: number,
  angle: number
): [number, number, number, number] {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return [ax * s, ay * s, az * s, Math.cos(half)];
}

/**
 * 1★ = Reach finish in 1 try
 * 2★ = >= 55% total coins (course coins + gems + giant stars + bonus gates + knocked bowling pins)
 * 3★ = >= 80% total coins
 */
export function calculateRollStars(coinsCollected: number, totalPossibleCoins: number): number {
  if (totalPossibleCoins <= 0) return 3;
  const ratio = coinsCollected / totalPossibleCoins;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.55) return 2;
  return 1;
}

export class BouncyRollEngine {
  readonly state: RollWorldState;
  private bumperCooldown = 0;

  constructor(stageId: number) {
    const level = getRollLevel(stageId);

    const startSurface = sampleTrackSurface(level.segments, 0, 4, 0, 2);
    const startY = startSurface ? startSurface.surfaceY : 0;

    const crumbleTiles = buildCrumbleTiles(level.segments);

    const boostPads: BoostPadRuntime[] = level.boostPads.map((p) => {
      const surf = sampleTrackSurface(level.segments, p.x, p.z, 0, 3.5, p.yHint !== undefined ? p.yHint + 0.6 : Infinity);
      return {
        id: p.id,
        x: p.x,
        y: resolvePropGroundY(level.segments, p.x, p.z, p.yHint),
        z: p.z,
        slopeY: surf ? surf.slopeZ : 0,
        width: p.width,
        length: p.length,
        boostSpeed: p.boostSpeed,
        launchVy: p.launchVy ?? 0,
        cooldown: 0,
      };
    });

    const bouncePads: BouncePadRuntime[] = level.bouncePads.map((p) => ({
      id: p.id,
      x: p.x,
      y: resolvePropGroundY(level.segments, p.x, p.z, p.yHint),
      z: p.z,
      radius: p.radius,
      bounceVy: p.bounceVy,
      bounceAnim: 0,
    }));

    const swingPillows: SwingPillowRuntime[] = level.swingPillows.map((p) => {
      const groundY = resolvePropGroundY(level.segments, p.pivotX, p.z);
      const pivotY = groundY + p.armLength + 1.15;
      const angle = Math.sin(p.phase) * p.maxAngle;
      return {
        id: p.id,
        pivotX: p.pivotX,
        pivotY,
        z: p.z,
        armLength: p.armLength,
        angle,
        x: p.pivotX + Math.sin(angle) * p.armLength,
        y: pivotY - Math.cos(angle) * p.armLength,
        pillowRadius: p.pillowRadius,
        color: p.color,
        cooldown: 0,
      };
    });

    const hammers: SmashingHammerRuntime[] = level.hammers.map((h) => ({
      id: h.id,
      x: h.x,
      groundY: resolvePropGroundY(level.segments, h.x, h.z, h.yHint),
      z: h.z,
      width: h.width,
      length: h.length,
      period: h.period,
      phase: h.phase,
      color: h.color,
      headHeight: 5.4,
      warningLevel: 0,
      slammed: false,
    }));

    const spikes: SpikeStripRuntime[] = level.spikes.map((sp) => ({
      id: sp.id,
      x: sp.x,
      groundY: resolvePropGroundY(level.segments, sp.x, sp.z, sp.yHint),
      z: sp.z,
      width: sp.width,
      length: sp.length,
      popup: sp.popup,
      period: sp.period ?? 3.0,
      phase: sp.phase ?? 0,
      extended: sp.popup ? 0 : 1,
      warningLevel: 0,
    }));

    const sweepers: SpinningSweeperRuntime[] = level.sweepers.map((sw) => ({
      id: sw.id,
      x: sw.x,
      groundY: resolvePropGroundY(level.segments, sw.x, sw.z, sw.yHint),
      z: sw.z,
      radius: sw.radius,
      speed: sw.speed,
      phase: sw.phase,
      angle: sw.phase,
      color: sw.color,
      cooldown: 0,
    }));

    const pushers: SidePusherRuntime[] = level.pushers.map((ps) => ({
      id: ps.id,
      side: ps.side,
      anchorX: ps.anchorX,
      groundY: resolvePropGroundY(level.segments, ps.anchorX, ps.z, ps.yHint),
      z: ps.z,
      width: ps.width,
      depth: ps.depth,
      extendDist: ps.extendDist,
      speed: ps.speed,
      phase: ps.phase,
      color: ps.color,
      currentX: ps.anchorX,
      extension: 0,
      cooldown: 0,
    }));

    const foamBlocks: FoamBlockRuntime[] = level.foamBlocks.map((b) => {
      const groundY = resolvePropGroundY(level.segments, b.x, b.z, b.yHint);
      return {
        id: b.id,
        x: b.x,
        y: groundY + b.yOffset,
        z: b.z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        size: b.size,
        color: b.color,
        hit: false,
      };
    });

    const coins: CoinRuntime[] = level.coins.map((c) => {
      const groundY = resolvePropGroundY(level.segments, c.x, c.z, c.yHint);
      const y = groundY + c.yOffset;
      return {
        id: c.id,
        x: c.x,
        y,
        z: c.z,
        baseY: y,
        kind: c.kind,
        isGiantStar: c.isGiantStar,
        value: c.value,
        collected: false,
        collectAnim: 0,
      };
    });

    const bonusGates: BonusGateRuntime[] = level.bonusGates.map((g) => ({
      id: g.id,
      x: g.x,
      y: resolvePropGroundY(level.segments, g.x, g.z),
      z: g.z,
      bonusCoins: g.bonusCoins,
      reached: false,
    }));

    const finishSeg = level.segments.find((s) => s.kind === 'finish');
    const finishCenterX = finishSeg ? finishSeg.xStart : 0;
    const finishSurfaceY = finishSeg ? finishSeg.yStart : 0;
    const bowlingPins = buildBowlingPins(
      level.pinCount,
      level.finishZ,
      finishCenterX,
      finishSurfaceY
    );

    const courseCoinTotal = coins.reduce((sum, c) => sum + c.value, 0);
    const gateCoinTotal = bonusGates.reduce((sum, g) => sum + g.bonusCoins, 0);
    const pinCoinTotal = bowlingPins.reduce(
      (sum, p) => sum + (p.isKingPin ? KING_PIN_COIN_VALUE : PIN_COIN_VALUE),
      0
    );
    const totalPossibleCoins = courseCoinTotal + gateCoinTotal + pinCoinTotal;

    this.state = {
      level,
      time: 0,
      ball: {
        x: 0,
        y: startY + BALL_RADIUS,
        z: 4,
        vx: 0,
        vy: 0,
        vz: level.cruiseSpeed * 0.55,
        radius: BALL_RADIUS,
        grounded: true,
        onIce: false,
        boostTimer: 0,
        squash: 1,
        popped: false,
        quat: [0, 0, 0, 1],
      },
      coins,
      foamBlocks,
      bowlingPins,
      swingPillows,
      hammers,
      spikes,
      sweepers,
      pushers,
      crumbleTiles,
      bouncePads,
      boostPads,
      bonusGates,
      collectedCoins: 0,
      totalPossibleCoins,
      giantStarsCollected: 0,
      coinCombo: 0,
      coinComboTimer: 0,
      pinsKnocked: 0,
      kingPinKnocked: false,
      isStrike: false,
      failed: false,
      failReason: null,
      failTimer: 0,
      failReported: false,
      finishTriggered: false,
      finishTimer: 0,
      completed: false,
      starsEarned: 0,
      progressRatio: 0,
    };

    // Sync initial hazard positions at t=0
    this.updateHazards(0, []);
  }

  step(rawDt: number, input: RollInput): RollEngineEvent[] {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const events: RollEngineEvent[] = [];
    const s = this.state;
    s.time += dt;

    if (this.bumperCooldown > 0) this.bumperCooldown = Math.max(0, this.bumperCooldown - dt);
    if (s.coinComboTimer > 0) {
      s.coinComboTimer -= dt;
      if (s.coinComboTimer <= 0) s.coinCombo = 0;
    }

    this.updateSwingPillows(dt);
    this.updateHazards(dt, events);
    this.updateCrumbleTiles(dt);
    this.updatePadTimers(dt);
    this.updateScatteredProps(dt, events);

    // Once Victory is completed & saved, freeze scoring/pin physics so HUD & SFX never drift behind modal!
    if (s.completed) {
      return events;
    }

    // One-Try failure sequence: let funny cartoon animation play briefly before showing Try Again!
    if (s.failed) {
      if (s.failReason === 'fall') {
        s.ball.vy -= GRAVITY * dt;
        s.ball.x += s.ball.vx * dt;
        s.ball.y += s.ball.vy * dt;
        s.ball.z += s.ball.vz * dt;
      }
      if (!s.failReported) {
        s.failTimer += dt;
        if (s.failTimer >= FAIL_OVERLAY_DELAY) {
          s.failReported = true;
          events.push({ type: 'fail', reason: s.failReason ?? 'fall' });
        }
      }
      return events;
    }

    const prevX = s.ball.x;
    const prevZ = s.ball.z;
    this.stepBallMotion(dt, input, events);
    if (s.failed) return events;

    // Physically accurate 3D sphere roll quaternion
    const dx = s.ball.x - prevX;
    const dz = s.ball.z - prevZ;
    const travel = Math.hypot(dx, dz);
    if (travel > 0.0001) {
      const invT = 1 / travel;
      const axisX = -dz * invT;
      const axisZ = -dx * invT;
      const angle = travel / s.ball.radius;
      const deltaQ = axisAngleQuat(axisX, 0, axisZ, angle);
      s.ball.quat = multiplyQuat(deltaQ, s.ball.quat);
    }

    s.ball.squash += (1 - s.ball.squash) * Math.min(1, dt * 11);

    // Interactive toys & hazards
    this.checkBoostPads(events);
    this.checkBouncePads(events);
    this.checkSwingPillows(events);
    this.checkHammers(events);
    if (s.failed) return events;
    this.checkSpikes(events);
    if (s.failed) return events;
    this.checkSweepers(events);
    this.checkPushers(events);
    this.checkFoamBlocks(events);
    this.checkBonusGates(events);
    this.checkCoins(dt, events);
    this.checkBowlingPins(events);

    s.progressRatio = Math.max(0, Math.min(1, (s.ball.z - 4) / Math.max(1, s.level.finishZ - 4)));

    // Finish line entry — real entry momentum drives the bowling pin smash!
    if (!s.finishTriggered && s.ball.z >= s.level.finishZ) {
      s.finishTriggered = true;
      s.finishTimer = 0;
    }

    if (s.finishTriggered && !s.completed) {
      s.finishTimer += dt;
      // Gentle natural alley friction (preserves high-speed turbo shots while slow rolls die early!)
      s.ball.vz *= Math.pow(0.68, dt);
      s.ball.vx *= Math.pow(0.45, dt);
      if (s.finishTimer >= FINISH_CELEBRATE_DELAY) {
        s.completed = true;
        s.isStrike = s.pinsKnocked >= Math.ceil(s.bowlingPins.length * 0.75);
        s.starsEarned = calculateRollStars(s.collectedCoins, s.totalPossibleCoins);
        events.push({
          type: 'finish',
          starsEarned: s.starsEarned,
          coinsCollected: s.collectedCoins,
          totalCoins: s.totalPossibleCoins,
          pinsKnocked: s.pinsKnocked,
          totalPins: s.bowlingPins.length,
          kingPinKnocked: s.kingPinKnocked,
          isStrike: s.isStrike,
        });
      }
    }

    return events;
  }

  private triggerFail(reason: FailReason, events: RollEngineEvent[]): void {
    const s = this.state;
    if (s.failed || s.finishTriggered) return;
    s.failed = true;
    s.failReason = reason;
    s.failTimer = 0;
    s.failReported = false;

    if (reason === 'squish') {
      s.ball.squash = 0.22;
      s.ball.vx = 0;
      s.ball.vy = 0;
      s.ball.vz = 0;
    } else if (reason === 'spike') {
      s.ball.popped = true;
      s.ball.vx = 0;
      s.ball.vy = 0;
      s.ball.vz = 0;
    }

    events.push({
      type: 'fail_hit',
      reason,
      x: s.ball.x,
      y: s.ball.y,
      z: s.ball.z,
    });
  }

  private stepBallMotion(dt: number, input: RollInput, events: RollEngineEvent[]): void {
    const s = this.state;
    const ball = s.ball;
    const lvl = s.level;

    const steer = Math.max(-1, Math.min(1, input.steerX));
    const speedCmd = Math.max(-1, Math.min(1, input.speedInput));

    if (ball.boostTimer > 0) {
      ball.boostTimer = Math.max(0, ball.boostTimer - dt);
    }

    // Gentle auto-roll + Turbo Up + Full Brake to 0 (stop & wait!) when holding Down
    if (!s.finishTriggered) {
      let targetVz = lvl.cruiseSpeed;
      let brakingToStop = false;
      if (speedCmd > 0.05) {
        targetVz = lvl.cruiseSpeed + (lvl.maxSpeed - lvl.cruiseSpeed) * speedCmd;
      } else if (speedCmd < -0.05) {
        const brakeNorm = Math.min(1, (-speedCmd - 0.05) / 0.8);
        targetVz = lvl.cruiseSpeed * (1 - brakeNorm);
        brakingToStop = brakeNorm > 0.85;
      }

      if (ball.boostTimer > 0 && !brakingToStop) {
        targetVz = Math.max(targetVz, lvl.maxSpeed + 2.5);
      }

      const accelRate = brakingToStop
        ? ball.onIce
          ? 3.6
          : 10.5
        : ball.grounded
          ? ball.onIce
            ? 2.8
            : 5.5
          : 1.8;

      ball.vz += (targetVz - ball.vz) * Math.min(1, dt * accelRate);
      if (brakingToStop && Math.abs(ball.vz) < 0.14) {
        ball.vz = 0;
      }

      // Lateral steering — icy tracks feel genuinely slippery, and releasing stick lets slopes/halfpipes flow!
      const maxLatSpeed = 10.8;
      const targetVx = steer * maxLatSpeed;
      const steeringActive = Math.abs(steer) > 0.05;
      const latRate = ball.grounded
        ? ball.onIce
          ? steeringActive
            ? 2.6
            : 0.9
          : steeringActive
            ? 9.2
            : 4.0
        : 4.2;
      ball.vx += (targetVx - ball.vx) * Math.min(1, dt * latRate);
    }

    const maxFloorY = ball.y + 0.9;
    const surfaceBefore = sampleTrackSurface(
      lvl.segments,
      ball.x,
      ball.z,
      s.time,
      EDGE_FORGIVENESS,
      maxFloorY,
      s.crumbleTiles
    );

    if (ball.grounded && surfaceBefore && surfaceBefore.segment.kind === 'moving') {
      ball.x += surfaceBefore.platformVx * dt;
    }

    if (ball.grounded && surfaceBefore) {
      ball.onIce = surfaceBefore.segment.kind === 'ice' || Boolean(surfaceBefore.segment.icy);

      // Trigger crumbling tile shake the instant ball rolls onto it!
      if (surfaceBefore.crumbleTile && surfaceBefore.crumbleTile.state === 'solid') {
        surfaceBefore.crumbleTile.state = 'shaking';
        events.push({
          type: 'tile_crack',
          x: surfaceBefore.crumbleTile.x,
          y: surfaceBefore.crumbleTile.baseY,
          z: surfaceBefore.crumbleTile.z,
        });
      }

      // Slope gravity along Z (when not intentionally braking to a halt)
      if (speedCmd > -0.65) {
        ball.vz -= surfaceBefore.slopeZ * 8.5 * dt;
        ball.vz = Math.max(0, Math.min(lvl.maxSpeed + 6.5, ball.vz));
      }

      // Lateral gravity from halfpipe walls & tilted/banked tracks!
      if (surfaceBefore.lateralSlopeX !== 0) {
        ball.vx -= surfaceBefore.lateralSlopeX * 34.0 * dt;
      }
    } else {
      ball.onIce = false;
    }

    // Gravity & integration
    ball.vy -= GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;

    // Ground & guardrail collision
    const surface = sampleTrackSurface(
      lvl.segments,
      ball.x,
      ball.z,
      s.time,
      EDGE_FORGIVENESS,
      ball.y + 0.9,
      s.crumbleTiles
    );

    if (surface) {
      const seg = surface.segment;
      const minX = surface.centerX - surface.halfWidth + ball.radius * 0.72;
      const maxX = surface.centerX + surface.halfWidth - ball.radius * 0.72;

      if (!lvl.oneTryEnabled || (ball.y >= surface.surfaceY - 0.9 && ball.y <= surface.surfaceY + 2.2)) {
        if (seg.guardLeft && ball.x < minX) {
          ball.x = minX;
          if (ball.vx < -1.8 && this.bumperCooldown <= 0) {
            this.bumperCooldown = 0.22;
            ball.squash = 0.84;
            events.push({ type: 'bumper', x: ball.x, y: ball.y, z: ball.z });
          }
          ball.vx = Math.abs(ball.vx) * 0.52 + 2.2;
        }
        if (seg.guardRight && ball.x > maxX) {
          ball.x = maxX;
          if (ball.vx > 1.8 && this.bumperCooldown <= 0) {
            this.bumperCooldown = 0.22;
            ball.squash = 0.84;
            events.push({ type: 'bumper', x: ball.x, y: ball.y, z: ball.z });
          }
          ball.vx = -Math.abs(ball.vx) * 0.52 - 2.2;
        }
      }

      const clampedSurface =
        sampleTrackSurface(
          lvl.segments,
          ball.x,
          ball.z,
          s.time,
          EDGE_FORGIVENESS,
          ball.y + 0.9,
          s.crumbleTiles
        ) ?? surface;
      const floorY = clampedSurface.surfaceY + ball.radius;

      if (ball.y <= floorY && ball.y >= clampedSurface.surfaceY - 1.35 && ball.vy <= 2.5) {
        if (!ball.grounded && ball.vy < -5.5) {
          ball.squash = 0.76;
        }
        ball.y = floorY;
        ball.vy = Math.max(0, clampedSurface.slopeZ * ball.vz * 0.35);
        ball.grounded = true;
      } else if (ball.y > floorY + 0.18) {
        ball.grounded = false;
      }
    } else {
      ball.grounded = false;
    }

    // Clamp inside finish alley end wall
    if (s.finishTriggered) {
      const finishSeg = lvl.segments.find((seg) => seg.kind === 'finish');
      if (finishSeg) {
        const endZ = finishSeg.zEnd - 1.4;
        if (ball.z > endZ) {
          ball.z = endZ;
          ball.vz = 0;
        }
      }
    }

    // Abyss fall detection -> One-Try fail (or safe gentle bounce back in World 1 safe playground!)
    const refY = getLowestReferenceTrackY(lvl.segments, ball.z);
    if (!s.finishTriggered && ball.y < refY - 3.6) {
      if (!lvl.oneTryEnabled) {
        const safeSeg = lvl.segments.find((seg) => ball.z >= seg.zStart && ball.z <= seg.zEnd) ?? lvl.segments[0];
        const evald = evaluateSegmentAt(safeSeg, Math.max(safeSeg.zStart, Math.min(safeSeg.zEnd, ball.z)), s.time);
        ball.x = evald.centerX;
        ball.y = evald.baseY + BALL_RADIUS + 0.25;
        ball.vx = 0;
        ball.vy = 0;
        ball.grounded = true;
      } else {
        this.triggerFail('fall', events);
      }
    }
  }

  private updateSwingPillows(dt: number): void {
    const s = this.state;
    for (let i = 0; i < s.swingPillows.length; i++) {
      const p = s.swingPillows[i];
      const def = s.level.swingPillows[i];
      p.angle = Math.sin(s.time * def.speed + def.phase) * def.maxAngle;
      p.x = p.pivotX + Math.sin(p.angle) * p.armLength;
      p.y = p.pivotY - Math.cos(p.angle) * p.armLength;
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
    }
  }

  private updateHazards(dt: number, events: RollEngineEvent[]): void {
    const s = this.state;

    // 1. Smashing Hammers
    for (const h of s.hammers) {
      const u = (((s.time + h.phase) % h.period) + h.period) % h.period / h.period;
      const wasSlammed = h.slammed;
      if (u < 0.5) {
        h.headHeight = 5.4;
        h.warningLevel = 0;
        h.slammed = false;
      } else if (u < 0.72) {
        const prog = (u - 0.5) / 0.22;
        h.headHeight = 5.4 + Math.sin(s.time * 34) * 0.14 * prog;
        h.warningLevel = prog;
        h.slammed = false;
      } else if (u < 0.79) {
        const prog = (u - 0.72) / 0.07;
        h.headHeight = 5.4 * (1 - prog * prog);
        h.warningLevel = 1;
        h.slammed = prog > 0.75;
      } else if (u < 0.93) {
        h.headHeight = 0;
        h.warningLevel = 0.45;
        h.slammed = true;
      } else {
        const prog = (u - 0.93) / 0.07;
        h.headHeight = 5.4 * prog;
        h.warningLevel = 0;
        h.slammed = false;
      }

      if (h.slammed && !wasSlammed && Math.abs(h.z - s.ball.z) < 28) {
        events.push({ type: 'hammer_slam', x: h.x, y: h.groundY, z: h.z });
      }
    }

    // 2. Pop-Up Toy Spikes
    for (const sp of s.spikes) {
      if (!sp.popup) {
        sp.extended = 1;
        sp.warningLevel = 0;
        continue;
      }
      const u = (((s.time + sp.phase) % sp.period) + sp.period) % sp.period / sp.period;
      if (u < 0.44) {
        sp.extended = 0;
        sp.warningLevel = 0;
      } else if (u < 0.6) {
        sp.extended = 0.08;
        sp.warningLevel = (u - 0.44) / 0.16;
      } else if (u < 0.92) {
        sp.extended = 1;
        sp.warningLevel = 0;
      } else {
        sp.extended = 1 - (u - 0.92) / 0.08;
        sp.warningLevel = 0;
      }
    }

    // 3. Spinning Sweepers
    for (const sw of s.sweepers) {
      sw.angle = s.time * sw.speed + sw.phase;
      if (sw.cooldown > 0) sw.cooldown = Math.max(0, sw.cooldown - dt);
    }

    // 4. Side Pusher Pistons
    for (const ps of s.pushers) {
      const raw = 0.5 - 0.5 * Math.cos(s.time * ps.speed + ps.phase);
      ps.extension = Math.pow(raw, 1.35);
      const dir = ps.side === 'left' ? 1 : -1;
      ps.currentX = ps.anchorX + dir * ps.extension * ps.extendDist;
      if (ps.cooldown > 0) ps.cooldown = Math.max(0, ps.cooldown - dt);
    }
  }

  private updateCrumbleTiles(dt: number): void {
    for (const tile of this.state.crumbleTiles) {
      if (tile.state === 'shaking') {
        tile.timer -= dt;
        if (tile.timer <= 0) {
          tile.state = 'falling';
        }
      } else if (tile.state === 'falling') {
        tile.vy -= GRAVITY * 0.7 * dt;
        tile.y += tile.vy * dt;
      }
    }
  }

  private updatePadTimers(dt: number): void {
    for (const p of this.state.boostPads) {
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
    }
    for (const p of this.state.bouncePads) {
      if (p.bounceAnim > 0) p.bounceAnim = Math.max(0, p.bounceAnim - dt * 2.8);
    }
  }

  private updateScatteredProps(dt: number, events: RollEngineEvent[]): void {
    for (const blk of this.state.foamBlocks) {
      if (!blk.hit) continue;
      blk.vy -= GRAVITY * 0.72 * dt;
      blk.x += blk.vx * dt;
      blk.y += blk.vy * dt;
      blk.z += blk.vz * dt;
      blk.rx += blk.vrx * dt;
      blk.ry += blk.vry * dt;
      blk.rz += blk.vrz * dt;
    }

    const pins = this.state.bowlingPins;
    for (const pin of pins) {
      if (!pin.hit) continue;
      pin.vy -= GRAVITY * 0.78 * dt;
      pin.x += pin.vx * dt;
      pin.y += pin.vy * dt;
      pin.z += pin.vz * dt;
      pin.rx += pin.vrx * dt;
      pin.ry += pin.vry * dt;
      pin.rz += pin.vrz * dt;

      // Soft floor bounce inside finish deck so pins roll & clatter naturally!
      const floorY = pin.baseY - 0.45;
      if (pin.y < floorY) {
        pin.y = floorY;
        pin.vy = Math.abs(pin.vy) * 0.34;
        pin.vx *= 0.88;
        pin.vz *= 0.88;
      }

      // Authentic pin-to-pin domino collision!
      const speed = Math.hypot(pin.vx, pin.vz);
      if (speed > 2.2) {
        for (const other of pins) {
          if (other.hit || other === pin) continue;
          const dx = other.x - pin.x;
          const dz = other.z - pin.z;
          const dist = Math.hypot(dx, dz);
          const touchDist = other.isKingPin ? 1.18 : 1.02;
          if (dist < touchDist) {
            const invD = dist > 0.01 ? 1 / dist : 1;
            const nx = dist > 0.01 ? dx * invD : 0.25;
            const nz = dist > 0.01 ? dz * invD : 1;
            this.knockSinglePin(
              other,
              nx * speed * 0.72 + pin.vx * 0.35,
              Math.max(4.5, speed * 0.82) * Math.max(0.35, nz),
              events
            );
          }
        }
      }
    }
  }

  private checkBoostPads(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const pad of this.state.boostPads) {
      if (pad.cooldown > 0) continue;
      const inX = Math.abs(ball.x - pad.x) <= pad.width * 0.55 + ball.radius * 0.5;
      const inZ = Math.abs(ball.z - pad.z) <= pad.length * 0.55;
      const inY = Math.abs(ball.y - pad.y) <= 2.0;
      if (inX && inZ && inY) {
        pad.cooldown = 0.55;
        ball.vz = Math.max(ball.vz, pad.boostSpeed);
        ball.boostTimer = 0.95;
        if (pad.launchVy > 0) {
          ball.vy = Math.max(ball.vy, pad.launchVy);
          ball.grounded = false;
          ball.squash = 1.24;
        }
        events.push({ type: 'boost', x: ball.x, y: ball.y, z: ball.z });
      }
    }
  }

  private checkBouncePads(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const pad of this.state.bouncePads) {
      if (pad.bounceAnim > 0.65) continue;
      const distXZ = Math.hypot(ball.x - pad.x, ball.z - pad.z);
      const inY = Math.abs(ball.y - (pad.y + ball.radius)) <= 1.5;
      if (distXZ <= pad.radius + ball.radius * 0.65 && inY) {
        pad.bounceAnim = 1;
        ball.vy = pad.bounceVy;
        ball.vz = Math.max(ball.vz, this.state.level.cruiseSpeed * 1.12);
        ball.grounded = false;
        ball.squash = 1.3;
        events.push({ type: 'trampoline', x: pad.x, y: pad.y, z: pad.z });
      }
    }
  }

  private checkSwingPillows(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const p of this.state.swingPillows) {
      if (p.cooldown > 0) continue;
      const dx = ball.x - p.x;
      const dy = ball.y - p.y;
      const dz = ball.z - p.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < ball.radius + p.pillowRadius) {
        p.cooldown = 0.42;
        const pushX = dx >= 0 ? 6.4 : -6.4;
        ball.vx = pushX;
        ball.vz = Math.max(3.5, ball.vz * 0.65);
        ball.vy = Math.max(ball.vy, 3.2);
        ball.squash = 0.78;
        events.push({ type: 'bumper', x: p.x, y: p.y, z: p.z });
      }
    }
  }

  private checkHammers(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const h of this.state.hammers) {
      if (h.headHeight > 1.35) continue;
      const inX = Math.abs(ball.x - h.x) <= h.width * 0.5 + ball.radius * 0.45;
      const inZ = Math.abs(ball.z - h.z) <= h.length * 0.5 + ball.radius * 0.45;
      const inY = ball.y >= h.groundY - 0.4 && ball.y <= h.groundY + h.headHeight + 1.4;
      if (inX && inZ && inY) {
        this.triggerFail('squish', events);
        return;
      }
    }
  }

  private checkSpikes(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const sp of this.state.spikes) {
      if (sp.extended < 0.45) continue;
      const inX = Math.abs(ball.x - sp.x) <= sp.width * 0.5 + ball.radius * 0.35;
      const inZ = Math.abs(ball.z - sp.z) <= sp.length * 0.5 + ball.radius * 0.35;
      // Jumping cleanly over spikes with trampoline/ramp clears them!
      const inY = ball.y >= sp.groundY - 0.3 && ball.y <= sp.groundY + 1.32;
      if (inX && inZ && inY) {
        this.triggerFail('spike', events);
        return;
      }
    }
  }

  private checkSweepers(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const sw of this.state.sweepers) {
      if (sw.cooldown > 0) continue;
      const barY = sw.groundY + 0.72;
      if (Math.abs(ball.y - barY) > 1.15) continue;

      // Closest point on rotating bar segment [-radius, +radius]
      const dirX = Math.cos(sw.angle);
      const dirZ = Math.sin(sw.angle);
      const rx = ball.x - sw.x;
      const rz = ball.z - sw.z;
      const proj = Math.max(-sw.radius, Math.min(sw.radius, rx * dirX + rz * dirZ));
      const cx = sw.x + dirX * proj;
      const cz = sw.z + dirZ * proj;
      const dist = Math.hypot(ball.x - cx, ball.z - cz);

      if (dist < ball.radius + 0.4) {
        sw.cooldown = 0.38;
        const sign = Math.sign(sw.speed) || 1;
        // Tangential whack perpendicular to bar + slight bounce!
        const tanX = -dirZ * sign * Math.sign(proj || 1);
        const tanZ = dirX * sign * Math.sign(proj || 1);
        ball.vx = tanX * 10.5 + (rx >= 0 ? 3.5 : -3.5);
        ball.vz = Math.max(2.0, ball.vz * 0.55 + tanZ * 3.5);
        ball.vy = Math.max(ball.vy, 3.8);
        ball.squash = 0.75;
        events.push({ type: 'bumper', x: cx, y: barY, z: cz });
      }
    }
  }

  private checkPushers(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    for (const ps of this.state.pushers) {
      if (ps.cooldown > 0) continue;
      const inX = Math.abs(ball.x - ps.currentX) <= ps.width * 0.5 + ball.radius * 0.55;
      const inZ = Math.abs(ball.z - ps.z) <= ps.depth * 0.5 + ball.radius * 0.55;
      const inY = ball.y >= ps.groundY - 0.3 && ball.y <= ps.groundY + 2.0;
      if (inX && inZ && inY) {
        ps.cooldown = 0.36;
        const pushDir = ps.side === 'left' ? 1 : -1;
        ball.vx = pushDir * 12.8;
        ball.vy = Math.max(ball.vy, 3.0);
        ball.squash = 0.78;
        events.push({ type: 'bumper', x: ball.x, y: ball.y, z: ball.z });
      }
    }
  }

  private checkFoamBlocks(events: RollEngineEvent[]): void {
    const ball = this.state.ball;
    let triggered = false;
    for (const blk of this.state.foamBlocks) {
      if (blk.hit) continue;
      const dx = blk.x - ball.x;
      const dy = blk.y - ball.y;
      const dz = blk.z - ball.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < ball.radius + blk.size * 0.72) {
        blk.hit = true;
        const spreadX = (dx === 0 ? 0.3 : dx) * 3.8;
        blk.vx = spreadX + ball.vx * 0.5;
        blk.vy = 5.5 + Math.abs(dx) * 1.6;
        blk.vz = Math.max(9.5, ball.vz * 1.25);
        blk.vrx = 6.5;
        blk.vry = (dx >= 0 ? 1 : -1) * 5.2;
        blk.vrz = (dx >= 0 ? -1 : 1) * 4.8;
        if (!triggered) {
          triggered = true;
          events.push({ type: 'block_hit', x: blk.x, y: blk.y, z: blk.z });
        }
      }
    }
  }

  private checkBonusGates(events: RollEngineEvent[]): void {
    const s = this.state;
    for (const g of s.bonusGates) {
      if (g.reached) continue;
      if (s.ball.z >= g.z - 0.6) {
        g.reached = true;
        s.collectedCoins += g.bonusCoins;
        events.push({ type: 'bonus_gate', bonusCoins: g.bonusCoins, x: g.x, y: g.y, z: g.z });
      }
    }
  }

  private checkCoins(dt: number, events: RollEngineEvent[]): void {
    const s = this.state;
    const ball = s.ball;
    const baseMagnet = s.level.magnetRadius;

    for (const coin of s.coins) {
      if (coin.collected) {
        if (coin.collectAnim < 1) {
          coin.collectAnim = Math.min(1, coin.collectAnim + dt * 5.5);
          coin.x += (ball.x - coin.x) * Math.min(1, dt * 14);
          coin.y += (ball.y + 0.5 - coin.y) * Math.min(1, dt * 14);
          coin.z += (ball.z - coin.z) * Math.min(1, dt * 14);
        }
        continue;
      }

      const dx = ball.x - coin.x;
      const dy = ball.y - coin.y;
      const dz = ball.z - coin.z;
      const dist = Math.hypot(dx, dy, dz);
      const pickupR = coin.isGiantStar ? baseMagnet * 1.22 : coin.kind === 'gem' ? baseMagnet * 1.05 : baseMagnet;

      if (dist <= pickupR) {
        coin.collected = true;
        coin.collectAnim = 0.01;
        s.collectedCoins += coin.value;
        if (coin.isGiantStar) {
          s.giantStarsCollected += 1;
        }
        s.coinCombo = Math.min(10, s.coinCombo + 1);
        s.coinComboTimer = 1.4;
        events.push({
          type: 'coin',
          combo: s.coinCombo,
          kind: coin.kind,
          isGiantStar: coin.isGiantStar,
          x: coin.x,
          y: coin.y,
          z: coin.z,
        });
      }
    }
  }

  private checkBowlingPins(events: RollEngineEvent[]): void {
    const s = this.state;
    const ball = s.ball;

    for (const pin of s.bowlingPins) {
      if (pin.hit) continue;
      const dx = pin.x - ball.x;
      const dz = pin.z - ball.z;
      const distXZ = Math.hypot(dx, dz);
      const pinRadius = pin.isKingPin ? 0.62 : 0.48;
      if (distXZ < ball.radius + pinRadius + 0.12) {
        const impactSpeed = Math.max(4.5, Math.hypot(ball.vx, ball.vz));
        const invD = distXZ > 0.01 ? 1 / distXZ : 1;
        const nx = distXZ > 0.01 ? dx * invD : 0.2;
        const nz = distXZ > 0.01 ? dz * invD : 1;

        this.knockSinglePin(
          pin,
          nx * impactSpeed * 0.55 + ball.vx * 0.45,
          Math.max(4.2, ball.vz * 0.96) * Math.max(0.45, nz),
          events
        );

        // Realistic slight momentum transfer slows ball down per pin struck!
        ball.vz *= pin.isKingPin ? 0.88 : 0.945;
      }
    }
  }

  private knockSinglePin(
    pin: BowlingPinRuntime,
    vx: number,
    vz: number,
    events: RollEngineEvent[]
  ): void {
    if (pin.hit) return;
    pin.hit = true;
    pin.vx = vx;
    pin.vy = 4.6 + Math.min(5.2, Math.hypot(vx, vz) * 0.28);
    pin.vz = vz;
    pin.vrx = 6.5 + Math.min(6, Math.abs(vz) * 0.35);
    pin.vry = (vx >= 0 ? 1 : -1) * 5.8;
    pin.vrz = -(vx >= 0 ? 1 : -1) * 7.2;

    this.state.pinsKnocked += 1;
    const coinReward = pin.isKingPin ? KING_PIN_COIN_VALUE : PIN_COIN_VALUE;
    this.state.collectedCoins += coinReward;
    if (pin.isKingPin) {
      this.state.kingPinKnocked = true;
    }

    events.push({
      type: 'pin_knock',
      count: this.state.pinsKnocked,
      isKingPin: pin.isKingPin,
      x: pin.x,
      y: pin.y,
      z: pin.z,
    });
  }
}
