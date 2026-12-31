import * as THREE from 'three';
import type { AtlasTileId } from './atlas';
import type { FamilyModels, ModelBuilder } from './family';
import { MAT, PAINT, assemble, plainBox, post, puff, turned, type ToyPart } from './toyKit';

/**
 * Buildings are stacked from the shared pieces in the first half of this file: walls, face panels,
 * roofs, awnings, balconies and roof toppers. A later chapter can restack the same pieces.
 *
 * Yaw convention for pieces: 0 = front (+Z), PI/2 = right (+X), PI = back, -PI/2 = left (-X).
 * Pieces only ever turn around Y, so `place` can move a finished group by adding yaws.
 */
export const FRONT = 0, RIGHT = Math.PI / 2, BACK = Math.PI, LEFT = -Math.PI / 2;
export const SIDES = [FRONT, RIGHT, BACK, LEFT] as const;

type Pt = readonly [number, number, number];
type Skin = Pick<ToyPart, 'color' | 'paint' | 'tile'>;

export const WALL = (tile: AtlasTileId = 'wall-siding'): Skin => ({ paint: PAINT.PRIMARY, tile });
export const TOP = (tile: AtlasTileId = 'roof-scale'): Skin => ({ paint: PAINT.ACCENT, tile });
export const TRIM: Skin = { color: MAT.CREAM };
const ACCENT: Skin = { paint: PAINT.ACCENT };

/* ---- Raw surfaces ---- */

/** Quads and triangles given corner by corner, wound to face away from `inside`. */
export function surface(faces: ReadonlyArray<readonly Pt[]>, inside: Pt): THREE.BufferGeometry {
  const out: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mid = new THREE.Vector3(...inside);
  for (const f of faces) {
    for (let i = 1; i < f.length - 1; i++) {
      a.set(...f[0]); b.set(...f[i]); c.set(...f[i + 1]);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      const flip = n.dot(a.clone().add(b).add(c).divideScalar(3).sub(mid)) < 0;
      for (const p of flip ? [f[0], f[i + 1], f[i]] : [f[0], f[i], f[i + 1]]) out.push(...p);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return geo;
}

type Outline = ReadonlyArray<readonly [number, number]>;

/** Rectangle seen from above, corners cut by `c` so the edge catches light. */
export const rect = (w: number, d: number, c = 0.12): Outline => {
  const x = w / 2, z = d / 2;
  return c > 0
    ? [[x, z - c], [x - c, z], [c - x, z], [-x, z - c], [-x, c - z], [c - x, -z], [x - c, -z], [x, c - z]]
    : [[x, z], [-x, z], [-x, -z], [x, -z]];
};
/** Regular outline with a flat side towards each `yaw = i * 2PI / n`; `r` is centre to flat side. */
export const ring = (r: number, n: number): Outline =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * Math.PI * 2) / n, k = r / Math.cos(Math.PI / n);
    return [Math.sin(a) * k, Math.cos(a) * k] as const;
  });

/** Walls around an outline, open below. `cap` closes the top, `top` scales it for tapered shapes. */
export function walls(o: Outline, h: number, cap = false, top = 1): THREE.BufferGeometry {
  const faces: Pt[][] = o.map(([x, z], i) => {
    const [x2, z2] = o[(i + 1) % o.length];
    return [[x, 0, z], [x2, 0, z2], [x2 * top, h, z2 * top], [x * top, h, z * top]];
  });
  if (cap) faces.push(o.map(([x, z]) => [x * top, h, z * top] as Pt));
  return surface(faces, [0, h * 0.45, 0]);
}

/* ---- Placement ---- */

export function place(parts: readonly ToyPart[], x: number, y: number, z: number, yaw = 0): ToyPart[] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return parts.map((p) => {
    const [px, py, pz] = p.at ?? [0, 0, 0];
    return { ...p, at: [x + px * c + pz * s, y + py, z - px * s + pz * c], rot: [0, (p.rot?.[1] ?? 0) + yaw, 0] };
  });
}

/** Flat panel on a wall: `out` from the centre line, `u` along the wall, `y` at its foot. */
export function panel(yaw: number, out: number, u: number, y: number, w: number, h: number, tile: AtlasTileId, skin: Skin = {}): ToyPart {
  const geo = tile === 'win-arch' ? arch(w, h) : surface([[[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]]], [0, h / 2, -1]);
  return place([{ geo, tile, ...skin }], 0, y, 0, yaw).map((p) => ({ ...p, at: [u * Math.cos(yaw) + out * Math.sin(yaw), y, -u * Math.sin(yaw) + out * Math.cos(yaw)] as Pt }))[0];
}

/** Matches the curve painted in the `win-arch` tile. */
function arch(w: number, h: number): THREE.BufferGeometry {
  const spring = h * 0.54, pts: Pt[] = [[-w / 2, 0, 0], [w / 2, 0, 0]];
  for (let i = 0; i <= 6; i++) pts.push([Math.cos((i * Math.PI) / 6) * w / 2, spring + Math.sin((i * Math.PI) / 6) * (h - spring), 0]);
  return surface([pts], [0, h / 2, -1]);
}

/** The same panel repeated: over several walls, columns (`us`) and floors (`ys`). */
export function panels(yaws: readonly number[], out: (yaw: number) => number, us: readonly number[], ys: readonly number[], w: number, h: number, tile: AtlasTileId, skin?: Skin): ToyPart[] {
  return yaws.flatMap((yaw) => us.flatMap((u) => ys.map((y) => panel(yaw, out(yaw), u, y, w, h, tile, skin))));
}
/** Distance from the centre to each wall of a w x d box, plus a hair so panels never flicker. */
export const reach = (w: number, d: number, gap = 0.03) => (yaw: number): number => (Math.abs(Math.sin(yaw)) > 0.5 ? w : d) / 2 + gap;

export const flat = (w: number, d: number, y: number, tile: AtlasTileId, skin: Skin = {}, x = 0, z = 0): ToyPart =>
  ({ geo: surface([[[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2]]], [0, -1, 0]), at: [x, y, z], tile, ...skin });

/** Box without a floor (10 triangles). */
export const block = (w: number, h: number, d: number, skin: Skin, x = 0, y = 0, z = 0): ToyPart => ({ geo: walls(rect(w, d, 0), h, true), at: [x, y, z], ...skin });

/** Solid wall mass with cut corners. */
export const mass = (w: number, h: number, d: number, skin: Skin, y = 0, c = 0.12, cap = false): ToyPart => ({ geo: walls(rect(w, d, c), h, cap), at: [0, y, 0], ...skin });

/* ---- Roofs ---- */

/** One roof face leaning back from an eave at the origin. */
const slope = (eave: number, ridge: number, run: number, rise: number): THREE.BufferGeometry =>
  surface([[[-eave / 2, 0, 0], [eave / 2, 0, 0], ...(ridge > 0 ? [[ridge / 2, rise, -run], [-ridge / 2, rise, -run]] as Pt[] : [[0, rise, -run]] as Pt[])]], [0, -9, -run - 9]);
/** Underside of a slope, seen past the end of a gable. */
const soffit = (w: number, run: number, rise: number): THREE.BufferGeometry =>
  surface([[[-w / 2, -0.1, 0], [w / 2, -0.1, 0], [w / 2, rise - 0.1, -run], [-w / 2, rise - 0.1, -run]]], [0, 9, 0]);
const fascia = (w: number, h = 0.15): THREE.BufferGeometry => surface([[[-w / 2, -h, 0], [w / 2, -h, 0], [w / 2, 0, 0], [-w / 2, 0, 0]]], [0, 0, -1]);

