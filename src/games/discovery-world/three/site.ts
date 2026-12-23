import * as THREE from 'three';
import { paintSiteSheet, SHEET, SITE_PICTURES, YARD } from '../art/siteArt';
import { followTheme, painted, Sculpture, tapTarget, whitened, type PartOptions, type ToyPaints } from './craft';
import { GLASS, STEEL } from './excavator';
import { addCloud, addCone, addHazard, HAZARD } from './props';
import type { DisposalRegistry } from './shared';

const TAU = Math.PI * 2;
const FLAT: PartOptions = { turn: [-Math.PI / 2, 0, 0], shade: 0, tiny: true };
const CONCRETE = '#CCD0D2';
const DIRT = '#B98A55';

export const paintSite = (disposal: DisposalRegistry): THREE.CanvasTexture => painted(disposal, SHEET, SHEET, (ctx) => paintSiteSheet(ctx));

function addTree(s: Sculpture, x: number, z: number, size: number): void {
  s.add(new THREE.CylinderGeometry(0.13 * size, 0.2 * size, 0.9 * size, 7, 1, true), '#8F5E36', { at: [x, 0.45 * size, z] });
  for (const [dx, dy, dz, r, paint] of [[0, 1.3, 0, 0.66, '#5DAA48'], [-0.38, 1.02, 0.16, 0.46, '#4F9A3E'], [0.4, 1.06, 0.1, 0.44, '#6CB955']] as const)
    s.ball(r * size, paint, { at: [x + dx * size, dy * size, z + dz * size], segments: dx ? 8 : 10, shade: 0.3, tiny: dx !== 0 });
}

function addOffice(s: Sculpture, x: number, z: number): void {
  const at = (dx: number, y: number, dz: number): [number, number, number] => [x + dx, y, z + dz];
  s.box([1.75, 1.1, 1.25], '#F5F1E6', { at: at(0, 0.67, 0), bevel: 0.05, shade: 0.16 });
  s.box([1.95, 0.16, 1.45], '#2F93AC', { at: at(0, 1.3, 0), bevel: 0.05 });
  s.box([1.6, 0.1, 1.1], '#3FA9C2', { at: at(0, 1.42, 0), bevel: 0.04, tiny: true });
  s.box([1.8, 0.14, 1.3], STEEL, { at: at(0, 0.1, 0), bevel: 0.03, tiny: true });
  for (let i = 0; i < 6; i++) if (i !== 2) s.box([0.03, 0.9, 0.02], '#E0D8C6', { at: at(-0.72 + i * 0.29, 0.68, 0.632), tiny: true });
  s.box([0.86, 0.54, 0.06], '#2F93AC', { at: at(0.3, 0.8, 0.635), bevel: 0.02, tiny: true });
  s.box([0.36, 0.76, 0.06], '#E8705C', { at: at(-0.52, 0.56, 0.635), bevel: 0.02, tiny: true });
  s.ball(0.03, '#F4C63D', { at: at(-0.4, 0.55, 0.68), segments: 6, tiny: true });
  s.box([0.46, 0.12, 0.26], '#B98A55', { at: at(-0.52, 0.06, 0.78), bevel: 0.03, tiny: true });
}

function addBarrier(s: Sculpture, x: number, z: number, turn: number): void {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  for (const side of [-0.55, 0.55]) {
    s.box([0.08, 0.62, 0.08], STEEL, { at: [x + cos * side, 0.31, z - sin * side], turn: [0, turn, 0], bevel: 0.02, tiny: true });
    s.box([0.12, 0.06, 0.44], '#5C6779', { at: [x + cos * side, 0.04, z - sin * side], turn: [0, turn, 0], bevel: 0.02, tiny: true });
  }
  s.box([1.44, 0.24, 0.06], '#F7F1E2', { at: [x, 0.5, z], turn: [0, turn, 0], bevel: 0.02 });
  addHazard(s, 1.36, 0.18, { at: [x + sin * 0.033, 0.5, z + cos * 0.033], turn: [0, turn, 0], stripes: 6, tiny: true });
}

