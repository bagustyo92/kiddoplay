import type * as THREE from 'three';
import type { AtlasTileId } from './atlas';
import type { FamilyModels } from './family';
import { MAT, PAINT, cutout, toyBox, type ToyPart } from './toyKit';
import { ball, chunk, circlePts, finish, flat, loft, pick, plan, plank, plate, rod, solid, spun, starPts, type P3, type Ring } from './street';

const RED = 0xe4513f;
const BLUE = 0x2f8fd0;
const GREEN = 0x3fa968;
const PINK = 0xf08bb0;

type Finish = Partial<Pick<ToyPart, 'color' | 'paint' | 'tile'>>;
const MAIN: Finish = { paint: PAINT.PRIMARY };
const TRIM: Finish = { paint: PAINT.ACCENT };

const balls = (): THREE.BufferGeometry[] => {
  const r = 0.45, whole = (): THREE.BufferGeometry => ball(r, 12, 5);
  const wedge = (keep: (slot: number) => boolean, part: Finish): ToyPart => ({
    geo: pick(whole(), (x, _y, z) => keep(Math.floor((((Math.atan2(z, x) / (Math.PI * 2)) + 1) % 1) * 6))), at: [0, r, 0], rot: [0.35, 0, 0.3], ...part,
  });
  const band = (lo: number, hi: number, part: Finish): ToyPart => ({ geo: pick(ball(r, 10, 5), (_x, y) => y >= lo && y < hi), at: [0, r, 0], rot: [0.4, 0, 0.25], ...part });
  return [
    // Beach ball
    finish([wedge((s) => s % 2 === 0, { color: MAT.WHITE }), wedge((s) => s === 1 || s === 3, MAIN), wedge((s) => s === 5, TRIM)], 0.3),
    // Playground ball with a star on top
    finish([
      band(-2, -0.4, MAIN), band(-0.4, 0.4, { color: MAT.CREAM }), band(0.4, 2, MAIN),
      { geo: flat(starPts(0.25, 0.12), 0.06), color: MAT.CREAM, at: [-0.1, 0.845, 0.17], rot: [-1.17, 0, 0.25] },
    ], 0.3),
  ];
};

/** Two loops, a knot and a tail: the bow for any present. */
const bow = (y: number, k: number, part: Finish): ToyPart[] => [
  ...[1, -1].map((s): ToyPart => ({ geo: loft([
    [[0, 0.05, 0.05], [0, -0.03, 0.05], [0, -0.03, -0.05], [0, 0.05, -0.05]],
    [[s * 0.17, 0.2, 0.1], [s * 0.2, 0.02, 0.1], [s * 0.2, 0.02, -0.1], [s * 0.17, 0.2, -0.1]],
    [[s * 0.27, 0.13, 0.07], [s * 0.26, 0.05, 0.07], [s * 0.26, 0.05, -0.07], [s * 0.27, 0.13, -0.07]],
  ].map((ring) => (s > 0 ? [...ring].reverse() : ring).map(([a, b, c]): P3 => [a * k, b * k, c * k])), { top: true, crease: 50 }), at: [0, y, 0], ...part })),
  { geo: plank(0.13 * k, 0.12 * k, 0.15 * k), at: [0, y - 0.01, 0], ...part },
];

