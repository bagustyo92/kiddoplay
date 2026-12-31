import * as THREE from 'three';
import { tileUv, type AtlasTileId } from './atlas';

/**
 * Shared modelling kit. Every object in the city is built from these helpers, so the whole set
 * has one look: chunky, bevelled, painted wood and enamel.
 *
 * Conventions: 1 unit = 1 world unit, origin at the centre of the base, +Y up, +Z is the front.
 * A mesh must stay inside the footprint in `PROP_SPECS`.
 */
export const PAINT = {
  /** Keeps its own colour: tyres, glass, trunks, lamps. */
  FIXED: 0,
  /** Takes the object's random main colour. Give it a near-white `color`. */
  PRIMARY: 1,
  /** Takes the object's random second colour. Give it a near-white `color`. */
  ACCENT: 2,
} as const;
export type PaintRole = (typeof PAINT)[keyof typeof PAINT];

export interface ToyPart {
  geo: THREE.BufferGeometry;
  color?: number;
  paint?: PaintRole;
  /** Painted detail from the atlas, stretched once over each face. Default: plain. */
  tile?: AtlasTileId;
  at?: readonly [number, number, number];
  rot?: readonly [number, number, number];
  scale?: readonly [number, number, number];
}

/** One palette for fixed materials, so glass is the same glass everywhere. */
export const MAT = {
  WHITE: 0xffffff,
  CREAM: 0xfff3d9,
  RUBBER: 0x2b3238,
  STEEL: 0xaeb9c2,
  DARK_STEEL: 0x55626d,
  GLASS: 0x8fd3ee,
  GLASS_DEEP: 0x3f7fa6,
  LAMP: 0xffe9a3,
  LAMP_RED: 0xe5483a,
  WOOD: 0xc58a4e,
  WOOD_DARK: 0x8d5a33,
  LEAF: 0x5fb254,
  LEAF_LIGHT: 0x8ed062,
  LEAF_DARK: 0x3c8a4b,
  STONE: 0xcfc8b8,
  STONE_DARK: 0x9a968c,
  BRICK: 0xc9694c,
  WATER: 0x5cc4e6,
  GOLD: 0xffc63d,
  SKIN: 0xf6c9a0,
} as const;

/** Box with chamfered edges, sitting on y = 0. 44 triangles; use `plainBox` where edges never show. */
export function toyBox(w: number, h: number, d: number, bevel = Math.min(w, h, d) * 0.14): THREE.BufferGeometry {
  const x = w / 2, y = h / 2, z = d / 2, b = Math.min(bevel, x * 0.98, y * 0.98, z * 0.98);
  // Each cube corner becomes three points, one on each face that meets there.
  const pt = (sx: number, sy: number, sz: number, face: 0 | 1 | 2): THREE.Vector3 =>
    new THREE.Vector3(sx * (face === 0 ? x : x - b), sy * (face === 1 ? y : y - b) + y, sz * (face === 2 ? z : z - b));
  const out: number[] = [];
  const mid = new THREE.Vector3(0, y, 0), ab = new THREE.Vector3(), ac = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3): void => {
    ab.subVectors(q, p); ac.subVectors(r, p); ab.cross(ac);
    c.copy(p).add(q).add(r).divideScalar(3).sub(mid);
    const [q2, r2] = ab.dot(c) >= 0 ? [q, r] : [r, q];
    for (const v of [p, q2, r2]) out.push(v.x, v.y, v.z);
  };
  const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3): void => { tri(p, q, r); tri(p, r, s); };
  const S = [1, -1];
  for (const s of S) {
    quad(pt(s, 1, 1, 0), pt(s, 1, -1, 0), pt(s, -1, -1, 0), pt(s, -1, 1, 0));
    quad(pt(1, s, 1, 1), pt(1, s, -1, 1), pt(-1, s, -1, 1), pt(-1, s, 1, 1));
    quad(pt(1, 1, s, 2), pt(1, -1, s, 2), pt(-1, -1, s, 2), pt(-1, 1, s, 2));
    for (const t of S) {
      quad(pt(1, s, t, 1), pt(-1, s, t, 1), pt(-1, s, t, 2), pt(1, s, t, 2));
      quad(pt(s, 1, t, 0), pt(s, -1, t, 0), pt(s, -1, t, 2), pt(s, 1, t, 2));
      quad(pt(s, t, 1, 0), pt(s, t, -1, 0), pt(s, t, -1, 1), pt(s, t, 1, 1));
      for (const u of S) tri(pt(s, t, u, 0), pt(s, t, u, 1), pt(s, t, u, 2));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  geo.computeVertexNormals();
  return geo;
}

/** 12-triangle box sitting on y = 0. */
export function plainBox(w: number, h: number, d: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
}

/** Upright cylinder or cone frustum sitting on y = 0. */
export function post(rTop: number, rBottom: number, h: number, sides = 8, open = false): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(rTop, rBottom, h, sides, 1, open).translate(0, h / 2, 0);
}

