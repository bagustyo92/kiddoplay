import * as THREE from 'three';
import { getPropGeometries } from './art';
import { RENDER_ORDER, createPropMaterial } from './art/propMaterial';
import type { DisposalRegistry } from './assets';
import { PROP_SPECS } from './catalog';
import { MAX_MOVING_PROPS, type CosmoGulpChapterId, type PropArchetypeId, type PropInstance } from './types';

/** Extra slots above MAX_MOVING_PROPS: pickups, which the renderer spins, and bonus props. */
const MOVING_CAPACITY = MAX_MOVING_PROPS + 40;
/** Props the engine may append mid-stage. */
const APPEND_ROOM = 192;
/** Loaded for every stage because city events can drop them. */
const BONUS_IDS: readonly PropArchetypeId[] = [
  'toy-ball', 'gift-box', 'toy-block', 'cupcake', 'pinata', 'duck', 'peg-figure',
  'golden-relic', 'power-magnet', 'power-turbo', 'star-crate',
];

/** Rows of the data textures. Any multiple of 4 works: the shader reads the width from the texture. */
const RESTING_TEX_WIDTH = 2048;
/** A prop smaller than this on screen (CSS pixels) is hidden, and shown again above the second value. */
const HIDE_PX = 4.8;
const SHOW_PX = 5.8;
/** Far models take over below this size on screen, and give way again a little above it. */
const farPx = (size: number): number => Math.min(92, Math.max(36, 20 + size * 18));
const FAR_HYSTERESIS = 1.14;
/** Detail kept in a far model, as a share of the object's largest side. Small things switch at fewer pixels, so they can lose more. */
const farGrain = (size: number): number => (size < 1.7 ? 0.17 : 0.1) * size;
/** Only things this tall can block the view of the hole. */
const DUCK_MIN_HEIGHT = 2;
const DUCK_MIN = 0.14;
export const SHADOW_Y = 0.016;

/** Fields of BatchedMesh (three r187) that have no public accessor. */
export interface BatchInternals {
  _matricesTexture: THREE.DataTexture;
  _indirectTexture: THREE.DataTexture;
  _colorsTexture: THREE.DataTexture | null;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _v4 = new THREE.Vector4();
const _frustum = new THREE.Frustum();
const _viewProj = new THREE.Matrix4();

const isPickup = (p: PropInstance): boolean => p.behavior === 'relic' || p.behavior === 'powerup';

/**
 * Marks part of a data texture for upload. The first upload must be the whole texture, because
 * three would otherwise allocate it and fill only the marked part.
 */
export function touch(tex: THREE.DataTexture, start: number, count: number): void {
  if (tex.userData.live) tex.addUpdateRange(start, count);
  tex.needsUpdate = true;
}

export function dataTexture(data: Float32Array | Uint32Array, width: number, height: number): THREE.DataTexture {
  const integer = data instanceof Uint32Array;
  const tex = new THREE.DataTexture(
    data as Float32Array<ArrayBuffer>, width, height,
    integer ? THREE.RedIntegerFormat : THREE.RGBAFormat,
    integer ? THREE.UnsignedIntType : THREE.FloatType,
  );
  tex.onUpdate = () => { tex.userData.live = true; };
  tex.needsUpdate = true;
  return tex;
}

const farModels = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** Share of its surface a part must keep in the far model. */
const FAR_MIN_AREA = 0.6;

function areaOf(P: ArrayLike<number>, tris: readonly number[]): number {
  let sum = 0;
  for (const t of tris) {
    const i = t * 9;
    const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2];
    const bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
    sum += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  }
  return sum;
}

