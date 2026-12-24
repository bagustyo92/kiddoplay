import { getGoalieDef, getSkaterDef } from './catalog';
import {
  BONK_BATTLE_MAX_SHIELDS,
  BONK_BATTLE_TARGET_STARS,
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  GOALIE_BASE_RADIUS,
  MAX_BONK_CHARGE_TIME,
  MAX_CHARGE_TIME,
  POWERUP_RADIUS,
  PUCK_BASE_RADIUS,
  PUCK_JUMBO_MULT,
  RINK_CORNER_R,
  RINK_HALF_H,
  RINK_HALF_W,
  SKATER_RADIUS,
  type IceBonkGoalieState,
  type IceBonkMatchConfig,
  type IceBonkPlayerInput,
  type IceBonkPowerUpKind,
  type IceBonkPuckState,
  type IceBonkSkaterState,
  type IceBonkState,
  type IceBonkTeam,
} from './types';

const MAX_DT = 0.05;
const POST_RADIUS = 0.16;
const COUNTDOWN_DURATION = 2.1;
const COUNTDOWN_TICK_STEP = 0.7;
const GOAL_PHASE_DURATION = 1.75;
const GOAL_FINISH_PHASE_DURATION = 1.5;
const OVERTIME_INTRO_DURATION = 1.1;
const POWERUP_FIRST_SPAWN_SEC = 9.0;
const POWERUP_RESPAWN_SEC = 15.0;
const POWERUP_TTL_SEC = 12.0;
const PUCK_MAX_SPEED = 42;
const BOARD_RESTITUTION = 0.8;
const POST_RESTITUTION = 0.86;
const LIGHT_BONK_SPEED = 14.2;
const BONK_SPEED_BONUS = 4.4;
const LIGHT_DASH_DURATION = 0.2;
const DASH_DURATION_BONUS = 0.1;
const LIGHT_DASH_COOLDOWN = 0.48;
const DASH_COOLDOWN_BONUS = 0.47;
const LIGHT_DIZZY_DURATION = 0.45;
const DIZZY_DURATION_BONUS = 1.3;
const LIGHT_INVULN_DURATION = 0.9;
const HEAVY_INVULN_GRACE = 1.45;
const WHIFF_DURATION = 0.35;
const WHIFF_POWER_THRESHOLD = 0.5;
const BONK_HEAVY_POWER_THRESHOLD = 0.6;
const BONK_DOUBLE_SHIELD_THRESHOLD = 0.85;
const BONK_LIGHT_TIME_CUTOFF = 0.2;
const BONK_CHARGE_MIN_WINDOW = 0.14;
const BONK_CHARGE_SPEED_MULT = 0.56;
const CHARGE_MAX_EMIT_RATIO = 0.99;
const SIT_DOWN_DURATION = 2.4;
const CARVE_COOLDOWN = 0.18;
const ASSIST_DEADZONE = 0.35;

const SKATER_START_X = 4.2;
const GOALIE_CREASE_OFFSET = 0.92;

const POWERUP_ORDER: readonly IceBonkPowerUpKind[] = ['rocket', 'jumbo', 'freeze', 'turbo'];

const POWERUP_SPAWN_SPOTS: readonly { x: number; z: number }[] = [
  { x: 0, z: 0 },
  { x: 0, z: -2.4 },
  { x: 0, z: 2.4 },
  { x: -1.4, z: -1.6 },
  { x: 1.4, z: 1.6 },
  { x: -1.4, z: 1.6 },
  { x: 1.4, z: -1.6 },
];

const GOALPOSTS: readonly { x: number; z: number }[] = [
  { x: -RINK_HALF_W, z: -GOAL_HALF_WIDTH },
  { x: -RINK_HALF_W, z: GOAL_HALF_WIDTH },
  { x: RINK_HALF_W, z: -GOAL_HALF_WIDTH },
  { x: RINK_HALF_W, z: GOAL_HALF_WIDTH },
];

interface EngineMeta {
  carveCooldowns: [number, number];
  powerUpSpawnIndex: number;
  aiWasPressing: [boolean, boolean];
  aiDashWait: [number, number];
  aiBonkHoldTarget: [number, number];
  shotChargeMaxEmitted: [boolean, boolean];
  bonkChargeMaxEmitted: [boolean, boolean];
}

const stateMeta = new WeakMap<IceBonkState, EngineMeta>();

function createEmptyMeta(): EngineMeta {
  return {
    carveCooldowns: [0, 0],
    powerUpSpawnIndex: 0,
    aiWasPressing: [false, false],
    aiDashWait: [0, 0],
    aiBonkHoldTarget: [0, 0],
    shotChargeMaxEmitted: [false, false],
    bonkChargeMaxEmitted: [false, false],
  };
}

function getMeta(state: IceBonkState): EngineMeta {
  let meta = stateMeta.get(state);
  if (!meta) {
    meta = createEmptyMeta();
    stateMeta.set(state, meta);
  }
  return meta;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

function safeNum(v: number | undefined, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(from: number, to: number, t: number): number {
  const diff = normalizeAngle(to - from);
  return normalizeAngle(from + diff * clamp(t, 0, 1));
}

function createSkaterState(config: IceBonkMatchConfig, team: IceBonkTeam): IceBonkSkaterState {
  const isBonkBattle = config.rule === 'bonk-battle';
  const maxShields = isBonkBattle ? BONK_BATTLE_MAX_SHIELDS : 0;
  const facing = team === 0 ? 0 : Math.PI;
  return {
    team,
    id: team === 0 ? config.p1Skater : config.p2Skater,
    x: team === 0 ? -SKATER_START_X : SKATER_START_X,
    z: 0,
    vx: 0,
    vz: 0,
    facing,
    hasPuck: false,
    charging: false,
    chargeTime: 0,
    chargeRatio: 0,
    aimAngle: facing,
    bonkCharging: false,
    bonkChargeTime: 0,
    bonkChargeRatio: 0,
    bonkAimAngle: facing,
    dashTimer: 0,
    dashCooldown: 0,
    dashPower: 0,
    dashHit: false,
    whiffTimer: 0,
    dizzyTimer: 0,
    heavyKnockdown: false,
    invulnTimer: 0,
    sitDownTimer: 0,
    shields: maxShields,
    maxShields,
    turboTimer: 0,
    rocketReady: false,
    onFire: false,
    consecutiveGoals: 0,
    stridePhase: 0,
    squash: 0,
    celebrateHop: 0,
  };
}

function createGoalieState(config: IceBonkMatchConfig, team: IceBonkTeam): IceBonkGoalieState {
  const id = team === 0 ? config.p1Goalie : config.p2Goalie;
  const def = getGoalieDef(id);
  return {
    team,
    id,
    x: team === 0 ? -RINK_HALF_W + GOALIE_CREASE_OFFSET : RINK_HALF_W - GOALIE_CREASE_OFFSET,
    z: 0,
    vx: 0,
    vz: 0,
    facing: team === 0 ? 0 : Math.PI,
    radius: GOALIE_BASE_RADIUS * def.widthMult,
    frozenTimer: 0,
    saveFlashTimer: 0,
    hopPhase: team === 0 ? 0 : Math.PI * 0.5,
  };
}

function createPuckState(): IceBonkPuckState {
  return {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    spin: 0,
    radius: PUCK_BASE_RADIUS,
    ownerTeam: null,
    lastTouchTeam: null,
    pickupCooldown: 0,
    isFire: false,
    isRocket: false,
    jumboTimer: 0,
    speed: 0,
  };
}

export function createEmptyInput(): IceBonkPlayerInput {
  return {
    moveX: 0,
    moveZ: 0,
    actionDown: false,
    actionJustPressed: false,
    actionJustReleased: false,
    assistActive: false,
  };
}

export function createInitialState(config: IceBonkMatchConfig): IceBonkState {
  const state: IceBonkState = {
    config: { ...config },
    phase: 'countdown',
    phaseTimer: COUNTDOWN_DURATION,
    countdownLastTick: 4,
    timeRemaining: config.durationSec,
    elapsed: 0,
    isOvertime: false,
    scores: [0, 0],
    bonkStars: [0, 0],
    skaters: [createSkaterState(config, 0), createSkaterState(config, 1)],
    goalies: [createGoalieState(config, 0), createGoalieState(config, 1)],
    puck: createPuckState(),
    powerUp: {
      active: false,
      kind: 'rocket',
      x: 0,
      z: 0,
      bobPhase: 0,
      ttl: 0,
      nextSpawnTimer: POWERUP_FIRST_SPAWN_SEC,
    },
    lastScoringTeam: null,
    winner: null,
    stats: {
      goalsP1: 0,
      goalsP2: 0,
      bonksP1: 0,
      bonksP2: 0,
      savesP1: 0,
      savesP2: 0,
      powerUpsP1: 0,
      powerUpsP2: 0,
      bestStreakP1: 0,
    },
    events: [],
  };
  stateMeta.set(state, createEmptyMeta());
  return state;
}

export function isPointInsideRink(x: number, z: number, margin = 0): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(margin)) {
    return false;
  }
  const m = Math.max(0, margin);
  const ix = RINK_HALF_W - RINK_CORNER_R;
  const iz = RINK_HALF_H - RINK_CORNER_R;
  const innerR = Math.max(0, RINK_CORNER_R - m);
  const qx = Math.abs(x) - ix;
  const qz = Math.abs(z) - iz;
  if (qx > 0 && qz > 0) {
    return qx * qx + qz * qz <= innerR * innerR + 1e-9;
  }
  return Math.abs(x) <= RINK_HALF_W - m + 1e-9 && Math.abs(z) <= RINK_HALF_H - m + 1e-9;
}

