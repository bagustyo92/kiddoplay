import * as THREE from 'three';
import type { FamilyModels } from './family';
import { MAT, PAINT, assemble, cutout, type ToyPart } from './toyKit';

/* ------------------------------------------------------------------------------------------
 * Shape helpers for all small props (street, nature, toys, figures, vehicles, pickups).
 * They skip faces nobody can see, which is what pays for the round shapes.
 * Use them with `finish`, which keeps their softened normals.
 * ---------------------------------------------------------------------------------------- */

export type P3 = readonly [number, number, number];
export type Ring = readonly P3[];

/** Triangle soup to geometry. Edges sharper than `crease` degrees stay crisp, the rest are smoothed. */
export function solid(tris: readonly P3[], crease = 40): THREE.BufferGeometry {
  const pos: number[] = [], faces: THREE.Vector3[] = [], keys: string[] = [];
  const at = new Map<string, number[]>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < tris.length; i += 3) {
    a.set(...tris[i]); b.set(...tris[i + 1]); c.set(...tris[i + 2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.length() < 1e-7) continue;
    for (const v of [a, b, c]) {
      const key = `${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`;
      pos.push(v.x, v.y, v.z);
      keys.push(key);
      const list = at.get(key);
      if (list) list.push(faces.length); else at.set(key, [faces.length]);
    }
    faces.push(n);
  }
  const limit = Math.cos((crease * Math.PI) / 180), unit = faces.map((f) => f.clone().normalize());
  const nor: number[] = [];
  keys.forEach((key, i) => {
    const own = Math.floor(i / 3), sum = new THREE.Vector3();
    for (const f of at.get(key)!) if (unit[f].dot(unit[own]) >= limit - 1e-6) sum.add(faces[f]);
    sum.normalize();
    nor.push(sum.x, sum.y, sum.z);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return geo;
}

/** Skin over a stack of matching loops. `top` and `bottom` close the last and the first loop. */
export function loft(rings: readonly Ring[], o: { top?: boolean; bottom?: boolean; crease?: number } = {}): THREE.BufferGeometry {
  const t: P3[] = [], last = rings[rings.length - 1], first = rings[0], n = first.length;
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = rings[r], b = rings[r + 1];
    t.push(a[i], b[i], a[j], b[i], b[j], a[j]);
  }
  for (let i = 1; i + 1 < n; i++) {
    if (o.top) t.push(last[0], last[i + 1], last[i]);
    if (o.bottom) t.push(first[0], first[i], first[i + 1]);
  }
  return solid(t, o.crease);
}

/** Rectangle with cut (`steps` 1) or rounded (`steps` 2) corners, lying flat at height `y`. */
export function plan(hw: number, hd: number, r: number, y: number, steps = 1, cz = 0): Ring {
  const out: P3[] = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => {
    if (r <= 0) { out.push([sx * hw, y, cz + sz * hd]); return; }
    for (let s = 0; s <= steps; s++) {
      const a = ((q + s / steps) * Math.PI) / 2;
      out.push([sx * (hw - r) + Math.cos(a) * r, y, cz + sz * (hd - r) + Math.sin(a) * r]);
    }
  });
  return out;
}

/** Chunky block with a bevelled top and no underside. 18 triangles, or 38 with cut corners (`r`). */
export function chunk(w: number, h: number, d: number, bevel = 0.04, r = 0, taper = 0): THREE.BufferGeometry {
  const x = w / 2, z = d / 2;
  return loft([plan(x, z, r, 0), plan(x - taper, z - taper, r, h - bevel), plan(x - taper - bevel, z - taper - bevel, r * 0.8, h)], { top: true });
}

/** Square-edged board without an underside. 10 triangles. */
export const plank = (w: number, h: number, d: number): THREE.BufferGeometry =>
  loft([plan(w / 2, d / 2, 0, 0), plan(w / 2, d / 2, 0, h)], { top: true });