/** Gable with white barge boards and a ridge board. Ridge runs along X; `yaw` PI/2 turns the gable to the front. */
export function gableRoof(w: number, d: number, h: number, y: number, skin: Skin, wall: Skin, yaw = 0, over = 0.2): ToyPart[] {
  const parts: ToyPart[] = [], t = 0.16, run = d / 2;
  for (const s of [0, Math.PI]) {
    parts.push(...place([{ geo: slope(w, w, run, h), ...skin }, { geo: fascia(w), ...TRIM }, { geo: soffit(w, run, h), color: MAT.WOOD_DARK }], Math.sin(s) * run, 0, Math.cos(s) * run, s));
    const x = w / 2, gx = x - over, k = 1 - over / run;
    parts.push(...place([
      { geo: surface([[[0, 0, -run * k], [0, 0, run * k], [0, h * k, 0]]], [-1, 0, 0]), at: [gx, 0, 0], ...wall },
      { geo: surface([[[0, -t, run], [0, 0, run], [0, h, 0], [0, h - t * 1.5, 0]], [[0, -t, -run], [0, 0, -run], [0, h, 0], [0, h - t * 1.5, 0]]], [-1, 0, 0]), at: [x, 0, 0], ...TRIM },
    ], 0, 0, 0, s));
  }
  parts.push(block(w + 0.04, 0.13, 0.2, TRIM, 0, h - 0.06, 0));
  return place(parts, 0, y, 0, yaw);
}

/** Four-sided roof. `ridge` 0 gives a pyramid. With `flatTop` it stops early: a mansard. */
export function hipRoof(w: number, d: number, h: number, y: number, skin: Skin, ridge = 0, flatTop = 0): ToyPart[] {
  const topW = Math.max(ridge, flatTop ? w * flatTop : 0), topD = flatTop ? d * flatTop : 0;
  const parts: ToyPart[] = [];
  for (const yaw of SIDES) {
    const across = Math.abs(Math.sin(yaw)) > 0.5, eave = across ? d : w, out = (across ? w : d) / 2;
    const top = across ? topD : topW, run = out - (across ? topW : topD) / 2;
    parts.push(...place([{ geo: slope(eave, top, run, h), ...skin }, { geo: fascia(eave), ...TRIM }], Math.sin(yaw) * out, 0, Math.cos(yaw) * out, yaw));
  }
  return place(parts, 0, y, 0);
}

/** Cone or spire with `n` flat faces; `second` colours every other face for a circus-tent look. */
export function coneRoof(r: number, h: number, n: number, y: number, skin: Skin, second?: Skin): ToyPart[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n;
    return { geo: slope(2 * r * Math.tan(Math.PI / n), 0, r, h), at: [Math.sin(a) * r, y, Math.cos(a) * r] as Pt, rot: [0, a, 0] as Pt, ...(second && i % 2 ? second : skin) };
  });
}

/** Dome, ball or bell in `n` upright strips that alternate two paints, like a beach ball. */
export function gores(profile: ReadonlyArray<readonly [number, number]>, n: number, skin: Skin, second: Skin = skin): ToyPart[] {
  const t = Math.tan(Math.PI / n), sets: [Pt[][], Pt[][]] = [[], []];
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n, c = Math.cos(a), s = Math.sin(a);
    const at = (u: number, [r, y]: readonly [number, number]): Pt => [s * r + c * u * r * t, y, c * r - s * u * r * t];
    for (let k = 0; k < profile.length - 1; k++) {
      const [lo, hi] = [profile[k], profile[k + 1]];
      sets[i % 2].push(lo[0] < 0.001 ? [at(0, lo), at(1, hi), at(-1, hi)] : hi[0] < 0.001 ? [at(-1, lo), at(1, lo), at(0, hi)] : [at(-1, lo), at(1, lo), at(1, hi), at(-1, hi)]);
    }
  }
  const mid = (profile[0][1] + profile[profile.length - 1][1]) / 2 - 0.01;
  return [{ geo: surface(sets[0], [0, mid, 0]), ...skin }, { geo: surface(sets[1], [0, mid, 0]), ...second }];
}

/** Flat roof with a raised edge, a pale coping and a painted deck to look at from above. */
export function flatRoof(w: number, d: number, y: number, deck: AtlasTileId, wall: Skin, edge = 0.34, t = 0.17): ToyPart[] {
  const o = rect(w, d, 0), inn = rect(w - t * 2, d - t * 2, 0);
  const inner: Pt[][] = inn.map(([x, z], i) => { const [x2, z2] = inn[(i + 1) % 4]; return [[x, 0.04, z], [x2, 0.04, z2], [x2, edge, z2], [x, edge, z]]; });
  const inside = surface(inner, [0, edge / 2, 0]);
  // `surface` faces outwards; the inner side of the edge has to face the deck.
  const p = inside.getAttribute('position');
  for (let i = 0; i < p.count; i += 3) { const [x, yy, z] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x, yy, z); }
  const coping = surface(o.map(([x, z], i) => { const [x2, z2] = o[(i + 1) % 4], [a, b] = inn[i], [a2, b2] = inn[(i + 1) % 4]; return [[x, edge, z], [x2, edge, z2], [a2, edge, b2], [a, edge, b]] as Pt[]; }), [0, -9, 0]);
  return [{ geo: walls(o, edge), at: [0, y, 0], ...wall }, { geo: inside, at: [0, y, 0], ...wall, tile: 'plain' }, { geo: coping, at: [0, y, 0], ...TRIM }, flat(w - t * 2, d - t * 2, y + 0.05, deck)];
}

/** Half-round roof, ridge along X, with glazed or striped sides. */
function barrelRoof(w: number, d: number, h: number, y: number, skin: Skin, wall: Skin, second: Skin = TRIM, n = 6): ToyPart[] {
  const at = (i: number): [number, number] => [Math.cos((i * Math.PI) / n) * d / 2, Math.sin((i * Math.PI) / n) * h];
  const parts: ToyPart[] = Array.from({ length: n }, (_, i) => {
    const [z, y0] = at(i), [z2, y1] = at(i + 1);
    return { geo: surface([[[-w / 2, y0, z], [w / 2, y0, z], [w / 2, y1, z2], [-w / 2, y1, z2]]], [0, 0, 0]), at: [0, y, 0] as Pt, ...(i % 2 ? second : skin) };
  });
  const end: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const [z, yy] = at(i); return [0, yy, z]; });
  for (const s of [1, -1]) parts.push({ geo: surface([end], [-s, 0, 0]), at: [s * (w / 2 - 0.02), y, 0], ...wall });
  return parts;
}

/** Pale band that marks a floor or finishes a wall. */
export const cornice = (w: number, d: number, y: number, h = 0.2, skin: Skin = TRIM): ToyPart => block(w, h, d, skin, 0, y, 0);

/* ---- Details ---- */

/** Striped canvas awning. Origin on the wall at its top edge, falling towards +Z. */
export function awning(w: number, drop: number, out: number, n: number): ToyPart[] {
  const sw = w / n, stripes: [Pt[][], Pt[][]] = [[], []];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * sw, hem = i % 2 ? 0.17 : 0.24;
    stripes[i % 2].push(
      [[x, 0, 0], [x + sw, 0, 0], [x + sw, -drop, out], [x, -drop, out]],
      [[x, -drop, out], [x + sw, -drop, out], [x + sw * 0.8, -drop - hem, out], [x + sw * 0.2, -drop - hem, out]],
    );
  }
  for (const s of [-1, 1]) stripes[0].push([[s * w / 2, 0, 0], [s * w / 2, -drop, out], [s * w / 2, -drop, 0]]);
  return [{ geo: surface(stripes[0], [0, -drop - 1, -1]), ...ACCENT }, { geo: surface(stripes[1], [0, -drop - 1, -1]), ...TRIM }];
}

export const chimney = (x: number, y: number, z: number, h: number): ToyPart[] => [
  block(0.42, h, 0.42, { color: MAT.BRICK, tile: 'wall-brick' }, x, y, z),
  block(0.56, 0.13, 0.56, TRIM, x, y + h - 0.05, z),
  block(0.24, 0.17, 0.24, { color: 0xb4532f }, x, y + h + 0.08, z),
];

