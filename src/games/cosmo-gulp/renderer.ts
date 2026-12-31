import * as THREE from 'three';
import { ChapterAmbience } from './ambiences';
import { buildCityGround, type CityGround } from './art/ground';
import { RENDER_ORDER } from './art/propMaterial';
import { DisposalRegistry, FX_CELL, FX_WORD, getFxSheet, srgb } from './assets';
import { COSMO_GULP_CHAPTER_BY_ID, COSMO_GULP_TRAILS, HOLE_LEVELS, getCosmeticById } from './catalog';
import { HOLE_DIVE_SEC, HoleSet, type HoleFrame } from './models';
import { PopupLayer } from './popups';
import { PropBatches, type PropView } from './propBatches';
import type {
  AlienRingEntity,
  CosmoGulpBurstId,
  CosmoGulpEvent,
  CosmoGulpState,
  CosmoGulpTrailId,
  WorldViewBounds,
} from './types';

export interface RendererStats {
  drawCalls: number;
  triangles: number;
  pixelRatio: number;
  fps: number;
  /** Buffer and texture uploads of the last frame, and their size. */
  uploads: number;
  uploadBytes: number;
}

/* ---- Particles and ripples ---- */

const MAX_BITS = 180;
const MAX_RIPPLES = 18;
const BIT_FLOATS = 16;
const RIPPLE_FLOATS = 12;
const CONFETTI = [0xe64a3b, 0xffc83d, 0x38c9c0, 0xf27a9c, 0x52c46e, 0xff8a47];
const PIXEL_PALETTE = [0x38d9cf, 0xff9f38, 0x7ce677, 0xffd34d];
const VOLT_PALETTE = [0xffe14d, 0x63e5ff, 0xffffff];
const NOVA_PALETTE = [0xf26b9e, 0xffe066, 0x42d4ca, 0xa78bfa, 0x7ce677];
const GOLD = 0xffd34d;
const TEAL = 0x5ce0dc;

interface BitSpec {
  cell: number;
  color: number;
  size: number;
  life: number;
  /** Outward speed and upward speed. */
  out: number;
  up: number;
  gravity: number;
  grow?: number;
  spin?: number;
}

/**
 * Burst particles and ground ripples. The GPU works out every flight path from its launch values,
 * so a burst costs one small upload when it starts and nothing afterwards.
 */
class FxPool {
  private readonly bits = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX_BITS * BIT_FLOATS), BIT_FLOATS);
  private readonly rings = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX_RIPPLES * RIPPLE_FLOATS), RIPPLE_FLOATS);
  private readonly bitMesh: THREE.Mesh;
  private readonly ringMesh: THREE.Mesh;
  private readonly time = { value: 0 };
  private bitCursor = 0;
  private ringCursor = 0;
  private bitsUntil = -1;
  private ringsUntil = -1;
  private readonly tones = new Map<number, THREE.Vector3>();
  ripplesOff = false;

  constructor(scene: THREE.Scene, registry: DisposalRegistry) {
    const attribute = (b: THREE.InstancedInterleavedBuffer, o: number): THREE.InterleavedBufferAttribute => new THREE.InterleavedBufferAttribute(b, 4, o);
    for (const b of [this.bits, this.rings]) b.setUsage(THREE.DynamicDrawUsage);

    const quad = new THREE.InstancedBufferGeometry();
    quad.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    ['aFrom', 'aGo', 'aLook', 'aTint'].forEach((name, i) => quad.setAttribute(name, attribute(this.bits, i * 4)));
    quad.instanceCount = MAX_BITS;
    this.bitMesh = new THREE.Mesh(registry.trackGeo(quad), registry.trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: { uTime: this.time, uSheet: { value: getFxSheet() } },
      vertexShader: /* glsl */ `
        attribute vec4 aFrom; // position, launch time
        attribute vec4 aGo;   // velocity, life
        attribute vec4 aLook; // size, growth, spin, cell
        attribute vec4 aTint; // colour, gravity
        uniform float uTime;
        varying vec2 vUv;
        varying vec4 vTint;
        void main() {
          float age = uTime - aFrom.w, t = age / max(aGo.w, 0.001);
          float on = step(0.0, age) * step(t, 1.0) * step(0.001, aGo.w);
          vec3 p = aFrom.xyz + aGo.xyz * age;
          p.y = max(0.12, p.y - 0.5 * aTint.w * age * age);
          float s = (aLook.x + aLook.y * t) * (1.0 - t * t * 0.75) * on;
          float a = aFrom.x * 3.0 + aLook.z * age;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s;
          vUv = (vec2(mod(aLook.w, 8.0), floor(aLook.w / 8.0)) + vec2(position.x + 0.5, 0.5 - position.y)) / 8.0;
          vTint = vec4(aTint.rgb, 1.0 - smoothstep(0.75, 1.0, t));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSheet;
        varying vec2 vUv;
        varying vec4 vTint;
        void main() { vec4 t = texture2D(uSheet, vUv); gl_FragColor = vec4(t.rgb * vTint.rgb, t.a) * vTint.a; }`,
    })));
    this.bitMesh.renderOrder = RENDER_ORDER.PARTICLES;

    const N = 40, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      pos.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a));
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const band = new THREE.InstancedBufferGeometry();
    band.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    band.setIndex(idx);
    ['aAt', 'aSpan', 'aTint'].forEach((name, i) => band.setAttribute(name, attribute(this.rings, i * 4)));
    band.instanceCount = MAX_RIPPLES;
    this.ringMesh = new THREE.Mesh(registry.trackGeo(band), registry.trackMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: this.time },
      vertexShader: /* glsl */ `
        attribute vec4 aAt;   // x, z, start, life
        attribute vec4 aSpan; // from radius, to radius, width
        attribute vec4 aTint;
        uniform float uTime;
        varying vec4 vTint;
        varying float vSide;
        void main() {
          float t = (uTime - aAt.z) / max(aAt.w, 0.001);
          float on = step(0.0, t) * step(t, 1.0) * step(0.001, aAt.w), ease = 1.0 - (1.0 - t) * (1.0 - t);
          float r = mix(aSpan.x, aSpan.y, ease) + (position.y - 0.5) * aSpan.z * (1.0 - t * 0.6);
          vTint = vec4(aTint.rgb, aTint.a * (1.0 - t * t));
          vSide = position.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(aAt.x + position.x * r * on, 0.022, aAt.y + position.z * r * on, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vTint;
        varying float vSide;
        void main() { gl_FragColor = vec4(vTint.rgb, vTint.a * smoothstep(0.0, 0.3, vSide) * (1.0 - smoothstep(0.7, 1.0, vSide))); }`,
    })));
    this.ringMesh.renderOrder = RENDER_ORDER.GROUND_FX;
    for (const m of [this.bitMesh, this.ringMesh]) { m.frustumCulled = false; m.visible = false; }
    scene.add(this.bitMesh, this.ringMesh);
  }

  private tone(hex: number): THREE.Vector3 {
    let v = this.tones.get(hex);
    if (!v) this.tones.set(hex, (v = srgb(hex)));
    return v;
  }

  private send(buffer: THREE.InstancedInterleavedBuffer, slot: number, stride: number, live: boolean, values: number[]): void {
    (buffer.array as Float32Array).set(values, slot * stride);
    if (live) buffer.addUpdateRange(slot * stride, stride);
    buffer.needsUpdate = true;
  }

  bit(x: number, y: number, z: number, vx: number, vz: number, s: BitSpec): void {
    const now = this.time.value, c = this.tone(s.color);
    this.send(this.bits, this.bitCursor, BIT_FLOATS, this.bitMesh.visible, [
      x, y, z, now, vx, s.up, vz, s.life, s.size, s.grow ?? 0, s.spin ?? 0, s.cell, c.x, c.y, c.z, s.gravity,
    ]);
    this.bitCursor = (this.bitCursor + 1) % MAX_BITS;
    this.bitsUntil = Math.max(this.bitsUntil, now + s.life);
  }

  burst(x: number, y: number, z: number, count: number, radius: number, s: BitSpec, colors?: readonly number[]): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + this.bitCursor, k = 0.75 + ((i * 7) % 5) * 0.12;
      const cx = Math.cos(a), cz = Math.sin(a);
      this.bit(x + cx * radius, y, z + cz * radius, cx * s.out * k, cz * s.out * k, {
        ...s, color: colors ? colors[i % colors.length] : s.color, up: s.up * k, spin: (s.spin ?? 0) * (i % 2 ? 1 : -1),
      });
    }
  }

  ripple(x: number, z: number, from: number, to: number, life: number, hex: number, width: number, alpha = 0.8): void {
    if (this.ripplesOff) return;
    const now = this.time.value, c = this.tone(hex);
    this.send(this.rings, this.ringCursor, RIPPLE_FLOATS, this.ringMesh.visible, [x, z, now, life, from, to, width, 0, c.x, c.y, c.z, alpha]);
    this.ringCursor = (this.ringCursor + 1) % MAX_RIPPLES;
    this.ringsUntil = Math.max(this.ringsUntil, now + life);
  }

  update(time: number): void {
    this.time.value = time;
    this.bitMesh.visible = time < this.bitsUntil;
    this.ringMesh.visible = time < this.ringsUntil;
  }
}

