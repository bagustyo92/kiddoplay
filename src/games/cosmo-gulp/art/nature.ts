import type * as THREE from 'three';
import type { CosmoGulpChapterId } from '../types';
import type { FamilyModels } from './family';
import { MAT, PAINT, type ToyPart } from './toyKit';
import { chunk, circlePts, finish, flat, loft, plan, plank, rod, solid, spun, petalPts, bird, type P3, type Ring } from './street';

const PINK = 0xf08bb0;
const PETAL = 0xfffaf0;
const LAVENDER = 0x9a7fd6;

/** Small seeded noise, so every crown is uneven but the same on each visit. */
const wobble = (seed: number): (() => number) => {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280) * 2 - 1;
};

/** One leafy lump. Uneven, soft shaded, no underside. `full` adds the band that shows from the side. */
const clump = (r: number, seed: number, color: number, at: P3, o: { squash?: number; sides?: number; full?: boolean } = {}): ToyPart => {
  const { squash = 0.85, sides = 7, full = true } = o, n = wobble(seed), turn = n() * 3;
  const ring = (k: number, y: number, jitter: number): Ring => Array.from({ length: sides }, (_, i): P3 => {
    const a = turn + (i / sides) * Math.PI * 2, q = r * k * (1 + n() * jitter);
    return [Math.cos(a) * q, y * r * squash + n() * r * jitter * 0.4, Math.sin(a) * q];
  });
  const top: P3 = [n() * r * 0.12, r * squash, n() * r * 0.12];
  const rings = [ring(0.98, -0.05, 0.09), ring(0.72, 0.66, 0.08), Array.from({ length: sides }, () => top)];
  if (full) rings.unshift(ring(0.62, -0.72, 0.05));
  return { geo: loft(rings, { crease: 75 }), color, at };
};

/** Tapered trunk with a slight lean and one spread root line. */
const trunk = (h: number, r: number, lean = 0.05, color: number = MAT.WOOD_DARK): ToyPart =>
  ({ geo: rod([[0, 0, 0], [0, h * 0.25, 0], [lean, h, 0]], [r * 1.55, r, r * 0.8], 6), color });

/** Fruit or berry pressed into the leaves, 15 triangles. */
const fruit = (at: P3, r: number, color: number): ToyPart => ({ geo: spun([[r * 0.85, -r * 0.5], [r, r * 0.25], [0, r * 0.95]], 5, 100), color, at });

const petals = (r: number, tips: number, color: number, at: P3, tilt: P3, part: Partial<ToyPart> = {}): ToyPart =>
  ({ geo: flat(petalPts(r, tips), r * 0.12), color, at, rot: tilt, ...part });

/** Open flower on a stem: petals and a raised heart, tipped towards the camera. */
const daisy = (x: number, z: number, h: number, r: number, color: number, heart: number, part: Partial<ToyPart> = {}): ToyPart[] => {
  const rot: P3 = [-1.05 + x * 0.3, x * 0.6, 0];
  return [
    { geo: rod([[x * 0.75, 0, z * 0.75], [x, h, z]], 0.022, 3), color: MAT.LEAF_DARK },
    petals(r, 5, color, [x, h, z], rot, part),
    { geo: flat(circlePts(r * 0.36, 5), r * 0.25), color: heart, at: [x, h + 0.022, z + 0.012], rot },
  ];
};

const tulip = (x: number, z: number, h: number, color: number, part: Partial<ToyPart> = {}): ToyPart[] => [
  { geo: rod([[x * 0.8, 0, z * 0.8], [x, h, z]], 0.024, 3), color: MAT.LEAF_DARK },
  { geo: spun([[0, 0], [0.135, 0.11], [0.1, 0.24], [0, 0.13]], 5, 60), color, at: [x, h - 0.03, z], ...part },
];

/** Pointed grass blade, both sides. 4 triangles. */
const blade = (x: number, z: number, h: number, yaw: number, color: number = MAT.LEAF): ToyPart => {
  const a: P3 = [-0.05, 0, 0], b: P3 = [0.05, 0, 0], c: P3 = [0, h, 0.1], d: P3 = [0, h * 0.4, 0.05];
  return { geo: solid([a, d, c, d, b, c, a, c, d, d, c, b]), color, at: [x, 0, z], rot: [0, yaw, 0] };
};

/** Arched palm frond blade pointing along +Z from origin, drooping downward. */
const palmFrond = (len: number, w: number, droop: number, color: number, at: P3, yaw: number, pitch = 0): ToyPart => {
  const l: P3 = [-w, droop * 0.25, len * 0.5];
  const r: P3 = [w, droop * 0.25, len * 0.5];
  const mid: P3 = [0, droop * 0.45, len * 0.48];
  const tip: P3 = [0, -droop, len];
  const root: P3 = [0, 0, 0];
  return {
    geo: solid([root, r, mid, root, mid, l, l, mid, tip, mid, r, tip, root, mid, r, root, l, mid, l, tip, mid, mid, tip, r], 30),
    color,
    at,
    rot: [pitch, yaw, 0],
  };
};

/** Faceted crystal spire pointing upward from y=0. */
const crystal = (r: number, h: number, color: number, at: P3, rot: P3 = [0, 0, 0], sides = 6): ToyPart =>
  ({ geo: spun([[r * 0.72, 0], [r, h * 0.28], [r * 0.88, h * 0.7], [0, h]], sides, 18), color, at, rot });

