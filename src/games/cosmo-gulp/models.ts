import * as THREE from 'three';
import {
  COSMO_GULP_PILOTS,
  COSMO_GULP_RINGS,
  COSMO_GULP_TRAILS,
  getCosmeticById,
} from './catalog';
import { getVortexTileTexture, VORTEX_TILE, type CosmoGulpTextures, type DisposalRegistry } from './assets';
import type {
  AlienRingEntity,
  CosmoGulpChapterId,
  CosmoGulpPilotId,
  CosmoGulpRingId,
  GateBarrier,
  PropInstance,
} from './types';

interface ColoredPart {
  geo: THREE.BufferGeometry;
  color: number;
  matrix?: THREE.Matrix4;
}

const buildMat4 = new THREE.Matrix4();
const buildPos = new THREE.Vector3();
const buildEuler = new THREE.Euler();
const buildQuat = new THREE.Quaternion();
const buildScale = new THREE.Vector3();
const buildNormalMat = new THREE.Matrix3();
const buildColor = new THREE.Color();
const buildVec = new THREE.Vector3();

function makeTransform(
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  buildPos.set(x, y, z);
  buildEuler.set(rx, ry, rz);
  buildQuat.setFromEuler(buildEuler);
  buildScale.set(sx, sy, sz);
  m.compose(buildPos, buildQuat, buildScale);
  return m;
}

function makeLathe(pts: ReadonlyArray<readonly [number, number]>, segments = 12): THREE.BufferGeometry {
  const vecs: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length; i++) {
    vecs.push(new THREE.Vector2(pts[i][0], pts[i][1]));
  }
  return new THREE.LatheGeometry(vecs, segments);
}

/**
 * Merges multiple colored low-poly sub-geometries into one single BufferGeometry
 * with linear vertex colors so each character/chassis renders in 1 draw call.
 * Disposes source sub-geometries immediately after copying.
 */
export function mergeColoredParts(parts: readonly ColoredPart[]): THREE.BufferGeometry {
  const prepared: Array<{ geo: THREE.BufferGeometry; color: number; matrix?: THREE.Matrix4 }> = [];
  let totalVerts = 0;

  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    const nonIdx = src.geo.index ? src.geo.toNonIndexed() : src.geo;
    if (!nonIdx.getAttribute('normal')) {
      nonIdx.computeVertexNormals();
    }
    const pos = nonIdx.getAttribute('position');
    totalVerts += pos.count;
    prepared.push({ geo: nonIdx, color: src.color, matrix: src.matrix });
    if (nonIdx !== src.geo) {
      src.geo.dispose();
    }
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i];
    const pos = item.geo.getAttribute('position');
    const norm = item.geo.getAttribute('normal');
    buildColor.setHex(item.color);
    const cr = buildColor.r;
    const cg = buildColor.g;
    const cb = buildColor.b;

    if (item.matrix) {
      buildNormalMat.getNormalMatrix(item.matrix);
    }

    for (let v = 0; v < pos.count; v++) {
      buildVec.set(pos.getX(v), pos.getY(v), pos.getZ(v));
      if (item.matrix) {
        buildVec.applyMatrix4(item.matrix);
      }
      positions[offset] = buildVec.x;
      positions[offset + 1] = buildVec.y;
      positions[offset + 2] = buildVec.z;

      buildVec.set(norm.getX(v), norm.getY(v), norm.getZ(v));
      if (item.matrix) {
        buildVec.applyMatrix3(buildNormalMat).normalize();
      }
      normals[offset] = buildVec.x;
      normals[offset + 1] = buildVec.y;
      normals[offset + 2] = buildVec.z;

      colors[offset] = cr;
      colors[offset + 1] = cg;
      colors[offset + 2] = cb;
      offset += 3;
    }

    item.geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

function hexToNumber(hex: string): number {
  return Number.parseInt(hex.replace('#', ''), 16);
}

function makeStarMeshGeo(outerR: number, innerR: number, depth: number, points: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: outerR * 0.06,
    bevelThickness: depth * 0.35,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.center();
  return geo;
}

function makeChassisGeometry(
  ringId: CosmoGulpRingId,
  primary: number,
  secondary: number,
  accent: number
): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  // Shared low beveled inner lip sitting almost flat (zero occlusion even at Tier 5!).
  const baseLip = new THREE.TorusGeometry(1.01, 0.085, 7, 28);
  baseLip.rotateX(Math.PI / 2);
  parts.push({ geo: baseLip, color: primary, matrix: makeTransform(0, 0.075, 0, 0, 0, 0, 1, 0.62, 1) });

  // Outer stepped trim flange.
  const outerFlange = new THREE.TorusGeometry(1.09, 0.042, 6, 28);
  outerFlange.rotateX(Math.PI / 2);
  parts.push({ geo: outerFlange, color: secondary, matrix: makeTransform(0, 0.042, 0, 0, 0, 0, 1, 0.72, 1) });

  // Crisp forward chevron nose on local +Z so travel direction reads at a glance.
  parts.push({
    geo: new THREE.ConeGeometry(0.11, 0.2, 4),
    color: accent,
    matrix: makeTransform(0, 0.095, 1.15, Math.PI / 2, Math.PI / 4, 0, 1.15, 1, 0.45),
  });

  switch (ringId) {
    case 'brass-obs': {
      // 8 brass observatory porthole rivets + compass ticks.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rx = Math.sin(a) * 1.03;
        const rz = Math.cos(a) * 1.03;
        parts.push({
          geo: new THREE.CylinderGeometry(0.055, 0.068, 0.055, 6),
          color: i % 2 === 0 ? secondary : accent,
          matrix: makeTransform(rx, 0.118, rz, 0, -a, 0),
        });
      }
      // Side sighting tabs.
      parts.push({
        geo: new THREE.BoxGeometry(0.18, 0.05, 0.08),
        color: secondary,
        matrix: makeTransform(1.1, 0.08, 0, 0, 0, 0),
      });
      parts.push({
        geo: new THREE.BoxGeometry(0.18, 0.05, 0.08),
        color: secondary,
        matrix: makeTransform(-1.1, 0.08, 0, 0, 0, 0),
      });
      break;
    }
    case 'mint-saucer': {
      // Wide scalloped cream dome studs around sleek saucer lip.
      const rim = new THREE.TorusGeometry(0.955, 0.032, 5, 24);
      rim.rotateX(Math.PI / 2);
      parts.push({ geo: rim, color: secondary, matrix: makeTransform(0, 0.105, 0, 0, 0, 0, 1, 0.6, 1) });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.15;
        parts.push({
          geo: new THREE.CylinderGeometry(0.045, 0.055, 0.042, 6),
          color: accent,
          matrix: makeTransform(Math.sin(a) * 1.02, 0.12, Math.cos(a) * 1.02),
        });
      }
      break;
    }
    case 'farm-hoop': {
      // Barrel hoop iron brackets + warm honey-oak wood inner collar.
      const innerWood = new THREE.TorusGeometry(0.945, 0.036, 5, 24);
      innerWood.rotateX(Math.PI / 2);
      parts.push({ geo: innerWood, color: secondary, matrix: makeTransform(0, 0.095, 0, 0, 0, 0, 1, 0.8, 1) });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        parts.push({
          geo: new THREE.BoxGeometry(0.13, 0.075, 0.19),
          color: accent,
          matrix: makeTransform(Math.sin(a) * 1.03, 0.088, Math.cos(a) * 1.03, 0, a, 0),
        });
      }
      break;
    }
    case 'coral-reef': {
      // Undulating reef scallop petals & golden shell studs.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const isBig = i % 2 === 0;
        parts.push({
          geo: new THREE.CylinderGeometry(isBig ? 0.085 : 0.06, 0.095, 0.05, 6),
          color: isBig ? secondary : accent,
          matrix: makeTransform(Math.sin(a) * 1.07, 0.078, Math.cos(a) * 1.07, 0, a, 0),
        });
      }
      break;
    }
    case 'candy-swirl': {
      // Alternating candy-cane wedges + mint gumdrop dots.
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const stripeCol = i % 2 === 0 ? secondary : primary;
        parts.push({
          geo: new THREE.BoxGeometry(0.24, 0.085, 0.12),
          color: stripeCol,
          matrix: makeTransform(Math.sin(a) * 1.015, 0.105, Math.cos(a) * 1.015, 0, a, 0.15),
        });
        if (i % 4 === 2) {
          parts.push({
            geo: new THREE.IcosahedronGeometry(0.068, 0),
            color: accent,
            matrix: makeTransform(Math.sin(a) * 1.04, 0.135, Math.cos(a) * 1.04, 0, a, 0, 1, 0.72, 1),
          });
        }
      }
      break;
    }
    case 'aurora-halo': {
      // Faceted crystalline starlight fins with warm amber tips.
      const glow = new THREE.TorusGeometry(0.955, 0.036, 5, 24);
      glow.rotateX(Math.PI / 2);
      parts.push({ geo: glow, color: secondary, matrix: makeTransform(0, 0.108, 0, 0, 0, 0, 1, 0.65, 1) });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        parts.push({
          geo: new THREE.ConeGeometry(0.075, 0.24, 4),
          color: accent,
          matrix: makeTransform(Math.sin(a) * 1.15, 0.082, Math.cos(a) * 1.15, Math.PI / 2, a, 0, 1, 1, 0.45),
        });
      }
      break;
    }
  }

  return mergeColoredParts(parts);
}

