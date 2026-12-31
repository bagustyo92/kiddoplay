import * as THREE from 'three';
import { ALL_PROP_ARCHETYPES } from './catalog';
import {
  DisposalRegistry,
  PROPS_ATLAS_COLS,
  PROPS_ATLAS_ROWS,
  PROPS_TILE,
  type CosmoGulpTextures,
} from './assets';
import type { PropArchetypeId, PropInstance } from './types';

/* -------------------------------------------------------------------------
 * Local Pure-Three.js Low-Poly Geometry Merger
 * ---------------------------------------------------------------------- */

interface AtlasTile {
  col: number;
  row: number;
}

interface PartSpec {
  geo: THREE.BufferGeometry;
  tile: AtlasTile;
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  tint?: readonly [number, number, number];
}

const _mPos = new THREE.Vector3();
const _mQuat = new THREE.Quaternion();
const _mEuler = new THREE.Euler();
const _mScale = new THREE.Vector3();
const _mVec = new THREE.Vector3();

function mergePartGeometries(parts: PartSpec[]): THREE.BufferGeometry {
  const prepared: Array<{
    geo: THREE.BufferGeometry;
    vertCount: number;
    tile: AtlasTile;
    mat4: THREE.Matrix4;
    normMat: THREE.Matrix3;
    tint: readonly [number, number, number];
  }> = [];

  let totalVerts = 0;

  for (const part of parts) {
    const nonIndexed = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (!nonIndexed.getAttribute('normal')) {
      nonIndexed.computeVertexNormals();
    }
    const posAttr = nonIndexed.getAttribute('position');
    const vertCount = posAttr.count;
    totalVerts += vertCount;

    _mPos.set(part.x ?? 0, part.y ?? 0, part.z ?? 0);
    _mEuler.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0, 'YXZ');
    _mQuat.setFromEuler(_mEuler);
    _mScale.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1);

    const mat4 = new THREE.Matrix4().compose(_mPos, _mQuat, _mScale);
    const normMat = new THREE.Matrix3().getNormalMatrix(mat4);

    prepared.push({
      geo: nonIndexed,
      vertCount,
      tile: part.tile,
      mat4,
      normMat,
      tint: part.tint ?? [1, 1, 1],
    });
    if (nonIndexed !== part.geo) {
      part.geo.dispose();
    }
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);

  const padU = 0.015 / PROPS_ATLAS_COLS;
  const padV = 0.015 / PROPS_ATLAS_ROWS;
  const cellW = 1 / PROPS_ATLAS_COLS;
  const cellH = 1 / PROPS_ATLAS_ROWS;
  const uSpan = cellW - padU * 2;
  const vSpan = cellH - padV * 2;

  let cursor = 0;
  for (const item of prepared) {
    const posAttr = item.geo.getAttribute('position');
    const normAttr = item.geo.getAttribute('normal');
    const uvAttr = item.geo.getAttribute('uv');

    const uBase = item.tile.col * cellW + padU;
    const vBase = 1 - (item.tile.row + 1) * cellH + padV;
    const [cr, cg, cb] = item.tint;

    for (let i = 0; i < item.vertCount; i++) {
      const idx3 = (cursor + i) * 3;
      const idx2 = (cursor + i) * 2;

      _mVec.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).applyMatrix4(item.mat4);
      positions[idx3] = _mVec.x;
      positions[idx3 + 1] = _mVec.y;
      positions[idx3 + 2] = _mVec.z;

      _mVec
        .set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i))
        .applyMatrix3(item.normMat)
        .normalize();
      normals[idx3] = _mVec.x;
      normals[idx3 + 1] = _mVec.y;
      normals[idx3 + 2] = _mVec.z;

      const rawU = uvAttr ? Math.max(0, Math.min(1, uvAttr.getX(i))) : 0.5;
      const rawV = uvAttr ? Math.max(0, Math.min(1, uvAttr.getY(i))) : 0.5;
      uvs[idx2] = uBase + rawU * uSpan;
      uvs[idx2 + 1] = vBase + rawV * vSpan;

      colors[idx3] = cr;
      colors[idx3 + 1] = cg;
      colors[idx3 + 2] = cb;
    }

    cursor += item.vertCount;
    item.geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // Anchor bottom cleanly at y = 0 and center horizontally on XZ
  merged.computeBoundingBox();
  if (merged.boundingBox) {
    const cx = (merged.boundingBox.min.x + merged.boundingBox.max.x) * 0.5;
    const cz = (merged.boundingBox.min.z + merged.boundingBox.max.z) * 0.5;
    const minY = merged.boundingBox.min.y;
    for (let i = 0; i < totalVerts; i++) {
      const idx3 = i * 3;
      positions[idx3] -= cx;
      positions[idx3 + 1] -= minY;
      positions[idx3 + 2] -= cz;
    }
    merged.attributes.position.needsUpdate = true;
    merged.computeBoundingBox();
  }
  merged.computeBoundingSphere();
  merged.userData.sharedPool = true;
  return merged;
}

