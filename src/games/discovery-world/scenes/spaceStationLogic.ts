export type SpaceModuleId = 'core' | 'manned' | 'cargo';

export type CoreActivity = 'floating' | 'sleep' | 'treadmill';

export type CargoCrateColor = 'blue' | 'orange' | 'mint';

export type SpaceFoodKind = 'berry' | 'sandwich' | 'apple-cube' | 'cheese' | 'juice-drop';

export interface CabinBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export const CABIN_BOUNDS: CabinBounds = {
  minX: -2.9,
  maxX: 2.9,
  minY: -1.35,
  maxY: 1.45,
};

export const SPACE_MODULES_ORDER: readonly SpaceModuleId[] = ['core', 'manned', 'cargo'];

export const SPACE_STATION_STAR_IDS = [
  'space-core-routine',
  'space-manned-work',
  'space-cargo-mission',
  'exp-water-bubbles',
  'exp-floating-food',
  'exp-cupola-earth',
] as const;

export const SLEEP_BAG_POS = { x: -2.15, y: 0.05 } as const;
export const TREADMILL_POS = { x: 2.05, y: -0.78 } as const;
export const WATER_POUCH_POS = { x: 0.0, y: 1.05 } as const;
export const FOOD_POUCH_POS = { x: -1.95, y: 0.65 } as const;
export const RADAR_CONSOLE_POS = { x: 1.95, y: -0.72 } as const;
export const CUPOLA_POS = { x: 0.0, y: 0.35 } as const;
export const AIRLOCK_POS = { x: 2.1, y: 0.45 } as const;

export interface AstronautState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tilt: number;
  facing: -1 | 1;
  targetX: number | null;
  targetY: number | null;
  thrusterTime: number;
  activity: CoreActivity;
  activityCooldown: number;
  chewTimer: number;
}

export interface WaterBubble {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  wobble: number;
  absorbedCount: number;
}

export interface FloatingFoodBite {
  id: number;
  kind: SpaceFoodKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  caught: boolean;
  spin: number;
}

export interface CargoCrate {
  id: CargoCrateColor;
  x: number;
  y: number;
  vx: number;
  vy: number;
  docked: boolean;
  autoDocking: boolean;
  dragging: boolean;
  slotX: number;
  slotY: number;
}

export interface SpaceStationState {
  activeModule: SpaceModuleId;
  astronaut: AstronautState;

  // Module 1: Core Cabin
  coreDidSleep: boolean;
  coreDidExercise: boolean;
  waterBubbles: WaterBubble[];
  waterMergeCount: number;
  waterSlurpCount: number;
  nextEntityId: number;

  // Module 2: Manned Spacecraft
  foodBites: FloatingFoodBite[];
  foodCaughtCount: number;
  mannedDidEat: boolean;
  mannedDidRadar: boolean;
  radarPingTimer: number;
  radarPingCount: number;
  cupolaViewed: boolean;
  cupolaZoomed: boolean;
  cupolaAuroraTimer: number;

  // Module 3: Cargo Spacecraft
  cargoCrates: CargoCrate[];
  cargoUnloaded: boolean;
  satelliteLaunched: boolean;
  satelliteLaunchProgress: number;

  // Earned star IDs (mirrored cleanly for pure logic tracking)
  earnedStarIds: string[];
}

export interface WaterBubbleMergeEvent {
  survivorId: number;
  absorbedId: number;
  x: number;
  y: number;
  radius: number;
}

export interface WaterBubbleStepResult {
  bubbles: WaterBubble[];
  mergeCountDelta: number;
  mergedEvents: WaterBubbleMergeEvent[];
}

export interface SpaceStepEvents {
  newlyEarnedStars: string[];
  mergedBubbles: WaterBubbleMergeEvent[];
  caughtFoodBiteIds: number[];
  dockedCrateIds: CargoCrateColor[];
  enteredActivity: CoreActivity | null;
}

const ZERO_G_DAMPING_60HZ = 0.96;
const MAX_FLOAT_SPEED = 4.2;
const WATER_DROPLET_RADIUS = 0.165;
const GIANT_SPHERE_MIN_ABSORBED = 4;
const GIANT_SPHERE_MIN_RADIUS = 0.26;
const FOOD_CATCH_TARGET_COUNT = 3;

