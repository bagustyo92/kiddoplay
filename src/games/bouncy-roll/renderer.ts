import * as THREE from 'three';
import { BALL_RADIUS, evaluateSegmentAt, sampleTrackSurface } from './engine';
import { getRollWorldTheme } from './levels';
import { getBallSkinById, paintBallSkinCanvas } from './skins';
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

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface HammerVisual {
  headGroup: THREE.Group;
  warningMat: THREE.MeshBasicMaterial;
}

interface SpikeVisual {
  conesGroup: THREE.Group;
  warnMat: THREE.MeshBasicMaterial;
}

interface PusherVisual {
  blockGroup: THREE.Group;
  rodMesh: THREE.Mesh;
}

export class BouncyRollRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly theme: RollWorldTheme;
  private darkMode: boolean;
  private skyTexture: THREE.CanvasTexture | null = null;
  private cloudMat: THREE.MeshStandardMaterial | null = null;

  private readonly ballContainer: THREE.Group;
  private readonly ballMesh: THREE.Mesh;
  private readonly ballShadow: THREE.Mesh;

  private readonly movingSegments = new Map<string, { group: THREE.Group; seg: TrackSegment }>();
  private readonly crumbleMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }>();
  private readonly coinMeshes = new Map<string, THREE.Object3D>();
  private readonly foamMeshes = new Map<string, THREE.Mesh>();
  private readonly pinMeshes = new Map<string, THREE.Object3D>();
  private readonly pillowGroups = new Map<string, { pivot: THREE.Group }>();
  private readonly hammerVisuals = new Map<string, HammerVisual>();
  private readonly spikeVisuals = new Map<string, SpikeVisual>();
  private readonly sweeperGroups = new Map<string, THREE.Group>();
  private readonly pusherVisuals = new Map<string, PusherVisual>();
  private readonly bounceGroups = new Map<string, THREE.Group>();
  private readonly bonusGateFlags = new Map<string, THREE.Object3D>();
  private boostTextures: THREE.CanvasTexture[] = [];

  private readonly particles: Particle[] = [];
  private readonly particleGeo: THREE.BoxGeometry;
  private readonly particleMats = new Map<string, THREE.MeshBasicMaterial>();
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
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(56, 1, 0.2, 230);

    this.hemiLight = new THREE.HemisphereLight(this.theme.ambientLight, 0xe8f6ff, 1.35);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.theme.sunLight, 1.15);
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

    this.particleGeo = this.trackGeo(new THREE.BoxGeometry(0.25, 0.25, 0.25));

    // Build entire 3D course
    this.buildTrackSegments(initialState.level.segments);
    this.buildCrumbleTiles(initialState);
    this.buildWorldScenery(initialState);
    this.buildBoostPads(initialState);
    this.buildBouncePads(initialState);
    this.buildSwingPillows(initialState);
    this.buildHammers(initialState);
    this.buildSpikes(initialState);
    this.buildSweepers(initialState);
    this.buildPushers(initialState);
    this.buildFoamBlocks(initialState);
    this.buildBonusGates(initialState);
    this.buildFinishArchAndPins(initialState);
    this.buildCoins(initialState);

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

  private applyThemeLighting(): void {
    this.skyTexture?.dispose();
    if (this.darkMode) {
      const darkSky = DARK_WORLD_SKY[this.theme.id];
      this.skyTexture = this.createSkyGradientTexture(
        darkSky.skyTop,
        darkSky.skyBottom,
        darkSky.skyHorizon
      );
      this.scene.background = this.skyTexture;
      this.scene.fog = new THREE.Fog(darkSky.fogColor, 62, 165);
      this.hemiLight.color.setHex(0xe3d1bc);
      this.hemiLight.groundColor.setHex(0x634d3d);
      this.hemiLight.intensity = 1.08;
      this.sunLight.color.setHex(0xffe0b2);
      this.sunLight.intensity = 1.05;
      this.renderer.toneMappingExposure = 0.96;
      if (this.cloudMat) {
        this.cloudMat.color.setHex(0xc8bfd4);
        this.cloudMat.emissive.setHex(0x3a344f);
        this.cloudMat.emissiveIntensity = 0.24;
      }
    } else {
      this.skyTexture = this.createSkyGradientTexture(
        this.theme.skyTop,
        this.theme.skyBottom,
        '#FFFDF5'
      );
      this.scene.background = this.skyTexture;
      this.scene.fog = new THREE.Fog(this.theme.fogColor, 62, 165);
      this.hemiLight.color.setHex(this.theme.ambientLight);
      this.hemiLight.groundColor.setHex(0xe8f6ff);
      this.hemiLight.intensity = 1.35;
      this.sunLight.color.setHex(this.theme.sunLight);
      this.sunLight.intensity = 1.15;
      this.renderer.toneMappingExposure = 1.08;
      if (this.cloudMat) {
        this.cloudMat.color.setHex(0xffffff);
        this.cloudMat.emissive.setHex(0xdceeff);
        this.cloudMat.emissiveIntensity = 0.28;
      }
    }
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const aspect = safeW / safeH;
    this.camera.fov = aspect < 0.85 ? 66 : aspect < 1.15 ? 60 : 52;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH, false);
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

    for (const tex of this.boostTextures) {
      tex.offset.y = reducedMotion ? 0 : -((t * 1.9) % 1);
    }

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
    for (const c of state.coins) {
      const obj = this.coinMeshes.get(c.id);
      if (!obj) continue;
      if (c.collected && c.collectAnim >= 1) {
        obj.visible = false;
        continue;
      }
      obj.visible = true;
      const bob = c.collected || reducedMotion ? 0 : Math.sin(t * 3.5 + c.z * 0.35) * 0.18;
      obj.position.set(c.x, c.y + bob, -c.z);
      obj.rotation.y = reducedMotion
        ? 0.45 + c.z * 0.15
        : t * (c.isGiantStar ? 2.4 : c.kind === 'gem' ? 3.2 : 2.9) + c.z * 0.2;
      if (c.collected) {
        obj.scale.setScalar(Math.max(0.05, 1 - c.collectAnim * 0.9));
      }
    }

    // Sync Foam Blocks & Bowling Pins
    for (const blk of state.foamBlocks) {
      const mesh = this.foamMeshes.get(blk.id);
      if (!mesh) continue;
      mesh.position.set(blk.x, blk.y, -blk.z);
      mesh.rotation.set(blk.rx, blk.ry, blk.rz);
    }

    for (const pin of state.bowlingPins) {
      const obj = this.pinMeshes.get(pin.id);
      if (!obj) continue;
      obj.position.set(pin.x, pin.y, -pin.z);
      obj.rotation.set(pin.rx, pin.ry, pin.rz);
    }

    // Sync Swinging Pillows
    for (const p of state.swingPillows) {
      const entry = this.pillowGroups.get(p.id);
      if (entry) entry.pivot.rotation.z = p.angle;
    }

    // Sync Smashing Hammers & pulsing danger floor target
    for (const h of state.hammers) {
      const vis = this.hammerVisuals.get(h.id);
      if (!vis) continue;
      vis.headGroup.position.y = h.groundY + h.headHeight + 0.95;
      vis.warningMat.opacity = h.warningLevel > 0.02 ? 0.22 + h.warningLevel * 0.62 : 0.14;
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
      vis.rodMesh.scale.x = rodLen;
      vis.rodMesh.position.x = (ps.anchorX + ps.currentX) * 0.5;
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

    // Sync Bonus Gates
    for (const g of state.bonusGates) {
      const flag = this.bonusGateFlags.get(g.id);
      if (!flag) continue;
      const targetRot = g.reached ? 0 : -0.75;
      flag.rotation.z += (targetRot - flag.rotation.z) * Math.min(1, dt * 8);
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

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles.length = 0;

    this.skyTexture?.dispose();
    this.skyTexture = null;
    for (const g of this.disposableGeometries) g.dispose();
    for (const m of this.disposableMaterials) m.dispose();
    for (const tex of this.disposableTextures) tex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // -------------------------------------------------------------------------
  // Builders
  // -------------------------------------------------------------------------

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.disposableGeometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.disposableMaterials.push(m);
    return m;
  }

  private trackTex<T extends THREE.Texture>(t: T): T {
    this.disposableTextures.push(t);
    return t;
  }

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

  private createTrackDeckTexture(kind: TrackSegment['kind']): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      if (kind === 'finish' || kind === 'start') {
        const sq = 32;
        for (let y = 0; y < 256; y += sq) {
          for (let x = 0; x < 256; x += sq) {
            const odd = (x / sq + y / sq) % 2 === 0;
            ctx.fillStyle = odd ? '#FFFFFF' : kind === 'finish' ? '#FFD93D' : this.theme.trackMain;
            ctx.fillRect(x, y, sq, sq);
          }
        }
        ctx.fillStyle = this.theme.trackTrim;
        ctx.fillRect(0, 0, 18, 256);
        ctx.fillRect(238, 0, 18, 256);
      } else if (kind === 'ice') {
        ctx.fillStyle = '#A5F3FC';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#CFFAFE';
        ctx.fillRect(0, 0, 256, 128);
        // Glossy ice sheen streaks
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 14;
        for (let i = -256; i < 512; i += 88) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + 120, 256);
          ctx.stroke();
        }
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(0, 0, 18, 256);
        ctx.fillRect(238, 0, 18, 256);
      } else if (kind === 'beam') {
        // High-contrast bright toy balance beam with edge stripes
        ctx.fillStyle = '#FFF1B8';
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#FFD93D';
        ctx.fillRect(0, 0, 32, 256);
        ctx.fillRect(224, 0, 32, 256);
        ctx.fillStyle = '#FF6B6B';
        for (let y = 0; y < 256; y += 64) {
          ctx.fillRect(0, y, 32, 32);
          ctx.fillRect(224, y, 32, 32);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(114, 24, 28, 84);
        ctx.fillRect(114, 152, 28, 84);
      } else {
        ctx.fillStyle = this.theme.trackMain;
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = this.theme.trackStripe;
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillRect(118, 24, 20, 80);
        ctx.fillRect(118, 152, 20, 80);
        ctx.fillStyle = this.theme.trackTrim;
        ctx.fillRect(0, 0, 20, 256);
        ctx.fillRect(236, 0, 20, 256);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(20, 0, 6, 256);
        ctx.fillRect(230, 0, 6, 256);
      }
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  private buildTrackSegments(segments: readonly TrackSegment[]): void {
    const texCache: Record<string, THREE.CanvasTexture> = {
      normal: this.createTrackDeckTexture('normal'),
      start: this.createTrackDeckTexture('start'),
      finish: this.createTrackDeckTexture('finish'),
      ice: this.createTrackDeckTexture('ice'),
      beam: this.createTrackDeckTexture('beam'),
    };

    const sideMat = this.trackMat(new THREE.MeshStandardMaterial({ color: this.theme.trackTrim, roughness: 0.55 }));
    const iceSideMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }));
    const guardLeftMat = this.trackMat(new THREE.MeshStandardMaterial({ color: this.theme.guardColorLeft, roughness: 0.35 }));
    const guardRightMat = this.trackMat(new THREE.MeshStandardMaterial({ color: this.theme.guardColorRight, roughness: 0.35 }));
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));

    for (const seg of segments) {
      // Crumbling bridges are built tile-by-tile in buildCrumbleTiles!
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
      const segTex = this.trackTex(texCache[texKey].clone());
      segTex.needsUpdate = true;
      segTex.repeat.set(1, Math.max(1, len / 6.5));

      const topMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: segTex,
          roughness: isIcy ? 0.14 : 0.45,
          metalness: isIcy ? 0.14 : 0.04,
          emissive: isIcy ? 0x164e63 : 0x000000,
          emissiveIntensity: isIcy ? 0.16 : 0,
        })
      );

      const topPositions: number[] = [];
      const topUvs: number[] = [];
      const topIndices: number[] = [];
      const sidePositions: number[] = [];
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
        const vCoord = (z - seg.zStart) / len;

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

        const lx = cx - hw;
        const rx = cx + hw;
        sidePositions.push(lx, ly, -z, lx, ly - thickness, -z, rx, ry, -z, rx, ry - thickness, -z);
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

      const topGeo = this.trackGeo(new THREE.BufferGeometry());
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPositions, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
      topGeo.setIndex(topIndices);
      topGeo.computeVertexNormals();

      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.receiveShadow = true;
      group.add(topMesh);

      const sideGeo = this.trackGeo(new THREE.BufferGeometry());
      sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePositions, 3));
      sideGeo.setIndex(sideIndices);
      sideGeo.computeVertexNormals();

      const sideMesh = new THREE.Mesh(sideGeo, isIcy ? iceSideMat : sideMat);
      sideMesh.receiveShadow = true;
      group.add(sideMesh);

      if (seg.guardLeft && leftRailPts.length >= 2) {
        this.addGuardrail(group, leftRailPts, guardLeftMat, postMat);
      }
      if (seg.guardRight && rightRailPts.length >= 2) {
        this.addGuardrail(group, rightRailPts, guardRightMat, postMat);
      }

      this.scene.add(group);
      if (seg.kind === 'moving') {
        this.movingSegments.set(seg.id, { group, seg });
      }
    }
  }

  private buildCrumbleTiles(state: RollWorldState): void {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#D97742';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#6B2D16';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 120, 120);
      // Cracked fracture lines so kids instantly recognize crumbling tiles!
      ctx.strokeStyle = '#FFD93D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, 18);
      ctx.lineTo(58, 56);
      ctx.lineTo(104, 34);
      ctx.moveTo(58, 56);
      ctx.lineTo(44, 108);
      ctx.moveTo(58, 56);
      ctx.lineTo(96, 98);
      ctx.stroke();
    }
    const tileTex = this.trackTex(new THREE.CanvasTexture(c));
    tileTex.colorSpace = THREE.SRGBColorSpace;

    for (const tile of state.crumbleTiles) {
      const geo = this.trackGeo(new THREE.BoxGeometry(tile.width, 0.72, tile.length));
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: tileTex,
          roughness: 0.6,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(tile.x, tile.y - 0.38, -tile.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.crumbleMeshes.set(tile.id, { mesh, mat });
    }
  }

  private addGuardrail(
    group: THREE.Group,
    pts: THREE.Vector3[],
    railMat: THREE.Material,
    postMat: THREE.Material
  ): void {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = this.trackGeo(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 2), 0.24, 10, false));
    const tube = new THREE.Mesh(tubeGeo, railMat);
    tube.castShadow = true;
    group.add(tube);

    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.56, 8));
    for (let i = 0; i < pts.length; i += 3) {
      const pt = pts[i];
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(pt.x, pt.y - 0.24, pt.z);
      group.add(post);
    }
  }

  private buildBoostPads(state: RollWorldState): void {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#252F4A';
      ctx.fillRect(0, 0, 128, 256);
      const colors = ['#FF595E', '#FFD93D', '#6BCB77', '#4D96FF'];
      for (let i = 0; i < 4; i++) {
        const y = i * 64 + 46;
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(64, y - 34);
        ctx.lineTo(108, y);
        ctx.stroke();
      }
    }

    const baseTex = this.trackTex(new THREE.CanvasTexture(c));
    baseTex.colorSpace = THREE.SRGBColorSpace;
    baseTex.wrapS = THREE.RepeatWrapping;
    baseTex.wrapT = THREE.RepeatWrapping;
    this.boostTextures.push(baseTex);

    const mat = this.trackMat(new THREE.MeshBasicMaterial({ map: baseTex }));

    for (const pad of state.boostPads) {
      const geo = this.trackGeo(new THREE.PlaneGeometry(pad.width, pad.length));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2 + Math.atan(pad.slopeY);
      mesh.position.set(pad.x, pad.y + 0.06, -pad.z);
      this.scene.add(mesh);
    }
  }

  private buildBouncePads(state: RollWorldState): void {
    const stalkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.5 }));
    const capMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xff5c8a, roughness: 0.35 }));
    const dotMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));

    const stalkGeo = this.trackGeo(new THREE.CylinderGeometry(0.68, 0.85, 0.55, 14));
    const capGeo = this.trackGeo(new THREE.SphereGeometry(1.55, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
    const dotGeo = this.trackGeo(new THREE.SphereGeometry(0.24, 10, 8));

    for (const pad of state.bouncePads) {
      const grp = new THREE.Group();
      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      stalk.position.y = 0.25;
      grp.add(stalk);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.scale.set(pad.radius / 1.55, 0.52, pad.radius / 1.55);
      cap.position.y = 0.32;
      cap.castShadow = true;
      grp.add(cap);

      const dotAngles = [0, 1.25, 2.5, 3.75, 5.0];
      for (const ang of dotAngles) {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(Math.cos(ang) * 0.88, 0.86, Math.sin(ang) * 0.88);
        dot.scale.y = 0.45;
        grp.add(dot);
      }

      grp.position.set(pad.x, pad.y, -pad.z);
      this.scene.add(grp);
      this.bounceGroups.set(pad.id, grp);
    }
  }

  private buildSwingPillows(state: RollWorldState): void {
    const archMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.4 }));
    const rodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffd93d, roughness: 0.35 }));

    for (const p of state.swingPillows) {
      const archGrp = new THREE.Group();
      const pillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, p.armLength + 2.4, 10));
      const leftPillar = new THREE.Mesh(pillarGeo, archMat);
      leftPillar.position.set(p.pivotX - 4.4, p.pivotY - (p.armLength + 2.4) * 0.5, -p.z);
      const rightPillar = new THREE.Mesh(pillarGeo, archMat);
      rightPillar.position.set(p.pivotX + 4.4, p.pivotY - (p.armLength + 2.4) * 0.5, -p.z);
      const topBeamGeo = this.trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 9.2, 10));
      const topBeam = new THREE.Mesh(topBeamGeo, archMat);
      topBeam.rotation.z = Math.PI / 2;
      topBeam.position.set(p.pivotX, p.pivotY, -p.z);
      archGrp.add(leftPillar, rightPillar, topBeam);
      this.scene.add(archGrp);

      const pivot = new THREE.Group();
      pivot.position.set(p.pivotX, p.pivotY, -p.z);

      const rodGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, p.armLength, 8));
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.y = -p.armLength * 0.5;
      pivot.add(rod);

      const pillowMat = this.trackMat(new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.45 }));
      const pillowGeo = this.trackGeo(new THREE.SphereGeometry(p.pillowRadius, 18, 14));
      const pillow = new THREE.Mesh(pillowGeo, pillowMat);
      pillow.scale.set(1.12, 0.96, 0.78);
      pillow.position.y = -p.armLength;
      pillow.castShadow = true;
      pivot.add(pillow);

      const btnGeo = this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
      const btnMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
      const btn = new THREE.Mesh(btnGeo, btnMat);
      btn.position.set(0, -p.armLength, p.pillowRadius * 0.68);
      pivot.add(btn);

      this.scene.add(pivot);
      this.pillowGroups.set(p.id, { pivot });
    }
  }

  private buildHammers(state: RollWorldState): void {
    const frameMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.45 }));
    const shaftMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffd93d, roughness: 0.35 }));
    const capMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));

    for (const h of state.hammers) {
      // Twin gantry arch holding the smashing mallet
      const gantryH = 7.4;
      const pGeo = this.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, gantryH, 10));
      const lp = new THREE.Mesh(pGeo, frameMat);
      lp.position.set(h.x - h.width * 0.5 - 1.1, h.groundY + gantryH * 0.5, -h.z);
      const rp = new THREE.Mesh(pGeo, frameMat);
      rp.position.set(h.x + h.width * 0.5 + 1.1, h.groundY + gantryH * 0.5, -h.z);
      const beam = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(h.width + 2.8, 0.45, 0.65)),
        frameMat
      );
      beam.position.set(h.x, h.groundY + gantryH, -h.z);
      this.scene.add(lp, rp, beam);

      // Pulsing floor warning target zone
      const warnMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff3b30,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        })
      );
      const warnPlane = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(h.width + 0.4, h.length + 0.4)),
        warnMat
      );
      warnPlane.rotation.x = -Math.PI / 2;
      warnPlane.position.set(h.x, h.groundY + 0.06, -h.z);
      this.scene.add(warnPlane);

      // Chunky toy smashing hammer head + piston stem
      const headGroup = new THREE.Group();
      headGroup.position.set(h.x, h.groundY + h.headHeight + 0.95, -h.z);

      const headMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: h.color, roughness: 0.3, metalness: 0.08 })
      );
      const mallet = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.95, 0.95, h.width, 18)),
        headMat
      );
      mallet.rotation.z = Math.PI / 2;
      mallet.castShadow = true;
      headGroup.add(mallet);

      // Decorative white rings on mallet ends
      const ringGeo = this.trackGeo(new THREE.CylinderGeometry(1.02, 1.02, 0.25, 18));
      const leftCap = new THREE.Mesh(ringGeo, capMat);
      leftCap.rotation.z = Math.PI / 2;
      leftCap.position.x = -h.width * 0.44;
      const rightCap = new THREE.Mesh(ringGeo, capMat);
      rightCap.rotation.z = Math.PI / 2;
      rightCap.position.x = h.width * 0.44;
      headGroup.add(leftCap, rightCap);

      // Vertical piston shaft rising into gantry
      const shaft = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 5.6, 10)),
        shaftMat
      );
      shaft.position.y = 3.2;
      headGroup.add(shaft);

      this.scene.add(headGroup);
      this.hammerVisuals.set(h.id, { headGroup, warningMat: warnMat });
    }
  }

  private buildSpikes(state: RollWorldState): void {
    const baseMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.5 }));
    const coneMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4757,
        emissive: 0x550000,
        emissiveIntensity: 0.2,
        roughness: 0.28,
      })
    );
    const tipMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));

    for (const sp of state.spikes) {
      // Base slot plate
      const plate = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(sp.width, 0.16, sp.length)),
        baseMat
      );
      plate.position.set(sp.x, sp.groundY + 0.04, -sp.z);
      this.scene.add(plate);

      // Pop-up warning glow strip
      const warnMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffd93d,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      const warnMesh = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(sp.width + 0.35, sp.length + 0.35)),
        warnMat
      );
      warnMesh.rotation.x = -Math.PI / 2;
      warnMesh.position.set(sp.x, sp.groundY + 0.13, -sp.z);
      this.scene.add(warnMesh);

      // Rows of red-and-white striped cartoon toy cones
      const conesGroup = new THREE.Group();
      conesGroup.position.set(sp.x, sp.groundY, -sp.z);
      const cols = Math.max(2, Math.round(sp.width / 0.95));
      const rows = Math.max(1, Math.round(sp.length / 0.95));
      const coneGeo = this.trackGeo(new THREE.ConeGeometry(0.32, 0.98, 10));
      const bandGeo = this.trackGeo(new THREE.ConeGeometry(0.16, 0.36, 10));

      for (let r = 0; r < rows; r++) {
        const dz = rows === 1 ? 0 : ((r / (rows - 1)) - 0.5) * (sp.length - 0.7);
        for (let c = 0; c < cols; c++) {
          const dx = cols === 1 ? 0 : ((c / (cols - 1)) - 0.5) * (sp.width - 0.7);
          const cone = new THREE.Mesh(coneGeo, coneMat);
          cone.position.set(dx, 0.52, dz);
          cone.castShadow = true;
          const tip = new THREE.Mesh(bandGeo, tipMat);
          tip.position.set(dx, 0.85, dz);
          conesGroup.add(cone, tip);
        }
      }

      this.scene.add(conesGroup);
      this.spikeVisuals.set(sp.id, { conesGroup, warnMat });
    }
  }

  private buildSweepers(state: RollWorldState): void {
    const hubMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.35 }));
    const capMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));

    for (const sw of state.sweepers) {
      const grp = new THREE.Group();
      grp.position.set(sw.x, sw.groundY + 0.72, -sw.z);

      const hub = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.65, 0.75, 1.3, 14)),
        hubMat
      );
      hub.castShadow = true;
      grp.add(hub);

      const barMat = this.trackMat(new THREE.MeshStandardMaterial({ color: sw.color, roughness: 0.32 }));
      const bar = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.28, 0.28, sw.radius * 2, 12)),
        barMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.castShadow = true;
      grp.add(bar);

      const endGeo = this.trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
      const leftEnd = new THREE.Mesh(endGeo, capMat);
      leftEnd.position.x = -sw.radius;
      const rightEnd = new THREE.Mesh(endGeo, capMat);
      rightEnd.position.x = sw.radius;
      grp.add(leftEnd, rightEnd);

      this.scene.add(grp);
      this.sweeperGroups.set(sw.id, grp);
    }
  }

  private buildPushers(state: RollWorldState): void {
    const rodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
    const stripeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));

    for (const ps of state.pushers) {
      const rodMesh = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1, 0.36, 0.42)),
        rodMat
      );
      rodMesh.position.set(ps.anchorX, ps.groundY + 0.75, -ps.z);
      this.scene.add(rodMesh);

      const blockGroup = new THREE.Group();
      blockGroup.position.set(ps.anchorX, ps.groundY + 0.85, -ps.z);
      const blkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: ps.color, roughness: 0.35 }));
      const blk = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(ps.width, 1.5, ps.depth)),
        blkMat
      );
      blk.castShadow = true;
      blockGroup.add(blk);

      // Cute bumper face pad on pushing side
      const pad = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.22, 1.15, ps.depth * 0.82)),
        stripeMat
      );
      pad.position.x = ps.side === 'left' ? ps.width * 0.5 + 0.08 : -ps.width * 0.5 - 0.08;
      blockGroup.add(pad);

      this.scene.add(blockGroup);
      this.pusherVisuals.set(ps.id, { blockGroup, rodMesh });
    }
  }

  private buildFoamBlocks(state: RollWorldState): void {
    for (const blk of state.foamBlocks) {
      const geo = this.trackGeo(new THREE.BoxGeometry(blk.size, blk.size, blk.size));
      const mat = this.trackMat(new THREE.MeshStandardMaterial({ color: blk.color, roughness: 0.5 }));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(blk.x, blk.y, -blk.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.foamMeshes.set(blk.id, mesh);
    }
  }

  private buildBonusGates(state: RollWorldState): void {
    const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    const bannerMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffd93d, roughness: 0.3 }));
    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 10));
    const flagGeo = this.trackGeo(new THREE.BoxGeometry(2.6, 0.85, 0.14));

    for (const g of state.bonusGates) {
      const grp = new THREE.Group();
      grp.position.set(g.x, g.y, -g.z);

      const leftPost = new THREE.Mesh(postGeo, postMat);
      leftPost.position.set(-4.1, 2.1, 0);
      const rightPost = new THREE.Mesh(postGeo, postMat);
      rightPost.position.set(4.1, 2.1, 0);
      grp.add(leftPost, rightPost);

      const flagPivot = new THREE.Group();
      flagPivot.position.set(-4.0, 3.7, 0);
      const flag = new THREE.Mesh(flagGeo, bannerMat);
      flag.position.set(1.3, 0, 0);
      flagPivot.add(flag);
      flagPivot.rotation.z = -0.75;
      grp.add(flagPivot);

      this.scene.add(grp);
      this.bonusGateFlags.set(g.id, flagPivot);
    }
  }

  private buildFinishArchAndPins(state: RollWorldState): void {
    const finishSeg = state.level.segments.find((s) => s.kind === 'finish');
    const fx = finishSeg ? finishSeg.xStart : 0;
    const fy = finishSeg ? finishSeg.yStart : 0;
    const fz = state.level.finishZ;

    // Giant Rainbow Finish Arch
    const archColors = [0xff595e, 0xffd93d, 0x6bcb77, 0x4d96ff];
    archColors.forEach((col, i) => {
      const radius = 5.8 - i * 0.42;
      const torusGeo = this.trackGeo(new THREE.TorusGeometry(radius, 0.25, 10, 28, Math.PI));
      const torusMat = this.trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }));
      const arch = new THREE.Mesh(torusGeo, torusMat);
      arch.position.set(fx, fy + 0.1, -fz);
      this.scene.add(arch);
    });

    const pinPts = [
      new THREE.Vector2(0.0, -0.85),
      new THREE.Vector2(0.32, -0.85),
      new THREE.Vector2(0.42, -0.35),
      new THREE.Vector2(0.38, 0.05),
      new THREE.Vector2(0.18, 0.38),
      new THREE.Vector2(0.24, 0.65),
      new THREE.Vector2(0.18, 0.85),
      new THREE.Vector2(0.0, 0.9),
    ];
    const pinBodyGeo = this.trackGeo(new THREE.LatheGeometry(pinPts, 16));
    const pinBodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.05 })
    );
    const kingBodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd93d,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const stripeGeo = this.trackGeo(new THREE.TorusGeometry(0.21, 0.055, 8, 16));
    const crownGeo = this.trackGeo(new THREE.ConeGeometry(0.28, 0.42, 5));
    const crownMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xff595e, emissive: 0x660011, roughness: 0.25 })
    );

    for (const pin of state.bowlingPins) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(pinBodyGeo, pin.isKingPin ? kingBodyMat : pinBodyMat);
      body.castShadow = true;
      grp.add(body);

      const stripeMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: pin.isKingPin ? '#FF595E' : pin.stripeColor,
          roughness: 0.3,
        })
      );
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.36;
      grp.add(stripe);

      if (pin.isKingPin) {
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 1.08;
        grp.add(crown);
        grp.scale.setScalar(1.36);
      }

      grp.position.set(pin.x, pin.y, -pin.z);
      this.scene.add(grp);
      this.pinMeshes.set(pin.id, grp);
    }
  }

  private buildCoins(state: RollWorldState): void {
    const coinGeo = this.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 18));
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe047,
        emissive: 0xffaa00,
        emissiveIntensity: 0.42,
        roughness: 0.24,
        metalness: 0.12,
      })
    );

    const gemGeo = this.trackGeo(new THREE.OctahedronGeometry(0.54, 0));
    const gemMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3ea5,
        emissive: 0x9d174d,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.25,
      })
    );

    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.95 : 0.44;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(px, py);
      else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.09,
        bevelSize: 0.08,
        bevelSegments: 2,
      })
    );
    starGeo.center();

    const starMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe44d,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.38,
        roughness: 0.2,
        metalness: 0.35,
      })
    );
    const haloGeo = this.trackGeo(new THREE.TorusGeometry(1.18, 0.06, 8, 24));
    const haloMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }));

    for (const c of state.coins) {
      if (c.isGiantStar) {
        const grp = new THREE.Group();
        const starMesh = new THREE.Mesh(starGeo, starMat);
        starMesh.castShadow = true;
        const halo = new THREE.Mesh(haloGeo, haloMat);
        grp.add(starMesh, halo);
        grp.position.set(c.x, c.y, -c.z);
        this.scene.add(grp);
        this.coinMeshes.set(c.id, grp);
      } else if (c.kind === 'gem') {
        const mesh = new THREE.Mesh(gemGeo, gemMat);
        mesh.scale.set(0.95, 1.25, 0.95);
        mesh.castShadow = true;
        mesh.position.set(c.x, c.y, -c.z);
        this.scene.add(mesh);
        this.coinMeshes.set(c.id, mesh);
      } else {
        const mesh = new THREE.Mesh(coinGeo, coinMat);
        mesh.castShadow = true;
        mesh.position.set(c.x, c.y, -c.z);
        this.scene.add(mesh);
        this.coinMeshes.set(c.id, mesh);
      }
    }
  }

  private buildWorldScenery(state: RollWorldState): void {
    const maxZ = state.level.finishZ + 38;
    const cloudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xdceeff,
        emissiveIntensity: 0.28,
        roughness: 0.9,
      })
    );
    this.cloudMat = cloudMat;
    const puffGeo = this.trackGeo(new THREE.SphereGeometry(1, 12, 10));

    for (let z = 10; z < maxZ; z += 18) {
      for (const side of [-1, 1]) {
        const seed = Math.sin(z * 12.9898 + side * 78.233) * 43758.5453;
        const rand = seed - Math.floor(seed);
        const distX = side * (16 + rand * 16);
        const heightY = -4 + (rand - 0.35) * 14;

        if (this.theme.decorKind === 'stars') {
          const planetColors = [0xff7eb6, 0x72efdd, 0xffd93d, 0xc77dff];
          const pMat = this.trackMat(
            new THREE.MeshStandardMaterial({
              color: planetColors[Math.floor(rand * planetColors.length) % planetColors.length],
              emissive: 0x221144,
              roughness: 0.4,
            })
          );
          const planet = new THREE.Mesh(puffGeo, pMat);
          const r = 1.6 + rand * 2.2;
          planet.scale.setScalar(r);
          planet.position.set(distX, heightY, -z);
          this.scene.add(planet);

          if (rand > 0.45) {
            const ringGeo = this.trackGeo(new THREE.TorusGeometry(r * 1.55, 0.16, 8, 22));
            const ringMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe66d }));
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = Math.PI * 0.38;
            ring.rotation.y = rand;
            ring.position.copy(planet.position);
            this.scene.add(ring);
          }
        } else if (this.theme.decorKind === 'frost') {
          // Floating snowy crystal peaks!
          const peakH = 5.5 + rand * 6.5;
          const peakGeo = this.trackGeo(new THREE.ConeGeometry(2.6 + rand * 1.8, peakH, 6));
          const peakMat = this.trackMat(
            new THREE.MeshStandardMaterial({
              color: rand > 0.5 ? 0xe0f7ff : 0x9ce8ff,
              emissive: 0x1e3a5f,
              emissiveIntensity: 0.14,
              roughness: 0.35,
            })
          );
          const peak = new THREE.Mesh(peakGeo, peakMat);
          peak.position.set(distX, heightY - 2, -z);
          this.scene.add(peak);
        } else if (this.theme.decorKind === 'lava') {
          // Floating toy volcano islands with glowing magma ring!
          const vGeo = this.trackGeo(new THREE.ConeGeometry(3.4 + rand * 1.6, 6.5, 7));
          const vMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4a2c38, roughness: 0.75 }));
          const volcano = new THREE.Mesh(vGeo, vMat);
          volcano.position.set(distX, heightY - 3, -z);
          this.scene.add(volcano);

          const lavaTop = new THREE.Mesh(
            this.trackGeo(new THREE.SphereGeometry(1.15, 10, 8)),
            this.trackMat(
              new THREE.MeshBasicMaterial({ color: rand > 0.5 ? 0xff7b00 : 0xffd93d })
            )
          );
          lavaTop.position.set(distX, heightY + 0.3, -z);
          this.scene.add(lavaTop);
        } else {
          // Fluffy clouds + world props
          const cloud = new THREE.Group();
          const offsets: Array<[number, number, number, number]> = [
            [0, 0, 0, 2.2],
            [-1.9, -0.35, 0.2, 1.6],
            [1.9, -0.3, -0.1, 1.7],
            [0.4, 0.75, 0.2, 1.5],
          ];
          for (const [ox, oy, oz, sc] of offsets) {
            const puff = new THREE.Mesh(puffGeo, cloudMat);
            puff.position.set(ox, oy, oz);
            puff.scale.setScalar(sc);
            cloud.add(puff);
          }
          cloud.position.set(distX, heightY, -z);
          this.scene.add(cloud);

          if (this.theme.decorKind === 'candy' && rand > 0.4) {
            const lolliStick = new THREE.Mesh(
              this.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 5, 8)),
              cloudMat
            );
            const lolliTop = new THREE.Mesh(
              this.trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 0.5, 18)),
              this.trackMat(
                new THREE.MeshStandardMaterial({ color: rand > 0.7 ? 0xff7eb6 : 0x7ee09b, roughness: 0.3 })
              )
            );
            lolliTop.rotation.x = Math.PI / 2;
            lolliTop.position.y = 3.2;
            const lolli = new THREE.Group();
            lolli.add(lolliStick, lolliTop);
            lolli.position.set(distX * 0.78, heightY - 2, -z - 6);
            this.scene.add(lolli);
          } else if (this.theme.decorKind === 'clouds' && rand > 0.55) {
            const balColors = [0xff6b8b, 0xffd93d, 0x5ac8fa, 0x6bcb77];
            const balMat = this.trackMat(
              new THREE.MeshStandardMaterial({
                color: balColors[Math.floor(rand * 4) % 4],
                emissive: 0x222222,
                emissiveIntensity: 0.12,
                roughness: 0.35,
              })
            );
            const balGroup = new THREE.Group();
            const bal = new THREE.Mesh(puffGeo, balMat);
            bal.scale.set(1.5, 1.85, 1.5);
            const basket = new THREE.Mesh(
              this.trackGeo(new THREE.BoxGeometry(0.75, 0.55, 0.75)),
              this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.7 }))
            );
            basket.position.y = -2.45;
            const rope = new THREE.Mesh(
              this.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6)),
              cloudMat
            );
            rope.position.y = -1.9;
            balGroup.add(bal, rope, basket);
            balGroup.position.set(distX * 0.85, heightY + 4.5, -z - 5);
            this.scene.add(balGroup);
          }
        }
      }
    }

    // Twinkling stars / snowfall / lava embers atmospheric points scaled to track length!
    if (this.theme.decorKind === 'stars' || this.theme.decorKind === 'frost' || this.theme.decorKind === 'lava') {
      const pts: number[] = [];
      const pointCount = Math.min(720, Math.max(260, Math.round(maxZ * 1.1)));
      for (let i = 0; i < pointCount; i++) {
        const s1 = Math.sin(i * 19.1) * 43758.5;
        const s2 = Math.sin(i * 37.7) * 28411.3;
        const s3 = Math.sin(i * 71.3) * 19191.7;
        const r1 = s1 - Math.floor(s1);
        const r2 = s2 - Math.floor(s2);
        const r3 = s3 - Math.floor(s3);
        pts.push((r1 - 0.5) * 90, -10 + r2 * 42, -r3 * (maxZ + 40));
      }
      const pGeo = this.trackGeo(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const pColor =
        this.theme.decorKind === 'frost'
          ? 0xffffff
          : this.theme.decorKind === 'lava'
            ? 0xffd166
            : 0xfff7cc;
      const pMat = this.trackMat(new THREE.PointsMaterial({ color: pColor, size: 0.48 }));
      this.scene.add(new THREE.Points(pGeo, pMat));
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

    const geo = this.trackGeo(new THREE.SphereGeometry(BALL_RADIUS, 36, 24));
    const mat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.24,
        metalness: 0.08,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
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
      g.addColorStop(0, 'rgba(20, 30, 50, 0.85)');
      g.addColorStop(1, 'rgba(20, 30, 50, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    const geo = this.trackGeo(new THREE.PlaneGeometry(BALL_RADIUS * 2.5, BALL_RADIUS * 2.5));
    geo.rotateX(-Math.PI / 2);
    const mat = this.trackMat(
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.34, depthWrite: false })
    );
    return new THREE.Mesh(geo, mat);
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
      if (this.particles.length >= 110) break;
      const col = colors[i % colors.length];
      let mat = this.particleMats.get(col);
      if (!mat) {
        mat = this.trackMat(new THREE.MeshBasicMaterial({ color: col }));
        this.particleMats.set(col, mat);
      }
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, -z);
      this.scene.add(mesh);

      const ang = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        mesh,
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
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.vrx * dt;
      p.mesh.rotation.y += p.vry * dt;
      const scale = Math.max(0.05, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }
  }
}
