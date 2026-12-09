import type { ProfileId, TinyTurboDifficulty } from '../../core/types';
import { TURBO_CARS, TURBO_PAINTS } from './garage';
import type {
  TurboBossDropKind,
  TurboDriverId,
  TurboGooRuntime,
  TurboHazardRuntime,
  TurboInput,
  TurboLevelConfig,
  TurboPropRuntime,
  TurboRaceEvent,
  TurboRaceState,
  TurboRacer,
  TurboRescueReason,
  TurboTrack,
  TurboTrackSample,
  TurboVec3,
} from './types';

/* ---------------------------------- Tuning constants ---------------------------------- */

export const TRACK_STEP = 2.0;
export const CAR_RADIUS = 1.15;
export const BASE_PLAYER_SPEED = 42;
export const GRAVITY = 24;
export const DRIFT_CURVATURE_THRESHOLD = 0.0055;
export const TURBO_DURATION = 2.2;
export const TURBO_SPEED_MULT = 1.38;
export const BOOST_PAD_DURATION = 1.4;
export const BOOST_PAD_SPEED_MULT = 1.35;
export const SPIN_DURATION = 1.1;
export const TODDLER_SPIN_DURATION = 0.7;
export const INVULN_DURATION = 1.5;
export const RESCUE_DURATION = 1.4;
export const TODDLER_RESCUE_DURATION = 0.95;
export const FINISH_SLOW_MO_SEC = 0.5;
export const FINISH_SLOW_MO_SCALE = 0.3;

const START_S = 18;
const FINISH_MARGIN = 45;
const STEER_DRAG_GAIN = 24;
const KEY_STEER_SPEED = 15;
const PODIUM_BONUS_COINS = [15, 10, 6, 4] as const;
const ALL_DRIVERS: readonly TurboDriverId[] = ['dino', 'bunny', 'fox', 'bear', 'panda', 'cat'];

export interface CreateRaceOptions {
  profileId: ProfileId;
  difficulty?: TinyTurboDifficulty;
  /** Legacy fallback if difficulty is omitted */
  toddlerAssist?: boolean;
  carId: string;
  paintId: string;
  trailId: string;
  seed?: number;
}

