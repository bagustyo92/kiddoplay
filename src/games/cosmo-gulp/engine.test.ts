import { describe, expect, it } from 'vitest';
import { HOLE_LEVELS, ACCENT_PALETTE, CITY_GRID, COSMO_GULP_PARTS, PROP_SPECS, RIVAL_NAMES } from './catalog';
import { buildCityPlan, buildTutorialPlan } from './cityLayout';
import { CosmoGulpEngine, fallSeconds, levelForXp } from './engine';
import { GreedyBot, IDLE, configForPart, makeConfig } from './engine.testkit';
import {
  MAX_PROPS, MIN_ACCENT_DISTANCE, buildLevelLayout, colorDistance, footprintOf, laneCorridors, overlaps,
} from './levels';
import { EDGE_SLIP, StreetGuide } from './rivals';
import { SpatialHash2D } from './spatialHash';
import {
  FIXED_STEP_SEC, MAX_MOVING_PROPS, TUTORIAL_REWARD_COINS,
  type AlienRingEntity, type CosmoGulpDifficulty, type CosmoGulpEvent, type CosmoGulpInput, type HoleLevel, type PropInstance,
} from './types';

const DIFFICULTIES: readonly CosmoGulpDifficulty[] = ['cozy', 'arcade', 'turbo'];
const xpAt = (level: number): number => HOLE_LEVELS[level - 1].xp + 0.5;

function run(engine: CosmoGulpEngine, seconds: number, input: CosmoGulpInput = IDLE): CosmoGulpEvent[] {
  const all: CosmoGulpEvent[] = [];
  for (let i = 0; i < seconds / FIXED_STEP_SEC && !engine.state.finished; i++) {
    engine.step(input);
    all.push(...engine.drainEvents());
  }
  return all;
}

function setLevel(ring: AlienRingEntity, level: number): void {
  ring.xp = xpAt(level);
  ring.level = level as HoleLevel;
  ring.radius = ring.targetRadius = ring.prevRadius = HOLE_LEVELS[level - 1].radius;
}

/** Puts two holes on an empty stretch of road, `gap` apart, with every other rival far away. */
function stage(difficulty: CosmoGulpDifficulty, playerLevel: number, rivalLevel: number, gap: number) {
  const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[0], { difficulty }));
  const [player, rival, ...others] = engine.state.rings;
  others.forEach((r) => (r.eliminated = true));
  setLevel(player, playerLevel);
  setLevel(rival, rivalLevel);
  player.x = player.prevX = 12.75;
  player.z = player.prevZ = 12.75;
  rival.x = rival.prevX = 12.75 + gap;
  rival.z = rival.prevZ = 12.75;
  return { engine, player, rival };
}

const eaten = (events: readonly CosmoGulpEvent[], id: number): boolean =>
  events.some((e) => e.type === 'hole-eaten' && e.eatenId === id);

describe('SpatialHash2D', () => {
  it('finds, moves and removes entries without duplicates', () => {
    const grid = new SpatialHash2D(5);
    const out: number[] = [99];
    grid.insert(0, 0, 0, 8);
    grid.insert(1, 3, 2, 1);
    grid.insert(700, -20, -20, 1);
    grid.queryCircle(0, 0, 4, out);
    expect(out.sort()).toEqual([0, 1]);
    grid.update(1, 40, 40, 1);
    expect(grid.queryCircle(0, 0, 4, out)).toBe(1);
    expect(grid.queryCircle(40, 40, 1, out)).toBe(1);
    grid.remove(1);
    expect(grid.queryCircle(40, 40, 5, out)).toBe(0);
    expect(grid.queryCircle(-20, -20, 1, out)).toBe(1);
  });
});

describe('City plan', () => {
  const plans = COSMO_GULP_PARTS.map((p) => buildCityPlan(p.chapterId, p.seed));

  it('is the same for the same seed', () => {
    const p = COSMO_GULP_PARTS[5];
    expect(buildCityPlan(p.chapterId, p.seed)).toEqual(plans[5]);
  });

  it('fits the grid, starts in a park and has a plaza and several loops', () => {
    for (const plan of plans) {
      expect(plan.half).toBe((CITY_GRID.cols * CITY_GRID.block + (CITY_GRID.cols + 1) * CITY_GRID.road) / 2);
      expect(plan.blocks).toHaveLength(25);
      expect(plan.junctions).toHaveLength(36);
      expect(plan.lanes.length).toBeGreaterThanOrEqual(4);
      expect(plan.blocks.find((b) => b.x === plan.spawn.x && b.z === plan.spawn.z)?.district).toBe('park');
      expect(plan.blocks.filter((b) => b.district === 'plaza')).toHaveLength(1);
      for (const b of plan.blocks) for (const r of plan.roads) expect(overlaps(b, r, -1e-6)).toBe(false);
    }
  });

  it('keeps features inside their block and apart from each other', () => {
    for (const plan of [...plans, buildTutorialPlan()]) {
      plan.features.forEach((f, i) => {
        const home = plan.blocks.filter(
          (b) => Math.abs(f.x - b.x) + f.halfX <= b.halfX + 1e-6 && Math.abs(f.z - b.z) + f.halfZ <= b.halfZ + 1e-6,
        );
        expect(home).toHaveLength(1);
        for (const g of plan.features.slice(i + 1)) expect(overlaps(f, g, -1e-6)).toBe(false);
      });
    }
  });

  it('never puts two loops in the same lane', () => {
    for (const plan of plans) {
      const seen = new Set<string>();
      for (const lane of plan.lanes) {
        lane.points.forEach((a, i) => {
          const b = lane.points[(i + 1) % lane.points.length];
          const steps = Math.round((Math.abs(b.x - a.x) + Math.abs(b.z - a.z)) / 25.5) || 1;
          for (let s = 0; s < steps; s++) {
            const t = (s + 0.5) / steps;
            const key = `${(a.x + (b.x - a.x) * t).toFixed(0)}/${(a.z + (b.z - a.z) * t).toFixed(0)}`;
            expect(seen.has(key)).toBe(false);
            seen.add(key);
          }
        });
      }
    }
  });
});

