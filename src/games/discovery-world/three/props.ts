import * as THREE from 'three';
import { Sculpture, turned, type Paint, type PartOptions, type ProfilePoint, type Surface, type Vec3 } from './craft';

const INK = '#33201A';

/** Plump toy heart about two radii wide, bulging towards the viewer. */
export function heartShape(radius: number, segments = 18): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ax = Math.abs(x);
    const pinch = y < 0 ? 1 + y * 0.34 : 1;
    pos.setXYZ(i, x * 1.08 * pinch * radius, (y + ax * (0.86 - ax * 0.42) - 0.16) * radius, pos.getZ(i) * 0.68 * radius);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface FaceOptions {
  at: Vec3;
  /** Distance between the eyes is about 0.9 of this. */
  size: number;
  turn?: Vec3;
  mouth?: 'smile' | 'open' | 'none';
  cheeks?: string;
  /** Use the host's surface, so the face adds no draw call. */
  surface?: Surface;
  /** Radius of the ball the face sits on, so eyes and cheeks follow its curve. */
  round?: number;
}

/** Two shiny eyes, a mouth and rosy cheeks, so organs and snacks look like friends. */
export function addFace(s: Sculpture, { at, size, turn = [0, 0, 0], mouth = 'smile', cheeks = '#F2948A', surface = 'dull', round }: FaceOptions): void {
  const basis = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn));
  const place = (x: number, y: number, z: number): Vec3 => {
    const sink = round ? round - Math.sqrt(Math.max(0, round ** 2 - (x * x + y * y) * size ** 2)) : 0;
    const v = new THREE.Vector3(x * size, y * size, z * size - sink).applyMatrix4(basis);
    return [at[0] + v.x, at[1] + v.y, at[2] + v.z];
  };
  const part = (x: number, y: number, z: number, scale: Vec3): PartOptions => ({
    at: place(x, y, z),
    turn,
    size: scale,
    surface,
    shade: 0,
    tiny: true,
  });
  for (const side of [-1, 1]) {
    s.ball(0.15 * size, INK, { ...part(side * 0.44, 0.12, 0, [0.88, 1.12, 0.4]), segments: 9 });
    s.ball(0.052 * size, '#FFFFFF', { ...part(side * 0.44 - 0.045, 0.19, 0.055, [1, 1, 0.4]), segments: 6 });
    s.ball(0.12 * size, cheeks, { ...part(side * 0.72, -0.12, -0.05, [1.15, 0.8, 0.3]), segments: 8 });
  }
  if (mouth === 'smile') s.hoop(0.17 * size, 0.035 * size, INK, { ...part(0, 0.02, 0.01, [1, 1, 0.6]), turn: [turn[0], turn[1], turn[2] + Math.PI * 1.12], arc: Math.PI * 0.76, segments: 8 });
  if (mouth === 'open') {
    s.ball(0.16 * size, '#8E2A25', { ...part(0, -0.13, 0, [1, 0.9, 0.35]), segments: 9 });
    s.ball(0.09 * size, '#F08080', { ...part(0, -0.2, 0.03, [1, 0.6, 0.35]), segments: 7 });
  }
}

const APPLE: ProfilePoint[] = [[0.03, -0.86], [0.38, -0.98], [0.8, -0.6], [1, 0.02], [0.96, 0.5], [0.68, 0.86], [0.3, 0.86], [0.02, 0.62]];
const scaled = (profile: readonly ProfilePoint[], r: number): ProfilePoint[] => profile.map(([x, y]) => [x * r, y * r] as const);

export function addApple(s: Sculpture, at: Vec3, r: number): void {
  s.add(turned(scaled(APPLE, r), 14), '#E0402F', { surface: 'gloss', at, shade: 0.28 });
  s.drum(r * 0.08, r * 0.1, r * 0.55, '#7A4A28', { at: [at[0], at[1] + r * 0.95, at[2]], turn: [0, 0, -0.15], segments: 6, tiny: true });
  s.ball(r * 0.36, '#55A83F', { at: [at[0] + r * 0.4, at[1] + r * 1.08, at[2]], size: [1.2, 0.32, 0.62], turn: [0, 0, 0.35], segments: 8, tiny: true });
}

/** Stands on its stalk, about four radii tall. */
export function addBroccoli(s: Sculpture, at: Vec3, r: number): void {
  s.drum(r * 0.62, r * 0.86, r * 2, '#A9D26A', { at: [at[0], at[1] + r, at[2]], segments: 10 });
  const tufts: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 2.9, 0, 1.15], [-0.95, 2.3, 0.3, 0.86], [0.95, 2.3, 0.3, 0.86], [-0.5, 2.4, -0.8, 0.86], [0.55, 2.4, -0.8, 0.86], [0, 2.3, 0.85, 0.78],
  ];
  tufts.forEach(([x, y, z, size], i) =>
    s.ball(r * size, i % 2 ? '#3E9A3C' : '#4BAE47', { at: [at[0] + x * r, at[1] + y * r, at[2] + z * r], segments: 8, shade: 0.32 })
  );
}