/* -------------------------------------------------------------------------
 * Boot-Once 28 Stylized Low-Poly Toybox Prop Geometries
 * ---------------------------------------------------------------------- */

const DARK_RUBBER: readonly [number, number, number] = [0.24, 0.27, 0.31];
const DARK_IRON: readonly [number, number, number] = [0.32, 0.37, 0.43];
const WOOD_TRUNK: readonly [number, number, number] = [0.58, 0.42, 0.31];
const ROOF_SHADE: readonly [number, number, number] = [0.78, 0.74, 0.72];
const CREAM_TRIM: readonly [number, number, number] = [1.0, 0.98, 0.92];
const PURE_TINT: readonly [number, number, number] = [1, 1, 1];

function buildArchetypeGeometry(id: PropArchetypeId): THREE.BufferGeometry {
  const T = PROPS_TILE;
  switch (id) {
    // --- Tier 1 (Micro) ---
    case 'cone':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(0.58, 0.1, 0.58), tile: T.METAL_RIVETS, y: 0.05, tint: DARK_IRON },
        { geo: new THREE.ConeGeometry(0.24, 0.76, 8), tile: T.CANDY_STRIPES, y: 0.48, tint: PURE_TINT },
        { geo: new THREE.CylinderGeometry(0.14, 0.18, 0.14, 8), tile: T.METAL_RIVETS, y: 0.52, tint: CREAM_TRIM },
      ]);

    case 'flower': {
      const parts: PartSpec[] = [
        { geo: new THREE.CylinderGeometry(0.22, 0.16, 0.28, 7), tile: T.STONE_COBBLE, y: 0.14, tint: WOOD_TRUNK },
        { geo: new THREE.CylinderGeometry(0.05, 0.06, 0.28, 6), tile: T.FOLIAGE_STIPPLE, y: 0.36, tint: [0.45, 0.78, 0.42] },
        { geo: new THREE.DodecahedronGeometry(0.14, 0), tile: T.GOLDEN_RELIC, y: 0.55, tint: CREAM_TRIM },
      ];
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        parts.push({
          geo: new THREE.DodecahedronGeometry(0.14, 0),
          tile: T.TOY_POLKA,
          x: Math.cos(a) * 0.2,
          y: 0.53,
          z: Math.sin(a) * 0.2,
          sy: 0.55,
          tint: PURE_TINT,
        });
      }
      return mergePartGeometries(parts);
    }

    case 'gift-box':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(0.64, 0.58, 0.64), tile: T.GIFT_RIBBON, y: 0.29, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.7, 0.15, 0.7), tile: T.GIFT_RIBBON, y: 0.62, tint: CREAM_TRIM },
        { geo: new THREE.TorusGeometry(0.12, 0.045, 5, 8), tile: T.TOY_POLKA, x: -0.1, y: 0.74, ry: 0.4, tint: CREAM_TRIM },
        { geo: new THREE.TorusGeometry(0.12, 0.045, 5, 8), tile: T.TOY_POLKA, x: 0.1, y: 0.74, ry: -0.4, tint: CREAM_TRIM },
      ]);

    case 'bollard':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.24, 0.28, 0.12, 8), tile: T.STONE_COBBLE, y: 0.06, tint: DARK_IRON },
        { geo: new THREE.CylinderGeometry(0.14, 0.18, 0.6, 8), tile: T.METAL_RIVETS, y: 0.42, tint: PURE_TINT },
        { geo: new THREE.SphereGeometry(0.15, 8, 6), tile: T.GOLDEN_RELIC, y: 0.73, tint: CREAM_TRIM },
      ]);

    case 'snack':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.28, 0.2, 0.34, 8), tile: T.CANDY_STRIPES, y: 0.17, tint: WOOD_TRUNK },
        { geo: new THREE.SphereGeometry(0.32, 8, 6), tile: T.TOY_POLKA, y: 0.44, sy: 0.75, tint: PURE_TINT },
        { geo: new THREE.SphereGeometry(0.1, 7, 5), tile: T.GOLDEN_RELIC, y: 0.72, tint: [1, 0.35, 0.35] },
      ]);

    case 'crystal':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.32, 0.38, 0.14, 6), tile: T.STONE_COBBLE, y: 0.07, tint: DARK_IRON },
        { geo: new THREE.ConeGeometry(0.18, 0.98, 6), tile: T.METRO_PANELS, y: 0.56, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(0.13, 0.68, 6), tile: T.METRO_PANELS, x: 0.18, y: 0.38, z: 0.08, rz: -0.35, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.12, 0.62, 6), tile: T.METRO_PANELS, x: -0.17, y: 0.34, z: -0.1, rz: 0.38, tint: PURE_TINT },
      ]);

    case 'toy-ball':
      return mergePartGeometries([
        { geo: new THREE.IcosahedronGeometry(0.42, 1), tile: T.TOY_POLKA, y: 0.42, tint: PURE_TINT },
        { geo: new THREE.TorusGeometry(0.41, 0.045, 5, 12), tile: T.CANDY_STRIPES, y: 0.42, rx: Math.PI * 0.5, tint: CREAM_TRIM },
      ]);

    // --- Tier 2 (Small-Mid) ---
    case 'fence':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(0.14, 0.92, 0.14), tile: T.WOOD_PLANKS, x: -0.52, y: 0.46, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.14, 0.92, 0.14), tile: T.WOOD_PLANKS, x: 0.52, y: 0.46, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(0.11, 0.18, 4), tile: T.WOOD_PLANKS, x: -0.52, y: 1.0, ry: Math.PI * 0.25, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.11, 0.18, 4), tile: T.WOOD_PLANKS, x: 0.52, y: 1.0, ry: Math.PI * 0.25, tint: CREAM_TRIM },
        { geo: new THREE.BoxGeometry(0.12, 0.86, 0.1), tile: T.WOOD_PLANKS, x: 0, y: 0.43, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.18, 0.13, 0.09), tile: T.WOOD_PLANKS, y: 0.68, tint: CREAM_TRIM },
        { geo: new THREE.BoxGeometry(1.18, 0.13, 0.09), tile: T.WOOD_PLANKS, y: 0.3, tint: CREAM_TRIM },
      ]);

    case 'bench':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(0.12, 0.44, 0.54), tile: T.METAL_RIVETS, x: -0.52, y: 0.22, tint: DARK_IRON },
        { geo: new THREE.BoxGeometry(0.12, 0.44, 0.54), tile: T.METAL_RIVETS, x: 0.52, y: 0.22, tint: DARK_IRON },
        { geo: new THREE.BoxGeometry(1.26, 0.12, 0.56), tile: T.WOOD_PLANKS, y: 0.46, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.26, 0.42, 0.1), tile: T.WOOD_PLANKS, y: 0.78, z: -0.22, rx: -0.16, tint: PURE_TINT },
      ]);

    case 'lamp':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.22, 0.32, 0.22, 8), tile: T.METAL_RIVETS, y: 0.11, tint: DARK_IRON },
        { geo: new THREE.CylinderGeometry(0.08, 0.12, 1.75, 7), tile: T.METAL_RIVETS, y: 1.05, tint: DARK_IRON },
        { geo: new THREE.BoxGeometry(0.45, 0.08, 0.08), tile: T.METAL_RIVETS, x: 0.18, y: 1.92, tint: DARK_IRON },
        { geo: new THREE.CylinderGeometry(0.22, 0.16, 0.34, 6), tile: T.GOLDEN_RELIC, x: 0.36, y: 2.08, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.28, 0.18, 6), tile: T.ROOF_SHINGLES, x: 0.36, y: 2.32, tint: PURE_TINT },
      ]);

    case 'hay-bale':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.56, 0.56, 1.24, 10), tile: T.HAY_WEAVE, y: 0.56, rz: Math.PI * 0.5, tint: PURE_TINT },
        { geo: new THREE.TorusGeometry(0.56, 0.045, 5, 10), tile: T.WOOD_PLANKS, x: -0.34, y: 0.56, ry: Math.PI * 0.5, tint: WOOD_TRUNK },
        { geo: new THREE.TorusGeometry(0.56, 0.045, 5, 10), tile: T.WOOD_PLANKS, x: 0.34, y: 0.56, ry: Math.PI * 0.5, tint: WOOD_TRUNK },
      ]);

    case 'umbrella':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.3, 0.34, 0.12, 8), tile: T.STONE_COBBLE, y: 0.06, tint: DARK_IRON },
        { geo: new THREE.CylinderGeometry(0.06, 0.07, 1.65, 6), tile: T.METAL_RIVETS, y: 0.88, tint: WOOD_TRUNK },
        { geo: new THREE.ConeGeometry(0.95, 0.52, 8), tile: T.CANDY_STRIPES, y: 1.82, tint: PURE_TINT },
        { geo: new THREE.SphereGeometry(0.09, 6, 5), tile: T.GOLDEN_RELIC, y: 2.1, tint: CREAM_TRIM },
      ]);

    case 'gumball':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.28, 0.42, 0.92, 8), tile: T.METAL_RIVETS, y: 0.46, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.32, 0.24, 0.34), tile: T.CLOCK_DIAL, y: 0.55, z: 0.14, tint: CREAM_TRIM },
        { geo: new THREE.IcosahedronGeometry(0.46, 1), tile: T.TOY_POLKA, y: 1.32, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.26, 0.2, 8), tile: T.METAL_RIVETS, y: 1.82, tint: PURE_TINT },
      ]);

    case 'barrel':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.44, 0.44, 1.12, 8), tile: T.WOOD_PLANKS, y: 0.56, tint: PURE_TINT },
        { geo: new THREE.CylinderGeometry(0.5, 0.5, 0.52, 8), tile: T.WOOD_PLANKS, y: 0.56, tint: PURE_TINT },
        { geo: new THREE.TorusGeometry(0.48, 0.045, 5, 10), tile: T.METAL_RIVETS, y: 0.88, rx: Math.PI * 0.5, tint: DARK_IRON },
        { geo: new THREE.TorusGeometry(0.48, 0.045, 5, 10), tile: T.METAL_RIVETS, y: 0.24, rx: Math.PI * 0.5, tint: DARK_IRON },
      ]);

    // --- Tier 3 (Large) ---
    case 'car':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(1.18, 0.48, 2.15), tile: T.METAL_RIVETS, y: 0.44, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.0, 0.46, 1.1), tile: T.WINDOW_GRID, y: 0.88, z: -0.1, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.24, 0.12, 0.18), tile: T.METAL_RIVETS, y: 0.28, z: 1.08, tint: CREAM_TRIM },
        { geo: new THREE.BoxGeometry(1.24, 0.12, 0.18), tile: T.METAL_RIVETS, y: 0.28, z: -1.08, tint: CREAM_TRIM },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.2, 8), tile: T.METAL_RIVETS, x: -0.58, y: 0.24, z: 0.65, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.2, 8), tile: T.METAL_RIVETS, x: 0.58, y: 0.24, z: 0.65, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.2, 8), tile: T.METAL_RIVETS, x: -0.58, y: 0.24, z: -0.65, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.2, 8), tile: T.METAL_RIVETS, x: 0.58, y: 0.24, z: -0.65, rz: Math.PI * 0.5, tint: DARK_RUBBER },
      ]);

    case 'tractor':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(1.05, 0.62, 1.35), tile: T.METAL_RIVETS, y: 0.64, z: 0.35, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.08, 0.88, 0.92), tile: T.WINDOW_GRID, y: 1.16, z: -0.45, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.18, 0.12, 1.02), tile: T.ROOF_SHINGLES, y: 1.64, z: -0.45, tint: CREAM_TRIM },
        { geo: new THREE.CylinderGeometry(0.08, 0.08, 0.55, 6), tile: T.METAL_RIVETS, x: 0.3, y: 1.15, z: 0.72, tint: DARK_IRON },
        // Small front wheels
        { geo: new THREE.CylinderGeometry(0.26, 0.26, 0.22, 8), tile: T.METAL_RIVETS, x: -0.58, y: 0.26, z: 0.78, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        { geo: new THREE.CylinderGeometry(0.26, 0.26, 0.22, 8), tile: T.METAL_RIVETS, x: 0.58, y: 0.26, z: 0.78, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        // Oversized rear tractor wheels
        { geo: new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10), tile: T.METAL_RIVETS, x: -0.66, y: 0.48, z: -0.48, rz: Math.PI * 0.5, tint: DARK_RUBBER },
        { geo: new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10), tile: T.METAL_RIVETS, x: 0.66, y: 0.48, z: -0.48, rz: Math.PI * 0.5, tint: DARK_RUBBER },
      ]);

    case 'tree':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.22, 0.32, 1.15, 7), tile: T.WOOD_PLANKS, y: 0.58, tint: WOOD_TRUNK },
        { geo: new THREE.ConeGeometry(1.02, 1.15, 8), tile: T.FOLIAGE_STIPPLE, y: 1.48, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(0.8, 1.05, 8), tile: T.FOLIAGE_STIPPLE, y: 2.1, tint: PURE_TINT },
        { geo: new THREE.DodecahedronGeometry(0.56, 0), tile: T.FOLIAGE_STIPPLE, y: 2.68, tint: CREAM_TRIM },
      ]);

    case 'stall':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(2.1, 0.78, 1.3), tile: T.WOOD_PLANKS, y: 0.39, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.12, 1.45, 0.12), tile: T.WOOD_PLANKS, x: -0.92, y: 1.1, z: -0.52, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(0.12, 1.45, 0.12), tile: T.WOOD_PLANKS, x: 0.92, y: 1.1, z: -0.52, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(0.12, 1.35, 0.12), tile: T.WOOD_PLANKS, x: -0.92, y: 1.05, z: 0.52, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(0.12, 1.35, 0.12), tile: T.WOOD_PLANKS, x: 0.92, y: 1.05, z: 0.52, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(2.38, 0.24, 1.72), tile: T.CANDY_STRIPES, y: 1.9, rx: 0.16, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.55, 0.26, 0.45), tile: T.GIFT_RIBBON, x: -0.45, y: 0.9, z: 0.22, tint: CREAM_TRIM },
      ]);

    case 'cottage':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(2.1, 0.18, 1.95), tile: T.STONE_COBBLE, y: 0.09, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(1.9, 1.5, 1.72), tile: T.WINDOW_GRID, y: 0.93, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(1.52, 1.12, 4), tile: T.ROOF_SHINGLES, y: 2.22, ry: Math.PI * 0.25, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(0.32, 0.72, 0.32), tile: T.STONE_COBBLE, x: 0.52, y: 2.38, z: -0.32, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(0.52, 0.14, 0.38), tile: T.WOOD_PLANKS, y: 0.07, z: 1.02, tint: WOOD_TRUNK },
      ]);

    case 'speed-pad':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(2.55, 0.12, 2.55), tile: T.METAL_RIVETS, y: 0.06, tint: DARK_IRON },
        { geo: new THREE.BoxGeometry(2.26, 0.06, 2.26), tile: T.SPEED_PAD, y: 0.15, tint: PURE_TINT },
      ]);

    case 'pinata':
      return mergePartGeometries([
        // Chunky burro-star pinata
        { geo: new THREE.BoxGeometry(0.95, 0.72, 0.62), tile: T.PINATA_STRIPES, y: 0.92, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.24, 0.58, 0.22), tile: T.PINATA_STRIPES, x: -0.3, y: 0.29, z: -0.18, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.24, 0.58, 0.22), tile: T.PINATA_STRIPES, x: 0.3, y: 0.29, z: -0.18, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.24, 0.58, 0.22), tile: T.PINATA_STRIPES, x: -0.3, y: 0.29, z: 0.18, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.24, 0.58, 0.22), tile: T.PINATA_STRIPES, x: 0.3, y: 0.29, z: 0.18, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.45, 0.56, 0.44), tile: T.PINATA_STRIPES, x: 0.46, y: 1.44, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.12, 0.34, 5), tile: T.CANDY_STRIPES, x: 0.44, y: 1.84, z: -0.12, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(0.12, 0.34, 5), tile: T.CANDY_STRIPES, x: 0.44, y: 1.84, z: 0.12, tint: PURE_TINT },
      ]);

    // --- Tier 4 (Titan) ---
    case 'apartment':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(2.85, 0.45, 2.55), tile: T.STONE_COBBLE, y: 0.225, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(2.65, 3.2, 2.35), tile: T.WINDOW_GRID, y: 2.05, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(2.86, 0.26, 2.56), tile: T.ROOF_SHINGLES, y: 3.78, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(1.1, 0.52, 1.0), tile: T.METAL_RIVETS, y: 4.16, tint: CREAM_TRIM },
      ]);

    case 'barn-wing':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(3.05, 2.05, 2.65), tile: T.BARN_SLATS, y: 1.025, tint: PURE_TINT },
        { geo: new THREE.CylinderGeometry(1.38, 1.38, 3.05, 6), tile: T.ROOF_SHINGLES, y: 2.48, rz: Math.PI * 0.5, tint: ROOF_SHADE },
        // Attached silo tower
        { geo: new THREE.CylinderGeometry(0.64, 0.68, 2.95, 8), tile: T.METAL_RIVETS, x: 1.75, y: 1.48, tint: CREAM_TRIM },
        { geo: new THREE.SphereGeometry(0.65, 8, 5), tile: T.ROOF_SHINGLES, x: 1.75, y: 2.95, tint: ROOF_SHADE },
      ]);

    case 'pier-arcade':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(3.1, 0.35, 2.6), tile: T.WOOD_PLANKS, y: 0.175, tint: WOOD_TRUNK },
        { geo: new THREE.BoxGeometry(2.85, 2.05, 2.25), tile: T.WINDOW_GRID, y: 1.38, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(3.16, 0.45, 2.52), tile: T.CANDY_STRIPES, y: 2.62, tint: PURE_TINT },
        { geo: new THREE.CylinderGeometry(0.75, 0.9, 0.72, 8), tile: T.TOY_POLKA, y: 3.18, tint: CREAM_TRIM },
      ]);

    case 'monorail':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(1.3, 0.28, 3.4), tile: T.STONE_COBBLE, y: 0.14, tint: DARK_IRON },
        { geo: new THREE.BoxGeometry(1.48, 1.38, 3.2), tile: T.METRO_PANELS, y: 0.96, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(1.54, 0.62, 2.75), tile: T.WINDOW_GRID, y: 1.18, tint: CREAM_TRIM },
        { geo: new THREE.ConeGeometry(0.74, 0.7, 6), tile: T.METRO_PANELS, y: 0.96, z: 1.94, rx: Math.PI * 0.5, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(0.74, 0.7, 6), tile: T.METRO_PANELS, y: 0.96, z: -1.94, rx: -Math.PI * 0.5, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(0.55, 0.26, 1.4), tile: T.METAL_RIVETS, y: 1.78, tint: CREAM_TRIM },
      ]);

    case 'tower':
      return mergePartGeometries([
        { geo: new THREE.BoxGeometry(3.1, 0.6, 3.1), tile: T.STONE_COBBLE, y: 0.3, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(2.65, 2.5, 2.65), tile: T.WINDOW_GRID, y: 1.85, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(2.05, 1.85, 2.05), tile: T.METRO_PANELS, y: 4.02, tint: PURE_TINT },
        { geo: new THREE.CylinderGeometry(0.95, 1.15, 0.45, 8), tile: T.ROOF_SHINGLES, y: 5.18, tint: ROOF_SHADE },
        { geo: new THREE.ConeGeometry(0.24, 1.15, 6), tile: T.METAL_RIVETS, y: 5.95, tint: CREAM_TRIM },
      ]);

    // --- Tier 5 (Landmark & Relic) ---
    case 'landmark-core':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(2.55, 2.85, 0.85, 8), tile: T.STONE_COBBLE, y: 0.425, tint: ROOF_SHADE },
        { geo: new THREE.BoxGeometry(3.2, 3.4, 3.2), tile: T.CLOCK_DIAL, y: 2.55, tint: PURE_TINT },
        { geo: new THREE.BoxGeometry(2.35, 1.55, 2.35), tile: T.WINDOW_GRID, y: 5.02, tint: PURE_TINT },
        { geo: new THREE.ConeGeometry(1.95, 1.55, 8), tile: T.ROOF_SHINGLES, y: 6.55, tint: ROOF_SHADE },
        { geo: new THREE.OctahedronGeometry(0.55, 0), tile: T.GOLDEN_RELIC, y: 7.55, tint: CREAM_TRIM },
      ]);

    case 'golden-relic':
      return mergePartGeometries([
        { geo: new THREE.CylinderGeometry(0.32, 0.42, 0.2, 8), tile: T.GOLDEN_RELIC, y: 0.1, tint: PURE_TINT },
        { geo: new THREE.OctahedronGeometry(0.45, 0), tile: T.GOLDEN_RELIC, y: 0.72, sy: 1.25, tint: PURE_TINT },
        { geo: new THREE.TorusGeometry(0.52, 0.06, 6, 12), tile: T.GOLDEN_RELIC, y: 0.72, rx: 0.35, tint: CREAM_TRIM },
      ]);
  }
}

