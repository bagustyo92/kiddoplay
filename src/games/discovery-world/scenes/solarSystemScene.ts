import * as THREE from 'three';
import { tapTarget, ToyPaints, wantsCalm, whitened } from '../three/craft';
import { createEarthMaps, type EarthMaps } from '../three/earth';
import { createMiniBotHelperMesh, type MiniBotRig } from '../three/explorer';
import {
  BurstParticleSystem,
  createStandardStudioLights,
  DisposalRegistry,
  setRaycasterFromEvent,
  SmartCameraRig,
  type StudioLightsRig,
} from '../three/shared';
import {
  buildBubble,
  buildEclipseCrown,
  buildEclipseShadow,
  buildMoon,
  buildMoonTrack,
  buildPlanet,
  buildSpaceSky,
  buildSun,
  buildSunbeams,
  type PlanetToy,
  type ToySun,
} from '../three/solarArt';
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
  getSeasonFromOrbitAngle,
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
const LAB_SUN_LOCAL_X = -5.28;
const SUN_DIR_WORLD = new THREE.Vector3(-1, 0.12, 0.2).normalize();

interface PlanetVisualNode extends PlanetToy {
  def: PlanetDef;
  orbitAngle: number;
  spawnBounceTimer: number;
  inspectPulseTimer: number;
}

