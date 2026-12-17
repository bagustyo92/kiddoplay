import * as THREE from 'three';
import {
  BurstParticleSystem,
  createEarthSurfaceTextures,
  createMiniBotHelperMesh,
  createSkyDomeTexture,
  createStandardStudioLights,
  DisposalRegistry,
  setRaycasterFromEvent,
  SmartCameraRig,
  type EarthSurfaceTextures,
  type MiniBotRig,
  type StudioLightsRig,
} from '../three/shared';
import type {
  DiscoveryHudButton,
  DiscoveryHudState,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
} from '../types';
import {
  createSolarSystemLogic,
  getMoonPhaseInfo,
  getOrbitAngleForSeason,
  getPlanetById,
  getSeasonProgressFromOrbitAngle,
  normalizeAngle,
  SEASON_INFO,
  SOLAR_PLANETS,
  SOLAR_STAR_IDS,
  type EarthSeason,
  type PlanetDef,
  type PlanetId,
  type SolarSystemLogic,
  type SolarSystemMode,
} from './solarSystemLogic';

const TAU = Math.PI * 2;
const LAB_ORIGIN = new THREE.Vector3(44, 0, 0);
const EARTH_LAB_RADIUS = 1.65;
const MOON_ORBIT_RADIUS = 3.45;
const MOON_RADIUS = 0.46;
const LAB_SUN_LOCAL_X = -5.45;
const SUN_DIR_WORLD = new THREE.Vector3(-1, 0.12, 0.2).normalize();

interface PlanetVisualNode {
  def: PlanetDef;
  orbitRing: THREE.Mesh;
  orbitRingMat: THREE.MeshStandardMaterial;
  hitRing: THREE.Mesh;
  ghostGroup: THREE.Group;
  ghostMats: THREE.MeshBasicMaterial[];
  planetPivot: THREE.Group;
  planetSpinMesh: THREE.Mesh;
  ringMesh?: THREE.Mesh;
  ringMat?: THREE.MeshStandardMaterial;
  auraMesh: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  orbitAngle: number;
  spawnBounceTimer: number;
  inspectPulseTimer: number;
}

/* -------------------------------------------------------------------------
 * Procedural CanvasTextures (Planets, Sun, Moon, Rings, Star Glow, Corona)
 * ---------------------------------------------------------------------- */

function createSunPlasmaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.5, '#FACC15');
    grad.addColorStop(1, '#F97316');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    for (let i = 0; i < 42; i++) {
      const s1 = Math.sin(i * 19.3 + 0.5) * 43758.5;
      const s2 = Math.sin(i * 53.7 + 1.9) * 29183.1;
      const x = (s1 - Math.floor(s1)) * 256;
      const y = (s2 - Math.floor(s2)) * 128;
      const r = 6 + (i % 5) * 4;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 251, 235, 0.38)' : 'rgba(234, 88, 12, 0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createPlanetSurfaceTexture(planetId: PlanetId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (planetId === 'mercury') {
      ctx.fillStyle = '#A8A29E';
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 28; i++) {
        const s1 = Math.sin(i * 23.1 + 1.1) * 43758.5;
        const s2 = Math.sin(i * 61.7 + 2.3) * 19283.7;
        const x = (s1 - Math.floor(s1)) * 256;
        const y = 12 + (s2 - Math.floor(s2)) * 104;
        const r = 4 + (i % 4) * 3.5;
        ctx.fillStyle = i % 2 === 0 ? '#78716C' : '#D6D3D1';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#E7E5E4';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else if (planetId === 'venus') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#FEF08A');
      g.addColorStop(0.35, '#FCD34D');
      g.addColorStop(0.7, '#F59E0B');
      g.addColorStop(1, '#FDE68A');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.35)';
      for (let y = 14; y < 120; y += 18) {
        ctx.beginPath();
        ctx.ellipse(128, y, 140, 6, 0.06, 0, TAU);
        ctx.fill();
      }
    } else if (planetId === 'mars') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#F87171');
      g.addColorStop(0.5, '#DC2626');
      g.addColorStop(1, '#B91C1C');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      // Dusty patches + canyon band
      ctx.fillStyle = 'rgba(124, 45, 18, 0.42)';
      for (let i = 0; i < 14; i++) {
        const x = (i * 41) % 256;
        const y = 26 + ((i * 29) % 74);
        ctx.beginPath();
        ctx.ellipse(x, y, 18, 8, 0.2, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(254, 215, 170, 0.35)';
      ctx.fillRect(42, 58, 110, 6);
      // Polar ice caps
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 118, 256, 10);
    } else if (planetId === 'jupiter') {
      const bands = ['#FDE68A', '#EA580C', '#FED7AA', '#C2410C', '#FEF3C7', '#D97706', '#FDE68A'];
      const bandH = 128 / bands.length;
      bands.forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, idx * bandH, 256, bandH + 1);
      });
      // Great Red Spot
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(156, 78, 22, 13, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#FED7AA';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (planetId === 'saturn') {
      const bands = ['#FEF9C3', '#FDE047', '#FACC15', '#EAB308', '#FEF08A', '#FDE047'];
      const bandH = 128 / bands.length;
      bands.forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, idx * bandH, 256, bandH + 1);
      });
    } else if (planetId === 'uranus') {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#A5F3FC');
      g.addColorStop(0.5, '#22D3EE');
      g.addColorStop(1, '#67E8F9');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 46, 256, 8);
      ctx.fillRect(0, 80, 256, 5);
    } else {
      // Neptune
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#60A5FA');
      g.addColorStop(0.5, '#2563EB');
      g.addColorStop(1, '#1D4ED8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(191, 219, 254, 0.45)';
      ctx.beginPath();
      ctx.ellipse(98, 52, 34, 7, -0.08, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(30, 58, 138, 0.5)';
      ctx.beginPath();
      ctx.ellipse(172, 74, 24, 10, 0, 0, TAU);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createPlanetRingTexture(planetId: 'saturn' | 'uranus'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 32);
    if (planetId === 'saturn') {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0.0, 'rgba(254, 240, 138, 0.0)');
      grad.addColorStop(0.15, 'rgba(253, 224, 71, 0.72)');
      grad.addColorStop(0.42, 'rgba(254, 249, 195, 0.92)');
      grad.addColorStop(0.52, 'rgba(161, 98, 7, 0.16)'); // Cassini division gap
      grad.addColorStop(0.62, 'rgba(250, 204, 21, 0.85)');
      grad.addColorStop(0.88, 'rgba(254, 240, 138, 0.55)');
      grad.addColorStop(1.0, 'rgba(254, 240, 138, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 32);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0.0, 'rgba(165, 243, 252, 0.0)');
      grad.addColorStop(0.35, 'rgba(103, 232, 249, 0.55)');
      grad.addColorStop(0.65, 'rgba(207, 250, 254, 0.65)');
      grad.addColorStop(1.0, 'rgba(165, 243, 252, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMoonSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 0, 256, 128);
    // Maria patches
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    for (let i = 0; i < 10; i++) {
      const x = (i * 53 + 22) % 256;
      const y = 24 + ((i * 31) % 78);
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 14, i * 0.4, 0, TAU);
      ctx.fill();
    }
    // Craters
    for (let i = 0; i < 24; i++) {
      const s1 = Math.sin(i * 29.1 + 0.4) * 43758.5;
      const s2 = Math.sin(i * 47.9 + 1.8) * 19283.7;
      const x = (s1 - Math.floor(s1)) * 256;
      const y = 12 + (s2 - Math.floor(s2)) * 104;
      const r = 3 + (i % 4) * 2.5;
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createRadialGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEclipseShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(10, 14, 42, 0.92)');
    grad.addColorStop(0.42, 'rgba(15, 23, 62, 0.72)');
    grad.addColorStop(0.75, 'rgba(30, 41, 88, 0.25)');
    grad.addColorStop(1, 'rgba(30, 41, 88, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRingUVGeometry(innerRadius: number, outerRadius: number, segments = 48): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  const span = Math.max(0.001, outerRadius - innerRadius);
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = Math.hypot(v3.x, v3.y);
    const t = (r - innerRadius) / span;
    uv.setXY(i, t, 0.5);
  }
  return geo;
}

function createNightCityLightsMaterial(nightMap: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uNightMap: { value: nightMap },
      uSunDir: { value: SUN_DIR_WORLD.clone() },
      uNightBoost: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uNightMap;
      uniform vec3 uSunDir;
      uniform float uNightBoost;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vec3 tex = texture2D(uNightMap, vUv).rgb;
        float ndl = dot(normalize(vWorldNormal), normalize(uSunDir));
        float nightMask = smoothstep(0.14, -0.22, ndl);
        float alpha = max(tex.r, max(tex.g, tex.b)) * nightMask * uNightBoost;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(tex * 1.5, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/* -------------------------------------------------------------------------
 * Solar System 3D Scene Controller
 * ---------------------------------------------------------------------- */

export function createSolarSystemScene(): DiscoverySceneController {
  const disposal = new DisposalRegistry();
  const cameraRig = new SmartCameraRig();
  const raycaster = new THREE.Raycaster();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitVec = new THREE.Vector3();

  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;
  let logic: SolarSystemLogic | null = null;
  let particles: BurstParticleSystem | null = null;
  let studioLights: StudioLightsRig | null = null;
  let earthTextures: EarthSurfaceTextures | null = null;
  let miniBot: MiniBotRig | null = null;
  let miniBotBubble: THREE.Group | null = null;

  // Environment
  let skyDome: THREE.Mesh | null = null;
  let starPoints: THREE.Points | null = null;
  let starPointsMat: THREE.PointsMaterial | null = null;

  // Mode 1: Planets
  const planetsGroup = new THREE.Group();
  let sunCoreMesh: THREE.Mesh | null = null;
  let sunCoronaInner: THREE.Mesh | null = null;
  let sunCoronaOuter: THREE.Mesh | null = null;
  let sunPointLight: THREE.PointLight | null = null;
  const planetNodes = new Map<PlanetId, PlanetVisualNode>();

  // Mode 2: Earth-Sun-Moon Zoom Lab
  const earthLabGroup = new THREE.Group();
  let labSunMesh: THREE.Mesh | null = null;
  let labSunCorona: THREE.Mesh | null = null;
  let labSunRayGroup: THREE.Group | null = null;
  let earthTiltGroup: THREE.Group | null = null;
  let earthSpinGroup: THREE.Group | null = null;
  let earthGlobeMat: THREE.MeshStandardMaterial | null = null;
  let earthNightMat: THREE.ShaderMaterial | null = null;
  let earthCloudsMesh: THREE.Mesh | null = null;
  let earthAtmosphereMat: THREE.MeshBasicMaterial | null = null;
  let earthHitMesh: THREE.Mesh | null = null;
  let seasonRingMat: THREE.MeshBasicMaterial | null = null;
  let eclipseShadowMesh: THREE.Mesh | null = null;
  let eclipseShadowMat: THREE.MeshBasicMaterial | null = null;

  let moonPivotGroup: THREE.Group | null = null;
  let moonMesh: THREE.Mesh | null = null;
  let moonHitMesh: THREE.Mesh | null = null;
  let moonOrbitRingMesh: THREE.Mesh | null = null;
  let moonOrbitHitMesh: THREE.Mesh | null = null;
  let eclipseCoronaMesh: THREE.Mesh | null = null;
  let eclipseCoronaMat: THREE.MeshBasicMaterial | null = null;

  // Smooth animation state & interaction state
  let viewportWidth = 1024;
  let viewportHeight = 768;
  let viewportPortrait = false;
  let idleHintSeconds = 0;

  let currentBuddyId = 'default-buddy';
  let pendingEarthSpinRad = 0;
  let targetEarthOrbitAngle: number | null = null;
  let visualEarthOrbitAngle = Math.PI * 0.25;
  let targetMoonOrbitAngle: number | null = null;
  let visualMoonOrbitAngle = Math.PI * 0.25;

  let dragMode: 'none' | 'earth' | 'moon' | 'peek' = 'none';
  let prevNdcX = 0;
  let prevNdcY = 0;
  let totalDragDistNdc = 0;

  const isToddlerAssist = (): boolean => ctxRef?.getSettings().toddlerAssist ?? true;

  const awardNewlyEarnedStars = (starIds: readonly string[], burstPos?: THREE.Vector3): void => {
    if (!ctxRef || starIds.length === 0) return;
    let anyNew = false;
    for (const starId of starIds) {
      if (ctxRef.awardStar(starId)) {
        anyNew = true;
      }
    }
    miniBot?.celebrate();
    if (particles && burstPos) {
      particles.spawnBurst(
        burstPos,
        anyNew ? 22 : 12,
        [0xfde047, 0x38bdf8, 0xf472b6, 0x34d399],
        anyNew ? 'confetti' : 'sparkle'
      );
    }
  };

  const updateCameraTarget = (immediate = false): void => {
    if (!logic) return;
    const mode = logic.getSnapshot().mode;
    const aspect = Math.max(0.4, viewportWidth / Math.max(1, viewportHeight));

    if (mode === 'planets') {
      const fovDeg = viewportPortrait ? 56 : 48;
      const halfTanV = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      const halfTanH = halfTanV * aspect;
      const needRadius = 12.6;
      const distH = needRadius / halfTanH;
      const distV = (needRadius * 0.78) / halfTanV;
      const dist = Math.max(22, distH, distV);

      const camPos = new THREE.Vector3(0, dist * 0.74, dist * 0.67);
      const lookAt = viewportPortrait ? new THREE.Vector3(0, -1.1, 0.5) : new THREE.Vector3(0, -0.5, 0.7);
      cameraRig.setTarget(camPos, lookAt, fovDeg, immediate);
    } else {
      const fovDeg = viewportPortrait ? 52 : 44;
      const halfTanV = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      const halfTanH = halfTanV * aspect;
      const needHalfW = 5.45;
      const distH = needHalfW / halfTanH;
      const distV = 4.1 / halfTanV;
      const dist = Math.max(10.6, distH, distV);

      const centerOffsetX = -1.1;
      const camPos = new THREE.Vector3(
        LAB_ORIGIN.x + centerOffsetX,
        LAB_ORIGIN.y + dist * 0.24,
        LAB_ORIGIN.z + dist * 0.96
      );
      const lookAt = new THREE.Vector3(
        LAB_ORIGIN.x + centerOffsetX,
        LAB_ORIGIN.y + (viewportPortrait ? -0.9 : -0.35),
        LAB_ORIGIN.z
      );
      cameraRig.setTarget(camPos, lookAt, fovDeg, immediate);
    }
  };

  const pushHud = (): void => {
    if (!ctxRef || !logic) return;
    const snap = logic.getSnapshot();
    const toddler = isToddlerAssist();

    const modeTabs: DiscoveryHudButton[] = [
      {
        id: 'mode-planets',
        icon: '🪐',
        labelId: 'Tata Surya',
        labelEn: 'Solar System',
        active: snap.mode === 'planets',
        accent: '#6366F1',
      },
      {
        id: 'mode-earth-lab',
        icon: '🌍',
        labelId: 'Lab Bumi',
        labelEn: 'Earth Lab',
        active: snap.mode === 'earth-lab',
        accent: '#0EA5E9',
      },
    ];

    if (snap.mode === 'planets') {
      const placedSet = new Set(snap.placedPlanets);
      const inspectedSet = new Set(snap.inspectedPlanets);
      const allPlaced = snap.placedPlanets.length >= SOLAR_PLANETS.length;
      const allInspected = snap.inspectedPlanets.length >= SOLAR_PLANETS.length;
      const nextUnplaced = SOLAR_PLANETS.find((p) => !placedSet.has(p.id));

      const trayItems: DiscoveryHudButton[] = allPlaced
        ? SOLAR_PLANETS.map((p) => {
            const inspected = inspectedSet.has(p.id);
            return {
              id: `planet-${p.id}`,
              icon: p.icon,
              labelId: p.labelId,
              labelEn: p.labelEn,
              accent: p.accentCss,
              active: inspected,
              badge: inspected ? '✓' : '🔍',
              pulse: !inspected && idleHintSeconds > 3.5,
            };
          })
        : SOLAR_PLANETS.filter((p) => !placedSet.has(p.id)).map((p) => ({
            id: `planet-${p.id}`,
            icon: p.icon,
            labelId: p.labelId,
            labelEn: p.labelEn,
            accent: p.accentCss,
            active: snap.selectedPlanetId === p.id,
            pulse:
              snap.selectedPlanetId === p.id ||
              (!snap.selectedPlanetId && p.id === nextUnplaced?.id && idleHintSeconds > 4),
          }));

      const toggleButtons: DiscoveryHudButton[] =
        snap.placedPlanets.length > 0
          ? [
              {
                id: 'reset-planets',
                icon: '🔄',
                labelId: 'Susun Ulang',
                labelEn: 'Replay',
                accent: '#F59E0B',
              },
            ]
          : [];

      const hud: DiscoveryHudState = {
        zoneId: 'solar-system',
        modeTabs,
        trayItems,
        toggleButtons,
        primaryAction: null,
        showJoystick: false,
        moonPhase: null,
        statusPill: allPlaced
          ? {
              icon: '🔭',
              labelId: 'Rahasia Planet',
              labelEn: 'Planet Secrets',
              progress: snap.inspectedPlanets.length,
              max: SOLAR_PLANETS.length,
              accent: '#3B82F6',
            }
          : {
              icon: '🪐',
              labelId: 'Susun Planet',
              labelEn: 'Arrange Planets',
              progress: snap.placedPlanets.length,
              max: SOLAR_PLANETS.length,
              accent: '#6366F1',
            },
        hintText: allInspected
          ? {
              id: 'Hebat! Semua 8 planet & rahasianya sudah dijelajahi!',
              en: 'Awesome! All 8 planets & their secrets explored!',
            }
          : allPlaced
            ? {
                id: 'Ketuk tiap planet untuk melihat keunikannya!',
                en: 'Tap each planet to discover its cool secret!',
              }
            : toddler
              ? {
                  id: 'Ketuk planet untuk menerbangkannya ke orbit!',
                  en: 'Tap a planet to snap it right into its orbit!',
                }
              : {
                  id: 'Pilih planet di bawah, lalu ketuk cincin orbitnya!',
                  en: 'Pick a planet below, then tap its matching orbit ring!',
                },
      };
      ctxRef.updateHud(hud);
      return;
    }

    // Mode 2: Earth-Sun-Moon Lab
    const seasonMeta = SEASON_INFO[snap.currentSeason];
    const hasEclipseStar = snap.earnedStars.includes(SOLAR_STAR_IDS.solarEclipse);

    const trayItems: DiscoveryHudButton[] = [
      {
        id: 'lab-spin-earth',
        icon: '🔄',
        labelId: 'Putar Bumi',
        labelEn: 'Spin Earth',
        accent: '#38BDF8',
      },
      {
        id: 'lab-season-next',
        icon: seasonMeta.icon,
        labelId: 'Ganti Musim',
        labelEn: 'Next Season',
        accent: seasonMeta.accent,
        badge: `${snap.visitedSeasons.length}/4`,
      },
      {
        id: 'lab-moon-step',
        icon: '🌙',
        labelId: 'Geser Bulan',
        labelEn: 'Orbit Moon',
        accent: '#8B5CF6',
        badge: `${snap.visitedMoonPhases.length}/4`,
      },
      {
        id: 'lab-eclipse',
        icon: '🌑',
        labelId: 'Coba Gerhana',
        labelEn: 'Try Eclipse',
        accent: '#F43F5E',
        active: snap.isSolarEclipse,
        pulse: !hasEclipseStar && !snap.isSolarEclipse,
      },
    ];

    const hud: DiscoveryHudState = {
      zoneId: 'solar-system',
      modeTabs,
      trayItems,
      toggleButtons: [],
      primaryAction: null,
      showJoystick: false,
      statusPill: {
        icon: seasonMeta.icon,
        labelId: seasonMeta.labelId,
        labelEn: seasonMeta.labelEn,
        progress: snap.visitedSeasons.length,
        max: 4,
        accent: seasonMeta.accent,
      },
      moonPhase: {
        phaseIndex: snap.moonPhase.phaseIndex,
        illumination: snap.moonPhase.illumination,
        labelId: snap.moonPhase.labelId,
        labelEn: snap.moonPhase.labelEn,
        isEclipse: snap.isSolarEclipse,
      },
      hintText: snap.isSolarEclipse
        ? {
            id: '🌑 Gerhana Matahari! Bulan menutupi cahaya Matahari!',
            en: '🌑 Solar Eclipse! The Moon lines up right between Sun & Earth!',
          }
        : {
            id: 'Geser Bumi untuk siang-malam, atau geser Bulan mengelilingi Bumi!',
            en: 'Drag Earth to spin Day & Night, or drag Moon around its orbit!',
          },
    };
    ctxRef.updateHud(hud);
  };

  const syncPlanetVisualStates = (): void => {
    if (!logic) return;
    const snap = logic.getSnapshot();
    const placedSet = new Set(snap.placedPlanets);

    for (const [id, node] of planetNodes) {
      const isPlaced = placedSet.has(id);
      node.ghostGroup.visible = !isPlaced;
      node.planetPivot.visible = isPlaced;
    }
  };

  const handlePlacePlanet = (planetId: PlanetId, slotIndex?: number): boolean => {
    if (!logic || !ctxRef) return false;
    const res = logic.placePlanet(planetId, slotIndex, isToddlerAssist());
    if (!res.placed) {
      if (res.reason === 'wrong-slot') {
        ctxRef.audio.playPop();
        const node = planetNodes.get(planetId);
        const hintPlanet = getPlanetById(planetId);
        if (hintPlanet) {
          ctxRef.showCallout(
            hintPlanet.icon,
            `Cari jalur ${hintPlanet.labelId}!`,
            `Find ${hintPlanet.labelEn}'s orbit!`,
            hintPlanet.accentCss
          );
        }
        if (node) {
          node.orbitRingMat.emissiveIntensity = 1.1;
        }
      }
      return false;
    }

    idleHintSeconds = 0;
    const node = planetNodes.get(planetId);
    if (node) {
      node.spawnBounceTimer = 0.65;
      syncPlanetVisualStates();
      const pos = new THREE.Vector3(
        Math.cos(node.orbitAngle) * node.def.orbitRadius,
        0,
        Math.sin(node.orbitAngle) * node.def.orbitRadius
      );
      particles?.spawnBurst(pos, 16, [node.def.colorHex, 0xffffff, 0xfde047], 'sparkle');
      awardNewlyEarnedStars(res.newlyAwardedStars, pos);
    }

    const planet = getPlanetById(planetId);
    ctxRef.audio.playSnap();
    if (planet) {
      ctxRef.audio.playPlanetChime(planet.order);
      ctxRef.showCallout(planet.icon, planet.labelId, planet.labelEn, planet.accentCss);
    }

    pushHud();
    return true;
  };

  const handleInspectPlanet = (planetId: PlanetId): void => {
    if (!logic || !ctxRef) return;
    const res = logic.inspectPlanet(planetId);
    if (!res.inspected) return;

    idleHintSeconds = 0;
    const node = planetNodes.get(planetId);
    const planet = getPlanetById(planetId);
    if (node && planet) {
      node.inspectPulseTimer = 1.15;
      const worldPos = new THREE.Vector3();
      node.planetSpinMesh.getWorldPosition(worldPos);
      particles?.spawnBurst(
        worldPos,
        14,
        [planet.colorHex, 0xfef08a, 0xffffff],
        planet.id === 'mars' ? 'dust' : 'sparkle'
      );
      awardNewlyEarnedStars(res.newlyAwardedStars, worldPos);
    }
    if (planet) {
      ctxRef.audio.playPlanetChime(planet.order);
      ctxRef.showCallout(
        planet.icon,
        `${planet.labelId}: ${planet.traitId}`,
        `${planet.labelEn}: ${planet.traitEn}`,
        planet.accentCss
      );
    }
    pushHud();
  };

  const applyMoonOrbitChange = (newAngleRad: number): void => {
    if (!logic || !ctxRef) return;
    const wasEclipse = logic.getSnapshot().isSolarEclipse;
    const res = logic.setMoonOrbitAngle(newAngleRad, isToddlerAssist());

    if (res.isSolarEclipse && !wasEclipse) {
      ctxRef.audio.playEclipseAwe();
      miniBot?.celebrate();
      const moonWorldPos = new THREE.Vector3();
      moonMesh?.getWorldPosition(moonWorldPos);
      particles?.spawnBurst(
        moonWorldPos,
        24,
        [0xfde047, 0xf97316, 0x8b5cf6, 0xffffff],
        'sparkle'
      );
      ctxRef.showCallout(
        '🌑',
        'Gerhana Matahari!',
        'Solar Eclipse!',
        '#F43F5E'
      );
    }

    if (res.newlyAwardedStars.length > 0) {
      const burstPos = new THREE.Vector3();
      moonMesh?.getWorldPosition(burstPos);
      awardNewlyEarnedStars(res.newlyAwardedStars, burstPos);
    }
  };

  const applySeasonAppearance = (orbitAngle: number): void => {
    if (!earthTextures || !earthGlobeMat) return;
    const seasonProgress = getSeasonProgressFromOrbitAngle(orbitAngle);
    const tintRes = earthTextures.applySeasonTint(earthGlobeMat, seasonProgress);

    if (earthAtmosphereMat) {
      const atmoColor =
        tintRes.season === 'spring'
          ? 0xfbcfe8
          : tintRes.season === 'summer'
            ? 0x7dd3fc
            : tintRes.season === 'autumn'
              ? 0xfdba74
              : 0xe0f2fe;
      earthAtmosphereMat.color.setHex(atmoColor);
    }

    if (seasonRingMat) {
      const ringColor =
        tintRes.season === 'spring'
          ? 0xf472b6
          : tintRes.season === 'summer'
            ? 0xfacc15
            : tintRes.season === 'autumn'
              ? 0xf97316
              : 0x38bdf8;
      seasonRingMat.color.setHex(ringColor);
    }

    if (earthTiltGroup) {
      earthTiltGroup.rotation.z = -Math.sin(orbitAngle) * 0.38;
      earthTiltGroup.rotation.x = Math.cos(orbitAngle) * 0.16;
    }
  };

  const announceSeason = (season: EarthSeason): void => {
    if (!ctxRef) return;
    const meta = SEASON_INFO[season];
    ctxRef.audio.playPop();
    ctxRef.showCallout(meta.icon, meta.labelId, meta.labelEn, meta.accent);
    const burstColor =
      season === 'spring'
        ? 0xf472b6
        : season === 'summer'
          ? 0xfacc15
          : season === 'autumn'
            ? 0xf97316
            : 0xbae6fd;
    particles?.spawnBurst(
      LAB_ORIGIN.clone().add(new THREE.Vector3(0, 0.4, 0.5)),
      14,
      [burstColor, 0xffffff],
      'sparkle'
    );
  };

  const buildSpaceEnvironment = (scene: THREE.Scene): void => {
    const skyTex = disposal.trackTex(createSkyDomeTexture('#0A1230', '#16204A', '#1B1140', true));
    skyDome = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(120, 28, 20)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
        })
      )
    );
    skyDome.position.set(22, 0, 0);
    scene.add(skyDome);

    // Twinkling 3D starfield points
    const starCount = 260;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xfef08a),
      new THREE.Color(0xbae6fd),
      new THREE.Color(0xfbcfe8),
    ];

    for (let i = 0; i < starCount; i++) {
      const s1 = Math.sin(i * 17.31 + 0.3) * 43758.5453;
      const s2 = Math.sin(i * 41.17 + 1.9) * 28191.3123;
      const s3 = Math.sin(i * 73.91 + 4.1) * 19421.7412;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);

      const theta = u * TAU;
      const phi = Math.acos(2 * v - 1);
      const radius = 58 + w * 32;

      positions[i * 3] = 22 + radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const starGeo = disposal.trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starGlowTex = disposal.trackTex(
      createRadialGlowTexture('rgba(255,255,255,1)', 'rgba(224,242,254,0.6)', 'rgba(255,255,255,0)')
    );
    starPointsMat = disposal.trackMat(
      new THREE.PointsMaterial({
        size: 0.72,
        map: starGlowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    starPoints = new THREE.Points(starGeo, starPointsMat);
    scene.add(starPoints);
  };

  const buildPlanetsMode = (scene: THREE.Scene, earthTex: EarthSurfaceTextures): void => {
    planetsGroup.name = 'planets-mode-group';
    scene.add(planetsGroup);

    // Sun core + pulsing corona + radial light
    const sunTex = disposal.trackTex(createSunPlasmaTexture());
    sunCoreMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(1.52, 32, 24)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: sunTex,
          emissive: 0xffaa22,
          emissiveMap: sunTex,
          emissiveIntensity: 0.95,
          roughness: 0.35,
        })
      )
    );
    planetsGroup.add(sunCoreMesh);

    sunCoronaInner = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(1.78, 28, 20)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    sunCoronaOuter = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(2.08, 24, 18)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfb923c,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    planetsGroup.add(sunCoronaInner, sunCoronaOuter);

    sunPointLight = new THREE.PointLight(0xfff0c2, 2.3, 44, 0.8);
    sunPointLight.position.set(0, 0.4, 0);
    planetsGroup.add(sunPointLight);
    disposal.trackObject(planetsGroup);

    // 8 orbit rings, ghost silhouettes, and textured 3D planets
    for (const def of SOLAR_PLANETS) {
      const orbitRingMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: def.colorHex,
          emissive: def.colorHex,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.46,
          roughness: 0.35,
        })
      );
      const orbitRing = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(def.orbitRadius, 0.045, 10, 96)),
        orbitRingMat
      );
      orbitRing.rotation.x = Math.PI / 2;
      orbitRing.userData = { kind: 'orbit-ring', planetId: def.id, slotIndex: def.order };
      planetsGroup.add(orbitRing);

      // Generous invisible touch ring for finger-friendly tapping
      const hitRing = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(def.orbitRadius, 0.4, 8, 52)),
        disposal.trackMat(
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        )
      );
      hitRing.rotation.x = Math.PI / 2;
      hitRing.userData = { kind: 'orbit-ring', planetId: def.id, slotIndex: def.order };
      planetsGroup.add(hitRing);

      // Ghost marker silhouette on unplaced orbit
      const ghostGroup = new THREE.Group();
      ghostGroup.position.set(
        Math.cos(def.initialAngle) * def.orbitRadius,
        0,
        Math.sin(def.initialAngle) * def.orbitRadius
      );
      const ghostMats: THREE.MeshBasicMaterial[] = [];
      const ghostSphereMat = disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: def.colorHex,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        })
      );
      ghostMats.push(ghostSphereMat);

      const ghostSphere = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(def.visualRadius, 18, 14)),
        ghostSphereMat
      );
      ghostSphere.userData = { kind: 'ghost-planet', planetId: def.id, slotIndex: def.order };
      ghostGroup.add(ghostSphere);

      const ghostHaloMat = disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: def.colorHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ghostMats.push(ghostHaloMat);
      const ghostHalo = new THREE.Mesh(
        disposal.trackGeo(new THREE.RingGeometry(def.visualRadius * 1.25, def.visualRadius * 1.48, 28)),
        ghostHaloMat
      );
      ghostHalo.rotation.x = -Math.PI / 2;
      ghostHalo.userData = { kind: 'ghost-planet', planetId: def.id, slotIndex: def.order };
      ghostGroup.add(ghostHalo);

      if (def.hasRing) {
        const ghostRingMat = disposal.trackMat(
          new THREE.MeshBasicMaterial({
            color: def.colorHex,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ghostMats.push(ghostRingMat);
        const outerMul = def.id === 'saturn' ? 1.9 : 1.65;
        const ghostRing = new THREE.Mesh(
          disposal.trackGeo(new THREE.RingGeometry(def.visualRadius * 1.28, def.visualRadius * outerMul, 32)),
          ghostRingMat
        );
        ghostRing.rotation.x = Math.PI * 0.5 - def.ringTiltRad;
        ghostRing.userData = { kind: 'ghost-planet', planetId: def.id, slotIndex: def.order };
        ghostGroup.add(ghostRing);
      }
      planetsGroup.add(ghostGroup);

      // Placed 3D textured planet pivot
      const planetPivot = new THREE.Group();
      planetPivot.visible = false;
      planetsGroup.add(planetPivot);

      const surfaceTex =
        def.id === 'earth'
          ? earthTex.dayMap
          : disposal.trackTex(createPlanetSurfaceTexture(def.id));
      const planetMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: surfaceTex,
          roughness: def.id === 'earth' ? 0.45 : 0.62,
          metalness: 0.05,
        })
      );
      const planetSpinMesh = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(def.visualRadius, 24, 18)),
        planetMat
      );
      planetSpinMesh.userData = { kind: 'placed-planet', planetId: def.id };
      planetPivot.add(planetSpinMesh);

      // Generous invisible touch hit sphere around small inner planets so kids tap effortlessly
      const hitPad = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(Math.max(0.55, def.visualRadius * 1.5), 12, 10)),
        disposal.trackMat(
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        )
      );
      hitPad.userData = { kind: 'placed-planet', planetId: def.id };
      planetPivot.add(hitPad);

      // Glowing inspect aura ring
      const auraMat = disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const auraMesh = new THREE.Mesh(
        disposal.trackGeo(
          new THREE.RingGeometry(def.visualRadius * 1.25, def.visualRadius * 1.65, 32)
        ),
        auraMat
      );
      auraMesh.rotation.x = -Math.PI / 2;
      planetPivot.add(auraMesh);

      let ringMesh: THREE.Mesh | undefined;
      let ringMat: THREE.MeshStandardMaterial | undefined;
      if (def.hasRing && (def.id === 'saturn' || def.id === 'uranus')) {
        const ringTex = disposal.trackTex(createPlanetRingTexture(def.id));
        const innerMul = def.id === 'saturn' ? 1.28 : 1.32;
        const outerMul = def.id === 'saturn' ? 2.02 : 1.7;
        ringMat = disposal.trackMat(
          new THREE.MeshStandardMaterial({
            map: ringTex,
            transparent: true,
            side: THREE.DoubleSide,
            roughness: 0.4,
            emissive: def.colorHex,
            emissiveIntensity: 0.12,
            depthWrite: false,
          })
        );
        ringMesh = new THREE.Mesh(
          disposal.trackGeo(
            createRingUVGeometry(def.visualRadius * innerMul, def.visualRadius * outerMul, 48)
          ),
          ringMat
        );
        ringMesh.rotation.x = Math.PI * 0.5 - def.ringTiltRad;
        ringMesh.userData = { kind: 'placed-planet', planetId: def.id };
        planetPivot.add(ringMesh);
      }

      planetNodes.set(def.id, {
        def,
        orbitRing,
        orbitRingMat,
        hitRing,
        ghostGroup,
        ghostMats,
        planetPivot,
        planetSpinMesh,
        ringMesh,
        ringMat,
        auraMesh,
        auraMat,
        orbitAngle: def.initialAngle,
        spawnBounceTimer: 0,
        inspectPulseTimer: 0,
      });
    }
  };

  const buildEarthLabMode = (scene: THREE.Scene, earthTex: EarthSurfaceTextures): void => {
    earthLabGroup.name = 'earth-lab-group';
    earthLabGroup.position.copy(LAB_ORIGIN);
    scene.add(earthLabGroup);

    // Stylized glowing Lab Sun on the left (-X)
    const labSunTex = disposal.trackTex(createSunPlasmaTexture());
    labSunMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(1.05, 28, 20)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: labSunTex,
          emissive: 0xffb703,
          emissiveMap: labSunTex,
          emissiveIntensity: 1.0,
          roughness: 0.35,
        })
      )
    );
    labSunMesh.position.set(LAB_SUN_LOCAL_X, 0.15, 0);
    earthLabGroup.add(labSunMesh);

    const glowTex = disposal.trackTex(
      createRadialGlowTexture(
        'rgba(254, 240, 138, 0.85)',
        'rgba(251, 146, 60, 0.35)',
        'rgba(251, 146, 60, 0)'
      )
    );
    labSunCorona = new THREE.Mesh(
      disposal.trackGeo(new THREE.PlaneGeometry(3.8, 3.8)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    labSunCorona.position.copy(labSunMesh.position);
    earthLabGroup.add(labSunCorona);

    // Sunbeams streaming gently toward Earth
    labSunRayGroup = new THREE.Group();
    labSunRayGroup.position.set(LAB_SUN_LOCAL_X + 1.4, 0.1, 0);
    for (let i = -1; i <= 1; i++) {
      const ray = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(2.4, 0.045, 0.045)),
        disposal.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.32,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      ray.position.set(0.6, i * 0.55, 0);
      labSunRayGroup.add(ray);
    }
    earthLabGroup.add(labSunRayGroup);

    // Interactive Earth at local (0, 0, 0)
    earthTiltGroup = new THREE.Group();
    earthLabGroup.add(earthTiltGroup);

    earthSpinGroup = new THREE.Group();
    earthTiltGroup.add(earthSpinGroup);

    earthGlobeMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        map: earthTex.seasonMaps.spring,
        roughness: 0.58,
        metalness: 0.04,
      })
    );
    const earthSphere = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(EARTH_LAB_RADIUS, 40, 28)),
      earthGlobeMat
    );
    earthSpinGroup.add(earthSphere);

    // Real-time Night City Lights overlay (shines exclusively on the dark side away from Sun)
    earthNightMat = disposal.trackMat(createNightCityLightsMaterial(earthTex.nightLightsMap));
    const nightOverlay = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(EARTH_LAB_RADIUS + 0.014, 38, 26)),
      earthNightMat
    );
    earthSpinGroup.add(nightOverlay);

    // Softly drifting clouds shell
    earthCloudsMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(EARTH_LAB_RADIUS + 0.036, 32, 22)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: earthTex.cloudsMap,
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
          roughness: 0.9,
        })
      )
    );
    earthSpinGroup.add(earthCloudsMesh);

    // Soft atmospheric rim glow
    earthAtmosphereMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbcfe8,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const atmosphere = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(EARTH_LAB_RADIUS + 0.075, 28, 20)),
      earthAtmosphereMat
    );
    earthTiltGroup.add(atmosphere);

    // Season equatorial shimmer indicator ring
    seasonRingMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const seasonRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(EARTH_LAB_RADIUS + 0.24, 0.024, 8, 64)),
      seasonRingMat
    );
    seasonRing.rotation.x = Math.PI / 2;
    earthTiltGroup.add(seasonRing);

    // Generous touch hit-sphere for dragging Earth
    earthHitMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(EARTH_LAB_RADIUS * 1.22, 16, 12)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      )
    );
    earthHitMesh.userData = { kind: 'lab-earth' };
    earthLabGroup.add(earthHitMesh);

    // Solar Eclipse shadow spot cast onto Earth's Sun-facing (-X) hemisphere
    const shadowTex = disposal.trackTex(createEclipseShadowTexture());
    eclipseShadowMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    eclipseShadowMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.PlaneGeometry(1.55, 1.55)),
      eclipseShadowMat
    );
    eclipseShadowMesh.position.set(-(EARTH_LAB_RADIUS + 0.05), 0.05, 0.16);
    eclipseShadowMesh.rotation.y = -Math.PI / 2;
    earthLabGroup.add(eclipseShadowMesh);

    // Moon orbit ring & invisible touch ring
    moonOrbitRingMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(MOON_ORBIT_RADIUS, 0.032, 8, 72)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          transparent: true,
          opacity: 0.42,
        })
      )
    );
    moonOrbitRingMesh.rotation.x = Math.PI / 2;
    earthLabGroup.add(moonOrbitRingMesh);

    moonOrbitHitMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(MOON_ORBIT_RADIUS, 0.45, 8, 48)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      )
    );
    moonOrbitHitMesh.rotation.x = Math.PI / 2;
    moonOrbitHitMesh.userData = { kind: 'lab-moon-orbit' };
    earthLabGroup.add(moonOrbitHitMesh);

    // Orbiting textured 3D Moon + Solar Eclipse corona halo
    moonPivotGroup = new THREE.Group();
    earthLabGroup.add(moonPivotGroup);

    const moonTex = disposal.trackTex(createMoonSurfaceTexture());
    moonMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(MOON_RADIUS, 24, 18)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: moonTex,
          roughness: 0.85,
          metalness: 0.02,
        })
      )
    );
    moonPivotGroup.add(moonMesh);

    moonHitMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(MOON_RADIUS * 1.95, 14, 10)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      )
    );
    moonHitMesh.userData = { kind: 'lab-moon' };
    moonPivotGroup.add(moonHitMesh);

    const coronaTex = disposal.trackTex(
      createRadialGlowTexture(
        'rgba(255, 251, 235, 0.95)',
        'rgba(251, 146, 60, 0.72)',
        'rgba(244, 63, 94, 0)'
      )
    );
    eclipseCoronaMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        map: coronaTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    eclipseCoronaMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.PlaneGeometry(2.35, 2.35)),
      eclipseCoronaMat
    );
    moonPivotGroup.add(eclipseCoronaMesh);

    disposal.trackObject(earthLabGroup);
  };

  const buildMiniBotInAstroBubble = (scene: THREE.Scene, ctx: DiscoverySceneContext): void => {
    const progress = ctx.getProgress();
    currentBuddyId = progress.equipped.buddy;
    miniBot = createMiniBotHelperMesh(disposal, currentBuddyId);

    miniBotBubble = new THREE.Group();
    const bubbleGlass = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.46, 20, 16)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.22,
          roughness: 0.1,
          metalness: 0.08,
          depthWrite: false,
        })
      )
    );
    const bubbleRim = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.46, 0.02, 8, 28)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.48,
        })
      )
    );
    bubbleRim.rotation.x = Math.PI / 2;
    miniBotBubble.add(bubbleGlass, bubbleRim);
    miniBot.group.add(miniBotBubble);
    miniBot.group.position.set(-7.5, 4.5, 4.5);
    scene.add(miniBot.group);
    disposal.trackObject(miniBot.group);
  };

  const getMiniBotTargetPos = (mode: SolarSystemMode): THREE.Vector3 => {
    if (mode === 'planets') {
      return viewportPortrait
        ? new THREE.Vector3(-4.2, 6.8, 6.5)
        : new THREE.Vector3(-8.4, 4.6, 5.2);
    }
    return viewportPortrait
      ? new THREE.Vector3(LAB_ORIGIN.x + 1.8, 3.1, 1.4)
      : new THREE.Vector3(LAB_ORIGIN.x + 3.4, 2.35, 1.4);
  };

  const switchMode = (newMode: SolarSystemMode): void => {
    if (!logic || !ctxRef) return;
    const prevMode = logic.getSnapshot().mode;
    if (prevMode === newMode) return;

    dragMode = 'none';
    cameraRig.releasePeek();
    idleHintSeconds = 0;

    const newlyAwarded = logic.setMode(newMode, isToddlerAssist());
    ctxRef.audio.playHatchWhoosh();
    updateCameraTarget(false);

    if (newMode === 'earth-lab') {
      const snap = logic.getSnapshot();
      visualEarthOrbitAngle = snap.earthOrbitAngle;
      visualMoonOrbitAngle = snap.moonOrbitAngle;
      applySeasonAppearance(visualEarthOrbitAngle);
      awardNewlyEarnedStars(
        newlyAwarded,
        LAB_ORIGIN.clone().add(new THREE.Vector3(0, 0.5, 0))
      );
    }

    pushHud();
  };

  const controller: DiscoverySceneController = {
    id: 'solar-system',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;

      viewportPortrait = ctx.isPortrait();
      const progress = ctx.getProgress();
      logic = createSolarSystemLogic({
        initialEarnedStarIds: progress.earnedStarIds,
        initialMode: 'planets',
        toddlerAssist: ctx.getSettings().toddlerAssist,
      });

      studioLights = createStandardStudioLights(scene, disposal, 'space');
      earthTextures = createEarthSurfaceTextures();
      disposal.trackTex(earthTextures.nightLightsMap);
      disposal.trackTex(earthTextures.cloudsMap);
      disposal.trackTex(earthTextures.seasonMaps.spring);
      disposal.trackTex(earthTextures.seasonMaps.summer);
      disposal.trackTex(earthTextures.seasonMaps.autumn);
      disposal.trackTex(earthTextures.seasonMaps.winter);

      particles = new BurstParticleSystem(scene, disposal);

      buildSpaceEnvironment(scene);
      buildPlanetsMode(scene, earthTextures);
      buildEarthLabMode(scene, earthTextures);
      buildMiniBotInAstroBubble(scene, ctx);

      const snap = logic.getSnapshot();
      visualEarthOrbitAngle = snap.earthOrbitAngle;
      visualMoonOrbitAngle = snap.moonOrbitAngle;
      applySeasonAppearance(visualEarthOrbitAngle);
      syncPlanetVisualStates();
      updateCameraTarget(true);
      cameraRig.update(camera, 0.016);
      pushHud();
    },

    update(dt, elapsed) {
      if (!logic || !cameraRef) return;
      const safeDt = Math.min(0.05, Math.max(0, dt));
      idleHintSeconds += safeDt;

      const snap = logic.getSnapshot();
      const isPlanets = snap.mode === 'planets';

      // Starfield slow gentle shimmer & rotation
      if (starPoints && starPointsMat) {
        starPoints.rotation.y = elapsed * 0.012;
        starPointsMat.opacity = 0.8 + Math.sin(elapsed * 2.1) * 0.14;
      }

      // Smoothly adapt studio lighting per mode
      if (studioLights) {
        const lightLerp = 1 - Math.exp(-6 * safeDt);
        const targetHemi = isPlanets ? 1.08 : 0.25;
        const targetKey = isPlanets ? 1.25 : snap.isSolarEclipse ? 1.05 : 2.35;
        const targetRim = isPlanets ? 0.55 : 0.18;

        studioLights.hemi.intensity += (targetHemi - studioLights.hemi.intensity) * lightLerp;
        studioLights.key.intensity += (targetKey - studioLights.key.intensity) * lightLerp;
        studioLights.rim.intensity += (targetRim - studioLights.rim.intensity) * lightLerp;

        if (isPlanets) {
          studioLights.key.position.set(8, 9, 10);
          studioLights.key.target.position.set(0, 0, 0);
        } else {
          studioLights.key.position.set(
            LAB_ORIGIN.x + SUN_DIR_WORLD.x * 16,
            SUN_DIR_WORLD.y * 16,
            SUN_DIR_WORLD.z * 16
          );
          studioLights.key.target.position.copy(LAB_ORIGIN);
        }
        studioLights.key.target.updateMatrixWorld();
      }

      // Mode 1: Planets animation & pulsing
      if (sunCoreMesh && sunCoronaInner && sunCoronaOuter) {
        sunCoreMesh.rotation.y = elapsed * 0.25;
        const pulse = 1 + Math.sin(elapsed * 3.1) * 0.045;
        sunCoronaInner.scale.setScalar(pulse);
        sunCoronaOuter.scale.setScalar(1 + Math.cos(elapsed * 2.4) * 0.06);
      }

      const placedSet = new Set(snap.placedPlanets);
      const nextUnplaced = SOLAR_PLANETS.find((p) => !placedSet.has(p.id));

      for (const [id, node] of planetNodes) {
        const isPlaced = placedSet.has(id);
        const isSelected = snap.selectedPlanetId === id;
        const isSuggested = !snap.selectedPlanetId && nextUnplaced?.id === id && idleHintSeconds > 4;

        if (isPlaced) {
          node.orbitAngle = normalizeAngle(node.orbitAngle + node.def.orbitSpeed * 0.32 * safeDt);
          const x = Math.cos(node.orbitAngle) * node.def.orbitRadius;
          const z = Math.sin(node.orbitAngle) * node.def.orbitRadius;
          node.planetPivot.position.set(x, 0, z);

          let scaleMul = 1;
          if (node.spawnBounceTimer > 0) {
            node.spawnBounceTimer = Math.max(0, node.spawnBounceTimer - safeDt);
            const p = 1 - node.spawnBounceTimer / 0.65;
            scaleMul += Math.sin(p * Math.PI * 3) * 0.26 * (1 - p);
          }

          if (node.inspectPulseTimer > 0) {
            node.inspectPulseTimer = Math.max(0, node.inspectPulseTimer - safeDt);
            const p = 1 - node.inspectPulseTimer / 1.15;
            scaleMul += Math.sin(p * Math.PI) * 0.32;
            node.planetPivot.position.y = Math.sin(p * Math.PI * 2) * 0.28;
            node.planetSpinMesh.rotation.y += safeDt * 6.5;
            node.auraMat.opacity = Math.sin(p * Math.PI) * 0.72;
            if (node.ringMesh && node.ringMat) {
              node.ringMat.emissiveIntensity = 0.5 + Math.sin(p * Math.PI * 4) * 0.35;
            }
          } else {
            node.planetPivot.position.y = Math.sin(elapsed * 1.8 + node.def.order) * 0.04;
            node.planetSpinMesh.rotation.y += safeDt * 0.75;
            node.auraMat.opacity = 0;
            if (node.ringMat) {
              node.ringMat.emissiveIntensity = 0.14;
            }
          }

          node.planetPivot.scale.setScalar(scaleMul);
          node.orbitRingMat.opacity = 0.3;
          node.orbitRingMat.emissiveIntensity = 0.28;
        } else {
          // Unplaced ghost pulsing
          const glowBoost = isSelected ? 1 : isSuggested ? 0.65 : 0;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * (isSelected ? 6 : 3.2) + node.def.order);
          node.orbitRingMat.opacity = 0.36 + glowBoost * 0.42 + pulse * 0.12;
          node.orbitRingMat.emissiveIntensity = 0.4 + glowBoost * 0.65 + pulse * 0.18;
          node.ghostGroup.scale.setScalar(1 + (isSelected ? 0.16 : 0.06) * pulse);
          for (const mat of node.ghostMats) {
            mat.opacity = 0.28 + glowBoost * 0.26 + pulse * 0.14;
          }
        }
      }

      // Refresh HUD pulse indicator once idle threshold crosses 4s
      if (isPlanets && idleHintSeconds > 4 && idleHintSeconds - safeDt <= 4) {
        pushHud();
      }

      // Mode 2: Earth-Sun-Moon Lab animation & smooth interpolations
      if (pendingEarthSpinRad > 0.001) {
        const step = Math.min(pendingEarthSpinRad, safeDt * 4.4);
        pendingEarthSpinRad -= step;
        const spinRes = logic.rotateEarth(step);
        if (spinRes.newlyAwardedStars.length > 0) {
          awardNewlyEarnedStars(
            spinRes.newlyAwardedStars,
            LAB_ORIGIN.clone().add(new THREE.Vector3(0, 0.8, 0.6))
          );
          pushHud();
        }
      }

      if (targetEarthOrbitAngle !== null) {
        let diff = normalizeAngle(targetEarthOrbitAngle) - normalizeAngle(visualEarthOrbitAngle);
        if (diff > Math.PI) diff -= TAU;
        if (diff < -Math.PI) diff += TAU;
        if (Math.abs(diff) < 0.015) {
          visualEarthOrbitAngle = normalizeAngle(targetEarthOrbitAngle);
          targetEarthOrbitAngle = null;
        } else {
          visualEarthOrbitAngle = normalizeAngle(
            visualEarthOrbitAngle + diff * (1 - Math.exp(-8 * safeDt))
          );
        }
        applySeasonAppearance(visualEarthOrbitAngle);
      } else {
        visualEarthOrbitAngle = logic.getSnapshot().earthOrbitAngle;
      }

      if (targetMoonOrbitAngle !== null) {
        let diff = normalizeAngle(targetMoonOrbitAngle) - normalizeAngle(visualMoonOrbitAngle);
        if (diff > Math.PI) diff -= TAU;
        if (diff < -Math.PI) diff += TAU;
        if (Math.abs(diff) < 0.012) {
          visualMoonOrbitAngle = normalizeAngle(targetMoonOrbitAngle);
          targetMoonOrbitAngle = null;
          applyMoonOrbitChange(visualMoonOrbitAngle);
          pushHud();
        } else {
          visualMoonOrbitAngle = normalizeAngle(
            visualMoonOrbitAngle + diff * (1 - Math.exp(-9 * safeDt))
          );
          applyMoonOrbitChange(visualMoonOrbitAngle);
        }
      } else {
        visualMoonOrbitAngle = logic.getSnapshot().moonOrbitAngle;
      }

      const latestSnap = logic.getSnapshot();
      if (earthSpinGroup) {
        earthSpinGroup.rotation.y = latestSnap.earthRotationAngle;
      }
      if (earthCloudsMesh) {
        earthCloudsMesh.rotation.y += safeDt * 0.14;
      }
      if (labSunMesh && labSunCorona && labSunRayGroup) {
        labSunMesh.rotation.y = elapsed * 0.3;
        labSunCorona.lookAt(cameraRef.position);
        const s = 1 + Math.sin(elapsed * 3.4) * 0.07;
        labSunCorona.scale.setScalar(s);
        labSunRayGroup.children.forEach((ray, idx) => {
          ray.position.x = 0.4 + Math.sin(elapsed * 3.2 + idx) * 0.15;
        });
      }

      if (moonPivotGroup && moonMesh && eclipseCoronaMesh && eclipseCoronaMat) {
        const mx = -Math.cos(visualMoonOrbitAngle) * MOON_ORBIT_RADIUS;
        const mz = Math.sin(visualMoonOrbitAngle) * MOON_ORBIT_RADIUS;
        moonPivotGroup.position.set(mx, 0, mz);
        moonMesh.rotation.y = -visualMoonOrbitAngle;

        eclipseCoronaMesh.lookAt(cameraRef.position);
        const targetCorona = latestSnap.isSolarEclipse ? 0.96 : 0;
        eclipseCoronaMat.opacity +=
          (targetCorona - eclipseCoronaMat.opacity) * (1 - Math.exp(-10 * safeDt));
        const coronaPulse = 1 + Math.sin(elapsed * 6.5) * 0.08;
        eclipseCoronaMesh.scale.setScalar(coronaPulse);
      }

      if (eclipseShadowMat && eclipseShadowMesh) {
        const targetShadow = latestSnap.isSolarEclipse ? 0.88 : 0;
        eclipseShadowMat.opacity +=
          (targetShadow - eclipseShadowMat.opacity) * (1 - Math.exp(-10 * safeDt));
        eclipseShadowMesh.visible = eclipseShadowMat.opacity > 0.01;
      }

      // Keep Mini-Bot floating smoothly in the active zone
      if (miniBot) {
        miniBot.update(elapsed, getMiniBotTargetPos(latestSnap.mode));
        if (miniBotBubble) {
          miniBotBubble.rotation.y = elapsed * 0.6;
        }
      }

      // Camera & particles
      cameraRig.update(cameraRef, safeDt);
      particles?.update(safeDt);
    },

    onResize(width, height, isPortrait) {
      viewportWidth = width;
      viewportHeight = height;
      viewportPortrait = isPortrait;
      updateCameraTarget(false);
    },

    onPointerDown(ev: DiscoveryPointerEvent) {
      if (!logic || !cameraRef || !ctxRef) return;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;
      totalDragDistNdc = 0;
      idleHintSeconds = 0;

      const snap = logic.getSnapshot();
      setRaycasterFromEvent(raycaster, ev, cameraRef);

      if (snap.mode === 'planets') {
        const placedSet = new Set(snap.placedPlanets);
        const placedTargets: THREE.Object3D[] = [];
        const unplacedTargets: THREE.Object3D[] = [];
        for (const [id, node] of planetNodes) {
          if (placedSet.has(id)) {
            placedTargets.push(node.planetPivot);
          } else {
            unplacedTargets.push(node.ghostGroup);
            if (snap.selectedPlanetId || isToddlerAssist()) {
              unplacedTargets.push(node.hitRing);
            }
          }
        }

        // Prefer hitting placed planets cleanly before invisible unplaced orbit rings
        const placedHits = raycaster.intersectObjects(placedTargets, true);
        const unplacedHits = raycaster.intersectObjects(unplacedTargets, true);
        const usePlacedHit =
          placedHits.length > 0 &&
          (unplacedHits.length === 0 || placedHits[0].distance <= unplacedHits[0].distance + 0.85);
        const hits = usePlacedHit ? placedHits : unplacedHits;

        if (hits.length > 0) {
          const hitObj = hits[0].object;
          const kind = hitObj.userData.kind as string | undefined;
          const hitPlanetId = hitObj.userData.planetId as PlanetId | undefined;
          const hitSlotIndex = hitObj.userData.slotIndex as number | undefined;

          if (kind === 'placed-planet' && hitPlanetId) {
            handleInspectPlanet(hitPlanetId);
            return;
          }

          if (kind === 'ghost-planet' && hitPlanetId) {
            if (snap.selectedPlanetId) {
              handlePlacePlanet(snap.selectedPlanetId, hitSlotIndex);
            } else if (isToddlerAssist()) {
              handlePlacePlanet(hitPlanetId, hitSlotIndex);
            } else {
              const p = getPlanetById(hitPlanetId);
              if (p) {
                ctxRef.audio.playPop();
                ctxRef.showCallout(
                  p.icon,
                  `Pilih ${p.labelId} di bawah!`,
                  `Pick ${p.labelEn} below!`,
                  p.accentCss
                );
              }
            }
            return;
          }

          if (kind === 'orbit-ring' && hitSlotIndex !== undefined) {
            if (snap.selectedPlanetId) {
              handlePlacePlanet(snap.selectedPlanetId, hitSlotIndex);
              return;
            }
            if (isToddlerAssist() && hitPlanetId && !placedSet.has(hitPlanetId)) {
              handlePlacePlanet(hitPlanetId, hitSlotIndex);
              return;
            }
          }
        }

        // Fallback plane intersection if a planet is selected
        if (snap.selectedPlanetId) {
          dragPlane.set(new THREE.Vector3(0, 1, 0), 0);
          if (raycaster.ray.intersectPlane(dragPlane, hitVec)) {
            const radius = Math.hypot(hitVec.x, hitVec.z);
            let bestPlanet: PlanetDef | null = null;
            let bestDist = Infinity;
            for (const p of SOLAR_PLANETS) {
              const d = Math.abs(radius - p.orbitRadius);
              if (d < bestDist) {
                bestDist = d;
                bestPlanet = p;
              }
            }
            if (bestPlanet && bestDist <= (isToddlerAssist() ? 0.9 : 0.65)) {
              handlePlacePlanet(snap.selectedPlanetId, bestPlanet.order);
              return;
            }
          }
        }

        dragMode = 'peek';
        return;
      }

      // Mode 2: Earth-Sun-Moon Lab direct 3D interactions
      const labTargets: THREE.Object3D[] = [];
      if (moonHitMesh) labTargets.push(moonHitMesh);
      if (earthHitMesh) labTargets.push(earthHitMesh);
      if (moonOrbitHitMesh) labTargets.push(moonOrbitHitMesh);

      const hits = raycaster.intersectObjects(labTargets, false);
      if (hits.length > 0) {
        const kind = hits[0].object.userData.kind as string | undefined;
        if (kind === 'lab-moon') {
          dragMode = 'moon';
          targetMoonOrbitAngle = null;
          ctxRef.audio.playUiTap();
          return;
        }
        if (kind === 'lab-earth') {
          dragMode = 'earth';
          ctxRef.audio.playUiTap();
          return;
        }
        if (kind === 'lab-moon-orbit') {
          dragPlane.set(new THREE.Vector3(0, 1, 0), -LAB_ORIGIN.y);
          if (raycaster.ray.intersectPlane(dragPlane, hitVec)) {
            const rx = hitVec.x - LAB_ORIGIN.x;
            const rz = hitVec.z - LAB_ORIGIN.z;
            targetMoonOrbitAngle = normalizeAngle(Math.atan2(rz, -rx));
            ctxRef.audio.playPop();
          }
          dragMode = 'moon';
          return;
        }
      }

      dragMode = 'peek';
    },

    onPointerMove(ev: DiscoveryPointerEvent) {
      if (!logic || !cameraRef || !ctxRef) return;
      const dxNdc = ev.ndcX - prevNdcX;
      const dyNdc = ev.ndcY - prevNdcY;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;
      totalDragDistNdc += Math.hypot(dxNdc, dyNdc);

      if (dragMode === 'peek') {
        cameraRig.applyPeekDelta(dxNdc, dyNdc);
        return;
      }

      if (dragMode === 'earth') {
        const deltaSpin = dxNdc * 4.4;
        if (Math.abs(deltaSpin) > 0.0001) {
          const res = logic.rotateEarth(deltaSpin);
          if (res.newlyAwardedStars.length > 0) {
            awardNewlyEarnedStars(
              res.newlyAwardedStars,
              LAB_ORIGIN.clone().add(new THREE.Vector3(0, 0.8, 0.6))
            );
            pushHud();
          }
        }
        return;
      }

      if (dragMode === 'moon') {
        setRaycasterFromEvent(raycaster, ev, cameraRef);
        dragPlane.set(new THREE.Vector3(0, 1, 0), -LAB_ORIGIN.y);
        if (raycaster.ray.intersectPlane(dragPlane, hitVec)) {
          const rx = hitVec.x - LAB_ORIGIN.x;
          const rz = hitVec.z - LAB_ORIGIN.z;
          if (Math.hypot(rx, rz) > 0.35) {
            const angle = normalizeAngle(Math.atan2(rz, -rx));
            targetMoonOrbitAngle = null;
            visualMoonOrbitAngle = angle;
            applyMoonOrbitChange(angle);
            pushHud();
          }
        }
      }
    },

    onPointerUp(_ev: DiscoveryPointerEvent) {
      if (dragMode === 'peek') {
        cameraRig.releasePeek();
      } else if (dragMode === 'earth' && totalDragDistNdc < 0.035 && ctxRef) {
        ctxRef.audio.playPop();
        pendingEarthSpinRad += Math.PI * 0.65;
      } else if (dragMode === 'moon' && logic && isToddlerAssist()) {
        // Gentle magnetic snap cleanly onto exact Sun-Earth alignment if within eclipse tolerance
        if (logic.getSnapshot().isSolarEclipse) {
          targetMoonOrbitAngle = 0;
        }
      }
      dragMode = 'none';
    },

    onHudAction(actionId) {
      if (!logic || !ctxRef) return;
      idleHintSeconds = 0;

      if (actionId === 'mode-planets') {
        switchMode('planets');
        return;
      }
      if (actionId === 'mode-earth-lab') {
        switchMode('earth-lab');
        return;
      }

      if (actionId === 'reset-planets') {
        ctxRef.audio.playUiTap();
        logic.resetPlanets();
        syncPlanetVisualStates();
        pushHud();
        ctxRef.showCallout('🔄', 'Susun Ulang 8 Planet!', 'Arrange All 8 Planets Again!', '#F59E0B');
        return;
      }

      if (actionId.startsWith('planet-')) {
        const planetId = actionId.slice('planet-'.length) as PlanetId;
        const snap = logic.getSnapshot();
        if (snap.placedPlanets.includes(planetId)) {
          handleInspectPlanet(planetId);
          return;
        }
        if (isToddlerAssist()) {
          handlePlacePlanet(planetId, undefined);
        } else {
          ctxRef.audio.playUiTap();
          logic.selectPlanet(snap.selectedPlanetId === planetId ? null : planetId);
          const p = getPlanetById(planetId);
          if (p && logic.getSnapshot().selectedPlanetId === planetId) {
            ctxRef.showCallout(
              p.icon,
              `Ketuk orbit ${p.labelId}!`,
              `Tap ${p.labelEn}'s orbit ring!`,
              p.accentCss
            );
          }
          pushHud();
        }
        return;
      }

      if (actionId === 'lab-spin-earth') {
        ctxRef.audio.playPop();
        pendingEarthSpinRad += Math.PI;
        ctxRef.showCallout(
          '🌗',
          'Siang & Malam Berputar!',
          'Spinning Day & Night!',
          '#38BDF8'
        );
        return;
      }

      if (actionId === 'lab-season-next') {
        const res = logic.advanceSeason();
        targetEarthOrbitAngle = getOrbitAngleForSeason(res.season);
        applySeasonAppearance(targetEarthOrbitAngle);
        announceSeason(res.season);
        if (res.newlyAwardedStars.length > 0) {
          awardNewlyEarnedStars(
            res.newlyAwardedStars,
            LAB_ORIGIN.clone().add(new THREE.Vector3(0, 1.0, 0.5))
          );
        }
        pushHud();
        return;
      }

      if (actionId === 'lab-moon-step') {
        ctxRef.audio.playPop();
        const current = targetMoonOrbitAngle ?? logic.getSnapshot().moonOrbitAngle;
        const nextAngle = normalizeAngle(current + Math.PI * 0.25);
        // Snap cleanly to 0 if wrapping near New Moon
        const snapped = nextAngle > TAU - 0.1 || nextAngle < 0.1 ? 0 : nextAngle;
        targetMoonOrbitAngle = snapped;
        const info = getMoonPhaseInfo(snapped);
        ctxRef.showCallout('🌙', info.labelId, info.labelEn, '#8B5CF6');
        return;
      }

      if (actionId === 'lab-eclipse') {
        ctxRef.audio.playUiTap();
        targetMoonOrbitAngle = 0;
        const burstPos = LAB_ORIGIN.clone().add(new THREE.Vector3(-MOON_ORBIT_RADIUS, 0, 0));
        particles?.spawnBurst(burstPos, 10, [0xfde047, 0xf43f5e], 'sparkle');
        return;
      }
    },

    onSettingsChange(settings, progress) {
      if (!logic || !ctxRef) return;
      const res = logic.syncToddlerAssist(settings.toddlerAssist);
      if (res.newlyAwardedStars.length > 0) {
        awardNewlyEarnedStars(res.newlyAwardedStars);
      }

      // Sync Mini-Bot buddy color only if equipped buddy changed while scene was mounted
      if (sceneRef && miniBot && progress.equipped.buddy !== currentBuddyId) {
        const prevPos = miniBot.group.position.clone();
        sceneRef.remove(miniBot.group);
        buildMiniBotInAstroBubble(sceneRef, {
          ...ctxRef,
          getProgress: () => progress,
        });
        miniBot.group.position.copy(prevPos);
      }
      pushHud();
    },

    dispose() {
      planetNodes.clear();
      planetsGroup.clear();
      earthLabGroup.clear();
      particles?.dispose();
      particles = null;
      if (sceneRef) {
        disposal.disposeAll(sceneRef);
      } else {
        disposal.disposeAll();
      }
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
      logic = null;
      studioLights = null;
      earthTextures = null;
      miniBot = null;
      miniBotBubble = null;
      skyDome = null;
      starPoints = null;
      starPointsMat = null;
      sunCoreMesh = null;
      sunCoronaInner = null;
      sunCoronaOuter = null;
      sunPointLight = null;
      labSunMesh = null;
      labSunCorona = null;
      labSunRayGroup = null;
      earthTiltGroup = null;
      earthSpinGroup = null;
      earthGlobeMat = null;
      earthNightMat = null;
      earthCloudsMesh = null;
      earthAtmosphereMat = null;
      earthHitMesh = null;
      seasonRingMat = null;
      eclipseShadowMesh = null;
      eclipseShadowMat = null;
      moonPivotGroup = null;
      moonMesh = null;
      moonHitMesh = null;
      moonOrbitRingMesh = null;
      moonOrbitHitMesh = null;
      eclipseCoronaMesh = null;
      eclipseCoronaMat = null;
    },
  };

  return controller;
}