describe('Level layout', () => {
  const layouts = COSMO_GULP_PARTS.map((part) => ({ part, layout: buildLevelLayout(configForPart(part)) }));
  const live = (props: readonly PropInstance[]): PropInstance[] => props.filter((p) => p.state !== 'swallowed');

  it('is the same for the same seed', () => {
    const { part, layout } = layouts[7];
    expect(buildLevelLayout(configForPart(part))).toEqual(layout);
  });

  it('fills every city within the budget, with ids equal to indexes', () => {
    expect(new Set(RIVAL_NAMES).size).toBe(16);
    for (const { part, layout } of layouts) {
      expect(live(layout.props).length).toBeGreaterThanOrEqual(520);
      expect(layout.props.length).toBeLessThanOrEqual(MAX_PROPS);
      layout.props.forEach((p, i) => expect(p.id).toBe(i));
      expect(layout.props.filter((p) => p.behavior === 'relic')).toHaveLength(3);
      expect(layout.props.filter((p) => p.behavior === 'landmark')).toHaveLength(part.hasLandmark ? 1 : 0);
      expect(layout.traffic.length).toBeGreaterThanOrEqual(8);
      expect(layout.traffic.length).toBeLessThanOrEqual(14);
      expect(layout.rings).toHaveLength(1 + Math.max(6, part.rivalCount - 2)); // player + Cozy rival count
      const arcadeLayout = buildLevelLayout(configForPart(part, { difficulty: 'arcade' }));
      expect(arcadeLayout.rings).toHaveLength(1 + part.rivalCount);
      arcadeLayout.rings.forEach((r) => {
        expect(r.vortexId).toBeTruthy();
        expect(r.burstId).toBeTruthy();
        expect(r.dangerTimer).toBe(0);
        expect(r.feverActive).toBe(false);
      });
    }
  });

  it('has no overlaps, nothing off the grid, and only vehicles and cones on the road', () => {
    for (const { layout } of layouts) {
      const props = live(layout.props);
      const boxes = props.map((p) => footprintOf(p.archetype, p.x, p.z, p.yaw));
      let clashes = 0;
      let offGrid = 0;
      let onRoad = 0;
      props.forEach((p, i) => {
        const b = boxes[i];
        if (Math.abs(b.x) + b.halfX > layout.plan.half || Math.abs(b.z) + b.halfZ > layout.plan.half) offGrid++;
        const free = PROP_SPECS[p.archetype].family === 'vehicle' || p.archetype === 'cone';
        if (!free && layout.plan.roads.some((r) => overlaps(r, b, -1e-6))) onRoad++;
        for (let j = i + 1; j < props.length; j++) if (overlaps(b, boxes[j], -1e-6)) clashes++;
      });
      expect({ clashes, offGrid, onRoad }).toEqual({ clashes: 0, offGrid: 0, onRoad: 0 });
    }
  });

  it('keeps vehicles and buildings off ponds, flowerbeds and sandpits, including hidden spares', () => {
    const soft = new Set(['pond', 'flowerbed', 'sandpit']);
    for (const { layout } of layouts) {
      const beds = layout.plan.features.filter((f) => soft.has(f.kind));
      for (const p of layout.props) {
        if (p.state === 'swallowed') {
          expect(p.y).toBeLessThan(-10);
          continue;
        }
        const { family } = PROP_SPECS[p.archetype];
        if (family !== 'vehicle' && family !== 'building' && family !== 'landmark') continue;
        const box = footprintOf(p.archetype, p.x, p.z, p.yaw);
        expect(beds.filter((f) => overlaps(f, box)).map((f) => `${p.archetype} on ${f.kind}`)).toEqual([]);
      }
    }
  });

  it('parks nothing in the way of the traffic', () => {
    for (const { layout } of layouts) {
      const lanes = laneCorridors(layout.plan);
      const driving = new Set(layout.traffic.map((t) => t.id));
      for (const p of live(layout.props)) {
        if (driving.has(p.id)) continue;
        const box = footprintOf(p.archetype, p.x, p.z, p.yaw);
        expect(lanes.some((l) => overlaps(l, box, -1e-6))).toBe(false);
      }
    }
  });

  it('gives every object a second colour that stands out from its first', () => {
    for (const { layout } of layouts) {
      for (const p of layout.props) {
        expect(colorDistance(p.colorHex, ACCENT_PALETTE[p.accentIndex])).toBeGreaterThanOrEqual(MIN_ACCENT_DISTANCE);
      }
    }
  });

  it('shows at least 25 edible things round the spawn', () => {
    for (const { layout } of layouts) {
      const { spawn } = layout.plan;
      const near = live(layout.props).filter((p) => p.level === 1 && Math.abs(p.x - spawn.x) < 11 && Math.abs(p.z - spawn.z) < 9);
      expect(near.length).toBeGreaterThanOrEqual(25);
    }
  });

  it('gives a first bite within 2 seconds in any direction', () => {
    for (const { part } of layouts.slice(0, 8)) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const engine = new CosmoGulpEngine(configForPart(part));
        const events = run(engine, 2, { moveX: Math.sin(a), moveZ: Math.cos(a), triggerSurge: false });
        expect(events.some((e) => e.type === 'prop-gulp' && e.byPlayer)).toBe(true);
      }
    }
  });
});