function makeScooterParts(primary: number, secondary: number, accent: number): ColoredPart[] {
  const parts: ColoredPart[] = [];
  const darkMetal = 0x263842;

  // Hover-scooter rounded cruiser deck.
  const deck = makeLathe(
    [
      [0.01, -0.06],
      [0.32, -0.05],
      [0.42, 0.0],
      [0.44, 0.08],
      [0.38, 0.14],
      [0.01, 0.15],
    ],
    10
  );
  parts.push({ geo: deck, color: secondary, matrix: makeTransform(0, 0.24, 0, 0, 0, 0, 0.88, 0.85, 1.35) });

  // Bumper trim stripe.
  const bumper = new THREE.TorusGeometry(0.41, 0.045, 5, 12);
  bumper.rotateX(Math.PI / 2);
  parts.push({ geo: bumper, color: accent, matrix: makeTransform(0, 0.29, 0, 0, 0, 0, 0.88, 0.72, 1.32) });

  // Front angled fairing cowling (+Z).
  const cowl = new THREE.CylinderGeometry(0.14, 0.24, 0.34, 8);
  parts.push({ geo: cowl, color: primary, matrix: makeTransform(0, 0.46, 0.34, -0.28, 0, 0, 1.05, 1, 0.65) });

  // Handlebar crossbar + grips.
  const bar = new THREE.CylinderGeometry(0.032, 0.032, 0.56, 6);
  bar.rotateZ(Math.PI / 2);
  parts.push({ geo: bar, color: darkMetal, matrix: makeTransform(0, 0.62, 0.28) });
  parts.push({
    geo: new THREE.CylinderGeometry(0.044, 0.044, 0.1, 6),
    color: accent,
    matrix: makeTransform(-0.27, 0.62, 0.28, 0, 0, Math.PI / 2),
  });
  parts.push({
    geo: new THREE.CylinderGeometry(0.044, 0.044, 0.1, 6),
    color: accent,
    matrix: makeTransform(0.27, 0.62, 0.28, 0, 0, Math.PI / 2),
  });

  // Twin side thruster nacelles (-Z).
  for (const side of [-1, 1]) {
    const pod = new THREE.CylinderGeometry(0.085, 0.115, 0.36, 7);
    pod.rotateX(Math.PI / 2);
    parts.push({ geo: pod, color: darkMetal, matrix: makeTransform(side * 0.28, 0.25, -0.34) });
    const nozzle = new THREE.TorusGeometry(0.095, 0.022, 5, 8);
    parts.push({ geo: nozzle, color: accent, matrix: makeTransform(side * 0.28, 0.25, -0.52) });
  }

  return parts;
}

function addCuteEyesAndSmile(
  parts: ColoredPart[],
  eyeY: number,
  eyeZ: number,
  eyeSpread: number,
  eyeScale: number,
  smileColor: number
): void {
  const darkEye = 0x16242b;
  const white = 0xffffff;
  for (const side of [-1, 1]) {
    parts.push({
      geo: new THREE.IcosahedronGeometry(0.082 * eyeScale, 1),
      color: darkEye,
      matrix: makeTransform(side * eyeSpread, eyeY, eyeZ, 0, 0, 0, 0.92, 1.08, 0.55),
    });
    // Crisp specular eye sparkle dot.
    parts.push({
      geo: new THREE.IcosahedronGeometry(0.03 * eyeScale, 0),
      color: white,
      matrix: makeTransform(side * eyeSpread - side * 0.018 * eyeScale, eyeY + 0.028 * eyeScale, eyeZ + 0.038 * eyeScale),
    });
  }
  // Happy curved smile pill.
  const smile = new THREE.TorusGeometry(0.08 * eyeScale, 0.02 * eyeScale, 5, 8, Math.PI);
  parts.push({
    geo: smile,
    color: smileColor,
    matrix: makeTransform(0, eyeY - 0.11 * eyeScale, eyeZ + 0.015, 0, 0, Math.PI, 1.05, 0.72, 0.6),
  });
}