/** Lathe-turned part from (radius, height) pairs. A radius of 0 closes the end. */
export function spun(profile: ReadonlyArray<readonly [number, number]>, sides = 8, crease = 50, phase = 0): THREE.BufferGeometry {
  return loft(profile.map(([r, y]) => Array.from({ length: sides }, (_, i): P3 => {
    const a = phase + (i / sides) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  })), { crease });
}

/** Round bead centred on its own origin. `bands` 3 is enough for small ones. */
export function ball(r: number, sides = 8, bands = 4, from = 0): THREE.BufferGeometry {
  const profile: [number, number][] = [];
  for (let i = from; i <= bands; i++) {
    const a = (i / bands) * Math.PI;
    profile.push([i === 0 || i === bands ? 0 : Math.sin(a) * r, -Math.cos(a) * r]);
  }
  return spun(profile, sides, 80);
}

/** Bent rod through `points`. Four sides read as square bar, five or more as round. */
export function rod(points: readonly P3[], r: number | readonly number[], sides = 5, caps = false): THREE.BufferGeometry {
  const p = points.map((q) => new THREE.Vector3(...q)), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  const rings = p.map((q, i): Ring => {
    t.copy(p[Math.min(i + 1, p.length - 1)]).sub(p[Math.max(i - 1, 0)]).normalize();
    if (i === 0) u.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0);
    u.addScaledVector(t, -u.dot(t)).normalize();
    v.crossVectors(u, t);
    const rad = typeof r === 'number' ? r : r[i];
    return Array.from({ length: sides }, (_, k): P3 => {
      const a = ((k + 0.5) / sides) * Math.PI * 2, x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      return [q.x + u.x * x + v.x * y, q.y + u.y * x + v.y * y, q.z + u.z * x + v.z * y];
    });
  });
  return loft(rings, { top: caps, bottom: caps, crease: sides > 4 ? 75 : 40 });
}

/** Keeps the faces whose normal passes the test, so each side of a shape can have its own paint. */
export function pick(geo: THREE.BufferGeometry, keep: (nx: number, ny: number, nz: number) => boolean): THREE.BufferGeometry {
  const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), pos: number[] = [], nor: number[] = [];
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < P.count; i += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(P, i + k));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    if (!keep(n.x, n.y, n.z)) continue;
    for (let k = 0; k < 3; k++) {
      pos.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k));
      nor.push(N.getX(i + k), N.getY(i + k), N.getZ(i + k));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

/** Flat painted plate facing +Z, centred. 2 triangles. */
export const plate = (w: number, h: number): THREE.BufferGeometry =>
  solid([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]]);

/** Flat outline facing +Z, one-sided. Points run counter-clockwise around the origin. */
export const flat = (pts: ReadonlyArray<readonly [number, number]>, bulge = 0): THREE.BufferGeometry =>
  solid(pts.flatMap(([x, y], i): P3[] => {
    const [x2, y2] = pts[(i + 1) % pts.length];
    return [[0, 0, bulge], [x, y, 0], [x2, y2, 0]];
  }), 20);

export const circlePts = (r: number, sides: number): [number, number][] =>
  Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * Math.PI * 2) * r, Math.sin((i / sides) * Math.PI * 2) * r]);

/** Star or petal outline, first tip up. */
export const starPts = (r: number, inner: number, tips = 5): [number, number][] =>
  Array.from({ length: tips * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / tips, k = i % 2 ? inner : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });

/** Round-petalled flower outline, 3 points per petal. */
export const petalPts = (r: number, tips = 5): [number, number][] =>
  Array.from({ length: tips * 3 }, (_, i) => {
    const a = Math.PI / 2 + ((Math.floor(i / 3) + [-0.33, 0.33, 0.5][i % 3]) * Math.PI * 2) / tips, k = i % 3 === 2 ? r * 0.64 : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });

/** Assembles with the helpers' own normals. */
export const finish = (parts: readonly ToyPart[], shadeHeight = 0.6, groundShade = 0.34): THREE.BufferGeometry =>
  assemble(parts, { smooth: true, shadeHeight, groundShade });

/* ------------------------------------------------------------------------------------------
 * Street furniture
 * ---------------------------------------------------------------------------------------- */

const ORANGE = 0xf4742b;
const IRON = 0x3a4a55;

