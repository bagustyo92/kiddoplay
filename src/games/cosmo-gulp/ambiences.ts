import * as THREE from 'three';
import { RENDER_ORDER } from './art/propMaterial';
import { FX_CELL, fxCellRect, getFxSheet, srgb, type DisposalRegistry } from './assets';
import type { ChapterDef } from './types';

interface Mood {
  /** Also the fog colour, so the edge of town melts into the sky. */
  sky: number;
  key: number;
  keyPower: number;
  fillSky: number;
  fillGround: number;
  fillPower: number;
  shadow: number;
  shadowPower: number;
}

interface AmbienceStyle {
  light: Mood;
  dark: Mood;
  mote: { cell: number; tints: readonly number[]; size: number; drift: readonly [number, number, number]; count: number };
  /** Patches of cloud shade sliding over the streets. */
  clouds: number;
}

/** Warm key and cool fill on every chapter, so each facet of a toy gets its own tone. */
const STYLES: Record<ChapterDef['ambienceId'], AmbienceStyle> = {
  morning: {
    light: { sky: 0xbfe4f2, key: 0xffe9c4, keyPower: 2.5, fillSky: 0xd3e8ff, fillGround: 0xb8ad8c, fillPower: 1.75, shadow: 0x17384a, shadowPower: 0.34 },
    dark: { sky: 0x1d3040, key: 0xffd9a0, keyPower: 1.15, fillSky: 0x7f9fc8, fillGround: 0x5a4c44, fillPower: 1.2, shadow: 0x050d14, shadowPower: 0.42 },
    mote: { cell: FX_CELL.SEED, tints: [0xffffff, 0xfff3d1], size: 0.2, drift: [0.8, -0.12, 0.35], count: 22 },
    clouds: 3,
  },
  sunset: {
    light: { sky: 0xf6d6a6, key: 0xffd49a, keyPower: 2.6, fillSky: 0xd9dcf5, fillGround: 0xc09a68, fillPower: 1.6, shadow: 0x43301f, shadowPower: 0.34 },
    dark: { sky: 0x33272c, key: 0xffbf7d, keyPower: 1.15, fillSky: 0x8c8fc0, fillGround: 0x5b4636, fillPower: 1.15, shadow: 0x120b0a, shadowPower: 0.42 },
    mote: { cell: FX_CELL.PETAL, tints: [0xffd766, 0xf2a94b], size: 0.24, drift: [1.1, -0.3, 0.3], count: 26 },
    clouds: 0,
  },
  tropical: {
    light: { sky: 0xb7ecf5, key: 0xfff0cf, keyPower: 2.55, fillSky: 0xc9ecff, fillGround: 0xd1bd8f, fillPower: 1.75, shadow: 0x1d4550, shadowPower: 0.3 },
    dark: { sky: 0x17323c, key: 0xffdcae, keyPower: 1.1, fillSky: 0x74a8c4, fillGround: 0x57503f, fillPower: 1.2, shadow: 0x040f14, shadowPower: 0.42 },
    mote: { cell: FX_CELL.BUBBLE, tints: [0xffffff, 0xd8f7ff], size: 0.26, drift: [0.5, 0.28, -0.2], count: 24 },
    clouds: 0,
  },
  twilight: {
    light: { sky: 0x8d6b98, key: 0xffd9b8, keyPower: 2.2, fillSky: 0xc4b6f2, fillGround: 0x8a5f7c, fillPower: 1.75, shadow: 0x24163a, shadowPower: 0.38 },
    dark: { sky: 0x2a2140, key: 0xffc79c, keyPower: 1.15, fillSky: 0x8a7cc4, fillGround: 0x4c3652, fillPower: 1.25, shadow: 0x0a0614, shadowPower: 0.45 },
    mote: { cell: FX_CELL.CONFETTI, tints: [0xffc745, 0xf27a9c, 0x5cd9c0], size: 0.2, drift: [0.6, -0.5, 0.3], count: 28 },
    clouds: 0,
  },
  aurora: {
    light: { sky: 0x2f5872, key: 0xffe2bd, keyPower: 2.1, fillSky: 0x9fd8ee, fillGround: 0x3f5a70, fillPower: 1.75, shadow: 0x07131f, shadowPower: 0.42 },
    dark: { sky: 0x122230, key: 0xffd2a3, keyPower: 1.2, fillSky: 0x6fb3cf, fillGround: 0x2c3e4e, fillPower: 1.25, shadow: 0x03080d, shadowPower: 0.5 },
    mote: { cell: FX_CELL.SPARK, tints: [0x9ff5ea, 0xffe9a3], size: 0.2, drift: [0.25, 0.3, 0.12], count: 30 },
    clouds: 0,
  },
};

