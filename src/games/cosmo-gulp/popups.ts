import * as THREE from 'three';
import { RENDER_ORDER } from './art/propMaterial';
import { FX_CELL, fxCellRect, fxWordRect, getFxSheet, srgb, type DisposalRegistry, type FxWord, type SheetRect } from './assets';

const MAX_POPUPS = 14;
const MAX_GLYPHS = 6;
const CAPACITY = MAX_POPUPS * MAX_GLYPHS;
/** Bites closer together than this add up in one number. */
const MERGE_SEC = 0.38;
/** Marks the popup that shows a needed level. Ring ids start at 0. */
const NEED_OWNER = -2;

interface Popup {
  live: boolean;
  age: number;
  life: number;
  /** Seconds since the last merge, drives the bounce. */
  beat: number;
  x: number;
  y: number;
  z: number;
  px: number;
  tint: THREE.Vector3;
  /** Points shown, or 0 for a word. */
  points: number;
  word: FxWord | null;
  /** Ring a word belongs to. */
  owner: number;
  /** Extra height in pixels, so two words of one hole sit above each other. */
  lift: number;
}

/** Numbers and words that jump out of the city. One draw call; letters upload only when a text changes. */
export class PopupLayer {
  private readonly slots: Popup[];
  private readonly at = Array.from({ length: MAX_POPUPS }, () => new THREE.Vector4());
  private readonly look = Array.from({ length: MAX_POPUPS }, () => new THREE.Vector4());
  private readonly glyphs: THREE.InstancedInterleavedBuffer;
  private readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly tints = new Map<number, THREE.Vector3>();