/** Turned iron foot shared by lamps, signs and traffic lights. */
const foot = (r: number, h: number, sides = 6): ToyPart => ({ geo: spun([[r, 0], [r, h * 0.35], [r * 0.45, h]], sides), color: IRON });

const pole = (r: number, from: number, to: number, color: number = IRON, x = 0, z = 0): ToyPart =>
  ({ geo: rod([[x, from, z], [x, to, z]], r, 6), color });

/** A small round bird, the little visitor on benches and signs. 26 triangles. */
export const bird = (x: number, y: number, z: number, color: number, yaw = 0.6): ToyPart[] => [
  { geo: spun([[0.05, 0], [0.1, 0.07], [0, 0.2]], 5, 80), color, at: [x, y, z] },
  { geo: spun([[0.035, 0], [0, 0.09]], 3), color: ORANGE, at: [x + Math.sin(yaw) * 0.07, y + 0.12, z + Math.cos(yaw) * 0.07], rot: [Math.PI / 2, 0, -yaw] },
  { geo: spun([[0.045, 0], [0, 0.13]], 3), color, at: [x - Math.sin(yaw) * 0.06, y + 0.06, z - Math.cos(yaw) * 0.06], rot: [-1.1, 0, yaw] },
];

const cones = (): THREE.BufferGeometry[] => {
  const base: ToyPart = { geo: chunk(0.68, 0.1, 0.68, 0.03, 0.14), color: MAT.WHITE, paint: PAINT.PRIMARY };
  const band = (r0: number, y0: number, r1: number, y1: number, color: number): ToyPart => ({ geo: spun([[r0, y0], [r1, y1]], 9), color });
  return [
    finish([
      base,
      band(0.25, 0.1, 0.185, 0.34, ORANGE),
      band(0.205, 0.33, 0.14, 0.55, MAT.CREAM),
      { geo: spun([[0.158, 0.53], [0.075, 0.8], [0.045, 0.84], [0, 0.84]], 9), color: ORANGE },
    ], 0.4),
    finish([
      base,
      band(0.26, 0.1, 0.17, 0.42, ORANGE),
      band(0.195, 0.41, 0.13, 0.6, MAT.CREAM),
      { geo: spun([[0.15, 0.58], [0.15, 0.66], [0.1, 0.68]], 6), color: IRON },
      { geo: spun([[0.11, 0.66], [0.13, 0.76], [0, 0.88]], 6, 70), color: MAT.LAMP },
    ], 0.4),
  ];
};

const hydrants = (): THREE.BufferGeometry[] => {
  const nozzle = (side: 1 | -1, r = 0.085): ToyPart => ({
    geo: spun([[r, 0], [r, 0.09], [0, 0.11]], 5), color: MAT.GOLD, at: [side * 0.18, 0.5, 0], rot: [0, 0, -side * Math.PI / 2],
  });
  return [
    finish([
      { geo: spun([[0.28, 0], [0.28, 0.08], [0.19, 0.11]], 8), color: IRON },
      { geo: spun([[0.19, 0.1], [0.2, 0.62]], 8), paint: PAINT.PRIMARY },
      { geo: spun([[0.26, 0.62], [0.26, 0.69], [0.16, 0.83], [0, 0.87]], 7, 40), paint: PAINT.ACCENT },
      { geo: spun([[0.06, 0.84], [0, 0.95]], 4), color: MAT.GOLD },
      nozzle(1), nozzle(-1),
    ], 0.4),
    finish([
      { geo: spun([[0.3, 0], [0.3, 0.07], [0.21, 0.12]], 8), color: IRON },
      { geo: spun([[0.22, 0.08], [0.24, 0.5]], 8), paint: PAINT.PRIMARY },
      { geo: spun([[0.28, 0.49], [0.23, 0.6]], 8), color: MAT.CREAM },
      { geo: spun([[0.25, 0.56], [0.19, 0.76], [0, 0.86]], 8, 70), paint: PAINT.PRIMARY },
      { geo: spun([[0.12, 0], [0.12, 0.08], [0, 0.1]], 7), paint: PAINT.ACCENT, at: [0, 0.32, 0.21], rot: [Math.PI / 2, 0, 0] },
    ], 0.4),
  ];
};

