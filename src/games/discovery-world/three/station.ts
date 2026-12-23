import * as THREE from 'three';
import { paintAir, paintAurora, paintBelt, paintStationSheet, paintWaterBall, SHEET, STATION_PICTURES, WALL } from '../art/stationArt';
import { AIRLOCK_POS, CUPOLA_POS, type CargoCrateColor, type FloatingFoodBite, type SpaceModuleId } from '../scenes/spaceStationLogic';
import { painted, Sculpture, skipTaps, starShape, tapTarget, turned, whitened, type PartOptions, type ToyPaints, type Vec3 } from './craft';
import { createEarthMaps } from './earth';
import { addHazard, HAZARD, heartShape } from './props';
import type { DisposalRegistry } from './shared';

const TAU = Math.PI * 2;
const HALF_TURN = Math.PI / 2;
/** Lays a lathe shape along +Z instead of up. */
const OUTWARD: Vec3 = [HALF_TURN, 0, 0];
const ALONG: Vec3 = [0, 0, HALF_TURN];

const WHITE = '#F3F6F8';
const PALE = '#DDE6EC';
const GREY = '#A9BAC7';
const SLATE = '#5C6779';
const ORANGE = '#F0833A';
const YELLOW = '#F4C63D';
const BLUE = '#3F9BC4';

export const MODULE_GLOW: Record<SpaceModuleId, string> = { core: '#6CC8F2', manned: '#B7A6FF', cargo: '#5FDCC2' };
const CRATE_PAINT: Record<CargoCrateColor, string> = { blue: '#4FA9DC', orange: '#F28C3F', mint: '#52C296' };

export const paintStation = (disposal: DisposalRegistry): THREE.CanvasTexture => painted(disposal, SHEET, SHEET, (ctx) => paintStationSheet(ctx));

/* ------------------------------------------------------------------ hull */

const HULL_R = 2.44;
const HULL_Z = -0.35;
const wallZ = (y: number): number => HULL_Z - Math.sqrt(HULL_R ** 2 - y * y);

interface Opening {
  x: number;
  y: number;
  r: number;
}

/** The curved back wall with round openings cut into it, so space is really outside the glass. */
function wallShape(openings: readonly Opening[]): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const point = (x: number, y: number, back = 0): number => {
    const z = wallZ(y);
    position.push(x, y, z - back);
    normal.push(0, -y / HULL_R, (HULL_Z - z) / HULL_R);
    uv.push((x / WALL.half + 1) / 2, ((Math.asin(y / HULL_R) * HULL_R) / WALL.reach + 1) / 2);
    return position.length / 3 - 1;
  };
  const margin = 0.08;
  const sorted = (values: number[]): number[] => [...new Set(values)].sort((a, b) => a - b);
  const xs = sorted([-WALL.half, WALL.half, ...openings.flatMap((o) => [o.x - o.r - margin, o.x + o.r + margin])]);
  const ys = sorted([
    ...Array.from({ length: 15 }, (_, i) => Math.sin(((i / 14) * 2 - 1) * (WALL.reach / HULL_R)) * HULL_R),
    ...openings.flatMap((o) => [o.y - o.r - margin, o.y + o.r + margin]),
  ]);
  const open = (x: number, y: number): boolean => openings.some((o) => Math.max(Math.abs(x - o.x), Math.abs(y - o.y)) < o.r + margin);
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      if (open((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)) continue;
      const a = point(xs[i], ys[j]);
      point(xs[i + 1], ys[j]);
      point(xs[i + 1], ys[j + 1]);
      point(xs[i], ys[j + 1]);
      index.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
  }
  // The square around each opening narrows to a circle. It tucks a little behind its neighbours, so no seam shows.
  const around = 32;
  for (const { x, y, r } of openings) {
    const first = position.length / 3;
    for (let i = 0; i <= around; i++) {
      const cos = Math.cos((i / around) * TAU);
      const sin = Math.sin((i / around) * TAU);
      const rim = (r + margin + 0.03) / Math.max(Math.abs(cos), Math.abs(sin));
      for (const [reach, back] of [[r, 0], [(r + rim) / 2, 0.004], [rim, 0.01]]) point(x + cos * reach, y + sin * reach, back);
    }
    for (let i = 0; i < around; i++) for (const ring of [0, 1]) {
      const a = first + i * 3 + ring;
      index.push(a, a + 1, a + 4, a, a + 4, a + 3);
    }
  }
  return shaped(position, normal, uv, index);
}

/** Strip of hull seen from inside, between two angles measured up from the middle of the back wall. */
function hullStrip(from: number, to: number, steps: number): THREE.BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    for (const x of [-WALL.half, WALL.half]) {
      position.push(x, Math.sin(a) * HULL_R, HULL_Z - Math.cos(a) * HULL_R);
      normal.push(0, -Math.sin(a), Math.cos(a));
      uv.push(0, 0);
    }
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  }
  return shaped(position, normal, uv, index);
}

