import * as THREE from 'three';
import type { DiscoveryVehiclePaintPalette } from '../types';
import { Sculpture, tapTarget, type PartOptions, type ToyPaints, type Vec3 } from './craft';
import { BEACON, createToyExcavator, GLASS, RUBBER, STEEL } from './excavator';
import { addHazard, addLattice } from './props';
import type { DisposalRegistry } from './shared';

type Tap = [THREE.BufferGeometry, PartOptions?];
const GLOSS: PartOptions = { surface: 'gloss' };
const CONCRETE = '#C4C8CC';

export interface VehicleRig {
  root: THREE.Group;
  /** Lies under the vehicle the child is driving. */
  ring: THREE.Object3D;
  beacon: THREE.MeshBasicMaterial;
}
export interface ExcavatorRig extends VehicleRig {
  cabYaw: (angle: number) => void;
  /** Boom, stick and bucket angles; positive reaches forward and down. */
  reach: (boom: number, stick: number, bucket: number) => void;
}
export interface BulldozerRig extends VehicleRig {
  blade: THREE.Group;
}
export interface CraneRig extends VehicleRig {
  jib: THREE.Group;
  counterweight: THREE.Group;
  weightLamp: THREE.MeshBasicMaterial;
  trolley: THREE.Group;
  cable: THREE.Group;
  hook: THREE.Group;
  magnet: THREE.MeshBasicMaterial;
  marker: THREE.Object3D;
}

/** A glowing part with a colour of its own to fade or change. */
function lamp(disposal: DisposalRegistry, paints: ToyPaints, s: Sculpture): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial } {
  const mesh = s.build(disposal, paints).children[0] as THREE.Mesh;
  mesh.removeFromParent();
  const material = disposal.trackMat(paints.lit.clone());
  mesh.material = material;
  return { mesh, material };
}

function buildDashedRing(disposal: DisposalRegistry, paints: ToyPaints, inner: number, outer: number, colour: string, dashes: number): THREE.Group {
  const s = new Sculpture();
  for (let i = 0; i < dashes; i++) {
    s.add(new THREE.RingGeometry(inner, outer, 4, 1, (i / dashes) * Math.PI * 2, (Math.PI * 2 * 0.72) / dashes), colour, {
      surface: 'lit', turn: [-Math.PI / 2, 0, 0],
    });
  }
  return s.build(disposal, paints);
}

function addRing(disposal: DisposalRegistry, paints: ToyPaints, root: THREE.Group, inner: number, outer: number, colour: string): THREE.Object3D {
  const ring = buildDashedRing(disposal, paints, inner, outer, colour, 8);
  ring.position.y = 0.035;
  const tap = tapTarget(disposal, [new THREE.RingGeometry(inner, outer, 32), { at: [0, 0.03, 0], turn: [-Math.PI / 2, 0, 0] }]);
  tap.userData.shownWith = ring;
  root.add(ring, tap);
  return ring;
}

const pair = (make: (side: number) => Tap): Tap[] => [make(-1), make(1)];
const SIDEWAYS: Vec3 = [0, 0, Math.PI / 2];

const TOY_SCALE = 2.15;