/* ---------------------------------- Math helpers ---------------------------------- */

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function nextRand(state: TurboRaceState): number {
  state.rngState = (state.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function isOpenEdgeAt(state: TurboRaceState, s: number, side: -1 | 1): boolean {
  if (state.toddlerAssist) return false;
  for (const oe of state.openEdges) {
    if (s >= oe.sStart && s <= oe.sEnd) {
      if (oe.side === 'both') return true;
      if (side === -1 && oe.side === 'left') return true;
      if (side === 1 && oe.side === 'right') return true;
    }
  }
  return false;
}

/* ---------------------------------- Track spline LUT ---------------------------------- */

export function buildTrack(level: TurboLevelConfig): TurboTrack {
  const spans = level.spans;
  const totalLen = Math.max(
    100,
    spans.reduce((acc, sp) => acc + Math.max(2, sp.length), 0)
  );
  const step = TRACK_STEP;
  const count = Math.max(2, Math.round(totalLen / step) + 1);
  const length = (count - 1) * step;

  const rawCurv = new Float64Array(count);
  const y = new Float64Array(count);
  const halfWidth = new Float64Array(count);

  let spanStartS = 0;
  let curY = 0;
  let curHw = level.halfWidth;
  let spanIdx = 0;

  interface SpanInfo {
    s0: number;
    s1: number;
    turnRad: number;
    y0: number;
    y1: number;
    hw0: number;
    hw1: number;
  }

  const spanInfos: SpanInfo[] = [];
  for (const sp of spans) {
    const len = Math.max(2, sp.length);
    const s0 = spanStartS;
    const s1 = s0 + len;
    const turnRad = ((sp.turn ?? 0) * Math.PI) / 180;
    const y0 = curY;
    const y1 = curY + (sp.rise ?? 0);
    const hw0 = curHw;
    const hw1 = sp.halfWidth ?? curHw;
    spanInfos.push({ s0, s1, turnRad, y0, y1, hw0, hw1 });
    spanStartS = s1;
    curY = y1;
    curHw = hw1;
  }

  for (let i = 0; i < count; i++) {
    const s = Math.min(i * step, spanStartS);
    while (spanIdx < spanInfos.length - 1 && s > spanInfos[spanIdx].s1) {
      spanIdx++;
    }
    const sp = spanInfos[spanIdx];
    const spanLen = Math.max(1e-6, sp.s1 - sp.s0);
    const t = clamp((s - sp.s0) / spanLen, 0, 1);

    const bell = 1 - Math.cos(2 * Math.PI * t);
    rawCurv[i] = (sp.turnRad / spanLen) * bell;
    y[i] = sp.y0 + (sp.y1 - sp.y0) * smoothstep(t);
    halfWidth[i] = sp.hw0 + (sp.hw1 - sp.hw0) * smoothstep(t);
  }

  let curvature = rawCurv;
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float64Array(count);
    next[0] = curvature[0];
    next[count - 1] = curvature[count - 1];
    for (let i = 1; i < count - 1; i++) {
      next[i] = 0.25 * curvature[i - 1] + 0.5 * curvature[i] + 0.25 * curvature[i + 1];
    }
    curvature = next;
  }

  const x = new Float64Array(count);
  const z = new Float64Array(count);
  const yaw = new Float64Array(count);
  const slope = new Float64Array(count);
  const bank = new Float64Array(count);

  yaw[0] = 0;
  x[0] = 0;
  z[0] = 0;
  for (let i = 1; i < count; i++) {
    const avgCurv = 0.5 * (curvature[i - 1] + curvature[i]);
    yaw[i] = yaw[i - 1] - avgCurv * step;
    const midYaw = 0.5 * (yaw[i - 1] + yaw[i]);
    x[i] = x[i - 1] + Math.sin(midYaw) * step;
    z[i] = z[i - 1] + Math.cos(midYaw) * step;
  }

  for (let i = 0; i < count; i++) {
    const prev = Math.max(0, i - 1);
    const next = Math.min(count - 1, i + 1);
    const ds = Math.max(step, (next - prev) * step);
    slope[i] = (y[next] - y[prev]) / ds;
    bank[i] = clamp(curvature[i] * 10, -0.14, 0.14);
  }

  return { length, step, count, x, y, z, yaw, slope, curvature, halfWidth, bank };
}

export function sampleTrackAt(track: TurboTrack, s: number): TurboTrackSample {
  if (s <= 0) {
    const yaw0 = track.yaw[0];
    const sl0 = track.slope[0];
    const invLen = 1 / Math.hypot(1, sl0);
    return {
      s,
      x: track.x[0] + Math.sin(yaw0) * s,
      y: track.y[0] + sl0 * s,
      z: track.z[0] + Math.cos(yaw0) * s,
      tx: Math.sin(yaw0) * invLen,
      ty: sl0 * invLen,
      tz: Math.cos(yaw0) * invLen,
      rx: -Math.cos(yaw0),
      ry: 0,
      rz: Math.sin(yaw0),
      yaw: yaw0,
      pitch: Math.atan(sl0),
      bank: track.bank[0],
      curvature: 0,
      halfWidth: track.halfWidth[0],
    };
  }

  if (s >= track.length) {
    const last = track.count - 1;
    const extra = s - track.length;
    const yawE = track.yaw[last];
    const slE = track.slope[last];
    const invLen = 1 / Math.hypot(1, slE);
    return {
      s,
      x: track.x[last] + Math.sin(yawE) * extra,
      y: track.y[last] + slE * extra,
      z: track.z[last] + Math.cos(yawE) * extra,
      tx: Math.sin(yawE) * invLen,
      ty: slE * invLen,
      tz: Math.cos(yawE) * invLen,
      rx: -Math.cos(yawE),
      ry: 0,
      rz: Math.sin(yawE),
      yaw: yawE,
      pitch: Math.atan(slE),
      bank: track.bank[last],
      curvature: 0,
      halfWidth: track.halfWidth[last],
    };
  }

  const fIdx = s / track.step;
  const i0 = Math.min(track.count - 2, Math.floor(fIdx));
  const i1 = i0 + 1;
  const t = fIdx - i0;

  const x = track.x[i0] + (track.x[i1] - track.x[i0]) * t;
  const y = track.y[i0] + (track.y[i1] - track.y[i0]) * t;
  const z = track.z[i0] + (track.z[i1] - track.z[i0]) * t;
  const yaw = track.yaw[i0] + (track.yaw[i1] - track.yaw[i0]) * t;
  const sl = track.slope[i0] + (track.slope[i1] - track.slope[i0]) * t;
  const curvature = track.curvature[i0] + (track.curvature[i1] - track.curvature[i0]) * t;
  const halfWidth = track.halfWidth[i0] + (track.halfWidth[i1] - track.halfWidth[i0]) * t;
  const bank = track.bank[i0] + (track.bank[i1] - track.bank[i0]) * t;
  const invLen = 1 / Math.hypot(1, sl);

  return {
    s,
    x,
    y,
    z,
    tx: Math.sin(yaw) * invLen,
    ty: sl * invLen,
    tz: Math.cos(yaw) * invLen,
    rx: -Math.cos(yaw),
    ry: 0,
    rz: Math.sin(yaw),
    yaw,
    pitch: Math.atan(sl),
    bank,
    curvature,
    halfWidth,
  };
}

export function toWorld(track: TurboTrack, s: number, u: number, h = 0): TurboVec3 {
  const sample = sampleTrackAt(track, s);
  return {
    x: sample.x + sample.rx * u,
    y: sample.y - u * Math.sin(sample.bank) + h,
    z: sample.z + sample.rz * u,
  };
}

/* ---------------------------------- Initialization ---------------------------------- */

function makeRacer(params: {
  id: string;
  isPlayer: boolean;
  isBoss: boolean;
  bossKind: TurboRacer['bossKind'];
  driverId: TurboDriverId;
  carId: string;
  paintId: string;
  trailId: string;
  scale: number;
  s: number;
  u: number;
  baseFactor: number;
  avoidSkill: number;
  dropTimer: number;
  aiTurboCooldown: number;
}): TurboRacer {
  return {
    id: params.id,
    isPlayer: params.isPlayer,
    isBoss: params.isBoss,
    bossKind: params.bossKind,
    driverId: params.driverId,
    carId: params.carId,
    paintId: params.paintId,
    trailId: params.trailId,
    scale: params.scale,
    s: params.s,
    u: params.u,
    h: 0,
    vy: 0,
    airborne: false,
    onRampId: null,
    speed: 0,
    lateralVel: 0,
    targetU: params.u,
    bounceVel: 0,
    yawOffset: 0,
    roll: 0,
    spin: 0,
    driftAmount: 0,
    drifting: false,
    squash: 1,
    spinTimer: 0,
    invulnTimer: 0,
    boostTimer: 0,
    turboTimer: 0,
    inGooId: null,
    gooStickTimer: 0,
    lastBoostPadId: null,
    rescueTimer: 0,
    rescueDuration: RESCUE_DURATION,
    rescueStartS: params.s,
    rescueStartU: params.u,
    rescueTargetS: params.s,
    rescueTargetU: params.u,
    rescueReason: null,
    progress: 0,
    place: 1,
    finished: false,
    finishTime: null,
    finishPlace: null,
    baseFactor: params.baseFactor,
    rubberFactor: 1,
    laneU: params.u,
    laneTimer: 1.5,
    avoidSkill: params.avoidSkill,
    lastAvoidId: null,
    aiTurboTimer: 0,
    aiTurboCooldown: params.aiTurboCooldown,
    dropTimer: params.dropTimer,
  };
}

export function createRaceState(level: TurboLevelConfig, opts: CreateRaceOptions): TurboRaceState {
  const difficulty: TinyTurboDifficulty =
    opts.difficulty ?? (opts.toddlerAssist ? 'toddler' : 'arcade');
  const toddlerAssist = difficulty === 'toddler';
  const hazardTimeScale = difficulty === 'toddler' ? 0.5 : difficulty === 'pro' ? 1.12 : 1.0;

  const track = buildTrack(level);
  const startS = START_S;
  const finishS = Math.max(startS + 160, track.length - FINISH_MARGIN);

  const player = makeRacer({
    id: 'player',
    isPlayer: true,
    isBoss: false,
    bossKind: null,
    driverId: opts.profileId,
    carId: opts.carId,
    paintId: opts.paintId,
    trailId: opts.trailId,
    scale: 1,
    s: startS,
    u: -1.8,
    baseFactor: 1,
    avoidSkill: 1,
    dropTimer: 0,
    aiTurboCooldown: 99,
  });

  const aiDrivers = ALL_DRIVERS.filter((d) => d !== opts.profileId);
  const rot = (level.id - 1) % aiDrivers.length;
  const pickDriver = (idx: number): TurboDriverId => aiDrivers[(rot + idx) % aiDrivers.length];

  const aiCarPool = TURBO_CARS.map((c) => c.id);
  const aiPaintPool = TURBO_PAINTS.map((p) => p.id).filter((p) => p !== opts.paintId);

  const rivals: TurboRacer[] = [];
  if (level.isBoss && level.boss) {
    rivals.push(
      makeRacer({
        id: 'boss',
        isPlayer: false,
        isBoss: true,
        bossKind: level.boss.kind,
        driverId: pickDriver(0),
        carId: level.boss.carId,
        paintId: level.boss.paintId,
        trailId: 'sparks',
        scale: 1.35,
        s: startS + 11,
        u: 0,
        baseFactor: 1.045,
        avoidSkill: 0.92,
        dropTimer: toddlerAssist ? 7.5 : difficulty === 'pro' ? 3.4 : 4.0,
        aiTurboCooldown: 6.5,
      })
    );
    const slots = [
      { id: 'rival-1', s: startS + 5.5, u: 2.2, baseFactor: 0.995, avoidSkill: 0.84, cd: 8.0 },
      { id: 'rival-2', s: startS + 2.5, u: -2.4, baseFactor: 0.96, avoidSkill: 0.76, cd: 10.0 },
    ];
    slots.forEach((slot, idx) => {
      rivals.push(
        makeRacer({
          id: slot.id,
          isPlayer: false,
          isBoss: false,
          bossKind: null,
          driverId: pickDriver(idx + 1),
          carId: aiCarPool[(level.id + idx) % aiCarPool.length],
          paintId: aiPaintPool[(level.id + idx) % aiPaintPool.length],
          trailId: idx % 2 === 0 ? 'bubbles' : 'stars',
          scale: 1,
          s: slot.s,
          u: slot.u,
          baseFactor: slot.baseFactor,
          avoidSkill: slot.avoidSkill,
          dropTimer: 0,
          aiTurboCooldown: slot.cd,
        })
      );
    });
  } else {
    const slots = [
      { id: 'rival-1', s: startS + 9.5, u: 1.8, baseFactor: 1.025, avoidSkill: 0.9, cd: 6.8 },
      { id: 'rival-2', s: startS + 5.5, u: -2.1, baseFactor: 0.99, avoidSkill: 0.82, cd: 8.6 },
      { id: 'rival-3', s: startS + 2.2, u: 2.3, baseFactor: 0.955, avoidSkill: 0.74, cd: 10.4 },
    ];
    slots.forEach((slot, idx) => {
      rivals.push(
        makeRacer({
          id: slot.id,
          isPlayer: false,
          isBoss: false,
          bossKind: null,
          driverId: pickDriver(idx),
          carId: aiCarPool[(level.id + idx) % aiCarPool.length],
          paintId: aiPaintPool[(level.id + idx) % aiPaintPool.length],
          trailId: idx === 0 ? 'stars' : 'bubbles',
          scale: 1,
          s: slot.s,
          u: slot.u,
          baseFactor: slot.baseFactor,
          avoidSkill: slot.avoidSkill,
          dropTimer: 0,
          aiTurboCooldown: slot.cd,
        })
      );
    });
  }

  const state: TurboRaceState = {
    level,
    track,
    profileId: opts.profileId,
    difficulty,
    toddlerAssist,
    phase: 'countdown',
    time: 0,
    raceTime: 0,
    countdownTimer: 3.0,
    countdownValue: 3,
    startS,
    finishS,
    timeScale: 1,
    slowMoTimer: 0,
    hazardClock: 0,
    hazardTimeScale,
    player,
    rivals,
    standings: [],
    coins: level.coins.map((c) => ({
      id: c.id,
      s: c.s,
      u: c.u,
      h: c.h,
      collected: false,
      collectAnim: 0,
    })),
    boostPads: level.boostPads.map((b) => ({ ...b, flash: 0 })),
    ramps: level.ramps.map((r) => ({ ...r, flash: 0 })),
    tunnels: level.tunnels,
    props: level.props.map((p) => ({
      id: p.id,
      kind: p.kind,
      s: p.s,
      u: p.u,
      h: 0,
      vs: 0,
      vu: 0,
      vh: 0,
      rotX: 0,
      rotZ: 0,
      spinVel: 0,
      scattered: false,
      scatterTime: 0,
      gone: false,
      dropped: false,
      telegraph: 0,
    })),
    goos: level.goos.map((g) => ({
      ...g,
      dropped: false,
      telegraph: 0,
      splash: 0,
      gone: false,
    })),
    hazards: level.hazards.map((h) => ({
      ...h,
      baseU: h.u,
      angle: h.phase,
      slamState: 0,
      dropped: false,
      telegraph: 0,
      life: 0,
      hitFlash: 0,
      gone: false,
      vs: 0,
    })),
    openEdges: level.openEdges ?? [],
    coinsCollected: 0,
    totalCoins: level.coins.length,
    turboCharge: 0,
    turboReady: false,
    result: null,
    rngState: (opts.seed ?? level.id * 7919 + 1337) | 0,
    lastCountdownBeat: 4,
    driftSparkTimer: 0,
    wallCooldown: 0,
    bumpCooldowns: {},
    dropCounter: 0,
  };

  updateStandings(state);
  return state;
}

/* ---------------------------------- Simulation step ---------------------------------- */

export const ZERO_INPUT: TurboInput = {
  steerDelta: 0,
  steerAxis: 0,
  throttleHeld: false,
  turboPressed: false,
};

export function stepRace(
  state: TurboRaceState,
  rawDt: number,
  input: TurboInput = ZERO_INPUT
): TurboRaceEvent[] {
  const realDt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, 0.05);
  if (realDt <= 0) return [];

  const events: TurboRaceEvent[] = [];

  if (state.phase === 'finished') {
    if (state.slowMoTimer > 0) {
      state.slowMoTimer = Math.max(0, state.slowMoTimer - realDt);
      state.timeScale = state.slowMoTimer > 0 ? FINISH_SLOW_MO_SCALE : 1;
    } else {
      state.timeScale = 1;
    }
  } else {
    state.timeScale = 1;
  }

  const dt = realDt * state.timeScale;
  state.time += dt;
  state.hazardClock += dt * state.hazardTimeScale;
  if (state.wallCooldown > 0) state.wallCooldown = Math.max(0, state.wallCooldown - dt);

  for (const key of Object.keys(state.bumpCooldowns)) {
    const nextVal = state.bumpCooldowns[key] - dt;
    if (nextVal <= 0) {
      delete state.bumpCooldowns[key];
    } else {
      state.bumpCooldowns[key] = nextVal;
    }
  }

  updateWorldEntities(state, dt);

  if (state.phase === 'countdown') {
    stepCountdown(state, dt, events);
    return events;
  }

  if (state.phase === 'racing') {
    state.raceTime += dt;
  }

  const prevPlayerPlace = state.player.place;

  stepPlayer(state, dt, input, events);
  for (const rival of state.rivals) {
    stepRival(state, rival, dt, events);
  }

  const allRacers = [state.player, ...state.rivals];
  resolveCarBumps(state, allRacers, events);

  if (state.phase === 'racing' && state.player.rescueTimer <= 0) {
    checkPlayerCoins(state, events);
  }
  for (const racer of allRacers) {
    if (racer.rescueTimer > 0) continue;
    checkBoostPads(state, racer, events);
    checkProps(state, racer, events);
    checkGoos(state, racer, events);
    checkHazards(state, racer, events);
  }

  const raceLen = Math.max(1, state.finishS - state.startS);
  for (const racer of allRacers) {
    racer.progress = clamp((racer.s - state.startS) / raceLen, 0, 1);
  }

  if (state.phase === 'racing') {
    checkFinishes(state, events);
  }

  updateStandings(state);

  if (
    state.phase === 'racing' &&
    state.raceTime > 0.8 &&
    state.player.rescueTimer <= 0 &&
    state.player.place < prevPlayerPlace
  ) {
    const passedId = state.standings[state.player.place] ?? state.rivals[0]?.id ?? 'rival-1';
    events.push({ type: 'overtake', place: state.player.place, passedId });
  }

  return events;
}

