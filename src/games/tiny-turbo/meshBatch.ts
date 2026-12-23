import * as THREE from 'three';
import type { ArtResourceTracker } from './textures3d';

/**
 * Crafted props are modelled from many small parts, which would cost one draw call each.
 * `bakeStatic` folds a prop into one mesh per surface, `instanceStatic` folds repeated
 * trackside props into InstancedMeshes. Plain-coloured parts share one of three finishes and
 * keep their own colour as a vertex or instance colour.
 */
export interface ToyFinishes {
  baked: FinishSet;
  instanced: FinishSet;
}

interface FinishSet {
  enamel: THREE.MeshStandardMaterial;
  matte: THREE.MeshLambertMaterial;
  metal: THREE.MeshStandardMaterial;
}

export function createToyFinishes(tracker: ArtResourceTracker): ToyFinishes {
  const make = (vertexColors: boolean): FinishSet => {
    const finish = (roughness: number, metalness: number) =>
      tracker.trackMat(new THREE.MeshStandardMaterial({ vertexColors, roughness, metalness }));
    const matte = tracker.trackMat(new THREE.MeshLambertMaterial({ vertexColors }));
    return { enamel: finish(0.3, 0.02), matte, metal: finish(0.26, 0.3) };
  };
  return { baked: make(true), instanced: make(false) };
}

type SolidMaterial = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;

function finishFor(mat: THREE.Material, set: FinishSet): SolidMaterial | null {
  const glossy = mat instanceof THREE.MeshStandardMaterial;
  if (!glossy && !(mat instanceof THREE.MeshLambertMaterial)) return null;
  if (mat.map || mat.transparent || mat.side !== THREE.FrontSide) return null;
  if (mat.emissive.getHex() !== 0) return null;
  if (!glossy || (mat.metalness <= 0.35 && mat.roughness > 0.5)) return set.matte;
  return mat.metalness > 0.35 ? set.metal : set.enamel;
}

interface BakePart {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  start: number;
  count: number;
  color: THREE.Color | null;
  castShadow: boolean;
}

/** Merges every mesh under `root` by surface, leaving the `keep` subtrees (moving parts) alone. */
export function bakeStatic(
  root: THREE.Object3D,
  tracker: ArtResourceTracker,
  finishes: ToyFinishes,
  keep: ReadonlySet<THREE.Object3D> = new Set()
): void {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, BakePart[]>();
  const merged: THREE.Object3D[] = [];

  const visit = (obj: THREE.Object3D): void => {
    if (keep.has(obj)) return;
    if (obj instanceof THREE.Mesh) {
      merged.push(obj);
      const geometry = obj.geometry as THREE.BufferGeometry;
      const total = geometry.index ? geometry.index.count : geometry.attributes.position.count;
      const slots = Array.isArray(obj.material)
        ? geometry.groups.map((g) => ({
            mat: (obj.material as THREE.Material[])[g.materialIndex ?? 0],
            start: g.start,
            count: g.count,
          }))
        : [{ mat: obj.material as THREE.Material, start: 0, count: total }];
      const matrix = toRoot.clone().multiply(obj.matrixWorld);
      for (const { mat, start, count } of slots) {
        const finish = finishFor(mat, finishes.baked);
        const target = finish ?? mat;
        const bucket = buckets.get(target) ?? [];
        bucket.push({
          geometry,
          matrix,
          start,
          count,
          color: finish ? (mat as SolidMaterial).color : null,
          castShadow: obj.castShadow,
        });
        buckets.set(target, bucket);
      }
    }
    for (const child of obj.children) visit(child);
  };
  for (const child of [...root.children]) visit(child);

  for (const mesh of merged) mesh.removeFromParent();
  for (const [material, parts] of buckets) {
    parts.sort((a, b) => Number(b.castShadow) - Number(a.castShadow));
    const mesh = new THREE.Mesh(tracker.trackGeo(mergeParts(parts)), material);
    const casting = parts.reduce((sum, p) => sum + (p.castShadow ? p.count : 0), 0);
    mesh.castShadow = casting > 0;
    if (casting > 0) limitShadowTo(mesh, casting);
    root.add(mesh);
  }
}

