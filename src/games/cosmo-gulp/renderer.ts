import * as THREE from 'three';
import { ChapterAmbienceRig } from './ambiences';
import { PropBatchManager } from './assetPool';
import {
  DisposalRegistry,
  getVortexTileTexture,
  loadCosmoGulpTextures,
  VORTEX_TILE,
  type CosmoGulpTextures,
} from './assets';
import { COSMO_GULP_CHAPTER_BY_ID } from './catalog';
import {
  buildAlienRingVisual,
  buildGateVisuals,
  buildLandmarkAccent,
  updateAlienRingVisual,
  updateGateVisuals,
  updateLandmarkAccent,
  type AlienRingVisual,
  type GateRingVisual,
  type LandmarkAccentVisual,
} from './models';
import type { AlienRingEntity, CosmoGulpEvent, CosmoGulpState, PropInstance } from './types';

export interface RendererStats {
  drawCalls: number;
  triangles: number;
  pixelRatio: number;
  fps: number;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  grow: number;
  rotZ: number;
  spinZ: number;
  gravity: number;
  colorHex: number;
}

interface RippleSlot {
  active: boolean;
  x: number;
  z: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  colorHex: number;
}

// Strict pooled FX budgets: <= 120 burst particles, <= 48 trail ripples, <= 40 blob shadows.
const MAX_PUFFS = 32;
const MAX_STARS = 32;
const MAX_CONFETTI = 36;
const MAX_SPARKS = 20;
const MAX_RIPPLES = 48;
const MAX_SHADOWS = 40;

const CONFETTI_COLORS = [0xe64a3b, 0xffc83d, 0x38d9cf, 0xf25c84, 0x52c46e, 0xff8a47];

function createParticlePool(capacity: number): BurstParticle[] {
  const pool: BurstParticle[] = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      y: -60,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1,
      size: 0.25,
      grow: 0,
      rotZ: 0,
      spinZ: 0,
      gravity: 0,
      colorHex: 0xffffff,
    });
  }
  return pool;
}

function createRipplePool(capacity: number): RippleSlot[] {
  const pool: RippleSlot[] = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      z: 0,
      age: 0,
      life: 0.6,
      startScale: 0.8,
      endScale: 2.2,
      colorHex: 0x42c7c9,
    });
  }
  return pool;
}