/* ---- Flowers (shared across chapters) ---- */

const flowers = (): THREE.BufferGeometry[] => {
  const mound = (color: number): ToyPart => ({ geo: spun([[0.44, 0], [0.38, 0.09], [0, 0.15]], 7, 70), color });
  return [
    finish([
      mound(MAT.LEAF),
      ...daisy(-0.24, 0.16, 0.34, 0.16, PETAL, MAT.GOLD),
      ...daisy(0.22, 0.2, 0.28, 0.15, PETAL, MAT.GOLD),
      ...daisy(0.02, -0.18, 0.44, 0.18, MAT.WHITE, MAT.GOLD, { paint: PAINT.PRIMARY }),
      blade(-0.05, 0.3, 0.26, 0.2), blade(0.32, -0.12, 0.28, 1.2, MAT.LEAF_LIGHT), blade(-0.34, -0.12, 0.28, -1.2, MAT.LEAF_LIGHT),
    ], 0.25),
    finish([
      mound(MAT.LEAF_DARK),
      ...tulip(-0.24, 0.08, 0.3, MAT.WHITE, { paint: PAINT.PRIMARY }),
      ...tulip(0.04, 0.22, 0.27, MAT.GOLD),
      ...tulip(0.22, -0.1, 0.35, MAT.WHITE, { paint: PAINT.PRIMARY }),
      blade(-0.05, -0.2, 0.36, -0.6), blade(-0.32, 0.22, 0.24, -0.9, MAT.LEAF_LIGHT), blade(0.28, 0.22, 0.24, 0.8, MAT.LEAF_LIGHT), blade(0.02, 0.05, 0.3, 0.4),
    ], 0.25),
    finish([
      mound(MAT.LEAF),
      { geo: spun([[0.08, 0.05], [0.06, 0.28]], 5), color: MAT.CREAM, at: [-0.08, 0, 0] },
      { geo: spun([[0.05, 0.24], [0.24, 0.27], [0.17, 0.42], [0, 0.5]], 7, 70), color: 0xe4513f, at: [-0.08, 0, 0] },
      ...([[-0.17, 0.37, 0.19, -0.6], [0.05, 0.38, 0.16, -0.6], [-0.09, 0.48, 0.07, -1.2]] as const).map(([x, y, z, tilt]): ToyPart => ({ geo: flat(circlePts(0.055, 4), 0.02), color: MAT.WHITE, at: [x, y, z], rot: [tilt, (x + 0.08) * 3, 0] })),
      { geo: spun([[0.05, 0.05], [0.12, 0.2], [0, 0.3]], 5, 70), color: 0xf08a3c, at: [0.26, 0, 0.14] },
      ...daisy(0.2, -0.24, 0.32, 0.12, MAT.WHITE, MAT.GOLD, { paint: PAINT.PRIMARY }),
    ], 0.25),
    finish([
      mound(MAT.LEAF_DARK),
      { geo: rod([[0, 0, 0], [0, 0.4, 0]], 0.03, 3), color: MAT.LEAF_DARK },
      petals(0.21, 7, MAT.GOLD, [0, 0.42, 0.02], [-0.95, 0, 0]),
      { geo: flat(circlePts(0.095, 6), 0.03), color: 0x7a4a2a, at: [0, 0.437, 0.04], rot: [-0.95, 0, 0] },
      ...([[-0.32, 0.05], [0.31, 0.1], [-0.16, 0.31], [0.17, 0.33], [0.24, -0.24], [-0.24, -0.24]] as const).map(([x, z]): ToyPart =>
        ({ geo: spun([[0.03, 0.08], [0.065, 0.2], [0, 0.4]], 3, 90), color: LAVENDER, at: [x, 0, z], rot: [z * 0.4, 0, -x * 0.4] })),
    ], 0.25),
  ];
};

/* ---- Bushes (chapter-flavored) ---- */