const gifts = (): THREE.BufferGeometry[] => {
  /** Box, lid and crossed ribbon. The ribbon stands proud of the box, so its colour stays apart. */
  const present = (w: number, h: number, at: P3, box: Finish, ribbon: Finish): ToyPart[] => [
    { geo: plank(w * 0.94, h * 0.74, w * 0.94), at, ...box },
    { geo: chunk(w, h * 0.28, w, 0.03), at: [at[0], at[1] + h * 0.72, at[2]], ...box, tile: 'plain' },
    { geo: plank(0.13, h + 0.012, w + 0.02), at, ...ribbon },
    { geo: plank(w + 0.02, h + 0.012, 0.13), at, ...ribbon },
  ];
  return [
    finish([...present(0.84, 0.66, [0, 0, 0], { ...MAIN, tile: 'wrapDots' }, TRIM), ...bow(0.67, 1, TRIM)], 0.35),
    // Round hat box.
    finish([
      { geo: spun([[0.4, 0], [0.4, 0.48]], 10), color: MAT.CREAM },
      { geo: spun([[0.44, 0.44], [0.44, 0.62], [0, 0.62]], 10, 30), ...MAIN },
      { geo: plank(0.13, 0.635, 0.86), ...TRIM }, { geo: plank(0.86, 0.635, 0.13), ...TRIM },
      ...bow(0.63, 1.05, TRIM),
    ], 0.35),
    // Two stacked presents.
    finish([
      ...present(0.86, 0.42, [0, 0, 0], { ...MAIN, tile: 'stripes' }, { color: MAT.CREAM }),
      { geo: chunk(0.5, 0.28, 0.5, 0.03), at: [0.03, 0.43, 0], rot: [0, 0.5, 0], ...TRIM, tile: 'wrapDots' },
      ...bow(0.71, 0.75, { color: MAT.GOLD }),
    ], 0.35),
  ];
};

const blocks = (): THREE.BufferGeometry[] => {
  /** Painted cube with a picture card let into five faces. */
  const cube = (size: number, at: P3, yaw: number, pics: readonly [AtlasTileId, AtlasTileId, AtlasTileId], paint: Finish): ToyPart[] => {
    const f = size * 0.7, h = size / 2, e = h + 0.004;
    const side = (turn: number, tile: AtlasTileId): ToyPart => ({
      geo: plate(f, f), color: MAT.WHITE, tile, rot: [0, yaw + turn, 0], at: [at[0] + Math.sin(yaw + turn) * e, at[1] + h, at[2] + Math.cos(yaw + turn) * e],
    });
    return [
      { geo: pick(toyBox(size, size, size, size * 0.11), (_x, y) => y > -0.9), at, rot: [0, yaw, 0], ...paint },
      side(0, pics[0]), side(Math.PI / 2, pics[1]), side(Math.PI, pics[2]), side(-Math.PI / 2, pics[1]),
      { geo: plate(f, f), color: MAT.WHITE, tile: pics[2], at: [at[0], at[1] + size + 0.004, at[2]], rot: [-Math.PI / 2, 0, yaw] },
    ];
  };
  return [
    finish(cube(0.86, [0, 0, 0], 0, ['picApple', 'picFish', 'picStar'], MAIN), 0.35),
    finish(cube(0.86, [0, 0, 0], 0, ['picBoat', 'picStar', 'picFish'], MAIN), 0.35),
    // A small cube on a plank with a gable block on top.
    finish([
      { geo: chunk(0.88, 0.24, 0.6, 0.03), color: 0xe0b074, tile: 'wood' },
      ...cube(0.42, [-0.18, 0.24, 0], 0.12, ['picStar', 'picApple', 'picBoat'], MAIN),
      { geo: spun([[0.17, 0.24], [0.17, 0.62], [0, 0.88]], 8, 40), ...TRIM, at: [0.26, 0, 0.02] },
    ], 0.35),
    // Bridge block with a ball resting in the arch, and a roof block.
    finish([
      { geo: cutout([[-0.43, 0], [-0.2, 0], [-0.17, 0.2], [0, 0.3], [0.17, 0.2], [0.2, 0], [0.43, 0], [0.43, 0.5], [-0.43, 0.5]], 0.5), ...MAIN },
      { geo: cutout([[-0.43, 0.5], [0.43, 0.5], [0, 0.86]], 0.46), ...TRIM },
      { geo: ball(0.15, 7, 4, 1), color: MAT.GOLD, at: [0, 0.14, 0.12] },
      { geo: flat(circlePts(0.09, 6), 0.02), color: MAT.CREAM, at: [0, 0.63, 0.235] },
    ], 0.35),
  ];
};