/* ---- Trails ---- */

const TRAIL_CELL: Record<CosmoGulpTrailId, { cell: number; size: number; up: number; gravity: number; spin: number }> = {
  'teal-ripple': { cell: FX_CELL.RINGLET, size: 0.42, up: 0.7, gravity: 0, spin: 0 },
  'solar-spark': { cell: FX_CELL.SPARK, size: 0.46, up: 1.6, gravity: 2, spin: 3 },
  'meadow-petals': { cell: FX_CELL.PETAL, size: 0.36, up: 1.5, gravity: 2.2, spin: 4 },
  'ocean-bubbles': { cell: FX_CELL.BUBBLE, size: 0.44, up: 1.2, gravity: -0.4, spin: 0 },
  'confetti-twist': { cell: FX_CELL.CONFETTI, size: 0.36, up: 2, gravity: 4, spin: 7 },
  'starlight-comet': { cell: FX_CELL.STAR, size: 0.42, up: 1.1, gravity: 0.6, spin: 2 },
};

/* ---- Pixel budget ---- */

const MAX_RATIO = 2.5;
const BUDGET_COARSE = 3.2e6;
const BUDGET_FINE = 5.2e6;
const FLOOR_RATIO = 1.5;
const SLOW_FRAME = 1 / 48;
const STEADY_FRAME = 1 / 56;
const STEP_UP_SEC = 10;

/** Keeps the picture as sharp as the device can afford. Decoration goes before pixels. */
class Resolution {
  ratio = 1;
  trimmed = false;
  fps = 60;
  private top = 1;
  private floor = 1;
  private smooth = 1 / 60;
  private slow = 0;
  private steady = 0;
  /** Doubles after a step up that did not hold, so the picture never pumps. */
  private patience = STEP_UP_SEC;
  private sinceUp = 1e9;

  fit(width: number, height: number): void {
    const device = window.devicePixelRatio || 1;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const wasTop = this.ratio >= this.top - 0.001;
    this.top = Math.min(device, MAX_RATIO, Math.sqrt((coarse ? BUDGET_COARSE : BUDGET_FINE) / Math.max(1, width * height)));
    this.floor = Math.min(this.top, device >= FLOOR_RATIO ? FLOOR_RATIO : 1);
    this.ratio = wasTop ? this.top : THREE.MathUtils.clamp(this.ratio, this.floor, this.top);
  }

  /** Returns true when the ratio changed. */
  measure(sec: number): boolean {
    // A longer gap is a hidden tab or a breakpoint, not a slow device.
    if (sec <= 0 || sec > 0.25) return false;
    this.smooth += (sec - this.smooth) * 0.06;
    this.fps = Math.round(1 / this.smooth);
    this.sinceUp += sec;
    if (this.smooth > SLOW_FRAME) {
      this.steady = 0;
      this.slow += sec;
      if (this.slow < 1.4) return false;
      this.slow = 0;
      if (this.sinceUp < 8) this.patience = Math.min(120, this.patience * 2);
      if (!this.trimmed) { this.trimmed = true; return false; }
      if (this.ratio <= this.floor + 0.001) return false;
      this.ratio = Math.max(this.floor, this.ratio * 0.84);
      return true;
    }
    this.slow = Math.max(0, this.slow - sec);
    this.steady = this.smooth < STEADY_FRAME ? this.steady + sec : 0;
    if (this.steady < this.patience) return false;
    this.steady = 0;
    if (this.ratio < this.top - 0.001) {
      this.ratio = Math.min(this.top, this.ratio / 0.84);
      this.sinceUp = 0;
      return true;
    }
    if (this.trimmed) { this.trimmed = false; this.sinceUp = 0; }
    return false;
  }
}