export function addCone(s: Sculpture, at: Vec3, h: number): void {
  const band = (from: number, to: number): [number, number, number] => [h * (0.34 - to * 0.27), h * (0.34 - from * 0.27), h * (to - from)];
  s.box([h * 0.86, h * 0.09, h * 0.86], '#D9541E', { at: [at[0], at[1] + h * 0.045, at[2]], tiny: true });
  for (const [from, to, paint] of [[0.06, 0.36, '#F26B2B'], [0.36, 0.56, '#FBF6EC'], [0.56, 1, '#F26B2B']] as const) {
    const [top, bottom, tall] = band(from, to);
    s.add(new THREE.CylinderGeometry(top, bottom, tall, 9, 1, true), paint, { at: [at[0], at[1] + h * (from + to) * 0.5, at[2]], shade: 0 });
  }
  s.ball(h * 0.075, '#F26B2B', { at: [at[0], at[1] + h, at[2]], segments: 7, tiny: true });
}

export const HAZARD = ['#F4C63D', '#3E4756'] as const;

/** Flat board with slanted warning stripes, facing +Z. */
export function addHazard(s: Sculpture, w: number, h: number, options: PartOptions & { stripes?: number; paint?: readonly [Paint, Paint] } = {}): void {
  const { stripes = Math.max(2, Math.round((w / h) * 1.1)), paint = HAZARD, ...place } = options;
  s.add(new THREE.PlaneGeometry(w, h), paint[0], { shade: 0, ...place });
  const position: number[] = [];
  const step = w / stripes;
  const lean = Math.min(h, step);
  for (let i = -1; i < stripes; i++) {
    const x = -w / 2 + i * step;
    let shape: Array<readonly [number, number]> = [[x, -h / 2], [x + step / 2, -h / 2], [x + step / 2 + lean, h / 2], [x + lean, h / 2]];
    for (const side of [-1, 1]) shape = trim(shape, side, w / 2);
    for (let k = 1; k < shape.length - 1; k++) for (const [px, py] of [shape[0], shape[k], shape[k + 1]]) position.push(px, py, 0.004);
  }
  const bars = new THREE.BufferGeometry();
  bars.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  bars.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  bars.computeVertexNormals();
  s.add(bars, paint[1], { shade: 0, ...place });
}

/** Keeps the part of a flat shape where side * x is at most `limit`. */
function trim(shape: ReadonlyArray<readonly [number, number]>, side: number, limit: number): Array<readonly [number, number]> {
  const kept: Array<readonly [number, number]> = [];
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const da = limit - side * a[0];
    const db = limit - side * b[0];
    if (da >= 0) kept.push(a);
    if (da * db < 0) kept.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
  });
  return kept;
}

/** Lattice between two points: straight rails with a zigzag of slats, like a crane's mast. */
export function addLattice(s: Sculpture, length: number, half: number, bays: number, rail: Paint, slat: Paint, options: PartOptions = {}): void {
  const basis = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(options.turn ?? [0, 0, 0])));
  const origin = new THREE.Vector3(...(options.at ?? [0, 0, 0]));
  const bar = (x: number, y: number, z: number, size: Vec3, lean: number, about: 'x' | 'z', paint: Paint, tiny: boolean): void => {
    const place = new THREE.Matrix4().makeRotationFromEuler(about === 'z' ? new THREE.Euler(0, 0, lean) : new THREE.Euler(lean, 0, 0)).premultiply(basis);
    const turn = new THREE.Euler().setFromRotationMatrix(place);
    const spot = new THREE.Vector3(x, y, z).applyMatrix4(basis).add(origin);
    s.add(new THREE.BoxGeometry(...size), paint, { ...options, at: [spot.x, spot.y, spot.z], turn: [turn.x, turn.y, turn.z], tiny, shade: 0 });
  };
  const thick = half * 0.42;
  for (const x of [-half, half]) for (const z of [-half, half]) bar(x, 0, z, [thick, length, thick], 0, 'z', rail, false);
  const bay = length / bays;
  const reach = Math.hypot(bay, half * 2);
  const lean = Math.atan2(half * 2, bay);
  for (let i = 0; i < bays; i++) {
    const y = -length / 2 + (i + 0.5) * bay;
    const way = i % 2 ? 1 : -1;
    for (const side of [-half, half]) {
      bar(0, y, side, [thick * 0.62, reach, thick * 0.5], way * lean, 'z', slat, true);
      bar(side, y, 0, [thick * 0.5, reach, thick * 0.62], -way * lean, 'x', slat, true);
    }
  }
}