function makePilotAndScooterGeometry(
  pilotId: CosmoGulpPilotId,
  primary: number,
  secondary: number,
  accent: number
): THREE.BufferGeometry {
  const parts: ColoredPart[] = makeScooterParts(primary, secondary, accent);
  const darkInk = 0x16242b;
  const white = 0xffffff;

  switch (pilotId) {
    case 'zib': {
      // Sculpted pear body + cream belly patch + explorer scarf + twin springy antennae.
      const torso = makeLathe(
        [
          [0.01, 0.0],
          [0.24, 0.02],
          [0.27, 0.16],
          [0.22, 0.34],
          [0.14, 0.42],
          [0.01, 0.43],
        ],
        10
      );
      parts.push({ geo: torso, color: primary, matrix: makeTransform(0, 0.33, -0.02) });
      // Cream belly oval.
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.16, 1),
        color: secondary,
        matrix: makeTransform(0, 0.52, 0.13, 0, 0, 0, 0.95, 1.05, 0.5),
      });
      // Cozy tangerine scarf + fluttering tail.
      const scarf = new THREE.TorusGeometry(0.18, 0.055, 6, 10);
      scarf.rotateX(Math.PI / 2);
      parts.push({ geo: scarf, color: accent, matrix: makeTransform(0, 0.72, -0.01) });
      parts.push({
        geo: new THREE.BoxGeometry(0.11, 0.06, 0.3),
        color: accent,
        matrix: makeTransform(0.14, 0.69, -0.22, -0.18, 0.25, 0.12),
      });
      // Expressive wide rounded head.
      const head = makeLathe(
        [
          [0.01, -0.19],
          [0.24, -0.15],
          [0.32, 0.0],
          [0.29, 0.17],
          [0.14, 0.25],
          [0.01, 0.27],
        ],
        12
      );
      parts.push({ geo: head, color: primary, matrix: makeTransform(0, 0.94, 0.0, 0, 0, 0, 1.12, 0.96, 0.94) });
      // Rosy cheek blushes.
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.IcosahedronGeometry(0.052, 0),
          color: 0xff8a7a,
          matrix: makeTransform(s * 0.22, 0.89, 0.23, 0, 0, 0, 1.2, 0.72, 0.45),
        });
      }
      addCuteEyesAndSmile(parts, 0.97, 0.26, 0.125, 1.05, darkInk);
      // Twin springy antennae with bobbles!
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.022, 0.028, 0.26, 5),
          color: primary,
          matrix: makeTransform(s * 0.18, 1.26, -0.02, 0, 0, -s * 0.32),
        });
        parts.push({
          geo: new THREE.IcosahedronGeometry(0.068, 1),
          color: accent,
          matrix: makeTransform(s * 0.24, 1.38, -0.02),
        });
      }
      // Reaching arms onto handlebars.
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.055, 0.05, 0.32, 6),
          color: primary,
          matrix: makeTransform(s * 0.23, 0.62, 0.16, 1.25, -s * 0.22, 0),
        });
      }
      break;
    }

    case 'luma': {
      // Sleek star-visor astronaut alien with glowing crest.
      const suit = makeLathe(
        [
          [0.01, 0.0],
          [0.24, 0.02],
          [0.26, 0.2],
          [0.2, 0.38],
          [0.01, 0.42],
        ],
        10
      );
      parts.push({ geo: suit, color: secondary, matrix: makeTransform(0, 0.33, -0.02) });
      // Teal shoulder yoke & gold star chest badge.
      const yoke = new THREE.TorusGeometry(0.2, 0.06, 6, 10);
      yoke.rotateX(Math.PI / 2);
      parts.push({ geo: yoke, color: primary, matrix: makeTransform(0, 0.69, -0.02) });
      parts.push({
        geo: makeStarMeshGeo(0.09, 0.042, 0.04, 5),
        color: accent,
        matrix: makeTransform(0, 0.56, 0.23),
      });
      // Sleek round helmet.
      const helmet = makeLathe(
        [
          [0.01, -0.22],
          [0.26, -0.17],
          [0.33, 0.02],
          [0.28, 0.22],
          [0.01, 0.3],
        ],
        12
      );
      parts.push({ geo: helmet, color: secondary, matrix: makeTransform(0, 0.96, 0.0, 0, 0, 0, 1.02, 0.98, 1.04) });
      // Wraparound golden visor glass.
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.26, 1),
        color: 0x1a3e4d,
        matrix: makeTransform(0, 0.96, 0.14, 0, 0, 0, 1.06, 0.62, 0.72),
      });
      // Bright star eyes on visor.
      for (const s of [-1, 1]) {
        parts.push({
          geo: makeStarMeshGeo(0.068, 0.032, 0.024, 4),
          color: accent,
          matrix: makeTransform(s * 0.1, 0.97, 0.33),
        });
      }
      // Swept-back golden helmet crest.
      parts.push({
        geo: new THREE.BoxGeometry(0.07, 0.18, 0.4),
        color: accent,
        matrix: makeTransform(0, 1.24, -0.06, -0.35, 0, 0),
      });
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.055, 0.05, 0.32, 6),
          color: primary,
          matrix: makeTransform(s * 0.24, 0.62, 0.16, 1.25, -s * 0.2, 0),
        });
      }
      break;
    }

    case 'bloop': {
      // Bouncy pear-shaped jelly cyclops + cute teal side bow!
      const jelly = makeLathe(
        [
          [0.01, 0.0],
          [0.34, 0.03],
          [0.41, 0.22],
          [0.38, 0.46],
          [0.29, 0.68],
          [0.14, 0.82],
          [0.01, 0.85],
        ],
        12
      );
      parts.push({ geo: jelly, color: primary, matrix: makeTransform(0, 0.34, -0.01, 0, 0, 0, 1.02, 1.02, 0.96) });
      // Cream tummy highlight band.
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.22, 1),
        color: secondary,
        matrix: makeTransform(0, 0.54, 0.23, 0, 0, 0, 1.05, 0.85, 0.48),
      });
      // Giant expressive cyclops eye!
      parts.push({
        geo: new THREE.CylinderGeometry(0.2, 0.2, 0.09, 12),
        color: white,
        matrix: makeTransform(0, 0.88, 0.27, Math.PI / 2, 0, 0, 1.02, 1, 1.06),
      });
      parts.push({
        geo: new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10),
        color: accent,
        matrix: makeTransform(0, 0.88, 0.29, Math.PI / 2, 0, 0),
      });
      parts.push({
        geo: new THREE.CylinderGeometry(0.06, 0.06, 0.11, 8),
        color: darkInk,
        matrix: makeTransform(0, 0.88, 0.3, Math.PI / 2, 0, 0),
      });
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.04, 0),
        color: white,
        matrix: makeTransform(-0.045, 0.93, 0.355),
      });
      // Cute side-tucked teal bow ribbon on top!
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.ConeGeometry(0.1, 0.18, 4),
          color: accent,
          matrix: makeTransform(0.12 + s * 0.11, 1.18, 0.02, 0, 0, s * Math.PI * 0.5, 0.72, 1, 0.65),
        });
      }
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.055, 0),
        color: secondary,
        matrix: makeTransform(0.12, 1.18, 0.04),
      });
      // Happy flippers holding handlebars.
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.IcosahedronGeometry(0.1, 1),
          color: primary,
          matrix: makeTransform(s * 0.29, 0.62, 0.22, 0.2, 0, 0, 0.85, 0.65, 1.45),
        });
      }
      break;
    }

    case 'kiki': {
      // Astro cat-alien with perked ears, whiskers, bubble helmet frame & curled tail!
      const body = makeLathe(
        [
          [0.01, 0.0],
          [0.24, 0.03],
          [0.26, 0.2],
          [0.19, 0.38],
          [0.01, 0.41],
        ],
        10
      );
      parts.push({ geo: body, color: primary, matrix: makeTransform(0, 0.33, -0.02) });
      // Golden collar bell.
      const collar = new THREE.TorusGeometry(0.18, 0.04, 5, 10);
      collar.rotateX(Math.PI / 2);
      parts.push({ geo: collar, color: accent, matrix: makeTransform(0, 0.71, 0) });
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.058, 0),
        color: accent,
        matrix: makeTransform(0, 0.66, 0.19),
      });
      // Rounded head + cream muzzle plate.
      const head = makeLathe(
        [
          [0.01, -0.2],
          [0.26, -0.15],
          [0.31, 0.02],
          [0.26, 0.2],
          [0.01, 0.26],
        ],
        12
      );
      parts.push({ geo: head, color: primary, matrix: makeTransform(0, 0.94, 0.0, 0, 0, 0, 1.1, 0.96, 0.96) });
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.15, 1),
        color: secondary,
        matrix: makeTransform(0, 0.87, 0.24, 0, 0, 0, 1.25, 0.72, 0.5),
      });
      // Tall astro cat ears with cream inner triangles!
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.ConeGeometry(0.125, 0.28, 4),
          color: primary,
          matrix: makeTransform(s * 0.21, 1.22, -0.02, 0, Math.PI / 4, -s * 0.28, 1.0, 1.0, 0.55),
        });
        parts.push({
          geo: new THREE.ConeGeometry(0.068, 0.17, 4),
          color: secondary,
          matrix: makeTransform(s * 0.2, 1.2, 0.04, 0, Math.PI / 4, -s * 0.28, 0.9, 0.95, 0.45),
        });
        // Tiny golden whiskers.
        for (const wy of [-0.02, 0.03]) {
          parts.push({
            geo: new THREE.BoxGeometry(0.14, 0.018, 0.018),
            color: accent,
            matrix: makeTransform(s * 0.28, 0.88 + wy, 0.22, 0, -s * 0.25, s * (wy * 4)),
          });
        }
      }
      // Cute pink nose dot + eyes.
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.038, 0),
        color: accent,
        matrix: makeTransform(0, 0.9, 0.31),
      });
      addCuteEyesAndSmile(parts, 0.98, 0.27, 0.125, 0.98, darkInk);
      // Bubble helmet rim ring around face.
      const rim = new THREE.TorusGeometry(0.32, 0.028, 5, 16);
      parts.push({ geo: rim, color: secondary, matrix: makeTransform(0, 0.94, 0.14) });
      // Curled tail behind seat.
      parts.push({
        geo: new THREE.TorusGeometry(0.13, 0.04, 5, 8, Math.PI * 1.4),
        color: primary,
        matrix: makeTransform(0, 0.58, -0.32, 0, Math.PI / 2, 0.6),
      });
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.052, 0.048, 0.32, 6),
          color: primary,
          matrix: makeTransform(s * 0.23, 0.62, 0.16, 1.25, -s * 0.22, 0),
        });
      }
      break;
    }

    case 'boto': {
      // Chunky retro tin toy-bot with coiled spring antenna & painted smile plate!
      parts.push({
        geo: new THREE.BoxGeometry(0.46, 0.42, 0.34),
        color: primary,
        matrix: makeTransform(0, 0.54, -0.02),
      });
      // Chest instrument panel + dials.
      parts.push({
        geo: new THREE.BoxGeometry(0.3, 0.18, 0.06),
        color: secondary,
        matrix: makeTransform(0, 0.56, 0.16),
      });
      parts.push({
        geo: new THREE.CylinderGeometry(0.04, 0.04, 0.04, 6),
        color: accent,
        matrix: makeTransform(-0.08, 0.56, 0.19, Math.PI / 2, 0, 0),
      });
      parts.push({
        geo: new THREE.CylinderGeometry(0.04, 0.04, 0.04, 6),
        color: 0x45c4b0,
        matrix: makeTransform(0.08, 0.56, 0.19, Math.PI / 2, 0, 0),
      });
      // Riveted shoulder pads.
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.11, 0.12, 0.16, 7),
          color: accent,
          matrix: makeTransform(s * 0.28, 0.67, -0.02, 0, 0, Math.PI / 2),
        });
        parts.push({
          geo: new THREE.CylinderGeometry(0.055, 0.05, 0.32, 6),
          color: secondary,
          matrix: makeTransform(s * 0.26, 0.62, 0.16, 1.25, -s * 0.18, 0),
        });
      }
      // Sturdy retro toy-bot head.
      parts.push({
        geo: new THREE.BoxGeometry(0.56, 0.44, 0.44),
        color: primary,
        matrix: makeTransform(0, 0.99, 0.0),
      });
      // Cream visor & painted smile plate.
      parts.push({
        geo: new THREE.BoxGeometry(0.42, 0.16, 0.06),
        color: secondary,
        matrix: makeTransform(0, 1.03, 0.22),
      });
      addCuteEyesAndSmile(parts, 1.03, 0.245, 0.115, 0.92, accent);
      // Glowing amber ear-bolts.
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.085, 0.085, 0.08, 7),
          color: accent,
          matrix: makeTransform(s * 0.31, 0.99, 0, 0, 0, Math.PI / 2),
        });
      }
      // Coiled spring antenna!
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.TorusGeometry(0.055 - i * 0.008, 0.018, 4, 8);
        ring.rotateX(Math.PI / 2);
        parts.push({ geo: ring, color: secondary, matrix: makeTransform(0, 1.24 + i * 0.065, 0) });
      }
      parts.push({
        geo: new THREE.IcosahedronGeometry(0.072, 1),
        color: accent,
        matrix: makeTransform(0, 1.44, 0),
      });
      break;
    }

    case 'nova': {
      // Golden star-crowned cosmic alien with midnight cape & floating mini halo!
      const cloak = makeLathe(
        [
          [0.01, 0.0],
          [0.32, 0.02],
          [0.29, 0.16],
          [0.21, 0.38],
          [0.01, 0.42],
        ],
        10
      );
      parts.push({ geo: cloak, color: secondary, matrix: makeTransform(0, 0.33, -0.04) });
      // Flowing cosmic cape trim.
      parts.push({
        geo: new THREE.BoxGeometry(0.42, 0.32, 0.06),
        color: secondary,
        matrix: makeTransform(0, 0.56, -0.25, 0.36, 0, 0),
      });
      const collar = new THREE.TorusGeometry(0.2, 0.045, 5, 10);
      collar.rotateX(Math.PI / 2);
      parts.push({ geo: collar, color: accent, matrix: makeTransform(0, 0.71, -0.01) });
      // Warm golden sculpted head.
      const head = makeLathe(
        [
          [0.01, -0.21],
          [0.25, -0.16],
          [0.31, 0.01],
          [0.26, 0.19],
          [0.01, 0.25],
        ],
        12
      );
      parts.push({ geo: head, color: primary, matrix: makeTransform(0, 0.96, 0, 0, 0, 0, 1.08, 0.98, 0.96) });
      addCuteEyesAndSmile(parts, 0.98, 0.265, 0.12, 1.0, secondary);
      // 5-point sculpted golden star crown!
      parts.push({
        geo: new THREE.CylinderGeometry(0.21, 0.18, 0.11, 8),
        color: primary,
        matrix: makeTransform(0, 1.21, 0),
      });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        parts.push({
          geo: new THREE.ConeGeometry(0.065, 0.18, 4),
          color: i === 0 ? accent : primary,
          matrix: makeTransform(Math.sin(a) * 0.16, 1.33, Math.cos(a) * 0.16),
        });
      }
      // Tilted floating cyan mini halo!
      const halo = new THREE.TorusGeometry(0.32, 0.026, 5, 16);
      halo.rotateX(Math.PI / 2);
      parts.push({ geo: halo, color: accent, matrix: makeTransform(0, 1.48, -0.02, 0.24, 0, 0.18) });
      for (const s of [-1, 1]) {
        parts.push({
          geo: new THREE.CylinderGeometry(0.052, 0.048, 0.32, 6),
          color: secondary,
          matrix: makeTransform(s * 0.23, 0.62, 0.16, 1.25, -s * 0.2, 0),
        });
      }
      break;
    }
  }

  return mergeColoredParts(parts);
}

function makeCrownGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];
  parts.push({
    geo: new THREE.CylinderGeometry(0.28, 0.22, 0.14, 10),
    color: 0xffc83d,
    matrix: makeTransform(0, 0.07, 0),
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push({
      geo: new THREE.ConeGeometry(0.08, 0.22, 4),
      color: 0xffd85a,
      matrix: makeTransform(Math.sin(a) * 0.21, 0.22, Math.cos(a) * 0.21),
    });
    parts.push({
      geo: new THREE.IcosahedronGeometry(0.04, 0),
      color: i % 2 === 0 ? 0xe64a3b : 0x38d9cf,
      matrix: makeTransform(Math.sin(a) * 0.25, 0.08, Math.cos(a) * 0.25),
    });
  }
  return mergeColoredParts(parts);
}

function makeDizzyStarsGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    parts.push({
      geo: makeStarMeshGeo(0.15, 0.065, 0.045, 4),
      color: i === 1 ? 0xffffff : 0xffe04a,
      matrix: makeTransform(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5, -0.45, a, 0),
    });
  }
  return mergeColoredParts(parts);
}

export interface AlienRingVisual {
  ringId: number;
  root: THREE.Group;
  ringGroup: THREE.Group;
  chassisMesh: THREE.Mesh;
  swirlMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  pilotGroup: THREE.Group;
  pilotMesh: THREE.Mesh;
  thrusterMesh: THREE.Mesh;
  thrusterMat: THREE.MeshBasicMaterial;
  crownMesh: THREE.Mesh;
  dizzyGroup: THREE.Group;
  swirlSpin: number;
  smoothedYaw: number;
  bankAngle: number;
  hopPhase: number;
  trailPrimaryHex: number;
  trailSecondaryHex: number;
  trailAccentHex: number;
  trailId: AlienRingEntity['trailId'];
}