/** Snaps one connected part to a grid. Returns the triangles left (their corners go to `moved`), or null for a part smaller than a cell. */
function clusterPart(P: ArrayLike<number>, tris: readonly number[], grain: number, moved: Float32Array): number[] | null {
  const lo = [0, 0, 0], size = [0, 0, 0], steps = [0, 0, 0], keep: number[] = [];
  for (let a = 0; a < 3; a++) {
    let min = Infinity, max = -Infinity;
    for (const t of tris) for (let c = 0; c < 3; c++) {
      const x = P[(t * 3 + c) * 3 + a];
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    lo[a] = min;
    size[a] = max - min;
    steps[a] = Math.min(63, Math.round(size[a] / grain));
  }
  const flat = steps.filter((n) => n === 0).length;
  if (flat === 3) return null;
  // A pole is thin both ways and would vanish, so it keeps four sides. A board may go flat.
  if (flat === 2) for (let a = 0; a < 3; a++) steps[a] = Math.max(1, steps[a]);
  const nodes = new Map<number, { sum: number[]; min: number[]; max: number[]; n: number }>();
  const nodeOf = (v: number): number => {
    let key = 0;
    for (let a = 0; a < 3; a++) {
      const at = steps[a] === 0 || size[a] === 0 ? 0 : Math.round(((P[v * 3 + a] - lo[a]) / size[a]) * steps[a]);
      key = key * 64 + at;
    }
    return key;
  };
  for (const t of tris) for (let c = 0; c < 3; c++) {
    const v = t * 3 + c, key = nodeOf(v);
    let n = nodes.get(key);
    if (!n) nodes.set(key, (n = { sum: [0, 0, 0], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], n: 0 }));
    n.n++;
    for (let a = 0; a < 3; a++) {
      const x = P[v * 3 + a];
      n.sum[a] += x;
      n.min[a] = Math.min(n.min[a], x);
      n.max[a] = Math.max(n.max[a], x);
    }
  }
  const seen = new Set<string>();
  for (const t of tris) {
    const k = [nodeOf(t * 3), nodeOf(t * 3 + 1), nodeOf(t * 3 + 2)];
    if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
    const turn = k.indexOf(Math.min(...k)), id = `${k[turn]},${k[(turn + 1) % 3]},${k[(turn + 2) % 3]}`;
    if (seen.has(id)) continue;
    seen.add(id);
    keep.push(t);
    for (let c = 0; c < 3; c++) {
      const n = nodes.get(k[c])!;
      for (let a = 0; a < 3; a++) {
        // Corners on the outside keep their full reach, so the object does not shrink.
        const step = a === 0 ? Math.floor(k[c] / 4096) : a === 1 ? Math.floor(k[c] / 64) % 64 : k[c] % 64;
        moved[(t * 3 + c) * 3 + a] = steps[a] > 0 && step === 0 ? n.min[a] : steps[a] > 0 && step === steps[a] ? n.max[a] : n.sum[a] / n.n;
      }
    }
  }
  return keep;
}

/**
 * Cheap stand-in for a model seen from far away, built once per session. Each connected part has
 * its corners gathered on a coarse grid of its own: bevels, extra sides and specks disappear, while
 * the outline, colours, paint roles and painted tiles stay. Returns the model itself when that
 * would not save much.
 */
