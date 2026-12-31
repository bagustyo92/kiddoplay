import * as THREE from 'three';
import { RENDER_ORDER } from './art/propMaterial';
import { PAINT, assemble, cutout, post, puff, toyBox, turned, type ToyPart } from './art/toyKit';
import {
  FX_CELL, PILOT_FACE_ORDER, PILOT_PLAIN_SLOT, fxCellRect, getFxSheet, getGalaxyTexture, getPilotFaces, getStarTile,
  pilotFaceUv, srgb, type DisposalRegistry,
} from './assets';
import { COSMO_GULP_PILOTS, COSMO_GULP_VORTICES, getCosmeticById } from './catalog';
import { dataTexture, touch, type BatchInternals } from './propBatches';
import type { AlienRingEntity, CosmoGulpPilotId, CosmoGulpRingId, CosmoGulpVortexId } from './types';

export const MAX_HOLES = 16;
/** Above the ground shadows and ripples, below the rim. Hides both inside the opening. */
export const MASK_Y = 0.03;
const RIM_Y = 0.045;

const VORTEX_STYLE: Record<CosmoGulpVortexId, number> = {
  'cosmic-nebula': 0,
  'solar-flare': 1,
  'molten-lava': 2,
  'candy-portal': 3,
  'cyber-grid': 4,
  'ocean-abyss': 5,
};

/**
 * Every ring cosmetic keeps one light and one dark band, so the hole reads on any ground.
 * `pattern` decorates the light band: 0 dial ticks, 1 dots, 2 planks, 3 scallops, 4 candy stripes, 5 long glints.
 */
export const RIM_STYLE: Record<CosmoGulpRingId, { light: string; dark: string; accent: string; pattern: number }> = {
  'brass-obs': { light: '#FFF3D1', dark: '#0A2E36', accent: '#D9A441', pattern: 0 },
  'mint-saucer': { light: '#E8F7F1', dark: '#0B3B30', accent: '#49B994', pattern: 1 },
  'farm-hoop': { light: '#FFEFC4', dark: '#4C1A0E', accent: '#D9863F', pattern: 2 },
  'coral-reef': { light: '#FFF0E4', dark: '#0A3A45', accent: '#FF8A70', pattern: 3 },
  'candy-swirl': { light: '#FFF3E8', dark: '#4F1230', accent: '#E8628F', pattern: 4 },
  'aurora-halo': { light: '#DDFFF5', dark: '#0C2742', accent: '#5CD9C0', pattern: 5 },
};

/** What a hole means to the player. */
export const HOLE_SIGN = { PLAYER: 0, EVEN: 1, EDIBLE: 2, DANGER: 3, BUBBLE: 4 } as const;

const wrapAngle = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

/* ---- Pilots ---- */

function starPoints(outer: number, inner: number, n = 5): Array<[number, number]> {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

/** Tilts faces up towards the high camera. */
const FACE_TILT = -0.42;

/** Joins an assembled body with a head whose front carries the painted face. */
function withHead(
  body: THREE.BufferGeometry,
  head: THREE.BufferGeometry,
  slot: number,
  mood: number,
  at: readonly [number, number, number],
): THREE.BufferGeometry {
  const plain = pilotFaceUv(PILOT_PLAIN_SLOT, 0, 0);
  const uv = body.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, plain[0], plain[1]);
  const h = head.index ? head.toNonIndexed() : head;
  h.computeBoundingBox();
  const size = h.boundingBox!.max, P = h.getAttribute('position');
  const hUv: number[] = [];
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i) / size.x, y = P.getY(i) / size.y;
    if (P.getZ(i) < 0) {
      const l = Math.max(0.001, Math.hypot(x, y));
      x /= l; y /= l;
    }
    hUv.push(...pilotFaceUv(slot, x * 0.96, y * 0.96, mood));
  }
  h.rotateX(FACE_TILT).translate(...at);
  const out = new THREE.BufferGeometry();
  const join = (name: string, data: ArrayLike<number>, itemSize: number): void => {
    out.setAttribute(name, new THREE.Float32BufferAttribute([...Array.from(body.getAttribute(name).array), ...Array.from(data)], itemSize));
  };
  join('position', P.array, 3);
  join('normal', h.getAttribute('normal').array, 3);
  join('uv', hUv, 2);
  join('color', new Float32Array(P.count * 3).fill(1), 3);
  body.dispose();
  h.dispose();
  head.dispose();
  return out;
}

const hex = (s: string): number => parseInt(s.slice(1), 16);

/** About 250 triangles, 0.9 wide, sits in the saucer below. */
function buildPilot(id: CosmoGulpPilotId, mood: number): THREE.BufferGeometry {
  const c = getCosmeticById(COSMO_GULP_PILOTS, id);
  const main = hex(c.primaryHex), second = hex(c.secondaryHex), accent = hex(c.accentHex);
  const slot = PILOT_FACE_ORDER.indexOf(id);
  const parts: ToyPart[] = [
    { geo: turned([[0.2, 0.16], [0.25, 0.3], [0.17, 0.52]], 9), color: id === 'nova' ? second : main },
    ...[-1, 1].map((s): ToyPart => ({ geo: puff(0.085, 1, 0), color: id === 'boto' ? accent : main, at: [s * 0.31, 0.24, 0.16] })),
  ];
  const add = (...p: ToyPart[]): void => { parts.push(...p); };
  const collar = (color: number): void => add({ geo: turned([[0.2, 0], [0.26, 0.05], [0.18, 0.1]], 9), color, at: [0, 0.42, 0] });
  let head: THREE.BufferGeometry = new THREE.SphereGeometry(0.38, 12, 8).scale(1.08, 0.92, 0.94);
  switch (id) {
    case 'zib':
      collar(accent);
      for (const s of [-1, 1]) {
        add({ geo: post(0.024, 0.034, 0.26, 4, true), color: main, at: [s * 0.16, 1.02, -0.05], rot: [0, 0, -s * 0.42] });
        add({ geo: puff(0.085, 1, 0), color: 0xf2b738, at: [s * 0.27, 1.22, -0.05] });
      }
      break;
    case 'luma':
      collar(main);
      add({ geo: cutout(starPoints(0.2, 0.09), 0.09), color: accent, at: [0, 1.22, -0.03], rot: [-0.3, 0, 0] });
      break;
    case 'bloop':
      head = new THREE.SphereGeometry(0.41, 12, 8).scale(1.02, 0.96, 0.96);
      for (const s of [-1, 0, 1]) add({ geo: puff(s ? 0.07 : 0.1, 1, 0), color: s ? accent : main, at: [s * 0.19, s ? 1.03 : 1.09, -0.05] });
      break;
    case 'kiki':
      collar(accent);
      for (const s of [-1, 1]) {
        add({ geo: post(0, 0.14, 0.3, 4), color: main, at: [s * 0.24, 0.95, -0.05], rot: [0, 0, -s * 0.3], scale: [1, 1, 0.6] });
        add({ geo: post(0, 0.08, 0.18, 4), color: accent, at: [s * 0.23, 0.97, 0.02], rot: [0, 0, -s * 0.3], scale: [1, 1, 0.5] });
      }
      break;
    case 'boto':
      head = toyBox(0.74, 0.6, 0.6, 0.09).translate(0, -0.3, 0);
      add({ geo: post(0.025, 0.035, 0.2, 5, true), color: second, at: [0, 1.04, -0.05] });
      add({ geo: puff(0.09, 1, 0), color: accent, at: [0, 1.2, -0.05] });
      for (const s of [-1, 1]) add({ geo: post(0.1, 0.1, 0.09, 6).rotateZ(Math.PI / 2), color: accent, at: [s * 0.4 + 0.045, 0.78, -0.02] });
      break;
    case 'nova':
      collar(accent);
      add({ geo: post(0.25, 0.21, 0.1, 6), color: accent, at: [0, 1.02, -0.06] });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add({ geo: post(0, 0.075, 0.2, 3), color: accent, at: [Math.sin(a) * 0.18, 1.1, Math.cos(a) * 0.18 - 0.06] });
      }
      break;
  }
  for (const p of parts) p.paint = PAINT.FIXED;
  return withHead(assemble(parts, { groundShade: 0.12, smooth: true }), head, slot, mood, [0, 0.78, 0.02]);
}

