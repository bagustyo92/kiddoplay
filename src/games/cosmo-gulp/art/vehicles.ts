import type * as THREE from 'three';
import type { CosmoGulpChapterId } from '../types';
import type { AtlasTileId } from './atlas';
import type { FamilyModels } from './family';
import { MAT, PAINT, type ToyPart } from './toyKit';
import { chunk, circlePts, finish, flat, loft, pick, plan, plank, plate, rod, solid, spun, type P3, type Ring } from './street';

type Finish = Partial<Pick<ToyPart, 'color' | 'paint' | 'tile'>>;
const MAIN: Finish = { paint: PAINT.PRIMARY };
const TRIM: Finish = { paint: PAINT.ACCENT };
const CREAM: Finish = { color: MAT.CREAM };
const FIRE_RED: Finish = { color: 0xdf3b2f };
const CAB_YELLOW: Finish = { color: 0xffc22e };
const SIGNAL_BLUE = 0x2f9be0;

const GOLD_BODY = 0xffc63d;
const GOLD_DEEP = 0xd99214;
const GOLD_BRIGHT = 0xffe478;
const CYAN_GLOW = 0x45f0e6;
const CYAN_DEEP = 0x1e8c9e;

const SIDES = [1, -1] as const;

/* ---- Shared parts ---- */

/** Side silhouette pushed across the car, all edges bevelled. Points are [z, y], front first, counter-clockwise seen from +X. */
const hull = (outline: ReadonlyArray<readonly [number, number]>, hw: number, bevel: number): THREE.BufferGeometry => {
  const n = outline.length;
  const inner = outline.map(([z, y], i) => {
    const [pz, py] = outline[(i + n - 1) % n], [qz, qy] = outline[(i + 1) % n];
    const l1 = Math.hypot(z - pz, y - py), l2 = Math.hypot(qz - z, qy - y);
    const az = -(y - py) / l1, ay = (z - pz) / l1, bz = -(qy - y) / l2, by = (qz - z) / l2, k = bevel / (1 + az * bz + ay * by);
    return [z + (az + bz) * k, y + (ay + by) * k] as const;
  });
  const at = (x: number, pts: ReadonlyArray<readonly [number, number]>): Ring => pts.map(([z, y]): P3 => [x, y, z]);
  return loft([at(-hw, inner), at(-hw + bevel, outline), at(hw - bevel, outline), at(hw, inner)], { top: true, bottom: true, crease: 32 });
};

/** Hull split into painted flanks (door lines) and the plain rest. */
const body = (outline: ReadonlyArray<readonly [number, number]>, hw: number, bevel: number, paint: Finish, flank: AtlasTileId = 'carSide'): ToyPart[] => {
  const shell = hull(outline, hw, bevel);
  return [
    { geo: pick(shell, (x) => x > 0.95), ...paint, tile: flank },
    { geo: pick(shell, (x) => x < -0.95), ...paint, tile: flank },
    { geo: pick(shell, (x, y) => Math.abs(x) <= 0.95 && y > -0.6), ...paint },
  ];
};

/** Four wheels with painted hubs. The tread hidden up inside the body is left out. */
const wheels = (zs: readonly number[], r: number, x: number, width = 0.2, sides = 10, hubColor: number = MAT.WHITE): ToyPart[] => zs.flatMap((z) => SIDES.flatMap((s): ToyPart[] => {
  const tyre = rod([[s * (x - width), r, z], [s * x, r, z]], r, sides, true);
  return [
    { geo: pick(tyre, (nx) => nx * s > 0.5), color: hubColor, tile: 'wheelHub' },
    { geo: pick(tyre, (nx, ny) => Math.abs(nx) < 0.5 && ny < 0.7), color: MAT.RUBBER },
  ];
}));

/** Raised lips over the wheels. */
const arches = (zs: readonly number[], r: number, x0: number, x1: number, paint: Finish, segs = 4): ToyPart[] => zs.flatMap((z) => SIDES.map((s): ToyPart => {
  const tris: P3[] = [], at = (k: number, rad: number, x: number): P3 => {
    const a = (k / segs) * Math.PI;
    return [s * x, r + Math.sin(a) * rad, z + Math.cos(a) * rad];
  };
  const R = r * 1.36, q = r * 1.08;
  for (let k = 0; k < segs; k++) {
    const quad = (a: P3, b: P3, c: P3, d: P3): void => { if (s > 0) tris.push(a, b, c, a, c, d); else tris.push(a, c, b, a, d, c); };
    quad(at(k, R, x0), at(k, R, x1), at(k + 1, R, x1), at(k + 1, R, x0));
    quad(at(k, R, x1), at(k, q, x1), at(k + 1, q, x1), at(k + 1, R, x1));
  }
  return { geo: solid(tris, 50), ...paint };
}));

interface CabinShape { z0: number; z1: number; y0: number; y1: number; hw: number; front: number; back: number; side?: number; roof?: number; corner?: number; rear?: boolean }

/** Glazed cabin: painted panes, body-coloured pillars and a crowned roof. */
const cabin = (c: CabinShape, pillars: Finish, roof: Finish, side: AtlasTileId = 'sideWindows', glassColor: number = MAT.WHITE): ToyPart[] => {
  const { side: lean = 0.07, roof: rise = 0.1, corner = 0.1, rear = true } = c;
  const mid = (c.z0 + c.z1) / 2, hd = (c.z1 - c.z0) / 2, topHd = hd - (c.front + c.back) / 2, topMid = mid + (c.back - c.front) / 2;
  const glass = loft([plan(c.hw, hd, corner, c.y0, 1, mid), plan(c.hw - lean, topHd, corner, c.y1, 1, topMid)], { crease: 20 });
  const pane = (keep: (x: number, y: number, z: number) => boolean, tile: AtlasTileId): ToyPart => ({ geo: pick(glass, keep), color: glassColor, tile });
  return [
    pane((x, _y, z) => z > 0.5 && Math.abs(x) < 0.3, 'windscreen'), ...(rear ? [pane((x, _y, z) => z < -0.5 && Math.abs(x) < 0.3, 'windscreen')] : []),
    pane((x) => x > 0.9, side), pane((x) => x < -0.9, side),
    { geo: pick(glass, (x, _y, z) => Math.abs(x) >= 0.3 && Math.abs(x) <= 0.9 && (rear ? Math.abs(z) : z) > 0.2), ...pillars },
    {
      geo: rise === 0 ? loft([plan(c.hw - lean, topHd, corner, c.y1, 1, topMid)], { top: true }) : loft([
        plan(c.hw - lean + 0.03, topHd + 0.04, corner, c.y1 - 0.01, 1, topMid), plan(c.hw - lean + 0.03, topHd + 0.04, corner, c.y1 + rise * 0.45, 1, topMid),
        plan(c.hw - lean - 0.07, topHd - 0.07, corner, c.y1 + rise, 1, topMid),
      ], { top: true, crease: 35 }), ...roof,
    },
  ];
};

