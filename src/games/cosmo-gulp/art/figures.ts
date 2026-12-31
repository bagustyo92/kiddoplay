import * as THREE from 'three';
import type { AtlasTileId } from './atlas';
import type { FamilyModels } from './family';
import { MAT, PAINT, type ToyPart } from './toyKit';
import { ball, circlePts, finish, flat, loft, petalPts, plank, solid, spun, type P3, type Ring } from './street';

type Finish = Partial<Pick<ToyPart, 'color' | 'paint' | 'tile'>>;
const MAIN: Finish = { paint: PAINT.PRIMARY };
const TRIM: Finish = { paint: PAINT.ACCENT };

const SKIN = { peach: 0xf6c9a0, tan: 0xdba06c, brown: 0x9c6240 } as const;
const GINGER = 0xc9602a;
const BEAK = 0xf28a2e;

/**
 * Painted face, laid just over the front of a round head. Its normals lean forward so the whole
 * patch reads the tile from the front instead of smearing it round the sides.
 */
const facePatch = (r: number, tile: AtlasTileId, color: number, y: number): ToyPart => {
  const nx = 2, ny = 2, tris: P3[] = [];
  const at = (i: number, j: number): P3 => {
    const a = (i / nx - 0.5) * 1.7, b = 0.46 - (j / ny) * 1.1;
    return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) tris.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
  const geo = solid(tris, 90), P = geo.getAttribute('position'), N = geo.getAttribute('normal'), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    n.set(P.getX(i), P.getY(i), P.getZ(i)).normalize();
    n.z += 0.55;
    n.normalize();
    N.setXYZ(i, n.x, n.y, n.z);
  }
  return { geo, color, tile, at: [0, y, 0] };
};

const HEAD_Y = 0.67, HEAD_R = 0.2;

/** Turned peg: a bell-shaped body, a neck band and a round head. Hats and hair go on top. */
const peg = (skin: number, face: AtlasTileId, body: Finish, band: Finish, hat = true): ToyPart[] => [
  { geo: spun([[0.25, 0], [0.275, 0.07], [0.13, 0.5]], 7, 60), ...body },
  { geo: spun([[0.185, 0.4], [0.12, 0.52]], 7), ...band },
  // Under a hat the top of the head is never seen.
  { geo: spun([[HEAD_R * 0.72, -HEAD_R * 0.7], [HEAD_R * 0.96, 0], hat ? [HEAD_R * 0.88, HEAD_R * 0.42] : [HEAD_R * 0.62, HEAD_R * 0.76]], 7, 90, 0.22), color: skin, at: [0, HEAD_Y, 0] },
  facePatch(HEAD_R * 1.04, face, skin, HEAD_Y),
];

/** Hair shell: low at the back, a fringe at the front. */
const hair = (color: number, k = 1.12): ToyPart =>
  ({ geo: spun([[HEAD_R * 1.02, -0.02], [HEAD_R * 0.84, 0.13], [0, 0.2]], 7, 90), color, at: [0, HEAD_Y + 0.045, -0.035], rot: [-0.3, 0, 0], scale: [k, 1, k] });

const pegFigures = (): THREE.BufferGeometry[] => [
  // Girl with bunches
  finish([
    ...peg(SKIN.peach, 'faceSmile', MAIN, { color: MAT.CREAM }, false),
    hair(GINGER),
    ...[1, -1].map((s): ToyPart => ({ geo: spun([[0, -0.17], [0.085, 0.0], [0, 0.08]], 4, 90), color: GINGER, at: [s * 0.225, HEAD_Y + 0.02, -0.03], rot: [0, 0, s * 0.45] })),
  ], 0.3),
  // Boy in a cap
  finish([
    ...peg(SKIN.brown, 'faceGrin', MAIN, TRIM),
    { geo: spun([[0.23, 0.04], [0.2, 0.16], [0, 0.26]], 7, 70), ...TRIM, at: [0, HEAD_Y, -0.01], rot: [-0.1, 0, 0] },
    { geo: flat(circlePts(0.05, 5), 0.02), color: MAT.CREAM, at: [0, HEAD_Y + 0.25, -0.02], rot: [-Math.PI / 2, 0, 0] },
    { geo: plank(0.26, 0.035, 0.12), ...TRIM, at: [0, HEAD_Y + 0.1, 0.23], rot: [0.12, 0, 0] },
  ], 0.3),
  // Builder: hard hat and work vest
  finish([
    ...peg(SKIN.tan, 'faceSmile', { color: 0xf4742b }, { color: MAT.CREAM }),
    { geo: spun([[0.29, 0.06], [0.215, 0.08], [0.18, 0.19], [0, 0.27]], 6, 55), color: MAT.GOLD, at: [0, HEAD_Y, 0] },
    { geo: plank(0.08, 0.06, 0.2), color: MAT.CREAM, at: [0, HEAD_Y + 0.215, 0] },
  ], 0.3),
  // Cook
  finish([
    ...peg(SKIN.peach, 'faceGrin', { color: 0xfffaf0 }, MAIN),
    { geo: spun([[0.205, 0.05], [0.25, 0.23], [0.19, 0.34], [0, 0.37]], 7, 60), color: MAT.WHITE, at: [0, HEAD_Y, 0] },
  ], 0.3),
  // Gardener: straw hat with a flower
  finish([
    ...peg(SKIN.tan, 'faceSmile', MAIN, { color: MAT.LEAF }),
    { geo: spun([[0.31, 0.05], [0.21, 0.1], [0.14, 0.24]], 6, 45), color: 0xf0cd7a, at: [0, HEAD_Y, -0.01], rot: [-0.1, 0, 0] },
    { geo: flat(circlePts(0.145, 6), 0.02), color: 0xf0cd7a, at: [0, HEAD_Y + 0.24, -0.034], rot: [-Math.PI / 2 - 0.1, 0, 0] },
    { geo: flat(petalPts(0.09, 4), 0.02), color: 0xe8739c, at: [0.08, HEAD_Y + 0.17, 0.19], rot: [-0.7, 0.3, 0] },
  ], 0.3),
];