function shaped(position: number[], normal: number[], uv: number[], index: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Inside of a round shaft that runs from `front` back to `back`. */
const shaft = (rFront: number, rBack: number, depth: number, segments = 28): THREE.BufferGeometry =>
  turned([[rFront, depth / 2], [rBack, -depth / 2]], segments);
const sleeve = (rFront: number, rBack: number, depth: number, segments = 28): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(rFront, rBack, depth, segments, 1, true);

/** Everything the three modules share: deck, end walls, frame and the solar wings underneath. */
export function buildShell(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): THREE.Group {
  const s = new Sculpture();
  const lip = WALL.reach / HULL_R;
  s.add(hullStrip(lip, 1.82, 5), PALE, { shade: 0 });
  s.add(hullStrip(-1.82, -lip, 5), GREY, { shade: 0 });

  s.box([6.8, 0.22, 2.3], PALE, { at: [0, -1.78, -0.35], bevel: 0.05, shade: 0 });
  s.add(new THREE.PlaneGeometry(6.66, 2.16), 0xffffff, { at: [0, -1.668, -0.35], turn: [-HALF_TURN, 0, 0], shade: 0, picture: STATION_PICTURES.deck });
  s.box([7.5, 0.5, 0.18], WHITE, { at: [0, -2.13, 0.46], bevel: 0.05, shade: 0.1 });
  for (let i = 0; i < 5; i++) {
    s.box([1.3, 0.28, 0.04], i % 2 ? '#E3EBF0' : '#EDF2F5', { at: [-2.84 + i * 1.42, -2.12, 0.56], bevel: 0.015, tiny: true });
    s.box([0.34, 0.05, 0.05], ORANGE, { at: [-2.84 + i * 1.42, -2.05, 0.6], tiny: true });
  }
  s.drum(0.12, 0.12, 7.5, WHITE, { at: [0, 2.4, 0.3], turn: ALONG, segments: 12, shade: 0.1 });
  for (const x of [-2.1, 0, 2.1]) {
    s.box([1.1, 0.07, 0.2], GREY, { at: [x, 2.27, 0.22], tiny: true });
    s.box([1, 0.05, 0.13], '#FFF7DC', { surface: 'lit', at: [x, 2.225, 0.22], tiny: true });
  }

  for (const side of [-1, 1]) {
    const facing: Vec3 = [0, -side * HALF_TURN, 0];
    const disc = (z: number): Vec3 => [side * (3.7 - z), 0, HULL_Z];
    s.add(new THREE.CircleGeometry(HULL_R, 36), '#B4C4D0', { at: disc(0), turn: facing, shade: 0 });
    for (let i = 0; i < 12; i++)
      s.add(new THREE.RingGeometry(1.2, 2.3, 3, 1, (i / 12) * TAU + 0.02, TAU / 12 - 0.04), i % 2 ? '#E4ECF1' : '#D3DFE7', { at: disc(0.015), turn: facing, shade: 0 });
    s.hoop(HULL_R, 0.13, WHITE, { at: disc(0.04), turn: facing, segments: 36, shade: 0.1 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.52;
      s.box([0.34, 0.2, 0.34], ORANGE, { at: [side * 3.64, Math.sin(a) * HULL_R, HULL_Z + Math.cos(a) * HULL_R], turn: [-a, 0, 0], bevel: 0.05, tiny: true });
    }
    addDoor(s, side);
  }

  for (const side of [-1, 1]) {
    s.box([0.1, 0.5, 0.1], GREY, { at: [side * 1.05, -2.6, -0.4], tiny: true });
    s.box([1.9, 0.05, 0.78], PALE, { at: [side * 1.05, -2.98, -0.3], turn: [0.95, 0, 0], tiny: true });
    s.add(new THREE.PlaneGeometry(1.8, 0.7), 0xffffff, { at: [side * 1.05, -2.965, -0.255], turn: [0.95 - HALF_TURN, 0, 0], shade: 0, picture: STATION_PICTURES.solar });
  }
  return s.build(disposal, paints, { cast: false, receive: true, dull: sheet });
}

const HATCH_X = 3.55;

/** The part of a hatch that never moves. Its glowing ring and its wheel are separate toys. */
function addDoor(s: Sculpture, side: number): void {
  const [y, z] = [0.05, -0.3];
  const into: Vec3 = [0, 0, side * HALF_TURN];
  const facing: Vec3 = [0, -side * HALF_TURN, 0];
  s.drum(0.98, 1.06, 0.12, SLATE, { at: [side * 3.66, y, z], turn: into, segments: 28, shade: 0 });
  s.drum(0.78, 0.86, 0.18, WHITE, { at: [side * HATCH_X, y, z], turn: into, segments: 28, shade: 0.1 });
  s.add(new THREE.RingGeometry(0.5, 0.56, 28), GREY, { at: [side * (HATCH_X - 0.092), y, z], turn: facing, shade: 0 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + HALF_TURN;
    s.box([0.12, 0.2, 0.1], YELLOW, { at: [side * (HATCH_X - 0.1), y + Math.sin(a) * 0.67, z + Math.cos(a) * 0.67], turn: [-a, 0, 0], tiny: true });
  }
}

export interface HatchToy {
  group: THREE.Group;
  glow: THREE.MeshBasicMaterial;
  wheel: THREE.Group;
}

export function buildHatch(disposal: DisposalRegistry, paints: ToyPaints, side: -1 | 1): HatchToy {
  const group = new THREE.Group();
  group.position.set(side * HATCH_X, 0.05, -0.3);
  group.rotation.y = -side * HALF_TURN;
  const ring = new Sculpture().hoop(0.9, 0.065, 0xffffff, { surface: 'lit', at: [0, 0, 0.07], segments: 32 }).build(disposal, paints);
  const glow = disposal.trackMat(paints.lit.clone());
  (ring.children[0] as THREE.Mesh).material = glow;
  const s = new Sculpture().hoop(0.29, 0.045, ORANGE, { segments: 20 }).drum(0.09, 0.1, 0.1, '#C9602A', { turn: OUTWARD, segments: 12, tiny: true });
  for (let i = 0; i < 3; i++) s.box([0.05, 0.56, 0.05], ORANGE, { turn: [0, 0, (i / 3) * Math.PI], tiny: true });
  s.ball(0.06, YELLOW, { at: [0, 0.29, 0.05], segments: 8, tiny: true });
  const wheel = s.build(disposal, paints, { cast: false });
  wheel.position.z = 0.17;
  group.add(
    ring,
    wheel,
    tapTarget(
      disposal,
      [new THREE.CylinderGeometry(0.84, 0.88, 0.16, 20), { turn: OUTWARD }],
      [new THREE.TorusGeometry(0.9, 0.075, 10, 24), { at: [0, 0, 0.06] }],
      [new THREE.CylinderGeometry(1.02, 1.02, 0.26, 16), { turn: OUTWARD }]
    )
  );
  return { group, glow, wheel };
}

/* ----------------------------------------------------------------- rooms */

const PORTHOLE = { y: 0.78, r: 0.42 } as const;
const CUPOLA = { ...CUPOLA_POS, z: -2.05 } as const;
const AIRLOCK = { ...AIRLOCK_POS, z: -1.78 } as const;

function addRib(s: Sculpture, x: number, glow: string): void {
  const arc: PartOptions = { at: [x, 0, HULL_Z], turn: [0, -HALF_TURN, Math.PI * 0.43] };
  s.hoop(HULL_R - 0.02, 0.08, '#CBD7DF', { ...arc, arc: Math.PI * 1.14, segments: 20, shade: 0 });
  s.hoop(HULL_R - 0.09, 0.024, glow, { ...arc, surface: 'lit', arc: Math.PI * 1.14, segments: 20 });
}

function addPorthole(s: Sculpture, x: number): void {
  const lean = Math.asin(PORTHOLE.y / HULL_R);
  const at: Vec3 = [x, PORTHOLE.y, wallZ(PORTHOLE.y)];
  const tilt: Vec3 = [lean, 0, 0];
  s.add(shaft(0.42, 0.42, 0.2, 24), SLATE, { at: [x, PORTHOLE.y - 0.02, at[2] - 0.02], turn: [HALF_TURN + lean, 0, 0], shade: 0 });
  s.hoop(0.47, 0.085, WHITE, { at, turn: tilt, segments: 24, shade: 0.12 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39;
    s.ball(0.026, GREY, { at: [x + Math.cos(a) * 0.48, PORTHOLE.y + Math.sin(a) * 0.46, at[2] + Math.sin(a) * 0.15 + 0.08], segments: 6, tiny: true });
  }
}

function addRail(s: Sculpture, from: number, to: number): void {
  s.drum(0.04, 0.04, to - from, YELLOW, { at: [(from + to) / 2, -0.58, -1.72], turn: ALONG, segments: 9, shade: 0 });
  for (const x of [from + 0.12, to - 0.12]) s.box([0.09, 0.09, 0.95], GREY, { at: [x, -0.58, -2.2], tiny: true });
}

function addSprouts(s: Sculpture, at: Vec3): void {
  const spot = (x: number, y: number, z: number): Vec3 => [at[0] + x, at[1] + y, at[2] + z];
  s.box([0.94, 0.24, 0.36], WHITE, { at: spot(0, 0.12, 0), bevel: 0.05 });
  s.box([0.84, 0.05, 0.27], '#7A5638', { at: spot(0, 0.235, 0), tiny: true });
  for (let i = 0; i < 4; i++) {
    const x = -0.31 + i * 0.205;
    s.drum(0.012, 0.016, 0.2 + (i % 2) * 0.08, '#6DA63F', { at: spot(x, 0.34, 0), segments: 5, tiny: true });
    for (const side of [-1, 1])
      s.ball(0.085, i % 2 ? '#7CC152' : '#5FAE46', { at: spot(x + side * 0.065, 0.42 + (i % 2) * 0.09, 0.02), size: [1, 0.42, 0.62], turn: [0, 0, side * 0.5], segments: 7, tiny: true });
  }
}

/** Stowage bag held to the wall by two straps. */
function addBag(s: Sculpture, at: Vec3, w: number, h: number, paint: string): void {
  s.box([w, h, 0.34], paint, { at, bevel: 0.11, shade: 0.22 });
  for (const x of [-w * 0.26, w * 0.26]) s.box([0.06, h + 0.05, 0.37], '#EFE6D2', { at: [at[0] + x, at[1], at[2]], tiny: true });
  s.box([w * 0.3, 0.05, 0.4], SLATE, { at: [at[0], at[1] + h * 0.18, at[2]], tiny: true });
}

/** A few near stars beyond a window, so there is always something to see through it. */
function addView(s: Sculpture, x: number, y: number, reach: number): void {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + x;
    const far = reach * Math.sqrt((i + 0.6) / 9);
    s.add(starShape(i % 3 ? 0.028 : 0.075, 0.01, i % 3 ? 5 : 4, i % 3 ? 0.6 : 0.3), ['#FFFFFF', '#FFF0B8', '#CFE6FF'][i % 3], {
      surface: 'lit', at: [x + Math.cos(a) * far, y + Math.sin(a) * far, -8],
    });
  }
}

function furnishCore(s: Sculpture): THREE.BufferGeometry {
  const glow = MODULE_GLOW.core;
  for (const x of [-2.7, -0.95, 0.95, 2.7]) addRib(s, x, glow);
  for (const x of [-1.55, 1.55]) {
    addPorthole(s, x);
    addView(s, x * 1.5, 1, 0.72);
  }
  // Saturn drifts past the right-hand porthole.
  s.ball(0.2, '#EBC98A', { surface: 'lit', at: [2.42, 1.08, -7.8], segments: 14 });
  for (const turn of [0, Math.PI]) s.add(new THREE.RingGeometry(0.27, 0.37, 24), '#C99F5E', { surface: 'lit', at: [2.42, 1.08, -7.8], turn: [1.25 + turn, 0.3, 0] });
  addRail(s, -1.35, 2.5);
  // Sleeping nook behind the bag.
  s.box([1.36, 2.24, 0.14], '#7E8FC9', { at: [-2.15, 0.05, -1.27], bevel: 0.05, shade: 0.16 });
  s.box([1.18, 2.06, 0.05], '#A5B2E0', { at: [-2.15, 0.05, -1.2], bevel: 0.02, tiny: true });
  for (const y of [-0.98, 1.08]) s.box([1.3, 0.12, 1.2], WHITE, { at: [-2.15, y, -1.8], tiny: true });
  s.box([0.1, 0.1, 0.4], SLATE, { at: [-2.15, 1.1, -1.05], tiny: true });
  addSprouts(s, [-0.62, -1.67, -1.12]);
  addBag(s, [2.42, 0.42, -2.42], 0.5, 0.62, '#E8A65A');
  addBag(s, [0.55, -1.12, -2.05], 0.66, 0.46, '#6DB79A');
  return wallShape([-1.55, 1.55].map((x) => ({ x, y: PORTHOLE.y, r: PORTHOLE.r })));
}

function furnishManned(s: Sculpture): THREE.BufferGeometry {
  const glow = MODULE_GLOW.manned;
  for (const x of [-2.7, -1.66, 1.66, 2.7]) addRib(s, x, glow);
  const at = (x: number, y: number, z: number): Vec3 => [CUPOLA.x + x, CUPOLA.y + y, CUPOLA.z + z];
  s.add(sleeve(1.31, 1.4, 0.74, 36), PALE, { at: at(0, 0, -0.4), turn: OUTWARD, shade: 0.14 });
  s.add(shaft(1.13, 1.1, 0.5, 36), GREY, { at: at(0, 0, -0.25), turn: OUTWARD, shade: 0 });
  s.hoop(1.22, 0.11, WHITE, { at: at(0, 0, 0), segments: 40, shade: 0.1 });
  s.hoop(1.1, 0.028, glow, { surface: 'lit', at: at(0, 0, 0.06), segments: 40 });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    s.ball(0.034, GREY, { at: at(Math.cos(a) * 1.23, Math.sin(a) * 1.23, 0.1), segments: 6, tiny: true });
  }
  // Six panes lean outwards to the round one in the middle, as on the real cupola.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const out = at(Math.cos(a) * 1.12, Math.sin(a) * 1.12, -0.1);
    const mid = at(Math.cos(a) * 0.82, Math.sin(a) * 0.82, -0.32);
    s.box([0.085, 0.085, 0.76], WHITE, { at: mid, facing: out, bevel: 0.02, shade: 0 });
  }
  s.hoop(0.52, 0.05, WHITE, { at: at(0, 0, -0.55), segments: 24, shade: 0 });
  addRail(s, -2.55, -1.5);
  // Pantry behind the snack pouch.
  s.box([1.02, 0.1, 0.5], WHITE, { at: [-2.18, -0.02, -2.25], bevel: 0.03 });
  for (const [i, paint] of ['#E8705C', '#F4C63D', '#6DB79A'].entries()) {
    s.drum(0.12, 0.12, 0.34, paint, { at: [-2.5 + i * 0.32, 0.2, -2.24], segments: 10, tiny: true });
    s.drum(0.1, 0.1, 0.07, WHITE, { at: [-2.5 + i * 0.32, 0.405, -2.24], segments: 10, tiny: true });
  }
  addBag(s, [-2.2, -1.16, -1.95], 0.78, 0.6, '#8C7FD0');
  return wallShape([{ x: CUPOLA.x, y: CUPOLA.y, r: 1.37 }]);
}

function furnishCargo(s: Sculpture): THREE.BufferGeometry {
  for (const x of [-2.7, -0.95, 0.95]) addRib(s, x, MODULE_GLOW.cargo);
  addPorthole(s, -1.55);
  addView(s, -2.32, 1, 0.72);
  addView(s, 3.3, 0.5, 1.3);
  addRail(s, -2.55, 0.8);
  const at = (x: number, y: number, z: number): Vec3 => [AIRLOCK.x + x, AIRLOCK.y + y, AIRLOCK.z + z];
  s.add(sleeve(1.05, 1.1, 0.9), PALE, { at: at(0, 0, -0.46), turn: OUTWARD, shade: 0.14 });
  s.add(shaft(0.74, 1.02, 0.86), SLATE, { at: at(0, 0, -0.45), turn: OUTWARD, shade: 0 });
  for (let i = 0; i < 20; i++)
    s.add(new THREE.RingGeometry(0.74, 1.02, 2, 1, (i / 20) * TAU, TAU / 20), HAZARD[i % 2], { at: at(0, 0, 0), shade: 0 });
  s.hoop(0.75, 0.055, WHITE, { at: at(0, 0, 0.02), segments: 28, shade: 0 });
  s.hoop(1.04, 0.07, WHITE, { at: at(0, 0, 0), segments: 28, shade: 0 });
  // Arm that holds the launch button within reach.
  s.box([0.13, 0.13, 1.35], GREY, { at: at(-0.98, -0.45, -0.32), tiny: true });
  s.box([0.56, 0.56, 0.14], WHITE, { at: at(-0.98, -0.45, 0.35), bevel: 0.05 });
  for (const [x, y] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) s.ball(0.025, GREY, { at: at(-0.98 + x, -0.45 + y, 0.42), segments: 6, tiny: true });
  addBag(s, [-0.35, 0.72, -2.42], 0.62, 0.5, '#E8A65A');
  addBag(s, [0.38, 0.72, -2.42], 0.56, 0.5, '#6E9FD0');
  addBag(s, [-2.3, -1.2, -1.95], 0.6, 0.5, '#D88A6A');
  return wallShape([{ x: -1.55, y: PORTHOLE.y, r: PORTHOLE.r }, { x: AIRLOCK.x, y: AIRLOCK.y, r: 1.07 }]);
}

export function buildRoom(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material, id: SpaceModuleId): THREE.Group {
  const s = new Sculpture();
  const wall = { core: furnishCore, manned: furnishManned, cargo: furnishCargo }[id](s);
  s.add(wall, 0xffffff, { shade: 0, picture: STATION_PICTURES.wall });
  return s.build(disposal, paints, { cast: false, receive: true, dull: sheet });
}

/* ----------------------------------------------------------- core module */

export interface SleepNook {
  group: THREE.Group;
  straps: readonly [THREE.Object3D, THREE.Object3D];
  lamp: THREE.MeshBasicMaterial;
  dreams: THREE.Object3D[];
}

export function buildSleepNook(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): SleepNook {
  const bag = turned([[0, -0.98, 0, -1], [0.3, -0.93], [0.46, -0.76], [0.52, -0.5], [0.52, 0.32], [0.5, 0.46], [0.47, 0.5]], 24);
  const uv = bag.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    // The quilt runs around the bag three times, mirrored so its edges meet.
    const t = uv.getX(i) * 3;
    const turn = Math.floor(t);
    uv.setX(i, turn % 2 ? 1 - (t - turn) : t - turn);
  }
  const s = new Sculpture()
    .add(bag, 0xffffff, { size: [1, 1, 0.58], shade: 0.2, picture: STATION_PICTURES.quilt })
    .ball(0.5, '#2F78A9', { at: [0, 0.48, -0.04], size: [1, 1, 0.42], segments: 16 })
    .ball(0.42, '#D6ECF7', { at: [0, 0.5, 0.05], size: [1, 0.98, 0.42], segments: 14, tiny: true })
    .pill(0.13, 0.36, '#FFF0C4', { at: [0, 0.6, 0.18], turn: ALONG, segments: 10, tiny: true })
    .hoop(0.49, 0.035, '#D6ECF7', { at: [0, 0.48, 0], turn: OUTWARD, size: [1, 0.58, 1], segments: 20, tiny: true })
    .box([0.035, 0.92, 0.03], YELLOW, { at: [0, -0.02, 0.3], tiny: true })
    .box([0.075, 0.1, 0.04], ORANGE, { at: [0, 0.4, 0.31], tiny: true });
  const group = s.build(disposal, paints, { dull: sheet });
  const straps = ([-1, 1] as const).map((side) => {
    const strap = new Sculpture()
      .box([0.55, 0.11, 0.06], ORANGE, { bevel: 0.02 })
      .box([0.13, 0.16, 0.08], WHITE, { at: [-side * 0.2, 0, 0.01], tiny: true })
      .build(disposal, paints, { cast: false });
    strap.position.set(side * 0.34, -0.1, 0.32);
    return strap;
  });
  const lamp = disposal.trackMat(paints.lit.clone());
  const star = new Sculpture().add(starShape(0.17, 0.07), '#FFDF7A', { surface: 'lit', at: [0, 1.05, 0.15] }).build(disposal, paints);
  (star.children[0] as THREE.Mesh).material = lamp;
  const dreams = [0, 1, 2].map((i) => {
    const dream = new Sculpture().add(starShape(0.1 + i * 0.03, 0.045), ['#D9CCFF', '#FFE79A', '#BFE6F7'][i], { surface: 'lit' }).build(disposal, paints);
    dream.visible = false;
    return dream;
  });
  group.add(...straps, star, ...dreams, tapTarget(disposal, [new THREE.BoxGeometry(1.25, 2, 0.9)]));
  return { group, straps: [straps[0], straps[1]], lamp, dreams };
}

