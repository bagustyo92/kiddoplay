import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type AssetPool, createMetalMatcap, createPaintedWoodTexture } from './textures';

/** One draw call's worth of a prop. */
interface PropPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  /** How much of the index, from the start, is drawn into the shadow map. */
  shadowIndices: number;
}

export type Prop = readonly PropPart[];

/** Metres of track per instanced chunk, so stretches behind the camera are culled. */
const CHUNK = 90;

/** Copies of one prop that move every frame. Fill between `begin` and `end`. */
export class Swarm {
  private count = 0;

  constructor(private readonly meshes: readonly THREE.InstancedMesh[]) {}

  begin(): void {
    this.count = 0;
  }

  push(matrix: THREE.Matrix4): void {
    for (const mesh of this.meshes) mesh.setMatrixAt(this.count, matrix);
    this.count += 1;
  }

  end(): void {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.visible = this.count > 0;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, this.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

/**
 * Shared toy materials plus the step that keeps draw calls low: `bake` flattens a modelled group
 * to one geometry per material.
 *
 * Compiling a shader costs far more than drawing with it, and a tablet pays that on the first
 * level it opens. So every material here has a map and vertex colours, and every mesh is an
 * InstancedMesh, even single copies: the whole game then runs on one lit, one metal, one flat and
 * one see-through shader. Dull surfaces use a second lit shader, `matte`, because they cover most
 * of the screen and gloss is the dearest thing to work out per pixel.
 */
export class PropKit {
  readonly gold: THREE.MeshMatcapMaterial;
  readonly steel: THREE.MeshMatcapMaterial;
  private readonly goldMatcap: THREE.Texture;
  private readonly white: THREE.Texture;
  private readonly goldSkins: THREE.MeshMatcapMaterial[] = [];
  private readonly paintMat: THREE.MeshStandardMaterial;
  private readonly glowMat: THREE.MeshBasicMaterial;
  /** Stand-in materials that `bake` turns into vertex colours on a shared material. */
  private readonly tints = new Map<THREE.Material, { target: THREE.Material; color: THREE.Color }>();
  private readonly memo = new Map<string, THREE.Material>();
  private readonly props = new Map<string, Prop>();
  private readonly stamps = new Map<Prop, THREE.Matrix4[]>();

  constructor(private readonly pool: AssetPool) {
    this.white = pool.trackTex(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1));
    this.white.needsUpdate = true;
    this.goldMatcap = createMetalMatcap(pool, '#C99A4A', '#DDD8CC', '#FFFFFF');
    this.gold = this.metal(this.goldMatcap, 0xffc21f);
    this.goldSkins.push(this.gold);
    this.steel = this.metal(createMetalMatcap(pool, '#7C8798', '#D2D8E0', '#FFFFFF'), 0xdfe8f2);
    this.paintMat = this.skin(this.white, 0.38);
    this.glowMat = this.flat(this.white);
  }

  /** Gold is self-lit by its matcap, so the night palette has to be applied by hand. */
  setDarkMode(dark: boolean): void {
    for (const mat of this.goldSkins) mat.color.set(mat === this.gold ? 0xffc21f : 0xffffff).multiplyScalar(dark ? 1.3 : 1.55);
    this.steel.color.set(0xdfe8f2).multiplyScalar(dark ? 0.85 : 1.25);
  }

  /** Flat painted colour. */
  paint(color: number): THREE.Material {
    return this.tint(this.paintMat, color);
  }

  /** Flat colour that ignores light: flames, magma, halos. */
  glow(color: number): THREE.Material {
    return this.tint(this.glowMat, color);
  }

  wood(hex: string): THREE.Material {
    return this.once(`wood ${hex}`, () => this.skin(createPaintedWoodTexture(this.pool, hex), 0.44));
  }

  /** Dull surface without a highlight. */
  matte(map: THREE.Texture = this.white): THREE.MeshLambertMaterial {
    return this.pool.trackMat(new THREE.MeshLambertMaterial({ map, vertexColors: true }));
  }

  skin(map: THREE.Texture = this.white, roughness = 0.4): THREE.MeshStandardMaterial {
    return this.pool.trackMat(new THREE.MeshStandardMaterial({ map, roughness, vertexColors: true }));
  }

  /** Unlit surface. */
  flat(map: THREE.Texture): THREE.MeshBasicMaterial {
    return this.pool.trackMat(new THREE.MeshBasicMaterial({ map, vertexColors: true }));
  }

  /** Unlit see-through overlay. */
  film(opacity: number, map: THREE.Texture = this.white, color = 0xffffff): THREE.MeshBasicMaterial {
    return this.pool.trackMat(
      new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, vertexColors: true })
    );
  }

  /** Single mesh for geometry that is not a baked prop. */
  solo(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.InstancedMesh {
    this.pool.trackGeo(geometry);
    if (!geometry.hasAttribute('color')) fillColor(geometry, 1, 1, 1);
    const mesh = new THREE.InstancedMesh(geometry, material, 1);
    mesh.setMatrixAt(0, new THREE.Matrix4());
    return mesh;
  }

  goldSkin(map: THREE.Texture): THREE.MeshMatcapMaterial {
    const mat = this.metal(this.goldMatcap, 0xffffff);
    mat.map = map;
    this.goldSkins.push(mat);
    return mat;
  }

  /** Builds a prop once per key. */
  prop(key: string, model: () => THREE.Object3D): Prop {
    let prop = this.props.get(key);
    if (!prop) {
      prop = this.bake(model());
      this.props.set(key, prop);
    }
    return prop;
  }

  /** Queues a static copy. `flushStamps` draws them all. */
  stamp(prop: Prop, matrix: THREE.Matrix4): void {
    const places = this.stamps.get(prop);
    if (places) places.push(matrix);
    else this.stamps.set(prop, [matrix]);
  }

  flushStamps(scene: THREE.Scene): void {
    for (const [prop, places] of this.stamps) {
      const chunks = new Map<number, THREE.Matrix4[]>();
      for (const m of places) {
        const key = Math.floor(m.elements[14] / CHUNK);
        const chunk = chunks.get(key);
        if (chunk) chunk.push(m);
        else chunks.set(key, [m]);
      }
      for (const chunk of chunks.values()) this.scatter(scene, prop, chunk);
    }
    this.stamps.clear();
  }

  scatter(parent: THREE.Object3D, prop: Prop, places: readonly THREE.Matrix4[]): void {
    for (const mesh of this.instance(prop, places.length)) {
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      parent.add(mesh);
    }
  }

  /** Draws one copy that follows `parent`. */
  mount(parent: THREE.Object3D, prop: Prop): void {
    this.scatter(parent, prop, [new THREE.Matrix4()]);
  }

  swarm(scene: THREE.Scene, prop: Prop, capacity: number): Swarm {
    const meshes = this.instance(prop, capacity);
    for (const mesh of meshes) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
    }
    return new Swarm(meshes);
  }

  private instance(prop: Prop, count: number): THREE.InstancedMesh[] {
    return prop.map(({ geometry, material, shadowIndices }) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.castShadow = shadowIndices > 0;
      if (shadowIndices > 0 && shadowIndices < geometry.index!.count) {
        mesh.onBeforeShadow = () => geometry.setDrawRange(0, shadowIndices);
        mesh.onAfterShadow = () => geometry.setDrawRange(0, Infinity);
      }
      return mesh;
    });
  }

  private metal(matcap: THREE.Texture, color: number): THREE.MeshMatcapMaterial {
    return this.pool.trackMat(new THREE.MeshMatcapMaterial({ matcap, color, map: this.white, vertexColors: true, toneMapped: false }));
  }

  private once(key: string, make: () => THREE.Material): THREE.Material {
    let mat = this.memo.get(key);
    if (!mat) {
      mat = make();
      this.memo.set(key, mat);
    }
    return mat;
  }

  private tint(target: THREE.Material, color: number): THREE.Material {
    return this.once(`${target.uuid} ${color}`, () => {
      const standIn = new THREE.Material();
      this.tints.set(standIn, { target, color: new THREE.Color(color) });
      return standIn;
    });
  }

  private bake(model: THREE.Object3D): Prop {
    model.updateMatrixWorld(true);
    const buckets = new Map<THREE.Material, { casting: THREE.BufferGeometry[]; plain: THREE.BufferGeometry[] }>();

    const take = (mesh: THREE.Mesh, material: THREE.Material, index: number[]) => {
      const tint = this.tints.get(material);
      const target = tint?.target ?? material;
      const geo = (mesh.geometry as THREE.BufferGeometry).clone();
      geo.clearGroups();
      geo.setIndex(index);
      geo.applyMatrix4(mesh.matrixWorld);
      if (!geo.hasAttribute('color')) {
        if (tint) fillColor(geo, tint.color.r, tint.color.g, tint.color.b);
        else fillColor(geo, 1, 1, 1);
      }
      if (!geo.hasAttribute('uv')) {
        const count = geo.getAttribute('position').count;
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
      }
      const bucket = buckets.get(target) ?? { casting: [], plain: [] };
      (mesh.castShadow ? bucket.casting : bucket.plain).push(geo);
      buckets.set(target, bucket);
    };

    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const geo = obj.geometry as THREE.BufferGeometry;
      const all = geo.index
        ? Array.from(geo.index.array)
        : Array.from({ length: geo.getAttribute('position').count }, (_, i) => i);
      if (!Array.isArray(obj.material)) {
        take(obj, obj.material as THREE.Material, all);
        return;
      }
      const byMaterial = new Map<THREE.Material, number[]>();
      for (const g of geo.groups) {
        const mat = (obj.material as THREE.Material[])[g.materialIndex ?? 0];
        byMaterial.set(mat, [...(byMaterial.get(mat) ?? []), ...all.slice(g.start, g.start + g.count)]);
      }
      for (const [mat, index] of byMaterial) take(obj, mat, index);
    });

    return Array.from(buckets, ([material, { casting, plain }]) => ({
      geometry: this.pool.trackGeo(mergeGeometries([...casting, ...plain])),
      material,
      shadowIndices: casting.reduce((sum, geo) => sum + geo.index!.count, 0),
    }));
  }
}

