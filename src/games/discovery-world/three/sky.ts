import * as THREE from 'three';
import { followTheme, Sculpture, skipTaps, type ToyPaints } from './craft';
import { addStarField } from './props';
import { createSkyDomeTexture, type DisposalRegistry } from './shared';

/** Painted backdrop for the outdoor worlds: a warm day, or a starry evening in the bedtime theme. */
export function buildToySky(
  scene: THREE.Scene,
  disposal: DisposalRegistry,
  paints: ToyPaints,
  radius: number,
  fog: THREE.Fog | THREE.FogExp2
): void {
  const material = disposal.trackMat(new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }));
  const dome = new THREE.Mesh(disposal.trackGeo(new THREE.SphereGeometry(radius, 16, 10)), material);
  dome.renderOrder = -1;
  scene.fog = fog;
  const starry = new Sculpture();
  addStarField(starry, radius * 0.95, 260);
  const stars = starry.build(disposal, paints);
  scene.add(skipTaps(dome), stars);
  const skies: Partial<Record<'day' | 'night', THREE.Texture>> = {};
  followTheme(disposal, (night) => {
    const time = night ? 'night' : 'day';
    skies[time] ??= disposal.trackTex(
      night
        ? createSkyDomeTexture('#101735', '#26325F', '#5B4C78')
        : createSkyDomeTexture('#5FB4DC', '#B5E0EF', '#FCEFD6')
    );
    stars.visible = night;
    if (!material.map) material.needsUpdate = true;
    material.map = skies[time]!;
    fog.color.set(night ? '#2C3866' : '#DDF0F4');
  });
}