const FOOD_KINDS: readonly SpaceFoodKind[] = [
  'berry',
  'sandwich',
  'apple-cube',
  'cheese',
  'juice-drop',
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function awardStarLocal(state: SpaceStationState, starId: string, out: string[]): void {
  if (!state.earnedStarIds.includes(starId)) {
    state.earnedStarIds.push(starId);
    out.push(starId);
  }
}

function createInitialCargoCrates(): CargoCrate[] {
  return [
    {
      id: 'blue',
      x: -0.35,
      y: 0.78,
      vx: 0.14,
      vy: -0.08,
      docked: false,
      autoDocking: false,
      dragging: false,
      slotX: -1.45,
      slotY: -0.98,
    },
    {
      id: 'orange',
      x: 1.15,
      y: 0.72,
      vx: -0.11,
      vy: 0.09,
      docked: false,
      autoDocking: false,
      dragging: false,
      slotX: 0.0,
      slotY: -0.98,
    },
    {
      id: 'mint',
      x: -1.65,
      y: 0.65,
      vx: 0.12,
      vy: 0.1,
      docked: false,
      autoDocking: false,
      dragging: false,
      slotX: 1.45,
      slotY: -0.98,
    },
  ];
}

export function createSpaceStationState(): SpaceStationState {
  return {
    activeModule: 'core',
    astronaut: {
      x: 0,
      y: 0.1,
      vx: 0,
      vy: 0,
      tilt: 0,
      facing: 1,
      targetX: null,
      targetY: null,
      thrusterTime: 0,
      activity: 'floating',
      activityCooldown: 0,
      chewTimer: 0,
    },
    coreDidSleep: false,
    coreDidExercise: false,
    waterBubbles: [],
    waterMergeCount: 0,
    waterSlurpCount: 0,
    nextEntityId: 1,

    foodBites: [],
    foodCaughtCount: 0,
    mannedDidEat: false,
    mannedDidRadar: false,
    radarPingTimer: 0,
    radarPingCount: 0,
    cupolaViewed: false,
    cupolaZoomed: false,
    cupolaAuroraTimer: 0,

    cargoCrates: createInitialCargoCrates(),
    cargoUnloaded: false,
    satelliteLaunched: false,
    satelliteLaunchProgress: 0,

    earnedStarIds: [],
  };
}

/* -------------------------------------------------------------------------
 * Module Navigation
 * ---------------------------------------------------------------------- */

export function switchModule(state: SpaceStationState, targetModule: SpaceModuleId): boolean {
  if (state.activeModule === targetModule) return false;
  state.activeModule = targetModule;
  state.cupolaZoomed = false;
  state.astronaut.activity = 'floating';
  state.astronaut.activityCooldown = 0.5;
  state.astronaut.targetX = null;
  state.astronaut.targetY = null;
  state.astronaut.vx = 0;
  state.astronaut.vy = 0;
  state.astronaut.tilt = 0;
  state.astronaut.x = 0;
  state.astronaut.y = 0.1;
  for (const crate of state.cargoCrates) {
    crate.dragging = false;
  }
  return true;
}

export function stepAdjacentModule(
  state: SpaceStationState,
  direction: 'prev' | 'next'
): SpaceModuleId {
  const idx = SPACE_MODULES_ORDER.indexOf(state.activeModule);
  const delta = direction === 'next' ? 1 : -1;
  const nextIdx = (idx + delta + SPACE_MODULES_ORDER.length) % SPACE_MODULES_ORDER.length;
  const target = SPACE_MODULES_ORDER[nextIdx];
  switchModule(state, target);
  // Enter from the opposite hatch side smoothly
  state.astronaut.x = direction === 'next' ? -1.85 : 1.85;
  state.astronaut.vx = direction === 'next' ? 0.8 : -0.8;
  state.astronaut.facing = direction === 'next' ? 1 : -1;
  return target;
}

/* -------------------------------------------------------------------------
 * Zero-G Astronaut Float Physics
 * ---------------------------------------------------------------------- */

export function setAstronautFloatTarget(
  state: SpaceStationState,
  x: number,
  y: number,
  bounds: CabinBounds = CABIN_BOUNDS
): void {
  const cx = clamp(x, bounds.minX, bounds.maxX);
  const cy = clamp(y, bounds.minY, bounds.maxY);

  if (state.astronaut.activity !== 'floating') {
    state.astronaut.activity = 'floating';
    state.astronaut.activityCooldown = 1.1;
  }

  state.astronaut.targetX = cx;
  state.astronaut.targetY = cy;
  state.astronaut.thrusterTime = Math.max(state.astronaut.thrusterTime, 0.2);

  if (Math.abs(cx - state.astronaut.x) > 0.08) {
    state.astronaut.facing = cx >= state.astronaut.x ? 1 : -1;
  }
}

export function applyAstronautImpulse(state: SpaceStationState, ix: number, iy: number): void {
  if (state.astronaut.activity !== 'floating') {
    state.astronaut.activity = 'floating';
    state.astronaut.activityCooldown = 1.1;
  }
  state.astronaut.targetX = null;
  state.astronaut.targetY = null;
  state.astronaut.vx = clamp(state.astronaut.vx + ix, -MAX_FLOAT_SPEED, MAX_FLOAT_SPEED);
  state.astronaut.vy = clamp(state.astronaut.vy + iy, -MAX_FLOAT_SPEED, MAX_FLOAT_SPEED);
  state.astronaut.thrusterTime = Math.max(state.astronaut.thrusterTime, 0.22);
  if (Math.abs(ix) > 0.05) {
    state.astronaut.facing = ix >= 0 ? 1 : -1;
  }
}

export function stepAstronautFloat(
  state: SpaceStationState,
  dt: number,
  bounds: CabinBounds = CABIN_BOUNDS
): void {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const astro = state.astronaut;

  if (astro.thrusterTime > 0) {
    astro.thrusterTime = Math.max(0, astro.thrusterTime - safeDt);
  }
  if (astro.activityCooldown > 0) {
    astro.activityCooldown = Math.max(0, astro.activityCooldown - safeDt);
  }
  if (astro.chewTimer > 0) {
    astro.chewTimer = Math.max(0, astro.chewTimer - safeDt);
  }

  if (astro.activity === 'sleep') {
    const k = 1 - Math.exp(-8 * safeDt);
    astro.x += (SLEEP_BAG_POS.x - astro.x) * k;
    astro.y += (SLEEP_BAG_POS.y - astro.y) * k;
    astro.vx = 0;
    astro.vy = 0;
    astro.tilt += (0 - astro.tilt) * k;
    astro.facing = 1;
    return;
  }

  if (astro.activity === 'treadmill') {
    const k = 1 - Math.exp(-8 * safeDt);
    astro.x += (TREADMILL_POS.x - astro.x) * k;
    astro.y += (TREADMILL_POS.y - astro.y) * k;
    astro.vx = 0;
    astro.vy = 0;
    astro.tilt += (0.08 - astro.tilt) * k;
    astro.facing = -1;
    return;
  }

  // Smooth float-to-target thruster impulse with gentle arrival braking
  if (astro.targetX !== null && astro.targetY !== null) {
    const dx = astro.targetX - astro.x;
    const dy = astro.targetY - astro.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.1) {
      astro.targetX = null;
      astro.targetY = null;
    } else {
      const desiredSpeed = Math.min(MAX_FLOAT_SPEED, dist * 3.8);
      const desiredVx = (dx / dist) * desiredSpeed;
      const desiredVy = (dy / dist) * desiredSpeed;
      const steerK = 1 - Math.exp(-7.5 * safeDt);
      astro.vx += (desiredVx - astro.vx) * steerK;
      astro.vy += (desiredVy - astro.vy) * steerK;
      astro.thrusterTime = Math.max(astro.thrusterTime, 0.12);
    }
  }

  // Gentle zero-G damping (0.96 per 60Hz tick)
  const damp = Math.pow(ZERO_G_DAMPING_60HZ, safeDt * 60);
  astro.vx *= damp;
  astro.vy *= damp;

  const speed = Math.hypot(astro.vx, astro.vy);
  if (speed > MAX_FLOAT_SPEED) {
    const scale = MAX_FLOAT_SPEED / speed;
    astro.vx *= scale;
    astro.vy *= scale;
  }

  astro.x += astro.vx * safeDt;
  astro.y += astro.vy * safeDt;

  // Soft elastic wall bounce inside cabin bounds
  if (astro.x < bounds.minX) {
    astro.x = bounds.minX;
    astro.vx = Math.abs(astro.vx) * 0.65;
  } else if (astro.x > bounds.maxX) {
    astro.x = bounds.maxX;
    astro.vx = -Math.abs(astro.vx) * 0.65;
  }

  if (astro.y < bounds.minY) {
    astro.y = bounds.minY;
    astro.vy = Math.abs(astro.vy) * 0.65;
  } else if (astro.y > bounds.maxY) {
    astro.y = bounds.maxY;
    astro.vy = -Math.abs(astro.vy) * 0.65;
  }

  // Playful slow zero-G tilt
  const targetTilt = clamp(-astro.vx * 0.14, -0.35, 0.35);
  const tiltK = 1 - Math.exp(-5.5 * safeDt);
  astro.tilt += (targetTilt - astro.tilt) * tiltK;
}