/** Tilts normals upwards so a tile is read from the top and does not smear down round sides. */
const fromAbove = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
  const n = geo.getAttribute('normal');
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = Math.abs(n.getY(i)) + 1, z = n.getZ(i), k = 1 / Math.hypot(x, y, z);
    n.setXYZ(i, x * k, y * k, z * k);
  }
  return geo;
};

const cupcakes = (): THREE.BufferGeometry[] => {
  const cup = (part: Finish): ToyPart => ({ geo: spun([[0.24, 0], [0.33, 0.36]], 10), tile: 'stripes', ...part });
  /** Two piped rolls and a peak, each a little off centre like real icing. */
  const icing = (part: Finish, peak: Finish = part): ToyPart[] => [
    { geo: spun([[0.33, 0.33], [0.39, 0.42], [0.23, 0.55]], 10, 80), ...part },
    { geo: spun([[0.27, 0.5], [0.29, 0.58], [0.0, 0.82]], 9, 80), at: [0.015, 0, 0.01], ...peak },
  ];
  return [
    finish([
      cup(TRIM), ...icing({ color: 0xfff0ec, tile: 'sprinkles' }).map((p) => ({ ...p, geo: fromAbove(p.geo) })),
      { geo: ball(0.09, 6, 3), color: RED, at: [0.02, 0.8, 0] },
    ], 0.3),
    // Chocolate with a wafer and a star.
    finish([
      cup(MAIN), ...icing({ color: 0x693c26 }, { color: 0x92603f }),
      { geo: rod([[-0.1, 0.55, -0.04], [-0.2, 0.86, -0.1]], 0.05, 4, true), color: 0xe9b872 },
      { geo: flat(starPts(0.17, 0.08), 0.05), color: MAT.GOLD, at: [0.05, 0.8, 0.07], rot: [-1.0, 0, 0] },
    ], 0.3),
    // Pink icing with a strawberry.
    finish([
      cup({ color: MAT.CREAM }), ...icing({ color: 0xe9769f }, { color: 0xffb6cd }),
      { geo: spun([[0, 0.7], [0.11, 0.84], [0, 0.9]], 6, 70), color: RED, at: [0.01, 0, 0.02] },
      { geo: flat(starPts(0.1, 0.045), 0.02), color: GREEN, at: [0.01, 0.905, 0.02], rot: [-Math.PI / 2, 0, 0] },
    ], 0.3),
    // Birthday cake with a candle.
    finish([
      cup(TRIM), ...icing({ color: MAT.CREAM }, MAIN),
      { geo: spun([[0.045, 0.7], [0.045, 0.88]], 5), color: MAT.CREAM },
      { geo: spun([[0, 0.88], [0.045, 0.92], [0, 1.0]], 4, 80), color: 0xffa52e },
    ], 0.3),
  ];
};

const picnicTables = (): THREE.BufferGeometry[] => {
  const wood: Finish = { color: MAT.WOOD, tile: 'wood' };
  const table = (seat: Finish): ToyPart[] => [
    { geo: plank(2.1, 0.08, 0.36), at: [0, 0.4, 0.74], ...seat },
    { geo: plank(2.1, 0.08, 0.36), at: [0, 0.4, -0.74], ...seat },
    { geo: chunk(2.1, 0.09, 0.92, 0.02), at: [0, 0.68, 0], ...wood },
    ...[-0.72, 0.72].flatMap((x): ToyPart[] => [
      { geo: rod([[x, 0.04, 0.66], [x, 0.7, 0.22]], 0.06, 4), color: MAT.WOOD_DARK },
      { geo: rod([[x, 0.04, -0.66], [x, 0.7, -0.22]], 0.06, 4), color: MAT.WOOD_DARK },
      { geo: plank(0.09, 0.1, 1.56), color: MAT.WOOD_DARK, at: [x, 0.31, 0] },
    ]),
  ];
  const melon = (x: number, z: number, yaw: number): ToyPart[] => [
    { geo: cutout([[-0.24, 0.13], [-0.14, 0.01], [0.14, 0.01], [0.24, 0.13]], 0.12), color: GREEN, at: [x, 0.79, z], rot: [-0.5, yaw, 0] },
    { geo: cutout([[-0.2, 0.1], [0.2, 0.1], [0, 0.26]], 0.1), color: RED, at: [x, 0.8, z], rot: [-0.5, yaw, 0] },
  ];
  return [
    finish([
      ...table(wood),
      { geo: plank(1.1, 0.02, 0.98), at: [0, 0.77, 0], ...MAIN, tile: 'gingham' },
      ...melon(-0.25, 0.12, 0.3),
      { geo: spun([[0.09, 0.79], [0.12, 0.98], [0, 0.94]], 6), color: 0x8ed8ef, at: [0.3, 0, -0.1] },
    ], 0.45),
    // Birthday party: painted benches and a cake.
    finish([
      ...table(MAIN),
      { geo: plank(0.5, 0.02, 0.98), color: MAT.CREAM, at: [0, 0.77, 0] },
      { geo: spun([[0.22, 0.79], [0.22, 0.92], [0, 0.94]], 8, 30), color: PINK },
      { geo: spun([[0.05, 0.93], [0, 1.03]], 4), color: MAT.GOLD },
      { geo: spun([[0.14, 0], [0, 0.24]], 6), color: BLUE, at: [0.66, 0.77, 0.1] },
      { geo: spun([[0.13, 0.78], [0.16, 0.8], [0, 0.8]], 7), ...TRIM, at: [-0.62, 0, 0.1] },
    ], 0.45),
  ];
};