/** Window with its own little gable, facing +Z, origin at the foot of the window. */
const dormer = (w: number, h: number, depth: number, skin: Skin, win: AtlasTileId = 'win-gold'): ToyPart[] => [
  { geo: surface([[[-w / 2, 0, 0], [-w / 2, h, 0], [-w / 2, h, -depth], [-w / 2, 0, -depth]], [[w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, -depth], [w / 2, 0, -depth]], [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [0, h + w * 0.42, 0], [-w / 2, h, 0]]], [0, h / 2, -depth / 2]), ...WALL('plain') },
  panel(0, 0.02, 0, h * 0.06, w * 0.76, h * 0.92, win),
  { geo: surface([-1, 1].map((s) => [[0, h + w * 0.52, 0.12], [s * w * 0.64, h - w * 0.06, 0.12], [s * w * 0.64, h - w * 0.06, -depth], [0, h + w * 0.52, -depth]] as Pt[]), [0, 0, 0]), ...skin },
];

/** Projecting window bay with a small roof, facing +Z. */
const bay = (w: number, h: number, out: number, skin: Skin, roof: Skin, win: AtlasTileId, winY: number, winH: number): ToyPart[] => {
  const k = w * 0.27, o: Outline = [[w / 2, 0], [w / 2 - k, out], [k - w / 2, out], [-w / 2, 0]], side = Math.atan2(out, k), len = Math.hypot(k, out);
  return [
    { geo: walls(o, h), ...skin },
    panel(0, out + 0.02, 0, winY, w - k * 2 - 0.12, winH, win),
    ...[1, -1].map((s) => ({ ...panel(0, 0, 0, winY, len * 0.74, winH, win), at: [s * (w / 2 - k / 2 + 0.02), winY, out / 2 + 0.02] as Pt, rot: [0, s * side, 0] as Pt })),
    { geo: surface([[...o.map(([x, z]) => [x * 1.08, 0, z * 1.1] as Pt).slice(1, 3), [0, 0.42, 0]], [[w * 0.54, 0, 0], [(w / 2 - k) * 1.08, 0, out * 1.1], [0, 0.42, 0]], [[-w * 0.54, 0, 0], [(k - w / 2) * 1.08, 0, out * 1.1], [0, 0.42, 0]]], [0, -1, 0]), at: [0, h, 0], ...roof },
  ];
};

/** Slab with a solid painted rail, facing +Z from the wall. */
export const balcony = (w: number, out: number, rail: Skin, plants = false): ToyPart[] => {
  const t = 0.34, faces: Pt[][] = [[[-w / 2, 0, out], [w / 2, 0, out], [w / 2, t, out], [-w / 2, t, out]], [[-w / 2, 0, 0], [-w / 2, 0, out], [-w / 2, t, out], [-w / 2, t, 0]], [[w / 2, 0, 0], [w / 2, 0, out], [w / 2, t, out], [w / 2, t, 0]]];
  return [
    { geo: surface(faces, [0, 0.1, 0]), ...rail },
    plants ? flat(w, out, t, 'flowerbox', {}, 0, out / 2) : flat(w, out, t * 0.86, 'deck-planks', { color: MAT.CREAM }, 0, out / 2),
  ];
};

const steps = (w: number, out: number): ToyPart[] => [block(w, 0.14, out, { color: MAT.STONE }, 0, 0, out / 2), block(w * 0.8, 0.27, out * 0.55, { color: MAT.STONE }, 0, 0, out * 0.275)];

/** Barrel on legs with a pointed lid. */
const waterTank = (r: number, h: number): ToyPart[] => [
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ geo: walls(rect(0.1, 0.1, 0), 0.5), at: [x * r * 0.6, 0, z * r * 0.6] as Pt, color: MAT.DARK_STEEL })),
  { geo: walls(ring(r, 8), h), at: [0, 0.45, 0], color: MAT.WOOD, tile: 'planks' },
  ...coneRoof(r * 1.14, r * 0.8, 8, 0.45 + h, { paint: PAINT.ACCENT }, { color: MAT.CREAM }),
];
const airCon = (s = 0.8): ToyPart[] => [{ geo: walls(rect(s, s, 0), 0.4), color: MAT.STEEL }, flat(s, s, 0.4, 'fan')];
const solar = (w: number, d: number): ToyPart[] => [
  { geo: surface([[[-w / 2, 0.12, d / 2], [w / 2, 0.12, d / 2], [w / 2, 0.5, -d / 2], [-w / 2, 0.5, -d / 2]]], [0, -9, 0]), tile: 'solar' },
  { geo: surface([[[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0.5, -d / 2], [-w / 2, 0.5, -d / 2]], ...[-1, 1].map((s) => [[s * w / 2, 0, -d / 2], [s * w / 2, 0.5, -d / 2], [s * w / 2, 0.12, d / 2]] as Pt[])], [0, 0.2, 0]), color: MAT.STEEL },
];
/** Raised bed with round shrubs. */
const planter = (w: number, d: number, n: number): ToyPart[] => [
  block(w, 0.24, d, { color: MAT.WOOD }),
  ...Array.from({ length: n }, (_, i) => ({ geo: puff(Math.min(d * 0.52, (w / n) * 0.58), 0.8, 0), at: [((i + 0.5) / n - 0.5) * w, 0.14, 0] as Pt, color: i % 2 ? MAT.LEAF_LIGHT : MAT.LEAF })),
];
export const finial = (y: number, r: number, color: number = MAT.GOLD): ToyPart[] => [{ geo: post(r * 0.3, r * 0.45, r * 1.4, 5, true), at: [0, y, 0], color }, { geo: puff(r, 1, 0), at: [0, y + r, 0], color }];
export const flag = (y: number, h: number, w: number): ToyPart[] => [
  { geo: post(0.035, 0.05, h, 4, true), at: [0, y, 0], ...TRIM },
  { geo: surface([[[0, 0, 0], [0, -w * 0.62, 0], [w, -w * 0.31, 0]]], [0, 0, -1]), at: [0.03, y + h, 0], ...ACCENT },
  { geo: surface([[[0, 0, 0], [0, -w * 0.62, 0], [w, -w * 0.31, 0]]], [0, 0, 1]), at: [0.03, y + h, 0], ...ACCENT },
];
/** Tent-shaped picture board: it faces the high camera from the front and from behind. */
const roofSign = (size: number, tile: AtlasTileId): ToyPart[] => {
  const s = size / 2, l = size * 0.84, z = -size * 0.48;
  const face: Pt[] = [[-s, 0, 0], [s, 0, 0], [s, l, z], [-s, l, z]];
  return [
    { geo: surface([face], [0, 0, -9]), tile },
    ...place([{ geo: surface([face], [0, 0, -9]), tile }], 0, 0, z * 2, BACK),
    { geo: surface([-1, 1].map((k) => [[k * s, 0, 0], [k * s, l, z], [k * s, 0, z * 2]] as Pt[]), [0, l / 2, z]), color: MAT.WOOD_DARK },
  ];
};

/* ---- Roof toppers: the shop's product as a giant toy ---- */