describe('Growing and swallowing', () => {
  it('maps XP to levels at the exact thresholds', () => {
    HOLE_LEVELS.forEach((step, i) => {
      expect(levelForXp(step.xp)).toBe(i + 1);
      if (i > 0) expect(levelForXp(step.xp - 0.01)).toBe(i);
    });
  });

  it('swallows only what the level allows and the hole covers', () => {
    const attempt = (level: number, offset: number): PropInstance => {
      const { engine, player, rival } = stage('cozy', level, 1, 40);
      rival.eliminated = true;
      const lamp = engine.state.props.find((p) => p.archetype === 'street-lamp')!;
      player.x = player.prevX = lamp.x + player.radius + offset;
      player.z = player.prevZ = lamp.z;
      engine.step(IDLE);
      return lamp;
    };
    expect(PROP_SPECS['street-lamp'].level).toBe(3);
    expect(attempt(2, -1).state).not.toBe('swallowing');
    expect(attempt(3, -0.3).state).toBe('swallowing');
    expect(attempt(3, 1).state).not.toBe('swallowing');
  });

  it('drops an object below the street by more than its height, tipped over and carried along', () => {
    for (const id of ['hydrant', 'car', 'tower'] as const) {
      const { engine, player, rival } = stage('cozy', 9, 1, 40);
      rival.eliminated = true;
      const prop = engine.state.props.find((p) => p.archetype === id && !engine.state.activePropIds.includes(p.id))!;
      player.x = player.prevX = prop.x + player.radius * 0.8;
      player.z = player.prevZ = prop.z;
      let steps = 0;
      let last = 0;
      while (prop.state !== 'swallowed' && steps < 90) {
        engine.step({ moveX: 0.5, moveZ: 0, triggerSurge: false });
        expect(prop.y).toBeLessThanOrEqual(last);
        last = prop.y;
        steps++;
        if (prop.state === 'swallowing') expect(Math.hypot(prop.x - player.x, prop.z - player.z)).toBeLessThan(player.radius);
      }
      expect(prop.y).toBeLessThan(-PROP_SPECS[id].height);
      expect(Math.hypot(prop.tiltX, prop.tiltZ)).toBeGreaterThan(0.4);
      expect(steps * FIXED_STEP_SEC).toBeCloseTo(fallSeconds(id), 1);
    }
    expect(fallSeconds('cone')).toBeCloseTo(0.28, 1);
    expect(fallSeconds('tower')).toBeCloseTo(0.7, 1);
  });

  it('lets a hole that grew in a narrow alley out again', () => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[19]));
    const player = engine.getPlayerRing();
    engine.state.rings.slice(1).forEach((r) => (r.eliminated = true));
    const block = engine.state.plan.blocks.find((b) => b.district === 'downtown')!;
    player.x = block.x;
    player.z = block.z;
    setLevel(player, 7);
    run(engine, 4, { moveX: 1, moveZ: 0, triggerSurge: false });
    expect(Math.abs(player.x - block.x)).toBeGreaterThan(CITY_GRID.block / 2);
  });

  it('keeps every hole inside the city', () => {
    const { engine, player } = stage('cozy', 8, 1, 20);
    run(engine, 9, { moveX: 1, moveZ: 1, triggerSurge: false });
    expect(player.x).toBeLessThanOrEqual(engine.state.plan.half);
    expect(player.z).toBeLessThanOrEqual(engine.state.plan.half);
  });
});