function stepCountdown(state: TurboRaceState, dt: number, events: TurboRaceEvent[]): void {
  state.countdownTimer -= dt;
  const beat = Math.ceil(state.countdownTimer);
  if (beat >= 1 && beat <= 3 && beat < state.lastCountdownBeat) {
    state.lastCountdownBeat = beat;
    state.countdownValue = beat;
    events.push({ type: 'countdown', value: beat });
  }
  if (state.countdownTimer <= 0) {
    state.countdownTimer = 0;
    state.countdownValue = 0;
    state.phase = 'racing';
    state.player.speed = 20;
    for (const r of state.rivals) {
      r.speed = 20;
    }
    events.push({ type: 'go' });
  }
}

/* ---------------------------------- Cloud Rescue ---------------------------------- */

function findSafeRespawnU(state: TurboRaceState, targetS: number): number {
  const sample = sampleTrackAt(state.track, targetS);
  const maxU = Math.max(1.2, sample.halfWidth - CAR_RADIUS - 0.8);
  const candidates = [0, -maxU * 0.55, maxU * 0.55, -maxU * 0.8, maxU * 0.8];
  for (const cand of candidates) {
    const blocked = state.hazards.some(
      (h) =>
        !h.gone &&
        (h.kind === 'roadblock' || h.kind === 'smash_hammer') &&
        Math.abs(h.s - targetS) < 16 &&
        Math.abs(h.u - cand) < h.size + CAR_RADIUS + 0.8
    );
    if (!blocked) return cand;
  }
  return 0;
}

export function startCloudRescue(
  state: TurboRaceState,
  racer: TurboRacer,
  reason: TurboRescueReason,
  events: TurboRaceEvent[]
): void {
  if (racer.rescueTimer > 0 || racer.finished) return;

  const fromS = racer.s;
  const dur = state.toddlerAssist ? TODDLER_RESCUE_DURATION : RESCUE_DURATION;
  let targetS: number;

  if (state.toddlerAssist) {
    targetS = Math.max(state.startS + 4, fromS - 6);
  } else {
    // Place dynamically behind nearest rival behind this racer (within 80u), else 35u back
    const others = [state.player, ...state.rivals].filter(
      (o) => o.id !== racer.id && !o.finished && o.s < fromS - 2 && fromS - o.s <= 80
    );
    if (others.length > 0) {
      const nearestBehind = others.reduce((best, cur) => (cur.s > best.s ? cur : best));
      targetS = clamp(
        nearestBehind.s - 16,
        Math.max(state.startS + 6, fromS - 90),
        Math.max(state.startS + 6, fromS - 18)
      );
    } else {
      targetS = Math.max(state.startS + 6, fromS - 35);
    }
  }

  const targetU = findSafeRespawnU(state, targetS);

  // Clear active boosts/spins/airborne states
  racer.spinTimer = 0;
  racer.spin = 0;
  racer.boostTimer = 0;
  if (racer.turboTimer > 0) {
    racer.turboTimer = 0;
    events.push({ type: 'turbo_end', racerId: racer.id });
  }
  racer.aiTurboTimer = 0;
  racer.inGooId = null;
  racer.gooStickTimer = 0;
  racer.airborne = false;
  racer.vy = 0;
  racer.onRampId = null;
  racer.speed = 0;
  racer.bounceVel = 0;
  racer.drifting = false;
  racer.driftAmount = 0;

  racer.rescueDuration = dur;
  racer.rescueTimer = dur;
  racer.rescueStartS = fromS;
  racer.rescueStartU = racer.u;
  racer.rescueTargetS = targetS;
  racer.rescueTargetU = targetU;
  racer.rescueReason = reason;

  // Player coin & turbo charge penalty in Arcade/Pro
  if (racer.isPlayer && !state.toddlerAssist) {
    const lost = Math.min(3, state.coinsCollected);
    if (lost > 0) {
      state.coinsCollected -= lost;
      events.push({ type: 'coin_drop', racerId: racer.id, lost, s: fromS, u: racer.u });
    }
    state.turboCharge = Math.max(0, state.turboCharge - 35);
    if (state.turboCharge < 100) state.turboReady = false;
  }

  events.push({
    type: 'cloud_rescue',
    racerId: racer.id,
    reason,
    fromS,
    toS: targetS,
    u: racer.u,
  });
}

