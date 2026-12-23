import * as THREE from 'three';
import { CLINIC_PICTURES, paintClinicSheet, SHEET } from '../art/clinicArt';
import { followTheme, painted, Sculpture, starShape, type PartOptions, type Region, type ToyPaints, type Vec3 } from './craft';
import { addFood } from './organs';
import type { DisposalRegistry } from './shared';

const WALL_R = 4.6;
const WALL_Z = 0.4;
const RAIL_Y = 1.24;
const CEILING_Y = 4.6;
const FLOOR_Y = -0.06;
const WOOD = '#C98F55';
const CREAM = '#FFF7E8';
const TABLE = { x: -1.65, z: -1.05 } as const;
const BAG = { x: 1.62, z: -1 } as const;
const FLAT: PartOptions = { turn: [-Math.PI / 2, 0, 0], shade: 0, tiny: true };

/** Hangs something on the round wall, `a` radians to the side of its middle and `off` in front of it. */
const onWall = (a: number, y: number, off = 0.02): { at: Vec3; turn: Vec3 } => ({
  at: [Math.sin(a) * (WALL_R - off), y, WALL_Z - Math.cos(a) * (WALL_R - off)],
  turn: [0, -a, 0],
});

/** Light is baked into the colours of the wall and the boards: they fill the screen, so they must be cheap to draw. */
const wallLight = (a: number, y: number): THREE.Color => {
  const v = 0.97 - Math.abs(a - 0.1) * 0.13 - Math.max(0, y - 2.4) * 0.05 - (y < 0.3 ? 0.1 : 0);
  return new THREE.Color(v, v * 0.985, v * 0.96);
};

function addWall(s: Sculpture): void {
  const cells = 20;
  const reach = 2.1;
  const strip = (from: number, to: number, y0: number, y1: number, picture: Region): void => {
    const width = 2 * WALL_R * Math.tan((to - from) / 2);
    const [low, high] = [wallLight((from + to) / 2, y0), wallLight((from + to) / 2, y1)];
    s.add(new THREE.PlaneGeometry(width, y1 - y0), (p, out) => out.copy(p.y > 0 ? high : low), { ...onWall((from + to) / 2, (y0 + y1) / 2, 0), shade: 0, picture });
  };
  for (let i = 0; i < cells; i++) {
    const from = -reach + (i / cells) * reach * 2;
    const to = from + (reach * 2) / cells;
    strip(from, to, FLOOR_Y, RAIL_Y, CLINIC_PICTURES.panel);
    for (let k = 0; k < 3; k++) strip(from, to, RAIL_Y + (k * (CEILING_Y - RAIL_Y)) / 3, RAIL_Y + ((k + 1) * (CEILING_Y - RAIL_Y)) / 3, CLINIC_PICTURES.paper);
  }
  const rail: PartOptions = { at: [0, RAIL_Y, WALL_Z], turn: [Math.PI / 2, 0, Math.PI * 1.5 - reach], shade: 0 };
  s.hoop(WALL_R - 0.03, 0.055, CREAM, { ...rail, arc: reach * 2, segments: 40 });
}

/** Boards around the rug. None lie under it, where they would be drawn for nothing. */
function addBoards(s: Sculpture): void {
  const board: PartOptions = { ...FLAT, picture: CLINIC_PICTURES.planks };
  for (let i = -5; i < 5; i++) for (let k = -4; k < 5; k++) {
    const far = Math.hypot(Math.max(Math.abs(i), Math.abs(i + 1)), Math.max(Math.abs(k), Math.abs(k + 1)));
    if (far > 2) s.add(new THREE.PlaneGeometry(1, 1), new THREE.Color().setScalar(1 - Math.max(0, far - 3) * 0.035), { ...board, at: [i + 0.5, FLOOR_Y, k + 0.5] });
  }
  for (const [x, z, w, d] of [[TABLE.x - 0.16, TABLE.z - 0.14, 0.42, 0.34], [BAG.x - 0.1, BAG.z - 0.1, 0.52, 0.32]])
    s.add(new THREE.CircleGeometry(1, 24), '#C9BBB4', { ...board, at: [x, FLOOR_Y + 0.004, z], size: [w, d, 1] });
}