const donut = (r: number): ToyPart[] => {
  const torus = (t: number, sy: number): THREE.BufferGeometry => new THREE.TorusGeometry(r - t, t, 5, 9).rotateX(Math.PI / 2).scale(1, sy, 1);
  return [{ geo: torus(r * 0.36, 0.9), at: [0, r * 0.32, 0], color: 0xd9964a }, { geo: turned([[r, 0], [r * 0.8, 0.2 * r], [r * 0.5, 0.2 * r], [r * 0.3, 0]], 9), at: [0, r * 0.52, 0], color: 0xf28bb0 },
    ...[0.3, 1.7, 2.9, 4.2, 5.4].map((a, i) => ({ geo: plainBox(0.2, 0.06, 0.07), at: [Math.sin(a) * r * 0.65, r * 0.71, Math.cos(a) * r * 0.65] as Pt, rot: [0, a * 2.3, 0] as Pt, color: [MAT.CREAM, 0xffd24d, 0x2f8fd0][i % 3] }))];
};
const cup = (r: number): ToyPart[] => [
  { geo: turned([[r * 0.62, 0], [r * 0.95, r * 0.55], [r, r * 1.25], [r * 0.86, r * 1.25], [r * 0.84, r * 1.05]], 8), at: [0, 0.1, 0], ...TRIM },
  { geo: walls(ring(r * 1.32, 8), 0.12, true), ...ACCENT },
  { geo: walls(ring(r * 0.76, 8), 0.02, true), at: [0, r * 1.16, 0], color: 0x7a4526 },
  { geo: new THREE.TorusGeometry(r * 0.36, r * 0.12, 4, 6, Math.PI).rotateZ(-Math.PI / 2), at: [r * 0.94, r * 0.8, 0], ...TRIM },
];
const giantCone = (r: number): ToyPart[] => [
  { geo: walls(ring(r * 0.35, 7), r * 1.5, false, 2.3), color: 0xd9964a, tile: 'roof-scale' },
  { geo: turned([[r * 1.02, 0], [r, r * 0.35], [r * 0.62, r * 0.85], [0, r * 1.02]], 9), at: [0, r * 1.42, 0], color: 0xf28bb0 },
  { geo: puff(r * 0.26, 1, 0), at: [0, r * 2.32, 0], color: MAT.LAMP_RED },
];
const beachBall = (r: number): ToyPart[] => place(gores([[0, 0], [r * 0.78, r * 0.38], [r, r], [r * 0.78, r * 1.62], [0, r * 2]], 8, ACCENT, TRIM), 0, 0, 0);
const toyDrum = (r: number, h: number): ToyPart[] => [
  { geo: walls(ring(r, 10), h), paint: PAINT.ACCENT, tile: 'roof-seam' },
  { geo: walls(ring(r * 1.07, 10), 0.14, true), at: [0, h - 0.05, 0], ...TRIM },
];

/* ---- Buildings ---- */

const build = (parts: readonly ToyPart[], shadeHeight = 1.2): THREE.BufferGeometry => assemble(parts, { groundShade: 0.34, shadeHeight });

const kiosks: ModelBuilder = () => [
  // Snack hut under a pyramid roof.
  build([
    mass(1.8, 1.55, 1.4, WALL('planks'), 0, 0.1), block(2.05, 0.16, 0.42, { color: MAT.WOOD }, 0, 0.72, 0.72),
    panel(0, 0.73, 0, 0.88, 1.5, 0.62, 'goods-bakery'), panel(BACK, 0.73, 0, 0.1, 0.62, 1.2, 'door-panel', ACCENT),
    ...panels([LEFT, RIGHT], reach(1.8, 1.4), [0], [0.7], 0.7, 0.66, 'win-gold'),
    ...place(awning(2.2, 0.26, 0.28, 8), 0, 1.66, 0.7), ...hipRoof(2.3, 1.72, 0.66, 1.6, TOP('roof-scale'), 0.5), ...place(roofSign(0.7, 'shopsign-bread'), 0, 1.86, 0.44),
  ]),
  // Round news stand with a striped tent top.
  build([
    { geo: walls(ring(0.82, 8), 1.6), ...WALL('wall-siding') }, { geo: walls(ring(0.96, 8), 0.14, true), at: [0, 0.68, 0], color: MAT.WOOD },
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => panel((i * Math.PI) / 4, 0.84, 0, 0.84, 0.6, 0.62, i === 4 ? 'win-shutter' : i % 2 ? 'win-red' : 'goods-toys')),
    { geo: walls(ring(0.98, 8), 0.2), at: [0, 1.5, 0], ...TRIM }, ...coneRoof(0.99, 0.72, 8, 1.7, ACCENT, TRIM), ...finial(2.34, 0.1), 
  ]),
  // Ice-cream hut with the cone on top.
  build([
    mass(1.8, 1.3, 1.4, WALL('wall-siding'), 0, 0.2), ...flatRoof(2.05, 1.62, 1.28, 'deck-planks', ACCENT, 0.2, 0.12),
    panel(0, 0.73, 0, 0.66, 1.4, 0.56, 'win-ribbon'), block(1.7, 0.12, 0.36, { color: MAT.WOOD }, 0, 0.54, 0.72), panel(BACK, 0.73, 0, 0.05, 0.6, 1.1, 'door-panel', ACCENT),
    ...panels([LEFT, RIGHT], reach(1.8, 1.4), [0], [0.5], 0.62, 0.6, 'win-red'), ...place(awning(1.9, 0.2, 0.18, 7), 0, 1.3, 0.8), ...place(giantCone(0.44), 0, 1.3, -0.1),
  ]),
];

const cottages: ModelBuilder = () => {
  const shutters = (yaw: number, out: number, u: number, y: number, w: number, h: number): ToyPart[] => [-1, 1].map((s) => panel(yaw, out, u + s * (w / 2 + 0.15), y, 0.26, h, 'win-shutter', ACCENT));
  return [
    // Cross gable with a porch.
    build([
      mass(3.3, 1.75, 2.4, WALL('wall-siding'), 0, 0.1), ...place([mass(1.5, 1.75, 0.7, WALL('wall-siding'), 0, 0.08)], -0.75, 0, 1.3),
      ...gableRoof(3.8, 2.95, 1.35, 1.7, TOP(), WALL('wall-siding')), ...place(gableRoof(1.95, 1.86, 1.05, 0, TOP(), WALL('wall-siding'), RIGHT, 0.16), -0.75, 1.7, 0.78),
      panel(0, 1.69, -0.75, 0.5, 0.86, 0.95, 'win-red'), panel(0, 1.24, 0.72, 0.16, 0.66, 1.3, 'door-panel', ACCENT), ...place(steps(0.9, 0.5), 0.72, 0, 1.2),
      ...panels([LEFT, RIGHT], reach(3.3, 2.4), [0], [0.55], 0.8, 0.85, 'win-red'), ...panels([BACK], reach(3.3, 2.4), [-0.85, 0.85], [0.55], 0.8, 0.85, 'win-red'),
      ...[LEFT, RIGHT].flatMap((s) => shutters(s, 1.68, 0, 0.55, 0.8, 0.85)), panel(0, 1.75, -0.75, 0.3, 1.0, 0.24, 'flowerbox'), ...chimney(1.05, 2.25, -0.5, 1.0),
    ]),
    // Low hip roof with a dormer and a lean-to greenhouse.
    build([
      ...place([mass(2.9, 1.6, 2.7, WALL('wall-plaster'), 0, 0.3)], -0.35, 0, -0.1), ...place(hipRoof(3.2, 3.1, 1.5, 0, TOP('roof-slate'), 0.9), -0.35, 1.55, -0.1), block(1.0, 0.13, 0.22, TRIM, -0.35, 3.0, -0.1),
      ...place(dormer(0.9, 0.62, 1.1, TOP('roof-slate')), -0.35, 1.95, 1.0), panel(0, 1.29, -0.35, 0.1, 0.7, 1.3, 'door-panel', ACCENT), ...place(steps(1.0, 0.46), -0.35, 0, 1.26),
      panel(0, 1.29, -1.2, 0.55, 0.6, 0.8, 'win-gold'), panel(0, 1.29, 0.5, 0.55, 0.6, 0.8, 'win-gold'), ...panels([BACK], () => 1.49, [-0.4, 1.1], [0.5], 0.8, 0.85, 'win-gold'), panel(LEFT, 1.83, 0, 0.5, 0.85, 0.85, 'win-gold'),
      { geo: surface([[[0, 1.3, 1.0], [0, 1.3, -1.1], [0.8, 0.8, -1.1], [0.8, 0.8, 1.0]]], [0, 0, 0]), at: [1.1, 0, 0], tile: 'skylight' }, { geo: surface([[[0.8, 0, 1.0], [0.8, 0, -1.1], [0.8, 0.8, -1.1], [0.8, 0.8, 1.0]], [[0, 0, 1.0], [0.8, 0, 1.0], [0.8, 0.8, 1.0], [0, 1.3, 1.0]], [[0, 0, -1.1], [0.8, 0, -1.1], [0.8, 0.8, -1.1], [0, 1.3, -1.1]]], [0, 0.4, 0]), at: [1.1, 0, 0], tile: 'win-grid' },
      ...chimney(-1.2, 2.0, -0.55, 1.05),
    ]),
    // Barn-shaped cottage: steep lower roof, shallow upper roof, round-topped windows.
    build([
      mass(3.0, 1.3, 2.7, WALL('wall-siding'), 0, 0.1),
      ...[0, Math.PI].flatMap((s) => place([{ geo: slope(3.6, 3.6, 0.55, 1.05), ...TOP() }, { geo: fascia(3.6), ...TRIM }], 0, 1.25, Math.cos(s) * 1.62, s).concat(place([{ geo: slope(3.6, 3.6, 1.07, 0.75), ...TOP() }], 0, 2.3, Math.cos(s) * 1.07, s))),
      ...[1, -1].map((s) => ({ geo: surface([[[0, 1.3, 1.45], [0, 2.3, 1.0], [0, 2.95, 0], [0, 2.3, -1.0], [0, 1.3, -1.45]]], [-s, 2, 0]), at: [s * 1.5, 0, 0] as Pt, ...WALL('wall-siding') })), block(3.64, 0.13, 0.24, TRIM, 0, 2.98, 0),
      ...place(dormer(1.0, 0.66, 0.9, TOP(), 'win-arch'), 0, 1.5, 1.4), panel(0, 1.38, 0, 0.1, 0.8, 1.15, 'door-panel', ACCENT), ...place(steps(1.1, 0.44), 0, 0, 1.34),
      ...panels([FRONT, BACK], reach(3.0, 2.7), [-0.98, 0.98], [0.42], 0.68, 0.78, 'win-red'), ...panels([LEFT, RIGHT], reach(3.0, 2.7), [0], [1.45], 0.8, 0.9, 'win-arch'), ...panels([LEFT, RIGHT], reach(3.0, 2.7), [-0.7, 0.7], [0.4], 0.62, 0.75, 'win-red'), ...chimney(-1.05, 2.4, -0.55, 0.8),
    ]),
  ];
};