const bollards = (): THREE.BufferGeometry[] => [
  finish([
    { geo: spun([[0.2, 0], [0.2, 0.08], [0.13, 0.12]], 8), color: IRON },
    { geo: spun([[0.13, 0.1], [0.12, 0.5]], 8), paint: PAINT.PRIMARY },
    { geo: spun([[0.165, 0.5], [0.15, 0.56], [0.09, 0.61]], 7), color: MAT.CREAM },
    { geo: ball(0.16, 7, 4, 1), color: MAT.GOLD, at: [0, 0.72, 0] },
  ], 0.35),
  // A giant pencil, stuck in the pavement point up.
  finish([
    { geo: spun([[0.22, 0], [0.22, 0.07], [0.16, 0.1]], 6, 20), color: MAT.STEEL },
    { geo: spun([[0.17, 0.06], [0.17, 0.56]], 6, 20), paint: PAINT.PRIMARY },
    { geo: spun([[0.17, 0.56], [0.075, 0.76]], 6, 20), color: 0xf3d3a0 },
    { geo: spun([[0.075, 0.76], [0, 0.9]], 6, 20), color: IRON },
    { geo: spun([[0.195, 0.07], [0.195, 0.18], [0.165, 0.2]], 6, 20), paint: PAINT.ACCENT },
  ], 0.35),
];

const mailboxes = (): THREE.BufferGeometry[] => {
  const arc: P3[] = [[-0.29, 0, 0], [-0.29, 0.3, 0], [-0.2, 0.47, 0], [0, 0.54, 0], [0.2, 0.47, 0], [0.29, 0.3, 0], [0.29, 0, 0]];
  const at = (z: number, k = 1): Ring => arc.map(([x, y]): P3 => [x * k, y * k, z]);
  const drum = loft([at(-0.3), at(0.3)], { top: true, bottom: true, crease: 50 });
  return [
    finish([
      { geo: chunk(0.4, 0.06, 0.4, 0.02), color: IRON },
      { geo: chunk(0.14, 0.52, 0.14, 0.01), color: MAT.WOOD, tile: 'wood' },
      { geo: pick(drum, (_x, _y, z) => Math.abs(z) < 0.5), paint: PAINT.PRIMARY, at: [0, 0.55, 0] },
      { geo: pick(drum, (_x, _y, z) => z > 0.5), paint: PAINT.PRIMARY, tile: 'mailFront', at: [0, 0.55, 0] },
      { geo: pick(drum, (_x, _y, z) => z < -0.5), paint: PAINT.PRIMARY, at: [0, 0.55, 0] },
      { geo: loft([at(0, 1.05), at(0.07, 1.05)], { crease: 50 }), paint: PAINT.ACCENT, at: [0, 0.545, 0.19] },
      { geo: chunk(0.04, 0.3, 0.05, 0.01), color: MAT.GOLD, at: [0.32, 0.72, -0.05] },
      { geo: chunk(0.04, 0.12, 0.17, 0.01), color: MAT.LAMP_RED, at: [0.32, 0.96, 0.0] },
    ], 0.45),
    // Round pillar box with a flat cap, as on an old high street.
    finish([
      { geo: spun([[0.3, 0], [0.3, 0.1], [0.25, 0.14]], 8), color: IRON },
      { geo: spun([[0.25, 0.12], [0.25, 0.86]], 8), paint: PAINT.PRIMARY },
      { geo: spun([[0.33, 0.86], [0.33, 0.95], [0.2, 1.05], [0, 1.09]], 8, 40), paint: PAINT.ACCENT },
      { geo: chunk(0.36, 0.05, 0.1, 0.02), color: MAT.CREAM, at: [0, 0.78, 0.24] },
      { geo: plate(0.3, 0.32), color: MAT.WHITE, tile: 'mailFront', at: [0, 0.52, 0.258] },
    ], 0.45),
  ];
};