function stepCloudRescue(
  racer: TurboRacer,
  dt: number,
  events: TurboRaceEvent[]
): void {
  racer.rescueTimer = Math.max(0, racer.rescueTimer - dt);
  const progress = 1 - racer.rescueTimer / Math.max(0.05, racer.rescueDuration);
  const eased = smoothstep(progress);

  racer.s = racer.rescueStartS + (racer.rescueTargetS - racer.rescueStartS) * eased;
  racer.u = racer.rescueStartU + (racer.rescueTargetU - racer.rescueStartU) * eased;
  racer.targetU = racer.u;
  racer.speed = 0;
  racer.lateralVel = 0;
  racer.yawOffset *= Math.max(0, 1 - 10 * dt);
  racer.roll *= Math.max(0, 1 - 10 * dt);

  if (racer.rescueReason === 'fall' && progress < 0.22) {
    // Brief comical float dip off the cliff before the rainbow cloud swoops up
    const fallT = progress / 0.22;
    racer.h = -2.2 * Math.sin(fallT * Math.PI);
  } else {
    const arcT = racer.rescueReason === 'fall' ? (progress - 0.22) / 0.78 : progress;
    racer.h = Math.max(0, Math.sin(clamp(arcT, 0, 1) * Math.PI) * 6.5);
  }

  if (racer.rescueTimer <= 0) {
    racer.s = racer.rescueTargetS;
    racer.u = racer.rescueTargetU;
    racer.targetU = racer.rescueTargetU;
    racer.h = 0;
    racer.speed = 0; // Must accelerate cleanly from standstill!
    racer.invulnTimer = 2.0;
    racer.squash = 0.78;
    racer.rescueReason = null;
    events.push({ type: 'land', racerId: racer.id, s: racer.s, u: racer.u, impact: 6.5 });
  }
}

/* ---------------------------------- Player step ---------------------------------- */

function stepPlayer(
  state: TurboRaceState,
  dt: number,
  input: TurboInput,
  events: TurboRaceEvent[]
): void {
  const p = state.player;
  const sample = sampleTrackAt(state.track, p.s);
  const maxU = Math.max(1.5, sample.halfWidth - CAR_RADIUS);

  if (p.rescueTimer > 0) {
    stepCloudRescue(p, dt, events);
    return;
  }

  tickRacerTimers(p, dt, events);

  if (state.phase === 'finished') {
    p.targetU += (0 - p.targetU) * Math.min(1, 2.5 * dt);
    p.u += (p.targetU - p.u) * Math.min(1, 5 * dt);
    p.speed += (16 - p.speed) * Math.min(1, 2.8 * dt);
    p.s += p.speed * dt;
    stepVertical(state, p, dt, events);
    p.driftAmount *= Math.max(0, 1 - 6 * dt);
    p.drifting = false;
    p.yawOffset *= Math.max(0, 1 - 6 * dt);
    p.roll *= Math.max(0, 1 - 6 * dt);
    return;
  }

  // Turbo trigger
  if (input.turboPressed && state.turboReady && p.turboTimer <= 0) {
    state.turboCharge = 0;
    state.turboReady = false;
    p.turboTimer = TURBO_DURATION;
    p.spinTimer = 0;
    p.spin = 0;
    p.gooStickTimer = 0;
    events.push({ type: 'turbo_start', racerId: p.id });
  }

  // Lateral steering: relative touch drag + keyboard axis
  const hasDrag = Math.abs(input.steerDelta) > 1e-5;
  const hasKey = Math.abs(input.steerAxis) > 1e-4;
  if (hasDrag) {
    p.targetU += input.steerDelta * STEER_DRAG_GAIN;
  }
  if (hasKey) {
    p.targetU += clamp(input.steerAxis, -1, 1) * KEY_STEER_SPEED * dt;
  }

  // Toddler Assist soft lane-centering away from outer guardrails
  if (state.toddlerAssist && !hasDrag && !hasKey) {
    const safeEdge = maxU * 0.78;
    if (Math.abs(p.targetU) > safeEdge) {
      const pull = Math.sign(p.targetU) * safeEdge;
      p.targetU += (pull - p.targetU) * Math.min(1, 2.8 * dt);
    }
  }

  const openLeft = isOpenEdgeAt(state, p.s, -1);
  const openRight = isOpenEdgeAt(state, p.s, 1);
  const clampMin = openLeft ? -(sample.halfWidth + 2.4) : -(maxU + 0.6);
  const clampMax = openRight ? sample.halfWidth + 2.4 : maxU + 0.6;
  p.targetU = clamp(p.targetU, clampMin, clampMax);

  const prevU = p.u;
  const steerBlend = Math.min(1, 13 * dt);
  p.u += (p.targetU - p.u) * steerBlend + p.bounceVel * dt;
  p.bounceVel *= Math.max(0, 1 - 8 * dt);

  // Check Open-Edge Cliff Fall OR Guardrail Bounce (with punishing speed loss in Arcade/Pro!)
  const wallSlowMult = state.toddlerAssist ? 0.9 : 0.72;
  if (p.u > maxU) {
    if (openRight) {
      if (p.u > sample.halfWidth + 0.35 && !p.airborne) {
        startCloudRescue(state, p, 'fall', events);
        return;
      }
    } else {
      p.u = maxU;
      p.targetU = Math.min(p.targetU, maxU - 0.5);
      if (state.wallCooldown <= 0) {
        p.bounceVel = -7.2;
        if (p.turboTimer <= 0) {
          p.speed *= wallSlowMult;
        }
        state.wallCooldown = 0.32;
        events.push({ type: 'wall_bounce', racerId: p.id, side: 1, s: p.s, u: p.u });
      }
    }
  } else if (p.u < -maxU) {
    if (openLeft) {
      if (p.u < -(sample.halfWidth + 0.35) && !p.airborne) {
        startCloudRescue(state, p, 'fall', events);
        return;
      }
    } else {
      p.u = -maxU;
      p.targetU = Math.max(p.targetU, -maxU + 0.5);
      if (state.wallCooldown <= 0) {
        p.bounceVel = 7.2;
        if (p.turboTimer <= 0) {
          p.speed *= wallSlowMult;
        }
        state.wallCooldown = 0.32;
        events.push({ type: 'wall_bounce', racerId: p.id, side: -1, s: p.s, u: p.u });
      }
    }
  }

  p.lateralVel = dt > 0 ? (p.u - prevU) / dt : 0;

  // Forward speed: Auto-Gas in Toddler & Arcade; Hold-to-Boost in Pro
  const throttleMult =
    state.difficulty === 'pro' ? (input.throttleHeld ? 1.05 : 0.55) : 1.0;
  let speedMult = throttleMult;
  if (p.turboTimer > 0) {
    speedMult *= TURBO_SPEED_MULT;
  } else if (p.boostTimer > 0) {
    speedMult *= BOOST_PAD_SPEED_MULT;
  }
  if (p.spinTimer > 0) {
    speedMult *= state.toddlerAssist ? 0.6 : 0.3;
  }
  if (p.turboTimer <= 0) {
    if (p.inGooId !== null) {
      speedMult *= state.toddlerAssist ? 0.75 : 0.55;
    } else if (p.gooStickTimer > 0) {
      speedMult *= state.toddlerAssist ? 0.85 : 0.72;
    }
  }
  const slopeMult = 1 - clamp(sample.ty, -0.15, 0.15) * 0.35;
  const targetSpeed = BASE_PLAYER_SPEED * speedMult * slopeMult;
  const accelRate = targetSpeed >= p.speed ? 28 : 24;
  const dv = targetSpeed - p.speed;
  const maxStep = accelRate * dt;
  p.speed += clamp(dv, -maxStep, maxStep);
  p.s += p.speed * dt;

  stepVertical(state, p, dt, events);

  // Auto-drift in curves
  const canDrift =
    !p.airborne &&
    p.spinTimer <= 0 &&
    p.speed > 24 &&
    Math.abs(sample.curvature) > DRIFT_CURVATURE_THRESHOLD;
  p.drifting = canDrift;
  const targetDrift = canDrift ? clamp(sample.curvature / 0.014, -1, 1) : 0;
  p.driftAmount += (targetDrift - p.driftAmount) * Math.min(1, 7 * dt);

  if (canDrift) {
    addTurboCharge(state, 12 * dt, events);
    state.driftSparkTimer -= dt;
    if (state.driftSparkTimer <= 0) {
      state.driftSparkTimer = 0.14;
      events.push({
        type: 'drift_spark',
        racerId: p.id,
        side: sample.curvature >= 0 ? 1 : -1,
        s: p.s,
        u: p.u,
      });
    }
  } else {
    state.driftSparkTimer = Math.min(state.driftSparkTimer, 0.04);
  }

  const targetYawOffset = -clamp(p.lateralVel * 0.025 + p.driftAmount * 0.22, -0.38, 0.38);
  const targetRoll = clamp(p.lateralVel * 0.018 + p.driftAmount * 0.14, -0.24, 0.24);
  p.yawOffset += (targetYawOffset - p.yawOffset) * Math.min(1, 12 * dt);
  p.roll += (targetRoll - p.roll) * Math.min(1, 12 * dt);
}

