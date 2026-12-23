import * as THREE from 'three';
import { getTheme, subscribeTheme } from '../../../ui/theme';
import type { DisposalRegistry } from './shared';

/**
 * Every prop in the worlds is carved from many small parts and folded into one mesh per surface,
 * so a detailed toy costs one to three draw calls. Colour lives in the vertices, which lets a
 * whole scene share three surfaces and three shaders.
 */
export type Surface = 'dull' | 'gloss' | 'lit';
export type Vec3 = readonly [number, number, number];
export type Paint = THREE.ColorRepresentation | ((point: THREE.Vector3, out: THREE.Color) => void);

export interface PartOptions {
  at?: Vec3;
  turn?: Vec3;
  /** Turns the front (+Z) towards this point instead of using `turn`. */
  facing?: Vec3;
  size?: Vec3;
  surface?: Surface;
  /** How much darker the foot of the part is than its top, as if brushed on. */
  shade?: number;
  /** Small parts skip the shadow pass and the softened edges nobody would see. */
  tiny?: boolean;
  /** Part of the shared picture to wear, as [left, bottom, right, top]. Plain parts wear its white corner. */
  picture?: Region;
}
export type Region = readonly [number, number, number, number];
export const WHOLE: Region = [0, 0, 1, 1];
const WHITE_CORNER = 0.003;

export class ToyPaints {
  readonly dull: THREE.MeshLambertMaterial;
  readonly gloss: THREE.MeshStandardMaterial;
  readonly lit: THREE.MeshBasicMaterial;
  private readonly blank: THREE.DataTexture;

  constructor(private readonly disposal: DisposalRegistry) {
    // Plain parts sample a white pixel, so plain and pictured surfaces share one shader.
    this.blank = disposal.trackTex(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1));
    this.blank.needsUpdate = true;
    this.dull = this.pictured(this.blank);
    this.gloss = disposal.trackMat(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0 })
    );
    this.lit = disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true }));
  }

  pictured(map: THREE.Texture): THREE.MeshLambertMaterial {
    return this.disposal.trackMat(new THREE.MeshLambertMaterial({ vertexColors: true, map }));
  }

  /** See-through surface; the picture's own alpha says how clear each spot is. */
  clear(map: THREE.Texture | null = null, opacity = 1): THREE.MeshLambertMaterial {
    return this.disposal.trackMat(
      new THREE.MeshLambertMaterial({
        vertexColors: true,
        map: map ?? this.blank,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
  }
}

/** Box with softened edges for the vertex price of a plain one: normals blend across the bevel. */
function softBox(w: number, h: number, d: number, bevel = Math.min(w, h, d) * 0.18): THREE.BufferGeometry {
  const half: Vec3 = [w / 2, h / 2, d / 2];
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const corner = (sx: number, sy: number, sz: number, axis: number): number =>
    ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + axis;
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1])
        for (let axis = 0; axis < 3; axis++) {
          const s = [sx, sy, sz];
          position.push(...s.map((v, i) => v * (i === axis ? half[i] : half[i] - bevel)));
          normal.push(...s.map((v, i) => (i === axis ? v : 0)));
          uv.push(axis === 0 ? (sx * -sz + 1) / 2 : (sx + 1) / 2, axis === 1 ? (1 - sz) / 2 : (sy + 1) / 2);
        }
  const index: number[] = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const face = (...ids: number[]): void => {
    ids.forEach((id, i) => v[i].fromArray(position, id * 3));
    const outward = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).dot(v[0]) > 0;
    const loop = outward ? ids : [...ids].reverse();
    for (let i = 1; i < loop.length - 1; i++) index.push(loop[0], loop[i], loop[i + 1]);
  };
  const ends = [-1, 1];
  for (const s of ends) {
    face(corner(s, -1, -1, 0), corner(s, 1, -1, 0), corner(s, 1, 1, 0), corner(s, -1, 1, 0));
    face(corner(-1, s, -1, 1), corner(1, s, -1, 1), corner(1, s, 1, 1), corner(-1, s, 1, 1));
    face(corner(-1, -1, s, 2), corner(1, -1, s, 2), corner(1, 1, s, 2), corner(-1, 1, s, 2));
    for (const t of ends) {
      face(corner(-1, s, t, 1), corner(1, s, t, 1), corner(1, s, t, 2), corner(-1, s, t, 2));
      face(corner(s, -1, t, 0), corner(s, 1, t, 0), corner(s, 1, t, 2), corner(s, -1, t, 2));
      face(corner(s, t, -1, 0), corner(s, t, 1, 0), corner(s, t, 1, 1), corner(s, t, -1, 1));
      for (const u of ends) face(corner(s, t, u, 0), corner(s, t, u, 1), corner(s, t, u, 2));
    }
  }
  return geometryFrom(position, normal, uv, index);
}

export type ProfilePoint = readonly [radius: number, height: number, normalOut?: number, normalUp?: number];