const bins = (): THREE.BufferGeometry[] => [
  finish([
    { geo: spun([[0.27, 0], [0.33, 0.7]], 9, 20), paint: PAINT.PRIMARY, tile: 'slats' },
    { geo: spun([[0.318, 0.44], [0.328, 0.56]], 9), paint: PAINT.ACCENT },
    { geo: spun([[0.38, 0.68], [0.38, 0.77], [0.3, 0.83], [0, 0.86]], 9, 35), color: MAT.STEEL },
    { geo: rod([[-0.13, 0.82, 0], [-0.1, 0.97, 0], [0.1, 0.97, 0], [0.13, 0.82, 0]], 0.035, 4), color: IRON },
  ], 0.45),
  // Open top with a banana skin and a paper ball peeking out.
  finish([
    { geo: spun([[0.26, 0], [0.34, 0.72]], 9), paint: PAINT.PRIMARY, tile: 'stripes' },
    { geo: spun([[0.37, 0.7], [0.37, 0.8], [0.3, 0.8], [0, 0.66]], 9, 40), color: IRON },
    { geo: ball(0.17, 5, 3, 1), color: MAT.CREAM, at: [-0.1, 0.8, 0.05] },
    { geo: rod([[0.04, 0.72, -0.04], [0.14, 0.95, 0], [0.24, 0.88, 0.08]], [0.03, 0.05, 0.02], 4), color: MAT.GOLD },
    { geo: rod([[0.12, 0.72, -0.12], [0.1, 0.96, -0.1], [0.02, 0.9, -0.18]], [0.03, 0.05, 0.02], 4), color: MAT.GOLD },
  ], 0.45),
];

const signs = (): THREE.BufferGeometry[] => {
  const board = (w: number, h: number, dir: 1 | -1): THREE.BufferGeometry => {
    const x = w / 2, y = h / 2, tip = x + h * 0.4;
    return cutout([[-x * dir, -y], [x * dir, -y], [tip * dir, 0], [x * dir, y], [-x * dir, y]], 0.07);
  };
  return [
    finish([
      foot(0.15, 0.2), pole(0.055, 0.1, 1.95, MAT.STEEL),
      { geo: rod([[0, 0, -0.03], [0, 0, 0.03]], 0.37, 10, true), paint: PAINT.ACCENT, at: [0, 1.8, 0.06], rot: [-0.12, 0, 0] },
      { geo: flat(circlePts(0.3, 10)), color: MAT.WHITE, tile: 'picStar', at: [0, 1.804, 0.096], rot: [-0.12, 0, 0] },
    ], 0.5),
    finish([
      foot(0.15, 0.2), pole(0.06, 0.1, 2.0, MAT.WOOD),
      { geo: board(0.46, 0.24, 1), paint: PAINT.PRIMARY, at: [-0.05, 1.78, 0.05] },
      { geo: board(0.46, 0.22, -1), paint: PAINT.ACCENT, at: [0.05, 1.46, 0.05] },
      ...bird(0, 1.98, 0, 0x5bb8e8),
    ], 0.5),
    finish([
      foot(0.15, 0.2), pole(0.055, 0.1, 1.9, MAT.STEEL),
      { geo: chunk(0.72, 0.72, 0.06, 0.02), color: MAT.CREAM, at: [0, 1.4, 0.07], rot: [-0.12, 0, 0] },
      { geo: plate(0.64, 0.64), color: MAT.WHITE, tile: 'signWalk', at: [0, 1.752, 0.063], rot: [-0.12, 0, 0] },
      { geo: spun([[0.05, 2.1], [0, 2.2]], 5), color: MAT.GOLD },
    ], 0.5),
  ];
};

