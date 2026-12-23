import * as THREE from 'three';
import { ResolutionGovernor } from '../../core/resolution';
import { BALL_RADIUS, evaluateSegmentAt, sampleTrackSurface } from './engine';
import { getRollWorldTheme } from './levels';
import { place, PropKit, type Swarm } from './propKit';
import {
  type BodySwarm,
  type BonusGateVisual,
  buildBonusGates,
  buildBoostPads,
  buildBouncePads,
  buildCoins,
  buildFinishGate,
  buildHammers,
  buildPins,
  buildPushers,
  buildSpikes,
  buildSweepers,
  buildSwingPillows,
  buildToyBlocks,
  type CoinSwarms,
  type HammerVisual,
  type PusherVisual,
  RAIL_RADIUS,
  RAIL_SIDES,
  railClampProp,
  railPostProp,
  type SpikeVisual,
  type Workshop,
} from './props3d';
import { buildScenery, type Scenery } from './scenery3d';
import { getBallSkinById, paintBallSkinCanvas } from './skins';
import {
  type AssetPool,
  createCrumbleTileTexture,
  createPaintedWoodTexture,
  createTrackDeckTexture,
  createTrackSideTexture,
} from './textures';
import type {
  RollEngineEvent,
  RollWorldId,
  RollWorldState,
  RollWorldTheme,
  TrackSegment,
} from './types';

interface DarkSkyPalette {
  skyTop: string;
  skyBottom: string;
  skyHorizon: string;
  fogColor: string;
}

/** Cozy twilight playroom skies for dark mode: warm dusk tones, never black or neon. */
const DARK_WORLD_SKY: Record<RollWorldId, DarkSkyPalette> = {
  sky: { skyTop: '#1C2A45', skyBottom: '#394D73', skyHorizon: '#63596E', fogColor: '#374766' },
  candy: { skyTop: '#331F3A', skyBottom: '#5D365A', skyHorizon: '#8A566B', fogColor: '#52314F' },
  ocean: { skyTop: '#162F42', skyBottom: '#29546E', skyHorizon: '#4D7382', fogColor: '#244A61' },
  galaxy: { skyTop: '#1A163B', skyBottom: '#36296B', skyHorizon: '#523F8A', fogColor: '#2E235C' },
  frost: { skyTop: '#1A304A', skyBottom: '#2F5675', skyHorizon: '#527994', fogColor: '#2B4E6B' },
  lava: { skyTop: '#2E1422', skyBottom: '#6B2B2E', skyHorizon: '#A34932', fogColor: '#592429' },
};

/** Track distance either side of the ball that the chase camera can see. */
const VIEW_BEHIND = 16;
const VIEW_AHEAD = 225;

const MAX_PARTICLES = 110;

const Z_AXIS = new THREE.Vector3(0, 0, 1);

interface Particle {
  swarm: Swarm;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export class BouncyRollRenderer implements AssetPool {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly resolution: ResolutionGovernor;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly theme: RollWorldTheme;
  private darkMode: boolean;
  private skyTexture: THREE.CanvasTexture | null = null;
  private readonly kit: PropKit;
  private readonly scenery: Scenery;

  private readonly ballContainer: THREE.Group;
  private readonly ballMesh: THREE.Mesh;
  private readonly ballShadow: THREE.Mesh;

  private readonly movingSegments = new Map<string, { group: THREE.Group; seg: TrackSegment }>();
  private readonly crumbleMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }>();
  private readonly coinSwarms: CoinSwarms;
  private readonly bodySwarms: readonly BodySwarm[];
  private readonly pillowPivots: Map<string, THREE.Group>;
  private readonly hammerVisuals: Map<string, HammerVisual>;
  private readonly spikeVisuals: Map<string, SpikeVisual>;
  private readonly sweeperGroups: Map<string, THREE.Group>;
  private readonly pusherVisuals: Map<string, PusherVisual>;
  private readonly bounceGroups: Map<string, THREE.Group>;
  private readonly bonusGates: Map<string, BonusGateVisual>;
  private readonly boostLights: THREE.CanvasTexture;
  private readonly scratch = new THREE.Object3D();

  private readonly particles: Particle[] = [];
  private readonly sparkSwarms = new Map<string, Swarm>();
  private readonly disposableGeometries: THREE.BufferGeometry[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];
  private readonly disposableTextures: THREE.Texture[] = [];