describe('Hole eats hole', () => {
  it.each(DIFFICULTIES)('%s: a bigger player eats a rival, which returns at smart bracket level', (difficulty) => {
    const { engine, player, rival } = stage(difficulty, 5, 4, 1);
    const before = player.xp;
    const events = run(engine, 0.05);
    expect(eaten(events, 1)).toBe(true);
    expect(player.rivalsEaten).toBe(1);
    expect(player.xp).toBeGreaterThan(before + 10);
    const later = run(engine, 3.1);
    expect(later.some((e) => e.type === 'hole-return' && e.ringId === 1)).toBe(true);
    // ring[1] is an Ace rival, so it returns at clamp(player.level - 1, 1, 9) = 4.
    expect(rival.level).toBe(4);
    expect(rival.shieldTimer).toBeGreaterThan(1.5);
    expect(Math.hypot(rival.x - player.x, rival.z - player.z)).toBeGreaterThan(15);

    // Non-ace rivals return at clamp(player.level - 2, 1, 9).
    const prey = engine.state.rings[engine.state.rings.length - 1];
    prey.eliminated = false;
    prey.respawnTimer = 0;
    prey.shieldTimer = 0;
    setLevel(player, 6);
    setLevel(prey, 4);
    prey.x = prey.prevX = player.x + 1;
    prey.z = prey.prevZ = player.z;
    expect(eaten(run(engine, 0.05), prey.id)).toBe(true);
    run(engine, 3.1);
    expect(prey.level).toBe(4);
  });

  it.each(DIFFICULTIES)('%s: holes of one level bounce apart', (difficulty) => {
    const { engine, player, rival } = stage(difficulty, 4, 4, 1.5);
    const events = run(engine, 0.6);
    expect(eaten(events, 0) || eaten(events, 1)).toBe(false);
    expect(events.some((e) => e.type === 'rival-bump' && !e.playerWasSmaller)).toBe(true);
    expect(Math.hypot(rival.x - player.x, rival.z - player.z)).toBeGreaterThan(2);
  });

  it.each(['arcade', 'turbo'] as const)('%s: a bigger rival eats the player, who returns after 3 s', (difficulty) => {
    const { engine, player } = stage(difficulty, 4, 6, 1);
    expect(eaten(run(engine, 0.05), 0)).toBe(true);
    expect(run(engine, 2.8).some((e) => e.type === 'hole-return')).toBe(false);
    expect(run(engine, 0.3).some((e) => e.type === 'hole-return' && e.ringId === 0)).toBe(true);
    expect(player.level).toBe(3);
    expect(player.shieldTimer).toBeGreaterThan(1.5);
  });

  it('cozy: a bigger rival only bounces the player, and the level stays', () => {
    const { engine, player } = stage('cozy', 4, 6, 1);
    const events = run(engine, 0.05);
    expect(eaten(events, 0)).toBe(false);
    expect(events.some((e) => e.type === 'rival-bump' && e.playerWasSmaller)).toBe(true);
    expect(player.level).toBe(4);
    expect(player.respawnTimer).toBe(0);
  });

  it.each(['arcade', 'turbo'] as const)('%s: a LV 1 player is left alone during the trimmed calm window', (difficulty) => {
    for (const calm of [true, false]) {
      const { engine, player, rival } = stage(difficulty, calm ? 1 : 2, 5, 9);
      const before = Math.hypot(rival.x - player.x, rival.z - player.z);
      let closest = before;
      for (let i = 0; i < 6 / FIXED_STEP_SEC && player.respawnTimer === 0; i++) {
        engine.step(IDLE);
        closest = Math.min(closest, Math.hypot(rival.x - player.x, rival.z - player.z));
      }
      if (calm) expect(player.respawnTimer).toBe(0);
      else if (difficulty === 'turbo') expect(closest).toBeLessThan(before - 3);
    }
  });

  it('plans no route closer to the city edge than a hole can go', () => {
    const { engine, player } = stage('cozy', 5, 1, 30);
    const { half } = engine.state.plan;
    const guide = new StreetGuide(half, (x, z, ring) => engine.blocksHole(x, z, ring));
    const via = { x: 0, z: 0 };
    const limit = half - player.radius * EDGE_SLIP;
    let checked = 0;
    for (const p of engine.state.props) {
      if (p.state === 'swallowed' || Math.max(Math.abs(p.x), Math.abs(p.z)) < half - 12) continue;
      if (!guide.route(player, p.x, p.z, via) || (via.x === p.x && via.z === p.z)) continue;
      checked++;
      expect(Math.max(Math.abs(via.x), Math.abs(via.z))).toBeLessThanOrEqual(limit);
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('rivals eat each other too', () => {
    const { engine, player, rival } = stage('cozy', 1, 5, 0);
    player.x = player.prevX = -38.25;
    const other = engine.state.rings[2];
    other.eliminated = false;
    setLevel(other, 3);
    other.x = other.prevX = rival.x + 0.5;
    other.z = other.prevZ = rival.z;
    expect(eaten(run(engine, 0.05), 2)).toBe(true);
    expect(rival.rivalsEaten).toBe(1);
  });

  it('never lets a rival take the landmark or a relic', () => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[3], { difficulty: 'turbo' }));
    const rival = engine.state.rings[1];
    for (const p of engine.state.props.filter((q) => q.behavior === 'landmark' || q.behavior === 'relic')) {
      setLevel(rival, 10);
      rival.x = p.x;
      rival.z = p.z;
      run(engine, 0.1);
      expect(p.state === 'swallowing' || p.state === 'swallowed').toBe(false);
    }
  });

  it('warns about a dangerous rival, at a limited rate', () => {
    const { engine } = stage('arcade', 3, 6, 9);
    expect(run(engine, 1).filter((e) => e.type === 'danger-near')).toHaveLength(1);
  });
});