const bushes = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const base = (seed: number, dark: number, mid: number, light: number, cap: number): ToyPart[] => [
    clump(0.42, seed, dark, [-0.24, 0.3, -0.1], { sides: 6 }),
    clump(0.42, seed + 1, mid, [0.25, 0.29, -0.02], { sides: 6 }),
    clump(0.38, seed + 2, light, [-0.04, 0.32, 0.24], { sides: 6 }),
    clump(0.34, seed + 3, cap, [0.02, 0.58, -0.02], { full: false, sides: 6 }),
  ];

  if (chapter === 'golden-farmstead') {
    return [
      // Stacked golden hay bale with dark twine bands!
      finish([
        { geo: rod([[-0.44, 0.24, 0.18], [0.44, 0.24, 0.18]], 0.24, 8, true), color: 0xecc048 },
        { geo: rod([[-0.44, 0.24, -0.18], [0.44, 0.24, -0.18]], 0.24, 8, true), color: 0xd9a834 },
        { geo: rod([[-0.4, 0.62, 0], [0.4, 0.62, 0]], 0.23, 8, true), color: 0xf2cd5c },
        { geo: rod([[-0.18, 0.62, 0], [-0.12, 0.62, 0]], 0.245, 8), color: MAT.WOOD_DARK },
        { geo: rod([[0.12, 0.62, 0], [0.18, 0.62, 0]], 0.245, 8), color: MAT.WOOD_DARK },
      ], 0.5),
      // Cheerful sunflower bush.
      finish([
        ...base(7, 0x5d7a32, 0x76993d, 0x99b84a, 0x87a842),
        ...([[-0.22, 0.72, 0.22], [0.22, 0.68, 0.16], [0.02, 0.88, -0.06]] as P3[]).flatMap((at) => [
          petals(0.18, 7, MAT.GOLD, at, [-0.85, at[0], 0]),
          { geo: flat(circlePts(0.08, 6), 0.03), color: 0x6b3e22, at: [at[0], at[1] + 0.015, at[2] + 0.02] as P3, rot: [-0.85, at[0], 0] as P3 },
        ]),
      ], 0.5),
      // Autumn pumpkin-patch bush.
      finish([
        ...base(15, 0x5d7a32, 0x8c8a38, 0xb8a346, 0x9fa344),
        { geo: spun([[0.22, 0], [0.32, 0.16], [0.22, 0.34], [0, 0.36]], 8, 50), color: 0xe8732a, at: [0.18, 0, 0.24] },
        { geo: rod([[0.18, 0.34, 0.24], [0.22, 0.45, 0.22]], 0.03, 4), color: MAT.LEAF_DARK },
        { geo: spun([[0.16, 0], [0.24, 0.12], [0.16, 0.26], [0, 0.28]], 7, 50), color: 0xf08c30, at: [-0.24, 0, 0.28] },
      ], 0.5),
    ];
  }

  if (chapter === 'coral-boardwalk') {
    return [
      // Coastal hibiscus bush with bright coral & gold blooms.
      finish([
        ...base(9, 0x2c7d63, 0x3ea378, 0x61c48b, 0x52b882),
        ...([[0.04, 0.58, 0.48, 0xf26457], [-0.38, 0.56, 0.2, 0xffd147], [0.38, 0.54, 0.22, 0xff94b4], [0.02, 0.86, 0.12, 0xfff3d9]] as const).map(([x, y, z, col]) =>
          petals(0.16, 5, col, [x, y, z], [-0.75, x * 0.4, 0]),
        ),
      ], 0.5),
      // Tropical fan-frond tuft bush.
      finish([
        ...base(17, 0x2f875e, 0x43b074, 0x70cf8c, 0x58bf7f),
        palmFrond(0.62, 0.18, 0.18, 0x65d182, [0, 0.46, 0], 0.3, -0.55),
        palmFrond(0.62, 0.18, 0.18, 0x47b570, [0, 0.46, 0], 2.4, -0.5),
        palmFrond(0.62, 0.18, 0.18, 0x76de8f, [0, 0.46, 0], 4.5, -0.55),
        ...([[-0.16, 0.2, 0.46], [0.22, 0.22, 0.4]] as P3[]).map((at) => fruit(at, 0.1, 0xf26d5b)),
      ], 0.5),
    ];
  }

  if (chapter === 'candy-carnival') {
    return [
      // Pastel berry & gumdrop puff bush!
      finish([
        ...base(13, 0x4ca891, 0x67cca9, 0x99e8cd, 0x7cdcc0),
        ...([[0.12, 0.56, 0.45, 0xf25c84], [-0.36, 0.52, 0.2, 0xffd14d], [0.36, 0.54, 0.18, 0x9a77e0], [0.02, 0.85, 0.08, 0xfff6e9]] as const).map(([x, y, z, col]) =>
          fruit([x, y, z], 0.11, col),
        ),
      ], 0.5),
      // Cotton-candy berry cluster bush.
      finish([
        ...base(21, 0xd46a94, 0xf08bb0, 0xffbdd4, 0xffeef4),
        ...([[0.0, 0.62, 0.46, 0x45c4b0], [-0.36, 0.56, 0.22, 0xffd14d], [0.38, 0.56, 0.2, 0xf25c84]] as const).map(([x, y, z, col]) =>
          fruit([x, y, z], 0.11, col),
        ),
      ], 0.5),
    ];
  }

  if (chapter === 'starlight-metro') {
    return [
      // Sleek dark-slate planter cradling luminous cyan crystal buds!
      finish([
        { geo: spun([[0.52, 0], [0.58, 0.24], [0.46, 0.28]], 6, 20), color: 0x2c4254 },
        crystal(0.24, 0.72, 0x3ef0e4, [0, 0.22, 0], [0.06, 0.3, 0.04]),
        crystal(0.18, 0.58, 0x7cfcf5, [-0.26, 0.2, 0.12], [0.15, 0.8, 0.38]),
        crystal(0.17, 0.55, 0x29c2c9, [0.24, 0.2, -0.1], [-0.2, 0.4, -0.32]),
        crystal(0.14, 0.44, 0xffb347, [0.16, 0.22, 0.26], [0.35, -0.2, -0.22]),
      ], 0.5),
      // Geometric cyber shrub with glowing amber core node.
      finish([
        { geo: spun([[0.5, 0], [0.55, 0.22], [0.44, 0.26]], 8, 20), color: 0x334d61 },
        { geo: spun([[0.48, 0.2], [0.56, 0.48], [0.34, 0.78], [0, 0.9]], 6, 22), color: 0x228287 },
        { geo: spun([[0.18, 0.45], [0.22, 0.6], [0, 0.74]], 6, 20), color: 0x45f0e6, at: [0.32, 0, 0.22] },
        { geo: spun([[0.14, 0.42], [0.16, 0.54], [0, 0.66]], 6, 20), color: 0xffb84d, at: [-0.32, 0, 0.24] },
      ], 0.5),
    ];
  }

  // Sunny Toytown default (original).
  return [
    finish([...base(3, MAT.LEAF_DARK, MAT.LEAF, MAT.LEAF_LIGHT, 0x7ac45c), ...([[0.1, 0.52, 0.46], [-0.42, 0.55, 0.16], [0.45, 0.52, 0.16], [0.0, 0.83, 0.14]] as P3[]).map((at) => fruit(at, 0.09, 0xe4513f))], 0.5),
    finish([...base(11, MAT.LEAF_DARK, MAT.LEAF, MAT.LEAF_LIGHT, 0x7ac45c), ...([[0.02, 0.56, 0.52], [-0.42, 0.6, 0.18], [0.44, 0.58, 0.22]] as P3[]).map((at, i) => petals(0.14, 5, MAT.WHITE, at, [-0.8, i * 0.2, 0], { paint: PAINT.PRIMARY }))], 0.5),
    finish([
      { geo: spun([[0.5, 0], [0.66, 0.26], [0.52, 0.5]], 9, 70), color: MAT.LEAF_DARK },
      { geo: spun([[0.55, 0.46], [0.42, 0.66], [0.3, 0.7]], 9, 70), color: MAT.LEAF },
      { geo: spun([[0.33, 0.66], [0.22, 0.84], [0, 0.92]], 9, 70), color: MAT.LEAF_LIGHT },
      ...([[0.3, 0.42, 0.52], [-0.34, 0.34, 0.54], [0.0, 0.62, 0.45]] as P3[]).map((at) => petals(0.11, 5, PETAL, at, [-0.5, at[0], 0])),
    ], 0.5),
  ];
};