export interface TreadmillToy {
  group: THREE.Group;
  belt: THREE.Texture;
  bungees: THREE.Object3D[];
}

export function buildTreadmill(disposal: DisposalRegistry, paints: ToyPaints): TreadmillToy {
  const s = new Sculpture()
    .box([1.38, 0.2, 0.85], WHITE, { bevel: 0.06 })
    .box([1.2, 0.07, 0.03], BLUE, { at: [0, 0, 0.43], tiny: true })
    .box([0.22, 0.42, 0.74], BLUE, { at: [0.57, 0.95, 0], turn: [0, 0, 0.3], bevel: 0.06 })
    .box([0.02, 0.3, 0.58], '#17424C', { at: [0.455, 0.985, 0], turn: [0, 0, 0.3], tiny: true })
    .add(heartShape(0.085, 10), '#FF7A6B', { surface: 'lit', at: [0.6, 0.98, 0.385], size: [1, 1, 0.4] });
  for (const side of [-1, 1]) {
    s.drum(0.045, 0.045, 0.86, GREY, { at: [0.55, 0.45, side * 0.36], segments: 9, shade: 0 });
    s.pill(0.045, 0.46, ORANGE, { at: [0.3, 0.84, side * 0.36], turn: ALONG, segments: 8, tiny: true });
    for (const x of [-0.55, 0.55]) s.box([0.16, 0.24, 0.12], SLATE, { at: [x, -0.2, side * 0.32], tiny: true });
  }
  const group = s.build(disposal, paints);
  const belt = painted(disposal, 128, 32, paintBelt);
  belt.wrapS = THREE.RepeatWrapping;
  belt.repeat.set(2, 1);
  const track = new THREE.Mesh(disposal.trackGeo(whitened(new THREE.PlaneGeometry(1.2, 0.62))), paints.pictured(belt));
  track.rotation.x = -HALF_TURN;
  track.position.y = 0.122;
  track.receiveShadow = true;
  const bungees = [-1, 1].map((side) => {
    const cord = new Sculpture().drum(0.028, 0.028, 0.8, ORANGE, { segments: 7, shade: 0 });
    for (const y of [-0.28, -0.1, 0.08, 0.26]) cord.drum(0.036, 0.036, 0.05, YELLOW, { at: [0, y, 0], segments: 7, tiny: true });
    const mesh = cord.build(disposal, paints, { cast: false });
    mesh.position.set(-0.08, 0.45, side * 0.34);
    return mesh;
  });
  group.add(skipTaps(track), ...bungees, tapTarget(disposal, [new THREE.BoxGeometry(1.5, 1.45, 1.05), { at: [0, 0.55, 0] }]));
  return { group, belt, bungees };
}

