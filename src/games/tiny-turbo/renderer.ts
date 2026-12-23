import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ResolutionGovernor } from '../../core/resolution';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { TRACK_STEP, isOpenEdgeAt, sampleTrackAt, toWorld } from './engine';
import { getTurboCarById, getTurboPaintById, getTurboTrailById } from './garage';
import {
  type KartArtShared,
  buildCraftedAnimalDriver,
  buildCraftedKartShape,
  createKartArtShared,
} from './kartArt3d';
import { getTurboWorldTheme } from './levels';
import { type ToyFinishes, UNTINTED, bakeStatic, createToyFinishes } from './meshBatch';
import {
  type AnimatedSceneryItem,
  type PennantString,
  buildCraftedStartAndFinish,
  buildCraftedWorldScenery,
  orientToTrack,
  swayPennants,
} from './scenery3d';
import {
  type ArtResourceTracker,
  createCoinMilledRimTexture,
  createCraftedBoostTexture,
  createCraftedCoinFaceTexture,
  createHammerPadTexture,
  createPaddedStripeTexture,
  createCraftedConeTexture,
  createCraftedCurbTexture,
  createCraftedGroundTexture,
  createCraftedRampTexture,
  createCraftedRoadTexture,
  createCraftedRoadblockTexture,
  createStarTexture,
  createStripeTexture,
  seeded,
} from './textures3d';
import type {
  TurboBossKind,
  TurboGooRuntime,
  TurboGooVariant,
  TurboHazardRuntime,
  TurboHazardVariant,
  TurboPropRuntime,
  TurboRaceEvent,
  TurboRaceState,
  TurboRacer,
  TurboRendererCosmetics,
  TurboRendererLike,
  TurboTrack,
  TurboTrackSample,
  TurboTrailDef,
  TurboWorldTheme,
} from './types';

/* ---------------------------------- Internal Visual Types ---------------------------------- */

interface RacerVisual {
  id: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  driverGroup: THREE.Group;
  scarfSegments: THREE.Object3D[];
  driverBaseY: number;
  wheels: THREE.Object3D[];
  frontPivots: THREE.Group[];
  wheelRadius: number;
  exhaustGroup: THREE.Group;
  exhaustOuterMat: THREE.MeshBasicMaterial;
  exhaustInnerMat: THREE.MeshBasicMaterial;
  beaconMatA: THREE.MeshStandardMaterial | null;
  beaconMatB: THREE.MeshStandardMaterial | null;
  rocketCoreMat: THREE.MeshBasicMaterial | null;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  rescueCloudGroup: THREE.Group;
  trail: TurboTrailDef;
  trailTimer: number;
  trailColorIdx: number;
  visualPitch: number;
  bouncePhase: number;
  rearOffsetZ: number;
  trackHalfSpanX: number;
}

interface BoostPadVisual {
  mat: THREE.MeshStandardMaterial;
  baseEmissive: number;
}

interface RampVisual {
  mat: THREE.MeshStandardMaterial;
  baseEmissive: number;
}

interface TunnelRibVisual {
  mat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

interface PropVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
}

interface GooVisual {
  group: THREE.Group;
  splat: THREE.Mesh;
  bubbles: THREE.Mesh[];
  baseWidth: number;
  baseLength: number;
}

interface HazardVisual {
  group: THREE.Group;
  spinPivot?: THREE.Group;
  ballMesh?: THREE.Mesh;
  roadblockBeaconMats?: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  hammerPivot?: THREE.Group;
  hammerSquashGroup?: THREE.Group;
  hammerDangerMesh?: THREE.Mesh;
  hammerDangerMat?: THREE.MeshBasicMaterial;
  hammerPulseRing?: THREE.Mesh;
  hammerPulseRingMat?: THREE.MeshBasicMaterial;
  hammerSlamRx?: number;
  hammerRaisedRx?: number;
  hammerWasSlammed?: boolean;
  hammerImpactAge?: number;
  bodyMat: THREE.MeshStandardMaterial;
  baseEmissiveHex: number;
  baseEmissiveIntensity: number;
  ring: THREE.Mesh;
  kind: TurboHazardRuntime['kind'];
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  vrz: number;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
  grow: boolean;
}

interface SharedDynamicAssets {
  // Particles
  boxGeo: THREE.BoxGeometry;
  confettiGeo: THREE.PlaneGeometry;
  sphereGeo: THREE.SphereGeometry;
  starGeo: THREE.OctahedronGeometry;
  ribbonGeo: THREE.BoxGeometry;
  coinParticleGeo: THREE.CylinderGeometry;
  // Props
  coneBaseGeo: THREE.BoxGeometry;
  coneBodyGeo: THREE.ConeGeometry;
  coneTipGeo: THREE.SphereGeometry;
  coneMat: THREE.MeshStandardMaterial;
  coneBaseMat: THREE.MeshStandardMaterial;
  beachBallGeo: THREE.SphereGeometry;
  beachBallMat: THREE.MeshStandardMaterial;
  // Goos
  gooPlaneGeo: THREE.PlaneGeometry;
  gooBubbleGeo: THREE.SphereGeometry;
  gooMats: Record<TurboGooVariant, THREE.MeshStandardMaterial>;
  gooBubbleMats: Record<TurboGooVariant, THREE.MeshStandardMaterial>;
  // Hazards
  telegraphRingGeo: THREE.RingGeometry;
  telegraphRingMat: THREE.MeshBasicMaterial;
  sliderTrackMat: THREE.MeshBasicMaterial;
  postGeo: THREE.CylinderGeometry;
  postCapGeo: THREE.SphereGeometry;
  barCapGeo: THREE.SphereGeometry;
  unitCylinderGeo: THREE.CylinderGeometry;
  unitBoxGeo: THREE.BoxGeometry;
  unitSphereGeo: THREE.SphereGeometry;
  hazardTextures: Record<TurboHazardVariant, THREE.CanvasTexture>;
  ballTextures: Record<TurboHazardVariant, THREE.CanvasTexture>;
  roadblockTex: THREE.CanvasTexture;
  beaconBaseGeo: THREE.CylinderGeometry;
  beaconDomeGeo: THREE.SphereGeometry;
  hammerDangerTex: THREE.CanvasTexture;
  hammerDangerGeo: THREE.CircleGeometry;
  hammerOuterRingGeo: THREE.RingGeometry;
  hammerShadowGeo: THREE.CircleGeometry;
  hammerShadowMat: THREE.MeshBasicMaterial;
  hammerBarrelGeo: THREE.CylinderGeometry;
  hammerCapGeo: THREE.CylinderGeometry;
  hammerArmGeo: THREE.CylinderGeometry;
  hammerGantryPostGeo: THREE.CylinderGeometry;
  hammerHubGeo: THREE.CylinderGeometry;
  hammerFoamTrimMat: THREE.MeshStandardMaterial;
  hammerAccentMat: THREE.MeshStandardMaterial;
  hammerPadMat: THREE.MeshStandardMaterial;
  whiteMat: THREE.MeshStandardMaterial;
  darkMat: THREE.MeshStandardMaterial;
  // Rainbow Cloud Rescue
  rescueCloudMat: THREE.MeshStandardMaterial;
  rescueBeamGeo: THREE.CylinderGeometry;
  rescueBeamMat: THREE.MeshBasicMaterial;
  rescueStrapGeo: THREE.CylinderGeometry;
  rescueStrapMat: THREE.MeshBasicMaterial;
  rainbowArchGeos: THREE.TorusGeometry[];
  rainbowArchMats: THREE.MeshStandardMaterial[];
  // Blob shadow
  shadowGeo: THREE.PlaneGeometry;
  shadowTex: THREE.CanvasTexture;
}

/* ---------------------------------- Pure Helpers ---------------------------------- */