function plainGeometry(parts: ToyPart[], shade = 0.2): THREE.BufferGeometry {
  const g = assemble(parts, { groundShade: shade, shadeHeight: 0.3 });
  const [u, v] = pilotFaceUv(PILOT_PLAIN_SLOT, 0, 0), uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  g.deleteAttribute('paint');
  return g;
}

const buildSaucer = (): THREE.BufferGeometry =>
  plainGeometry([
    { geo: turned([[0.12, 0.02], [0.45, 0.15], [0.3, 0.25], [0.18, 0.25]], 12), color: 0xffffff },
    { geo: turned([[0.455, 0.12], [0.475, 0.16], [0.44, 0.19]], 12), color: 0xfff3d1 },
  ]);

const buildCrown = (): THREE.BufferGeometry =>
  plainGeometry([
    { geo: post(0.27, 0.22, 0.12, 8), color: 0xffc63d },
    ...[0, 1, 2, 3, 4].map((i): ToyPart => ({
      geo: post(0, 0.09, 0.2, 4), color: 0xffd766, at: [Math.sin(i * 1.257) * 0.2, 0.1, Math.cos(i * 1.257) * 0.2],
    })),
  ], 0);

const buildDizzy = (): THREE.BufferGeometry =>
  plainGeometry([0, 1, 2].map((i): ToyPart => ({
    geo: cutout(starPoints(0.13, 0.06), 0.05), color: i === 1 ? 0xffffff : 0xffd34d,
    at: [Math.sin(i * 2.094) * 0.42, 0, Math.cos(i * 2.094) * 0.42], rot: [-0.6, 0, 0],
  })), 0);

let pilotParts: { pilots: THREE.BufferGeometry[]; saucer: THREE.BufferGeometry; crown: THREE.BufferGeometry; dizzy: THREE.BufferGeometry } | null = null;
function getPilotParts(): NonNullable<typeof pilotParts> {
  pilotParts ??= {
    pilots: PILOT_FACE_ORDER.flatMap((id) => [0, 1, 2].map((mood) => buildPilot(id, mood))),
    saucer: buildSaucer(),
    crown: buildCrown(),
    dizzy: buildDizzy(),
  };
  return pilotParts;
}

/* ---- Hole layers ---- */

const HOLE_HEAD = /* glsl */ `
  uniform vec4 uHole[${MAX_HOLES}];
  uniform vec4 uRim[${MAX_HOLES}];
`;

function pitGeometry(): THREE.InstancedBufferGeometry {
  const N = 40, pos: number[] = [], polar: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
    pos.push(x, 0, z, x * 0.86, 1, z * 0.86);
    polar.push(i / N, 0, i / N, 1);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }
  const centre = pos.length / 3;
  pos.push(0, 1, 0);
  polar.push(0, 2);
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    pos.push(Math.cos(a) * 0.86, 1, Math.sin(a) * 0.86);
    polar.push(0, 2);
    if (i < N) idx.push(centre, centre + i + 2, centre + i + 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('polar', new THREE.Float32BufferAttribute(polar, 2));
  g.setIndex(idx);
  return g;
}

function discGeometry(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), c = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  g.setAttribute('position', c.getAttribute('position'));
  g.setIndex(c.index);
  return g;
}