const faces = (w: number, h: number, y: number, front: number, back: number, lean = 0): ToyPart[] => [
  { geo: plate(w, h), color: MAT.WHITE, tile: 'carFace', at: [0, y, front], rot: [-lean, 0, 0] },
  { geo: plate(w, h), color: MAT.WHITE, tile: 'carTail', at: [0, y, back], rot: [-lean, Math.PI, 0] },
];

const bumpers = (w: number, y: number, front: number, back: number, color: number = MAT.STEEL): ToyPart[] =>
  [front, back].map((z) => ({ geo: plank(w, 0.11, 0.13), color, at: [0, y, z] }));

const lamps = (x: number, y: number, z: number, r: number, color: number = MAT.LAMP): ToyPart[] =>
  SIDES.map((s) => ({ geo: spun([[r, -r * 0.8], [r, 0], [0, r * 0.55]], 5, 40), color, at: [s * x, y, z], rot: [Math.PI / 2 - 0.35, 0, 0] }));

const flanks = (w: number, h: number, x: number, y: number, z: number, part: Finish): ToyPart[] =>
  SIDES.map((s) => ({ geo: plate(w, h), at: [s * x, y, z], rot: [0, (s * Math.PI) / 2, 0], ...part }));

const stripe = (w: number, d: number, x: number, y: number, z: number, part: Finish, pitch = 0): ToyPart =>
  ({ geo: plate(w, d), at: [x, y, z], rot: [-Math.PI / 2 + pitch, 0, 0], ...part });

const beacon = (x: number, y: number, z: number, color: number): ToyPart =>
  ({ geo: spun([[0.1, 0], [0.09, 0.11], [0, 0.16]], 5, 40), color, at: [x, y, z] });

/** Surfboard roof accessory, pointing along Z. */
const surfboard = (x: number, y: number, z: number, part: Finish): ToyPart => ({
  geo: loft([
    [[0, 0, 0.95], [-0.14, 0, 0.45], [-0.14, 0, -0.7], [0, 0, -0.92], [0.14, 0, -0.7], [0.14, 0, 0.45]].map(([px, py, pz]): P3 => [px, py, pz]),
    [[0, 0.06, 0.95], [-0.14, 0.06, 0.45], [-0.14, 0.06, -0.7], [0, 0.06, -0.92], [0.14, 0.06, -0.7], [0.14, 0.06, 0.45]].map(([px, py, pz]): P3 => [px, py, pz]),
  ], { top: true }),
  ...part,
  at: [x, y, z],
});

/* ---- Cars (chapter-aware subtle flavor) ---- */

const CAR_WHEELS = [0.94, -0.94] as const;