/* -------------------------------------------------------------------------
 * Module 1: Core Cabin (Sleep Bag, Treadmill, Water Bubbles)
 * ---------------------------------------------------------------------- */

function checkCoreRoutineStar(state: SpaceStationState, newlyEarned: string[]): void {
  if (state.coreDidSleep && state.coreDidExercise) {
    awardStarLocal(state, 'space-core-routine', newlyEarned);
  }
}

export function activateSleepBag(state: SpaceStationState): string[] {
  const newlyEarned: string[] = [];
  if (state.activeModule !== 'core') {
    switchModule(state, 'core');
  }
  state.astronaut.activity = 'sleep';
  state.astronaut.targetX = null;
  state.astronaut.targetY = null;
  state.astronaut.vx = 0;
  state.astronaut.vy = 0;
  state.astronaut.x = SLEEP_BAG_POS.x;
  state.astronaut.y = SLEEP_BAG_POS.y;
  state.coreDidSleep = true;
  checkCoreRoutineStar(state, newlyEarned);
  return newlyEarned;
}

export function activateTreadmill(state: SpaceStationState): string[] {
  const newlyEarned: string[] = [];
  if (state.activeModule !== 'core') {
    switchModule(state, 'core');
  }
  state.astronaut.activity = 'treadmill';
  state.astronaut.targetX = null;
  state.astronaut.targetY = null;
  state.astronaut.vx = 0;
  state.astronaut.vy = 0;
  state.astronaut.x = TREADMILL_POS.x;
  state.astronaut.y = TREADMILL_POS.y;
  state.coreDidExercise = true;
  checkCoreRoutineStar(state, newlyEarned);
  return newlyEarned;
}