function resolveSkaterRinkBounds(skater: IceBonkSkaterState): void {
  const m = SKATER_RADIUS;
  const ix = RINK_HALF_W - RINK_CORNER_R;
  const iz = RINK_HALF_H - RINK_CORNER_R;
  const innerR = Math.max(0, RINK_CORNER_R - m);
  const ax = Math.abs(skater.x);
  const az = Math.abs(skater.z);
  const qx = ax - ix;
  const qz = az - iz;

  if (qx > 0 && qz > 0) {
    const dist = Math.hypot(qx, qz);
    if (dist > innerR && dist > 1e-6) {
      const sx = skater.x >= 0 ? 1 : -1;
      const sz = skater.z >= 0 ? 1 : -1;
      const nx = -(sx * qx) / dist;
      const nz = -(sz * qz) / dist;
      skater.x = sx * (ix + (qx / dist) * innerR);
      skater.z = sz * (iz + (qz / dist) * innerR);
      const vn = skater.vx * nx + skater.vz * nz;
      if (vn < 0) {
        skater.vx -= 1.18 * vn * nx;
        skater.vz -= 1.18 * vn * nz;
      }
    }
    return;
  }

  const maxX = RINK_HALF_W - m;
  const maxZ = RINK_HALF_H - m;
  if (skater.x > maxX) {
    skater.x = maxX;
    if (skater.vx > 0) skater.vx *= -0.18;
  } else if (skater.x < -maxX) {
    skater.x = -maxX;
    if (skater.vx < 0) skater.vx *= -0.18;
  }
  if (skater.z > maxZ) {
    skater.z = maxZ;
    if (skater.vz > 0) skater.vz *= -0.18;
  } else if (skater.z < -maxZ) {
    skater.z = -maxZ;
    if (skater.vz < 0) skater.vz *= -0.18;
  }
}

function getNormalizedSteering(
  skater: IceBonkSkaterState,
  input: IceBonkPlayerInput
): { moveX: number; moveZ: number; mag: number } {
  let mx = safeNum(input.moveX, 0);
  let mz = safeNum(input.moveZ, 0);

  if (
    input.assistActive &&
    typeof input.assistTargetX === 'number' &&
    typeof input.assistTargetZ === 'number' &&
    Number.isFinite(input.assistTargetX) &&
    Number.isFinite(input.assistTargetZ)
  ) {
    const dx = input.assistTargetX - skater.x;
    const dz = input.assistTargetZ - skater.z;
    const dist = Math.hypot(dx, dz);
    if (dist > ASSIST_DEADZONE) {
      const throttle = clamp((dist - ASSIST_DEADZONE) / 0.85 + 0.35, 0.35, 1);
      mx = (dx / dist) * throttle;
      mz = (dz / dist) * throttle;
    } else {
      mx = 0;
      mz = 0;
    }
  }

  const mag = Math.hypot(mx, mz);
  if (mag > 1) {
    mx /= mag;
    mz /= mag;
    return { moveX: mx, moveZ: mz, mag: 1 };
  }
  return { moveX: mx, moveZ: mz, mag };
}

function applyOwnGoalSoftReboundGuard(puck: IceBonkPuckState): void {
  let defendTeam: IceBonkTeam | null = null;
  let goalX = 0;

  if (puck.x < -4 && puck.lastTouchTeam === 0 && puck.vx < -0.5) {
    defendTeam = 0;
    goalX = -RINK_HALF_W;
  } else if (puck.x > 4 && puck.lastTouchTeam === 1 && puck.vx > 0.5) {
    defendTeam = 1;
    goalX = RINK_HALF_W;
  }

  if (defendTeam === null) return;

  const t = (goalX - puck.x) / puck.vx;
  if (t <= 0 || t > 2.5) return;

  const projectedZ = puck.z + puck.vz * t;
  const dangerHalf = GOAL_HALF_WIDTH + 0.55;
  if (Math.abs(projectedZ) < dangerHalf) {
    const awaySign = puck.z >= 0 ? 1 : -1;
    const speed = Math.hypot(puck.vx, puck.vz);
    if (Math.abs(puck.z) > GOAL_HALF_WIDTH && puck.vz * puck.z < 0) {
      // Coming off a side/corner wall toward the crease: soften Z speed toward center
      // so the puck hugs its outer lane safely without bouncing back into the same wall.
      puck.vz *= 0.2;
      puck.vx *= 0.72;
    } else {
      const deflectZ = Math.max(Math.abs(puck.vz) * 1.15, speed * 0.42, 2.2);
      puck.vz = awaySign * deflectZ;
      puck.vx *= 0.72;
    }
    puck.speed = Math.hypot(puck.vx, puck.vz);
  }
}

function finishMatch(state: IceBonkState, winner: IceBonkTeam): void {
  state.phase = 'finished';
  state.phaseTimer = 0;
  state.winner = winner;
  state.events.push({ type: 'match_end', winner });
}

function resetForFaceoff(state: IceBonkState): void {
  const meta = getMeta(state);
  meta.shotChargeMaxEmitted = [false, false];
  meta.bonkChargeMaxEmitted = [false, false];
  meta.aiBonkHoldTarget = [0, 0];
  meta.aiWasPressing = [false, false];
  for (let i = 0; i < 2; i += 1) {
    const team = i as IceBonkTeam;
    const s = state.skaters[team];
    s.x = team === 0 ? -SKATER_START_X : SKATER_START_X;
    s.z = 0;
    s.vx = 0;
    s.vz = 0;
    s.facing = team === 0 ? 0 : Math.PI;
    s.aimAngle = s.facing;
    s.hasPuck = false;
    s.charging = false;
    s.chargeTime = 0;
    s.chargeRatio = 0;
    s.bonkCharging = false;
    s.bonkChargeTime = 0;
    s.bonkChargeRatio = 0;
    s.bonkAimAngle = s.facing;
    s.dashTimer = 0;
    s.dashCooldown = 0;
    s.dashPower = 0;
    s.dashHit = false;
    s.whiffTimer = 0;
    s.dizzyTimer = 0;
    s.heavyKnockdown = false;
    s.invulnTimer = 0;
    s.sitDownTimer = 0;
    s.squash = 0;
    s.celebrateHop = 0;

    const g = state.goalies[team];
    g.x = team === 0 ? -RINK_HALF_W + GOALIE_CREASE_OFFSET : RINK_HALF_W - GOALIE_CREASE_OFFSET;
    g.z = 0;
    g.vx = 0;
    g.vz = 0;
    g.saveFlashTimer = 0;
  }

  state.puck.x = 0;
  state.puck.z = 0;
  state.puck.vx = 0;
  state.puck.vz = 0;
  state.puck.spin = 0;
  state.puck.speed = 0;
  state.puck.ownerTeam = null;
  state.puck.lastTouchTeam = null;
  state.puck.pickupCooldown = 0;
  state.puck.isFire = false;
  state.puck.isRocket = false;
  state.puck.jumboTimer = 0;
  state.puck.radius = PUCK_BASE_RADIUS;

  state.phase = 'countdown';
  state.phaseTimer = COUNTDOWN_DURATION;
  state.countdownLastTick = 4;
}

function applyBonkShieldDamage(
  state: IceBonkState,
  victimTeam: IceBonkTeam,
  attackerTeam: IceBonkTeam,
  amount: number
): boolean {
  const victim = state.skaters[victimTeam];
  victim.shields = Math.max(0, victim.shields - amount);
  if (victim.shields <= 0) {
    victim.sitDownTimer = SIT_DOWN_DURATION;
    victim.invulnTimer = Math.max(victim.invulnTimer, SIT_DOWN_DURATION + 0.4);
    victim.shields = victim.maxShields;
    state.bonkStars[attackerTeam] += 1;
    return true;
  }
  return false;
}

function syncCarriedPuck(puck: IceBonkPuckState, skater: IceBonkSkaterState): void {
  const stickDist = SKATER_RADIUS + puck.radius + 0.14;
  let px = skater.x + Math.cos(skater.facing) * stickDist;
  let pz = skater.z + Math.sin(skater.facing) * stickDist;

  const ix = RINK_HALF_W - RINK_CORNER_R;
  const iz = RINK_HALF_H - RINK_CORNER_R;
  const innerR = Math.max(0, RINK_CORNER_R - puck.radius);
  const qx = Math.abs(px) - ix;
  const qz = Math.abs(pz) - iz;

  if (qx > 0 && qz > 0) {
    const dist = Math.hypot(qx, qz);
    if (dist > innerR && dist > 1e-6) {
      const sx = px >= 0 ? 1 : -1;
      const sz = pz >= 0 ? 1 : -1;
      px = sx * (ix + (qx / dist) * innerR);
      pz = sz * (iz + (qz / dist) * innerR);
    }
  } else {
    px = clamp(px, -RINK_HALF_W + puck.radius * 0.25, RINK_HALF_W - puck.radius * 0.25);
    pz = clamp(pz, -RINK_HALF_H + puck.radius, RINK_HALF_H - puck.radius);
  }

  puck.x = px;
  puck.z = pz;
  puck.vx = skater.vx;
  puck.vz = skater.vz;
  puck.speed = Math.hypot(puck.vx, puck.vz);
}