describe('Moving and dirty lists', () => {
  it('lists every change exactly once and never exceeds the moving budget', () => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[3]));
    const bot = new GreedyBot(engine);
    const { props, activePropIds, dirtyPropIds } = engine.state;
    const pose = (p: PropInstance): string => `${p.state} ${p.x} ${p.y} ${p.z} ${p.yaw} ${p.tiltX} ${p.tiltZ}`;
    const seen = props.map(pose);
    let wrong = 0;
    let most = 0;
    for (let i = 0; i < 60 * 90; i++) {
      engine.step(bot.next());
      engine.drainEvents();
      most = Math.max(most, activePropIds.length);
      const active = new Set(activePropIds);
      const dirty = new Set(dirtyPropIds);
      if (active.size !== activePropIds.length || dirty.size !== dirtyPropIds.length) wrong++;
      for (const p of props) {
        if (active.has(p.id) !== p.activeSlot >= 0) wrong++;
        const now = pose(p);
        if (now !== seen[p.id] && !active.has(p.id) && !dirty.has(p.id)) wrong++;
        if (!active.has(p.id) && (p.prevX !== p.x || p.prevZ !== p.z || p.prevYaw !== p.yaw)) wrong++;
        seen[p.id] = now;
      }
      engine.clearDirtyProps();
      if (dirtyPropIds.length !== 0) wrong++;
    }
    expect(wrong).toBe(0);
    expect(most).toBeLessThanOrEqual(MAX_MOVING_PROPS);
    expect(most).toBeGreaterThan(20);
  });

  it('traffic keeps its distance and stops for a hole that is too small to eat it', () => {
    const { engine, player, rival } = stage('cozy', 1, 1, 40);
    rival.eliminated = true;
    const layout = buildLevelLayout(configForPart(COSMO_GULP_PARTS[0]));
    const car = engine.state.props[layout.traffic[0].id];
    run(engine, 1);
    const ahead = 7;
    player.x = car.x + Math.sin(car.yaw) * ahead;
    player.z = car.z + Math.cos(car.yaw) * ahead;
    run(engine, 3);
    const spot = { x: car.x, z: car.z };
    run(engine, 1);
    expect(Math.hypot(car.x - spot.x, car.z - spot.z)).toBeLessThan(0.05);
    expect(Math.hypot(car.x - player.x, car.z - player.z)).toBeGreaterThan(PROP_SPECS[car.archetype].halfZ);

    let clashes = 0;
    for (let i = 0; i < 60 * 40; i++) {
      engine.step(IDLE);
      if (i % 20) continue;
      const cars = layout.traffic.map((t) => engine.state.props[t.id]).filter((p) => p.state !== 'swallowed');
      cars.forEach((a, k) => {
        for (const b of cars.slice(k + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 1.7) clashes++;
      });
    }
    expect(clashes).toBe(0);
  });

  it('gives the same result for the same input', () => {
    const play = () => {
      const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[2], { difficulty: 'turbo' }));
      const bot = new GreedyBot(engine);
      for (let i = 0; i < 60 * 40; i++) engine.step(bot.next());
      return engine.state;
    };
    expect(play()).toEqual(play());
  });
});

describe('Tutorial', () => {
  it('goes through drag, car, surge and rival, and pays the reward', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'tutorial' }));
    const { state } = engine;
    const player = engine.getPlayerRing();
    expect(state.plan.half).toBeLessThan(20);
    const steps: number[] = [];
    const bot = new GreedyBot(engine);
    const seek = (x: number, z: number): CosmoGulpInput => {
      const d = Math.hypot(x - player.x, z - player.z) || 1;
      return { moveX: (x - player.x) / d, moveZ: (z - player.z) / d, triggerSurge: false };
    };
    const events: CosmoGulpEvent[] = [];
    while (!state.finished && state.elapsed < 90) {
      const car = state.props.find((p) => p.archetype === 'car' && p.state !== 'swallowed');
      if (state.tutorialStep === 1 && car) engine.step(seek(car.x, car.z));
      else if (state.tutorialStep === 3) engine.step(seek(state.rings[1].x, state.rings[1].z));
      else engine.step(bot.next());
      for (const e of engine.drainEvents()) {
        events.push(e);
        if (e.type === 'tutorial-step') steps.push(e.step);
      }
    }
    expect(steps).toEqual([1, 2, 3]);
    expect(state.finished && state.won).toBe(true);
    expect(state.coinsEarned).toBe(TUTORIAL_REWARD_COINS);
    expect(state.goalProgress).toBe(1);
    expect(events.some((e) => e.type === 'surge-start' && e.byPlayer)).toBe(true);
    expect(events.filter((e) => e.type === 'stage-complete')).toHaveLength(1);
  });

  it('waits for the Surge button, and fires by itself only after 6 seconds', () => {
    for (const pressAt of [2, Infinity]) {
      const engine = new CosmoGulpEngine(makeConfig({ mode: 'tutorial' }));
      engine.advanceTutorialStepManual();
      expect(run(engine, 1, { ...IDLE, triggerSurge: true }).some((e) => e.type === 'surge-start')).toBe(false);
      engine.advanceTutorialStepManual();
      const from = engine.state.elapsed;
      let firedAt = -1;
      while (firedAt < 0 && engine.state.elapsed - from < 10) {
        const at = engine.state.elapsed - from;
        engine.step({ ...IDLE, triggerSurge: at >= pressAt });
        if (engine.drainEvents().some((e) => e.type === 'surge-start' && e.byPlayer)) firedAt = at;
      }
      expect(firedAt).toBeCloseTo(Math.min(pressAt, 6), 1);
    }
  });

  it('can be advanced by hand up to the last step', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'tutorial' }));
    for (const step of [1, 2, 3, 3]) {
      engine.advanceTutorialStepManual();
      expect(engine.state.tutorialStep).toBe(step);
    }
    expect(engine.state.finished).toBe(false);
  });
});

