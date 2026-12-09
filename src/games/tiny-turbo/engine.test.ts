import { describe, expect, it } from 'vitest';
import {
  BASE_PLAYER_SPEED,
  buildTrack,
  createRaceState,
  isOpenEdgeAt,
  sampleTrackAt,
  stepRace,
  toWorld,
  ZERO_INPUT,
} from './engine';
import { getTurboLevel, TURBO_LEVELS } from './levels';
import type { TurboInput, TurboRaceEvent, TurboRaceState } from './types';

function makeOpts(overrides: Partial<Parameters<typeof createRaceState>[1]> = {}) {
  return {
    profileId: 'dino' as const,
    difficulty: 'arcade' as const,
    carId: 'classic',
    paintId: 'sunny-red',
    trailId: 'rainbow',
    seed: 42,
    ...overrides,
  };
}

function advance(
  state: TurboRaceState,
  seconds: number,
  input: Partial<TurboInput> = {},
  dt = 1 / 60
): TurboRaceEvent[] {
  const fullInput: TurboInput = { ...ZERO_INPUT, ...input };
  const allEvents: TurboRaceEvent[] = [];
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    allEvents.push(...stepRace(state, dt, fullInput));
  }
  return allEvents;
}

describe('Tiny Turbo track spline & stage placements', () => {
  it('builds valid tracks for all 16 stages with finish line past all items and challenges from Stage 1', () => {
    expect(TURBO_LEVELS).toHaveLength(16);
    const stage1 = getTurboLevel(1);
    expect(stage1.hazards.some((h) => h.kind === 'roadblock')).toBe(true);
    expect(stage1.goos.length).toBeGreaterThanOrEqual(2);
    expect(stage1.hazards.length).toBeGreaterThanOrEqual(5);

    for (const lvl of TURBO_LEVELS) {
      const state = createRaceState(lvl, makeOpts());
      expect(state.track.length).toBeGreaterThan(1500);
      expect(state.finishS).toBeLessThan(state.track.length);
      for (const coin of lvl.coins) {
        expect(coin.s).toBeLessThan(state.finishS);
      }
      for (const ramp of lvl.ramps) {
        expect(ramp.s + ramp.length).toBeLessThan(state.finishS);
      }
      for (const h of lvl.hazards) {
        expect(h.s).toBeLessThan(state.finishS);
      }
      for (const oe of lvl.openEdges) {
        expect(oe.sEnd).toBeLessThan(state.finishS);
      }
    }
  });

  it('turns right for positive curvature and maintains unit tangent/right vectors', () => {
    const track = buildTrack(getTurboLevel(1));
    const s0 = sampleTrackAt(track, 0);
    expect(s0.x).toBeCloseTo(0, 5);
    expect(s0.z).toBeCloseTo(0, 5);
    expect(s0.tz).toBeCloseTo(1, 5);
    expect(s0.rx).toBeCloseTo(-1, 5);

    const midTurn = sampleTrackAt(track, 250);
    expect(midTurn.curvature).toBeGreaterThan(0);
    expect(midTurn.yaw).toBeLessThan(0);
    expect(midTurn.bank).toBeGreaterThan(0);
    expect(Math.hypot(midTurn.tx, midTurn.ty, midTurn.tz)).toBeCloseTo(1, 5);
    expect(Math.hypot(midTurn.rx, midTurn.ry, midTurn.rz)).toBeCloseTo(1, 5);

    const rightEdge = toWorld(track, 250, 4, 0);
    const center = toWorld(track, 250, 0, 0);
    expect(rightEdge.y).toBeLessThan(center.y);
  });

  it('extrapolates cleanly before 0 and past track.length', () => {
    const track = buildTrack(getTurboLevel(1));
    const before = sampleTrackAt(track, -10);
    expect(before.z).toBeCloseTo(-10, 4);
    const after = sampleTrackAt(track, track.length + 20);
    const end = sampleTrackAt(track, track.length);
    const dist = Math.hypot(after.x - end.x, after.z - end.z);
    expect(dist).toBeCloseTo(20, 3);
  });
});

