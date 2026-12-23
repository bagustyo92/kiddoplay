import * as THREE from 'three';
import type { BuildingPieceKind, ConstructionProjectId } from '../scenes/constructionLogic';
import { Sculpture, starShape, tapTarget, turned, type PartOptions, type ToyPaints, type Vec3 } from './craft';
import { GLASS } from './excavator';
import type { DisposalRegistry } from './shared';

type Tap = [THREE.BufferGeometry, PartOptions?];
const TAU = Math.PI * 2;
const GLOSS: PartOptions = { surface: 'gloss' };
const FLAT: PartOptions = { turn: [-Math.PI / 2, 0, 0], shade: 0, tiny: true };

export interface Landmark {
  pieces: Record<BuildingPieceKind, THREE.Group>;
  /** Builds what is seen, once. The finger shapes are there from the start, shown or not. */
  dress: () => void;
  /** Moves the ride, the dome or the sails once the building is finished. */
  play: (time: number) => void;
}

type Plan = Omit<Landmark, 'dress'>;

/** Piece by piece: what is seen, and beside it the plain shapes a finger lands on. */
export function buildLandmark(id: ConstructionProjectId, disposal: DisposalRegistry, paints: ToyPaints): Landmark {
  const undressed: Array<() => void> = [];
  const made = (s: Sculpture, ...taps: Tap[]): THREE.Group => {
    const group = new THREE.Group();
    if (taps.length > 0) group.add(tapTarget(disposal, ...taps));
    undressed.push(() => group.add(s.build(disposal, paints)));
    return group;
  };
  const moving = (parent: THREE.Group, at: Vec3, child: THREE.Group): THREE.Group => {
    child.position.set(...at);
    parent.add(child);
    return child;
  };
  const plan = { playground, 'science-tower': scienceTower, 'windmill-park': windmillPark }[id];
  return {
    ...plan(made, moving),
    dress: () => {
      for (const build of undressed.splice(0)) build();
    },
  };
}

type Make = (s: Sculpture, ...taps: Tap[]) => THREE.Group;
type Move = (parent: THREE.Group, at: Vec3, child: THREE.Group) => THREE.Group;