/* ---- Hedges (shared) ---- */

const hedges = (): THREE.BufferGeometry[] => {
  const slab = (w: number, y0: number, y1: number, k: number, color: number): ToyPart => ({
    geo: loft([plan(w / 2, 0.34, 0.1, y0), plan(w / 2, 0.38, 0.12, (y0 + y1) / 2), plan(w / 2 - 0.04, 0.34, 0.12, y1 - 0.08), plan((w / 2) * k, 0.24, 0.1, y1)], { top: true, crease: 50 }), color,
  });
  return [
    finish([
      slab(2.1, 0.02, 0.68, 0.94, MAT.LEAF),
      { geo: plank(2.36, 0.12, 0.74), color: MAT.STONE },
      clump(0.34, 21, MAT.LEAF_LIGHT, [-0.86, 0.68, 0], { full: false }),
      clump(0.34, 25, MAT.LEAF_LIGHT, [0.86, 0.68, 0], { full: false }),
      ...([[-0.4, 0.5, 0.37], [0.02, 0.4, 0.38], [0.42, 0.52, 0.37]] as P3[]).map((at) => petals(0.12, 5, MAT.WHITE, at, [-0.3, 0, 0], { paint: PAINT.PRIMARY })),
    ], 0.5),
    finish([
      { geo: loft([plan(1.06, 0.3, 0, 0), plan(1.14, 0.36, 0, 0.32)]), paint: PAINT.PRIMARY },
      { geo: chunk(2.36, 0.1, 0.78, 0.03), color: MAT.CREAM, at: [0, 0.3, 0] },
      ...[-0.8, -0.28, 0.27, 0.8].map((x, i) => clump(0.36, 31 + i, [MAT.LEAF_DARK, MAT.LEAF, MAT.LEAF_LIGHT, MAT.LEAF][i], [x, 0.48 + (i % 2) * 0.08, 0], { full: false, sides: 6 })),
      ...([[-0.55, 0.68, 0.22], [0.0, 0.7, 0.24], [0.55, 0.68, 0.22]] as P3[]).map((at, i) => petals(0.12, 5, i % 2 ? MAT.GOLD : PETAL, at, [-0.9, 0, 0])),
    ], 0.5),
  ];
};

/* ---- Round trees (chapter-flavored, strictly within halfX:1.0, halfZ:1.0, height:3.2) ---- */