describe('Tiny Turbo race engine & difficulty tiers', () => {
  it('runs 3-2-1-GO countdown and starts racing', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts());
    expect(state.phase).toBe('countdown');
    const evs = advance(state, 3.1);
    const beats = evs.filter((e) => e.type === 'countdown').map((e) => e.value);
    expect(beats).toEqual([3, 2, 1]);
    expect(evs.some((e) => e.type === 'go')).toBe(true);
    expect(state.phase).toBe('racing');
    expect(state.player.speed).toBeGreaterThan(15);
  });

  it('auto-accelerates in Toddler & Arcade, and uses Hold-to-Boost in Pro', () => {
    const arcadeState = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(arcadeState, 3.05);
    advance(arcadeState, 1.5, { throttleHeld: false });
    expect(arcadeState.player.speed).toBeGreaterThan(BASE_PLAYER_SPEED * 0.9);

    const proIdle = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'pro' }));
    advance(proIdle, 3.05);
    advance(proIdle, 2.0, { throttleHeld: false });
    expect(proIdle.player.speed).toBeGreaterThan(BASE_PLAYER_SPEED * 0.45);
    expect(proIdle.player.speed).toBeLessThan(BASE_PLAYER_SPEED * 0.68);

    const proHeld = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'pro' }));
    advance(proHeld, 3.05);
    advance(proHeld, 2.0, { throttleHeld: true });
    expect(proHeld.player.speed).toBeGreaterThan(BASE_PLAYER_SPEED);
  });

  it('slows player noticeably when scraping guardrails in Arcade', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(state, 3.05);
    state.player.speed = 42;
    state.player.s = 90;
    const evs = advance(state, 1.0, { steerAxis: 1 });
    expect(evs.some((e) => e.type === 'wall_bounce')).toBe(true);
    expect(state.player.speed).toBeLessThan(38);
  });

  it('launches airborne over ramps and lands with squash impact', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts());
    advance(state, 3.05);
    const ramp = state.ramps[0];
    state.player.s = ramp.s - 2;
    state.player.u = ramp.u;
    state.player.targetU = ramp.u;
    state.player.speed = 42;

    const evs = advance(state, 1.5);
    expect(evs.some((e) => e.type === 'ramp' && e.racerId === 'player')).toBe(true);
    expect(evs.some((e) => e.type === 'land' && e.racerId === 'player')).toBe(true);
  });

  it('penalizes medium hazards with spin-out, coin drop, and turbo charge loss', () => {
    const slowState = createRaceState(getTurboLevel(5), makeOpts({ difficulty: 'toddler' }));
    const fastState = createRaceState(getTurboLevel(5), makeOpts({ difficulty: 'arcade' }));
    advance(slowState, 1.0);
    advance(fastState, 1.0);
    expect(slowState.hazardClock).toBeCloseTo(fastState.hazardClock * 0.5, 4);

    advance(fastState, 2.1);
    const roller = fastState.hazards.find((h) => h.kind === 'rolling_ball')!;
    fastState.coinsCollected = 10;
    fastState.turboCharge = 60;
    fastState.player.s = roller.s;
    fastState.player.u = roller.u;
    fastState.player.targetU = roller.u;
    fastState.player.speed = 42;

    const evs = stepRace(fastState, 1 / 60, ZERO_INPUT);
    expect(evs.some((e) => e.type === 'hazard_hit' && e.racerId === 'player')).toBe(true);
    expect(evs.some((e) => e.type === 'coin_drop' && e.lost === 3)).toBe(true);
    expect(fastState.coinsCollected).toBe(7);
    expect(fastState.turboCharge).toBe(35);
    expect(fastState.player.spinTimer).toBeGreaterThan(0.9);
    expect(fastState.player.speed).toBeLessThan(18);
  });

  it('triggers Cloud Rescue Respawn behind nearest rival on roadblock hit and restarts from 0 speed', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(state, 3.05);
    const rb = state.hazards.find((h) => h.kind === 'roadblock')!;
    state.coinsCollected = 12;
    state.turboCharge = 80;
    state.player.s = rb.s;
    state.player.u = rb.u;
    state.player.targetU = rb.u;
    state.player.speed = 42;
    // Place a rival 20m behind the player
    state.rivals[0].s = rb.s - 20;

    const evs = stepRace(state, 1 / 60, ZERO_INPUT);
    const rescue = evs.find((e) => e.type === 'cloud_rescue' && e.racerId === 'player');
    expect(rescue).toBeDefined();
    expect(state.player.rescueTimer).toBeGreaterThan(1.0);
    expect(state.player.rescueTargetS).toBeLessThan(state.rivals[0].s);
    expect(state.coinsCollected).toBe(9);
    expect(state.turboCharge).toBeLessThanOrEqual(46);
    expect(state.turboCharge).toBeGreaterThanOrEqual(44);

    // Finish the rescue flight -> lands at speed 0 with 2s invulnerability
    advance(state, 1.5);
    expect(state.player.rescueTimer).toBe(0);
    expect(state.player.invulnTimer).toBeGreaterThan(1.5);
    expect(state.player.speed).toBeLessThan(8);
  });

  it('uses active Turbo as a strategic shield break against roadblocks instead of Cloud Rescue', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(state, 3.05);
    const rb = state.hazards.find((h) => h.kind === 'roadblock')!;
    state.player.turboTimer = 2.0;
    state.player.s = rb.s;
    state.player.u = rb.u;
    state.player.targetU = rb.u;
    state.player.speed = 55;

    const evs = stepRace(state, 1 / 60, ZERO_INPUT);
    expect(evs.some((e) => e.type === 'shield_break' && e.racerId === 'player')).toBe(true);
    expect(evs.some((e) => e.type === 'cloud_rescue')).toBe(false);
    expect(state.player.turboTimer).toBe(0);
    expect(state.player.rescueTimer).toBe(0);
  });

  it('triggers Cloud Rescue when driving off Open-Edge bridges in Arcade, while Toddler keeps guardrails', () => {
    const stage5 = getTurboLevel(5);
    const oe = stage5.openEdges[0];
    expect(oe).toBeDefined();

    const toddler = createRaceState(stage5, makeOpts({ difficulty: 'toddler' }));
    expect(isOpenEdgeAt(toddler, oe.sStart + 10, 1)).toBe(false);

    const arcade = createRaceState(stage5, makeOpts({ difficulty: 'arcade' }));
    expect(isOpenEdgeAt(arcade, oe.sStart + 10, 1)).toBe(true);
    advance(arcade, 3.05);
    const sample = sampleTrackAt(arcade.track, oe.sStart + 15);
    arcade.player.s = oe.sStart + 15;
    arcade.player.u = sample.halfWidth + 0.6;
    arcade.player.targetU = sample.halfWidth + 1.5;

    const evs = stepRace(arcade, 1 / 60, ZERO_INPUT);
    expect(evs.some((e) => e.type === 'cloud_rescue' && e.reason === 'fall')).toBe(true);
  });

  it('triggers Cloud Rescue on slammed smash_hammer when slamState >= 0.82', () => {
    const stage5 = getTurboLevel(5);
    const state = createRaceState(stage5, makeOpts({ difficulty: 'arcade' }));
    advance(state, 3.05);
    const hammer = state.hazards.find((h) => h.kind === 'smash_hammer')!;
    expect(hammer).toBeDefined();

    // Advance hazardClock until hammer slams down
    let safety = 0;
    while (hammer.slamState < 0.85 && safety < 400) {
      stepRace(state, 1 / 60, ZERO_INPUT);
      safety++;
    }
    expect(hammer.slamState).toBeGreaterThanOrEqual(0.82);

    state.player.s = hammer.s;
    state.player.u = hammer.u;
    state.player.targetU = hammer.u;
    const evs = stepRace(state, 1 / 60, ZERO_INPUT);
    expect(evs.some((e) => e.type === 'cloud_rescue' && e.reason === 'hammer')).toBe(true);
  });

  it('enforces Top 3 to pass normal stages and 1st place to pass Boss stages in Arcade', () => {
    // Normal stage 4th place -> failed (0 stars, keeps road coins)
    const normal = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(normal, 3.05);
    normal.coinsCollected = 17;
    for (const r of normal.rivals) {
      r.s = normal.finishS + 5;
    }
    normal.player.s = normal.finishS - 1;
    advance(normal, 0.2);
    expect(normal.phase).toBe('finished');
    expect(normal.result!.place).toBe(4);
    expect(normal.result!.passed).toBe(false);
    expect(normal.result!.stars).toBe(0);
    expect(normal.result!.coins).toBe(17);

    // Boss stage 2nd place -> failed (must beat boss in 1st!)
    const bossFail = createRaceState(getTurboLevel(4), makeOpts({ difficulty: 'arcade' }));
    advance(bossFail, 3.05);
    bossFail.rivals[0].s = bossFail.finishS + 5;
    bossFail.player.s = bossFail.finishS - 1;
    advance(bossFail, 0.2);
    expect(bossFail.result!.place).toBe(2);
    expect(bossFail.result!.passed).toBe(false);
    expect(bossFail.result!.stars).toBe(0);
    expect(bossFail.result!.requiredPlace).toBe(1);

    // Boss stage 1st place -> passed with 3 stars
    const bossWin = createRaceState(getTurboLevel(4), makeOpts({ difficulty: 'arcade' }));
    advance(bossWin, 3.05);
    bossWin.player.s = bossWin.finishS - 1;
    advance(bossWin, 0.2);
    expect(bossWin.result!.place).toBe(1);
    expect(bossWin.result!.passed).toBe(true);
    expect(bossWin.result!.stars).toBe(3);
  });

  it('makes an idle hands-off Arcade player lose against competitive rivals on Stage 1', () => {
    const state = createRaceState(getTurboLevel(1), makeOpts({ difficulty: 'arcade' }));
    advance(state, 3.05);
    // Player does nothing (no steering, no turbo)
    advance(state, 55);
    expect(state.phase).toBe('finished');
    // Hands-off player should NOT effortlessly win 1st place!
    expect(state.result!.place).toBeGreaterThan(1);
  });
});