function playground(made: Make, moving: Move): Plan {
  const mat = new Sculpture()
    .drum(1.75, 1.85, 0.24, '#5FC2A0', { at: [0, 0.12, 0], segments: 28 })
    .drum(1.25, 1.25, 0.03, '#8FD6EA', { at: [0, 0.25, 0], segments: 28, shade: 0, tiny: true });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    mat.add(new THREE.CircleGeometry(0.13, 14), i % 2 ? '#FFD75E' : '#F58D7C', { ...FLAT, at: [Math.cos(a) * 1.5, 0.243, Math.sin(a) * 1.5] });
  }
  const foundation = made(
    mat,
    [new THREE.CylinderGeometry(1.75, 1.85, 0.24, 24), { at: [0, 0.12, 0] }],
    [new THREE.CylinderGeometry(1.25, 1.25, 0.26, 24), { at: [0, 0.13, 0] }]
  );

  const tower = new Sculpture()
    .box([0.95, 1.08, 0.95], '#F08474', { at: [-0.25, 0.54, 0], bevel: 0.06, shade: 0.18 })
    .box([1.05, 0.1, 1.05], '#FFF3DA', { at: [-0.25, 1.09, 0], bevel: 0.03 })
    .box([0.36, 0.42, 0.05], '#8A4B3A', { at: [-0.25, 0.24, 0.475], tiny: true })
    .drum(0.18, 0.18, 0.05, '#8A4B3A', { at: [-0.25, 0.45, 0.475], turn: [Math.PI / 2, 0, 0], segments: 16, tiny: true })
    .add(starShape(0.13, 0.05), '#FFD75E', { ...GLOSS, at: [-0.25, 0.82, 0.48], tiny: true });
  for (const z of [-0.22, 0.22]) tower.drum(0.12, 0.12, 0.03, GLASS, { ...GLOSS, at: [-0.735, 0.68, z], turn: [0, 0, Math.PI / 2], segments: 14, tiny: true });
  tower.box([0.4, 0.05, 1.12], '#FFC93C', { ...GLOSS, at: [0.55, 0.42, 0.25], turn: [0, 0, -0.58], bevel: 0.02 });
  for (const z of [-0.33, 0.83]) tower.box([0.44, 0.13, 0.05], '#F2A93B', { ...GLOSS, at: [0.56, 0.45, z], turn: [0, 0, -0.58], bevel: 0.02, tiny: true });
  tower.box([0.34, 0.05, 1.12], '#FFC93C', { ...GLOSS, at: [0.86, 0.28, 0.25], turn: [0, 0, -0.18], bevel: 0.02 });
  for (const side of [-1, 1]) tower.drum(0.045, 0.055, 1.12, '#3FA0C4', { at: [0.62 + side * 0.34, 0.56, -0.55], turn: [0, 0, side * 0.16], segments: 9 });
  tower.drum(0.05, 0.05, 0.92, '#3FA0C4', { at: [0.62, 1.08, -0.55], turn: [0, 0, Math.PI / 2], segments: 9 });
  const legs = [-1, 1].map((side): Tap => [new THREE.CylinderGeometry(0.045, 0.055, 1.12, 8), { at: [0.62 + side * 0.34, 0.56, -0.55], turn: [0, 0, side * 0.16] }]);
  const walls = made(
    tower,
    ...legs,
    [new THREE.BoxGeometry(0.95, 1.14, 0.95), { at: [-0.25, 0.57, 0] }],
    [new THREE.BoxGeometry(0.38, 0.55, 0.08), { at: [-0.25, 0.28, 0.48] }],
    [new THREE.BoxGeometry(0.42, 0.12, 1.15), { at: [0.55, 0.42, 0.25], turn: [0, 0, -0.58] }],
    [new THREE.CylinderGeometry(0.05, 0.05, 0.92, 8), { at: [0.62, 1.08, -0.55], turn: [0, 0, Math.PI / 2] }]
  );
  const seat = new Sculpture().box([0.38, 0.06, 0.24], '#F5C451', { ...GLOSS, at: [0, -0.62, 0], bevel: 0.02 });
  for (const x of [-0.15, 0.15]) seat.add(new THREE.BoxGeometry(0.025, 0.64, 0.025), '#FBEFD6', { at: [x, -0.31, 0], tiny: true });
  const swing = moving(
    walls,
    [0.62, 1.06, -0.55],
    made(
      seat,
      ...[-0.15, 0.15].map((x): Tap => [new THREE.CylinderGeometry(0.02, 0.02, 0.64, 6), { at: [x, -0.31, 0] }]),
      [new THREE.BoxGeometry(0.36, 0.06, 0.22), { at: [0, -0.62, 0] }]
    )
  );

  const tent = new Sculpture();
  for (let i = 0; i < 12; i++) {
    const paint = i % 2 ? '#FFF6E4' : '#E8574A';
    tent.add(new THREE.ConeGeometry(0.88, 0.7, 2, 1, true, (i / 12) * TAU, TAU / 12), paint, { at: [-0.25, 0.41, 0], shade: 0.1 });
    const a = ((i + 0.5) / 12) * TAU;
    tent.ball(0.115, paint, { at: [-0.25 + Math.sin(a) * 0.82, 0.07, Math.cos(a) * 0.82], size: [1.9, 1, 0.5], turn: [0, a, 0], segments: 8, tiny: true });
  }
  tent.drum(0.8, 0.8, 0.08, '#FFC93C', { at: [-0.25, 0.05, 0], segments: 12, tiny: true });
  const roof = made(
    tent,
    [new THREE.ConeGeometry(0.84, 0.72, 8), { at: [-0.25, 0.36, 0] }],
    [new THREE.CylinderGeometry(0.84, 0.84, 0.1, 8), { at: [-0.25, 0.05, 0] }]
  );

  const topper = made(
    new Sculpture()
      .drum(0.05, 0.13, 0.76, '#3FA0C4', { at: [-0.25, 0.36, -0.1], turn: [0.14, 0, 0], segments: 9 })
      .drum(0.05, 0.13, 0.76, '#3FA0C4', { at: [-0.25, 0.36, 0.1], turn: [-0.14, 0, 0], segments: 9 }),
    [new THREE.CylinderGeometry(0.08, 0.18, 0.7, 8), { at: [-0.25, 0.35, 0] }]
  );
  const ride = new Sculpture().drum(0.09, 0.09, 0.2, '#FFC93C', { ...GLOSS, turn: [Math.PI / 2, 0, 0], segments: 12 });
  const rideTaps: Tap[] = [[new THREE.TorusGeometry(0.54, 0.045, 8, 24)]];
  for (const z of [-0.07, 0.07]) ride.hoop(0.54, 0.026, '#FFC93C', { ...GLOSS, at: [0, 0, z], segments: 22, tiny: z < 0 });
  ['#E8574A', '#4FA9CC', '#5FC2A0', '#FFD75E', '#9A7BC8', '#F2933E'].forEach((paint, i) => {
    const a = (i / 6) * TAU;
    const at: Vec3 = [Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0];
    if (i < 3) {
      ride.add(new THREE.BoxGeometry(0.03, 1.06, 0.03), '#FFF3DA', { turn: [0, 0, a], tiny: true });
      rideTaps.push([new THREE.CylinderGeometry(0.02, 0.02, 1.06, 6), { turn: [0, 0, a] }]);
    }
    ride.ball(0.125, paint, { ...GLOSS, at, segments: 9, shade: 0.25, tiny: true });
    rideTaps.push([new THREE.SphereGeometry(0.11, 10, 8), { at }]);
  });
  const wheel = moving(topper, [-0.25, 0.72, 0], made(ride, ...rideTaps));
  return {
    pieces: { foundation, walls, roof, topper },
    play: (time) => {
      wheel.rotation.z = time * 0.95;
      swing.rotation.x = Math.sin(time * 2.6) * 0.34;
    },
  };
}