const benches = (): THREE.BufferGeometry[] => {
  const slat = (w: number, d: number, at: P3, rot: P3, extra: Partial<ToyPart>): ToyPart => ({ geo: plank(w, 0.06, d), at, rot, ...extra });
  const frame = (x: number, color: number): ToyPart[] => [
    { geo: rod([[x, 0, 0.34], [x, 0.42, 0.3], [x, 0.4, -0.2], [x, 0.9, -0.36]], 0.05, 4), color },
    { geo: rod([[x, 0, -0.36], [x, 0.42, -0.2]], 0.05, 4), color },
    { geo: rod([[x, 0.42, 0.28], [x, 0.63, 0.32], [x, 0.64, -0.26]], 0.04, 4), color },
  ];
  const build = (wood: Partial<ToyPart>, second: Partial<ToyPart>, iron: number, guest: ToyPart[]): THREE.BufferGeometry => finish([
    ...frame(-0.84, iron), ...frame(0.84, iron),
    slat(1.9, 0.17, [0, 0.42, 0.26], [0, 0, 0], wood),
    slat(1.9, 0.17, [0, 0.42, 0.05], [0, 0, 0], second),
    slat(1.9, 0.17, [0, 0.42, -0.16], [0, 0, 0], wood),
    slat(1.9, 0.18, [0, 0.62, -0.25], [1.25, 0, 0], second),
    slat(1.9, 0.18, [0, 0.83, -0.32], [1.25, 0, 0], wood),
    ...guest,
  ], 0.5);
  return [
    build({ color: MAT.WOOD, tile: 'wood' }, { color: 0xd89c5e, tile: 'wood' }, IRON, bird(0.5, 0.48, 0.12, 0xe4513f, 0.3)),
    build({ paint: PAINT.PRIMARY }, { color: MAT.CREAM }, MAT.WOOD_DARK, [
      { geo: chunk(0.26, 0.06, 0.2, 0.015), paint: PAINT.ACCENT, at: [-0.45, 0.48, 0.08], rot: [0, 0.4, 0] },
    ]),
  ];
};

const fences = (): THREE.BufferGeometry[] => {
  const picket = (x: number, h: number, part: Partial<ToyPart>): ToyPart => ({
    geo: loft([plan(0.1, 0.035, 0, 0), plan(0.1, 0.035, 0, h - 0.13), [[0, h, 0.035], [0, h, 0.035], [0, h, -0.035], [0, h, -0.035]]], { crease: 20 }), at: [x, 0, 0.04], ...part,
  });
  const rail = (y: number, color: number): ToyPart => ({ geo: plank(2.3, 0.1, 0.06), color, at: [0, y, -0.03] });
  const xs = [-0.78, -0.47, -0.16, 0.16, 0.47, 0.78];
  const endPost = (x: number): ToyPart[] => [
    { geo: chunk(0.17, 0.78, 0.17, 0.03), color: MAT.CREAM, at: [x, 0, 0] },
    { geo: spun([[0.07, 0.76], [0.11, 0.84], [0, 0.95]], 5, 80), color: MAT.GOLD, at: [x, 0, 0] },
  ];
  const bloom = (x: number, y: number, color: number): ToyPart => ({ geo: flat(starPts(0.12, 0.06), 0.05), color, at: [x, y, 0.09], rot: [-0.5, 0, x] });
  return [
    finish([
      rail(0.24, MAT.CREAM), rail(0.54, MAT.CREAM), ...endPost(-1.09), ...endPost(1.09),
      ...xs.map((x, i) => picket(x, i % 2 ? 0.76 : 0.84, i % 2 ? { color: MAT.WHITE } : { paint: PAINT.PRIMARY })),
    ], 0.45),
    // Farm rails with a vine.
    finish([
      ...[-1.08, 0, 1.08].map((x): ToyPart => ({ geo: spun([[0.1, 0], [0.1, 0.84], [0, 0.93]], 6, 40), color: MAT.WOOD_DARK, at: [x, 0, 0] })),
      { geo: rod([[-1.18, 0.34, 0], [1.18, 0.3, 0]], 0.06, 5), color: MAT.WOOD },
      { geo: rod([[-1.18, 0.62, 0], [1.18, 0.66, 0]], 0.06, 5), color: MAT.WOOD },
      { geo: rod([[-0.95, 0.1, 0.05], [-0.6, 0.6, 0.08], [-0.2, 0.36, 0.08], [0.2, 0.7, 0.08], [0.7, 0.45, 0.07]], 0.04, 3), color: MAT.LEAF },
      bloom(-0.62, 0.62, MAT.WHITE), bloom(-0.2, 0.42, MAT.GOLD), bloom(0.24, 0.72, MAT.WHITE), bloom(0.68, 0.48, 0xe8739c),
    ], 0.45),
  ];
};