export function getFarModel(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const cached = farModels.get(geo);
  if (cached) return cached;
  const P = geo.getAttribute('position').array, count = P.length / 3;
  geo.boundingBox ?? geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const grain = farGrain(Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z));

  // Parts: triangles that share a corner position.
  const parent = Int32Array.from({ length: count / 3 }, (_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const firstAt = new Map<string, number>();
  for (let v = 0; v < count; v++) {
    const key = `${Math.round(P[v * 3] * 500)},${Math.round(P[v * 3 + 1] * 500)},${Math.round(P[v * 3 + 2] * 500)}`;
    const tri = Math.floor(v / 3), other = firstAt.get(key);
    if (other === undefined) firstAt.set(key, tri);
    else parent[root(tri)] = root(other);
  }
  const parts = new Map<number, number[]>();
  for (let t = 0; t < count / 3; t++) {
    const k = root(t), list = parts.get(k);
    if (list) list.push(t);
    else parts.set(k, [t]);
  }

  const moved = Float32Array.from(P), keep: number[] = [];
  for (const tris of parts.values()) {
    const area = areaOf(P, tris);
    // A bent pole or a leg frame is thinner than the grid and would melt away, so the grid gets finer until the part survives.
    let kept: number[] | null = null;
    for (let g = grain; g > grain * 0.2 && !kept; g /= 2) {
      const tried = clusterPart(P, tris, g, moved);
      if (!tried) kept = [];
      else if (tried.length < tris.length && areaOf(moved, tried) > area * FAR_MIN_AREA) kept = tried;
    }
    if (!kept) {
      for (const t of tris) for (let k = t * 9; k < t * 9 + 9; k++) moved[k] = P[k];
      kept = tris;
    }
    for (const t of kept) keep.push(t);
  }

  let out = geo;
  if (keep.length > 0 && keep.length < (count / 3) * 0.75) {
    out = new THREE.BufferGeometry();
    for (const name of Object.keys(geo.attributes)) {
      const src = name === 'position' ? moved : geo.getAttribute(name).array, n = geo.getAttribute(name).itemSize * 3;
      const data = new Float32Array(keep.length * n);
      keep.forEach((t, i) => { for (let k = 0; k < n; k++) data[i * n + k] = src[t * n + k]; });
      out.setAttribute(name, new THREE.BufferAttribute(data, n / 3));
    }
    out.computeVertexNormals();
    out.userData.sharedPool = true;
  }
  farModels.set(geo, out);
  return out;
}

/** One BatchedMesh with data textures laid out so a frame's changes fit in one or two uploads. */
class Batch {
  readonly mesh: THREE.BatchedMesh;
  readonly matrices: THREE.DataTexture;
  readonly indirect: THREE.DataTexture;
  /** halfX, halfZ, height, roundness of each instance, for its ground shadow. */
  readonly footprints: THREE.DataTexture;
  private readonly colors: THREE.DataTexture;
  private readonly geoIds: Map<string, Array<{ near: number; far: number }>>;
  private readonly models: Array<{ near: number; far: number }> = [];
  private readonly isFar: Uint8Array;
  readonly visible: Uint8Array;
  visibleCount = 0;
  private visibilityDirty = true;

  constructor(
    capacity: number,
    geometries: ReadonlyMap<string, readonly THREE.BufferGeometry[]>,
    material: THREE.Material,
    texWidth: number,
  ) {
    let verts = 0;
    const farOf = (id: string, g: THREE.BufferGeometry): THREE.BufferGeometry => {
      const family = PROP_SPECS[id as PropArchetypeId].family;
      return family === 'building' || family === 'landmark' ? g : getFarModel(g);
    };
    for (const [id, list] of geometries) for (const g of list) {
      const far = farOf(id, g);
      verts += g.getAttribute('position').count + (far === g ? 0 : far.getAttribute('position').count);
    }
    this.mesh = new THREE.BatchedMesh(capacity, Math.max(3, verts), 0, material);
    this.mesh.perObjectFrustumCulled = false;
    this.mesh.sortObjects = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = RENDER_ORDER.PROPS;
    this.mesh.matrixAutoUpdate = false;

    const inner = this.mesh as unknown as BatchInternals;
    inner._matricesTexture.dispose();
    inner._indirectTexture.dispose();
    const rows = Math.ceil((capacity * 4) / texWidth);
    this.matrices = inner._matricesTexture = dataTexture(new Float32Array(texWidth * rows * 4), texWidth, rows);
    this.indirect = inner._indirectTexture = dataTexture(new Uint32Array(capacity), capacity, 1);
    this.colors = inner._colorsTexture = dataTexture(new Float32Array(capacity * 4).fill(1), capacity, 1);
    this.colors.colorSpace = THREE.ColorManagement.workingColorSpace;
    this.footprints = dataTexture(new Float32Array(capacity * 4), capacity, 1);

    this.geoIds = new Map();
    for (const [id, list] of geometries) {
      this.geoIds.set(id, list.map((g) => {
        const near = this.mesh.addGeometry(g), far = farOf(id, g);
        return { near, far: far === g ? near : this.mesh.addGeometry(far) };
      }));
    }
    this.isFar = new Uint8Array(capacity);
    this.visible = new Uint8Array(capacity);
  }

  /** Reserves the next slot, hidden until shown. */
  addSlot(): number {
    const slot = this.mesh.addInstance(0);
    this.mesh.setVisibleAt(slot, false);
    this.mesh.setMatrixAt(slot, _m.makeScale(0, 0, 0));
    return slot;
  }

  dress(slot: number, p: PropInstance): void {
    const ids = this.geoIds.get(p.archetype) ?? this.geoIds.get(BONUS_IDS[0])!;
    this.models[slot] = ids[Math.abs(p.variant) % ids.length];
    this.mesh.setGeometryIdAt(slot, this.isFar[slot] ? this.models[slot].far : this.models[slot].near);
    this.visibilityDirty = true;
    _c.setHex(p.colorHex);
    _v4.set(_c.r, _c.g, _c.b, p.accentIndex).toArray(this.colors.image.data as Float32Array, slot * 4);
    touch(this.colors, slot * 4, 4);
    const spec = PROP_SPECS[p.archetype];
    const round = spec.family === 'nature' || spec.family === 'figure' || spec.family === 'pickup' ? 1 : 0.25;
    _v4.set(spec.halfX, spec.halfZ, spec.height, round).toArray(this.footprints.image.data as Float32Array, slot * 4);
    touch(this.footprints, slot * 4, 4);
  }

  write(slot: number, matrix: THREE.Matrix4): void {
    matrix.toArray(this.matrices.image.data as Float32Array, slot * 16);
  }

  show(slot: number, on: boolean): void {
    if ((this.visible[slot] === 1) === on) return;
    this.visible[slot] = on ? 1 : 0;
    this.visibleCount += on ? 1 : -1;
    this.mesh.setVisibleAt(slot, on);
    this.visibilityDirty = true;
  }

  /** Picks the full or the far model from the size on screen in CSS pixels. */
  detail(slot: number, px: number, size: number): void {
    const model = this.models[slot], limit = farPx(size);
    if (!model || model.near === model.far) return;
    const far = this.isFar[slot] === 1, next = far ? px < limit * FAR_HYSTERESIS : px < limit;
    if (far === next) return;
    this.isFar[slot] = next ? 1 : 0;
    this.mesh.setGeometryIdAt(slot, next ? model.far : model.near);
    this.visibilityDirty = true;
  }

  /** Call once per frame before drawing. three rebuilds the visible list and flags its texture itself. */
  commit(): void {
    if (this.visibilityDirty && this.indirect.userData.live) {
      // The range counts in RGBA texels, but this texture holds one integer per texel.
      this.indirect.addUpdateRange(0, Math.max(1, this.visibleCount) * 4);
    }
    this.visibilityDirty = false;
  }

  /** After a lost context every texture must be sent whole again. */
  invalidate(): void {
    for (const t of [this.matrices, this.indirect, this.colors, this.footprints]) {
      t.userData.live = false;
      t.clearUpdateRanges();
      t.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.dispose();
    this.footprints.dispose();
  }
}

/**
 * Ground shadows for one batch. Each quad looks its prop up in the batch's own data textures, so
 * shadows follow every prop, moving or not, without sending anything extra.
 */
function createShadowLayer(batch: Batch, uniforms: Record<string, THREE.IUniform>, registry: DisposalRegistry): THREE.Mesh {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      uMatrices: { value: batch.matrices },
      uIndirect: { value: batch.indirect },
      uFootprints: { value: batch.footprints },
    },
    vertexShader: /* glsl */ `
      uniform highp sampler2D uMatrices;
      uniform highp usampler2D uIndirect;
      uniform highp sampler2D uFootprints;
      uniform vec2 uLean;
      varying vec2 vP;
      varying vec2 vHalf;
      varying vec2 vShape;
      const float SOFT = 0.34;
      void main() {
        int id = int(texelFetch(uIndirect, ivec2(gl_InstanceID, 0), 0).r);
        int j = id * 4, w = textureSize(uMatrices, 0).x;
        ivec2 at = ivec2(j % w, j / w);
        vec4 ax = texelFetch(uMatrices, at, 0), ay = texelFetch(uMatrices, at + ivec2(1, 0), 0);
        vec4 az = texelFetch(uMatrices, at + ivec2(2, 0), 0), o = texelFetch(uMatrices, at + ivec2(3, 0), 0);
        vec4 foot = texelFetch(uFootprints, ivec2(id, 0), 0);
        float grow = length(ax.xyz), tall = foot.z * length(ay.xyz);
        // Lifted things get a wider, weaker shadow.
        float lift = clamp(o.y / 4.0, 0.0, 1.0);
        vec2 lean = uLean * min(tall, 9.0);
        vec2 dx = normalize(ax.xz + vec2(1e-5, 0.0)), dz = normalize(az.xz + vec2(0.0, 1e-5));
        vec2 stretch = abs(vec2(dot(lean, dx), dot(lean, dz))) * 0.5;
        vHalf = foot.xy * grow * (1.0 + lift * 0.4) + stretch;
        vShape = vec2(foot.w * min(vHalf.x, vHalf.y), (1.0 - 0.7 * lift) * step(0.05, grow) * step(-0.6, o.y));
        vP = position.xz * (vHalf + SOFT);
        vec2 g = o.xz + dx * vP.x + dz * vP.y + lean * 0.5;
        gl_Position = projectionMatrix * viewMatrix * vec4(g.x, ${SHADOW_Y.toFixed(3)}, g.y, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec4 uShade;
      varying vec2 vP;
      varying vec2 vHalf;
      varying vec2 vShape;
      void main() {
        vec2 q = abs(vP) - vHalf + vShape.x;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - vShape.x;
        float a = 1.0 - smoothstep(-0.3, 0.32, d);
        gl_FragColor = vec4(uShade.rgb, a * uShade.a * vShape.y);
      }`,
  });
  const mesh = new THREE.Mesh(registry.trackGeo(geo), registry.trackMat(mat));
  mesh.frustumCulled = false;
  mesh.renderOrder = RENDER_ORDER.SHADOW;
  // The batch is drawn first, so by now three has rebuilt its visible list.
  mesh.onBeforeRender = () => { geo.instanceCount = batch.visibleCount; };
  return mesh;
}