  constructor(scene: THREE.Scene, registry: DisposalRegistry) {
    this.slots = Array.from({ length: MAX_POPUPS }, () => ({
      live: false, age: 0, life: 1, beat: 0, x: 0, y: 0, z: 0, px: 30, tint: new THREE.Vector3(1, 1, 1), points: 0, word: null, owner: -1, lift: 0,
    }));
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.glyphs = new THREE.InstancedInterleavedBuffer(new Float32Array(CAPACITY * 8), 8);
    this.glyphs.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('place', new THREE.InterleavedBufferAttribute(this.glyphs, 4, 0));
    geo.setAttribute('cell', new THREE.InterleavedBufferAttribute(this.glyphs, 4, 4));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true,
      uniforms: { uAt: { value: this.at }, uLook: { value: this.look }, uSheet: { value: getFxSheet() } },
      vertexShader: /* glsl */ `
        attribute vec4 place; // slot, offset, width, used
        attribute vec4 cell;
        uniform vec4 uAt[${MAX_POPUPS}];
        uniform vec4 uLook[${MAX_POPUPS}];
        varying vec2 vUv;
        varying vec4 vTint;
        void main() {
          int slot = int(place.x + 0.5);
          vec4 at = uAt[slot], look = uLook[slot];
          vec4 mv = viewMatrix * vec4(at.xyz, 1.0);
          mv.xy += vec2(position.x * place.z + place.y, position.y) * at.w * place.w;
          vUv = cell.xy + vec2(position.x + 0.5, 0.5 - position.y) * cell.zw;
          vTint = look;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSheet;
        varying vec2 vUv;
        varying vec4 vTint;
        void main() { vec4 t = texture2D(uSheet, vUv); gl_FragColor = vec4(t.rgb * vTint.rgb, t.a) * vTint.a; }`,
    });
    this.mesh = new THREE.Mesh(registry.trackGeo(geo), registry.trackMat(mat));
    this.mesh.renderOrder = RENDER_ORDER.POPUPS;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  private tint(hex: number): THREE.Vector3 {
    let t = this.tints.get(hex);
    if (!t) this.tints.set(hex, (t = srgb(hex)));
    return t;
  }

  private claim(): number {
    let best = 0, oldest = -1;
    for (let i = 0; i < MAX_POPUPS; i++) {
      const p = this.slots[i];
      if (!p.live) return i;
      if (p.age / p.life > oldest) { oldest = p.age / p.life; best = i; }
    }
    return best;
  }

  private write(slot: number, parts: ReadonlyArray<SheetRect>): void {
    const data = this.glyphs.array as Float32Array;
    const total = parts.reduce((n, r) => n + r.advance, 0);
    let pen = -total / 2;
    for (let g = 0; g < MAX_GLYPHS; g++) {
      const o = (slot * MAX_GLYPHS + g) * 8, r = parts[g];
      if (!r) { data[o + 3] = 0; continue; }
      const width = r.du / r.dv;
      data.set([slot, pen + r.advance / 2, width, 1, r.u, r.v, r.du, r.dv], o);
      pen += r.advance;
    }
    if (this.mesh.visible) this.glyphs.addUpdateRange(slot * MAX_GLYPHS * 8, MAX_GLYPHS * 8);
    this.glyphs.needsUpdate = true;
  }

  /** Points for a bite. Quick bites add up in the number already on screen. */
  points(x: number, z: number, amount: number, hex: number, px: number): void {
    const value = Math.round(amount);
    if (value <= 0) return;
    let slot = this.slots.findIndex((p) => p.live && p.points > 0 && p.beat < MERGE_SEC && p.age < 1.6);
    const merging = slot >= 0;
    if (!merging) slot = this.claim();
    const p = this.slots[slot];
    if (merging) {
      p.points += value;
      p.life = p.age + 0.8;
      p.px = Math.min(46, Math.max(p.px, px) + 1);
    } else {
      Object.assign(p, { live: true, age: 0, life: 0.85, points: value, word: null, owner: -1, lift: 0, px });
    }
    p.beat = 0;
    p.x = x; p.z = z; p.y = 1;
    p.tint.copy(this.tint(hex));
    const text = String(Math.min(99999, p.points));
    this.write(slot, [fxCellRect(FX_CELL.PLUS), ...Array.from(text, (ch) => fxCellRect(Number(ch)))]);
  }

  /** The level a too-big thing asks for. Only one is on screen at a time. */
  need(x: number, z: number, level: number, hex: number): void {
    const old = this.slots.findIndex((p) => p.live && p.owner === NEED_OWNER);
    const slot = old >= 0 ? old : this.claim(), p = this.slots[slot];
    Object.assign(p, { live: true, age: 0, life: 1.05, beat: 0, x, y: 1, z, px: 32, points: 0, word: null, owner: NEED_OWNER, lift: 0 });
    p.tint.copy(this.tint(hex));
    this.write(slot, [fxCellRect(FX_CELL.LV), ...Array.from(String(level), (ch) => fxCellRect(Number(ch)))]);
  }

  /** A hole shows each word once: saying it again bounces the one on screen. */
  word(owner: number, x: number, z: number, y: number, text: FxWord, hex: number, px: number): void {
    const again = this.slots.find((p) => p.live && p.word === text && p.owner === owner);
    if (again) {
      Object.assign(again, { life: again.age + 1.1, beat: 0, x, y, z });
      return;
    }
    const other = this.slots.find((p) => p.live && p.word !== null && p.owner === owner);
    const slot = this.claim(), p = this.slots[slot];
    const lift = other && other !== p && other.lift === 0 ? (other.px + px) * 0.8 : 0;
    Object.assign(p, { live: true, age: 0, life: 1.25, beat: 0, x, y, z, px, points: 0, word: text, owner, lift });
    p.tint.copy(this.tint(hex));
    this.write(slot, [fxWordRect(text)]);
  }

  update(dt: number, unitsPerPx: number, reducedMotion: boolean): void {
    let any = false;
    for (let i = 0; i < MAX_POPUPS; i++) {
      const p = this.slots[i];
      if (p.live) {
        p.age += dt;
        p.beat += dt;
        if (p.age >= p.life) p.live = false;
      }
      if (!p.live) { this.at[i].w = 0; continue; }
      any = true;
      const t = p.age / p.life, b = Math.min(1, p.beat / 0.22);
      // Overshoots once, then settles.
      const pop = reducedMotion ? 1 : p.age > p.beat + 0.01 ? 1 + 0.28 * (1 - b) : b * (1 + 0.5 * Math.sin(b * Math.PI));
      // Points stay beside the hole. Words climb above it, so the two never cross.
      const rise = p.points > 0 ? (reducedMotion ? 0 : 16 * t) : reducedMotion ? 26 : 26 + 40 * (1 - (1 - t) ** 2);
      this.at[i].set(p.x, p.y + (rise + p.lift) * unitsPerPx, p.z, p.px * 1.55 * unitsPerPx * Math.max(0.01, pop));
      this.look[i].set(p.tint.x, p.tint.y, p.tint.z, 1 - Math.max(0, (t - 0.72) / 0.28));
    }
    this.mesh.visible = any;
    this.mesh.geometry.instanceCount = CAPACITY;
  }
}