/** Track slices in one length of guardrail. */
const RAIL_SLICES = 60;
const RAINBOW_HEX = [0xff5a5a, 0xffa53d, 0xffe14d, 0x4ddb7a, 0x4db8ff, 0x9b6bff] as const;
const CONFETTI_COLORS = ['#FF4D6D', '#FFD93D', '#4DDB7A', '#3FA9FF', '#FF7EB6', '#B388FF', '#FFFFFF'] as const;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class TinyTurboRenderer implements TurboRendererLike {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly resolution: ResolutionGovernor;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly theme: TurboWorldTheme;
  private readonly track: TurboTrack;
  private readonly motionQuery: MediaQueryList;
  private readonly unsubscribeTheme: () => void;

  private readonly disposableGeometries: THREE.BufferGeometry[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];
  private readonly disposableTextures: THREE.Texture[] = [];
  private readonly disposableInstances: THREE.InstancedMesh[] = [];
  private readonly particleMats = new Map<string, THREE.MeshLambertMaterial>();
  private readonly lampMats: Array<THREE.MeshStandardMaterial | THREE.MeshLambertMaterial> = [];
  private sceneryChunks: readonly THREE.InstancedMesh[] = [];
  private readonly bunting: PennantString[] = [];
  private readonly roadsideFlags: THREE.Object3D[] = [];
  private coins: THREE.InstancedMesh | null = null;
  private coinMats: THREE.Material[] = [];
  private readonly coinPose = new THREE.Object3D();
  private groundMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | null = null;
  private cloudMat: THREE.MeshLambertMaterial | null = null;
  private skyTex: THREE.CanvasTexture | null = null;
  private nightStarfield: THREE.Points | null = null;

  private readonly artTracker: ArtResourceTracker;
  private readonly finishes: ToyFinishes;
  private readonly kartShared: KartArtShared;
  private readonly shared: SharedDynamicAssets;

  private readonly racers = new Map<string, RacerVisual>();
  private readonly boostPadVisuals = new Map<string, BoostPadVisual>();
  private readonly rampVisuals = new Map<string, RampVisual>();
  private readonly tunnelRibs: TunnelRibVisual[] = [];
  private readonly propVisuals = new Map<string, PropVisual>();
  private readonly gooVisuals = new Map<string, GooVisual>();
  private readonly hazardVisuals = new Map<string, HazardVisual>();
  private readonly animatedScenery: AnimatedSceneryItem[] = [];
  private readonly startLightMats: THREE.MeshStandardMaterial[] = [];
  private readonly startRingMats: THREE.MeshBasicMaterial[] = [];
  private readonly finishFlags: THREE.Object3D[] = [];

  private boostChevronTex: THREE.CanvasTexture | null = null;
  private oceanTex: THREE.CanvasTexture | null = null;

  private readonly particles: Particle[] = [];
  private readonly maxParticles = 220;

  // Camera state
  private aspect = 1;
  private baseFov = 58;
  private currentFov = 58;
  private readonly camPos = new THREE.Vector3();
  private readonly camLook = new THREE.Vector3();
  private readonly camUp = new THREE.Vector3(0, 1, 0);
  private camRoll = 0;
  private rescueCamBlend = 0;
  private cameraInitialized = false;
  private finishTimer = 0;
  private finishConfettiTimer = 0;
  private animTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: TurboRaceState,
    cosmetics: TurboRendererCosmetics
  ) {
    this.track = initialState.track;
    this.theme = getTurboWorldTheme(initialState.level.worldId);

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
    this.renderer.toneMappingExposure = this.theme.id === 'neon' ? 1.12 : 1.06;

    this.scene = new THREE.Scene();
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const initW = Math.max(1, canvas.clientWidth || canvas.width || 390);
    const initH = Math.max(1, canvas.clientHeight || canvas.height || 844);
    this.aspect = initW / initH;
    this.baseFov = this.aspect < 0.95 ? 64 : 56;
    this.currentFov = this.baseFov;
    this.camera = new THREE.PerspectiveCamera(this.currentFov, this.aspect, 0.3, 520);

    // Lighting: hemisphere + moving shadow-casting sun
    const groundTint = new THREE.Color(this.theme.groundColor).getHex();
    this.hemiLight = new THREE.HemisphereLight(
      this.theme.ambientLight,
      groundTint,
      this.theme.ambientIntensity * 1.45
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.theme.sunLight, this.theme.sunIntensity);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 120;
    const shadowHalf = 34;
    this.sunLight.shadow.camera.left = -shadowHalf;
    this.sunLight.shadow.camera.right = shadowHalf;
    this.sunLight.shadow.camera.top = shadowHalf;
    this.sunLight.shadow.camera.bottom = -shadowHalf;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // The sun stands ahead of the start line, so everything the chase camera sees is backlit.
    this.fillLight = new THREE.DirectionalLight(0xfff3e2, 0.55);
    this.scene.add(this.fillLight, this.fillLight.target);

    this.artTracker = {
      trackGeo: <T extends THREE.BufferGeometry>(g: T): T => this.trackGeo(g),
      trackMat: <T extends THREE.Material>(m: T): T => this.trackMat(m),
      trackTex: <T extends THREE.Texture>(t: T): T => this.trackTex(t),
      trackInstanced: <T extends THREE.InstancedMesh>(m: T): T => this.trackInstanced(m),
    };
    this.finishes = createToyFinishes(this.artTracker);
    this.kartShared = createKartArtShared(this.artTracker);
    this.shared = this.createSharedDynamicAssets();

    // Static world & course geometry
    const bounds = this.computeTrackBounds(this.track);
    this.buildGroundAndBackdrop(bounds);
    this.buildRoadCurbsAndGuardrails(initialState, bounds.minY);
    this.buildStartAndFinish(initialState);
    this.buildBoostPads(initialState);
    this.buildRamps(initialState);
    this.buildTunnels(initialState);
    this.buildCoins(initialState);
    this.buildWorldScenery(bounds.minY);

    // Racers: player (honoring cosmetics) + rivals/boss
    this.buildRacer(initialState.player, cosmetics);
    for (const rival of initialState.rivals) {
      this.buildRacer(rival, null);
    }

    // Apply current Light/Dark paddock lighting and subscribe for live theme switches
    this.applyTheme(getTheme() === 'dark');
    this.unsubscribeTheme = subscribeTheme((mode) => this.applyTheme(mode === 'dark'));

    // Initial dynamic entities
    this.syncProps(initialState);
    this.syncGoos(initialState);
    this.syncHazards(initialState, 0);
    this.syncRacers(initialState, 0);
    this.updateCamera(initialState, 0, true);
    this.updateSun(initialState.player);

    // Submit every shader at once so the driver can link them in parallel before the first frame.
    this.renderer.compile(this.scene, this.camera);
  }

  private applyTheme(dark: boolean): void {
    const isNeon = this.theme.id === 'neon';
    let skyTop = this.theme.skyTop;
    let skyBottom = this.theme.skyBottom;
    let skyHorizon = isNeon ? '#2A1E66' : '#FFFDF6';
    let fogColor = this.theme.fogColor;
    let hemiSky = this.theme.ambientLight;
    let hemiGround = new THREE.Color(this.theme.groundColor).getHex();
    let hemiIntensity = this.theme.ambientIntensity * 1.45;
    let sunColor = this.theme.sunLight;
    let sunIntensity = this.theme.sunIntensity;
    let exposure = isNeon ? 1.12 : 1.06;

    if (dark && !isNeon) {
      if (this.theme.id === 'beach') {
        skyTop = '#16283E';
        skyBottom = '#2C516C';
        skyHorizon = '#4D6B7E';
        fogColor = '#254057';
        hemiSky = 0x9ad4ec;
        hemiGround = 0x1e3840;
        hemiIntensity = 0.98;
        sunColor = 0xffe4bc;
        sunIntensity = 1.12;
      } else if (this.theme.id === 'candy') {
        skyTop = '#2A1C3A';
        skyBottom = '#54355E';
        skyHorizon = '#784A6D';
        fogColor = '#462D50';
        hemiSky = 0xe2badc;
        hemiGround = 0x362236;
        hemiIntensity = 1.0;
        sunColor = 0xffe6d4;
        sunIntensity = 1.08;
      } else {
        // Sunny Speedway at floodlit dusk
        skyTop = '#1B253D';
        skyBottom = '#3E486B';
        skyHorizon = '#6D5566';
        fogColor = '#333D58';
        hemiSky = 0xa2b8e8;
        hemiGround = 0x26342B;
        hemiIntensity = 0.98;
        sunColor = 0xffe2b0;
        sunIntensity = 1.14;
      }
      exposure = 0.98;
    } else if (dark && isNeon) {
      exposure = 1.04;
    }

    this.skyTex?.dispose();
    this.skyTex = this.createSkyGradientTexture(skyTop, skyBottom, skyHorizon);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.Fog(fogColor, this.theme.fogNear, this.theme.fogFar);

    this.hemiLight.color.setHex(hemiSky);
    this.hemiLight.groundColor.setHex(hemiGround);
    this.hemiLight.intensity = hemiIntensity;
    this.sunLight.color.setHex(sunColor);
    this.sunLight.intensity = sunIntensity;
    this.renderer.toneMappingExposure = exposure;

    if (this.nightStarfield) {
      this.nightStarfield.visible = isNeon || dark;
    }

    const headGlow = dark ? 0.95 : 0.62;
    const tailGlow = dark ? 0.95 : 0.7;
    const lampGlow = dark ? 2.15 : 0.28;
    this.kartShared.headlightMat.emissiveIntensity = headGlow;
    this.kartShared.taillightMat.emissiveIntensity = tailGlow;
    this.kartShared.beamMat.visible = dark;
    this.fillLight.intensity = dark ? 0.75 : 0.55;
    for (const mat of this.lampMats) mat.emissiveIntensity = lampGlow;

    if (this.groundMat && !isNeon) {
      if (dark) {
        const tint =
          this.theme.id === 'beach' ? '#7AA6BA' : this.theme.id === 'candy' ? '#B393AE' : '#8EA894';
        this.groundMat.color.set(tint);
      } else {
        this.groundMat.color.set('#FFFFFF');
      }
    }
    if (this.cloudMat && !isNeon) {
      if (dark) {
        this.cloudMat.color.set(this.theme.id === 'candy' ? '#A98FB4' : '#8093B8');
        this.cloudMat.emissiveIntensity = 0.05;
      } else {
        this.cloudMat.color.set(this.theme.id === 'candy' ? '#FFF0F8' : '#FFFFFF');
        this.cloudMat.emissiveIntensity = 0.6;
      }
    }
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    this.aspect = safeW / safeH;
    this.baseFov = this.aspect < 0.95 ? 64 : 56;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
    this.resolution.resize(safeW, safeH);
  }

  render(state: TurboRaceState, dt: number, events: readonly TurboRaceEvent[]): void {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0, 0.05);
    const calm = this.motionQuery.matches;
    this.animTime += safeDt;
    const t = this.animTime;

    // 1. Scroll boost pad chevrons & beach ocean shimmer (paused under reduced motion)
    if (!calm) {
      if (this.boostChevronTex) {
        this.boostChevronTex.offset.y = -((t * 2.4) % 1);
      }
      if (this.oceanTex) {
        this.oceanTex.offset.x = (t * 0.025) % 1;
        this.oceanTex.offset.y = (t * 0.018) % 1;
      }
    }

    // 2. Start gantry lights synced to countdown
    this.updateStartLights(state);

    // 3. Tunnel neon wave & finish arch waving flags & ambient scenery
    this.animateWorldDetails(t, calm);

    // 4. Sync entities
    this.syncCoins(state, t, calm);
    this.syncBoostPads(state);
    this.syncRamps(state);
    this.syncProps(state);
    this.syncGoos(state);
    this.syncHazards(state, safeDt);
    this.syncRacers(state, safeDt);

    // 5. Event-driven particle bursts + post-finish celebration confetti
    this.handleEvents(state, events);
    if (state.phase === 'finished') {
      this.finishTimer += safeDt;
      this.finishConfettiTimer -= safeDt;
      if (!calm && this.finishConfettiTimer <= 0 && this.finishTimer < 4.5) {
        this.finishConfettiTimer = 0.22;
        const pPos = toWorld(this.track, state.player.s + 3, state.player.u, state.player.h + 4.5);
        this.spawnConfetti(pPos.x, pPos.y, pPos.z, 10);
      }
    } else {
      this.finishTimer = 0;
    }

    this.stepParticles(safeDt);

    // 6. Adaptive camera & shadow tracking
    this.updateCamera(state, safeDt, false);
    this.updateSun(state.player);

    this.hideFoggedScenery();
    this.resolution.sample(performance.now());
    this.renderer.render(this.scene, this.camera);
  }

  /** Fog already hides far props; skipping them saves the GPU the work of drawing fog-coloured shapes. */
  private hideFoggedScenery(): void {
    const reach = this.theme.fogFar * 0.92;
    for (const mesh of this.sceneryChunks) {
      const sphere = mesh.boundingSphere;
      if (sphere) mesh.visible = sphere.distanceToPoint(this.camera.position) < reach;
    }
  }

  dispose(): void {
    this.unsubscribeTheme();
    this.skyTex?.dispose();
    this.skyTex = null;

    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles.length = 0;

    for (const g of this.disposableGeometries) {
      g.dispose();
    }
    for (const m of this.disposableMaterials) {
      m.dispose();
    }
    for (const tex of this.disposableTextures) {
      tex.dispose();
    }
    for (const mesh of this.disposableInstances) {
      mesh.dispose();
    }
    this.disposableInstances.length = 0;
    this.disposableGeometries.length = 0;
    this.disposableMaterials.length = 0;
    this.disposableTextures.length = 0;
    this.particleMats.clear();

    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /* ---------------------------------- Resource Tracking ---------------------------------- */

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

  private trackInstanced<T extends THREE.InstancedMesh>(m: T): T {
    this.disposableInstances.push(m);
    return m;
  }

  /** Ground and road fill most of the screen, so only wet or neon ones pay for the glossy shader. */
  private createSurface(
    look: THREE.MeshLambertMaterialParameters,
    gloss: { roughness: number; metalness: number } | null
  ): THREE.MeshStandardMaterial | THREE.MeshLambertMaterial {
    return this.trackMat(
      gloss
        ? new THREE.MeshStandardMaterial({ ...look, ...gloss })
        : new THREE.MeshLambertMaterial(look)
    );
  }

  private getParticleMat(color: string): THREE.MeshLambertMaterial {
    let mat = this.particleMats.get(color);
    if (!mat) {
      mat = this.trackMat(
        new THREE.MeshLambertMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.4,
          side: THREE.DoubleSide,
        })
      );
      this.particleMats.set(color, mat);
    }
    return mat;
  }

  /* ---------------------------------- Shared Dynamic Assets ---------------------------------- */

  private createSharedDynamicAssets(): SharedDynamicAssets {
    const coneTex = createCraftedConeTexture(this.artTracker);
    const beachTex = this.createBeachBallTexture();

    const gooMats: Record<TurboGooVariant, THREE.MeshStandardMaterial> = {
      water: this.createGooMaterial('water'),
      strawberry: this.createGooMaterial('strawberry'),
      neon: this.createGooMaterial('neon'),
    };
    const gooBubbleMats: Record<TurboGooVariant, THREE.MeshStandardMaterial> = {
      water: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#7CEEFF',
          emissive: '#0EA5E9',
          emissiveIntensity: 0.2,
          roughness: 0.12,
          metalness: 0.08,
        })
      ),
      strawberry: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FF9AC8',
          emissive: '#D93B88',
          emissiveIntensity: 0.22,
          roughness: 0.16,
          metalness: 0.05,
        })
      ),
      neon: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FF66F0',
          emissive: '#FF1EE0',
          emissiveIntensity: 0.65,
          roughness: 0.14,
          metalness: 0.1,
        })
      ),
    };

    const hazardVariants: TurboHazardVariant[] = ['foam', 'beach', 'candy', 'neon', 'star'];
    const hazardTextures = {} as Record<TurboHazardVariant, THREE.CanvasTexture>;
    const ballTextures = {} as Record<TurboHazardVariant, THREE.CanvasTexture>;
    for (const v of hazardVariants) {
      hazardTextures[v] = this.createHazardStripeTexture(v);
      ballTextures[v] = this.createRollingBallTexture(v);
    }

    // Contact shadow texture
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 64;
    shCanvas.height = 64;
    const sctx = shCanvas.getContext('2d');
    if (sctx) {
      const g = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(15, 22, 40, 0.72)');
      g.addColorStop(0.65, 'rgba(15, 22, 40, 0.32)');
      g.addColorStop(1, 'rgba(15, 22, 40, 0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 64, 64);
    }
    const shadowTex = this.trackTex(new THREE.CanvasTexture(shCanvas));

    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(2.5, 3.8));
    shadowGeo.rotateX(-Math.PI / 2);

    const gooPlaneGeo = this.trackGeo(new THREE.PlaneGeometry(1, 1));
    gooPlaneGeo.rotateX(-Math.PI / 2);

    const telegraphRingGeo = this.trackGeo(new THREE.RingGeometry(0.95, 1.32, 24));
    telegraphRingGeo.rotateX(-Math.PI / 2);

    const coinParticleGeo = this.trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20));
    coinParticleGeo.rotateX(Math.PI / 2);

    const roadblockTex = createCraftedRoadblockTexture(this.artTracker);
    const hammerDangerTex = this.createHammerDangerTexture();

    const hammerDangerGeo = this.trackGeo(new THREE.CircleGeometry(1, 28));
    hammerDangerGeo.rotateX(-Math.PI / 2);
    const hammerOuterRingGeo = this.trackGeo(new THREE.RingGeometry(0.82, 1.0, 28));
    hammerOuterRingGeo.rotateX(-Math.PI / 2);
    const hammerShadowGeo = this.trackGeo(new THREE.CircleGeometry(1, 20));
    hammerShadowGeo.rotateX(-Math.PI / 2);

    const hammerBarrelGeo = this.trackGeo(new THREE.CylinderGeometry(0.94, 0.94, 1, 18));
    hammerBarrelGeo.rotateZ(Math.PI / 2);
    const hammerCapGeo = this.trackGeo(new THREE.CylinderGeometry(1.04, 1.04, 0.34, 18));
    hammerCapGeo.rotateZ(Math.PI / 2);
    const hammerHubGeo = this.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.96, 14));
    hammerHubGeo.rotateZ(Math.PI / 2);

    const rainbowColors = ['#FF4D6D', '#FFA53D', '#FFE14D', '#4DDB7A', '#4DB8FF'];
    const rainbowRadii = [1.46, 1.31, 1.16, 1.01, 0.86];
    const rainbowArchGeos = rainbowRadii.map((rad) =>
      this.trackGeo(new THREE.TorusGeometry(rad, 0.085, 6, 18, Math.PI))
    );
    const rainbowArchMats = rainbowColors.map((col) =>
      this.trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.48,
          roughness: 0.25,
        })
      )
    );

    return {
      boxGeo: this.trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.24)),
      confettiGeo: this.trackGeo(new THREE.PlaneGeometry(0.32, 0.18)),
      sphereGeo: this.trackGeo(new THREE.SphereGeometry(0.2, 8, 6)),
      starGeo: this.trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
      ribbonGeo: this.trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.82)),
      coinParticleGeo,

      coneBaseGeo: this.trackGeo(new THREE.BoxGeometry(0.92, 0.14, 0.92)),
      coneBodyGeo: this.trackGeo(new THREE.ConeGeometry(0.36, 1.15, 12)),
      coneTipGeo: this.trackGeo(new THREE.SphereGeometry(0.09, 8, 6)),
      coneMat: this.trackMat(new THREE.MeshStandardMaterial({ map: coneTex, roughness: 0.42 })),
      coneBaseMat: this.trackMat(new THREE.MeshStandardMaterial({ color: '#FF6B2B', roughness: 0.5 })),
      beachBallGeo: this.trackGeo(new THREE.SphereGeometry(0.68, 16, 12)),
      beachBallMat: this.trackMat(new THREE.MeshStandardMaterial({ map: beachTex, roughness: 0.25 })),

      gooPlaneGeo,
      gooBubbleGeo: this.trackGeo(new THREE.SphereGeometry(0.22, 10, 8)),
      gooMats,
      gooBubbleMats,

      telegraphRingGeo,
      telegraphRingMat: this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFE14D',
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
        })
      ),
      sliderTrackMat: this.trackMat(
        new THREE.MeshBasicMaterial({
          color: this.theme.id === 'neon' ? '#5CF2FF' : '#FFFFFF',
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      ),
      postGeo: this.trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 1.4, 14)),
      postCapGeo: this.trackGeo(new THREE.SphereGeometry(0.46, 12, 10)),
      barCapGeo: this.trackGeo(new THREE.SphereGeometry(0.44, 12, 10)),
      unitCylinderGeo: this.trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 1, 12)),
      unitBoxGeo: this.trackGeo(new THREE.BoxGeometry(1, 1, 1)),
      unitSphereGeo: this.trackGeo(new THREE.SphereGeometry(1, 16, 11)),
      hazardTextures,
      ballTextures,
      roadblockTex,
      beaconBaseGeo: this.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 12)),
      beaconDomeGeo: this.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
      hammerDangerTex,
      hammerDangerGeo,
      hammerOuterRingGeo,
      hammerShadowGeo,
      hammerShadowMat: this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#101526',
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        })
      ),
      hammerBarrelGeo,
      hammerCapGeo,
      hammerArmGeo: this.trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 1, 10)),
      hammerGantryPostGeo: this.trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 1, 12)),
      hammerHubGeo,
      hammerFoamTrimMat: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFE14D',
          emissive: '#FF9F1C',
          emissiveIntensity: this.theme.glow > 0 ? 0.38 : 0.14,
          roughness: 0.3,
        })
      ),
      hammerAccentMat: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FF4D5A',
          emissive: '#FF2A3C',
          emissiveIntensity: this.theme.glow > 0 ? 0.42 : 0.15,
          roughness: 0.34,
        })
      ),
      hammerPadMat: this.trackMat(
        new THREE.MeshStandardMaterial({
          map: createHammerPadTexture(this.artTracker),
          emissive: '#FF2A3C',
          emissiveIntensity: this.theme.glow > 0 ? 0.3 : 0.12,
          roughness: 0.42,
        })
      ),
      whiteMat: this.trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.32 })),
      darkMat: this.trackMat(new THREE.MeshStandardMaterial({ color: '#4A5472', roughness: 0.45 })),

      rescueCloudMat: this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFFFFF',
          emissive: '#E6F5FF',
          emissiveIntensity: 0.45,
          roughness: 0.72,
        })
      ),
      rescueBeamGeo: this.trackGeo(new THREE.CylinderGeometry(0.45, 1.35, 3.1, 16, 1, true)),
      rescueBeamMat: this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFF4B8',
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      ),
      rescueStrapGeo: this.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.75, 6)),
      rescueStrapMat: this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFE14D',
          transparent: true,
          opacity: 0.85,
        })
      ),
      rainbowArchGeos,
      rainbowArchMats,

      shadowGeo,
      shadowTex,
    };
  }

  /* ---------------------------------- Textures ---------------------------------- */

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

  private createBeachBallTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const cols = ['#FF4D5A', '#FFFFFF', '#3FA9FF', '#FFFFFF', '#FFD93D', '#FFFFFF'];
      const w = 256 / cols.length;
      cols.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * w, 0, Math.ceil(w), 128);
      });
      // Polar white caps
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 256, 18);
      ctx.fillRect(0, 110, 256, 18);
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createGooMaterial(variant: TurboGooVariant): THREE.MeshStandardMaterial {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      const main =
        variant === 'water' ? '#22D3EE' : variant === 'strawberry' ? '#FF5CA8' : '#FF2EE6';
      const rim =
        variant === 'water' ? '#0891B2' : variant === 'strawberry' ? '#E11D74' : '#5CF2FF';
      const sheen =
        variant === 'water' ? 'rgba(255,255,255,0.68)' : variant === 'strawberry' ? 'rgba(255,235,245,0.65)' : 'rgba(180,255,255,0.75)';

      // Organic blobby splat silhouette
      ctx.save();
      ctx.translate(128, 128);
      ctx.beginPath();
      const lobes = 10;
      for (let i = 0; i <= 64; i++) {
        const ang = (i / 64) * Math.PI * 2;
        const r = 84 + Math.sin(ang * lobes) * 14 + Math.cos(ang * 3 + 0.8) * 12;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = main;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = rim;
      ctx.stroke();

      // Cute satellite droplets
      const drops: Array<[number, number, number]> = [
        [96, -60, 14],
        [-94, 52, 16],
        [70, 86, 11],
        [-72, -78, 12],
      ];
      ctx.fillStyle = main;
      for (const [dx, dy, dr] of drops) {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glossy specular highlights
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.ellipse(-28, -32, 30, 14, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(36, 26, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;

    const emissiveHex =
      variant === 'neon' ? 0xcc11cc : variant === 'water' ? 0x0b5e73 : 0x7a1242;
    return this.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.15,
        roughness: 0.14,
        metalness: 0.08,
        emissive: emissiveHex,
        emissiveIntensity: variant === 'neon' ? 0.55 : 0.16,
      })
    );
  }

  private createHazardStripeTexture(variant: TurboHazardVariant): THREE.CanvasTexture {
    const palette: Record<TurboHazardVariant, [string, string]> = {
      foam: ['#FF6B3D', '#FFFFFF'],
      beach: ['#3FA9FF', '#FFD93D'],
      candy: ['#FF5AA5', '#FFF2F8'],
      neon: ['#FF4DD8', '#5CF2FF'],
      star: ['#8C5BFF', '#FFE14D'],
    };
    return createPaddedStripeTexture(this.artTracker, ...palette[variant]);
  }

  private createRollingBallTexture(variant: TurboHazardVariant): THREE.CanvasTexture {
    if (variant === 'beach') {
      return this.createBeachBallTexture();
    }
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      if (variant === 'star') {
        ctx.fillStyle = '#3B1F7A';
        ctx.fillRect(0, 0, 256, 128);
        // Bright cyan equatorial glow band
        ctx.fillStyle = '#5CF2FF';
        ctx.fillRect(0, 56, 256, 16);
        // Golden stars across surface
        ctx.fillStyle = '#FFE14D';
        for (let i = 0; i < 6; i++) {
          const cx = 22 + i * 42;
          const cy = i % 2 === 0 ? 36 : 92;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = k % 2 === 0 ? 15 : 6.5;
            const a = -Math.PI / 2 + (k * Math.PI) / 5;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      } else if (variant === 'candy') {
        const cols = ['#FF5AA5', '#FFFFFF', '#5CF2FF', '#FFFFFF', '#FFE14D', '#FFFFFF'];
        const w = 256 / cols.length;
        cols.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(i * w, 0, Math.ceil(w), 128);
        });
      } else {
        const cols = ['#FF4DD8', '#5CF2FF', '#FFE14D', '#8C5BFF'];
        const w = 256 / cols.length;
        cols.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(i * w, 0, Math.ceil(w), 128);
        });
      }
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createWarningEdgeTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      // High-contrast bright yellow & vivid red diagonal cliff-warning stripes
      ctx.fillStyle = '#FFE01B';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#FF2438';
      for (let y = -128; y < 256; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y + 64);
        ctx.lineTo(128, y + 86);
        ctx.lineTo(0, y + 22);
        ctx.closePath();
        ctx.fill();
      }
      // Crisp bright white highlight border lines along both edges
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 8, 128);
      ctx.fillRect(120, 0, 8, 128);
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  private createHammerDangerTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      // Soft glowing danger fill
      const rad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
      rad.addColorStop(0, 'rgba(255, 225, 77, 0.85)');
      rad.addColorStop(0.55, 'rgba(255, 59, 48, 0.55)');
      rad.addColorStop(0.88, 'rgba(255, 36, 56, 0.92)');
      rad.addColorStop(1, 'rgba(255, 36, 56, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(128, 128, 124, 0, Math.PI * 2);
      ctx.fill();

      // Bold outer white/yellow ring
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(128, 128, 106, 0, Math.PI * 2);
      ctx.stroke();

      // Inner target ring
      ctx.strokeStyle = '#FFE14D';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 62, 0, Math.PI * 2);
      ctx.stroke();

      // Crisp X danger mark in center
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(96, 96);
      ctx.lineTo(160, 160);
      ctx.moveTo(160, 96);
      ctx.lineTo(96, 160);
      ctx.stroke();
    }
    const tex = this.trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------------------------------- World Ground & Backdrop ---------------------------------- */

  private computeTrackBounds(track: TurboTrack): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  } {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < track.count; i++) {
      const x = track.x[i];
      const y = track.y[i];
      const z = track.z[i];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    return { minX, maxX, minY, maxY, minZ, maxZ };
  }

  private buildGroundAndBackdrop(bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  }): void {
    const pad = 560;
    const width = Math.max(900, bounds.maxX - bounds.minX + pad * 2);
    const depth = Math.max(900, bounds.maxZ - bounds.minZ + pad * 2);
    const cx = (bounds.minX + bounds.maxX) * 0.5;
    const cz = (bounds.minZ + bounds.maxZ) * 0.5;
    const groundY = bounds.minY - 5.2;

    const tex = createCraftedGroundTexture(this.artTracker, this.theme);
    const repX = Math.max(24, Math.round(width / 36));
    const repZ = Math.max(24, Math.round(depth / 36));
    tex.repeat.set(repX, repZ);
    if (this.theme.sceneryKind === 'beach') {
      this.oceanTex = tex;
    }

    const groundMat = this.createSurface(
      {
        map: tex,
        emissive: this.theme.sceneryKind === 'neon' ? 0x1e1860 : 0x000000,
        emissiveIntensity: this.theme.sceneryKind === 'neon' ? 0.65 : 0,
      },
      this.theme.sceneryKind === 'beach' ? { roughness: 0.28, metalness: 0.14 } : null
    );
    this.groundMat = groundMat;
    const groundGeo = this.trackGeo(new THREE.PlaneGeometry(width, depth));
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(cx, groundY, cz);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Overhead starfield (always shown in Neon Galaxy, also revealed in Dark mode twilight)
    const starCount = this.theme.sceneryKind === 'neon' ? 700 : 320;
    const pts = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r1 = seeded(i * 11.3 + 1);
      const r2 = seeded(i * 23.7 + 2);
      const r3 = seeded(i * 37.9 + 3);
      pts[i * 3 + 0] = cx + (r1 - 0.5) * Math.min(width, 1600);
      pts[i * 3 + 1] = bounds.maxY + 12 + r2 * 130;
      pts[i * 3 + 2] = cz + (r3 - 0.5) * Math.min(depth, 1600);
    }
    const starGeo = this.trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const starMat = this.trackMat(
      new THREE.PointsMaterial({
        color: '#FFF8D6',
        map: createStarTexture(this.artTracker),
        transparent: true,
        depthWrite: false,
        size: this.theme.sceneryKind === 'neon' ? 2.4 : 2,
        fog: false,
      })
    );
    this.nightStarfield = new THREE.Points(starGeo, starMat);
    this.nightStarfield.visible = this.theme.sceneryKind === 'neon';
    this.scene.add(this.nightStarfield);
  }

  /* ---------------------------------- Road Ribbon, Curbs & Guardrails ---------------------------------- */

  private buildRoadCurbsAndGuardrails(state: TurboRaceState, minTrackY: number): void {
    const startS = -16;
    const endS = this.track.length + 60;
    const step = TRACK_STEP;
    const sliceCount = Math.ceil((endS - startS) / step) + 1;

    const samples: TurboTrackSample[] = [];
    for (let i = 0; i < sliceCount; i++) {
      samples.push(sampleTrackAt(this.track, startS + i * step));
    }

    // 1. Road ribbon top surface + underside skirt
    const topPos: number[] = [];
    const topUv: number[] = [];
    const topIdx: number[] = [];

    const sidePos: number[] = [];
    const sideIdx: number[] = [];

    const curbWidth = 0.95;
    const roadThickness = 1.25;
    const leftCurbPos: number[] = [];
    const leftCurbUv: number[] = [];
    const leftCurbIdx: number[] = [];
    const rightCurbPos: number[] = [];
    const rightCurbUv: number[] = [];
    const rightCurbIdx: number[] = [];

    for (let i = 0; i < sliceCount; i++) {
      const smp = samples[i];
      const hw = smp.halfWidth;
      const vRoad = (smp.s - startS) / 14;
      const vCurb = (smp.s - startS) / 4.8;

      const lTop = toWorld(this.track, smp.s, -hw, 0);
      const rTop = toWorld(this.track, smp.s, hw, 0);
      topPos.push(lTop.x, lTop.y, lTop.z, rTop.x, rTop.y, rTop.z);
      topUv.push(0, vRoad, 1, vRoad);

      // Outer road edge skirt (outside curbs)
      const outerHw = hw + curbWidth;
      const slTop = toWorld(this.track, smp.s, -outerHw, 0.08);
      const slBot = toWorld(this.track, smp.s, -outerHw, -roadThickness);
      const srTop = toWorld(this.track, smp.s, outerHw, 0.08);
      const srBot = toWorld(this.track, smp.s, outerHw, -roadThickness);
      sidePos.push(
        slTop.x,
        slTop.y,
        slTop.z,
        slBot.x,
        slBot.y,
        slBot.z,
        srTop.x,
        srTop.y,
        srTop.z,
        srBot.x,
        srBot.y,
        srBot.z
      );

      // Left curb: u from -(hw + curbWidth) to -(hw - 0.1)
      const lcOut = toWorld(this.track, smp.s, -outerHw, 0.09);
      const lcIn = toWorld(this.track, smp.s, -(hw - 0.08), 0.025);
      leftCurbPos.push(lcOut.x, lcOut.y, lcOut.z, lcIn.x, lcIn.y, lcIn.z);
      leftCurbUv.push(0, vCurb, 1, vCurb);

      // Right curb: u from +(hw - 0.08) to +(hw + curbWidth)
      const rcIn = toWorld(this.track, smp.s, hw - 0.08, 0.025);
      const rcOut = toWorld(this.track, smp.s, outerHw, 0.09);
      rightCurbPos.push(rcIn.x, rcIn.y, rcIn.z, rcOut.x, rcOut.y, rcOut.z);
      rightCurbUv.push(0, vCurb, 1, vCurb);
    }

    for (let i = 0; i < sliceCount - 1; i++) {
      // Top road: a=(i,left), b=(i,right), c=(i+1,left), d=(i+1,right) -> (a,b,d) and (a,d,c) face +Y
      const a = i * 2;
      const b = a + 1;
      const c = (i + 1) * 2;
      const d = c + 1;
      topIdx.push(a, b, d, a, d, c);
      leftCurbIdx.push(a, b, d, a, d, c);
      rightCurbIdx.push(a, b, d, a, d, c);

      // Skirt sides & bottom
      const s0 = i * 4;
      const s1 = (i + 1) * 4;
      // Left wall outward (+X at yaw=0)
      sideIdx.push(s0 + 0, s1 + 0, s1 + 1, s0 + 0, s1 + 1, s0 + 1);
      // Right wall outward (-X at yaw=0)
      sideIdx.push(s0 + 2, s0 + 3, s1 + 3, s0 + 2, s1 + 3, s1 + 2);
      // Bottom downward (-Y)
      sideIdx.push(s0 + 1, s1 + 1, s1 + 3, s0 + 1, s1 + 3, s0 + 3);
    }

    const roadTex = createCraftedRoadTexture(this.artTracker, this.theme);
    const roadMat = this.createSurface(
      {
        map: roadTex,
        emissive: this.theme.glow > 0 ? new THREE.Color(this.theme.roadColor).getHex() : 0x000000,
        emissiveIntensity: this.theme.glow * 0.25,
      },
      this.theme.id === 'neon' ? { roughness: 0.35, metalness: 0.14 } : null
    );
    const roadGeo = this.trackGeo(new THREE.BufferGeometry());
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
    roadGeo.setIndex(topIdx);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    this.scene.add(roadMesh);

    const sideMat = this.trackMat(
      new THREE.MeshLambertMaterial({
        color: this.theme.roadEdge,
        emissive: this.theme.glow > 0 ? new THREE.Color(this.theme.roadEdge).getHex() : 0x000000,
        emissiveIntensity: this.theme.glow * 0.22,
      })
    );
    const sideGeo = this.trackGeo(new THREE.BufferGeometry());
    sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
    sideGeo.setIndex(sideIdx);
    sideGeo.computeVertexNormals();
    const sideMesh = new THREE.Mesh(sideGeo, sideMat);
    sideMesh.receiveShadow = true;
    this.scene.add(sideMesh);

    // Alternating colored curbs
    const curbTex = createCraftedCurbTexture(this.artTracker, this.theme.curbA, this.theme.curbB);
    const curbMat = this.trackMat(
      new THREE.MeshLambertMaterial({
        map: curbTex,
        emissive: this.theme.glow > 0 ? new THREE.Color(this.theme.curbA).getHex() : 0x000000,
        emissiveIntensity: this.theme.glow * 0.32,
      })
    );
    const addCurb = (pos: number[], uv: number[], idx: number[]) => {
      const geo = this.trackGeo(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, curbMat);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };
    addCurb(leftCurbPos, leftCurbUv, leftCurbIdx);
    addCurb(rightCurbPos, rightCurbUv, rightCurbIdx);

    // 2. Soft rounded bouncy guardrails along both edges (omitted on Open-Edge cliff zones!)
    const railTex = createStripeTexture(this.artTracker, this.theme.guardrailA, this.theme.guardrailB);
    const railMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: railTex,
        roughness: 0.32,
        emissive: this.theme.glow > 0 ? new THREE.Color(this.theme.guardrailA).getHex() : 0x000000,
        emissiveIntensity: this.theme.glow * 0.45,
      })
    );
    const leftRailCoverage = this.buildGuardrailTube(state, samples, -1, 0.72, 0.75, 0.25, railMat);
    const rightRailCoverage = this.buildGuardrailTube(state, samples, 1, 0.72, 0.75, 0.25, railMat);

    // 2b. Bright yellow-and-red striped warning edge strips along open curbs!
    this.buildOpenEdgeWarningStrips(state, curbWidth);

    // 3. Guardrail posts in a single InstancedMesh (omitted wherever edge is open!)
    const postSpacing = 4; // every 4 slices = 8 units
    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.92, 6, 1, true));
    const postMat = this.trackMat(
      new THREE.MeshLambertMaterial({
        color: this.theme.guardrailPost,
      })
    );
    const postEntries: Array<{ smp: TurboTrackSample; side: -1 | 1 }> = [];
    for (const side of [-1, 1] as const) {
      const covered = side === -1 ? leftRailCoverage : rightRailCoverage;
      const addedIndices = new Set<number>();
      for (let i = 0; i < sliceCount; i += postSpacing) {
        const smp = samples[i];
        if (isOpenEdgeAt(state, smp.s, side) || !covered[i]) continue;
        postEntries.push({ smp, side });
        addedIndices.add(i);
      }
      // Anchor rail segment end-caps adjacent to open cliff zones with a sturdy end post
      for (let i = 0; i < sliceCount; i++) {
        if (!covered[i] || addedIndices.has(i)) continue;
        const prevOpen = i > 0 && !covered[i - 1];
        const nextOpen = i < sliceCount - 1 && !covered[i + 1];
        if ((prevOpen || nextOpen) && !isOpenEdgeAt(state, samples[i].s, side)) {
          postEntries.push({ smp: samples[i], side });
          addedIndices.add(i);
        }
      }
    }
    const dummy = new THREE.Object3D();
    if (postEntries.length > 0) {
      const posts = this.trackInstanced(
        new THREE.InstancedMesh(postGeo, postMat, postEntries.length)
      );
      for (let pIdx = 0; pIdx < postEntries.length; pIdx++) {
        const { smp, side } = postEntries[pIdx];
        const pos = toWorld(this.track, smp.s, side * (smp.halfWidth + 0.72), 0.44);
        dummy.position.set(pos.x, pos.y, pos.z);
        orientToTrack(dummy, smp);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        posts.setMatrixAt(pIdx, dummy.matrix);
        posts.setColorAt(pIdx, UNTINTED);
      }
      posts.count = postEntries.length;
      posts.instanceMatrix.needsUpdate = true;
      this.scene.add(posts);
    }

    // 4. Viaduct support pillars underneath the track reaching down to ground plane
    const groundY = minTrackY - 5.2;
    const pillarStep = 14; // every 28 units
    const pillarCount = Math.ceil(sliceCount / pillarStep) * 2;
    const pillarGeo = this.trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 1, 7, 1, true));
    const pillarMat = this.trackMat(
      new THREE.MeshLambertMaterial({
        color: this.theme.id === 'beach' ? '#8C5A2B' : this.theme.id === 'neon' ? '#3B2F8A' : '#DCE4F0',
      })
    );
    const pillars = this.trackInstanced(
      new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount)
    );
    let pilIdx = 0;
    for (let i = 4; i < sliceCount; i += pillarStep) {
      const smp = samples[i];
      for (const side of [-1, 1] as const) {
        const top = toWorld(this.track, smp.s, side * (smp.halfWidth - 1.2), -roadThickness);
        const h = Math.max(1, top.y - groundY);
        dummy.position.set(top.x, groundY + h * 0.5, top.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        pillars.setColorAt(pilIdx, UNTINTED);
        pillars.setMatrixAt(pilIdx++, dummy.matrix);
      }
    }
    pillars.count = pilIdx;
    pillars.instanceMatrix.needsUpdate = true;
    this.scene.add(pillars);
  }

  private buildGuardrailTube(
    state: TurboRaceState,
    samples: readonly TurboTrackSample[],
    side: -1 | 1,
    edgeOffset: number,
    railHeight: number,
    radius: number,
    mat: THREE.Material
  ): boolean[] {
    const coverage = new Array<boolean>(samples.length).fill(false);

    // Split into contiguous closed-edge segments where isOpenEdgeAt(state, s, side) === false
    let runStart = -1;
    for (let i = 0; i <= samples.length; i++) {
      const closed = i < samples.length && !isOpenEdgeAt(state, samples[i].s, side);
      if (closed && runStart === -1) {
        runStart = i;
      } else if (!closed && runStart !== -1) {
        const runEnd = i - 1;
        if (runEnd - runStart >= 1) {
          // One tube around the whole course could never be culled, so lay it in lengths.
          for (let from = runStart; from < runEnd; from += RAIL_SLICES) {
            const to = Math.min(runEnd, from + RAIL_SLICES);
            this.buildGuardrailTubeSegment(
              samples.slice(from, to + 1),
              from,
              side,
              edgeOffset,
              railHeight,
              radius,
              mat,
              from === runStart,
              to === runEnd
            );
          }
          for (let k = runStart; k <= runEnd; k++) {
            coverage[k] = true;
          }
        }
        runStart = -1;
      }
    }
    return coverage;
  }

  private buildGuardrailTubeSegment(
    samples: readonly TurboTrackSample[],
    startSliceIdx: number,
    side: -1 | 1,
    edgeOffset: number,
    railHeight: number,
    radius: number,
    mat: THREE.Material,
    capStart: boolean,
    capEnd: boolean
  ): void {
    const radialSegs = 6;
    const ringStride = radialSegs + 1;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const centers: Array<{ x: number; y: number; z: number; vCoord: number }> = [];

    for (let i = 0; i < samples.length; i++) {
      const smp = samples[i];
      const uCenter = side * (smp.halfWidth + edgeOffset);
      const center = toWorld(this.track, smp.s, uCenter, railHeight);
      const vCoord = (startSliceIdx + i) * (TRACK_STEP / 5.5);
      centers.push({ x: center.x, y: center.y, z: center.z, vCoord });

      const cosB = Math.cos(smp.bank);
      const sinB = Math.sin(smp.bank);
      // Local cross-section basis perpendicular to track forward:
      // rightVec ~ (rx, -sinB, rz), upVec ~ (-rx * sinB, cosB, -rz * sinB)
      const ux = -smp.rx * sinB;
      const uy = cosB;
      const uz = -smp.rz * sinB;

      for (let j = 0; j <= radialSegs; j++) {
        const ang = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(ang) * radius;
        const sa = Math.sin(ang) * radius;
        const px = center.x + smp.rx * ca + ux * sa;
        const py = center.y - sinB * ca + uy * sa;
        const pz = center.z + smp.rz * ca + uz * sa;
        positions.push(px, py, pz);
        uvs.push(j / radialSegs, vCoord);
      }
    }

    for (let i = 0; i < samples.length - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringStride + j;
        const b = a + 1;
        const c = (i + 1) * ringStride + j;
        const d = c + 1;
        // Outward normals around the tube
        indices.push(a, c, d, a, d, b);
      }
    }

    // Solid end-caps so open-edge transitions look cleanly capped instead of hollow
    const addCap = (sampleIdx: number, flip: boolean): void => {
      const center = centers[sampleIdx];
      const centerIdx = positions.length / 3;
      const ring = sampleIdx * ringStride;
      positions.push(center.x, center.y, center.z);
      uvs.push(0.5, center.vCoord);
      for (let j = 0; j < radialSegs; j++) {
        if (flip) indices.push(centerIdx, ring + j + 1, ring + j);
        else indices.push(centerIdx, ring + j, ring + j + 1);
      }
    };
    if (capStart) addCap(0, false);
    if (capEnd) addCap(samples.length - 1, true);

    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    this.scene.add(mesh);
  }

  private buildOpenEdgeWarningStrips(state: TurboRaceState, curbWidth: number): void {
    if (state.toddlerAssist || state.openEdges.length === 0) return;

    const warnTex = this.createWarningEdgeTexture();
    const warnMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: warnTex,
        emissive: new THREE.Color('#FF5A00'),
        emissiveMap: warnTex,
        emissiveIntensity: this.theme.glow > 0 ? 0.72 : 0.34,
        roughness: 0.3,
      })
    );

    for (const oe of state.openEdges) {
      const len = oe.sEnd - oe.sStart;
      if (len <= 0.5) continue;
      const sides: Array<-1 | 1> =
        oe.side === 'both' ? [-1, 1] : oe.side === 'left' ? [-1] : [1];
      const segs = Math.max(2, Math.ceil(len / TRACK_STEP));

      for (const side of sides) {
        const pos: number[] = [];
        const uv: number[] = [];
        const idx: number[] = [];

        for (let i = 0; i <= segs; i++) {
          const s = oe.sStart + (len * i) / segs;
          const smp = sampleTrackAt(this.track, s);
          const hw = smp.halfWidth;
          const v = (s - oe.sStart) / 3.4;

          const uInner = side * (hw - 0.42);
          const uOuter = side * (hw + curbWidth + 0.04);
          const pInner = toWorld(this.track, s, uInner, 0.055);
          const pOuter = toWorld(this.track, s, uOuter, 0.125);
          const pDrop = toWorld(this.track, s, uOuter, -0.22);

          // Push vertices ordered (left, right, outerDrop) for consistent outward normals
          if (side === -1) {
            pos.push(
              pOuter.x,
              pOuter.y,
              pOuter.z,
              pInner.x,
              pInner.y,
              pInner.z,
              pDrop.x,
              pDrop.y,
              pDrop.z
            );
            uv.push(0, v, 1, v, 0, v);
          } else {
            pos.push(
              pInner.x,
              pInner.y,
              pInner.z,
              pOuter.x,
              pOuter.y,
              pOuter.z,
              pDrop.x,
              pDrop.y,
              pDrop.z
            );
            uv.push(0, v, 1, v, 1, v);
          }
        }

        for (let i = 0; i < segs; i++) {
          const r0 = i * 3;
          const r1 = (i + 1) * 3;
          // Top warning strip facing +Y: (a=left, b=right, c=nextLeft, d=nextRight)
          idx.push(r0 + 0, r0 + 1, r1 + 1, r0 + 0, r1 + 1, r1 + 0);
          // Outer cliff lip edge drop facing outward
          if (side === -1) {
            idx.push(r0 + 0, r1 + 0, r1 + 2, r0 + 0, r1 + 2, r0 + 2);
          } else {
            idx.push(r0 + 1, r0 + 2, r1 + 2, r0 + 1, r1 + 2, r1 + 1);
          }
        }

        const geo = this.trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, warnMat);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
      }
    }
  }

  /* ---------------------------------- Start Grid & Finish Arch ---------------------------------- */

  private buildStartAndFinish(state: TurboRaceState): void {
    const handles = buildCraftedStartAndFinish({
      tracker: this.artTracker,
      scene: this.scene,
      track: this.track,
      state,
      theme: this.theme,
      finishes: this.finishes,
      addTrackRoadOverlay: (from, to, mat, lift) => this.addTrackRoadOverlay(from, to, mat, lift),
    });
    this.startLightMats.push(...handles.startLightMats);
    this.startRingMats.push(...handles.startRingMats);
    this.finishFlags.push(...handles.finishFlags);
    this.bunting.push(...handles.bunting);
    this.lampMats.push(handles.lampMat);
  }

  private addTrackRoadOverlay(
    sStart: number,
    sEnd: number,
    mat: THREE.Material,
    lift: number
  ): void {
    const slices = 4;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const s = sStart + (sEnd - sStart) * t;
      const smp = sampleTrackAt(this.track, s);
      const l = toWorld(this.track, s, -smp.halfWidth, lift);
      const r = toWorld(this.track, s, smp.halfWidth, lift);
      pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
      uv.push(0, t, 1, t);
    }
    for (let i = 0; i < slices; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idx.push(a, b, d, a, d, c);
    }
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  /* ---------------------------------- Boost Pads, Ramps, Tunnels, Coins ---------------------------------- */

  private buildBoostPads(state: TurboRaceState): void {
    this.boostChevronTex = createCraftedBoostTexture(this.artTracker, this.theme);

    for (const pad of state.boostPads) {
      const slices = 3;
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      const uL = pad.u - pad.width * 0.5;
      const uR = pad.u + pad.width * 0.5;

      for (let i = 0; i <= slices; i++) {
        const t = i / slices;
        const s = pad.s + pad.length * t;
        const l = toWorld(this.track, s, uL, 0.065);
        const r = toWorld(this.track, s, uR, 0.065);
        pos.push(l.x, l.y, l.z, r.x, r.y, r.z);
        uv.push(0, t * 1.15, 1, t * 1.15);
      }
      for (let i = 0; i < slices; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, d, a, d, c);
      }

      const geo = this.trackGeo(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();

      const baseEmissive = this.theme.glow > 0 ? 0.85 : 0.42;
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.boostChevronTex,
          emissive: new THREE.Color(this.theme.boostPadColor),
          emissiveMap: this.boostChevronTex,
          emissiveIntensity: baseEmissive,
          roughness: 0.22,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      this.scene.add(mesh);
      this.boostPadVisuals.set(pad.id, { mat, baseEmissive });
    }
  }

  private buildRamps(state: TurboRaceState): void {
    const rampTex = createCraftedRampTexture(this.artTracker, this.theme);
    const sideMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: this.theme.rampStripe,
        roughness: 0.4,
      })
    );

    for (const ramp of state.ramps) {
      const slices = 4;
      const uL = ramp.u - ramp.width * 0.5;
      const uR = ramp.u + ramp.width * 0.5;

      // Top sloped surface conforming to track curvature & bank
      const topPos: number[] = [];
      const topUv: number[] = [];
      const topIdx: number[] = [];

      const wallPos: number[] = [];
      const wallIdx: number[] = [];

      for (let i = 0; i <= slices; i++) {
        const t = i / slices;
        const s = ramp.s + ramp.length * t;
        const h = ramp.height * t;
        const tl = toWorld(this.track, s, uL, h + 0.03);
        const tr = toWorld(this.track, s, uR, h + 0.03);
        const bl = toWorld(this.track, s, uL, 0);
        const br = toWorld(this.track, s, uR, 0);

        topPos.push(tl.x, tl.y, tl.z, tr.x, tr.y, tr.z);
        topUv.push(0, t, 1, t);

        wallPos.push(
          tl.x,
          tl.y,
          tl.z,
          bl.x,
          bl.y,
          bl.z,
          tr.x,
          tr.y,
          tr.z,
          br.x,
          br.y,
          br.z
        );
      }

      for (let i = 0; i < slices; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        topIdx.push(a, b, d, a, d, c);

        const w0 = i * 4;
        const w1 = (i + 1) * 4;
        // Left side wall (+X outward)
        wallIdx.push(w0 + 0, w1 + 0, w1 + 1, w0 + 0, w1 + 1, w0 + 1);
        // Right side wall (-X outward)
        wallIdx.push(w0 + 2, w0 + 3, w1 + 3, w0 + 2, w1 + 3, w1 + 2);
      }

      // Vertical back wall at ramp exit (facing +Z)
      const last = slices * 4;
      wallIdx.push(last + 0, last + 2, last + 3, last + 0, last + 3, last + 1);

      const topGeo = this.trackGeo(new THREE.BufferGeometry());
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
      topGeo.setIndex(topIdx);
      topGeo.computeVertexNormals();

      const baseEmissive = this.theme.glow > 0 ? 0.52 : 0.16;
      const topMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: rampTex,
          emissive: new THREE.Color(this.theme.rampColor),
          emissiveIntensity: baseEmissive,
          roughness: 0.34,
        })
      );
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      this.scene.add(topMesh);

      const wallGeo = this.trackGeo(new THREE.BufferGeometry());
      wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
      wallGeo.setIndex(wallIdx);
      wallGeo.computeVertexNormals();
      const wallMesh = new THREE.Mesh(wallGeo, sideMat);
      wallMesh.castShadow = true;
      this.scene.add(wallMesh);

      this.rampVisuals.set(ramp.id, { mat: topMat, baseEmissive });
    }
  }

  private buildTunnels(state: TurboRaceState): void {
    const colors = this.theme.tunnelColors;
    const ribSpacing = 8.5;

    for (const tunnel of state.tunnels) {
      const len = Math.max(8, tunnel.sEnd - tunnel.sStart);
      const count = Math.max(3, Math.round(len / ribSpacing));
      const ribPositions: Array<{ s: number; hw: number; archR: number }> = [];

      for (let i = 0; i <= count; i++) {
        const s = tunnel.sStart + (len * i) / count;
        const smp = sampleTrackAt(this.track, s);
        const archR = smp.halfWidth + 1.1;
        ribPositions.push({ s, hw: smp.halfWidth, archR });

        const col = colors[i % colors.length];
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: this.theme.id === 'neon' ? 0.95 : 0.55,
            roughness: 0.25,
          })
        );

        const ribGroup = new THREE.Group();
        const center = toWorld(this.track, s, 0, 0);
        ribGroup.position.set(center.x, center.y, center.z);
        orientToTrack(ribGroup, smp);

        const torusGeo = this.trackGeo(new THREE.TorusGeometry(archR, 0.38, 7, 24, Math.PI));
        const arch = new THREE.Mesh(torusGeo, mat);
        ribGroup.add(arch);

        // Glowing decorative ceiling crest star/gem on every other rib
        if (i % 2 === 0) {
          const cap = new THREE.Mesh(this.shared.starGeo, mat);
          cap.position.set(0, archR + 0.35, 0);
          cap.scale.setScalar(2.1);
          ribGroup.add(cap);
        }

        this.scene.add(ribGroup);
        this.tunnelRibs.push({ mat, phaseOffset: i * 0.65 });
      }

      // Add 3 glowing overhead longitudinal neon rails linking all ribs of the tunnel!
      const railAngles = [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75];
      railAngles.forEach((ang, rIdx) => {
        const pts: THREE.Vector3[] = [];
        for (const rib of ribPositions) {
          const uOff = -Math.cos(ang) * rib.archR;
          const hOff = Math.sin(ang) * rib.archR;
          const wp = toWorld(this.track, rib.s, uOff, hOff);
          pts.push(new THREE.Vector3(wp.x, wp.y, wp.z));
        }
        if (pts.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(pts);
          const railGeo = this.trackGeo(
            new THREE.TubeGeometry(curve, Math.max(8, pts.length * 2), 0.14, 6, false)
          );
          const col = colors[(rIdx + 1) % colors.length];
          const railMat = this.trackMat(
            new THREE.MeshBasicMaterial({
              color: col,
            })
          );
          this.scene.add(new THREE.Mesh(railGeo, railMat));
        }
      });
    }
  }

  private buildCoins(state: TurboRaceState): void {
    if (state.coins.length === 0) return;
    const coinGeo = this.trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 18));
    coinGeo.rotateX(Math.PI / 2);
    const rimTex = createCoinMilledRimTexture(this.artTracker);
    rimTex.repeat.set(3, 1);
    const gold = (map: THREE.Texture) =>
      this.trackMat(
        new THREE.MeshStandardMaterial({
          map,
          emissive: '#FFAA00',
          emissiveIntensity: 0.34,
          roughness: 0.22,
          metalness: 0.25,
        })
      );
    const faceMat = gold(createCraftedCoinFaceTexture(this.artTracker));
    this.coinMats = [gold(rimTex), faceMat, faceMat];
    this.coins = this.trackInstanced(
      new THREE.InstancedMesh(coinGeo, this.coinMats, state.coins.length)
    );
    for (let i = 0; i < state.coins.length; i++) this.coins.setColorAt(i, UNTINTED);
    this.coins.castShadow = true;
    this.coins.frustumCulled = false;
    this.scene.add(this.coins);
  }

  /* ---------------------------------- World-Specific Roadside Scenery ---------------------------------- */

  private isClearOfTrack(wx: number, wz: number, clearance: number): boolean {
    const t = this.track;
    for (let i = 0; i < t.count; i += 4) {
      const dx = wx - t.x[i];
      const dz = wz - t.z[i];
      const minD = t.halfWidth[i] + clearance;
      if (dx * dx + dz * dz < minD * minD) {
        return false;
      }
    }
    return true;
  }

  private buildWorldScenery(minTrackY: number): void {
    const handles = buildCraftedWorldScenery({
      tracker: this.artTracker,
      scene: this.scene,
      track: this.track,
      theme: this.theme,
      minTrackY,
      finishes: this.finishes,
      isClearOfTrack: (wx, wz, clearance) => this.isClearOfTrack(wx, wz, clearance),
    });
    this.animatedScenery.push(...handles.animatedScenery);
    this.roadsideFlags.push(...handles.roadsideFlags);
    this.lampMats.push(handles.lampMat);
    this.cloudMat = handles.cloudMat;
    this.sceneryChunks = handles.chunks;
  }

  /* ---------------------------------- 6 Toy Karts + 6 Animal Drivers + Boss Crowns ---------------------------------- */

  private buildRacer(racer: TurboRacer, playerCosmetics: TurboRendererCosmetics | null): void {
    const carId = playerCosmetics?.carId ?? racer.carId;
    const paintId = playerCosmetics?.paintId ?? racer.paintId;
    const driverId = playerCosmetics?.driverId ?? racer.driverId;
    const trailId = playerCosmetics?.trailId ?? racer.trailId;

    const carDef = getTurboCarById(carId);
    const paint = getTurboPaintById(paintId);
    const trail = getTurboTrailById(trailId);

    const root = new THREE.Group();
    root.rotation.order = 'YXZ';
    root.scale.setScalar(racer.scale);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const slot = this.racers.size + 1;
    const {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos,
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ,
      trackHalfSpanX,
    } = buildCraftedKartShape({
      tracker: this.artTracker,
      shared: this.kartShared,
      finishes: this.finishes,
      bodyGroup,
      shape: carDef.shape,
      paint,
      detailColor: carDef.detailColor,
      racingNumber: String(slot),
      isBoss: racer.isBoss,
    });

    const { group: driverGroup, scarfSegments } = buildCraftedAnimalDriver(
      this.artTracker,
      this.kartShared,
      driverId,
      paint
    );
    if (racer.isBoss) {
      this.attachBossCrownAndAccents(driverGroup, bodyGroup, racer.bossKind, rearOffsetZ);
    }
    bakeStatic(bodyGroup, this.artTracker, this.finishes, new Set([...frontPivots, ...wheels]));
    bakeStatic(driverGroup, this.artTracker, this.finishes, new Set(scarfSegments));
    driverGroup.position.set(driverPos.x, driverPos.y, driverPos.z);
    bodyGroup.add(driverGroup);

    // Turbo / Boost exhaust flame glow at -Z rear!
    const exhaustGroup = new THREE.Group();
    exhaustGroup.position.set(0, wheelRadius + 0.16, rearOffsetZ - 0.12);
    const exhaustOuterMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FF7B00',
        transparent: true,
        opacity: 0.88,
      })
    );
    const exhaustInnerMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFF7A8',
        transparent: true,
        opacity: 0.95,
      })
    );
    const flameOuterGeo = this.trackGeo(new THREE.ConeGeometry(0.42, 1.75, 10));
    flameOuterGeo.rotateX(-Math.PI / 2); // tip points -Z (backward!)
    flameOuterGeo.translate(0, 0, -0.85);
    const flameInnerGeo = this.trackGeo(new THREE.ConeGeometry(0.24, 1.15, 8));
    flameInnerGeo.rotateX(-Math.PI / 2);
    flameInnerGeo.translate(0, 0, -0.58);

    const flameOuter = new THREE.Mesh(flameOuterGeo, exhaustOuterMat);
    const flameInner = new THREE.Mesh(flameInnerGeo, exhaustInnerMat);
    exhaustGroup.add(flameOuter, flameInner);
    exhaustGroup.visible = false;
    bodyGroup.add(exhaustGroup);

    this.scene.add(root);

    // Contact blob shadow directly on the road
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.shared.shadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const shadow = new THREE.Mesh(this.shared.shadowGeo, shadowMat);
    shadow.scale.setScalar(racer.scale);
    this.scene.add(shadow);

    // Reusable world-space Rainbow Cloud Rescue group (stays upright even when car tilts/spins!)
    const rescueCloudGroup = this.createRescueCloudGroup();
    rescueCloudGroup.visible = false;
    this.scene.add(rescueCloudGroup);

    this.racers.set(racer.id, {
      id: racer.id,
      root,
      bodyGroup,
      driverGroup,
      scarfSegments,
      driverBaseY: driverPos.y,
      wheels,
      frontPivots,
      wheelRadius,
      exhaustGroup,
      exhaustOuterMat,
      exhaustInnerMat,
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      shadow,
      shadowMat,
      rescueCloudGroup,
      trail,
      trailTimer: 0,
      trailColorIdx: 0,
      visualPitch: 0,
      bouncePhase: seeded(racer.s + 3) * Math.PI * 2,
      rearOffsetZ,
      trackHalfSpanX,
    });
  }

  private createRescueCloudGroup(): THREE.Group {
    const grp = new THREE.Group();

    // Fluffy white cluster of cloud spheres
    const puffs: Array<[number, number, number, number, number, number]> = [
      [0, 0, 0, 1.32, 0.88, 1.1],
      [-1.02, -0.1, 0.08, 0.92, 0.72, 0.88],
      [1.02, -0.1, -0.05, 0.94, 0.72, 0.88],
      [0.25, -0.08, 0.68, 0.78, 0.62, 0.76],
      [-0.25, -0.08, -0.68, 0.78, 0.62, 0.76],
      [-0.45, 0.36, 0.06, 0.74, 0.64, 0.72],
      [0.45, 0.38, -0.06, 0.76, 0.66, 0.74],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const puff = new THREE.Mesh(this.shared.unitSphereGeo, this.shared.rescueCloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      grp.add(puff);
    }

    // Cute miniature rainbow arch crowning the top of the cloud
    for (let i = 0; i < this.shared.rainbowArchGeos.length; i++) {
      const band = new THREE.Mesh(
        this.shared.rainbowArchGeos[i],
        this.shared.rainbowArchMats[i]
      );
      band.position.set(0, 0.28, 0);
      grp.add(band);
    }

    // Soft glowing golden/white rescue light beam down to the car
    const beam = new THREE.Mesh(this.shared.rescueBeamGeo, this.shared.rescueBeamMat);
    beam.position.set(0, -1.65, 0);
    grp.add(beam);

    // Pair of golden rescue harness straps connecting the cloud to the car
    for (const side of [-1, 1] as const) {
      const strap = new THREE.Mesh(this.shared.rescueStrapGeo, this.shared.rescueStrapMat);
      strap.position.set(side * 0.42, -1.48, 0);
      strap.rotation.z = -side * 0.1;
      grp.add(strap);
    }

    return grp;
  }

  private attachBossCrownAndAccents(
    driverGroup: THREE.Group,
    bodyGroup: THREE.Group,
    bossKind: TurboBossKind | null,
    rearOffsetZ: number
  ): void {
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD93D',
        emissive: '#FF9F1C',
        emissiveIntensity: 0.42,
        roughness: 0.2,
        metalness: 0.45,
      })
    );
    const jewelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF3B7B',
        emissive: '#FF1F66',
        emissiveIntensity: 0.55,
        roughness: 0.18,
      })
    );

    // Golden Crown perched on top of the Boss's driver head!
    const crown = new THREE.Group();
    const band = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.36, 0.32, 0.22, 12)),
      goldMat
    );
    crown.add(band);
    const prongGeo = this.trackGeo(new THREE.ConeGeometry(0.1, 0.3, 5));
    const gemGeo = this.trackGeo(new THREE.SphereGeometry(0.075, 8, 6));
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const prong = new THREE.Mesh(prongGeo, goldMat);
      prong.position.set(Math.cos(ang) * 0.29, 0.22, Math.sin(ang) * 0.29);
      crown.add(prong);
      const gem = new THREE.Mesh(gemGeo, jewelMat);
      gem.position.set(Math.cos(ang) * 0.35, 0.0, Math.sin(ang) * 0.35);
      crown.add(gem);
    }
    crown.position.set(0, 0.58, 0);
    driverGroup.add(crown);

    // Boss-specific flair!
    if (bossKind === 'shark_buggy') {
      const finMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: '#1B6FC2', roughness: 0.32 })
      );
      const fin = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.45, 1.15, 4)), finMat);
      fin.scale.set(0.28, 1, 1.1);
      fin.position.set(0, 1.38, rearOffsetZ + 0.5);
      fin.rotation.x = -0.35;
      bodyGroup.add(fin);
    } else if (bossKind === 'cupcake_dozer') {
      const frostMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: '#FFF0F7', roughness: 0.3 })
      );
      const swirl = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.45, 12, 10)), frostMat);
      swirl.scale.set(1.2, 0.75, 1.2);
      swirl.position.set(-0.55, 1.85, -0.7);
      bodyGroup.add(swirl);
    } else if (bossKind === 'astro_rocket') {
      const haloMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: '#5CF2FF' })
      );
      const halo = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.95, 0.08, 8, 22)), haloMat);
      halo.position.set(0, 0.85, rearOffsetZ);
      bodyGroup.add(halo);
    } else {
      // monster_king golden twin exhaust stacks
      const stackGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.95, 10));
      for (const s of [-1, 1]) {
        const st = new THREE.Mesh(stackGeo, goldMat);
        st.position.set(s * 0.76, 1.75, -0.78);
        bodyGroup.add(st);
      }
    }
  }

  /* ---------------------------------- Dynamic Entity Builders (Lazy for Boss Drops) ---------------------------------- */

  private createPropVisual(prop: TurboPropRuntime): PropVisual {
    const grp = new THREE.Group();
    if (prop.kind === 'foam_cone') {
      const base = new THREE.Mesh(this.shared.coneBaseGeo, this.shared.coneBaseMat);
      base.position.y = 0.07;
      base.castShadow = true;
      const body = new THREE.Mesh(this.shared.coneBodyGeo, this.shared.coneMat);
      body.position.y = 0.68;
      body.castShadow = true;
      const tip = new THREE.Mesh(this.shared.coneTipGeo, this.shared.whiteMat);
      tip.position.y = 1.24;
      grp.add(base, body, tip);
    } else {
      const ball = new THREE.Mesh(this.shared.beachBallGeo, this.shared.beachBallMat);
      ball.position.y = 0.68;
      ball.castShadow = true;
      grp.add(ball);
    }

    const ring = new THREE.Mesh(this.shared.telegraphRingGeo, this.shared.telegraphRingMat);
    ring.position.y = 0.08;
    ring.visible = false;
    grp.add(ring);

    this.scene.add(grp);
    const vis: PropVisual = { group: grp, ring };
    this.propVisuals.set(prop.id, vis);
    return vis;
  }

  private createGooVisual(goo: TurboGooRuntime): GooVisual {
    const grp = new THREE.Group();
    const splat = new THREE.Mesh(this.shared.gooPlaneGeo, this.shared.gooMats[goo.variant]);
    splat.scale.set(goo.width, 1, goo.length);
    grp.add(splat);

    const bubbles: THREE.Mesh[] = [];
    const bubbleOffsets: Array<[number, number, number]> = [
      [-goo.width * 0.22, -goo.length * 0.18, 0.9],
      [goo.width * 0.24, goo.length * 0.14, 1.15],
      [0.05, goo.length * 0.22, 0.75],
    ];
    for (const [bx, bz, bsc] of bubbleOffsets) {
      const b = new THREE.Mesh(this.shared.gooBubbleGeo, this.shared.gooBubbleMats[goo.variant]);
      b.position.set(bx, 0.12, bz);
      b.scale.set(bsc, bsc * 0.65, bsc);
      grp.add(b);
      bubbles.push(b);
    }

    this.scene.add(grp);
    const vis: GooVisual = {
      group: grp,
      splat,
      bubbles,
      baseWidth: goo.width,
      baseLength: goo.length,
    };
    this.gooVisuals.set(goo.id, vis);
    return vis;
  }

  private createHazardVisual(h: TurboHazardRuntime): HazardVisual {
    const grp = new THREE.Group();
    const baseEmissiveHex =
      h.variant === 'neon' ? 0xcc22dd : h.variant === 'star' ? 0x6b4eff : 0x000000;
    const baseEmissiveIntensity =
      h.variant === 'neon' ? 0.55 : h.variant === 'star' ? 0.5 : 0;

    const ring = new THREE.Mesh(this.shared.telegraphRingGeo, this.shared.telegraphRingMat);
    ring.position.y = 0.08;
    ring.visible = false;
    grp.add(ring);

    if (h.kind === 'spin_gate') {
      const bodyMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.shared.hazardTextures[h.variant],
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveIntensity,
          roughness: 0.35,
        })
      );
      const post = new THREE.Mesh(this.shared.postGeo, bodyMat);
      post.position.y = 0.7;
      post.castShadow = true;
      const cap = new THREE.Mesh(this.shared.postCapGeo, this.shared.whiteMat);
      cap.position.y = 1.42;
      grp.add(post, cap);

      const spinPivot = new THREE.Group();
      spinPivot.position.y = 0.85;
      const bar = new THREE.Mesh(this.shared.unitCylinderGeo, bodyMat);
      bar.rotation.z = Math.PI / 2;
      bar.scale.set(1, h.size * 2, 1);
      bar.castShadow = true;
      const endL = new THREE.Mesh(this.shared.barCapGeo, this.shared.whiteMat);
      endL.position.x = h.size;
      const endR = new THREE.Mesh(this.shared.barCapGeo, this.shared.whiteMat);
      endR.position.x = -h.size;
      spinPivot.add(bar, endL, endR);
      grp.add(spinPivot);

      this.scene.add(grp);
      const vis: HazardVisual = {
        group: grp,
        spinPivot,
        bodyMat,
        baseEmissiveHex,
        baseEmissiveIntensity,
        ring,
        kind: h.kind,
      };
      this.hazardVisuals.set(h.id, vis);
      return vis;
    }

    if (h.kind === 'slide_bumper') {
      const bodyMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.shared.hazardTextures[h.variant],
          emissive: baseEmissiveHex,
          emissiveIntensity: baseEmissiveIntensity,
          roughness: 0.34,
        })
      );
      const w = h.size * 2;
      const block = new THREE.Mesh(this.shared.unitBoxGeo, bodyMat);
      block.scale.set(w, 1.5, 1.35);
      block.position.y = 0.78;
      block.castShadow = true;
      const padL = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.whiteMat);
      padL.scale.set(0.24, 1.22, 1.15);
      padL.position.set(w * 0.5 + 0.1, 0.78, 0);
      const padR = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.whiteMat);
      padR.scale.set(0.24, 1.22, 1.15);
      padR.position.set(-w * 0.5 - 0.1, 0.78, 0);
      grp.add(block, padL, padR);

      // Subtle static guide slot on the road showing where the bumper slides
      if (!h.dropped && h.amplitude > 0.2) {
        const slotSmp = sampleTrackAt(this.track, h.s);
        const slotPos = toWorld(this.track, h.s, h.baseU, 0.04);
        const slot = new THREE.Mesh(this.shared.gooPlaneGeo, this.shared.sliderTrackMat);
        slot.position.set(slotPos.x, slotPos.y, slotPos.z);
        orientToTrack(slot, slotSmp);
        slot.scale.set(h.amplitude * 2 + w, 1, 0.55);
        this.scene.add(slot);
      }

      this.scene.add(grp);
      const vis: HazardVisual = {
        group: grp,
        bodyMat,
        baseEmissiveHex,
        baseEmissiveIntensity,
        ring,
        kind: h.kind,
      };
      this.hazardVisuals.set(h.id, vis);
      return vis;
    }

    if (h.kind === 'roadblock') {
      const rbEmissiveHex = 0x332200;
      const rbEmissiveIntensity = this.theme.glow > 0 ? 0.36 : 0.14;
      const bodyMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.shared.roadblockTex,
          emissive: rbEmissiveHex,
          emissiveIntensity: rbEmissiveIntensity,
          roughness: 0.36,
        })
      );

      const w = h.size * 2;
      // Chunky yellow & black hazard-striped main barricade beam spanning [-h.size, +h.size]
      const beam = new THREE.Mesh(this.shared.unitBoxGeo, bodyMat);
      beam.scale.set(w, 0.92, 0.68);
      beam.position.set(0, 1.04, 0);
      beam.castShadow = true;
      grp.add(beam);

      // Sturdy dark weighted base curb rail & heavy side feet (footprint depth ~1.15)
      const lowerBase = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.darkMat);
      lowerBase.scale.set(Math.max(0.8, w - 0.16), 0.34, 0.94);
      lowerBase.position.set(0, 0.22, 0);
      lowerBase.castShadow = true;
      grp.add(lowerBase);

      const footOffset = Math.max(0.4, h.size - 0.34);
      for (const side of [-1, 1] as const) {
        const foot = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.darkMat);
        foot.scale.set(0.42, 0.24, 1.15);
        foot.position.set(side * footOffset, 0.12, 0);
        foot.castShadow = true;

        const leg = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.darkMat);
        leg.scale.set(0.28, 1.44, 0.36);
        leg.position.set(side * footOffset, 0.74, 0);
        leg.castShadow = true;

        const endCap = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.darkMat);
        endCap.scale.set(0.16, 0.96, 0.76);
        endCap.position.set(side * (h.size + 0.04), 1.04, 0);

        grp.add(foot, leg, endCap);
      }

      // Two glowing/blinking orange warning beacons on top!
      const beaconMatA = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFA500',
          emissive: '#FF5E00',
          emissiveIntensity: 2.2,
          roughness: 0.18,
        })
      );
      const beaconMatB = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFA500',
          emissive: '#FF5E00',
          emissiveIntensity: 0.35,
          roughness: 0.18,
        })
      );
      const beaconOffset = Math.max(0.55, h.size * 0.6);
      const beaconSpecs: Array<[number, THREE.MeshStandardMaterial]> = [
        [beaconOffset, beaconMatA],
        [-beaconOffset, beaconMatB],
      ];
      for (const [bx, bMat] of beaconSpecs) {
        const collar = new THREE.Mesh(this.shared.beaconBaseGeo, this.shared.darkMat);
        collar.position.set(bx, 1.56, 0);
        const dome = new THREE.Mesh(this.shared.beaconDomeGeo, bMat);
        dome.position.set(bx, 1.75, 0);
        grp.add(collar, dome);
      }

      this.scene.add(grp);
      const vis: HazardVisual = {
        group: grp,
        roadblockBeaconMats: [beaconMatA, beaconMatB],
        bodyMat,
        baseEmissiveHex: rbEmissiveHex,
        baseEmissiveIntensity: rbEmissiveIntensity,
        ring,
        kind: h.kind,
      };
      this.hazardVisuals.set(h.id, vis);
      return vis;
    }

    if (h.kind === 'smash_hammer') {
      const hmEmissiveHex =
        h.variant === 'neon' ? 0xcc22dd : h.variant === 'star' ? 0x6b4eff : 0x381208;
      const hmEmissiveIntensity =
        h.variant === 'neon' ? 0.55 : h.variant === 'star' ? 0.5 : 0.14;
      const bodyMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          map: this.shared.hazardTextures[h.variant],
          emissive: hmEmissiveHex,
          emissiveIntensity: hmEmissiveIntensity,
          roughness: 0.3,
        })
      );

      // Sturdy side post & angled overhead cantilever gantry anchored on the nearer curb edge
      const smp = sampleTrackAt(this.track, h.s);
      const sideSign: -1 | 1 = h.u <= 0 ? -1 : 1;
      const postU = sideSign * (smp.halfWidth + 0.48);
      // Local +X points toward -u (driver's left)
      const postX = h.u - postU;
      const zPivot = 2.4;
      const yPivot = 5.15;

      const pedestal = new THREE.Mesh(this.shared.unitBoxGeo, this.shared.darkMat);
      pedestal.scale.set(1.1, 0.5, 1.3);
      pedestal.position.set(postX, 0.25, zPivot);
      pedestal.castShadow = true;

      const towerPost = new THREE.Mesh(this.shared.hammerGantryPostGeo, this.shared.darkMat);
      towerPost.scale.set(1, 2.55, 1);
      towerPost.position.set(postX, 1.52, zPivot);
      towerPost.castShadow = true;

      const elbowCap = new THREE.Mesh(this.shared.unitSphereGeo, this.shared.hammerFoamTrimMat);
      elbowCap.scale.setScalar(0.45);
      elbowCap.position.set(postX, 2.7, zPivot);

      const dx = -postX;
      const dy = yPivot - 2.7;
      const beamLen = Math.hypot(dx, dy);
      const cantilever = new THREE.Mesh(this.shared.hammerGantryPostGeo, this.shared.darkMat);
      cantilever.scale.set(0.76, beamLen, 0.76);
      cantilever.position.set(postX * 0.5, 2.7 + dy * 0.5, zPivot);
      cantilever.rotation.z = Math.atan2(-dx, dy);
      cantilever.castShadow = true;

      const hub = new THREE.Mesh(this.shared.hammerHubGeo, this.shared.hammerFoamTrimMat);
      hub.position.set(0, yPivot, zPivot);
      grp.add(pedestal, towerPost, elbowCap, cantilever, hub);

      // Swinging pivot arm + giant colorful cushioned foam hammer head
      const headCenterY = 1.0;
      const armLen = Math.hypot(yPivot - headCenterY, zPivot);
      const slamRx = Math.atan2(zPivot, yPivot - headCenterY);
      const raisedRx = 1.56;

      const hammerPivot = new THREE.Group();
      hammerPivot.position.set(0, yPivot, zPivot);
      hammerPivot.rotation.x = raisedRx;

      const shaftLen = Math.max(1.5, armLen - 0.85);
      const shaft = new THREE.Mesh(this.shared.hammerArmGeo, this.shared.whiteMat);
      shaft.scale.set(1, shaftLen, 1);
      shaft.position.set(0, -shaftLen * 0.5, 0);
      shaft.castShadow = true;
      const collar = new THREE.Mesh(this.shared.hammerArmGeo, this.shared.hammerAccentMat);
      collar.scale.set(1.38, 0.65, 1.38);
      collar.position.set(0, -shaftLen * 0.52, 0);
      hammerPivot.add(shaft, collar);

      const hammerHeadPivot = new THREE.Group();
      hammerHeadPivot.position.set(0, -armLen, 0);
      hammerHeadPivot.rotation.x = -slamRx;

      // Pivot squash right at the bottom impact face so the mallet pancakes flat onto asphalt!
      const hammerSquashGroup = new THREE.Group();
      hammerSquashGroup.position.set(0, -0.98, 0);

      const barrelLen = h.size * 1.65;
      const barrel = new THREE.Mesh(this.shared.hammerBarrelGeo, bodyMat);
      barrel.scale.set(barrelLen, 1, 1);
      barrel.position.set(0, 0.98, 0);
      barrel.castShadow = true;
      hammerSquashGroup.add(barrel);

      // Chunky yellow cushioned foam end-caps on both sides of the mallet head
      for (const side of [-1, 1] as const) {
        const cap = new THREE.Mesh(this.shared.hammerCapGeo, this.shared.hammerFoamTrimMat);
        cap.position.set(side * (barrelLen * 0.52), 0.98, 0);
        cap.castShadow = true;
        hammerSquashGroup.add(cap);
      }

      // Vivid red cushioned bottom impact pad so striking surface pops cleanly
      const impactPad = new THREE.Mesh(
        this.trackGeo(new RoundedBoxGeometry(barrelLen * 0.88, 0.24, 1.15, 3, 0.11)),
        this.shared.hammerPadMat
      );
      impactPad.position.set(0, 0.14, 0);
      hammerSquashGroup.add(impactPad);

      hammerHeadPivot.add(hammerSquashGroup);
      hammerPivot.add(hammerHeadPivot);
      grp.add(hammerPivot);

      // Subtle always-on landing zone shadow + glowing red/yellow danger target ring on asphalt
      const shadowDisk = new THREE.Mesh(this.shared.hammerShadowGeo, this.shared.hammerShadowMat);
      shadowDisk.position.set(0, 0.045, 0);
      shadowDisk.scale.setScalar(h.size * 0.92);
      grp.add(shadowDisk);

      const hammerDangerMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          map: this.shared.hammerDangerTex,
          color: '#FFE14D',
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
        })
      );
      const hammerDangerMesh = new THREE.Mesh(this.shared.hammerDangerGeo, hammerDangerMat);
      hammerDangerMesh.position.set(0, 0.065, 0);
      hammerDangerMesh.scale.setScalar(h.size);
      hammerDangerMesh.visible = false;
      grp.add(hammerDangerMesh);

      const hammerPulseRingMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FF3B30',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const hammerPulseRing = new THREE.Mesh(this.shared.hammerOuterRingGeo, hammerPulseRingMat);
      hammerPulseRing.position.set(0, 0.075, 0);
      hammerPulseRing.scale.setScalar(h.size);
      hammerPulseRing.visible = false;
      grp.add(hammerPulseRing);

      this.scene.add(grp);
      const vis: HazardVisual = {
        group: grp,
        hammerPivot,
        hammerSquashGroup,
        hammerDangerMesh,
        hammerDangerMat,
        hammerPulseRing,
        hammerPulseRingMat,
        hammerSlamRx: slamRx,
        hammerRaisedRx: raisedRx,
        hammerWasSlammed: false,
        hammerImpactAge: 0,
        bodyMat,
        baseEmissiveHex: hmEmissiveHex,
        baseEmissiveIntensity: hmEmissiveIntensity,
        ring,
        kind: h.kind,
      };
      this.hazardVisuals.set(h.id, vis);
      return vis;
    }

    // 'rolling_ball'
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.shared.ballTextures[h.variant],
        emissive: baseEmissiveHex,
        emissiveIntensity: baseEmissiveIntensity,
        roughness: 0.25,
      })
    );
    const ballMesh = new THREE.Mesh(this.shared.unitSphereGeo, bodyMat);
    ballMesh.scale.setScalar(h.size);
    ballMesh.position.y = h.size;
    ballMesh.castShadow = true;
    grp.add(ballMesh);

    ring.scale.setScalar(h.size * 1.1);

    this.scene.add(grp);
    const vis: HazardVisual = {
      group: grp,
      ballMesh,
      bodyMat,
      baseEmissiveHex,
      baseEmissiveIntensity,
      ring,
      kind: h.kind,
    };
    this.hazardVisuals.set(h.id, vis);
    return vis;
  }

  /* ---------------------------------- Per-Frame Sync ---------------------------------- */

  private updateStartLights(state: TurboRaceState): void {
    // Red, then yellow, then green light up as the countdown runs 3, 2, 1.
    const racing = state.phase !== 'countdown';
    this.startLightMats.forEach((mat, i) => {
      const lit = racing ? i === 2 : state.countdownValue <= 3 - i;
      mat.emissiveIntensity = lit ? 0.95 : 0.14;
      this.startRingMats[i].opacity = lit ? 0.6 : 0.08;
    });
  }

  private animateWorldDetails(t: number, calm: boolean): void {
    // Traveling neon pulse along glowing tunnel ribs
    const baseTunnel = this.theme.id === 'neon' ? 0.85 : 0.45;
    for (const rib of this.tunnelRibs) {
      const wave = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 5.2 - rib.phaseOffset);
      rib.mat.emissiveIntensity = baseTunnel + wave * 0.65;
    }

    if (calm) return;

    // Waving finish flags
    this.finishFlags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(t * 5.5 + idx * 1.3) * 0.34;
      flag.rotation.z = Math.cos(t * 4.2 + idx) * 0.1;
    });

    this.roadsideFlags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(t * 4.4 + idx * 1.7) * 0.3;
    });
    for (const string of this.bunting) swayPennants(string, t);

    // Ambient floating scenery
    for (const item of this.animatedScenery) {
      if (item.kind === 'balloon') {
        item.obj.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * 2.1;
        item.obj.rotation.y = t * 0.25 + item.phase;
      } else if (item.kind === 'seagull') {
        item.obj.position.x = item.baseX + Math.sin(t * 0.45 + item.phase) * 7.5;
        item.obj.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * 1.1;
        item.obj.rotation.z = Math.sin(t * 4.2 + item.phase) * 0.28;
      } else if (item.kind === 'neon_ring') {
        item.obj.rotation.z = t * item.speed + item.phase;
        item.obj.position.y = item.baseY + Math.sin(t * 1.2 + item.phase) * 1.2;
      } else {
        item.obj.rotation.y = t * item.speed + item.phase;
      }
    }
  }

  private syncCoins(state: TurboRaceState, t: number, calm: boolean): void {
    if (!this.coins) return;
    const pose = this.coinPose;
    state.coins.forEach((c, i) => {
      const bob = c.collected ? c.collectAnim * 2.4 : calm ? 0 : Math.sin(t * 3.8 + c.s * 0.28) * 0.18;
      const pos = toWorld(this.track, c.s, c.u, c.h + bob);
      pose.position.set(pos.x, pos.y, pos.z);
      pose.rotation.y = c.collected ? t * 10 + c.s * 0.18 : calm ? c.s * 0.18 : t * 3.1 + c.s * 0.18;
      const gone = c.collected && c.collectAnim >= 1;
      pose.scale.setScalar(gone ? 0 : c.collected ? Math.max(0.05, 1 - c.collectAnim * 0.95) : 1);
      pose.updateMatrix();
      this.coins!.setMatrixAt(i, pose.matrix);
    });
    this.coins.instanceMatrix.needsUpdate = true;
  }

  private syncBoostPads(state: TurboRaceState): void {
    for (const pad of state.boostPads) {
      const vis = this.boostPadVisuals.get(pad.id);
      if (!vis) continue;
      vis.mat.emissiveIntensity = vis.baseEmissive + pad.flash * 1.65;
    }
  }

  private syncRamps(state: TurboRaceState): void {
    for (const ramp of state.ramps) {
      const vis = this.rampVisuals.get(ramp.id);
      if (!vis) continue;
      vis.mat.emissiveIntensity = vis.baseEmissive + ramp.flash * 1.4;
    }
  }

  private syncProps(state: TurboRaceState): void {
    for (const prop of state.props) {
      let vis = this.propVisuals.get(prop.id);
      if (prop.gone) {
        if (vis) {
          vis.group.visible = false;
          if (prop.dropped) {
            this.scene.remove(vis.group);
            this.propVisuals.delete(prop.id);
          }
        }
        continue;
      }
      if (!vis) {
        vis = this.createPropVisual(prop);
      }

      const smp = sampleTrackAt(this.track, prop.s);
      const pos = toWorld(this.track, prop.s, prop.u, prop.h);
      vis.group.position.set(pos.x, pos.y, pos.z);

      if (prop.scattered) {
        vis.group.rotation.order = 'YXZ';
        vis.group.rotation.y = smp.yaw;
        vis.group.rotation.x = prop.rotX;
        vis.group.rotation.z = prop.rotZ;
        const fade = prop.scatterTime > 0.8 ? clamp(1 - (prop.scatterTime - 0.8) / 0.4, 0.05, 1) : 1;
        vis.group.scale.setScalar(fade);
        vis.group.visible = true;
        vis.ring.visible = false;
      } else {
        orientToTrack(vis.group, smp);
        if (prop.telegraph > 0) {
          vis.group.visible = Math.floor(this.animTime * 16) % 2 === 0;
          const pulse = 1 + Math.sin(this.animTime * 22) * 0.14;
          vis.group.scale.setScalar(pulse);
          vis.ring.visible = true;
          vis.ring.scale.setScalar(1.1 + Math.sin(this.animTime * 14) * 0.2);
        } else {
          vis.group.visible = true;
          vis.group.scale.setScalar(1);
          vis.ring.visible = false;
        }
      }
    }
  }

  private syncGoos(state: TurboRaceState): void {
    for (const goo of state.goos) {
      let vis = this.gooVisuals.get(goo.id);
      if (goo.gone) {
        if (vis) {
          vis.group.visible = false;
          if (goo.dropped) {
            this.scene.remove(vis.group);
            this.gooVisuals.delete(goo.id);
          }
        }
        continue;
      }
      if (!vis) {
        vis = this.createGooVisual(goo);
      }

      // goo.s is entry edge; center is goo.s + goo.length * 0.5
      const centerS = goo.s + goo.length * 0.5;
      const smp = sampleTrackAt(this.track, centerS);
      const pos = toWorld(this.track, centerS, goo.u, 0.055);
      vis.group.position.set(pos.x, pos.y, pos.z);
      orientToTrack(vis.group, smp);

      const wobble = goo.splash > 0 ? 1 + Math.sin(goo.splash * Math.PI * 3.5) * 0.16 * goo.splash : 1;
      vis.splat.scale.set(vis.baseWidth * wobble, 1, vis.baseLength / Math.sqrt(wobble));
      vis.bubbles.forEach((b, idx) => {
        const bPop = 1 + Math.sin(this.animTime * 4.5 + idx * 2.1) * 0.15 + goo.splash * 0.45;
        b.scale.set(bPop, bPop * 0.65, bPop);
      });

      if (goo.telegraph > 0) {
        vis.group.visible = Math.floor(this.animTime * 16) % 2 === 0;
      } else {
        vis.group.visible = true;
      }
    }
  }

  private syncHazards(state: TurboRaceState, dt: number): void {
    for (const h of state.hazards) {
      let vis = this.hazardVisuals.get(h.id);
      if (h.gone) {
        if (vis) {
          vis.group.visible = false;
          if (h.dropped) {
            this.scene.remove(vis.group);
            this.hazardVisuals.delete(h.id);
          }
        }
        continue;
      }
      if (!vis) {
        vis = this.createHazardVisual(h);
      }

      const smp = sampleTrackAt(this.track, h.s);
      const pos = toWorld(this.track, h.s, h.u, 0);
      vis.group.position.set(pos.x, pos.y, pos.z);
      orientToTrack(vis.group, smp);

      if (vis.kind === 'spin_gate' && vis.spinPivot) {
        // Verified: R_y(h.angle) maps local -X (+u) to (cos(angle)*+u, sin(angle)*+s) matching engine!
        vis.spinPivot.rotation.y = h.angle;
      } else if (vis.kind === 'rolling_ball' && vis.ballMesh) {
        const rad = Math.max(0.5, h.size);
        vis.ballMesh.rotation.z = h.u / rad;
        vis.ballMesh.rotation.x = h.vs !== 0 ? h.s / rad : h.angle * 0.35;
      } else if (vis.kind === 'roadblock' && vis.roadblockBeaconMats) {
        const alt = Math.sin(this.animTime * 9.5 + h.s * 0.25) >= 0;
        const flashBoost = h.hitFlash > 0 ? 1.6 : 0;
        vis.roadblockBeaconMats[0].emissiveIntensity = (alt ? 2.4 : 0.35) + flashBoost;
        vis.roadblockBeaconMats[1].emissiveIntensity = (alt ? 0.35 : 2.4) + flashBoost;
      } else if (
        vis.kind === 'smash_hammer' &&
        vis.hammerPivot &&
        vis.hammerSquashGroup &&
        vis.hammerDangerMesh &&
        vis.hammerDangerMat &&
        vis.hammerPulseRing &&
        vis.hammerPulseRingMat
      ) {
        const slamRx = vis.hammerSlamRx ?? 0.52;
        const raisedRx = vis.hammerRaisedRx ?? 1.56;
        const slam = h.slamState;

        if (slam <= 0) {
          // Raised high overhead (safe to drive under!)
          const idleHover = Math.sin(this.animTime * 3.2 + h.phase) * 0.03;
          vis.hammerPivot.rotation.x = raisedRx + idleHover;
          vis.hammerSquashGroup.scale.set(1, 1, 1);
          vis.hammerDangerMesh.visible = false;
          vis.hammerPulseRing.visible = false;
          vis.hammerWasSlammed = false;
          vis.hammerImpactAge = 0;
        } else if (slam < 0.82) {
          // Rapidly swinging down + pulsing red/yellow danger target ring on the asphalt!
          const warnNorm = clamp(slam / 0.82, 0, 1);
          const swing = Math.pow(warnNorm, 2.8) * 0.92;
          vis.hammerPivot.rotation.x = raisedRx + (slamRx - raisedRx) * swing;
          vis.hammerSquashGroup.scale.set(1, 1, 1);

          const approach = clamp((slam - 0.35) / 0.47, 0, 1);
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 26);

          vis.hammerDangerMesh.visible = true;
          vis.hammerDangerMesh.scale.setScalar(h.size * (0.76 + approach * 0.3 + pulse * 0.08));
          vis.hammerDangerMat.opacity = 0.45 + approach * 0.45 + pulse * 0.1;
          vis.hammerDangerMat.color.setHex(pulse > 0.45 ? 0xff3b30 : 0xffe14d);

          vis.hammerPulseRing.visible = true;
          vis.hammerPulseRing.scale.setScalar(h.size * (0.86 + approach * 0.36 + pulse * 0.12));
          vis.hammerPulseRingMat.opacity = 0.52 + approach * 0.42;
          vis.hammerPulseRingMat.color.setHex(approach > 0.62 ? 0xff2233 : 0xffd60a);

          vis.hammerWasSlammed = false;
          vis.hammerImpactAge = 0;
        } else {
          // Slammed flat onto the road (active danger!) with juicy elastic foam squash!
          vis.hammerPivot.rotation.x = slamRx;
          if (!vis.hammerWasSlammed) {
            vis.hammerWasSlammed = true;
            vis.hammerImpactAge = 0;
            if (dt > 0 && Math.abs(h.s - state.player.s) < 95) {
              this.spawnBurst(
                pos.x,
                pos.y + 0.35,
                pos.z,
                7,
                ['#FFE14D', '#FF4D5A', '#FFFFFF'],
                5.4,
                'sphere'
              );
            }
          } else {
            vis.hammerImpactAge = (vis.hammerImpactAge ?? 0) + dt;
          }

          const age = vis.hammerImpactAge ?? 0;
          const env = Math.exp(-age * 9.5);
          const sqY = clamp(0.84 - 0.26 * env * Math.cos(age * 24), 0.58, 1.08);
          const sqXZ = 1 / Math.sqrt(sqY);
          vis.hammerSquashGroup.scale.set(sqXZ, sqY, sqXZ);

          vis.hammerDangerMesh.visible = true;
          vis.hammerDangerMesh.scale.setScalar(h.size * 1.12);
          vis.hammerDangerMat.opacity = 0.88;
          vis.hammerDangerMat.color.setHex(0xff2233);

          vis.hammerPulseRing.visible = true;
          vis.hammerPulseRing.scale.setScalar(h.size * 1.2);
          vis.hammerPulseRingMat.opacity = 0.85;
          vis.hammerPulseRingMat.color.setHex(0xff2233);
        }
      }

      if (h.hitFlash > 0) {
        vis.bodyMat.emissive.setHex(0xffffff);
        vis.bodyMat.emissiveIntensity = h.hitFlash * 1.1;
        if (vis.kind !== 'smash_hammer') {
          const pop = 1 + Math.sin(h.hitFlash * Math.PI) * 0.16;
          vis.group.scale.setScalar(pop);
        } else {
          vis.group.scale.setScalar(1);
        }
      } else {
        vis.bodyMat.emissive.setHex(vis.baseEmissiveHex);
        vis.bodyMat.emissiveIntensity = vis.baseEmissiveIntensity;
        vis.group.scale.setScalar(1);
      }

      if (h.telegraph > 0) {
        vis.group.visible = Math.floor(this.animTime * 16) % 2 === 0;
        vis.ring.visible = true;
        vis.ring.scale.setScalar((h.size || 1.2) * (1.1 + Math.sin(this.animTime * 16) * 0.2));
      } else {
        vis.group.visible = true;
        vis.ring.visible = false;
      }
    }
  }

  private syncRacers(state: TurboRaceState, dt: number): void {
    const allRacers = [state.player, ...state.rivals];
    const t = this.animTime;
    const calm = this.motionQuery.matches;

    for (const r of allRacers) {
      const vis = this.racers.get(r.id);
      if (!vis) continue;

      const smp = sampleTrackAt(this.track, r.s);
      const pos = toWorld(this.track, r.s, r.u, r.h);
      vis.root.position.set(pos.x, pos.y, pos.z);

      const isRescuing = r.rescueTimer > 0;
      if (isRescuing) {
        const progress = clamp(1 - r.rescueTimer / Math.max(0.05, r.rescueDuration), 0, 1);
        const arcEnv = Math.sin(progress * Math.PI);

        // Car spins & wobbles playfully beneath the upright Rainbow Cloud
        vis.root.rotation.order = 'YXZ';
        vis.root.rotation.y = smp.yaw + progress * Math.PI * 2;
        vis.root.rotation.x = Math.sin(t * 8.2 + vis.bouncePhase) * 0.24 * arcEnv;
        vis.root.rotation.z = Math.cos(t * 6.8 + vis.bouncePhase) * 0.26 * arcEnv;
        vis.visualPitch = 0;

        // Position reusable Rainbow Cloud cleanly upright above the racer in world space
        const popIn = clamp(progress / 0.14, 0.12, 1);
        const popOut = clamp((1 - progress) / 0.14, 0.12, 1);
        const cloudScale = r.scale * Math.min(popIn, popOut);
        const bob = Math.sin(t * 7.5 + vis.bouncePhase) * 0.22;
        vis.rescueCloudGroup.visible = true;
        vis.rescueCloudGroup.position.set(pos.x, pos.y + 3.45 * r.scale + bob, pos.z);
        vis.rescueCloudGroup.rotation.order = 'YXZ';
        vis.rescueCloudGroup.rotation.y = smp.yaw;
        vis.rescueCloudGroup.rotation.x = 0;
        vis.rescueCloudGroup.rotation.z = Math.sin(t * 4.2 + vis.bouncePhase) * 0.08;
        vis.rescueCloudGroup.scale.setScalar(cloudScale);
      } else {
        vis.rescueCloudGroup.visible = false;

        // Compute target pitch: airborne uses clamp(-vy * 0.03, -0.35, 0.35), ramp climbs nose up!
        let targetPitch = -smp.pitch;
        if (r.airborne) {
          targetPitch = clamp(-r.vy * 0.03, -0.35, 0.35);
        } else if (r.onRampId !== null) {
          const ramp = state.ramps.find((rmp) => rmp.id === r.onRampId);
          if (ramp) {
            targetPitch = -(smp.pitch + Math.atan2(ramp.height, Math.max(0.5, ramp.length)));
          }
        }
        vis.visualPitch += (targetPitch - vis.visualPitch) * Math.min(1, dt > 0 ? dt * 14 : 1);

        // Verified exact YXZ rotation order!
        vis.root.rotation.order = 'YXZ';
        vis.root.rotation.y = smp.yaw + r.yawOffset + r.spin;
        vis.root.rotation.x = vis.visualPitch;
        vis.root.rotation.z = smp.bank + r.roll;
      }

      // Squash & stretch on landing/boings
      const sy = clamp(r.squash, 0.62, 1.28);
      const sxz = 1 / Math.sqrt(sy);
      vis.bodyGroup.scale.set(sxz, sy, sxz);

      // Invulnerability blink
      if (r.invulnTimer > 0) {
        vis.bodyGroup.visible = Math.floor(t * 18) % 2 === 0;
      } else {
        vis.bodyGroup.visible = true;
      }

      // Spin wheels forward around local +X (or playfully kick in mid-air during rescue) & steer front wheels
      const wheelDelta = isRescuing
        ? 11 * dt
        : (r.speed * dt) / Math.max(0.2, vis.wheelRadius);
      for (const w of vis.wheels) {
        w.rotation.x += wheelDelta;
      }
      const frontSteer = isRescuing
        ? Math.sin(t * 9 + vis.bouncePhase) * 0.25
        : clamp(-r.lateralVel * 0.032 - r.driftAmount * 0.14, -0.36, 0.36);
      for (const fp of vis.frontPivots) {
        fp.rotation.y = frontSteer;
      }

      // Cute driver head/ear bounce with speed, bumps, and landings!
      const speedNorm = clamp(r.speed / 42, 0, 1.4);
      vis.bouncePhase += dt * (4.5 + speedNorm * 8.5);
      const bobY = Math.sin(vis.bouncePhase) * (0.04 + speedNorm * 0.035) - (1 - sy) * 0.25;
      vis.driverGroup.position.y = vis.driverBaseY + bobY;
      vis.driverGroup.rotation.z = clamp(r.roll * 0.65, -0.22, 0.22);
      vis.driverGroup.rotation.x = clamp(-r.vy * 0.015, -0.18, 0.18);

      const flutter = calm ? 0 : 0.1 + speedNorm * 0.32;
      vis.scarfSegments.forEach((seg, i) => {
        const wave = Math.sin(t * (7 + speedNorm * 8) - i * 1.1 + r.s * 0.05) * flutter;
        seg.rotation.x = (i === 0 ? 0.08 + speedNorm * 0.3 : -0.06) + wave * 0.6;
        seg.rotation.y = (i === 0 ? -0.12 : 0) + wave;
      });

      // Police / Fire Truck flashing roof beacons
      if (vis.beaconMatA && vis.beaconMatB) {
        const alt = Math.floor(t * 9) % 2 === 0;
        vis.beaconMatA.emissiveIntensity = alt ? 1.5 : 0.15;
        vis.beaconMatB.emissiveIntensity = alt ? 0.15 : 1.5;
      } else if (vis.beaconMatA) {
        vis.beaconMatA.emissiveIntensity = 0.35 + 1.15 * (0.5 + 0.5 * Math.sin(t * 14));
      }
      if (vis.rocketCoreMat) {
        const boostActive = r.turboTimer > 0 || r.boostTimer > 0 || r.aiTurboTimer > 0;
        vis.rocketCoreMat.color.setHex(boostActive ? 0xffe14d : 0x5cf2ff);
      }

      // Turbo Rainbow / AI Mini-Turbo (Orange-Cyan) / Boost Pad Exhaust Flame
      if (!isRescuing && (r.turboTimer > 0 || r.boostTimer > 0 || r.aiTurboTimer > 0)) {
        vis.exhaustGroup.visible = true;
        const isTurbo = r.turboTimer > 0;
        const isAiTurbo = !isTurbo && r.aiTurboTimer > 0;
        const flicker = 0.85 + Math.sin(t * 48 + r.s) * 0.25;
        const fScale = (isTurbo ? 1.55 : isAiTurbo ? 1.38 : 1.0) * flicker;
        const xyScale = isTurbo ? 1.25 : isAiTurbo ? 1.16 : 0.95;
        vis.exhaustGroup.scale.set(xyScale, xyScale, fScale);
        if (isTurbo) {
          const hex = RAINBOW_HEX[Math.floor(t * 18) % RAINBOW_HEX.length];
          vis.exhaustOuterMat.color.setHex(hex);
          vis.exhaustInnerMat.color.setHex(0xffffff);
        } else if (isAiTurbo) {
          const flashCyan = Math.floor(t * 22) % 2 === 0;
          vis.exhaustOuterMat.color.setHex(flashCyan ? 0xff7b00 : 0x00e5ff);
          vis.exhaustInnerMat.color.setHex(flashCyan ? 0x5cf2ff : 0xfff59d);
        } else {
          vis.exhaustOuterMat.color.setHex(0xff7b00);
          vis.exhaustInnerMat.color.setHex(0xfff59d);
        }
      } else {
        vis.exhaustGroup.visible = false;
      }

      // Road contact blob shadow (hide cleanly when dangling past cliff edge!)
      const offRoadCliff = isRescuing && Math.abs(r.u) > smp.halfWidth + 0.2;
      vis.shadow.visible = !offRoadCliff;
      if (!offRoadCliff) {
        const shadowH = Math.max(0, r.h);
        const shPos = toWorld(this.track, r.s, r.u, 0.045);
        vis.shadow.position.set(shPos.x, shPos.y, shPos.z);
        orientToTrack(vis.shadow, smp);
        vis.shadow.rotation.y = vis.root.rotation.y;
        const shScale = r.scale * Math.max(0.35, 1 - shadowH * 0.1);
        vis.shadow.scale.set(shScale, 1, shScale);
        vis.shadowMat.opacity = Math.max(0.08, 0.42 - shadowH * 0.055);
      }

      // Tire trails!
      if (dt > 0 && state.phase !== 'countdown' && !r.airborne && !isRescuing && r.speed > 14) {
        const isBoost = r.turboTimer > 0 || r.boostTimer > 0 || r.aiTurboTimer > 0;
        const shouldEmit = r.isPlayer || isBoost;
        if (shouldEmit) {
          vis.trailTimer -= dt;
          const interval = r.isPlayer ? (isBoost ? 0.032 : 0.055) : 0.075;
          if (vis.trailTimer <= 0) {
            vis.trailTimer = interval;
            this.emitTireTrail(r, vis, smp, isBoost);
          }
        }
      }
    }
  }

  /* ---------------------------------- Particles & Tire Trails ---------------------------------- */

  private emitTireTrail(
    racer: TurboRacer,
    vis: RacerVisual,
    smp: TurboTrackSample,
    isBoost: boolean
  ): void {
    const trail = vis.trail;
    const colors = trail.colors;
    const sRear = racer.s - 1.35 * racer.scale;
    const uSpan = vis.trackHalfSpanX * 0.85 * racer.scale;

    for (const side of [-1, 1] as const) {
      if (this.particles.length >= this.maxParticles) break;
      const wp = toWorld(this.track, sRear, racer.u + side * uSpan, 0.14);
      const col = colors[(vis.trailColorIdx + (side > 0 ? 1 : 0)) % colors.length];
      const mat = this.getParticleMat(col);

      let geo: THREE.BufferGeometry = this.shared.boxGeo;
      let gravity = 0;
      let baseScale = isBoost ? 1.15 : 0.88;
      let maxLife = isBoost ? 0.42 : 0.32;
      let vy = 0.4;
      let vx = -smp.tx * 2.5;
      let vz = -smp.tz * 2.5;
      let grow = false;

      if (trail.kind === 'ribbon') {
        geo = this.shared.ribbonGeo;
        vy = 0.05;
        vx = 0;
        vz = 0;
        baseScale = isBoost ? 1.3 : 1.0;
        maxLife = isBoost ? 0.45 : 0.34;
      } else if (trail.kind === 'bubbles') {
        geo = this.shared.sphereGeo;
        vy = 1.8 + Math.random() * 1.4;
        vx = (Math.random() - 0.5) * 1.5;
        vz = (Math.random() - 0.5) * 1.5;
        gravity = -1.2; // float upward!
        baseScale = 0.8 + Math.random() * 0.6;
        maxLife = 0.55;
        grow = true;
      } else if (trail.kind === 'stars') {
        geo = this.shared.starGeo;
        vy = 1.2 + Math.random() * 1.2;
        gravity = 3.5;
        baseScale = isBoost ? 1.1 : 0.85;
        maxLife = 0.44;
      } else {
        // sparks
        geo = this.shared.boxGeo;
        vy = 1.6 + Math.random() * 2.2;
        vx = -smp.tx * 5 + (Math.random() - 0.5) * 3.5;
        vz = -smp.tz * 5 + (Math.random() - 0.5) * 3.5;
        gravity = 9.5;
        baseScale = isBoost ? 1.05 : 0.72;
        maxLife = 0.34;
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wp.x, wp.y, wp.z);
      if (trail.kind === 'ribbon') {
        orientToTrack(mesh, smp);
      }
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx,
        vy,
        vz,
        vrx: trail.kind === 'ribbon' ? 0 : (Math.random() - 0.5) * 9,
        vry: trail.kind === 'ribbon' ? 0 : (Math.random() - 0.5) * 9,
        vrz: 0,
        life: 0,
        maxLife,
        gravity,
        baseScale,
        grow,
      });
    }
    vis.trailColorIdx = (vis.trailColorIdx + 1) % colors.length;
  }

  private handleEvents(state: TurboRaceState, events: readonly TurboRaceEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'coin': {
          const p = toWorld(this.track, ev.s, ev.u, ev.h);
          this.spawnBurst(p.x, p.y, p.z, 9, ['#FFE14D', '#FFF7B8', '#FFA53D'], 6.2, 'star');
          break;
        }
        case 'drift_spark': {
          const smp = sampleTrackAt(this.track, ev.s);
          const p = toWorld(this.track, ev.s - 1.1, ev.u - ev.side * 0.9, 0.25);
          this.spawnBurst(
            p.x - smp.tx * 0.4,
            p.y,
            p.z - smp.tz * 0.4,
            5,
            ['#FFE14D', '#FF8A3D', '#FFFFFF'],
            6.5,
            'star'
          );
          break;
        }
        case 'boost': {
          const p = toWorld(this.track, ev.s, ev.u, 0.5);
          this.spawnBurst(
            p.x,
            p.y,
            p.z,
            14,
            [this.theme.boostPadColor, '#FFE14D', '#FFFFFF', '#5CF2FF'],
            7.8,
            'star'
          );
          break;
        }
        case 'ramp': {
          const p = toWorld(this.track, ev.s, ev.u, 1.5);
          this.spawnBurst(p.x, p.y, p.z, 12, ['#FFD23F', '#FFFFFF', '#FF7EB6'], 6.8, 'star');
          break;
        }
        case 'land': {
          const p = toWorld(this.track, ev.s, ev.u, 0.25);
          const count = ev.impact > 7 ? 10 : 5;
          this.spawnBurst(p.x, p.y, p.z, count, ['#FFFFFF', '#FFE8A3'], 4.8, 'sphere');
          break;
        }
        case 'goo': {
          const p = toWorld(this.track, ev.s, ev.u, 0.35);
          const cols =
            ev.variant === 'water'
              ? ['#22D3EE', '#A5F3FC', '#FFFFFF']
              : ev.variant === 'strawberry'
                ? ['#FF5CA8', '#FFB3D8', '#FFFFFF']
                : ['#FF2EE6', '#5CF2FF', '#FFFFFF'];
          this.spawnBurst(p.x, p.y, p.z, 12, cols, 6.2, 'sphere');
          break;
        }
        case 'wall_bounce': {
          const smp = sampleTrackAt(this.track, ev.s);
          const contactPos = toWorld(this.track, ev.s, ev.u + ev.side * 1.05, 0.65);
          this.spawnWallScrapeSparks(contactPos.x, contactPos.y, contactPos.z, smp, ev.side);
          break;
        }
        case 'bump':
        case 'prop_hit': {
          const p = toWorld(this.track, ev.s, ev.u, 0.9);
          this.spawnBurst(p.x, p.y, p.z, 10, ['#FFE14D', '#FF7EB6', '#5CF2FF', '#FFFFFF'], 6.8, 'star');
          break;
        }
        case 'hazard_hit': {
          const p = toWorld(this.track, ev.s, ev.u, 1.1);
          this.spawnBurst(p.x, p.y, p.z, 16, ['#FFE14D', '#FF4D6D', '#5CF2FF', '#FFFFFF'], 8.5, 'star');
          break;
        }
        case 'ai_turbo': {
          const p = toWorld(this.track, ev.s - 1.35, ev.u, 0.72);
          this.spawnBurst(
            p.x,
            p.y,
            p.z,
            14,
            ['#FF7B00', '#00E5FF', '#FFE14D', '#FFFFFF'],
            8.2,
            'star'
          );
          break;
        }
        case 'coin_drop': {
          const p = toWorld(this.track, ev.s, ev.u, 1.25);
          const coinCount = clamp(ev.lost + 2, 4, 5);
          this.spawnCoinDropBurst(p.x, p.y, p.z, coinCount);
          break;
        }
        case 'shield_break': {
          const p = toWorld(this.track, ev.s, ev.u, 1.15);
          this.spawnShieldBreakBurst(p.x, p.y, p.z);
          break;
        }
        case 'cloud_rescue': {
          const hSpot = ev.reason === 'fall' ? 0.35 : 1.15;
          const p = toWorld(this.track, ev.fromS, ev.u, hSpot);
          this.spawnCloudRescuePuff(p.x, p.y, p.z);
          break;
        }
        case 'turbo_start': {
          const p = toWorld(this.track, state.player.s, state.player.u, state.player.h + 0.8);
          this.spawnBurst(
            p.x,
            p.y,
            p.z,
            22,
            ['#FF5A5A', '#FFA53D', '#FFE14D', '#4DDB7A', '#4DB8FF', '#9B6BFF'],
            9.5,
            'star'
          );
          break;
        }
        case 'boss_drop': {
          const p = toWorld(this.track, ev.s, ev.u, 1.0);
          this.spawnBurst(p.x, p.y, p.z, 10, ['#FFE14D', '#B388FF', '#FF5AA5'], 5.8, 'sphere');
          break;
        }
        case 'finish': {
          const finPos = toWorld(this.track, state.finishS, 0, 5.2);
          this.spawnConfetti(finPos.x, finPos.y, finPos.z, 64);
          break;
        }
        default:
          break;
      }
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colors: readonly string[],
    speed: number,
    shape: 'box' | 'sphere' | 'star'
  ): void {
    const geo =
      shape === 'star'
        ? this.shared.starGeo
        : shape === 'sphere'
          ? this.shared.sphereGeo
          : this.shared.boxGeo;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mat = this.getParticleMat(colors[i % colors.length]);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const baseScale = 0.8 + Math.random() * 0.55;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const ang = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.9;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd * 0.72,
        vy: up * spd,
        vz: Math.sin(ang) * spd * 0.72,
        vrx: (Math.random() - 0.5) * 12,
        vry: (Math.random() - 0.5) * 12,
        vrz: (Math.random() - 0.5) * 8,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.38,
        gravity: 14,
        baseScale,
        grow: false,
      });
    }
  }

  private spawnWallScrapeSparks(
    x: number,
    y: number,
    z: number,
    smp: TurboTrackSample,
    side: -1 | 1
  ): void {
    const colors = ['#FF7B00', '#FFE14D', '#FF4D00', '#FFFFFF'];
    for (let i = 0; i < 11; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mat = this.getParticleMat(colors[i % colors.length]);
      const mesh = new THREE.Mesh(i % 2 === 0 ? this.shared.starGeo : this.shared.boxGeo, mat);
      mesh.position.set(x, y, z);
      const baseScale = 0.65 + Math.random() * 0.5;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      // Spray backward along the guardrail and inward away from the contact side
      const backSpd = 5 + Math.random() * 6.5;
      const inwardSpd = 2.5 + Math.random() * 4.5;
      this.particles.push({
        mesh,
        vx: -smp.tx * backSpd - smp.rx * side * inwardSpd + (Math.random() - 0.5) * 2.2,
        vy: 2.2 + Math.random() * 4.5,
        vz: -smp.tz * backSpd - smp.rz * side * inwardSpd + (Math.random() - 0.5) * 2.2,
        vrx: (Math.random() - 0.5) * 16,
        vry: (Math.random() - 0.5) * 16,
        vrz: (Math.random() - 0.5) * 16,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.22,
        gravity: 16,
        baseScale,
        grow: false,
      });
    }
  }

  private spawnCoinDropBurst(x: number, y: number, z: number, count: number): void {
    if (this.coinMats.length === 0) return;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mesh = new THREE.Mesh(this.shared.coinParticleGeo, this.coinMats);
      mesh.position.set(x, y, z);
      const baseScale = 1.05 + Math.random() * 0.25;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const ang = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const outSpd = 4.2 + Math.random() * 3.0;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * outSpd,
        vy: 7.2 + Math.random() * 3.6,
        vz: Math.sin(ang) * outSpd,
        vrx: (Math.random() - 0.5) * 10,
        vry: 14 + Math.random() * 8,
        vrz: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.24,
        gravity: 17.5,
        baseScale,
        grow: false,
      });
    }
  }

  private spawnShieldBreakBurst(x: number, y: number, z: number): void {
    const ringColors = ['#5CF2FF', '#FFFFFF', '#FFE14D', '#38BDF8'];
    const ringCount = 18;
    for (let i = 0; i < ringCount; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mat = this.getParticleMat(ringColors[i % ringColors.length]);
      const mesh = new THREE.Mesh(i % 2 === 0 ? this.shared.starGeo : this.shared.boxGeo, mat);
      const ang = (i / ringCount) * Math.PI * 2;
      mesh.position.set(x + Math.cos(ang) * 0.65, y, z + Math.sin(ang) * 0.65);
      const baseScale = 1.15 + Math.random() * 0.45;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const radialSpd = 10.5 + Math.random() * 2.8;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * radialSpd,
        vy: 1.8 + (i % 3) * 1.15,
        vz: Math.sin(ang) * radialSpd,
        vrx: (Math.random() - 0.5) * 16,
        vry: (Math.random() - 0.5) * 16,
        vrz: (Math.random() - 0.5) * 16,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.2,
        gravity: 7.5,
        baseScale,
        grow: false,
      });
    }
    // Bright upward cyan/gold crown sparks at the shatter core
    this.spawnBurst(x, y + 0.25, z, 8, ['#FFFFFF', '#5CF2FF', '#FFE14D'], 8.5, 'star');
  }

  private spawnCloudRescuePuff(x: number, y: number, z: number): void {
    const cloudColors = ['#FFFFFF', '#F0F9FF', '#E0F2FE'];
    for (let i = 0; i < 12; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mat = this.getParticleMat(cloudColors[i % cloudColors.length]);
      const mesh = new THREE.Mesh(this.shared.sphereGeo, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 1.4,
        y + (Math.random() - 0.5) * 0.7,
        z + (Math.random() - 0.5) * 1.4
      );
      const baseScale = 1.55 + Math.random() * 0.9;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.4 + Math.random() * 3.0;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 2.8,
        vz: Math.sin(ang) * spd,
        vrx: 0,
        vry: 0,
        vrz: 0,
        life: 0,
        maxLife: 0.62 + Math.random() * 0.3,
        gravity: -1.6,
        baseScale,
        grow: true,
      });
    }
    this.spawnBurst(
      x,
      y + 0.4,
      z,
      12,
      ['#FF5A5A', '#FFA53D', '#FFE14D', '#4DDB7A', '#4DB8FF', '#9B6BFF'],
      7.4,
      'star'
    );
  }

  private spawnConfetti(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const mat = this.getParticleMat(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      const mesh = new THREE.Mesh(this.shared.confettiGeo, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 8.5,
        y + (Math.random() - 0.5) * 3.0,
        z + (Math.random() - 0.5) * 5.0
      );
      const baseScale = 1.1 + Math.random() * 0.85;
      mesh.scale.setScalar(baseScale);
      this.scene.add(mesh);

      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 8.5;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 7.5,
        vz: Math.sin(ang) * spd,
        vrx: (Math.random() - 0.5) * 14,
        vry: (Math.random() - 0.5) * 14,
        vrz: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 1.4 + Math.random() * 1.1,
        gravity: 5.5,
        baseScale,
        grow: false,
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
      p.mesh.rotation.z += p.vrz * dt;
      const norm = p.life / p.maxLife;
      const sc = p.grow
        ? p.baseScale * (0.7 + norm * 0.7) * Math.max(0.05, 1 - Math.max(0, norm - 0.65) / 0.35)
        : p.baseScale * Math.max(0.05, 1 - norm);
      p.mesh.scale.setScalar(sc);
    }
  }

  /* ---------------------------------- Responsive Camera & Sun Shadow ---------------------------------- */

  private updateCamera(state: TurboRaceState, dt: number, snap: boolean): void {
    const p = state.player;
    const isPortrait = this.aspect < 0.95;

    // Smoothly blend rescue zoom-out so backward cloud lift never snaps abruptly
    const targetRescueBlend = p.rescueTimer > 0 ? 1 : 0;
    this.rescueCamBlend = snap
      ? targetRescueBlend
      : this.rescueCamBlend + (targetRescueBlend - this.rescueCamBlend) * Math.min(1, dt * 4.8);
    const rescueZoom = this.rescueCamBlend;

    // Dynamic FOV surge on Boost Pad (+8 deg), Turbo (+12 deg), and slight widen during rescue (+5 deg)
    const fovBoost = p.turboTimer > 0 ? 12 : p.boostTimer > 0 ? 8 : 0;
    const speedExtra = clamp((p.speed - 42) * 0.1, 0, 3.5);
    const targetFov = this.baseFov + fovBoost + speedExtra + rescueZoom * 5.0;
    const nextFov = snap
      ? targetFov
      : this.currentFov + (targetFov - this.currentFov) * Math.min(1, dt * 6.5);
    if (Math.abs(nextFov - this.currentFov) > 0.01 || snap) {
      this.currentFov = nextFov;
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    const smp = sampleTrackAt(this.track, p.s);
    const lookSmp = sampleTrackAt(this.track, p.s + 16 + rescueZoom * 6);

    const fwdX = Math.sin(smp.yaw);
    const fwdZ = Math.cos(smp.yaw);

    // Portrait (iPhone): elevated Race Master 3D view; Landscape (iPad): closer arcade kart view
    let followDist = (isPortrait ? 11.4 : 9.2) + rescueZoom * (isPortrait ? 4.8 : 4.2);
    let followHeight = (isPortrait ? 6.3 : 4.65) + rescueZoom * (isPortrait ? 2.6 : 2.2);
    const lateralFollow = isPortrait ? 0.62 : 0.68;

    let orbitAngle = 0;
    if (state.phase === 'countdown') {
      // Gentle dramatic swoop down into race start position during 3..2..1
      const cdNorm = clamp(state.countdownTimer / 3.0, 0, 1);
      followDist += cdNorm * 2.8;
      followHeight += cdNorm * 1.6;
      orbitAngle = cdNorm * 0.24;
    } else if (state.phase === 'finished') {
      // Celebratory sweeping arc around the car after crossing the finish line!
      const sweep = Math.min(1, this.finishTimer * 0.55);
      orbitAngle = Math.sin(this.finishTimer * 0.95) * 0.58 * sweep;
      followDist += 1.4 * sweep;
      followHeight += 0.7 * sweep;
    }

    // Rotate camera back-offset slightly when orbiting (countdown / finish)
    const cosO = Math.cos(orbitAngle);
    const sinO = Math.sin(orbitAngle);
    const backX = -fwdX * cosO + smp.rx * sinO;
    const backZ = -fwdZ * cosO + smp.rz * sinO;

    const camU = p.u * lateralFollow * (1 - rescueZoom * 0.35);
    const safeH = Math.max(-0.4, p.h);
    const baseCarPos = toWorld(this.track, p.s, camU, safeH * (0.45 + rescueZoom * 0.1));
    const targetCamX = baseCarPos.x + backX * followDist;
    const targetCamY = baseCarPos.y + followHeight;
    const targetCamZ = baseCarPos.z + backZ * followDist;

    const lookU = p.u * 0.5 * (1 - rescueZoom * 0.45);
    const lookPos = toWorld(
      this.track,
      lookSmp.s,
      lookU,
      1.35 + Math.max(0, p.h) * (0.25 + rescueZoom * 0.15)
    );

    // Gentle camera roll into banked curves (eased smoothly flat during rescue & finish)
    const targetRoll =
      state.phase === 'finished'
        ? 0
        : clamp(smp.bank * 0.42 + p.driftAmount * 0.035, -0.075, 0.075) * (1 - rescueZoom);

    if (snap || !this.cameraInitialized) {
      this.camPos.set(targetCamX, targetCamY, targetCamZ);
      this.camLook.set(lookPos.x, lookPos.y, lookPos.z);
      this.camRoll = targetRoll;
      this.cameraInitialized = true;
    } else {
      const posRate = 8.5 - rescueZoom * 3.3;
      const yRate = 6.0 - rescueZoom * 1.5;
      const lookRate = 10.5 - rescueZoom * 4.0;
      const posBlend = Math.min(1, dt * posRate);
      const yBlend = Math.min(1, dt * yRate);
      const lookBlend = Math.min(1, dt * lookRate);
      this.camPos.x += (targetCamX - this.camPos.x) * posBlend;
      this.camPos.y += (targetCamY - this.camPos.y) * yBlend;
      this.camPos.z += (targetCamZ - this.camPos.z) * posBlend;

      this.camLook.x += (lookPos.x - this.camLook.x) * lookBlend;
      this.camLook.y += (lookPos.y - this.camLook.y) * yBlend;
      this.camLook.z += (lookPos.z - this.camLook.z) * lookBlend;

      this.camRoll += (targetRoll - this.camRoll) * Math.min(1, dt * 5.0);
    }

    // Apply gentle roll along track right vector
    const sinR = Math.sin(this.camRoll);
    const cosR = Math.cos(this.camRoll);
    this.camUp.set(smp.rx * sinR, cosR, smp.rz * sinR).normalize();

    this.camera.up.copy(this.camUp);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateSun(player: TurboRacer): void {
    const p = toWorld(this.track, player.s + 10, 0, 0);
    this.sunLight.position.set(p.x + 18, p.y + 34, p.z + 14);
    this.sunLight.target.position.set(p.x, p.y, p.z);
    this.sunLight.target.updateMatrixWorld();

    const { yaw } = sampleTrackAt(this.track, player.s);
    this.fillLight.target.position.set(p.x, p.y, p.z);
    this.fillLight.position.set(p.x - Math.sin(yaw) * 20, p.y + 11, p.z - Math.cos(yaw) * 20);
    this.fillLight.target.updateMatrixWorld();
  }
}
