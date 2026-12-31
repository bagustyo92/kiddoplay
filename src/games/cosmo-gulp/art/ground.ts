import * as THREE from 'three';
import type { DisposalRegistry } from '../assets';
import { CITY_GRID } from '../catalog';
import type {
  ChapterDef,
  CityBlock,
  CityPlan,
  CosmoGulpChapterId,
  DistrictKind,
  GroundFeature,
  GroundFeatureKind,
} from '../types';
import { RENDER_ORDER } from './propMaterial';

export interface CityGround {
  root: THREE.Group;
  setDark(isDark: boolean): void;
}

/* The street level is flat coloured shapes on fixed heights, so edges stay sharp at every zoom.
   Layers are 0.0075 apart in the city and 0.012 outside, where the camera is always further away. */
const city = (step: number): number => -0.127 + step * 0.0075;
const country = (step: number): number => -0.29 + step * 0.012;
const Y = {
  HEDGE: country(0), FIELD: country(1), CROP: country(2), BELT: country(3), FOOTPATH: country(4), BANK: country(5), SHALLOW: country(6), RIVER: country(7), LANE_EDGE: country(8), LANE: country(9), TREE_SHADE: country(10), TREE: country(11), TREE_LIGHT: country(12),
  ROAD: city(0), PATCH: city(1), MARK: city(2), SHADE: city(3), KERB_FACE: city(4), KERB: city(5), JOINT: city(6), SLAB: city(7),
  EDGE: city(8), LAWN: city(9), STRIPE: city(10), TUFT: city(11), F0: city(12), F1: city(13), F2: city(14), F3: city(15), F4: city(16), F5: city(17), F6: city(18),
} as const;

interface GroundTheme {
  roadEdge: number;
  roadCrown: number;
  roadPatch: number;
  roadJunction: number;
  roadShade: number;
  paint: number;
  paintWarm: number;
  junctionChevron?: number;
  kerb: number;
  kerbFace: number;
  lawnEdge: number;
  lawnDark: number;
  downtownEdge: number;
  shopsEdge: number;
  path: number;
  pathEdge: number;
  pathStone: number;
  soil: number;
  wood: number;
  woodDark: number;
  leaf: number;
  leafLight: number;
  sand: number;
  sandDark: number;
  water: number;
  waterDeep: number;
  waterLight: number;
  foam: number;
  flowerHues: readonly number[];
  plazaCool: readonly [number, number, number]; // base, tint, accent
  plazaWarm: readonly [number, number, number];
  plazaCore: number;
  downtownDot: number;
  plazaDot: number;
  matBase: number;
  matBg: number;
  matSpotA: number;
  matSpotB: number;
  matSpotC: number;
  bayDark: number;
  bayLight: number;
  drivewayBase: number;
  drivewayAlt: number;
  countryBase: number;
  belt: number;
  crops: ReadonlyArray<readonly [number, number]>;
  copses: ReadonlyArray<readonly [number, number]>;
  copseShade: number;
  eveningTint: number;
  countryStyle: 'farmland' | 'beach-ocean' | 'starlight';
}