/* ---------------------------------- AI Rival & Boss step ---------------------------------- */

function stepRival(
  state: TurboRaceState,
  ai: TurboRacer,
  dt: number,
  events: TurboRaceEvent[]
): void {
  if (ai.rescueTimer > 0) {
    stepCloudRescue(ai, dt, events);
    return;
  }

  const sample = sampleTrackAt(state.track, ai.s);
  const carMargin = CAR_RADIUS * ai.scale;
  const maxU = Math.max(1.5, sample.halfWidth - carMargin);

  tickRacerTimers(ai, dt, events);

  // Periodic AI Mini-Turbo on straights in Arcade & Pro
  if (!state.toddlerAssist && state.phase === 'racing' && !ai.finished) {
    if (ai.aiTurboTimer > 0) {
      ai.aiTurboTimer = Math.max(0, ai.aiTurboTimer - dt);
    } else {
      ai.aiTurboCooldown -= dt;
      if (
        ai.aiTurboCooldown <= 0 &&
        ai.spinTimer <= 0 &&
        !ai.airborne &&
        Math.abs(sample.curvature) < 0.007
      ) {
        ai.aiTurboTimer = 1.3;
        ai.aiTurboCooldown = (state.difficulty === 'pro' ? 6.5 : 8.5) + nextRand(state) * 3.5;
        events.push({ type: 'ai_turbo', racerId: ai.id, s: ai.s, u: ai.u });
      }
    }
  }

  // Lane decisions, obstacle avoidance & boost/ramp seeking
  ai.laneTimer -= dt;
  if (ai.laneTimer <= 0) {
    ai.laneTimer = 1.2 + nextRand(state) * 1.5;
    // Stay safely centered near open-edge bridge zones
    const nearOpen =
      isOpenEdgeAt(state, ai.s + 16, -1) || isOpenEdgeAt(state, ai.s + 16, 1);
    const range = nearOpen ? maxU * 0.42 : maxU * 0.72;
    ai.laneU = (nextRand(state) * 2 - 1) * range;
  }

  let desiredU = ai.laneU;
  if (state.phase === 'racing' && !ai.finished) {
    const avoidU = findSafeLaneForAI(state, ai, maxU);
    if (avoidU !== null) {
      desiredU = avoidU;
    } else {
      // Actively hunt nearby Boost Pads and Ramps!
      let pickedTarget = false;
      for (const pad of state.boostPads) {
        const ds = pad.s - ai.s;
        if (ds > 2 && ds < 28 && Math.abs(pad.u - ai.u) < 4.5) {
          desiredU = pad.u;
          pickedTarget = true;
          break;
        }
      }
      if (!pickedTarget) {
        for (const ramp of state.ramps) {
          const ds = ramp.s - ai.s;
          if (ds > 2 && ds < 26 && Math.abs(ramp.u - ai.u) < 4.0) {
            desiredU = ramp.u;
            break;
          }
        }
      }
    }
  } else {
    desiredU = clamp(ai.laneU, -maxU * 0.5, maxU * 0.5);
  }

  // Keep AI away from open cliff edges unless bumped over
  const openLeft = isOpenEdgeAt(state, ai.s, -1);
  const openRight = isOpenEdgeAt(state, ai.s, 1);
  if (openLeft && desiredU < -maxU * 0.55) desiredU = -maxU * 0.35;
  if (openRight && desiredU > maxU * 0.55) desiredU = maxU * 0.35;

  ai.targetU = clamp(desiredU, -maxU, maxU);
  const prevU = ai.u;
  ai.u += (ai.targetU - ai.u) * Math.min(1, 6.2 * dt) + ai.bounceVel * dt;
  ai.bounceVel *= Math.max(0, 1 - 8 * dt);

  // AI can ALSO fall off open edges if bumped off!
  if (openRight && ai.u > sample.halfWidth + 0.45 && !ai.airborne) {
    startCloudRescue(state, ai, 'fall', events);
    return;
  }
  if (openLeft && ai.u < -(sample.halfWidth + 0.45) && !ai.airborne) {
    startCloudRescue(state, ai, 'fall', events);
    return;
  }
  if (!openLeft && ai.u < -maxU) ai.u = -maxU;
  if (!openRight && ai.u > maxU) ai.u = maxU;

  ai.lateralVel = dt > 0 ? (ai.u - prevU) / dt : 0;

  // Competitive pacing with thin rubber-banding
  let targetSpeed: number;
  if (ai.finished || state.phase === 'finished') {
    targetSpeed = 16;
  } else {
    const gap = ai.s - state.player.s;
    let targetRubber = 1.0;

    if (state.toddlerAssist) {
      if (gap > 35) {
        const t = clamp((gap - 35) / 55, 0, 1);
        targetRubber = 1.0 - t * 0.22; // down to 0.78
      } else if (gap < -45) {
        const t = clamp((-45 - gap) / 60, 0, 1);
        targetRubber = 1.0 + t * 0.06; // up to 1.06
      }
    } else if (state.difficulty === 'pro') {
      if (gap > 65) {
        const t = clamp((gap - 65) / 90, 0, 1);
        targetRubber = 1.0 - t * 0.04; // thin: only down to 0.96
      } else if (gap < -50) {
        const nearFinish = state.player.s > state.finishS - 120;
        const maxCatchup = nearFinish ? 1.04 : 1.1;
        const t = clamp((-50 - gap) / 70, 0, 1);
        targetRubber = 1.0 + t * (maxCatchup - 1.0);
      }
    } else {
      // Arcade (default): competitive, thin rubber-banding
      if (gap > 55) {
        const t = clamp((gap - 55) / 85, 0, 1);
        targetRubber = 1.0 - t * 0.07; // only down to 0.93 — big mistakes genuinely cost the race!
      } else if (gap < -55) {
        const nearFinish = state.player.s > state.finishS - 120;
        const maxCatchup = nearFinish ? 1.02 : 1.07;
        const t = clamp((-55 - gap) / 70, 0, 1);
        targetRubber = 1.0 + t * (maxCatchup - 1.0);
      }
    }

    ai.rubberFactor += (targetRubber - ai.rubberFactor) * Math.min(1, 2.0 * dt);

    const diffScale =
      state.difficulty === 'toddler' ? 0.89 : state.difficulty === 'pro' ? 1.045 : 1.0;
    let mult = state.level.aiSpeedScale * diffScale * ai.baseFactor * ai.rubberFactor;
    if (ai.boostTimer > 0) mult *= 1.28;
    else if (ai.aiTurboTimer > 0) mult *= 1.22;
    if (ai.spinTimer > 0) mult *= 0.35;
    if (ai.inGooId !== null) mult *= 0.6;
    else if (ai.gooStickTimer > 0) mult *= 0.78;
    const slopeMult = 1 - clamp(sample.ty, -0.15, 0.15) * 0.25;
    targetSpeed = BASE_PLAYER_SPEED * mult * slopeMult;
  }

  const dv = targetSpeed - ai.speed;
  const maxStep = 28 * dt;
  ai.speed += clamp(dv, -maxStep, maxStep);
  ai.s += ai.speed * dt;

  stepVertical(state, ai, dt, events);

  const canDrift =
    !ai.airborne &&
    ai.spinTimer <= 0 &&
    ai.speed > 24 &&
    Math.abs(sample.curvature) > DRIFT_CURVATURE_THRESHOLD;
  ai.drifting = canDrift;
  const targetDrift = canDrift ? clamp(sample.curvature / 0.015, -1, 1) : 0;
  ai.driftAmount += (targetDrift - ai.driftAmount) * Math.min(1, 6 * dt);
  ai.yawOffset +=
    (-clamp(ai.lateralVel * 0.025 + ai.driftAmount * 0.2, -0.35, 0.35) - ai.yawOffset) *
    Math.min(1, 10 * dt);
  ai.roll +=
    (clamp(ai.lateralVel * 0.018 + ai.driftAmount * 0.12, -0.22, 0.22) - ai.roll) *
    Math.min(1, 10 * dt);

  // Boss hazard drops when ahead of player
  if (
    ai.isBoss &&
    state.level.boss &&
    state.phase === 'racing' &&
    !ai.finished &&
    ai.s > state.player.s + 8 &&
    ai.s < state.finishS - 80
  ) {
    ai.dropTimer -= dt;
    if (ai.dropTimer <= 0) {
      ai.dropTimer = state.toddlerAssist ? 7.5 : state.difficulty === 'pro' ? 3.4 : 4.0;
      spawnBossDrop(state, ai, state.level.boss.dropKind, events);
    }
  }
}