export class CosmoGulpRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly registry = new DisposalRegistry();
  private readonly textures: CosmoGulpTextures;
  private readonly propBatches: PropBatchManager;
  private readonly ambience: ChapterAmbienceRig;

  private readonly ringVisuals = new Map<number, AlienRingVisual>();
  private readonly gateVisuals: GateRingVisual[];
  private landmarkAccent: LandmarkAccentVisual | null;
  private landmarkPropId = -1;

  // Pooled burst particle InstancedMeshes (32+32+36+20 = 120 max!).
  private readonly puffInst: THREE.InstancedMesh;
  private readonly puffPool = createParticlePool(MAX_PUFFS);
  private puffCursor = 0;

  private readonly starInst: THREE.InstancedMesh;
  private readonly starPool = createParticlePool(MAX_STARS);
  private starCursor = 0;

  private readonly confettiInst: THREE.InstancedMesh;
  private readonly confettiPool = createParticlePool(MAX_CONFETTI);
  private confettiCursor = 0;

  private readonly sparkInst: THREE.InstancedMesh;
  private readonly sparkPool = createParticlePool(MAX_SPARKS);
  private sparkCursor = 0;

  // Pooled flat ground trail/impact ripples (<= 48).
  private readonly rippleInst: THREE.InstancedMesh;
  private readonly ripplePool = createRipplePool(MAX_RIPPLES);
  private rippleCursor = 0;

  // Pooled flat contact blob shadows (<= 40: rings + active/moving props).
  private readonly shadowInst: THREE.InstancedMesh;

  // Pre-allocated scratch math objects (zero allocations inside render()).
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private readonly targetLook = new THREE.Vector3();

  // Dynamic 3/4 overhead scale-up camera state.
  private camFocusX = 0;
  private camFocusZ = 0;
  private camHeight = 18;
  private camBackZ = 15;
  private camAspect = 1.5;
  private camFov = 44;
  private zoomPunch = 0;
  private shakeAmp = 0;
  private width = 800;
  private height = 450;

  // Adaptive DPR guard (rolling 60-frame average frame time).
  private readonly dprSteps: number[];
  private dprStepIdx = 0;
  private currentDpr = 1;
  private readonly frameTimes = new Float32Array(60);
  private frameCursor = 0;
  private frameCount = 0;
  private slowAccumSec = 0;
  private lastFps = 60;

  private elapsed = 0;
  private trailSpawnAccum = 0;
  private isDark: boolean;
  private reducedMotion: boolean;
  private contextLost = false;
  private disposed = false;

  private readonly handleContextLost: (ev: Event) => void;
  private readonly handleContextRestored: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: CosmoGulpState,
    opts?: { isDark?: boolean; reducedMotion?: boolean }
  ) {
    this.canvas = canvas;
    this.isDark = opts?.isDark ?? false;
    this.reducedMotion = opts?.reducedMotion ?? false;

    const isMobile =
      typeof navigator !== 'undefined' &&
      (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
        (typeof window !== 'undefined' &&
          (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 900)));
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const maxDpr = Math.min(rawDpr, isMobile ? 1.75 : 2.0);
    const steps: number[] = [maxDpr];
    if (maxDpr > 1.45) steps.push(1.35);
    if (maxDpr > 1.05) steps.push(1.0);
    this.dprSteps = steps;
    this.currentDpr = this.dprSteps[0];

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !(isMobile && rawDpr >= 2),
      powerPreference: 'high-performance',
      alpha: false,
    });
    // ZERO real-time shadow maps strictly enforced for 60 FPS mobile budgets.
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setPixelRatio(this.currentDpr);

    this.width = Math.max(1, Math.round(canvas.clientWidth || 800));
    this.height = Math.max(1, Math.round(canvas.clientHeight || 450));
    this.camAspect = this.width / this.height;
    this.camFov = this.computeTargetFov(this.camAspect);
    this.camera = new THREE.PerspectiveCamera(this.camFov, this.camAspect, 0.5, 360);
    this.renderer.setSize(this.width, this.height, false);

    this.handleContextLost = (ev: Event) => {
      ev.preventDefault();
      this.contextLost = true;
    };
    this.handleContextRestored = () => {
      this.contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.textures = loadCosmoGulpTextures();
    const chapter = COSMO_GULP_CHAPTER_BY_ID[initialState.config.chapterId];

    // Chapter lighting, sky dome, circular terrain, apron, signature perimeter & ambient motes.
    this.ambience = new ChapterAmbienceRig(
      this.scene,
      chapter,
      initialState.worldRadius,
      this.textures,
      this.isDark,
      this.registry
    );

    // Boot-once reusable low-poly prop batch manager.
    this.propBatches = new PropBatchManager(this.scene, this.textures, this.registry);
    this.propBatches.loadProps(initialState.props);

    // Energy Gates & Chapter Landmark animated topper.
    this.gateVisuals = buildGateVisuals(initialState.gates, this.scene, this.registry);
    const landmarkProp = this.findLandmarkProp(initialState.props);
    this.landmarkPropId = landmarkProp ? landmarkProp.id : -1;
    this.landmarkAccent = buildLandmarkAccent(
      initialState.config.chapterId,
      landmarkProp,
      this.scene,
      this.registry
    );

    // Build initial Alien Warp-Ring visuals.
    for (let i = 0; i < initialState.rings.length; i++) {
      const ring = initialState.rings[i];
      const visual = buildAlienRingVisual(ring, this.textures, this.registry);
      this.ringVisuals.set(ring.id, visual);
      this.scene.add(visual.root);
    }

    // Build pooled FX InstancedMeshes.
    const quadGeo = this.registry.trackGeo(new THREE.PlaneGeometry(1, 1));
    const flatQuadGeo = this.registry.trackGeo(new THREE.PlaneGeometry(1, 1));
    flatQuadGeo.rotateX(-Math.PI / 2);

    this.puffInst = this.makeInstancedPoolMesh(quadGeo, VORTEX_TILE.PUFF, MAX_PUFFS, false, 0.85, 5);
    this.starInst = this.makeInstancedPoolMesh(quadGeo, VORTEX_TILE.STAR, MAX_STARS, false, 0.96, 6);
    this.confettiInst = this.makeInstancedPoolMesh(
      quadGeo,
      VORTEX_TILE.CONFETTI,
      MAX_CONFETTI,
      false,
      0.95,
      6
    );
    this.sparkInst = this.makeInstancedPoolMesh(quadGeo, VORTEX_TILE.SPARK, MAX_SPARKS, true, 0.92, 6);
    this.rippleInst = this.makeInstancedPoolMesh(flatQuadGeo, VORTEX_TILE.RING, MAX_RIPPLES, false, 0.62, 2);

    // Contact blob shadows (<= 40 flat ground quads at y = 0.015).
    const shadowTex = getVortexTileTexture(this.textures.vortexAtlas, VORTEX_TILE.SHADOW, this.registry);
    const shadowMat = this.registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        color: 0x0e2226,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.shadowInst = new THREE.InstancedMesh(flatQuadGeo, shadowMat, MAX_SHADOWS);
    this.shadowInst.frustumCulled = false;
    this.shadowInst.renderOrder = 1;
    this.hideAllInstances(this.shadowInst, MAX_SHADOWS);

    this.scene.add(
      this.puffInst,
      this.starInst,
      this.confettiInst,
      this.sparkInst,
      this.rippleInst,
      this.shadowInst
    );

    // Snap camera directly to starting player position on frame 0.
    const player = this.findPlayerRing(initialState.rings);
    if (player) {
      const distMult = this.computeDistMultiplier(this.camAspect);
      this.camFocusX = player.x;
      this.camFocusZ = player.z;
      this.camHeight = (12 + player.radius * 4.4) * distMult;
      this.camBackZ = (10.5 + player.radius * 3.8) * distMult;
      this.camera.position.set(this.camFocusX, this.camHeight, this.camFocusZ + this.camBackZ);
      this.camera.lookAt(this.camFocusX, 0.35, this.camFocusZ);
    }
  }

  private makeInstancedPoolMesh(
    geo: THREE.BufferGeometry,
    tile: { col: number; row: number },
    count: number,
    additive: boolean,
    opacity: number,
    renderOrder: number
  ): THREE.InstancedMesh {
    const tex = getVortexTileTexture(this.textures.vortexAtlas, tile, this.registry);
    const mat = this.registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffffff,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        side: THREE.DoubleSide,
      })
    );
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.frustumCulled = false;
    inst.renderOrder = renderOrder;
    inst.visible = false;
    this.hideAllInstances(inst, count);
    return inst;
  }

  private hideAllInstances(inst: THREE.InstancedMesh, count: number): void {
    this.tmpColor.setHex(0xffffff);
    for (let i = 0; i < count; i++) {
      this.dummy.position.set(0, -60, 0);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      inst.setMatrixAt(i, this.dummy.matrix);
      inst.setColorAt(i, this.tmpColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  private computeTargetFov(aspect: number): number {
    if (aspect < 0.85) return 54;
    if (aspect < 1.1) {
      const t = (aspect - 0.85) / 0.25;
      return 54 - t * 10;
    }
    return 44;
  }

  private computeDistMultiplier(aspect: number): number {
    if (aspect < 0.85) {
      const t = Math.max(0, Math.min(1, (0.85 - aspect) / 0.42));
      return 1.2 + t * 0.18;
    }
    if (aspect < 1.1) {
      const t = (aspect - 0.85) / 0.25;
      return 1.2 - t * 0.2;
    }
    return 1.0;
  }

  private findPlayerRing(rings: readonly AlienRingEntity[]): AlienRingEntity | undefined {
    for (let i = 0; i < rings.length; i++) {
      if (rings[i].isPlayer) return rings[i];
    }
    return rings[0];
  }

  private findLandmarkProp(props: readonly PropInstance[]): PropInstance | undefined {
    for (let i = 0; i < props.length; i++) {
      if (props[i].archetype === 'landmark-core') return props[i];
    }
    return undefined;
  }

  private getPropById(props: readonly PropInstance[], id: number): PropInstance | undefined {
    if (id < 0) return undefined;
    if (id < props.length && props[id].id === id) return props[id];
    for (let i = 0; i < props.length; i++) {
      if (props[i].id === id) return props[i];
    }
    return undefined;
  }

  setDark(isDark: boolean): void {
    if (this.isDark === isDark) return;
    this.isDark = isDark;
    this.ambience.setDark(isDark);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.zoomPunch = 0;
      this.shakeAmp = 0;
    }
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.camAspect = this.width / this.height;
    this.camFov = this.computeTargetFov(this.camAspect);
    this.camera.fov = this.camFov;
    this.camera.aspect = this.camAspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
  }

  private spawnParticle(
    pool: BurstParticle[],
    cursor: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    grow: number,
    spinZ: number,
    gravity: number,
    colorHex: number
  ): number {
    const p = pool[cursor];
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = life;
    p.size = size;
    p.grow = grow;
    p.rotZ = (cursor * 1.13) % (Math.PI * 2);
    p.spinZ = spinZ;
    p.gravity = gravity;
    p.colorHex = colorHex;
    return (cursor + 1) % pool.length;
  }

  private spawnRipple(
    x: number,
    z: number,
    startScale: number,
    endScale: number,
    life: number,
    colorHex: number
  ): void {
    const slot = this.ripplePool[this.rippleCursor];
    slot.active = true;
    slot.x = x;
    slot.z = z;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.colorHex = colorHex;
    this.rippleCursor = (this.rippleCursor + 1) % MAX_RIPPLES;
  }

  private emitEvents(state: CosmoGulpState, events: readonly CosmoGulpEvent[]): void {
    const player = this.findPlayerRing(state.rings);
    const pr = player ? player.radius : 1.25;

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'prop-gulp': {
          const puffCount = ev.tier >= 3 ? 3 : 2;
          for (let k = 0; k < puffCount; k++) {
            const a = (k / puffCount) * Math.PI * 2 + this.elapsed;
            this.puffCursor = this.spawnParticle(
              this.puffPool,
              this.puffCursor,
              ev.x,
              0.35 + ev.tier * 0.14,
              ev.z,
              Math.cos(a) * (1.4 + ev.tier * 0.35),
              1.6 + ev.tier * 0.35,
              Math.sin(a) * (1.4 + ev.tier * 0.35),
              0.42,
              0.38 + ev.tier * 0.14,
              0.55,
              1.8,
              -1.4,
              ev.byPlayer ? 0xeefbff : 0xfff0d4
            );
          }
          if (ev.tier >= 3 || (ev.byPlayer && ev.combo >= 3)) {
            const starCount = Math.min(4, 1 + ev.tier);
            for (let k = 0; k < starCount; k++) {
              const a = (k / starCount) * Math.PI * 2 + 0.4;
              this.starCursor = this.spawnParticle(
                this.starPool,
                this.starCursor,
                ev.x,
                0.7,
                ev.z,
                Math.cos(a) * 2.2,
                3.1,
                Math.sin(a) * 2.2,
                0.62,
                0.42,
                -0.12,
                4.2,
                -5.0,
                k % 2 === 0 ? 0xffd24c : 0x42f5e0
              );
            }
          }
          break;
        }

        case 'prop-boing':
          if (ev.byPlayer && !this.reducedMotion) {
            this.shakeAmp = Math.max(this.shakeAmp, 0.18);
          }
          this.spawnRipple(ev.x, ev.z, 0.7, 2.2, 0.36, 0xff7b29);
          this.puffCursor = this.spawnParticle(
            this.puffPool,
            this.puffCursor,
            ev.x,
            0.55,
            ev.z,
            0,
            1.4,
            0,
            0.35,
            0.5,
            0.5,
            1.2,
            -1.0,
            0xffc699
          );
          break;

        case 'domino-hit':
          this.puffCursor = this.spawnParticle(
            this.puffPool,
            this.puffCursor,
            ev.x,
            0.4,
            ev.z,
            0,
            0.9,
            0,
            0.3,
            0.38,
            0.45,
            1.5,
            -0.8,
            0xfff5db
          );
          break;

        case 'pinata-burst':
          this.spawnRipple(ev.x, ev.z, 1.0, 4.2, 0.48, 0xf25c84);
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            const spd = 2.4 + (k % 3) * 0.9;
            this.confettiCursor = this.spawnParticle(
              this.confettiPool,
              this.confettiCursor,
              ev.x,
              1.1,
              ev.z,
              Math.cos(a) * spd,
              4.2 + (k % 2) * 1.4,
              Math.sin(a) * spd,
              1.1,
              0.42,
              0,
              6.5 - (k % 2) * 13,
              -5.4,
              CONFETTI_COLORS[k % CONFETTI_COLORS.length]
            );
          }
          break;

        case 'relic-found':
          this.spawnRipple(ev.x, ev.z, 0.8, 3.8, 0.55, 0xffd24c);
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.starCursor = this.spawnParticle(
              this.starPool,
              this.starCursor,
              ev.x,
              0.9,
              ev.z,
              Math.cos(a) * 2.8,
              4.5,
              Math.sin(a) * 2.8,
              0.85,
              0.54,
              -0.15,
              5.0,
              -4.8,
              k % 2 === 0 ? 0xffe04a : 0xffffff
            );
          }
          break;

        case 'size-up':
          if (ev.byPlayer && !this.reducedMotion) {
            this.zoomPunch = Math.max(this.zoomPunch, 1.0);
          }
          this.spawnRipple(ev.x, ev.z, pr * 0.9, pr * 2.4, 0.56, 0x42f5e0);
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            this.confettiCursor = this.spawnParticle(
              this.confettiPool,
              this.confettiCursor,
              ev.x,
              1.0 + pr * 0.2,
              ev.z,
              Math.cos(a) * (2.6 + pr * 0.5),
              4.8,
              Math.sin(a) * (2.6 + pr * 0.5),
              1.15,
              0.4 + pr * 0.08,
              0,
              7.0 - (k % 2) * 14,
              -4.6,
              CONFETTI_COLORS[k % CONFETTI_COLORS.length]
            );
          }
          break;

        case 'gate-open':
          if (player) {
            this.spawnRipple(player.x, player.z, pr, pr + 4.5, 0.6, ev.zone === 2 ? 0x35e0d4 : 0xffb838);
          }
          break;

        case 'mid-event':
          this.spawnRipple(ev.x, ev.z, 1.4, 6.2, 0.62, 0xffd24c);
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.starCursor = this.spawnParticle(
              this.starPool,
              this.starCursor,
              ev.x,
              1.8,
              ev.z,
              Math.cos(a) * 3.8,
              4.0,
              Math.sin(a) * 3.8,
              0.85,
              0.52,
              0,
              4.2,
              -3.5,
              0xffd24c
            );
          }
          break;

        case 'surge-start':
          this.spawnRipple(ev.x, ev.z, pr * 0.85, pr * 2.5, 0.52, 0x42f5e0);
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.sparkCursor = this.spawnParticle(
              this.sparkPool,
              this.sparkCursor,
              ev.x + Math.cos(a) * pr * 0.7,
              0.4,
              ev.z + Math.sin(a) * pr * 0.7,
              Math.cos(a) * 3.4,
              2.6,
              Math.sin(a) * 3.4,
              0.48,
              0.55,
              0.4,
              3.5,
              0,
              k % 2 === 0 ? 0x42f5e0 : 0xffe066
            );
          }
          break;

        case 'speed-pad':
          this.spawnRipple(ev.x, ev.z, 0.8, 3.0, 0.36, 0xffd24c);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            this.sparkCursor = this.spawnParticle(
              this.sparkPool,
              this.sparkCursor,
              ev.x,
              0.3,
              ev.z,
              Math.cos(a) * 2.4,
              1.8,
              Math.sin(a) * 2.4,
              0.36,
              0.44,
              0.3,
              3.8,
              0,
              0xffc83d
            );
          }
          break;

        case 'rival-bump':
          if (!this.reducedMotion) {
            this.shakeAmp = Math.max(this.shakeAmp, ev.playerWasSmaller ? 0.28 : 0.14);
          }
          this.spawnRipple(ev.x, ev.z, 1.0, 3.8, 0.42, 0xff7b29);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            this.starCursor = this.spawnParticle(
              this.starPool,
              this.starCursor,
              ev.x,
              1.0,
              ev.z,
              Math.cos(a) * 3.2,
              3.4,
              Math.sin(a) * 3.2,
              0.68,
              0.48,
              -0.12,
              5.4,
              -5.2,
              0xffe04a
            );
          }
          break;

        case 'rival-gulp':
        case 'landmark-gulp': {
          const isLandmark = ev.type === 'landmark-gulp';
          if (!this.reducedMotion) {
            this.zoomPunch = Math.max(this.zoomPunch, isLandmark ? 1.4 : 0.9);
            this.shakeAmp = Math.max(this.shakeAmp, isLandmark ? 0.36 : 0.22);
          }
          this.spawnRipple(ev.x, ev.z, 1.5, isLandmark ? 12.0 : 6.2, 0.72, 0xffd24c);
          this.spawnRipple(ev.x, ev.z, 0.8, isLandmark ? 8.5 : 4.2, 0.56, 0x42f5e0);
          const count = isLandmark ? 16 : 10;
          for (let k = 0; k < count; k++) {
            const a = (k / count) * Math.PI * 2;
            const spd = (isLandmark ? 4.2 : 2.8) + (k % 3) * 1.4;
            this.confettiCursor = this.spawnParticle(
              this.confettiPool,
              this.confettiCursor,
              ev.x,
              1.5,
              ev.z,
              Math.cos(a) * spd,
              5.5 + (k % 3) * 1.6,
              Math.sin(a) * spd,
              1.4,
              isLandmark ? 0.65 : 0.45,
              0,
              6.0 - (k % 2) * 12,
              -4.2,
              CONFETTI_COLORS[k % CONFETTI_COLORS.length]
            );
          }
          break;
        }

        case 'mega-sweep-start':
          if (player) {
            if (!this.reducedMotion) this.zoomPunch = Math.max(this.zoomPunch, 1.15);
            this.spawnRipple(player.x, player.z, pr, pr * 2.8, 0.68, 0xffd24c);
          }
          break;

        case 'stage-complete':
          if (ev.won && player) {
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2;
              this.confettiCursor = this.spawnParticle(
                this.confettiPool,
                this.confettiCursor,
                player.x,
                2.0,
                player.z,
                Math.cos(a) * (3.5 + (k % 3) * 1.2),
                6.0 + (k % 2) * 1.8,
                Math.sin(a) * (3.5 + (k % 3) * 1.2),
                1.6,
                0.58,
                0,
                6.5 - (k % 2) * 13,
                -4.0,
                CONFETTI_COLORS[k % CONFETTI_COLORS.length]
              );
            }
          }
          break;

        case 'tutorial-step':
          if (player) {
            this.spawnRipple(player.x, player.z, pr * 0.9, pr * 2.2, 0.48, 0x42f5e0);
          }
          break;
      }
    }
  }

  private updateBurstPool(
    pool: BurstParticle[],
    inst: THREE.InstancedMesh,
    dt: number,
    camQuat: THREE.Quaternion
  ): void {
    let dirty = false;
    let activeCount = 0;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -60, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        inst.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      activeCount++;
      const t = p.age / p.life;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rotZ += p.spinZ * dt;

      if (p.y < 0.08) {
        p.y = 0.08;
        p.vy *= -0.32;
      }

      const scale = Math.max(0.001, (p.size + p.grow * t) * (1 - t * 0.65));
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.quaternion.copy(camQuat);
      this.dummy.rotateZ(p.rotZ);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      inst.setMatrixAt(i, this.dummy.matrix);

      this.tmpColor.setHex(p.colorHex);
      inst.setColorAt(i, this.tmpColor);
    }
    inst.visible = activeCount > 0;
    if (dirty) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
  }

  private updateRipples(dt: number): void {
    let dirty = false;
    let activeCount = 0;
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = this.ripplePool[i];
      if (!r.active) continue;
      dirty = true;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        this.dummy.position.set(0, -60, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.rippleInst.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      activeCount++;
      const t = r.age / r.life;
      const ease = 1 - (1 - t) * (1 - t);
      const tailFade = t > 0.72 ? Math.max(0.001, (1 - t) / 0.28) : 1;
      const scale = (r.startScale + (r.endScale - r.startScale) * ease) * (0.35 + tailFade * 0.65);
      this.dummy.position.set(r.x, 0.022, r.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(scale, 1, scale);
      this.dummy.updateMatrix();
      this.rippleInst.setMatrixAt(i, this.dummy.matrix);

      this.tmpColor.setHex(r.colorHex);
      this.rippleInst.setColorAt(i, this.tmpColor);
    }
    this.rippleInst.visible = activeCount > 0;
    if (dirty) {
      this.rippleInst.instanceMatrix.needsUpdate = true;
      if (this.rippleInst.instanceColor) this.rippleInst.instanceColor.needsUpdate = true;
    }
  }

  private updateBlobShadows(state: CosmoGulpState): void {
    let idx = 0;
    // Shadows beneath active rings (outer buddy shadow + subtle rim grounding).
    for (let i = 0; i < state.rings.length && idx < MAX_SHADOWS; i++) {
      const ring = state.rings[i];
      if (ring.respawnTimer > 0) continue;
      const vis = this.ringVisuals.get(ring.id);
      const yaw = vis ? vis.smoothedYaw : ring.facingYaw;
      const offset = ring.radius + 0.55;
      this.dummy.position.set(ring.x - Math.sin(yaw) * offset, 0.015, ring.z - Math.cos(yaw) * offset);
      this.dummy.rotation.set(0, 0, 0);
      const s = 1.1 + ring.radius * 0.16;
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.shadowInst.setMatrixAt(idx++, this.dummy.matrix);
    }

    // Shadows beneath active/moving lite-physics props.
    const activeIds = state.activePropIds;
    for (let i = 0; i < activeIds.length && idx < MAX_SHADOWS; i++) {
      const prop = this.getPropById(state.props, activeIds[i]);
      if (!prop || prop.state === 'swallowed') continue;
      const fade = Math.max(0.05, 1 - prop.swallowProgress);
      const baseScale = Math.max(0.85, prop.footprint * 1.45) * prop.scale * fade;
      this.dummy.position.set(prop.x, 0.015, prop.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(baseScale, 1, baseScale);
      this.dummy.updateMatrix();
      this.shadowInst.setMatrixAt(idx++, this.dummy.matrix);
    }

    for (let i = idx; i < MAX_SHADOWS; i++) {
      this.dummy.position.set(0, -60, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.shadowInst.setMatrixAt(i, this.dummy.matrix);
    }
    this.shadowInst.instanceMatrix.needsUpdate = true;
  }

  private updateCamera(player: AlienRingEntity | undefined, dt: number): void {
    const r = player ? Math.max(1.0, player.radius) : 1.25;
    const vx = player ? player.vx : 0;
    const vz = player ? player.vz : 0;
    const px = player ? player.x : 0;
    const pz = player ? player.z : 0;

    // Gentle velocity look-ahead (clamped so sudden reversals never yank the viewport).
    const lookX = Math.max(-3.6, Math.min(3.6, vx * 0.22));
    const lookZ = Math.max(-3.6, Math.min(3.6, vz * 0.22));
    const focusLerp = Math.min(1, dt * 6.5);
    this.camFocusX += (px + lookX - this.camFocusX) * focusLerp;
    this.camFocusZ += (pz + lookZ - this.camFocusZ) * focusLerp;

    const distMult = this.computeDistMultiplier(this.camAspect);
    const punchLift = this.reducedMotion ? 0 : Math.sin(this.zoomPunch * Math.PI) * 2.2;
    const targetHeight = (12 + r * 4.4 + punchLift) * distMult;
    const targetBackZ = (10.5 + r * 3.8 + punchLift * 0.7) * distMult;
    const zoomLerp = Math.min(1, dt * 3.6);
    this.camHeight += (targetHeight - this.camHeight) * zoomLerp;
    this.camBackZ += (targetBackZ - this.camBackZ) * zoomLerp;

    if (this.zoomPunch > 0) {
      this.zoomPunch = Math.max(0, this.zoomPunch - dt * 1.9);
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeAmp > 0.005 && !this.reducedMotion) {
      sx = Math.sin(this.elapsed * 46) * this.shakeAmp;
      sy = Math.cos(this.elapsed * 53) * this.shakeAmp * 0.7;
      this.shakeAmp = Math.max(0, this.shakeAmp - dt * 1.8);
    } else {
      this.shakeAmp = 0;
    }

    this.camera.position.set(
      this.camFocusX + sx,
      this.camHeight + sy,
      this.camFocusZ + this.camBackZ
    );
    this.targetLook.set(this.camFocusX, 0.35, this.camFocusZ);
    this.camera.lookAt(this.targetLook);
  }

  private updateAdaptiveDpr(rawDt: number): void {
    const clamped = Math.max(0.004, Math.min(0.1, rawDt));
    this.frameTimes[this.frameCursor] = clamped;
    this.frameCursor = (this.frameCursor + 1) % 60;
    if (this.frameCount < 60) this.frameCount++;

    let sum = 0;
    for (let i = 0; i < this.frameCount; i++) {
      sum += this.frameTimes[i];
    }
    const avg = sum / Math.max(1, this.frameCount);
    this.lastFps = Math.round(Math.min(120, 1 / Math.max(0.001, avg)));

    // Adaptive DPR Guard: if rolling avg > 22ms for 1.5s, step DPR down and halve ambient motes.
    if (this.frameCount >= 40 && avg > 0.022 && this.dprStepIdx < this.dprSteps.length - 1) {
      this.slowAccumSec += clamped;
      if (this.slowAccumSec >= 1.5) {
        this.slowAccumSec = 0;
        this.dprStepIdx++;
        this.currentDpr = this.dprSteps[this.dprStepIdx];
        this.ambience.setParticleDensity(0.5);
        this.renderer.setPixelRatio(this.currentDpr);
        this.renderer.setSize(this.width, this.height, false);
      }
    } else if (avg <= 0.017) {
      this.slowAccumSec = Math.max(0, this.slowAccumSec - clamped * 0.5);
    }
  }

  render(state: CosmoGulpState, dt: number, events: readonly CosmoGulpEvent[]): void {
    if (this.disposed || this.contextLost) return;
    const isPausedFrame = dt <= 0;
    const stepDt = isPausedFrame ? 0 : Math.max(0.001, Math.min(0.08, dt));
    this.elapsed += stepDt;
    if (!isPausedFrame) {
      this.updateAdaptiveDpr(dt);
    }

    const player = this.findPlayerRing(state.rings);

    // 1. Update dynamic 3/4 overhead zoom-out camera first for billboard alignment.
    this.updateCamera(player, stepDt);
    const camQuat = this.camera.quaternion;

    // 2. Sync reusable InstancedMesh prop batches + active lite-physics slots.
    this.propBatches.syncProps(state.props, state.activePropIds, state.staticPropsDirty, this.elapsed);

    // 3. Determine leader (for crown in Rival Rush / Rival Scramble).
    let leaderId = -1;
    let bestScore = -1;
    if (state.rings.length > 1) {
      for (let i = 0; i < state.rings.length; i++) {
        const ring = state.rings[i];
        if (ring.score > bestScore && ring.respawnTimer <= 0) {
          bestScore = ring.score;
          leaderId = ring.id;
        }
      }
    }

    // 4. Sync Alien Warp-Rings (lazily create if a new ring ID appeared dynamically).
    for (let i = 0; i < state.rings.length; i++) {
      const ring = state.rings[i];
      let vis = this.ringVisuals.get(ring.id);
      if (!vis) {
        vis = buildAlienRingVisual(ring, this.textures, this.registry);
        this.ringVisuals.set(ring.id, vis);
        this.scene.add(vis.root);
      }
      updateAlienRingVisual(
        vis,
        ring,
        this.elapsed,
        stepDt,
        ring.id === leaderId && bestScore > 0,
        this.reducedMotion
      );
    }

    // 5. Sync Energy Gates & Landmark topper accent.
    updateGateVisuals(this.gateVisuals, state.gates, this.elapsed, this.reducedMotion);
    const landmarkProp =
      this.landmarkPropId >= 0
        ? this.getPropById(state.props, this.landmarkPropId)
        : this.findLandmarkProp(state.props);
    if (landmarkProp && this.landmarkPropId < 0) {
      this.landmarkPropId = landmarkProp.id;
    }
    updateLandmarkAccent(this.landmarkAccent, landmarkProp, this.elapsed, this.reducedMotion);

    // 6. Sync Chapter ambience & ambient motes.
    this.ambience.update(stepDt, this.elapsed, this.camFocusX, this.camFocusZ, this.reducedMotion);

    // 7. Handle simulation events & emit subtle movement vortex trail ripples/sparks.
    if (events.length > 0) {
      this.emitEvents(state, events);
    }
    this.trailSpawnAccum += stepDt;
    if (!this.reducedMotion && this.trailSpawnAccum >= 0.11) {
      this.trailSpawnAccum = 0;
      for (let i = 0; i < state.rings.length; i++) {
        const ring = state.rings[i];
        if (ring.respawnTimer > 0) continue;
        const speedSq = ring.vx * ring.vx + ring.vz * ring.vz;
        if (speedSq < 0.8 && ring.surgeTimer <= 0) continue;
        const vis = this.ringVisuals.get(ring.id);
        if (!vis) continue;
        this.spawnRipple(
          ring.x,
          ring.z,
          ring.radius * 0.72,
          ring.radius * 1.15,
          0.48,
          ring.surgeTimer > 0 ? vis.trailSecondaryHex : vis.trailPrimaryHex
        );
        if (
          ring.isPlayer &&
          (ring.surgeTimer > 0 ||
            vis.trailId === 'solar-spark' ||
            vis.trailId === 'starlight-comet' ||
            vis.trailId === 'confetti-twist')
        ) {
          this.sparkCursor = this.spawnParticle(
            this.sparkPool,
            this.sparkCursor,
            ring.x - Math.sin(vis.smoothedYaw) * ring.radius * 0.65,
            0.22,
            ring.z - Math.cos(vis.smoothedYaw) * ring.radius * 0.65,
            0,
            0.9,
            0,
            0.36,
            0.32 + ring.radius * 0.05,
            0.2,
            2.8,
            0,
            vis.trailAccentHex
          );
        }
      }
    }

    // 8. Update pooled FX & contact blob shadows.
    this.updateBurstPool(this.puffPool, this.puffInst, stepDt, camQuat);
    this.updateBurstPool(this.starPool, this.starInst, stepDt, camQuat);
    this.updateBurstPool(this.confettiPool, this.confettiInst, stepDt, camQuat);
    this.updateBurstPool(this.sparkPool, this.sparkInst, stepDt, camQuat);
    this.updateRipples(stepDt);
    this.updateBlobShadows(state);

    // 9. Render frame!
    this.renderer.render(this.scene, this.camera);

    // Lightweight 1Hz telemetry snapshot on canvas dataset for QA profiling.
    if (Math.floor(this.elapsed) !== Math.floor(this.elapsed - stepDt)) {
      const st = this.getStats();
      const ds = this.canvas.dataset;
      ds.drawCalls = String(st.drawCalls);
      ds.triangles = String(st.triangles);
      ds.fps = String(st.fps);
      ds.dpr = st.pixelRatio.toFixed(2);
      ds.shadowMaps = this.renderer.shadowMap.enabled ? '1' : '0';
    }
  }

  getStats(): RendererStats {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      pixelRatio: this.currentDpr,
      fps: this.lastFps,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.propBatches.dispose();
    this.ambience.dispose();
    this.ringVisuals.clear();
    this.landmarkAccent = null;

    this.registry.disposeAll(this.scene);
    this.renderer.dispose();
  }
}
