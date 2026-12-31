import type * as THREE from 'three';
import type { FamilyModels } from './family';
import { MAT, cutout, type ToyPart } from './toyKit';
import { chunk, finish, flat, loft, pick, rod, spun, starPts, type P3, type Ring } from './street';

/*
 * Pickups keep fixed colours in every chapter, so a child learns each one once. They float and
 * spin, so front and back match and nothing is thin enough to vanish edge-on.
 */

const GOLD_LIGHT = 0xffdc6b;
const GOLD_DEEP = 0xe59a1c;
const RED = 0xe23d32;
const VIOLET = 0x6b4bc4;
const VIOLET_DEEP = 0x4a3296;
const SKY = 0x35b8e8;
const ORANGE_EDGE = 0xf0722a;

/** Cut-gem star: five raised ridges on both sides. 20 triangles, or 40 with a solid rim. */
const gemStar = (r: number, inner: number, rim: number, puff: number, at: P3, color: number, edge: number): ToyPart[] => {
  const pts = starPts(r, inner);
  const ring = (z: number): Ring => pts.map(([x, y]): P3 => [x, y, z]);
  return [
    { geo: flat(pts, puff), color, at: [at[0], at[1], at[2] + rim / 2] },
    { geo: flat(pts, puff), color, at: [at[0], at[1], at[2] - rim / 2], rot: [0, Math.PI, 0] },
    { geo: loft([[...ring(-rim / 2)].reverse(), [...ring(rim / 2)].reverse()], { crease: 20 }), color: edge, at },
  ];
};

const relics = (): THREE.BufferGeometry[] => {
  const pedestal = (color: number, rim: number): ToyPart[] => [
    { geo: spun([[0.4, 0], [0.4, 0.1], [0.2, 0.2], [0.16, 0.34]], 7, 35), color },
    { geo: spun([[0.16, 0.3], [0.27, 0.38], [0, 0.42]], 7, 35), color: rim },
  ];
  const eyes = (z: number, y: number): ToyPart[] => [1, -1].flatMap((f) => [1, -1].map((s): ToyPart =>
    ({ geo: spun([[0.055, 0], [0, 0.03]], 4, 90), color: VIOLET_DEEP, at: [s * 0.075, y, f * z], rot: [f * Math.PI / 2, 0, 0] })));
  return [
    finish([...pedestal(VIOLET, MAT.GOLD), ...gemStar(0.48, 0.24, 0.16, 0.13, [0, 0.86, 0], GOLD_LIGHT, GOLD_DEEP), ...eyes(0.165, 0.9)], 0.3, 0.2),
    finish([...pedestal(SKY, MAT.GOLD), ...gemStar(0.48, 0.24, 0.16, 0.13, [0, 0.86, 0], GOLD_LIGHT, GOLD_DEEP), ...eyes(0.165, 0.9)], 0.3, 0.2),
  ];
};

const magnets = (): THREE.BufferGeometry[] => {
  const path: P3[] = [[-0.32, 0.74, 0], [-0.3, 0.38, 0], [-0.13, 0.18, 0], [0.13, 0.18, 0], [0.3, 0.38, 0], [0.32, 0.74, 0]];
  const shoe = (color: number, tips: number): ToyPart[] => [
    { geo: rod(path, 0.17, 6), color },
    ...[1, -1].map((s): ToyPart => ({ geo: pick(rod([[s * 0.32, 0.72, 0], [s * 0.32, 1.0, 0]], 0.178, 6, true), (_x, y) => y > -0.5), color: tips })),
  ];
  const spark = (color: number, k: number, lean: number): ToyPart => ({
    geo: cutout([[-0.05 * k, -0.1 * k], [0.06 * k, 0.0], [0.0, 0.02 * k], [0.05 * k, 0.13 * k], [-0.06 * k, 0.01 * k], [0.0, 0.0]], 0.09), color, at: [0, 0.95, 0], rot: [0, 0, lean],
  });
  return [
    finish([...shoe(RED, 0xe9eef2), spark(MAT.GOLD, 1.5, 0)], 0.3, 0.15),
    finish([...shoe(RED, 0xe9eef2), spark(SKY, 1.5, 0.5)], 0.3, 0.15),
  ];
};

const turbos = (): THREE.BufferGeometry[] => {
  const outline: [number, number][] = [[-0.15, 0.07], [0.27, 0.62], [0.06, 0.64], [0.19, 1.12], [-0.27, 0.51], [-0.05, 0.49]];
  const bolt = (color: number, depth: number, k = 1): ToyPart => ({ geo: cutout(outline.map(([x, y]) => [x * k, 0.58 + (y - 0.58) * k]), depth), color });
  const wing = (s: 1 | -1, color: number): ToyPart[] => ([[0.46, 0.86, 0.14], [0.42, 0.68, 0.12]] as const).map(([reach, y, r], i): ToyPart => ({
    geo: rod([[s * 0.1, y - 0.16, 0], [s * 0.3, y - 0.02, 0], [s * reach, y + 0.16, 0]], [r * 0.7, r, 0.02], 4), color: i ? 0xd7eefa : color, scale: [1, 1, 1.1],
  }));
  return [
    finish([bolt(MAT.GOLD, 0.26), bolt(ORANGE_EDGE, 0.18, 1.1), ...wing(1, MAT.WHITE), ...wing(-1, MAT.WHITE)], 0.2, 0.1),
    finish([bolt(MAT.GOLD, 0.26), bolt(RED, 0.18, 1.1), ...wing(1, 0x9fe0f7), ...wing(-1, 0x9fe0f7)], 0.2, 0.1),
  ];
};

const starCrates = (): THREE.BufferGeometry[] => {
  const s = 0.82, h = 0.66;
  const badge = (yaw: number, color: number): ToyPart => ({
    geo: flat(starPts(0.24, 0.115), 0.07), color, at: [Math.sin(yaw) * (s / 2 + 0.005), h * 0.5, Math.cos(yaw) * (s / 2 + 0.005)], rot: [0, yaw, 0],
  });
  const build = (box: Partial<ToyPart>, trim: number, star: number): THREE.BufferGeometry => finish([
    { geo: loft([[[-0.41, 0, 0.41], [0.41, 0, 0.41], [0.41, 0, -0.41], [-0.41, 0, -0.41]].map(([x, y, z]): P3 => [x, y, z]).reverse(), [[-0.41, h, 0.41], [0.41, h, 0.41], [0.41, h, -0.41], [-0.41, h, -0.41]].map(([x, y, z]): P3 => [x, y, z]).reverse()], { bottom: true }), ...box },
    { geo: chunk(0.94, 0.13, 0.94, 0.04), color: trim, at: [0, h - 0.02, 0] },
    { geo: chunk(0.92, 0.1, 0.92, 0.02), color: MAT.GOLD, at: [0, 0, 0] },
    ...[0, 1, 2, 3].map((i) => badge((i * Math.PI) / 2, star)),
    { geo: flat(starPts(0.32, 0.155), 0.14), color: star, at: [0, h + 0.13, 0], rot: [-Math.PI / 2, 0, 0] },
  ], 0.3, 0.2);
  return [
    build({ color: VIOLET, tile: 'slats' }, 0x8d6be8, GOLD_LIGHT),
    build({ color: 0x8d6be8, tile: 'slats' }, VIOLET, GOLD_LIGHT),
  ];
};

export const PICKUPS: FamilyModels = {
  'golden-relic': relics,
  'power-magnet': magnets,
  'power-turbo': turbos,
  'star-crate': starCrates,
};