const roundTrees = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const crown = (seed: number, dark: number, mid: number, light: number, sides = 7): ToyPart[] => [
    clump(0.72, seed, dark, [-0.1, 1.6, -0.1], { sides }),
    clump(0.54, seed + 1, mid, [0.34, 1.76, 0.16], { sides }),
    clump(0.48, seed + 2, mid, [-0.38, 1.98, 0.22], { sides: 6, full: false }),
    clump(0.54, seed + 3, light, [0.02, 2.38, -0.02], { sides: 7, full: false }),
  ];
  const branch: ToyPart = { geo: rod([[0.03, 0.7, 0], [0.34, 1.25, 0.12]], [0.09, 0.05], 4), color: MAT.WOOD_DARK };

  if (chapter === 'golden-farmstead') {
    return [
      // Golden autumn orchard tree.
      finish([trunk(1.3, 0.15, 0.05, 0x73492c), branch, ...crown(8, 0xb86d24, 0xde9231, 0xf5c84c)], 1.6, 0.36),
      // Harvest russet-orange apple tree.
      finish([
        trunk(1.3, 0.15, -0.06, 0x73492c),
        ...crown(19, 0x994a28, 0xc9652f, 0xeb8d3b, 6),
        ...([[0.56, 1.95, 0.52], [-0.36, 2.15, 0.62], [0.12, 2.6, 0.4]] as P3[]).map((at) => fruit(at, 0.15, 0xe44132)),
      ], 1.6, 0.36),
      // Warm olive-gold orchard tree.
      finish([
        trunk(1.35, 0.14, 0.08, 0x6e4a30),
        ...crown(31, 0x6e8536, 0x98ad42, 0xcfd15a),
        ...([[0.48, 2.0, 0.44], [-0.32, 2.2, 0.48]] as P3[]).map((at) => fruit(at, 0.14, 0xf7c644)),
      ], 1.6, 0.36),
    ];
  }

  if (chapter === 'coral-boardwalk') {
    // Curved toy palm trees with tufted fronds & coconuts!
    const palm = (leanX: number, topY: number, frondColA: number, frondColB: number): THREE.BufferGeometry => finish([
      {
        geo: rod([[0, 0, 0], [leanX * 0.25, topY * 0.36, 0.04], [leanX * 0.72, topY * 0.7, -0.02], [leanX, topY, 0]], [0.22, 0.16, 0.12, 0.1], 6),
        color: 0xa6784c,
      },
      // Bark rings for charming toy palm silhouette.
      ...[0.24, 0.52, 0.78].map((k) => ({
        geo: spun([[0.17 - k * 0.05, 0], [0.17 - k * 0.05, 0.1]], 6, 20),
        color: 0x7d5634,
        at: [leanX * k * 0.9, topY * k, 0] as P3,
      })),
      // Plump coconuts clustered beneath fronds.
      ...[[0.12, -0.1, 0.1], [-0.12, -0.12, 0.08], [0.02, -0.12, -0.14]].map(([cx, cy, cz]) =>
        fruit([leanX + cx, topY + cy, cz], 0.12, 0x6b4125),
      ),
      // 6 arched fronds radiating cleanly within radius ~0.95.
      ...Array.from({ length: 6 }, (_, i) => {
        const yaw = (i * Math.PI * 2) / 6 + 0.15;
        return palmFrond(0.86, 0.22, 0.36, i % 2 ? frondColA : frondColB, [leanX, topY + 0.02, 0], yaw, -0.22 + (i % 2) * 0.16);
      }),
    ], 1.5, 0.34);

    return [
      palm(0.18, 2.55, 0x3db36d, 0x73d485),
      palm(-0.16, 2.35, 0x2f9e66, 0x5cc97f),
    ];
  }

  if (chapter === 'candy-carnival') {
    const cotton = (seed: number, c0: number, c1: number, c2: number, stick: number): THREE.BufferGeometry => finish([
      { geo: rod([[0, 0, 0], [0, 1.45, 0]], [0.16, 0.13], 6), color: MAT.CREAM },
      ...[0.28, 0.68, 1.08].map((y) => ({ geo: spun([[0.15, y], [0.145, y + 0.18]], 6), color: stick })),
      clump(0.72, seed, c0, [-0.1, 1.68, -0.06], { sides: 7 }),
      clump(0.56, seed + 1, c1, [0.34, 1.9, 0.14], { sides: 7 }),
      clump(0.54, seed + 2, c2, [-0.28, 2.15, 0.18], { sides: 6, full: false }),
      clump(0.46, seed + 3, 0xfff6f8, [0.02, 2.5, 0.0], { sides: 7, full: false }),
      ...([[0.36, 2.24, 0.44, 0xffd14d], [-0.34, 2.16, 0.42, 0x45c4b0], [0.0, 2.7, 0.28, 0xf25c84]] as const).map(([x, y, z, col]) =>
        fruit([x, y, z], 0.1, col),
      ),
    ], 1.6, 0.34);

    return [
      cotton(2, 0xe86b98, 0xf799bc, 0xffcce0, 0xf25c84),
      cotton(14, 0x40b5a0, 0x6dd6c0, 0xa8f0de, 0x48bfa9),
      cotton(26, 0x916fd6, 0xb89beb, 0xdcc9f7, 0xffa83d),
    ];
  }

  if (chapter === 'starlight-metro') {
    const sciDome = (glow: number, rim: number, cap: number): THREE.BufferGeometry => finish([
      { geo: rod([[0, 0, 0], [0, 1.35, 0]], [0.18, 0.12], 6), color: 0x354d61 },
      { geo: spun([[0.42, 0], [0.32, 0.18]], 6, 20), color: 0x243647 },
      { geo: spun([[0.3, 1.25], [0.76, 1.48], [0.84, 1.72]], 6, 20), color: 0x2f485c },
      // Glowing rim collar + faceted geodesic dome crown.
      { geo: spun([[0.86, 1.62], [0.86, 1.74]], 6, 20), color: rim },
      { geo: spun([[0.82, 1.72], [0.76, 2.25], [0.42, 2.74], [0, 2.95]], 6, 22), color: glow },
      { geo: spun([[0.28, 2.76], [0, 3.08]], 6, 18), color: cap },
    ], 1.5, 0.3);

    return [
      sciDome(0x2fbdb8, 0x45f0e6, 0xa6fcf7),
      sciDome(0x3a89c9, 0x70d6ff, 0xffca66),
    ];
  }

  // Sunny Toytown default (original).
  return [
    finish([trunk(1.3, 0.15), branch, ...crown(5, MAT.LEAF_DARK, MAT.LEAF, MAT.LEAF_LIGHT)], 1.6, 0.36),
    finish([
      trunk(1.3, 0.15, -0.06), ...crown(14, MAT.LEAF_DARK, 0x4fa24f, 0x78c25a, 6),
      ...([[0.6, 1.95, 0.55], [-0.36, 2.15, 0.68], [0.12, 2.62, 0.42]] as P3[]).map((at) => fruit(at, 0.15, 0xe4513f)),
    ], 1.6, 0.36),
    finish([trunk(1.35, 0.13, 0.12, 0x6e4634), branch, ...crown(27, 0xd9688f, PINK, 0xffc4d6)], 1.6, 0.36),
    finish([
      trunk(1.7, 0.14, 0.02),
      clump(0.86, 41, MAT.LEAF_DARK, [0, 1.42, 0], { squash: 0.5, sides: 8 }),
      clump(0.66, 42, MAT.LEAF, [0.08, 1.98, 0.04], { squash: 0.55, sides: 8, full: false }),
      clump(0.44, 43, 0xb6dc6a, [0, 2.48, 0], { squash: 0.8, sides: 7, full: false }),
      { geo: chunk(0.3, 0.3, 0.26, 0.03), color: MAT.WHITE, paint: PAINT.PRIMARY, at: [0, 0.72, 0.2] },
      { geo: spun([[0.26, 1.0], [0, 1.2]], 4, 20, Math.PI / 4), color: MAT.CREAM, at: [0, 0, 0.2] },
      { geo: flat(circlePts(0.07, 6)), color: MAT.RUBBER, at: [0, 0.88, 0.335] },
    ], 1.6, 0.36),
  ];
};