export function buildAlienRingVisual(
  ring: AlienRingEntity,
  textures: CosmoGulpTextures,
  registry: DisposalRegistry
): AlienRingVisual {
  const ringDef = getCosmeticById(COSMO_GULP_RINGS, ring.ringId);
  const pilotDef = getCosmeticById(COSMO_GULP_PILOTS, ring.pilotId);
  const trailDef = getCosmeticById(COSMO_GULP_TRAILS, ring.trailId);

  const primaryRing = ring.isPlayer ? hexToNumber(ringDef.primaryHex) : ring.colorHex;
  const secondaryRing = ring.isPlayer ? hexToNumber(ringDef.secondaryHex) : ring.accentHex;
  const accentRing = ring.isPlayer ? hexToNumber(ringDef.accentHex) : 0xfff2c2;

  const pilotPrimary = ring.isPlayer ? hexToNumber(pilotDef.primaryHex) : ring.colorHex;
  const pilotSecondary = ring.isPlayer ? hexToNumber(pilotDef.secondaryHex) : 0xfff5e0;
  const pilotAccent = ring.isPlayer ? hexToNumber(pilotDef.accentHex) : ring.accentHex;

  const root = new THREE.Group();
  root.position.set(ring.x, 0, ring.z);

  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.03;
  root.add(ringGroup);

  // 1. Flat beveled ring chassis (1 draw call, zero occlusion).
  const chassisGeo = registry.trackGeo(
    makeChassisGeometry(ring.ringId, primaryRing, secondaryRing, accentRing)
  );
  const chassisMat = registry.trackMat(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })
  );
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  chassisMesh.renderOrder = 2;
  ringGroup.add(chassisMesh);

  // 2. Swirling inner portal disc (1 draw call).
  const swirlTex = getVortexTileTexture(textures.vortexAtlas, VORTEX_TILE.SWIRL, registry);
  const swirlGeo = registry.trackGeo(new THREE.CircleGeometry(0.96, 24));
  swirlGeo.rotateX(-Math.PI / 2);
  const swirlMat = registry.trackMat(
    new THREE.MeshBasicMaterial({
      map: swirlTex,
      color: primaryRing,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const swirlMesh = new THREE.Mesh(swirlGeo, swirlMat);
  swirlMesh.position.y = 0.018;
  swirlMesh.renderOrder = 1;
  ringGroup.add(swirlMesh);

  // 3. Outer warning / surge pulse halo (hidden when idle -> 0 draw calls!).
  const haloGeo = registry.trackGeo(new THREE.RingGeometry(1.06, 1.32, 28));
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = registry.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7b29,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.y = 0.032;
  haloMesh.renderOrder = 3;
  haloMesh.visible = false;
  ringGroup.add(haloMesh);

  // 4. Rim-rider alien buddy on compact toy hover-scooter (1 draw call!).
  const pilotGroup = new THREE.Group();
  root.add(pilotGroup);

  const pilotGeo = registry.trackGeo(
    makePilotAndScooterGeometry(ring.pilotId, pilotPrimary, pilotSecondary, pilotAccent)
  );
  const pilotMat = registry.trackMat(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })
  );
  const pilotMesh = new THREE.Mesh(pilotGeo, pilotMat);
  pilotGroup.add(pilotMesh);

  // Soft thruster glow behind scooter (-Z).
  const thrusterGeo = registry.trackGeo(new THREE.ConeGeometry(0.14, 0.42, 7));
  thrusterGeo.rotateX(-Math.PI / 2);
  const thrusterMat = registry.trackMat(
    new THREE.MeshBasicMaterial({
      color: hexToNumber(trailDef.primaryHex),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const thrusterMesh = new THREE.Mesh(thrusterGeo, thrusterMat);
  thrusterMesh.position.set(0, 0.25, -0.74);
  pilotGroup.add(thrusterMesh);

  // 5. Optional #1 Leader Crown (hidden unless leader -> 0 draw calls!).
  const crownGeo = registry.trackGeo(makeCrownGeometry());
  const crownMat = registry.trackMat(
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })
  );
  const crownMesh = new THREE.Mesh(crownGeo, crownMat);
  crownMesh.position.set(0, 1.56, 0);
  crownMesh.visible = false;
  pilotGroup.add(crownMesh);

  // 6. Optional dizzy stars halo (hidden unless dizzy -> 0 draw calls!).
  const dizzyGroup = new THREE.Group();
  dizzyGroup.position.set(0, 1.48, 0);
  dizzyGroup.visible = false;
  const dizzyGeo = registry.trackGeo(makeDizzyStarsGeometry());
  const dizzyMat = registry.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }));
  dizzyGroup.add(new THREE.Mesh(dizzyGeo, dizzyMat));
  pilotGroup.add(dizzyGroup);

  const initSpeedSq = ring.vx * ring.vx + ring.vz * ring.vz;
  const initYaw = initSpeedSq > 0.04 ? Math.atan2(ring.vx, ring.vz) : ring.facingYaw;

  return {
    ringId: ring.id,
    root,
    ringGroup,
    chassisMesh,
    swirlMesh,
    haloMesh,
    haloMat,
    pilotGroup,
    pilotMesh,
    thrusterMesh,
    thrusterMat,
    crownMesh,
    dizzyGroup,
    swirlSpin: 0,
    smoothedYaw: initYaw,
    bankAngle: 0,
    hopPhase: 0,
    trailPrimaryHex: hexToNumber(trailDef.primaryHex),
    trailSecondaryHex: hexToNumber(trailDef.secondaryHex),
    trailAccentHex: hexToNumber(trailDef.accentHex),
    trailId: ring.trailId,
  };
}

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function updateAlienRingVisual(
  visual: AlienRingVisual,
  ring: AlienRingEntity,
  timeSec: number,
  dt: number,
  isLeader: boolean,
  reducedMotion: boolean
): void {
  if (ring.respawnTimer > 0) {
    visual.root.visible = false;
    return;
  }
  visual.root.visible = true;
  visual.root.position.set(ring.x, 0, ring.z);

  const r = Math.max(0.5, ring.radius);
  // Keep vertical rim height gentle even at Titan/Mega scale so the interior never occludes props!
  const rimYScale = Math.min(1.55, 0.92 + r * 0.09);
  visual.ringGroup.scale.set(r, rimYScale, r);

  // Smoothly face velocity direction (falls back cleanly to ring.facingYaw when stationary).
  const speedSq = ring.vx * ring.vx + ring.vz * ring.vz;
  const speed = Math.sqrt(speedSq);
  const targetYaw = speed > 0.2 ? Math.atan2(ring.vx, ring.vz) : ring.facingYaw;
  const yawDiff = normalizeAngleDelta(targetYaw - visual.smoothedYaw);
  const turnLerp = Math.min(1, dt * 11);
  visual.smoothedYaw += yawDiff * turnLerp;

  visual.chassisMesh.rotation.y = visual.smoothedYaw;

  // Swirl rotates faster during Magnet Surge / Boost!
  if (!reducedMotion) {
    const spinRate = ring.surgeTimer > 0 ? 4.6 : ring.boostTimer > 0 ? 2.8 : 1.35 + Math.min(1.1, speed * 0.08);
    visual.swirlSpin -= dt * spinRate;
  }
  visual.swirlMesh.rotation.y = visual.swirlSpin;

  // Outer pulse halo: tangerine boing flash OR cyan-gold surge glow.
  if (ring.boingFlashTimer > 0) {
    visual.haloMesh.visible = true;
    const t = Math.min(1, ring.boingFlashTimer / 0.25);
    visual.haloMat.color.setHex(0xff7b29);
    visual.haloMat.opacity = 0.72 * t;
    const pulse = 1.0 + (1 - t) * 0.14;
    visual.haloMesh.scale.set(pulse, 1, pulse);
  } else if (ring.surgeTimer > 0) {
    visual.haloMesh.visible = true;
    const wave = reducedMotion ? 0.5 : Math.sin(timeSec * 12) * 0.5 + 0.5;
    visual.haloMat.color.setHex(wave > 0.45 ? 0x42f5e0 : 0xffe066);
    visual.haloMat.opacity = 0.48 + wave * 0.28;
    const pulse = 1.0 + wave * 0.1;
    visual.haloMesh.scale.set(pulse, 1, pulse);
  } else if (ring.boostTimer > 0) {
    visual.haloMesh.visible = true;
    visual.haloMat.color.setHex(0xffd254);
    visual.haloMat.opacity = 0.35;
    visual.haloMesh.scale.set(1.04, 1, 1.04);
  } else {
    visual.haloMesh.visible = false;
  }

  // Rim-Rider Alien Buddy positioned neatly on outer REAR rim (never covers the hole!).
  const rimOffset = r + 0.55;
  const sinY = Math.sin(visual.smoothedYaw);
  const cosY = Math.cos(visual.smoothedYaw);
  const buddyScale = 0.9 + r * 0.12;

  let bobY = 0;
  if (!reducedMotion) {
    bobY = Math.sin(timeSec * 4.5 + ring.id * 1.4) * 0.08 + Math.min(0.12, speed * 0.008);
  }
  let hopY = 0;
  let celebrateSpin = 0;
  if (ring.celebrateTimer > 0) {
    visual.hopPhase += dt * 11;
    hopY = Math.abs(Math.sin(visual.hopPhase)) * 0.55;
    if (!reducedMotion) {
      celebrateSpin = Math.sin(visual.hopPhase * 0.5) * 0.35;
    }
  } else {
    visual.hopPhase = 0;
  }

  visual.pilotGroup.position.set(-sinY * rimOffset, 0.04 + bobY + hopY, -cosY * rimOffset);
  visual.pilotGroup.scale.setScalar(buddyScale);

  // Bank playfully into turns; dizzy wobble & spin when bumped by bigger rival!
  const targetBank = Math.max(-0.34, Math.min(0.34, -yawDiff * 0.9));
  visual.bankAngle += (targetBank - visual.bankAngle) * Math.min(1, dt * 10);

  if (ring.dizzyTimer > 0) {
    const dizzySpin = reducedMotion ? 0 : timeSec * 12;
    visual.pilotGroup.rotation.set(0.12, visual.smoothedYaw + dizzySpin, Math.sin(timeSec * 16) * 0.22);
    visual.dizzyGroup.visible = true;
    visual.dizzyGroup.rotation.y = reducedMotion ? 0 : timeSec * 7.5;
  } else {
    const forwardPitch = Math.min(0.22, speed * 0.018);
    // Subtle joyful bounce squash when chaining combos!
    if (ring.combo >= 3 && !reducedMotion) {
      const bounce = Math.sin(timeSec * 14) * 0.05;
      visual.pilotMesh.scale.set(1 - bounce * 0.5, 1 + bounce, 1 - bounce * 0.5);
    } else {
      visual.pilotMesh.scale.set(1, 1, 1);
    }
    visual.pilotGroup.rotation.set(forwardPitch, visual.smoothedYaw + celebrateSpin, visual.bankAngle);
    visual.dizzyGroup.visible = false;
  }

  // Hover-scooter thruster glow (player only when moving or surging, saving rival draw calls).
  const showThruster = ring.isPlayer && (speed > 0.35 || ring.surgeTimer > 0 || ring.boostTimer > 0);
  visual.thrusterMesh.visible = showThruster;
  if (showThruster) {
    const thrust = Math.min(1.8, 0.45 + speed * 0.08 + (ring.surgeTimer > 0 ? 0.65 : 0));
    const flicker = reducedMotion ? 1.0 : 0.88 + Math.sin(timeSec * 28 + ring.id) * 0.14;
    visual.thrusterMesh.scale.set(0.85, 0.85, thrust * flicker);
    visual.thrusterMat.opacity = ring.surgeTimer > 0 ? 0.92 : 0.58;
    visual.thrusterMat.color.setHex(ring.surgeTimer > 0 ? 0xffe066 : visual.trailPrimaryHex);
  }

  // Leader crown bob.
  visual.crownMesh.visible = isLeader;
  if (isLeader) {
    visual.crownMesh.position.y = 1.56 + (reducedMotion ? 0 : Math.sin(timeSec * 3.8) * 0.06);
    visual.crownMesh.rotation.y = reducedMotion ? 0 : timeSec * 1.4;
  }
}