function bandGeometry(): THREE.InstancedBufferGeometry {
  const N = 48, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    pos.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a));
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function quadGeometry(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

const PIT_VERT = /* glsl */ `
  attribute vec2 polar;
  uniform vec4 uHole[${MAX_HOLES}];
  uniform vec4 uVortex[${MAX_HOLES}];
  uniform vec4 uVortexA[${MAX_HOLES}];
  uniform vec4 uVortexB[${MAX_HOLES}];
  varying vec3 vUnit;
  varying vec2 vPolar;
  varying float vAway;
  varying vec4 vVortex;
  varying vec3 vVortexA;
  varying vec3 vVortexB;
  void main() {
    int i = gl_InstanceID;
    vec4 h = uHole[i];
    vUnit = position;
    vPolar = polar;
    vAway = float(i) * 1.7;
    vVortex = uVortex[i];
    vVortexA = uVortexA[i].rgb;
    vVortexB = uVortexB[i].rgb;
    gl_Position = projectionMatrix * viewMatrix * vec4(h.x + position.x * h.z, ${MASK_Y} - position.y * h.w, h.y + position.z * h.z, 1.0);
  }`;

const PIT_FRAG = /* glsl */ `
  uniform sampler2D uGalaxy;
  uniform sampler2D uStars;
  uniform float uTime;
  varying vec3 vUnit;
  varying vec2 vPolar;
  varying float vAway;
  varying vec4 vVortex; // style, levelTier, fever, leader
  varying vec3 vVortexA; // secondary
  varying vec3 vVortexB; // accent
  const float TAU = 6.2831853;
  void main() {
    float style = vVortex.x;
    float tier = vVortex.y;
    float boost = 1.0 + tier * 0.11 + vVortex.z * 0.12;
    vec3 col;
    if (vPolar.y > 1.5) {
      vec2 p = vUnit.xz / 0.86;
      float r = length(p);
      float ang = atan(p.y, p.x);
      if (style < 0.5) {
        // 0: cosmic-nebula
        float a = -uTime * 0.22 + vAway, c = cos(a), s = sin(a);
        vec2 rp = mat2(c, s, -s, c) * p;
        col = texture2D(uGalaxy, rp * 0.5 + 0.5).rgb;
        float wisp = 0.5 + 0.5 * sin(ang * 3.0 + r * 5.0 - uTime * 0.55 + vAway);
        col += vVortexA * wisp * (1.0 - smoothstep(0.25, 0.98, r)) * 0.24 * boost;
        col = mix(col, vec3(0.0196, 0.0314, 0.0706), smoothstep(0.55, 1.0, r));
      } else if (style < 1.5) {
        // 1: solar-flare
        float rays = pow(max(0.0, 0.5 + 0.5 * sin(ang * 9.0 + r * 5.5 - uTime * 1.45 + vAway)), 2.2);
        float flare = pow(max(0.0, 0.5 + 0.5 * cos(ang * 5.0 - r * 3.5 - uTime * 0.9)), 2.0);
        vec3 base = vec3(0.16, 0.05, 0.02);
        col = mix(base, vVortexA, clamp(rays * (1.0 - r * 0.55) + flare * 0.35, 0.0, 1.0));
        col = mix(col, vVortexB, (1.0 - smoothstep(0.05, 0.62, r)) * (0.7 + 0.3 * rays) * min(1.3, boost));
        col = mix(col, vec3(0.08, 0.02, 0.01), smoothstep(0.68, 1.0, r));
      } else if (style < 2.5) {
        // 2: molten-lava
        float sw = 0.5 * sin(ang * 2.0 + r * 3.5 + uTime * 0.35 + vAway);
        vec2 q = p * 3.6 + vec2(sw, -sw);
        float v1 = abs(sin(q.x * 1.4 + sin(q.y * 1.7 + uTime * 0.45)));
        float v2 = abs(sin(q.y * 1.6 - sin(q.x * 1.3 - uTime * 0.35)));
        float crack = 1.0 - smoothstep(0.06, 0.34, min(v1, v2));
        float pulse = 0.78 + 0.22 * sin(uTime * 2.1 + r * 4.0 + vAway);
        col = mix(vec3(0.10, 0.025, 0.03), vVortexA * 1.15, crack * pulse * boost);
        col = mix(col, vVortexB, pow(max(0.0, crack), 2.6) * (0.85 + 0.15 * pulse));
        col = mix(col, vec3(0.05, 0.01, 0.015), smoothstep(0.68, 1.0, r));
      } else if (style < 3.5) {
        // 3: candy-portal
        float twist = fract((ang / TAU) * 3.0 + r * 1.1 - uTime * 0.28 + vAway * 0.1);
        float stripeA = smoothstep(0.18, 0.26, twist) * (1.0 - smoothstep(0.46, 0.54, twist));
        float stripeB = smoothstep(0.68, 0.76, twist) * (1.0 - smoothstep(0.92, 0.99, twist));
        col = vec3(0.20, 0.06, 0.18);
        col = mix(col, vVortexA, stripeA);
        col = mix(col, vVortexB, stripeB);
        float sugar = texture2D(uStars, p * 1.15 + vec2(uTime * 0.06, -uTime * 0.04)).r;
        col += sugar * vec3(1.0, 0.96, 0.90) * 0.9 * boost;
        col = mix(col, vec3(0.10, 0.03, 0.10), smoothstep(0.68, 1.0, r));
      } else if (style < 4.5) {
        // 4: cyber-grid
        float pr = 1.0 / max(r, 0.08);
        float ring = fract(pr * 0.65 - uTime * 0.75);
        float ringLine = 1.0 - smoothstep(0.05, 0.16, abs(ring - 0.5));
        float spoke = 1.0 - smoothstep(0.03, 0.11, abs(fract((ang / TAU) * 12.0 + vAway * 0.05) - 0.5));
        col = vec3(0.025, 0.055, 0.11);
        col = mix(col, vVortexB * 0.85, ringLine * 0.75 * smoothstep(0.15, 0.9, r));
        col += (vVortexA * max(ringLine, spoke * 0.82)) * (0.45 + 0.55 * (1.0 - r * 0.6)) * boost;
        col += vVortexA * (1.0 - smoothstep(0.0, 0.24, r)) * 0.55;
        col = mix(col, vec3(0.015, 0.03, 0.065), smoothstep(0.75, 1.0, r));
      } else {
        // 5: ocean-abyss
        float c1 = sin(p.x * 7.5 + sin(p.y * 5.0 + uTime * 1.2) + uTime * 0.8);
        float c2 = sin(p.y * 7.2 - sin(p.x * 4.8 - uTime * 1.0) - uTime * 0.6);
        float caustic = pow(max(0.0, 0.5 + 0.5 * (c1 + c2) * 0.5), 3.0);
        float ripple = pow(max(0.0, sin(r * 16.0 - uTime * 2.2 + vAway)), 4.0);
        col = mix(vec3(0.02, 0.11, 0.19), vVortexA * 0.78, 0.35 + caustic * 0.65 * boost);
        col += vVortexB * (ripple * 0.38 * (1.0 - r * 0.5) + caustic * 0.32);
        col = mix(col, vec3(0.01, 0.05, 0.09), smoothstep(0.66, 1.0, r));
      }
      if (vVortex.w > 0.5) col += vec3(0.12, 0.09, 0.02) * (1.0 - smoothstep(0.2, 0.9, r));
    } else {
      float d = vPolar.y;
      float th = vPolar.x;
      float lit = 0.78 + 0.34 * dot(normalize(vUnit.xz), normalize(vec2(0.8, -0.35)));
      float g = fract(sqrt(d) * 6.0);
      float groove = 1.0 - 0.3 * smoothstep(0.78, 0.86, g) * (1.0 - smoothstep(0.94, 1.0, g));
      vec3 lipCol = vec3(0.80, 0.72, 0.55);
      if (style < 0.5) {
        col = mix(vec3(0.10, 0.47, 0.50), vec3(0.035, 0.17, 0.22), smoothstep(0.0, 0.3, d));
        col = mix(col, vec3(0.0196, 0.0314, 0.0706), smoothstep(0.22, 0.85, d));
        col *= lit * groove;
        float star = texture2D(uStars, vec2(th * 3.0 + d * 0.35 - uTime * 0.02 + vAway, d * 0.8 - uTime * 0.012)).r;
        col += star * smoothstep(0.3, 0.75, d) * vec3(0.62, 0.72, 0.66);
      } else if (style < 1.5) {
        col = mix(vVortexA * 0.72, vec3(0.18, 0.06, 0.025), smoothstep(0.0, 0.45, d));
        col = mix(col, vVortexB * 0.55, smoothstep(0.55, 0.98, d) * (0.4 + 0.6 * pow(max(0.0, 0.5 + 0.5 * sin(th * TAU * 8.0 - uTime * 1.4)), 2.0)));
        col *= lit * groove;
        float ember = texture2D(uStars, vec2(th * 3.0 - uTime * 0.04 + vAway, d * 1.2 + uTime * 0.18)).r;
        col += ember * vVortexB * smoothstep(0.15, 0.95, d) * 0.95;
        lipCol = vec3(0.95, 0.78, 0.48);
      } else if (style < 2.5) {
        col = mix(vec3(0.24, 0.08, 0.07), vec3(0.07, 0.02, 0.025), smoothstep(0.0, 0.55, d));
        float fissure = 1.0 - smoothstep(0.08, 0.28, abs(sin(th * TAU * 4.0 + d * 3.2 + sin(d * 6.0))));
        col *= lit * groove;
        col += mix(vVortexA, vVortexB, d) * fissure * smoothstep(0.12, 0.95, d) * (0.72 + 0.28 * sin(uTime * 2.2 + th * TAU * 2.0));
        lipCol = vec3(0.84, 0.56, 0.42);
      } else if (style < 3.5) {
        float twist = fract(th * 6.0 + d * 1.2 - uTime * 0.16);
        vec3 base = mix(vec3(0.26, 0.08, 0.22), vVortexA * 0.85, smoothstep(0.1, 0.25, twist) * (1.0 - smoothstep(0.45, 0.6, twist)));
        base = mix(base, vVortexB * 0.82, smoothstep(0.62, 0.75, twist) * (1.0 - smoothstep(0.88, 0.98, twist)));
        col = mix(base, vec3(0.12, 0.04, 0.12), smoothstep(0.35, 0.95, d)) * lit * groove;
        float star = texture2D(uStars, vec2(th * 3.0 + d * 0.25, d * 0.8 - uTime * 0.05)).r;
        col += star * smoothstep(0.25, 0.85, d) * vec3(1.0, 0.95, 0.88) * 0.6;
        lipCol = vec3(0.98, 0.86, 0.90);
      } else if (style < 4.5) {
        col = mix(vec3(0.04, 0.12, 0.22), vec3(0.015, 0.04, 0.09), smoothstep(0.0, 0.85, d)) * lit;
        float hLine = 1.0 - smoothstep(0.04, 0.14, abs(fract(d * 6.0 - uTime * 0.6) - 0.5));
        float vLine = 1.0 - smoothstep(0.02, 0.09, abs(fract(th * 12.0) - 0.5));
        col += vVortexA * hLine * 0.55 * boost + vVortexB * vLine * 0.4 * smoothstep(0.1, 0.9, d);
        lipCol = mix(vec3(0.62, 0.94, 0.98), vec3(0.8, 0.85, 1.0), 0.25);
      } else {
        col = mix(vVortexA * 0.72, vec3(0.02, 0.12, 0.20), smoothstep(0.0, 0.45, d));
        col = mix(col, vec3(0.01, 0.045, 0.09), smoothstep(0.4, 0.95, d)) * lit * groove;
        float curtain = pow(max(0.0, 0.5 + 0.5 * sin(th * TAU * 7.0 + sin(d * 5.0 - uTime * 1.1))), 3.0);
        col += vVortexB * curtain * (1.0 - d * 0.45) * 0.35 * boost;
        float bubble = texture2D(uStars, vec2(th * 3.0 + vAway, d * 0.9 + uTime * 0.09)).r;
        col += bubble * vVortexB * smoothstep(0.15, 0.95, d) * 0.55;
        lipCol = vec3(0.68, 0.90, 0.92);
      }
      // Thickness of the lip.
      col = mix(lipCol, col, smoothstep(0.028, 0.04, d));
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

const MASK_VERT = /* glsl */ `
  ${HOLE_HEAD}
  void main() {
    vec4 h = uHole[gl_InstanceID];
    gl_Position = projectionMatrix * viewMatrix * vec4(h.x + position.x * h.z, ${MASK_Y}, h.y + position.z * h.z, 1.0);
  }`;

const RIM_VERT = /* glsl */ `
  ${HOLE_HEAD}
  uniform vec4 uLight[${MAX_HOLES}];
  uniform vec4 uDark[${MAX_HOLES}];
  uniform vec4 uAccent[${MAX_HOLES}];
  uniform vec4 uVortex[${MAX_HOLES}];
  varying vec2 vP;
  varying vec4 vR;
  varying vec4 vL;
  varying vec4 vD;
  varying vec4 vA;
  varying vec4 vV;
  void main() {
    int i = gl_InstanceID;
    vec4 h = uHole[i], r = uRim[i];
    vL = uLight[i]; vD = uDark[i]; vA = uAccent[i]; vV = uVortex[i];
    vR = vec4(h.z, r.x, r.y, r.z);
    float rho = mix(h.z - r.x * 0.12, h.z + r.x * 2.55, position.y) * (position.y > 0.5 ? 1.004 : 0.996);
    vP = position.xz * rho;
    gl_Position = projectionMatrix * viewMatrix * vec4(h.x + vP.x, ${RIM_Y}, h.y + vP.y, 1.0);
  }`;

const RIM_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vP;
  varying vec4 vR; // radius, band width, sign, flash
  varying vec4 vL; // light rgb, pattern
  varying vec4 vD; // dark rgb, surge 0..1
  varying vec4 vA; // accent rgb, seed
  varying vec4 vV; // style, levelTier, fever, leader
  const float TAU = 6.2831853;
  void main() {
    float rho = length(vP), w = vR.y, e = (rho - vR.x) / w;
    float aa = fwidth(rho) / w, th = atan(vP.y, vP.x) / TAU;
    vec2 n = vP / rho;
    float lit = dot(n, normalize(vec2(-0.6, -0.8)));

    // Bands: light lip, then dark edge. A thin dark seam keeps the pattern crisp.
    float inner = smoothstep(-0.06 - aa, -0.06 + aa, e);
    float toDark = smoothstep(0.55 - aa, 0.55 + aa, e);
    float outer = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, e);

    vec3 light = vL.rgb * (0.94 + 0.06 * lit);
    float count = floor(12.0 + vR.x * 3.0);
    float k = fract(th * count), around = TAU * vR.x / count / w, deco = 0.0;
    vec2 cell = vec2((k - 0.5) * around, e - 0.25);
    if (vL.w < 0.5) deco = step(abs(cell.x), 0.055) * step(0.12, e);
    else if (vL.w < 1.5) deco = 1.0 - smoothstep(0.13 - aa, 0.13 + aa, length(cell));
    else if (vL.w < 2.5) deco = step(abs(cell.x), 0.05) + step(abs(e - 0.42), 0.035);
    else if (vL.w < 3.5) deco = 1.0 - smoothstep(-aa, aa, length(vec2(cell.x, e - 0.55)) - around * 0.42);
    else if (vL.w < 4.5) deco = step(fract(th * count - e * 0.5), 0.36);
    else deco = step(fract(th * 6.0 + e * 0.12), 0.22) * step(abs(e - 0.26), 0.11);
    light = mix(light, vA.rgb, clamp(deco, 0.0, 1.0));
    // Dynamic evolution: golden sheen for #1 leader, solar wave for Combo Fever.
    if (vV.w > 0.5) {
      float sheen = 0.5 + 0.5 * sin(th * TAU * 2.0 - uTime * 2.2);
      light = mix(light, vec3(1.0, 0.84, 0.30), 0.24 + 0.28 * sheen);
    }
    if (vV.z > 0.5) {
      float wave = 0.5 + 0.5 * sin(th * TAU * 3.0 - uTime * 5.2);
      light = mix(light, vec3(1.0, 0.80, 0.24), 0.28 + 0.44 * wave);
    }
    // Surge sends bright dashes round the lip, a flash warms it after a bump.
    light = mix(light, vec3(0.26, 0.96, 0.88), vD.w * step(fract(th * 8.0 - uTime * 1.6), 0.5));
    light = mix(light, vec3(1.0, 0.48, 0.18), vR.w);

    vec3 dark = vD.rgb * (1.0 + 0.5 * max(0.0, lit));
    dark += 0.1 * smoothstep(0.62, 0.68, e) * (1.0 - smoothstep(0.70, 0.76, e));
    // Dynamic evolution LV 5-7 & LV 8-10: orbiting bright energy pips along the outer band.
    if (vV.y > 0.5) {
      float pips = vV.y > 1.5 ? 8.0 : 6.0;
      float pk = fract(th * pips - uTime * (vV.y > 1.5 ? 0.32 : 0.22));
      float pAround = TAU * (vR.x + w * 0.78) / pips / w;
      float bead = 1.0 - smoothstep(0.11 - aa, 0.14 + aa, length(vec2((pk - 0.5) * pAround, e - 0.78)));
      vec3 pipCol = vV.w > 0.5 || vV.z > 0.5 ? vec3(1.0, 0.86, 0.36) : mix(vA.rgb, vec3(1.0, 0.96, 0.82), 0.35);
      dark = mix(dark, pipCol, bead * (vV.y > 1.5 ? 0.95 : 0.75));
    }
    vec3 col = mix(light, dark, toDark);
    float a = inner * outer;

    if (vR.z > 2.5) {
      // Danger: a crown of spikes outside the dark edge.
      float spikes = floor(9.0 + vR.x * 1.6);
      float tri = abs(fract(th * spikes + uTime * 0.05) - 0.5) * 2.0;
      float tip = 1.0 + 1.05 * tri, sa = fwidth(e) * 1.6;
      float s = 1.0 - smoothstep(tip - sa, tip + sa, e);
      vec3 hot = mix(vec3(0.90, 0.24, 0.18), dark, smoothstep(tip - 0.34, tip - 0.2, e) * 0.85);
      col = mix(hot, col, outer);
      a = max(a, s * inner);
    } else if (vR.z > 1.5) {
      // Edible: a round bite is missing from the rim.
      vec2 c = vec2(0.94, -0.34) * (vR.x + w * 1.0);
      vec2 t = vec2(0.34, 0.94);
      float b = min(length(vP - c) - w * 1.6, min(length(vP - c - t * w * 1.9) - w * 1.15, length(vP - c + t * w * 1.9) - w * 1.15)) / w;
      col = mix(col, vec3(0.09, 0.42, 0.24), toDark);
      a *= smoothstep(-aa, aa, b);
      col = mix(vec3(0.09, 0.42, 0.24), col, smoothstep(0.24 - aa, 0.24 + aa, b));
    }
    // Soft shade around the hole settles it into the ground.
    float shade = (1.0 - smoothstep(0.9, 2.2, e)) * 0.26 * inner;
    vec3 around3 = vec3(0.02, 0.1, 0.12);
    // LV 8-10 radiant cosmic corona glow outside the rim (kept clean & high-contrast).
    if (vV.y > 1.5 && vR.z < 2.5) {
      float pulse = 0.65 + 0.35 * sin(uTime * 2.4 + vA.w);
      float corona = (1.0 - smoothstep(1.0, 2.45, e)) * inner * pulse * 0.42;
      vec3 auraCol = vV.w > 0.5 || vV.z > 0.5 ? vec3(1.0, 0.85, 0.34) : vA.rgb;
      around3 = mix(around3, auraCol, clamp(corona * 2.1, 0.0, 1.0));
      shade = max(shade, corona);
    }
    if (vV.w > 0.5 && vR.z > 0.5) {
      // Non-player #1 leader gets a subtle golden line outside the dark edge.
      float gline = smoothstep(1.0 - aa, 1.0 + aa, e) * (1.0 - smoothstep(1.22 - aa, 1.22 + aa, e));
      col = mix(col, vec3(1.0, 0.82, 0.26), gline);
      a = max(a, gline);
    }
    if (vR.z < 0.5) {
      // Player hole: crisp gold line and warm glow.
      float line = smoothstep(1.0 - aa, 1.0 + aa, e) * (1.0 - smoothstep(1.24 - aa, 1.24 + aa, e));
      col = mix(col, vV.z > 0.5 ? vec3(1.0, 0.90, 0.42) : vec3(1.0, 0.80, 0.25), line);
      a = max(a, line);
      float fall = 1.0 - smoothstep(1.2, 2.45, e);
      float glow = fall * fall * (vV.z > 0.5 ? 0.78 : 0.62) * inner;
      shade = max(shade, glow);
      around3 = vV.z > 0.5 ? vec3(1.0, 0.88, 0.42) : vec3(1.0, 0.93, 0.70);
    }
    gl_FragColor = vec4(col * a + around3 * shade * (1.0 - a), a + shade * (1.0 - a));
  }`;

const SIGN_VERT = /* glsl */ `
  uniform vec4 uSignAt[${MAX_HOLES * 2}];
  uniform vec4 uSignIs[${MAX_HOLES * 2}];
  uniform vec4 uSignUv[${MAX_HOLES * 2}];
  varying vec2 vP;
  varying vec4 vIs;
  varying vec4 vUv;
  void main() {
    vec4 at = uSignAt[gl_InstanceID];
    vIs = uSignIs[gl_InstanceID];
    vUv = uSignUv[gl_InstanceID];
    vP = position.xy * 1.36;
    vec4 mv = viewMatrix * vec4(at.xyz, 1.0);
    mv.xy += vP * at.w;
    gl_Position = projectionMatrix * mv;
  }`;

const SIGN_FRAG = /* glsl */ `
  uniform sampler2D uSheet;
  uniform float uTime;
  varying vec2 vP;
  varying vec4 vIs; // kind, xp progress, unused, opacity
  varying vec4 vUv;
  const float TAU = 6.2831853;
  vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
  vec4 fill(vec3 c, float a) { return vec4(c * a, a); }
  void main() {
    float r = length(vP), aa = fwidth(r) * 0.9;
    vec4 o = vec4(0.0);
    if (vIs.x > 3.5) {
      float shell = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
      float edge = smoothstep(0.72, 1.0, r);
      float glint = (1.0 - smoothstep(0.05, 0.09, abs(r - 0.8))) * smoothstep(0.86, 0.95, dot(normalize(vP), normalize(vec2(-0.6, 0.8))));
      o = fill(mix(vec3(0.55, 0.9, 0.95), vec3(1.0), glint), shell * (0.1 + 0.42 * edge * edge + 0.5 * glint));
    } else {
      bool player = vIs.x < 0.5, edible = vIs.x > 1.5 && vIs.x < 2.5, danger = vIs.x > 2.5;
      vec3 plate = player ? vec3(0.05, 0.36, 0.39) : edible ? vec3(0.10, 0.42, 0.22) : danger ? vec3(0.62, 0.13, 0.10) : vec3(0.21, 0.29, 0.36);
      vec3 ink = vec3(0.04, 0.18, 0.21);
      float ang = atan(vP.x, vP.y) / TAU;
      float body = r - 1.0;
      if (danger) {
        float tri = abs(fract(ang * 11.0) - 0.5) * 2.0;
        body = r - (1.02 + 0.28 * tri);
      }
      if (edible) {
        float bite = min(length(vP - vec2(0.92, 0.74)) - 0.5, min(length(vP - vec2(0.36, 1.1)) - 0.32, length(vP - vec2(1.16, 0.14)) - 0.3));
        body = max(body, -bite);
      }
      o = fill(danger ? vec3(0.90, 0.24, 0.18) : ink, 1.0 - smoothstep(-aa, aa, body));
      // XP ring: dim track, bright progress from the top, clockwise.
      float ring = (1.0 - smoothstep(0.92 - aa, 0.92 + aa, r)) * o.a;
      vec3 track = ang < 0.0 ? vec3(ang + 1.0) : vec3(ang);
      vec3 xp = track.x < vIs.y ? (player ? vec3(1.0, 0.78, 0.24) : vec3(1.0, 0.95, 0.82)) : plate * 0.55;
      o = over(fill(xp, ring), o);
      float face = (1.0 - smoothstep(0.72 - aa, 0.72 + aa, r)) * o.a;
      o = over(fill(plate * (1.0 + 0.12 * vP.y), face), o);
      vec2 q = vP / 1.36;
      q.x += (edible ? 0.05 : 0.0);
      vec2 uv = vec2(q.x, -q.y) + 0.5;
      // Sampled on both sides of the edge: a jump in uv there would pick a blurry mip and draw a hairline.
      vec4 digit = texture2D(uSheet, vUv.xy + clamp(uv, 0.02, 0.98) * vUv.zw);
      vec2 inside = step(vec2(0.02), uv) * step(uv, vec2(0.98));
      o = over(digit * inside.x * inside.y, o);
    }
    gl_FragColor = o * vIs.w;
  }`;

interface HoleMemory {
  yaw: number;
  bank: number;
  swing: number;
  hop: number;
  cheer: number;
  bump: number;
  surge: number;
  x: number;
  z: number;
  radius: number;
  /** Seconds since it was eaten, or -1 while on the street. */
  gone: number;
  eatenBy: number;
}

export interface HoleFrame {
  camera: THREE.PerspectiveCamera;
  alpha: number;
  dt: number;
  time: number;
  /** World units covered by one CSS pixel near the player. */
  unitsPerPx: number;
  leaderId: number;
  reducedMotion: boolean;
}

const vec4s = (n: number): THREE.Vector4[] => Array.from({ length: n }, () => new THREE.Vector4());
const DIVE_SEC = 0.42;
/** Seconds of the "swallowed" dive, exported so the renderer can time its burst. */
export const HOLE_DIVE_SEC = DIVE_SEC;

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _sphere = new THREE.Sphere();
const _frustum = new THREE.Frustum();
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Every hole on the street: pit, opening mask, rim, signs and pilots. Five draw calls whatever the
 * number of holes. Per-hole values travel as uniforms, so nothing here re-sends a buffer.
 */
export class HoleSet {
  private readonly hole = vec4s(MAX_HOLES);
  private readonly rim = vec4s(MAX_HOLES);
  private readonly light = vec4s(MAX_HOLES);
  private readonly dark = vec4s(MAX_HOLES);
  private readonly accent = vec4s(MAX_HOLES);
  private readonly vortex = vec4s(MAX_HOLES);
  private readonly vortexA = vec4s(MAX_HOLES);
  private readonly vortexB = vec4s(MAX_HOLES);
  private readonly signAt = vec4s(MAX_HOLES * 2);
  private readonly signIs = vec4s(MAX_HOLES * 2);
  private readonly signUv = vec4s(MAX_HOLES * 2);
  private readonly time = { value: 0 };
  private readonly layers: Array<THREE.Mesh<THREE.InstancedBufferGeometry>> = [];
  private readonly signs: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly memory = new Map<number, HoleMemory>();
  private readonly order: AlienRingEntity[] = [];

  private readonly crew: THREE.BatchedMesh;
  private readonly crewMatrices: THREE.DataTexture;
  private readonly crewGeo: { pilots: number[]; saucer: number; crown: number; dizzy: number };
  private readonly dressed = new Map<number, string>();

  constructor(scene: THREE.Scene, registry: DisposalRegistry) {
    const uniforms = {
      uHole: { value: this.hole }, uRim: { value: this.rim }, uLight: { value: this.light }, uDark: { value: this.dark },
      uAccent: { value: this.accent }, uVortex: { value: this.vortex }, uVortexA: { value: this.vortexA }, uVortexB: { value: this.vortexB },
      uTime: this.time, uGalaxy: { value: getGalaxyTexture() }, uStars: { value: getStarTile() },
      uSheet: { value: getFxSheet() }, uSignAt: { value: this.signAt }, uSignIs: { value: this.signIs }, uSignUv: { value: this.signUv },
    };
    const layer = (geo: THREE.InstancedBufferGeometry, order: number, params: THREE.ShaderMaterialParameters): THREE.Mesh<THREE.InstancedBufferGeometry> => {
      const mesh = new THREE.Mesh(registry.trackGeo(geo), registry.trackMat(new THREE.ShaderMaterial({ uniforms, ...params })));
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    const glass = { transparent: true, depthWrite: false, premultipliedAlpha: true } as const;
    this.layers.push(
      layer(pitGeometry(), RENDER_ORDER.PIT, { vertexShader: PIT_VERT, fragmentShader: PIT_FRAG }),
      layer(discGeometry(), RENDER_ORDER.HOLE_MASK, { vertexShader: MASK_VERT, fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false }),
      layer(bandGeometry(), RENDER_ORDER.RIM, { vertexShader: RIM_VERT, fragmentShader: RIM_FRAG, side: THREE.DoubleSide, ...glass }),
    );
    this.signs = layer(quadGeometry(), RENDER_ORDER.POPUPS - 1, { vertexShader: SIGN_VERT, fragmentShader: SIGN_FRAG, depthTest: false, ...glass });

    const parts = getPilotParts(), all = [...parts.pilots, parts.saucer, parts.crown, parts.dizzy];
    const capacity = MAX_HOLES * 3 + 1;
    this.crew = new THREE.BatchedMesh(
      capacity, all.reduce((n, g) => n + g.getAttribute('position').count, 0), 0,
      registry.trackMat(new THREE.MeshLambertMaterial({ map: getPilotFaces(), vertexColors: true })),
    );
    this.crew.renderOrder = RENDER_ORDER.PROPS;
    this.crew.perObjectFrustumCulled = false;
    this.crew.sortObjects = false;
    this.crew.frustumCulled = false;
    const ids = all.map((g) => this.crew.addGeometry(g));
    this.crewGeo = { pilots: ids.slice(0, 18), saucer: ids[18], crown: ids[19], dizzy: ids[20] };
    const inner = this.crew as unknown as BatchInternals;
    inner._matricesTexture.dispose();
    this.crewMatrices = inner._matricesTexture = dataTexture(new Float32Array(capacity * 16), capacity * 4, 1);
    for (let i = 0; i < capacity; i++) {
      this.crew.addInstance(i < MAX_HOLES ? ids[0] : i < MAX_HOLES * 2 ? ids[18] : i < MAX_HOLES * 3 ? ids[20] : ids[19]);
      this.crew.setMatrixAt(i, HIDDEN);
      this.crew.setVisibleAt(i, false);
      this.crew.setColorAt(i, _c.setHex(0xffffff));
    }
    scene.add(this.crew);
  }

  private remember(ring: AlienRingEntity): HoleMemory {
    let m = this.memory.get(ring.id);
    if (!m) {
      m = { yaw: 0, bank: 0, swing: 0, hop: 0, cheer: 0, bump: 0, surge: 0, x: ring.x, z: ring.z, radius: ring.radius, gone: -1, eatenBy: -1 };
      this.memory.set(ring.id, m);
    }
    return m;
  }

  cheer(ringId: number): void {
    const m = this.memory.get(ringId);
    if (m) m.cheer = 1.1;
  }

  /** The rim swells for a moment after a bite. */
  gulp(ringId: number, strength: number): void {
    const m = this.memory.get(ringId);
    if (m) m.bump = Math.min(1, Math.max(m.bump, strength));
  }

  eaten(eatenId: number, eaterId: number): void {
    const m = this.memory.get(eatenId);
    if (m) { m.gone = 0; m.eatenBy = eaterId; }
  }

  invalidate(): void {
    this.crewMatrices.userData.live = false;
    this.crewMatrices.clearUpdateRanges();
    this.crewMatrices.needsUpdate = true;
  }

  update(rings: readonly AlienRingEntity[], f: HoleFrame): void {
    this.crowned = false;
    const { alpha, dt, camera } = f;
    this.time.value = f.reducedMotion ? 0 : f.time % 3600;
    const player = rings.find((r) => r.isPlayer);
    _frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

    // Biggest first, so where rims cross the smaller hole and then the player stay on top.
    this.order.length = 0;
    for (const r of rings) if (this.order.length < MAX_HOLES) this.order.push(r);
    this.order.sort((a, b) => Number(a.isPlayer) - Number(b.isPlayer) || b.radius - a.radius);

    let n = 0, signs = 0;
    for (const ring of this.order) {
      const m = this.remember(ring);
      const away = ring.respawnTimer > 0 || ring.eliminated;
      if (!away) {
        m.gone = -1;
        m.x = ring.prevX + (ring.x - ring.prevX) * alpha;
        m.z = ring.prevZ + (ring.z - ring.prevZ) * alpha;
        m.radius = ring.prevRadius + (ring.radius - ring.prevRadius) * alpha;
      } else if (m.gone >= 0) {
        m.gone += dt;
        const eater = this.memory.get(m.eatenBy);
        if (eater) {
          const k = 1 - Math.exp(-dt * 11);
          m.x += (eater.x - m.x) * k;
          m.z += (eater.z - m.z) * k;
        }
      }
      const dive = m.gone >= 0 ? Math.min(1, m.gone / DIVE_SEC) : 0;
      m.bump = Math.max(0, m.bump - dt * 5);
      m.cheer = Math.max(0, m.cheer - dt);
      m.surge += (Number(ring.surgeTimer > 0) - m.surge) * Math.min(1, dt * 8);
      const slot = ring.id % MAX_HOLES;
      const r = m.radius * (1 - dive * dive);
      const onScreen = _frustum.intersectsSphere(_sphere.set(_p.set(m.x, 0, m.z), r * 1.6 + 2));
      if ((away && (m.gone < 0 || dive >= 1)) || !onScreen) {
        this.stow(slot);
        continue;
      }

      const sign = ring.isPlayer || !player ? HOLE_SIGN.PLAYER
        : ring.level > player.level ? HOLE_SIGN.DANGER : ring.level < player.level ? HOLE_SIGN.EDIBLE : HOLE_SIGN.EVEN;
      const pulse = f.reducedMotion ? 0 : m.bump * 0.3;
      const band = Math.max(0.17 + r * 0.085, f.unitsPerPx * 6.5) * (ring.isPlayer ? 1.18 : 1) * (1 + pulse) * (1 - dive);
      const flash = Math.min(1, ring.boingFlashTimer * 4);
      const style = RIM_STYLE[ring.ringId] ?? RIM_STYLE['brass-obs'];
      const vortexDef = getCosmeticById(COSMO_GULP_VORTICES, ring.vortexId ?? 'cosmic-nebula');
      const levelTier = ring.level >= 8 ? 2 : ring.level >= 5 ? 1 : 0;
      const feverFlag = ring.feverActive ? 1 : 0;
      const leaderFlag = ring.id === f.leaderId ? 1 : 0;
      this.hole[n].set(m.x, m.z, r, 0.5 + r * 1.5);
      this.rim[n].set(band, sign, flash, 0);
      this.paint(this.light[n], style.light, style.pattern);
      this.paint(this.dark[n], style.dark, m.surge);
      this.paint(this.accent[n], style.accent, ring.id);
      this.vortex[n].set(VORTEX_STYLE[vortexDef.id] ?? 0, levelTier, feverFlag, leaderFlag);
      this.paint(this.vortexA[n], vortexDef.secondaryHex, 0);
      this.paint(this.vortexB[n], vortexDef.accentHex, 0);
      n++;

      if (dive === 0) {
        const half = Math.max(f.unitsPerPx * (ring.isPlayer ? 17 : 16), r * 0.2);
        this.signAt[signs].set(m.x, 0.1, m.z + r + band * 0.9 + half * 0.55, half);
        this.signIs[signs].set(sign, ring.levelProgress, 0, 1);
        const cell = fxCellRect(ring.level >= 10 ? FX_CELL.TEN : ring.level);
        this.signUv[signs++].set(cell.u, cell.v, cell.du, cell.dv);
        if (ring.shieldTimer > 0) {
          const blink = ring.shieldTimer < 0.6 && !f.reducedMotion ? 0.55 + 0.45 * Math.sin(f.time * 22) : 1;
          this.signAt[signs].set(m.x, r * 0.35, m.z, r * 1.32 + band);
          this.signIs[signs++].set(HOLE_SIGN.BUBBLE, 0, 0, blink);
        }
      }
      this.poseCrew(ring, m, slot, r, band, dive, f);
    }
    this.crew.setVisibleAt(MAX_HOLES * 3, this.crowned);
    for (const l of this.layers) { l.geometry.instanceCount = n; l.visible = n > 0; }
    this.signs.geometry.instanceCount = signs;
    this.signs.visible = signs > 0;
    touch(this.crewMatrices, 0, (MAX_HOLES * 3 + 1) * 16);
  }

  private readonly tones = new Map<string, THREE.Vector3>();
  private paint(out: THREE.Vector4, color: string, w: number): void {
    let v = this.tones.get(color);
    if (!v) this.tones.set(color, (v = srgb(color)));
    out.set(v.x, v.y, v.z, w);
  }

  private stow(slot: number): void {
    for (const i of [slot, slot + MAX_HOLES, slot + MAX_HOLES * 2]) this.crew.setVisibleAt(i, false);
  }

  private crowned = false;

  /** Rides outside the far rim, so it can never cover the opening. */
  private poseCrew(ring: AlienRingEntity, m: HoleMemory, slot: number, r: number, band: number, dive: number, f: HoleFrame): void {
    const { dt, time, reducedMotion: calm } = f;
    const cheering = m.cheer > 0 || ring.celebrateTimer > 0;
    const mood = cheering || ring.feverActive ? 1 : ring.dangerTimer > 0 ? 2 : 0;
    const look = `${ring.pilotId}/${mood}/${ring.colorHex}`;
    if (this.dressed.get(slot) !== look) {
      this.dressed.set(slot, look);
      const pilotIdx = Math.max(0, PILOT_FACE_ORDER.indexOf(ring.pilotId));
      this.crew.setGeometryIdAt(slot, this.crewGeo.pilots[pilotIdx * 3 + mood]);
      this.crew.setColorAt(slot + MAX_HOLES, _c.setHex(ring.colorHex));
    }
    const speed = Math.hypot(ring.vx, ring.vz);
    // Turns towards the way it drives, but never so far that the face is lost.
    const aim = speed > 0.3 ? THREE.MathUtils.clamp(Math.atan2(ring.vx, Math.max(ring.vz, speed * 0.4)), -1.1, 1.1) : 0;
    const turn = wrapAngle(aim - m.yaw);
    m.yaw += turn * (1 - Math.exp(-dt * 9));
    m.bank += (THREE.MathUtils.clamp(-turn * 0.7 - ring.vx * 0.022, -0.45, 0.45) - m.bank) * (1 - Math.exp(-dt * 8));
    m.swing += (THREE.MathUtils.clamp(ring.vx * 0.05, -0.42, 0.42) - m.swing) * (1 - Math.exp(-dt * 5));

    m.hop = cheering ? m.hop + dt : 0;
    // Clamp against m.radius first so live radii satisfy min 0.72..r*0.58 and dive shrinks smoothly to 0.
    const size = THREE.MathUtils.clamp(0.55 + m.radius * 0.40, 0.72, m.radius * 0.58) * (1 - dive);
    const leap = cheering ? Math.abs(Math.sin(m.hop * 8.5)) : 0;
    const squash = cheering && !calm ? 1 + (leap - 0.45) * 0.24 : 1;
    const bob = calm ? 0 : Math.sin(time * 3.6 + ring.id * 1.9) * 0.045;
    const spin = cheering && !calm ? Math.min(1, m.hop / 0.6) * Math.PI * 2 : 0;
    const dizzy = ring.dizzyTimer > 0;
    const reach = r + band * 1.15 + size * 0.52;
    const x = m.x + Math.sin(m.swing) * reach, z = m.z - Math.cos(m.swing) * reach;
    const y = (0.1 + bob + leap * (calm ? 0.25 : 0.75)) * size + 0.05 - dive * r;
    const wobble = dizzy && !calm ? Math.sin(time * 15) * 0.2 : 0;

    _q.setFromEuler(_e.set(-0.08, m.yaw + spin, m.bank + wobble, 'YXZ'));
    this.crew.setMatrixAt(slot, _m.compose(_p.set(x, y, z), _q, _s.set(size / squash, size * squash, size / squash)));
    this.crew.setMatrixAt(slot + MAX_HOLES, _m.compose(_p, _q.setFromEuler(_e.set(0, time * (calm ? 0 : 1.5), m.bank * 1.3 + wobble, 'ZXY')), _s.setScalar(size)));
    this.crew.setVisibleAt(slot, true);
    this.crew.setVisibleAt(slot + MAX_HOLES, true);
    this.crew.setVisibleAt(slot + MAX_HOLES * 2, dizzy);
    if (dizzy) this.crew.setMatrixAt(slot + MAX_HOLES * 2, _m.compose(_p.setY(y + size * 1.35), _q.setFromEuler(_e.set(0, calm ? 0 : time * 6, 0)), _s.setScalar(size)));
    if (ring.id === f.leaderId) {
      this.crowned = true;
      const crownBob = calm ? 0 : Math.sin(time * 4.2) * size * 0.07;
      const crownY = y + size * (dizzy ? 1.52 : 1.40) + crownBob;
      this.crew.setMatrixAt(MAX_HOLES * 3, _m.compose(_p.set(x, crownY, z - size * 0.04), _q.setFromEuler(_e.set(0, m.yaw + spin, m.bank)), _s.setScalar(size * 1.18)));
    }
  }

  /** Smoothed centre of the player's hole, for effects that should follow it. */
  positionOf(ringId: number): { x: number; z: number; radius: number } | null {
    return this.memory.get(ringId) ?? null;
  }

  dispose(): void {
    this.crew.dispose();
  }
}