const cars = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const under = (paint: Finish): ToyPart[] => [...wheels(CAR_WHEELS, 0.3, 0.79), ...arches(CAR_WHEELS, 0.3, 0.66, 0.83, paint)];

  const hatchbackExtra: ToyPart[] =
    chapter === 'golden-farmstead'
      ? [{ geo: rod([[-0.38, 1.29, -0.45], [0.38, 1.29, -0.45]], 0.16, 8, true), color: 0xecc048 }]
      : chapter === 'coral-boardwalk'
        ? [surfboard(0, 1.25, -0.34, { color: 0x22c7c7 })]
        : chapter === 'candy-carnival'
          ? [
              { geo: chunk(0.56, 0.12, 0.44, 0.03), color: 0xf7a1bc, at: [0, 1.24, -0.4] },
              { geo: rod([[0, 1.32, -0.42], [0, 1.38, -0.42]], 0.15, 7, true), color: MAT.CREAM },
            ]
          : chapter === 'starlight-metro'
            ? [
                ...flanks(2.55, 0.07, 0.738, 0.56, 0, { color: CYAN_GLOW }),
                { geo: plank(0.1, 0.16, 0.6), color: CYAN_GLOW, at: [0, 1.24, -0.58] },
              ]
            : [
                { geo: chunk(0.62, 0.17, 0.42, 0.03), color: MAT.WOOD, at: [0, 1.25, -0.42] },
                { geo: plank(0.1, 0.18, 0.44), ...CREAM, at: [0.16, 1.25, -0.42] },
              ];

  const sedanExtra: ToyPart[] =
    chapter === 'starlight-metro'
      ? [
          ...flanks(2.6, 0.07, 0.738, 0.56, 0, { color: CYAN_GLOW }),
          { geo: plank(1.24, 0.08, 0.14), color: CYAN_GLOW, at: [0, 0.85, -1.36] },
        ]
      : chapter === 'coral-boardwalk'
        ? [surfboard(0.18, 1.21, -0.22, { color: 0xf26457 }), surfboard(-0.22, 1.21, -0.28, { color: 0xffd147 })]
        : [];

  return [
    // Hatchback with chapter roof detail
    finish([
      ...under(MAIN),
      ...body([[1.5, 0.2], [1.53, 0.52], [1.42, 0.68], [0.6, 0.8], [-1.4, 0.82], [-1.5, 0.6], [-1.48, 0.2]], 0.73, 0.09, MAIN),
      ...cabin({ z0: -1.38, z1: 0.62, y0: 0.76, y1: 1.16, hw: 0.64, front: 0.42, back: 0.2 }, MAIN, TRIM),
      ...faces(1.2, 0.36, 0.4, 1.53, -1.52), ...bumpers(1.36, 0.2, 1.52, -1.52), ...lamps(0.52, 0.62, 1.46, 0.12),
      ...hatchbackExtra,
    ], 0.7),
    // Sedan with twin stripes (+ chapter accent)
    finish([
      ...under(MAIN),
      ...body([[1.54, 0.2], [1.56, 0.5], [1.44, 0.66], [0.55, 0.76], [-0.9, 0.78], [-1.48, 0.72], [-1.56, 0.5], [-1.52, 0.2]], 0.73, 0.09, MAIN),
      ...cabin({ z0: -0.98, z1: 0.58, y0: 0.72, y1: 1.12, hw: 0.64, front: 0.4, back: 0.34 }, MAIN, TRIM),
      ...faces(1.2, 0.34, 0.38, 1.565, -1.565), ...bumpers(1.38, 0.18, 1.53, -1.53), ...lamps(0.52, 0.6, 1.49, 0.115),
      ...[-0.15, 0.15].flatMap((x) => [stripe(0.15, 0.82, x, 0.722, 0.99, TRIM, 0.112), stripe(0.15, 0.46, x, 0.765, -1.24, TRIM, -0.1)]),
      ...sedanExtra,
    ], 0.7),
    // Little round car
    finish([
      ...wheels([0.9, -0.9], 0.3, 0.77),
      { geo: loft([plan(0.6, 1.4, 0.5, 0.2, 2), plan(0.64, 1.5, 0.52, 0.45, 2), plan(0.56, 1.3, 0.5, 0.74, 2), plan(0.3, 0.9, 0.28, 0.86, 2)], { top: true, crease: 60 }), ...MAIN },
      ...((): ToyPart[] => {
        const dome = loft([plan(0.6, 0.86, 0.42, 0.7, 2, -0.12), plan(0.52, 0.66, 0.38, 1.1, 2, -0.14)], { crease: 50 });
        return [
          { geo: pick(dome, (x, _y, z) => z > 0.75 && Math.abs(x) < 0.5), color: MAT.WHITE, tile: 'windscreen' },
          { geo: pick(dome, (x, _y, z) => z < -0.75 && Math.abs(x) < 0.5), color: MAT.WHITE, tile: 'windscreen' },
          { geo: pick(dome, (x) => x > 0.85), color: MAT.WHITE, tile: 'sideWindows' },
          { geo: pick(dome, (x) => x < -0.85), color: MAT.WHITE, tile: 'sideWindows' },
          { geo: pick(dome, (x, _y, z) => !(Math.abs(x) > 0.85 || (Math.abs(z) > 0.75 && Math.abs(x) < 0.5))), ...MAIN },
          { geo: loft([plan(0.55, 0.69, 0.4, 1.08, 2, -0.14), plan(0.42, 0.52, 0.32, 1.3, 2, -0.15), plan(0.16, 0.22, 0.14, 1.38, 2, -0.15)], { top: true, crease: 70 }), ...TRIM },
        ];
      })(),
      ...arches([0.9, -0.9], 0.31, 0.46, 0.83, TRIM),
      ...faces(0.62, 0.24, 0.32, 1.49, -1.49), ...lamps(0.6, 0.56, 1.26, 0.13),
    ], 0.7),
    // Open-top convertible
    finish([
      ...under(MAIN),
      ...body([[1.54, 0.2], [1.56, 0.5], [1.42, 0.68], [0.5, 0.78], [-1.36, 0.8], [-1.54, 0.62], [-1.52, 0.2]], 0.73, 0.09, MAIN),
      stripe(1.16, 1.36, 0, 0.8, -0.32, { color: 0x4a3a34 }),
      ...[-0.3, 0.3].map((x): ToyPart => ({ geo: chunk(0.46, 0.17, 0.4, 0.04), at: [x, 0.78, -0.12], ...TRIM })),
      { geo: chunk(1.1, 0.34, 0.18, 0.06), at: [0, 0.78, -0.42], ...TRIM },
      { geo: chunk(1.1, 0.24, 0.26, 0.05), ...CREAM, at: [0, 0.78, -0.94] },
      { geo: chunk(1.2, 0.34, 0.06, 0.02), color: MAT.WHITE, tile: 'windscreen', at: [0, 0.76, 0.44], rot: [-0.5, 0, 0] },
      { geo: flat(circlePts(0.14, 7), 0.02), color: MAT.RUBBER, at: [-0.3, 0.97, 0.2], rot: [-0.95, 0, 0] },
      ...(chapter === 'coral-boardwalk'
        ? [{ geo: rod([[-0.55, 0.82, -0.58], [-0.45, 1.18, -0.58], [0.45, 1.18, -0.58], [0.55, 0.82, -0.58]], 0.045, 5), color: MAT.CREAM }]
        : []),
      ...faces(1.2, 0.34, 0.38, 1.565, -1.55), ...bumpers(1.38, 0.18, 1.53, -1.53), ...lamps(0.52, 0.62, 1.47, 0.115),
    ], 0.7),
  ];
};

const taxis = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const starTrim = chapter === 'starlight-metro'
    ? [...flanks(2.6, 0.07, 0.738, 0.42, 0, { color: CYAN_GLOW }), beacon(0, 1.38, -0.55, CYAN_GLOW)]
    : [];
  const build = (long: boolean): THREE.BufferGeometry => finish([
    ...wheels([0.98, -0.98], 0.3, 0.79), ...arches([0.98, -0.98], 0.3, 0.66, 0.83, CAB_YELLOW),
    ...body([[1.56, 0.2], [1.59, 0.52], [1.46, 0.7], [0.7, 0.82], long ? [-1.44, 0.84] : [-1.0, 0.84], [-1.56, 0.68], [-1.55, 0.2]], 0.73, 0.09, CAB_YELLOW, 'plain'),
    ...flanks(1.3, 0.19, 0.735, 0.6, 0, { color: MAT.WHITE, tile: 'checker' }),
    ...cabin({ z0: long ? -1.42 : -1.0, z1: 0.7, y0: 0.78, y1: 1.2, hw: 0.65, front: 0.4, back: long ? 0.12 : 0.3 }, CAB_YELLOW, long ? CREAM : CAB_YELLOW),
    ...faces(1.2, 0.36, 0.4, 1.6, -1.575), ...bumpers(1.38, 0.18, 1.56, -1.54), ...lamps(0.52, 0.64, 1.51, 0.115),
    { geo: chunk(0.56, 0.2, 0.24, 0.03), color: MAT.WHITE, tile: 'checker', at: [0, 1.29, long ? -0.3 : -0.1] },
    ...(long
      ? [{ geo: chunk(0.7, 0.13, 0.42, 0.03), ...TRIM, at: [0, 1.29, -0.86] } as ToyPart]
      : [stripe(0.34, 0.76, 0, 0.779, 1.08, { color: MAT.WHITE, tile: 'checker' }, 0.155)]),
    ...starTrim,
  ], 0.7);
  return [build(false), build(true)];
};

/* ---- Two-wheelers ---- */