/** Everything on the site that never moves, folded into one mesh. */
export function buildYard(
  disposal: DisposalRegistry,
  paints: ToyPaints,
  sheet: THREE.Material,
  spots: { pad: { x: number; z: number; radius: number }; dump: { x: number; z: number }; pickup: { x: number; z: number }; bay: { x: number; z: number }; patch: { x: number; z: number } }
): THREE.Group {
  const s = new Sculpture();
  const near = new THREE.Color('#8CC565');
  const far = new THREE.Color('#A9D68A');
  const tuft = new THREE.Color('#79B354');
  s.add(
    new THREE.RingGeometry(0.01, 24, 32, 7),
    (p, out) => out.lerpColors(near, far, Math.min(1, Math.hypot(p.x, p.y) / 20)).lerp(tuft, Math.max(0, Math.sin(p.x * 2.3) * Math.sin(p.y * 1.9 + 1)) * 0.7),
    { ...FLAT, at: [0, -0.04, 0] }
  );
  const hills: ReadonlyArray<readonly [number, number, number, number]> = [
    [-10.5, -8.2, 4.4, 1.8], [-3.5, -10.4, 5.2, 2.2], [4.5, -10, 4.8, 2], [11.2, -7.2, 4.2, 1.9], [-11.8, 2.5, 3.6, 1.3], [11.5, 3, 3.8, 1.4],
  ];
  hills.forEach(([x, z, r, h], i) =>
    s.add(new THREE.SphereGeometry(1, 18, 5, 0, TAU, 0, Math.PI / 2), i % 2 ? '#93CC70' : '#7EBB5C', { at: [x, -0.35, z], size: [r * 1.2, h, r], shade: 0.2, tiny: true })
  );
  for (const [x, z, size] of [[-8.2, -5.8, 1], [-6.8, -6.9, 1.1], [7.8, -5.5, 1], [8.6, 2.2, 1], [-8.2, 2.8, 1.05]]) addTree(s, x, z, size);

  s.box([YARD.w, 0.08, YARD.d], '#C99F60', { at: [0, -0.021, YARD.z], bevel: 0.02, shade: 0, tiny: true });
  s.add(new THREE.PlaneGeometry(YARD.w - 0.06, YARD.d - 0.06), 0xffffff, { ...FLAT, at: [0, 0.0205, YARD.z], picture: SITE_PICTURES.yard });
  addOffice(s, -4.8, -3.5);
  for (const [x, z] of [[-5.9, 3.9], [5.9, 3.9], [5.9, -3.8], [-5.9, -2.4], [-2.5, 4.1], [2.6, 4.1]]) addCone(s, [x, 0.02, z], 0.52);
  for (const [x, z, turn] of [[-1.9, -4.5, 0], [-0.3, -4.5, 0], [4.6, -4.35, 0], [6.25, -1.9, -Math.PI / 2]] as const) addBarrier(s, x, z, turn);

  // Levelled building pad: concrete with cut joints and a striped kerb.
  const { pad, dump, pickup, bay, patch } = spots;
  s.drum(pad.radius, pad.radius + 0.12, 0.12, CONCRETE, { at: [pad.x, 0.02, pad.z], segments: 32, shade: 0, tiny: true });
  for (const turn of [0, Math.PI / 2]) for (const offset of [-0.8, 0.8]) {
    const length = Math.sqrt((pad.radius - 0.2) ** 2 - offset ** 2) * 2;
    const across = turn === 0;
    s.add(new THREE.PlaneGeometry(across ? length : 0.035, across ? 0.035 : length), '#AEB4B8', { ...FLAT, at: [pad.x + (across ? 0 : offset), 0.084, pad.z + (across ? offset : 0)] });
  }
  const kerb = 28;
  for (let i = 0; i < kerb; i++)
    s.add(new THREE.RingGeometry(pad.radius - 0.16, pad.radius + 0.05, 2, 1, (i / kerb) * TAU, TAU / kerb), HAZARD[i % 2], { ...FLAT, at: [pad.x, 0.09, pad.z] });

  s.drum(0.95, 1.06, 0.08, DIRT, { at: [patch.x, 0.02, patch.z], segments: 14, shade: 0.1, tiny: true });
  addStones(s, 4, 0.45, 0.24, [patch.x, 0.08, patch.z]);

  s.drum(1.22, 1.1, 0.05, '#4A4038', { at: [dump.x, 0.03, dump.z], segments: 24, shade: 0, tiny: true });
  s.add(new THREE.CircleGeometry(0.86, 20), '#372F29', { ...FLAT, at: [dump.x, 0.058, dump.z] });
  for (let i = 0; i < 20; i++)
    s.add(new THREE.TorusGeometry(1.32, 0.12, 5, 2, TAU / 20), HAZARD[i % 2], { at: [dump.x, 0.09, dump.z], turn: [Math.PI / 2, 0, (i / 20) * TAU], shade: 0, tiny: true });

  s.box([2.1, 0.06, 2], '#3B86A8', { at: [pickup.x, 0.02, pickup.z], bevel: 0.02, tiny: true });
  for (let i = 0; i < 7; i++) s.box([2.1, 0.05, 0.24], i % 2 ? '#6DB6D2' : '#5FA9C8', { at: [pickup.x, 0.06, pickup.z - 0.87 + i * 0.29], bevel: 0.015, tiny: true });
  s.box([2, 0.12, 1.3], CONCRETE, { at: [bay.x, 0.04, bay.z], bevel: 0.03, tiny: true });
  for (const x of [-0.45, 0.45]) s.add(new THREE.RingGeometry(0.36, 0.42, 20), '#8E969C', { ...FLAT, at: [bay.x + x, 0.104, bay.z] });
  return s.build(disposal, paints, { receive: true, dull: sheet });
}