export function dispenseWaterBubbles(state: SpaceStationState, count = 7): WaterBubble[] {
  const safeCount = clamp(Math.round(count), 6, 8);
  const spawned: WaterBubble[] = [];

  for (let i = 0; i < safeCount; i++) {
    const angle = (i / safeCount) * Math.PI * 2 + 0.35;
    const dist = 0.55 + (i % 2) * 0.28;
    const bx = clamp(
      WATER_POUCH_POS.x + Math.cos(angle) * dist * 1.35,
      CABIN_BOUNDS.minX + 0.45,
      CABIN_BOUNDS.maxX - 0.45
    );
    const by = clamp(
      0.22 + Math.sin(angle) * dist * 0.85,
      CABIN_BOUNDS.minY + 0.45,
      CABIN_BOUNDS.maxY - 0.35
    );
    const driftSpeed = 0.22 + (i % 3) * 0.08;
    const driftAngle = angle + 1.15;

    spawned.push({
      id: state.nextEntityId++,
      x: bx,
      y: by,
      z: ((i % 3) - 1) * 0.06,
      vx: Math.cos(driftAngle) * driftSpeed,
      vy: Math.sin(driftAngle) * driftSpeed,
      radius: WATER_DROPLET_RADIUS + (i % 2) * 0.015,
      wobble: 0.65,
      absorbedCount: 1,
    });
  }

  state.waterBubbles = spawned;
  state.waterMergeCount = 0;
  return spawned;
}

export function nudgeBubble(
  target: SpaceStationState | WaterBubble[],
  id: number,
  vx: number,
  vy: number
): boolean {
  const list = Array.isArray(target) ? target : target.waterBubbles;
  const bubble = list.find((b) => b.id === id);
  if (!bubble) return false;
  bubble.vx = clamp(bubble.vx + vx, -3.6, 3.6);
  bubble.vy = clamp(bubble.vy + vy, -3.6, 3.6);
  bubble.wobble = Math.max(bubble.wobble, 0.35);
  return true;
}

export function attractBubblesTogether(
  target: SpaceStationState | WaterBubble[],
  strength = 2.8
): void {
  const list = Array.isArray(target) ? target : target.waterBubbles;
  if (list.length < 2) return;

  // Volume-weighted center of mass so smaller droplets spiral into the growing giant sphere
  let totalVol = 0;
  let cx = 0;
  let cy = 0;
  for (const b of list) {
    const vol = b.radius ** 3;
    totalVol += vol;
    cx += b.x * vol;
    cy += b.y * vol;
  }
  if (totalVol <= 0) return;
  cx /= totalVol;
  cy /= totalVol;

  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const dx = cx - b.x;
    const dy = cy - b.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      // Gentle tangential swirl + inward pull for juicy visual collision
      const nx = dx / dist;
      const ny = dy / dist;
      const swirl = (i % 2 === 0 ? 1 : -1) * 0.28;
      b.vx = clamp((nx - ny * swirl) * strength, -3.2, 3.2);
      b.vy = clamp((ny + nx * swirl) * strength, -3.2, 3.2);
      b.wobble = Math.max(b.wobble, 0.45);
    }
  }
}

