import * as THREE from 'three';
import type { DiscoveryVehiclePaintPalette } from '../types';
import { Sculpture, ToyPaints, skipTaps, type PartOptions } from './craft';
import { addHazard } from './props';
import type { DisposalRegistry } from './shared';

export interface ToyExcavatorRig {
  group: THREE.Group;
  cab: THREE.Group;
  boom: THREE.Group;
  stick: THREE.Group;
  bucket: THREE.Group;
  beacon: THREE.MeshBasicMaterial;
}

export const STEEL = '#7D8B96';
export const GLASS = '#A9DDF0';
export const RUBBER = '#39424B';
export const BEACON = '#FF9A3D';

/** The one digger of the game, facing +X: on the hub stand, in the wardrobe and, enlarged, on the building site. */
export function createToyExcavator(disposal: DisposalRegistry, pal: DiscoveryVehiclePaintPalette): ToyExcavatorRig {
  const paints = new ToyPaints(disposal);
  const gloss: PartOptions = { surface: 'gloss' };
  const group = new THREE.Group();
  group.name = 'hub-mini-excavator';

  const tracks = new Sculpture();
  for (const side of [-1, 1]) {
    tracks.box([0.6, 0.16, 0.13], RUBBER, { at: [0, 0.08, side * 0.2], bevel: 0.06 });
    for (const x of [-0.19, 0, 0.19])
      tracks.drum(0.05, 0.05, 0.02, x === 0 ? STEEL : pal.accent, { at: [x, 0.08, side * 0.27], turn: [Math.PI / 2, 0, 0], segments: 10, tiny: true });
  }
  tracks.box([0.3, 0.08, 0.3], STEEL, { at: [0, 0.13, 0], tiny: true });
  group.add(tracks.build(disposal, paints));

  const cab = new THREE.Group();
  cab.position.y = 0.14;
  group.add(cab);
  const body = new Sculpture()
    .drum(0.16, 0.16, 0.05, STEEL, { at: [0, 0.03, 0], segments: 14, tiny: true })
    .box([0.5, 0.17, 0.42], pal.primary, { ...gloss, at: [-0.04, 0.13, 0], bevel: 0.05 })
    .box([0.15, 0.17, 0.4], pal.secondary, { ...gloss, at: [-0.27, 0.19, 0], bevel: 0.05 })
    .box([0.24, 0.24, 0.2], GLASS, { ...gloss, at: [0.06, 0.32, 0.09], bevel: 0.03, shade: 0.3 })
    .box([0.028, 0.25, 0.03], pal.primary, { ...gloss, at: [0.18, 0.32, 0.19], tiny: true })
    .box([0.028, 0.25, 0.03], pal.primary, { ...gloss, at: [-0.06, 0.32, 0.19], tiny: true })
    .box([0.3, 0.05, 0.26], pal.accent, { ...gloss, at: [0.06, 0.46, 0.09], bevel: 0.022 })
    .drum(0.022, 0.026, 0.14, STEEL, { at: [-0.2, 0.34, -0.12], segments: 8, tiny: true })
    .drum(0.02, 0.028, 0.03, STEEL, { at: [0.02, 0.495, 0.09], segments: 8, tiny: true });
  addHazard(body, 0.36, 0.11, { at: [-0.348, 0.19, 0], turn: [0, -Math.PI / 2, 0], stripes: 5, tiny: true });
  cab.add(body.build(disposal, paints));
  const lamp = new Sculpture().ball(0.032, BEACON, { surface: 'lit', at: [0.02, 0.525, 0.09], segments: 8 }).build(disposal, paints);
  const beacon = disposal.trackMat(paints.lit.clone());
  (lamp.children[0] as THREE.Mesh).material = beacon;
  cab.add(lamp);

  const boom = new THREE.Group();
  boom.position.set(0.2, 0.22, 0);
  cab.add(boom);
  boom.add(
    new Sculpture()
      .box([0.46, 0.1, 0.09], pal.primary, { ...gloss, at: [0.18, 0.14, 0], turn: [0, 0, 0.62], bevel: 0.035 })
      .box([0.26, 0.032, 0.032], STEEL, { at: [0.13, 0.03, 0], turn: [0, 0, 0.5], tiny: true })
      .drum(0.05, 0.05, 0.13, STEEL, { at: [0.34, 0.27, 0], turn: [Math.PI / 2, 0, 0], segments: 10, tiny: true })
      .build(disposal, paints)
  );

  const stick = new THREE.Group();
  stick.position.set(0.34, 0.28, 0);
  boom.add(stick);
  stick.add(
    new Sculpture()
      .box([0.08, 0.36, 0.08], pal.accent, { ...gloss, at: [0.07, -0.13, 0], turn: [0, 0, 0.35], bevel: 0.03 })
      .build(disposal, paints)
  );

  const bucket = new THREE.Group();
  bucket.position.set(0.14, -0.28, 0);
  stick.add(bucket);
  const scoop = new Sculpture().box([0.17, 0.14, 0.22], pal.secondary, { ...gloss, at: [0.03, -0.04, 0], turn: [0, 0, -0.3], bevel: 0.045 });
  for (const z of [-0.075, 0, 0.075])
    scoop.box([0.07, 0.024, 0.032], '#D8DEE2', { at: [0.12, -0.115, z], turn: [0, 0, -0.5], tiny: true });
  bucket.add(scoop.build(disposal, paints));

  skipTaps(group);
  return { group, cab, boom, stick, bucket, beacon };
}