describe('Extra modes', () => {
  it('free sweep has no rivals, no timer, and pays when it is ended', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep', difficulty: 'arcade' }));
    expect(engine.state.rings).toHaveLength(1);
    expect(engine.state.timeRemaining).toBe(-1);
    const bot = new GreedyBot(engine);
    for (let i = 0; i < 60 * 30; i++) engine.step(bot.next());
    engine.drainEvents();
    engine.forceFinishFreeSweep();
    engine.forceFinishFreeSweep();
    expect(engine.state.won).toBe(true);
    expect(engine.state.coinsEarned).toBeGreaterThan(15);
    expect(engine.drainEvents().map((e) => e.type)).toEqual(['stage-complete']);
  });

  it('scramble: eaten rivals stay out, and the last hole standing wins', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble', difficulty: 'arcade' }));
    const [player, ...rivals] = engine.state.rings;
    expect(rivals).toHaveLength(12);
    const cozyScramble = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble', difficulty: 'cozy' }));
    expect(cozyScramble.state.rings).toHaveLength(11); // player + 10 rivals in Cozy
    setLevel(player, 9);
    rivals.slice(1).forEach((r) => (r.eliminated = true));
    rivals[0].x = player.x;
    rivals[0].z = player.z + 1;
    run(engine, 0.1);
    expect(rivals[0].eliminated).toBe(true);
    expect(engine.state.finished && engine.state.won).toBe(true);
    expect(engine.state.earnedStars).toBe(3);
  });

  it('scramble: at 180 s the leader wins', () => {
    for (const leads of [true, false]) {
      const engine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble', difficulty: 'arcade' }));
      expect(engine.state.timeRemaining).toBe(180);
      setLevel(engine.state.rings[leads ? 0 : 1], 8);
      engine.state.timeRemaining = 0.01;
      run(engine, 0.1);
      expect(engine.state.finished).toBe(true);
      expect(engine.state.won).toBe(leads);
    }
  });
});