export function buildWaterPouch(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): THREE.Group {
  const pouch = new Sculpture()
    .box([0.46, 0.58, 0.2], 0xffffff, { bevel: 0.055, shade: 0.12, picture: STATION_PICTURES.water })
    .drum(0.05, 0.06, 0.08, BLUE, { at: [0.08, 0.31, 0.02], segments: 9, tiny: true })
    .drum(0.024, 0.024, 0.2, YELLOW, { at: [0.08, 0.42, 0.02], segments: 7, shade: 0, tiny: true })
    .drum(0.024, 0.024, 0.13, YELLOW, { at: [0.125, 0.53, 0.02], turn: [0, 0, -0.95], segments: 7, shade: 0, tiny: true })
    .build(disposal, paints, { cast: false, dull: sheet });
  pouch.add(tapTarget(disposal, [new THREE.SphereGeometry(0.48, 12, 10)]));
  return pouch;
}

/** Flat pictures of water balls, so eight of them cost next to nothing. One unit wide on each side. */
export function buildWaterBalls(disposal: DisposalRegistry, count: number): THREE.Group[] {
  const map = painted(disposal, 256, 256, paintWaterBall);
  const skin = disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, map, transparent: true, depthWrite: false }));
  const shape = disposal.trackGeo(whitened(new THREE.PlaneGeometry(2.13, 2.13)));
  return Array.from({ length: count }, () => {
    const ball = new THREE.Group();
    ball.visible = false;
    const picture = skipTaps(new THREE.Mesh(shape, skin));
    picture.position.z = 0.6;
    ball.add(picture, tapTarget(disposal, [new THREE.SphereGeometry(1, 24, 18)], [new THREE.SphereGeometry(0.24, 10, 8), { at: [-0.34, 0.38, 0.62] }]));
    return ball;
  });
}