export interface GateRingVisual {
  gateId: string;
  group: THREE.Group;
  bandMesh: THREE.Mesh;
  bandMat: THREE.MeshBasicMaterial;
  dashMesh: THREE.Mesh;
  dashMat: THREE.MeshBasicMaterial;
  pylonsInst: THREE.InstancedMesh;
  pylonMat: THREE.MeshLambertMaterial;
}

const PYLON_COUNT = 12;

export function buildGateVisuals(
  gates: readonly GateBarrier[],
  scene: THREE.Scene,
  registry: DisposalRegistry
): GateRingVisual[] {
  const visuals: GateRingVisual[] = [];

  // Shared observatory pylon geometry (1 InstancedMesh per gate -> 1 draw call for all 12 pylons!).
  const pylonGeo = registry.trackGeo(
    mergeColoredParts([
      {
        geo: new THREE.CylinderGeometry(0.32, 0.46, 0.24, 6),
        color: 0x3b4f59,
        matrix: makeTransform(0, 0.12, 0),
      },
      {
        geo: new THREE.CylinderGeometry(0.18, 0.26, 1.38, 6),
        color: 0xd9a441,
        matrix: makeTransform(0, 0.88, 0),
      },
      {
        geo: new THREE.IcosahedronGeometry(0.24, 0),
        color: 0x42f5e0,
        matrix: makeTransform(0, 1.66, 0),
      },
    ])
  );

  for (let i = 0; i < gates.length; i++) {
    const gate = gates[i];
    const r = gate.ringBoundaryRadius;
    const gateColor = gate.zoneToUnlock === 2 ? 0x35e0d4 : 0xffb838;

    const group = new THREE.Group();

    // Translucent barrier band.
    const bandGeo = registry.trackGeo(new THREE.CylinderGeometry(r, r, 0.85, 48, 1, true));
    const bandMat = registry.trackMat(
      new THREE.MeshBasicMaterial({
        color: gateColor,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.position.y = 0.42;
    bandMesh.renderOrder = 2;
    group.add(bandMesh);

    // Glowing dashed upper ring rail (merged into 1 draw call!).
    const dashParts: ColoredPart[] = [];
    const dashCount = 24;
    const segLen = (Math.PI * 2 * r) / dashCount * 0.56;
    for (let d = 0; d < dashCount; d++) {
      const a = (d / dashCount) * Math.PI * 2;
      dashParts.push({
        geo: new THREE.BoxGeometry(segLen, 0.11, 0.12),
        color: gateColor,
        matrix: makeTransform(Math.sin(a) * r, 0.92, Math.cos(a) * r, 0, a, 0),
      });
    }
    const dashGeo = registry.trackGeo(mergeColoredParts(dashParts));
    const dashMat = registry.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      })
    );
    const dashMesh = new THREE.Mesh(dashGeo, dashMat);
    dashMesh.renderOrder = 3;
    group.add(dashMesh);

    // 12 low-poly observatory pylons along perimeter.
    const pylonMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        opacity: 1,
      })
    );
    const pylonsInst = new THREE.InstancedMesh(pylonGeo, pylonMat, PYLON_COUNT);
    for (let p = 0; p < PYLON_COUNT; p++) {
      const a = (p / PYLON_COUNT) * Math.PI * 2;
      buildMat4.copy(makeTransform(Math.sin(a) * r, 0, Math.cos(a) * r, 0, a, 0));
      pylonsInst.setMatrixAt(p, buildMat4);
    }
    pylonsInst.instanceMatrix.needsUpdate = true;
    group.add(pylonsInst);

    scene.add(group);
    visuals.push({
      gateId: gate.id,
      group,
      bandMesh,
      bandMat,
      dashMesh,
      dashMat,
      pylonsInst,
      pylonMat,
    });
  }

  return visuals;
}