export function buildExcavator(disposal: DisposalRegistry, paints: ToyPaints, pal: DiscoveryVehiclePaintPalette): ExcavatorRig {
  const root = new THREE.Group();
  root.name = 'vehicle-excavator';
  const ring = addRing(disposal, paints, root, 1.05, 1.24, '#FFD24A');
  const toy = createToyExcavator(disposal, pal);
  toy.group.scale.setScalar(TOY_SCALE);
  toy.group.rotation.y = -Math.PI / 2;
  root.add(toy.group);

  const cab = new THREE.Group();
  cab.position.y = 0.36;
  const boom = new THREE.Group();
  boom.position.set(0.2, 0.34, 0.32);
  const stick = new THREE.Group();
  stick.position.set(0, 0.86, 0.28);
  const bucket = new THREE.Group();
  bucket.position.set(0, -0.62, 0.5);
  root.add(cab);
  cab.add(boom);
  boom.add(stick);
  stick.add(bucket);
  root.add(
    tapTarget(
      disposal,
      ...pair((side) => [new THREE.CapsuleGeometry(0.18, 0.92, 6, 12), { at: [side * 0.48, 0.18, 0], turn: [Math.PI / 2, 0, 0] }]),
      ...[-0.36, 0, 0.36].flatMap((z) => pair((side) => [new THREE.CylinderGeometry(0.12, 0.12, 0.24, 12), { at: [side * 0.48, 0.18, z], turn: SIDEWAYS }])),
      [new THREE.BoxGeometry(0.76, 0.18, 0.92), { at: [0, 0.24, 0] }]
    )
  );
  cab.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(0.92, 0.28, 1.05), { at: [0, 0.18, -0.08] }],
      [new THREE.BoxGeometry(0.84, 0.32, 0.48), { at: [0, 0.42, -0.34] }],
      [new THREE.BoxGeometry(0.46, 0.56, 0.54), { at: [-0.2, 0.58, 0.14] }],
      [new THREE.BoxGeometry(0.38, 0.34, 0.46), { at: [-0.2, 0.62, 0.21] }],
      [new THREE.BoxGeometry(0.52, 0.08, 0.6), { at: [-0.2, 0.89, 0.14] }],
      [new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), { at: [-0.2, 0.98, 0.14] }]
    )
  );
  boom.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(0.18, 0.95, 0.22), { at: [0, 0.44, 0.14], turn: [0.28, 0, 0] }],
      [new THREE.CylinderGeometry(0.045, 0.045, 0.64, 10), { at: [0, 0.28, 0.28], turn: [0.42, 0, 0] }]
    )
  );
  stick.add(tapTarget(disposal, [new THREE.BoxGeometry(0.15, 0.78, 0.18), { at: [0, -0.32, 0.24], turn: [-0.68, 0, 0] }]));
  bucket.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(0.42, 0.3, 0.34), { at: [0, -0.06, 0.12] }],
      ...[-0.14, 0, 0.14].map((x): Tap => [new THREE.ConeGeometry(0.045, 0.14, 6), { at: [x, -0.15, 0.32], turn: [Math.PI / 2, 0, 0] }])
    )
  );

  return {
    root,
    ring,
    beacon: toy.beacon,
    cabYaw: (angle) => {
      cab.rotation.y = angle;
      toy.cab.rotation.y = angle;
    },
    reach: (b, s, k) => {
      boom.rotation.x = b;
      stick.rotation.x = s;
      bucket.rotation.x = k;
      toy.boom.rotation.z = -b;
      toy.stick.rotation.z = -s * 0.8;
      toy.bucket.rotation.z = -k;
    },
  };
}