export function stepWaterBubbles(
  bubbles: WaterBubble[],
  dt: number,
  bounds: CabinBounds = CABIN_BOUNDS
): WaterBubbleStepResult {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const drag = Math.pow(0.992, safeDt * 60);
  const wobbleDecay = Math.exp(-5.5 * safeDt);

  for (const b of bubbles) {
    b.vx *= drag;
    b.vy *= drag;
    b.x += b.vx * safeDt;
    b.y += b.vy * safeDt;
    b.wobble *= wobbleDecay;
    b.z *= wobbleDecay;

    const minX = bounds.minX + b.radius;
    const maxX = bounds.maxX - b.radius;
    const minY = bounds.minY + b.radius;
    const maxY = bounds.maxY - b.radius;

    if (b.x < minX) {
      b.x = minX;
      b.vx = Math.abs(b.vx) * 0.85;
    } else if (b.x > maxX) {
      b.x = maxX;
      b.vx = -Math.abs(b.vx) * 0.85;
    }

    if (b.y < minY) {
      b.y = minY;
      b.vy = Math.abs(b.vy) * 0.85;
    } else if (b.y > maxY) {
      b.y = maxY;
      b.vy = -Math.abs(b.vy) * 0.85;
    }
  }

  // Merge overlapping spheres conserving volume: rNew = cbrt(r1^3 + r2^3)
  let mergeCountDelta = 0;
  const mergedEvents: WaterBubbleMergeEvent[] = [];

  let mergedAny = true;
  while (mergedAny) {
    mergedAny = false;
    outer: for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const b1 = bubbles[i];
        const b2 = bubbles[j];
        const dist = Math.hypot(b2.x - b1.x, b2.y - b1.y);
        if (dist < b1.radius + b2.radius) {
          const v1 = b1.radius ** 3;
          const v2 = b2.radius ** 3;
          const vTotal = v1 + v2;
          const rNew = Math.cbrt(vTotal);

          b1.x = clamp(
            (b1.x * v1 + b2.x * v2) / vTotal,
            bounds.minX + rNew,
            bounds.maxX - rNew
          );
          b1.y = clamp(
            (b1.y * v1 + b2.y * v2) / vTotal,
            bounds.minY + rNew,
            bounds.maxY - rNew
          );
          b1.vx = (b1.vx * v1 + b2.vx * v2) / vTotal;
          b1.vy = (b1.vy * v1 + b2.vy * v2) / vTotal;
          b1.radius = rNew;
          b1.wobble = 1.0;
          b1.absorbedCount += b2.absorbedCount;

          bubbles.splice(j, 1);
          mergeCountDelta += 1;
          mergedEvents.push({
            survivorId: b1.id,
            absorbedId: b2.id,
            x: b1.x,
            y: b1.y,
            radius: b1.radius,
          });
          mergedAny = true;
          break outer;
        }
      }
    }
  }

  return {
    bubbles,
    mergeCountDelta,
    mergedEvents,
  };
}

export function hasGiantWaterBubble(state: SpaceStationState): boolean {
  return state.waterBubbles.some(
    (b) => b.absorbedCount >= GIANT_SPHERE_MIN_ABSORBED || b.radius >= GIANT_SPHERE_MIN_RADIUS
  );
}

function checkWaterBubbleStar(state: SpaceStationState, out: string[]): void {
  if (state.waterMergeCount >= 4 || hasGiantWaterBubble(state)) {
    awardStarLocal(state, 'exp-water-bubbles', out);
  }
}

export function slurpGiantBubble(state: SpaceStationState): {
  slurped: boolean;
  newlyEarnedStars: string[];
} {
  const newlyEarnedStars: string[] = [];
  const giantIndex = state.waterBubbles.findIndex(
    (b) => b.absorbedCount >= GIANT_SPHERE_MIN_ABSORBED || b.radius >= GIANT_SPHERE_MIN_RADIUS
  );
  if (giantIndex === -1) {
    return { slurped: false, newlyEarnedStars };
  }

  const giant = state.waterBubbles[giantIndex];
  setAstronautFloatTarget(state, giant.x, giant.y);
  state.astronaut.chewTimer = 1.0;
  state.waterBubbles.splice(giantIndex, 1);
  state.waterSlurpCount += 1;
  awardStarLocal(state, 'exp-water-bubbles', newlyEarnedStars);
  return { slurped: true, newlyEarnedStars };
}