const scooters = (): THREE.BufferGeometry[] => {
  const tyre = (z: number, r: number): ToyPart[] => {
    const t = rod([[-0.06, r, z], [0.06, r, z]], r, 9, true);
    return [{ geo: pick(t, (x) => Math.abs(x) > 0.5), color: MAT.WHITE, tile: 'wheelHub' }, { geo: pick(t, (x) => Math.abs(x) < 0.5), color: MAT.RUBBER }];
  };
  const bars = (y: number, z: number): ToyPart[] => [
    { geo: rod([[-0.27, y, z - 0.05], [0, y + 0.02, z], [0.27, y, z - 0.05]], 0.03, 4, true), color: MAT.RUBBER },
  ];
  return [
    finish([
      ...tyre(0.48, 0.2), ...tyre(-0.42, 0.2),
      { geo: hull([[-0.1, 0.24], [-0.12, 0.62], [-0.3, 0.7], [-0.62, 0.62], [-0.68, 0.36], [-0.5, 0.24]], 0.2, 0.07), ...MAIN },
      { geo: chunk(0.3, 0.09, 0.56, 0.03), ...MAIN, at: [0, 0.2, 0.08] },
      { geo: rod([[0, 0.28, 0.34], [0, 0.92, 0.22]], [0.21, 0.13], 4, true), ...MAIN, scale: [1.1, 1, 0.62], at: [0, 0, 0.12] },
      { geo: spun([[0.16, 0], [0.12, 0.12], [0, 0.17]], 6, 80), ...TRIM, at: [0, 0.33, 0.48], scale: [0.75, 1, 1.3] },
      { geo: chunk(0.28, 0.1, 0.46, 0.04), color: MAT.WOOD_DARK, at: [0, 0.68, -0.3] },
      ...bars(0.98, 0.26),
      { geo: spun([[0.08, 0], [0, 0.07]], 6), color: MAT.LAMP, at: [0, 0.9, 0.35], rot: [Math.PI / 2 - 0.3, 0, 0] },
      { geo: chunk(0.32, 0.26, 0.26, 0.04), ...TRIM, at: [0, 0.74, -0.55] },
    ], 0.5),
    finish([
      ...tyre(0.52, 0.14), ...tyre(-0.52, 0.14),
      { geo: chunk(0.26, 0.07, 1.0, 0.02), ...MAIN, at: [0, 0.15, -0.06] },
      stripe(0.14, 0.6, 0, 0.226, -0.12, { color: MAT.CREAM }),
      { geo: rod([[0, 0.16, 0.5], [0, 1.1, 0.36]], 0.04, 5), color: MAT.STEEL },
      ...bars(1.1, 0.36),
      { geo: rod([[0, 0.68, 0.53], [0, 0.92, 0.55]], [0.15, 0.21], 4), color: MAT.WOOD, tile: 'wood' },
      { geo: plank(0.25, 0.04, 0.24), ...CREAM, at: [0, 0.84, 0.545] },
      { geo: spun([[0.1, 0], [0.09, 0.08], [0, 0.13]], 6, 80), ...TRIM, at: [0.03, 0.88, 0.55] },
      { geo: spun([[0.15, 0], [0, 0.09]], 6, 80), ...TRIM, at: [0, 0.27, -0.54], scale: [0.7, 1, 1] },
    ], 0.5),
  ];
};

/* ---- Vans ---- */

const VAN_WHEELS = [1.16, -1.16] as const;
const vanUnder = (paint: Finish, x = 0.82): ToyPart[] => [...wheels(VAN_WHEELS, 0.34, x + 0.06), ...arches(VAN_WHEELS, 0.34, x - 0.1, x + 0.1, paint, 3)];

const vans = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const lower = (paint: Finish, flank: AtlasTileId = 'carSide'): ToyPart[] =>
    body([[1.78, 0.24], [1.84, 0.62], [1.76, 1.0], [-1.78, 1.02], [-1.84, 0.6], [-1.78, 0.24]], 0.82, 0.1, paint, flank);
  const starVanStrip = chapter === 'starlight-metro' ? flanks(3.0, 0.09, 0.828, 0.56, 0, { color: CYAN_GLOW }) : [];
  return [
    // Camper with surfboard (extra board for Coral Boardwalk)
    finish([
      ...vanUnder(MAIN), ...lower(MAIN),
      ...cabin({ z0: -1.76, z1: 1.74, y0: 0.96, y1: 1.5, hw: 0.79, front: 0.36, back: 0.16, roof: 0.13, corner: 0.16 }, CREAM, CREAM, 'busWindows'),
      ...faces(1.3, 0.4, 0.5, 1.845, -1.845), ...bumpers(1.56, 0.24, 1.8, -1.8), ...lamps(0.56, 0.84, 1.79, 0.13),
      { geo: chunk(0.86, 0.13, 1.3, 0.05), ...MAIN, at: [-0.16, 1.6, -0.36] },
      surfboard(0.48, 1.64, -0.3, TRIM),
      ...(chapter === 'coral-boardwalk' ? [surfboard(-0.48, 1.68, -0.3, { color: 0xffd147 })] : []),
      ...starVanStrip,
    ], 0.8),
    // Delivery van
    finish([
      ...vanUnder(MAIN), ...lower(MAIN, 'plain'),
      ...cabin({ z0: 0.4, z1: 1.74, y0: 0.96, y1: 1.5, hw: 0.78, front: 0.5, back: 0, roof: 0.1, rear: false }, MAIN, MAIN),
      { geo: loft([plan(0.84, 1.13, 0.12, 0.8, 1, -0.68), plan(0.84, 1.13, 0.12, 1.76, 1, -0.68)], {}), ...MAIN },
      { geo: loft([plan(0.87, 1.16, 0.12, 1.72, 1, -0.68), plan(0.87, 1.16, 0.12, 1.84, 1, -0.68), plan(0.76, 1.04, 0.1, 1.92, 1, -0.68)], { top: true }), ...TRIM },
      ...flanks(0.86, 0.86, 0.845, 1.28, -0.68, { color: MAT.WHITE, tile: 'picStar' }),
      { geo: plate(1.3, 1.1), at: [0, 1.2, -1.848], rot: [0, Math.PI, 0], ...CREAM, tile: 'shutter' },
      ...faces(1.3, 0.4, 0.5, 1.845, -1.85), ...bumpers(1.56, 0.24, 1.8, -1.8), ...lamps(0.56, 0.84, 1.79, 0.13),
      { geo: plank(0.5, 0.09, 0.5), ...CREAM, at: [0, 1.91, -0.7] },
      ...starVanStrip,
    ], 0.8),
    // Pet doctor van
    finish([
      ...vanUnder({ color: MAT.WHITE }), ...lower({ color: MAT.WHITE }, 'plain'),
      ...flanks(3.2, 0.2, 0.825, 0.78, 0, MAIN),
      ...cabin({ z0: -1.76, z1: 1.74, y0: 0.96, y1: 1.56, hw: 0.79, front: 0.42, back: 0.06, roof: 0.13, corner: 0.16 }, { color: MAT.WHITE }, { color: MAT.WHITE }),
      { geo: flat([[0, -0.36], [0.36, 0.0], [0.38, 0.2], [0.22, 0.33], [0, 0.2], [-0.22, 0.33], [-0.38, 0.2], [-0.36, 0.0]], 0.05), color: MAT.LAMP_RED, at: [0, 1.7, -0.62], rot: [-Math.PI / 2, 0, 0], scale: [1.3, 1.3, 1] },
      { geo: chunk(0.8, 0.09, 0.22, 0.03), color: MAT.DARK_STEEL, at: [0, 1.68, 0.72] },
      beacon(-0.24, 1.76, 0.72, SIGNAL_BLUE), beacon(0.24, 1.76, 0.72, SIGNAL_BLUE),
      ...faces(1.3, 0.4, 0.5, 1.845, -1.845), ...bumpers(1.56, 0.24, 1.8, -1.8), ...lamps(0.56, 0.84, 1.79, 0.13),
    ], 0.8),
  ];
};