export function buildBulldozer(disposal: DisposalRegistry, paints: ToyPaints, pal: DiscoveryVehiclePaintPalette): BulldozerRig {
  const root = new THREE.Group();
  root.name = 'vehicle-bulldozer';
  const ring = addRing(disposal, paints, root, 1.12, 1.32, '#FF9A4A');

  const s = new Sculpture();
  for (const side of [-1, 1]) {
    s.box([0.36, 0.43, 1.42], RUBBER, { at: [side * 0.52, 0.22, -0.06], bevel: 0.17 });
    for (let i = 0; i < 7; i++) s.add(new THREE.BoxGeometry(0.38, 0.05, 0.07), '#4C5660', { at: [side * 0.52, 0.435, -0.54 + i * 0.16], tiny: true });
    [-0.44, -0.06, 0.32].forEach((z, i) =>
      s.drum(i === 1 ? 0.09 : 0.14, i === 1 ? 0.09 : 0.14, 0.05, i === 1 ? STEEL : pal.accent, { at: [side * 0.7, 0.21, z], turn: SIDEWAYS, segments: 12, tiny: true })
    );
    for (let i = 0; i < 3; i++) s.add(new THREE.BoxGeometry(0.02, 0.24, 0.05), pal.secondary, { at: [side * 0.405, 0.52, 0.04 + i * 0.11], tiny: true });
    s.ball(0.055, '#FFF4C9', { ...GLOSS, at: [side * 0.27, 0.62, 0.56], size: [1, 1, 0.6], segments: 9, tiny: true });
    for (const z of [-0.58, -0.1]) s.box([0.05, 0.4, 0.05], pal.primary, { ...GLOSS, at: [side * 0.34, 0.83, z], tiny: true });
  }
  s.box([0.72, 0.2, 1.02], STEEL, { at: [0, 0.3, -0.04], tiny: true })
    .box([0.8, 0.42, 0.8], pal.primary, { ...GLOSS, at: [0, 0.52, 0.16], bevel: 0.09 })
    .box([0.16, 0.03, 0.7], pal.trim, { ...GLOSS, at: [0, 0.735, 0.16], tiny: true })
    .box([0.62, 0.28, 0.05], pal.secondary, { at: [0, 0.47, 0.56], bevel: 0.02, tiny: true })
    .drum(0.045, 0.055, 0.34, STEEL, { at: [0.24, 0.86, 0.3], segments: 9, tiny: true })
    .drum(0.06, 0.06, 0.05, RUBBER, { at: [0.24, 1.04, 0.3], segments: 9, tiny: true })
    .box([0.78, 0.26, 0.6], pal.accent, { ...GLOSS, at: [0, 0.55, -0.36], bevel: 0.06 })
    .box([0.64, 0.4, 0.46], GLASS, { ...GLOSS, at: [0, 0.83, -0.34], bevel: 0.04, shade: 0.3 })
    .box([0.86, 0.09, 0.66], pal.trim, { ...GLOSS, at: [0, 1.04, -0.34], bevel: 0.035 })
    .drum(0.05, 0.06, 0.05, STEEL, { at: [0, 1.1, -0.34], segments: 9, tiny: true });
  for (let i = 0; i < 4; i++) s.add(new THREE.BoxGeometry(0.54, 0.028, 0.02), STEEL, { at: [0, 0.37 + i * 0.065, 0.59], tiny: true });
  root.add(s.build(disposal, paints));
  const beacon = lamp(disposal, paints, new Sculpture().ball(0.07, BEACON, { surface: 'lit', at: [0, 1.15, -0.34], segments: 9 }));
  root.add(beacon.mesh);

  const blade = new THREE.Group();
  blade.position.set(0, 0.26, 0.38);
  root.add(blade);
  const plough = new Sculpture();
  for (const side of [-1, 1]) {
    plough.box([0.1, 0.12, 0.72], pal.secondary, { at: [side * 0.44, 0.02, 0.3], bevel: 0.03 });
    plough.drum(0.035, 0.035, 0.4, '#D8DEE2', { at: [side * 0.3, 0.2, 0.42], turn: [1.05, 0, 0], segments: 8, tiny: true });
    plough.box([0.05, 0.56, 0.26], pal.accent, { ...GLOSS, at: [side * 0.79, 0.15, 0.72], bevel: 0.02 });
  }
  for (let i = -2; i <= 2; i++) plough.box([1.56, 0.135, 0.07], pal.primary, { ...GLOSS, at: [0, 0.15 + i * 0.115, 0.67 + i * i * 0.017], turn: [i * -0.16, 0, 0], bevel: 0.02 });
  plough.box([1.6, 0.07, 0.1], '#D8DEE2', { at: [0, -0.1, 0.76], bevel: 0.025 });
  addHazard(plough, 1.5, 0.12, { at: [0, 0.27, 0.722], turn: [-0.16, 0, 0], tiny: true });
  blade.add(plough.build(disposal, paints));

  root.add(
    tapTarget(
      disposal,
      ...pair((side) => [new THREE.CapsuleGeometry(0.22, 0.96, 6, 12), { at: [side * 0.52, 0.22, -0.06], turn: [Math.PI / 2, 0, 0] }]),
      ...[-0.42, 0, 0.34].flatMap((z) => pair((side) => [new THREE.CylinderGeometry(0.14, 0.14, 0.26, 12), { at: [side * 0.52, 0.22, z], turn: SIDEWAYS }])),
      [new THREE.BoxGeometry(0.84, 0.44, 0.72), { at: [0, 0.48, 0.14] }],
      [new THREE.BoxGeometry(0.68, 0.32, 0.06), { at: [0, 0.48, 0.51] }],
      [new THREE.CylinderGeometry(0.05, 0.06, 0.34, 10), { at: [0.22, 0.84, 0.24] }],
      [new THREE.BoxGeometry(0.76, 0.56, 0.52), { at: [0, 0.68, -0.34] }],
      [new THREE.BoxGeometry(0.64, 0.34, 0.55), { at: [0, 0.72, -0.34] }],
      [new THREE.BoxGeometry(0.84, 0.08, 0.62), { at: [0, 0.99, -0.34] }],
      [new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12), { at: [0, 1.09, -0.34] }]
    )
  );
  blade.add(
    tapTarget(
      disposal,
      ...pair((side) => [new THREE.BoxGeometry(0.11, 0.12, 0.74), { at: [side * 0.44, 0.02, 0.32] }]),
      [new THREE.BoxGeometry(1.56, 0.52, 0.14), { at: [0, 0.16, 0.68] }],
      [new THREE.BoxGeometry(1.58, 0.14, 0.16), { at: [0, 0.34, 0.68] }],
      [new THREE.BoxGeometry(1.58, 0.08, 0.18), { at: [0, -0.07, 0.7] }]
    )
  );
  return { root, ring, beacon: beacon.material, blade };
}

const MAST = 5.4;

