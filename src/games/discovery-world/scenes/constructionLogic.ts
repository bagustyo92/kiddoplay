export type ConstructionVehicleId = 'excavator' | 'bulldozer' | 'crane';

export type ConstructionProjectId = 'playground' | 'science-tower' | 'windmill-park';

export type ConstructionStage = 'demolition' | 'clearing' | 'building' | 'complete';

export type BuildingPieceKind = 'foundation' | 'walls' | 'roof' | 'topper';

export type FoundationTestMode = 'uneven' | 'flat';

export type CraneLoadKind = 'light' | 'heavy';

export type CraneHookPhase = 'idle' | 'lowering' | 'lifting';

export const CONSTRUCTION_STAR_IDS = {
  EXCAVATOR: 'build-excavator',
  BULLDOZER: 'build-bulldozer',
  CRANE: 'build-crane',
  FOUNDATION_TEST: 'exp-foundation-test',
  CRANE_LOAD: 'exp-crane-load',
  THREE_PROJECTS: 'exp-three-projects',
} as const;

export const CONSTRUCTION_PROJECT_ORDER: readonly ConstructionProjectId[] = [
  'playground',
  'science-tower',
  'windmill-park',
];

export const BUILDING_PIECE_ORDER: readonly BuildingPieceKind[] = [
  'foundation',
  'walls',
  'roof',
  'topper',
];

export const SITE_LAYOUT = {
  yardBounds: { minX: -6.0, maxX: 6.0, minZ: -4.2, maxZ: 4.4 },
  buildPad: { x: 0, z: 0, radius: 2.35 },
  dumpChute: { x: -4.8, z: -0.4, radius: 1.55 },
  pickupPad: { x: 4.6, z: 0.0, radius: 1.45 },
  craneBase: { x: 2.3, z: -3.8 },
  loadTestBay: { x: 4.9, z: -1.6 },
  foundationTestPatch: { x: -2.5, z: -2.5 },
  excavatorHome: { x: -3.4, z: 2.1, heading: Math.atan2(3.4, -2.1) },
  bulldozerHome: { x: 2.5, z: 2.5, heading: Math.atan2(-2.5, -2.5) },
  craneMinBoom: -1.25,
  craneMaxBoom: 1.25,
  craneMinTrolley: 2.0,
  craneMaxTrolley: 5.3,
} as const;

const PIECE_PICKUP_OFFSETS: Record<BuildingPieceKind, { x: number; z: number }> = {
  foundation: { x: 4.35, z: -0.45 },
  walls: { x: 5.05, z: -0.45 },
  roof: { x: 4.35, z: 0.45 },
  topper: { x: 5.05, z: 0.45 },
};

export interface VehiclePose {
  x: number;
  z: number;
  heading: number;
  speed: number;
  wheelPhase: number;
  autoTarget: { x: number; z: number } | null;
  followUpTarget: { x: number; z: number } | null;
  pendingActionOnArrive: boolean;
}

export interface ExcavatorState extends VehiclePose {
  cabYaw: number;
  digTimer: number;
  digCooldown: number;
}

export interface BulldozerState extends VehiclePose {
  bladeTilt: number;
  pushBoostTimer: number;
}

export interface CraneState {
  boomAngle: number;
  trolleyRadius: number;
  hookDrop: number;
  hookPhase: CraneHookPhase;
  carryingPieceId: BuildingPieceKind | null;
  autoBoomAngle: number | null;
  autoTrolleyRadius: number | null;
  pendingActionOnArrive: boolean;
  counterweightOffset: number;
  boomFlexDeg: number;
  loadTestActive: CraneLoadKind | null;
  loadTestProgress: number;
  loadTestRecorded: boolean;
  lastLoadKind: CraneLoadKind;
}

export interface UnsafeBlock {
  id: string;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  homeRotZ: number;
  vRotX: number;
  vRotZ: number;
  width: number;
  height: number;
  depth: number;
  knocked: boolean;
  cleared: boolean;
  fadeTimer: number;
  bounced: boolean;
}

export interface DebrisItem {
  id: string;
  kind: 'rock' | 'dirt';
  x: number;
  z: number;
  radius: number;
  rotY: number;
  inDump: boolean;
  cleared: boolean;
  fallTimer: number;
}

export interface BuildPieceState {
  id: BuildingPieceKind;
  pickupX: number;
  pickupZ: number;
  placed: boolean;
  placeProgress: number;
}

export interface ConstructionState {
  activeVehicle: ConstructionVehicleId;
  activeProjectId: ConstructionProjectId;
  stage: ConstructionStage;
  toddlerAssist: boolean;
  padFlat: boolean;
  padSmoothProgress: number;

  excavator: ExcavatorState;
  bulldozer: BulldozerState;
  crane: CraneState;

  unsafeBlocks: UnsafeBlock[];
  debris: DebrisItem[];
  pieces: BuildPieceState[];

  joystickDx: number;
  joystickDy: number;
  joystickActive: boolean;

  testedUnevenFoundation: boolean;
  testedFlatFoundation: boolean;
  activeFoundationTest: FoundationTestMode | null;
  foundationTestTimer: number;
  foundationWobblePhase: number;
  lastFoundationTestMode: FoundationTestMode;

  testedLightLoad: boolean;
  testedHeavyLoad: boolean;

  earnedStarIds: string[];
  completedProjects: ConstructionProjectId[];
}

export interface ConstructionStepEvents {
  newlyEarnedStars: string[];
  completedProjectId: ConstructionProjectId | null;
  excavatorHitCount: number;
  blockLandedCount: number;
  debrisDumpedCount: number;
  padJustFlattened: boolean;
  cranePickedPiece: BuildingPieceKind | null;
  cranePlacedPiece: BuildingPieceKind | null;
  foundationTestResult: FoundationTestMode | null;
  craneLoadResult: CraneLoadKind | null;
}

export interface CreateConstructionOptions {
  earnedStarIds?: readonly string[];
  completedProjects?: readonly ConstructionProjectId[];
  activeProjectId?: ConstructionProjectId;
  toddlerAssist?: boolean;
}