/** The office window and the lamp by its door shine only at bedtime. */
export function buildNightLamps(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const s = new Sculpture();
  for (const x of [-0.18, 0.18]) for (const y of [-0.11, 0.11]) s.box([0.3, 0.17, 0.03], '#FFFFFF', { surface: 'lit', at: [-4.5 + x, 0.8 + y, -2.835], bevel: 0.01 });
  const panes = s.build(disposal, paints);
  const glass = disposal.trackMat(paints.lit.clone());
  (panes.children[0] as THREE.Mesh).material = glass;
  followTheme(disposal, (night) => glass.color.set(night ? '#FFD678' : GLASS));
  return panes;
}

export function buildClouds(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group[] {
  return ([[-7.5, 8.2, -12], [1.2, 9, -13.5], [8.4, 8, -11.5]] as const).map(([x, y, z], i) => {
    const s = new Sculpture();
    addCloud(s, [0, 0, 0], 0.72 + i * 0.05, i);
    const cloud = s.build(disposal, paints, { cast: false });
    cloud.position.set(x, y, z);
    return cloud;
  });
}

function addStones(s: Sculpture, count: number, reach: number, size: number, at: readonly [number, number, number]): void {
  const stone = new THREE.DodecahedronGeometry(size, 0);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + 0.4;
    s.add(stone, i % 2 ? '#A87A48' : '#C1935C', {
      at: [at[0] + Math.cos(a) * reach, at[1], at[2] + Math.sin(a) * reach], size: [1, 0.6, 1], turn: [0, a * 2, 0], tiny: true, shade: 0.24,
    });
  }
}

/** Rubble on the pad. It sinks away while the bulldozer works. */
export function buildRubble(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const s = new Sculpture();
  const taps: Array<[THREE.BufferGeometry, PartOptions]> = [];
  const stone = new THREE.DodecahedronGeometry(0.32, 0);
  const pebble = new THREE.DodecahedronGeometry(0.12, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const reach = i === 0 ? 0 : 0.9 + (i % 3) * 0.42;
    const place: PartOptions = { at: [Math.cos(a) * reach, 0.03, Math.sin(a) * reach], size: [1.25, 0.42, 1.15], turn: [0, a, 0] };
    s.add(stone, ['#C1935C', '#B0824D', '#A87A48'][i % 3], { ...place, shade: 0.24 });
    s.add(pebble, '#CDA26B', { at: [Math.cos(a + 0.3) * (reach + 0.28), 0.04, Math.sin(a + 0.3) * (reach + 0.28)], tiny: true });
    taps.push([stone, place]);
  }
  const rubble = s.build(disposal, paints, { cast: false });
  rubble.add(tapTarget(disposal, ...taps));
  return rubble;
}

export interface FadingRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}
export function buildFadingRing(disposal: DisposalRegistry, inner: number, outer: number, opacity: number): FadingRing {
  const material = disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false }));
  const mesh = new THREE.Mesh(disposal.trackGeo(whitened(new THREE.RingGeometry(inner, outer, 36))), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.raycast = () => {};
  return { mesh, material };
}

export function buildDumpArrow(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const arrow = new Sculpture()
    .drum(0.34, 0, 0.36, '#FFC93C', { surface: 'gloss', at: [0, -0.12, 0], segments: 4, turn: [0, Math.PI / 4, 0] })
    .box([0.2, 0.3, 0.2], '#FFC93C', { surface: 'gloss', at: [0, 0.2, 0], bevel: 0.03 })
    .build(disposal, paints);
  const tap = tapTarget(disposal, [new THREE.ConeGeometry(0.28, 0.5, 4), { turn: [Math.PI, 0, 0] }]);
  tap.userData.shownWith = arrow;
  arrow.add(tap);
  return arrow;
}