function firePuckFromSkater(
  state: IceBonkState,
  skater: IceBonkSkaterState,
  input: IceBonkPlayerInput
): void {
  const def = getSkaterDef(skater.id);
  const oppGoalX = skater.team === 0 ? RINK_HALF_W : -RINK_HALF_W;
  const toGoalAngle = Math.atan2(-skater.z, oppGoalX - skater.x);
  let shotAngle = skater.aimAngle;
  const angleDiff = normalizeAngle(toGoalAngle - shotAngle);

  if (input.assistActive) {
    const oppGoalie = state.goalies[skater.team === 0 ? 1 : 0];
    const openZ = oppGoalie.z >= 0 ? -1.18 : 1.18;
    const assistAngle = Math.atan2(openZ - skater.z, oppGoalX - skater.x);
    const assistDiff = normalizeAngle(assistAngle - shotAngle);
    if (Math.abs(angleDiff) < 1.92) {
      shotAngle = normalizeAngle(shotAngle + assistDiff * 0.85);
    }
  } else if (
    state.config.kidsAssist ||
    (skater.team === 0 && state.config.mode !== 'versus-2p' && state.config.difficulty === 'easy')
  ) {
    const oppGoalie = state.goalies[skater.team === 0 ? 1 : 0];
    const openZ = oppGoalie.z >= 0 ? -0.95 : 0.95;
    const openAngle = Math.atan2(openZ - skater.z, oppGoalX - skater.x);
    const openDiff = normalizeAngle(openAngle - shotAngle);
    if (Math.abs(angleDiff) < 0.78) {
      shotAngle = normalizeAngle(shotAngle + openDiff * 0.52);
    }
  } else if (Math.abs(angleDiff) < 0.36) {
    shotAngle = normalizeAngle(shotAngle + angleDiff * 0.22);
  }

  const power = clamp(skater.chargeRatio, 0, 1);
  let shotSpeed = (14.5 + power * 10.5) * def.shotPower;
  if (skater.onFire) {
    shotSpeed *= 1.15;
  }

  const puck = state.puck;
  let isRocket = false;
  if (skater.rocketReady) {
    shotSpeed *= 1.32;
    skater.rocketReady = false;
    isRocket = true;
  }
  shotSpeed = Math.min(PUCK_MAX_SPEED, shotSpeed);

  skater.hasPuck = false;
  skater.charging = false;
  skater.chargeTime = 0;
  skater.chargeRatio = 0;
  skater.facing = shotAngle;
  skater.aimAngle = shotAngle;
  skater.squash = 0.5;

  puck.ownerTeam = null;
  puck.lastTouchTeam = skater.team;
  puck.pickupCooldown = 0.24;
  puck.isRocket = isRocket;
  puck.isFire = skater.onFire;
  puck.vx = Math.cos(shotAngle) * shotSpeed;
  puck.vz = Math.sin(shotAngle) * shotSpeed;
  puck.speed = shotSpeed;
  puck.spin = (skater.team === 0 ? 1 : -1) * (10 + power * 18);

  state.events.push({
    type: 'stick_clack',
    team: skater.team,
    power,
    isRocket,
    x: puck.x,
    z: puck.z,
  });
}

function clearShotCharge(meta: EngineMeta, skater: IceBonkSkaterState): void {
  skater.charging = false;
  skater.chargeTime = 0;
  skater.chargeRatio = 0;
  meta.shotChargeMaxEmitted[skater.team] = false;
}

function clearBonkCharge(meta: EngineMeta, skater: IceBonkSkaterState): void {
  skater.bonkCharging = false;
  skater.bonkChargeTime = 0;
  skater.bonkChargeRatio = 0;
  meta.bonkChargeMaxEmitted[skater.team] = false;
}

function launchBonkLunge(
  meta: EngineMeta,
  skater: IceBonkSkaterState,
  steering: { moveX: number; moveZ: number; mag: number }
): void {
  const power =
    skater.bonkChargeTime < BONK_LIGHT_TIME_CUTOFF
      ? 0
      : clamp(
          (skater.bonkChargeTime - BONK_CHARGE_MIN_WINDOW) /
            (MAX_BONK_CHARGE_TIME - BONK_CHARGE_MIN_WINDOW),
          0.15,
          1.0
        );
  const launchAngle =
    skater.bonkChargeTime <= 0 && steering.mag > 0.15
      ? Math.atan2(steering.moveZ, steering.moveX)
      : skater.bonkAimAngle;
  const lungeSpeed = LIGHT_BONK_SPEED + power * BONK_SPEED_BONUS;

  skater.dashPower = power;
  skater.dashHit = false;
  skater.dashTimer = LIGHT_DASH_DURATION + power * DASH_DURATION_BONUS;
  skater.dashCooldown = LIGHT_DASH_COOLDOWN + power * DASH_COOLDOWN_BONUS;
  skater.facing = launchAngle;
  skater.aimAngle = launchAngle;
  skater.bonkAimAngle = launchAngle;
  skater.vx = Math.cos(launchAngle) * lungeSpeed;
  skater.vz = Math.sin(launchAngle) * lungeSpeed;
  skater.squash = 0.42 + power * 0.16;

  clearBonkCharge(meta, skater);
}

function updateSkaterAction(
  state: IceBonkState,
  meta: EngineMeta,
  skater: IceBonkSkaterState,
  input: IceBonkPlayerInput,
  steering: { moveX: number; moveZ: number; mag: number },
  dt: number
): void {
  const incapacitated = skater.dizzyTimer > 0 || skater.sitDownTimer > 0;
  if (incapacitated || skater.whiffTimer > 0) {
    clearShotCharge(meta, skater);
    clearBonkCharge(meta, skater);
    return;
  }

  if (skater.hasPuck && state.puck.ownerTeam === skater.team) {
    clearBonkCharge(meta, skater);
    if (!skater.charging && (input.actionJustPressed || input.actionDown)) {
      skater.charging = true;
      skater.chargeTime = 0;
      skater.chargeRatio = 0;
      meta.shotChargeMaxEmitted[skater.team] = false;
      skater.aimAngle =
        steering.mag > 0.15 ? Math.atan2(steering.moveZ, steering.moveX) : skater.facing;
      state.events.push({ type: 'charge_start', team: skater.team });
    }

    if (skater.charging) {
      if (input.actionDown) {
        skater.chargeTime = Math.min(MAX_CHARGE_TIME, skater.chargeTime + dt);
        skater.chargeRatio = clamp(skater.chargeTime / MAX_CHARGE_TIME, 0, 1);
        if (
          !meta.shotChargeMaxEmitted[skater.team] &&
          skater.chargeRatio >= CHARGE_MAX_EMIT_RATIO
        ) {
          meta.shotChargeMaxEmitted[skater.team] = true;
          state.events.push({ type: 'charge_max', team: skater.team, kind: 'shot' });
        }
      }
      const shouldRelease = input.actionJustReleased || !input.actionDown;
      if (shouldRelease) {
        firePuckFromSkater(state, skater, input);
        meta.shotChargeMaxEmitted[skater.team] = false;
      }
    }
    return;
  }

  clearShotCharge(meta, skater);

  if (
    !skater.bonkCharging &&
    skater.dashTimer <= 0 &&
    skater.dashCooldown <= 0 &&
    (input.actionJustPressed || input.actionDown)
  ) {
    skater.bonkCharging = true;
    skater.bonkChargeTime = 0;
    skater.bonkChargeRatio = 0;
    skater.bonkAimAngle = skater.facing;
    meta.bonkChargeMaxEmitted[skater.team] = false;
    state.events.push({ type: 'charge_start', team: skater.team });
  }

  if (skater.bonkCharging) {
    if (input.actionDown) {
      skater.bonkChargeTime = Math.min(MAX_BONK_CHARGE_TIME, skater.bonkChargeTime + dt);
      skater.bonkChargeRatio = clamp(skater.bonkChargeTime / MAX_BONK_CHARGE_TIME, 0, 1);
      if (
        !meta.bonkChargeMaxEmitted[skater.team] &&
        skater.bonkChargeRatio >= CHARGE_MAX_EMIT_RATIO
      ) {
        meta.bonkChargeMaxEmitted[skater.team] = true;
        state.events.push({ type: 'charge_max', team: skater.team, kind: 'bonk' });
      }
    }
    const shouldRelease = input.actionJustReleased || !input.actionDown;
    if (shouldRelease) {
      launchBonkLunge(meta, skater, steering);
    }
  }
}