/* --------------------------------------------------------- manned module */

export function buildSnackPouch(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): THREE.Group {
  const pouch = new Sculpture()
    .box([0.48, 0.6, 0.2], 0xffffff, { bevel: 0.055, shade: 0.12, picture: STATION_PICTURES.snack })
    .build(disposal, paints, { cast: false, dull: sheet });
  pouch.add(tapTarget(disposal, [new THREE.SphereGeometry(0.5, 10, 8)]));
  return pouch;
}

/** One finger-sized shape per snack; the bites swap between them. */
export function buildSnackShapes(disposal: DisposalRegistry, paints: ToyPaints): Record<FloatingFoodBite['kind'], THREE.BufferGeometry> {
  const wedge = (h: number): THREE.BufferGeometry => new THREE.CylinderGeometry(0.2, 0.2, h, 3);
  const berry = new Sculpture().add(turned([[0, -0.17, 0, -1], [0.08, -0.14], [0.15, 0.01], [0.13, 0.1], [0, 0.13, 0, 1]], 12), '#E2456F', { shade: 0.2 });
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const y = -0.09 + (i % 5) * 0.04;
    const r = 0.105 + (y + 0.09) * 0.32;
    berry.ball(0.014, '#FFE3A0', { at: [Math.cos(a) * r, y, Math.sin(a) * r], segments: 5, tiny: true });
  }
  for (let i = 0; i < 5; i++) berry.ball(0.05, '#5DAA48', { at: [Math.cos((i / 5) * TAU) * 0.06, 0.13, Math.sin((i / 5) * TAU) * 0.06], size: [1, 0.4, 1], segments: 6, tiny: true });
  const sandwich = new Sculpture();
  for (const [y, h, paint] of [[-0.085, 0.07, '#E3AE67'], [-0.035, 0.03, '#6CB955'], [-0.005, 0.03, '#E8705C'], [0.025, 0.03, '#FFD257'], [0.075, 0.07, '#EDBE7C']] as const)
    sandwich.add(wedge(h), paint, { at: [0, y, 0], size: paint === '#6CB955' ? [1.12, 1, 1.12] : [1, 1, 1], shade: 0 });
  const apple = new Sculpture().box([0.24, 0.19, 0.2], '#FFF1CE', { bevel: 0.03 }).box([0.25, 0.06, 0.21], '#DF4636', { at: [0, 0.095, 0], bevel: 0.025, shade: 0 });
  const cheese = new Sculpture().add(new THREE.CylinderGeometry(0.27, 0.27, 0.17, 6, 1, false, -0.5, 1), '#FFD257', { at: [0, 0, -0.14], shade: 0.1 });
  for (const [x, y, z, r] of [[-0.05, 0.02, 0.105, 0.032], [0.06, -0.03, 0.1, 0.024], [0.02, 0.085, 0.03, 0.026]]) cheese.ball(r, '#E2A528', { at: [x, y, z], segments: 7, tiny: true });
  const drop = new Sculpture()
    .add(turned([[0, -0.15, 0, -1], [0.1, -0.12], [0.145, -0.02], [0.1, 0.08], [0.03, 0.17], [0, 0.2, 0, 1]], 12), '#F79A3C', { shade: 0.2 })
    .ball(0.03, '#FFF1D6', { at: [-0.055, 0.02, 0.115], size: [0.8, 1.2, 0.5], segments: 7, tiny: true });
  const geometry = (s: Sculpture): THREE.BufferGeometry => (s.build(disposal, paints).children[0] as THREE.Mesh).geometry;
  return { berry: geometry(berry), sandwich: geometry(sandwich), 'apple-cube': geometry(apple), cheese: geometry(cheese), 'juice-drop': geometry(drop) };
}