/** Bolts and lamps make no visible shadow, so the shadow pass draws only the leading, casting parts. */
function limitShadowTo(mesh: THREE.Mesh, indexCount: number): void {
  mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, indexCount);
  mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, Infinity);
}

function mergeParts(parts: readonly BakePart[]): THREE.BufferGeometry {
  let vertexTotal = 0;
  let indexTotal = 0;
  for (const p of parts) {
    vertexTotal += p.geometry.attributes.position.count;
    indexTotal += p.count;
  }
  const position = new Float32Array(vertexTotal * 3);
  const normal = new Float32Array(vertexTotal * 3);
  const uv = new Float32Array(vertexTotal * 2);
  const color = parts[0].color ? new Float32Array(vertexTotal * 3) : null;
  const index = vertexTotal > 65535 ? new Uint32Array(indexTotal) : new Uint16Array(indexTotal);

  const v = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  let vAt = 0;
  let iAt = 0;
  for (const p of parts) {
    const pos = p.geometry.attributes.position;
    const nor = p.geometry.attributes.normal;
    const tex = p.geometry.attributes.uv;
    const mirrored = p.matrix.determinant() < 0;
    normalMatrix.getNormalMatrix(p.matrix);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(p.matrix).toArray(position, (vAt + i) * 3);
      v.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize().toArray(normal, (vAt + i) * 3);
      if (tex) {
        uv[(vAt + i) * 2] = tex.getX(i);
        uv[(vAt + i) * 2 + 1] = tex.getY(i);
      }
      if (color) p.color?.toArray(color, (vAt + i) * 3);
    }
    const src = p.geometry.index;
    for (let i = 0; i < p.count; i += 3) {
      const a = p.start + i;
      const b = p.start + i + (mirrored ? 2 : 1);
      const c = p.start + i + (mirrored ? 1 : 2);
      index[iAt++] = vAt + (src ? src.getX(a) : a);
      index[iAt++] = vAt + (src ? src.getX(b) : b);
      index[iAt++] = vAt + (src ? src.getX(c) : c);
    }
    vAt += pos.count;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (color) geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/** Every instanced prop gets an instance colour, so plain and textured props need fewer shaders. */
export const UNTINTED = new THREE.Color(1, 1, 1);

interface InstanceBucket {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  colors: THREE.Color[];
}

/**
 * Replaces static props with InstancedMeshes, one set per chunk so that frustum culling still
 * drops the parts of the course that are out of view.
 */
export function instanceStatic(
  props: ReadonlyArray<{ root: THREE.Object3D; chunk: number }>,
  scene: THREE.Scene,
  tracker: ArtResourceTracker,
  finishes: ToyFinishes
): THREE.InstancedMesh[] {
  const chunks: THREE.InstancedMesh[] = [];
  const buckets = new Map<string, InstanceBucket>();
  for (const { root, chunk } of props) {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material as SolidMaterial;
      const finish = finishFor(mat, finishes.instanced);
      const material = finish ?? mat;
      const key = `${chunk}|${obj.geometry.uuid}|${material.uuid}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { geometry: obj.geometry, material, matrices: [], colors: [] };
        buckets.set(key, bucket);
      }
      bucket.matrices.push(obj.matrixWorld.clone());
      bucket.colors.push(finish ? mat.color : UNTINTED);
    });
  }
  for (const { geometry, material, matrices, colors } of buckets.values()) {
    const mesh = tracker.trackInstanced(
      new THREE.InstancedMesh(geometry, material, matrices.length)
    );
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.computeBoundingSphere();
    scene.add(mesh);
    chunks.push(mesh);
  }
  return chunks;
}