const balloonCarts = (): THREE.BufferGeometry[] => {
  const tie: P3 = [0, 1.25, -0.1], r = 0.3;
  const places: P3[] = [[0, 2.66, -0.1], [-0.44, 2.36, 0.0], [0.44, 2.4, -0.04], [0.02, 2.24, 0.28], [-0.27, 1.92, 0.24], [0.3, 1.9, 0.22]];
  const bunch = (cols: readonly Finish[]): ToyPart[] => [
    ...places.map((at, i): ToyPart => ({ geo: spun([[0, -1.2 * r], [0.88 * r, -0.36 * r], [0.88 * r, 0.48 * r], [0, 1.0 * r]], 7, 90), at, ...cols[i] })),
    ...[1, 2, 4].map((i): ToyPart => ({ geo: rod([tie, [places[i][0], places[i][1] - r * 1.1, places[i][2]]], 0.014, 3), color: MAT.CREAM })),
  ];
  const wheels = (x: number, z: number, r2: number): ToyPart[] => [1, -1].flatMap((s): ToyPart[] => {
    const disc = rod([[s * (x - 0.05), r2, z], [s * (x + 0.05), r2, z]], r2, 8, true);
    return [{ geo: pick(disc, (nx) => nx * s > 0.5), color: MAT.WHITE, tile: 'wheelHub' }, { geo: pick(disc, (nx) => Math.abs(nx) < 0.5), color: MAT.RUBBER }];
  });
  return [
    finish([
      { geo: plank(0.92, 0.46, 0.66), at: [0, 0.34, 0], ...MAIN, tile: 'stripes' },
      { geo: plank(1.02, 0.09, 0.76), color: MAT.CREAM, at: [0, 0.8, 0] },
      ...wheels(0.5, 0.05, 0.3),
      { geo: rod([[0, 0.85, -0.1], tie], 0.04, 4), color: MAT.WOOD_DARK },
      ...bunch([{ color: RED }, { color: MAT.GOLD }, { color: BLUE }, MAIN, { color: GREEN }, { color: PINK }]),
    ], 0.6),
    // Ice box with a push bar.
    finish([
      { geo: plank(0.76, 0.52, 0.56), at: [0, 0.3, 0.12], ...MAIN, tile: 'wrapDots' },
      { geo: plank(0.82, 0.1, 0.62), at: [0, 0.8, 0.12], ...TRIM },
      ...wheels(0.43, 0.16, 0.26),
      { geo: rod([[0, 0.5, -0.12], tie], 0.04, 4), color: MAT.DARK_STEEL },
      ...bunch([MAIN, { color: MAT.WHITE }, TRIM, { color: MAT.GOLD }, { color: PINK }, { color: BLUE }]),
    ], 0.6),
  ];
};