/** Wheel standing on y = 0 with its axle along X. */
export function wheel(r: number, width: number, sides = 10): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, width, sides).rotateZ(Math.PI / 2).translate(0, r, 0);
}

/** Turned profile (radius, height pairs from bottom to top): vases, domes, cupcakes, puffs. */
export function turned(profile: ReadonlyArray<readonly [number, number]>, sides = 10): THREE.BufferGeometry {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
}

/** Rounded lump for foliage, clouds and frosting, sitting on y = 0. */
export function puff(r: number, squash = 0.86, detail: 0 | 1 = 1): THREE.BufferGeometry {
  return new THREE.IcosahedronGeometry(r, detail).scale(1, squash, 1).translate(0, r * squash, 0);
}

/** Gable roof: ridge along X, eaves at y = 0. */
export function gable(w: number, h: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
}

/** Flat outline pushed to a thickness, standing up and facing +Z. For stars, signs, awning edges. */
export function cutout(points: ReadonlyArray<readonly [number, number]>, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

export interface AssembleOptions {
  /** Baked shading: how dark the base gets, 0..1. Grounds the object without a shadow map. */
  groundShade?: number;
  /** Height over which the base shading fades out. */
  shadeHeight?: number;
  /** Smooth normals inside each part. Default false: crisp toy facets. */
  smooth?: boolean;
}

/**
 * Merges parts into one mesh with position, normal, uv, color and paint. All props share this
 * exact layout because they live in one BatchedMesh. Source geometries are disposed.
 */
export function assemble(parts: readonly ToyPart[], opts: AssembleOptions = {}): THREE.BufferGeometry {
  const { groundShade = 0.3, shadeHeight = 0.9, smooth = false } = opts;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], paint: number[] = [];
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (!smooth || !g.getAttribute('normal')) g.computeVertexNormals();
    m.compose(
      new THREE.Vector3(...(p.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]))),
      new THREE.Vector3(...(p.scale ?? [1, 1, 1])),
    );
    nm.getNormalMatrix(m);
    c.setHex(p.color ?? MAT.WHITE);
    const P = g.getAttribute('position'), N = g.getAttribute('normal');
    g.computeBoundingBox();
    const bb = g.boundingBox!, sx = bb.max.x - bb.min.x || 1, sy = bb.max.y - bb.min.y || 1, sz = bb.max.z - bb.min.z || 1;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      // Box projection: each face shows the tile once, upright, whichever way it points.
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      const fx = (v.x - bb.min.x) / sx, fy = (v.y - bb.min.y) / sy, fz = (v.z - bb.min.z) / sz;
      const [u, w] = ay > ax && ay > az ? [fx, 1 - fz] : ax > az ? [n.x > 0 ? 1 - fz : fz, fy] : [n.z > 0 ? fx : 1 - fx, fy];
      uv.push(...tileUv(p.tile ?? 'plain', u, w));
      v.applyMatrix4(m); n.applyMatrix3(nm).normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
      const k = 1 - groundShade * (1 - Math.min(1, Math.max(0, v.y / shadeHeight))) ** 2;
      col.push(c.r * k, c.g * k, c.b * k);
      paint.push(p.paint ?? PAINT.FIXED);
    }
    if (g !== p.geo) g.dispose();
    p.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  const set = (name: string, data: number[], size: number): void => { out.setAttribute(name, new THREE.Float32BufferAttribute(data, size)); };
  set('position', pos, 3); set('normal', nor, 3); set('uv', uv, 2); set('color', col, 3); set('paint', paint, 1);
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

export const triangleCount = (g: THREE.BufferGeometry): number => g.getAttribute('position').count / 3;