export function buildCrate(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): THREE.Group {
  const crate = new Sculpture()
    .box([0.54, 0.44, 0.54], 0xffffff, { at: [0, 0.22, 0], bevel: 0.03, picture: SITE_PICTURES.planks, shade: 0.1 })
    .box([0.57, 0.06, 0.12], '#4FA9CC', { at: [0, 0.44, 0], bevel: 0.015, tiny: true })
    .box([0.12, 0.47, 0.57], '#4FA9CC', { at: [0, 0.225, 0], bevel: 0.015, tiny: true })
    .build(disposal, paints, { dull: sheet });
  crate.add(tapTarget(disposal, [new THREE.BoxGeometry(0.54, 0.44, 0.54), { at: [0, 0.22, 0] }], [new THREE.BoxGeometry(0.57, 0.1, 0.57), { at: [0, 0.22, 0] }]));
  return crate;
}

export function buildBeam(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const steel = '#6F7E8B';
  const s = new Sculpture()
    .box([0.78, 0.1, 0.44], steel, { surface: 'gloss', at: [0, 0.05, 0], bevel: 0.025 })
    .box([0.74, 0.3, 0.14], '#5F6D79', { surface: 'gloss', at: [0, 0.23, 0], bevel: 0.02 })
    .box([0.78, 0.1, 0.44], steel, { surface: 'gloss', at: [0, 0.4, 0], bevel: 0.025 });
  addHazard(s, 0.7, 0.36, { at: [0, 0.452, 0], turn: [-Math.PI / 2, 0, 0], stripes: 4, tiny: true });
  for (const x of [-0.24, 0, 0.24]) s.drum(0.035, 0.035, 0.04, '#AEB9C2', { at: [x, 0.23, 0.08], turn: [Math.PI / 2, 0, 0], segments: 6, tiny: true });
  const beam = s.build(disposal, paints);
  beam.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(0.76, 0.1, 0.44), { at: [0, 0.4, 0] }],
      [new THREE.BoxGeometry(0.68, 0.28, 0.16), { at: [0, 0.22, 0] }],
      [new THREE.BoxGeometry(0.76, 0.1, 0.44), { at: [0, 0.05, 0] }],
      [new THREE.BoxGeometry(0.78, 0.07, 0.46), { at: [0, 0.42, 0] }]
    )
  );
  return beam;
}

export interface FoundationTestRig {
  group: THREE.Group;
  block: THREE.Group;
  bubble: THREE.MeshBasicMaterial;
  halo: THREE.MeshBasicMaterial;
}