const slides = (): THREE.BufferGeometry[] => {
  /** U-shaped chute that runs from the deck to the ground, with a lip at the end. */
  const chute = (path: ReadonlyArray<readonly [number, number]>, part: Finish, rail: Finish): ToyPart[] => {
    const side = (x: number): Ring[] => path.map(([z, y]): Ring => [[x - 0.05, y + 0.2, z], [x + 0.05, y + 0.2, z], [x + 0.05, y - 0.09, z], [x - 0.05, y - 0.09, z]]);
    return [
      { geo: solid(path.slice(1).flatMap(([z, y], i): P3[] => {
        const [z0, y0] = path[i], a: P3 = [-0.4, y0, z0], b: P3 = [0.4, y0, z0], c: P3 = [0.4, y, z], d: P3 = [-0.4, y, z];
        return [a, d, b, b, d, c, a, b, d, b, c, d];
      }), 50), ...part },
      { geo: loft(side(-0.42), { top: true, crease: 50 }), ...rail },
      { geo: loft(side(0.42), { top: true, crease: 50 }), ...rail },
    ];
  };
  const path = [[-0.42, 1.42], [-0.1, 1.32], [0.75, 0.42], [1.12, 0.2], [1.46, 0.18]] as const;
  const tower = (post: number, h: number): ToyPart[] => [
    ...[[-0.44, -0.4], [0.44, -0.4], [-0.44, -1.06], [0.44, -1.06]].map(([x, z]): ToyPart => ({ geo: plank(0.11, h, 0.11), color: post, at: [x, 0, z] })),
    { geo: plank(0.96, 0.09, 0.78), color: MAT.WOOD, tile: 'slats', at: [0, 1.34, -0.73] },
  ];
  const ladder = (part: Finish): ToyPart[] => [
    ...[0.36, 0.86].map((y, i): ToyPart => ({ geo: pick(plank(0.74, 0.08, 0.13), (x) => Math.abs(x) < 0.5), at: [0, y, -1.35 + i * 0.13], ...part })),
    ...[-0.36, 0.36].map((x): ToyPart => ({ geo: rod([[x, 0, -1.44], [x, 1.4, -1.08]], 0.045, 4), color: MAT.WOOD_DARK })),
  ];
  return [
    finish([
      ...tower(MAT.CREAM, 1.72), ...ladder(TRIM), ...chute(path, { color: MAT.GOLD }, MAIN),
      { geo: loft([plan(0.6, 0.48, 0, 1.68, 1, -0.73), plan(0.02, 0.02, 0, 2.18, 1, -0.73)], { crease: 20 }), ...MAIN },
      { geo: spun([[0.07, 2.12], [0, 2.26]], 5), color: MAT.GOLD, at: [0, 0, -0.73] },
    ], 0.7),
    // Bumpy slide under a rainbow.
    finish([
      ...tower(MAT.WOOD_DARK, 1.42), ...ladder(MAIN),
      ...chute([[-0.42, 1.42], [-0.12, 1.34], [0.28, 0.9], [0.56, 0.78], [0.96, 0.28], [1.46, 0.16]], MAIN, { color: MAT.CREAM }),
      ...([[0.66, RED], [0.55, MAT.GOLD], [0.44, BLUE]] as const).map(([rr, color], i): ToyPart => ({
        geo: rod([0, 0.25, 0.5, 0.75, 1].map((k): P3 => [Math.cos(k * Math.PI) * rr, 1.42 + Math.sin(k * Math.PI) * (rr + 0.12), -0.42]), 0.085, 3), color, at: [0, 0, i * 0.012],
      })),
    ], 0.7),
  ];
};