/* ---- Tall trees (chapter-flavored, strictly within halfX:0.85, halfZ:0.85, height:4.2) ---- */

const tallTrees = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const skirt = (r: number, y: number, h: number, color: number, turn: number): ToyPart => {
    const n = 10, ring = (k: number, yy: number, dip: number): Ring => Array.from({ length: n }, (_, i): P3 => {
      const a = turn + (i / n) * Math.PI * 2, q = r * k * (i % 2 ? 1 : 0.84);
      return [Math.cos(a) * q, yy - (i % 2 ? dip : 0), Math.sin(a) * q];
    });
    return { geo: loft([ring(0.5, y + 0.06, 0), ring(1, y, 0.1), ring(0, y + h, 0)], { crease: 24 }), color };
  };

  if (chapter === 'golden-farmstead') {
    return [
      // Golden autumn poplar flame.
      finish([
        trunk(1.0, 0.14, 0.03, 0x6e472c),
        { geo: spun([[0.36, 0.8], [0.72, 1.4], [0.58, 2.05]], 8, 70, 0.2), color: 0xb56d22 },
        { geo: spun([[0.4, 1.76], [0.74, 1.9], [0.48, 2.95]], 8, 60, 0.5), color: 0xde9a31 },
        { geo: spun([[0.34, 2.62], [0.6, 2.76], [0.34, 3.55], [0, 4.1]], 8, 60, 0.8), color: 0xf7cf52 },
      ], 1.4, 0.36),
      // Autumn russet conifer.
      finish([
        trunk(0.9, 0.14, 0, 0x6e472c),
        skirt(0.82, 0.85, 1.5, 0x9e4527, 0),
        skirt(0.68, 1.65, 1.35, 0xc7642e, 0.4),
        skirt(0.5, 2.45, 1.3, 0xe89038, 0.1),
        ...bird(0, 3.72, 0, MAT.GOLD, 0.4),
      ], 1.4, 0.36),
    ];
  }

  if (chapter === 'coral-boardwalk') {
    // Tall slender leaning beach palm trees (strictly within +-0.84, height <= 4.1).
    const tallPalm = (leanX: number, topY: number): THREE.BufferGeometry => finish([
      {
        geo: rod([[0, 0, 0], [leanX * 0.2, topY * 0.34, 0.03], [leanX * 0.65, topY * 0.72, -0.02], [leanX, topY, 0]], [0.2, 0.14, 0.11, 0.09], 6),
        color: 0xa6784c,
      },
      ...[0.2, 0.42, 0.64, 0.84].map((k) => ({
        geo: spun([[0.15 - k * 0.04, 0], [0.15 - k * 0.04, 0.1]], 6, 20),
        color: 0x7a5432,
        at: [leanX * k * 0.88, topY * k, 0] as P3,
      })),
      ...[[0.1, -0.1, 0.09], [-0.1, -0.12, 0.08]].map(([cx, cy, cz]) =>
        fruit([leanX + cx, topY + cy, cz], 0.11, 0x6b4125),
      ),
      ...Array.from({ length: 6 }, (_, i) => {
        const yaw = (i * Math.PI * 2) / 6;
        return palmFrond(0.72, 0.2, 0.38, i % 2 ? 0x3eb870 : 0x7be090, [leanX, topY + 0.02, 0], yaw, -0.2);
      }),
    ], 1.5, 0.34);

    return [tallPalm(0.12, 3.65), tallPalm(-0.1, 3.35)];
  }

  if (chapter === 'candy-carnival') {
    const lollipop = (c0: number, c1: number): THREE.BufferGeometry => finish([
      // White striped candy stick trunk.
      { geo: rod([[0, 0, 0], [0, 2.5, 0]], [0.14, 0.12], 6), color: MAT.CREAM },
      ...[0.45, 1.15, 1.85].map((y) => ({ geo: spun([[0.135, y], [0.13, y + 0.22]], 6), color: c0 })),
      // Cheerful little bow collar.
      { geo: plank(0.56, 0.18, 0.18), color: c1, at: [0, 2.1, 0.04] },
      // Giant chunky swirled lollipop disc facing front/back.
      { geo: rod([[0, 2.95, -0.2], [0, 2.95, 0.2]], 0.78, 12, true), color: c0 },
      { geo: rod([[0, 2.95, -0.22], [0, 2.95, 0.22]], 0.56, 12, true), color: MAT.CREAM },
      { geo: rod([[0, 2.95, -0.24], [0, 2.95, 0.24]], 0.36, 10, true), color: c1 },
      { geo: rod([[0, 2.95, -0.26], [0, 2.95, 0.26]], 0.18, 8, true), color: MAT.CREAM },
    ], 1.4, 0.32);

    return [
      lollipop(0xf25c84, 0xffd14d),
      lollipop(0x45c4b0, 0xf25c84),
      // Tall soft-serve ice cream cone tree!
      finish([
        { geo: spun([[0.22, 0], [0.58, 1.4]], 8, 25), color: 0xd9964a },
        { geo: spun([[0.68, 1.38], [0.74, 1.8], [0.46, 2.24]], 9, 60), color: 0xf799bc },
        { geo: spun([[0.52, 2.18], [0.58, 2.6], [0.34, 3.0]], 9, 60), color: MAT.CREAM },
        { geo: spun([[0.38, 2.94], [0.42, 3.3], [0, 3.68]], 9, 60), color: 0x6dd6c0 },
        fruit([0, 3.74, 0], 0.22, 0xdf2e3e),
      ], 1.4, 0.34),
    ];
  }

  if (chapter === 'starlight-metro') {
    const crystalTree = (main: number, tip: number, accent: number): THREE.BufferGeometry => finish([
      { geo: spun([[0.42, 0], [0.32, 0.26]], 6, 20), color: 0x263847 },
      { geo: rod([[0, 0.2, 0], [0, 1.85, 0]], [0.18, 0.14], 6), color: 0x3b566e },
      { geo: spun([[0.36, 1.65], [0.42, 1.85], [0.32, 2.0]], 6, 20), color: accent },
      // Tall faceted glowing crystal spire crown!
      crystal(0.46, 2.25, main, [0, 1.85, 0], [0, 0.25, 0], 6),
      crystal(0.28, 1.55, tip, [0.3, 1.8, 0.2], [0.22, 0.4, -0.3], 5),
      crystal(0.26, 1.42, tip, [-0.32, 1.78, -0.15], [-0.18, 0.2, 0.34], 5),
      crystal(0.22, 1.2, accent, [-0.18, 1.82, 0.34], [0.34, 0.1, 0.22], 5),
    ], 1.4, 0.28);

    return [
      crystalTree(0x28c7c7, 0x70faf2, 0xffc64d),
      crystalTree(0x3a94d6, 0x8ae0ff, 0x45f0e6),
    ];
  }

  // Sunny Toytown default (original).
  return [
    finish([
      trunk(0.9, 0.14, 0),
      skirt(0.86, 0.85, 1.5, MAT.LEAF_DARK, 0), skirt(0.7, 1.65, 1.35, 0x4a9c4e, 0.4), skirt(0.52, 2.45, 1.3, MAT.LEAF, 0.1),
      ...bird(0, 3.72, 0, 0xe4513f, 0.4),
    ], 1.4, 0.36),
    finish([
      trunk(1.0, 0.14, 0.03),
      { geo: spun([[0.36, 0.8], [0.74, 1.4], [0.6, 2.05]], 9, 70, 0.2), color: MAT.LEAF_DARK },
      { geo: spun([[0.4, 1.76], [0.77, 1.9], [0.5, 2.95]], 9, 60, 0.5), color: 0x4a9c4e },
      { geo: spun([[0.35, 2.62], [0.62, 2.76], [0.36, 3.55], [0, 4.15]], 9, 60, 0.8), color: MAT.LEAF_LIGHT },
    ], 1.4, 0.36),
    finish([
      { geo: rod([[0, 0, 0], [0.03, 0.8, 0]], [0.17, 0.12], 6), color: MAT.CREAM },
      { geo: spun([[0.135, 0.42], [0.132, 0.52]], 6), color: MAT.RUBBER, at: [0.017, 0, 0] },
      { geo: rod([[0.03, 0.8, 0], [0.05, 1.8, 0]], 0.11, 6), color: MAT.CREAM },
      clump(0.62, 61, 0x6fae48, [-0.14, 1.75, 0.02], { squash: 0.9 }),
      clump(0.56, 62, 0x93c95a, [0.22, 2.3, 0.08], { squash: 0.9 }),
      clump(0.5, 63, 0xa9d765, [-0.14, 2.9, 0], { squash: 0.95, full: false }),
      clump(0.36, 64, 0xcbe680, [0.04, 3.42, 0], { squash: 1.5, full: false }),
    ], 1.4, 0.36),
  ];
};