function addPoster(s: Sculpture, a: number, y: number, picture: Region, tilt: number): void {
  const place = onWall(a, y, 0.05);
  s.box([0.98, 1.24, 0.06], WOOD, { at: place.at, turn: [0, -a, tilt], bevel: 0.025, shade: 0.1 });
  const front = onWall(a, y, 0.086);
  s.add(new THREE.PlaneGeometry(0.86, 1.11), 0xffffff, { at: front.at, turn: [0, -a, tilt], shade: 0, picture });
}

function addChart(s: Sculpture): void {
  s.box([0.62, 2.5, 0.05], WOOD, { ...onWall(-1.12, 1.85, 0.06), bevel: 0.02 });
  s.add(new THREE.PlaneGeometry(0.54, 2.38), 0xffffff, { ...onWall(-1.12, 1.85, 0.09), shade: 0, picture: CLINIC_PICTURES.chart });
}

const WINDOW_A = -0.62;
const PANE = { w: 1.6, h: 1.5 } as const;

function addWindowFrame(s: Sculpture): void {
  const { at, turn } = onWall(WINDOW_A, 2.45, 0.07);
  const side = new THREE.Vector3(Math.cos(WINDOW_A), 0, Math.sin(WINDOW_A));
  const bar = (x: number, y: number, w: number, h: number): void =>
    void s.box([w, h, 0.12], CREAM, { at: [at[0] + side.x * x, at[1] + y, at[2] + side.z * x], turn, bevel: 0.025, shade: 0.08 });
  for (const x of [-0.82, 0.82]) bar(x, 0, 0.12, 1.62);
  for (const y of [-0.76, 0.76]) bar(0, y, 1.76, 0.12);
  bar(0, 0, 0.07, 1.5);
  bar(0, 0.1, 1.6, 0.07);
  s.box([1.95, 0.09, 0.32], CREAM, { at: [at[0] + Math.sin(-WINDOW_A) * 0.1, at[1] - 0.86, at[2] + Math.cos(WINDOW_A) * 0.1], turn, bevel: 0.03 });
  for (const x of [-1.02, 1.02]) {
    const fold = (i: number): Vec3 => [at[0] + side.x * (x + (i - 1) * 0.13), at[1] - 0.02, at[2] + side.z * (x + (i - 1) * 0.13) + 0.05];
    for (let i = 0; i < 3; i++) s.pill(0.085, 1.62, i % 2 ? '#F2A18C' : '#EE8F78', { at: fold(i), segments: 7, shade: 0.12 });
  }
  s.drum(0.035, 0.035, 2.6, WOOD, { at: [at[0], at[1] + 0.94, at[2] + 0.06], turn: [0, turn[1], Math.PI / 2], segments: 8, tiny: true });
}

function addShelf(s: Sculpture): void {
  const a = 0.62;
  const spot = (x: number, y: number): Vec3 => {
    const { at } = onWall(a, y, 0.24);
    return [at[0] + Math.cos(a) * x, at[1], at[2] + Math.sin(a) * x];
  };
  s.box([1.9, 0.08, 0.42], WOOD, { at: spot(0, 1.92), turn: [0, -a, 0], bevel: 0.025 });
  for (const [x, paint, cap] of [[-0.66, '#F6C9C0', '#E4573D'], [-0.3, '#BFE3EE', '#3BA7D4'], [0.06, '#FBE3A6', '#F2B544']] as const) {
    s.drum(0.13, 0.13, 0.32, paint, { at: spot(x, 2.12), segments: 14 });
    s.drum(0.145, 0.145, 0.07, cap, { at: spot(x, 2.31), segments: 14, tiny: true });
  }
  // Toy bear with a plaster on its ear.
  s.ball(0.17, '#C4854C', { at: spot(0.55, 2.11), size: [1, 1.05, 0.85], segments: 12 });
  s.ball(0.145, '#D09258', { at: spot(0.55, 2.37), segments: 12 });
  for (const side of [-1, 1]) s.ball(0.055, '#C4854C', { at: spot(0.55 + side * 0.115, 2.48), segments: 8, tiny: true });
  const face = (x: number, y: number, r: number, paint: string): void => {
    const p = spot(0.55 + x, 2.37 + y);
    s.ball(r, paint, { at: [p[0] - Math.sin(a) * 0.135, p[1], p[2] + Math.cos(a) * 0.135], segments: 7, tiny: true });
  };
  face(0, -0.045, 0.052, '#EBC08F');
  face(-0.05, 0.02, 0.018, '#33201A');
  face(0.05, 0.02, 0.018, '#33201A');
}