function findSafeLaneForAI(state: TurboRaceState, ai: TurboRacer, maxU: number): number | null {
  for (const h of state.hazards) {
    if (h.gone || h.telegraph > 0) continue;
    const ds = h.s - ai.s;
    const lookAhead = h.kind === 'roadblock' || h.kind === 'smash_hammer' ? 34 : 28;
    if (ds > 1 && ds < lookAhead && Math.abs(h.u - ai.u) < h.size + 2.2) {
      if (ai.lastAvoidId !== h.id) {
        ai.lastAvoidId = h.id;
        if (nextRand(state) > ai.avoidSkill) return null;
      }
      return h.u >= 0 ? -maxU * 0.68 : maxU * 0.68;
    }
  }
  for (const g of state.goos) {
    if (g.gone || g.telegraph > 0) continue;
    const ds = g.s - ai.s;
    if (ds > 2 && ds < 22 && Math.abs(g.u - ai.u) < g.width * 0.5 + 1.2) {
      return g.u >= 0 ? -maxU * 0.62 : maxU * 0.62;
    }
  }
  return null;
}

function spawnBossDrop(
  state: TurboRaceState,
  boss: TurboRacer,
  dropKind: TurboBossDropKind,
  events: TurboRaceEvent[]
): void {
  const sample = sampleTrackAt(state.track, boss.s);
  const safeMax = Math.max(1.5, sample.halfWidth - 2.2);
  const dropS = Math.max(state.startS + 10, boss.s - 4.5);
  const dropU = clamp(boss.u, -safeMax, safeMax);
  const entityIds: string[] = [];

  const nextDropId = (tag: string) => {
    state.dropCounter += 1;
    return `drop-${tag}-${state.dropCounter}`;
  };

  if (dropKind === 'foam_cone') {
    for (const du of [-1.4, 1.4]) {
      const id = nextDropId('cone');
      entityIds.push(id);
      const prop: TurboPropRuntime = {
        id,
        kind: 'foam_cone',
        s: dropS,
        u: clamp(dropU + du, -safeMax, safeMax),
        h: 0,
        vs: 0,
        vu: 0,
        vh: 0,
        rotX: 0,
        rotZ: 0,
        spinVel: 0,
        scattered: false,
        scatterTime: 0,
        gone: false,
        dropped: true,
        telegraph: 0.7,
      };
      state.props.push(prop);
    }
  } else if (dropKind === 'goo_puddle') {
    const id = nextDropId('goo');
    entityIds.push(id);
    const goo: TurboGooRuntime = {
      id,
      s: dropS - 2,
      u: dropU,
      length: 6.5,
      width: 4.0,
      variant: 'strawberry',
      dropped: true,
      telegraph: 0.7,
      splash: 0,
      gone: false,
    };
    state.goos.push(goo);
  } else {
    const isStar = dropKind === 'star_ball';
    const id = nextDropId(isStar ? 'star' : 'ball');
    entityIds.push(id);
    const hazard: TurboHazardRuntime = {
      id,
      kind: 'rolling_ball',
      variant: isStar ? 'star' : 'beach',
      s: dropS,
      u: dropU,
      baseU: dropU * 0.5,
      amplitude: Math.min(3.4, safeMax * 0.68),
      speed: 1.15,
      phase: nextRand(state) * Math.PI * 2,
      size: 1.25,
      angle: 0,
      slamState: 0,
      dropped: true,
      telegraph: 0.7,
      life: 0,
      hitFlash: 0,
      gone: false,
      vs: -5.5,
    };
    state.hazards.push(hazard);
  }

  events.push({
    type: 'boss_drop',
    bossId: boss.id,
    dropKind,
    entityIds,
    s: dropS,
    u: dropU,
  });
}

/* ---------------------------------- Timers, vertical, entities ---------------------------------- */

function tickRacerTimers(racer: TurboRacer, dt: number, events: TurboRaceEvent[]): void {
  if (racer.spinTimer > 0) {
    racer.spinTimer = Math.max(0, racer.spinTimer - dt);
    const t = 1 - racer.spinTimer / SPIN_DURATION;
    racer.spin = racer.spinTimer > 0 ? t * Math.PI * 2 : 0;
  } else {
    racer.spin = 0;
  }

  if (racer.invulnTimer > 0) {
    racer.invulnTimer = Math.max(0, racer.invulnTimer - dt);
  }
  if (racer.boostTimer > 0) {
    racer.boostTimer = Math.max(0, racer.boostTimer - dt);
  }
  if (racer.gooStickTimer > 0) {
    racer.gooStickTimer = Math.max(0, racer.gooStickTimer - dt);
  }
  if (racer.turboTimer > 0) {
    racer.turboTimer = Math.max(0, racer.turboTimer - dt);
    if (racer.turboTimer === 0) {
      events.push({ type: 'turbo_end', racerId: racer.id });
    }
  }
  racer.squash += (1 - racer.squash) * Math.min(1, 10 * dt);
}