const townhouses: ModelBuilder = () => {
  const W = 2.95, D = 3.5, out = reach(W, D), sideWin = (tile: AtlasTileId, ys: number[]): ToyPart[] => [...panels([LEFT, RIGHT], out, [-0.85, 0.85], ys, 0.66, 0.92, tile), ...panels([BACK], out, [-0.72, 0.72], ys, 0.66, 0.92, tile)];
  return [
    // Gable to the street with a two-storey bay.
    build([
      mass(W, 0.4, D, { color: MAT.STONE, tile: 'wall-stone' }, 0, 0.1), mass(W - 0.06, 3.35, D - 0.06, WALL('wall-siding'), 0.4, 0.1), ...gableRoof(4.0, 3.36, 1.5, 3.7, TOP(), WALL('wall-siding'), RIGHT, 0.22),
      ...place(bay(1.5, 2.75, 0.34, WALL('plain'), TOP('plain'), 'win-red', 0.6, 0.95), -0.55, 0.3, 1.72), panel(0, 2.08, -0.55, 2.0, 0.6, 0.9, 'win-red'),
      panel(0, 1.76, 0.82, 0.34, 0.7, 1.45, 'door-panel', ACCENT), ...place(steps(0.9, 0.38), 0.82, 0, 1.7), panel(0, 1.76, 0.82, 2.35, 0.66, 0.95, 'win-red'), panel(0, 1.8, 0, 3.85, 0.72, 0.78, 'win-arch'), ...sideWin('win-red', [0.75, 2.35]), ...chimney(0.95, 4.0, -0.9, 1.15),
    ]),
    // Mansard with dormers and a railed roof terrace.
    build([
      mass(W, 3.1, D, WALL('wall-brick'), 0, 0.14), cornice(W + 0.24, D + 0.24, 3.05), ...hipRoof(W + 0.16, D + 0.16, 1.35, 3.26, TOP('roof-slate'), 0, 0.72), ...place(flatRoof(2.28, 2.68, 0, 'deck-planks', TRIM, 0.24, 0.12), 0, 4.55, 0),
      ...[-0.66, 0.66].flatMap((x) => place(dormer(0.74, 0.66, 0.6, ACCENT, 'win-gold'), x, 3.45, 1.62)), ...place(dormer(0.74, 0.66, 0.6, ACCENT, 'win-gold'), 0, 3.45, -1.62, BACK),
      cornice(W + 0.1, D + 0.1, 1.55, 0.12), panel(0, 1.78, 0, 0.2, 0.8, 1.3, 'door-panel', ACCENT), ...place(steps(1.0, 0.36), 0, 0, 1.72), ...panels([FRONT], out, [-0.96, 0.96], [0.5, 1.95], 0.66, 0.92, 'win-gold'), panel(0, 1.78, 0, 1.95, 0.66, 0.92, 'win-gold'), ...sideWin('win-gold', [0.5, 1.95]),
      ...place(planter(1.7, 0.42, 2), 0, 4.6, -0.95), 
    ]),
    // Stepped gable on the canal street.
    build([
      mass(W, 3.4, D - 0.3, WALL('wall-brick'), 0, 0), ...gableRoof(3.35, 3.2, 1.35, 3.4, TOP('roof-scale'), WALL('wall-brick'), RIGHT, 0.1),
      ...[[2.95, 0.42, 3.4], [2.2, 0.42, 3.82], [1.45, 0.42, 4.24], [0.72, 0.5, 4.66]].flatMap(([w, h, y]) => [block(w, h, 0.34, WALL('plain'), 0, y, 1.52), block(w + 0.1, 0.09, 0.42, TRIM, 0, y + h - 0.04, 1.52)]),
      panel(0, 1.72, 0, 3.6, 0.7, 0.95, 'win-arch'), ...panels([FRONT], () => 1.65, [-0.78, 0.78], [2.0], 0.76, 1.05, 'win-red'), panel(0, 1.65, -0.72, 0.55, 0.9, 1.05, 'win-red'), panel(0, 1.65, 0.75, 0.1, 0.74, 1.5, 'door-panel', ACCENT), ...place(steps(0.95, 0.4), 0.75, 0, 1.6), panel(0, 1.68, -0.72, 0.36, 1.05, 0.26, 'flowerbox'),
      ...panels([LEFT, RIGHT, BACK], reach(W, D - 0.3), [-0.75, 0.75], [0.6, 2.05], 0.68, 0.95, 'win-red'), ...chimney(-0.85, 3.7, -0.9, 1.1),
    ]),
    // Corner turret with a witch-hat roof.
    build([
      ...place([mass(2.7, 3.3, 3.1, WALL('wall-plaster'), 0, 0.12)], 0.2, 0, -0.35), ...place([...hipRoof(3.0, 3.4, 1.35, 0, TOP('roof-slate'), 0, 0.22), block(0.8, 0.12, 0.9, TRIM, 0, 1.3, 0)], 0.2, 3.25, -0.4), 
      ...place([{ geo: walls(ring(0.8, 8), 4.0), ...WALL('wall-plaster') }, { geo: walls(ring(0.9, 8), 0.16, true), at: [0, 1.7, 0], ...TRIM }, { geo: walls(ring(0.92, 8), 0.18), at: [0, 3.9, 0], ...TRIM }, ...coneRoof(0.98, 1.35, 8, 4.06, TOP('roof-scale')), ...finial(5.3, 0.12), ...[-1, 0, 1, -2].flatMap((i) => [panel((i * Math.PI) / 4, 0.82, 0, 0.6, 0.48, 0.92, 'win-gold'), panel((i * Math.PI) / 4, 0.82, 0, 2.45, 0.48, 1.0, 'win-gold')])], -0.68, 0, 1.08),
      panel(0, 1.23, 0.85, 0.1, 0.74, 1.4, 'door-panel', ACCENT), ...place(steps(1.0, 0.5), 0.85, 0, 1.2), panel(0, 1.23, 0.85, 2.0, 0.7, 0.95, 'win-gold'), ...place(awning(1.1, 0.28, 0.4, 5), 0.85, 1.9, 1.22), ...panels([RIGHT], () => 1.58, [-0.3, 1.1], [0.6, 2.0], 0.66, 0.92, 'win-gold'), ...panels([BACK], () => 1.93, [-0.8, 0.4], [0.6, 2.0], 0.66, 0.92, 'win-gold'), panel(LEFT, 1.18, -0.95, 2.0, 0.66, 0.92, 'win-gold'), panel(LEFT, 1.18, -0.95, 0.6, 0.66, 0.92, 'win-gold'),
    ]),
  ];
};

