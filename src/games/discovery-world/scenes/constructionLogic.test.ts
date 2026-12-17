import { describe, expect, it } from 'vitest';
import {
  BUILDING_PIECE_ORDER,
  CONSTRUCTION_PROJECT_ORDER,
  CONSTRUCTION_STAR_IDS,
  SITE_LAYOUT,
  advanceToNextProject,
  createConstructionState,
  getCraneHookWorldPosition,
  getPlacedPieceCount,
  getRemainingDebris,
  getRemainingUnsafeBlocks,
  setActiveVehicle,
  setJoystickInput,
  stepConstruction,
  switchProject,
  triggerBulldozerPush,
  triggerCraneAction,
  triggerCraneLoadTest,
  triggerExcavatorDig,
  triggerFoundationTest,
  type ConstructionStepEvents,
} from './constructionLogic';

function stepFor(state: ReturnType<typeof createConstructionState>, seconds: number): ConstructionStepEvents {
  const step = 0.05;
  const agg: ConstructionStepEvents = {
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

  let remaining = seconds;
  while (remaining > 0.0001) {
    const dt = Math.min(step, remaining);
    const ev = stepConstruction(state, dt);
    for (const s of ev.newlyEarnedStars) {
      if (!agg.newlyEarnedStars.includes(s)) agg.newlyEarnedStars.push(s);
    }
    if (ev.completedProjectId) agg.completedProjectId = ev.completedProjectId;
    agg.excavatorHitCount += ev.excavatorHitCount;
    agg.blockLandedCount += ev.blockLandedCount;
    agg.debrisDumpedCount += ev.debrisDumpedCount;
    if (ev.padJustFlattened) agg.padJustFlattened = true;
    if (ev.cranePickedPiece) agg.cranePickedPiece = ev.cranePickedPiece;
    if (ev.cranePlacedPiece) agg.cranePlacedPiece = ev.cranePlacedPiece;
    if (ev.foundationTestResult) agg.foundationTestResult = ev.foundationTestResult;
    if (ev.craneLoadResult) agg.craneLoadResult = ev.craneLoadResult;
    remaining -= dt;
  }
  return agg;
}

function demolishAllWithExcavator(state: ReturnType<typeof createConstructionState>): string[] {
  const earned: string[] = [];
  for (let i = 0; i < 6 && getRemainingUnsafeBlocks(state) > 0; i++) {
    const ev1 = triggerExcavatorDig(state);
    earned.push(...ev1.newlyEarnedStars);
    const ev2 = stepFor(state, 2.0);
    earned.push(...ev2.newlyEarnedStars);
  }
  return earned;
}

function clearAllWithBulldozer(state: ReturnType<typeof createConstructionState>): string[] {
  const earned: string[] = [];
  for (let i = 0; i < 8 && getRemainingDebris(state) > 0; i++) {
    const ev1 = triggerBulldozerPush(state);
    earned.push(...ev1.newlyEarnedStars);
    const ev2 = stepFor(state, 4.0);
    earned.push(...ev2.newlyEarnedStars);
  }
  return earned;
}

function buildActiveProjectWithCrane(state: ReturnType<typeof createConstructionState>): {
  earned: string[];
  completedProjectId: string | null;
} {
  const earned: string[] = [];
  let completedProjectId: string | null = null;
  for (let i = 0; i < 4; i++) {
    // Pick up next piece
    const pickStart = triggerCraneAction(state);
    earned.push(...pickStart.newlyEarnedStars);
    const pickWait = stepFor(state, 3.0);
    earned.push(...pickWait.newlyEarnedStars);

    // Drop onto build pad
    const dropStart = triggerCraneAction(state);
    earned.push(...dropStart.newlyEarnedStars);
    const dropWait = stepFor(state, 3.0);
    earned.push(...dropWait.newlyEarnedStars);
    if (dropWait.completedProjectId) completedProjectId = dropWait.completedProjectId;
  }
  return { earned, completedProjectId };
}

describe('constructionLogic', () => {
  it('initializes with 6 unsafe blocks, 6 debris items, 4 build pieces, and free vehicle switching', () => {
    const state = createConstructionState();
    expect(state.activeVehicle).toBe('excavator');
    expect(state.activeProjectId).toBe('playground');
    expect(state.stage).toBe('demolition');
    expect(state.padFlat).toBe(false);
    expect(state.unsafeBlocks).toHaveLength(6);
    expect(state.debris).toHaveLength(6);
    expect(state.pieces).toHaveLength(4);
    expect(getRemainingUnsafeBlocks(state)).toBe(6);
    expect(getRemainingDebris(state)).toBe(6);
    expect(getPlacedPieceCount(state)).toBe(0);

    setActiveVehicle(state, 'crane');
    expect(state.activeVehicle).toBe('crane');
    setActiveVehicle(state, 'bulldozer');
    expect(state.activeVehicle).toBe('bulldozer');
  });

  it('demolishes all 6 unsafe blocks with Excavator auto-drive and bouncy tumbling physics', () => {
    const state = createConstructionState({ toddlerAssist: true });

    // Excavator starts far from (0,0), so first dig sets auto-drive target
    const firstDig = triggerExcavatorDig(state);
    expect(firstDig.excavatorHitCount).toBe(0);
    expect(state.excavator.autoTarget).not.toBeNull();

    // Stepping advances excavator into strike range and knocks down blocks with upward bounce
    const afterDrive = stepFor(state, 1.5);
    expect(afterDrive.excavatorHitCount).toBeGreaterThan(0);
    expect(afterDrive.blockLandedCount).toBeGreaterThan(0);
    expect(getRemainingUnsafeBlocks(state)).toBeLessThan(6);

    // Finish remaining blocks
    const restEarned = demolishAllWithExcavator(state);
    const allEarned = [...afterDrive.newlyEarnedStars, ...restEarned];

    expect(getRemainingUnsafeBlocks(state)).toBe(0);
    expect(allEarned).toContain(CONSTRUCTION_STAR_IDS.EXCAVATOR);
    expect(state.earnedStarIds).toContain(CONSTRUCTION_STAR_IDS.EXCAVATOR);
    expect(state.stage).toBe('clearing');

    // Knocked blocks finish fading and clear cleanly
    stepFor(state, 1.5);
    expect(state.unsafeBlocks.every((b) => b.cleared)).toBe(true);
  });

  it('drives vehicles manually via joystick input and supports manual dig without toddler assist', () => {
    const state = createConstructionState({ toddlerAssist: false });
    const startX = state.excavator.x;
    const startZ = state.excavator.z;

    // Drive northeast toward (0,0)
    setJoystickInput(state, 0.85, -0.55, true);
    stepFor(state, 1.0);
    expect(state.excavator.x).toBeGreaterThan(startX + 1.5);
    expect(state.excavator.z).toBeLessThan(startZ - 0.8);

    // Manual dig in range knocks down blocks
    setJoystickInput(state, 0, 0, false);
    const digEv = triggerExcavatorDig(state);
    expect(digEv.excavatorHitCount).toBeGreaterThan(0);
  });

  it('pushes all 6 debris items into the dump chute, flattens the pad, and awards build-bulldozer', () => {
    const state = createConstructionState({ toddlerAssist: true });
    demolishAllWithExcavator(state);
    expect(state.stage).toBe('clearing');

    const earned = clearAllWithBulldozer(state);
    expect(getRemainingDebris(state)).toBe(0);
    expect(state.debris.every((d) => d.inDump && d.cleared)).toBe(true);
    expect(state.padFlat).toBe(true);
    expect(earned).toContain(CONSTRUCTION_STAR_IDS.BULLDOZER);
    expect(state.stage).toBe('building');
  });

  it('allows manual bulldozer blade pushing directly toward the dump chute', () => {
    const state = createConstructionState({ toddlerAssist: false });
    setActiveVehicle(state, 'bulldozer');

    // Position bulldozer right behind deb-2 (1.5, 0.2) facing the dump chute (-4.8, -0.4)
    const target = state.debris.find((d) => d.id === 'deb-2')!;
    const dx = SITE_LAYOUT.dumpChute.x - target.x;
    const dz = SITE_LAYOUT.dumpChute.z - target.z;
    const len = Math.hypot(dx, dz);
    state.bulldozer.x = target.x - (dx / len) * 1.25;
    state.bulldozer.z = target.z - (dz / len) * 1.25;
    state.bulldozer.heading = Math.atan2(dx, dz);

    setJoystickInput(state, dx / len, dz / len, true);
    const ev = stepFor(state, 2.2);
    expect(target.inDump).toBe(true);
    expect(ev.debrisDumpedCount).toBeGreaterThanOrEqual(1);
  });

  it('triggers foundation wobble when Crane tries dropping onto unflattened pad, then builds cleanly once flat', () => {
    const state = createConstructionState({ toddlerAssist: true });

    // Pick up foundation piece with crane while pad is still rocky/unflattened
    triggerCraneAction(state);
    const pickEv = stepFor(state, 2.5);
    expect(pickEv.cranePickedPiece).toBe('foundation');
    expect(state.crane.carryingPieceId).toBe('foundation');

    // Try dropping onto unflattened pad -> triggers uneven wobble, piece stays safe on hook
    triggerCraneAction(state);
    const dropAttemptEv = stepFor(state, 2.5);
    expect(dropAttemptEv.foundationTestResult).toBe('uneven');
    expect(state.testedUnevenFoundation).toBe(true);
    expect(state.crane.carryingPieceId).toBe('foundation');
    expect(getPlacedPieceCount(state)).toBe(0);

    // Flatten the pad with bulldozer
    clearAllWithBulldozer(state);
    expect(state.padFlat).toBe(true);

    // Switch back to crane and drop the carried foundation onto the now-flat pad
    setActiveVehicle(state, 'crane');
    triggerCraneAction(state);
    const flatDropEv = stepFor(state, 2.5);
    expect(flatDropEv.cranePlacedPiece).toBe('foundation');
    expect(flatDropEv.foundationTestResult).toBe('flat');
    expect(state.testedFlatFoundation).toBe(true);
    expect(flatDropEv.newlyEarnedStars).toContain(CONSTRUCTION_STAR_IDS.FOUNDATION_TEST);
    expect(getPlacedPieceCount(state)).toBe(1);
  });

  it('controls crane boomAngle and trolleyRadius via joystick and builds all 4 pieces in order', () => {
    const state = createConstructionState({ toddlerAssist: true });
    demolishAllWithExcavator(state);
    clearAllWithBulldozer(state);

    // Test manual joystick movement on crane
    setActiveVehicle(state, 'crane');
    const prevAngle = state.crane.boomAngle;
    const prevRadius = state.crane.trolleyRadius;
    setJoystickInput(state, -0.9, -0.7, true);
    stepFor(state, 0.5);
    expect(state.crane.boomAngle).toBeLessThan(prevAngle);
    expect(state.crane.trolleyRadius).toBeLessThan(prevRadius);
    const hookPos = getCraneHookWorldPosition(state.crane);
    expect(Number.isFinite(hookPos.x)).toBe(true);
    expect(Number.isFinite(hookPos.z)).toBe(true);
    setJoystickInput(state, 0, 0, false);

    // Complete full 4-piece build via Toddler Assist
    const { earned, completedProjectId } = buildActiveProjectWithCrane(state);
    expect(state.pieces.map((p) => (p.placed ? p.id : null))).toEqual([...BUILDING_PIECE_ORDER]);
    expect(completedProjectId).toBe('playground');
    expect(state.completedProjects).toEqual(['playground']);
    expect(state.stage).toBe('complete');
    expect(earned).toContain(CONSTRUCTION_STAR_IDS.CRANE);
  });

  it('completes all 3 unique city projects and awards exp-three-projects', () => {
    const state = createConstructionState({ toddlerAssist: true });
    const allEarned: string[] = [];

    for (let idx = 0; idx < CONSTRUCTION_PROJECT_ORDER.length; idx++) {
      allEarned.push(...demolishAllWithExcavator(state));
      allEarned.push(...clearAllWithBulldozer(state));
      const buildRes = buildActiveProjectWithCrane(state);
      allEarned.push(...buildRes.earned);

      if (idx < CONSTRUCTION_PROJECT_ORDER.length - 1) {
        const nextId = advanceToNextProject(state);
        expect(nextId).toBe(CONSTRUCTION_PROJECT_ORDER[idx + 1]);
        expect(state.stage).toBe('demolition');
        expect(state.padFlat).toBe(false);
      }
    }

    expect(state.completedProjects).toEqual([
      'playground',
      'science-tower',
      'windmill-park',
    ]);
    expect(allEarned).toContain(CONSTRUCTION_STAR_IDS.THREE_PROJECTS);
    expect(state.earnedStarIds).toContain(CONSTRUCTION_STAR_IDS.THREE_PROJECTS);
  });

  it('runs Foundation Experiment via explicit/auto toggle even after flattening the pad', () => {
    const state = createConstructionState();
    demolishAllWithExcavator(state);
    clearAllWithBulldozer(state);
    expect(state.padFlat).toBe(true);

    // First auto trigger tests flat pad
    const ev1 = triggerFoundationTest(state, 'auto');
    expect(ev1.foundationTestResult).toBe('flat');
    expect(state.testedFlatFoundation).toBe(true);
    expect(ev1.newlyEarnedStars).not.toContain(CONSTRUCTION_STAR_IDS.FOUNDATION_TEST);

    // Second auto trigger runs uneven comparison patch so player is never soft-locked
    const ev2 = triggerFoundationTest(state, 'auto');
    expect(ev2.foundationTestResult).toBe('uneven');
    expect(state.testedUnevenFoundation).toBe(true);
    expect(ev2.newlyEarnedStars).toContain(CONSTRUCTION_STAR_IDS.FOUNDATION_TEST);

    // Stepping clears visual timer cleanly
    stepFor(state, 2.5);
    expect(state.activeFoundationTest).toBeNull();
  });

  it('runs Crane Load Balance Experiment contrasting light crate vs heavy steel beam with counterweight shift', () => {
    const state = createConstructionState();

    // 1. Lift Light Crate
    triggerCraneLoadTest(state, 'light');
    const lightMid = stepFor(state, 0.7);
    expect(lightMid.craneLoadResult).toBe('light');
    expect(state.testedLightLoad).toBe(true);
    expect(state.crane.counterweightOffset).toBeLessThan(0.35);
    expect(lightMid.newlyEarnedStars).not.toContain(CONSTRUCTION_STAR_IDS.CRANE_LOAD);
    stepFor(state, 0.8);
    expect(state.crane.loadTestActive).toBeNull();

    // 2. Lift Heavy Steel Beam -> counterweight slides back strongly & boom flexes slightly
    triggerCraneLoadTest(state, 'heavy');
    const heavyMid = stepFor(state, 1.05);
    expect(state.crane.counterweightOffset).toBeGreaterThan(0.65);
    expect(state.crane.boomFlexDeg).toBeGreaterThan(1.2);
    expect(heavyMid.craneLoadResult).toBe('heavy');
    expect(state.testedHeavyLoad).toBe(true);
    expect(heavyMid.newlyEarnedStars).toContain(CONSTRUCTION_STAR_IDS.CRANE_LOAD);

    // Stepping after completion relaxes counterweight & boom back to neutral
    stepFor(state, 1.5);
    expect(state.crane.loadTestActive).toBeNull();
    expect(state.crane.counterweightOffset).toBeLessThan(0.15);

    // Switching projects preserves earned stars & completed projects
    switchProject(state, 'science-tower', true);
    expect(state.earnedStarIds).toContain(CONSTRUCTION_STAR_IDS.CRANE_LOAD);
  });
});