const THEMES: Record<CosmoGulpChapterId, GroundTheme> = {
  'sunny-toytown': {
    roadEdge: 0x55606c, roadCrown: 0x6d7985, roadPatch: 0x5a6571, roadJunction: 0x616c78, roadShade: 0x434d59,
    paint: 0xf8f0da, paintWarm: 0xf6cf6a,
    kerb: 0xf7f1e2, kerbFace: 0xaaa495,
    lawnEdge: 0x4c8c45, lawnDark: 0x5a9f4c, downtownEdge: 0x8f9ba4, shopsEdge: 0xa98a68,
    path: 0xf0d9a6, pathEdge: 0xc29f68, pathStone: 0xe0c38a,
    soil: 0x8a5a38, wood: 0xd39a5c, woodDark: 0x8f5d35, leaf: 0x4f9f4c, leafLight: 0x86c95c,
    sand: 0xf4dda2, sandDark: 0xdcbc78, water: 0x55c0e2, waterDeep: 0x379fcb, waterLight: 0xa6e6ee, foam: 0xe9fbfb,
    flowerHues: [0xe4513f, 0xf7c644, 0xef86a8, 0xfff3d9],
    plazaCool: [0xe3d3ad, 0xd6bd8a, 0x7fb0b5],
    plazaWarm: [0xeddcb4, 0xdfc48f, 0xd98a63],
    plazaCore: 0xf7ebcd,
    downtownDot: 0x8b98a3, plazaDot: 0xf08a3c,
    matBase: 0x37a7a3, matBg: 0xfff3d9, matSpotA: 0xf7c644, matSpotB: 0xf08a3c, matSpotC: 0xef86a8,
    bayDark: 0x74808b, bayLight: 0x6b7783, drivewayBase: 0xcabda3, drivewayAlt: 0xe5dbc7,
    countryBase: 0x5fa552, belt: 0x7cc062,
    crops: [[0x8fce72, 0x9ed97f], [0xe8cd72, 0xdcb955], [0x7fc068, 0x93cf77], [0xb7d873, 0xa7cc62], [0xcf9f68, 0xbf8c55], [0x89c96f, 0x7cbd64]],
    copses: [[0x55a350, 0x7cc25a], [0x4a9852, 0x69b358], [0x6bae4a, 0xa2d566]],
    copseShade: 0x4c8c45,
    eveningTint: 0xc4a99c,
    countryStyle: 'farmland',
  },
  'golden-farmstead': {
    roadEdge: 0x785f46, roadCrown: 0x927658, roadPatch: 0x83684c, roadJunction: 0x876c50, roadShade: 0x5c4733,
    paint: 0xfff2d2, paintWarm: 0xf6c552,
    kerb: 0xf5e5c2, kerbFace: 0xb39d76,
    lawnEdge: 0x748236, lawnDark: 0x839140, downtownEdge: 0xa18762, shopsEdge: 0x9b6d43,
    path: 0xf2d99e, pathEdge: 0xb88f53, pathStone: 0xe0bd7a,
    soil: 0x7e4d2d, wood: 0xc98b49, woodDark: 0x82512b, leaf: 0x7d9e3f, leafLight: 0xb8c958,
    sand: 0xeed192, sandDark: 0xd4b06b, water: 0x65bcd0, waterDeep: 0x429cb3, waterLight: 0xa8e0e6, foam: 0xf2faf6,
    flowerHues: [0xf7c644, 0xd94836, 0xf08a3c, 0xfff3d9],
    plazaCool: [0xe6cf9e, 0xd3b67e, 0xc96a1b],
    plazaWarm: [0xecd8ac, 0xdac08c, 0xc44831],
    plazaCore: 0xfff2d4,
    downtownDot: 0xa88b5f, plazaDot: 0xc96a1b,
    matBase: 0xb58638, matBg: 0xfff3d6, matSpotA: 0xf7c644, matSpotB: 0xd95d24, matSpotC: 0x7ba846,
    bayDark: 0x8a7054, bayLight: 0x7d654b, drivewayBase: 0xc7a778, drivewayAlt: 0xe5cca0,
    countryBase: 0x8f9a44, belt: 0xa8b552,
    crops: [[0xe8c55a, 0xd9b040], [0xd4a448, 0xc29036], [0xb4bd58, 0xa2ac46], [0xe6d47c, 0xd4bf62], [0xc78946, 0xb47736], [0x9eb24c, 0x8ca03c]],
    copses: [[0xd98a2e, 0xf2b544], [0xc45e31, 0xe8864b], [0x8ea644, 0xb5c956]],
    copseShade: 0x6c592d,
    eveningTint: 0xc9a184,
    countryStyle: 'farmland',
  },
  'coral-boardwalk': {
    roadEdge: 0x75766f, roadCrown: 0x8d8e86, roadPatch: 0x7e7f77, roadJunction: 0x82847c, roadShade: 0x575b5a,
    paint: 0xfcf8ed, paintWarm: 0x63dce0,
    kerb: 0xfff6e2, kerbFace: 0xbdb095,
    lawnEdge: 0x458e62, lawnDark: 0x4fa36f, downtownEdge: 0x78a8b2, shopsEdge: 0xb3885a,
    path: 0xf7e6be, pathEdge: 0xc9ae79, pathStone: 0xebd3a2,
    soil: 0xa67a50, wood: 0xdca96e, woodDark: 0x996a3f, leaf: 0x3ea868, leafLight: 0x74d188,
    sand: 0xf7e2ae, sandDark: 0xe3c888, water: 0x2cb7cc, waterDeep: 0x168da6, waterLight: 0x7de3ec, foam: 0xf0fcfc,
    flowerHues: [0xf26457, 0xffd147, 0xff94b4, 0xfff6e6],
    plazaCool: [0xead9b5, 0xd8c398, 0x1fa4b5],
    plazaWarm: [0xf2dec0, 0xe2c79d, 0xf26d5b],
    plazaCore: 0xfff6e2,
    downtownDot: 0x3fa9b8, plazaDot: 0xf26d5b,
    matBase: 0x27b0b8, matBg: 0xfff6e4, matSpotA: 0xffd147, matSpotB: 0xf26d5b, matSpotC: 0x52c985,
    bayDark: 0x788284, bayLight: 0x6f797b, drivewayBase: 0xd9bf91, drivewayAlt: 0xf0dfb8,
    countryBase: 0x1a9ab3, belt: 0xf2dea8,
    crops: [[0x28b3c7, 0x3cc7d9], [0x1c99b0, 0x2cb0c4]],
    copses: [[0x38a86a, 0x6bd488], [0x45b878, 0x82e096]],
    copseShade: 0xb8a372,
    eveningTint: 0xa6bfd1,
    countryStyle: 'beach-ocean',
  },
  'candy-carnival': {
    roadEdge: 0x524066, roadCrown: 0x65507c, roadPatch: 0x5d4a72, roadJunction: 0x5d4a72, roadShade: 0x3f314f,
    paint: 0xfff2f6, paintWarm: 0xfbe08a,
    kerb: 0xfff3eb, kerbFace: 0xc29fa9,
    lawnEdge: 0x5c967e, lawnDark: 0x66ad90, downtownEdge: 0xa67c9b, shopsEdge: 0xc47e96,
    path: 0xffe8da, pathEdge: 0xd49eb0, pathStone: 0xf7cdd8,
    soil: 0x8f5b6a, wood: 0xe3a87b, woodDark: 0x99614a, leaf: 0x54ba95, leafLight: 0x87dec0,
    sand: 0xffdfc8, sandDark: 0xf0c2a8, water: 0xf088ad, waterDeep: 0xd45b89, waterLight: 0xffbad2, foam: 0xfff2f7,
    flowerHues: [0xf25c84, 0xffd14d, 0x45c4b0, 0xfff5ec],
    plazaCool: [0xf5d6e0, 0xe8b8c8, 0x48bfa9],
    plazaWarm: [0xfbe2d4, 0xf2c2d2, 0xe85a80],
    plazaCore: 0xfff7f0,
    downtownDot: 0xb586b8, plazaDot: 0xf25c84,
    matBase: 0x48bfa9, matBg: 0xfff3eb, matSpotA: 0xffd14d, matSpotB: 0xf25c84, matSpotC: 0x9a77e0,
    bayDark: 0x6f5982, bayLight: 0x644f75, drivewayBase: 0xe3bcc8, drivewayAlt: 0xf7dce4,
    countryBase: 0x9fd4b8, belt: 0xf5c8d6,
    crops: [[0x9ee0c4, 0xb2ead2], [0xf7c6d6, 0xffd6e4], [0xfce0a2, 0xffeaba], [0xc9bce8, 0xd9cef2], [0xb4e3b8, 0xc7efd0], [0xf7d0bd, 0xffdfd0]],
    copses: [[0xf28db0, 0xffbcd4], [0x58c7a8, 0x8fe6cc], [0xb693e0, 0xd7c2f2]],
    copseShade: 0x8c7096,
    eveningTint: 0xc2a3b8,
    countryStyle: 'farmland',
  },
  'starlight-metro': {
    roadEdge: 0x2a3d4f, roadCrown: 0x395066, roadPatch: 0x32475c, roadJunction: 0x32475c, roadShade: 0x1d2b38,
    paint: 0x9cf7f2, paintWarm: 0x42ede4, junctionChevron: 0x56f2ff,
    kerb: 0x8ca6b8, kerbFace: 0x4a6275,
    lawnEdge: 0x1d5e5f, lawnDark: 0x267373, downtownEdge: 0x388591, shopsEdge: 0x3e6f82,
    path: 0x6a93ab, pathEdge: 0x325269, pathStone: 0x82b2cc,
    soil: 0x2a3e4f, wood: 0x5e7d94, woodDark: 0x394f61, leaf: 0x24a6a6, leafLight: 0x5be3dc,
    sand: 0x537b94, sandDark: 0x38586e, water: 0x2088ab, waterDeep: 0x155d7a, waterLight: 0x45d8e0, foam: 0x96f7f7,
    flowerHues: [0x45f0e6, 0xffb347, 0x6ec2ff, 0xe8fafc],
    plazaCool: [0x3c5870, 0x4c6e8a, 0x38e0d4],
    plazaWarm: [0x435e78, 0x547491, 0xffa040],
    plazaCore: 0x7be8e4,
    downtownDot: 0x45f0e6, plazaDot: 0xffa040,
    matBase: 0x267f99, matBg: 0x8db2c7, matSpotA: 0xffb347, matSpotB: 0x45f0e6, matSpotC: 0x6ec2ff,
    bayDark: 0x3a5269, bayLight: 0x314659, drivewayBase: 0x456078, drivewayAlt: 0x5a7c99,
    countryBase: 0x182b3f, belt: 0x2b4d63,
    crops: [[0x1e344b, 0x27435e], [0x1a3b4e, 0x224c63], [0x223852, 0x2d4866], [0x1d3f54, 0x26516b], [0x253952, 0x314a69], [0x1b3247, 0x234059]],
    copses: [[0x25b8b8, 0x6cf2ed], [0xd48d36, 0xffca66], [0x3d94d6, 0x82cfff]],
    copseShade: 0x142230,
    eveningTint: 0x9ab0c4,
    countryStyle: 'starlight',
  },
};