/** Puffy cloud built from flattened balls, flat side down. */
export function addCloud(s: Sculpture, at: Vec3, size: number, seed: number): void {
  const puffs: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 0.1, 0, 1], [0.95, -0.08, 0.1, 0.72], [-0.92, -0.06, -0.05, 0.76], [0.42, 0.42, -0.1, 0.62], [-0.4, 0.36, 0.1, 0.56],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    if (i === 4 && seed % 2) return;
    s.ball(size * r, '#FFFFFF', {
      at: [at[0] + x * size * 1.05, at[1] + y * size, at[2] + z * size],
      size: [1, 0.66, 0.8],
      segments: 9,
      shade: 0.16,
    });
  });
}

/** Smiling sun that looks towards +Z. It lights itself, so it looks the same in every world. */
export function addSun(s: Sculpture, at: Vec3, radius: number, segments = 18): void {
  const warm = new THREE.Color('#FFD04A');
  const rim = new THREE.Color('#F9A02E');
  s.ball(radius, (point, out) => out.lerpColors(rim, warm, THREE.MathUtils.smoothstep(point.z / radius + point.y / radius / 3, -0.1, 0.75)), {
    surface: 'lit', at, segments,
  });
  addFace(s, { at: [at[0], at[1] + radius * 0.055, at[2] + radius * 0.985], size: radius * 0.83, cheeks: '#F79A3C', surface: 'lit' });
}

export function addSunRays(s: Sculpture, radius: number): Sculpture {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const long = i % 2 === 0;
    const r = radius * (long ? 1.36 : 1.25);
    s.drum(0, radius * 0.17, radius * (long ? 0.55 : 0.33), long ? '#F79A2A' : '#FFDB70', {
      surface: 'lit', at: [Math.sin(a) * r, Math.cos(a) * r, 0], turn: [0, 0, -a], segments: 6,
    });
  }
  return s;
}

const DEEP = new THREE.Color('#0E1A33');
const VIOLET = new THREE.Color('#2C2760');
const TEAL = new THREE.Color('#12465A');

/** Night sky seen from inside: soft clouds of colour with stars in front, all one mesh. */
export function addSpaceDome(s: Sculpture, radius: number, stars: number): void {
  const dome = new THREE.SphereGeometry(radius, 24, 14);
  const index = dome.index!;
  for (let i = 0; i < index.count; i += 3) {
    const keep = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, keep);
  }
  s.add(
    dome,
    (point, out) => {
      const { x, y, z } = point.divideScalar(radius);
      const violet = Math.sin(x * 3.1 + z * 1.7 + 0.6) * Math.cos(y * 2.6 - z * 2.2);
      const teal = Math.sin(z * 2.7 - x * 1.4 + 2.2) * Math.cos(y * 3.3 + x * 1.9);
      out.copy(DEEP).lerp(VIOLET, Math.max(0, violet) * 0.9).lerp(TEAL, Math.max(0, teal) * 0.7);
    },
    { surface: 'lit' }
  );
  addStarField(s, radius * 0.9, stars, -0.97);
}

const STAR_COLOURS = ['#FFFFFF', '#FFF0B8', '#CFE6FF', '#FFD9E6'];

/** Four-pointed stars scattered over the inside of a dome, all in one mesh. */
export function addStarField(s: Sculpture, radius: number, count: number, lowest = -0.7): void {
  const noise = (i: number, k: number): number => {
    const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < count; i++) {
    const lon = noise(i, 1) * Math.PI * 2;
    const rise = lowest + noise(i, 2) * (0.95 - lowest);
    const flat = Math.sqrt(1 - rise * rise);
    const size = radius * (i % 7 === 0 ? 0.0115 : 0.003 + noise(i, 3) * 0.0035);
    s.add(i % 7 === 0 ? sparkle(size) : new THREE.CircleGeometry(size, 6), STAR_COLOURS[i % 4], {
      surface: 'lit',
      at: [Math.sin(lon) * flat * radius, rise * radius, Math.cos(lon) * flat * radius],
      facing: [0, 0, 0],
    });
  }
}

function sparkle(size: number): THREE.BufferGeometry {
  const shape = new THREE.CircleGeometry(size, 8);
  const pos = shape.attributes.position;
  for (let i = 2; i < pos.count; i += 2) pos.setXYZ(i, pos.getX(i) * 0.3, pos.getY(i) * 0.3, 0);
  return shape;
}