function scienceTower(made: Make, moving: Move): Plan {
  const plaza = new Sculpture()
    .drum(1.65, 1.82, 0.16, '#D9DDF0', { at: [0, 0.08, 0], segments: 6 })
    .drum(1.15, 1.25, 0.1, '#6A72C4', { at: [0, 0.19, 0], segments: 6 });
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU;
    plaza.add(new THREE.CircleGeometry(0.12, 6), i % 2 ? '#8FC9E8' : '#F6CF62', { ...FLAT, at: [Math.sin(a) * 1.32, 0.164, Math.cos(a) * 1.32] });
  }
  const foundation = made(
    plaza,
    [new THREE.CylinderGeometry(1.65, 1.82, 0.16, 6), { at: [0, 0.08, 0] }],
    [new THREE.CylinderGeometry(1.15, 1.25, 0.1, 6), { at: [0, 0.19, 0] }]
  );

  const tower = new Sculpture()
    .add(turned([[0.8, 0], [0.79, 0.06], [0.72, 0.5], [0.69, 1.1], [0.69, 1.14]], 22), '#FAF7EE', { shade: 0.16 })
    .drum(0.76, 0.76, 0.14, '#5A62B8', { at: [0, 0.98, 0], segments: 22 })
    .drum(0.83, 0.85, 0.12, '#5A62B8', { at: [0, 0.06, 0], segments: 22, tiny: true });
  const windows: Tap[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    tower.hoop(0.15, 0.035, '#F6CF62', { ...GLOSS, at: [x * 0.715, 0.6, z * 0.715], turn: [0, a, 0], segments: 16, tiny: true });
    tower.ball(0.145, GLASS, { ...GLOSS, at: [x * 0.69, 0.6, z * 0.69], size: [1, 1, 0.45], turn: [0, a, 0], segments: 12, tiny: true });
    windows.push([new THREE.SphereGeometry(0.14, 12, 10), { at: [x * 0.68, 0.6, z * 0.68] }]);
  }
  const walls = made(
    tower,
    ...windows,
    [new THREE.CylinderGeometry(0.68, 0.78, 1.14, 20), { at: [0, 0.57, 0] }],
    [new THREE.CylinderGeometry(0.74, 0.74, 0.16, 20), { at: [0, 0.96, 0] }]
  );

  const roof = new THREE.Group();
  const cap = new Sculpture()
    .add(new THREE.SphereGeometry(0.74, 22, 9, 0, TAU, 0, Math.PI * 0.52), '#7FB6DE', { ...GLOSS, shade: 0.2 })
    .hoop(0.74, 0.035, '#5A62B8', { ...GLOSS, at: [0, 0.01, 0], turn: [Math.PI / 2, 0, 0], segments: 24, tiny: true })
    .drum(0.12, 0.16, 0.8, '#3E468F', { ...GLOSS, at: [0, 0.44, 0.47], turn: [Math.PI * 0.3, 0, 0], segments: 14 })
    .drum(0.145, 0.145, 0.1, '#F6CF62', { ...GLOSS, at: [0, 0.645, 0.75], turn: [Math.PI * 0.3, 0, 0], segments: 14, tiny: true })
    .drum(0.11, 0.11, 0.02, '#D8F3FF', { surface: 'lit', at: [0, 0.678, 0.796], turn: [Math.PI * 0.3, 0, 0], segments: 14 });
  for (const x of [-0.16, 0.16]) cap.add(new THREE.TorusGeometry(0.745, 0.016, 4, 14, Math.PI / 2), '#5A62B8', { at: [x, 0, 0], turn: [0, -Math.PI / 2, 0], tiny: true, shade: 0 });
  const dome = moving(
    roof,
    [0, 0, 0],
    made(
      cap,
      [new THREE.SphereGeometry(0.72, 20, 14, 0, TAU, 0, Math.PI * 0.52)],
      [new THREE.CylinderGeometry(0.11, 0.15, 0.75, 14), { at: [0, 0.42, 0.46], turn: [Math.PI * 0.3, 0, 0] }],
      [new THREE.CylinderGeometry(0.12, 0.12, 0.06, 14), { at: [0, 0.58, 0.72], turn: [Math.PI * 0.3, 0, 0] }]
    )
  );

  const topper = made(
    new Sculpture()
      .drum(0.035, 0.08, 0.62, '#F6CF62', { ...GLOSS, at: [0, 0.31, 0], segments: 10 })
      .add(starShape(0.24, 0.1), '#FFD75E', { surface: 'lit', at: [0, 0.76, 0] }),
    [new THREE.CylinderGeometry(0.04, 0.08, 0.68, 10), { at: [0, 0.34, 0] }],
    [new THREE.OctahedronGeometry(0.2, 0), { at: [0, 0.76, 0] }]
  );
  const orbit = (paint: string, x: number, y: number): THREE.Group => {
    const ring = moving(
      topper,
      [0, 0.76, 0],
      made(
        new Sculpture().hoop(0.36, 0.022, paint, { ...GLOSS, segments: 26, tiny: true }).ball(0.06, '#FFFFFF', { surface: 'lit', at: [0.36, 0, 0], segments: 9 }),
        [new THREE.TorusGeometry(0.36, 0.025, 8, 24)]
      )
    );
    ring.rotation.set(x, y, 0);
    return ring;
  };
  const near = orbit('#4FA9CC', 0.85, 0);
  const cross = orbit('#9A7BC8', -0.85, 1.1);
  return {
    pieces: { foundation, walls, roof, topper },
    play: (time) => {
      dome.rotation.y = Math.sin(time * 0.7) * 0.65;
      near.rotation.z = time * 1.6;
      cross.rotation.z = -time * 1.4;
    },
  };
}