/* ---- Camera ---- */

const FOV = 36;
const HALF_TAN = Math.tan((FOV / 2) * (Math.PI / 180));
/** How far below the middle of the screen the hole sits, as a share of half the height. */
const HOLE_DROP = 0.13;

/** Critically damped follow: no overshoot, same result at any frame rate. */
function follow(state: { v: number; s: number }, target: number, smoothTime: number, dt: number): void {
  if (dt <= 0) return;
  const w = 2 / smoothTime, x = w * dt, k = Math.exp(-x), d = state.v - target, t = (state.s + w * d) * dt;
  state.s = (state.s - w * t) * k;
  state.v = target + (d + t) * k;
}

class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 2, 400);
  readonly x = { v: 0, s: 0 };
  readonly z = { v: 0, s: 0 };
  private readonly dist = { v: 30, s: 0 };
  private readonly lead = { x: { v: 0, s: 0 }, z: { v: 0, s: 0 } };
  private kick = 0;
  private shake = 0;
  private viewHeight = 1;
  /** Half the city's size. Near its edge the camera stays back, so the street fills the screen and not the fields. */
  half = Infinity;

  get distance(): number { return this.dist.v; }
  get unitsPerPx(): number { return (2 * this.dist.v * HALF_TAN) / this.viewHeight; }

  resize(width: number, height: number): void {
    this.viewHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  punch(zoom: number, shake: number): void {
    this.kick = Math.max(this.kick, zoom);
    this.shake = Math.max(this.shake, shake);
  }

  private get pitch(): number {
    // Warmer 3/4 view so tall facades stay readable even at high levels.
    return THREE.MathUtils.lerp(0.80, 0.90, THREE.MathUtils.clamp((this.dist.v - 24) / 36, 0, 1));
  }

  private holdX(x: number): number {
    const limit = Math.max(0, this.half - this.dist.v * HALF_TAN * this.camera.aspect * 0.5);
    return THREE.MathUtils.clamp(x, -limit, limit);
  }

  private holdZ(z: number): number {
    const limit = Math.max(0, this.half - (this.dist.v * HALF_TAN * 0.4) / Math.sin(this.pitch));
    return THREE.MathUtils.clamp(z, -limit, limit);
  }

  private wanted(radius: number, boost = 1): number {
    // Soft-capped logarithmic curve: unchanged close-up at LV 1, ~33% closer by LV 10.
    const grown = Math.max(1, radius / HOLE_LEVELS[0].radius);
    const g = Math.log1p((grown - 1) * 0.95) / Math.log1p(5.56 * 0.95);
    const deep = 19 + 16 * g;
    const wide = 16.5 + 17.5 * g;
    return (Math.max(deep, wide / this.camera.aspect) / (2 * HALF_TAN)) * boost;
  }

  snap(x: number, z: number, radius: number, boost = 1): void {
    Object.assign(this.dist, { v: this.wanted(radius, boost), s: 0 });
    Object.assign(this.x, { v: this.holdX(x), s: 0 });
    Object.assign(this.z, { v: this.holdZ(z), s: 0 });
    this.place(0, 0);
  }

  update(x: number, z: number, vx: number, vz: number, radius: number, boost: number, dt: number, time: number, calm: boolean): void {
    // Leads by a little more than the follow lags, so the street ahead is always in view.
    follow(this.lead.x, vx * 0.2, 0.45, dt);
    follow(this.lead.z, vz * 0.2, 0.45, dt);
    follow(this.x, this.holdX(x + this.lead.x.v), 0.14, dt);
    follow(this.z, this.holdZ(z + this.lead.z.v), 0.14, dt);
    follow(this.dist, this.wanted(radius, boost), 0.7, dt);
    this.kick = calm ? 0 : Math.max(0, this.kick - dt * 2.4);
    this.shake = calm ? 0 : Math.max(0, this.shake - dt * 1.6);
    const s = this.shake * this.shake * this.unitsPerPx * 26;
    this.place(Math.sin(time * 47) * s, Math.cos(time * 53) * s);
  }

  private place(sx: number, sy: number): void {
    const d = this.dist.v * (1 - Math.sin(Math.min(1, this.kick) * Math.PI) * 0.035);
    const { pitch } = this;
    const ahead = (d * HOLE_DROP * HALF_TAN) / Math.sin(pitch);
    const c = this.camera, x = this.x.v + sx, z = this.z.v - ahead;
    c.position.set(x, Math.sin(pitch) * d + sy, z + Math.cos(pitch) * d);
    c.lookAt(x, sy, z);
    c.near = Math.max(1.5, d * 0.08);
    c.far = d * 4 + 60;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}

/* ---- Renderer ---- */

export class CosmoGulpRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly registry = new DisposalRegistry();
  private readonly view = new FollowCamera();
  private readonly resolution = new Resolution();
  private readonly ambience: ChapterAmbience;
  private readonly ground: CityGround;
  private readonly props: PropBatches;
  private readonly holes: HoleSet;
  private readonly fx: FxPool;
  private readonly popups: PopupLayer;
  private readonly propView: PropView;
  private readonly holeSpot = { x: 0, z: 0, radius: 1 };
  private readonly aimRay = new THREE.Vector3();
  private readonly trailClock = new Map<number, number>();
  /** Bursts that wait for a swallowed hole to reach its eater. */
  private readonly late: Array<{ at: number; ringId: number }> = [];

  private width = 1;
  private height = 1;
  private time = 0;
  private lastNow = 0;
  private surgeClock = 0;
  private feverClock = 0;
  private isDark: boolean;
  private calm: boolean;
  private lost = false;
  private disposed = false;
  private uploads = 0;
  private uploadBytes = 0;
  private readonly stats: RendererStats = { drawCalls: 0, triangles: 0, pixelRatio: 1, fps: 60, uploads: 0, uploadBytes: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    state: CosmoGulpState,
    opts: { isDark?: boolean; reducedMotion?: boolean } = {},
  ) {
    this.isDark = opts.isDark ?? false;
    this.calm = opts.reducedMotion ?? false;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.countUploads(this.renderer.getContext() as WebGL2RenderingContext);

    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);

    const chapter = COSMO_GULP_CHAPTER_BY_ID[state.config.chapterId];
    this.ambience = new ChapterAmbience(this.scene, chapter, this.isDark, this.registry);
    this.ground = buildCityGround(state.plan, chapter, this.registry);
    this.ground.setDark(this.isDark);
    this.scene.add(this.ground.root);
    this.props = new PropBatches(this.scene, state.props, chapter.id, this.registry);
    this.holes = new HoleSet(this.scene, this.registry);
    this.fx = new FxPool(this.scene, this.registry);
    this.popups = new PopupLayer(this.scene, this.registry);
    this.propView = { camera: this.view.camera, viewHeight: 1, hole: this.holeSpot };
    this.applyMood();
    this.ambience.setCalm(this.calm);

    this.resize(canvas.clientWidth || 800, canvas.clientHeight || 450);
    const player = state.rings.find((r) => r.isPlayer) ?? state.rings[0];
    this.view.half = state.plan.half;
    if (player) {
      this.view.snap(player.x, player.z, player.radius);
      Object.assign(this.holeSpot, { x: player.x, z: player.z, radius: player.radius });
    }
  }

  /** Wraps the context's own upload calls, so the number covers three and everything else. */
  private countUploads(gl: WebGL2RenderingContext): void {
    const add = (bytes: number): void => { this.uploads++; this.uploadBytes += bytes; };
    const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
    const wrap = (name: string, size: (a: unknown[]) => number): void => {
      const original = g[name].bind(gl);
      g[name] = (...a: unknown[]) => { add(size(a)); return original(...a); };
    };
    const bytes = (v: unknown): number => (v as ArrayBufferView | null)?.byteLength ?? 0;
    wrap('bufferData', (a) => (typeof a[1] === 'number' ? a[1] : bytes(a[1])));
    wrap('bufferSubData', (a) => (a[4] ? (a[4] as number) * (a[2] as Float32Array).BYTES_PER_ELEMENT : bytes(a[2])));
    const texels: Record<number, number> = { [gl.RED_INTEGER]: 4, [gl.RGBA]: 4 };
    wrap('texSubImage2D', (a) => {
      if (a.length < 9) return 0;
      const perTexel = a[7] === gl.FLOAT ? 16 : texels[a[6] as number] ?? 4;
      return (a[4] as number) * (a[5] as number) * perTexel;
    });
  }

  private readonly onLost = (ev: Event): void => { ev.preventDefault(); this.lost = true; };
  private readonly onRestored = (): void => {
    this.lost = false;
    this.props.invalidate();
    this.holes.invalidate();
  };

  private applyMood(): void {
    const m = this.ambience.mood(this.isDark);
    this.props.setShadow(m.shadow, m.shadowPower);
  }

  setDark(isDark: boolean): void {
    if (this.isDark === isDark) return;
    this.isDark = isDark;
    this.ambience.setDark(isDark);
    this.ground.setDark(isDark);
    this.applyMood();
  }

  setReducedMotion(reduced: boolean): void {
    this.calm = reduced;
    this.ambience.setCalm(reduced);
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.propView.viewHeight = this.height;
    this.view.resize(this.width, this.height);
    this.resolution.fit(this.width, this.height);
    this.applyRatio();
  }

  /** Where a canvas point (CSS px) lands on the ground, measured from the player's hole in hole radii. */
  aim(x: number, y: number): { x: number; z: number } | null {
    if (this.disposed) return null;
    const { camera } = this.view, from = camera.position, hole = this.holeSpot;
    const ray = this.aimRay.set((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(camera).sub(from);
    if (ray.y >= -1e-4) return null;
    const reach = -from.y / ray.y;
    return { x: (from.x + ray.x * reach - hole.x) / hole.radius, z: (from.z + ray.z * reach - hole.z) / hole.radius };
  }

  /** Canvas position (CSS px) of the player's hole. */
  holeOnScreen(): { x: number; y: number } {
    const at = this.aimRay.set(this.holeSpot.x, 0, this.holeSpot.z).project(this.view.camera);
    return { x: ((at.x + 1) / 2) * this.width, y: ((1 - at.y) / 2) * this.height };
  }

  /** World-space visible footprint on y = 0 for off-camera respawn gating. */
  getViewBounds(): WorldViewBounds {
    const { camera } = this.view;
    const from = camera.position;
    const maxReach = Number.isFinite(this.view.half) ? this.view.half * 3 : 240;
    const corners: ReadonlyArray<readonly [number, number]> = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [nx, ny] of corners) {
      this.aimRay.set(nx, ny, 0.5).unproject(camera).sub(from);
      // Clamp slope away from horizontal so horizon corners never explode.
      const ry = Math.min(this.aimRay.y, -0.05);
      const reach = Math.min(maxReach, Math.max(0, -from.y / ry));
      const wx = from.x + this.aimRay.x * reach;
      const wz = from.z + this.aimRay.z * reach;
      if (wx < minX) minX = wx;
      if (wx > maxX) maxX = wx;
      if (wz < minZ) minZ = wz;
      if (wz > maxZ) maxZ = wz;
    }
    return { minX, maxX, minZ, maxZ };
  }

  /** Projects a world point (x, 0.4, z) to CSS pixels and reports if inside the safe viewport. */
  projectToScreen(x: number, z: number): { x: number; y: number; inView: boolean } {
    const ndc = this.aimRay.set(x, 0.4, z).project(this.view.camera);
    const sx = ((ndc.x + 1) / 2) * this.width;
    const sy = ((1 - ndc.y) / 2) * this.height;
    const inView = ndc.z >= -1 && ndc.z < 1 && sx >= 16 && sx <= this.width - 16 && sy >= 16 && sy <= this.height - 16;
    return { x: sx, y: sy, inView };
  }

  private applyRatio(): void {
    this.renderer.setPixelRatio(this.resolution.ratio);
    this.renderer.setSize(this.width, this.height, false);
  }

  /** `alpha` blends the previous and current step; `frameDt` is 0 while paused. */
  render(state: CosmoGulpState, alpha: number, frameDt: number, events: readonly CosmoGulpEvent[]): void {
    if (this.disposed || this.lost) return;
    const now = performance.now();
    if (frameDt > 0 && this.lastNow > 0) {
      if (this.resolution.measure((now - this.lastNow) / 1000)) this.applyRatio();
      this.ambience.setTrimmed(this.resolution.trimmed);
      this.fx.ripplesOff = this.resolution.trimmed;
    }
    this.lastNow = frameDt > 0 ? now : 0;
    const dt = Math.min(0.1, Math.max(0, frameDt));
    this.time += dt;
    this.uploads = 0;
    this.uploadBytes = 0;

    const player = state.rings.find((r) => r.isPlayer) ?? state.rings[0];
    if (player) this.trackPlayer(player, state.phase, alpha, dt);
    this.fx.update(this.time);
    this.emit(state, events);
    this.emitTrails(state, alpha, dt);

    const away = !player || player.respawnTimer > 0 || player.eliminated;
    this.propView.hole = away ? null : this.holeSpot;
    this.props.sync(state.props, state.activePropIds, state.dirtyPropIds, alpha, this.time, dt, this.propView, this.calm);
    const frame: HoleFrame = {
      camera: this.view.camera, alpha, dt, time: this.time, unitsPerPx: this.view.unitsPerPx,
      leaderId: state.rings.length > 1 && state.elapsed > 3 ? state.ranking[0] ?? -1 : -1, reducedMotion: this.calm,
    };
    this.holes.update(state.rings, frame);
    this.fx.update(this.time);
    this.popups.update(dt, this.view.unitsPerPx, this.calm);
    this.ambience.update(this.time, this.view.x.v, this.view.z.v, this.view.distance);

    this.renderer.render(this.scene, this.view.camera);

    const info = this.renderer.info.render, s = this.stats;
    s.drawCalls = info.calls;
    s.triangles = info.triangles;
    s.pixelRatio = this.resolution.ratio;
    s.fps = this.resolution.fps;
    s.uploads = this.uploads;
    s.uploadBytes = this.uploadBytes;
  }

  private trackPlayer(p: AlienRingEntity, phase: number, alpha: number, dt: number): void {
    const s = this.holeSpot;
    s.x = p.prevX + (p.x - p.prevX) * alpha;
    s.z = p.prevZ + (p.z - p.prevZ) * alpha;
    s.radius = p.prevRadius + (p.radius - p.prevRadius) * alpha;
    const still = p.respawnTimer > 0;
    const boost = p.turboTimer > 0 || phase === 4 ? 1.12 : 1.0;
    this.view.update(s.x, s.z, still ? 0 : p.vx, still ? 0 : p.vz, p.targetRadius, boost, dt, this.time, this.calm);
  }

  private fireGulpBurst(burstId: CosmoGulpBurstId, x: number, z: number, radius: number, big: boolean): void {
    const some = (n: number): number => (this.calm ? Math.ceil(n / 3) : n);
    const scale = big ? 1.35 : 1.0;
    const r = Math.max(0.6, radius);
    switch (burstId) {
      case 'confetti-pop':
        this.fx.ripple(x, z, r * 0.9, r * (big ? 2.8 : 2.1), 0.65, 0xf26b9e, 0.28 + r * 0.08, 0.85);
        this.fx.ripple(x, z, r * 0.6, r * (big ? 2.1 : 1.6), 0.52, TEAL, 0.2 + r * 0.06, 0.7);
        this.fx.burst(x, 0.8, z, some(big ? 18 : 10), r * 0.45, {
          cell: FX_CELL.CONFETTI, color: 0, size: (0.34 + r * 0.09) * scale, life: 1.05, out: 3.4 + r * 0.8, up: 8 + r * 0.8, gravity: 15, spin: 8,
        }, CONFETTI);
        break;
      case 'pixel-cubes':
        this.fx.ripple(x, z, r * 0.85, r * (big ? 2.7 : 2.0), 0.58, 0x38d9cf, 0.3 + r * 0.09, 0.88);
        this.fx.burst(x, 0.75, z, some(big ? 16 : 9), r * 0.4, {
          cell: FX_CELL.CUBE, color: 0, size: (0.38 + r * 0.09) * scale, life: 0.9, out: 3.8 + r * 0.75, up: 8.5 + r * 0.6, gravity: 16, spin: 6,
        }, PIXEL_PALETTE);
        break;
      case 'bubble-pop':
        this.fx.ripple(x, z, r * 0.8, r * (big ? 2.6 : 1.9), 0.72, 0x49c7ed, 0.26 + r * 0.08, 0.82);
        this.fx.burst(x, 0.7, z, some(big ? 14 : 8), r * 0.5, {
          cell: FX_CELL.BUBBLE, color: 0x99ebff, size: (0.42 + r * 0.09) * scale, life: 1.15, out: 2.2 + r * 0.5, up: 3.2 + r * 0.4, gravity: -1.4, grow: 0.25, spin: 1,
        });
        this.fx.burst(x, 0.55, z, some(big ? 8 : 5), r * 0.35, {
          cell: FX_CELL.RINGLET, color: 0xff9bb8, size: (0.36 + r * 0.07) * scale, life: 0.55, out: 3.0 + r * 0.5, up: 2.4, gravity: 0, grow: 0.35,
        });
        break;
      case 'lightning-zap':
        this.fx.ripple(x, z, r * 0.85, r * (big ? 3.0 : 2.2), 0.45, 0xffe14d, 0.32 + r * 0.1, 0.92);
        if (big) this.fx.ripple(x, z, r * 0.5, r * 2.1, 0.35, 0x63e5ff, 0.22 + r * 0.06, 0.85);
        this.fx.burst(x, 0.85, z, some(big ? 15 : 9), r * 0.35, {
          cell: FX_CELL.BOLT, color: 0, size: (0.46 + r * 0.09) * scale, life: 0.55, out: 5.2 + r * 1.1, up: 6.5 + r * 0.7, gravity: 7, spin: 5,
        }, VOLT_PALETTE);
        break;
      case 'rainbow-nova':
        this.fx.ripple(x, z, r * 0.85, r * (big ? 3.2 : 2.4), 0.75, 0xf26b9e, 0.32 + r * 0.1, 0.9);
        this.fx.ripple(x, z, r * 0.55, r * (big ? 2.4 : 1.8), 0.58, 0x42d4ca, 0.24 + r * 0.08, 0.85);
        this.fx.burst(x, 0.9, z, some(big ? 14 : 8), r * 0.45, {
          cell: FX_CELL.PRISM, color: 0, size: (0.44 + r * 0.09) * scale, life: 1.0, out: 4.0 + r * 0.9, up: 8 + r * 0.8, gravity: 11, spin: 5,
        }, NOVA_PALETTE);
        this.fx.burst(x, 0.8, z, some(big ? 10 : 6), r * 0.35, {
          cell: FX_CELL.STAR, color: 0, size: (0.38 + r * 0.08) * scale, life: 0.85, out: 3.1 + r * 0.7, up: 6.8 + r * 0.6, gravity: 10, spin: 4,
        }, NOVA_PALETTE);
        break;
      case 'classic-star':
      default:
        this.fx.ripple(x, z, r * 0.85, r * (big ? 2.6 : 1.9), 0.58, GOLD, 0.26 + r * 0.08, 0.85);
        this.fx.burst(x, 0.75, z, some(big ? 12 : 7), r * 0.35, {
          cell: FX_CELL.STAR, color: GOLD, size: (0.42 + r * 0.08) * scale, life: 0.78, out: 3.4 + r * 0.75, up: 6.5 + r * 0.7, gravity: 12, spin: 4,
        });
        this.fx.burst(x, 0.45, z, some(big ? 6 : 4), r * 0.25, {
          cell: FX_CELL.PUFF, color: 0xfff6de, size: (0.46 + r * 0.08) * scale, life: 0.48, out: 2.2 + r * 0.4, up: 2.4, gravity: 2.5, grow: 0.35, spin: 1.5,
        });
        break;
    }
  }

  private emitTrails(state: CosmoGulpState, alpha: number, dt: number): void {
    if (dt <= 0) return;
    for (let i = this.late.length - 1; i >= 0; i--) {
      if (this.time < this.late[i].at) continue;
      const at = this.holes.positionOf(this.late[i].ringId);
      this.late.splice(i, 1);
      if (at) {
        this.fx.burst(at.x, 0.6, at.z, this.calm ? 4 : 10, at.radius * 0.45, {
          cell: FX_CELL.CONFETTI, color: 0, size: 0.32 + at.radius * 0.08, life: 0.9, out: 2.8 + at.radius * 0.6, up: 7.5, gravity: 15, spin: 7,
        }, CONFETTI);
      }
    }
    if (this.calm) return;
    for (const ring of state.rings) {
      const speed = Math.hypot(ring.vx, ring.vz);
      if (ring.respawnTimer > 0 || ring.eliminated || speed < 1.2) continue;
      if (Math.abs(ring.x - this.view.x.v) > this.view.distance || Math.abs(ring.z - this.view.z.v) > this.view.distance) continue;
      const wait = (this.trailClock.get(ring.id) ?? 0) - dt * (ring.turboTimer > 0 ? 2.2 : 1);
      if (wait > 0) { this.trailClock.set(ring.id, wait); continue; }
      this.trailClock.set(ring.id, ring.isPlayer ? 0.085 : 0.2);
      const look = TRAIL_CELL[ring.trailId], dress = getCosmeticById(COSMO_GULP_TRAILS, ring.trailId);
      const side = Math.sin(this.time * 9 + ring.id) * 0.8, back = Math.atan2(-ring.vx, -ring.vz) + side;
      const x = ring.prevX + (ring.x - ring.prevX) * alpha, z = ring.prevZ + (ring.z - ring.prevZ) * alpha;
      const reach = ring.radius * 1.12 + 0.25, size = look.size * (0.75 + ring.radius * 0.28);
      const tint = [dress.primaryHex, dress.secondaryHex, dress.primaryHex, dress.accentHex][Math.floor(this.time * 11 + ring.id) % 4];
      this.fx.bit(x + Math.sin(back) * reach, 0.25, z + Math.cos(back) * reach, ring.vx * 0.12, ring.vz * 0.12, {
        cell: look.cell, color: parseInt(tint.slice(1), 16), size, life: 0.6, out: 0, up: look.up, gravity: look.gravity, grow: size * 0.3, spin: look.spin,
      });
    }
    const player = state.rings.find((r) => r.isPlayer);
    if (player && player.surgeTimer > 0) {
      this.surgeClock -= dt;
      if (this.surgeClock <= 0) {
        this.surgeClock = 0.3;
        const r = this.holeSpot.radius;
        this.fx.ripple(this.holeSpot.x, this.holeSpot.z, r * 2.3, r * 1.15, 0.5, TEAL, 0.16 + r * 0.06, 0.7);
      }
    }
    if (player && player.feverActive && player.respawnTimer <= 0 && !player.eliminated) {
      this.feverClock -= dt;
      if (this.feverClock <= 0) {
        this.feverClock = 0.065;
        const r = this.holeSpot.radius;
        const ang = this.time * 13.7;
        const reach = r * 1.16 + 0.15;
        const size = 0.38 + r * 0.08;
        this.fx.bit(
          this.holeSpot.x + Math.cos(ang) * reach,
          0.35,
          this.holeSpot.z + Math.sin(ang) * reach,
          Math.cos(ang) * 0.6 + player.vx * 0.12,
          Math.sin(ang) * 0.6 + player.vz * 0.12,
          { cell: FX_CELL.SPARK, color: GOLD, size, life: 0.48, out: 0, up: 2.3, gravity: 1.5, grow: size * 0.25, spin: 4 },
        );
      }
    }
  }

  private emit(state: CosmoGulpState, events: readonly CosmoGulpEvent[]): void {
    const { fx, popups, holes, view, calm, holeSpot: spot } = this;
    const beside = spot.x + spot.radius * 1.15 + 46 * view.unitsPerPx;
    const some = (n: number): number => (calm ? Math.ceil(n / 3) : n);
    const ringOf = (id: number): AlienRingEntity | undefined => state.rings.find((r) => r.id === id);
    for (const ev of events) {
      switch (ev.type) {
        case 'prop-gulp': {
          holes.gulp(ev.ringId, 0.3 + ev.level * 0.1);
          const near = Math.abs(ev.x - view.x.v) < view.distance && Math.abs(ev.z - view.z.v) < view.distance;
          if (!near) break;
          const s = 0.4 + ev.level * 0.12;
          fx.burst(ev.x, 0.3, ev.z, some(ev.byPlayer ? 2 + Math.floor(ev.level / 3) : 2), 0.15, { cell: FX_CELL.PUFF, color: 0xfffaf0, size: s, life: 0.42, out: 1.6 + ev.level * 0.25, up: 2.2, gravity: 3, grow: s * 0.5, spin: 1.5 });
          if (ev.level >= 5) {
            const eater = ringOf(ev.ringId);
            this.fireGulpBurst(eater?.burstId ?? 'classic-star', ev.x, ev.z, Math.min(3.5, 0.9 + ev.level * 0.28), ev.level >= 8);
          }
          if (!ev.byPlayer) break;
          popups.points(beside, spot.z, ev.score, ev.combo >= 4 ? 0xff9a4d : ev.combo >= 2 ? GOLD : 0xfff6de, 21 + Math.min(12, ev.level * 1.6));
          if (ev.level === 4 || (ev.level < 5 && ev.combo >= 3)) fx.burst(ev.x, 0.6, ev.z, some(4), 0.3, { cell: FX_CELL.STAR, color: GOLD, size: 0.38 + ev.level * 0.06, life: 0.6, out: 2.6, up: 5, gravity: 12, spin: 4 });
          if (ev.level >= 6) view.punch(0.45, 0.35);
          break;
        }
        case 'level-up': {
          const ring = ringOf(ev.ringId), r = ring?.targetRadius ?? 1.5;
          holes.cheer(ev.ringId);
          holes.gulp(ev.ringId, 1);
          fx.ripple(ev.x, ev.z, r * 1.1, r * 2.5, 0.65, ev.byPlayer ? GOLD : 0xffffff, 0.3 + r * 0.12, ev.byPlayer ? 0.9 : 0.4);
          if (!ev.byPlayer) break;
          view.punch(1, 0);
          popups.word(ev.ringId, spot.x, spot.z - spot.radius * 1.9, 1, FX_WORD.LEVEL_UP, GOLD, 38);
          fx.burst(ev.x, 0.5, ev.z, some(14), r, { cell: FX_CELL.CONFETTI, color: 0, size: 0.3 + r * 0.1, life: 1.05, out: 2 + r * 0.7, up: 7 + r, gravity: 15, spin: 7 }, CONFETTI);
          break;
        }
        case 'hole-eaten': {
          const eater = ringOf(ev.eaterId);
          const burstId = eater?.burstId ?? 'classic-star';
          holes.eaten(ev.eatenId, ev.eaterId);
          holes.gulp(ev.eaterId, 1);
          this.late.push({ at: this.time + HOLE_DIVE_SEC * 0.8, ringId: ev.eaterId });
          this.fireGulpBurst(burstId, ev.x, ev.z, eater?.radius ?? 1.5, true);
          const mine = ev.eaterId === 0 || ev.eatenId === 0;
          // When the player is the snack, the countdown dial already says so.
          if (ev.eatenId !== 0) popups.word(ev.eaterId, ev.eaterId === 0 ? spot.x : ev.x, ev.eaterId === 0 ? spot.z - spot.radius * 1.9 : ev.z - (eater?.radius ?? 1) * 1.5, 1, FX_WORD.CHOMP, ev.eaterId === 0 ? 0xffffff : 0xff9a7a, mine ? 40 : 26);
          if (ev.eaterId === 0) { popups.points(beside, spot.z, ev.score, GOLD, 30); holes.cheer(0); }
          if (mine) view.punch(0.9, 0.7);
          break;
        }
        case 'crown-bounty': {
          const eater = ringOf(ev.eaterId);
          const burstId = eater?.burstId ?? 'classic-star';
          const mine = ev.eaterId === 0;
          this.fireGulpBurst(burstId, ev.x, ev.z, eater?.radius ?? 2.0, true);
          fx.ripple(ev.x, ev.z, 1.4, 7.5, 0.75, GOLD, 0.65, 0.95);
          popups.word(ev.eaterId, mine ? spot.x : ev.x, mine ? spot.z - spot.radius * 2.1 : ev.z - (eater?.radius ?? 1.5) * 1.6, 1.2, FX_WORD.BOUNTY, GOLD, mine ? 40 : 28);
          if (mine) {
            popups.points(beside, spot.z, ev.score, GOLD, 34);
            holes.cheer(0);
            view.punch(1.0, 0.85);
          }
          break;
        }
        case 'convoy-spawn':
          fx.ripple(ev.x, ev.z, 1.2, 6.8, 0.85, GOLD, 0.55, 0.9);
          fx.burst(ev.x, 1.0, ev.z, some(8), 0.8, { cell: FX_CELL.SPARK, color: GOLD, size: 0.65, life: 0.7, out: 3.5, up: 4.5, gravity: 5, spin: 4 });
          break;
        case 'convoy-gulp': {
          const player = state.rings.find((r) => r.isPlayer);
          const burstId = ev.byPlayer ? (player?.burstId ?? 'classic-star') : 'classic-star';
          this.fireGulpBurst(burstId, ev.x, ev.z, 2.4, true);
          fx.ripple(ev.x, ev.z, 1.6, 8.5, 0.8, GOLD, 0.7, 0.95);
          if (ev.byPlayer) {
            popups.word(0, spot.x, spot.z - spot.radius * 2.0, 1.2, FX_WORD.JACKPOT, GOLD, 40);
            popups.points(beside, spot.z, ev.score, GOLD, 34);
            holes.cheer(0);
            view.punch(0.95, 0.7);
          }
          break;
        }
        case 'fever-change': {
          if (!ev.active) break;
          const r = spot.radius;
          holes.cheer(0);
          fx.ripple(spot.x, spot.z, r * 1.1, r * 2.9, 0.65, GOLD, 0.34 + r * 0.1, 0.92);
          popups.word(0, spot.x, spot.z - r * 1.9, 1.2, FX_WORD.FEVER, GOLD, 38);
          break;
        }
        case 'hole-return': {
          const r = ringOf(ev.ringId)?.radius ?? 1.25;
          fx.ripple(ev.x, ev.z, r * 2.4, r * 1.1, 0.5, TEAL, 0.3);
          break;
        }
        case 'landmark-gulp': {
          const player = state.rings.find((r) => r.isPlayer);
          this.fireGulpBurst(player?.burstId ?? 'classic-star', ev.x, ev.z, 3.2, true);
          view.punch(1, 1);
          fx.ripple(ev.x, ev.z, 3, 17, 0.9, GOLD, 1.4);
          fx.ripple(ev.x, ev.z, 2, 11, 0.7, 0xffffff, 0.9);
          fx.burst(ev.x, 1.5, ev.z, some(26), 3, { cell: FX_CELL.CONFETTI, color: 0, size: 0.95, life: 1.6, out: 9, up: 17, gravity: 20, spin: 6 }, CONFETTI);
          fx.burst(ev.x, 1.5, ev.z, some(12), 2, { cell: FX_CELL.STAR, color: GOLD, size: 1.3, life: 1.3, out: 7, up: 15, gravity: 20, spin: 3 });
          holes.cheer(0);
          break;
        }
        case 'powerup': {
          const tone = ev.kind === 'magnet' ? 0xf25c54 : ev.kind === 'turbo' ? 0xffb12e : GOLD;
          fx.ripple(ev.x, ev.z, 0.8, ev.byPlayer ? 5 : 3, 0.55, tone, 0.4);
          fx.burst(ev.x, 0.7, ev.z, some(ev.kind === 'star-crate' ? 12 : 8), 0.4, { cell: ev.kind === 'star-crate' ? FX_CELL.STAR : FX_CELL.SPARK, color: tone, size: 0.55, life: 0.8, out: 3.6, up: 6.5, gravity: 12, spin: 4 });
          if (ev.byPlayer) holes.cheer(0);
          break;
        }
        case 'relic-found':
          fx.ripple(ev.x, ev.z, 0.8, 4.5, 0.6, GOLD, 0.4);
          fx.burst(ev.x, 0.8, ev.z, some(10), 0.4, { cell: FX_CELL.STAR, color: 0xffe07a, size: 0.6, life: 0.95, out: 3.2, up: 8, gravity: 13, spin: 4 });
          break;
        case 'pinata-burst':
          fx.burst(ev.x, 1.2, ev.z, some(16), 0.4, { cell: FX_CELL.CONFETTI, color: 0, size: 0.42, life: 1.1, out: 4, up: 7.5, gravity: 14, spin: 8 }, CONFETTI);
          break;
        case 'surge-start':
          if (ev.byPlayer) view.punch(0.6, 0);
          fx.burst(ev.x, 0.5, ev.z, some(10), this.holeSpot.radius, { cell: FX_CELL.SPARK, color: TEAL, size: 0.6, life: 0.55, out: 4.5, up: 4, gravity: 4, spin: 3 });
          break;
        case 'prop-boing':
          fx.burst(ev.x, 0.4, ev.z, some(3), 0.2, { cell: FX_CELL.PUFF, color: 0xffd9b0, size: 0.45, life: 0.35, out: 1.8, up: 2, gravity: 3, grow: 0.3 });
          if (ev.byPlayer) {
            view.punch(0, 0.32);
            popups.need(ev.x, ev.z, ev.level, 0xffb38f);
          }
          break;
        case 'domino-hit':
          fx.burst(ev.x, 0.3, ev.z, some(2), 0.2, { cell: FX_CELL.PUFF, color: 0xfff5db, size: 0.38, life: 0.32, out: 1.4, up: 1.4, gravity: 2, grow: 0.3 });
          break;
        case 'rival-bump':
          view.punch(0, ev.playerWasSmaller ? 0.6 : 0.4);
          fx.burst(ev.x, 0.8, ev.z, some(6), 0.3, { cell: FX_CELL.STAR, color: GOLD, size: 0.5, life: 0.65, out: 3.6, up: 5.5, gravity: 14, spin: 5 });
          break;
        case 'mid-event':
          fx.ripple(ev.x, ev.z, 1.4, 9, 0.8, GOLD, 0.7);
          fx.burst(ev.x, 1.5, ev.z, some(10), 0.6, { cell: FX_CELL.STAR, color: GOLD, size: 0.7, life: 1, out: 5, up: 9, gravity: 14, spin: 4 });
          break;
        case 'mega-sweep-start':
        case 'stage-complete': {
          if (ev.type === 'stage-complete' && !ev.won) break;
          const { x, z, radius: r } = this.holeSpot;
          holes.cheer(0);
          fx.ripple(x, z, r, r * 3, 0.8, GOLD, 0.4 + r * 0.12);
          fx.burst(x, 1.5, z, some(24), r, { cell: FX_CELL.CONFETTI, color: 0, size: 0.35 + r * 0.1, life: 1.6, out: 3 + r, up: 10 + r, gravity: 14, spin: 6 }, CONFETTI);
          break;
        }
        case 'tutorial-step':
          fx.ripple(this.holeSpot.x, this.holeSpot.z, this.holeSpot.radius * 1.1, this.holeSpot.radius * 2.4, 0.5, TEAL, 0.3);
          break;
        case 'danger-near':
        case 'lead-change':
          break;
      }
    }
  }

  getStats(): RendererStats {
    return { ...this.stats };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.props.dispose();
    this.holes.dispose();
    this.registry.disposeAll(this.scene);
    this.renderer.dispose();
    // Browsers keep only a few contexts, and wait for garbage collection to free one.
    this.renderer.forceContextLoss();
  }
}
