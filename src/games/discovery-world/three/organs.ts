import * as THREE from 'three';
import { OUTFITS, type OutfitLook } from '../art/explorerArt';
import { paintTummyBoard, paintTummyGlass, WINDOW, type Recess } from '../art/tummyArt';
import type { HumanBodyFoodId, HumanBodyOrganId } from '../scenes/humanBodyLogic';
import { painted, Sculpture, starShape, turned, whitened, WHOLE, type ToyPaints, type Vec3 } from './craft';
import { addApple, addBroccoli, addFace } from './props';
import type { DisposalRegistry } from './shared';

const TAU = Math.PI * 2;
/** Lays a lathe shape along +Z instead of up. */
const OUTWARD: Vec3 = [Math.PI / 2, 0, 0];

export const ORGAN_PAINT: Record<HumanBodyOrganId, string> = {
  mouth: '#EF7F86',
  esophagus: '#F59AC0',
  stomach: '#EE6FA6',
  'small-intestine': '#FBAA5E',
  'large-intestine': '#4CC79A',
};

const path = (...points: Vec3[]): THREE.CatmullRomCurve3 => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));

/** The way food travels, in the space of the explorer's body. The organs are modelled around it. */
export const ROUTES = {
  esophagus: path([0, 0.36, 0.065], [0, 0.27, 0.078], [0.015, 0.18, 0.085], [0.025, 0.11, 0.085]),
  stomach: path([0.025, 0.11, 0.085], [0.095, 0.08, 0.105], [0.115, 0.005, 0.105], [0.055, -0.045, 0.095], [-0.015, -0.035, 0.09]),
  'small-intestine': path(
    [-0.015, -0.035, 0.09], [-0.075, -0.075, 0.092], [0.075, -0.098, 0.094], [-0.075, -0.128, 0.092],
    [0.075, -0.158, 0.094], [-0.065, -0.188, 0.09], [0.055, -0.205, 0.084], [-0.115, -0.205, 0.078]
  ),
  'large-intestine': path(
    [-0.145, -0.205, 0.074], [-0.165, -0.12, 0.074], [-0.16, -0.03, 0.074], [-0.09, -0.005, 0.076], [0, -0.002, 0.078], [0.11, -0.01, 0.076],
    [0.162, -0.045, 0.074], [0.162, -0.15, 0.072], [0.135, -0.23, 0.07], [0.035, -0.27, 0.068], [0, -0.305, 0.068]
  ),
} as const;

/** The stomach grows and shrinks around this point. */
export const STOMACH_AT: Vec3 = [0.055, 0.03, 0.095];
const BEADS = 13;
const BEAD_R = 0.044;

const STOMACH_GIRTH: ReadonlyArray<readonly [at: number, r: number]> = [[0, 0.03], [0.12, 0.036], [0.3, 0.068], [0.5, 0.078], [0.7, 0.062], [0.88, 0.036], [1, 0.026]];
function girth(id: keyof typeof ROUTES, t: number): number {
  if (id === 'esophagus') return 0.033 + Math.sin(t * 40) * 0.0035;
  if (id === 'small-intestine') return 0.0225;
  if (id === 'large-intestine') return BEAD_R - 0.004;
  const next = Math.max(1, STOMACH_GIRTH.findIndex(([at]) => at >= t));
  const [a, b] = [STOMACH_GIRTH[next - 1], STOMACH_GIRTH[next]];
  return THREE.MathUtils.lerp(a[1], b[1], THREE.MathUtils.smoothstep(t, a[0], b[0]));
}

const spot = new THREE.Vector3();
const heading = new THREE.Vector3();