const iceCreamVans = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const awning = (paint: Finish): ToyPart[] => SIDES.flatMap((s) => [0, 1, 2, 3, 4].map((i): ToyPart => {
    const z0 = -1.46 + i * 0.32, z1 = z0 + 0.32, a: P3 = [s * 0.8, 1.62, z0], b: P3 = [s * 0.8, 1.62, z1], c: P3 = [s * 1.0, 1.42, z1], d: P3 = [s * 1.0, 1.42, z0];
    return { geo: solid(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]), ...(i % 2 ? CREAM : paint) };
  }));
  const base = (paint: Finish): ToyPart[] => [
    ...wheels(VAN_WHEELS, 0.34, 0.88, 0.2, 8), ...arches(VAN_WHEELS, 0.34, 0.72, 0.92, paint, 3),
    ...body([[1.8, 0.24], [1.86, 0.62], [1.78, 1.0], [-1.8, 1.02], [-1.86, 0.6], [-1.8, 0.24]], 0.82, 0.1, paint, 'plain'),
    ...cabin({ z0: 0.5, z1: 1.76, y0: 0.96, y1: 1.5, hw: 0.78, front: 0.48, back: 0, roof: 0.1, rear: false }, CREAM, CREAM),
    { geo: loft([plan(0.82, 1.17, 0, 0.95, 1, -0.66), plan(0.82, 1.17, 0, 1.68, 1, -0.66)]), ...CREAM },
    { geo: loft([plan(0.86, 1.2, 0, 1.64, 1, -0.66), plan(0.86, 1.2, 0, 1.73, 1, -0.66), plan(0.74, 1.08, 0, 1.82, 1, -0.66)], { top: true }), ...paint },
    ...flanks(1.5, 0.66, 0.825, 1.3, -0.66, { color: MAT.WHITE, tile: 'iceMenu' }),
    { geo: plate(1.24, 0.6), color: MAT.WHITE, tile: 'iceMenu', at: [0, 1.3, -1.835], rot: [0, Math.PI, 0] },
    ...awning(paint),
    ...faces(1.3, 0.4, 0.5, 1.865, -1.87), ...bumpers(1.56, 0.24, 1.82, -1.82), ...lamps(0.56, 0.84, 1.81, 0.13),
  ];
  const onRoof = (part: ToyPart): ToyPart => ({ ...part, at: [0, 0, -0.66] });
  const list: THREE.BufferGeometry[] = [
    finish([
      ...base(MAIN),
      onRoof({ geo: spun([[0.12, 1.8], [0.32, 2.14]], 6), color: 0xdf9f52 }),
      onRoof({ geo: spun([[0.4, 2.1], [0.4, 2.24], [0.25, 2.44]], 6, 80), color: 0xf6a3bd }),
      onRoof({ geo: spun([[0.29, 2.38], [0, 2.66]], 6, 80), ...CREAM }),
      onRoof({ geo: spun([[0.1, 2.58], [0, 2.74]], 6, 90), color: MAT.LAMP_RED }),
    ], 0.8),
    finish([
      ...base(MAIN),
      { geo: chunk(0.52, 0.42, 0.24, 0.05), color: MAT.LAMP_RED, at: [0, 2.24, -0.72], rot: [-0.35, 0, 0] },
      { geo: plank(0.52, 0.28, 0.24), ...CREAM, at: [0, 1.98, -0.625], rot: [-0.35, 0, 0] },
      { geo: plank(0.52, 0.22, 0.24), color: SIGNAL_BLUE, at: [0, 1.775, -0.55], rot: [-0.35, 0, 0] },
    ], 0.8),
  ];
  if (chapter === 'candy-carnival') {
    // Giant candy-carnival swirl lollipop roof parade float!
    list.push(
      finish([
        ...base({ color: 0xf25c84 }),
        { geo: rod([[0, 1.8, -0.66], [0, 2.18, -0.66]], 0.06, 5), color: MAT.CREAM },
        { geo: rod([[0, 2.3, -0.74], [0, 2.3, -0.58]], 0.36, 10, true), color: 0xf25c84 },
        { geo: rod([[0, 2.3, -0.75], [0, 2.3, -0.57]], 0.22, 9, true), color: MAT.CREAM },
        { geo: rod([[0, 2.3, -0.76], [0, 2.3, -0.56]], 0.1, 7, true), color: 0xffd14d },
      ], 0.8),
    );
  }
  return list;
};

/* ---- Trucks, Farm Tractor & Buses ---- */

const farmTractor = (): THREE.BufferGeometry => finish([
  // Giant rear wheels & compact front wheels (strictly within truck halfX 1.1, halfZ 2.6, height 2.6).
  ...wheels([-0.92], 0.68, 1.02, 0.36, 12, MAT.GOLD),
  ...wheels([1.35], 0.38, 0.82, 0.22, 10, MAT.GOLD),
  // Chassis & axle bars.
  { geo: plank(0.76, 0.34, 2.75), color: MAT.DARK_STEEL, at: [0, 0.44, 0.22] },
  // Iconic red engine hood & grille!
  { geo: chunk(0.92, 0.72, 1.65, 0.1, 0.08), color: 0xc93a2b, at: [0, 0.76, 0.92] },
  { geo: plate(0.74, 0.56), color: MAT.GOLD, tile: 'shutter', at: [0, 1.1, 1.755] },
  ...lamps(0.32, 1.24, 1.72, 0.1),
  // Exhaust smoke stack rising proudly on right side.
  { geo: rod([[0.36, 1.4, 1.1], [0.36, 2.22, 1.1]], [0.065, 0.075], 6), color: MAT.DARK_STEEL },
  // Rear fenders over the big tyres.
  ...SIDES.map((s): ToyPart => ({ geo: chunk(0.42, 0.16, 1.15, 0.05), color: 0xc93a2b, at: [s * 0.82, 1.38, -0.92] })),
  // Open-frame cab roof & steering wheel.
  { geo: chunk(1.0, 0.36, 1.02, 0.06), color: 0x9c2c22, at: [0, 0.86, -0.82] },
  ...([[-0.44, -0.32], [0.44, -0.32], [-0.44, -1.28], [0.44, -1.28]] as const).map(([px, pz]): ToyPart =>
    ({ geo: rod([[px, 1.2, pz], [px, 2.26, pz]], 0.045, 4), color: MAT.CREAM })),
  { geo: chunk(1.08, 0.12, 1.18, 0.05), color: MAT.CREAM, at: [0, 2.24, -0.8] },
  beacon(0, 2.38, -0.8, 0xffa833),
  { geo: flat(circlePts(0.18, 7), 0.02), color: MAT.RUBBER, at: [0, 1.4, -0.18], rot: [-0.85, 0, 0] },
], 0.85);

