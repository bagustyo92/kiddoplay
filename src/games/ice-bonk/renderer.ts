import * as THREE from 'three';
import { IceBonkArena } from './arenas';
import {
  DisposalRegistry,
  PARTICLE_ATLAS_COLS,
  PARTICLE_ATLAS_ROWS,
  PARTICLE_TILE,
  createAtlasSubTexture,
  preloadIceBonkAssets,
} from './assets';
import { IceBonkCameraRig } from './camera';
import { getAmbienceDef, getArenaDef } from './catalog';
import { GoalieRig, PowerUpRig, PuckRig, SkaterRig } from './models';
import {
  RINK_HALF_H,
  RINK_HALF_W,
  type IceBonkMatchConfig,
  type IceBonkState,
} from './types';
import type { ThemeMode } from '../../ui/theme';

export interface IceBonkRendererStats {
  drawCalls: number;
  triangles: number;
  fps: number;
  pixelRatio: number;
  portrait2P: boolean;
}

interface PoolParticle {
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

interface ScratchSlot {
  active: boolean;
  x: number;
  z: number;
  angle: number;
  age: number;
  life: number;
  intensity: number;
}

interface SnowFlakeSlot {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
}

const MAX_SNOW_PUFFS = 28;
const MAX_STARS = 18;
const MAX_SPARKS = 22;
const MAX_BOING_RINGS = 8;
const MAX_CONFETTI = 24;
const MAX_SNOWFLAKES = 48;
const MAX_SCRATCHES = 40;

const CONFETTI_COLORS = [0xd63a32, 0x0d6499, 0xf5b727, 0x2d9e5b, 0x38bdf8, 0xff7b9c];
const FIRE_COLORS = [0xff8c24, 0xffe04a, 0xff4b5c, 0x38bdf8];

function makeParticlePool(capacity: number): PoolParticle[] {
  const arr: PoolParticle[] = [];
  for (let i = 0; i < capacity; i++) {
    arr.push({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1,
      size: 0.2,
      grow: 0,
      rotZ: 0,
      spinZ: 0,
      gravity: 0,
      colorHex: 0xffffff,
    });
  }
  return arr;
}

export class IceBonkRenderer {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly registry = new DisposalRegistry();
  private readonly cameraRig: IceBonkCameraRig;
  private readonly arena: IceBonkArena;
  private readonly skaters: [SkaterRig, SkaterRig];
  private readonly goalies: [GoalieRig, GoalieRig];
  private readonly puck: PuckRig;
  private readonly powerUp: PowerUpRig;

  // Pooled InstancedMesh FX (zero per-frame allocations).
  private readonly snowPuffInst: THREE.InstancedMesh;
  private readonly snowPuffPool = makeParticlePool(MAX_SNOW_PUFFS);
  private snowPuffCursor = 0;

  private readonly starInst: THREE.InstancedMesh;
  private readonly starPool = makeParticlePool(MAX_STARS);
  private starCursor = 0;

  private readonly sparkInst: THREE.InstancedMesh;
  private readonly sparkPool = makeParticlePool(MAX_SPARKS);
  private sparkCursor = 0;

  private readonly ringInst: THREE.InstancedMesh;
  private readonly ringPool = makeParticlePool(MAX_BOING_RINGS);
  private ringCursor = 0;

  private readonly confettiInst: THREE.InstancedMesh;
  private readonly confettiPool = makeParticlePool(MAX_CONFETTI);
  private confettiCursor = 0;

  private readonly snowflakeInst: THREE.InstancedMesh;
  private readonly snowflakes: SnowFlakeSlot[] = [];
  private snowfallEnabled = false;

  private readonly scratchInst: THREE.InstancedMesh;
  private readonly scratches: ScratchSlot[] = [];
  private scratchCursor = 0;

  // Pre-allocated scratch math objects.
  private readonly dummyObj = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  // Adaptive DPR & telemetry.
  private readonly dprSteps: number[];
  private dprStepIdx = 0;
  private currentDpr = 1;
  private snowScale = 1.0;
  private readonly frameTimes = new Float32Array(60);
  private frameCursor = 0;
  private frameCount = 0;
  private slowAccumSec = 0;
  private lastFps = 60;
  private lastWidth = 800;
  private lastHeight = 450;