export interface PropView {
  camera: THREE.PerspectiveCamera;
  /** Screen height in CSS pixels. */
  viewHeight: number;
  /** The player's hole, which tall buildings must not cover. Null while it is away. */
  hole: { x: number; z: number; radius: number } | null;
}

/** Every prop in the city, in two draw calls plus one shadow layer each. */
export class PropBatches {
  private readonly resting: Batch;
  private readonly moving: Batch;
  private readonly shadowLayers: THREE.Mesh[];
  /** Prop index to moving slot, -1 when resting. */
  private readonly slotOf: Int16Array;
  private readonly freeSlots: number[] = [];
  private readonly usedSlots: number[] = [];
  private readonly propInSlot = new Int32Array(MOVING_CAPACITY).fill(-1);
  private readonly stamp = new Uint32Array(MOVING_CAPACITY);
  /** Resting slots run front to back, so nearer props hide the pixels behind them early. */
  private readonly restSlot: Int32Array;
  private readonly bounds: Float32Array;
  private readonly alive: Uint8Array;
  private readonly tiny: Uint8Array;
  /** Height factor of a building that ducks out of the way of the player's hole. */
  private readonly duck: Float32Array;
  private readonly tall: number[] = [];
  private readonly pickups: number[] = [];
  private readonly capacity: number;
  private known = 0;
  private frame = 0;
  private readonly shade = new THREE.Vector4(0.05, 0.16, 0.2, 0.3);
  shadowCount = 0;