/** Pavement slab tones and the ground inside the pavement, per chapter & district. */
function districtLook(chapterId: CosmoGulpChapterId, d: DistrictKind): { slabs: readonly number[]; base: number; alt: number } {
  if (chapterId === 'golden-farmstead') {
    const map: Record<DistrictKind, { slabs: readonly number[]; base: number; alt: number }> = {
      park: { slabs: [0xe6d4a8, 0xd4be8b, 0xddc99a], base: 0x90a846, alt: 0xa6bd56 },
      homes: { slabs: [0xe3d2ad, 0xcfbc92, 0xd9c7a0], base: 0x9eb252, alt: 0xb5c564 },
      shops: { slabs: [0xdcb889, 0xcca16c, 0xd4ac7b], base: 0xc28a56, alt: 0xd49d6a },
      plaza: { slabs: [0xead5ab, 0xd7bc8b, 0xe0c89b], base: 0xd9bb86, alt: 0xe8ce9e },
      parking: { slabs: [0xcfc1a6, 0xbab095, 0xc4b89d], base: 0xa6a862, alt: 0x8c9248 },
      downtown: { slabs: [0xcfc2aa, 0xb8aa90, 0xc3b69d], base: 0xbfb092, alt: 0xcfc1a5 },
    };
    return map[d];
  }
  if (chapterId === 'coral-boardwalk') {
    const map: Record<DistrictKind, { slabs: readonly number[]; base: number; alt: number }> = {
      park: { slabs: [0xf2e0b8, 0xe0caa0, 0xe8d5ac], base: 0x62be72, alt: 0x7ad084 },
      homes: { slabs: [0xeee0c4, 0xdacaa8, 0xe4d5b6], base: 0x70c47a, alt: 0x8ad492 },
      shops: { slabs: [0xe6c79a, 0xd4b07e, 0xddbc8c], base: 0xd9a870, alt: 0xe6bb85 },
      plaza: { slabs: [0xf5e5c2, 0xe2cfa4, 0xecdbb3], base: 0xedd5a4, alt: 0xf7e4ba },
      parking: { slabs: [0xd6d2c5, 0xc2beb0, 0xccc8ba], base: 0x9ec494, alt: 0x78ad7a },
      downtown: { slabs: [0xc8d9db, 0xb0c6c9, 0xbccfd2], base: 0xa8bfc4, alt: 0xbcd0d4 },
    };
    return map[d];
  }
  if (chapterId === 'candy-carnival') {
    const map: Record<DistrictKind, { slabs: readonly number[]; base: number; alt: number }> = {
      park: { slabs: [0xf7dce4, 0xe6c3ce, 0xefd0d9], base: 0x84cca9, alt: 0x9cdbb9 },
      homes: { slabs: [0xf5e0e6, 0xe2c7cf, 0xecd3da], base: 0x94d1b4, alt: 0xaae0c6 },
      shops: { slabs: [0xf5d0db, 0xe3b6c4, 0xecc3cf], base: 0xeba0b8, alt: 0xf5b9cb },
      plaza: { slabs: [0xfce8dc, 0xebd0c2, 0xf3dcca], base: 0xf5c8d6, alt: 0xfae0e8 },
      parking: { slabs: [0xdcced9, 0xc7b6c4, 0xd1c2ce], base: 0xa79ac9, alt: 0x8d82b0 },
      downtown: { slabs: [0xd9cde0, 0xc2b3cc, 0xcdbfd6], base: 0xc2b0d4, alt: 0xd4c5e3 },
    };
    return map[d];
  }
  if (chapterId === 'starlight-metro') {
    const map: Record<DistrictKind, { slabs: readonly number[]; base: number; alt: number }> = {
      park: { slabs: [0x4c6b80, 0x3b5669, 0x436075], base: 0x2e7f7d, alt: 0x3c9894 },
      homes: { slabs: [0x506c82, 0x3e586e, 0x476278], base: 0x32757c, alt: 0x408b91 },
      shops: { slabs: [0x4d6b85, 0x3c5870, 0x44617a], base: 0x3d5c78, alt: 0x4d7191 },
      plaza: { slabs: [0x52748c, 0x405e75, 0x496980], base: 0x3a5a75, alt: 0x4b7091 },
      parking: { slabs: [0x415669, 0x324454, 0x3a4d5e], base: 0x2c5661, alt: 0x224652 },
      downtown: { slabs: [0x486278, 0x374f63, 0x40586e], base: 0x385066, alt: 0x47647d },
    };
    return map[d];
  }
  // sunny-toytown default (original)
  const map: Record<DistrictKind, { slabs: readonly number[]; base: number; alt: number }> = {
    park: { slabs: [0xe4d9bf, 0xd3c5a3, 0xdacdae], base: 0x70b858, alt: 0x86c866 },
    homes: { slabs: [0xe0d9c9, 0xcdc4b0, 0xd5cdbb], base: 0x7ec061, alt: 0x93cf70 },
    shops: { slabs: [0xe9d3b3, 0xdbbf98, 0xe1c8a5], base: 0xd79e7a, alt: 0xe2b08c },
    plaza: { slabs: [0xeadec3, 0xd8c59d, 0xdfcfab], base: 0xd9c394, alt: 0xe8d6ad },
    parking: { slabs: [0xd8d5cb, 0xc3bfb3, 0xcccabf], base: 0x7ec061, alt: 0x5a9f4c },
    downtown: { slabs: [0xd2d6d6, 0xb9c0c3, 0xc3c9cb], base: 0xb9c2c9, alt: 0xc8d0d5 },
  };
  return map[d];
}

type P2 = readonly [number, number];

const random = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];

/* ---- Outlines ---- */

const rectPts = (x: number, z: number, hx: number, hz: number): P2[] => [[x - hx, z - hz], [x - hx, z + hz], [x + hx, z + hz], [x + hx, z - hz]];
const roundRect = (x: number, z: number, hx: number, hz: number, r: number, seg = 3): P2[] => {
  const out: P2[] = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= seg; i++) {
      const a = (a0 + i / seg) * (Math.PI / 2);
      out.push([x + sx * (hx - r) + Math.cos(a) * r, z + sz * (hz - r) + Math.sin(a) * r]);
    }
  }
  return out;
};
const ngon = (x: number, z: number, r: number, n: number, turn = 0, rz = r): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = turn + (i * Math.PI * 2) / n; return [x + Math.cos(a) * r, z + Math.sin(a) * rz] as const; });
const blob = (x: number, z: number, rx: number, rz: number, n: number, seed: number, lump = 0.08): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n, k = 1 - lump + lump * Math.sin(a * 3 + seed) * Math.cos(a * 2 + seed * 1.7);
    const c = Math.cos(a), s = Math.sin(a);
    return [x + Math.sign(c) * Math.abs(c) ** 0.82 * rx * k, z + Math.sign(s) * Math.abs(s) ** 0.82 * rz * k] as const;
  });

/* ---- Painter ---- */

interface Shape { y: number; xz: number[]; rgb: number[] }

class Painter {
  private readonly cells = new Map<string, Shape[]>();
  private readonly colors = new Map<number, THREE.Color>();
  triangles = 0;

  constructor(private readonly cellSize: number, private readonly half: number) {}

  private rgb(hex: number): THREE.Color {
    let c = this.colors.get(hex);
    if (!c) this.colors.set(hex, (c = new THREE.Color(hex)));
    return c;
  }

