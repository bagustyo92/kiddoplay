import { describe, expect, it } from 'vitest';
import { getZoneStars } from '../catalog';
import {
  CABIN_BOUNDS,
  SLEEP_BAG_POS,
  SPACE_STATION_STAR_IDS,
  TREADMILL_POS,
  activateCupolaView,
  activateRadarConsole,
  activateSleepBag,
  activateTreadmill,
  applyAstronautImpulse,
  attractBubblesTogether,
  catchFoodBite,
  createSpaceStationState,
  dispenseSpaceFood,
  dispenseWaterBubbles,
  dockNextCargoCrate,
  exitCupolaView,
  guideCrateToSlot,
  hasGiantWaterBubble,
  launchMiniSatellite,
  moveCargoCrate,
  nudgeBubble,
  resetCargoMission,
  setAstronautFloatTarget,
  slurpGiantBubble,
  stepAdjacentModule,
  stepAstronautFloat,
  stepSpaceStation,
  stepWaterBubbles,
  switchModule,
  type WaterBubble,
} from './spaceStationLogic';

describe('spaceStationLogic', () => {
  it('matches all 6 Space Station star IDs defined in catalog.ts', () => {
    const catalogIds = getZoneStars('space-station').map((s) => s.id).sort();
    const logicIds = [...SPACE_STATION_STAR_IDS].sort();
    expect(catalogIds).toEqual(logicIds);
    expect(catalogIds).toHaveLength(6);
  });

  it('switches modules cleanly via switchModule and cyclic hatch stepping while preserving progress', () => {
    const state = createSpaceStationState();
    expect(state.activeModule).toBe('core');

    // Step forward through Core -> Manned -> Cargo -> Core
    expect(stepAdjacentModule(state, 'next')).toBe('manned');
    expect(state.activeModule).toBe('manned');
    expect(state.astronaut.x).toBeLessThan(0);

    expect(stepAdjacentModule(state, 'next')).toBe('cargo');
    expect(stepAdjacentModule(state, 'next')).toBe('core');

    // Step backward Core -> Cargo -> Manned
    expect(stepAdjacentModule(state, 'prev')).toBe('cargo');
    expect(state.astronaut.x).toBeGreaterThan(0);
    expect(stepAdjacentModule(state, 'prev')).toBe('manned');

    // Progress survives module switches
    activateRadarConsole(state);
    expect(switchModule(state, 'core')).toBe(true);
    expect(switchModule(state, 'core')).toBe(false);
    expect(state.mannedDidRadar).toBe(true);
  });

  it('simulates zero-G astronaut float physics with 0.96 damping, target thrusters, and soft wall bounce', () => {
    const state = createSpaceStationState();

    // Direct impulse damps at 0.96 per 60Hz tick
    applyAstronautImpulse(state, 2.0, 0);
    expect(state.astronaut.vx).toBeCloseTo(2.0, 5);
    stepAstronautFloat(state, 1 / 60, CABIN_BOUNDS);
    expect(state.astronaut.vx).toBeCloseTo(2.0 * 0.96, 4);
    expect(state.astronaut.x).toBeGreaterThan(0);
    expect(Math.abs(state.astronaut.tilt)).toBeGreaterThan(0);

    // Wall bounce keeps astronaut within CABIN_BOUNDS and reverses velocity softly
    state.astronaut.x = CABIN_BOUNDS.maxX - 0.01;
    state.astronaut.vx = 3.0;
    stepAstronautFloat(state, 1 / 60, CABIN_BOUNDS);
    expect(state.astronaut.x).toBeLessThanOrEqual(CABIN_BOUNDS.maxX);
    expect(state.astronaut.vx).toBeLessThan(0);

    // Floor & ceiling bounce
    state.astronaut.y = CABIN_BOUNDS.minY + 0.01;
    state.astronaut.vy = -2.5;
    stepAstronautFloat(state, 1 / 60, CABIN_BOUNDS);
    expect(state.astronaut.y).toBeGreaterThanOrEqual(CABIN_BOUNDS.minY);
    expect(state.astronaut.vy).toBeGreaterThan(0);

    // Smooth float-to-target thruster navigation
    setAstronautFloatTarget(state, -1.5, 0.8);
    expect(state.astronaut.targetX).toBe(-1.5);
    expect(state.astronaut.targetY).toBe(0.8);
    for (let i = 0; i < 160; i++) {
      stepAstronautFloat(state, 1 / 60, CABIN_BOUNDS);
    }
    expect(Math.hypot(state.astronaut.x - -1.5, state.astronaut.y - 0.8)).toBeLessThan(0.3);
  });

  it('awards space-core-routine only after completing both sleep bag and treadmill in Core Cabin', () => {
    const state = createSpaceStationState();

    // Sleep alone does not award yet
    const s1 = activateSleepBag(state);
    expect(state.coreDidSleep).toBe(true);
    expect(state.coreDidExercise).toBe(false);
    expect(state.astronaut.activity).toBe('sleep');
    expect(s1).toEqual([]);

    // Floating away exits sleep activity smoothly
    setAstronautFloatTarget(state, 0, 0);
    expect(state.astronaut.activity).toBe('floating');

    // Treadmill completes Core Routine
    const s2 = activateTreadmill(state);
    expect(state.coreDidExercise).toBe(true);
    expect(state.astronaut.activity).toBe('treadmill');
    expect(s2).toEqual(['space-core-routine']);

    // Idempotent on repeat
    expect(activateSleepBag(state)).toEqual([]);
    expect(activateTreadmill(state)).toEqual([]);
  });

  it('auto-triggers Core Cabin sleep bag and treadmill when floating inside proximity', () => {
    const state = createSpaceStationState();
    state.astronaut.x = SLEEP_BAG_POS.x + 0.1;
    state.astronaut.y = SLEEP_BAG_POS.y;
    const ev1 = stepSpaceStation(state, 1 / 60);
    expect(ev1.enteredActivity).toBe('sleep');
    expect(state.coreDidSleep).toBe(true);

    // Move astronaut toward treadmill
    setAstronautFloatTarget(state, TREADMILL_POS.x, TREADMILL_POS.y);
    // Advance past cooldown and reach treadmill
    state.astronaut.activityCooldown = 0;
    state.astronaut.x = TREADMILL_POS.x - 0.1;
    state.astronaut.y = TREADMILL_POS.y;
    const ev2 = stepSpaceStation(state, 1 / 60);
    expect(ev2.enteredActivity).toBe('treadmill');
    expect(ev2.newlyEarnedStars).toEqual(['space-core-routine']);
  });

  it('merges water bubbles with exact volume conservation rNew = cbrt(r1^3 + r2^3)', () => {
    const r1 = 0.2;
    const r2 = 0.3;
    const bubbles: WaterBubble[] = [
      { id: 1, x: -0.15, y: 0, z: 0, vx: 0.4, vy: 0, radius: r1, wobble: 0, absorbedCount: 1 },
      { id: 2, x: 0.15, y: 0, z: 0, vx: -0.4, vy: 0, radius: r2, wobble: 0, absorbedCount: 1 },
    ];

    const res = stepWaterBubbles(bubbles, 1 / 60, CABIN_BOUNDS);
    expect(res.mergeCountDelta).toBe(1);
    expect(res.bubbles).toHaveLength(1);
    expect(res.bubbles[0].radius).toBeCloseTo(Math.cbrt(r1 ** 3 + r2 ** 3), 6);
    expect(res.bubbles[0].absorbedCount).toBe(2);
    expect(res.bubbles[0].wobble).toBe(1);
  });

  it('dispenses 6-8 water bubbles, attracts/nudges them to merge 4+ droplets, and awards exp-water-bubbles', () => {
    const state = createSpaceStationState();
    const spawned = dispenseWaterBubbles(state, 7);
    expect(spawned).toHaveLength(7);

    // Clamps requested count to [6, 8]
    expect(dispenseWaterBubbles(state, 3)).toHaveLength(6);
    expect(dispenseWaterBubbles(state, 12)).toHaveLength(8);

    // Fresh 7 droplets
    dispenseWaterBubbles(state, 7);
    const firstId = state.waterBubbles[0].id;
    expect(nudgeBubble(state, firstId, 0.5, -0.2)).toBe(true);
    expect(nudgeBubble(state, 9999, 1, 1)).toBe(false);

    // Partial merge of only 2 droplets must NOT award exp-water-bubbles yet
    const twoOnly: WaterBubble[] = [
      { id: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, radius: 0.17, wobble: 0, absorbedCount: 1 },
      { id: 2, x: 0.1, y: 0, z: 0, vx: 0, vy: 0, radius: 0.17, wobble: 0, absorbedCount: 1 },
    ];
    state.waterBubbles = twoOnly;
    const partial = stepSpaceStation(state, 1 / 60);
    expect(state.waterMergeCount).toBe(1);
    expect(partial.newlyEarnedStars).toEqual([]);
    expect(hasGiantWaterBubble(state)).toBe(false);

    // Dispense 7 droplets and attract them together until a giant sphere forms
    dispenseWaterBubbles(state, 7);
    let earnedWaterStar = false;
    for (let step = 0; step < 200; step++) {
      if (step % 10 === 0) {
        attractBubblesTogether(state);
      }
      const ev = stepSpaceStation(state, 1 / 60);
      if (ev.newlyEarnedStars.includes('exp-water-bubbles')) {
        earnedWaterStar = true;
      }
      if (state.waterBubbles.length === 1) break;
    }

    expect(state.waterBubbles.length).toBeLessThanOrEqual(2);
    expect(hasGiantWaterBubble(state)).toBe(true);
    expect(earnedWaterStar).toBe(true);
    expect(state.earnedStarIds).toContain('exp-water-bubbles');

    // Astronaut can slurp the giant bubble
    const slurpRes = slurpGiantBubble(state);
    expect(slurpRes.slurped).toBe(true);
    expect(state.waterSlurpCount).toBe(1);
  });

  it('handles Manned Spacecraft floating food catching, radar console, and Cupola Earth stars', () => {
    const state = createSpaceStationState();
    switchModule(state, 'manned');

    // 5 floating snack bites spawn
    const bites = dispenseSpaceFood(state);
    expect(bites).toHaveLength(5);

    // Catching 2 bites is not enough yet
    expect(catchFoodBite(state, bites[0].id).newlyEarnedStars).toEqual([]);
    expect(catchFoodBite(state, bites[1].id).newlyEarnedStars).toEqual([]);
    expect(state.mannedDidEat).toBe(false);

    // Catching 3rd bite via astronaut proximity awards exp-floating-food
    state.astronaut.x = bites[2].x;
    state.astronaut.y = bites[2].y;
    const eatStep = stepSpaceStation(state, 1 / 60);
    expect(eatStep.caughtFoodBiteIds).toContain(bites[2].id);
    expect(state.mannedDidEat).toBe(true);
    expect(eatStep.newlyEarnedStars).toContain('exp-floating-food');
    expect(state.earnedStarIds).not.toContain('space-manned-work');

    // Activating radar console completes space-manned-work
    const radarStars = activateRadarConsole(state);
    expect(state.mannedDidRadar).toBe(true);
    expect(state.radarPingTimer).toBeGreaterThan(0);
    expect(radarStars).toEqual(['space-manned-work']);

    // Cupola panoramic window awards exp-cupola-earth
    const cupolaRes = activateCupolaView(state);
    expect(state.cupolaZoomed).toBe(true);
    expect(state.cupolaViewed).toBe(true);
    expect(state.cupolaAuroraTimer).toBeGreaterThan(0);
    expect(cupolaRes.newlyEarnedStars).toEqual(['exp-cupola-earth']);

    exitCupolaView(state);
    expect(state.cupolaZoomed).toBe(false);
  });

  it('handles Cargo Spacecraft magnetic crate docking (drag & Toddler Assist) and satellite launch', () => {
    const state = createSpaceStationState();
    switchModule(state, 'cargo');

    expect(state.cargoCrates).toHaveLength(3);
    expect(state.cargoCrates.map((c) => c.id)).toEqual(['blue', 'orange', 'mint']);

    // Standard vs Toddler Assist snap radius check
    const blueCrate = state.cargoCrates.find((c) => c.id === 'blue')!;
    const farDrag = moveCargoCrate(state, 'blue', blueCrate.slotX + 0.72, blueCrate.slotY, false);
    expect(farDrag.docked).toBe(false);

    // Same offset snaps with toddlerAssist = true (0.85 radius)
    const toddlerSnap = moveCargoCrate(state, 'blue', blueCrate.slotX + 0.72, blueCrate.slotY, true);
    expect(toddlerSnap.docked).toBe(true);
    expect(blueCrate.docked).toBe(true);

    // 1-tap guideCrateToSlot animates orange crate smoothly into slot
    expect(guideCrateToSlot(state, 'orange').started).toBe(true);
    for (let i = 0; i < 60; i++) {
      stepSpaceStation(state, 1 / 60);
    }
    expect(state.cargoCrates.find((c) => c.id === 'orange')!.docked).toBe(true);
    expect(state.cargoUnloaded).toBe(false);

    // Dock final mint crate
    const lastDock = dockNextCargoCrate(state);
    expect(lastDock.dockedId).toBe('mint');
    expect(state.cargoUnloaded).toBe(true);
    expect(lastDock.newlyEarnedStars).toEqual([]); // Satellite not launched yet

    // Launch mini-satellite -> completes space-cargo-mission
    const satRes = launchMiniSatellite(state);
    expect(satRes.launched).toBe(true);
    expect(state.satelliteLaunched).toBe(true);
    expect(satRes.newlyEarnedStars).toEqual(['space-cargo-mission']);

    // Advance launch progress animation
    for (let i = 0; i < 180; i++) {
      stepSpaceStation(state, 1 / 60);
    }
    expect(state.satelliteLaunchProgress).toBeCloseTo(1, 3);

    // Reset allows replay while preserving earned stars
    resetCargoMission(state);
    expect(state.cargoUnloaded).toBe(false);
    expect(state.satelliteLaunched).toBe(false);
    expect(state.earnedStarIds).toContain('space-cargo-mission');
  });

  it('handles edge cases: bubble wall bounds, slurp guard, satellite-first cargo star order, and Cupola exit on switch', () => {
    const state = createSpaceStationState();

    // Slurp fails before giant sphere exists
    dispenseWaterBubbles(state, 6);
    expect(slurpGiantBubble(state).slurped).toBe(false);

    // Water bubble bounces cleanly inside bounds and reports survivorId/absorbedId on merge
    const edgeBubbles: WaterBubble[] = [
      {
        id: 10,
        x: CABIN_BOUNDS.maxX - 0.1,
        y: 0,
        z: 0,
        vx: 2.0,
        vy: 0,
        radius: 0.2,
        wobble: 0,
        absorbedCount: 1,
      },
      {
        id: 11,
        x: CABIN_BOUNDS.maxX - 0.35,
        y: 0,
        z: 0,
        vx: 2.0,
        vy: 0,
        radius: 0.2,
        wobble: 0,
        absorbedCount: 1,
      },
    ];
    const edgeRes = stepWaterBubbles(edgeBubbles, 1 / 60, CABIN_BOUNDS);
    expect(edgeRes.mergeCountDelta).toBe(1);
    expect(edgeRes.mergedEvents[0].survivorId).toBe(10);
    expect(edgeRes.mergedEvents[0].absorbedId).toBe(11);
    expect(edgeRes.bubbles[0].x).toBeLessThanOrEqual(CABIN_BOUNDS.maxX - edgeRes.bubbles[0].radius);

    // Cupola zoom resets automatically when switching modules
    activateCupolaView(state);
    expect(state.cupolaZoomed).toBe(true);
    switchModule(state, 'cargo');
    expect(state.cupolaZoomed).toBe(false);

    // Launching satellite BEFORE docking cargo still waits for all 3 crates to award space-cargo-mission
    expect(launchMiniSatellite(state).newlyEarnedStars).toEqual([]);
    expect(dockNextCargoCrate(state).newlyEarnedStars).toEqual([]);
    expect(dockNextCargoCrate(state).newlyEarnedStars).toEqual([]);
    expect(dockNextCargoCrate(state).newlyEarnedStars).toEqual(['space-cargo-mission']);
  });
});