/** Shop front: base, two show windows either side of a glass door, awning over all of it. */
const shopFront = (w: number, out: number, goods: AtlasTileId): ToyPart[] => {
  const door = 0.85, win = (w - door - 0.5) / 2;
  return [panel(0, out, 0, 0.06, door, 1.5, 'door-glass'), ...[-1, 1].map((s) => panel(0, out, s * (door / 2 + 0.1 + win / 2), 0.32, win, 1.22, goods)), ...place(awning(w, 0.4, 0.44, 11), 0, 2.02, out - 0.03)];
};

const shops: ModelBuilder = () => {
  const W = 4.6, D = 3.5, out = reach(W, D);
  const sides = (ys: number[], tile: AtlasTileId): ToyPart[] => [...panels([LEFT, RIGHT], out, [-0.8, 0.8], ys, 0.86, 0.9, tile), ...panels([BACK], out, [-1.4, 1.4], ys, 0.86, 0.9, tile), panel(BACK, out(BACK), 0, 0.05, 0.8, 1.4, 'door-panel', ACCENT)];
  const at = (parts: ToyPart[]): ToyPart[] => place(parts, 0, 0, -0.2);
  return [
    // Toy shop: flat roof with a drum, a ball and a bear sign.
    build(at([
      mass(W, 2.5, D, WALL('wall-siding'), 0, 0.12), ...flatRoof(W + 0.24, D + 0.24, 2.45, 'deck-planks', WALL('plain'), 0.36), ...shopFront(W - 0.2, out(0), 'goods-toys'), ...sides([0.75], 'win-gold'),
      ...place(roofSign(1.5, 'shopsign-toy'), 0, 2.72, 1.5), ...place(toyDrum(0.7, 0.8), 1.4, 2.5, -0.65), ...place(beachBall(0.66), -1.4, 2.5, -0.6),
      block(0.56, 0.56, 0.56, { color: 0xffc63d }, -0.28, 2.5, -1.05), block(0.56, 0.56, 0.56, { color: 0x2f8fd0 }, 0.34, 2.5, -1.05), { ...block(0.56, 0.56, 0.56, { color: 0xe4513f }, 0.02, 3.06, -1.05), rot: [0, 0.4, 0] },
    ])),
    // Bakery: shingled roof with a donut on the ridge.
    build(at([
      mass(W, 2.3, D, WALL('wall-brick'), 0, 0.12), ...hipRoof(W + 0.36, D + 0.36, 1.05, 2.28, TOP('roof-scale'), 0, 0.46), flat(2.3, 1.8, 3.33, 'deck-planks'), ...shopFront(W - 0.2, out(0), 'goods-bakery'), ...sides([0.65], 'win-red'),
      ...place(donut(0.84), 0, 3.3, 0), ...chimney(1.65, 2.5, -0.6, 1.1),
    ])),
    // Greengrocer and florist: glass vault and flower beds.
    build(at([
      mass(W, 2.3, D, WALL('wall-plaster'), 0, 0.12), cornice(W + 0.2, D + 0.2, 2.2, 0.24), ...barrelRoof(W - 0.1, 2.5, 1.2, 2.44, { tile: 'skylight' }, WALL('plain'), { tile: 'skylight' }, 4), ...shopFront(W - 0.2, out(0), 'goods-market'), ...sides([0.65], 'win-gold'),
      ...[1, -1].map((s) => flat(W - 0.2, 0.46, 2.46, 'flowerbox', {}, 0, s * 1.55)), ...place(roofSign(1.0, 'shopsign-flower'), 0, 2.5, 1.72),
    ])),
    // Corner store with a tall false front and a saw-tooth roof.
    build(at([
      mass(W, 2.2, D, WALL('wall-siding'), 0, 0.12), ...[0.97, -0.13, -1.2].flatMap((z) => [
        { geo: surface([[[-W / 2, 0, 0.55], [W / 2, 0, 0.55], [W / 2, 0.86, -0.55], [-W / 2, 0.86, -0.55]]], [0, -9, 0]), at: [0, 2.2, z] as Pt, ...(z === -0.13 ? { tile: 'skylight' as const } : TOP('roof-seam')) },
        { geo: surface([[[-W / 2, 0, -0.55], [W / 2, 0, -0.55], [W / 2, 0.86, -0.55], [-W / 2, 0.86, -0.55]], ...[-1, 1].map((s) => [[s * W / 2, 0, 0.55], [s * W / 2, 0, -0.55], [s * W / 2, 0.86, -0.55]] as Pt[])], [0, 0.3, 0]), at: [0, 2.2, z] as Pt, ...WALL('plain') },
      ]),
      block(W + 0.1, 1.15, 0.26, WALL('wall-siding'), 0, 2.2, 1.66), block(2.4, 0.42, 0.26, WALL('plain'), 0, 3.35, 1.66), block(W + 0.24, 0.12, 0.4, TRIM, 0, 3.3, 1.66), block(2.56, 0.12, 0.4, TRIM, 0, 3.74, 1.66), ...shopFront(W - 0.2, out(0), 'goods-toys'), ...sides([0.65], 'win-red'), panel(0, 1.82, 0, 2.3, 1.2, 1.2, 'shopsign-toy'), ...panels([FRONT], () => 1.82, [-1.5, 1.5], [2.35], 0.8, 0.8, 'win-red'),
    ])),
  ];
};

const parasol = (r: number, y: number): ToyPart[] => [{ geo: post(0.05, 0.05, y, 4, true), ...TRIM }, ...coneRoof(r, r * 0.5, 8, y, ACCENT, TRIM), block(0.5, 0.42, 0.5, { color: MAT.WOOD })];

const cafes: ModelBuilder = () => [
  // Terrace in front, coffee cup on the roof.
  build([
    ...place([mass(4.5, 2.2, 2.5, WALL('wall-brick'), 0, 0.12), ...flatRoof(4.7, 2.7, 2.15, 'deck-planks', WALL('plain'), 0.3)], 0, 0, -0.82),
    flat(4.7, 1.75, 0.1, 'deck-planks', {}, 0, 1.3), block(4.7, 0.1, 1.75, { color: MAT.WOOD_DARK }, 0, -0.01, 1.3), panel(0, 0.46, 0, 0.12, 0.85, 1.42, 'door-glass'), panel(0, 0.46, -1.35, 0.4, 1.6, 1.1, 'goods-bakery'), panel(0, 0.46, 1.35, 0.4, 1.6, 1.1, 'goods-bakery'), ...place(awning(4.5, 0.32, 0.42, 9), 0, 1.98, 0.43),
    ...place(cup(0.62), 0.9, 2.2, -0.9), ...place(roofSign(1.05, 'shopsign-cup'), -1.1, 2.4, -0.2), ...place(parasol(0.76, 1.15), -1.4, 0.1, 1.38), ...place(parasol(0.76, 1.15), 1.4, 0.1, 1.38),
    ...panels([LEFT, RIGHT], () => 2.28, [0], [0.7], 0.95, 0.95, 'win-gold').map((p) => ({ ...p, at: [p.at![0], p.at![1], -0.82] as Pt })), ...panels([BACK], () => 2.1, [-1.3, 1.3], [0.7], 0.95, 0.95, 'win-gold'),
  ]),
  // Garden pavilion: eight sides, a domed roof and a glass lantern.
  build([
    { geo: walls(ring(2.15, 8), 0.16, true), color: MAT.WOOD, tile: 'deck-planks' }, { geo: walls(ring(1.62, 8), 1.95), at: [0, 0.1, 0], ...WALL('wall-siding') },
    ...Array.from({ length: 8 }, (_, i) => panel((i * Math.PI) / 4, 1.65, 0, i ? 0.5 : 0.14, i ? 1.02 : 0.9, i ? 1.05 : 1.42, i ? (i % 2 ? 'goods-bakery' : 'win-arch') : 'door-glass')),
    { geo: walls(ring(2.0, 8), 0.2), at: [0, 1.96, 0], ...TRIM }, 
    ...place(gores([[2.05, 0], [1.6, 0.6], [0.6, 0.98]], 8, ACCENT, TRIM), 0, 2.14, 0),
    { geo: walls(ring(0.62, 8), 0.3), at: [0, 3.1, 0], tile: 'win-grid' }, ...coneRoof(0.76, 0.42, 8, 3.38, ACCENT), ...finial(3.72, 0.12),
    ...[-1, 1].map((s) => ({ geo: puff(0.34, 1, 0), at: [s * 0.78, 0.14, 1.85] as Pt, color: MAT.LEAF })), ...place(roofSign(0.8, 'shopsign-cup'), 0, 2.34, 2.12),
  ]),
];