const trucks = (chapter: CosmoGulpChapterId): THREE.BufferGeometry[] => {
  const zs = [1.72, -0.9, -1.78] as const;
  const under = (paint: Finish, x = 0.94): ToyPart[] => [
    ...wheels(zs, 0.4, x + 0.08, 0.24, 8), ...arches([1.72], 0.4, x - 0.1, x + 0.12, paint, 3),
    { geo: plank(1.3, 0.26, 4.7), color: MAT.DARK_STEEL, at: [0, 0.4, -0.1] },
  ];
  const cab = (paint: Finish, roof: Finish, rear = false): ToyPart[] => [
    ...body([[2.44, 0.34], [2.5, 0.8], [2.4, 1.16], [1.0, 1.18], [1.0, 0.34]], 0.94, 0.1, paint),
    ...cabin({ z0: 1.0, z1: 2.38, y0: 1.12, y1: 1.76, hw: 0.9, front: 0.26, back: 0.02, roof: 0.14, corner: 0.14, rear }, paint, roof),
    { geo: plate(1.5, 0.5), color: MAT.WHITE, tile: 'carFace', at: [0, 0.72, 2.505] },
    { geo: plank(1.86, 0.16, 0.16), color: MAT.STEEL, at: [0, 0.34, 2.46] },
    ...lamps(0.68, 1.02, 2.44, 0.13),
  ];
  const tail = (w: number, y: number, z: number): ToyPart => ({ geo: plate(w, 0.34), color: MAT.WHITE, tile: 'carTail', at: [0, y, z], rot: [0, Math.PI, 0] });
  const list: THREE.BufferGeometry[] = [
    finish([
      ...under(MAIN), ...cab(MAIN, MAIN),
      { geo: loft([plan(1.0, 1.67, 0.1, 0.62, 1, -0.82), plan(1.0, 1.67, 0.1, 2.3, 1, -0.82)], {}), ...CREAM },
      { geo: loft([plan(1.04, 1.7, 0.1, 2.26, 1, -0.82), plan(1.04, 1.7, 0.1, 2.4, 1, -0.82), plan(0.92, 1.58, 0.1, 2.5, 1, -0.82)], { top: true }), ...TRIM },
      ...flanks(1.2, 1.2, 1.005, 1.46, -0.82, { color: MAT.WHITE, tile: 'picApple' }),
      ...flanks(3.1, 0.18, 1.006, 0.74, -0.82, TRIM),
      { geo: plate(1.7, 1.4), at: [0, 1.46, -2.495], rot: [0, Math.PI, 0], ...MAIN, tile: 'shutter' },
      tail(1.5, 0.52, -2.5), stripe(1.0, 2.2, 0, 2.505, -0.82, CREAM),
    ], 0.9),
    finish([
      ...under(MAIN), ...cab(MAIN, CREAM, true),
      { geo: loft([plan(0.93, 1.54, 0, 0.64, 1, -0.86), plan(1.02, 1.64, 0, 1.6, 1, -0.86), plan(0.92, 1.54, 0, 1.6, 1, -0.86), plan(0.88, 1.5, 0, 1.3, 1, -0.86)], { crease: 20 }), ...TRIM },
      { geo: loft([plan(0.9, 1.52, 0.2, 1.36, 1, -0.86), plan(0.42, 0.7, 0.3, 1.92, 1, -0.92)], { top: true, crease: 60 }), color: 0xeccb84 },
      ...[-1.9, 0.2].flatMap((z) => SIDES.map((s): ToyPart => ({ geo: rod([[s * 0.96, 0.68, z], [s * 1.04, 1.58, z]], 0.06, 4), ...CREAM }))),
      { geo: plank(1.96, 0.36, 0.1), ...TRIM, at: [0, 1.58, 0.72] },
      { geo: plank(1.96, 0.11, 0.66), ...TRIM, at: [0, 1.92, 0.98] },
      tail(1.3, 0.52, -2.46),
    ], 0.9),
    finish([
      ...under(FIRE_RED), ...cab(FIRE_RED, { color: MAT.WHITE }),
      { geo: loft([plan(0.98, 1.68, 0, 0.6, 1, -0.82), plan(0.98, 1.68, 0, 1.74, 1, -0.82), plan(0.88, 1.58, 0, 1.82, 1, -0.82)], { top: true }), ...FIRE_RED },
      ...flanks(2.9, 0.62, 0.985, 1.3, -0.82, { color: MAT.STEEL, tile: 'shutter' }),
      ...flanks(3.1, 0.14, 0.987, 0.86, -0.82, { color: MAT.GOLD }),
      ...SIDES.map((s): ToyPart => ({ geo: plank(0.09, 0.12, 3.5), color: MAT.WHITE, at: [s * 0.3, 2.02, -0.5], rot: [-0.05, 0, 0] })),
      ...[-1.9, -1.4, -0.9, -0.4, 0.1, 0.6].map((z) => stripe(0.56, 0.13, 0, 2.1 + (z + 0.5) * 0.05, z, { color: 0xdfe6ea })),
      { geo: plank(0.72, 0.2, 0.5), color: MAT.DARK_STEEL, at: [0, 1.82, -1.5] },
      beacon(-0.4, 1.9, 1.7, SIGNAL_BLUE), beacon(0.4, 1.9, 1.7, SIGNAL_BLUE),
      { geo: plate(1.4, 0.68), color: MAT.STEEL, tile: 'shutter', at: [0, 1.34, -2.505], rot: [0, Math.PI, 0] },
      tail(1.5, 0.52, -2.505),
    ], 0.9),
  ];
  if (chapter === 'golden-farmstead') {
    list.push(farmTractor());
  }
  return list;
};