/** Shape turned on a lathe, bottom to top. The picture's middle faces the viewer (+Z). */
export function turned(profile: readonly ProfilePoint[], segments = 16): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const rows = profile.length;
  const slope = profile.map(([, , out, up], j) => {
    if (out !== undefined && up !== undefined) return [out, up];
    const a = profile[Math.max(0, j - 1)];
    const b = profile[Math.min(rows - 1, j + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  });
  for (let i = 0; i <= segments; i++) {
    const angle = Math.PI + (i / segments) * Math.PI * 2;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    profile.forEach(([r, y], j) => {
      position.push(r * sin, y, r * cos);
      normal.push(slope[j][0] * sin, slope[j][1], slope[j][0] * cos);
      uv.push(i / segments, j / (rows - 1));
    });
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j;
      const b = a + rows;
      if (profile[j][0] > 0) index.push(a, b, a + 1);
      if (profile[j + 1][0] > 0) index.push(b, b + 1, a + 1);
    }
  }
  return geometryFrom(position, normal, uv, index);
}

/** Cylinder or cone with a softened rim. */
export function drum(top: number, bottom: number, h: number, segments = 14, bevel = Math.min(top || bottom, bottom || top, h) * 0.16): THREE.BufferGeometry {
  const y = h / 2;
  const lean = (bottom - top) / Math.hypot(h, bottom - top);
  const out = Math.sqrt(1 - lean * lean);
  const profile: ProfilePoint[] = [];
  if (bottom > 0) profile.push([0, -y, 0, -1], [Math.max(0.0001, bottom - bevel), -y, 0, -1]);
  profile.push([bottom, -y + (bottom > 0 ? bevel : 0), out, lean], [top, y - (top > 0 ? bevel : 0), out, lean]);
  if (top > 0) profile.push([Math.max(0.0001, top - bevel), y, 0, 1], [0, y, 0, 1]);
  return turned(profile, segments);
}

export function starShape(radius: number, depth: number, points = 5, waist = 0.5): THREE.BufferGeometry {
  const position: number[] = [0, 0, depth, 0, 0, -depth];
  const count = points * 2;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * waist;
    position.push(Math.sin(angle) * r, Math.cos(angle) * r, 0);
  }
  const index: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = 2 + i;
    const b = 2 + ((i + 1) % count);
    index.push(0, b, a, 1, a, b);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setIndex(index);
  const flat = shape.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function geometryFrom(position: number[], normal: number[], uv: number[], index: number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

interface Part {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  paint: Paint;
  shade: number;
  tiny: boolean;
  picture?: Region;
}

const UP = new THREE.Vector3(0, 1, 0);
const spin = new THREE.Euler();
const turnQuat = new THREE.Quaternion();
const point = new THREE.Vector3();
const tint = new THREE.Color();

function placement({ at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], facing }: PartOptions): THREE.Matrix4 {
  const spot = new THREE.Vector3(...at);
  if (facing) turnQuat.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...facing), spot, UP));
  else turnQuat.setFromEuler(spin.set(...turn));
  return new THREE.Matrix4().compose(spot, turnQuat, new THREE.Vector3(...size));
}

/** Collects parts, then folds them into at most one mesh per surface. */
export class Sculpture {
  private readonly parts: Record<Surface, Part[]> = { dull: [], gloss: [], lit: [] };

  add(geometry: THREE.BufferGeometry, paint: Paint, options: PartOptions = {}): this {
    this.parts[options.surface ?? 'dull'].push({
      geometry,
      matrix: placement(options),
      paint,
      shade: options.surface === 'lit' ? 0 : (options.shade ?? 0.12),
      tiny: options.tiny ?? false,
      picture: options.picture,
    });
    return this;
  }

  box(size: Vec3, paint: Paint, options: PartOptions & { bevel?: number } = {}): this {
    return this.add(options.tiny ? new THREE.BoxGeometry(...size) : softBox(size[0], size[1], size[2], options.bevel), paint, options);
  }

  ball(radius: number, paint: Paint, options: PartOptions & { segments?: number } = {}): this {
    const n = options.segments ?? 12;
    return this.add(new THREE.SphereGeometry(radius, n, Math.max(4, Math.round(n * 0.7))), paint, options);
  }

  drum(top: number, bottom: number, h: number, paint: Paint, options: PartOptions & { segments?: number } = {}): this {
    return this.add(options.tiny ? new THREE.CylinderGeometry(top, bottom, h, options.segments ?? 12) : drum(top, bottom, h, options.segments), paint, options);
  }

  pill(radius: number, length: number, paint: Paint, options: PartOptions & { segments?: number } = {}): this {
    return this.add(new THREE.CapsuleGeometry(radius, length, 3, options.segments ?? 10), paint, options);
  }

  hoop(radius: number, tube: number, paint: Paint, options: PartOptions & { segments?: number; arc?: number } = {}): this {
    const n = options.segments ?? 24;
    return this.add(new THREE.TorusGeometry(radius, tube, 5, n, options.arc), paint, options);
  }