describe('v2.1 living city, rivals & mechanics', () => {
  it('spreads districts evenly across rows instead of clustering downtown north', () => {
    for (const part of COSMO_GULP_PARTS.slice(0, 10)) {
      const plan = buildCityPlan(part.chapterId, part.seed);
      const downtownRows = new Set(plan.blocks.filter((b) => b.district === 'downtown').map((b) => b.row));
      const parkRows = new Set(plan.blocks.filter((b) => b.district === 'park').map((b) => b.row));
      expect(downtownRows.size).toBeGreaterThanOrEqual(4);
      expect(parkRows.size).toBeGreaterThanOrEqual(4);
    }
    const layout = buildLevelLayout(configForPart(COSMO_GULP_PARTS[0]));
    const { blocks } = layout.plan;
    const parkingBlock = blocks.find((b) => b.district === 'parking')!;
    const parkingLevels = new Set(
      layout.props
        .filter((p) => p.state !== 'swallowed' && Math.abs(p.x - parkingBlock.x) <= parkingBlock.halfX && Math.abs(p.z - parkingBlock.z) <= parkingBlock.halfZ)
        .map((p) => p.level),
    );
    expect(parkingLevels.size).toBeGreaterThanOrEqual(3);
    const downtownBlock = blocks.find((b) => b.district === 'downtown')!;
    const downtownLevels = new Set(
      layout.props
        .filter((p) => p.state !== 'swallowed' && Math.abs(p.x - downtownBlock.x) <= downtownBlock.halfX && Math.abs(p.z - downtownBlock.z) <= downtownBlock.halfZ)
        .map((p) => p.level),
    );
    expect(Math.min(...downtownLevels)).toBeLessThanOrEqual(3);
    expect(Math.max(...downtownLevels)).toBeGreaterThanOrEqual(8);
  });

  it('decouples kidsAssist from forcing gentle mode on Arcade and Turbo', () => {
    for (const difficulty of ['arcade', 'turbo'] as const) {
      const { engine, player } = stage(difficulty, 4, 6, 1);
      const assisted = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[0], { difficulty, kidsAssist: true }));
      expect(assisted.state.timeRemaining).toBeGreaterThan(0);

      // Bigger rival eats player even when kidsAssist is true on Arcade/Turbo.
      const [p, r, ...others] = assisted.state.rings;
      others.forEach((o) => (o.eliminated = true));
      setLevel(p, 4);
      setLevel(r, 6);
      p.x = p.prevX = 12.75;
      p.z = p.prevZ = 12.75;
      r.x = r.prevX = 13.75;
      r.z = r.prevZ = 12.75;
      expect(eaten(run(assisted, 0.05), 0)).toBe(true);

      // Surge stays manual when kidsAssist is true on Arcade/Turbo.
      p.respawnTimer = 0;
      p.shieldTimer = 0;
      r.eliminated = true;
      p.surgeCharge = 100;
      p.surgeTimer = 0;
      run(assisted, 0.5, IDLE);
      expect(p.surgeTimer).toBe(0);
      run(assisted, 0.1, { ...IDLE, triggerSurge: true });
      expect(p.surgeTimer).toBeGreaterThan(0);
      void engine;
      void player;
    }

    // kidsAssist still grants 3s combo duration on Arcade.
    const assistedCombo = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[0], { difficulty: 'arcade', kidsAssist: true }));
    const prop = assistedCombo.state.props.find((p) => p.state === 'sleeping' && p.level === 1)!;
    const pl = assistedCombo.getPlayerRing();
    assistedCombo.state.rings.slice(1).forEach((r) => (r.eliminated = true));
    pl.x = pl.prevX = prop.x;
    pl.z = pl.prevZ = prop.z;
    run(assistedCombo, 0.45);
    expect(pl.comboTimer).toBeGreaterThan(2.4);
  });

  it('respawns swallowed static props and traffic strictly off-camera (including Free Sweep)', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep', difficulty: 'arcade' }));
    const player = engine.getPlayerRing();
    const layout = buildLevelLayout(makeConfig({ mode: 'free-sweep', difficulty: 'arcade' }));
    const trafficId = layout.traffic[0].id;
    const car = engine.state.props[trafficId];
    const starter = engine.state.props.find((p) => p.state === 'sleeping' && p.level === 1 && p.behavior === 'static')!;
    const relic = engine.state.props.find((p) => p.behavior === 'relic')!;

    setLevel(player, 9);
    for (const target of [starter, car, relic]) {
      player.x = player.prevX = target.x;
      player.z = player.prevZ = target.z;
      run(engine, 1.1);
    }
    expect(starter.state).toBe('swallowed');
    expect(car.state).toBe('swallowed');
    expect(relic.state).toBe('swallowed');

    // Keep viewBounds covering the whole city -> nothing respawns on-camera.
    const fullView = { minX: -80, maxX: 80, minZ: -80, maxZ: 80 };
    run(engine, 25, { ...IDLE, viewBounds: fullView });
    expect(starter.state).toBe('swallowed');
    expect(car.state).toBe('swallowed');
    expect(relic.state).toBe('swallowed');

    // Move viewBounds far away -> cooled-down starter and traffic vehicle respawn, relic NEVER respawns.
    const awayView = { minX: 200, maxX: 260, minZ: 200, maxZ: 260 };
    player.x = player.prevX = 50;
    player.z = player.prevZ = 50;
    run(engine, 22, { ...IDLE, viewBounds: awayView });
    expect(starter.state).toBe('sleeping');
    expect(car.state).toBe('sleeping');
    expect(engine.state.activePropIds).toContain(car.id);
    expect(relic.state).toBe('swallowed');
  });

  it('awards Crown Bounty when eating the #1 leader and includes bonusCoins at finish', () => {
    const { engine, player, rival } = stage('arcade', 6, 4, 1);
    rival.xp = xpAt(5) - 1;
    player.xp = xpAt(6) - 200;
    player.score = 0;
    rival.score = 1000;
    engine.state.ranking[0] = rival.id;
    engine.state.ranking[1] = player.id;
    const beforeXp = player.xp;
    const events = run(engine, 0.05);
    const bounty = events.find((e) => e.type === 'crown-bounty');
    expect(bounty).toBeDefined();
    if (bounty && bounty.type === 'crown-bounty') {
      expect(bounty.eaterId).toBe(0);
      expect(bounty.eatenId).toBe(rival.id);
      expect(bounty.bonusCoins).toBe(15);
      expect(bounty.score).toBe(500);
    }
    expect(engine.state.bonusCoins).toBe(15);
    expect(player.xp - beforeXp).toBeGreaterThan((6 + 4 * 4 + (xpAt(5) - 1) * 0.12) * 1.5);
    engine.forceFinishFreeSweep();
    expect(engine.state.coinsEarned).toBeGreaterThanOrEqual(15 + 15);
  });

  it('activates Combo Fever at 5x, awards fever coins, and clears on combo expiry', () => {
    const { engine, player, rival } = stage('arcade', 9, 1, 50);
    rival.eliminated = true;
    const seenFever: boolean[] = [];
    const food = engine.state.props.filter((p) => p.state === 'sleeping' && p.level === 1 && p.behavior === 'static').slice(0, 18);
    player.combo = 5;
    player.comboCount = 16;
    player.comboTimer = 2.0;

    // Move next bite onto player so it crosses 17 chained bites at 5x combo.
    const next = food[0];
    player.x = player.prevX = next.x;
    player.z = player.prevZ = next.z;
    for (const e of run(engine, 0.5)) if (e.type === 'fever-change') seenFever.push(e.active);
    expect(seenFever).toContain(true);
    expect(player.feverActive).toBe(true);
    expect(engine.state.bonusCoins).toBeGreaterThanOrEqual(1);

    // Move away from extra props and let combo timer expire -> fever deactivates cleanly.
    player.x = player.prevX = -63;
    player.z = player.prevZ = -63;
    for (const e of run(engine, 4.0)) if (e.type === 'fever-change') seenFever.push(e.active);
    expect(player.feverActive).toBe(false);
    expect(seenFever[seenFever.length - 1]).toBe(false);
  });

  it('spawns Golden Convoy/UFO, bursts 8 sweets, awards bonus coins, and updates danger & radarTargets', () => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[0], { difficulty: 'arcade' }));
    const player = engine.getPlayerRing();
    const other = engine.state.rings[1];
    engine.state.rings.slice(2).forEach((r) => (r.eliminated = true));
    setLevel(player, 4);
    setLevel(other, 6);
    other.x = other.prevX = player.x + 8;
    other.z = other.prevZ = player.z;
    run(engine, 0.3);
    expect(player.dangerTimer).toBeGreaterThan(0);
    expect(engine.state.radarTargets.some((t) => t.kind === 'danger')).toBe(true);
    expect(engine.state.radarTargets.some((t) => t.kind === 'edible')).toBe(true);

    // Advance past first convoy spawn timer (35..45s) with rival out of the way.
    other.eliminated = true;
    setLevel(player, 5);
    const events = run(engine, 46);
    const spawn = events.find((e) => e.type === 'convoy-spawn');
    expect(spawn).toBeDefined();
    expect(engine.state.radarTargets.some((t) => t.kind === 'special')).toBe(true);
    const convoy = engine.state.props.find((p) => p.behavior === 'loot-convoy' && p.state === 'sleeping')!;
    expect(convoy).toBeDefined();
    expect(convoy.archetype).toBe('golden-truck');

    // Swallow the convoy and verify burst + coins + event.
    const sweetsBefore = engine.state.props.filter((p) => (p.archetype === 'cupcake' || p.archetype === 'gift-box') && p.state !== 'swallowed').length;
    player.x = player.prevX = convoy.x;
    player.z = player.prevZ = convoy.z;
    const gulpEvents = run(engine, 0.6);
    expect(gulpEvents.some((e) => e.type === 'convoy-gulp' && e.byPlayer && e.bonusCoins === 12)).toBe(true);
    const sweetsAfter = engine.state.props.filter((p) => (p.archetype === 'cupcake' || p.archetype === 'gift-box') && p.state !== 'swallowed').length;
    expect(sweetsAfter).toBeGreaterThan(sweetsBefore);

    // Chapter 4+ prefers golden-ufo.
    const ch4 = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[12], { difficulty: 'arcade' }));
    ch4.state.rings.slice(1).forEach((r) => (r.eliminated = true));
    setLevel(ch4.getPlayerRing(), 5);
    const ch4Events = run(ch4, 46);
    const ufoSpawn = ch4Events.find((e) => e.type === 'convoy-spawn');
    expect(ufoSpawn && ufoSpawn.type === 'convoy-spawn' ? ufoSpawn.kind : '').toBe('golden-ufo');
  });

  it('keeps rival growth competitive across Dynamic Bracket roles', () => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[3], { difficulty: 'arcade' }));
    const player = engine.getPlayerRing();
    setLevel(player, 6);
    const ace = engine.state.rings[1]; // ace
    const prey = engine.state.rings[engine.state.rings.length - 1]; // prey
    setLevel(ace, 2);
    setLevel(prey, 6);
    const aceBefore = ace.xp;
    const preyBefore = prey.xp;
    // Eat equal XP props via direct step or checking bite growth through internal prop placement.
    const props = engine.state.props.filter((p) => p.state === 'sleeping' && p.level === 2 && p.behavior === 'static');
    ace.x = ace.prevX = props[0].x;
    ace.z = ace.prevZ = props[0].z;
    prey.x = prey.prevX = props[1].x;
    prey.z = prey.prevZ = props[1].z;
    run(engine, 0.5);
    const aceGain = ace.xp - aceBefore;
    const preyGain = prey.xp - preyBefore;
    expect(aceGain).toBeGreaterThan(preyGain * 3);
  });
});