export function updateGateVisuals(
  visuals: readonly GateRingVisual[],
  gates: readonly GateBarrier[],
  timeSec: number,
  reducedMotion: boolean
): void {
  for (let i = 0; i < visuals.length; i++) {
    const vis = visuals[i];
    let gate: GateBarrier | undefined;
    for (let g = 0; g < gates.length; g++) {
      if (gates[g].id === vis.gateId) {
        gate = gates[g];
        break;
      }
    }
    if (!gate) {
      vis.group.visible = false;
      continue;
    }

    const anim = Math.max(0, Math.min(1, gate.openAnim));
    if (gate.opened && anim >= 0.99) {
      vis.group.visible = false;
      continue;
    }

    vis.group.visible = true;
    const inv = 1 - anim;
    const sinkY = -anim * 2.2;
    vis.group.position.y = sinkY;

    const pulse = reducedMotion ? 1.0 : 0.85 + Math.sin(timeSec * 3.4 + i) * 0.15;
    vis.bandMat.opacity = 0.28 * inv * pulse;
    vis.dashMat.opacity = 0.86 * inv;
    vis.pylonMat.opacity = inv;

    if (!reducedMotion) {
      vis.dashMesh.rotation.y = timeSec * 0.08 * (i % 2 === 0 ? 1 : -1);
    }
  }
}

export interface LandmarkAccentVisual {
  chapterId: CosmoGulpChapterId;
  root: THREE.Group;
  spinGroupA: THREE.Group;
  spinGroupB: THREE.Group | null;
  baseOffsetY: number;
}

