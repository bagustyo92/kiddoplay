import type { MiniGameDefinition } from '../core/types';

export type ShelfId = 'action' | 'puzzle' | 'art' | 'world';

export interface ShelfDef {
  id: ShelfId;
  /** Spoken name for screen readers; the shelf itself is shown as an emblem. */
  label: string;
  gameIds: readonly string[];
}

export const SHELVES: readonly ShelfDef[] = [
  {
    id: 'action',
    label: 'Action and Speed',
    gameIds: [
      'snake-journey',
      'star-pop',
      'bouncy-roll',
      'tiny-turbo',
      'tank-royale',
      'brick-blitz',
      'ice-bonk',
      'cosmo-gulp',
    ],
  },
  {
    id: 'puzzle',
    label: 'Puzzles and Brain',
    gameIds: ['jelly-blocks', 'math-play', 'maze-tales', 'logic-land'],
  },
  { id: 'art', label: 'Art Studio', gameIds: ['pixel-pals', 'magic-trace'] },
  { id: 'world', label: 'Worlds and Pals', gameIds: ['pet-pals', 'discovery-world'] },
];

export interface Shelf extends ShelfDef {
  games: MiniGameDefinition[];
}

/** Resolves shelves to registered games. A game missing from SHELVES would be unreachable. */
export function getShelves(games: readonly MiniGameDefinition[]): Shelf[] {
  const byId = new Map(games.map((game) => [game.id, game]));
  return SHELVES.map((shelf) => ({
    ...shelf,
    games: shelf.gameIds.flatMap((id) => byId.get(id) ?? []),
  }));
}