function stepVertical(
  state: TurboRaceState,
  racer: TurboRacer,
  dt: number,
  events: TurboRaceEvent[]
): void {
  if (racer.airborne) {
    racer.h += racer.vy * dt;
    racer.vy -= GRAVITY * dt;
    if (racer.h <= 0) {
      const impact = Math.abs(racer.vy);
      racer.h = 0;
      racer.vy = 0;
      racer.airborne = false;
      racer.onRampId = null;
      racer.squash = 0.72;
      events.push({ type: 'land', racerId: racer.id, s: racer.s, u: racer.u, impact });
    }
    return;
  }

  let activeRamp = null;
  for (const ramp of state.ramps) {
    const withinU = Math.abs(racer.u - ramp.u) <= ramp.width * 0.5 + 0.65;
    if (withinU && racer.s >= ramp.s && racer.s <= ramp.s + ramp.length) {
      activeRamp = ramp;
      break;
    }
  }

  if (activeRamp) {
    const t = clamp((racer.s - activeRamp.s) / Math.max(0.5, activeRamp.length), 0, 1);
    racer.h = t * activeRamp.height;
    racer.onRampId = activeRamp.id;
    return;
  }

  if (racer.onRampId !== null) {
    const prevRamp = state.ramps.find((r) => r.id === racer.onRampId);
    racer.onRampId = null;
    if (prevRamp && racer.s >= prevRamp.s + prevRamp.length - 0.5) {
      racer.h = Math.max(racer.h, prevRamp.height);
      racer.vy = prevRamp.launchVy;
      racer.airborne = true;
      prevRamp.flash = 1;
      events.push({
        type: 'ramp',
        racerId: racer.id,
        rampId: prevRamp.id,
        s: racer.s,
        u: racer.u,
      });
      return;
    }
  }

  if (racer.h > 0) {
    racer.h = Math.max(0, racer.h - 10 * dt);
  }
}

function updateWorldEntities(state: TurboRaceState, dt: number): void {
  for (const c of state.coins) {
    if (c.collected && c.collectAnim < 1) {
      c.collectAnim = Math.min(1, c.collectAnim + dt * 4.5);
    }
  }

  for (const pad of state.boostPads) {
    if (pad.flash > 0) pad.flash = Math.max(0, pad.flash - dt * 2.5);
  }

  for (const ramp of state.ramps) {
    if (ramp.flash > 0) ramp.flash = Math.max(0, ramp.flash - dt * 2.5);
  }

  for (const prop of state.props) {
    if (prop.gone) continue;
    if (prop.telegraph > 0) prop.telegraph = Math.max(0, prop.telegraph - dt);
    if (prop.scattered) {
      prop.scatterTime += dt;
      prop.s += prop.vs * dt;
      prop.u += prop.vu * dt;
      prop.h += prop.vh * dt;
      prop.vh -= GRAVITY * 0.8 * dt;
      if (prop.h < 0) {
        prop.h = 0;
        prop.vh = Math.abs(prop.vh) * 0.45;
      }
      prop.rotX += prop.spinVel * dt;
      prop.rotZ += prop.spinVel * 0.7 * dt;
      if (prop.scatterTime >= 1.2) {
        prop.gone = true;
      }
    }
  }

  for (const goo of state.goos) {
    if (goo.gone) continue;
    if (goo.telegraph > 0) goo.telegraph = Math.max(0, goo.telegraph - dt);
    if (goo.splash > 0) goo.splash = Math.max(0, goo.splash - dt * 2.6);
  }

  const clk = state.hazardClock;
  for (const h of state.hazards) {
    if (h.gone) continue;
    if (h.telegraph > 0) h.telegraph = Math.max(0, h.telegraph - dt);
    if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt * 3.0);

    if (h.kind === 'spin_gate') {
      h.angle = h.phase + clk * h.speed;
    } else if (h.kind === 'slide_bumper') {
      h.u = h.baseU + Math.sin(h.phase + clk * h.speed) * h.amplitude;
    } else if (h.kind === 'rolling_ball') {
      h.u = h.baseU + Math.sin(h.phase + clk * h.speed) * h.amplitude;
      h.angle = clk * h.speed * 2.2;
      if (h.vs !== 0) {
        h.s += h.vs * dt * state.hazardTimeScale;
      }
    } else if (h.kind === 'smash_hammer') {
      const twoPi = Math.PI * 2;
      const rawPhase = (h.phase + clk * h.speed) % twoPi;
      const t = (rawPhase < 0 ? rawPhase + twoPi : rawPhase) / twoPi;
      h.angle = t * twoPi;
      if (t < 0.52) {
        h.slamState = 0;
      } else if (t < 0.78) {
        h.slamState = 0.55 + ((t - 0.52) / 0.26) * 0.27;
      } else if (t < 0.94) {
        h.slamState = 1.0;
      } else {
        h.slamState = ((1 - t) / 0.06) * 0.7;
      }
    }

    if (h.dropped) {
      h.life += dt;
      if (h.life > 12 || h.s < state.player.s - 30) {
        h.gone = true;
      }
    }
  }
}

/* ---------------------------------- Collisions ---------------------------------- */

function addTurboCharge(state: TurboRaceState, amount: number, events: TurboRaceEvent[]): void {
  if (state.player.turboTimer > 0) return;
  const prevReady = state.turboReady;
  state.turboCharge = Math.min(100, state.turboCharge + amount);
  if (state.turboCharge >= 100 && !prevReady) {
    state.turboReady = true;
    events.push({ type: 'turbo_ready' });
  }
}

function checkPlayerCoins(state: TurboRaceState, events: TurboRaceEvent[]): void {
  const p = state.player;
  for (const c of state.coins) {
    if (c.collected) continue;
    if (
      Math.abs(p.s - c.s) < 2.4 &&
      Math.abs(p.u - c.u) < 2.2 &&
      Math.abs(p.h + 0.6 - c.h) < 2.4
    ) {
      c.collected = true;
      state.coinsCollected += 1;
      events.push({
        type: 'coin',
        coinId: c.id,
        total: state.coinsCollected,
        s: c.s,
        u: c.u,
        h: c.h,
      });
      addTurboCharge(state, 8, events);
    }
  }
}

function checkBoostPads(state: TurboRaceState, racer: TurboRacer, events: TurboRaceEvent[]): void {
  if (racer.h > 1.0) return;
  let onAnyPad: string | null = null;
  for (const pad of state.boostPads) {
    if (
      racer.s >= pad.s &&
      racer.s <= pad.s + pad.length &&
      Math.abs(racer.u - pad.u) <= pad.width * 0.5 + 0.6
    ) {
      onAnyPad = pad.id;
      if (racer.lastBoostPadId !== pad.id) {
        racer.boostTimer = Math.max(racer.boostTimer, BOOST_PAD_DURATION);
        pad.flash = 1;
        events.push({
          type: 'boost',
          racerId: racer.id,
          padId: pad.id,
          s: racer.s,
          u: racer.u,
        });
      }
      break;
    }
  }
  racer.lastBoostPadId = onAnyPad;
}

function checkProps(state: TurboRaceState, racer: TurboRacer, events: TurboRaceEvent[]): void {
  if (racer.h > 1.6) return;
  const radiusScale = racer.scale;
  for (const prop of state.props) {
    if (prop.gone || prop.scattered || prop.telegraph > 0) continue;
    if (
      Math.abs(racer.s - prop.s) < 2.1 * radiusScale &&
      Math.abs(racer.u - prop.u) < 1.7 * radiusScale
    ) {
      prop.scattered = true;
      prop.scatterTime = 0;
      const side = prop.u >= racer.u ? 1 : -1;
      prop.vs = racer.speed * 0.75 + 14;
      prop.vu = side * (7 + nextRand(state) * 6);
      prop.vh = 9 + nextRand(state) * 4;
      prop.spinVel = side * 12;
      if (racer.turboTimer <= 0) {
        racer.speed *= state.toddlerAssist ? 0.96 : 0.9;
      }
      events.push({
        type: 'prop_hit',
        racerId: racer.id,
        propId: prop.id,
        kind: prop.kind,
        s: prop.s,
        u: prop.u,
      });
    }
  }
}

function checkGoos(state: TurboRaceState, racer: TurboRacer, events: TurboRaceEvent[]): void {
  if (racer.h > 0.7) {
    racer.inGooId = null;
    return;
  }
  let found: TurboGooRuntime | null = null;
  for (const goo of state.goos) {
    if (goo.gone || goo.telegraph > 0) continue;
    if (
      racer.s >= goo.s &&
      racer.s <= goo.s + goo.length &&
      Math.abs(racer.u - goo.u) <= goo.width * 0.5 + 0.5
    ) {
      found = goo;
      break;
    }
  }
  if (found) {
    if (racer.inGooId !== found.id) {
      found.splash = 1;
      events.push({
        type: 'goo',
        racerId: racer.id,
        gooId: found.id,
        variant: found.variant,
        s: racer.s,
        u: racer.u,
      });
    }
    racer.inGooId = found.id;
    racer.gooStickTimer = 0.4;
  } else {
    racer.inGooId = null;
  }
}