const pinatas = (): THREE.BufferGeometry[] => {
  const paper = (part: Finish): Finish => ({ tile: 'fringe', ...part });
  /** Upright slice of the paper body, so each band of fringe has its own colour. */
  const slice = (z0: number, z1: number, h0: number, h1: number, w: number, part: Finish, end: { top?: boolean; bottom?: boolean } = {}): ToyPart => {
    const r = (z: number, h: number): Ring => [[-w, h - 0.08, z], [-w + 0.09, h, z], [w - 0.09, h, z], [w, h - 0.08, z], [w, 0.55, z], [-w, 0.55, z]];
    return { geo: loft([r(z0, h0), r(z1, h1)], { ...end, crease: 30 }), ...paper(part) };
  };
  const leg = (x: number, z: number, part: Finish): ToyPart => ({ geo: plank(0.21, 0.6, 0.21), at: [x, 0, z], ...paper(part) });
  return [
    // Donkey
    finish([
      slice(-0.55, -0.27, 0.98, 1.02, 0.27, MAIN, { bottom: true }),
      slice(-0.27, 0.0, 1.02, 1.02, 0.27, { color: MAT.GOLD }),
      slice(0.0, 0.26, 1.02, 1.0, 0.27, TRIM),
      slice(0.26, 0.48, 1.0, 1.0, 0.27, { color: PINK }, { top: true }),
      leg(-0.16, -0.42, MAIN), leg(0.16, -0.42, MAIN), leg(-0.16, 0.34, { color: PINK }), leg(0.16, 0.34, { color: PINK }),
      { geo: plank(0.3, 0.46, 0.28), at: [0, 0.9, 0.34], rot: [0.25, 0, 0], ...paper({ color: MAT.GOLD }) },
      { geo: chunk(0.36, 0.32, 0.4, 0.05), at: [0, 1.22, 0.5], rot: [0.15, 0, 0], ...paper(MAIN) },
      { geo: plank(0.3, 0.2, 0.16), color: MAT.CREAM, at: [0, 1.2, 0.71], rot: [0.15, 0, 0] },
      ...[1, -1].flatMap((s): ToyPart[] => [
        { geo: spun([[0.09, 0], [0, 0.32]], 4, 80), at: [s * 0.13, 1.46, 0.4], rot: [-0.2, 0, -s * 0.25], ...TRIM },
        { geo: spun([[0.05, 0], [0, 0.04]], 5), color: MAT.RUBBER, at: [s * 0.18, 1.42, 0.6], rot: [0, 0, -s * 1.5] },
      ]),
      { geo: rod([[0, 0.92, -0.52], [0, 0.62, -0.74]], [0.04, 0.12], 4, true), ...TRIM },
    ], 0.5),
    // Seven-point party star on a stand of streamers.
    finish([
      ...Array.from({ length: 7 }, (_, i): ToyPart => {
        const a = (i / 7) * Math.PI * 2 + Math.PI / 2;
        return { geo: spun([[0.25, 0.22], [0, 0.72]], 5, 60), at: [0, 0.98, 0], rot: [0, 0, a - Math.PI / 2], ...[MAIN, { color: MAT.GOLD }, TRIM, { color: PINK }, MAIN, { color: BLUE }, { color: MAT.GOLD }][i] };
      }),
      { geo: rod([[0, 0.98, -0.3], [0, 0.98, -0.2], [0, 0.98, 0.2], [0, 0.98, 0.3]], [0.26, 0.4, 0.4, 0.26], 9, true), color: MAT.CREAM },
      { geo: flat(starPts(0.24, 0.12), 0.08), at: [0, 0.98, 0.305], ...MAIN },
      ...[-0.26, 0.26].map((x, i): ToyPart => ({ geo: rod([[x * 1.5, 0.04, 0], [x, 0.5, 0]], [0.13, 0.05], 4), ...(i ? TRIM : { color: PINK }) })),
      { geo: chunk(0.95, 0.07, 0.5, 0.02), color: MAT.WOOD, tile: 'wood' },
    ], 0.5),
  ];
};

export const TOYS: FamilyModels = {
  'toy-ball': balls,
  'gift-box': gifts,
  'toy-block': blocks,
  'cupcake': cupcakes,
  'picnic-table': picnicTables,
  'balloon-cart': balloonCarts,
  'slide': slides,
  'pinata': pinatas,
};