  private readonly camPos = new THREE.Vector3(0, 6.5, 5);
  private readonly camLook = new THREE.Vector3(0, 1, -10);
  private cameraInitialized = false;
  private skinId: string;
  private sparkleTimer = 0;

  constructor(canvas: HTMLCanvasElement, initialState: RollWorldState, skinId: string, darkMode = false) {
    this.skinId = skinId;
    this.theme = getRollWorldTheme(initialState.level.worldId);
    this.darkMode = darkMode;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.resolution = new ResolutionGovernor(this.renderer);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 1, 0.2, 230);

    // Three-point tactile wooden toybox lighting: soft sky-ground hemi + warm sun key + rim fill
    this.hemiLight = new THREE.HemisphereLight(this.theme.ambientLight, 0xf2e4cc, 1.32);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.theme.sunLight, 1.22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 85;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xd9f0ff, 0.45);
    this.rimLight.position.set(-14, 12, -16);
    this.scene.add(this.rimLight);

    this.kit = new PropKit(this);
    const shop: Workshop = { pool: this, kit: this.kit, scene: this.scene, state: initialState };

    this.buildTrackSegments(initialState.level.segments);
    this.buildCrumbleTiles(initialState);
    this.scenery = buildScenery(shop, this.theme);

    this.boostLights = buildBoostPads(shop);
    this.bounceGroups = buildBouncePads(shop);
    this.pillowPivots = buildSwingPillows(shop);
    this.hammerVisuals = buildHammers(shop);
    this.spikeVisuals = buildSpikes(shop);
    this.sweeperGroups = buildSweepers(shop);
    this.pusherVisuals = buildPushers(shop);
    this.bonusGates = buildBonusGates(shop);
    buildFinishGate(shop);
    this.bodySwarms = [...buildToyBlocks(shop), ...buildPins(shop)];
    this.coinSwarms = buildCoins(shop);
    this.kit.flushStamps(this.scene);

    this.ballContainer = new THREE.Group();
    this.ballMesh = this.createBallMesh(skinId);
    this.ballContainer.add(this.ballMesh);
    this.scene.add(this.ballContainer);

    this.ballShadow = this.createBlobShadow();
    this.scene.add(this.ballShadow);

    this.applyThemeLighting();
  }

  setDarkMode(dark: boolean): void {
    if (this.darkMode === dark) return;
    this.darkMode = dark;
    this.applyThemeLighting();
  }

  hasActiveParticles(): boolean {
    return this.particles.length > 0;
  }

  trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeometries.push(g);
    return g;
  }

  trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMaterials.push(m);
    return m;
  }

  trackTex<T extends THREE.Texture>(t: T): T {
    this.disposableTextures.push(t);
    return t;
  }

  private applyThemeLighting(): void {
    this.skyTexture?.dispose();
    this.kit.setDarkMode(this.darkMode);
    const cloud = this.scenery.cloudMat;
    if (cloud) {
      cloud.color.setHex(this.darkMode ? 0xb9b4d6 : 0xffffff);
      cloud.emissive.setHex(this.darkMode ? 0x3b3558 : 0xdceeff);
      cloud.emissiveIntensity = this.darkMode ? 0.3 : 0.42;
    }
    if (this.darkMode) {
      const darkSky = DARK_WORLD_SKY[this.theme.id];
      this.skyTexture = this.createSkyGradientTexture(
        darkSky.skyTop,
        darkSky.skyBottom,
        darkSky.skyHorizon
      );
      this.scene.background = this.skyTexture;
      this.scene.fog = new THREE.Fog(darkSky.fogColor, 62, 165);
      this.hemiLight.color.setHex(0xe8d5bf);
      this.hemiLight.groundColor.setHex(0x69503d);
      this.hemiLight.intensity = 1.06;
      this.sunLight.color.setHex(0xffda9e);
      this.sunLight.intensity = 1.12;
      this.rimLight.color.setHex(0x8da4d4);
      this.rimLight.intensity = 0.56;
      this.renderer.toneMappingExposure = 0.98;
    } else {
      this.skyTexture = this.createSkyGradientTexture(
        this.theme.skyTop,
        this.theme.skyBottom,
        '#FFFDF5'
      );
      this.scene.background = this.skyTexture;
      this.scene.fog = new THREE.Fog(this.theme.fogColor, 62, 165);
      this.hemiLight.color.setHex(this.theme.ambientLight);
      this.hemiLight.groundColor.setHex(0xf3e6d0);
      this.hemiLight.intensity = 1.32;
      this.sunLight.color.setHex(this.theme.sunLight);
      this.sunLight.intensity = 1.22;
      this.rimLight.color.setHex(0xd8f0ff);
      this.rimLight.intensity = 0.45;
      this.renderer.toneMappingExposure = 1.08;
    }
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const aspect = safeW / safeH;
    this.camera.fov = aspect < 0.85 ? 66 : aspect < 1.15 ? 60 : 52;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.resolution.resize(safeW, safeH);
  }

  triggerEvents(events: readonly RollEngineEvent[]): void {
    const skin = getBallSkinById(this.skinId);
    for (const ev of events) {
      switch (ev.type) {
        case 'coin':
          this.spawnBurst(
            ev.x,
            ev.y,
            ev.z,
            ev.isGiantStar ? 18 : ev.kind === 'gem' ? 11 : 6,
            ev.isGiantStar
              ? ['#FFD93D', '#FF7EB6', '#5AC8FA', '#FFFFFF']
              : ev.kind === 'gem'
                ? ['#F72585', '#4CC9F0', '#FFFFFF']
                : ['#FFD93D', '#FFF3B0'],
            ev.isGiantStar ? 7.5 : ev.kind === 'gem' ? 5.6 : 4.2
          );
          break;
        case 'boost':
          this.spawnBurst(ev.x, ev.y + 0.3, ev.z, 14, ['#FF595E', '#FFD93D', '#6BCB77', '#4D96FF'], 6.5);
          break;
        case 'trampoline':
          this.spawnBurst(ev.x, ev.y + 0.5, ev.z, 12, ['#FF7EB6', '#FFFFFF', '#FFD93D'], 6.2);
          break;
        case 'bumper':
          this.spawnBurst(ev.x, ev.y, ev.z, 8, skin.sparkleColors, 4.8);
          break;
        case 'block_hit':
          this.spawnBurst(ev.x, ev.y, ev.z, 10, ['#FFD93D', '#FF6B6B', '#6BCB77', '#4D96FF'], 5.8);
          break;
        case 'bonus_gate':
          this.spawnBurst(ev.x, ev.y + 2.8, ev.z, 22, ['#FFD93D', '#6BCB77', '#FF7EB6', '#5AC8FA'], 7.4);
          break;
        case 'tile_crack':
          this.spawnBurst(ev.x, ev.y + 0.2, ev.z, 8, ['#FF922B', '#FFD93D', '#7A647D'], 4.2);
          break;
        case 'hammer_slam':
          this.spawnBurst(ev.x, ev.y + 0.3, ev.z, 14, ['#FFFFFF', '#FFD93D', '#FF595E'], 5.8);
          break;
        case 'pin_knock':
          this.spawnBurst(
            ev.x,
            ev.y + 0.5,
            ev.z,
            ev.isKingPin ? 28 : 6,
            ev.isKingPin ? ['#FFD93D', '#FFFFFF', '#FF595E', '#4CC9F0'] : ['#FFD93D', '#FFFFFF'],
            ev.isKingPin ? 9.2 : 4.8
          );
          break;
        case 'fail_hit':
          this.spawnBurst(
            ev.x,
            ev.y + 0.3,
            ev.z,
            ev.reason === 'spike' ? 30 : 18,
            skin.sparkleColors,
            ev.reason === 'spike' ? 8.5 : 6.0
          );
          break;
        case 'finish':
          this.spawnBurst(
            this.ballContainer.position.x,
            this.ballContainer.position.y + 2,
            -this.ballContainer.position.z,
            ev.isStrike ? 48 : 26,
            ['#FFD93D', '#FF7EB6', '#6BCB77', '#4D96FF', '#FFFFFF'],
            10.5
          );
          break;
        default:
          break;
      }
    }
  }

  render(state: RollWorldState, dt: number, reducedMotion = false): void {
    const t = state.time;

    this.boostLights.offset.y = reducedMotion ? 0 : -((t * 0.95) % 1);
    this.scenery.update(reducedMotion ? 0 : t, state.ball.z);

    for (const entry of this.movingSegments.values()) {
      const seg = entry.seg;
      if (seg.moveAmp && seg.moveSpeed) {
        entry.group.position.x = Math.sin(t * seg.moveSpeed + (seg.movePhase ?? 0)) * seg.moveAmp;
      }
    }

    // Update crumbling tiles (shake + orange warning glow + fall tumble!)
    for (const tile of state.crumbleTiles) {
      const entry = this.crumbleMeshes.get(tile.id);
      if (!entry) continue;
      if (tile.state === 'shaking') {
        const shakeX = Math.sin(t * 58 + tile.z) * 0.12;
        const shakeZ = Math.cos(t * 52 + tile.x) * 0.1;
        entry.mesh.position.set(tile.x + shakeX, tile.y - 0.38, -(tile.z + shakeZ));
        entry.mat.emissive.setHex(0xff5500);
        entry.mat.emissiveIntensity = 0.55;
      } else if (tile.state === 'falling') {
        entry.mesh.position.set(tile.x, tile.y - 0.38, -tile.z);
        entry.mesh.rotation.x += dt * 2.8;
        entry.mesh.rotation.z += dt * 1.9;
        entry.mat.emissive.setHex(0x882200);
        entry.mat.emissiveIntensity = 0.25;
      } else {
        entry.mesh.position.set(tile.x, tile.y - 0.38, -tile.z);
      }
    }

    // Update hero ball: world-Y squash/stretch & pancake squish live on ballContainer,
    // while rolling quaternion lives on child ballMesh so squish ALWAYS aligns with World Y!
    const ball = state.ball;
    this.ballContainer.visible = !ball.popped;
    this.ballContainer.position.set(ball.x, ball.y, -ball.z);
    this.ballMesh.quaternion.set(ball.quat[0], ball.quat[1], ball.quat[2], ball.quat[3]);
    if (state.failed && state.failReason === 'squish') {
      this.ballContainer.scale.set(1.75, 0.22, 1.75);
      this.ballContainer.position.y = ball.y - 0.38;
    } else {
      const sy = ball.squash;
      const sxz = 1 / Math.sqrt(Math.max(0.45, sy));
      this.ballContainer.scale.set(sxz, sy, sxz);
    }

    // Ground contact drop shadow
    const surf = sampleTrackSurface(
      state.level.segments,
      ball.x,
      ball.z,
      t,
      0.22,
      ball.y + 0.9,
      state.crumbleTiles
    );
    if (surf && !ball.popped && ball.y >= surf.surfaceY) {
      const heightAbove = Math.max(0, ball.y - ball.radius - surf.surfaceY);
      const scale = Math.max(0.35, 1 - heightAbove * 0.12);
      this.ballShadow.visible = true;
      this.ballShadow.position.set(ball.x, surf.surfaceY + 0.05, -ball.z);
      this.ballShadow.scale.set(scale, scale, scale);
      (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.08,
        0.34 - heightAbove * 0.05
      );
    } else {
      this.ballShadow.visible = false;
    }

    // Sparkle trail when boosting or speeding fast
    if (!reducedMotion && !state.failed && (ball.boostTimer > 0 || ball.vz > state.level.cruiseSpeed + 3.2)) {
      this.sparkleTimer -= dt;
      if (this.sparkleTimer <= 0) {
        this.sparkleTimer = 0.045;
        const skin = getBallSkinById(this.skinId);
        this.spawnBurst(
          ball.x + (Math.random() - 0.5) * 0.5,
          ball.y - 0.15,
          ball.z - 0.5,
          1,
          skin.sparkleColors,
          2.2
        );
      }
    }

    // Sync Coins, Gems & Giant Stars
    const obj = this.scratch;
    const inView = (z: number) => z > ball.z - VIEW_BEHIND && z < ball.z + VIEW_AHEAD;
    for (const swarm of this.coinSwarms.all) swarm.begin();
    for (const c of state.coins) {
      if ((c.collected && c.collectAnim >= 1) || !inView(c.z)) continue;
      const bob = c.collected || reducedMotion ? 0 : Math.sin(t * 3.5 + c.z * 0.35) * 0.18;
      obj.position.set(c.x, c.y + bob, -c.z);
      obj.rotation.set(
        0,
        reducedMotion
          ? 0.45 + c.z * 0.15
          : t * (c.isGiantStar ? 2.4 : c.kind === 'gem' ? 3.2 : 2.9) + c.z * 0.2,
        0
      );
      obj.scale.setScalar(c.collected ? Math.max(0.05, 1 - c.collectAnim * 0.9) : 1);
      obj.updateMatrix();
      this.coinSwarms.swarmFor(c).push(obj.matrix);
    }
    for (const swarm of this.coinSwarms.all) swarm.end();

    // Sync Toy Blocks & Bowling Pins
    obj.scale.setScalar(1);
    for (const { swarm, bodies } of this.bodySwarms) {
      swarm.begin();
      for (const b of bodies) {
        if (!inView(b.z)) continue;
        obj.position.set(b.x, b.y, -b.z);
        obj.rotation.set(b.rx, b.ry, b.rz);
        obj.updateMatrix();
        swarm.push(obj.matrix);
      }
      swarm.end();
    }

    // Sync Swinging Pillows
    for (const p of state.swingPillows) {
      const pivot = this.pillowPivots.get(p.id);
      if (pivot) pivot.rotation.z = p.angle;
    }

    // Sync Smashing Hammers & pulsing danger floor target
    for (const h of state.hammers) {
      const vis = this.hammerVisuals.get(h.id);
      if (!vis) continue;
      vis.headGroup.position.y = h.groundY + h.headHeight + 0.95;
      vis.warningMat.opacity = h.warningLevel > 0.02 ? 0.28 + h.warningLevel * 0.58 : 0.18;
    }

    // Sync Toy Spikes (pop-up height & warning plate glow)
    for (const sp of state.spikes) {
      const vis = this.spikeVisuals.get(sp.id);
      if (!vis) continue;
      vis.conesGroup.position.y = sp.groundY - (1 - sp.extended) * 1.05;
      vis.conesGroup.visible = sp.extended > 0.02;
      vis.warnMat.opacity = sp.warningLevel > 0.02 ? 0.3 + sp.warningLevel * 0.6 : 0;
    }

    // Sync Spinning Sweepers
    for (const sw of state.sweepers) {
      const grp = this.sweeperGroups.get(sw.id);
      if (grp) grp.rotation.y = sw.angle;
    }

    // Sync Side Pusher Pistons
    for (const ps of state.pushers) {
      const vis = this.pusherVisuals.get(ps.id);
      if (!vis) continue;
      vis.blockGroup.position.x = ps.currentX;
      const rodLen = Math.max(0.4, Math.abs(ps.currentX - ps.anchorX));
      vis.rod.scale.x = rodLen;
      vis.rod.position.x = (ps.anchorX + ps.currentX) * 0.5;
    }

    // Sync Bounce Pads
    for (const pad of state.bouncePads) {
      const grp = this.bounceGroups.get(pad.id);
      if (!grp) continue;
      if (pad.bounceAnim > 0) {
        const spring = Math.sin(pad.bounceAnim * Math.PI * 2) * 0.28 * pad.bounceAnim;
        grp.scale.set(1 - spring * 0.5, 1 + spring, 1 - spring * 0.5);
      } else {
        grp.scale.set(1, 1, 1);
      }
    }

    // Sync Bonus Gates (animated pennant flag + shimmering curtain fade on crossing)
    for (const g of state.bonusGates) {
      const vis = this.bonusGates.get(g.id);
      if (!vis) continue;
      const targetRot = g.reached ? 0 : -0.75;
      vis.flagPivot.rotation.z += (targetRot - vis.flagPivot.rotation.z) * Math.min(1, dt * 8);

      const targetOpacity = g.reached ? 0 : reducedMotion ? 0.32 : 0.32 + Math.sin(t * 3.5 + g.z) * 0.06;
      vis.curtainMat.opacity += (targetOpacity - vis.curtainMat.opacity) * Math.min(1, dt * 7);
      vis.curtain.visible = vis.curtainMat.opacity > 0.02;
    }

    this.stepParticles(dt);

    // Adaptive Portrait/Landscape Chase Camera
    const isPortrait = this.camera.aspect < 0.95;
    const camDist = isPortrait ? 10.8 : 9.0;
    const camHeight = isPortrait ? 6.6 : 5.4;
    const lookAhead = isPortrait ? 8.2 : 8.8;

    const targetCamX = ball.x * 0.68;
    const targetCamY = ball.y + camHeight;
    const targetCamZ = -(ball.z - camDist);

    const targetLookX = ball.x * 0.85;
    const targetLookY = ball.y + 0.45;
    const targetLookZ = -(ball.z + lookAhead);

    if (!this.cameraInitialized) {
      this.camPos.set(targetCamX, targetCamY, targetCamZ);
      this.camLook.set(targetLookX, targetLookY, targetLookZ);
      this.cameraInitialized = true;
    } else {
      const smooth = Math.min(1, dt * 7.2);
      this.camPos.x += (targetCamX - this.camPos.x) * smooth;
      this.camPos.y += (targetCamY - this.camPos.y) * Math.min(1, dt * 5.2);
      this.camPos.z += (targetCamZ - this.camPos.z) * Math.min(1, dt * 11);

      this.camLook.x += (targetLookX - this.camLook.x) * smooth;
      this.camLook.y += (targetLookY - this.camLook.y) * Math.min(1, dt * 6);
      this.camLook.z += (targetLookZ - this.camLook.z) * Math.min(1, dt * 11);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.sunLight.position.set(ball.x + 12, ball.y + 24, -ball.z + 10);
    this.sunLight.target.position.set(ball.x, ball.y, -ball.z - 8);
    this.sunLight.target.updateMatrixWorld();

    this.resolution.sample(performance.now());
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.particles.length = 0;

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
    });

    this.skyTexture?.dispose();
    this.skyTexture = null;
    for (const g of this.disposableGeometries) g.dispose();
    for (const m of this.disposableMaterials) m.dispose();
    for (const tex of this.disposableTextures) tex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // -------------------------------------------------------------------------
  // Track, Crumble & Hero Marble Builders
  // -------------------------------------------------------------------------

  private createSkyGradientTexture(
    topHex: string,
    bottomHex: string,
    horizonHex: string
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, topHex);
      grad.addColorStop(0.68, bottomHex);
      grad.addColorStop(1, horizonHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 4, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildTrackSegments(segments: readonly TrackSegment[]): void {
    const deckMats = new Map<string, THREE.Material>();
    const deckMat = (kind: TrackSegment['kind']) => {
      let mat = deckMats.get(kind);
      if (!mat) {
        const planks = createTrackDeckTexture(this, this.theme, kind);
        if (kind === 'ice') {
          const ice = this.kit.skin(planks, 0.14);
          ice.metalness = 0.14;
          ice.emissive.setHex(0x164e63);
          ice.emissiveIntensity = 0.16;
          mat = ice;
        } else {
          mat = this.kit.matte(planks);
        }
        deckMats.set(kind, mat);
      }
      return mat;
    };
    const sideMats = new Map<boolean, THREE.Material>();
    const sideMat = (icy: boolean) => {
      let mat = sideMats.get(icy);
      if (!mat) {
        const planks = createTrackSideTexture(this, this.theme, icy);
        mat = icy ? this.kit.skin(planks, 0.22) : this.kit.matte(planks);
        sideMats.set(icy, mat);
      }
      return mat;
    };
    const railMat = (color: string) => {
      const wood = createPaintedWoodTexture(this, color);
      wood.repeat.set(6, 1);
      return this.kit.skin(wood, 0.34);
    };
    const leftRailMat = railMat(this.theme.guardColorLeft);
    const rightRailMat = railMat(this.theme.guardColorRight);

    for (const seg of segments) {
      // Crumbling bridges are built tile by tile in buildCrumbleTiles
      if (seg.kind === 'crumble') continue;

      const group = new THREE.Group();
      const len = seg.zEnd - seg.zStart;
      const slices = Math.max(2, Math.ceil(len / 2.2));
      const cols = seg.kind === 'halfpipe' ? 12 : 2;
      const thickness = seg.kind === 'beam' ? 0.55 : 0.85;

      const isIcy = seg.kind === 'ice' || Boolean(seg.icy);
      const texKey =
        seg.kind === 'finish'
          ? 'finish'
          : seg.kind === 'start'
            ? 'start'
            : isIcy
              ? 'ice'
              : seg.kind === 'beam'
                ? 'beam'
                : 'normal';

      const repeatY = Math.max(1, len / 6.5);

      const topPositions: number[] = [];
      const topUvs: number[] = [];
      const topIndices: number[] = [];
      const sidePositions: number[] = [];
      const sideUvs: number[] = [];
      const sideIndices: number[] = [];
      const leftRailPts: THREE.Vector3[] = [];
      const rightRailPts: THREE.Vector3[] = [];

      for (let i = 0; i <= slices; i++) {
        const z = seg.zStart + (len * i) / slices;
        const evald = evaluateSegmentAt(seg, z, 0);
        const cx = seg.kind === 'moving' ? seg.xStart : evald.centerX;
        const hw = evald.halfWidth;
        const baseY = evald.baseY;
        const tilt = seg.tiltSlope ?? 0;
        const vCoord = (repeatY * (z - seg.zStart)) / len;
        const sideU = (z - seg.zStart) / 6.5;

        for (let j = 0; j <= cols; j++) {
          const u = j / cols;
          const normX = u * 2 - 1;
          const dx = normX * hw;
          const x = cx + dx;
          let y = baseY + dx * tilt;
          if (seg.kind === 'halfpipe' && seg.pipeDepth) {
            y += seg.pipeDepth * normX * normX;
          }
          topPositions.push(x, y, -z);
          topUvs.push(u, vCoord);
        }

        const edgeLift = seg.kind === 'halfpipe' && seg.pipeDepth ? seg.pipeDepth : 0;
        const ly = baseY + edgeLift - hw * tilt;
        const ry = baseY + edgeLift + hw * tilt;
        leftRailPts.push(new THREE.Vector3(cx - hw + 0.12, ly + 0.46, -z));
        rightRailPts.push(new THREE.Vector3(cx + hw - 0.12, ry + 0.46, -z));

        // Beveled wooden plank side walls & gently chamfered underside
        const lx = cx - hw;
        const rx = cx + hw;
        const inset = Math.min(0.18, hw * 0.12);
        sidePositions.push(
          lx,
          ly,
          -z,
          lx + inset,
          ly - thickness,
          -z,
          rx,
          ry,
          -z,
          rx - inset,
          ry - thickness,
          -z
        );
        sideUvs.push(sideU, 1, sideU, 0, sideU, 1, sideU, 0);
      }

      const stride = cols + 1;
      for (let i = 0; i < slices; i++) {
        for (let j = 0; j < cols; j++) {
          const a = i * stride + j;
          const b = a + 1;
          const c = (i + 1) * stride + j;
          const d = c + 1;
          topIndices.push(a, b, d, a, d, c);
        }
        const s0 = i * 4;
        const s1 = (i + 1) * 4;
        sideIndices.push(s0 + 0, s1 + 0, s1 + 1, s0 + 0, s1 + 1, s0 + 1);
        sideIndices.push(s0 + 2, s0 + 3, s1 + 3, s0 + 2, s1 + 3, s1 + 2);
        sideIndices.push(s0 + 1, s1 + 1, s1 + 3, s0 + 1, s1 + 3, s0 + 3);
      }

      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPositions, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
      topGeo.setIndex(topIndices);
      topGeo.computeVertexNormals();

      const topMesh = this.kit.solo(topGeo, deckMat(texKey));
      topMesh.receiveShadow = true;
      group.add(topMesh);

      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePositions, 3));
      sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sideUvs, 2));
      sideGeo.setIndex(sideIndices);
      sideGeo.computeVertexNormals();

      const sideMesh = this.kit.solo(sideGeo, sideMat(isIcy));
      sideMesh.receiveShadow = true;
      group.add(sideMesh);

      if (seg.guardLeft) this.addGuardrail(group, leftRailPts, leftRailMat, seg.kind === 'moving');
      if (seg.guardRight) this.addGuardrail(group, rightRailPts, rightRailMat, seg.kind === 'moving');

      this.scene.add(group);
      if (seg.kind === 'moving') {
        this.movingSegments.set(seg.id, { group, seg });
      }
    }
  }

  private addGuardrail(
    group: THREE.Group,
    pts: THREE.Vector3[],
    railMat: THREE.Material,
    moves: boolean
  ): void {
    const curve = new THREE.CatmullRomCurve3(pts);
    // One length per deck slice, so the rail bends exactly where the deck does
    const tube = this.kit.solo(
      new THREE.TubeGeometry(curve, Math.max(8, pts.length - 1), RAIL_RADIUS, RAIL_SIDES, false),
      railMat
    );
    tube.castShadow = true;
    group.add(tube);

    // Hardware is placed on the finished curve by arc length, the way the tube itself is built,
    // so clamps stay on the wood through bends. The end clamps close the tube.
    const spans = Math.max(1, Math.round(curve.getLength() / 4.4));
    const posts: THREE.Matrix4[] = [];
    const clamps: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const at = new THREE.Vector3();
    const forward = new THREE.Vector3();
    for (let i = 0; i <= spans; i++) {
      const u = i / spans;
      curve.getPointAt(u, at);
      curve.getTangentAt(u, forward);
      if (i === 0) at.addScaledVector(forward, 0.1);
      if (i === spans) at.addScaledVector(forward, -0.1);
      posts.push(place(at.x, at.y, at.z));
      this.scratch.position.copy(at);
      this.scratch.scale.setScalar(1);
      this.scratch.quaternion.setFromUnitVectors(Z_AXIS, forward);
      this.scratch.updateMatrix();
      (i === 0 || i === spans ? caps : clamps).push(this.scratch.matrix.clone());
    }
    const parts = [
      [railPostProp(this.kit), posts],
      [railClampProp(this.kit, false), clamps],
      [railClampProp(this.kit, true), caps],
    ] as const;
    for (const [prop, places] of parts) {
      if (places.length === 0) continue;
      if (moves) this.kit.scatter(group, prop, places);
      else for (const m of places) this.kit.stamp(prop, m);
    }
  }

  private buildCrumbleTiles(state: RollWorldState): void {
    if (state.crumbleTiles.length === 0) return;
    const tileTex = createCrumbleTileTexture(this);
    for (const tile of state.crumbleTiles) {
      const mat = this.kit.skin(tileTex, 0.58);
      const mesh = this.kit.solo(new THREE.BoxGeometry(tile.width, 0.72, tile.length), mat);
      mesh.position.set(tile.x, tile.y - 0.38, -tile.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.crumbleMeshes.set(tile.id, { mesh, mat });
    }
  }

  private createBallMesh(skinId: string): THREE.Mesh {
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 512;
    texCanvas.height = 256;
    paintBallSkinCanvas(texCanvas, skinId);

    const tex = this.trackTex(new THREE.CanvasTexture(texCanvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const resolvedId = getBallSkinById(skinId).id;
    const isMetallic = resolvedId === 'royal_gold';
    const isCrystal = resolvedId === 'frost_crystal';

    const mat = this.kit.skin(tex, isCrystal ? 0.12 : 0.18);
    mat.metalness = isMetallic ? 0.25 : 0.06;
    const mesh = this.kit.solo(new THREE.SphereGeometry(BALL_RADIUS, 36, 24), mat);
    mesh.castShadow = true;
    return mesh;
  }

  private createBlobShadow(): THREE.Mesh {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(35, 22, 12, 0.85)');
      g.addColorStop(1, 'rgba(35, 22, 12, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    const geo = new THREE.PlaneGeometry(BALL_RADIUS * 2.5, BALL_RADIUS * 2.5);
    geo.rotateX(-Math.PI / 2);
    return this.kit.solo(geo, this.kit.film(0.34, tex));
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colors: readonly string[],
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const col = colors[i % colors.length];
      let swarm = this.sparkSwarms.get(col);
      if (!swarm) {
        const spark = this.kit.prop(`spark ${col}`, () =>
          new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), this.kit.glow(new THREE.Color(col).getHex()))
        );
        swarm = this.kit.swarm(this.scene, spark, MAX_PARTICLES);
        this.sparkSwarms.set(col, swarm);
      }

      const ang = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        swarm,
        x,
        y,
        z: -z,
        rx: 0,
        ry: 0,
        vx: Math.cos(ang) * spd * 0.7,
        vy: up * spd,
        vz: Math.sin(ang) * spd * 0.7,
        vrx: (Math.random() - 0.5) * 10,
        vry: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        gravity: 14,
      });
    }
  }

  private stepParticles(dt: number): void {
    const obj = this.scratch;
    for (const swarm of this.sparkSwarms.values()) swarm.begin();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      obj.position.set(p.x, p.y, p.z);
      obj.rotation.set(p.rx, p.ry, 0);
      obj.scale.setScalar(Math.max(0.05, 1 - p.life / p.maxLife));
      obj.updateMatrix();
      p.swarm.push(obj.matrix);
    }
    for (const swarm of this.sparkSwarms.values()) swarm.end();
  }
}