function updateSkaterMovement(
  state: IceBonkState,
  meta: EngineMeta,
  skater: IceBonkSkaterState,
  steering: { moveX: number; moveZ: number; mag: number },
  dt: number
): void {
  skater.whiffTimer = Math.max(0, skater.whiffTimer - dt);
  const prevDashTimer = skater.dashTimer;
  skater.dashTimer = Math.max(0, skater.dashTimer - dt);
  if (prevDashTimer > 0 && skater.dashTimer <= 0) {
    if (skater.dashPower >= WHIFF_POWER_THRESHOLD && !skater.dashHit && !state.config.kidsAssist) {
      skater.whiffTimer = WHIFF_DURATION;
    }
    skater.dashPower = 0;
    skater.dashHit = false;
  }
  skater.dashCooldown = Math.max(0, skater.dashCooldown - dt);
  skater.dizzyTimer = Math.max(0, skater.dizzyTimer - dt);
  if (skater.dizzyTimer <= 0) {
    skater.heavyKnockdown = false;
  }
  skater.invulnTimer = Math.max(0, skater.invulnTimer - dt);
  skater.sitDownTimer = Math.max(0, skater.sitDownTimer - dt);
  skater.turboTimer = Math.max(0, skater.turboTimer - dt);
  skater.squash = Math.max(0, skater.squash - dt * 3.8);
  skater.celebrateHop = Math.max(0, skater.celebrateHop - dt * 4.0);
  meta.carveCooldowns[skater.team] = Math.max(0, meta.carveCooldowns[skater.team] - dt);

  const incapacitated = skater.dizzyTimer > 0 || skater.sitDownTimer > 0;
  if (incapacitated) {
    const drag = Math.exp(-2.8 * dt);
    skater.vx *= drag;
    skater.vz *= drag;
    skater.x += skater.vx * dt;
    skater.z += skater.vz * dt;
    resolveSkaterRinkBounds(skater);
    return;
  }

  if (skater.whiffTimer > 0) {
    const whiffDrag = Math.exp(-6.5 * dt);
    skater.vx *= whiffDrag;
    skater.vz *= whiffDrag;
    skater.x += skater.vx * dt;
    skater.z += skater.vz * dt;
    skater.stridePhase += Math.hypot(skater.vx, skater.vz) * dt * 0.6;
    resolveSkaterRinkBounds(skater);
    return;
  }

  const def = getSkaterDef(skater.id);
  const turboMult = skater.turboTimer > 0 ? 1.35 : 1.0;
  const chargeMult = skater.charging ? 0.48 : skater.bonkCharging ? BONK_CHARGE_SPEED_MULT : 1.0;
  const fireMult = skater.onFire ? 1.06 : 1.0;
  const maxSpeed = def.maxSpeed * turboMult * chargeMult * fireMult;
  const prevSpeed = Math.hypot(skater.vx, skater.vz);

  if (skater.dashTimer > 0) {
    const dashDrag = Math.exp(-2.2 * dt);
    skater.vx *= dashDrag;
    skater.vz *= dashDrag;
  } else if (steering.mag > 0.05) {
    const targetVx = steering.moveX * maxSpeed;
    const targetVz = steering.moveZ * maxSpeed;
    const moveLen = steering.mag;
    const dirX = steering.moveX / moveLen;
    const dirZ = steering.moveZ / moveLen;
    const velDot =
      prevSpeed > 0.5 ? (skater.vx * dirX + skater.vz * dirZ) / prevSpeed : 1;

    const counterBoost = velDot < -0.15 ? 1.85 : 1.0;
    const accel = def.accel * (skater.turboTimer > 0 ? 1.25 : 1.0) * counterBoost;
    const dvx = targetVx - skater.vx;
    const dvz = targetVz - skater.vz;
    const dvLen = Math.hypot(dvx, dvz);
    const maxDelta = accel * dt;
    if (dvLen <= maxDelta || dvLen < 1e-6) {
      skater.vx = targetVx;
      skater.vz = targetVz;
    } else {
      skater.vx += (dvx / dvLen) * maxDelta;
      skater.vz += (dvz / dvLen) * maxDelta;
    }

    const newSpeed = Math.hypot(skater.vx, skater.vz);
    if (newSpeed > maxSpeed) {
      const s = maxSpeed / newSpeed;
      skater.vx *= s;
      skater.vz *= s;
    }

    if (
      prevSpeed > 2.5 &&
      newSpeed > 3.6 &&
      velDot < 0.65 &&
      meta.carveCooldowns[skater.team] <= 0
    ) {
      meta.carveCooldowns[skater.team] = CARVE_COOLDOWN;
      state.events.push({
        type: 'skate_carve',
        team: skater.team,
        x: skater.x,
        z: skater.z,
        angle: Math.atan2(skater.vz, skater.vx),
        intensity: clamp((1 - velDot) * 0.55 + newSpeed / 16, 0.25, 1),
      });
    }
  } else {
    const glide = Math.exp(-3.4 * dt);
    skater.vx *= glide;
    skater.vz *= glide;
    if (Math.hypot(skater.vx, skater.vz) < 0.08) {
      skater.vx = 0;
      skater.vz = 0;
    }
  }

  const speed = Math.hypot(skater.vx, skater.vz);
  if (skater.charging) {
    if (steering.mag > 0.15) {
      const targetAngle = Math.atan2(steering.moveZ, steering.moveX);
      skater.aimAngle = lerpAngle(skater.aimAngle, targetAngle, dt * 12);
      skater.facing = skater.aimAngle;
    }
  } else if (skater.bonkCharging) {
    if (steering.mag > 0.15) {
      const targetAngle = Math.atan2(steering.moveZ, steering.moveX);
      skater.bonkAimAngle = lerpAngle(skater.bonkAimAngle, targetAngle, dt * 12);
      skater.facing = skater.bonkAimAngle;
    } else {
      skater.bonkAimAngle = skater.facing;
    }
  } else if (steering.mag > 0.15) {
    const targetAngle = Math.atan2(steering.moveZ, steering.moveX);
    skater.facing = lerpAngle(skater.facing, targetAngle, dt * 14);
    skater.aimAngle = skater.facing;
  } else if (speed > 0.6) {
    skater.facing = lerpAngle(skater.facing, Math.atan2(skater.vz, skater.vx), dt * 5);
    skater.aimAngle = skater.facing;
  }

  skater.x += skater.vx * dt;
  skater.z += skater.vz * dt;
  skater.stridePhase += speed * dt * 1.4;
  resolveSkaterRinkBounds(skater);
}

function resolveSkaterCollisionAndBonk(state: IceBonkState, meta: EngineMeta): boolean {
  const s0 = state.skaters[0];
  const s1 = state.skaters[1];
  const minDist = SKATER_RADIUS * 2.02;
  const dx = s1.x - s0.x;
  const dz = s1.z - s0.z;
  const dist = Math.hypot(dx, dz);

  if (dist >= minDist) return false;

  const nx = dist > 1e-5 ? dx / dist : 1;
  const nz = dist > 1e-5 ? dz / dist : 0;

  const def0 = getSkaterDef(s0.id);
  const def1 = getSkaterDef(s1.id);
  const invW0 = 1 / def0.weight;
  const invW1 = 1 / def1.weight;
  const invSum = invW0 + invW1;
  const overlap = minDist - dist;

  s0.x -= nx * overlap * (invW0 / invSum);
  s0.z -= nz * overlap * (invW0 / invSum);
  s1.x += nx * overlap * (invW1 / invSum);
  s1.z += nz * overlap * (invW1 / invSum);
  resolveSkaterRinkBounds(s0);
  resolveSkaterRinkBounds(s1);

  const s0Into = s0.vx * nx + s0.vz * nz;
  const s1Into = -(s1.vx * nx + s1.vz * nz);

  const isSoloVsAi = state.config.mode !== 'versus-2p' && state.config.mode !== 'cpu-demo';
  const p1AssistBonk = isSoloVsAi && state.config.kidsAssist;
  const s1PassiveBumpThreshold = !isSoloVsAi
    ? 4.2
    : state.config.difficulty === 'easy'
      ? 7.4
      : state.config.difficulty === 'normal'
        ? 5.4
        : 4.2;

  const s0CanBonk =
    s0.dizzyTimer <= 0 &&
    s0.sitDownTimer <= 0 &&
    s0.whiffTimer <= 0 &&
    s1.invulnTimer <= 0 &&
    (s0.dashTimer > 0 || (s1.hasPuck && (s0Into > 4.2 || p1AssistBonk)));
  const s1CanBonk =
    s1.dizzyTimer <= 0 &&
    s1.sitDownTimer <= 0 &&
    s1.whiffTimer <= 0 &&
    s0.invulnTimer <= 0 &&
    (s1.dashTimer > 0 || (s0.hasPuck && s1Into > s1PassiveBumpThreshold));

  let attacker: IceBonkSkaterState | null = null;
  let victim: IceBonkSkaterState | null = null;

  if (s0CanBonk && !s1CanBonk) {
    attacker = s0;
    victim = s1;
  } else if (s1CanBonk && !s0CanBonk) {
    attacker = s1;
    victim = s0;
  } else if (s0CanBonk && s1CanBonk) {
    if (s0.dashTimer > 0 && s1.dashTimer <= 0) {
      attacker = s0;
      victim = s1;
    } else if (s1.dashTimer > 0 && s0.dashTimer <= 0) {
      attacker = s1;
      victim = s0;
    } else {
      const score0 = s0Into * def0.bonkForce * (1 + s0.dashPower * 0.6);
      const score1 = s1Into * def1.bonkForce * (1 + s1.dashPower * 0.6);
      if (score0 >= score1) {
        attacker = s0;
        victim = s1;
      } else {
        attacker = s1;
        victim = s0;
      }
    }
  }

  if (attacker && victim) {
    const attDef = attacker.team === 0 ? def0 : def1;
    const vicDef = victim.team === 0 ? def0 : def1;
    const power = attacker.dashTimer > 0 ? clamp(attacker.dashPower, 0, 1) : 0;
    const severity: 'light' | 'heavy' = power >= BONK_HEAVY_POWER_THRESHOLD ? 'heavy' : 'light';
    const kx = attacker.team === 0 ? nx : -nx;
    const kz = attacker.team === 0 ? nz : -nz;
    const knockback = clamp(
      11.5 * (1.0 + power * 0.72) * (attDef.bonkForce / vicDef.weight),
      7.5,
      25.0
    );

    victim.vx = kx * knockback;
    victim.vz = kz * knockback;
    attacker.vx *= 0.45;
    attacker.vz *= 0.45;
    attacker.dashHit = true;
    attacker.dashTimer = 0;
    attacker.dashPower = 0;

    if (victim.hasPuck) {
      victim.hasPuck = false;
      state.puck.ownerTeam = null;
      state.puck.lastTouchTeam = attacker.team;
      state.puck.pickupCooldown = 0.35;
      state.puck.isRocket = false;
      state.puck.vx = kx * 6.5 - kz * 2.5;
      state.puck.vz = kz * 6.5 + kx * 2.5;
      state.puck.speed = Math.hypot(state.puck.vx, state.puck.vz);
    }

    clearShotCharge(meta, victim);
    clearBonkCharge(meta, victim);
    victim.dashTimer = 0;
    victim.dashPower = 0;
    victim.dashHit = false;
    victim.whiffTimer = 0;

    const dizzyDuration =
      power <= 0 ? LIGHT_DIZZY_DURATION : LIGHT_DIZZY_DURATION + power * DIZZY_DURATION_BONUS;
    victim.dizzyTimer = dizzyDuration;
    victim.heavyKnockdown = severity === 'heavy';
    victim.invulnTimer =
      power <= 0 ? LIGHT_INVULN_DURATION : dizzyDuration + HEAVY_INVULN_GRACE;
    victim.squash = severity === 'heavy' ? 1.2 : 1.0;
    attacker.squash = 0.55;

    if (attacker.team === 0) {
      state.stats.bonksP1 += 1;
    } else {
      state.stats.bonksP2 += 1;
    }

    let shieldBroken = false;
    if (state.config.rule === 'bonk-battle') {
      const shieldDamage = power >= BONK_DOUBLE_SHIELD_THRESHOLD ? 2 : 1;
      shieldBroken = applyBonkShieldDamage(state, victim.team, attacker.team, shieldDamage);
    }

    state.events.push({
      type: 'bonk',
      attacker: attacker.team,
      victim: victim.team,
      x: (s0.x + s1.x) * 0.5,
      z: (s0.z + s1.z) * 0.5,
      power,
      severity,
      shieldBroken,
    });

    if (
      shieldBroken &&
      state.config.rule === 'bonk-battle' &&
      (state.bonkStars[attacker.team] >= BONK_BATTLE_TARGET_STARS || state.isOvertime)
    ) {
      finishMatch(state, attacker.team);
      return true;
    }
    return false;
  }

  const rvx = s1.vx - s0.vx;
  const rvz = s1.vz - s0.vz;
  const relNormal = rvx * nx + rvz * nz;
  if (relNormal < 0) {
    const impulse = -(1 + 0.35) * relNormal / invSum;
    s0.vx -= nx * impulse * invW0;
    s0.vz -= nz * impulse * invW0;
    s1.vx += nx * impulse * invW1;
    s1.vz += nz * impulse * invW1;
  }
  return false;
}