/** Closed tube of changing width. The routes lie almost flat, so the sideways direction never flips. */
function organTube(id: keyof typeof ROUTES, steps: number, sides: number, caps = 0.03): THREE.BufferGeometry {
  const curve = ROUTES[id];
  const stops = [0, 0.15, 0.5].map((f) => f * caps);
  const ts = [...stops, ...Array.from({ length: steps - 1 }, (_, i) => caps + ((1 - caps * 2) * i) / (steps - 2)), ...stops.map((f) => 1 - f).reverse()];
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  ts.forEach((t, i) => {
    curve.getPointAt(t, spot);
    curve.getTangentAt(t, heading);
    const flat = Math.hypot(heading.x, heading.y) || 1;
    const [nx, ny] = [heading.y / flat, -heading.x / flat];
    const near = Math.min(1, Math.min(t, 1 - t) / caps);
    const r = girth(id, t) * Math.sqrt(1 - (1 - near) ** 2);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * TAU;
      position.push(spot.x + nx * Math.cos(a) * r, spot.y + ny * Math.cos(a) * r, spot.z + Math.sin(a) * r);
      uv.push(0, 0);
      if (i < ts.length - 1 && k < sides) {
        const at = i * (sides + 1) + k;
        index.push(at, at + sides + 1, at + 1, at + 1, at + sides + 1, at + sides + 2);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Circles along a route, close enough together to read as one shape. */
function footprint(id: keyof typeof ROUTES, count: number): Array<[number, number, number]> {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    ROUTES[id].getPointAt(t, spot);
    return [spot.x, spot.y, girth(id, t)];
  });
}

export interface OrganToy {
  group: THREE.Group;
  jaw?: THREE.Object3D;
  /** Travels down the gullet with the food. */
  ring?: THREE.Object3D;
  beads?: THREE.Object3D[];
}

export interface OrganKit {
  /** The organ itself. Copies share their geometry. */
  make: (id: HumanBodyOrganId) => OrganToy;
  /** Flat glowing shape that marks an empty place; its colour is set by the owner. */
  glow: (id: HumanBodyOrganId) => { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial };
}

const gloss = { surface: 'gloss' } as const;

/** Lifts the smile to where the painted one would have been. */
const SMILE_Y = 0.034;

function mouthParts(): { upper: Sculpture; jaw: Sculpture } {
  const lip = ORGAN_PAINT.mouth;
  const upper = new Sculpture()
    .ball(0.078, '#842A3A', { ...gloss, at: [0, -0.024, -0.016], size: [1, 0.68, 0.22], segments: 16, shade: 0 })
    .hoop(0.08, 0.0115, lip, { ...gloss, at: [0, 0.002, 0], arc: Math.PI, size: [1, 0.3, 1], segments: 16, shade: 0 })
    .box([0.112, 0.024, 0.014], '#FFFFFF', { ...gloss, at: [0, 0.004, 0.001], bevel: 0.006, shade: 0 });
  for (const x of [-0.034, -0.0115, 0.0115, 0.034]) upper.box([0.0025, 0.02, 0.002], '#D5DDE4', { ...gloss, at: [x, 0.004, 0.0085], tiny: true });
  const jaw = new Sculpture()
    .hoop(0.08, 0.0125, lip, { ...gloss, at: [0, 0.005, 0.01], turn: [0, 0, Math.PI], arc: Math.PI, size: [1, 0.82, 1], segments: 18, shade: 0 })
    .ball(0.036, '#F79FAE', { ...gloss, at: [0, -0.038, 0.004], size: [1.2, 0.56, 0.5], segments: 10, shade: 0 });
  return { upper, jaw };
}

export function createOrganKit(disposal: DisposalRegistry, paints: ToyPaints): OrganKit {
  const folded = new Map<string, THREE.Mesh>();
  /** Folds a sculpture on first use; every later copy is a second mesh around the same geometry. */
  const copy = (name: string, sculpt: () => Sculpture): THREE.Mesh => {
    let first = folded.get(name);
    if (!first) {
      first = sculpt().build(disposal, paints, { cast: false }).children[0] as THREE.Mesh;
      folded.set(name, first);
    }
    return first.clone();
  };
  const wrap = (...parts: THREE.Object3D[]): THREE.Group => new THREE.Group().add(...parts);

  const make = (id: HumanBodyOrganId): OrganToy => {
    const paint = ORGAN_PAINT[id];
    if (id === 'mouth') {
      const jaw = wrap(copy('jaw', () => mouthParts().jaw));
      jaw.position.set(0, -0.004, -0.01);
      const smile = wrap(copy('lips', () => mouthParts().upper), jaw);
      smile.position.y = SMILE_Y;
      return { group: wrap(smile), jaw };
    }
    if (id === 'esophagus') {
      const ring = copy('ring', () => new Sculpture().hoop(0.042, 0.011, '#FFE07A', { surface: 'lit', turn: OUTWARD, segments: 16 }));
      ring.visible = false;
      const tube = copy(id, () => {
        const s = new Sculpture().add(organTube(id, 26, 10), paint, { ...gloss, shade: 0.1 });
        addFace(s, { at: [0.0135, 0.178, 0.1165], size: 0.052, round: 0.036, cheeks: '#E8568F', surface: 'gloss' });
        return s;
      });
      return { group: wrap(tube, ring), ring };
    }
    if (id === 'stomach') {
      const body = copy(id, () => {
        const [x, y, z] = STOMACH_AT;
        const s = new Sculpture().add(organTube(id, 22, 14, 0.06), paint, { ...gloss, at: [-x, -y, -z], shade: 0.2 });
        addFace(s, { at: [0.052, -0.014, 0.0875], size: 0.082, round: 0.078, cheeks: '#C93B7E', surface: 'gloss' });
        return s;
      });
      return { group: wrap(body) };
    }
    if (id === 'small-intestine') {
      const coil = copy(id, () => {
        const s = new Sculpture().add(organTube(id, 58, 8, 0.02), paint, { ...gloss, shade: 0.12 });
        addFace(s, { at: [0, -0.133, 0.1155], size: 0.075, cheeks: '#EF7B4C', surface: 'gloss' });
        return s;
      });
      return { group: wrap(coil) };
    }
    const friend = 3;
    const beads = Array.from({ length: BEADS }, (_, i) => {
      const bead = copy(i === friend ? 'bead-face' : 'bead', () => {
        const s = new Sculpture().ball(BEAD_R, paint, { ...gloss, segments: 12, shade: 0.12 });
        if (i === friend) addFace(s, { at: [0, 0, BEAD_R * 0.97], size: 0.062, round: BEAD_R, cheeks: '#F2948A', surface: 'gloss' });
        return s;
      });
      ROUTES[id].getPointAt(i / (BEADS - 1), bead.position);
      return bead;
    });
    return { group: wrap(...beads), beads };
  };

  const glow = (id: HumanBodyOrganId): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial } => {
    const material = disposal.trackMat(paints.lit.clone());
    const s = new Sculpture();
    const flat = (r: number, x: number, y: number, z: number): void => void s.add(new THREE.CircleGeometry(r, 14), 0xffffff, { surface: 'lit', at: [x, y, z] });
    if (id === 'mouth') {
      for (const [turn, squash] of [[0, 0.3], [Math.PI, 0.82]])
        s.hoop(0.08, 0.009, 0xffffff, { surface: 'lit', at: [0, SMILE_Y, 0], turn: [0, 0, turn], arc: Math.PI, size: [1, squash, 0.5], segments: 16 });
    }
    else {
      const away: Vec3 = id === 'stomach' ? STOMACH_AT : [0, 0, 0];
      // Later organs lie in front of earlier ones on the board.
      const z = { 'large-intestine': 0.0225, 'small-intestine': 0.025, stomach: 0.0275, esophagus: 0.03 }[id];
      for (const [x, y, r] of footprint(id, { 'large-intestine': 40, 'small-intestine': 64, stomach: 22, esophagus: 18 }[id])) flat(r * 0.94, x - away[0], y - away[1], z - away[2]);
    }
    const mesh = s.build(disposal, paints, { cast: false }).children[0] as THREE.Mesh;
    mesh.removeFromParent();
    mesh.material = material;
    return { mesh, material };
  };
  return { make, glow };
}

/** Pale floor of each empty place, which the glow brightens towards the organ's own colour. */
export const RECESS_FLOOR: Record<HumanBodyOrganId, string> = {
  mouth: '#DB7C78',
  esophagus: '#F9D3E0',
  stomach: '#F6BFD6',
  'small-intestine': '#FFDDB3',
  'large-intestine': '#BFE8D2',
};

export function paintBoard(disposal: DisposalRegistry): THREE.CanvasTexture {
  const recesses = (['large-intestine', 'small-intestine', 'stomach', 'esophagus'] as const).map(
    (id): Recess => ({ spots: footprint(id, 80), edge: ORGAN_PAINT[id], floor: RECESS_FLOOR[id] })
  );
  return painted(disposal, 464, 560, (ctx, w, h) => paintTummyBoard(ctx, w, h, recesses));
}

/** Shirt with a round window in front, a puzzle tray behind it and shorts below. */
export function buildTummy(disposal: DisposalRegistry, paints: ToyPaints, board: THREE.Texture, look: OutfitLook): THREE.Group {
  const o = OUTFITS[look];
  const tall = [0.94, 1, 1.13] as const;
  const s = new Sculpture()
    .add(turned([[0, -0.215, 0, -1], [0.15, -0.2], [0.255, -0.15], [0.315, -0.07], [0.33, 0], [0.32, 0.05], [0.29, 0.078]], 32), o.torso, { turn: OUTWARD, size: tall, shade: 0.18 })
    .add(turned([[0.278, 0.078], [0.28, 0.016]], 32), '#E9B98A', { turn: OUTWARD, size: tall, shade: 0 })
    .hoop(0.288, 0.027, o.trim, { at: [0, 0, 0.076], size: [0.94, 1.13, 0.9], segments: 36, shade: 0.1 })
    .drum(0.245, 0.225, 0.13, o.pants, { at: [0, -0.375, 0], size: [1, 1, 0.86], segments: 20, shade: 0.1 })
    .drum(0.25, 0.25, 0.045, o.badge, { at: [0, -0.325, 0], size: [1, 1, 0.87], segments: 20, shade: 0, tiny: true })
    .box([0.075, 0.06, 0.03], o.trim, { at: [0, -0.325, 0.215], bevel: 0.01, tiny: true })
    .hoop(0.12, 0.034, o.sleeve, { at: [0, 0.345, 0], turn: OUTWARD, segments: 16, tiny: true });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    s.ball(0.011, '#FFE9B0', { at: [Math.cos(a) * 0.271, Math.sin(a) * 0.3255, 0.099], segments: 6, tiny: true });
  }
  const group = s.build(disposal, paints);
  const tray = new Sculpture()
    .add(new THREE.CircleGeometry(1, 36), 0xffffff, { at: [0, 0, 0.018], size: [WINDOW.x + 0.004, WINDOW.y + 0.004, 1], shade: 0, picture: WHOLE })
    .build(disposal, paints, { cast: false, dull: paints.pictured(board) });
  const shine = painted(disposal, 256, 308, paintTummyGlass);
  const glass = new THREE.Mesh(
    disposal.trackGeo(whitened(new THREE.PlaneGeometry(WINDOW.x * 2, WINDOW.y * 2))),
    disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, map: shine, transparent: true, depthWrite: false }))
  );
  glass.position.z = 0.19;
  glass.renderOrder = 4;
  glass.raycast = () => {};
  group.add(tray, glass);
  return group;
}