const apartments: ModelBuilder = () => {
  const W = 5.1, D = 4.2, out = reach(W, D);
  return [
    // Brick block: balconies, roof garden, water tank.
    build([
      mass(W, 1.7, D, { color: MAT.STONE, tile: 'wall-stone' }, 0, 0.14), cornice(W + 0.2, D + 0.2, 1.66, 0.16), mass(W, 2.6, D, WALL('wall-brick'), 1.8, 0.14), mass(W, 2.6, D, WALL('wall-brick'), 4.4, 0.14), cornice(W + 0.24, D + 0.24, 6.95, 0.2), ...flatRoof(W + 0.06, D + 0.06, 7.14, 'deck-garden', WALL('plain'), 0.32),
      panel(0, out(0), 0, 0.05, 1.4, 1.45, 'door-lobby'), ...place(awning(1.8, 0.26, 0.44, 5), 0, 1.8, 2.1), ...panels([FRONT], out, [-1.7, 1.7], [0.4], 1.0, 1.0, 'win-gold'),
      ...panels([FRONT, BACK], out, [-1.7, 0, 1.7], [2.3, 3.95, 5.6], 0.82, 1.05, 'win-red'), ...panels([LEFT, RIGHT], out, [-1.1, 1.1], [2.3, 3.95, 5.6], 0.82, 1.05, 'win-red'),
      ...[2.0, 3.65, 5.3].flatMap((y) => [-1.7, 1.7].flatMap((x) => place(balcony(1.3, 0.36, { ...ACCENT, tile: 'planks' }, y === 3.65), x, y, 2.1))), ...place(waterTank(0.6, 0.85), 1.55, 7.18, -1.05),
    ]),
    // Terraces stepping back, a garden on each and a pool on top.
    build([
      mass(5.3, 2.7, 4.6, WALL('wall-plaster'), 0, 0.2), ...flatRoof(5.45, 4.75, 2.6, 'deck-garden', WALL('plain'), 0.3), ...place([mass(4.5, 2.5, 3.6, WALL('wall-plaster'), 0, 0.2), ...flatRoof(4.65, 3.75, 2.4, 'deck-garden', WALL('plain'), 0.3)], -0.35, 2.75, -0.45), ...place([mass(3.6, 2.5, 2.6, WALL('wall-plaster'), 0, 0.2), ...flatRoof(3.8, 2.8, 2.45, 'deck-pool', ACCENT, 0.32)], -0.72, 5.25, -0.85),
      panel(0, 2.33, 0, 0.05, 1.5, 1.6, 'door-lobby'), ...panels([FRONT], () => 2.33, [-1.7, 1.7], [0.7], 1.5, 1.35, 'win-ribbon'), ...panels([LEFT, RIGHT], () => 2.68, [0], [0.7], 2.6, 1.3, 'win-ribbon'), panel(BACK, 2.33, 0, 0.7, 3.2, 1.3, 'win-ribbon'),
      ...place([...panels([FRONT, BACK], () => 1.83, [-1.05, 1.05], [0.6], 1.7, 1.3, 'win-ribbon'), ...panels([LEFT, RIGHT], () => 2.28, [0], [0.6], 2.2, 1.3, 'win-ribbon')], -0.35, 2.75, -0.45), ...place([...panels([FRONT, BACK], () => 1.33, [0], [0.65], 2.7, 1.25, 'win-ribbon'), ...panels([LEFT, RIGHT], () => 1.83, [0], [0.65], 1.7, 1.25, 'win-ribbon')], -0.72, 5.25, -0.85),
      ...place(planter(2.0, 0.5, 2), -1.2, 2.66, 1.8), ...place(planter(0.5, 1.4, 1), 2.25, 2.66, -0.8), ...place(planter(1.5, 0.44, 2), 0.6, 5.2, 1.05), 
    ]),
    // Two tall gabled halves with bays and chimneys.
    build([
      mass(W, 6.0, D, WALL('wall-siding'), 0, 0.12), cornice(W + 0.16, D + 0.16, 1.75, 0.16), ...[-1.3, 1.3].flatMap((x) => place(gableRoof(4.7, 2.72, 1.75, 6.0, TOP('roof-slate'), WALL('wall-siding'), RIGHT, 0.22), x, 0, 0)),
      ...[-1.3, 1.3].flatMap((x) => [...place(bay(1.7, 3.7, 0.3, WALL('plain'), ACCENT, 'win-ribbon', 0.35, 1.2), x, 2.0, 2.1), panel(0, 2.43, x, 4.15, 0.72, 1.15, 'win-gold'), panel(0, 2.16, x, 6.15, 0.84, 0.95, 'win-arch'), panel(BACK, 2.16, x, 6.15, 0.84, 0.95, 'win-arch')]),
      panel(0, out(0), 0, 0.05, 1.3, 1.5, 'door-lobby'), ...panels([FRONT], out, [-1.65, 1.65], [0.35], 1.3, 1.15, 'goods-market'), ...place(awning(4.9, 0.24, 0.32, 9), 0, 1.86, 2.1), ...panels([LEFT, RIGHT], out, [-1.05, 1.05], [0.45, 2.3, 4.1], 0.82, 1.1, 'win-gold'), ...panels([BACK], out, [-1.3, 1.3], [0.45, 2.3, 4.1], 0.82, 1.1, 'win-gold'), ...chimney(0, 6.3, -0.9, 1.5), ...chimney(0, 6.3, 0.8, 1.2),
    ]),
  ];
};