function updateGoalie(state: IceBonkState, team: IceBonkTeam, dt: number): void {
  const g = state.goalies[team];
  g.saveFlashTimer = Math.max(0, g.saveFlashTimer - dt);

  if (g.frozenTimer > 0) {
    g.frozenTimer = Math.max(0, g.frozenTimer - dt);
    g.vx = 0;
    g.vz = 0;
    return;
  }

  const def = getGoalieDef(g.id);
  const is2P = state.config.mode === 'versus-2p';
  const isDemo = state.config.mode === 'cpu-demo';
  const isPlayerGoalie = !is2P && !isDemo && team === 0;
  const isEasyOppGoalie = !is2P && !isDemo && team === 1 && state.config.difficulty === 'easy';

  const diffMult = is2P
    ? 0.82
    : isDemo
      ? 0.84
      : isPlayerGoalie
        ? state.config.difficulty === 'easy'
          ? 0.92
          : state.config.difficulty === 'pro'
            ? 0.84
            : 0.86
        : state.config.difficulty === 'easy'
          ? 0.56
          : state.config.difficulty === 'pro'
            ? 0.98
            : 0.78;

  const baseX = team === 0 ? -RINK_HALF_W + GOALIE_CREASE_OFFSET : RINK_HALF_W - GOALIE_CREASE_OFFSET;
  const outDir = team === 0 ? 1 : -1;
  const puck = state.puck;

  let leadT = 0;
  if (!isEasyOppGoalie && puck.vx * outDir < -1.0) {
    const dxToCrease = (baseX - puck.x) / puck.vx;
    const maxLead = !is2P && !isPlayerGoalie && state.config.difficulty === 'pro' ? 0.14 : 0.08;
    leadT = clamp(dxToCrease, 0, maxLead) * Math.min(1.05, diffMult);
  }
  const maxPatrolZ = Math.max(0.5, GOAL_HALF_WIDTH - 0.62);
  const desiredZ = clamp(puck.z + puck.vz * leadT, -maxPatrolZ, maxPatrolZ);

  const distToGoal = Math.hypot(puck.x - baseX, puck.z);
  const challengeCap = isEasyOppGoalie ? 0.1 : 0.22;
  const challenge = distToGoal < 4.4 ? clamp((4.4 - distToGoal) / 4.4, 0, 1) * challengeCap : 0;
  const desiredX = baseX + outDir * challenge;

  const recoveryMult = g.saveFlashTimer > 0 ? 0.52 : 1.0;
  const maxSlide = 3.45 * def.reflexSpeed * diffMult * recoveryMult;
  const fastIncoming = puck.speed > 19 && puck.vx * outDir < -6;
  const zGain = fastIncoming ? 4.6 : 6.0;
  const errX = desiredX - g.x;
  const errZ = desiredZ - g.z;
  const targetVx = clamp(errX * 6.5, -maxSlide * 0.5, maxSlide * 0.5);
  const targetVz = clamp(errZ * zGain, -maxSlide, maxSlide);

  const blend = clamp(dt * 7.2, 0, 1);
  g.vx += (targetVx - g.vx) * blend;
  g.vz += (targetVz - g.vz) * blend;
  g.x += g.vx * dt;
  g.z += g.vz * dt;
  g.z = clamp(g.z, -maxPatrolZ, maxPatrolZ);
  g.x =
    team === 0
      ? clamp(g.x, -RINK_HALF_W + 0.55, -RINK_HALF_W + 1.35)
      : clamp(g.x, RINK_HALF_W - 1.35, RINK_HALF_W - 0.55);
  g.hopPhase += dt * (2.5 + Math.abs(g.vz) * 1.4);
}

function handleGoalScored(
  state: IceBonkState,
  scoringTeam: IceBonkTeam,
  defendingTeam: IceBonkTeam
): void {
  const puck = state.puck;
  const ownGoal = puck.lastTouchTeam === defendingTeam;

  state.scores[scoringTeam] += 1;
  state.lastScoringTeam = scoringTeam;
  if (scoringTeam === 0) {
    state.stats.goalsP1 += 1;
  } else {
    state.stats.goalsP2 += 1;
  }

  const scorer = state.skaters[scoringTeam];
  const defender = state.skaters[defendingTeam];
  scorer.consecutiveGoals += 1;
  defender.consecutiveGoals = 0;
  defender.onFire = false;
  if (scorer.consecutiveGoals >= 2) {
    scorer.onFire = true;
  }
  if (scoringTeam === 0 && scorer.consecutiveGoals > state.stats.bestStreakP1) {
    state.stats.bestStreakP1 = scorer.consecutiveGoals;
  }

  if (state.config.rule === 'bonk-battle') {
    applyBonkShieldDamage(state, defendingTeam, scoringTeam, 2);
  }

  state.events.push({
    type: 'goal',
    scoringTeam,
    ownGoal,
    onFire: scorer.onFire,
    x: puck.x,
    z: puck.z,
  });

  const meta = getMeta(state);
  meta.shotChargeMaxEmitted = [false, false];
  meta.bonkChargeMaxEmitted = [false, false];
  meta.aiBonkHoldTarget = [0, 0];
  for (let i = 0; i < 2; i += 1) {
    const s = state.skaters[i as IceBonkTeam];
    clearShotCharge(meta, s);
    clearBonkCharge(meta, s);
    s.dashTimer = 0;
    s.dashPower = 0;
    s.dashHit = false;
    s.whiffTimer = 0;
  }

  const winsNow =
    state.isOvertime ||
    (state.config.rule === 'bonk-battle' &&
      state.bonkStars[scoringTeam] >= BONK_BATTLE_TARGET_STARS);
  state.phase = 'goal';
  state.phaseTimer = winsNow ? GOAL_FINISH_PHASE_DURATION : GOAL_PHASE_DURATION;
}

function constrainPuckToNetBox(puck: IceBonkPuckState): void {
  const maxZ = GOAL_HALF_WIDTH - puck.radius;
  if (puck.z > maxZ) {
    puck.z = maxZ;
    if (puck.vz > 0) puck.vz *= -0.35;
  } else if (puck.z < -maxZ) {
    puck.z = -maxZ;
    if (puck.vz < 0) puck.vz *= -0.35;
  }

  const maxNetX = RINK_HALF_W + GOAL_DEPTH - puck.radius;
  if (puck.x > maxNetX) {
    puck.x = maxNetX;
    if (puck.vx > 0) puck.vx *= -0.25;
    puck.vz *= 0.6;
  } else if (puck.x < -maxNetX) {
    puck.x = -maxNetX;
    if (puck.vx < 0) puck.vx *= -0.25;
    puck.vz *= 0.6;
  }
  puck.speed = Math.hypot(puck.vx, puck.vz);
}