function windmillPark(made: Make, moving: Move): Plan {
  const lawn = new Sculpture().drum(1.72, 1.86, 0.24, '#8CCB69', { at: [0, 0.12, 0], segments: 28 });
  [[0.05, 1.4], [-0.09, 1.12], [0.07, 0.86]].forEach(([x, z], i) =>
    lawn.drum(0.24, 0.26, 0.05, i % 2 ? '#D9DCDC' : '#C9CDD0', { at: [x, 0.25, z], size: [1.1, 1, 0.8], segments: 9, tiny: true })
  );
  for (let i = 0; i < 9; i++) {
    const a = 0.7 + (i / 9) * TAU * 0.86;
    lawn.ball(0.065, ['#F58D7C', '#FFD75E', '#FFFFFF'][i % 3], { at: [Math.sin(a) * 1.46, 0.27, Math.cos(a) * 1.46], size: [1, 0.7, 1], segments: 7, tiny: true });
  }
  const foundation = made(
    lawn,
    [new THREE.CylinderGeometry(1.72, 1.86, 0.24, 24), { at: [0, 0.12, 0] }],
    [new THREE.BoxGeometry(0.54, 0.26, 1.35), { at: [0, 0.13, 0.55] }]
  );

  const mill = new Sculpture()
    .drum(0.54, 0.76, 1.14, '#FBF1DC', { at: [0, 0.57, 0], segments: 18, shade: 0.16 })
    .drum(0.74, 0.8, 0.2, '#B7BCBF', { at: [0, 0.1, 0], segments: 18, tiny: true })
    .box([0.32, 0.42, 0.1], '#A0602F', { at: [0, 0.23, 0.7], bevel: 0.03, tiny: true })
    .drum(0.16, 0.16, 0.1, '#A0602F', { at: [0, 0.44, 0.67], turn: [Math.PI / 2, 0, 0], segments: 14, tiny: true })
    .ball(0.025, '#F6CF62', { at: [0.09, 0.26, 0.76], segments: 6, tiny: true })
    .drum(0.12, 0.12, 0.06, '#E8705C', { at: [0, 0.86, 0.575], turn: [Math.PI / 2 - 0.19, 0, 0], segments: 14, tiny: true })
    .drum(0.085, 0.085, 0.08, GLASS, { ...GLOSS, at: [0, 0.86, 0.585], turn: [Math.PI / 2 - 0.19, 0, 0], segments: 12, tiny: true });
  const millTaps: Tap[] = [];
  for (const x of [-1.05, 1.05]) {
    mill.drum(0.07, 0.1, 0.42, '#8F5E36', { at: [x, 0.21, 0.28], segments: 8, tiny: true });
    mill.ball(0.3, '#5DAA48', { at: [x, 0.56, 0.28], segments: 10, shade: 0.3 });
    mill.ball(0.19, '#7CC060', { at: [x + 0.13, 0.72, 0.32], segments: 8, shade: 0.2, tiny: true });
    for (const [dx, dy, dz] of [[-0.18, 0.6, 0.22], [0.12, 0.48, 0.26], [0.02, 0.72, 0.2]]) mill.ball(0.045, '#E4573D', { at: [x + dx, dy, 0.28 + dz], segments: 6, tiny: true });
    millTaps.push(
      [new THREE.CylinderGeometry(0.08, 0.1, 0.42, 8), { at: [x, 0.21, 0.28] }],
      [new THREE.SphereGeometry(0.3, 12, 10), { at: [x, 0.56, 0.28] }]
    );
  }
  const walls = made(
    mill,
    ...millTaps,
    [new THREE.CylinderGeometry(0.54, 0.76, 1.14, 16), { at: [0, 0.57, 0] }],
    [new THREE.BoxGeometry(0.32, 0.5, 0.1), { at: [0, 0.26, 0.71] }]
  );

  const roof = made(
    new Sculpture()
      .add(turned([[0.72, 0], [0.7, 0.05], [0.46, 0.27], [0.2, 0.52], [0.13, 0.64], [0, 0.66]], 18), (p, out) => void out.set(Math.floor(p.y * 9) % 2 ? '#D9603F' : '#E8744F'), { shade: 0.14 })
      .drum(0.6, 0.62, 0.05, '#A0602F', { at: [0, 0.01, 0], segments: 18, tiny: true }),
    [new THREE.ConeGeometry(0.68, 0.62, 16), { at: [0, 0.31, 0] }]
  );

  const topper = made(
    new Sculpture()
      .drum(0.11, 0.15, 0.66, '#FBF1DC', { at: [0, 0.33, 0], segments: 12 })
      .ball(0.17, '#3FA0C4', { ...GLOSS, at: [0, 0.66, 0.1], size: [1, 1, 1.3], segments: 12 }),
    [new THREE.CylinderGeometry(0.11, 0.15, 0.66, 12), { at: [0, 0.33, 0] }],
    [new THREE.SphereGeometry(0.16, 12, 10), { at: [0, 0.66, 0.18] }]
  );
  const rotor = new Sculpture().ball(0.085, '#F6CF62', { ...GLOSS, at: [0, 0, 0.05], segments: 10, tiny: true });
  const rotorTaps: Tap[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    const out = (reach: number, side = 0, z = 0): Vec3 => [-Math.sin(a) * reach + Math.cos(a) * side, Math.cos(a) * reach + Math.sin(a) * side, z];
    const turn: Vec3 = [0, 0, a];
    rotor.box([0.045, 0.62, 0.045], '#A0602F', { at: out(0.31), turn, tiny: true });
    rotor.box([0.17, 0.46, 0.025], '#FFFFFF', { at: out(0.36, 0.06, 0.02), turn, bevel: 0.008 });
    rotor.box([0.17, 0.12, 0.03], '#4FA9CC', { at: out(0.56, 0.06, 0.022), turn, bevel: 0.008, tiny: true });
    rotorTaps.push(
      [new THREE.BoxGeometry(0.16, 0.58, 0.045), { at: out(0.32), turn }],
      [new THREE.BoxGeometry(0.18, 0.14, 0.055), { at: out(0.56), turn }]
    );
  }
  const sails = moving(topper, [0, 0.66, 0.26], made(rotor, ...rotorTaps));
  return {
    pieces: { foundation, walls, roof, topper },
    play: (time) => {
      sails.rotation.z = -time * 2.1;
    },
  };
}