export function buildLandmarkAccent(
  chapterId: CosmoGulpChapterId,
  landmarkProp: PropInstance | undefined,
  scene: THREE.Scene,
  registry: DisposalRegistry
): LandmarkAccentVisual | null {
  if (!landmarkProp) return null;

  const root = new THREE.Group();
  const spinGroupA = new THREE.Group();
  let spinGroupB: THREE.Group | null = null;
  const mat = registry.trackMat(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  const basicMat = registry.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }));

  let baseOffsetY = 6.2;

  switch (chapterId) {
    case 'sunny-toytown': {
      // Grand Clocktower: rotating brass clock hands + star weathervane!
      baseOffsetY = 5.4;
      const clockParts: ColoredPart[] = [
        {
          geo: new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8),
          color: 0xd9a441,
          matrix: makeTransform(0, 0, 0.02, Math.PI / 2, 0, 0),
        },
        // Minute hand.
        {
          geo: new THREE.BoxGeometry(0.11, 1.38, 0.08),
          color: 0x263842,
          matrix: makeTransform(0, 0.56, 0.07),
        },
        // Shorter hour hand angled for unmistakable clock face readability.
        {
          geo: new THREE.BoxGeometry(0.14, 0.86, 0.08),
          color: 0x16242b,
          matrix: makeTransform(0.26, 0.2, 0.05, 0, 0, -0.95),
        },
      ];
      spinGroupA.position.set(0, 0.15, 1.78);
      spinGroupA.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(clockParts)), mat));
      root.add(spinGroupA);

      spinGroupB = new THREE.Group();
      spinGroupB.position.set(0, 3.15, 0);
      const vaneParts: ColoredPart[] = [
        { geo: makeStarMeshGeo(0.55, 0.24, 0.14, 5), color: 0xffd24c, matrix: makeTransform(0, 0.4, 0) },
        { geo: new THREE.CylinderGeometry(0.08, 0.08, 0.65, 6), color: 0xd9a441, matrix: makeTransform(0, 0, 0) },
      ];
      spinGroupB.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(vaneParts)), mat));
      root.add(spinGroupB);
      break;
    }

    case 'golden-farmstead': {
      // Giant Red Barn Windmill: 4 charming wooden & cream canvas sails!
      baseOffsetY = 5.5;
      const sailParts: ColoredPart[] = [
        {
          geo: new THREE.CylinderGeometry(0.42, 0.48, 0.45, 8),
          color: 0x7a4a24,
          matrix: makeTransform(0, 0, 0.1, Math.PI / 2, 0, 0),
        },
      ];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const arm = makeTransform(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.18, 0, 0, a - Math.PI / 2);
        sailParts.push({ geo: new THREE.BoxGeometry(0.22, 3.8, 0.14), color: 0x6e4321, matrix: arm });
        const cloth = makeTransform(Math.cos(a) * 2.15 + Math.sin(a) * 0.48, Math.sin(a) * 2.15 - Math.cos(a) * 0.48, 0.24, 0, 0, a - Math.PI / 2);
        sailParts.push({ geo: new THREE.BoxGeometry(0.86, 2.75, 0.08), color: 0xfff3d4, matrix: cloth });
      }
      spinGroupA.position.set(0, 0.4, 2.05);
      spinGroupA.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(sailParts)), mat));
      root.add(spinGroupA);
      break;
    }

    case 'coral-boardwalk': {
      // Giant Pier Ferris Wheel with colorful toy gondolas!
      baseOffsetY = 4.6;
      const wheelParts: ColoredPart[] = [];
      const wheelR = 3.1;
      const outerRim = new THREE.TorusGeometry(wheelR, 0.16, 6, 24);
      wheelParts.push({ geo: outerRim, color: 0xfcf5e6 });
      const innerRim = new THREE.TorusGeometry(wheelR * 0.62, 0.1, 5, 18);
      wheelParts.push({ geo: innerRim, color: 0x27b0b8 });
      const gondolaColors = [0xf25c54, 0xffc83d, 0x4cc27c, 0x5288e0, 0xff8a47, 0x27b0b8];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        wheelParts.push({
          geo: new THREE.BoxGeometry(0.1, wheelR * 2, 0.1),
          color: 0xfcf5e6,
          matrix: makeTransform(0, 0, 0, 0, 0, a),
        });
        wheelParts.push({
          geo: new THREE.CylinderGeometry(0.45, 0.34, 0.56, 6),
          color: gondolaColors[i],
          matrix: makeTransform(Math.cos(a) * wheelR, Math.sin(a) * wheelR, 0, 0, 0, 0),
        });
      }
      spinGroupA.position.set(0, 1.4, 0);
      spinGroupA.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(wheelParts)), mat));
      root.add(spinGroupA);
      break;
    }

    case 'candy-carnival': {
      // Giant Cake Carousel: spinning scalloped canopy + 5 glowing lit candles!
      baseOffsetY = 6.2;
      const crownParts: ColoredPart[] = [];
      const cone = new THREE.ConeGeometry(2.8, 1.7, 12);
      crownParts.push({ geo: cone, color: 0xe85a80, matrix: makeTransform(0, 0.85, 0) });
      const stripeCols = [0xfff0e6, 0xffc745, 0x48bfa9, 0xf25c84];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        crownParts.push({
          geo: new THREE.IcosahedronGeometry(0.28, 0),
          color: stripeCols[i % stripeCols.length],
          matrix: makeTransform(Math.sin(a) * 2.55, 0.05, Math.cos(a) * 2.55),
        });
      }
      for (let c = 0; c < 5; c++) {
        const a = (c / 5) * Math.PI * 2;
        const cx = Math.sin(a) * 1.45;
        const cz = Math.cos(a) * 1.45;
        crownParts.push({
          geo: new THREE.CylinderGeometry(0.14, 0.14, 0.85, 6),
          color: c % 2 === 0 ? 0xfff5e8 : 0x48bfa9,
          matrix: makeTransform(cx, 1.35, cz),
        });
        crownParts.push({
          geo: new THREE.ConeGeometry(0.16, 0.36, 6),
          color: 0xffd24c,
          matrix: makeTransform(cx, 1.92, cz),
        });
      }
      spinGroupA.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(crownParts)), basicMat));
      root.add(spinGroupA);
      break;
    }

    case 'starlight-metro': {
      // Orbital Spaceport: twin counter-rotating glowing satellite rings + spire beacon!
      baseOffsetY = 6.2;
      const ringAParts: ColoredPart[] = [
        { geo: new THREE.TorusGeometry(2.7, 0.12, 6, 24), color: 0x38d9cf, matrix: makeTransform(0, 0, 0, Math.PI * 0.42, 0.25, 0) },
        { geo: new THREE.IcosahedronGeometry(0.32, 0), color: 0xffd659, matrix: makeTransform(2.65, 0.3, 0) },
      ];
      spinGroupA.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(ringAParts)), basicMat));
      root.add(spinGroupA);

      spinGroupB = new THREE.Group();
      const ringBParts: ColoredPart[] = [
        { geo: new THREE.TorusGeometry(2.15, 0.1, 6, 20), color: 0xff9f38, matrix: makeTransform(0, 0, 0, Math.PI * 0.56, -0.35, 0) },
        { geo: new THREE.IcosahedronGeometry(0.26, 0), color: 0x5eb8ff, matrix: makeTransform(-2.1, -0.2, 0) },
      ];
      spinGroupB.add(new THREE.Mesh(registry.trackGeo(mergeColoredParts(ringBParts)), basicMat));
      root.add(spinGroupB);
      break;
    }
  }

  root.position.set(landmarkProp.x, landmarkProp.y + baseOffsetY, landmarkProp.z);
  scene.add(root);

  return {
    chapterId,
    root,
    spinGroupA,
    spinGroupB,
    baseOffsetY,
  };
}

export function updateLandmarkAccent(
  accent: LandmarkAccentVisual | null,
  landmarkProp: PropInstance | undefined,
  timeSec: number,
  reducedMotion: boolean
): void {
  if (!accent) return;
  if (!landmarkProp || landmarkProp.state === 'swallowed') {
    accent.root.visible = false;
    return;
  }

  accent.root.visible = true;
  const shrink = Math.max(0.05, 1 - landmarkProp.swallowProgress * 0.72);
  const offsetY = accent.baseOffsetY * landmarkProp.scaleY * shrink;
  accent.root.position.set(
    landmarkProp.x,
    landmarkProp.y + offsetY,
    landmarkProp.z
  );
  accent.root.rotation.set(landmarkProp.tiltX, landmarkProp.yaw, landmarkProp.tiltZ);
  accent.root.scale.set(
    landmarkProp.scale * shrink,
    landmarkProp.scaleY * shrink,
    landmarkProp.scale * shrink
  );

  if (reducedMotion) return;

  switch (accent.chapterId) {
    case 'sunny-toytown':
      accent.spinGroupA.rotation.z = -timeSec * 0.7;
      if (accent.spinGroupB) accent.spinGroupB.rotation.y = timeSec * 1.1;
      break;
    case 'golden-farmstead':
      accent.spinGroupA.rotation.z = -timeSec * 0.85;
      break;
    case 'coral-boardwalk':
      accent.spinGroupA.rotation.z = timeSec * 0.45;
      break;
    case 'candy-carnival':
      accent.spinGroupA.rotation.y = timeSec * 0.65;
      break;
    case 'starlight-metro':
      accent.spinGroupA.rotation.y = timeSec * 0.9;
      if (accent.spinGroupB) accent.spinGroupB.rotation.y = -timeSec * 1.25;
      break;
  }
}