export function buildCrane(disposal: DisposalRegistry, paints: ToyPaints, pal: DiscoveryVehiclePaintPalette, base: { x: number; z: number }): CraneRig {
  const root = new THREE.Group();
  root.name = 'vehicle-crane';
  root.position.set(base.x, 0, base.z);
  const ring = addRing(disposal, paints, root, 1.15, 1.38, '#5FC4EA');

  const mast = new Sculpture().box([1.35, 0.28, 1.35], CONCRETE, { at: [0, 0.14, 0], bevel: 0.05 }).box([0.8, 0.12, 0.8], pal.secondary, { at: [0, 0.33, 0], bevel: 0.03 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addHazard(mast, 1.2, 0.15, { at: [Math.sin(a) * 0.682, 0.14, Math.cos(a) * 0.682], turn: [0, a, 0], tiny: true });
    const leg = a + Math.PI / 4;
    mast.box([0.18, 0.12, 0.34], pal.accent, { at: [Math.sin(leg) * 1.06, 0.07, Math.cos(leg) * 1.06], turn: [0, leg, 0], tiny: true });
  }
  addLattice(mast, MAST, 0.26, 7, pal.primary, pal.primary, { at: [0, 0.25 + MAST / 2, 0] });
  for (const y of [1.9, 3.7]) mast.box([0.68, 0.09, 0.68], pal.secondary, { at: [0, y, 0], bevel: 0.02, tiny: true });
  root.add(mast.build(disposal, paints));
  root.add(
    tapTarget(
      disposal,
      [new THREE.BoxGeometry(1.35, 0.28, 1.35), { at: [0, 0.14, 0] }],
      ...pair((side): Tap => [new THREE.BoxGeometry(0.18, 0.16, 1.9), { at: [0, 0.1, 0], turn: [0, (side * Math.PI) / 4, 0] }]),
      ...[-0.26, 0.26].flatMap((x) => [-0.26, 0.26].map((z): Tap => [new THREE.CylinderGeometry(0.065, 0.075, MAST, 8), { at: [x, 0.25 + MAST / 2, z] }])),
      ...Array.from({ length: 6 }, (_, i): Tap => [new THREE.BoxGeometry(0.62, 0.08, 0.62), { at: [0, 0.9 + i * 0.85, 0] }])
    )
  );

  const jib = new THREE.Group();
  jib.position.set(0, 5.65, 0);
  root.add(jib);
  const top = new Sculpture()
    .drum(0.42, 0.42, 0.24, pal.secondary, { ...GLOSS, segments: 18 })
    .box([0.56, 0.24, 0.6], pal.accent, { ...GLOSS, at: [0.44, -0.24, 0.22], bevel: 0.05 })
    .box([0.5, 0.34, 0.54], GLASS, { ...GLOSS, at: [0.44, 0.04, 0.22], bevel: 0.04, shade: 0.3 })
    .box([0.6, 0.07, 0.66], pal.trim, { ...GLOSS, at: [0.44, 0.24, 0.22], bevel: 0.025 })
    .box([0.34, 0.08, 2.6], pal.secondary, { at: [0, 0.14, -1.35], bevel: 0.02 })
    .box([0.42, 0.34, 0.12], pal.accent, { ...GLOSS, at: [0, 0.24, 5.62], bevel: 0.03 });
  addLattice(top, 5.4, 0.15, 11, pal.primary, pal.trim, { at: [0, 0.27, 2.86], turn: [Math.PI / 2, 0, 0] });
  const peak: Vec3 = [0, 1.12, 0];
  for (const x of [-0.24, 0.24]) for (const z of [-0.22, 0.22]) addRod(top, [x, 0.12, z], peak, 0.055, pal.primary);
  for (const x of [-0.1, 0.1]) {
    addRod(top, peak, [x, 0.42, 3.9], 0.028, STEEL);
    addRod(top, peak, [x, 0.2, -2.5], 0.028, STEEL);
  }
  jib.add(top.build(disposal, paints));
  const beacon = lamp(disposal, paints, new Sculpture().ball(0.09, BEACON, { surface: 'lit', at: [0, 1.2, 0], segments: 9 }));
  jib.add(beacon.mesh);
  jib.add(
    tapTarget(
      disposal,
      [new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16)],
      [new THREE.BoxGeometry(0.56, 0.56, 0.6), { at: [0.44, -0.08, 0.22] }],
      [new THREE.BoxGeometry(0.48, 0.34, 0.46), { at: [0.44, -0.04, 0.32] }],
      [new THREE.ConeGeometry(0.32, 0.95, 4), { at: [0, 0.6, 0], turn: [0, Math.PI / 4, 0] }],
      [new THREE.BoxGeometry(0.38, 0.28, 5.65), { at: [0, 0.22, 2.82] }],
      [new THREE.BoxGeometry(0.16, 0.14, 5.5), { at: [0, 0.42, 2.75] }],
      [new THREE.BoxGeometry(0.36, 0.26, 2.7), { at: [0, 0.22, -1.35] }]
    )
  );

  const counterweight = new THREE.Group();
  counterweight.position.set(0, 0.08, -1.2);
  jib.add(counterweight);
  const load = new Sculpture().box([0.76, 0.5, 0.34], CONCRETE, { at: [0, -0.03, 0.18], bevel: 0.05 }).box([0.76, 0.5, 0.34], '#B4B9BE', { at: [0, -0.03, -0.18], bevel: 0.05 });
  for (const [x, z, a] of [[0, 0.354, 0], [0, -0.354, Math.PI], [0.383, 0, Math.PI / 2], [-0.383, 0, -Math.PI / 2]] as const)
    addHazard(load, 0.64, 0.2, { at: [x, -0.05, z], turn: [0, a, 0], stripes: 3, tiny: true });
  counterweight.add(load.build(disposal, paints));
  const weight = lamp(disposal, paints, new Sculpture().box([0.8, 0.1, 0.76], '#FFFFFF', { surface: 'lit', at: [0, 0.3, 0], bevel: 0.03 }));
  counterweight.add(weight.mesh);
  counterweight.add(tapTarget(disposal, [new THREE.BoxGeometry(0.76, 0.56, 0.72)], [new THREE.BoxGeometry(0.8, 0.12, 0.76), { at: [0, 0.3, 0] }]));

  const trolley = new THREE.Group();
  trolley.position.set(0, 0.04, 4.4);
  jib.add(trolley);
  const car = new Sculpture().box([0.46, 0.16, 0.48], pal.accent, { ...GLOSS, bevel: 0.04 });
  for (const x of [-0.24, 0.24]) for (const z of [-0.15, 0.15]) car.drum(0.07, 0.07, 0.05, STEEL, { at: [x, 0.08, z], turn: SIDEWAYS, segments: 9, tiny: true });
  trolley.add(car.build(disposal, paints), tapTarget(disposal, [new THREE.BoxGeometry(0.46, 0.2, 0.48)]));

  const cable = new THREE.Group();
  const ropes = new Sculpture();
  for (const x of [-0.07, 0.07]) ropes.add(new THREE.BoxGeometry(0.022, 1, 0.022), '#3E4756', { at: [x, 0, 0], shade: 0 });
  cable.add(ropes.build(disposal, paints, { cast: false }), tapTarget(disposal, [new THREE.CylinderGeometry(0.032, 0.032, 1, 8)]));
  trolley.add(cable);

  const hook = new THREE.Group();
  trolley.add(hook);
  hook.add(
    new Sculpture()
      .box([0.3, 0.24, 0.2], pal.accent, { ...GLOSS, bevel: 0.05 })
      .drum(0.075, 0.075, 0.22, STEEL, { turn: [Math.PI / 2, 0, 0], segments: 10, tiny: true })
      .drum(0.05, 0.05, 0.1, STEEL, { at: [0, -0.14, 0], segments: 8, tiny: true })
      .drum(0.2, 0.24, 0.09, RUBBER, { at: [0, -0.2, 0], segments: 16 })
      .build(disposal, paints)
  );
  const magnet = lamp(disposal, paints, new Sculpture().hoop(0.235, 0.036, '#FFFFFF', { surface: 'lit', at: [0, -0.235, 0], turn: [Math.PI / 2, 0, 0], segments: 20 }));
  hook.add(magnet.mesh);
  hook.add(tapTarget(disposal, [new THREE.BoxGeometry(0.28, 0.22, 0.22)], [new THREE.TorusGeometry(0.22, 0.055, 8, 20), { at: [0, -0.18, 0], turn: [Math.PI / 2, 0, 0] }]));

  const marker = buildDashedRing(disposal, paints, 0.42, 0.56, '#5FC4EA', 4);
  marker.position.y = 0.045;
  return { root, ring, beacon: beacon.material, jib, counterweight, weightLamp: weight.material, trolley, cable, hook, magnet: magnet.material, marker };
}

/** Straight square rod between two points. */
function addRod(s: Sculpture, from: Vec3, to: Vec3, width: number, paint: string | number): void {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const middle = a.clone().add(b).multiplyScalar(0.5);
  s.add(new THREE.BoxGeometry(width, width, a.distanceTo(b)), paint, { at: [middle.x, middle.y, middle.z], facing: to, tiny: width < 0.04, shade: 0 });
}