/* ------------------------------------------------------------------ food */

const FOODS: Record<HumanBodyFoodId, (s: Sculpture) => void> = {
  broccoli: (s) => addBroccoli(s, [0, -0.062, 0], 0.024),
  apple: (s) => addApple(s, [0, 0, 0], 0.052),
  burger: (s) => {
    s.drum(0.052, 0.048, 0.022, '#E0A052', { at: [0, -0.027, 0], segments: 14 })
      .drum(0.054, 0.054, 0.02, '#7A4526', { at: [0, -0.007, 0], segments: 14, shade: 0 })
      .drum(0.06, 0.056, 0.01, '#7CC152', { at: [0, 0.008, 0], segments: 9, shade: 0 })
      .box([0.078, 0.006, 0.078], '#FFD257', { at: [0, 0.015, 0], turn: [0, 0.78, 0], tiny: true })
      .add(new THREE.SphereGeometry(0.056, 14, 6, 0, TAU, 0, Math.PI / 2), '#EDB469', { at: [0, 0.018, 0], size: [1, 0.82, 1], shade: 0.16 });
    for (let i = 0; i < 6; i++) s.ball(0.005, '#FFF3D6', { at: [Math.cos(i * 2.2) * 0.026, 0.057 - (i % 2) * 0.006, Math.sin(i * 2.2) * 0.026], segments: 5, tiny: true });
  },
  chicken: (s) => {
    s.add(turned([[0, -0.055, 0, -1], [0.034, -0.044], [0.046, -0.012], [0.032, 0.026], [0.013, 0.044], [0, 0.046, 0, 1]], 14), '#C97A35', { at: [-0.012, 0, 0], turn: [0, 0, -1.2], shade: 0.24 })
      .drum(0.011, 0.012, 0.05, '#FFF6E0', { at: [0.046, 0.022, 0], turn: [0, 0, -1.2], segments: 8, tiny: true });
    for (const y of [-0.008, 0.012]) s.ball(0.013, '#FFF6E0', { at: [0.07 + y * 0.2, 0.031 + y, 0], segments: 7, tiny: true });
  },
  milk: (s) => {
    s.add(turned([[0, -0.056, 0, -1], [0.034, -0.054], [0.037, -0.04], [0.037, 0.008], [0.022, 0.034], [0.021, 0.048]], 14), '#FBFDFF', { shade: 0.12 })
      .drum(0.025, 0.025, 0.014, '#3BA7D4', { at: [0, 0.054, 0], segments: 12, shade: 0, tiny: true })
      .drum(0.0385, 0.0385, 0.026, '#8FD0EC', { at: [0, -0.018, 0], segments: 14, shade: 0, tiny: true });
  },
};