let cachedSharedGeometries: Record<PropArchetypeId, THREE.BufferGeometry> | null = null;

/**
 * Builds all 28 stylized low-poly prop geometries ONCE per browser session.
 * Never rebuilt across level switches or renderer remounts.
 */
export function getSharedPropGeometries(): Record<PropArchetypeId, THREE.BufferGeometry> {
  if (cachedSharedGeometries) {
    return cachedSharedGeometries;
  }
  const map = {} as Record<PropArchetypeId, THREE.BufferGeometry>;
  for (const id of ALL_PROP_ARCHETYPES) {
    map[id] = buildArchetypeGeometry(id);
  }
  cachedSharedGeometries = map;
  return map;
}

/* -------------------------------------------------------------------------
 * InstancedMesh Batch Manager (Zero per-frame allocations)
 * ---------------------------------------------------------------------- */

const INITIAL_POOL_CAPACITY: Record<PropArchetypeId, number> = {
  cone: 96,
  flower: 96,
  'gift-box': 80,
  bollard: 80,
  snack: 96,
  crystal: 80,
  'toy-ball': 72,
  fence: 72,
  bench: 48,
  lamp: 48,
  'hay-bale': 56,
  umbrella: 48,
  gumball: 40,
  barrel: 64,
  car: 48,
  tractor: 32,
  tree: 64,
  stall: 36,
  cottage: 36,
  'speed-pad': 16,
  pinata: 32,
  apartment: 24,
  'barn-wing': 20,
  'pier-arcade': 20,
  monorail: 16,
  tower: 16,
  'landmark-core': 4,
  'golden-relic': 12,
};

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _white = new THREE.Color(0xffffff);