export interface RadarToy {
  group: THREE.Group;
  sweep: THREE.Object3D;
  dish: THREE.Object3D;
  buttons: THREE.Object3D[];
  waves: Array<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>;
}

const SCREEN_LEAN = -0.22;

export function buildRadar(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): RadarToy {
  const leaning = (x: number, out: number): PartOptions => ({
    at: [x, 0.42 + Math.sin(-SCREEN_LEAN) * out, -0.15 + Math.cos(SCREEN_LEAN) * out],
    turn: [SCREEN_LEAN, 0, 0],
  });
  const s = new Sculpture()
    .box([1.32, 0.85, 0.72], WHITE, { at: [0, -0.22, 0], bevel: 0.06 })
    .add(new THREE.PlaneGeometry(1.16, 0.6), 0xffffff, { at: [0, -0.26, 0.363], shade: 0, picture: STATION_PICTURES.lockers })
    .box([1.24, 0.05, 0.5], '#8C7FD0', { at: [0, 0.2, 0.08], bevel: 0.02, tiny: true })
    .box([1.12, 0.6, 0.12], '#465063', { ...leaning(0, 0), bevel: 0.05 })
    .add(new THREE.PlaneGeometry(1, 0.5), 0xffffff, { ...leaning(0, 0.063), shade: 0, picture: STATION_PICTURES.radar })
    .drum(0.03, 0.05, 0.16, GREY, { at: [0.32, 0.7, -0.18], segments: 8, tiny: true });
  const group = s.build(disposal, paints, { dull: sheet });
  const sweep = new Sculpture().add(new THREE.CircleGeometry(0.205, 6, -0.22, 0.44), '#A9F5DC', { surface: 'lit' }).build(disposal, paints);
  // The dish is drawn left of the middle of the screen, see `paintRadar`.
  sweep.position.set(-0.193, 0.42 + 0.068 * Math.sin(-SCREEN_LEAN), -0.15 + 0.068 * Math.cos(SCREEN_LEAN));
  sweep.rotation.x = SCREEN_LEAN;
  const dish = new Sculpture()
    .add(turned([[0, -0.07, 0, -1], [0.12, -0.045], [0.21, 0.04], [0.225, 0.075], [0.2, 0.06], [0.1, -0.015], [0, -0.035, 0, 1]], 16), WHITE, { turn: [Math.PI * 0.32, 0, 0], shade: 0.1 })
    .drum(0.012, 0.012, 0.16, GREY, { at: [0, 0.055, 0.075], turn: [Math.PI * 0.32, 0, 0], segments: 5, tiny: true })
    .ball(0.032, ORANGE, { at: [0, 0.1, 0.145], segments: 7, tiny: true })
    .build(disposal, paints, { cast: false });
  dish.position.set(0.32, 0.82, -0.18);
  const buttons = ['#E8554A', YELLOW, '#5DB866', '#4FA9DC'].map((paint, i) => {
    const button = new Sculpture().drum(0.06, 0.07, 0.07, paint, { segments: 12, shade: 0 }).build(disposal, paints, { cast: false });
    button.position.set(-0.36 + i * 0.24, 0.22, 0.16);
    return button;
  });
  const wave = disposal.trackGeo(whitened(new THREE.TorusGeometry(0.26, 0.025, 5, 22)));
  const waves = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(wave, disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, color: '#7CEBC6', transparent: true, opacity: 0 })));
    mesh.visible = false;
    return skipTaps(mesh);
  });
  group.add(
    sweep, dish, ...buttons, ...waves,
    tapTarget(disposal, [new THREE.BoxGeometry(1.45, 1.5, 1), { at: [0, 0.25, 0] }], [new THREE.BoxGeometry(1.32, 0.85, 0.72), { at: [0, -0.22, 0] }])
  );
  return { group, sweep, dish, buttons, waves };
}