function stepLoosePuck(state: IceBonkState, dt: number, allowGoalScoring: boolean): void {
  const puck = state.puck;
  puck.pickupCooldown = Math.max(0, puck.pickupCooldown - dt);

  const speedBefore = Math.hypot(puck.vx, puck.vz);
  if (speedBefore > PUCK_MAX_SPEED) {
    const scale = PUCK_MAX_SPEED / speedBefore;
    puck.vx *= scale;
    puck.vz *= scale;
  }

  const travel = Math.hypot(puck.vx, puck.vz) * dt;
  const maxStepDist = Math.max(0.08, puck.radius * 0.65);
  const steps = Math.max(1, Math.min(16, Math.ceil(travel / maxStepDist)));
  const subDt = dt / steps;

  let bestBoardHit: { x: number; z: number; intensity: number } | null = null;
  let bestPostHit: { x: number; z: number; intensity: number } | null = null;
  const goalieSavedThisStep: [boolean, boolean] = [false, false];

  for (let step = 0; step < steps; step += 1) {
    puck.x += puck.vx * subDt;
    puck.z += puck.vz * subDt;

    const dragRate = puck.isRocket ? 0.28 : 0.42;
    const drag = Math.exp(-dragRate * subDt);
    puck.vx *= drag;
    puck.vz *= drag;
    puck.spin *= Math.exp(-1.1 * subDt);

    for (let p = 0; p < GOALPOSTS.length; p += 1) {
      const post = GOALPOSTS[p];
      const dx = puck.x - post.x;
      const dz = puck.z - post.z;
      const dist = Math.hypot(dx, dz);
      const minDist = puck.radius + POST_RADIUS;
      if (dist < minDist) {
        const nx = dist > 1e-5 ? dx / dist : post.x < 0 ? 1 : -1;
        const nz = dist > 1e-5 ? dz / dist : 0;
        puck.x = post.x + nx * (minDist + 0.005);
        puck.z = post.z + nz * (minDist + 0.005);
        const vn = puck.vx * nx + puck.vz * nz;
        if (vn < 0) {
          const impact = -vn;
          puck.vx -= (1 + POST_RESTITUTION) * vn * nx;
          puck.vz -= (1 + POST_RESTITUTION) * vn * nz;
          puck.vx *= 0.96;
          puck.vz *= 0.96;
          applyOwnGoalSoftReboundGuard(puck);
          const intensity = clamp(impact / 18, 0.25, 1);
          if (!bestPostHit || intensity > bestPostHit.intensity) {
            bestPostHit = { x: post.x, z: post.z, intensity };
          }
        }
      }
    }

    const inGoalMouth = Math.abs(puck.z) < GOAL_HALF_WIDTH - puck.radius * 0.2;
    const insideNet = Math.abs(puck.x) > RINK_HALF_W;

    if (insideNet && inGoalMouth) {
      constrainPuckToNetBox(puck);
    } else {
      const ix = RINK_HALF_W - RINK_CORNER_R;
      const iz = RINK_HALF_H - RINK_CORNER_R;
      const innerR = Math.max(0, RINK_CORNER_R - puck.radius);
      const qx = Math.abs(puck.x) - ix;
      const qz = Math.abs(puck.z) - iz;
      let hitBoard = false;
      let impact = 0;

      if (qx > 0 && qz > 0) {
        const dist = Math.hypot(qx, qz);
        if (dist > innerR && dist > 1e-6) {
          const sx = puck.x >= 0 ? 1 : -1;
          const sz = puck.z >= 0 ? 1 : -1;
          const nx = -(sx * qx) / dist;
          const nz = -(sz * qz) / dist;
          puck.x = sx * (ix + (qx / dist) * innerR);
          puck.z = sz * (iz + (qz / dist) * innerR);
          const vn = puck.vx * nx + puck.vz * nz;
          if (vn < 0) {
            impact = -vn;
            puck.vx -= (1 + BOARD_RESTITUTION) * vn * nx;
            puck.vz -= (1 + BOARD_RESTITUTION) * vn * nz;
            puck.vx *= 0.97;
            puck.vz *= 0.97;
            hitBoard = true;
          }
        }
      } else {
        const maxZ = RINK_HALF_H - puck.radius;
        if (puck.z > maxZ) {
          puck.z = maxZ;
          if (puck.vz > 0) {
            impact = Math.max(impact, puck.vz);
            puck.vz *= -BOARD_RESTITUTION;
            puck.vx *= 0.97;
            hitBoard = true;
          }
        } else if (puck.z < -maxZ) {
          puck.z = -maxZ;
          if (puck.vz < 0) {
            impact = Math.max(impact, -puck.vz);
            puck.vz *= -BOARD_RESTITUTION;
            puck.vx *= 0.97;
            hitBoard = true;
          }
        }

        if (!inGoalMouth) {
          const maxX = RINK_HALF_W - puck.radius;
          if (puck.x > maxX) {
            puck.x = maxX;
            if (puck.vx > 0) {
              impact = Math.max(impact, puck.vx);
              puck.vx *= -BOARD_RESTITUTION;
              puck.vz *= 0.97;
              hitBoard = true;
            }
          } else if (puck.x < -maxX) {
            puck.x = -maxX;
            if (puck.vx < 0) {
              impact = Math.max(impact, -puck.vx);
              puck.vx *= -BOARD_RESTITUTION;
              puck.vz *= 0.97;
              hitBoard = true;
            }
          }
        }
      }

      if (hitBoard) {
        applyOwnGoalSoftReboundGuard(puck);
        if (impact > 1.2) {
          const intensity = clamp(impact / 20, 0.15, 1);
          if (!bestBoardHit || intensity > bestBoardHit.intensity) {
            bestBoardHit = { x: puck.x, z: puck.z, intensity };
          }
        }
      }
    }

    if (allowGoalScoring) {
      for (let t = 0; t < 2; t += 1) {
        const team = t as IceBonkTeam;
        if (goalieSavedThisStep[team]) continue;
        const g = state.goalies[team];
        const dx = puck.x - g.x;
        const dz = puck.z - g.z;
        const dist = Math.hypot(dx, dz);
        const minDist = puck.radius + g.radius;
        if (dist < minDist) {
          const outDir = team === 0 ? 1 : -1;
          let nx = dist > 1e-5 ? dx / dist : outDir;
          let nz = dist > 1e-5 ? dz / dist : puck.z >= g.z ? 0.5 : -0.5;
          if (nx * outDir < 0.22) {
            nx = outDir * 0.78;
            if (Math.abs(nz) < 0.25) {
              nz = puck.z >= g.z ? 0.62 : -0.62;
            }
            const len = Math.hypot(nx, nz);
            nx /= len;
            nz /= len;
          }

          puck.x = g.x + nx * (minDist + 0.02);
          puck.z = g.z + nz * (minDist + 0.02);

          const def = getGoalieDef(g.id);
          const preSpeed = Math.hypot(puck.vx, puck.vz);
          const reboundSpeed = clamp(
            Math.max(5.5, preSpeed * def.reboundSoftness),
            5.5,
            18
          );
          puck.vx = nx * reboundSpeed;
          puck.vz = nz * reboundSpeed;
          if (puck.vx * outDir < 3.5) {
            puck.vx = outDir * 3.5;
          }
          puck.isRocket = false;
          puck.lastTouchTeam = team;
          puck.pickupCooldown = 0.14;
          puck.speed = Math.hypot(puck.vx, puck.vz);
          if (g.frozenTimer <= 0) {
            g.saveFlashTimer = 0.32;
          }
          if (team === 0) {
            state.stats.savesP1 += 1;
          } else {
            state.stats.savesP2 += 1;
          }
          goalieSavedThisStep[team] = true;
          state.events.push({
            type: 'goalie_save',
            team,
            x: puck.x,
            z: puck.z,
            power: clamp(preSpeed / 20, 0.2, 1),
          });
        }
      }

      if (Math.abs(puck.z) < GOAL_HALF_WIDTH) {
        if (puck.x < -RINK_HALF_W - puck.radius * 0.45) {
          if (bestPostHit) state.events.push({ type: 'post_ding', ...bestPostHit });
          if (bestBoardHit) state.events.push({ type: 'board_hit', ...bestBoardHit });
          puck.speed = Math.hypot(puck.vx, puck.vz);
          handleGoalScored(state, 1, 0);
          return;
        }
        if (puck.x > RINK_HALF_W + puck.radius * 0.45) {
          if (bestPostHit) state.events.push({ type: 'post_ding', ...bestPostHit });
          if (bestBoardHit) state.events.push({ type: 'board_hit', ...bestBoardHit });
          puck.speed = Math.hypot(puck.vx, puck.vz);
          handleGoalScored(state, 0, 1);
          return;
        }
      }
    }
  }

  puck.speed = Math.hypot(puck.vx, puck.vz);
  if (puck.speed < 0.05) {
    puck.vx = 0;
    puck.vz = 0;
    puck.speed = 0;
  }
  if (puck.isRocket && puck.speed < 9.5) {
    puck.isRocket = false;
  }
  if (puck.isFire && puck.speed < 1.0) {
    puck.isFire = false;
  }

  if (bestPostHit) state.events.push({ type: 'post_ding', ...bestPostHit });
  if (bestBoardHit) state.events.push({ type: 'board_hit', ...bestBoardHit });
}