const SEASON_RING: Record<EarthSeason, number> = { spring: 0xf29ac0, summer: 0xffd04a, autumn: 0xe07a35, winter: 0xbfe0f5 };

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
        gl_FragColor = vec4(tex, clamp(alpha, 0.0, 1.0));
        #include <colorspace_fragment>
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
  let earthMaps: EarthMaps | null = null;
  let miniBot: MiniBotRig | null = null;
  let miniBotBubble: THREE.Mesh | null = null;
  let calm = false;
  let sky: THREE.Group | null = null;

  // Mode 1: Planets
  const planetsGroup = new THREE.Group();
  let sun: ToySun | null = null;
  const planetNodes = new Map<PlanetId, PlanetVisualNode>();

  // Mode 2: Earth-Sun-Moon Zoom Lab
  const earthLabGroup = new THREE.Group();
  let labSun: ToySun | null = null;
  let sunbeams: THREE.Group | null = null;
  let earthTiltGroup: THREE.Group | null = null;
  let earthSpinGroup: THREE.Group | null = null;
  let earthGlobeMat: THREE.MeshLambertMaterial | null = null;
  let earthCloudsMesh: THREE.Mesh | null = null;
  let earthHitMesh: THREE.Mesh | null = null;
  let seasonRingMat: THREE.MeshBasicMaterial | null = null;
  let eclipseShadow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  let eclipseCrown: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  let moonPivotGroup: THREE.Group | null = null;
  let moonMesh: THREE.Mesh | null = null;
  let moonHitMesh: THREE.Mesh | null = null;
  let moonOrbitHitMesh: THREE.Mesh | null = null;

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

    const modeTabs: DiscoveryHudButton[] = [
      {
        id: 'mode-planets',
        icon: 'saturn',
        labelId: 'Tata Surya',
        labelEn: 'Solar System',
        active: snap.mode === 'planets',
        accent: '#6366F1',
      },
      {
        id: 'mode-earth-lab',
        icon: 'earth',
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
              badge: inspected ? 'check' : 'magnifier',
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
                icon: 'replay',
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
              icon: 'telescope',
              labelId: 'Rahasia Planet',
              labelEn: 'Planet Secrets',
              progress: snap.inspectedPlanets.length,
              max: SOLAR_PLANETS.length,
              accent: '#3B82F6',
            }
          : {
              icon: 'saturn',
              labelId: 'Susun Planet',
              labelEn: 'Arrange Planets',
              progress: snap.placedPlanets.length,
              max: SOLAR_PLANETS.length,
              accent: '#6366F1',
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
        icon: 'spinEarth',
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
        icon: 'moon',
        labelId: 'Geser Bulan',
        labelEn: 'Orbit Moon',
        accent: '#8B5CF6',
        badge: `${snap.visitedMoonPhases.length}/4`,
      },
      {
        id: 'lab-eclipse',
        icon: 'eclipse',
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
    };
    ctxRef.updateHud(hud);
  };

  const syncPlanetVisualStates = (): void => {
    if (!logic) return;
    const snap = logic.getSnapshot();
    const placedSet = new Set(snap.placedPlanets);

    for (const [id, node] of planetNodes) {
      const isPlaced = placedSet.has(id);
      node.ghost.visible = !isPlaced;
      node.pivot.visible = isPlaced;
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
          node.orbitMat.opacity = 1;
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
      node.globe.getWorldPosition(worldPos);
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
        'eclipse',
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
    if (!earthMaps || !earthGlobeMat || !seasonRingMat || !earthTiltGroup) return;
    const season = getSeasonFromOrbitAngle(orbitAngle);
    earthGlobeMat.map = earthMaps.season(season);
    seasonRingMat.color.setHex(SEASON_RING[season]);
    earthTiltGroup.rotation.z = -Math.sin(orbitAngle) * 0.38;
    earthTiltGroup.rotation.x = Math.cos(orbitAngle) * 0.16;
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

  const buildPlanetsMode = (scene: THREE.Scene, paints: ToyPaints, maps: EarthMaps): void => {
    planetsGroup.name = 'planets-mode-group';
    scene.add(planetsGroup);

    sun = buildSun(disposal, paints, 1.52);
    planetsGroup.add(sun.group);
    const sunLight = new THREE.PointLight(0xfff0c2, 5, 44, 0.5);
    sunLight.position.set(0, 0.4, 0);
    planetsGroup.add(sunLight);

    for (const def of SOLAR_PLANETS) {
      planetNodes.set(def.id, {
        ...buildPlanet(disposal, paints, def, planetsGroup, () => maps.season('summer')),
        def,
        orbitAngle: def.initialAngle,
        spawnBounceTimer: 0,
        inspectPulseTimer: 0,
      });
    }
  };

  const buildEarthLabMode = (scene: THREE.Scene, paints: ToyPaints, maps: EarthMaps): void => {
    earthLabGroup.name = 'earth-lab-group';
    earthLabGroup.position.copy(LAB_ORIGIN);
    scene.add(earthLabGroup);

    labSun = buildSun(disposal, paints, 0.8);
    labSun.group.position.set(LAB_SUN_LOCAL_X, 0.15, 0);
    sunbeams = buildSunbeams(disposal, paints);
    sunbeams.position.y = 0.1;
    earthLabGroup.add(labSun.group, sunbeams);

    earthTiltGroup = new THREE.Group();
    earthSpinGroup = new THREE.Group();
    earthTiltGroup.add(earthSpinGroup);
    earthLabGroup.add(earthTiltGroup);

    const globe = (radius: number, segments: number, material: THREE.Material): THREE.Mesh =>
      new THREE.Mesh(
        disposal.trackGeo(whitened(new THREE.SphereGeometry(radius, segments, Math.round(segments * 0.7)))),
        material
      );
    earthGlobeMat = paints.pictured(maps.season('spring'));
    earthCloudsMesh = globe(EARTH_LAB_RADIUS + 0.036, 28, paints.clear(maps.clouds()));
    earthSpinGroup.add(
      globe(EARTH_LAB_RADIUS, 36, earthGlobeMat),
      globe(EARTH_LAB_RADIUS + 0.014, 28, disposal.trackMat(createNightCityLightsMaterial(maps.night()))),
      earthCloudsMesh
    );

    // The ring round the equator wears the colour of the season.
    seasonRingMat = disposal.trackMat(new THREE.MeshBasicMaterial({ vertexColors: true }));
    const seasonRing = new THREE.Mesh(
      disposal.trackGeo(whitened(new THREE.TorusGeometry(EARTH_LAB_RADIUS + 0.24, 0.032, 6, 56))),
      seasonRingMat
    );
    seasonRing.rotation.x = Math.PI / 2;
    earthTiltGroup.add(seasonRing);

    earthHitMesh = tapTarget(disposal, [new THREE.SphereGeometry(EARTH_LAB_RADIUS * 1.22, 16, 12)]);
    earthHitMesh.userData = { kind: 'lab-earth' };

    eclipseShadow = buildEclipseShadow(disposal, EARTH_LAB_RADIUS + 0.06, 0.78, new THREE.Vector3(-1, 0.06, 0.55));

    moonOrbitHitMesh = tapTarget(disposal, [new THREE.TorusGeometry(MOON_ORBIT_RADIUS, 0.45, 8, 48), { turn: [Math.PI / 2, 0, 0] }]);
    moonOrbitHitMesh.userData = { kind: 'lab-moon-orbit' };
    earthLabGroup.add(earthHitMesh, eclipseShadow, buildMoonTrack(disposal, paints, MOON_ORBIT_RADIUS), moonOrbitHitMesh);

    moonPivotGroup = new THREE.Group();
    moonMesh = buildMoon(disposal, paints, MOON_RADIUS);
    moonHitMesh = tapTarget(disposal, [new THREE.SphereGeometry(MOON_RADIUS * 1.95, 14, 10)]);
    moonHitMesh.userData = { kind: 'lab-moon' };
    eclipseCrown = buildEclipseCrown(disposal, 2.35);
    moonPivotGroup.add(moonMesh, moonHitMesh, eclipseCrown);
    earthLabGroup.add(moonPivotGroup);
  };

  const buildMiniBotInAstroBubble = (scene: THREE.Scene, ctx: DiscoverySceneContext): void => {
    currentBuddyId = ctx.getProgress().equipped.buddy;
    miniBot = createMiniBotHelperMesh(disposal, currentBuddyId);
    miniBotBubble = buildBubble(disposal, 0.46);
    miniBot.group.add(miniBotBubble);
    miniBot.group.position.set(-7.5, 4.5, 4.5);
    scene.add(miniBot.group);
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
      studioLights.key.castShadow = false;
      earthMaps = createEarthMaps(disposal);
      calm = wantsCalm();
      particles = new BurstParticleSystem(scene, disposal);

      const paints = new ToyPaints(disposal);
      sky = buildSpaceSky(disposal, paints, 110, 320);
      sky.position.set(22, 0, 0);
      scene.add(sky);
      buildPlanetsMode(scene, paints, earthMaps);
      buildEarthLabMode(scene, paints, earthMaps);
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
      const t = calm ? 0 : elapsed;
      if (sky) sky.rotation.y = t * 0.012;

      // Smoothly adapt studio lighting per mode
      if (studioLights) {
        const lightLerp = 1 - Math.exp(-6 * safeDt);
        const targetHemi = isPlanets ? 2.2 : 0.36;
        const targetKey = isPlanets ? 1.2 : snap.isSolarEclipse ? 2.4 : 3.4;
        const targetRim = isPlanets ? 0.5 : 0.2;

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

      for (const each of [sun, labSun]) {
        if (!each) continue;
        each.group.quaternion.copy(cameraRef.quaternion);
        each.rays.rotation.z = -t * 0.16;
        each.rays.scale.setScalar(1 + Math.sin(t * 2.4) * 0.03);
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
          node.pivot.position.set(x, 0, z);

          let scaleMul = 1;
          if (node.spawnBounceTimer > 0) {
            node.spawnBounceTimer = Math.max(0, node.spawnBounceTimer - safeDt);
            const p = 1 - node.spawnBounceTimer / 0.65;
            scaleMul += Math.sin(p * Math.PI * 3) * 0.26 * (1 - p);
          }

          const cheering = node.inspectPulseTimer > 0;
          node.aura.visible = cheering;
          if (cheering) {
            node.inspectPulseTimer = Math.max(0, node.inspectPulseTimer - safeDt);
            const p = 1 - node.inspectPulseTimer / 1.15;
            scaleMul += Math.sin(p * Math.PI) * 0.32;
            node.pivot.position.y = Math.sin(p * Math.PI * 2) * 0.28;
            node.globe.rotation.y += safeDt * 6.5;
            node.auraMat.opacity = Math.sin(p * Math.PI);
          } else {
            node.pivot.position.y = Math.sin(t * 1.8 + node.def.order) * 0.04;
            if (!calm) node.globe.rotation.y += safeDt * 0.75;
          }

          node.pivot.scale.setScalar(scaleMul);
          node.orbitMat.opacity = 0.34;
        } else {
          const glowBoost = isSelected ? 1 : isSuggested ? 0.65 : 0;
          const pulse = 0.5 + 0.5 * Math.sin(t * (isSelected ? 6 : 3.2) + node.def.order);
          node.orbitMat.opacity = 0.46 + glowBoost * 0.4 + pulse * 0.12;
          node.ghost.scale.setScalar(1 + (isSelected ? 0.16 : 0.06) * pulse);
          node.ghostMat.opacity = 0.34 + glowBoost * 0.3 + pulse * 0.14;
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
      if (earthCloudsMesh && !calm) {
        earthCloudsMesh.rotation.y += safeDt * 0.14;
      }
      if (sunbeams) sunbeams.position.x = LAB_SUN_LOCAL_X + 1.6 + Math.sin(t * 3.2) * 0.12;

      if (moonPivotGroup && moonMesh && eclipseCrown) {
        const mx = -Math.cos(visualMoonOrbitAngle) * MOON_ORBIT_RADIUS;
        const mz = Math.sin(visualMoonOrbitAngle) * MOON_ORBIT_RADIUS;
        moonPivotGroup.position.set(mx, 0, mz);
        moonMesh.rotation.y = -visualMoonOrbitAngle;

        eclipseCrown.quaternion.copy(cameraRef.quaternion);
        const target = latestSnap.isSolarEclipse ? 0.96 : 0;
        eclipseCrown.material.opacity += (target - eclipseCrown.material.opacity) * (1 - Math.exp(-10 * safeDt));
        eclipseCrown.visible = eclipseCrown.material.opacity > 0.01;
        eclipseCrown.scale.setScalar(1 + Math.sin(t * 6.5) * 0.05);
      }

      if (eclipseShadow) {
        const target = latestSnap.isSolarEclipse ? 0.88 : 0;
        eclipseShadow.material.opacity += (target - eclipseShadow.material.opacity) * (1 - Math.exp(-10 * safeDt));
        eclipseShadow.visible = eclipseShadow.material.opacity > 0.01;
      }

      // Keep Mini-Bot floating smoothly in the active zone
      if (miniBot) {
        miniBot.update(elapsed, getMiniBotTargetPos(latestSnap.mode));
        miniBotBubble?.quaternion.copy(cameraRef.quaternion);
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
            placedTargets.push(node.pivot);
          } else {
            unplacedTargets.push(node.ghost);
            if (snap.selectedPlanetId || isToddlerAssist()) {
              unplacedTargets.push(node.orbitTap);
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
        ctxRef.showCallout('replay', 'Susun Ulang 8 Planet!', 'Arrange All 8 Planets Again!', '#F59E0B');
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
          'dayNight',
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
        ctxRef.showCallout('moon', info.labelId, info.labelEn, '#8B5CF6');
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
      earthMaps = null;
      miniBot = null;
      miniBotBubble = null;
      sky = null;
      sun = null;
      labSun = null;
      sunbeams = null;
      earthTiltGroup = null;
      earthSpinGroup = null;
      earthGlobeMat = null;
      earthCloudsMesh = null;
      earthHitMesh = null;
      seasonRingMat = null;
      eclipseShadow = null;
      eclipseCrown = null;
      moonPivotGroup = null;
      moonMesh = null;
      moonHitMesh = null;
      moonOrbitHitMesh = null;
    },
  };

  return controller;
}