/** The glass itself is only a finger target; the frame belongs to the room. */
export function buildCupolaTap(disposal: DisposalRegistry): THREE.Group {
  const group = new THREE.Group();
  group.position.set(CUPOLA.x, CUPOLA.y, CUPOLA.z);
  group.add(tapTarget(disposal, [new THREE.CircleGeometry(1.15, 28)]));
  return group;
}

export interface EarthView {
  group: THREE.Group;
  globe: THREE.Mesh;
  clouds: THREE.Mesh;
  auroras: THREE.MeshBasicMaterial[];
}

const EARTH_R = 2.95;

export function buildEarthView(disposal: DisposalRegistry, paints: ToyPaints): EarthView {
  const maps = createEarthMaps(disposal, 1024);
  const group = new THREE.Group();
  group.position.set(0, -1.25, -5.85);
  const ball = (r: number, segments: number): THREE.BufferGeometry => disposal.trackGeo(whitened(new THREE.SphereGeometry(r, segments, Math.round(segments * 0.66))));
  const globe = new THREE.Mesh(ball(EARTH_R, 40), paints.pictured(maps.season('summer')));
  const clouds = new THREE.Mesh(ball(EARTH_R + 0.045, 40), paints.clear(maps.clouds(), 0.9));
  const veil = (map: THREE.Texture, color: string, opacity: number, side: THREE.Side): THREE.MeshBasicMaterial =>
    disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, map, color, transparent: true, opacity, depthWrite: false, side }));
  const reach = EARTH_R * 1.16;
  const air = new THREE.Mesh(
    disposal.trackGeo(whitened(new THREE.PlaneGeometry(reach * 2, reach * 2))),
    veil(painted(disposal, 256, 256, (ctx, w) => paintAir(ctx, w, 1 / 1.16)), '#FFFFFF', 1, THREE.FrontSide)
  );
  group.add(globe, clouds, air);

  const glow = painted(disposal, 128, 64, paintAurora);
  const auroras = ['#6BF0B4', '#62D8F2', '#C39BFF'].map((paint, i) => {
    const skin = veil(glow, paint, 0.25, THREE.DoubleSide);
    group.add(new THREE.Mesh(disposal.trackGeo(curtain(1.32 + i * 0.3, 0.62 - i * 0.06, i)), skin));
    return skin;
  });
  globe.rotation.x = clouds.rotation.x = 0.42;
  return { group: skipTaps(group), globe, clouds, auroras };
}

/** Wavy ribbon that stands on the northern edge of the globe. */
function curtain(radius: number, height: number, seed: number): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps - 0.5) * 2.5 + (seed - 1) * 0.35;
    const r = radius + Math.sin(i * 0.8 + seed * 2) * 0.09;
    const foot = Math.sqrt(EARTH_R ** 2 - r * r);
    const lean = r / EARTH_R;
    for (const up of [0, height]) position.push(Math.sin(a) * (r + up * lean), foot + up * (foot / EARTH_R), Math.cos(a) * (r + up * lean));
    uv.push(i / steps, 0, i / steps, 1);
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
  }
  return whitened(shaped(position, new Array<number>(position.length).fill(0), uv, index));
}

/* ---------------------------------------------------------- cargo module */

const BADGE = '#FFDF7A';

/** Each colour also has its own shape, on the crate and again on its parking spot. */
const badgeShape = (id: CargoCrateColor, r: number): THREE.BufferGeometry =>
  id === 'blue' ? new THREE.SphereGeometry(r, 14, 10) : id === 'orange' ? new THREE.OctahedronGeometry(r * 1.2, 0) : new THREE.BoxGeometry(r * 1.6, r * 1.6, r * 1.6);

export interface SlotToy {
  group: THREE.Group;
  ring: THREE.MeshBasicMaterial;
}

export function buildCargoSlot(disposal: DisposalRegistry, paints: ToyPaints, id: CargoCrateColor): SlotToy {
  const group = new Sculpture()
    .drum(0.36, 0.44, 0.3, GREY, { at: [0, -0.2, 0], segments: 18 })
    .drum(0.47, 0.52, 0.12, WHITE, { segments: 24 })
    .drum(0.35, 0.35, 0.02, CRATE_PAINT[id], { at: [0, 0.062, 0], segments: 24, shade: 0, tiny: true })
    .add(badgeShape(id, 0.14), BADGE, { at: [0, 0.074, 0], size: [1, 0.12, 1], turn: [0, id === 'orange' ? 0 : 0.2, 0], shade: 0, tiny: true })
    .build(disposal, paints, { cast: false, receive: true });
  const ring = disposal.trackMat(paints.lit.clone());
  const hoop = new Sculpture().hoop(0.42, 0.045, CRATE_PAINT[id], { surface: 'lit', at: [0, 0.07, 0], turn: OUTWARD, segments: 26 }).build(disposal, paints);
  (hoop.children[0] as THREE.Mesh).material = ring;
  group.add(hoop);
  return { group, ring };
}