  constructor(scene: THREE.Scene, props: readonly PropInstance[], chapter: CosmoGulpChapterId, registry: DisposalRegistry) {
    const ids = new Set<PropArchetypeId>(BONUS_IDS);
    for (const p of props) ids.add(p.archetype);
    const geometries = new Map<string, readonly THREE.BufferGeometry[]>();
    for (const id of ids) geometries.set(id, getPropGeometries(id, chapter));

    this.capacity = props.length + APPEND_ROOM;
    this.resting = new Batch(this.capacity, geometries, registry.trackMat(createPropMaterial()), RESTING_TEX_WIDTH);
    // Models have no underside, so anything that can tip over is drawn from both sides.
    this.moving = new Batch(MOVING_CAPACITY, geometries, registry.trackMat(createPropMaterial(true)), MOVING_CAPACITY * 4);
    this.slotOf = new Int16Array(this.capacity).fill(-1);
    this.restSlot = new Int32Array(this.capacity).fill(-1);
    this.bounds = new Float32Array(this.capacity * 5);
    this.alive = new Uint8Array(this.capacity);
    this.tiny = new Uint8Array(this.capacity);
    this.duck = new Float32Array(this.capacity).fill(1);
    for (let i = MOVING_CAPACITY - 1; i >= 0; i--) this.freeSlots.push(i);
    for (let i = 0; i < MOVING_CAPACITY; i++) this.moving.addSlot();

    const uniforms = { uLean: { value: new THREE.Vector2(0.2, -0.13) }, uShade: { value: this.shade } };
    this.shadowLayers = [this.resting, this.moving].map((b) => createShadowLayer(b, uniforms, registry));
    scene.add(this.moving.mesh, this.resting.mesh, ...this.shadowLayers);
    this.register(props);
  }

  setShadow(hex: number, strength: number): void {
    this.shade.set(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, strength);
  }

  invalidate(): void {
    this.resting.invalidate();
    this.moving.invalidate();
  }

