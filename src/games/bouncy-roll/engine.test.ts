import { describe, expect, it } from 'vitest';
import { BouncyRollEngine, calculateRollStars } from './engine';
import { ROLL_LEVELS, ROLL_WORLDS, TOTAL_ROLL_LEVELS } from './levels';
import { ALL_BALL_SKIN_IDS, BALL_SKINS } from './skins';
import type { RollEngineEvent } from './types';

describe('Bouncy Roll 6-World Catalog & Star Rules', () => {
  it('defines 6 storybook worlds, 24 handcrafted stages, 16 skins, and rich coin/pin totals', () => {
    expect(ROLL_WORLDS.length).toBe(6);
    expect(TOTAL_ROLL_LEVELS).toBe(24);
    expect(BALL_SKINS.length).toBe(16);
    expect(ALL_BALL_SKIN_IDS.length).toBe(16);

    for (const lvl of ROLL_LEVELS) {
      const finishSeg = lvl.segments.find((s) => s.kind === 'finish');
      expect(finishSeg).toBeDefined();
      expect(lvl.finishZ).toBeGreaterThanOrEqual(320);
      expect(lvl.pinCount).toBeGreaterThanOrEqual(10);
      expect(lvl.coins.filter((c) => c.isGiantStar).length).toBe(3);

      const engine = new BouncyRollEngine(lvl.id);
      // Regular pins + 1 Golden King Pin
      expect(engine.state.bowlingPins.length).toBe(lvl.pinCount + 1);
      expect(engine.state.bowlingPins.filter((p) => p.isKingPin).length).toBe(1);
      expect(engine.state.totalPossibleCoins).toBeGreaterThanOrEqual(90);
    }

    // Later grand finale stages stretch over 550m+ for an epic ride!
    expect(ROLL_LEVELS[23].finishZ).toBeGreaterThanOrEqual(550);
  });

  it('awards 1 star on finish, 2 stars at 55%+, and 3 stars at 80%+', () => {
    expect(calculateRollStars(0, 100)).toBe(1);
    expect(calculateRollStars(54, 100)).toBe(1);
    expect(calculateRollStars(55, 100)).toBe(2);
    expect(calculateRollStars(79, 100)).toBe(2);
    expect(calculateRollStars(80, 100)).toBe(3);
  });
});

