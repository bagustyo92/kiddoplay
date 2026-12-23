import { describe, expect, it } from 'vitest';
import { MINI_GAMES } from '../core/registry';
import { getShelves } from './categories';

describe('hub shelves', () => {
  it('puts every registered game on exactly one shelf', () => {
    const shelved = getShelves(MINI_GAMES).flatMap((shelf) => shelf.games.map((g) => g.id));
    expect([...shelved].sort()).toEqual(MINI_GAMES.map((g) => g.id).sort());
  });
});