export const addFood = (s: Sculpture, id: HumanBodyFoodId): void => FOODS[id](s);

export function buildFood(disposal: DisposalRegistry, paints: ToyPaints, id: HumanBodyFoodId): THREE.Group {
  const s = new Sculpture();
  FOODS[id](s);
  return s.build(disposal, paints, { cast: false });
}

/** Chewed food: a smiling ball that takes the colour of the meal. */
export function buildBolus(disposal: DisposalRegistry, paints: ToyPaints): { mesh: THREE.Mesh; material: THREE.MeshLambertMaterial } {
  const s = new Sculpture().ball(0.036, 0xffffff, { segments: 12, shade: 0.12 });
  addFace(s, { at: [0, 0, 0.0345], size: 0.05, round: 0.036, cheeks: '#FFB7A8' });
  const material = disposal.trackMat(paints.dull.clone());
  const mesh = s.build(disposal, paints, { cast: false }).children[0] as THREE.Mesh;
  mesh.removeFromParent();
  mesh.material = material;
  return { mesh, material };
}

/** Little things that swirl in the tummy: fizz, drops of grease and vitamin stars. */
export function buildFizz(disposal: DisposalRegistry, paints: ToyPaints): Record<'gas' | 'grease' | 'vitamin' | 'sparkle', THREE.Mesh> {
  const single = (s: Sculpture): THREE.Mesh => {
    const mesh = s.build(disposal, paints).children[0] as THREE.Mesh;
    mesh.removeFromParent();
    return mesh;
  };
  const lit = { surface: 'lit' } as const;
  const bubble = (paint: string, r: number): Sculpture =>
    new Sculpture().ball(r, paint, { ...lit, segments: 9 }).ball(r * 0.26, '#FFFFFF', { ...lit, at: [-r * 0.4, r * 0.45, r * 0.72], segments: 6 });
  return {
    gas: single(bubble('#B7DF62', 0.026)),
    grease: single(bubble('#FFC94A', 0.022)),
    vitamin: single(new Sculpture().add(starShape(0.028, 0.012), '#4FCB97', lit)),
    sparkle: single(new Sculpture().add(starShape(0.028, 0.012), '#FFE07A', lit)),
  };
}