/* ---- Fountains (shared) ---- */

const fountains = (): THREE.BufferGeometry[] => {
  const water = (r: number, y: number, sides: number, turn = 0): ToyPart => ({ geo: flat(circlePts(r, sides)), color: 0x6fd2ef, tile: 'ripples', at: [0, y, 0], rot: [-Math.PI / 2, 0, turn] });
  const basin = (sides: number, phase: number, wall: Partial<ToyPart>): ToyPart[] => [
    { geo: spun([[2.28, 0], [2.02, 0.2]], sides, 30, phase), color: MAT.STONE_DARK },
    { geo: spun([[2.06, 0.1], [2.06, 0.5]], sides, 30, phase), tile: 'cobble', ...wall },
    { geo: spun([[2.2, 0.46], [2.2, 0.64], [1.82, 0.64], [1.82, 0.44]], sides, 30, phase), color: MAT.CREAM },
    water(1.88, 0.5, sides, phase),
  ];
  const jet = (a: number, r0: number, y0: number, r1: number, y1: number, up: number): ToyPart => {
    const pt = (k: number): P3 => {
      const r = r0 + (r1 - r0) * k, y = y0 + (y1 - y0) * k + up * 4 * k * (1 - k);
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    };
    return { geo: rod([pt(0), pt(0.42), pt(1)], [0.05, 0.085, 0.06], 3), color: 0xe8faff };
  };
  const streams = Array.from({ length: 5 }, (_, i) => (i / 5) * Math.PI * 2 + 0.3);
  const fish = (pts: P3[]): Ring => pts.map(([x, y, z]): P3 => [x * 1.35, 0.9 + (y - 0.9) * 1.3, z * 1.45]);
  return [
    finish([
      ...basin(10, 0, { color: MAT.STONE }),
      { geo: spun([[0.42, 0.44], [0.2, 0.7], [0.24, 1.2]], 6, 60), paint: PAINT.PRIMARY },
      { geo: spun([[0.22, 1.12], [0.96, 1.4], [0.78, 1.46]], 8, 30), color: MAT.CREAM },
      water(0.84, 1.45, 8),
      { geo: spun([[0.12, 1.44], [0.13, 1.84], [0.25, 1.94], [0, 2.34]], 5, 40), color: MAT.GOLD },
      ...streams.map((a) => jet(a, 0.6, 1.46, 1.45, 0.52, 0.4)),
    ], 0.7),
    finish([
      ...basin(8, Math.PI / 8, { paint: PAINT.PRIMARY }),
      { geo: spun([[0.7, 0.44], [0.52, 0.86], [0, 0.96]], 7, 40), color: MAT.STONE_DARK, tile: 'cobble' },
      {
        geo: loft([
          fish([[0, 1.04, 0.52], [-0.06, 1.0, 0.52], [0, 0.96, 0.52], [0.06, 1.0, 0.52]]),
          fish([[0, 1.5, 0.3], [-0.32, 1.16, 0.32], [0, 0.88, 0.26], [0.32, 1.16, 0.32]]),
          fish([[0, 1.6, -0.12], [-0.3, 1.24, -0.12], [0, 0.94, -0.1], [0.3, 1.24, -0.12]]),
          fish([[0, 1.5, -0.56], [-0.08, 1.4, -0.52], [0, 1.28, -0.46], [0.08, 1.4, -0.52]]),
        ], { crease: 60 }), color: 0xf08a3c,
      },
      { geo: rod([[0, 1.52, -0.72], [0, 1.74, -1.0]], [0.06, 0.36], 4, true), color: MAT.GOLD, scale: [0.35, 1, 1] },
      ...[1, -1].map((s): ToyPart => ({ geo: rod([[s * 0.3, 1.2, 0.1], [s * 0.66, 1.02, -0.2]], [0.05, 0.16], 3, true), color: MAT.GOLD })),
      ...[1, -1].flatMap((s): ToyPart[] => [
        { geo: spun([[0.12, 0], [0, 0.05]], 5), color: MAT.WHITE, at: [s * 0.27, 1.5, 0.38], rot: [0.35, 0, -s * 0.75] },
        { geo: spun([[0.065, 0.03], [0, 0.09]], 4), color: MAT.RUBBER, at: [s * 0.28, 1.5, 0.4], rot: [0.35, 0, -s * 0.75] },
      ]),
      { geo: rod([[0, 1.7, 0.1], [0, 2.1, 0.1], [0, 2.34, 0.16]], [0.05, 0.08, 0.16], 4, true), color: 0xe8faff },
      ...streams.map((a) => jet(a, 1.78, 0.62, 0.95, 0.52, 0.5)),
    ], 0.7),
  ];
};

export const NATURE: FamilyModels = {
  'flower-patch': flowers,
  'bush': bushes,
  'hedge': hedges,
  'tree-round': roundTrees,
  'tree-tall': tallTrees,
  'fountain': fountains,
};
