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
  /** Makes a surface reflect the light tent. */
  gloss(mat: THREE.MeshStandardMaterial, strength?: number): THREE.MeshStandardMaterial;
  setGloss(level: number): void;
}

interface FinishSet {
  enamel: THREE.MeshStandardMaterial;
  matte: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
}

export function createToyFinishes(
  tracker: ArtResourceTracker,
  reflection: THREE.Texture
): ToyFinishes {
  const glossy: Array<{ mat: THREE.MeshStandardMaterial; strength: number }> = [];
  const gloss = (mat: THREE.MeshStandardMaterial, strength = 1): THREE.MeshStandardMaterial => {
    mat.envMap = reflection;
    glossy.push({ mat, strength });
    return mat;
  };
  const make = (vertexColors: boolean): FinishSet => ({
    enamel: gloss(
      tracker.trackMat(new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.3, metalness: 0.02 }))
    ),
    // Barely reflective, but still mapped: one shader program for all three finishes.
    matte: gloss(
      tracker.trackMat(new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.78, metalness: 0 })),
      0.35
    ),
    metal: gloss(
      tracker.trackMat(new THREE.MeshStandardMaterial({ vertexColors, roughness: 0.24, metalness: 0.85 })),
      2.4
    ),
  });
  const setGloss = (level: number): void => {
    for (const { mat, strength } of glossy) mat.envMapIntensity = level * strength;
  };
  return { baked: make(true), instanced: make(false), gloss, setGloss };
}

function finishFor(mat: THREE.Material, set: FinishSet): THREE.MeshStandardMaterial | null {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return null;
  if (mat.map || mat.transparent || mat.side !== THREE.FrontSide) return null;
  if (mat.emissive.getHex() !== 0) return null;
  if (mat.metalness > 0.35) return set.metal;
  return mat.roughness > 0.5 ? set.matte : set.enamel;
}

interface BakePart {
  geometry: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  start: number;
  count: number;
  color: THREE.Color | null;
}

interface BakeBucket {
  parts: BakePart[];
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
  const buckets = new Map<THREE.Material, BakeBucket>();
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
        const bucket = buckets.get(target) ?? { parts: [], castShadow: false };
        bucket.castShadow ||= obj.castShadow;
        bucket.parts.push({
          geometry,
          matrix,
          start,
          count,
          color: finish ? (mat as THREE.MeshStandardMaterial).color : null,
        });
        buckets.set(target, bucket);
      }
    }
    for (const child of obj.children) visit(child);
  };
  for (const child of [...root.children]) visit(child);

  for (const mesh of merged) mesh.removeFromParent();
  for (const [material, { parts, castShadow }] of buckets) {
    const mesh = new THREE.Mesh(tracker.trackGeo(mergeParts(parts)), material);
    mesh.castShadow = castShadow;
    root.add(mesh);
  }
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

interface InstanceBucket {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  colors: THREE.Color[] | null;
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
): void {
  const buckets = new Map<string, InstanceBucket>();
  for (const { root, chunk } of props) {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material as THREE.MeshStandardMaterial;
      const finish = finishFor(mat, finishes.instanced);
      const material = finish ?? mat;
      const key = `${chunk}|${obj.geometry.uuid}|${material.uuid}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { geometry: obj.geometry, material, matrices: [], colors: finish ? [] : null };
        buckets.set(key, bucket);
      }
      bucket.matrices.push(obj.matrixWorld.clone());
      bucket.colors?.push(mat.color);
    });
  }
  for (const { geometry, material, matrices, colors } of buckets.values()) {
    const mesh = tracker.trackInstanced(
      new THREE.InstancedMesh(geometry, material, matrices.length)
    );
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    colors?.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}