  private register(props: readonly PropInstance[]): void {
    const fresh: number[] = [];
    const end = Math.min(props.length, this.capacity);
    for (let i = this.known; i < end; i++) fresh.push(i);
    fresh.sort((a, b) => props[b].z - props[a].z);
    for (const i of fresh) {
      const slot = this.resting.addSlot();
      this.restSlot[i] = slot;
      this.settle(props[i], i);
      if (isPickup(props[i])) this.pickups.push(i);
      else if (PROP_SPECS[props[i].archetype].height > DUCK_MIN_HEIGHT) this.tall.push(i);
    }
    this.known = end;
  }

  /** Copies a prop's final pose into the resting batch. */
  private settle(p: PropInstance, i: number): void {
    const slot = this.restSlot[i];
    const alive = p.state === 'swallowed' ? 0 : 1;
    // The engine may hand a spare object a new shape or colour before bringing it back.
    if (alive && !this.alive[i]) this.resting.dress(slot, p);
    this.alive[i] = alive;
    this.compose(p, i, 1, 0, 0);
    this.resting.write(slot, _m);
    touch(this.resting.matrices, slot * 16, 16);
    const spec = PROP_SPECS[p.archetype], h = spec.height * p.scale;
    // x, centre y, z, radius, largest side
    this.bounds.set([p.x, p.y + h / 2, p.z, Math.hypot(spec.halfX, spec.halfZ, spec.height / 2) * p.scale, Math.max(h, spec.halfX * 2, spec.halfZ * 2)], i * 5);
  }

  private compose(p: PropInstance, i: number, alpha: number, time: number, spin: number): void {
    let turn = p.yaw - p.prevYaw;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    let yaw = p.prevYaw + turn * alpha, y = p.y, tiltX = p.tiltX, tiltZ = p.tiltZ;
    let sx = p.scale, sy = p.scale * p.scaleY * this.duck[i];
    if (spin > 0 && p.state === 'sleeping') {
      y += 0.18 + Math.sin(time * 3 + p.id * 1.7) * 0.1 * spin;
      yaw += time * 1.2 * spin;
    }
    if (p.wiggleHint > 0) {
      const w = Math.sin(time * 15 + p.id * 2.1) * 0.09 * p.wiggleHint;
      tiltZ += w;
      tiltX += w * 0.4;
    }
    if (p.boingTimer > 0) {
      const b = Math.sin(p.boingTimer * 26) * Math.min(1, p.boingTimer * 3.5);
      sx *= 1 + b * 0.14;
      sy *= 1 - b * 0.16;
    }
    _p.set(p.prevX + (p.x - p.prevX) * alpha, y, p.prevZ + (p.z - p.prevZ) * alpha);
    _m.compose(_p, _q.setFromEuler(_e.set(tiltX, yaw, tiltZ, 'YXZ')), _s.set(sx, sy, sx));
  }

  private indexOf(props: readonly PropInstance[], id: number): number {
    if (props[id]?.id === id) return id < this.known ? id : -1;
    const i = props.findIndex((p) => p.id === id);
    return i < this.known ? i : -1;
  }

  private move(props: readonly PropInstance[], i: number, alpha: number, time: number, spin: number): void {
    const p = props[i];
    if (p.state === 'swallowed') return;
    let slot = this.slotOf[i];
    if (slot < 0) {
      if (this.freeSlots.length === 0) {
        // Out of slots: keep it on the street rather than losing it.
        this.settle(p, i);
        return;
      }
      slot = this.freeSlots.pop()!;
      this.slotOf[i] = slot;
      this.propInSlot[slot] = i;
      this.usedSlots.push(slot);
      this.moving.dress(slot, p);
      this.resting.show(this.restSlot[i], false);
    }
    this.stamp[slot] = this.frame;
    this.compose(p, i, alpha, time, spin);
    this.moving.write(slot, _m);
  }

  sync(
    props: readonly PropInstance[], activeIds: readonly number[], dirtyIds: readonly number[],
    alpha: number, time: number, dt: number, view: PropView, reducedMotion: boolean,
  ): void {
    this.frame++;
    if (props.length > this.known) this.register(props);
    this.duckBuildings(props, view, dt);

    for (const id of activeIds) {
      const i = this.indexOf(props, id);
      if (i >= 0) this.move(props, i, alpha, time, 0);
    }
    for (const i of this.pickups) this.move(props, i, alpha, time, reducedMotion ? 0.001 : 1);

    for (let k = this.usedSlots.length - 1; k >= 0; k--) {
      const slot = this.usedSlots[k];
      if (this.stamp[slot] === this.frame) continue;
      const i = this.propInSlot[slot];
      this.usedSlots.splice(k, 1);
      this.freeSlots.push(slot);
      this.propInSlot[slot] = -1;
      this.slotOf[i] = -1;
      this.moving.show(slot, false);
      this.settle(props[i], i);
    }
    for (const id of dirtyIds) {
      const i = this.indexOf(props, id);
      if (i >= 0 && this.slotOf[i] < 0) this.settle(props[i], i);
    }

    this.cull(props, view);
    let top = -1;
    for (const slot of this.usedSlots) top = Math.max(top, slot);
    if (top >= 0) touch(this.moving.matrices, 0, (top + 1) * 16);
    this.resting.commit();
    this.moving.commit();
    this.shadowCount = this.resting.visibleCount + this.moving.visibleCount;
  }