  poly(y: number, pts: readonly P2[], color: number | readonly number[], centre?: number): void {
    const col = (i: number): THREE.Color => this.rgb(typeof color === 'number' ? color : color[i]);
    const xz: number[] = [], rgb: number[] = [];
    let mx = 0, mz = 0;
    for (const [x, z] of pts) { mx += x / pts.length; mz += z / pts.length; }
    const tri = (a: P2, b: P2, c: P2, ca: THREE.Color, cb: THREE.Color, cc: THREE.Color): void => {
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
      for (const [p, k] of (up ? [[a, ca], [b, cb], [c, cc]] : [[a, ca], [c, cc], [b, cb]]) as ReadonlyArray<readonly [P2, THREE.Color]>) {
        xz.push(p[0], p[1]);
        rgb.push(k.r, k.g, k.b);
      }
    };
    if (centre !== undefined) for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; tri([mx, mz], pts[i], pts[j], this.rgb(centre), col(i), col(j)); }
    else for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1], col(0), col(i), col(i + 1));
    this.triangles += xz.length / 6;
    const out = Math.max(Math.abs(mx), Math.abs(mz)) > this.half, s = out ? 48 : this.cellSize;
    const key = `${out ? 'o' : 'c'}${Math.floor((mx + this.half) / s)},${Math.floor((mz + this.half) / s)}`;
    let list = this.cells.get(key);
    if (!list) this.cells.set(key, (list = []));
    list.push({ y, xz, rgb });
  }
  rect(y: number, x: number, z: number, hx: number, hz: number, color: number | readonly number[]): void { this.poly(y, rectPts(x, z, hx, hz), color); }
  band(y: number, a: readonly P2[], b: readonly P2[], color: number, closed = true): void {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) { const j = (i + 1) % a.length; this.poly(y, [a[i], a[j], b[j], b[i]], color); }
  }

  build(material: THREE.Material): THREE.BatchedMesh {
    const mesh = new THREE.BatchedMesh(this.cells.size, this.triangles * 3, 0, material);
    for (const shapes of this.cells.values()) {
      shapes.sort((a, b) => b.y - a.y);
      const pos: number[] = [], rgb: number[] = [];
      for (const s of shapes) {
        for (let i = 0; i < s.xz.length; i += 2) pos.push(s.xz[i], s.y, s.xz[i + 1]);
        for (const v of s.rgb) rgb.push(v);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      mesh.setMatrixAt(mesh.addInstance(mesh.addGeometry(g)), new THREE.Matrix4());
      g.dispose();
    }
    mesh.sortObjects = false;
    return mesh;
  }
}

/* ---- Small marks ---- */

const tuft = (p: Painter, t: GroundTheme, x: number, z: number, s: number): void => {
  p.poly(Y.TUFT, [[x - 0.22 * s, z], [x, z], [x - 0.26 * s, z - 0.44 * s]], t.lawnDark);
  p.poly(Y.TUFT, [[x + 0.02 * s, z], [x + 0.22 * s, z], [x + 0.2 * s, z - 0.55 * s]], t.lawnDark);
};

/* ---- Roads ---- */

function paintRoads(p: Painter, plan: CityPlan, t: GroundTheme, rnd: () => number): void {
  const { road: ROAD, block: BLOCK } = CITY_GRID, hw = ROAD / 2, half = plan.half, count = plan.roads.length / 2;
  const line = (i: number): number => -half + hw + i * (BLOCK + ROAD);
  const at = (axis: 'x' | 'z', c: number, along: number, across: number): P2 => (axis === 'x' ? [along, c + across] : [c + across, along]);

  for (const axis of ['x', 'z'] as const) {
    for (let i = 0; i < count; i++) {
      const c = line(i), ringRoad = i === 0 || i === count - 1;
      for (let j = 0; j < count - 1; j++) {
        const a = line(j) + hw, b = a + BLOCK;
        const strip = (y: number, a0: number, a1: number, c0: number, c1: number, col: number | readonly number[]): void =>
          p.poly(y, [at(axis, c, a0, c0), at(axis, c, a1, c0), at(axis, c, a1, c1), at(axis, c, a0, c1)], col);
        const lo = i === 0 ? -hw : -hw - 0.2;
        const hi = i === count - 1 ? hw : hw + 0.2;
        strip(Y.ROAD, a, b, lo, 0, [t.roadEdge, t.roadEdge, t.roadCrown, t.roadCrown]);
        strip(Y.ROAD, a, b, 0, hi, [t.roadCrown, t.roadCrown, t.roadEdge, t.roadEdge]);
        for (let k = 0; k < 4; k++) strip(Y.MARK, a + 4.75 + k * 2.7, a + 6.15 + k * 2.7, -0.09, 0.09, t.paintWarm);
        for (const end of [a, b]) {
          const d = end === a ? 1 : -1;
          if (!ringRoad) for (let k = 0; k < 4; k++) { const u = (k - 1.5) * 1.44; strip(Y.MARK, end + d * 1.05, end + d * 2.75, u - 0.38, u + 0.38, t.paint); }
          const side = (axis === 'x') === (d < 0) ? 1 : -1;
          strip(Y.MARK, end + d * 3.3, end + d * 3.62, side * 0.22, side * (hw - 0.3), t.paint);
        }
        if (rnd() < 0.55) {
          const u = a + 5 + rnd() * 8, v = (rnd() < 0.5 ? -1 : 1) * 1.65;
          p.poly(Y.PATCH, rectPts(...at(axis, c, u, v), axis === 'x' ? 1.1 : 0.62, axis === 'x' ? 0.62 : 1.1), t.roadPatch);
        }
      }
    }
  }
  for (const j of plan.junctions) {
    p.rect(Y.ROAD, j.x, j.z, j.halfX, j.halfZ, t.roadJunction);
    if (t.junctionChevron !== undefined) {
      // Crisp glowing-cyan junction corner ticks & centre diamond for Starlight Metro.
      p.poly(Y.MARK, ngon(j.x, j.z, 0.72, 4, 0), t.junctionChevron);
      p.poly(Y.PATCH, ngon(j.x, j.z, 0.44, 4, 0), t.roadJunction);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cx = j.x + sx * (j.halfX - 0.9), cz = j.z + sz * (j.halfZ - 0.9);
        p.poly(Y.MARK, [[cx, cz], [cx - sx * 0.85, cz], [cx - sx * 0.85, cz - sz * 0.14], [cx - sx * 0.14, cz - sz * 0.14], [cx - sx * 0.14, cz - sz * 0.85], [cx, cz - sz * 0.85]], t.junctionChevron);
      }
    }
  }
  for (const b of plan.blocks) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = b.x + sx * b.halfX, z = b.z + sz * b.halfZ;
    p.poly(Y.ROAD, [[x, z], [x - sx * 1.8, z], [x, z - sz * 1.8]], t.roadEdge);
  }
}

/* ---- Blocks ---- */