const buses = (): THREE.BufferGeometry[] => {
  const zs = [2.0, -1.9] as const;
  const under = (paint: Finish): ToyPart[] => [...wheels(zs, 0.42, 1.08, 0.24, 8), ...arches(zs, 0.42, 0.9, 1.12, paint, 3)];
  const lower = (paint: Finish, nose = 3.1): ToyPart[] => body([[nose, 0.3], [nose + 0.05, 0.8], [nose - 0.02, 1.2], [-3.06, 1.2], [-3.12, 0.8], [-3.08, 0.3]], 1.0, 0.12, paint, 'plain');
  const ends = (front: number): ToyPart[] => [...faces(1.6, 0.5, 0.64, front + 0.055, -3.125), ...bumpers(1.92, 0.28, front, -3.06)];
  return [
    finish([
      ...under(MAIN), ...lower(MAIN), ...ends(3.1), ...lamps(0.72, 1.0, 3.1, 0.13),
      ...flanks(5.9, 0.16, 1.005, 1.08, 0, TRIM),
      ...cabin({ z0: -3.04, z1: 3.06, y0: 1.14, y1: 2.06, hw: 0.98, front: 0.2, back: 0.08, side: 0.05, roof: 0.18, corner: 0.18 }, MAIN, CREAM, 'busWindows'),
      { geo: chunk(1.1, 0.2, 1.3, 0.06), ...TRIM, at: [0, 2.22, -1.7] },
      { geo: chunk(0.8, 0.1, 0.8, 0.03), color: MAT.STEEL, at: [0, 2.22, 1.0] },
      { geo: chunk(1.2, 0.26, 0.14, 0.03), color: MAT.RUBBER, at: [0, 2.12, 2.82] },
      { geo: plate(0.9, 0.17), color: MAT.LAMP, at: [0, 2.24, 2.895] },
    ], 0.9),
    finish([
      ...under(CAB_YELLOW), ...lower(CAB_YELLOW), ...ends(3.1), ...lamps(0.72, 1.06, 3.08, 0.14),
      ...flanks(5.9, 0.12, 1.005, 1.04, 0, { color: MAT.RUBBER }), ...flanks(5.9, 0.12, 1.005, 0.66, 0, { color: MAT.RUBBER }),
      ...cabin({ z0: -3.04, z1: 2.1, y0: 1.14, y1: 2.06, hw: 0.98, front: 0.22, back: 0.08, side: 0.05, roof: 0.2, corner: 0.18 }, CAB_YELLOW, CAB_YELLOW, 'busWindows'),
      stripe(0.9, 0.62, 0, 1.206, 2.6, { color: MAT.CREAM, tile: 'shutter' }),
      ...[-2.1, -0.4].map((z): ToyPart => ({ geo: plank(1.0, 0.08, 0.8), ...CREAM, at: [0, 2.24, z] })),
      beacon(-0.62, 2.18, 1.7, MAT.LAMP_RED), beacon(0.62, 2.18, 1.7, MAT.LAMP_RED),
      { geo: flat(circlePts(0.24, 8), 0.04), color: MAT.LAMP_RED, at: [1.03, 1.32, 1.3], rot: [0, Math.PI / 2, 0] },
    ], 0.9),
    finish([
      ...under(MAIN), ...lower(MAIN), ...ends(3.1), ...lamps(0.72, 1.0, 3.1, 0.13),
      ...cabin({ z0: -3.04, z1: 3.06, y0: 1.14, y1: 1.76, hw: 0.98, front: 0.14, back: 0.06, side: 0.02, roof: 0, corner: 0.18 }, MAIN, { color: 0xb98a5a }, 'busWindows'),
      { geo: loft([plan(1.0, 2.99, 0, 1.72), plan(1.0, 2.99, 0, 2.12), plan(0.9, 2.89, 0, 2.12), plan(0.9, 2.89, 0, 1.76)], { crease: 30 }), ...TRIM },
      ...[-2.0, -0.7, 0.6].map((z): ToyPart => ({ geo: plank(1.4, 0.32, 0.28), ...MAIN, at: [0, 1.76, z] })),
      ...([[-0.4, -1.72, 0xe4513f], [0.42, -0.42, MAT.GOLD], [-0.4, 0.88, SIGNAL_BLUE]] as const).flatMap(([x, z, hat]): ToyPart[] => [
        { geo: spun([[0.2, 1.8], [0.1, 2.24]], 4), color: hat, at: [x, 0, z] },
        { geo: spun([[0.13, 2.2], [0.15, 2.36], [0, 2.52]], 5, 90), color: [MAT.SKIN, 0x9c6240, 0xdba06c][Math.round(Math.abs(z)) % 3], at: [x, 0, z] },
      ]),
    ], 0.9),
  ];
};

/* ---- Golden Loot Convoy: Armored Treasure Truck (ALWAYS PAINT.FIXED!) ---- */