function addBag(s: Sculpture, [x, y, z]: Vec3): void {
  s.box([0.74, 0.46, 0.36], '#E4573D', { at: [x, y + 0.25, z], turn: [0, -0.35, 0], bevel: 0.09, shade: 0.24 });
  s.hoop(0.16, 0.03, '#8C2A1A', { at: [x, y + 0.48, z], turn: [0, -0.35, 0], arc: Math.PI, segments: 12, tiny: true });
  const front: Vec3 = [x - Math.sin(0.35) * 0.19, y + 0.25, z + Math.cos(0.35) * 0.19];
  s.drum(0.13, 0.13, 0.02, CREAM, { at: front, turn: [Math.PI / 2, 0, 0.35], segments: 18, shade: 0, tiny: true });
  for (const [w, h] of [[0.15, 0.05], [0.05, 0.15]]) s.box([w, h, 0.05], '#E4573D', { at: front, turn: [0, -0.35, 0], tiny: true });
}

function addTable(s: Sculpture, [x, y, z]: Vec3): void {
  s.drum(0.4, 0.37, 0.08, '#FBF4E4', { at: [x, y + 0.86, z], segments: 22 });
  s.hoop(0.385, 0.022, WOOD, { at: [x, y + 0.84, z], turn: [Math.PI / 2, 0, 0], segments: 24, tiny: true });
  s.drum(0.06, 0.08, 0.78, WOOD, { at: [x, y + 0.44, z], segments: 10 });
  s.drum(0.2, 0.26, 0.08, WOOD, { at: [x, y + 0.04, z], segments: 16 });
  // Glass of milk and a listening tube.
  s.drum(0.085, 0.07, 0.24, '#FBFDFF', { at: [x - 0.13, y + 1.02, z + 0.02], segments: 12, shade: 0.12 });
  s.drum(0.088, 0.086, 0.03, '#8FD0EC', { at: [x - 0.13, y + 1.12, z + 0.02], segments: 12, shade: 0, tiny: true });
  s.hoop(0.12, 0.016, '#3C6E8F', { at: [x + 0.08, y + 0.92, z + 0.2], turn: [Math.PI / 2, 0, 0.5], arc: Math.PI * 1.5, segments: 14, tiny: true });
  s.drum(0.045, 0.05, 0.03, '#C9D3DA', { at: [x - 0.03, y + 0.92, z + 0.28], segments: 12, tiny: true });
}