const lamps = (): THREE.BufferGeometry[] => {
  const basket = (x: number, y: number): ToyPart[] => [
    { geo: spun([[0.04, 0], [0.13, 0.12]], 6), color: MAT.WOOD_DARK, at: [x, y, 0] },
    { geo: ball(0.15, 6, 3, 1), color: MAT.LEAF, at: [x, y + 0.13, 0] },
    { geo: flat(starPts(0.09, 0.045), 0.03), color: 0xe8739c, at: [x, y + 0.24, 0.1], rot: [-0.8, 0, 0] },
  ];
  return [
    finish([
      foot(0.2, 0.42), pole(0.05, 0.3, 2.86),
      { geo: rod([[-0.32, 2.3, 0], [0.32, 2.3, 0]], 0.03, 4, true), color: MAT.GOLD },
      ...basket(0.33, 1.98),
      { geo: spun([[0.1, 2.8], [0.24, 2.88]], 6), color: IRON },
      { geo: spun([[0.18, 2.86], [0.28, 3.26]], 6, 20), color: MAT.LAMP },
      { geo: spun([[0.34, 3.24], [0.32, 3.31], [0.09, 3.48], [0, 3.6]], 6, 30), paint: PAINT.PRIMARY },
    ], 0.8),
    // Crook with a bell shade.
    finish([
      { ...foot(0.2, 0.36), at: [-0.2, 0, 0] },
      { geo: rod([[-0.2, 0.25, 0], [-0.2, 2.9, 0], [-0.1, 3.3, 0], [0.1, 3.4, 0], [0.24, 3.24, 0], [0.24, 3.1, 0]], 0.05, 6), color: IRON },
      { geo: spun([[0.07, 1.1], [0.07, 1.25]], 6), paint: PAINT.ACCENT, at: [-0.2, 0, 0] },
      { geo: spun([[0.27, 2.74], [0.23, 2.86], [0.1, 3.02], [0, 3.14]], 8, 60), paint: PAINT.PRIMARY, at: [0.22, 0, 0] },
      { geo: ball(0.17, 7, 3), color: MAT.LAMP, at: [0.22, 2.74, 0] },
    ], 0.8),
  ];
};

const trafficLights = (): THREE.BufferGeometry[] => {
  const head = (y: number, body: Partial<ToyPart>): ToyPart[] => [
    { geo: chunk(0.5, 1.16, 0.34, 0.06), at: [0, y, 0.05], ...body },
    { geo: plate(0.4, 1.02), color: MAT.RUBBER, at: [0, y + 0.55, 0.225] },
    ...[MAT.LAMP_RED, MAT.GOLD, 0x46c46a].flatMap((color, i): ToyPart[] => {
      const ly = y + 0.88 - i * 0.34;
      return [
        { geo: flat(circlePts(0.13, 8), 0.05), color, at: [0, ly, 0.23] },
        { geo: rod([[-0.15, ly, 0.3], [-0.1, ly + 0.14, 0.3], [0.1, ly + 0.14, 0.3], [0.15, ly, 0.3]], 0.035, 3), color: MAT.RUBBER, at: [0, 0, -0.02] },
      ];
    }),
  ];
  return [
    finish([foot(0.22, 0.34), pole(0.07, 0.2, 2.2), ...head(2.14, { paint: PAINT.PRIMARY }), { geo: spun([[0.07, 3.28], [0, 3.4]], 5), color: MAT.GOLD }], 0.8),
    finish([
      foot(0.22, 0.34),
      ...[0, 1, 2].map((i): ToyPart => ({ geo: spun([[0.075, 0.25 + i * 0.65], [0.075, 0.9 + i * 0.65]], 6), color: i % 2 ? MAT.LAMP_RED : MAT.CREAM })),
      ...head(2.14, { color: MAT.GOLD }),
      { geo: plank(0.22, 0.28, 0.14), paint: PAINT.PRIMARY, at: [0, 1.1, 0.1] },
    ], 0.8),
  ];
};