function paintBlock(p: Painter, b: CityBlock, chapterId: CosmoGulpChapterId, t: GroundTheme, rnd: () => number): void {
  const { x, z, halfX: h } = b, side = CITY_GRID.sidewalk, look = districtLook(chapterId, b.district), r = 1.5, inner = h - side;
  p.poly(Y.SHADE, roundRect(x - 0.24, z - 0.24, h, h, r, 1), t.roadShade);
  p.poly(Y.KERB_FACE, roundRect(x, z + 0.17, h, h, r, 1), t.kerbFace);
  p.poly(Y.KERB, roundRect(x, z, h, h, r), t.kerb);
  p.poly(Y.JOINT, roundRect(x, z, h - 0.2, h - 0.2, r - 0.15, 2), look.slabs[0]);

  const n = 8, len = (h - side) * 2 + 0.4, s = len / n, mid = h - 0.2 - (side - 0.2) / 2, w = (side - 0.2) / 2 - 0.04;
  for (let i = 0; i < n; i += 2) {
    const u = (i + 0.5) * s - len / 2, tone = look.slabs[rnd() < 0.35 ? 2 : 1];
    p.rect(Y.SLAB, x + u, z + mid, s / 2, w, tone);
    p.rect(Y.SLAB, x + u + s, z - mid, s / 2, w, tone);
    p.rect(Y.SLAB, x + mid, z + u + s, w, s / 2, tone);
    p.rect(Y.SLAB, x - mid, z + u, w, s / 2, tone);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = x + sx * (inner + 0.02), cz = z + sz * (inner + 0.02);
    p.poly(Y.EDGE, [[cx + sx * 0.3, cz + sz * 1.0], [cx + sx * 1.0, cz + sz * 0.3], [cx + sx * 1.16, cz + sz * 0.46], [cx + sx * 0.46, cz + sz * 1.16]], t.paintWarm);
  }

  const grass = b.district === 'park' || b.district === 'homes' || b.district === 'parking';
  p.rect(Y.EDGE, x, z, inner, inner, grass ? t.lawnEdge : b.district === 'downtown' ? t.downtownEdge : t.shopsEdge);
  const e = inner - 0.13;
  p.poly(Y.LAWN, roundRect(x, z, e, e, 0.45, 1), look.base);
  if (grass) paintLawn(p, b, e, look.alt, t, rnd);
  else paintPaving(p, b, e, look.alt, t);
}

function paintLawn(p: Painter, b: CityBlock, e: number, alt: number, t: GroundTheme, rnd: () => number): void {
  const { x, z } = b, n = 7, s = (e * 2) / n, along = (b.col + b.row) % 2 === 0;
  if (b.district === 'parking') {
    for (let i = 0; i < 12; i++) p.poly(Y.TUFT, ngon(x - e + 0.6 + rnd() * (e * 2 - 1.2), z + (rnd() < 0.5 ? -1 : 1) * (e - 0.42), 0.17, 5, i), pick(t.flowerHues, rnd));
    return;
  }
  for (let i = 1; i < n; i += 2) {
    const u = -e + (i + 0.5) * s;
    if (along) p.rect(Y.STRIPE, x + u, z, s / 2, e - 0.25, alt);
    else p.rect(Y.STRIPE, x, z + u, e - 0.25, s / 2, alt);
  }
  for (let i = 0; i < 5; i++) tuft(p, t, x + (rnd() * 2 - 1) * (e - 0.6), z + (rnd() * 2 - 1) * (e - 0.6), 0.8 + rnd() * 0.5);
  for (let i = 0; i < 2; i++) {
    const cx = x + (rnd() * 2 - 1) * (e - 1), cz = z + (rnd() * 2 - 1) * (e - 1), col = pick(t.flowerHues, rnd);
    for (let k = 0; k < 3; k++) p.poly(Y.TUFT, ngon(cx + (k - 1) * 0.32, cz + (k % 2) * 0.3, 0.11, 4, k), col);
  }
}

function paintPaving(p: Painter, b: CityBlock, e: number, alt: number, t: GroundTheme): void {
  const { x, z } = b;
  if (b.district === 'shops') {
    const n = 3, s = (e * 2) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const cx = x - e + (i + 0.5) * s, cz = z - e + (k + 0.5) * s, flip = (i + k) % 2 === 0;
      for (const d of [-1, 1]) p.rect(Y.STRIPE, cx + (flip ? d * s * 0.25 : 0), cz + (flip ? 0 : d * s * 0.25), flip ? s * 0.22 : s * 0.47, flip ? s * 0.47 : s * 0.22, alt);
    }
    return;
  }
  const n = 4, s = (e * 2) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if ((i + k) % 2 === 0) p.rect(Y.STRIPE, x - e + (i + 0.5) * s, z - e + (k + 0.5) * s, s / 2, s / 2, alt);
  const dot = b.district === 'downtown' ? t.downtownDot : t.plazaDot;
  for (let i = 1; i < n; i++) for (let k = 1; k < n; k++) p.poly(Y.TUFT, ngon(x - e + i * s, z - e + k * s, 0.24, 4), dot);
}

/* ---- Features ---- */

type FeaturePainter = (p: Painter, f: GroundFeature, t: GroundTheme, rnd: () => number, district: DistrictKind) => void;

const pond: FeaturePainter = (p, f, t, rnd) => {
  const seed = rnd() * 6, ring = (k: number, dx = 0, dz = 0): P2[] => blob(f.x + dx, f.z + dz, f.halfX * k, f.halfZ * k, 16, seed);
  p.poly(Y.F1, ring(1), t.sand);
  p.poly(Y.F2, ring(0.87), t.waterLight);
  p.poly(Y.F3, ring(0.76, 0.03, 0.06), t.water, t.waterDeep);
  for (let i = 0; i < 5; i++) {
    const a = seed + i * 1.35, x = f.x + Math.cos(a) * f.halfX * 0.52, z = f.z + Math.sin(a) * f.halfZ * 0.5, r = 0.24 + rnd() * 0.16;
    p.poly(Y.F4, [[x, z], ...ngon(x, z, r, 7, a).slice(0, 6)], i % 2 ? t.leaf : t.leafLight);
    if (i % 2 === 0) p.poly(Y.F5, ngon(x + 0.04, z, r * 0.42, 5, a), t.flowerHues[2]);
  }
  for (let i = 0; i < 3; i++) {
    const x = f.x + (rnd() - 0.5) * f.halfX, z = f.z + (rnd() - 0.5) * f.halfZ * 0.9, w = 0.3 + rnd() * 0.3;
    p.poly(Y.F4, [[x - w, z], [x, z - 0.05], [x + w, z], [x, z + 0.05]], t.foam);
  }
  for (let i = 0; i < 6; i++) {
    const a = seed + i * 1.1;
    p.poly(Y.F2, ngon(f.x + Math.cos(a) * f.halfX * 0.95, f.z + Math.sin(a) * f.halfZ * 0.95, 0.17, 5, a), i % 2 ? t.kerb : t.kerbFace);
  }
};

const path: FeaturePainter = (p, f, t, rnd) => {
  const long = f.halfX >= f.halfZ, L = long ? f.halfX : f.halfZ, W = long ? f.halfZ : f.halfX, n = Math.max(6, Math.round(L * 0.9)), bend = Math.min(0.4, L * 0.08), turns = L > 5 ? 2 : 1, sign = rnd() < 0.5 ? -1 : 1;
  const side = (k: number, w: number, over: number): P2[] => Array.from({ length: n + 1 }, (_, i) => {
    const u0 = i / n, u = (u0 * 2 - 1) * (L + over), v = sign * Math.sin(u0 * Math.PI * 2 * turns) ** 3 * bend + k * w;
    return long ? [f.x + u, f.z + v] : [f.x + v, f.z + u];
  });
  p.band(Y.F0, side(-1, W, 0), side(1, W, 0), t.pathEdge, false);
  p.band(Y.F1, side(-1, W - 0.15, 0.34), side(1, W - 0.15, 0.34), t.path, false);
  for (let i = 0; i < L * 0.6; i++) {
    const u0 = rnd() * 0.9 + 0.05, u = (u0 * 2 - 1) * L, v = sign * Math.sin(u0 * Math.PI * 2 * turns) ** 3 * bend + (rnd() - 0.5) * (W * 2 - 0.9);
    p.poly(Y.F2, ngon(f.x + (long ? u : v), f.z + (long ? v : u), 0.1 + rnd() * 0.1, 5, u), t.pathStone);
  }
};