  /** A tall building in front of the player's hole sinks until the hole can be seen again. */
  private duckBuildings(props: readonly PropInstance[], view: PropView, dt: number): void {
    const { hole, camera } = view;
    const cam = camera.position, k = 1 - Math.exp(-dt * 9);
    let dx = 0, dz = 1, slope = 1;
    if (hole) {
      dx = cam.x - hole.x; dz = cam.z - hole.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len; slope = cam.y / len;
    }
    for (const i of this.tall) {
      if (!this.alive[i]) continue;
      const p = props[i];
      let want = 1;
      if (hole && p.state === 'sleeping') {
        const spec = PROP_SPECS[p.archetype], bx = p.x - hole.x, bz = p.z - hole.z;
        const along = bx * dx + bz * dz, across = Math.abs(bx * dz - bz * dx);
        const turned = Math.abs(Math.sin(p.yaw)) > 0.7;
        const hx = turned ? spec.halfZ : spec.halfX, hz = turned ? spec.halfX : spec.halfZ;
        if (along > 0 && across < hx + hole.radius * 1.3) {
          const room = Math.max(0, along - hz - hole.radius * 0.35) * slope;
          want = Math.max(DUCK_MIN, Math.min(1, room / (spec.height * p.scale)));
        }
      }
      const now = this.duck[i];
      if (Math.abs(want - now) < 0.004) continue;
      this.duck[i] = Math.abs(want - now) < 0.012 ? want : now + (want - now) * k;
      if (this.slotOf[i] < 0) this.settle(p, i);
    }
  }

  private cull(props: readonly PropInstance[], view: PropView): void {
    const { camera } = view;
    _frustum.setFromProjectionMatrix(_viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const planes = _frustum.planes, b = this.bounds, e = camera.matrixWorldInverse.elements;
    const pxScale = (camera.projectionMatrix.elements[5] * view.viewHeight) / 2;
    const inView = (x: number, y: number, z: number, r: number): boolean => {
      // Near and far never cut anything here, so four planes are enough.
      for (let k = 0; k < 4; k++) {
        const pl = planes[k];
        if (pl.normal.x * x + pl.normal.y * y + pl.normal.z * z + pl.constant < -r) return false;
      }
      return true;
    };
    const pxOf = (x: number, y: number, z: number, size: number): number =>
      (size * pxScale) / Math.max(1, -(e[2] * x + e[6] * y + e[10] * z + e[14]));
    for (let i = 0; i < this.known; i++) {
      const slot = this.restSlot[i];
      if (!this.alive[i] || this.slotOf[i] >= 0) {
        this.resting.show(slot, false);
        continue;
      }
      const o = i * 5, x = b[o], y = b[o + 1], z = b[o + 2];
      let on = inView(x, y, z, b[o + 3]);
      if (on) {
        const px = pxOf(x, y, z, b[o + 4]);
        if (px < HIDE_PX) this.tiny[i] = 1;
        else if (px > SHOW_PX) this.tiny[i] = 0;
        on = this.tiny[i] === 0;
        if (on) this.resting.detail(slot, px, b[o + 4]);
      }
      this.resting.show(slot, on);
    }
    for (const slot of this.usedSlots) {
      const p = props[this.propInSlot[slot]], i = this.propInSlot[slot];
      const on = inView(p.x, p.y, p.z, b[i * 5 + 3] * 2 + 1);
      this.moving.show(slot, on);
      if (on) this.moving.detail(slot, pxOf(p.x, p.y, p.z, b[i * 5 + 4]), b[i * 5 + 4]);
    }
  }

  dispose(): void {
    this.resting.dispose();
    this.moving.dispose();
  }
}