/* -------------------------------------------------------------------------
 * Module 2: Manned Spacecraft (Space Food, Radar, Cupola Earth)
 * ---------------------------------------------------------------------- */

function checkMannedWorkStar(state: SpaceStationState, out: string[]): void {
  if (state.mannedDidEat && state.mannedDidRadar) {
    awardStarLocal(state, 'space-manned-work', out);
  }
}

export function dispenseSpaceFood(state: SpaceStationState): FloatingFoodBite[] {
  const spawned: FloatingFoodBite[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = -0.8 + i * 0.42;
    const fx = clamp(
      FOOD_POUCH_POS.x + 0.75 + i * 0.62,
      CABIN_BOUNDS.minX + 0.4,
      CABIN_BOUNDS.maxX - 0.4
    );
    const fy = clamp(
      -0.35 + ((i * 37) % 5) * 0.34,
      CABIN_BOUNDS.minY + 0.35,
      CABIN_BOUNDS.maxY - 0.25
    );
    spawned.push({
      id: state.nextEntityId++,
      kind: FOOD_KINDS[i % FOOD_KINDS.length],
      x: fx,
      y: fy,
      vx: Math.cos(angle) * 0.35,
      vy: Math.sin(angle + 0.7) * 0.28,
      caught: false,
      spin: i * 0.8,
    });
  }
  state.foodBites = spawned;
  return spawned;
}

export function catchFoodBite(
  state: SpaceStationState,
  biteId: number
): { caught: boolean; newlyEarnedStars: string[] } {
  const newlyEarnedStars: string[] = [];
  const bite = state.foodBites.find((f) => f.id === biteId && !f.caught);
  if (!bite) return { caught: false, newlyEarnedStars };

  bite.caught = true;
  state.foodCaughtCount += 1;
  state.astronaut.chewTimer = 0.85;

  if (state.foodCaughtCount >= FOOD_CATCH_TARGET_COUNT) {
    state.mannedDidEat = true;
    awardStarLocal(state, 'exp-floating-food', newlyEarnedStars);
    checkMannedWorkStar(state, newlyEarnedStars);
  }

  return { caught: true, newlyEarnedStars };
}

export function activateRadarConsole(state: SpaceStationState): string[] {
  const newlyEarned: string[] = [];
  if (state.activeModule !== 'manned') {
    switchModule(state, 'manned');
  }
  state.mannedDidRadar = true;
  state.radarPingTimer = 2.6;
  state.radarPingCount += 1;
  checkMannedWorkStar(state, newlyEarned);
  return newlyEarned;
}

export function activateCupolaView(state: SpaceStationState): { newlyEarnedStars: string[] } {
  const newlyEarnedStars: string[] = [];
  if (state.activeModule !== 'manned') {
    switchModule(state, 'manned');
  }
  state.cupolaZoomed = true;
  state.cupolaViewed = true;
  state.cupolaAuroraTimer = 3.5;
  awardStarLocal(state, 'exp-cupola-earth', newlyEarnedStars);
  return { newlyEarnedStars };
}

export function exitCupolaView(state: SpaceStationState): void {
  state.cupolaZoomed = false;
}

/* -------------------------------------------------------------------------
 * Module 3: Cargo Spacecraft (Magnetic Cargo Crates & Mini-Satellite)
 * ---------------------------------------------------------------------- */

function checkCargoMissionStar(state: SpaceStationState, out: string[]): void {
  if (state.cargoUnloaded && state.satelliteLaunched) {
    awardStarLocal(state, 'space-cargo-mission', out);
  }
}

export function moveCargoCrate(
  state: SpaceStationState,
  crateId: CargoCrateColor,
  x: number,
  y: number,
  toddlerAssist = true
): { docked: boolean; newlyEarnedStars: string[] } {
  const newlyEarnedStars: string[] = [];
  const crate = state.cargoCrates.find((c) => c.id === crateId);
  if (!crate || crate.docked) return { docked: false, newlyEarnedStars };

  crate.x = clamp(x, CABIN_BOUNDS.minX + 0.35, CABIN_BOUNDS.maxX - 0.35);
  crate.y = clamp(y, CABIN_BOUNDS.minY + 0.25, CABIN_BOUNDS.maxY - 0.3);
  crate.vx = 0;
  crate.vy = 0;

  const snapRadius = toddlerAssist ? 0.85 : 0.55;
  const distToSlot = Math.hypot(crate.slotX - crate.x, crate.slotY - crate.y);
  if (distToSlot <= snapRadius) {
    crate.docked = true;
    crate.dragging = false;
    crate.autoDocking = false;
    crate.x = crate.slotX;
    crate.y = crate.slotY;

    if (state.cargoCrates.every((c) => c.docked)) {
      state.cargoUnloaded = true;
      checkCargoMissionStar(state, newlyEarnedStars);
    }
    return { docked: true, newlyEarnedStars };
  }

  return { docked: false, newlyEarnedStars };
}

