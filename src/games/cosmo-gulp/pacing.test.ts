import { describe, expect, it } from 'vitest';
import { COSMO_GULP_PARTS } from './catalog';
import { CosmoGulpEngine } from './engine';
import { GreedyBot, configForPart } from './engine.testkit';
import { MAX_MOVING_PROPS } from './types';

const LIMIT_SEC = 900;

function play(engine: CosmoGulpEngine, bot: GreedyBot): { drops: number; eaten: number; sweeps: number; mostMoving: number } {
  const player = engine.getPlayerRing();
  const seen = { drops: 0, eaten: 0, sweeps: 0, mostMoving: 0 };
  let { level } = player;
  while (!engine.state.finished && engine.state.elapsed < LIMIT_SEC) {
    engine.step(bot.next());
    if (player.level < level) seen.drops++;
    level = player.level;
    seen.mostMoving = Math.max(seen.mostMoving, engine.state.activePropIds.length);
    for (const e of engine.drainEvents()) {
      if (e.type === 'hole-eaten' && e.eatenId === 0) seen.eaten++;
      if (e.type === 'mega-sweep-start') seen.sweeps++;
    }
    engine.clearDirtyProps();
  }
  return seen;
}

describe('Pacing in Cozy', () => {
  it.each(COSMO_GULP_PARTS.map((part) => [part.levelId, part] as const))('part %i takes 2 to 4 minutes', (_, part) => {
    const engine = new CosmoGulpEngine(configForPart(part));
    const seen = play(engine, new GreedyBot(engine));
    expect(engine.state.won).toBe(true);
    expect(engine.state.landmarkSwallowed).toBe(part.hasLandmark);
    expect(engine.state.elapsed).toBeGreaterThanOrEqual(120);
    expect(engine.state.elapsed).toBeLessThanOrEqual(240);
    expect(seen.sweeps).toBe(1);
    expect(seen.drops + seen.eaten).toBe(0);
    expect(seen.mostMoving).toBeLessThanOrEqual(MAX_MOVING_PROPS);
  });

  it.each([3, 4, 7, 8, 11, 12, 15, 16, 19, 20])('part %i: even a very slow player can finish', (levelId) => {
    const engine = new CosmoGulpEngine(configForPart(COSMO_GULP_PARTS[levelId - 1]));
    const seen = play(engine, new GreedyBot(engine, 0.4));
    expect(engine.state.won).toBe(true);
    expect(seen.drops + seen.eaten).toBe(0);
  });
});