const flowerbed: FeaturePainter = (p, f, t, rnd) => {
  const { x, z, halfX: a, halfZ: b } = f, r = Math.min(a, b) * 0.42;
  p.poly(Y.F2, roundRect(x, z, a, b, r, 1), t.wood);
  p.poly(Y.F3, roundRect(x, z, a - 0.2, b - 0.2, r * 0.8, 1), t.soil);
  const rows = b > 1 ? 3 : 1, gap = ((b - 0.2) * 2) / rows, first = Math.floor(rnd() * 4), n = Math.max(3, Math.round(a * 1.8));
  for (let k = 0; k < rows; k++) {
    const cz = z - b + 0.2 + (k + 0.5) * gap;
    p.poly(Y.F4, roundRect(x, cz, a - 0.34, gap * 0.36, gap * 0.3, 1), k % 2 ? t.leaf : t.leafLight);
    for (let i = 0; i < n; i++) p.poly(Y.F5, ngon(x - a + 0.55 + (i * (a * 2 - 1.1)) / (n - 1), cz + (i % 2 ? 0.1 : -0.1), 0.17, 4, i * 0.6), t.flowerHues[(first + k + (i % 2)) % t.flowerHues.length]);
  }
};

const sandpit: FeaturePainter = (p, f, t) => {
  const { x, z, halfX: a, halfZ: b } = f;
  p.poly(Y.F0, roundRect(x - 0.12, z - 0.12, a, b, 0.5, 1), t.lawnEdge);
  p.poly(Y.F1, roundRect(x, z, a, b, 0.5, 1), t.woodDark);
  p.poly(Y.F2, roundRect(x, z - 0.06, a - 0.03, b - 0.08, 0.5, 2), t.wood);
  p.poly(Y.F3, roundRect(x, z, a - 0.3, b - 0.3, 0.35, 1), t.sandDark, t.sand);
  for (let i = 0; i < 3; i++) {
    const arc = (r: number): P2[] => Array.from({ length: 5 }, (_, k) => { const u = 0.25 + k * 0.25; return [x - a * 0.62 + Math.cos(u) * r, z - b * 0.62 + Math.sin(u) * r] as const; });
    p.band(Y.F4, arc(0.75 + i * 0.42), arc(0.84 + i * 0.42), t.pathStone, false);
  }
  const star = Array.from({ length: 10 }, (_, i) => { const u = (i * Math.PI) / 5, r = i % 2 ? 0.15 : 0.36; return [x + a * 0.42 + Math.cos(u) * r, z - b * 0.38 + Math.sin(u) * r] as const; });
  p.band(Y.F5, star, star.map(() => [x + a * 0.42, z - b * 0.38] as const), t.flowerHues[0]);
  p.poly(Y.F5, ngon(x - a * 0.42, z + b * 0.45, 0.3, 7), t.matBase);
  p.poly(Y.F6, ngon(x - a * 0.42, z + b * 0.45, 0.2, 7), t.waterDeep);
  p.poly(Y.F5, [[x + a * 0.1, z + b * 0.5], [x + a * 0.13, z + b * 0.56], [x + a * 0.55, z + b * 0.3], [x + a * 0.52, z + b * 0.24]], t.matSpotA);
  p.poly(Y.F5, ngon(x + a * 0.6, z + b * 0.22, 0.19, 5, 0.6), t.matSpotA);
};

const plazaTiles: FeaturePainter = (p, f, t, _rnd, district) => {
  const [base, tint, accent] = district === 'downtown' ? t.plazaCool : t.plazaWarm;
  p.rect(Y.F0, f.x, f.z, f.halfX, f.halfZ, base);
  const nx = Math.max(1, Math.round(f.halfX / 1.32)), nz = Math.max(1, Math.round(f.halfZ / 1.32)), sx = f.halfX / nx, sz = f.halfZ / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if ((i + k) % 2 === 0) p.rect(Y.F1, f.x - f.halfX + (i * 2 + 1) * sx, f.z - f.halfZ + (k * 2 + 1) * sz, sx - 0.03, sz - 0.03, tint);
  const R = Math.min(f.halfX, f.halfZ) * 0.92;
  if (R < 2) return;
  const big = R > 4;
  p.poly(Y.F2, ngon(f.x, f.z, R, big ? 16 : 10), accent);
  p.poly(Y.F3, ngon(f.x, f.z, R * 0.9, big ? 16 : 10), t.plazaCore);
  const rays = big ? 12 : 8;
  for (let i = 0; i < rays; i++) {
    const u = (i * Math.PI * 2) / rays, d = Math.PI / rays;
    p.poly(Y.F4, [[f.x, f.z], [f.x + Math.cos(u - d * 0.55) * R * 0.5, f.z + Math.sin(u - d * 0.55) * R * 0.5], [f.x + Math.cos(u) * R * 0.86, f.z + Math.sin(u) * R * 0.86], [f.x + Math.cos(u + d * 0.55) * R * 0.5, f.z + Math.sin(u + d * 0.55) * R * 0.5]], i % 2 ? t.paintWarm : accent);
  }
  p.poly(Y.F5, ngon(f.x, f.z, R * 0.2, 7), t.plazaCore);
};

const parkingBay: FeaturePainter = (p, f, t, rnd) => {
  const d = f.yaw > 1 ? -1 : 1, back = f.z - d * f.halfZ, dark = Math.round(f.x / 2.6) % 2 === 0;
  p.rect(Y.F0, f.x, f.z, f.halfX, f.halfZ, dark ? t.bayDark : t.bayLight);
  p.rect(Y.F1, f.x - f.halfX + 0.07, f.z, 0.07, f.halfZ - 0.1, t.paint);
  p.rect(Y.F1, f.x, back + d * 0.12, f.halfX, 0.07, t.paint);
  p.rect(Y.F1, f.x, back + d * 0.55, 0.62, 0.13, t.paintWarm);
  if (rnd() < 0.3) p.poly(Y.F1, blob(f.x + 0.1, f.z + d * 0.5, 0.42, 0.3, 7, rnd() * 9, 0.3), t.roadPatch);
};

const driveway: FeaturePainter = (p, f, t, _rnd, district) => {
  if (district === 'parking') {
    p.rect(Y.F0, f.x, f.z, f.halfX, f.halfZ, [t.roadEdge, t.roadCrown, t.roadCrown, t.roadEdge]);
    for (const [s, dir] of [[-1.4, -1], [1.4, 1]]) for (const u of [-4.6, 3.4]) {
      const x = f.x + u, z = f.z + s;
      p.rect(Y.F1, x - dir * 0.45, z, 0.6, 0.11, t.paint);
      p.poly(Y.F1, [[x + dir * 0.15, z - 0.38], [x + dir * 0.15, z + 0.38], [x + dir * 0.85, z]], t.paint);
    }
    for (let i = 0; i < 7; i++) p.rect(Y.F1, f.x + (i - 3) * 2.4, f.z, 0.55, 0.06, t.paintWarm);
    return;
  }
  const d = f.yaw > 1 ? -1 : 1, kerb = f.z + d * f.halfZ, n = 4, s = (f.halfZ * 2) / n;
  p.rect(Y.F0, f.x, f.z, f.halfX, f.halfZ, t.drivewayBase);
  for (let i = 0; i < n; i += 2) p.rect(Y.F1, f.x, f.z - f.halfZ + (i + 0.5 + (d > 0 ? 0 : 1)) * s, f.halfX - 0.1, s / 2, t.drivewayAlt);
  p.poly(Y.F2, [[f.x - f.halfX - 0.55, kerb], [f.x + f.halfX + 0.55, kerb], [f.x + f.halfX, kerb - d * 0.42], [f.x - f.halfX, kerb - d * 0.42]], t.kerbFace);
};

