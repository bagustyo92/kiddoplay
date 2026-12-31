import * as THREE from 'three';
import { BUILDING_TILES } from './tiles/buildings';
import { SMALL_TILES } from './tiles/small';
import type { TilePainter } from './tiles/painter';

/**
 * Painted detail sheet for props: windows, doors, shingles, shop signs. Drawn once per session
 * with canvas 2D, so it is crisp, works offline and cannot fail to download.
 *
 * Paint details in greys and near-white where the wall colour should show through: the tile is
 * multiplied by the part's colour. `plain` must stay pure white.
 */
export const ATLAS_SIZE = 2048;
export const ATLAS_CELLS = 8;
const CELL = ATLAS_SIZE / ATLAS_CELLS;
/** Texels kept clear at each tile edge so mipmaps do not bleed into the neighbour. */
const GUTTER = 6;

/** Tiles are added in `tiles/*.ts`, then used by name in any `ToyPart`. */
const TILES = {
  plain: () => {},
  ...BUILDING_TILES,
  ...SMALL_TILES,
} satisfies Record<string, TilePainter>;

export type AtlasTileId = keyof typeof TILES;
const ORDER = Object.keys(TILES) as AtlasTileId[];
if (ORDER.length > ATLAS_CELLS * ATLAS_CELLS) throw new Error('Prop atlas is full');

/** Maps 0..1 inside a tile (v up) to atlas UV. */
export function tileUv(id: AtlasTileId, u: number, v: number): [number, number] {
  const i = ORDER.indexOf(id), col = i % ATLAS_CELLS, row = Math.floor(i / ATLAS_CELLS), inner = CELL - GUTTER * 2;
  const x = col * CELL + GUTTER + Math.min(1, Math.max(0, u)) * inner;
  const y = row * CELL + GUTTER + (1 - Math.min(1, Math.max(0, v))) * inner;
  return [x / ATLAS_SIZE, 1 - y / ATLAS_SIZE];
}

let cached: THREE.CanvasTexture | null = null;

/** Session-cached. Marked `sharedPool` so a stage teardown leaves it alone. */
export function getPropAtlas(): THREE.CanvasTexture {
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
  ORDER.forEach((id, i) => {
    ctx.save();
    ctx.translate((i % ATLAS_CELLS) * CELL, Math.floor(i / ATLAS_CELLS) * CELL);
    ctx.beginPath();
    ctx.rect(0, 0, CELL, CELL);
    ctx.clip();
    (TILES[id] as TilePainter)(ctx, CELL);
    ctx.restore();
  });
  cached = new THREE.CanvasTexture(canvas);
  cached.colorSpace = THREE.SRGBColorSpace;
  cached.anisotropy = 4;
  cached.userData.sharedPool = true;
  return cached;
}