export class PropBatchManager {
  private readonly scene: THREE.Scene;
  private readonly sharedGeos: Record<PropArchetypeId, THREE.BufferGeometry>;
  private readonly stdMat: THREE.MeshLambertMaterial;
  private readonly glowMat: THREE.MeshLambertMaterial;
  private readonly meshes: Record<PropArchetypeId, THREE.InstancedMesh>;
  private readonly capacities: Record<PropArchetypeId, number>;
  private readonly counts: Record<PropArchetypeId, number>;

  private propArchList: PropArchetypeId[] = [];
  private propSlotList: number[] = [];
  private idToIndex: number[] = [];
  private animatedIndices: number[] = [];
  private prevActiveIndices: number[] = [];
  private knownPropCount = 0;

  constructor(scene: THREE.Scene, textures: CosmoGulpTextures, registry: DisposalRegistry) {
    this.scene = scene;
    this.sharedGeos = getSharedPropGeometries();

    this.stdMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        map: textures.propsAtlas,
        color: 0xffffff,
        vertexColors: true,
      })
    );

    this.glowMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        map: textures.propsAtlas,
        color: 0xffffff,
        vertexColors: true,
        emissive: new THREE.Color(0x1b4d54),
        emissiveIntensity: 0.38,
      })
    );

    this.meshes = {} as Record<PropArchetypeId, THREE.InstancedMesh>;
    this.capacities = {} as Record<PropArchetypeId, number>;
    this.counts = {} as Record<PropArchetypeId, number>;

    for (const id of ALL_PROP_ARCHETYPES) {
      const cap = INITIAL_POOL_CAPACITY[id];
      const mesh = this.createInstancedMesh(id, cap);
      this.meshes[id] = mesh;
      this.capacities[id] = cap;
      this.counts[id] = 0;
    }
  }

  private createInstancedMesh(id: PropArchetypeId, capacity: number): THREE.InstancedMesh {
    const mat = id === 'speed-pad' || id === 'golden-relic' ? this.glowMat : this.stdMat;
    const mesh = new THREE.InstancedMesh(this.sharedGeos[id], mat, capacity);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.count = 0;
    mesh.visible = false;
    // Pre-initialize instanceColor buffer once so shader never recompiles mid-match
    for (let i = 0; i < capacity; i++) {
      mesh.setColorAt(i, _white);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(mesh);
    return mesh;
  }

  private ensureCapacity(id: PropArchetypeId, needed: number): THREE.InstancedMesh {
    const currentCap = this.capacities[id];
    if (needed <= currentCap) {
      return this.meshes[id];
    }
    const oldMesh = this.meshes[id];
    const newCap = Math.max(needed + 16, currentCap * 2);
    const newMesh = this.createInstancedMesh(id, newCap);
    // Copy existing written instances if growing mid-stage
    const prevCount = this.counts[id];
    for (let i = 0; i < prevCount; i++) {
      oldMesh.getMatrixAt(i, _mat4);
      newMesh.setMatrixAt(i, _mat4);
      oldMesh.getColorAt(i, _color);
      newMesh.setColorAt(i, _color);
    }
    this.scene.remove(oldMesh);
    oldMesh.dispose();
    this.meshes[id] = newMesh;
    this.capacities[id] = newCap;
    return newMesh;
  }

  loadProps(props: readonly PropInstance[]): void {
    for (const id of ALL_PROP_ARCHETYPES) {
      this.counts[id] = 0;
    }

    const total = props.length;
    this.propArchList.length = total;
    this.propSlotList.length = total;
    this.idToIndex.length = 0;
    this.animatedIndices.length = 0;
    this.prevActiveIndices.length = 0;

    for (let i = 0; i < total; i++) {
      const p = props[i];
      const arch = p.archetype;
      const slot = this.counts[arch];
      this.counts[arch] = slot + 1;
      this.propArchList[i] = arch;
      this.propSlotList[i] = slot;
      this.idToIndex[p.id] = i;
      if (arch === 'golden-relic' || arch === 'speed-pad') {
        this.animatedIndices.push(i);
      }
    }

    for (const id of ALL_PROP_ARCHETYPES) {
      const count = this.counts[id];
      const mesh = this.ensureCapacity(id, count);
      mesh.count = count;
      mesh.visible = count > 0;
    }

    this.knownPropCount = total;
    this.syncAllProps(props, 0, true);
  }

  private registerAppendedProps(props: readonly PropInstance[]): void {
    const start = this.knownPropCount;
    const total = props.length;
    this.propArchList.length = total;
    this.propSlotList.length = total;

    for (let i = start; i < total; i++) {
      const p = props[i];
      const arch = p.archetype;
      const slot = this.counts[arch];
      this.counts[arch] = slot + 1;
      this.propArchList[i] = arch;
      this.propSlotList[i] = slot;
      this.idToIndex[p.id] = i;
      if (arch === 'golden-relic' || arch === 'speed-pad') {
        this.animatedIndices.push(i);
      }
      const mesh = this.ensureCapacity(arch, this.counts[arch]);
      mesh.count = this.counts[arch];
      mesh.visible = true;
    }
    this.knownPropCount = total;
  }

  private writeInstance(index: number, p: PropInstance, timeSec: number, updateColor: boolean): void {
    const arch = this.propArchList[index];
    const slot = this.propSlotList[index];
    const mesh = this.meshes[arch];

    if (p.state === 'swallowed') {
      _pos.set(0, -999, 0);
      _quat.identity();
      _scale.set(0, 0, 0);
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(slot, _mat4);
      return;
    }

    let x = p.x;
    let y = p.y;
    let z = p.z;
    let yaw = p.yaw;
    let tiltX = p.tiltX;
    let tiltZ = p.tiltZ;
    let sx = p.scale;
    let sy = p.scale * p.scaleY;
    let sz = p.scale;

    if (arch === 'speed-pad') {
      y = 0.04;
      const pulse = 1 + Math.sin(timeSec * 4.5 + p.id) * 0.03;
      sx *= pulse;
      sz *= pulse;
    } else if (arch === 'golden-relic' && p.state === 'sleeping') {
      y = p.y + 0.22 + Math.sin(timeSec * 3.2 + p.id * 1.7) * 0.14;
      yaw += timeSec * 1.9;
    }

    if (p.state === 'swallowing') {
      const prog = Math.max(0, Math.min(1, p.swallowProgress));
      y -= prog * prog * (1.85 + p.tier * 0.72);
      yaw += prog * 2.5;
      const shrink = prog > 0.7 ? Math.max(0.001, 1 - (prog - 0.7) / 0.3) : 1 - prog * 0.1;
      sx *= shrink;
      sy *= shrink;
      sz *= shrink;
    } else if (p.state === 'wobbling' || p.boingTimer > 0 || p.wiggleHint > 0) {
      if (p.wiggleHint > 0) {
        const w = Math.sin(timeSec * 14 + p.id * 2.1) * 0.1 * p.wiggleHint;
        tiltZ += w;
        tiltX += w * 0.4;
      }
      if (p.boingTimer > 0) {
        const boingWave = Math.sin(p.boingTimer * 26) * Math.min(1, p.boingTimer * 3.5);
        sx *= 1 + boingWave * 0.16;
        sy *= 1 - boingWave * 0.14;
        sz *= 1 + boingWave * 0.16;
      }
    }

    _pos.set(x, y, z);
    _euler.set(tiltX, yaw, tiltZ, 'YXZ');
    _quat.setFromEuler(_euler);
    _scale.set(sx, sy, sz);
    _mat4.compose(_pos, _quat, _scale);
    mesh.setMatrixAt(slot, _mat4);

    if (updateColor || p.wiggleHint > 0.05) {
      if (arch === 'speed-pad' || arch === 'golden-relic') {
        _color.copy(_white);
      } else {
        _color.setHex(p.colorHex);
      }
      if (p.wiggleHint > 0.05) {
        _color.lerp(_white, Math.min(0.24, p.wiggleHint * 0.24));
      }
      mesh.setColorAt(slot, _color);
      if (mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private syncAllProps(props: readonly PropInstance[], timeSec: number, updateColors: boolean): void {
    const total = props.length;
    for (let i = 0; i < total; i++) {
      this.writeInstance(i, props[i], timeSec, updateColors);
    }
    for (const id of ALL_PROP_ARCHETYPES) {
      const mesh = this.meshes[id];
      if (mesh.count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        if (updateColors && mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true;
        }
      }
    }
  }

  private resolvePropIndex(props: readonly PropInstance[], idOrIndex: number): number {
    if (idOrIndex >= 0 && idOrIndex < this.idToIndex.length) {
      const mapped = this.idToIndex[idOrIndex];
      if (mapped !== undefined && mapped >= 0 && mapped < props.length) {
        return mapped;
      }
    }
    if (idOrIndex >= 0 && idOrIndex < props.length) {
      return idOrIndex;
    }
    return -1;
  }

  syncProps(
    props: readonly PropInstance[],
    activeIds: readonly number[],
    dirtyStatic: boolean,
    timeSec: number
  ): void {
    const appended = props.length > this.knownPropCount;
    if (appended) {
      this.registerAppendedProps(props);
    }

    if (dirtyStatic || appended) {
      this.syncAllProps(props, timeSec, appended);
      this.prevActiveIndices.length = 0;
      for (let i = 0; i < activeIds.length; i++) {
        const idx = this.resolvePropIndex(props, activeIds[i]);
        if (idx >= 0) this.prevActiveIndices.push(idx);
      }
      return;
    }

    // Re-sync props that exited active list on the previous frame so resting/swallowed poses land
    for (let i = 0; i < this.prevActiveIndices.length; i++) {
      const idx = this.prevActiveIndices[i];
      if (idx < props.length) {
        this.writeInstance(idx, props[idx], timeSec, true);
        this.meshes[this.propArchList[idx]].instanceMatrix.needsUpdate = true;
      }
    }

    // Sync active lite-physics slots
    this.prevActiveIndices.length = 0;
    for (let i = 0; i < activeIds.length; i++) {
      const idx = this.resolvePropIndex(props, activeIds[i]);
      if (idx < 0) continue;
      this.prevActiveIndices.push(idx);
      this.writeInstance(idx, props[idx], timeSec, true);
      this.meshes[this.propArchList[idx]].instanceMatrix.needsUpdate = true;
    }

    // Gentle idle animations for golden relics and speed pads
    for (let i = 0; i < this.animatedIndices.length; i++) {
      const idx = this.animatedIndices[i];
      const p = props[idx];
      if (p.state === 'sleeping') {
        this.writeInstance(idx, p, timeSec, false);
        this.meshes[this.propArchList[idx]].instanceMatrix.needsUpdate = true;
      }
    }
  }

  getDrawCallCount(): number {
    let count = 0;
    for (const id of ALL_PROP_ARCHETYPES) {
      const mesh = this.meshes[id];
      if (mesh.visible && mesh.count > 0) {
        count++;
      }
    }
    return count;
  }

  dispose(): void {
    for (const id of ALL_PROP_ARCHETYPES) {
      const mesh = this.meshes[id];
      this.scene.remove(mesh);
      // InstancedMesh.dispose() only releases instanceMatrix/instanceColor buffers,
      // leaving the boot-once shared BufferGeometry intact for future sessions.
      mesh.dispose();
    }
    this.stdMat.dispose();
    this.glowMat.dispose();
    this.propArchList.length = 0;
    this.propSlotList.length = 0;
    this.idToIndex.length = 0;
    this.animatedIndices.length = 0;
    this.prevActiveIndices.length = 0;
  }
}