export function guideCrateToSlot(
  state: SpaceStationState,
  crateId: CargoCrateColor
): { started: boolean } {
  const crate = state.cargoCrates.find((c) => c.id === crateId);
  if (!crate || crate.docked) return { started: false };
  crate.autoDocking = true;
  crate.dragging = false;
  return { started: true };
}

export function dockNextCargoCrate(state: SpaceStationState): {
  dockedId: CargoCrateColor | null;
  newlyEarnedStars: string[];
} {
  const next = state.cargoCrates.find((c) => !c.docked);
  if (!next) return { dockedId: null, newlyEarnedStars: [] };
  const res = moveCargoCrate(state, next.id, next.slotX, next.slotY, true);
  return {
    dockedId: res.docked ? next.id : null,
    newlyEarnedStars: res.newlyEarnedStars,
  };
}

export function resetCargoMission(state: SpaceStationState): void {
  state.cargoCrates = createInitialCargoCrates();
  state.cargoUnloaded = false;
  state.satelliteLaunched = false;
  state.satelliteLaunchProgress = 0;
}

export function launchMiniSatellite(state: SpaceStationState): {
  launched: boolean;
  newlyEarnedStars: string[];
} {
  const newlyEarnedStars: string[] = [];
  if (state.activeModule !== 'cargo') {
    switchModule(state, 'cargo');
  }
  if (!state.satelliteLaunched) {
    state.satelliteLaunched = true;
    state.satelliteLaunchProgress = 0;
    checkCargoMissionStar(state, newlyEarnedStars);
    return { launched: true, newlyEarnedStars };
  }
  // Allow fun replay of satellite orbit wave without losing progress
  state.satelliteLaunchProgress = 0;
  return { launched: true, newlyEarnedStars };
}

/* -------------------------------------------------------------------------
 * Unified Simulation Step
 * ---------------------------------------------------------------------- */