function checkHazards(state: TurboRaceState, racer: TurboRacer, events: TurboRaceEvent[]): void {
  const rad = CAR_RADIUS * racer.scale * 0.85;
  for (const h of state.hazards) {
    if (h.gone || h.telegraph > 0) continue;

    let hit = false;
    const isHeavy = h.kind === 'roadblock' || h.kind === 'smash_hammer';

    if (h.kind === 'roadblock') {
      hit =
        racer.h < 2.1 &&
        Math.abs(racer.s - h.s) < 1.55 + rad * 0.65 &&
        Math.abs(racer.u - h.u) < h.size + rad;
    } else if (h.kind === 'smash_hammer') {
      hit =
        h.slamState >= 0.82 &&
        racer.h < 2.2 &&
        Math.abs(racer.s - h.s) < h.size + rad * 0.7 &&
        Math.abs(racer.u - h.u) < h.size + rad;
    } else if (h.kind === 'spin_gate') {
      if (racer.h < 1.8 && Math.abs(racer.s - h.s) < h.size + rad) {
        const ds = racer.s - h.s;
        const du = racer.u - h.u;
        const dirU = Math.cos(h.angle);
        const dirS = Math.sin(h.angle);
        const along = clamp(du * dirU + ds * dirS, -h.size, h.size);
        const closestU = dirU * along;
        const closestS = dirS * along;
        const dist = Math.hypot(du - closestU, ds - closestS);
        hit = dist < rad + 0.45;
      }
    } else if (h.kind === 'slide_bumper') {
      hit =
        racer.h < 1.9 &&
        Math.abs(racer.s - h.s) < 1.8 &&
        Math.abs(racer.u - h.u) < h.size + rad;
    } else if (h.kind === 'rolling_ball') {
      hit =
        racer.h < h.size * 1.6 &&
        Math.abs(racer.s - h.s) < h.size + rad &&
        Math.abs(racer.u - h.u) < h.size + rad;
    }

    if (!hit) continue;

    if (racer.invulnTimer > 0) continue;

    if (isHeavy) {
      // Strategic Turbo Shield Break: saves from Cloud Rescue, extinguishes Turbo!
      if (racer.turboTimer > 0) {
        racer.turboTimer = 0;
        racer.invulnTimer = 1.1;
        racer.speed *= 0.78;
        racer.bounceVel = (racer.u >= h.u ? 1 : -1) * 9.0;
        racer.squash = 0.78;
        h.hitFlash = 1;
        events.push({
          type: 'shield_break',
          racerId: racer.id,
          hazardId: h.id,
          s: racer.s,
          u: racer.u,
        });
        events.push({ type: 'turbo_end', racerId: racer.id });
        break;
      }

      h.hitFlash = 1;
      events.push({
        type: 'hazard_hit',
        racerId: racer.id,
        hazardId: h.id,
        kind: h.kind,
        s: racer.s,
        u: racer.u,
      });
      startCloudRescue(state, racer, h.kind === 'roadblock' ? 'roadblock' : 'hammer', events);
      break;
    }

    // Medium hazard: Turbo smashes right through cleanly!
    if (racer.turboTimer > 0) {
      h.hitFlash = 1;
      if (h.dropped) h.gone = true;
      continue;
    }

    racer.spinTimer = state.toddlerAssist ? TODDLER_SPIN_DURATION : SPIN_DURATION;
    racer.invulnTimer = INVULN_DURATION;
    racer.speed *= state.toddlerAssist ? 0.6 : 0.3;
    racer.bounceVel = (racer.u >= h.u ? 1 : -1) * 8.5;
    racer.squash = 0.74;
    h.hitFlash = 1;
    if (h.dropped) h.gone = true;

    if (racer.isPlayer && !state.toddlerAssist) {
      const lost = Math.min(3, state.coinsCollected);
      if (lost > 0) {
        state.coinsCollected -= lost;
        events.push({ type: 'coin_drop', racerId: racer.id, lost, s: racer.s, u: racer.u });
      }
      state.turboCharge = Math.max(0, state.turboCharge - 25);
      if (state.turboCharge < 100) state.turboReady = false;
    }

    events.push({
      type: 'hazard_hit',
      racerId: racer.id,
      hazardId: h.id,
      kind: h.kind,
      s: racer.s,
      u: racer.u,
    });
    break;
  }
}

function resolveCarBumps(
  state: TurboRaceState,
  racers: readonly TurboRacer[],
  events: TurboRaceEvent[]
): void {
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      if (a.rescueTimer > 0 || b.rescueTimer > 0) continue;
      const avgScale = 0.5 * (a.scale + b.scale);
      if (
        Math.abs(a.s - b.s) < 2.5 * avgScale &&
        Math.abs(a.u - b.u) < 1.85 * avgScale &&
        Math.abs(a.h - b.h) < 1.6
      ) {
        const pushDir = a.u >= b.u ? 1 : -1;
        const overlap = 1.85 * avgScale - Math.abs(a.u - b.u);
        a.u += pushDir * overlap * 0.4;
        b.u -= pushDir * overlap * 0.4;
        a.bounceVel += pushDir * 4.4;
        b.bounceVel -= pushDir * 4.4;

        const key = `${a.id}:${b.id}`;
        if (!state.bumpCooldowns[key]) {
          state.bumpCooldowns[key] = 0.45;
          events.push({
            type: 'bump',
            racerId: a.id,
            otherId: b.id,
            s: 0.5 * (a.s + b.s),
            u: 0.5 * (a.u + b.u),
          });
        }
      }
    }
  }
}

/* ---------------------------------- Standings & Finish ---------------------------------- */

function checkFinishes(state: TurboRaceState, events: TurboRaceEvent[]): void {
  const finishedCount = () =>
    (state.player.finished ? 1 : 0) + state.rivals.filter((r) => r.finished).length;

  for (const r of state.rivals) {
    if (!r.finished && r.s >= state.finishS) {
      const place = finishedCount() + 1;
      r.finished = true;
      r.finishTime = state.raceTime;
      r.finishPlace = place;
      events.push({ type: 'rival_finish', racerId: r.id, place });
    }
  }

  if (!state.player.finished && state.player.s >= state.finishS) {
    const place = finishedCount() + 1;
    const isBoss = state.level.isBoss;
    const requiredPlace = state.toddlerAssist ? 4 : isBoss ? 1 : 3;
    const passed = place <= requiredPlace;

    let stars: number;
    if (state.toddlerAssist) {
      stars = place === 1 ? 3 : place === 2 ? 2 : 1;
    } else if (isBoss) {
      stars = place === 1 ? 3 : 0;
    } else {
      stars = place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0;
    }

    const podiumBonus = passed
      ? PODIUM_BONUS_COINS[Math.min(place - 1, PODIUM_BONUS_COINS.length - 1)]
      : 0;
    const coins = state.coinsCollected + podiumBonus;

    state.player.finished = true;
    state.player.finishTime = state.raceTime;
    state.player.finishPlace = place;
    state.phase = 'finished';
    state.slowMoTimer = FINISH_SLOW_MO_SEC;
    state.timeScale = FINISH_SLOW_MO_SCALE;
    state.result = {
      place,
      stars,
      coins,
      timeSec: state.raceTime,
      isBossStage: isBoss,
      passed,
      requiredPlace,
    };
    events.push({
      type: 'finish',
      place,
      stars,
      coins,
      timeSec: state.raceTime,
      passed,
      requiredPlace,
    });
  }
}

function updateStandings(state: TurboRaceState): void {
  const all = [state.player, ...state.rivals];
  all.sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishPlace ?? 99) - (b.finishPlace ?? 99);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.s - a.s;
  });
  state.standings = all.map((r) => r.id);
  all.forEach((r, idx) => {
    r.place = idx + 1;
  });
}