  build(
    disposal: DisposalRegistry,
    paints: ToyPaints,
    { cast = true, receive = false, dull = paints.dull }: { cast?: boolean; receive?: boolean; dull?: THREE.Material } = {}
  ): THREE.Group {
    const group = new THREE.Group();
    const surfaces: Record<Surface, THREE.Material> = { dull, gloss: paints.gloss, lit: paints.lit };
    for (const surface of Object.keys(surfaces) as Surface[]) {
      const parts = this.parts[surface];
      if (parts.length === 0) continue;
      parts.sort((a, b) => Number(a.tiny) - Number(b.tiny));
      const { geometry, castCount } = fold(parts);
      const mesh = new THREE.Mesh(disposal.trackGeo(geometry), surfaces[surface]);
      mesh.castShadow = cast && surface !== 'lit' && castCount > 0;
      mesh.receiveShadow = receive && surface === 'dull';
      if (mesh.castShadow && castCount < geometry.index!.count) {
        mesh.onBeforeShadow = () => geometry.setDrawRange(0, castCount);
        mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
      }
      mesh.raycast = ignoreTaps;
      group.add(mesh);
    }
    return group;
  }
}

/** Finger targets are separate shapes, so the art can change without moving what a tap hits. */
const ignoreTaps = (): void => {};

export function skipTaps<T extends THREE.Object3D>(root: T): T {
  root.traverse((child) => {
    child.raycast = ignoreTaps;
  });
  return root;
}

let tapSkin: THREE.MeshBasicMaterial | null = null;

/** Invisible shape that only a tap can find. It is never drawn, so it costs nothing per frame. */
export function tapTarget(disposal: DisposalRegistry, ...parts: Array<[THREE.BufferGeometry, PartOptions?]>): THREE.Mesh {
  tapSkin ??= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const { geometry } = fold(
    parts.map(([geo, options = {}]) => ({ geometry: geo, matrix: placement(options), paint: 0, shade: 0, tiny: false }))
  );
  const mesh = new THREE.Mesh(disposal.trackGeo(geometry), tapSkin);
  mesh.visible = false;
  return mesh;
}

function fold(parts: readonly Part[]): { geometry: THREE.BufferGeometry; castCount: number } {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of parts) {
    vertices += geometry.attributes.position.count;
    indices += geometry.index?.count ?? geometry.attributes.position.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const color = new Float32Array(vertices * 3);
  const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const normalMatrix = new THREE.Matrix3();
  let at = 0;
  let next = 0;
  let castCount = 0;
  for (const { geometry, matrix, paint, shade, tiny, picture } of parts) {
    const pos = geometry.attributes.position;
    const nor = geometry.attributes.normal;
    const tex = geometry.attributes.uv;
    const plain = typeof paint === 'function' ? null : new THREE.Color(paint);
    normalMatrix.getNormalMatrix(matrix);
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(matrix).toArray(position, (at + i) * 3);
      low = Math.min(low, point.y);
      high = Math.max(high, point.y);
    }
    for (let i = 0; i < pos.count; i++) {
      if (plain) tint.copy(plain);
      else (paint as (p: THREE.Vector3, out: THREE.Color) => void)(point.fromBufferAttribute(pos, i), tint);
      const depth = high > low ? Math.max(0, (high - position[(at + i) * 3 + 1]) / (high - low)) : 0;
      tint.multiplyScalar(1 - shade * depth ** 1.5).toArray(color, (at + i) * 3);
      point.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize().toArray(normal, (at + i) * 3);
      uv[(at + i) * 2] = picture ? picture[0] + (picture[2] - picture[0]) * tex.getX(i) : WHITE_CORNER;
      uv[(at + i) * 2 + 1] = picture ? picture[1] + (picture[3] - picture[1]) * tex.getY(i) : WHITE_CORNER;
    }
    const count = geometry.index?.count ?? pos.count;
    const flipped = matrix.determinant() < 0;
    for (let i = 0; i < count; i += 3) {
      for (const k of flipped ? [0, 2, 1] : [0, 1, 2]) {
        index[next++] = at + (geometry.index ? geometry.index.getX(i + k) : i + k);
      }
    }
    if (!tiny) castCount = next;
    at += pos.count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return { geometry, castCount };
}

/** Gives a plain geometry the white vertex colours the shared surfaces expect. */
export function whitened<T extends THREE.BufferGeometry>(geometry: T): T {
  const count = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  return geometry;
}

/** Paints once on a canvas and hands it to the graphics card. */
export function painted(
  disposal: DisposalRegistry,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = disposal.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Runs now and again whenever the bedtime theme is switched, until the scene is left. */
export function followTheme(disposal: DisposalRegistry, apply: (night: boolean) => void): void {
  apply(getTheme() === 'dark');
  disposal.onDispose(subscribeTheme((mode) => apply(mode === 'dark')));
}

export const wantsCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