export function stepSpaceStation(state: SpaceStationState, dt: number): SpaceStepEvents {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const newlyEarnedStars: string[] = [];
  let mergedBubbles: WaterBubbleMergeEvent[] = [];
  const caughtFoodBiteIds: number[] = [];
  const dockedCrateIds: CargoCrateColor[] = [];
  let enteredActivity: CoreActivity | null = null;

  stepAstronautFloat(state, safeDt, CABIN_BOUNDS);

  if (state.activeModule === 'core') {
    // Check float proximity into Sleep Bag or Treadmill
    if (state.astronaut.activity === 'floating' && state.astronaut.activityCooldown <= 0) {
      const distSleep = Math.hypot(
        state.astronaut.x - SLEEP_BAG_POS.x,
        state.astronaut.y - SLEEP_BAG_POS.y
      );
      const distTreadmill = Math.hypot(
        state.astronaut.x - TREADMILL_POS.x,
        state.astronaut.y - TREADMILL_POS.y
      );
      if (distSleep < 0.62) {
        newlyEarnedStars.push(...activateSleepBag(state));
        enteredActivity = 'sleep';
      } else if (distTreadmill < 0.65) {
        newlyEarnedStars.push(...activateTreadmill(state));
        enteredActivity = 'treadmill';
      }
    }

    if (state.waterBubbles.length > 0) {
      const bubbleRes = stepWaterBubbles(state.waterBubbles, safeDt, CABIN_BOUNDS);
      state.waterMergeCount += bubbleRes.mergeCountDelta;
      mergedBubbles = bubbleRes.mergedEvents;
      checkWaterBubbleStar(state, newlyEarnedStars);
    }
  } else if (state.activeModule === 'manned') {
    if (state.radarPingTimer > 0) {
      state.radarPingTimer = Math.max(0, state.radarPingTimer - safeDt);
    }
    if (state.cupolaAuroraTimer > 0) {
      state.cupolaAuroraTimer = Math.max(0, state.cupolaAuroraTimer - safeDt);
    }

    for (const bite of state.foodBites) {
      if (bite.caught) continue;
      bite.x += bite.vx * safeDt;
      bite.y += bite.vy * safeDt;
      bite.spin += safeDt * 1.8;

      if (bite.x < CABIN_BOUNDS.minX + 0.3) {
        bite.x = CABIN_BOUNDS.minX + 0.3;
        bite.vx = Math.abs(bite.vx);
      } else if (bite.x > CABIN_BOUNDS.maxX - 0.3) {
        bite.x = CABIN_BOUNDS.maxX - 0.3;
        bite.vx = -Math.abs(bite.vx);
      }
      if (bite.y < CABIN_BOUNDS.minY + 0.3) {
        bite.y = CABIN_BOUNDS.minY + 0.3;
        bite.vy = Math.abs(bite.vy);
      } else if (bite.y > CABIN_BOUNDS.maxY - 0.25) {
        bite.y = CABIN_BOUNDS.maxY - 0.25;
        bite.vy = -Math.abs(bite.vy);
      }

      // Astronaut catches floating snack bite on proximity
      const dist = Math.hypot(state.astronaut.x - bite.x, state.astronaut.y - bite.y);
      if (dist < 0.72) {
        const res = catchFoodBite(state, bite.id);
        if (res.caught) {
          caughtFoodBiteIds.push(bite.id);
          newlyEarnedStars.push(...res.newlyEarnedStars);
        }
      }
    }
  } else if (state.activeModule === 'cargo') {
    for (const crate of state.cargoCrates) {
      if (crate.docked || crate.dragging) continue;

      if (crate.autoDocking) {
        const dx = crate.slotX - crate.x;
        const dy = crate.slotY - crate.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.18) {
          const res = moveCargoCrate(state, crate.id, crate.slotX, crate.slotY, true);
          if (res.docked) {
            dockedCrateIds.push(crate.id);
            newlyEarnedStars.push(...res.newlyEarnedStars);
          }
        } else {
          const speed = 3.8;
          crate.x += (dx / dist) * speed * safeDt;
          crate.y += (dy / dist) * speed * safeDt;
        }
        continue;
      }

      // Astronaut can gently push floating crates in zero-G
      const astroDx = crate.x - state.astronaut.x;
      const astroDy = crate.y - state.astronaut.y;
      const astroDist = Math.hypot(astroDx, astroDy);
      if (astroDist > 0.01 && astroDist < 0.76) {
        crate.vx = clamp(crate.vx + (astroDx / astroDist) * 2.4 * safeDt, -2.2, 2.2);
        crate.vy = clamp(crate.vy + (astroDy / astroDist) * 2.4 * safeDt, -2.2, 2.2);
      }

      crate.vx *= Math.pow(0.985, safeDt * 60);
      crate.vy *= Math.pow(0.985, safeDt * 60);
      crate.x += crate.vx * safeDt;
      crate.y += crate.vy * safeDt;

      if (crate.x < CABIN_BOUNDS.minX + 0.35) {
        crate.x = CABIN_BOUNDS.minX + 0.35;
        crate.vx = Math.abs(crate.vx) * 0.8;
      } else if (crate.x > CABIN_BOUNDS.maxX - 0.35) {
        crate.x = CABIN_BOUNDS.maxX - 0.35;
        crate.vx = -Math.abs(crate.vx) * 0.8;
      }
      if (crate.y < CABIN_BOUNDS.minY + 0.35) {
        crate.y = CABIN_BOUNDS.minY + 0.35;
        crate.vy = Math.abs(crate.vy) * 0.8;
      } else if (crate.y > CABIN_BOUNDS.maxY - 0.3) {
        crate.y = CABIN_BOUNDS.maxY - 0.3;
        crate.vy = -Math.abs(crate.vy) * 0.8;
      }

      // Magnetic slot capture if drifted right into matching bay
      const slotDist = Math.hypot(crate.slotX - crate.x, crate.slotY - crate.y);
      if (slotDist < 0.52) {
        const res = moveCargoCrate(state, crate.id, crate.slotX, crate.slotY, false);
        if (res.docked) {
          dockedCrateIds.push(crate.id);
          newlyEarnedStars.push(...res.newlyEarnedStars);
        }
      }
    }

    if (state.satelliteLaunched && state.satelliteLaunchProgress < 1) {
      state.satelliteLaunchProgress = Math.min(1, state.satelliteLaunchProgress + safeDt * 0.42);
    }
  }

  return {
    newlyEarnedStars,
    mergedBubbles,
    caughtFoodBiteIds,
    dockedCrateIds,
    enteredActivity,
  };
}
