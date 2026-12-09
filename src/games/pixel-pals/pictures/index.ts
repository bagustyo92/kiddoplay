import type { PictureDef } from '../types';
import { CANDY_PICTURES } from './candy';
import { FARM_PICTURES } from './farm';
import { JUNGLE_PICTURES } from './jungle';
import { OCEAN_PICTURES } from './ocean';
import { SNOW_PICTURES } from './snow';
import { SPACE_PICTURES } from './space';

export const ALL_PICTURES: readonly PictureDef[] = [
  ...FARM_PICTURES,
  ...OCEAN_PICTURES,
  ...JUNGLE_PICTURES,
  ...CANDY_PICTURES,
  ...SNOW_PICTURES,
  ...SPACE_PICTURES,
];

const BY_ID = new Map<string, PictureDef>(ALL_PICTURES.map((p) => [p.id, p]));

/** Tiny placeholder used only if a picture id is missing (keeps the game crash-free). */
const FALLBACK: PictureDef = {
  id: 'fallback',
  name: 'Heart',
  palette: { R: '#FF5A6E', P: '#FFC2CC' },
  rows: ['.RR.RR.', 'RPRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
  alive: { motion: 'pulse' },
};

export function getPicture(id: string): PictureDef {
  return BY_ID.get(id) ?? FALLBACK;
}

export function hasPicture(id: string): boolean {
  return BY_ID.has(id);
}