  private reducedMotion = false;
  private rotated1P = false;
  private elapsed = 0;
  private fireTrailAccum = 0;
  private contextLost = false;
  private disposed = false;

  private readonly handleContextLost: (ev: Event) => void;
  private readonly handleContextRestored: () => void;

  constructor(container: HTMLElement, config: IceBonkMatchConfig) {
    this.container = container;
    const arenaDef = getArenaDef(config.arenaId);
    const ambienceDef = getAmbienceDef(config.ambienceId);
    this.snowfallEnabled = ambienceDef.hasSnowfall;

    preloadIceBonkAssets(arenaDef.iceTextureFile, ambienceDef.skyTextureFile);

    const isMobile =
      typeof navigator !== 'undefined' &&
      (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
        (typeof window !== 'undefined' && window.innerWidth <= 900));
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const maxAllowedDpr = Math.min(rawDpr, isMobile ? 1.45 : 2.0);
    this.dprSteps = maxAllowedDpr > 1.25 ? [maxAllowedDpr, 1.15, 1.0] : [maxAllowedDpr, 1.0];
    this.currentDpr = this.dprSteps[0];

    this.renderer = new THREE.WebGLRenderer({
      // Skip heavy 4x MSAA on high-DPI mobile screens for cool 60-120 FPS performance.
      antialias: !(isMobile && rawDpr >= 2),
      powerPreference: 'high-performance',
      alpha: false,
    });
    // Zero real-time shadow maps strictly enforced for smooth 60 FPS on iOS Safari.
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setPixelRatio(this.currentDpr);

    // Use untransformed layout size so CSS-rotated 1P landscape renders at true widescreen dimensions.
    this.lastWidth = Math.max(1, Math.round(container.clientWidth || 800));
    this.lastHeight = Math.max(1, Math.round(container.clientHeight || 450));
    this.renderer.setSize(this.lastWidth, this.lastHeight, false);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.handleContextLost = (ev: Event) => {
      ev.preventDefault();
      this.contextLost = true;
    };
    this.handleContextRestored = () => {
      this.contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    // Camera rig: 1P Stand Fans POV vs 2P Adaptive Top-Down POV.
    const camMode = config.mode === 'versus-2p' ? 'topdown-2p' : 'fans-1p';
    this.cameraRig = new IceBonkCameraRig(camMode, this.lastWidth / this.lastHeight);

    // Arena + sky dome + lights + crowd + props.
    this.arena = new IceBonkArena(this.registry, this.scene, config.arenaId, config.ambienceId);
    this.scene.add(this.arena.root);

    // Characters, puck & power-up rigs.
    this.skaters = [
      new SkaterRig(this.registry, config.p1Skater, 0),
      new SkaterRig(this.registry, config.p2Skater, 1),
    ];
    this.goalies = [
      new GoalieRig(this.registry, config.p1Goalie, 0),
      new GoalieRig(this.registry, config.p2Goalie, 1),
    ];
    this.puck = new PuckRig(this.registry);
    this.powerUp = new PowerUpRig(this.registry);

    this.scene.add(
      this.skaters[0].root,
      this.skaters[1].root,
      this.goalies[0].root,
      this.goalies[1].root,
      this.puck.root,
      this.powerUp.root
    );

    // Build pooled particle InstancedMeshes.
    const quadGeo = this.registry.trackGeo(new THREE.PlaneGeometry(1, 1));
    const flatQuadGeo = this.registry.trackGeo(new THREE.PlaneGeometry(1, 1));
    flatQuadGeo.rotateX(-Math.PI / 2);

    this.snowPuffInst = this.makeInstancedBillboard(
      quadGeo,
      PARTICLE_TILE.SNOW_PUFF,
      MAX_SNOW_PUFFS,
      false,
      0.85
    );
    this.starInst = this.makeInstancedBillboard(
      quadGeo,
      PARTICLE_TILE.DIZZY_STAR,
      MAX_STARS,
      false,
      0.95
    );
    this.sparkInst = this.makeInstancedBillboard(
      quadGeo,
      PARTICLE_TILE.FIRE_SPARK,
      MAX_SPARKS,
      true,
      0.9
    );
    this.ringInst = this.makeInstancedBillboard(
      flatQuadGeo,
      PARTICLE_TILE.BOING_RING,
      MAX_BOING_RINGS,
      false,
      0.82
    );
    this.ringInst.renderOrder = 4;

    this.confettiInst = this.makeInstancedBillboard(
      quadGeo,
      PARTICLE_TILE.CONFETTI,
      MAX_CONFETTI,
      false,
      0.95
    );
    this.snowflakeInst = this.makeInstancedBillboard(
      quadGeo,
      PARTICLE_TILE.SNOWFLAKE,
      MAX_SNOWFLAKES,
      false,
      0.72
    );
    this.initSnowflakes();

    // 40-slot ring buffer for thin curved ice skate scratches (zero CanvasTexture redrawing).
    const scratchGeo = this.registry.trackGeo(new THREE.PlaneGeometry(0.95, 0.16));
    scratchGeo.rotateX(-Math.PI / 2);
    const scratchMat = this.registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: createAtlasSubTexture(
          'particles-atlas.png',
          PARTICLE_TILE.ICE_SCRATCH.col,
          PARTICLE_TILE.ICE_SCRATCH.row,
          PARTICLE_ATLAS_COLS,
          PARTICLE_ATLAS_ROWS
        ),
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.scratchInst = new THREE.InstancedMesh(scratchGeo, scratchMat, MAX_SCRATCHES);
    this.scratchInst.renderOrder = 1;
    this.scratchInst.frustumCulled = false;
    for (let i = 0; i < MAX_SCRATCHES; i++) {
      this.scratches.push({ active: false, x: 0, z: 0, angle: 0, age: 0, life: 3.5, intensity: 1 });
      this.dummyObj.position.set(0, -50, 0);
      this.dummyObj.scale.setScalar(0.001);
      this.dummyObj.updateMatrix();
      this.scratchInst.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.scratchInst.instanceMatrix.needsUpdate = true;

    this.scene.add(
      this.snowPuffInst,
      this.starInst,
      this.sparkInst,
      this.ringInst,
      this.confettiInst,
      this.snowflakeInst,
      this.scratchInst
    );
  }

  private makeInstancedBillboard(
    geo: THREE.BufferGeometry,
    tile: { col: number; row: number },
    count: number,
    additive: boolean,
    opacity: number
  ): THREE.InstancedMesh {
    const tex = createAtlasSubTexture(
      'particles-atlas.png',
      tile.col,
      tile.row,
      PARTICLE_ATLAS_COLS,
      PARTICLE_ATLAS_ROWS
    );
    const mat = this.registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        color: '#FFFFFF',
        transparent: true,
        opacity,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        side: THREE.DoubleSide,
      })
    );
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.frustumCulled = false;
    this.tmpColor.setHex(0xffffff);
    for (let i = 0; i < count; i++) {
      this.dummyObj.position.set(0, -50, 0);
      this.dummyObj.scale.setScalar(0.001);
      this.dummyObj.updateMatrix();
      inst.setMatrixAt(i, this.dummyObj.matrix);
      inst.setColorAt(i, this.tmpColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    return inst;
  }

  private initSnowflakes(): void {
    for (let i = 0; i < MAX_SNOWFLAKES; i++) {
      this.snowflakes.push({
        x: ((i * 73) % 100) / 100 * (RINK_HALF_W * 2.8) - RINK_HALF_W * 1.4,
        y: ((i * 41) % 100) / 100 * 14.0 + 0.5,
        z: ((i * 29) % 100) / 100 * (RINK_HALF_H * 3.0) - RINK_HALF_H * 1.5,
        speed: 1.4 + (i % 5) * 0.35,
        phase: i * 0.9,
        scale: 0.14 + (i % 4) * 0.04,
      });
    }
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    this.lastWidth = Math.max(1, Math.round(width));
    this.lastHeight = Math.max(1, Math.round(height));
    this.renderer.setSize(this.lastWidth, this.lastHeight, false);
    this.cameraRig.resize(this.lastWidth, this.lastHeight);
  }

  setThemeMode(mode: ThemeMode): void {
    if (this.disposed) return;
    this.arena.setThemeMode(mode);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  setRotated1P(rotated: boolean): void {
    this.rotated1P = rotated;
  }

  isPortrait2P(): boolean {
    return this.cameraRig.isPortrait2P();
  }

  screenToRink(clientX: number, clientY: number): { x: number; z: number } | null {
    if (this.disposed) return null;
    return this.cameraRig.screenToRink(clientX, clientY, this.renderer.domElement, this.rotated1P);
  }

  getStats(): IceBonkRendererStats {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      fps: this.lastFps,
      pixelRatio: this.currentDpr,
      portrait2P: this.cameraRig.isPortrait2P(),
    };
  }

  private spawnFromPool(
    pool: PoolParticle[],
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
    p.rotZ = (cursor * 1.1) % (Math.PI * 2);
    p.spinZ = spinZ;
    p.gravity = gravity;
    p.colorHex = colorHex;
    return (cursor + 1) % pool.length;
  }

  private spawnScratch(x: number, z: number, angle: number, intensity: number): void {
    const s = this.scratches[this.scratchCursor];
    s.active = true;
    s.x = x;
    s.z = z;
    s.angle = angle;
    s.age = 0;
    s.life = 3.5;
    s.intensity = Math.max(0.45, Math.min(1.4, intensity));
    this.scratchCursor = (this.scratchCursor + 1) % MAX_SCRATCHES;
  }

  private emitEvents(state: IceBonkState): void {
    for (let i = 0; i < state.events.length; i++) {
      const ev = state.events[i];
      switch (ev.type) {
        case 'skate_carve':
          this.spawnScratch(ev.x, ev.z, ev.angle, ev.intensity);
          this.snowPuffCursor = this.spawnFromPool(
            this.snowPuffPool,
            this.snowPuffCursor,
            ev.x,
            0.16,
            ev.z,
            -Math.cos(ev.angle) * 0.9,
            0.9,
            -Math.sin(ev.angle) * 0.9,
            0.42,
            0.34,
            0.55,
            1.4,
            -0.6,
            0xeef8ff
          );
          break;
        case 'charge_max': {
          const sk = state.skaters[ev.team];
          const isBonk = ev.kind === 'bonk';
          this.ringCursor = this.spawnFromPool(
            this.ringPool,
            this.ringCursor,
            sk.x,
            0.09,
            sk.z,
            0,
            0,
            0,
            0.34,
            0.55,
            2.4,
            0,
            0,
            isBonk ? 0xff3b30 : 0xffe04a
          );
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + 0.35;
            this.sparkCursor = this.spawnFromPool(
              this.sparkPool,
              this.sparkCursor,
              sk.x + Math.cos(a) * 0.38,
              0.24,
              sk.z + Math.sin(a) * 0.38,
              Math.cos(a) * 1.4,
              1.6,
              Math.sin(a) * 1.4,
              0.3,
              0.42,
              0.4,
              3.6,
              0,
              isBonk ? 0xff8c24 : 0xffe04a
            );
          }
          break;
        }
        case 'bonk':
          if (ev.severity === 'heavy') {
            this.cameraRig.triggerShake(0.28);
            this.ringCursor = this.spawnFromPool(
              this.ringPool,
              this.ringCursor,
              ev.x,
              0.08,
              ev.z,
              0,
              0,
              0,
              0.52,
              0.68,
              4.2,
              0,
              0,
              ev.shieldBroken ? 0xd63a32 : 0xff3b30
            );
            this.ringCursor = this.spawnFromPool(
              this.ringPool,
              this.ringCursor,
              ev.x,
              0.095,
              ev.z,
              0,
              0,
              0,
              0.36,
              0.48,
              2.8,
              0,
              0,
              0xffffff
            );
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              this.snowPuffCursor = this.spawnFromPool(
                this.snowPuffPool,
                this.snowPuffCursor,
                ev.x,
                0.46,
                ev.z,
                Math.cos(a) * 3.0,
                2.1,
                Math.sin(a) * 3.0,
                0.62,
                0.48,
                0.65,
                1.5,
                -2.8,
                0xffffff
              );
            }
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2 + 0.3;
              this.starCursor = this.spawnFromPool(
                this.starPool,
                this.starCursor,
                ev.x,
                1.08,
                ev.z,
                Math.cos(a) * 3.1,
                3.2,
                Math.sin(a) * 3.1,
                0.82,
                0.44,
                -0.15,
                5.0,
                -5.6,
                0xffe04a
              );
            }
          } else {
            this.ringCursor = this.spawnFromPool(
              this.ringPool,
              this.ringCursor,
              ev.x,
              0.08,
              ev.z,
              0,
              0,
              0,
              0.32,
              0.42,
              1.9,
              0,
              0,
              ev.shieldBroken ? 0xd63a32 : 0xffe04a
            );
            for (let k = 0; k < 3; k++) {
              const a = (k / 3) * Math.PI * 2;
              this.snowPuffCursor = this.spawnFromPool(
                this.snowPuffPool,
                this.snowPuffCursor,
                ev.x,
                0.38,
                ev.z,
                Math.cos(a) * 1.5,
                1.2,
                Math.sin(a) * 1.5,
                0.4,
                0.32,
                0.38,
                1.0,
                -2.2,
                0xffffff
              );
            }
            for (let k = 0; k < 2; k++) {
              const a = k * Math.PI + 0.4;
              this.starCursor = this.spawnFromPool(
                this.starPool,
                this.starCursor,
                ev.x,
                0.88,
                ev.z,
                Math.cos(a) * 1.8,
                2.0,
                Math.sin(a) * 1.8,
                0.52,
                0.28,
                -0.16,
                3.8,
                -5.2,
                0xf5b727
              );
            }
          }
          break;
        case 'board_hit':
        case 'post_ding':
          this.snowPuffCursor = this.spawnFromPool(
            this.snowPuffPool,
            this.snowPuffCursor,
            ev.x,
            0.22,
            ev.z,
            0,
            1.1,
            0,
            0.34,
            0.32 + ev.intensity * 0.16,
            0.4,
            0.9,
            -1.8,
            0xeef8ff
          );
          break;
        case 'stick_clack':
          if (ev.isRocket || ev.power > 0.65) {
            this.sparkCursor = this.spawnFromPool(
              this.sparkPool,
              this.sparkCursor,
              ev.x,
              0.24,
              ev.z,
              0,
              0.9,
              0,
              0.35,
              0.55,
              1.2,
              2.5,
              0,
              ev.isRocket ? 0xff4b5c : 0xffe04a
            );
          }
          break;
        case 'goalie_save':
          this.ringCursor = this.spawnFromPool(
            this.ringPool,
            this.ringCursor,
            ev.x,
            0.09,
            ev.z,
            0,
            0,
            0,
            0.38,
            0.45,
            2.2,
            0,
            0,
            0x38bdf8
          );
          break;
        case 'powerup_pickup':
          this.ringCursor = this.spawnFromPool(
            this.ringPool,
            this.ringCursor,
            ev.x,
            0.09,
            ev.z,
            0,
            0,
            0,
            0.5,
            0.5,
            2.8,
            0,
            0,
            0xf5b727
          );
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            this.starCursor = this.spawnFromPool(
              this.starPool,
              this.starCursor,
              ev.x,
              0.65,
              ev.z,
              Math.cos(a) * 2.1,
              2.5,
              Math.sin(a) * 2.1,
              0.6,
              0.34,
              -0.1,
              3.5,
              -4.2,
              0xffe04a
            );
          }
          break;
        case 'goal':
        case 'match_end': {
          if (ev.type === 'goal' && state.puck.isRocket) {
            this.cameraRig.triggerShake(0.22);
          }
          const cx = ev.type === 'goal' ? ev.x : 0;
          const cz = ev.type === 'goal' ? ev.z : 0;
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            const spd = 2.0 + (k % 4) * 1.1;
            this.confettiCursor = this.spawnFromPool(
              this.confettiPool,
              this.confettiCursor,
              cx,
              1.1,
              cz,
              Math.cos(a) * spd,
              4.2 + (k % 3) * 1.4,
              Math.sin(a) * spd,
              1.45,
              0.28,
              0,
              6.5 - (k % 2) * 13,
              -4.6,
              CONFETTI_COLORS[k % CONFETTI_COLORS.length]
            );
          }
          break;
        }
        default:
          break;
      }
    }
  }

  private updatePool(
    pool: PoolParticle[],
    inst: THREE.InstancedMesh,
    dt: number,
    billboardQuat: THREE.Quaternion,
    flat: boolean
  ): void {
    let dirty = false;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummyObj.position.set(0, -50, 0);
        this.dummyObj.scale.setScalar(0.001);
        this.dummyObj.updateMatrix();
        inst.setMatrixAt(i, this.dummyObj.matrix);
        continue;
      }
      const t = p.age / p.life;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rotZ += p.spinZ * dt;

      if (!flat && p.y < 0.08) {
        p.y = 0.08;
        p.vy *= -0.35;
      }

      const scale = Math.max(0.001, (p.size + p.grow * t) * (1 - t * 0.65));
      this.dummyObj.position.set(p.x, p.y, p.z);
      if (flat) {
        this.dummyObj.rotation.set(0, p.rotZ, 0);
      } else {
        this.dummyObj.quaternion.copy(billboardQuat);
        this.dummyObj.rotateZ(p.rotZ);
      }
      this.dummyObj.scale.setScalar(scale);
      this.dummyObj.updateMatrix();
      inst.setMatrixAt(i, this.dummyObj.matrix);

      this.tmpColor.setHex(p.colorHex);
      inst.setColorAt(i, this.tmpColor);
    }
    if (dirty) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
  }

  private updateScratches(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_SCRATCHES; i++) {
      const s = this.scratches[i];
      if (!s.active) continue;
      dirty = true;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        this.dummyObj.position.set(0, -50, 0);
        this.dummyObj.scale.setScalar(0.001);
        this.dummyObj.updateMatrix();
        this.scratchInst.setMatrixAt(i, this.dummyObj.matrix);
        continue;
      }
      const fade = 1 - s.age / s.life;
      this.dummyObj.position.set(s.x, 0.012, s.z);
      this.dummyObj.rotation.set(0, -s.angle, 0);
      this.dummyObj.scale.set(s.intensity, 1, fade * s.intensity);
      this.dummyObj.updateMatrix();
      this.scratchInst.setMatrixAt(i, this.dummyObj.matrix);
    }
    if (dirty) {
      this.scratchInst.instanceMatrix.needsUpdate = true;
    }
  }

  private updateSnowfall(dt: number, billboardQuat: THREE.Quaternion): void {
    if (!this.snowfallEnabled || this.reducedMotion) {
      this.snowflakeInst.visible = false;
      return;
    }
    this.snowflakeInst.visible = true;
    const activeCount = Math.max(8, Math.round(MAX_SNOWFLAKES * this.snowScale));
    for (let i = 0; i < MAX_SNOWFLAKES; i++) {
      if (i >= activeCount) {
        this.dummyObj.position.set(0, -50, 0);
        this.dummyObj.scale.setScalar(0.001);
        this.dummyObj.updateMatrix();
        this.snowflakeInst.setMatrixAt(i, this.dummyObj.matrix);
        continue;
      }
      const f = this.snowflakes[i];
      f.y -= f.speed * dt;
      f.x += Math.sin(this.elapsed * 0.9 + f.phase) * 0.55 * dt;
      if (f.y < 0.05) {
        f.y = 14.2;
      }
      this.dummyObj.position.set(f.x, f.y, f.z);
      this.dummyObj.quaternion.copy(billboardQuat);
      this.dummyObj.scale.setScalar(f.scale);
      this.dummyObj.updateMatrix();
      this.snowflakeInst.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.snowflakeInst.instanceMatrix.needsUpdate = true;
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

    if (this.frameCount >= 30 && avg > 0.0195 && this.dprStepIdx < this.dprSteps.length - 1) {
      this.slowAccumSec += clamped;
      if (this.slowAccumSec >= 0.85) {
        this.slowAccumSec = 0;
        this.dprStepIdx++;
        this.currentDpr = this.dprSteps[this.dprStepIdx];
        this.snowScale = 0.5;
        this.renderer.setPixelRatio(this.currentDpr);
        this.renderer.setSize(this.lastWidth, this.lastHeight, false);
      }
    } else if (avg <= 0.017) {
      this.slowAccumSec = Math.max(0, this.slowAccumSec - clamped * 0.5);
    }
  }

  sync(state: IceBonkState, dt: number): void {
    if (this.disposed || this.contextLost) return;
    const stepDt = Math.max(0.001, Math.min(0.08, dt));
    this.elapsed += stepDt;
    this.updateAdaptiveDpr(dt);

    // Sync camera first so billboard orientation matches current frame POV.
    this.cameraRig.update(state, stepDt, this.reducedMotion);
    const camQuat = this.cameraRig.camera.quaternion;

    // Sync arena crowd, lamps, aurora, balloons, lighthouse.
    this.arena.update(state, this.elapsed, this.reducedMotion);

    // Sync skaters, goalies, puck & power-up.
    this.skaters[0].update(state.skaters[0], stepDt, this.elapsed, this.reducedMotion);
    this.skaters[1].update(state.skaters[1], stepDt, this.elapsed, this.reducedMotion);
    this.goalies[0].update(state.goalies[0], stepDt, this.elapsed, this.reducedMotion);
    this.goalies[1].update(state.goalies[1], stepDt, this.elapsed, this.reducedMotion);
    this.puck.update(state.puck, stepDt, this.elapsed, this.reducedMotion);
    this.powerUp.update(state.powerUp, stepDt, this.elapsed, this.reducedMotion);

    // Emit event-driven pooled FX + continuous fire/turbo sparkles.
    this.emitEvents(state);
    this.fireTrailAccum += stepDt;
    if (!this.reducedMotion && this.fireTrailAccum >= 0.045) {
      this.fireTrailAccum = 0;
      if (state.puck.isFire || state.puck.isRocket) {
        const col = FIRE_COLORS[this.sparkCursor % FIRE_COLORS.length];
        this.sparkCursor = this.spawnFromPool(
          this.sparkPool,
          this.sparkCursor,
          state.puck.x,
          0.18,
          state.puck.z,
          0,
          0.6,
          0,
          0.34,
          state.puck.isRocket ? 0.48 : 0.36,
          0.4,
          3.2,
          0,
          col
        );
      }
      for (let i = 0; i < 2; i++) {
        const sk = state.skaters[i];
        if (sk.onFire || sk.turboTimer > 0) {
          this.sparkCursor = this.spawnFromPool(
            this.sparkPool,
            this.sparkCursor,
            sk.x,
            0.22,
            sk.z,
            0,
            0.85,
            0,
            0.3,
            0.32,
            0.25,
            2.4,
            0,
            sk.turboTimer > 0 ? 0x38bdf8 : FIRE_COLORS[this.sparkCursor % FIRE_COLORS.length]
          );
        }
      }
    }

    this.updatePool(this.snowPuffPool, this.snowPuffInst, stepDt, camQuat, false);
    this.updatePool(this.starPool, this.starInst, stepDt, camQuat, false);
    this.updatePool(this.sparkPool, this.sparkInst, stepDt, camQuat, false);
    this.updatePool(this.ringPool, this.ringInst, stepDt, camQuat, true);
    this.updatePool(this.confettiPool, this.confettiInst, stepDt, camQuat, false);
    this.updateScratches(stepDt);
    this.updateSnowfall(stepDt, camQuat);

    this.renderer.render(this.scene, this.cameraRig.camera);

    // Lightweight 1Hz telemetry snapshot on canvas dataset for QA profiling.
    if (Math.floor(this.elapsed) !== Math.floor(this.elapsed - stepDt)) {
      const st = this.getStats();
      const ds = this.renderer.domElement.dataset;
      ds.drawCalls = String(st.drawCalls);
      ds.triangles = String(st.triangles);
      ds.fps = String(st.fps);
      ds.dpr = st.pixelRatio.toFixed(2);
      ds.shadowMaps = this.renderer.shadowMap.enabled ? '1' : '0';
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.registry.disposeAll(this.scene);
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