function createEmptyEvents(): ConstructionStepEvents {
  return {
    newlyEarnedStars: [],
    completedProjectId: null,
    excavatorHitCount: 0,
    blockLandedCount: 0,
    debrisDumpedCount: 0,
    padJustFlattened: false,
    cranePickedPiece: null,
    cranePlacedPiece: null,
    foundationTestResult: null,
    craneLoadResult: null,
  };
}

function mergeEvents(target: ConstructionStepEvents, src: ConstructionStepEvents): void {
  for (const star of src.newlyEarnedStars) {
    if (!target.newlyEarnedStars.includes(star)) {
      target.newlyEarnedStars.push(star);
    }
  }
  if (src.completedProjectId) target.completedProjectId = src.completedProjectId;
  target.excavatorHitCount += src.excavatorHitCount;
  target.blockLandedCount += src.blockLandedCount;
  target.debrisDumpedCount += src.debrisDumpedCount;
  if (src.padJustFlattened) target.padJustFlattened = true;
  if (src.cranePickedPiece) target.cranePickedPiece = src.cranePickedPiece;
  if (src.cranePlacedPiece) target.cranePlacedPiece = src.cranePlacedPiece;
  if (src.foundationTestResult) target.foundationTestResult = src.foundationTestResult;
  if (src.craneLoadResult) target.craneLoadResult = src.craneLoadResult;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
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

function createInitialUnsafeBlocks(): UnsafeBlock[] {
  const specs: Array<{
    id: string;
    x: number;
    y: number;
    z: number;
    rotZ: number;
    w: number;
    h: number;
    d: number;
  }> = [
    { id: 'blk-0', x: -0.68, y: 0.42, z: -0.18, rotZ: 0.08, w: 0.62, h: 0.78, d: 0.62 },
    { id: 'blk-1', x: 0.0, y: 0.42, z: 0.16, rotZ: -0.06, w: 0.66, h: 0.78, d: 0.62 },
    { id: 'blk-2', x: 0.68, y: 0.42, z: -0.12, rotZ: 0.11, w: 0.62, h: 0.78, d: 0.62 },
    { id: 'blk-3', x: -0.38, y: 1.18, z: -0.05, rotZ: -0.13, w: 0.68, h: 0.7, d: 0.58 },
    { id: 'blk-4', x: 0.38, y: 1.18, z: 0.06, rotZ: 0.14, w: 0.68, h: 0.7, d: 0.58 },
    { id: 'blk-5', x: 0.02, y: 1.9, z: 0.0, rotZ: -0.16, w: 0.88, h: 0.62, d: 0.64 },
  ];

  return specs.map((s) => ({
    id: s.id,
    x: s.x,
    y: s.y,
    z: s.z,
    homeX: s.x,
    homeY: s.y,
    homeZ: s.z,
    vx: 0,
    vy: 0,
    vz: 0,
    rotX: 0,
    rotY: 0,
    rotZ: s.rotZ,
    homeRotZ: s.rotZ,
    vRotX: 0,
    vRotZ: 0,
    width: s.w,
    height: s.h,
    depth: s.d,
    knocked: false,
    cleared: false,
    fadeTimer: 0.9,
    bounced: false,
  }));
}

function createInitialDebris(): DebrisItem[] {
  const specs: Array<{ id: string; kind: 'rock' | 'dirt'; x: number; z: number; radius: number }> = [
    { id: 'deb-0', kind: 'rock', x: -1.35, z: -0.95, radius: 0.44 },
    { id: 'deb-1', kind: 'dirt', x: 0.45, z: -1.25, radius: 0.48 },
    { id: 'deb-2', kind: 'rock', x: 1.5, z: 0.2, radius: 0.42 },
    { id: 'deb-3', kind: 'dirt', x: -0.45, z: 1.22, radius: 0.48 },
    { id: 'deb-4', kind: 'rock', x: 1.15, z: 1.18, radius: 0.44 },
    { id: 'deb-5', kind: 'dirt', x: -1.62, z: 0.55, radius: 0.48 },
  ];

  return specs.map((d, idx) => ({
    id: d.id,
    kind: d.kind,
    x: d.x,
    z: d.z,
    radius: d.radius,
    rotY: idx * 0.85,
    inDump: false,
    cleared: false,
    fallTimer: 0.55,
  }));
}

function createInitialBuildPieces(): BuildPieceState[] {
  return BUILDING_PIECE_ORDER.map((id) => ({
    id,
    pickupX: PIECE_PICKUP_OFFSETS[id].x,
    pickupZ: PIECE_PICKUP_OFFSETS[id].z,
    placed: false,
    placeProgress: 0,
  }));
}

function createInitialExcavator(): ExcavatorState {
  return {
    x: SITE_LAYOUT.excavatorHome.x,
    z: SITE_LAYOUT.excavatorHome.z,
    heading: SITE_LAYOUT.excavatorHome.heading,
    speed: 0,
    wheelPhase: 0,
    autoTarget: null,
    followUpTarget: null,
    pendingActionOnArrive: false,
    cabYaw: 0,
    digTimer: 0,
    digCooldown: 0,
  };
}

function createInitialBulldozer(): BulldozerState {
  return {
    x: SITE_LAYOUT.bulldozerHome.x,
    z: SITE_LAYOUT.bulldozerHome.z,
    heading: SITE_LAYOUT.bulldozerHome.heading,
    speed: 0,
    wheelPhase: 0,
    autoTarget: null,
    followUpTarget: null,
    pendingActionOnArrive: false,
    bladeTilt: 0,
    pushBoostTimer: 0,
  };
}

function createInitialCrane(lastLoadKind: CraneLoadKind = 'heavy'): CraneState {
  const pickupTarget = computeCraneTargetForPoint(
    PIECE_PICKUP_OFFSETS.foundation.x,
    PIECE_PICKUP_OFFSETS.foundation.z
  );
  return {
    boomAngle: pickupTarget.boomAngle,
    trolleyRadius: pickupTarget.trolleyRadius,
    hookDrop: 0,
    hookPhase: 'idle',
    carryingPieceId: null,
    autoBoomAngle: null,
    autoTrolleyRadius: null,
    pendingActionOnArrive: false,
    counterweightOffset: 0,
    boomFlexDeg: 0,
    loadTestActive: null,
    loadTestProgress: 0,
    loadTestRecorded: false,
    lastLoadKind,
  };
}

function resolveDefaultProject(
  completedProjects: readonly ConstructionProjectId[]
): ConstructionProjectId {
  for (const projectId of CONSTRUCTION_PROJECT_ORDER) {
    if (!completedProjects.includes(projectId)) return projectId;
  }
  return CONSTRUCTION_PROJECT_ORDER[0];
}

export function createConstructionState(
  options: CreateConstructionOptions = {}
): ConstructionState {
  const completedProjects = Array.from(
    new Set(
      (options.completedProjects ?? []).filter((p): p is ConstructionProjectId =>
        CONSTRUCTION_PROJECT_ORDER.includes(p)
      )
    )
  );
  const activeProjectId = options.activeProjectId ?? resolveDefaultProject(completedProjects);

  return {
    activeVehicle: 'excavator',
    activeProjectId,
    stage: 'demolition',
    toddlerAssist: options.toddlerAssist ?? true,
    padFlat: false,
    padSmoothProgress: 0,

    excavator: createInitialExcavator(),
    bulldozer: createInitialBulldozer(),
    crane: createInitialCrane(),

    unsafeBlocks: createInitialUnsafeBlocks(),
    debris: createInitialDebris(),
    pieces: createInitialBuildPieces(),

    joystickDx: 0,
    joystickDy: 0,
    joystickActive: false,

    testedUnevenFoundation: false,
    testedFlatFoundation: false,
    activeFoundationTest: null,
    foundationTestTimer: 0,
    foundationWobblePhase: 0,
    lastFoundationTestMode: 'flat',

    testedLightLoad: false,
    testedHeavyLoad: false,

    earnedStarIds: Array.from(new Set(options.earnedStarIds ?? [])),
    completedProjects,
  };
}

function awardStarIfNew(
  state: ConstructionState,
  starId: string,
  events: ConstructionStepEvents
): void {
  if (!state.earnedStarIds.includes(starId)) {
    state.earnedStarIds.push(starId);
    events.newlyEarnedStars.push(starId);
  }
}

export function getCraneHookWorldPosition(crane: CraneState): { x: number; z: number } {
  return {
    x: SITE_LAYOUT.craneBase.x + Math.sin(crane.boomAngle) * crane.trolleyRadius,
    z: SITE_LAYOUT.craneBase.z + Math.cos(crane.boomAngle) * crane.trolleyRadius,
  };
}

export function computeCraneTargetForPoint(
  x: number,
  z: number
): { boomAngle: number; trolleyRadius: number } {
  const dx = x - SITE_LAYOUT.craneBase.x;
  const dz = z - SITE_LAYOUT.craneBase.z;
  const radius = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  return {
    boomAngle: clamp(angle, SITE_LAYOUT.craneMinBoom, SITE_LAYOUT.craneMaxBoom),
    trolleyRadius: clamp(radius, SITE_LAYOUT.craneMinTrolley, SITE_LAYOUT.craneMaxTrolley),
  };
}

export function getRemainingUnsafeBlocks(state: ConstructionState): number {
  return state.unsafeBlocks.filter((b) => !b.knocked).length;
}

export function getRemainingDebris(state: ConstructionState): number {
  return state.debris.filter((d) => !d.inDump).length;
}

export function getPlacedPieceCount(state: ConstructionState): number {
  return state.pieces.filter((p) => p.placed).length;
}

export function getNextUnplacedPiece(state: ConstructionState): BuildPieceState | undefined {
  return state.pieces.find((p) => !p.placed && state.crane.carryingPieceId !== p.id);
}

export function setActiveVehicle(
  state: ConstructionState,
  vehicle: ConstructionVehicleId
): void {
  state.activeVehicle = vehicle;
  state.joystickDx = 0;
  state.joystickDy = 0;
  state.joystickActive = false;
}

export function setJoystickInput(
  state: ConstructionState,
  dx: number,
  dy: number,
  active: boolean
): void {
  state.joystickDx = clamp(dx, -1, 1);
  state.joystickDy = clamp(dy, -1, 1);
  state.joystickActive = active;

  if (active && Math.hypot(dx, dy) > 0.12) {
    if (state.activeVehicle === 'excavator') {
      state.excavator.autoTarget = null;
      state.excavator.pendingActionOnArrive = false;
    } else if (state.activeVehicle === 'bulldozer') {
      state.bulldozer.autoTarget = null;
      state.bulldozer.followUpTarget = null;
      state.bulldozer.pendingActionOnArrive = false;
    } else if (state.activeVehicle === 'crane') {
      state.crane.autoBoomAngle = null;
      state.crane.autoTrolleyRadius = null;
      state.crane.pendingActionOnArrive = false;
    }
  }
}

export function setVehicleAutoTarget(
  state: ConstructionState,
  vehicle: 'excavator' | 'bulldozer',
  x: number,
  z: number,
  pendingAction = false
): void {
  const clampedX = clamp(x, SITE_LAYOUT.yardBounds.minX, SITE_LAYOUT.yardBounds.maxX);
  const clampedZ = clamp(z, SITE_LAYOUT.yardBounds.minZ, SITE_LAYOUT.yardBounds.maxZ);
  const pose = vehicle === 'excavator' ? state.excavator : state.bulldozer;
  pose.autoTarget = { x: clampedX, z: clampedZ };
  pose.followUpTarget = null;
  pose.pendingActionOnArrive = pendingAction;
}

function findNearestUnknockedBlock(
  state: ConstructionState,
  fromX: number,
  fromZ: number
): UnsafeBlock | undefined {
  let best: UnsafeBlock | undefined;
  let bestDist = Infinity;
  for (const b of state.unsafeBlocks) {
    if (b.knocked) continue;
    const d = dist2D(fromX, fromZ, b.x, b.z);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

function performExcavatorStrike(
  state: ConstructionState,
  events: ConstructionStepEvents
): void {
  const ex = state.excavator;
  ex.digTimer = 0.68;
  ex.digCooldown = 0.35;

  const remaining = state.unsafeBlocks.filter((b) => !b.knocked);
  if (remaining.length === 0) return;

  // Sort by proximity to excavator and knock up to 2–3 blocks within dig reach
  const sorted = [...remaining].sort(
    (a, b) => dist2D(ex.x, ex.z, a.x, a.z) - dist2D(ex.x, ex.z, b.x, b.z)
  );
  const closest = sorted[0];
  const closestDist = dist2D(ex.x, ex.z, closest.x, closest.z);
  const digReach = 2.95;

  if (closestDist > digReach) return;

  const targetAngle = Math.atan2(closest.x - ex.x, closest.z - ex.z);
  ex.cabYaw = normalizeAngle(targetAngle - ex.heading);

  const strikeRadius = 2.85;
  let knockedThisSwing = 0;
  for (const blk of sorted) {
    if (knockedThisSwing >= 2 && sorted.length > 3) break;
    if (knockedThisSwing >= 3) break;
    if (dist2D(ex.x, ex.z, blk.x, blk.z) <= strikeRadius || knockedThisSwing === 0) {
      blk.knocked = true;
      const dx = blk.x - ex.x;
      const dz = blk.z - ex.z;
      const len = Math.max(0.25, Math.hypot(dx, dz));
      const sideBias = (knockedThisSwing % 2 === 0 ? 1 : -1) * 0.9;
      blk.vx = (dx / len) * (2.6 + knockedThisSwing * 0.5) + (-dz / len) * sideBias;
      blk.vz = (dz / len) * (2.6 + knockedThisSwing * 0.5) + (dx / len) * sideBias;
      blk.vy = 3.2 + knockedThisSwing * 0.65;
      blk.vRotX = (knockedThisSwing % 2 === 0 ? 1 : -1) * 5.2;
      blk.vRotZ = (knockedThisSwing % 2 === 0 ? -1 : 1) * 4.8;
      knockedThisSwing += 1;
      events.excavatorHitCount += 1;
    }
  }

  if (getRemainingUnsafeBlocks(state) === 0) {
    awardStarIfNew(state, CONSTRUCTION_STAR_IDS.EXCAVATOR, events);
    if (state.stage === 'demolition') {
      state.stage = state.padFlat ? 'building' : 'clearing';
    }
  }
}

export function triggerExcavatorDig(state: ConstructionState): ConstructionStepEvents {
  const events = createEmptyEvents();
  state.activeVehicle = 'excavator';
  const ex = state.excavator;
  const nearest = findNearestUnknockedBlock(state, ex.x, ex.z);

  if (!nearest) {
    ex.digTimer = 0.55;
    return events;
  }

  const d = dist2D(ex.x, ex.z, nearest.x, nearest.z);
  if (d > 2.85 && state.toddlerAssist) {
    const dx = ex.x - nearest.x;
    const dz = ex.z - nearest.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const standOff = 1.85;
    ex.autoTarget = {
      x: clamp(
        nearest.x + (dx / len) * standOff,
        SITE_LAYOUT.yardBounds.minX,
        SITE_LAYOUT.yardBounds.maxX
      ),
      z: clamp(
        nearest.z + (dz / len) * standOff,
        SITE_LAYOUT.yardBounds.minZ,
        SITE_LAYOUT.yardBounds.maxZ
      ),
    };
    ex.pendingActionOnArrive = true;
    return events;
  }

  performExcavatorStrike(state, events);
  return events;
}

function findNearestActiveDebris(
  state: ConstructionState,
  fromX: number,
  fromZ: number
): DebrisItem | undefined {
  let best: DebrisItem | undefined;
  let bestDist = Infinity;
  for (const d of state.debris) {
    if (d.inDump) continue;
    const dist = dist2D(fromX, fromZ, d.x, d.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

export function triggerBulldozerPush(
  state: ConstructionState,
  targetDebrisId?: string
): ConstructionStepEvents {
  const events = createEmptyEvents();
  state.activeVehicle = 'bulldozer';
  const dzr = state.bulldozer;

  const target =
    (targetDebrisId
      ? state.debris.find((d) => d.id === targetDebrisId && !d.inDump)
      : undefined) ?? findNearestActiveDebris(state, dzr.x, dzr.z);

  if (!target) {
    dzr.bladeTilt = 1;
    dzr.pushBoostTimer = 0.4;
    return events;
  }

  if (state.toddlerAssist || targetDebrisId) {
    const dump = SITE_LAYOUT.dumpChute;
    const toDumpX = dump.x - target.x;
    const toDumpZ = dump.z - target.z;
    const toDumpLen = Math.max(0.01, Math.hypot(toDumpX, toDumpZ));
    const dirX = toDumpX / toDumpLen;
    const dirZ = toDumpZ / toDumpLen;

    // Stand slightly behind the debris relative to the dump chute
    const approachX = clamp(
      target.x - dirX * 1.15,
      SITE_LAYOUT.yardBounds.minX,
      SITE_LAYOUT.yardBounds.maxX
    );
    const approachZ = clamp(
      target.z - dirZ * 1.15,
      SITE_LAYOUT.yardBounds.minZ,
      SITE_LAYOUT.yardBounds.maxZ
    );

    const toDebrisX = target.x - dzr.x;
    const toDebrisZ = target.z - dzr.z;
    const toDebrisLen = Math.max(0.01, Math.hypot(toDebrisX, toDebrisZ));
    const alignDot = (toDebrisX / toDebrisLen) * dirX + (toDebrisZ / toDebrisLen) * dirZ;

    if (toDebrisLen < 1.55 && alignDot > 0.25) {
      dzr.autoTarget = { x: dump.x + dirX * 0.4, z: dump.z + dirZ * 0.4 };
      dzr.followUpTarget = null;
    } else {
      dzr.autoTarget = { x: approachX, z: approachZ };
      dzr.followUpTarget = { x: dump.x + dirX * 0.4, z: dump.z + dirZ * 0.4 };
    }
    dzr.pendingActionOnArrive = false;
    dzr.bladeTilt = 1;
    return events;
  }

  dzr.pushBoostTimer = 0.45;
  dzr.bladeTilt = 1;
  return events;
}

export function triggerCraneAction(
  state: ConstructionState,
  _targetPieceId?: BuildingPieceKind
): ConstructionStepEvents {
  const events = createEmptyEvents();
  state.activeVehicle = 'crane';
  const crane = state.crane;
  crane.loadTestActive = null;

  if (crane.hookPhase !== 'idle') {
    return events;
  }

  const hookPos = getCraneHookWorldPosition(crane);

  if (crane.carryingPieceId === null) {
    const nextPiece = getNextUnplacedPiece(state);
    if (!nextPiece) return events;

    const grabRadius = state.toddlerAssist ? 1.35 : 0.95;
    const dist = dist2D(hookPos.x, hookPos.z, nextPiece.pickupX, nextPiece.pickupZ);

    if (dist <= grabRadius) {
      crane.hookPhase = 'lowering';
      crane.pendingActionOnArrive = false;
      return events;
    }

    if (state.toddlerAssist) {
      const target = computeCraneTargetForPoint(nextPiece.pickupX, nextPiece.pickupZ);
      crane.autoBoomAngle = target.boomAngle;
      crane.autoTrolleyRadius = target.trolleyRadius;
      crane.pendingActionOnArrive = true;
      return events;
    }

    // Manual miss: still lower/raise empty hook cleanly
    crane.hookPhase = 'lowering';
    return events;
  }

  // Currently carrying a piece -> drop onto Build Pad
  const dropRadius = state.toddlerAssist ? 1.7 : 1.25;
  const distToPad = dist2D(
    hookPos.x,
    hookPos.z,
    SITE_LAYOUT.buildPad.x,
    SITE_LAYOUT.buildPad.z
  );

  if (distToPad <= dropRadius) {
    crane.hookPhase = 'lowering';
    crane.pendingActionOnArrive = false;
    return events;
  }

  if (state.toddlerAssist) {
    const target = computeCraneTargetForPoint(SITE_LAYOUT.buildPad.x, SITE_LAYOUT.buildPad.z);
    crane.autoBoomAngle = target.boomAngle;
    crane.autoTrolleyRadius = target.trolleyRadius;
    crane.pendingActionOnArrive = true;
    return events;
  }

  crane.hookPhase = 'lowering';
  return events;
}

export function triggerFoundationTest(
  state: ConstructionState,
  mode: 'auto' | FoundationTestMode = 'auto'
): ConstructionStepEvents {
  const events = createEmptyEvents();
  let resolved: FoundationTestMode;

  if (mode !== 'auto') {
    resolved = mode;
  } else if (!state.padFlat && !state.testedUnevenFoundation) {
    resolved = 'uneven';
  } else if (state.padFlat && !state.testedFlatFoundation) {
    resolved = 'flat';
  } else if (!state.testedUnevenFoundation) {
    resolved = 'uneven';
  } else if (!state.testedFlatFoundation) {
    resolved = 'flat';
  } else {
    resolved = state.lastFoundationTestMode === 'uneven' ? 'flat' : 'uneven';
  }

  state.activeFoundationTest = resolved;
  state.lastFoundationTestMode = resolved;
  state.foundationTestTimer = 1.9;
  state.foundationWobblePhase = 0;

  if (resolved === 'uneven') {
    state.testedUnevenFoundation = true;
  } else {
    state.testedFlatFoundation = true;
  }

  events.foundationTestResult = resolved;

  if (state.testedUnevenFoundation && state.testedFlatFoundation) {
    awardStarIfNew(state, CONSTRUCTION_STAR_IDS.FOUNDATION_TEST, events);
  }

  return events;
}

export function triggerCraneLoadTest(
  state: ConstructionState,
  kind: 'toggle' | CraneLoadKind = 'toggle'
): ConstructionStepEvents {
  const events = createEmptyEvents();
  state.activeVehicle = 'crane';

  let resolved: CraneLoadKind;
  if (kind === 'light' || kind === 'heavy') {
    resolved = kind;
  } else if (!state.testedLightLoad) {
    resolved = 'light';
  } else if (!state.testedHeavyLoad) {
    resolved = 'heavy';
  } else {
    resolved = state.crane.lastLoadKind === 'light' ? 'heavy' : 'light';
  }

  const crane = state.crane;
  crane.carryingPieceId = null;
  crane.hookPhase = 'idle';
  crane.hookDrop = 0;
  crane.loadTestActive = resolved;
  crane.loadTestProgress = 0;
  crane.loadTestRecorded = false;
  crane.lastLoadKind = resolved;

  const bayTarget = computeCraneTargetForPoint(
    SITE_LAYOUT.loadTestBay.x,
    SITE_LAYOUT.loadTestBay.z
  );
  crane.autoBoomAngle = bayTarget.boomAngle;
  crane.autoTrolleyRadius = bayTarget.trolleyRadius;
  crane.pendingActionOnArrive = false;

  return events;
}

export function switchProject(
  state: ConstructionState,
  projectId: ConstructionProjectId,
  resetEvenIfSame = false
): void {
  if (state.activeProjectId === projectId && !resetEvenIfSame) {
    return;
  }
  state.activeProjectId = projectId;
  state.stage = 'demolition';
  state.padFlat = false;
  state.padSmoothProgress = 0;
  state.activeFoundationTest = null;
  state.foundationTestTimer = 0;
  state.excavator = createInitialExcavator();
  state.bulldozer = createInitialBulldozer();
  state.crane = createInitialCrane(state.crane.lastLoadKind);
  state.unsafeBlocks = createInitialUnsafeBlocks();
  state.debris = createInitialDebris();
  state.pieces = createInitialBuildPieces();
}

export function advanceToNextProject(state: ConstructionState): ConstructionProjectId {
  const uncompleted = CONSTRUCTION_PROJECT_ORDER.find(
    (p) => p !== state.activeProjectId && !state.completedProjects.includes(p)
  );
  const currentIdx = CONSTRUCTION_PROJECT_ORDER.indexOf(state.activeProjectId);
  const nextId =
    uncompleted ??
    CONSTRUCTION_PROJECT_ORDER[(currentIdx + 1) % CONSTRUCTION_PROJECT_ORDER.length];
  switchProject(state, nextId, true);
  return nextId;
}

function stepVehicleMotion(
  pose: VehiclePose,
  joystickDx: number,
  joystickDy: number,
  joystickActive: boolean,
  maxSpeed: number,
  dt: number
): boolean {
  let arrived = false;

  if (pose.autoTarget) {
    const dx = pose.autoTarget.x - pose.x;
    const dz = pose.autoTarget.z - pose.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= 0.16) {
      pose.x = pose.autoTarget.x;
      pose.z = pose.autoTarget.z;
      if (pose.followUpTarget) {
        pose.autoTarget = pose.followUpTarget;
        pose.followUpTarget = null;
      } else {
        pose.autoTarget = null;
        pose.speed = 0;
        arrived = true;
      }
    } else {
      const targetHeading = Math.atan2(dx, dz);
      pose.heading = lerpAngle(pose.heading, targetHeading, 1 - Math.exp(-11 * dt));
      const moveDist = Math.min(dist, maxSpeed * 1.18 * dt);
      pose.x += (dx / dist) * moveDist;
      pose.z += (dz / dist) * moveDist;
      pose.speed = moveDist / Math.max(0.001, dt);
      pose.wheelPhase += pose.speed * dt * 2.8;
    }
  } else if (joystickActive && Math.hypot(joystickDx, joystickDy) > 0.08) {
    const mag = Math.min(1, Math.hypot(joystickDx, joystickDy));
    const nx = joystickDx / mag;
    const nz = joystickDy / mag;
    const targetHeading = Math.atan2(nx, nz);
    pose.heading = lerpAngle(pose.heading, targetHeading, 1 - Math.exp(-10 * dt));
    pose.speed = maxSpeed * mag;
    pose.x += nx * pose.speed * dt;
    pose.z += nz * pose.speed * dt;
    pose.wheelPhase += pose.speed * dt * 2.8;
  } else {
    pose.speed = 0;
  }

  pose.x = clamp(pose.x, SITE_LAYOUT.yardBounds.minX, SITE_LAYOUT.yardBounds.maxX);
  pose.z = clamp(pose.z, SITE_LAYOUT.yardBounds.minZ, SITE_LAYOUT.yardBounds.maxZ);
  return arrived;
}

function stepSingleSubstep(
  state: ConstructionState,
  dt: number,
  events: ConstructionStepEvents
): void {
  // 1. Excavator motion & blocks physics
  const ex = state.excavator;
  ex.digTimer = Math.max(0, ex.digTimer - dt);
  ex.digCooldown = Math.max(0, ex.digCooldown - dt);

  const exJoystickActive = state.activeVehicle === 'excavator' && state.joystickActive;
  const exArrived = stepVehicleMotion(
    ex,
    state.joystickDx,
    state.joystickDy,
    exJoystickActive,
    3.4,
    dt
  );
  if (exArrived && ex.pendingActionOnArrive) {
    ex.pendingActionOnArrive = false;
    performExcavatorStrike(state, events);
  }
  if (ex.digTimer <= 0) {
    ex.cabYaw = lerpAngle(ex.cabYaw, 0, 1 - Math.exp(-5 * dt));
  }

  // Knocked unsafe blocks tumbling & clearing
  const gravity = 14.5;
  for (const blk of state.unsafeBlocks) {
    if (!blk.knocked || blk.cleared) continue;
    blk.vy -= gravity * dt;
    blk.x += blk.vx * dt;
    blk.y += blk.vy * dt;
    blk.z += blk.vz * dt;
    blk.rotX += blk.vRotX * dt;
    blk.rotZ += blk.vRotZ * dt;

    const floorY = blk.height * 0.42;
    if (blk.y <= floorY) {
      blk.y = floorY;
      if (!blk.bounced && blk.vy < -1.5) {
        blk.vy = Math.abs(blk.vy) * 0.36;
        blk.vx *= 0.62;
        blk.vz *= 0.62;
        blk.bounced = true;
        events.blockLandedCount += 1;
      } else {
        blk.vy = 0;
        blk.vx *= Math.exp(-7 * dt);
        blk.vz *= Math.exp(-7 * dt);
        blk.vRotX *= Math.exp(-8 * dt);
        blk.vRotZ *= Math.exp(-8 * dt);
        blk.fadeTimer -= dt;
        if (blk.fadeTimer <= 0) {
          blk.fadeTimer = 0;
          blk.cleared = true;
        }
      }
    }
  }

  // 2. Bulldozer motion & debris pushing
  const dzr = state.bulldozer;
  dzr.pushBoostTimer = Math.max(0, dzr.pushBoostTimer - dt);
  if (dzr.pushBoostTimer > 0 && !dzr.autoTarget) {
    dzr.x = clamp(
      dzr.x + Math.sin(dzr.heading) * 3.6 * dt,
      SITE_LAYOUT.yardBounds.minX,
      SITE_LAYOUT.yardBounds.maxX
    );
    dzr.z = clamp(
      dzr.z + Math.cos(dzr.heading) * 3.6 * dt,
      SITE_LAYOUT.yardBounds.minZ,
      SITE_LAYOUT.yardBounds.maxZ
    );
    dzr.speed = 3.6;
    dzr.wheelPhase += dzr.speed * dt * 2.8;
  } else {
    const dzrJoystickActive = state.activeVehicle === 'bulldozer' && state.joystickActive;
    stepVehicleMotion(dzr, state.joystickDx, state.joystickDy, dzrJoystickActive, 3.6, dt);
  }

  // Blade pushes nearby debris
  const bladeX = dzr.x + Math.sin(dzr.heading) * 1.05;
  const bladeZ = dzr.z + Math.cos(dzr.heading) * 1.05;
  const forwardX = Math.sin(dzr.heading);
  const forwardZ = Math.cos(dzr.heading);
  let pushingAny = false;

  const canPushWithBlade =
    dzr.followUpTarget === null && (dzr.speed > 0.25 || dzr.pushBoostTimer > 0);

  for (const deb of state.debris) {
    if (deb.cleared) continue;
    if (deb.inDump) {
      deb.fallTimer = Math.max(0, deb.fallTimer - dt);
      if (deb.fallTimer <= 0) deb.cleared = true;
      continue;
    }

    const distToBlade = dist2D(bladeX, bladeZ, deb.x, deb.z);
    const relForward = (deb.x - bladeX) * forwardX + (deb.z - bladeZ) * forwardZ;
    if (distToBlade < 1.3 && relForward > -0.7 && canPushWithBlade) {
      pushingAny = true;
      const pushSpeed = Math.max(dzr.speed, 2.4);
      deb.x += forwardX * pushSpeed * dt;
      deb.z += forwardZ * pushSpeed * dt;
      deb.rotY += dt * 4.2;

      // Gently cradle debris just ahead of the curved blade so it rides cleanly without slipping off
      const desiredForward = 0.38;
      if (relForward < desiredForward) {
        const catchUp = (desiredForward - relForward) * (1 - Math.exp(-14 * dt));
        deb.x += forwardX * catchUp;
        deb.z += forwardZ * catchUp;
      }
      const relRight = (deb.x - bladeX) * -forwardZ + (deb.z - bladeZ) * forwardX;
      const lateralPull = relRight * (1 - Math.exp(-4.0 * dt));
      deb.x -= -forwardZ * lateralPull;
      deb.z -= forwardX * lateralPull;

      // Gentle magnetic funnel toward dump chute when close
      const dumpDist = dist2D(deb.x, deb.z, SITE_LAYOUT.dumpChute.x, SITE_LAYOUT.dumpChute.z);
      if (dumpDist < 2.25) {
        const pullX = SITE_LAYOUT.dumpChute.x - deb.x;
        const pullZ = SITE_LAYOUT.dumpChute.z - deb.z;
        const pullLen = Math.max(0.01, Math.hypot(pullX, pullZ));
        deb.x += (pullX / pullLen) * 2.2 * dt;
        deb.z += (pullZ / pullLen) * 2.2 * dt;
      }

      deb.x = clamp(deb.x, SITE_LAYOUT.yardBounds.minX, SITE_LAYOUT.yardBounds.maxX);
      deb.z = clamp(deb.z, SITE_LAYOUT.yardBounds.minZ, SITE_LAYOUT.yardBounds.maxZ);
    }

    if (
      dist2D(deb.x, deb.z, SITE_LAYOUT.dumpChute.x, SITE_LAYOUT.dumpChute.z) <=
      SITE_LAYOUT.dumpChute.radius
    ) {
      deb.inDump = true;
      events.debrisDumpedCount += 1;
    }
  }

  const targetTilt =
    dzr.followUpTarget === null &&
    (pushingAny || dzr.pushBoostTimer > 0 || dzr.autoTarget !== null)
      ? 1
      : 0;
  dzr.bladeTilt += (targetTilt - dzr.bladeTilt) * (1 - Math.exp(-10 * dt));

  if (!state.padFlat && getRemainingDebris(state) === 0) {
    state.padFlat = true;
    events.padJustFlattened = true;
    awardStarIfNew(state, CONSTRUCTION_STAR_IDS.BULLDOZER, events);
    if (state.stage === 'clearing' || (state.stage === 'demolition' && getRemainingUnsafeBlocks(state) === 0)) {
      state.stage = 'building';
    }
  }

  const targetSmooth = state.padFlat ? 1 : 0;
  state.padSmoothProgress += (targetSmooth - state.padSmoothProgress) * (1 - Math.exp(-6 * dt));

  // 3. Tower Crane motion, Load Balance Experiment & Building assembly
  const crane = state.crane;

  if (crane.loadTestActive) {
    const bayTarget = computeCraneTargetForPoint(
      SITE_LAYOUT.loadTestBay.x,
      SITE_LAYOUT.loadTestBay.z
    );
    crane.boomAngle += (bayTarget.boomAngle - crane.boomAngle) * (1 - Math.exp(-7 * dt));
    crane.trolleyRadius += (bayTarget.trolleyRadius - crane.trolleyRadius) * (1 - Math.exp(-7 * dt));

    const isHeavy = crane.loadTestActive === 'heavy';
    const duration = isHeavy ? 1.8 : 1.1;
    crane.loadTestProgress = Math.min(1, crane.loadTestProgress + dt / duration);

    const p = crane.loadTestProgress;
    // Hook goes down (0..0.28), lifts & holds (0.28..0.75), lowers back (0.75..1)
    if (p < 0.28) {
      crane.hookDrop = p / 0.28;
    } else if (p < 0.72) {
      crane.hookDrop = 1 - ((p - 0.28) / 0.44) * 0.78;
    } else {
      crane.hookDrop = 0.22 + ((p - 0.72) / 0.28) * 0.78;
    }

    const targetCw = isHeavy ? (p > 0.2 ? 1.0 : 0.3) : 0.14;
    const targetFlex = isHeavy ? (p > 0.28 && p < 0.78 ? 2.4 : 0.6) : 0.45;
    crane.counterweightOffset += (targetCw - crane.counterweightOffset) * (1 - Math.exp(-7 * dt));
    crane.boomFlexDeg += (targetFlex - crane.boomFlexDeg) * (1 - Math.exp(-8 * dt));

    if (!crane.loadTestRecorded && p >= 0.52) {
      crane.loadTestRecorded = true;
      if (isHeavy) {
        state.testedHeavyLoad = true;
        events.craneLoadResult = 'heavy';
      } else {
        state.testedLightLoad = true;
        events.craneLoadResult = 'light';
      }
      if (state.testedLightLoad && state.testedHeavyLoad) {
        awardStarIfNew(state, CONSTRUCTION_STAR_IDS.CRANE_LOAD, events);
      }
    }

    if (crane.loadTestProgress >= 1) {
      crane.loadTestActive = null;
      crane.loadTestProgress = 0;
      crane.hookDrop = 0;
    }
  } else {
    // Relax counterweight & boom flex when not in heavy load test
    crane.counterweightOffset += (0 - crane.counterweightOffset) * (1 - Math.exp(-5 * dt));
    crane.boomFlexDeg += (0 - crane.boomFlexDeg) * (1 - Math.exp(-6 * dt));

    if (crane.autoBoomAngle !== null && crane.autoTrolleyRadius !== null) {
      const da = crane.autoBoomAngle - crane.boomAngle;
      const dr = crane.autoTrolleyRadius - crane.trolleyRadius;
      const maxBoomStep = 1.6 * dt;
      const maxRadiusStep = 3.2 * dt;
      crane.boomAngle += clamp(da, -maxBoomStep, maxBoomStep);
      crane.trolleyRadius += clamp(dr, -maxRadiusStep, maxRadiusStep);

      if (Math.abs(da) < 0.025 && Math.abs(dr) < 0.06) {
        crane.boomAngle = crane.autoBoomAngle;
        crane.trolleyRadius = crane.autoTrolleyRadius;
        crane.autoBoomAngle = null;
        crane.autoTrolleyRadius = null;
        if (crane.pendingActionOnArrive && crane.hookPhase === 'idle') {
          crane.pendingActionOnArrive = false;
          crane.hookPhase = 'lowering';
        }
      }
    } else if (state.activeVehicle === 'crane' && state.joystickActive && crane.hookPhase === 'idle') {
      crane.boomAngle = clamp(
        crane.boomAngle + state.joystickDx * 1.05 * dt,
        SITE_LAYOUT.craneMinBoom,
        SITE_LAYOUT.craneMaxBoom
      );
      crane.trolleyRadius = clamp(
        crane.trolleyRadius + state.joystickDy * 2.4 * dt,
        SITE_LAYOUT.craneMinTrolley,
        SITE_LAYOUT.craneMaxTrolley
      );
    }

    // Hook lower / latch-or-drop / lift cycle
    if (crane.hookPhase === 'lowering') {
      crane.hookDrop = Math.min(1, crane.hookDrop + dt * 2.4);
      if (crane.hookDrop >= 1) {
        const hookPos = getCraneHookWorldPosition(crane);
        if (crane.carryingPieceId === null) {
          const nextPiece = getNextUnplacedPiece(state);
          const grabRadius = state.toddlerAssist ? 1.4 : 1.0;
          if (nextPiece && dist2D(hookPos.x, hookPos.z, nextPiece.pickupX, nextPiece.pickupZ) <= grabRadius) {
            crane.carryingPieceId = nextPiece.id;
            events.cranePickedPiece = nextPiece.id;
          }
        } else {
          const dropRadius = state.toddlerAssist ? 1.75 : 1.3;
          const onPad =
            dist2D(hookPos.x, hookPos.z, SITE_LAYOUT.buildPad.x, SITE_LAYOUT.buildPad.z) <=
            dropRadius;
          if (onPad) {
            if (!state.padFlat) {
              // Foundation science discovery: uneven rocky ground wobbles!
              const testEvents = triggerFoundationTest(state, 'uneven');
              mergeEvents(events, testEvents);
            } else {
              const piece = state.pieces.find((p) => p.id === crane.carryingPieceId);
              if (piece) {
                piece.placed = true;
                piece.placeProgress = 0;
                events.cranePlacedPiece = piece.id;
                if (piece.id === 'foundation') {
                  state.testedFlatFoundation = true;
                  state.activeFoundationTest = 'flat';
                  state.lastFoundationTestMode = 'flat';
                  state.foundationTestTimer = 1.4;
                  events.foundationTestResult = 'flat';
                  if (state.testedUnevenFoundation && state.testedFlatFoundation) {
                    awardStarIfNew(state, CONSTRUCTION_STAR_IDS.FOUNDATION_TEST, events);
                  }
                }
              }
              crane.carryingPieceId = null;

              if (getPlacedPieceCount(state) === state.pieces.length) {
                state.stage = 'complete';
                if (!state.completedProjects.includes(state.activeProjectId)) {
                  state.completedProjects.push(state.activeProjectId);
                }
                events.completedProjectId = state.activeProjectId;
                awardStarIfNew(state, CONSTRUCTION_STAR_IDS.CRANE, events);
                if (
                  CONSTRUCTION_PROJECT_ORDER.every((proj) => state.completedProjects.includes(proj))
                ) {
                  awardStarIfNew(state, CONSTRUCTION_STAR_IDS.THREE_PROJECTS, events);
                }
              }
            }
          }
        }
        crane.hookPhase = 'lifting';
      }
    } else if (crane.hookPhase === 'lifting') {
      crane.hookDrop = Math.max(0, crane.hookDrop - dt * 2.4);
      if (crane.hookDrop <= 0) {
        crane.hookDrop = 0;
        crane.hookPhase = 'idle';
      }
    }
  }

  // Piece placement snap animation
  for (const p of state.pieces) {
    if (p.placed && p.placeProgress < 1) {
      p.placeProgress = Math.min(1, p.placeProgress + dt * 3.4);
    }
  }

  // 4. Foundation test display timer
  if (state.foundationTestTimer > 0) {
    state.foundationTestTimer = Math.max(0, state.foundationTestTimer - dt);
    state.foundationWobblePhase += dt * 11;
    if (state.foundationTestTimer <= 0) {
      state.activeFoundationTest = null;
    }
  }
}

export function stepConstruction(
  state: ConstructionState,
  dt: number
): ConstructionStepEvents {
  const events = createEmptyEvents();
  if (dt <= 0) return events;

  const maxStep = 0.05;
  let remaining = dt;
  while (remaining > 0.00001) {
    const stepDt = Math.min(maxStep, remaining);
    stepSingleSubstep(state, stepDt, events);
    remaining -= stepDt;
  }

  return events;
}
