import { describe, expect, it } from 'vitest';
import {
  canBiteBody,
  canEatHead,
  computeStarsForScore,
  getRivalThreat,
  SnakeEngine,
} from './engine';
import { LEVELS, TOTAL_SNAKE_LEVELS, WORLDS } from './levels';
import { getHatById, getSkinById } from './wardrobe';

function deterministicRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('SnakeJourney 8 thematic high-score stages', () => {
  it('defines 8 continuous stages across 4 storybook worlds with 3 star milestones', () => {
    expect(WORLDS).toHaveLength(4);
    expect(TOTAL_SNAKE_LEVELS).toBe(8);
    LEVELS.forEach((stage, idx) => {
      expect(stage.id).toBe(idx + 1);
      expect(stage.starThresholds[0]).toBeLessThan(stage.starThresholds[1]);
      expect(stage.starThresholds[1]).toBeLessThan(stage.starThresholds[2]);
    });
  });
});

describe('SnakeEngine piece-by-piece biting, slicing & symmetric rules', () => {
  const skin = getSkinById('sunny');
  const hat = getHatById('crown');

  it('starts player at Lv 2 with 3 hearts and balanced green/red rivals immediately', () => {
    const engine = new SnakeEngine(1, skin, hat, deterministicRng());
    expect(engine.state.player.snakeLevel).toBe(2);
    expect(engine.state.hearts).toBe(3);

    const edible = engine.state.rivals.filter((r) => getRivalThreat(engine.state.player, r) === 'edible');
    const danger = engine.state.rivals.filter((r) => getRivalThreat(engine.state.player, r) === 'danger');
    expect(edible.length).toBeGreaterThanOrEqual(2);
    expect(danger.length).toBeGreaterThanOrEqual(2);
    expect(engine.state.leaderboard.length).toBe(3);
  });

  it('steers smoothly with 1-finger touch and supports Dash energy drain/recharge', () => {
    const engine = new SnakeEngine(1, skin, hat, deterministicRng());
    const p = engine.state.player;

    for (let i = 0; i < 15; i++) {
      engine.step(0.03, { active: true, worldX: p.x, worldY: p.y + 260, dash: true });
    }
    expect(Math.abs(engine.state.player.angle - Math.PI / 2)).toBeLessThan(0.25);
    expect(engine.state.dashEnergy).toBeLessThan(0.9);
    const drained = engine.state.dashEnergy;

    for (let i = 0; i < 15; i++) {
      engine.step(0.03, { active: false, worldX: 0, worldY: 0, dash: false });
    }
    expect(engine.state.dashEnergy).toBeGreaterThan(drained);
  });

  it('slices a rival mid-body into glowing severed chunks, drops rival level, and keeps rival ALIVE until head is eaten', () => {
    const engine = new SnakeEngine(1, skin, hat, deterministicRng());
    const p = engine.state.player;
    p.snakeLevel = 5;
    p.invulnTimer = 0;

    // Give rival 11 segments (Lv 4) at real segment spacing stretching cleanly away
    const rival = engine.state.rivals[0];
    rival.snakeLevel = 4;
    rival.targetSegments = 11;
    rival.radius = 28;
    const spacing = rival.radius * 0.62;
    rival.x = 700;
    rival.y = 500;
    rival.angle = 0;
    rival.segments = Array.from({ length: 11 }, (_, idx) => ({
      x: rival.x - idx * spacing,
      y: rival.y,
    }));

    // Position player right on rival's middle segment (index 5)!
    p.x = rival.segments[5].x;
    p.y = rival.segments[5].y;
    p.segments[0] = { x: p.x, y: p.y };

    const rivalsBefore = engine.state.rivals.length;
    const events = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });

    // Rival is sliced, NOT killed!
    expect(events.some((e) => e.type === 'bite_segment' && e.slicedCount >= 4)).toBe(true);
    expect(engine.state.rivals.length).toBe(rivalsBefore);
    expect(rival.segments.length).toBeLessThan(11);
    expect(rival.snakeLevel).toBeLessThan(4); // Level dropped dynamically!
    expect(rival.bodyBiteCooldown).toBeGreaterThan(0.1); // 0.16s rhythmic bite cadence

    // Detached tail segments are now glowing severed chunks on the ground!
    const chunks = engine.state.foods.filter((f) => f.isChunk);
    expect(chunks.length).toBeGreaterThanOrEqual(4);
    expect(chunks[0].ttl).toBeGreaterThan(15);

    // Eating the rival's HEAD now actually finishes & defeats it!
    p.x = rival.x + 4;
    p.y = rival.y;
    p.segments[0] = { x: p.x, y: p.y };
    const headEvents = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(headEvents.some((e) => e.type === 'eat_rival')).toBe(true);
    expect(engine.state.rivalsPopped).toBe(1);
    expect(engine.state.rivals.length).toBe(rivalsBefore - 1);
  });

  it('applies exact symmetric rule when RED rival bites/slices OUR tail: level drops & tail detaches, but 3 Hearts stay FULL!', () => {
    const engine = new SnakeEngine(2, skin, hat, deterministicRng());
    const p = engine.state.player;
    p.snakeLevel = 4;
    p.targetSegments = 11;
    p.invulnTimer = 0;
    p.x = 600;
    p.y = 500;
    p.angle = 0;
    p.segments = Array.from({ length: 11 }, (_, idx) => ({
      x: p.x - idx * 28,
      y: p.y,
    }));

    // Put a Lv 6 RED rival biting the middle of OUR tail (index 5)
    const rival = engine.state.rivals[0];
    rival.snakeLevel = 6;
    rival.x = p.segments[5].x;
    rival.y = p.segments[5].y;
    rival.segments[0] = { x: rival.x, y: rival.y };

    const events = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });

    expect(events.some((e) => e.type === 'tail_bitten')).toBe(true);
    expect(engine.state.hearts).toBe(3); // Hearts STAY FULL on body bite!
    expect(engine.state.status).toBe('playing');
    expect(p.segments.length).toBeLessThan(11);
    expect(p.snakeLevel).toBeLessThan(4); // Our level dropped with our tail!
    expect(engine.state.foods.some((f) => f.isChunk)).toBe(true);
  });

  it('allows equal-level YELLOW snakes to nibble each other tails (dropping them to GREEN!) while bouncing head-to-head', () => {
    const engine = new SnakeEngine(1, skin, hat, deterministicRng());
    const p = engine.state.player;
    p.snakeLevel = 3;
    p.invulnTimer = 0;

    const rival = engine.state.rivals[0];
    rival.snakeLevel = 3;
    rival.targetSegments = 9;
    rival.x = p.x + 150;
    rival.y = p.y;
    rival.segments = Array.from({ length: 9 }, (_, idx) => ({
      x: rival.x - idx * 26,
      y: rival.y,
    }));

    expect(canBiteBody(p, rival)).toBe(true);
    expect(canEatHead(p, rival)).toBe(false);

    // Sneak behind Yellow rival and slice segment 5!
    p.x = rival.segments[5].x;
    p.y = rival.segments[5].y;
    p.segments[0] = { x: p.x, y: p.y };

    const events = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(events.some((e) => e.type === 'bite_segment')).toBe(true);
    expect(rival.snakeLevel).toBeLessThan(3);
    // Now rival turned GREEN (edible head!)
    expect(getRivalThreat(p, rival)).toBe('edible');
    expect(canEatHead(p, rival)).toBe(true);
  });

  it('costs 1 heart only when RED rival eats player HEAD, and ends run when 3 hearts empty', () => {
    const engine = new SnakeEngine(2, skin, hat, deterministicRng());
    const p = engine.state.player;
    p.snakeLevel = 2;
    p.invulnTimer = 0;

    const rival = engine.state.rivals[0];
    rival.snakeLevel = 6;
    rival.x = p.x + 6;
    rival.y = p.y;
    rival.segments[0] = { x: rival.x, y: rival.y };

    const e1 = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(e1.some((e) => e.type === 'bump' && e.heartsLeft === 2)).toBe(true);
    expect(engine.state.hearts).toBe(2);
    expect(engine.state.status).toBe('playing');

    p.invulnTimer = 0;
    rival.x = p.x + 6;
    rival.y = p.y;
    rival.segments[0] = { x: rival.x, y: rival.y };
    engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(engine.state.hearts).toBe(1);

    p.invulnTimer = 0;
    rival.x = p.x + 6;
    rival.y = p.y;
    rival.segments[0] = { x: rival.x, y: rival.y };
    const e3 = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(engine.state.hearts).toBe(0);
    expect(engine.state.status).toBe('finished');
    expect(e3.some((e) => e.type === 'run_end')).toBe(true);
  });

  it('lets Rainbow Star Shield slice & eat even giant RED rivals', () => {
    const engine = new SnakeEngine(3, skin, hat, deterministicRng());
    const p = engine.state.player;
    p.snakeLevel = 2;
    p.shieldTimer = 5;

    const rival = engine.state.rivals[0];
    rival.snakeLevel = 9;
    expect(canBiteBody(p, rival)).toBe(true);
    expect(canEatHead(p, rival)).toBe(true);
  });

  it('emits milestone unlock event at Star 1 while continuing endless high-score play', () => {
    const engine = new SnakeEngine(1, skin, hat, deterministicRng());
    engine.state.score = engine.state.stage.starThresholds[0] + 5;

    const events = engine.step(0.016, { active: false, worldX: 0, worldY: 0 });
    expect(events.some((e) => e.type === 'milestone' && e.stars === 1 && e.unlockedNextStage)).toBe(true);
    expect(engine.state.status).toBe('playing');
  });

  it('computes 0-3 stars accurately against stage score thresholds', () => {
    expect(computeStarsForScore(20, [60, 160, 320])).toBe(0);
    expect(computeStarsForScore(60, [60, 160, 320])).toBe(1);
    expect(computeStarsForScore(200, [60, 160, 320])).toBe(2);
    expect(computeStarsForScore(400, [60, 160, 320])).toBe(3);
  });
});