const busStops = (): THREE.BufferGeometry[] => {
  const post4 = [[-1.45, -0.55], [1.2, -0.55], [-1.45, 0.45], [1.2, 0.45]].map(([x, z]): ToyPart => ({ geo: rod([[x, 0, z], [x, 2.05, z]], 0.05, 4), color: MAT.CREAM }));
  const seat: ToyPart[] = [
    { geo: chunk(1.7, 0.08, 0.36, 0.02), color: MAT.WOOD, tile: 'slats', at: [-0.2, 0.46, -0.24] },
    { geo: plank(0.1, 0.46, 0.28), color: IRON, at: [-0.85, 0, -0.24] },
    { geo: plank(0.1, 0.46, 0.28), color: IRON, at: [0.45, 0, -0.24] },
  ];
  const flag: ToyPart[] = [
    pole(0.045, 0, 2.2, MAT.STEEL, 1.5, 0.4),
    { geo: rod([[1.47, 0, 0], [1.53, 0, 0]], 0.2, 8, true), paint: PAINT.ACCENT, at: [0, 2.26, 0.4], rot: [0, 0, 0] },
  ];
  const back: ToyPart = { geo: chunk(2.55, 1.35, 0.06, 0.02), color: MAT.WHITE, tile: 'sideWindows', at: [-0.12, 0.6, -0.56] };
  const poster: ToyPart[] = [
    { geo: chunk(0.09, 1.5, 0.86, 0.02), paint: PAINT.ACCENT, at: [-1.45, 0.35, -0.05] },
    { geo: plate(0.72, 1.3), color: MAT.WHITE, tile: 'picBoat', at: [-1.4, 1.1, -0.05], rot: [0, Math.PI / 2, 0] },
    { geo: plate(0.72, 1.3), color: MAT.WHITE, tile: 'picFish', at: [-1.5, 1.1, -0.05], rot: [0, -Math.PI / 2, 0] },
  ];
  const slab = plan(1.62, 0.76, 0.12, 0);
  const lay = (y: number, k: number): Ring => slab.map(([x, , z]): P3 => [x * k - 0.06, y, z * k]);
  return [
    finish([
      { geo: chunk(3.1, 0.07, 1.4, 0.03, 0.1), color: MAT.STONE, at: [-0.05, 0, 0] },
      ...post4, back, ...poster, ...seat, ...flag,
      { geo: loft([lay(2.04, 0.96), lay(2.1, 1), lay(2.2, 1), lay(2.3, 0.9)], { top: true, crease: 20 }), paint: PAINT.PRIMARY },
      { geo: chunk(2.4, 0.06, 0.24, 0.02), color: MAT.CREAM, at: [-0.06, 2.3, 0] },
    ], 0.8),
    // Barrel roof in painted stripes.
    finish([
      { geo: chunk(3.1, 0.07, 1.4, 0.03, 0.1), color: MAT.STONE, at: [-0.05, 0, 0] },
      ...post4, back, ...poster, ...seat, ...flag,
      ...[0, 1, 2, 3, 4].map((i): ToyPart => {
        const x = -1.68 + i * 0.65, arch = (px: number): Ring => [[px, 2.02, 0.76], [px, 2.26, 0.5], [px, 2.4, 0.14], [px, 2.4, -0.2], [px, 2.24, -0.54], [px, 2.02, -0.76]];
        return { geo: loft([arch(x), arch(x + 0.65)], { top: i === 4, bottom: i === 0, crease: 50 }), ...(i % 2 ? { color: MAT.CREAM } : { paint: PAINT.PRIMARY }) };
      }),
    ], 0.8),
  ];
};

export const STREET: FamilyModels = {
  'cone': cones,
  'hydrant': hydrants,
  'bollard': bollards,
  'mailbox': mailboxes,
  'trash-bin': bins,
  'sign-post': signs,
  'bench': benches,
  'fence': fences,
  'street-lamp': lamps,
  'traffic-light': trafficLights,
  'bus-stop': busStops,
};