// ---------------------------------------------------------------------------
// Modelling helpers
// ---------------------------------------------------------------------------

function fillColor(geo: THREE.BufferGeometry, r: number, g: number, b: number): void {
  const colors = new Float32Array(geo.getAttribute('position').count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export function place(
  x: number,
  y: number,
  z: number,
  rotation: readonly [number, number, number] = [0, 0, 0],
  scale: number | readonly [number, number, number] = 1
): THREE.Matrix4 {
  const [sx, sy, sz] = typeof scale === 'number' ? [scale, scale, scale] : scale;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(sx, sy, sz)
  );
}

/** Hard-edged copy, without a separate flat-shading shader. */
export function faceted(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  flat.computeVertexNormals();
  return flat;
}

/** Cylinders and lathes put `u` around the axis; swap it so wood grain runs along the post. */
export function grainAlong<T extends THREE.BufferGeometry>(geo: T): T {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return geo;
}

/** Adds the reverse side to a thin sheet, without a separate double-sided shader. */
export function twoSided(sheet: THREE.BufferGeometry): THREE.BufferGeometry {
  const back = sheet.clone();
  const index = Array.from(back.index!.array);
  for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
  back.setIndex(index);
  const normal = back.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) {
    normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  }
  return mergeGeometries([sheet, back]);
}

/** Five-point star standing upright. */
export function starShape(outer: number, inner: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}