/** The checkup room behind the explorer. Everything here stands still. */
export function buildClinic(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const map = painted(disposal, SHEET, SHEET, (ctx) => paintClinicSheet(ctx));
  const wall = new Sculpture();
  addWall(wall);
  addBoards(wall);
  addPoster(wall, -0.2, 2.3, CLINIC_PICTURES.tooth, 0.03);
  addPoster(wall, 0.2, 2.34, CLINIC_PICTURES.plate, -0.025);
  addPoster(wall, 1.05, 2.4, CLINIC_PICTURES.heart, 0.02);
  addChart(wall);
  addWindowFrame(wall);
  const plaster = disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, map }));
  followTheme(disposal, (night) => plaster.color.set(night ? '#8583B4' : '#FFFFFF'));
  const shell = wall.build(disposal, paints, { cast: false, dull: plaster });

  const s = new Sculpture();
  for (const [inner, outer, paint] of [[1.95, 2.05, '#E98C7A'], [1.62, 1.95, '#FFF1DC'], [1.46, 1.62, '#8FCBC3'], [1.1, 1.46, '#FFF1DC']] as const)
    s.add(new THREE.RingGeometry(inner, outer, 44), paint, { ...FLAT, at: [0, FLOOR_Y + 0.012, 0] });
  s.add(new THREE.CylinderGeometry(1.04, 1.14, 0.12, 40, 1, true), WOOD, { at: [0, -0.06, 0], shade: 0.1 });
  s.add(new THREE.CircleGeometry(1.03, 40), '#FFF9EE', { ...FLAT, at: [0, 0, 0] });
  s.hoop(1.03, 0.03, '#E9705C', { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0], segments: 44, shade: 0 });
  for (const side of [-1, 1]) {
    s.add(new THREE.CircleGeometry(0.09, 14), '#F6D9B8', { ...FLAT, at: [side * 0.42, 0.003, 0.5], size: [0.9, 1.35, 1] });
    s.add(new THREE.CircleGeometry(0.055, 12), '#F6D9B8', { ...FLAT, at: [side * 0.42, 0.003, 0.67] });
  }

  addShelf(s);
  addTable(s, [TABLE.x, FLOOR_Y, TABLE.z]);
  addBag(s, [BAG.x, FLOOR_Y, BAG.z]);
  const room = s.build(disposal, paints, { cast: false, receive: true, dull: paints.pictured(map) });

  const apple = new Sculpture();
  addFood(apple, 'apple');
  const snack = apple.build(disposal, paints, { cast: false });
  snack.scale.setScalar(1.9);
  snack.position.set(-1.5, 0.94, -1.07);
  // Drawn last, so the explorer hides what is behind instead of being painted over it.
  shell.children[0].renderOrder = 2;
  room.children[0].renderOrder = 1;
  room.add(shell, snack, buildOutdoors(disposal, paints));
  return room;
}

/** A round hill cut off where the window ends. */
function hillShape(x: number, top: number, r: number): THREE.ShapeGeometry {
  const [side, floor] = [PANE.w / 2, -PANE.h / 2];
  const points = Array.from({ length: 21 }, (_, i) => {
    const px = -side + (i / 20) * PANE.w;
    const rise = Math.sqrt(Math.max(0, r * r - (px - x) ** 2));
    return new THREE.Vector2(px, Math.max(floor, top - r + rise));
  });
  return new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-side, floor - 0.001), ...points, new THREE.Vector2(side, floor - 0.001)]));
}

/** Sky, hill and weather behind the window panes. */
function buildOutdoors(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const group = new THREE.Group();
  const { at, turn } = onWall(WINDOW_A, 2.45, 0.03);
  group.position.set(...at);
  group.rotation.y = turn[1];
  const lit = { surface: 'lit' } as const;
  const pane = (paint: string): Sculpture => new Sculpture().add(new THREE.PlaneGeometry(PANE.w, PANE.h), paint, lit);
  const hill = (s: Sculpture, near: string, far: string): Sculpture =>
    s.add(hillShape(0.35, -0.13, 1), far, { ...lit, at: [0, 0, 0.004] }).add(hillShape(-0.3, -0.26, 1.15), near, { ...lit, at: [0, 0, 0.008] });
  const day = hill(pane('#BDE6F5'), '#7FBF5C', '#A6D67F');
  for (const [x, y, r] of [[0.3, 0.42, 0.13], [0.46, 0.4, 0.1], [0.16, 0.39, 0.09]]) day.add(new THREE.CircleGeometry(r, 14), '#FFFFFF', { ...lit, at: [x, y, 0.004] });
  day.add(new THREE.CircleGeometry(0.17, 20), '#FFD65C', { ...lit, at: [-0.46, 0.45, 0.004] });
  const night = hill(pane('#27336A'), '#2C5A55', '#38705F');
  night.add(new THREE.CircleGeometry(0.17, 20), '#FFF2C4', { ...lit, at: [-0.46, 0.42, 0.004] });
  night.add(new THREE.CircleGeometry(0.145, 20), '#27336A', { ...lit, at: [-0.4, 0.46, 0.006] });
  for (const [x, y, r] of [[0.12, 0.5, 0.04], [0.42, 0.34, 0.055], [0.6, 0.56, 0.035], [0.24, 0.16, 0.03]]) night.add(starShape(r, 0.004), '#FFF6D0', { ...lit, at: [x, y, 0.008] });
  const views = [day, night].map((s) => s.build(disposal, paints));
  group.add(...views);
  followTheme(disposal, (dark) => {
    views[0].visible = !dark;
    views[1].visible = dark;
  });
  return group;
}