function checkPuckPickup(state: IceBonkState, meta: EngineMeta): void {
  const puck = state.puck;
  if (puck.ownerTeam !== null || puck.pickupCooldown > 0) return;

  const pickupDist = SKATER_RADIUS + puck.radius + 0.36;
  let winner: IceBonkSkaterState | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < 2; i += 1) {
    const s = state.skaters[i as IceBonkTeam];
    if (s.dizzyTimer > 0 || s.sitDownTimer > 0) continue;
    const d = Math.hypot(puck.x - s.x, puck.z - s.z);
    if (d <= pickupDist && d < bestDist) {
      bestDist = d;
      winner = s;
    }
  }

  if (winner) {
    winner.hasPuck = true;
    clearBonkCharge(meta, winner);
    puck.ownerTeam = winner.team;
    puck.lastTouchTeam = winner.team;
    puck.isRocket = false;
    puck.isFire = winner.onFire;
    syncCarriedPuck(puck, winner);
  }
}

function updatePowerUps(state: IceBonkState, meta: EngineMeta, dt: number): void {
  const puck = state.puck;
  if (puck.jumboTimer > 0) {
    puck.jumboTimer = Math.max(0, puck.jumboTimer - dt);
    puck.radius = puck.jumboTimer > 0 ? PUCK_BASE_RADIUS * PUCK_JUMBO_MULT : PUCK_BASE_RADIUS;
  } else if (puck.radius !== PUCK_BASE_RADIUS) {
    puck.radius = PUCK_BASE_RADIUS;
  }

  if (!state.config.powerUpsEnabled) return;

  const pu = state.powerUp;
  if (!pu.active) {
    pu.nextSpawnTimer -= dt;
    if (pu.nextSpawnTimer <= 0) {
      const kind = POWERUP_ORDER[meta.powerUpSpawnIndex % POWERUP_ORDER.length];
      let spot = POWERUP_SPAWN_SPOTS[meta.powerUpSpawnIndex % POWERUP_SPAWN_SPOTS.length];
      for (let attempt = 0; attempt < POWERUP_SPAWN_SPOTS.length; attempt += 1) {
        const candidate =
          POWERUP_SPAWN_SPOTS[(meta.powerUpSpawnIndex + attempt) % POWERUP_SPAWN_SPOTS.length];
        const d0 = Math.hypot(state.skaters[0].x - candidate.x, state.skaters[0].z - candidate.z);
        const d1 = Math.hypot(state.skaters[1].x - candidate.x, state.skaters[1].z - candidate.z);
        if (d0 > 1.4 && d1 > 1.4) {
          spot = candidate;
          break;
        }
      }
      meta.powerUpSpawnIndex += 1;
      pu.active = true;
      pu.kind = kind;
      pu.x = spot.x;
      pu.z = spot.z;
      pu.bobPhase = 0;
      pu.ttl = POWERUP_TTL_SEC;
      pu.nextSpawnTimer = POWERUP_RESPAWN_SEC;
      state.events.push({ type: 'powerup_spawn', kind, x: pu.x, z: pu.z });
    }
    return;
  }

  pu.bobPhase += dt * 3.2;
  pu.ttl -= dt;

  const pickupRadius = SKATER_RADIUS + POWERUP_RADIUS + 0.12;
  for (let i = 0; i < 2; i += 1) {
    const s = state.skaters[i as IceBonkTeam];
    if (s.sitDownTimer > 0) continue;
    const d = Math.hypot(s.x - pu.x, s.z - pu.z);
    if (d <= pickupRadius) {
      const oppTeam: IceBonkTeam = s.team === 0 ? 1 : 0;
      if (pu.kind === 'rocket') {
        s.rocketReady = true;
      } else if (pu.kind === 'jumbo') {
        puck.jumboTimer = 7.0;
        puck.radius = PUCK_BASE_RADIUS * PUCK_JUMBO_MULT;
      } else if (pu.kind === 'freeze') {
        state.goalies[oppTeam].frozenTimer = 4.2;
      } else if (pu.kind === 'turbo') {
        s.turboTimer = 5.5;
      }
      if (s.team === 0) {
        state.stats.powerUpsP1 += 1;
      } else {
        state.stats.powerUpsP2 += 1;
      }
      const pickedKind = pu.kind;
      const px = pu.x;
      const pz = pu.z;
      pu.active = false;
      pu.ttl = 0;
      state.events.push({
        type: 'powerup_pickup',
        team: s.team,
        kind: pickedKind,
        x: px,
        z: pz,
      });
      return;
    }
  }

  if (pu.ttl <= 0) {
    pu.active = false;
    pu.ttl = 0;
  }
}

export function computeAiInput(
  state: IceBonkState,
  team: IceBonkTeam,
  dt: number
): IceBonkPlayerInput {
  const input = createEmptyInput();
  if (state.phase !== 'playing') return input;

  const meta = getMeta(state);
  const clampedDt = clamp(safeNum(dt, 0), 0, MAX_DT);
  meta.aiDashWait[team] = Math.max(0, meta.aiDashWait[team] - clampedDt);

  const me = state.skaters[team];
  if (me.dizzyTimer > 0 || me.sitDownTimer > 0 || me.whiffTimer > 0) {
    meta.aiWasPressing[team] = false;
    meta.aiBonkHoldTarget[team] = 0;
    return input;
  }

  const oppTeam: IceBonkTeam = team === 0 ? 1 : 0;
  const opp = state.skaters[oppTeam];
  const oppGoalie = state.goalies[oppTeam];
  const puck = state.puck;

  const diff = state.config.difficulty;
  const easyCoastMult =
    diff === 'easy' && Math.sin(state.elapsed * 1.65 + team * 2.1) > 0.72 ? 0.45 : 1.0;
  const throttle = (diff === 'easy' ? 0.54 : diff === 'pro' ? 0.93 : 0.76) * easyCoastMult;
  const puckLead = diff === 'easy' ? 0 : diff === 'pro' ? 0.12 : 0.06;
  const shootRange = diff === 'easy' ? 7.6 : diff === 'pro' ? 10.8 : 9.4;
  const chargeTarget =
    diff === 'easy'
      ? 0.16 + Math.sin(state.elapsed * 1.9 + team) * 0.06
      : diff === 'pro'
        ? 0.56 + Math.sin(state.elapsed * 2.3 + team) * 0.14
        : 0.34 + Math.sin(state.elapsed * 2.1 + team) * 0.1;
  const shotJitter = diff === 'easy' ? 0.46 : diff === 'pro' ? 0.08 : 0.22;
  const dashRange = diff === 'easy' ? 1.65 : diff === 'pro' ? 3.2 : 2.45;
  const powerUpDetourRange = diff === 'easy' ? 1.3 : diff === 'pro' ? 4.0 : 2.5;

  const attackDir = team === 0 ? 1 : -1;
  const oppGoalX = team === 0 ? RINK_HALF_W : -RINK_HALF_W;
  const myGoalX = team === 0 ? -RINK_HALF_W : RINK_HALF_W;
  const distToOpp = Math.hypot(opp.x - me.x, opp.z - me.z);

  let targetX = puck.x;
  let targetZ = puck.z;
  let wantAction = false;

  if (me.hasPuck && puck.ownerTeam === team) {
    const distToGoal = Math.hypot(oppGoalX - me.x, -me.z);
    const cornerAim = diff === 'pro' ? 1.38 : 1.15;
    const openZ =
      diff === 'easy'
        ? Math.sin(state.elapsed * 1.7 + team) * 0.72
        : oppGoalie.z >= 0
          ? -cornerAim
          : cornerAim;
    const baseAimAngle = Math.atan2(openZ - me.z, oppGoalX - me.x);
    const wobble = Math.sin(state.elapsed * 3.1 + team * 1.7) * shotJitter;
    const aimAngle = baseAimAngle + wobble;

    if (me.charging) {
      targetX = me.x + Math.cos(aimAngle) * 3;
      targetZ = me.z + Math.sin(aimAngle) * 3;
      const emergencyRelease = distToOpp < 2.2 && me.chargeTime >= 0.15;
      const readyToShoot = me.chargeTime >= chargeTarget || me.chargeRatio >= 0.82;
      wantAction = !(emergencyRelease || readyToShoot);
    } else if (distToGoal < shootRange && Math.abs(oppGoalX - me.x) > 1.8) {
      targetX = me.x + Math.cos(aimAngle) * 3;
      targetZ = me.z + Math.sin(aimAngle) * 3;
      wantAction = true;
    } else {
      targetX = oppGoalX - attackDir * 4.2;
      targetZ = openZ * 0.75;
    }
  } else if (opp.hasPuck && puck.ownerTeam === oppTeam) {
    targetX = opp.x + (myGoalX - opp.x) * (diff === 'easy' ? 0.3 : 0.18);
    targetZ = opp.z * (diff === 'easy' ? 0.82 : 0.92);
    if (me.bonkCharging) {
      targetX = opp.x;
      targetZ = opp.z;
      const holdTarget = meta.aiBonkHoldTarget[team];
      const keepCharging =
        holdTarget > 0 &&
        me.bonkChargeTime < holdTarget &&
        distToOpp > 1.8 &&
        distToOpp < dashRange + 1.5;
      wantAction = keepCharging;
      if (!keepCharging) {
        meta.aiBonkHoldTarget[team] = 0;
        meta.aiDashWait[team] = diff === 'easy' ? 3.4 : diff === 'pro' ? 0.65 : 1.45;
      }
    } else if (
      distToOpp < dashRange + (diff !== 'easy' && opp.charging ? 0.75 : 0) &&
      me.dashCooldown <= 0 &&
      meta.aiDashWait[team] <= 0 &&
      opp.invulnTimer <= 0
    ) {
      const toOppDot =
        (Math.cos(me.facing) * (opp.x - me.x) + Math.sin(me.facing) * (opp.z - me.z)) /
        Math.max(0.01, distToOpp);
      if (toOppDot > 0.25) {
        wantAction = true;
        const chargePulse = Math.sin(state.elapsed * 2.9 + team * 1.3);
        if (diff !== 'easy' && opp.charging && distToOpp > 2.2 && chargePulse > 0.15) {
          meta.aiBonkHoldTarget[team] =
            diff === 'pro' ? 0.34 + chargePulse * 0.2 : 0.24 + chargePulse * 0.12;
        } else {
          meta.aiBonkHoldTarget[team] = 0;
          meta.aiDashWait[team] = diff === 'easy' ? 3.4 : diff === 'pro' ? 0.55 : 1.35;
        }
      }
    }
  } else {
    meta.aiBonkHoldTarget[team] = 0;
    let chasingPowerUp = false;
    if (state.config.powerUpsEnabled && state.powerUp.active) {
      const pu = state.powerUp;
      const myPuDist = Math.hypot(pu.x - me.x, pu.z - me.z);
      const oppPuDist = Math.hypot(pu.x - opp.x, pu.z - opp.z);
      const puckThreat = (puck.x - myGoalX) * attackDir < 4.5;
      if (!puckThreat && myPuDist < powerUpDetourRange && myPuDist <= oppPuDist + 0.6) {
        targetX = pu.x;
        targetZ = pu.z;
        chasingPowerUp = true;
      }
    }

    if (!chasingPowerUp) {
      targetX = clamp(puck.x + puck.vx * puckLead, -RINK_HALF_W + 0.9, RINK_HALF_W - 0.9);
      targetZ = clamp(puck.z + puck.vz * puckLead, -RINK_HALF_H + 0.9, RINK_HALF_H - 0.9);
      const distToPuck = Math.hypot(puck.x - me.x, puck.z - me.z);
      if (
        diff !== 'easy' &&
        me.dashCooldown <= 0 &&
        meta.aiDashWait[team] <= 0 &&
        distToPuck < 3.0 &&
        distToPuck > 1.1 &&
        distToOpp < 3.2
      ) {
        wantAction = true;
        meta.aiDashWait[team] = diff === 'pro' ? 0.8 : 1.6;
      }
    }
  }

  const dx = targetX - me.x;
  const dz = targetZ - me.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.12) {
    input.moveX = (dx / dist) * throttle;
    input.moveZ = (dz / dist) * throttle;
  }

  const wasPressing = meta.aiWasPressing[team];
  input.actionDown = wantAction;
  input.actionJustPressed = wantAction && !wasPressing;
  input.actionJustReleased = !wantAction && (wasPressing || me.charging || me.bonkCharging);
  meta.aiWasPressing[team] = wantAction;

  return input;
}

