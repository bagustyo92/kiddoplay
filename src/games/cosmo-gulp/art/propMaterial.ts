import * as THREE from 'three';
import { ACCENT_PALETTE } from '../catalog';
import { getPropAtlas } from './atlas';

/**
 * Draw order that makes the hole a real opening without a stencil buffer:
 * pit and props first, then an invisible disc that only writes depth, then the ground, which the
 * disc blocks inside the opening. Things below street level are cut off by the rim.
 */
export const RENDER_ORDER = {
  PIT: -40,
  PROPS: -30,
  HOLE_MASK: -20,
  GROUND: -10,
  SKY: 0,
  /** Transparent layers, lowest first. */
  SHADOW: 1,
  GROUND_FX: 2,
  RIM: 3,
  PARTICLES: 5,
  POPUPS: 8,
} as const;

/**
 * The one material for every prop. Works on a BatchedMesh whose per-instance colour holds
 * rgb = main colour (linear) and a = index into ACCENT_PALETTE.
 *
 * Models have no underside, to save triangles. Pass `tumbling` for things that tip into the hole,
 * so their open base shows the inside instead of a gap.
 */
export function createPropMaterial(tumbling = false): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    map: getPropAtlas(),
    vertexColors: true,
    side: tumbling ? THREE.DoubleSide : THREE.FrontSide,
  });
  const accents = { value: ACCENT_PALETTE.map((hex) => new THREE.Color(hex)) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAccents = accents;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float paint;\nuniform vec3 uAccents[${ACCENT_PALETTE.length}];`)
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
        #ifdef USE_BATCHING_COLOR
          vec4 tint = getBatchingColor(getIndirectIndex(gl_DrawID));
          if (paint > 1.5) vColor.rgb *= uAccents[int(tint.a + 0.5)];
          else if (paint > 0.5) vColor.rgb *= tint.rgb;
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => 'cosmo-gulp-prop';
  return mat;
}