export function buildCrate(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material, id: CargoCrateColor): THREE.Group {
  const s = new Sculpture().box([0.54, 0.54, 0.54], CRATE_PAINT[id], { bevel: 0.04, shade: 0.16, picture: STATION_PICTURES.crate });
  for (const x of [-0.225, 0.225]) for (const y of [-0.225, 0.225]) for (const z of [-0.225, 0.225]) s.box([0.13, 0.13, 0.13], SLATE, { at: [x, y, z], tiny: true });
  s.add(badgeShape(id, 0.115), BADGE, { at: [0, 0, 0.29], size: [1, 1, id === 'mint' ? 0.8 : 0.7], shade: 0.1, tiny: true });
  const crate = s.build(disposal, paints, { dull: sheet });
  crate.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(0.54, 0.54, 0.54)],
      [new THREE.BoxGeometry(0.57, 0.12, 0.57)],
      [id === 'blue' ? new THREE.SphereGeometry(0.11, 12, 10) : id === 'orange' ? new THREE.OctahedronGeometry(0.13, 0) : new THREE.BoxGeometry(0.18, 0.18, 0.18), { at: [0, 0, 0.3] }],
      [new THREE.SphereGeometry(0.48, 10, 8)]
    )
  );
  return crate;
}

export interface AirlockToy {
  group: THREE.Group;
  /** Two shutters that roll up when their height shrinks. */
  shutters: THREE.Group[];
  button: THREE.MeshBasicMaterial;
}

export function buildAirlock(disposal: DisposalRegistry, paints: ToyPaints): AirlockToy {
  const group = new THREE.Group();
  group.position.set(AIRLOCK.x, AIRLOCK.y, AIRLOCK.z);
  const r = 0.75;
  const shutters = [1, -1].map((side) => {
    const s = new Sculpture().add(new THREE.CircleGeometry(r, 20, 0, Math.PI), BLUE, { at: [0, -r, 0], shade: 0.1 });
    for (let i = 1; i < 4; i++) s.box([Math.sqrt(r * r - (i * 0.17) ** 2) * 2 - 0.12, 0.035, 0.02], '#74BCDD', { at: [0, i * 0.17 - r, 0.01], tiny: true });
    addHazard(s, r * 2 - 0.1, 0.09, { at: [0, 0.05 - r, 0.02], stripes: 11, tiny: true });
    const shutter = s.build(disposal, paints, { cast: false });
    shutter.position.set(0, side * r, side > 0 ? -0.03 : -0.05);
    shutter.rotation.z = side > 0 ? 0 : Math.PI;
    group.add(shutter);
    return shutter;
  });
  const button = disposal.trackMat(paints.lit.clone());
  const knob = new Sculpture()
    .drum(0.17, 0.2, 0.14, '#57C46B', { surface: 'lit', turn: OUTWARD, segments: 20 })
    .add(new THREE.CircleGeometry(0.1, 3, HALF_TURN), '#F4FFF2', { surface: 'lit', at: [0, -0.012, 0.074] })
    .build(disposal, paints);
  (knob.children[0] as THREE.Mesh).material = button;
  knob.position.set(-0.98, -0.45, 0.45);
  group.add(
    knob,
    tapTarget(
      disposal,
      [new THREE.TorusGeometry(0.82, 0.1, 12, 26)],
      [new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16), { at: [-0.98, -0.45, 0.45], turn: OUTWARD }],
      [new THREE.SphereGeometry(1.05, 12, 10), { at: [-0.15, -0.1, 0.3] }]
    )
  );
  return { group, shutters, button };
}

export interface SatelliteToy {
  group: THREE.Group;
  wings: readonly [THREE.Group, THREE.Group];
  beacon: THREE.MeshBasicMaterial;
}

export function buildSatellite(disposal: DisposalRegistry, paints: ToyPaints, sheet: THREE.Material): SatelliteToy {
  const s = new Sculpture()
    .drum(0.22, 0.22, 0.34, '#EDB83E', { turn: ALONG, segments: 8, shade: 0.18 })
    .drum(0.17, 0.17, 0.38, '#C98F2A', { turn: ALONG, segments: 8, tiny: true })
    .add(turned([[0.02, 0], [0.12, 0.03], [0.17, 0.11], [0.15, 0.1], [0.08, 0.05], [0, 0.04, 0, 1]], 14), WHITE, { at: [0, 0.2, 0], shade: 0.1, tiny: true })
    .drum(0.012, 0.012, 0.12, GREY, { at: [0, 0.27, 0], segments: 5, tiny: true });
  for (const x of [-0.06, 0.06]) s.ball(0.026, '#33201A', { at: [x, 0.02, 0.205], size: [0.9, 1.2, 0.5], segments: 7, tiny: true });
  s.hoop(0.045, 0.01, '#33201A', { at: [0, -0.02, 0.208], turn: [0, 0, Math.PI * 1.12], arc: Math.PI * 0.76, segments: 7, tiny: true });
  const group = s.build(disposal, paints, { cast: false });
  const beacon = disposal.trackMat(paints.lit.clone());
  const tip = new Sculpture().ball(0.055, '#7FE3FF', { surface: 'lit', at: [0, 0.34, 0], segments: 8 }).build(disposal, paints);
  (tip.children[0] as THREE.Mesh).material = beacon;
  const wings = ([-1, 1] as const).map((side) => {
    const wing = new Sculpture().box([0.58, 0.27, 0.02], PALE, { at: [side * 0.32, 0, 0], tiny: true });
    for (const turn of [0, Math.PI]) wing.add(new THREE.PlaneGeometry(0.54, 0.23), 0xffffff, { at: [side * 0.32, 0, turn ? -0.012 : 0.012], turn: [0, turn, 0], shade: 0, picture: STATION_PICTURES.solar });
    const pivot = wing.build(disposal, paints, { cast: false, dull: sheet });
    pivot.position.x = side * 0.2;
    return pivot;
  });
  group.add(tip, ...wings, tapTarget(disposal, [new THREE.CylinderGeometry(0.22, 0.22, 0.34, 8), { turn: ALONG }]));
  return { group, wings: [wings[0], wings[1]], beacon };
}