const playgroundMat: FeaturePainter = (p, f, t, rnd) => {
  const { x, z, halfX: a, halfZ: b } = f, flip = rnd() < 0.5 ? -1 : 1;
  p.poly(Y.F0, roundRect(x - 0.1, z - 0.1, a, b, 0.55, 1), t.lawnEdge);
  p.poly(Y.F1, roundRect(x, z, a, b, 0.55), t.matBg);
  p.poly(Y.F2, roundRect(x, z, a - 0.14, b - 0.14, 0.45), t.matBase);
  p.poly(Y.F3, blob(x + flip * a * 0.38, z - b * 0.36, a * 0.5, b * 0.5, 14, rnd() * 9, 0.14), t.matSpotA);
  p.poly(Y.F4, ngon(x + flip * a * 0.38, z - b * 0.36, a * 0.24, 12), t.matSpotB);
  p.poly(Y.F3, blob(x + flip * a * 0.5, z + b * 0.52, a * 0.34, b * 0.32, 12, rnd() * 9, 0.14), t.matSpotC);
  const hx = x - flip * a * 0.48, s = b * 0.13;
  [[0], [-1, 1], [0], [-1, 1], [0]].forEach((row, i) => row.forEach((u) => {
    p.rect(Y.F3, hx + u * s * 1.06, z - b * 0.62 + i * s * 2.15, s, s, t.matBg);
    p.rect(Y.F4, hx + u * s * 1.06, z - b * 0.62 + i * s * 2.15, s * 0.74, s * 0.74, [t.flowerHues[0], t.waterDeep, t.matSpotA][(i + (u > 0 ? 1 : 0)) % 3]);
  }));
};

const FEATURES: Record<GroundFeatureKind, FeaturePainter> = {
  pond, path, flowerbed, sandpit, 'plaza-tiles': plazaTiles, 'parking-bay': parkingBay, driveway, 'playground-mat': playgroundMat,
};

/* ---- Countryside ---- */

const REACH = 105;

function paintBeachOcean(p: Painter, half: number, t: GroundTheme, rnd: () => number): void {
  const edge = half + REACH;
  const square = (r: number): P2[] => rectPts(0, 0, r, r);
  // Deep vivid turquoise coral ocean covering everything outside the island city.
  p.band(Y.HEDGE, square(half - 1), square(edge + 8), t.waterDeep);
  // Shallow aqua coastal shelf wrapping around the boardwalk island.
  const shelf = (r: number): P2[] => roundRect(0, 0, r, r, 16, 4).map(([x, z], i) => [x + Math.sin(i * 1.7) * 3.2, z + Math.cos(i * 2.1) * 3.2]);
  p.band(Y.FIELD, square(half - 0.5), shelf(half + 24), t.water);
  p.band(Y.CROP, square(half - 0.5), shelf(half + 14), t.waterLight);
  p.band(Y.BELT, square(half - 0.5), shelf(half + 9.5), t.sand);
  // Crisp white foam edge lapping the sand beach.
  p.band(Y.FOOTPATH, shelf(half + 9.2), shelf(half + 10.6), t.foam);
  // Boardwalk perimeter rim.
  p.band(Y.ROAD, square(half), square(half + 0.36), t.kerb);
  p.band(Y.ROAD, square(half + 0.36), square(half + 0.72), t.woodDark);
  // Wooden boardwalk footpath loop around beach edge.
  p.band(Y.FOOTPATH, roundRect(0, 0, half + 2.4, half + 2.4, 5, 3), roundRect(0, 0, half + 4.3, half + 4.3, 5, 3), t.wood);

  // Subtle coral reefs & sparkles scattered across the turquoise sea.
  for (let i = 0; i < 42; i++) {
    const side = i % 4, dist = half + 28 + rnd() * 52, u = (rnd() * 2 - 1) * (half + 48);
    const [cx, cz] = side === 0 ? [u, -dist] : side === 1 ? [u, dist] : side === 2 ? [-dist, u] : [dist, u];
    if (i < 16) {
      p.poly(Y.SHALLOW, blob(cx, cz, 5 + rnd() * 4, 3.5 + rnd() * 3, 10, i), i % 2 ? 0x26aac2 : 0x3ecdd9);
      p.poly(Y.RIVER, blob(cx + 0.8, cz - 0.5, 2.2, 1.6, 8, i * 2), i % 2 ? 0xf29079 : 0xffb885);
    } else {
      const w = 1.4 + rnd() * 2.2;
      p.poly(Y.LANE_EDGE, [[cx - w, cz], [cx, cz - 0.16], [cx + w, cz], [cx, cz + 0.16]], t.foam);
    }
  }

  // Four wooden beach piers radiating out from the city roads.
  const pitch = CITY_GRID.block + CITY_GRID.road, last = Math.round((half * 2 - CITY_GRID.road) / pitch);
  const pier = (axis: 'x' | 'z', road: number, d: number): void => {
    const c = -half + CITY_GRID.road / 2 + Math.max(0, Math.min(last, road)) * pitch;
    const pts = (w: number, len: number): P2[] => Array.from({ length: 2 }, (_, i) => {
      const u = d * (half + 0.4 + i * len);
      return axis === 'x' ? [u, c + w] : [c + w, u];
    });
    p.band(Y.LANE_EDGE, pts(-2.7, 36), pts(2.7, 36), t.woodDark, false);
    p.band(Y.LANE, pts(-2.3, 35), pts(2.3, 35), t.wood, false);
  };
  pier('x', 1, -1); pier('x', last - 1, 1); pier('z', 2, -1); pier('z', last - 2, 1);

  // Cute sandy coastal islets with palm-tuft copses!
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rnd() * 0.25, r = half + 32 + rnd() * 34;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, sz = 5.5 + rnd() * 4.5;
    p.poly(Y.BANK, blob(cx, cz, sz + 2.2, sz + 1.8, 12, i), t.foam);
    p.poly(Y.SHALLOW, blob(cx, cz, sz + 0.8, sz + 0.6, 12, i), t.sand);
    p.poly(Y.RIVER, blob(cx, cz, sz * 0.65, sz * 0.58, 10, i), t.leaf);
    const leaf = pick(t.copses, rnd);
    for (let k = 0; k < 2; k++) {
      const s = 2.0 - k * 0.35, x = cx + (k ? 1.8 : -1.2), z = cz + (k ? -0.9 : 1.0);
      p.poly(Y.TREE_SHADE, ngon(x - 0.3, z - 0.3, s, 6, i + k), t.copseShade);
      p.poly(Y.TREE, ngon(x, z, s, 7, i + k), leaf[0]);
      p.poly(Y.TREE_LIGHT, ngon(x + 0.2, z + 0.14, s * 0.58, 6, i), leaf[1]);
    }
  }
}