const offices: ModelBuilder = () => {
  /** Curtain wall: one glass sheet per side and floor band, between cut corners in the wall colour. */
  const glassFloor = (w: number, d: number, y: number, h: number, inset = 0.34): ToyPart[] => SIDES.map((yaw) => panel(yaw, reach(w, d)(yaw), 0, y, (Math.abs(Math.sin(yaw)) > 0.5 ? d : w) - inset * 2, h, 'win-grid'));
  return [
    // Glass box with a stepped top, solar panels and a garden.
    build([
      mass(5.4, 1.5, 5.0, { color: MAT.STONE, tile: 'wall-stone' }, 0, 0.2), cornice(5.7, 5.3, 1.45, 0.2), mass(5.3, 5.6, 4.9, WALL('plain'), 1.6, 0.26), ...glassFloor(5.3, 4.9, 1.85, 2.45), ...glassFloor(5.3, 4.9, 4.55, 2.45), cornice(5.46, 5.06, 4.32, 0.22, ACCENT),
      ...flatRoof(5.5, 5.1, 7.15, 'deck-garden', WALL('plain'), 0.32), ...place([mass(3.0, 2.3, 3.0, WALL('plain'), 0, 0.2), ...glassFloor(3.0, 3.0, 0.3, 1.75, 0.28), ...flatRoof(3.2, 3.2, 2.25, 'deck-pavers', ACCENT, 0.28), ...place(solar(2.0, 1.1), 0.2, 2.32, 0.62), ...place(airCon(0.9), -0.72, 2.3, -0.72), ...place(airCon(0.9), 0.6, 2.3, -0.72)], -0.75, 7.18, -0.65),
      panel(0, 2.54, 0, 0.05, 1.9, 1.3, 'door-lobby'), ...panels([FRONT], () => 2.54, [-1.85, 1.85], [0.3], 1.4, 1.0, 'goods-toys'), ...panels([LEFT, RIGHT], () => 2.74, [0], [0.3], 3.6, 1.0, 'win-ribbon'), ...place(planter(2.6, 0.5, 2), 0.6, 7.22, 1.75), ...place(planter(0.6, 2.2, 1), 1.9, 7.22, -0.4),
    ]),
    // Brick setbacks with piers, a clock and a mast.
    build([
      mass(5.5, 3.9, 5.1, WALL('wall-brick'), 0, 0.16), ...flatRoof(5.6, 5.2, 3.85, 'deck-garden', TRIM, 0.26), ...place([mass(4.3, 3.3, 3.9, WALL('wall-brick'), 0, 0.16), ...flatRoof(4.4, 4.0, 3.25, 'deck-pavers', TRIM, 0.26)], 0, 4.0, 0), ...place([mass(3.0, 1.9, 2.7, WALL('wall-brick'), 0, 0.16), cornice(3.2, 2.9, 1.8, 0.2), ...hipRoof(3.1, 2.8, 1.15, 2.0, TOP('roof-seam'), 0, 0.3), block(1.06, 0.14, 0.96, TRIM, 0, 3.1, 0), ...flag(3.1, 1.1, 0.7), ...SIDES.map((s) => panel(s, reach(3.0, 2.7)(s), 0, 0.42, 1.25, 1.25, 'clock'))], 0, 7.35, 0),
      panel(0, 2.58, 0, 0.05, 1.7, 1.6, 'door-lobby'), ...place(awning(2.2, 0.26, 0.24, 7), 0, 1.98, 2.55), ...panels([FRONT, BACK], reach(5.5, 5.1), [-1.75, 1.75], [0.4, 2.2], 1.3, 1.25, 'win-ribbon'), panel(0, 2.58, 0, 2.2, 1.3, 1.25, 'win-ribbon'), ...panels([LEFT, RIGHT], reach(5.5, 5.1), [-1.2, 1.2], [0.4, 2.2], 1.6, 1.25, 'win-ribbon'),
      ...place(panels(SIDES, reach(4.3, 3.9), [-0.95, 0.95], [0.45, 1.85], 1.3, 1.1, 'win-ribbon'), 0, 4.0, 0),
    ]),
    // Round tower on a square base with a helipad.
    build([
      mass(5.6, 2.0, 5.2, WALL('wall-stone'), 0, 0.3), ...flatRoof(5.7, 5.3, 1.95, 'deck-garden', TRIM, 0.28), panel(0, 2.64, 0, 0.05, 1.8, 1.5, 'door-lobby'), ...panels([FRONT, BACK], () => 2.64, [-1.85, 1.85], [0.4], 1.5, 1.2, 'win-ribbon'), ...panels([LEFT, RIGHT], () => 2.84, [0], [0.4], 3.4, 1.2, 'win-ribbon'),
      { geo: walls(ring(2.1, 10), 7.6), at: [0, 2.0, 0], ...WALL('plain') }, ...Array.from({ length: 10 }, (_, i) => [2.4, 4.95, 7.3].map((y, k) => panel((i * Math.PI) / 5, 2.13, 0, y, 1.14, k === 2 ? 1.9 : 2.1, 'win-grid'))).flat(), ...[4.6, 7.05].map((y) => ({ geo: walls(ring(2.24, 10), 0.24, true), at: [0, y, 0] as Pt, ...ACCENT })),
      { geo: walls(ring(2.3, 10), 0.3, true), at: [0, 9.5, 0], ...TRIM }, { geo: walls(ring(1.9, 8), 0.14, true), at: [0, 9.8, 0], tile: 'deck-helipad' },
    ]),
  ];
};

const towers: ModelBuilder = () => {
  const band = (w: number, y: number, h: number, n: number): ToyPart[] => panels(SIDES, reach(w, w), Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * (w - 0.7)), [y], (w - 0.7) / n - 0.24, h, 'win-grid');
  return [
    // Skyscraper with setbacks, corner planting and a gold crown.
    build([
      mass(6.4, 2.0, 6.4, { color: MAT.STONE, tile: 'wall-stone' }, 0, 0.3), cornice(6.7, 6.7, 1.95, 0.24), mass(6.1, 4.2, 6.1, WALL('plain'), 2.1, 0.4), ...band(6.1, 2.5, 3.4, 3), ...flatRoof(6.2, 6.2, 6.25, 'deck-garden', TRIM, 0.32),
      mass(4.7, 3.7, 4.7, WALL('plain'), 6.3, 0.34), ...band(4.7, 6.8, 2.9, 2), ...flatRoof(4.8, 4.8, 9.95, 'deck-pavers', TRIM, 0.3), mass(3.4, 2.2, 3.4, WALL('plain'), 10.0, 0.26), ...band(3.4, 10.4, 1.5, 1), cornice(3.7, 3.7, 12.1, 0.26), ...hipRoof(3.6, 3.6, 2.5, 12.36, TOP('roof-scale')), ...finial(14.7, 0.26),
      panel(0, 3.24, 0, 0.05, 2.0, 1.7, 'door-lobby'), ...panels([FRONT], () => 3.24, [-2.05, 2.05], [0.4], 1.6, 1.25, 'goods-bakery'), ...panels([LEFT, RIGHT, BACK], () => 3.24, [0], [0.4], 4.4, 1.25, 'win-ribbon'), ...place(awning(6.0, 0.28, 0.14, 11), 0, 1.98, 3.2),
      ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => ({ geo: puff(0.42, 1, 0), at: [x * 2.65, 6.3, z * 2.65] as Pt, color: MAT.LEAF })),
    ], 2),
    // Rounded tower with ring balconies and a glass dome.
    build([
      { geo: walls(ring(3.2, 12), 2.1), ...WALL('wall-stone') }, { geo: walls(ring(3.35, 12), 0.24, true), at: [0, 2.05, 0], ...TRIM }, ...Array.from({ length: 12 }, (_, i) => panel((i * Math.PI) / 6, 3.23, 0, i ? 0.4 : 0.04, i ? 1.3 : 1.55, i ? 1.3 : 1.75, i ? (i % 2 ? 'goods-market' : 'win-ribbon') : 'door-lobby')),
      { geo: walls(ring(2.6, 12), 9.6), at: [0, 2.2, 0], ...WALL('plain') }, ...Array.from({ length: 12 }, (_, i) => [2.7, 5.9, 9.1].map((y) => panel((i * Math.PI) / 6, 2.63, 0, y, 1.14, 2.5, 'win-grid'))).flat(),
      ...[5.35, 8.55, 11.7].map((y, i) => ({ geo: walls(ring(i === 2 ? 3.0 : 2.95, 12), 0.38, true), at: [0, y, 0] as Pt, ...(i === 2 ? TRIM : ACCENT) })), { geo: walls(ring(1.95, 10), 0.8), at: [0, 12.08, 0], ...WALL('plain') },
      ...place(gores([[2.1, 0], [1.75, 0.85], [1.0, 1.55], [0, 1.8]], 10, ACCENT, TRIM), 0, 12.85, 0), ...finial(14.55, 0.26),
    ], 2),
  ];
};

export const BUILDINGS: FamilyModels = {
  kiosk: kiosks, cottage: cottages, townhouse: townhouses, shop: shops, cafe: cafes, apartment: apartments, office: offices, tower: towers,
};