/** A foundation block with a spirit level floating over it: green when level, red when it rocks. */
export function buildFoundationTest(disposal: DisposalRegistry, paints: ToyPaints): FoundationTestRig {
  const group = new THREE.Group();
  group.visible = false;
  const body = new Sculpture().box([1.15, 0.45, 1.15], '#EE8A3C', { bevel: 0.06, shade: 0.2 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addHazard(body, 0.96, 0.16, { at: [Math.sin(a) * 0.579, 0, Math.cos(a) * 0.579], turn: [0, a, 0], stripes: 5, tiny: true });
  }
  const block = body.build(disposal, paints);
  block.position.y = 0.24;
  const level = new Sculpture()
    .box([0.96, 0.2, 0.16], '#F4C63D', { surface: 'gloss', at: [0, 0.72, 0], bevel: 0.05 })
    .box([0.4, 0.13, 0.18], '#F7F9F2', { surface: 'gloss', at: [0, 0.73, 0], bevel: 0.04, tiny: true });
  for (const x of [-0.11, 0.11]) level.box([0.018, 0.14, 0.19], '#33424A', { at: [x, 0.73, 0], tiny: true });
  const bead = new Sculpture().ball(0.075, '#FFFFFF', { surface: 'lit', at: [0, 0.73, 0.06], size: [1.1, 0.8, 0.7], segments: 12 }).build(disposal, paints);
  const bubble = disposal.trackMat(paints.lit.clone());
  (bead.children[0] as THREE.Mesh).material = bubble;
  const halo = buildFadingRing(disposal, 0.75, 0.94, 0.8);
  halo.mesh.position.y = 0.04;
  group.add(block, level.build(disposal, paints), bead, halo.mesh);
  return { group, block, bubble, halo: halo.material };
}

/** One brick (or the tiled top) of the shaky old house. */
export function buildShakyBlock(
  disposal: DisposalRegistry,
  paints: ToyPaints,
  sheet: THREE.Material,
  index: number,
  roof: boolean,
  [w, h, d]: readonly [number, number, number]
): THREE.Group {
  const s = new Sculpture();
  if (roof) {
    s.box([w, h * 0.72, d], 0xffffff, { at: [0, -h * 0.14, 0], bevel: 0.04, picture: SITE_PICTURES.roofTiles, shade: 0.1 });
    s.box([w * 0.84, h * 0.2, d * 0.7], '#B53D34', { at: [0, h * 0.28, 0], bevel: 0.05 });
    s.box([0.16, h * 0.5, 0.16], '#D67A5B', { at: [w * 0.24, h * 0.3, -d * 0.1], bevel: 0.02, tiny: true });
    s.box([0.22, 0.06, 0.22], '#F2C7A6', { at: [w * 0.24, h * 0.55, -d * 0.1], bevel: 0.02, tiny: true });
  } else {
    s.box([w, h, d], 0xffffff, { bevel: 0.035, picture: index % 2 ? SITE_PICTURES.brickCrack : SITE_PICTURES.brickWindow, shade: 0.12 });
  }
  const block = s.build(disposal, paints, { receive: true, dull: sheet });
  const tap = tapTarget(disposal, [new THREE.BoxGeometry(w, h, d)]);
  tap.userData.shownWith = block;
  block.add(tap);
  return block;
}

export function buildDebris(disposal: DisposalRegistry, paints: ToyPaints, kind: 'rock' | 'dirt', index: number): THREE.Group {
  const s = new Sculpture();
  if (kind === 'rock') {
    const rock = new THREE.DodecahedronGeometry(0.38, 0);
    s.add(rock, '#8C97A1', { at: [0, 0.22, 0], size: [1.1, 0.78, 0.95], shade: 0.34 });
    s.add(new THREE.DodecahedronGeometry(0.2, 0), '#A3ADB5', { at: [0.3, 0.12, 0.2], size: [1, 0.8, 1], turn: [0.4, 0.7, 0], shade: 0.3 });
    const group = s.build(disposal, paints);
    group.add(tapTarget(disposal, [rock, { at: [0, 0.22, 0], size: [1.1, 0.78, 0.95] }]));
    return group;
  }
  s.ball(0.42, '#A36B34', { at: [0, 0.06, 0], size: [1.12, 0.84, 1.06], segments: 10, shade: 0.34 });
  s.ball(0.24, '#B67B41', { at: [0.14, 0.3, -0.06], size: [1, 0.7, 1], segments: 8, shade: 0.2, tiny: true });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + index;
    s.add(new THREE.TetrahedronGeometry(0.1, 0), '#C48C50', { at: [Math.cos(a) * 0.38, 0.12, Math.sin(a) * 0.38], turn: [a, a, 0], tiny: true });
  }
  for (const lean of [-0.5, 0.5]) s.ball(0.09, '#6CB955', { at: [0.14 + lean * 0.14, 0.52, -0.06], size: [1.1, 0.4, 0.6], turn: [0, 0, lean], segments: 6, tiny: true });
  const group = s.build(disposal, paints);
  group.add(
    tapTarget(
      disposal,
      [new THREE.SphereGeometry(0.36, 10, 8), { at: [0, 0.16, 0], size: [1.2, 0.62, 1.15] }],
      [new THREE.SphereGeometry(0.36, 10, 8), { at: [0.14, 0.26, -0.06], size: [0.75, 0.55, 0.75] }]
    )
  );
  return group;
}

/** Old outlines of the ground things a finger can press. */
export function buildGroundTaps(
  disposal: DisposalRegistry,
  pad: { x: number; z: number; radius: number },
  dump: { x: number; z: number }
): { pad: THREE.Mesh; dump: THREE.Mesh } {
  return {
    pad: tapTarget(disposal, [new THREE.CylinderGeometry(pad.radius, pad.radius + 0.12, 0.12, 28), { at: [pad.x, 0.02, pad.z] }]),
    dump: tapTarget(
      disposal,
      [new THREE.CylinderGeometry(1.25, 1.1, 0.14, 24), { at: [dump.x, 0.01, dump.z] }],
      [new THREE.TorusGeometry(1.32, 0.12, 10, 28), { at: [dump.x, 0.09, dump.z], turn: [Math.PI / 2, 0, 0] }]
    ),
  };
}