/** Duck body: a boat-shaped loft from breast to the turned-up tail, seen best from above. */
const duckBody = (part: Finish): ToyPart => {
  const ring = (y: number, hw: number, front: number, back: number, lift = 0): Ring => Array.from({ length: 8 }, (_, i): P3 => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2, z = Math.sin(a), tail = Math.max(0, -z);
    return [Math.cos(a) * hw * (1 - tail * 0.18), y + tail ** 3 * lift, z > 0 ? z * front : z * back];
  });
  return { geo: loft([ring(0.0, 0.18, 0.2, 0.2), ring(0.16, 0.31, 0.34, 0.38, 0.1), ring(0.32, 0.23, 0.26, 0.42, 0.13), ring(0.36, 0, 0, 0)], { crease: 75 }), ...part };
};

const duckHead = (part: Finish, y = 0.5): ToyPart[] => [
  { geo: ball(0.17, 6, 4, 1), at: [0, y, 0.15], ...part },
  { geo: loft([
    [[-0.085, 0.02, 0], [-0.06, -0.035, 0], [0.06, -0.035, 0], [0.085, 0.02, 0]].map(([a, b, c]): P3 => [a, b, c]).reverse(),
    [[-0.075, 0.005, 0.12], [-0.05, -0.03, 0.12], [0.05, -0.03, 0.12], [0.075, 0.005, 0.12]].map(([a, b, c]): P3 => [a, b, c]).reverse(),
  ].map((ring) => [...ring].reverse()), { top: true }), color: BEAK, at: [0, y - 0.02, 0.29] },
  ...[1, -1].map((s): ToyPart => ({ geo: spun([[0.04, 0], [0, 0.025]], 6, 90), color: MAT.RUBBER, at: [s * 0.1, y + 0.055, 0.245], rot: [0.9, 0, -s * 0.8] })),
];

const wings = (part: Finish): ToyPart[] => [1, -1].map((s): ToyPart => ({
  geo: spun([[0, -0.2], [0.1, 0.02], [0, 0.13]], 5, 80), at: [s * 0.27, 0.26, -0.05], rot: [1.25, 0, -s * 0.12], scale: [0.45, 1, 1], ...part,
}));

const ducks = (): THREE.BufferGeometry[] => [
  finish([duckBody({ color: 0xffcf3f }), ...duckHead({ color: 0xffd854 }), ...wings({ color: 0xf5b52e })], 0.25),
  // Sailor duck
  finish([
    duckBody({ color: MAT.WHITE }), ...duckHead({ color: MAT.WHITE }, 0.46),
    { geo: spun([[0.11, 0], [0.15, 0.07], [0, 0.08]], 5, 30), ...MAIN, at: [0, 0.57, 0.13], rot: [-0.12, 0, 0] },
  ], 0.25),
  // Party duck
  finish([
    duckBody(MAIN), ...duckHead(MAIN, 0.47), ...wings({ color: MAT.CREAM }),
    { geo: spun([[0.085, 0], [0, 0.17]], 5), ...TRIM, at: [0, 0.6, 0.13], rot: [-0.15, 0, 0] },
  ], 0.25),
];

export const FIGURES: FamilyModels = {
  'peg-figure': pegFigures,
  'duck': ducks,
};