describe('BouncyRollEngine Controls, Terrains & Hazards', () => {
  it('supports gentle auto-roll, turbo boost, and full brake to a complete stop (speed = 0)', () => {
    const cruiseEngine = new BouncyRollEngine(1);
    const boostEngine = new BouncyRollEngine(1);
    const brakeEngine = new BouncyRollEngine(1);

    for (let i = 0; i < 90; i++) {
      cruiseEngine.step(1 / 60, { steerX: 0, speedInput: 0 });
      boostEngine.step(1 / 60, { steerX: 0, speedInput: 1 });
      brakeEngine.step(1 / 60, { steerX: 0, speedInput: -1 });
    }

    expect(cruiseEngine.state.ball.vz).toBeGreaterThan(8);
    expect(boostEngine.state.ball.vz).toBeGreaterThan(cruiseEngine.state.ball.vz + 4);
    // Holding down brings the ball cleanly to a full stop for hammer/spike timing!
    expect(brakeEngine.state.ball.vz).toBeLessThan(0.25);

    // Releasing brake smoothly resumes auto-roll forward
    for (let i = 0; i < 60; i++) {
      brakeEngine.step(1 / 60, { steerX: 0, speedInput: 0 });
    }
    expect(brakeEngine.state.ball.vz).toBeGreaterThan(6);
  });

  it('keeps World 1 toddler-safe with guardrails and completes the longer Stage 1 on auto-roll', () => {
    const engine = new BouncyRollEngine(1);
    const events: RollEngineEvent[] = [];

    for (let i = 0; i < 3600 && !engine.state.completed; i++) {
      events.push(...engine.step(1 / 60, { steerX: 0, speedInput: 0 }));
    }

    expect(engine.state.failed).toBe(false);
    expect(engine.state.completed).toBe(true);
    expect(engine.state.time).toBeGreaterThanOrEqual(24);
    expect(engine.state.starsEarned).toBeGreaterThanOrEqual(1);
    expect(events.some((e) => e.type === 'finish')).toBe(true);
  });

  it('fails in one-try mode when falling off an open edge in World 2+', () => {
    const engine = new BouncyRollEngine(5);
    const openSeg = engine.state.level.segments.find((s) => !s.guardRight && s.kind === 'normal')!;
    engine.state.ball.z = openSeg.zStart + 10;
    engine.state.ball.x = openSeg.xStart;
    engine.state.ball.y = openSeg.yStart + 0.65;

    const events: RollEngineEvent[] = [];
    for (let i = 0; i < 360; i++) {
      events.push(...engine.step(1 / 60, { steerX: 1, speedInput: 0 }));
      if (engine.state.failReported) break;
    }

    expect(engine.state.failed).toBe(true);
    expect(engine.state.failReason).toBe('fall');
    expect(events.some((e) => e.type === 'fail' && e.reason === 'fall')).toBe(true);
  });

  it('pulls the ball sideways on banked/tilted tracks (Stage 10)', () => {
    const engine = new BouncyRollEngine(10); // Stage 10 starts tilted deck at z=14..52 (tiltSlope > 0 pulls -X)
    engine.state.ball.z = 20;
    engine.state.ball.x = 0;
    engine.state.ball.y = 0.65;

    for (let i = 0; i < 45; i++) {
      engine.step(1 / 60, { steerX: 0, speedInput: 0 });
    }

    expect(engine.state.ball.x).toBeLessThan(-0.7);
  });

  it('gives Slippery Ice tracks noticeably lower steering grip than normal decks (Stage 17)', () => {
    const normalEngine = new BouncyRollEngine(1);
    normalEngine.state.ball.z = 22;
    const iceEngine = new BouncyRollEngine(17);
    iceEngine.state.ball.z = 22;

    for (let i = 0; i < 20; i++) {
      normalEngine.step(1 / 60, { steerX: 1, speedInput: 0 });
      iceEngine.step(1 / 60, { steerX: 1, speedInput: 0 });
    }
    expect(iceEngine.state.ball.onIce).toBe(true);
    // Ice accelerates sideways slower than normal track
    expect(iceEngine.state.ball.vx).toBeLessThan(normalEngine.state.ball.vx * 0.75);
  });

  it('knocks the ball sideways when hit by a Spinning Sweeper or Side Pusher Piston', () => {
    const swEngine = new BouncyRollEngine(12);
    const sw = swEngine.state.sweepers[0];
    swEngine.state.ball.x = sw.x + 1.8;
    swEngine.state.ball.z = sw.z;
    swEngine.state.ball.y = sw.groundY + 0.65;

    let hitSweeper = false;
    for (let i = 0; i < 180; i++) {
      const evs = swEngine.step(1 / 60, { steerX: 0, speedInput: -1 });
      if (evs.some((e) => e.type === 'bumper')) {
        hitSweeper = true;
        break;
      }
    }
    expect(hitSweeper).toBe(true);

    const psEngine = new BouncyRollEngine(15);
    const ps = psEngine.state.pushers[0];
    psEngine.state.ball.x = ps.anchorX + (ps.side === 'left' ? 2.2 : -2.2);
    psEngine.state.ball.z = ps.z;
    psEngine.state.ball.y = ps.groundY + 0.65;

    let hitPusher = false;
    for (let i = 0; i < 180; i++) {
      const evs = psEngine.step(1 / 60, { steerX: 0, speedInput: -1 });
      if (evs.some((e) => e.type === 'bumper')) {
        hitPusher = true;
        break;
      }
    }
    expect(hitPusher).toBe(true);
  });

  it('supports elevated split tiers so ball rolls on lower deck without falling through (Stage 14)', () => {
    const engine = new BouncyRollEngine(14);
    const upperBeam = engine.state.level.segments.find((s) => s.kind === 'beam' && s.yStart > 2)!;
    engine.state.ball.z = upperBeam.zStart + 10;
    engine.state.ball.x = upperBeam.xStart;
    engine.state.ball.y = 0.65;
    engine.state.ball.grounded = true;

    for (let i = 0; i < 40; i++) {
      engine.step(1 / 60, { steerX: 0, speedInput: 0 });
    }

    expect(engine.state.failed).toBe(false);
    expect(engine.state.ball.grounded).toBe(true);
    expect(engine.state.ball.y).toBeLessThan(1.5);
  });

  it('pops the ball in one-try mode when rolling into active Toy Spikes (Stage 11)', () => {
    const engine = new BouncyRollEngine(11);
    const spike = engine.state.spikes[0];
    engine.state.ball.x = spike.x;
    engine.state.ball.z = spike.z - 2;
    engine.state.ball.y = spike.groundY + 0.65;

    const events: RollEngineEvent[] = [];
    for (let i = 0; i < 120; i++) {
      events.push(...engine.step(1 / 60, { steerX: 0, speedInput: 0 }));
      if (engine.state.failReported) break;
    }

    expect(engine.state.failed).toBe(true);
    expect(engine.state.failReason).toBe('spike');
    expect(engine.state.ball.popped).toBe(true);
    expect(events.some((e) => e.type === 'fail' && e.reason === 'spike')).toBe(true);
  });

  it('squishes the ball flat when caught under a slamming Smashing Hammer (Stage 18)', () => {
    const engine = new BouncyRollEngine(18);
    const ham = engine.state.hammers[0];
    engine.state.ball.x = ham.x;
    engine.state.ball.z = ham.z;
    engine.state.ball.y = ham.groundY + 0.65;

    const events: RollEngineEvent[] = [];
    // Wait stopped directly under the hammer until it slams down!
    for (let i = 0; i < 260; i++) {
      events.push(...engine.step(1 / 60, { steerX: 0, speedInput: -1 }));
      if (engine.state.failReported) break;
    }

    expect(engine.state.failed).toBe(true);
    expect(engine.state.failReason).toBe('squish');
    expect(engine.state.ball.squash).toBeLessThan(0.5);
    expect(events.some((e) => e.type === 'fail' && e.reason === 'squish')).toBe(true);
  });

  it('shakes and drops Crumbling Tiles after the ball rolls onto them (Stage 21)', () => {
    const engine = new BouncyRollEngine(21);
    expect(engine.state.crumbleTiles.length).toBeGreaterThan(0);
    const firstTile = engine.state.crumbleTiles[0];
    engine.state.ball.x = firstTile.x;
    engine.state.ball.z = firstTile.z;
    engine.state.ball.y = firstTile.baseY + 0.65;

    const events: RollEngineEvent[] = [];
    // Step on tile and move slightly forward; within 1.2s the tile should shake then fall!
    for (let i = 0; i < 90; i++) {
      events.push(...engine.step(1 / 60, { steerX: 0, speedInput: 0 }));
    }

    expect(events.some((e) => e.type === 'tile_crack')).toBe(true);
    expect(firstTile.state).toBe('falling');
    expect(firstTile.y).toBeLessThan(firstTile.baseY - 0.5);
  });

  it('uses real bowling pin physics so off-center slow rolls leave pins standing while centered turbo strikes knock many + King Pin', () => {
    // 1. Slow off-center roll on Stage 24 (28 regular pins + 1 King Pin = 29 pins!)
    const slowEngine = new BouncyRollEngine(24);
    const finishSeg = slowEngine.state.level.segments.find((s) => s.kind === 'finish')!;
    slowEngine.state.ball.x = finishSeg.xStart + 3.8; // Far off to the side
    slowEngine.state.ball.z = slowEngine.state.level.finishZ - 1;
    slowEngine.state.ball.y = finishSeg.yStart + 0.65;
    slowEngine.state.ball.vz = 5.5;

    for (let i = 0; i < 160 && !slowEngine.state.completed; i++) {
      slowEngine.step(1 / 60, { steerX: 0, speedInput: -0.6 });
    }
    expect(slowEngine.state.completed).toBe(true);
    expect(slowEngine.state.pinsKnocked).toBeLessThan(slowEngine.state.bowlingPins.length * 0.5);
    expect(slowEngine.state.isStrike).toBe(false);

    // 2. Centered roaring Turbo Boost roll on Stage 1 (10 regular pins + 1 King Pin = 11 pins)
    const fastEngine = new BouncyRollEngine(1);
    const fSeg1 = fastEngine.state.level.segments.find((s) => s.kind === 'finish')!;
    fastEngine.state.ball.x = fSeg1.xStart;
    fastEngine.state.ball.z = fastEngine.state.level.finishZ - 1;
    fastEngine.state.ball.y = fSeg1.yStart + 0.65;
    fastEngine.state.ball.vz = 23;

    for (let i = 0; i < 160 && !fastEngine.state.completed; i++) {
      fastEngine.step(1 / 60, { steerX: 0, speedInput: 1 });
    }
    expect(fastEngine.state.completed).toBe(true);
    expect(fastEngine.state.pinsKnocked).toBeGreaterThanOrEqual(8);
    expect(fastEngine.state.kingPinKnocked).toBe(true);
    expect(fastEngine.state.isStrike).toBe(true);

    // Post-victory step() freezes score/pin drift once completed
    const frozenCoins = fastEngine.state.collectedCoins;
    const frozenPins = fastEngine.state.pinsKnocked;
    const postEvents = fastEngine.step(1 / 60, { steerX: 0, speedInput: 1 });
    expect(postEvents.length).toBe(0);
    expect(fastEngine.state.collectedCoins).toBe(frozenCoins);
    expect(fastEngine.state.pinsKnocked).toBe(frozenPins);
  });

  it('enforces level geometry invariants: icy balance beams, no coins inside static spikes, no boost pads on crumbling bridges', () => {
    // World 5 icy balance beam on Stage 19 engages ice physics!
    const icyBeamEngine = new BouncyRollEngine(19);
    const icyBeam = icyBeamEngine.state.level.segments.find((s) => s.kind === 'beam' && s.icy)!;
    icyBeamEngine.state.ball.z = icyBeam.zStart + 10;
    icyBeamEngine.state.ball.x = icyBeam.xStart;
    icyBeamEngine.state.ball.y = icyBeam.yStart + 0.65;
    icyBeamEngine.step(1 / 60, { steerX: 0, speedInput: 0 });
    expect(icyBeamEngine.state.ball.onIce).toBe(true);

    for (const lvl of ROLL_LEVELS) {
      const engine = new BouncyRollEngine(lvl.id);

      // No boost pad placed on a crumbling bridge segment
      const crumbleSegs = lvl.segments.filter((s) => s.kind === 'crumble');
      for (const pad of lvl.boostPads) {
        for (const seg of crumbleSegs) {
          expect(pad.z >= seg.zStart && pad.z <= seg.zEnd).toBe(false);
        }
      }

      // No grounded coin sitting inside a static spike strip hitbox
      for (const sp of engine.state.spikes) {
        if (sp.popup) continue;
        for (const c of engine.state.coins) {
          const inX = Math.abs(c.x - sp.x) <= sp.width * 0.5;
          const inZ = Math.abs(c.z - sp.z) <= sp.length * 0.5;
          const lowY = c.baseY <= sp.groundY + 1.4;
          expect(
            inX && inZ && lowY,
            `Stage ${lvl.id} coin ${c.id} (${c.x.toFixed(1)},${c.z.toFixed(1)}) overlaps spike ${sp.id}`
          ).toBe(false);
        }
      }
    }
  });
});