function paintCountry(p: Painter, half: number, t: GroundTheme, rnd: () => number): void {
  if (t.countryStyle === 'beach-ocean') {
    paintBeachOcean(p, half, t, rnd);
    return;
  }
  const edge = half + REACH, n = Math.round((edge * 2) / 34), step = (edge * 2) / n;
  const node = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, k): P2 => [-edge + i * step + (rnd() - 0.5) * 11, -edge + k * step + (rnd() - 0.5) * 11]));
  const square = (r: number): P2[] => rectPts(0, 0, r, r);
  p.band(Y.HEDGE, square(half - 1), square(edge + 8), t.countryBase);
  const mix = (u: P2, v: P2, k: number): P2 => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const q = [node[i][k], node[i][k + 1], node[i + 1][k + 1], node[i + 1][k]], mid: P2 = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    if (q.every(([x, z]) => Math.abs(x) < half + 5 && Math.abs(z) < half + 5)) continue;
    const inn = q.map((v) => mix(mid, v, 0.95)), [a, b] = t.crops[(i * 2 + k * 3 + (rnd() < 0.3 ? 1 : 0)) % t.crops.length];
    const [A, B, D, E] = rnd() < 0.5 ? [inn[1], inn[2], inn[3], inn[0]] : inn;
    p.poly(Y.FIELD, inn, a);
    const rows = Math.hypot(...mid) < half + 62 ? 4 : 0;
    for (let r = 0; r < rows; r++) {
      const t0 = (r * 2 + 0.5) / (rows * 2), t1 = (r * 2 + 1.5) / (rows * 2);
      p.poly(Y.CROP, [mix(A, B, t0), mix(A, B, t1), mix(E, D, t1), mix(E, D, t0)], b);
    }
  }
  const loop = (r: number): P2[] => roundRect(0, 0, r, r, 5, 3).map(([x, z], i) => [x + Math.sin(i * 1.9) * 0.5, z + Math.cos(i * 2.3) * 0.5]);
  p.band(Y.BELT, square(half - 0.5), square(half + 6.5), t.belt);
  p.band(Y.FOOTPATH, loop(half + 2.6), loop(half + 4.1), t.path);
  p.band(Y.ROAD, square(half), square(half + 0.32), t.kerb);
  p.band(Y.ROAD, square(half + 0.32), square(half + 0.66), t.lawnEdge);

  const river = (x: number): number => -half - 30 + Math.sin(x * 0.045) * 7 + Math.sin(x * 0.11) * 2;
  const bed = (off: number): P2[] => Array.from({ length: 19 }, (_, i) => { const x = -edge + (i * edge) / 9; return [x, river(x) + off] as const; });
  p.band(Y.BANK, bed(-9.5), bed(9), t.sand, false);
  p.band(Y.SHALLOW, bed(-8), bed(7.4), t.waterLight, false);
  p.band(Y.RIVER, bed(-5.8), bed(5), t.water, false);

  for (let i = 0; i < 34; i++) {
    const x = (rnd() * 2 - 1) * (half + 20), z = river(x) - 3.6 + rnd() * 6.6, w = 0.9 + rnd() * 1.5;
    p.poly(Y.LANE_EDGE, [[x - w, z], [x, z - 0.13], [x + w, z], [x, z + 0.13]], t.foam);
  }

  const pitch = CITY_GRID.block + CITY_GRID.road, last = Math.round((half * 2 - CITY_GRID.road) / pitch);
  const lane = (axis: 'x' | 'z', road: number, d: number): void => {
    const c = -half + CITY_GRID.road / 2 + Math.max(0, Math.min(last, road)) * pitch;
    const pts = (w: number): P2[] => Array.from({ length: 8 }, (_, i) => {
      const u = d * (half + 0.5 + (i * REACH) / 7);
      const wobble = t.countryStyle === 'starlight' ? 0 : Math.sin(i * 1.1) * Math.min(4, i * 1.4);
      const v = c + wobble + w;
      return axis === 'x' ? [u, v] : [v, u];
    });
    if (t.countryStyle === 'starlight') {
      p.band(Y.LANE_EDGE, pts(-2.9), pts(2.9), 0x264b63, false);
      p.band(Y.LANE, pts(-2.2), pts(2.2), 0x325d78, false);
      p.band(Y.TREE_SHADE, pts(-0.28), pts(0.28), 0x45f0e6, false);
    } else {
      p.band(Y.LANE_EDGE, pts(-2.7), pts(2.7), t.pathEdge, false);
      p.band(Y.LANE, pts(-2.25), pts(2.25), t.path, false);
    }
  };
  lane('x', 1, -1); lane('x', last - 1, 1); lane('z', 2, -1); lane('z', last - 2, 1);

  for (let i = 0; i < 40; i++) {
    const near = i < 28, side = i % 4, r = half + (near ? 9 + rnd() * 9 : 32 + rnd() * 30), v = (((Math.floor(i / 4) % (near ? 7 : 3) + rnd()) / (near ? 7 : 3)) * 2 - 1) * (half + 16);
    const [cx, cz] = side === 0 ? [v, -r] : side === 1 ? [v, r] : side === 2 ? [-r, v] : [r, v];
    if (Math.abs(cz - river(cx)) < 14) continue;
    const leaf = pick(t.copses, rnd);
    const sides = t.countryStyle === 'starlight' ? 6 : 9;
    for (let k = 0; k < 3; k++) {
      const s = 2.3 - k * 0.45 + rnd() * 0.5, x = cx + [0, 3.4, -2.6][k], z = cz + [0, 1.5, 2.2][k];
      p.poly(Y.TREE_SHADE, ngon(x - s * 0.3, z - s * 0.3, s, 6, i + k), t.copseShade);
      p.poly(Y.TREE, ngon(x, z, s, sides, i + k), leaf[0]);
      p.poly(Y.TREE_LIGHT, ngon(x + s * 0.2, z + s * 0.14, s * 0.62, t.countryStyle === 'starlight' ? 4 : 7, i), leaf[1]);
    }
  }
}

/* ---- Assembly ---- */

/** Draws the whole street level as one culled batch: one draw call, opaque, every vertex at y <= 0.01. */
export function buildCityGround(plan: CityPlan, chapter: ChapterDef, registry: DisposalRegistry): CityGround {
  const theme = THEMES[chapter.id] ?? THEMES['sunny-toytown'];
  const rnd = random(chapter.index * 911 + Math.round(plan.spawn.x * 7 + plan.spawn.z * 13) + plan.features.length);
  const p = new Painter(CITY_GRID.block + CITY_GRID.road, plan.half);
  paintCountry(p, plan.half, theme, rnd);
  paintRoads(p, plan, theme, rnd);
  for (const b of plan.blocks) paintBlock(p, b, chapter.id, theme, rnd);
  for (const f of plan.features) {
    const home = plan.blocks.find((b) => Math.abs(f.x - b.x) <= b.halfX && Math.abs(f.z - b.z) <= b.halfZ);
    FEATURES[f.kind](p, f, theme, rnd, home?.district ?? 'park');
  }

  const material = registry.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const mesh = p.build(material);
  mesh.renderOrder = RENDER_ORDER.GROUND;
  mesh.matrixAutoUpdate = false;
  material.addEventListener('dispose', () => mesh.dispose());

  const root = new THREE.Group();
  root.add(mesh);
  root.userData.triangles = p.triangles;
  return { root, setDark: (isDark) => { material.color.setHex(isDark ? theme.eveningTint : 0xffffff); } };
}