const goldenTrucks = (): THREE.BufferGeometry[] => {
  const zs = [1.32, -0.95] as const;
  return [
    finish([
      // Chunky tyres with gleaming gold hubs & armored fender lips.
      ...wheels(zs, 0.38, 1.0, 0.26, 10, GOLD_BRIGHT),
      ...arches(zs, 0.38, 0.72, 1.02, { color: GOLD_DEEP }, 4),
      // Reinforced chassis rail.
      { geo: plank(1.48, 0.24, 4.0), color: MAT.DARK_STEEL, at: [0, 0.34, 0] },
      // Sleek gleaming gold armored cab nose & cabin (z: +0.35..+2.12, within +-2.2).
      ...body([[2.08, 0.34], [2.14, 0.76], [2.04, 1.1], [0.35, 1.12], [0.35, 0.34]], 0.9, 0.1, { color: GOLD_BODY }, 'plain'),
      ...cabin(
        { z0: 0.38, z1: 1.98, y0: 1.06, y1: 1.68, hw: 0.85, front: 0.3, back: 0.04, roof: 0.14, corner: 0.14, rear: false },
        { color: GOLD_DEEP },
        { color: GOLD_BRIGHT },
        'sideWindows',
        0x4b7485,
      ),
      // Cream armored vault trim stripe along flanks.
      ...flanks(3.85, 0.14, 0.94, 0.86, -0.02, CREAM),
      // Heavy front bumper + headlamps.
      { geo: plank(1.88, 0.18, 0.18), color: MAT.CREAM, at: [0, 0.34, 2.1] },
      { geo: plate(1.42, 0.42), color: MAT.WHITE, tile: 'carFace', at: [0, 0.68, 2.145] },
      ...lamps(0.64, 0.94, 2.09, 0.13, MAT.LAMP),
      // Glowing roof beacon lightbar!
      { geo: chunk(0.86, 0.12, 0.26, 0.04), color: MAT.DARK_STEEL, at: [0, 1.82, 1.05] },
      beacon(-0.26, 1.92, 1.05, CYAN_GLOW),
      beacon(0.26, 1.92, 1.05, 0xfff5b0),
      // Open armored treasure vault tray in the back (z: -2.12..+0.35).
      { geo: chunk(1.86, 0.24, 2.4, 0.05), color: GOLD_DEEP, at: [0, 0.56, -0.9] },
      { geo: plank(0.16, 0.62, 2.38), color: GOLD_BODY, at: [-0.85, 0.78, -0.9] },
      { geo: plank(0.16, 0.62, 2.38), color: GOLD_BODY, at: [0.85, 0.78, -0.9] },
      { geo: plank(1.86, 0.62, 0.18), color: GOLD_BODY, at: [0, 0.78, -2.02] },
      { geo: plank(1.86, 0.62, 0.16), color: GOLD_DEEP, at: [0, 0.78, 0.25] },
      { geo: plate(1.44, 0.34), color: MAT.WHITE, tile: 'carTail', at: [0, 0.68, -2.12], rot: [0, Math.PI, 0] },
      // Stack of chunky gleaming gold bullion bars inside the vault tray!
      ...[-0.4, 0, 0.4].flatMap((bx) =>
        [-1.42, -0.82, -0.26].map((bz, bi): ToyPart => ({
          geo: chunk(0.32, 0.24, 0.5, 0.04, 0, 0.04),
          color: (bi + (bx > 0 ? 1 : 0)) % 2 ? GOLD_BRIGHT : GOLD_BODY,
          at: [bx, 0.96 + (bx === 0 && bz === -0.82 ? 0.24 : 0), bz],
        })),
      ),
      // Stacked top bullion pyramid + big gold coin disc!
      { geo: chunk(0.34, 0.26, 0.54, 0.04, 0, 0.04), color: GOLD_BRIGHT, at: [-0.2, 1.24, -0.92], rot: [0, 0.12, 0] },
      { geo: chunk(0.34, 0.26, 0.54, 0.04, 0, 0.04), color: GOLD_BODY, at: [0.2, 1.24, -0.9], rot: [0, -0.1, 0] },
      { geo: rod([[0, 0, -0.09], [0, 0, 0.09]], 0.32, 10, true), color: GOLD_BRIGHT, at: [0, 1.72, -0.92], rot: [0.22, 0.25, 0] },
      { geo: rod([[0, 0, -0.11], [0, 0, 0.11]], 0.18, 8, true), color: MAT.CREAM, at: [0, 1.72, -0.92], rot: [0.22, 0.25, 0] },
    ], 0.85, 0.22),
  ];
};

/* ---- Golden Loot Convoy: Hovering Mini UFO (ALWAYS PAINT.FIXED!) ---- */

const goldenUfos = (): THREE.BufferGeometry[] => [
  finish([
    // Subtle hovering golden thruster glow disc beneath saucer (y = 0.44..0.56).
    { geo: spun([[0.0, 0.44], [0.42, 0.48], [0.54, 0.62]], 10, 40), color: 0xffd966 },
    { geo: spun([[0.0, 0.46], [0.26, 0.5], [0.32, 0.58]], 8, 40), color: CYAN_GLOW },
    // Sleek metallic gold flying saucer disc (max radius 1.14 <= 1.2).
    {
      geo: spun(
        [
          [0.0, 0.54],
          [0.64, 0.58],
          [1.06, 0.72],
          [1.14, 0.84],
          [1.06, 0.96],
          [0.72, 1.12],
          [0.54, 1.18],
        ],
        16,
        55,
      ),
      color: GOLD_BODY,
    },
    // Cream-gold crisp equatorial trim lip.
    { geo: spun([[1.16, 0.8], [1.16, 0.88]], 16, 30), color: GOLD_BRIGHT },
    // Darker burnished gold underside accent ring.
    { geo: spun([[0.76, 0.6], [0.92, 0.68]], 14, 30), color: GOLD_DEEP },
    // Ring of 8 glowing pearl & amber rim bulbs around the equator!
    ...Array.from({ length: 8 }, (_, i): ToyPart => {
      const a = (i * Math.PI * 2) / 8;
      return {
        geo: spun([[0.11, -0.07], [0.12, 0.02], [0, 0.11]], 6, 70),
        color: i % 2 ? CYAN_GLOW : 0xfff8d6,
        at: [Math.cos(a) * 1.07, 0.86, Math.sin(a) * 1.07],
      };
    }),
    // Cockpit collar + glowing turquoise rear bubble canopy so the tiny alien peeks clearly forward!
    { geo: spun([[0.64, 1.1], [0.64, 1.2], [0.54, 1.22]], 14, 40), color: CYAN_DEEP },
    {
      geo: spun(
        [
          [0.54, 1.16],
          [0.56, 1.32],
          [0.44, 1.54],
          [0.24, 1.68],
          [0.0, 1.72],
        ],
        12,
        65,
      ),
      color: CYAN_GLOW,
      at: [0, 0.02, -0.1],
      scale: [0.95, 1, 0.65],
    },
    // Little top beacon pip on the dome apex (max y ~1.78 <= 1.8).
    { geo: spun([[0.08, 1.7], [0, 1.78]], 6, 70), color: 0xe8ffff, at: [0, 0, -0.1] },
    // Tiny adorable alien pilot sitting proudly inside the forward viewport collar!
    { geo: spun([[0.22, 1.16], [0.24, 1.42], [0, 1.52]], 8, 70), color: 0x3ec47d, at: [0, 0, 0.24] },
    { geo: rod([[0, 1.48, 0.24], [0, 1.66, 0.26]], 0.028, 4), color: 0x3ec47d },
    { geo: spun([[0.06, 1.64], [0, 1.72]], 5, 70), color: GOLD_BRIGHT, at: [0, 0, 0.26] },
    ...SIDES.map((s): ToyPart => ({
      geo: flat(circlePts(0.055, 6), 0.025),
      color: MAT.RUBBER,
      at: [s * 0.09, 1.36, 0.45],
    })),
    // Soft glowing turquoise lower rim arc framing the cockpit.
    { geo: spun([[0.58, 1.2], [0.58, 1.26]], 14, 30), color: 0x8afaf3 },
  ], 0.65, 0.2),
];

export const VEHICLES: FamilyModels = {
  'scooter': scooters,
  'car': cars,
  'taxi': taxis,
  'van': vans,
  'ice-cream-van': iceCreamVans,
  'truck': trucks,
  'bus': buses,
  'golden-truck': goldenTrucks,
  'golden-ufo': goldenUfos,
};