export function stepIceBonk(
  state: IceBonkState,
  dt: number,
  inputP1: IceBonkPlayerInput,
  inputP2?: IceBonkPlayerInput
): IceBonkState {
  state.events.length = 0;

  const stepDt = clamp(safeNum(dt, 0), 0, MAX_DT);
  const meta = getMeta(state);
  state.elapsed += stepDt;

  if (state.phase === 'countdown') {
    state.phaseTimer -= stepDt;
    const tick = Math.ceil(Math.max(0, state.phaseTimer) / COUNTDOWN_TICK_STEP);
    if (tick >= 1 && tick < state.countdownLastTick) {
      state.countdownLastTick = tick;
      state.events.push({ type: 'countdown_tick', value: tick });
    }
    state.skaters[0].celebrateHop = Math.abs(Math.sin(state.elapsed * 5)) * 0.25;
    state.skaters[1].celebrateHop = Math.abs(Math.sin(state.elapsed * 5 + 0.8)) * 0.25;
    updateGoalie(state, 0, stepDt);
    updateGoalie(state, 1, stepDt);
    if (state.phaseTimer <= 0) {
      state.phase = 'playing';
      state.phaseTimer = 0;
      state.skaters[0].celebrateHop = 0;
      state.skaters[1].celebrateHop = 0;
    }
    return state;
  }

  if (state.phase === 'overtime') {
    state.phaseTimer -= stepDt;
    for (let i = 0; i < 2; i += 1) {
      const s = state.skaters[i as IceBonkTeam];
      s.vx *= Math.exp(-3.5 * stepDt);
      s.vz *= Math.exp(-3.5 * stepDt);
      s.x += s.vx * stepDt;
      s.z += s.vz * stepDt;
      resolveSkaterRinkBounds(s);
    }
    updateGoalie(state, 0, stepDt);
    updateGoalie(state, 1, stepDt);
    if (state.phaseTimer <= 0) {
      state.phase = 'playing';
      state.phaseTimer = 0;
    }
    return state;
  }

  if (state.phase === 'goal') {
    state.phaseTimer -= stepDt;
    const scorer = state.lastScoringTeam ?? 0;
    for (let i = 0; i < 2; i += 1) {
      const s = state.skaters[i as IceBonkTeam];
      s.vx *= Math.exp(-3.2 * stepDt);
      s.vz *= Math.exp(-3.2 * stepDt);
      s.x += s.vx * stepDt;
      s.z += s.vz * stepDt;
      resolveSkaterRinkBounds(s);
      s.celebrateHop = i === scorer ? Math.abs(Math.sin(state.elapsed * 9.5)) : 0;
    }
    if (state.puck.ownerTeam === null) {
      stepLoosePuck(state, stepDt, false);
    }
    if (state.phaseTimer <= 0) {
      if (state.isOvertime) {
        finishMatch(state, state.lastScoringTeam ?? 0);
      } else if (
        state.config.rule === 'bonk-battle' &&
        (state.bonkStars[0] >= BONK_BATTLE_TARGET_STARS ||
          state.bonkStars[1] >= BONK_BATTLE_TARGET_STARS)
      ) {
        const winner: IceBonkTeam =
          state.bonkStars[0] >= BONK_BATTLE_TARGET_STARS ? 0 : 1;
        finishMatch(state, winner);
      } else {
        resetForFaceoff(state);
      }
    }
    return state;
  }

  if (state.phase === 'finished') {
    const winTeam = state.winner ?? 0;
    state.skaters[winTeam].celebrateHop = Math.abs(Math.sin(state.elapsed * 8.5));
    state.skaters[winTeam === 0 ? 1 : 0].celebrateHop = 0;
    return state;
  }

  // Playing phase
  if (!state.isOvertime) {
    state.timeRemaining = Math.max(0, state.timeRemaining - stepDt);
    if (state.timeRemaining <= 0) {
      const isTie =
        state.config.rule === 'bonk-battle'
          ? state.bonkStars[0] === state.bonkStars[1] && state.scores[0] === state.scores[1]
          : state.scores[0] === state.scores[1];
      if (isTie) {
        state.isOvertime = true;
        state.phase = 'overtime';
        state.phaseTimer = OVERTIME_INTRO_DURATION;
        state.events.push({ type: 'overtime_start' });
        return state;
      }
      const winner: IceBonkTeam =
        state.config.rule === 'bonk-battle'
          ? state.bonkStars[0] !== state.bonkStars[1]
            ? state.bonkStars[0] > state.bonkStars[1]
              ? 0
              : 1
            : state.scores[0] > state.scores[1]
              ? 0
              : 1
          : state.scores[0] > state.scores[1]
            ? 0
            : 1;
      finishMatch(state, winner);
      return state;
    }
  }

  const p1Input =
    state.config.mode === 'cpu-demo' ? computeAiInput(state, 0, stepDt) : inputP1;
  const p2Input =
    state.config.mode === 'cpu-demo'
      ? computeAiInput(state, 1, stepDt)
      : state.config.mode === 'versus-2p'
        ? inputP2 ?? createEmptyInput()
        : inputP2 ?? computeAiInput(state, 1, stepDt);

  const steer0 = getNormalizedSteering(state.skaters[0], p1Input);
  const steer1 = getNormalizedSteering(state.skaters[1], p2Input);

  updateSkaterMovement(state, meta, state.skaters[0], steer0, stepDt);
  updateSkaterMovement(state, meta, state.skaters[1], steer1, stepDt);

  const bonkEndedMatch = resolveSkaterCollisionAndBonk(state, meta);
  if (bonkEndedMatch) {
    return state;
  }

  updateSkaterAction(state, meta, state.skaters[0], p1Input, steer0, stepDt);
  updateSkaterAction(state, meta, state.skaters[1], p2Input, steer1, stepDt);

  updateGoalie(state, 0, stepDt);
  updateGoalie(state, 1, stepDt);

  if (state.puck.ownerTeam !== null) {
    syncCarriedPuck(state.puck, state.skaters[state.puck.ownerTeam]);
  } else {
    stepLoosePuck(state, stepDt, true);
    if (state.phase === 'playing') {
      checkPuckPickup(state, meta);
    }
  }

  if (state.phase === 'playing') {
    updatePowerUps(state, meta, stepDt);
  }

  return state;
}