/** Camera-following box the motes wrap around in, world units. */
const MOTE_BOX = new THREE.Vector3(46, 13, 46);
const CLOUD_SPAN = 90;

/** Light, sky colour, fog and drifting motes of one chapter. Nothing here uploads after the first frame. */
export class ChapterAmbience {
  private readonly style: AmbienceStyle;
  private readonly key = new THREE.DirectionalLight();
  private readonly fill = new THREE.HemisphereLight();
  private readonly fog = new THREE.Fog(0xffffff, 60, 160);
  private readonly sky = new THREE.Color();
  private readonly motes: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly clouds: THREE.Mesh<THREE.InstancedBufferGeometry> | null;
  private readonly uniforms = {
    uTime: { value: 0 },
    uFocus: { value: new THREE.Vector3() },
    uBox: { value: MOTE_BOX.clone() },
    uSize: { value: 1 },
    uGlow: { value: 0.85 },
    uSheet: { value: getFxSheet() },
    uCell: { value: new THREE.Vector4() },
    uDrift: { value: new THREE.Vector3() },
    uShade: { value: new THREE.Vector4() },
  };
  private trimmed = false;
  private calm = false;

  constructor(scene: THREE.Scene, chapter: ChapterDef, isDark: boolean, registry: DisposalRegistry) {
    const style = (this.style = STYLES[chapter.ambienceId]);
    // Upper left and a little in front: roofs brightest, left faces warm, right faces cool.
    this.key.position.set(-6, 10, 5.5);
    scene.add(this.key, this.fill);
    scene.background = this.sky;
    scene.fog = this.fog;

    const { mote } = style, rect = fxCellRect(mote.cell);
    this.uniforms.uCell.value.set(rect.u, rect.v, rect.du, rect.dv);
    this.uniforms.uDrift.value.set(...mote.drift);
    const quad = (n: number): THREE.InstancedBufferGeometry => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.instanceCount = n;
      return registry.trackGeo(g);
    };
    const geo = quad(mote.count), seeds: number[] = [], tints: number[] = [];
    for (let i = 0; i < mote.count; i++) {
      // Golden-ratio steps spread the motes without clumps.
      seeds.push((i * 0.618) % 1, (i * 0.414 + 0.2) % 1, (i * 0.755 + 0.4) % 1, i * 1.7);
      const c = srgb(mote.tints[i % mote.tints.length]);
      tints.push(c.x, c.y, c.z);
    }
    geo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 4));
    geo.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(tints), 3));
    this.motes = new THREE.Mesh(geo, registry.trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        attribute vec3 tint;
        uniform float uTime, uSize, uGlow;
        uniform vec3 uFocus, uBox, uDrift;
        uniform vec4 uCell;
        varying vec2 vUv;
        varying vec4 vTint;
        void main() {
          vec3 p = seed.xyz * uBox + uDrift * uTime + vec3(sin(uTime * 0.7 + seed.w), sin(uTime * 0.9 + seed.w * 2.0) * 0.5, 0.0) * 0.6;
          vec3 origin = vec3(uFocus.x, 0.0, uFocus.z) - vec3(uBox.x, 0.0, uBox.z) * 0.5;
          vec3 q = mod(p - origin, uBox);
          // Fades out at the faces of the box so wrapping is never seen.
          vec3 edge = smoothstep(vec3(0.0), vec3(0.14), q / uBox) * (1.0 - smoothstep(vec3(0.86), vec3(1.0), q / uBox));
          vTint = vec4(tint, edge.x * edge.y * edge.z * uGlow);
          vec4 mv = viewMatrix * vec4(origin + q + vec3(0.0, 0.8, 0.0), 1.0);
          float a = sin(uTime * 0.8 + seed.w) * 0.7;
          mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * uSize;
          vUv = uCell.xy + (vec2(position.x, -position.y) * 0.5 + 0.5) * uCell.zw;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSheet;
        varying vec2 vUv;
        varying vec4 vTint;
        void main() { vec4 t = texture2D(uSheet, vUv); gl_FragColor = vec4(t.rgb * vTint.rgb, t.a) * vTint.a; }`,
    })));
    this.motes.renderOrder = RENDER_ORDER.PARTICLES;
    this.motes.frustumCulled = false;
    scene.add(this.motes);

    this.clouds = style.clouds > 0 ? new THREE.Mesh(quad(style.clouds), registry.trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uFocus;
        varying vec2 vP;
        void main() {
          float i = float(gl_InstanceID);
          vec2 span = vec2(${CLOUD_SPAN.toFixed(1)});
          vec2 at = vec2(i * 37.0 + uTime * (1.3 + i * 0.25), i * 53.0 + uTime * 0.45);
          at = mod(at - uFocus.xz + span * 0.5, span) - span * 0.5 + uFocus.xz;
          vP = position.xy;
          vec2 g = at + position.xy * vec2(11.0 + i * 2.0, 7.0 + i);
          gl_Position = projectionMatrix * viewMatrix * vec4(g.x, 0.019, -g.y + 2.0 * at.y, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec4 uShade;
        varying vec2 vP;
        float lump(vec2 c, float r) { return 1.0 - smoothstep(r * 0.55, r, length(vP - c)); }
        void main() {
          float a = max(max(lump(vec2(-0.42, -0.1), 0.56), lump(vec2(0.4, -0.12), 0.58)), lump(vec2(0.0, 0.24), 0.7));
          gl_FragColor = vec4(uShade.rgb, a * uShade.a * 0.42);
        }`,
    }))) : null;
    if (this.clouds) {
      this.clouds.renderOrder = RENDER_ORDER.SHADOW;
      this.clouds.frustumCulled = false;
      scene.add(this.clouds);
    }
    this.setDark(isDark);
  }

  mood(isDark: boolean): Readonly<Mood> {
    return isDark ? this.style.dark : this.style.light;
  }

  setDark(isDark: boolean): void {
    const m = this.mood(isDark);
    this.sky.setHex(m.sky);
    this.fog.color.setHex(m.sky);
    this.key.color.setHex(m.key);
    this.key.intensity = m.keyPower;
    this.fill.color.setHex(m.fillSky);
    this.fill.groundColor.setHex(m.fillGround);
    this.fill.intensity = m.fillPower;
    const s = srgb(m.shadow);
    this.uniforms.uShade.value.set(s.x, s.y, s.z, m.shadowPower);
    this.uniforms.uGlow.value = isDark ? 0.55 : 0.85;
  }

  /** First thing to go when a device struggles. */
  setTrimmed(on: boolean): void {
    this.trimmed = on;
    this.refresh();
  }

  setCalm(on: boolean): void {
    this.calm = on;
    this.refresh();
  }

  private refresh(): void {
    this.motes.visible = !this.trimmed && !this.calm;
    if (this.clouds) this.clouds.visible = !this.trimmed;
  }

  update(time: number, focusX: number, focusZ: number, distance: number): void {
    const u = this.uniforms, zoom = distance / 30;
    u.uTime.value = this.calm ? 40 : time;
    u.uFocus.value.set(focusX, 0, focusZ);
    u.uBox.value.set(MOTE_BOX.x * zoom, MOTE_BOX.y * Math.sqrt(zoom), MOTE_BOX.z * zoom);
    u.uSize.value = this.style.mote.size * Math.sqrt(zoom);
    this.fog.near = distance * 1.35;
    this.fog.far = distance * 3.1;
  }
}
