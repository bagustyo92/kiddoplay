import * as THREE from 'three';
import type {
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
} from '../../../core/types';
import { getStarById } from '../catalog';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createCheckerPadTexture,
  createChildAvatarMesh,
  createEarthSurfaceTextures,
  createMiniBotHelperMesh,
  createSkyDomeTexture,
  createStandardStudioLights,
  setRaycasterFromEvent,
  type ChildAvatarRig,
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
  AIRLOCK_POS,
  CABIN_BOUNDS,
  CUPOLA_POS,
  FOOD_POUCH_POS,
  RADAR_CONSOLE_POS,
  SLEEP_BAG_POS,
  SPACE_MODULES_ORDER,
  TREADMILL_POS,
  WATER_POUCH_POS,
  activateCupolaView,
  activateRadarConsole,
  activateSleepBag,
  activateTreadmill,
  attractBubblesTogether,
  catchFoodBite,
  createSpaceStationState,
  dispenseSpaceFood,
  dispenseWaterBubbles,
  dockNextCargoCrate,
  exitCupolaView,
  guideCrateToSlot,
  hasGiantWaterBubble,
  launchMiniSatellite,
  moveCargoCrate,
  resetCargoMission,
  setAstronautFloatTarget,
  slurpGiantBubble,
  stepAdjacentModule,
  stepSpaceStation,
  switchModule,
  type CargoCrateColor,
  type SpaceModuleId,
  type SpaceStationState,
} from './spaceStationLogic';

interface InteractiveUserData {
  interactType?:
    | 'hatch'
    | 'sleep-bag'
    | 'treadmill'
    | 'water-pouch'
    | 'water-bubble'
    | 'food-pouch'
    | 'food-bite'
    | 'radar'
    | 'cupola'
    | 'cargo-crate'
    | 'cargo-slot'
    | 'airlock'
    | 'avatar';
  direction?: 'prev' | 'next';
  bubbleId?: number;
  biteId?: number;
  crateId?: CargoCrateColor;
}

const MODULE_ACCENTS: Record<SpaceModuleId, number> = {
  core: 0x38bdf8,
  manned: 0x818cf8,
  cargo: 0x14b8a6,
};

const CRATE_COLORS: Record<CargoCrateColor, { main: number; emissive: number }> = {
  blue: { main: 0x38bdf8, emissive: 0x0284c7 },
  orange: { main: 0xfb923c, emissive: 0xea580c },
  mint: { main: 0x34d399, emissive: 0x059669 },
};

const MAX_BUBBLE_MESHES = 8;

export function createSpaceStationScene(): DiscoverySceneController {
  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;

  const disposal = new DisposalRegistry();
  const avatarDisposal = new DisposalRegistry();
  const botDisposal = new DisposalRegistry();

  let cameraRig: SmartCameraRig | null = null;
  let particles: BurstParticleSystem | null = null;
  let lights: StudioLightsRig | null = null;
  let earthTextures: EarthSurfaceTextures | null = null;

  let state: SpaceStationState = createSpaceStationState();
  let isPortraitMode = false;

  // Dynamic Avatar & MiniBot state
  let avatarHolder: THREE.Group | null = null;
  let avatarRig: ChildAvatarRig | null = null;
  let miniBot: MiniBotRig | null = null;
  let builtAvatarKey = '';
  let builtBotKey = '';

  // Station shell & shared animated pieces
  let stationGroup: THREE.Group | null = null;
  let skyDomeMesh: THREE.Mesh | null = null;
  let cabinInteriorLight: THREE.PointLight | null = null;
  let leftHatchRingMat: THREE.MeshStandardMaterial | null = null;
  let rightHatchRingMat: THREE.MeshStandardMaterial | null = null;
  let leftHatchWheel: THREE.Group | null = null;
  let rightHatchWheel: THREE.Group | null = null;
  let leftPorthole: THREE.Group | null = null;
  let rightPorthole: THREE.Group | null = null;
  let cabinTransitionOffset = 0;

  // Module sub-groups
  let coreGroup: THREE.Group | null = null;
  let mannedGroup: THREE.Group | null = null;
  let cargoGroup: THREE.Group | null = null;

  // Core module props
  let sleepStrapLeft: THREE.Mesh | null = null;
  let sleepStrapRight: THREE.Mesh | null = null;
  let sleepNightLightMat: THREE.MeshStandardMaterial | null = null;
  const sleepZzzOrbs: THREE.Mesh[] = [];
  let treadmillBeltMat: THREE.MeshStandardMaterial | null = null;
  let bungeeStrapLeft: THREE.Mesh | null = null;
  let bungeeStrapRight: THREE.Mesh | null = null;
  let waterPouchGroup: THREE.Group | null = null;
  const bubbleMeshes: THREE.Group[] = [];

  // Manned module props
  let foodPouchGroup: THREE.Group | null = null;
  const foodBitePool: Array<{
    group: THREE.Group;
    orb: THREE.Mesh;
    cube: THREE.Mesh;
    hit: THREE.Mesh;
  }> = [];
  const foodKindMats = new Map<string, THREE.MeshStandardMaterial>();
  let foodBiteRoot: THREE.Group | null = null;
  let radarSweepMesh: THREE.Mesh | null = null;
  let radarDishGroup: THREE.Group | null = null;
  const radarButtons: THREE.Mesh[] = [];
  const radarPulseRings: THREE.Mesh[] = [];
  let earthMesh: THREE.Mesh | null = null;
  let earthCloudsMesh: THREE.Mesh | null = null;
  const auroraArcMats: THREE.MeshBasicMaterial[] = [];

  // Cargo module props
  const crateGroups = new Map<CargoCrateColor, THREE.Group>();
  const slotRingMats = new Map<CargoCrateColor, THREE.MeshStandardMaterial>();
  let airlockIrisTop: THREE.Mesh | null = null;
  let airlockIrisBottom: THREE.Mesh | null = null;
  let airlockButtonMat: THREE.MeshStandardMaterial | null = null;
  let miniSatelliteGroup: THREE.Group | null = null;
  let satWingLeft: THREE.Group | null = null;
  let satWingRight: THREE.Group | null = null;
  let satBeaconMat: THREE.MeshStandardMaterial | null = null;

  // Pointer & drag interaction state
  const raycaster = new THREE.Raycaster();
  const cabinPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.18);
  const tempPlaneHit = new THREE.Vector3();
  const tempBotTarget = new THREE.Vector3();
  const tempBurstPos = new THREE.Vector3();

  let activePointerMode:
    | null
    | { kind: 'peek' }
    | { kind: 'float' }
    | { kind: 'bubble'; id: number; moved: boolean; lastX: number; lastY: number }
    | { kind: 'crate'; id: CargoCrateColor; moved: boolean } = null;

  let pointerDownX = 0;
  let pointerDownY = 0;
  let thrusterFxCooldown = 0;
  let thrusterAudioCooldown = 0;
  let celebrateMoodTimer = 0;
  let hatchSpinTimer = 0;
  let hudDirty = true;
  let lastHudSyncKey = '';

  const interactables: THREE.Object3D[] = [];

  function syncEarnedStars(starIds: string[]): void {
    const ctx = ctxRef;
    if (!ctx || starIds.length === 0) return;

    let anyNew = false;
    for (const id of starIds) {
      const isNew = ctx.awardStar(id);
      if (isNew) {
        anyNew = true;
        const starDef = getStarById(id);
        if (starDef) {
          ctx.showCallout(starDef.icon, starDef.labelId, starDef.labelEn, starDef.stampColor);
        }
      }
    }

    if (anyNew) {
      celebrateMoodTimer = 2.0;
      miniBot?.celebrate();
      ctx.audio.playCelebration();
      if (particles) {
        tempBurstPos.set(state.astronaut.x, state.astronaut.y + 0.3, 0.5);
        particles.spawnBurst(
          tempBurstPos,
          24,
          [0xfacc15, 0x38bdf8, 0xff6b8b, 0x34d399],
          'confetti'
        );
      }
    }
    hudDirty = true;
  }

  function updateCameraTarget(immediate = false): void {
    if (!cameraRig) return;
    if (state.activeModule === 'manned' && state.cupolaZoomed) {
      const fov = isPortraitMode ? 54 : 46;
      cameraRig.setTarget(
        new THREE.Vector3(0, 0.36, isPortraitMode ? 1.85 : 1.35),
        new THREE.Vector3(0, 0.05, -5.2),
        fov,
        immediate
      );
      return;
    }

    if (isPortraitMode) {
      cameraRig.setTarget(
        new THREE.Vector3(0, 0.42, 9.75),
        new THREE.Vector3(0, -0.05, -0.4),
        50,
        immediate
      );
    } else {
      cameraRig.setTarget(
        new THREE.Vector3(0, 0.34, 7.35),
        new THREE.Vector3(0, -0.02, -0.4),
        45,
        immediate
      );
    }
  }

  function rebuildAvatarIfNeeded(progress: DiscoveryWorldProgress): void {
    if (!stationGroup) return;
    const avatarKey = `${progress.avatarGender}|${progress.equipped.head}|${progress.equipped.outfit}`;
    if (avatarKey !== builtAvatarKey) {
      if (avatarHolder) {
        while (avatarHolder.children.length > 0) {
          avatarHolder.remove(avatarHolder.children[0]);
        }
      } else {
        avatarHolder = new THREE.Group();
        avatarHolder.name = 'space-avatar-holder';
        stationGroup.add(avatarHolder);
      }
      avatarDisposal.disposeAll();
      avatarRig = createChildAvatarMesh(avatarDisposal, {
        gender: progress.avatarGender,
        zoneMode: 'space',
        equipped: progress.equipped,
      });
      avatarRig.group.scale.setScalar(0.8);
      avatarRig.group.position.y = -0.62;
      avatarRig.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.userData = { interactType: 'avatar' } satisfies InteractiveUserData;
        }
      });
      avatarHolder.add(avatarRig.group);
      interactables.push(avatarHolder);
      builtAvatarKey = avatarKey;
    }

    const botKey = progress.equipped.buddy;
    if (botKey !== builtBotKey) {
      if (miniBot && miniBot.group.parent) {
        miniBot.group.parent.remove(miniBot.group);
      }
      botDisposal.disposeAll();
      miniBot = createMiniBotHelperMesh(botDisposal, botKey);
      miniBot.group.scale.setScalar(0.75);
      miniBot.group.position.set(1.0, 0.75, 0.15);
      stationGroup.add(miniBot.group);
      builtBotKey = botKey;
    }
  }

  function buildCabinShell(root: THREE.Group): void {
    // Outer Space Sky Dome
    const skyTex = disposal.trackTex(createSkyDomeTexture('#090e26', '#10214a', '#0c2745', true));
    skyDomeMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(42, 24, 18)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide }))
    );
    root.add(skyDomeMesh);

    // 3D Star sparkles outside the station
    const starGeo = disposal.trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const starMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    for (let i = 0; i < 34; i++) {
      const star = new THREE.Mesh(starGeo, starMat);
      const ang = (i / 34) * Math.PI * 2;
      const rad = 11 + (i % 5) * 2.5;
      star.position.set(
        Math.cos(ang) * rad,
        ((i * 7) % 11) - 5.5,
        -9 - (i % 6) * 2.2
      );
      star.scale.setScalar(0.6 + (i % 3) * 0.45);
      root.add(star);
    }

    // Soft interior fill light
    cabinInteriorLight = new THREE.PointLight(0xffffff, 1.35, 16);
    cabinInteriorLight.position.set(0, 1.35, 2.2);
    root.add(cabinInteriorLight);
    disposal.trackObject(cabinInteriorLight);

    // Cylindrical Cutaway Cabin Hull (along X axis, open toward +Z)
    const hullOuterMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.42,
        metalness: 0.14,
        side: THREE.DoubleSide,
      })
    );
    const hullInnerMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.52,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    );

    const outerHull = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.CylinderGeometry(2.58, 2.58, 7.55, 28, 1, true, Math.PI * 0.42, Math.PI * 1.16)
      ),
      hullOuterMat
    );
    outerHull.rotation.z = Math.PI / 2;
    outerHull.position.z = -0.35;
    root.add(outerHull);

    const innerHull = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.CylinderGeometry(2.44, 2.44, 7.45, 28, 1, true, Math.PI * 0.42, Math.PI * 1.16)
      ),
      hullInnerMat
    );
    innerHull.rotation.z = Math.PI / 2;
    innerHull.position.z = -0.35;
    innerHull.receiveShadow = true;
    root.add(innerHull);

    // Cabin structural ribs with glowing cyan trim
    const ribMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.2 })
    );
    const trimMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );

    for (const rx of [-2.7, -0.95, 0.95, 2.7]) {
      const rib = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(2.42, 0.075, 10, 26, Math.PI * 1.14)),
        ribMat
      );
      rib.position.set(rx, 0, -0.35);
      rib.rotation.y = -Math.PI / 2;
      rib.rotation.z = Math.PI * 0.43;
      root.add(rib);

      const led = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(2.36, 0.025, 8, 24, Math.PI * 1.05)),
        trimMat
      );
      led.position.set(rx, 0, -0.35);
      led.rotation.y = -Math.PI / 2;
      led.rotation.z = Math.PI * 0.475;
      root.add(led);
    }

    // Floor walkway pad
    const floorTex = disposal.trackTex(createCheckerPadTexture('#e0f2fe', '#f0f9ff', 10));
    floorTex.repeat.set(3, 1);
    const floorPad = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(6.8, 0.22, 2.3)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.05 })
      )
    );
    floorPad.position.set(0, -1.78, -0.35);
    floorPad.receiveShadow = true;
    root.add(floorPad);

    const floorEdge = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(6.9, 0.06, 0.08)),
      trimMat
    );
    floorEdge.position.set(0, -1.66, 0.78);
    root.add(floorEdge);

    // Back wall yellow/orange toy safety handrail
    const railMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.32 })
    );
    const rail = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 5.1, 10)),
      railMat
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, -0.58, -1.72);
    root.add(rail);

    // End Bulkheads
    const bulkheadMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.45, side: THREE.DoubleSide })
    );
    for (const side of [-1, 1]) {
      const bulkhead = new THREE.Mesh(
        disposal.trackGeo(new THREE.CircleGeometry(2.58, 28)),
        bulkheadMat
      );
      bulkhead.position.set(side * 3.72, 0, -0.35);
      bulkhead.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      root.add(bulkhead);
    }

    // Two decorative side portholes (hidden only in Manned where Cupola is centered, or tucked nicely)
    const buildPorthole = (x: number): THREE.Group => {
      const g = new THREE.Group();
      g.position.set(x, 0.78, -2.02);
      const frame = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.46, 0.07, 10, 22)),
        ribMat
      );
      const glass = new THREE.Mesh(
        disposal.trackGeo(new THREE.CircleGeometry(0.42, 20)),
        disposal.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x0c1b44,
            emissive: 0x1e3a8a,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.68,
            roughness: 0.1,
          })
        )
      );
      g.add(frame, glass);
      root.add(g);
      return g;
    };
    leftPorthole = buildPorthole(-1.55);
    rightPorthole = buildPorthole(1.55);

    // Left & Right Interactive 3D Hatch Doors
    const buildHatchDoor = (direction: 'prev' | 'next'): {
      ringMat: THREE.MeshStandardMaterial;
      wheel: THREE.Group;
    } => {
      const side = direction === 'prev' ? -1 : 1;
      const hatchGroup = new THREE.Group();
      hatchGroup.position.set(side * 3.55, 0.05, -0.3);
      hatchGroup.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

      const doorBody = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.84, 0.88, 0.16, 20)),
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 }))
      );
      doorBody.rotation.x = Math.PI / 2;
      doorBody.userData = { interactType: 'hatch', direction } satisfies InteractiveUserData;

      const ringMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      const glowRing = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.9, 0.075, 10, 24)),
        ringMat
      );
      glowRing.position.z = 0.06;
      glowRing.userData = { interactType: 'hatch', direction } satisfies InteractiveUserData;

      const wheel = new THREE.Group();
      wheel.position.z = 0.13;
      const wheelMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
      );
      const wheelRim = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.24, 0.04, 8, 18)),
        wheelMat
      );
      wheel.add(wheelRim);
      for (let i = 0; i < 4; i++) {
        const spoke = new THREE.Mesh(
          disposal.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8)),
          wheelMat
        );
        spoke.rotation.z = (i * Math.PI) / 4;
        wheel.add(spoke);
      }

      // Big subtle hit sphere around hatch so toddler taps never miss
      const hitDisc = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(1.02, 1.02, 0.26, 16)),
        disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
      );
      hitDisc.rotation.x = Math.PI / 2;
      hitDisc.userData = { interactType: 'hatch', direction } satisfies InteractiveUserData;

      hatchGroup.add(doorBody, glowRing, wheel, hitDisc);
      root.add(hatchGroup);
      interactables.push(hatchGroup);
      return { ringMat, wheel };
    };

    const leftHatch = buildHatchDoor('prev');
    leftHatchRingMat = leftHatch.ringMat;
    leftHatchWheel = leftHatch.wheel;

    const rightHatch = buildHatchDoor('next');
    rightHatchRingMat = rightHatch.ringMat;
    rightHatchWheel = rightHatch.wheel;
  }

  function buildCoreModule(root: THREE.Group): void {
    coreGroup = new THREE.Group();
    coreGroup.name = 'module-core';
    root.add(coreGroup);

    // 1. Vertical Sleep Bag (Left bulkhead area)
    const sleepGroup = new THREE.Group();
    sleepGroup.position.set(SLEEP_BAG_POS.x, SLEEP_BAG_POS.y, -0.82);

    const bagMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 })
    );
    const bagBody = new THREE.Mesh(
      disposal.trackGeo(new THREE.CapsuleGeometry(0.52, 0.92, 10, 18)),
      bagMat
    );
    bagBody.scale.set(1.0, 1.0, 0.58);
    bagBody.castShadow = true;
    bagBody.userData = { interactType: 'sleep-bag' } satisfies InteractiveUserData;

    const innerPocket = new THREE.Mesh(
      disposal.trackGeo(new THREE.CapsuleGeometry(0.4, 0.68, 8, 16)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.65 }))
    );
    innerPocket.position.set(0, -0.08, 0.14);
    innerPocket.scale.set(1, 1, 0.42);
    innerPocket.userData = { interactType: 'sleep-bag' } satisfies InteractiveUserData;

    const pillow = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.56, 0.28, 0.18)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfde047,
          emissiveIntensity: 0.2,
          roughness: 0.5,
        })
      )
    );
    pillow.position.set(0, 0.56, 0.18);
    pillow.userData = { interactType: 'sleep-bag' } satisfies InteractiveUserData;

    const strapMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    sleepStrapLeft = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.55, 0.1, 0.08)),
      strapMat
    );
    sleepStrapLeft.position.set(-0.34, -0.1, 0.32);

    sleepStrapRight = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.55, 0.1, 0.08)),
      strapMat
    );
    sleepStrapRight.position.set(0.34, -0.1, 0.32);

    sleepNightLightMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.35,
      })
    );
    const nightLight = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
      sleepNightLightMat
    );
    nightLight.position.set(0, 1.05, 0.15);

    const sleepHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.25, 2.0, 0.9)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    sleepHit.userData = { interactType: 'sleep-bag' } satisfies InteractiveUserData;

    // Floating Zzz orbs when sleeping
    const zzzMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc4b5fd,
        emissive: 0x818cf8,
        emissiveIntensity: 0.5,
      })
    );
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.08 + i * 0.025, 10, 8)),
        zzzMat
      );
      orb.visible = false;
      sleepGroup.add(orb);
      sleepZzzOrbs.push(orb);
    }

    sleepGroup.add(
      bagBody,
      innerPocket,
      pillow,
      sleepStrapLeft,
      sleepStrapRight,
      nightLight,
      sleepHit
    );
    coreGroup.add(sleepGroup);
    interactables.push(sleepGroup);

    // 2. Zero-G Elastic Treadmill (Right side)
    const tmGroup = new THREE.Group();
    tmGroup.position.set(TREADMILL_POS.x, -1.35, -0.45);

    const tmFrameMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    const tmAccentMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    const beltTex = disposal.trackTex(createCheckerPadTexture('#1e293b', '#475569', 8));
    beltTex.repeat.set(2, 1);
    treadmillBeltMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.65 })
    );

    const baseDeck = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.38, 0.2, 0.85)),
      tmFrameMat
    );
    baseDeck.castShadow = true;
    baseDeck.userData = { interactType: 'treadmill' } satisfies InteractiveUserData;

    const beltMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.18, 0.04, 0.66)),
      treadmillBeltMat
    );
    beltMesh.position.y = 0.1;
    beltMesh.userData = { interactType: 'treadmill' } satisfies InteractiveUserData;

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.82, 10)),
        tmFrameMat
      );
      post.position.set(0.55, 0.45, side * 0.36);
      tmGroup.add(post);

      const handle = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.52, 0.055, 0.06)),
        tmAccentMat
      );
      handle.position.set(0.32, 0.85, side * 0.36);
      tmGroup.add(handle);
    }

    const consoleBar = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.14, 0.22, 0.78)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.35,
        })
      )
    );
    consoleBar.position.set(0.55, 0.92, 0);
    tmGroup.add(consoleBar);

    const bungeeMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.35 })
    );
    bungeeStrapLeft = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8)),
      bungeeMat
    );
    bungeeStrapRight = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8)),
      bungeeMat
    );
    bungeeStrapLeft.position.set(-0.08, 0.45, -0.34);
    bungeeStrapRight.position.set(-0.08, 0.45, 0.34);

    const tmHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.5, 1.45, 1.05)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    tmHit.position.y = 0.55;
    tmHit.userData = { interactType: 'treadmill' } satisfies InteractiveUserData;

    tmGroup.add(baseDeck, beltMesh, bungeeStrapLeft, bungeeStrapRight, tmHit);
    coreGroup.add(tmGroup);
    interactables.push(tmGroup);

    // 3. Water Dispenser Pouch (Top center)
    waterPouchGroup = new THREE.Group();
    waterPouchGroup.position.set(WATER_POUCH_POS.x, WATER_POUCH_POS.y, -0.35);

    const pouchBody = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.46, 0.58, 0.18)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.35 })
      )
    );
    pouchBody.userData = { interactType: 'water-pouch' } satisfies InteractiveUserData;

    const dropletBadge = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.14, 14, 12)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.45,
          roughness: 0.15,
        })
      )
    );
    dropletBadge.scale.set(0.95, 1.25, 0.6);
    dropletBadge.position.z = 0.11;
    dropletBadge.userData = { interactType: 'water-pouch' } satisfies InteractiveUserData;

    const straw = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }))
    );
    straw.position.set(0.08, 0.36, 0.02);
    straw.rotation.z = -0.35;

    const pouchHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.48, 12, 10)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    pouchHit.userData = { interactType: 'water-pouch' } satisfies InteractiveUserData;

    waterPouchGroup.add(pouchBody, dropletBadge, straw, pouchHit);
    coreGroup.add(waterPouchGroup);
    interactables.push(waterPouchGroup);

    // 4. Glossy Translucent 3D Water Spheres Pool
    const bubbleGeo = disposal.trackGeo(new THREE.SphereGeometry(1, 24, 18));
    const bubbleMat = disposal.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.78,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      })
    );
    const sheenGeo = disposal.trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
    const sheenMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
    );

    for (let i = 0; i < MAX_BUBBLE_MESHES; i++) {
      const bGroup = new THREE.Group();
      bGroup.visible = false;
      const orb = new THREE.Mesh(bubbleGeo, bubbleMat);
      const sheen = new THREE.Mesh(sheenGeo, sheenMat);
      sheen.position.set(-0.34, 0.38, 0.62);
      bGroup.add(orb, sheen);
      coreGroup.add(bGroup);
      bubbleMeshes.push(bGroup);
      interactables.push(bGroup);
    }
  }

  function buildMannedModule(root: THREE.Group): void {
    mannedGroup = new THREE.Group();
    mannedGroup.name = 'module-manned';
    mannedGroup.visible = false;
    root.add(mannedGroup);

    // 1. Space Food Pouch (Left upper)
    foodPouchGroup = new THREE.Group();
    foodPouchGroup.position.set(FOOD_POUCH_POS.x, FOOD_POUCH_POS.y, -0.45);

    const fPouch = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.48, 0.6, 0.18)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.35 }))
    );
    fPouch.userData = { interactType: 'food-pouch' } satisfies InteractiveUserData;

    const fBadge = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 }))
    );
    fBadge.scale.set(1, 1, 0.4);
    fBadge.position.z = 0.1;
    fBadge.userData = { interactType: 'food-pouch' } satisfies InteractiveUserData;

    const fHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.5, 10, 8)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    fHit.userData = { interactType: 'food-pouch' } satisfies InteractiveUserData;

    foodPouchGroup.add(fPouch, fBadge, fHit);
    mannedGroup.add(foodPouchGroup);
    interactables.push(foodPouchGroup);

    foodBiteRoot = new THREE.Group();
    mannedGroup.add(foodBiteRoot);

    const kindColors: Record<string, number> = {
      berry: 0xec4899,
      sandwich: 0xfbbf24,
      'apple-cube': 0xef4444,
      cheese: 0xfde047,
      'juice-drop': 0xf97316,
    };
    for (const [kind, col] of Object.entries(kindColors)) {
      foodKindMats.set(
        kind,
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }))
      );
    }
    const foodOrbGeo = disposal.trackGeo(new THREE.SphereGeometry(0.14, 14, 12));
    const foodCubeGeo = disposal.trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.2));
    const foodHitGeo = disposal.trackGeo(new THREE.SphereGeometry(0.32, 8, 8));
    const foodHitMat = disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const fallbackMat = foodKindMats.get('berry')!;

    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.visible = false;
      const orb = new THREE.Mesh(foodOrbGeo, fallbackMat);
      const cube = new THREE.Mesh(foodCubeGeo, fallbackMat);
      const hit = new THREE.Mesh(foodHitGeo, foodHitMat);
      g.add(orb, cube, hit);
      foodBiteRoot.add(g);
      foodBitePool.push({ group: g, orb, cube, hit });
      interactables.push(g);
    }

    // 2. Curved Radar Control Console (Right)
    const radarGroup = new THREE.Group();
    radarGroup.position.set(RADAR_CONSOLE_POS.x, -1.02, -0.62);

    const desk = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.32, 0.85, 0.72)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 }))
    );
    desk.position.y = -0.22;
    desk.castShadow = true;
    desk.userData = { interactType: 'radar' } satisfies InteractiveUserData;

    const screenFrame = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.05, 0.56, 0.14)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 }))
    );
    screenFrame.position.set(0, 0.42, -0.15);
    screenFrame.rotation.x = -0.22;
    screenFrame.userData = { interactType: 'radar' } satisfies InteractiveUserData;

    const screenGlow = new THREE.Mesh(
      disposal.trackGeo(new THREE.CircleGeometry(0.22, 20)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.65,
        })
      )
    );
    screenGlow.position.set(-0.18, 0.42, -0.07);
    screenGlow.rotation.x = -0.22;

    radarSweepMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.025, 0.18, 0.02)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }))
    );
    radarSweepMesh.position.set(-0.18, 0.42, -0.055);
    radarSweepMesh.rotation.x = -0.22;

    // 4 colorful buttons
    const btnColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8];
    btnColors.forEach((col, idx) => {
      const btn = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12)),
        disposal.trackMat(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.3,
          })
        )
      );
      btn.position.set(-0.36 + idx * 0.24, 0.22, 0.16);
      btn.userData = { interactType: 'radar' } satisfies InteractiveUserData;
      radarGroup.add(btn);
      radarButtons.push(btn);
    });

    // Top mini radar dish
    radarDishGroup = new THREE.Group();
    radarDishGroup.position.set(0.32, 0.78, -0.18);
    const dishBowl = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.25 })
      )
    );
    dishBowl.rotation.x = Math.PI * 0.7;
    radarDishGroup.add(dishBowl);

    // Expanding radar pulse rings
    const ringGeo = disposal.trackGeo(new THREE.TorusGeometry(0.26, 0.025, 8, 24));
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        ringGeo,
        disposal.trackMat(
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0 })
        )
      );
      ring.position.set(0.32, 0.92, -0.18);
      ring.visible = false;
      radarGroup.add(ring);
      radarPulseRings.push(ring);
    }

    const radarHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.45, 1.5, 1.0)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    radarHit.position.y = 0.25;
    radarHit.userData = { interactType: 'radar' } satisfies InteractiveUserData;

    radarGroup.add(desk, screenFrame, screenGlow, radarSweepMesh, radarDishGroup, radarHit);
    mannedGroup.add(radarGroup);
    interactables.push(radarGroup);

    // 3. Panoramic Cupola Dome Window + Rotating 3D Earth + Aurora
    const cupolaGroup = new THREE.Group();
    cupolaGroup.position.set(CUPOLA_POS.x, CUPOLA_POS.y, -2.05);

    const frameMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.22 })
    );
    const cupolaGlowMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.55,
      })
    );

    const outerRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(1.22, 0.095, 12, 32)),
      frameMat
    );
    const glowRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(1.13, 0.03, 8, 32)),
      cupolaGlowMat
    );

    // Cupola cross struts
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8)),
        frameMat
      );
      strut.position.set(Math.cos(ang) * 0.8, Math.sin(ang) * 0.8, 0.06);
      strut.rotation.z = ang + Math.PI / 2;
      cupolaGroup.add(strut);
    }

    const innerHub = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.45, 0.035, 8, 20)),
      frameMat
    );
    innerHub.position.z = 0.09;

    const glassDome = new THREE.Mesh(
      disposal.trackGeo(new THREE.CircleGeometry(1.15, 28)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.14,
          roughness: 0.05,
        })
      )
    );
    glassDome.userData = { interactType: 'cupola' } satisfies InteractiveUserData;

    cupolaGroup.add(outerRing, glowRing, innerHub, glassDome);
    mannedGroup.add(cupolaGroup);
    interactables.push(cupolaGroup);

    // Gorgeous 3D Earth outside the Cupola
    earthTextures = createEarthSurfaceTextures();
    // Track all Earth textures for guaranteed disposal on dispose()
    disposal.trackTex(earthTextures.dayMap);
    disposal.trackTex(earthTextures.nightLightsMap);
    disposal.trackTex(earthTextures.cloudsMap);
    disposal.trackTex(earthTextures.seasonMaps.spring);
    disposal.trackTex(earthTextures.seasonMaps.autumn);
    disposal.trackTex(earthTextures.seasonMaps.winter);

    const earthHolder = new THREE.Group();
    earthHolder.position.set(0, -1.25, -5.85);

    earthMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(3.25, 36, 26)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: earthTextures.dayMap,
          roughness: 0.58,
          metalness: 0.05,
        })
      )
    );
    earthHolder.add(earthMesh);

    earthCloudsMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(3.32, 32, 22)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          map: earthTextures.cloudsMap,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          roughness: 0.85,
        })
      )
    );
    earthHolder.add(earthCloudsMesh);

    // Blue atmosphere rim
    const atmoMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(3.46, 28, 20)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.16,
          side: THREE.BackSide,
        })
      )
    );
    earthHolder.add(atmoMesh);

    // Polar Aurora ribbons
    const auroraColors = [0x34d399, 0x22d3ee, 0xa855f7];
    auroraColors.forEach((col, idx) => {
      const mat = disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
        })
      );
      auroraArcMats.push(mat);
      const ribbon = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(1.55 + idx * 0.22, 0.08, 8, 28, Math.PI * 0.85)),
        mat
      );
      ribbon.position.set(0, 2.55 - idx * 0.12, 1.3);
      ribbon.rotation.x = Math.PI * 0.42;
      ribbon.rotation.z = -0.35 + idx * 0.25;
      earthHolder.add(ribbon);
    });

    mannedGroup.add(earthHolder);
  }

  function buildCargoModule(root: THREE.Group): void {
    cargoGroup = new THREE.Group();
    cargoGroup.name = 'module-cargo';
    cargoGroup.visible = false;
    root.add(cargoGroup);

    // 1. 3 Color-Coded Magnetic Dock Bay Slots
    for (const crate of state.cargoCrates) {
      const pal = CRATE_COLORS[crate.id];
      const slotGroup = new THREE.Group();
      slotGroup.position.set(crate.slotX, crate.slotY - 0.34, -0.18);

      const pad = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.12, 18)),
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }))
      );
      pad.userData = { interactType: 'cargo-slot', crateId: crate.id } satisfies InteractiveUserData;

      const ringMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: pal.main,
          emissive: pal.emissive,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        })
      );
      slotRingMats.set(crate.id, ringMat);

      const ring = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.42, 0.045, 8, 22)),
        ringMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.07;

      slotGroup.add(pad, ring);
      cargoGroup.add(slotGroup);
    }

    // 2. 3 Floating Supply Cargo Crates
    for (const crate of state.cargoCrates) {
      const pal = CRATE_COLORS[crate.id];
      const cGroup = new THREE.Group();
      cGroup.position.set(crate.x, crate.y, 0.05);

      const body = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.54, 0.54, 0.54)),
        disposal.trackMat(
          new THREE.MeshStandardMaterial({ color: pal.main, roughness: 0.32 })
        )
      );
      body.castShadow = true;
      body.userData = { interactType: 'cargo-crate', crateId: crate.id } satisfies InteractiveUserData;

      const stripe = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.57, 0.12, 0.57)),
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }))
      );
      stripe.userData = { interactType: 'cargo-crate', crateId: crate.id } satisfies InteractiveUserData;

      // Distinct shape badge per color (accessibility!)
      const badgeGeo =
        crate.id === 'blue'
          ? disposal.trackGeo(new THREE.SphereGeometry(0.11, 12, 10))
          : crate.id === 'orange'
            ? disposal.trackGeo(new THREE.OctahedronGeometry(0.13, 0))
            : disposal.trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
      const badge = new THREE.Mesh(
        badgeGeo,
        disposal.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xfacc15,
            emissiveIntensity: 0.35,
          })
        )
      );
      badge.position.set(0, 0, 0.3);
      badge.userData = { interactType: 'cargo-crate', crateId: crate.id } satisfies InteractiveUserData;

      const crateHit = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.48, 10, 8)),
        disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
      );
      crateHit.userData = { interactType: 'cargo-crate', crateId: crate.id } satisfies InteractiveUserData;

      cGroup.add(body, stripe, badge, crateHit);
      cargoGroup.add(cGroup);
      crateGroups.set(crate.id, cGroup);
      interactables.push(cGroup);
    }

    // 3. Airlock Window Bay & Mini-Satellite Launch
    const airlockGroup = new THREE.Group();
    airlockGroup.position.set(AIRLOCK_POS.x, AIRLOCK_POS.y, -1.78);

    const bayFrame = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.82, 0.1, 12, 26)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32 }))
    );
    bayFrame.userData = { interactType: 'airlock' } satisfies InteractiveUserData;

    const irisMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.25 })
    );
    airlockIrisTop = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.28, 0.56, 0.08)),
      irisMat
    );
    airlockIrisTop.position.set(0, 0.28, 0.02);

    airlockIrisBottom = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.28, 0.56, 0.08)),
      irisMat
    );
    airlockIrisBottom.position.set(0, -0.28, 0.02);

    airlockButtonMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.7,
        roughness: 0.25,
      })
    );
    const launchBtn = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16)),
      airlockButtonMat
    );
    launchBtn.rotation.x = Math.PI / 2;
    launchBtn.position.set(-0.98, -0.45, 0.45);
    launchBtn.userData = { interactType: 'airlock' } satisfies InteractiveUserData;

    const airlockHit = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(1.05, 12, 10)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    airlockHit.position.set(-0.15, -0.1, 0.3);
    airlockHit.userData = { interactType: 'airlock' } satisfies InteractiveUserData;

    airlockGroup.add(bayFrame, airlockIrisTop, airlockIrisBottom, launchBtn, airlockHit);
    cargoGroup.add(airlockGroup);
    interactables.push(airlockGroup);

    // Cute 3D Gold-Foil Mini-Satellite
    miniSatelliteGroup = new THREE.Group();
    miniSatelliteGroup.position.set(AIRLOCK_POS.x, AIRLOCK_POS.y, -1.2);

    const satBody = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 8)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.24, metalness: 0.55 })
      )
    );
    satBody.rotation.z = Math.PI / 2;
    satBody.userData = { interactType: 'airlock' } satisfies InteractiveUserData;

    const satDish = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.2 })
      )
    );
    satDish.position.set(0, 0.24, 0);
    satDish.rotation.x = Math.PI;

    satBeaconMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      })
    );
    const beacon = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.055, 10, 8)),
      satBeaconMat
    );
    beacon.position.set(0, 0.32, 0);

    const buildWing = (side: -1 | 1): THREE.Group => {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.2, 0, 0);
      const panel = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.55, 0.24, 0.03)),
        disposal.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x2563eb,
            emissive: 0x1d4ed8,
            emissiveIntensity: 0.22,
            roughness: 0.22,
            metalness: 0.35,
          })
        )
      );
      panel.position.x = side * 0.32;
      const frame = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.58, 0.27, 0.02)),
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }))
      );
      frame.position.x = side * 0.32;
      wingPivot.add(frame, panel);
      return wingPivot;
    };

    satWingLeft = buildWing(-1);
    satWingRight = buildWing(1);
    miniSatelliteGroup.add(satBody, satDish, beacon, satWingLeft, satWingRight);
    cargoGroup.add(miniSatelliteGroup);
    interactables.push(miniSatelliteGroup);
  }

  function syncFoodBiteMeshes(): void {
    if (!foodBiteRoot) return;
    for (let i = 0; i < foodBitePool.length; i++) {
      const slot = foodBitePool[i];
      const bite = state.foodBites[i];
      if (!bite || bite.caught) {
        slot.group.visible = false;
        continue;
      }
      const isRound = bite.kind === 'berry' || bite.kind === 'juice-drop';
      const mat = foodKindMats.get(bite.kind) ?? foodKindMats.get('berry')!;
      slot.orb.visible = isRound;
      slot.cube.visible = !isRound;
      slot.orb.material = mat;
      slot.cube.material = mat;

      const ud: InteractiveUserData = { interactType: 'food-bite', biteId: bite.id };
      slot.orb.userData = ud;
      slot.cube.userData = ud;
      slot.hit.userData = ud;

      slot.group.visible = true;
      slot.group.position.set(bite.x, bite.y, 0.18);
      slot.group.rotation.set(bite.spin * 0.6, bite.spin, 0);
    }
  }

  function pushHudSnapshot(): void {
    const ctx = ctxRef;
    if (!ctx) return;

    const progress = ctx.getProgress();
    const spaceStarsEarned = [
      'space-core-routine',
      'space-manned-work',
      'space-cargo-mission',
      'exp-water-bubbles',
      'exp-floating-food',
      'exp-cupola-earth',
    ].filter((id) => progress.earnedStarIds.includes(id)).length;

    const modeTabs: DiscoveryHudButton[] = [
      {
        id: 'mod-core',
        icon: '🛸',
        labelId: 'Kabin Inti',
        labelEn: 'Core Cabin',
        active: state.activeModule === 'core',
        accent: '#0EA5E9',
        badge:
          state.coreDidSleep && state.coreDidExercise && state.earnedStarIds.includes('exp-water-bubbles')
            ? '✓'
            : undefined,
      },
      {
        id: 'mod-manned',
        icon: '👩‍🚀',
        labelId: 'Kapsul Astronot',
        labelEn: 'Manned',
        active: state.activeModule === 'manned',
        accent: '#6366F1',
        badge:
          state.mannedDidEat && state.mannedDidRadar && state.cupolaViewed ? '✓' : undefined,
      },
      {
        id: 'mod-cargo',
        icon: '📦',
        labelId: 'Kapsul Kargo',
        labelEn: 'Cargo',
        active: state.activeModule === 'cargo',
        accent: '#14B8A6',
        badge: state.cargoUnloaded && state.satelliteLaunched ? '✓' : undefined,
      },
    ];

    let trayItems: DiscoveryHudButton[] = [];
    let hintText: { id: string; en: string } | null = null;

    if (state.activeModule === 'core') {
      const giantReady = hasGiantWaterBubble(state);
      trayItems = [
        {
          id: 'act-sleep',
          icon: '🛏️',
          labelId: 'Tidur',
          labelEn: 'Sleep',
          active: state.astronaut.activity === 'sleep',
          accent: '#0EA5E9',
          badge: state.coreDidSleep ? '✓' : undefined,
        },
        {
          id: 'act-treadmill',
          icon: '🏃',
          labelId: 'Lari',
          labelEn: 'Treadmill',
          active: state.astronaut.activity === 'treadmill',
          accent: '#F97316',
          badge: state.coreDidExercise ? '✓' : undefined,
        },
        {
          id: 'act-water-pouch',
          icon: '💧',
          labelId: 'Bola Air',
          labelEn: 'Water Ball',
          accent: '#38BDF8',
          pulse: state.waterBubbles.length === 0 && !state.earnedStarIds.includes('exp-water-bubbles'),
        },
        giantReady
          ? {
              id: 'act-water-slurp',
              icon: '🥤',
              labelId: 'Minum!',
              labelEn: 'Slurp!',
              accent: '#22C55E',
              pulse: true,
            }
          : {
              id: 'act-water-merge',
              icon: '🫧',
              labelId: 'Satukan!',
              labelEn: 'Merge!',
              accent: '#06B6D4',
              disabled: state.waterBubbles.length < 2,
              pulse: state.waterBubbles.length >= 2,
            },
      ];

      if (state.waterBubbles.length >= 2 && !giantReady) {
        hintText = {
          id: 'Seret bola air agar menyatu jadi bola raksasa!',
          en: 'Drag water spheres together to merge into a giant orb!',
        };
      } else if (!state.coreDidSleep || !state.coreDidExercise) {
        hintText = {
          id: 'Ketuk kabin untuk melayang ke kantung tidur dan treadmill.',
          en: 'Tap anywhere to float into the sleep bag and treadmill.',
        };
      } else {
        hintText = {
          id: 'Pencet kantung air untuk eksperimen bola air zero-G!',
          en: 'Tap the water pouch to try the zero-G water bubble experiment!',
        };
      }
    } else if (state.activeModule === 'manned') {
      const activeBites = state.foodBites.filter((f) => !f.caught).length;
      trayItems = [
        {
          id: 'act-food-pouch',
          icon: '🍪',
          labelId: 'Camilan',
          labelEn: 'Space Snack',
          accent: '#F59E0B',
          badge: `${Math.min(3, state.foodCaughtCount)}/3`,
          pulse: !state.mannedDidEat && activeBites === 0,
        },
        {
          id: 'act-radar',
          icon: '📡',
          labelId: 'Radar',
          labelEn: 'Radar',
          accent: '#6366F1',
          active: state.radarPingTimer > 0,
          badge: state.mannedDidRadar ? '✓' : undefined,
        },
        {
          id: 'act-cupola',
          icon: state.cupolaZoomed ? '🔙' : '🌍',
          labelId: state.cupolaZoomed ? 'Kembali' : 'Cupola',
          labelEn: state.cupolaZoomed ? 'Back' : 'Cupola',
          accent: '#22C55E',
          active: state.cupolaZoomed,
          badge: state.cupolaViewed ? '✓' : undefined,
        },
      ];

      if (state.cupolaZoomed) {
        hintText = {
          id: 'Lihat Bumi berputar dan cahaya aurora dari jendela Cupola!',
          en: 'Watch spinning Earth and glowing aurora through the Cupola!',
        };
      } else if (!state.mannedDidEat) {
        hintText = {
          id: 'Tangkap 3 camilan yang melayang di nol gravitasi!',
          en: 'Catch 3 floating space snacks in zero gravity!',
        };
      } else {
        hintText = {
          id: 'Tekan konsol radar dan intip Bumi lewat jendela Cupola.',
          en: 'Tap the radar console and peek at Earth from the Cupola.',
        };
      }
    } else {
      const dockedCount = state.cargoCrates.filter((c) => c.docked).length;
      trayItems = [
        {
          id: 'act-dock-cargo',
          icon: '🧲',
          labelId: 'Parkir Kargo',
          labelEn: 'Dock Cargo',
          accent: '#14B8A6',
          badge: `${dockedCount}/3`,
          disabled: state.cargoUnloaded,
          pulse: !state.cargoUnloaded,
        },
        {
          id: 'act-launch-sat',
          icon: '🛰️',
          labelId: 'Luncur Satelit',
          labelEn: 'Launch Sat',
          accent: '#F59E0B',
          badge: state.satelliteLaunched ? '✓' : undefined,
          pulse: !state.satelliteLaunched,
        },
      ];
      if (state.cargoUnloaded && state.satelliteLaunched) {
        trayItems.push({
          id: 'act-reset-cargo',
          icon: '🔄',
          labelId: 'Ulangi',
          labelEn: 'Replay',
          accent: '#64748B',
        });
      }

      if (!state.cargoUnloaded) {
        hintText = {
          id: 'Seret peti kargo ke slot magnet warna yang cocok!',
          en: 'Drag supply crates into their matching glowing magnetic bays!',
        };
      } else if (!state.satelliteLaunched) {
        hintText = {
          id: 'Tekan tombol pintu udara untuk meluncurkan satelit mini!',
          en: 'Tap the airlock button to launch the mini-satellite!',
        };
      } else {
        hintText = {
          id: 'Misi kargo selesai! Satelit membuka sayap suryanya di orbit.',
          en: 'Cargo mission complete! Watch the solar wings unfold in space.',
        };
      }
    }

    const hudKey = JSON.stringify({
      mod: state.activeModule,
      stars: spaceStarsEarned,
      act: state.astronaut.activity,
      sleep: state.coreDidSleep,
      ex: state.coreDidExercise,
      wb: state.waterBubbles.length,
      giant: hasGiantWaterBubble(state),
      fc: state.foodCaughtCount,
      fb: state.foodBites.filter((b) => !b.caught).length,
      rad: state.mannedDidRadar,
      radOn: state.radarPingTimer > 0,
      cup: state.cupolaViewed,
      cupZ: state.cupolaZoomed,
      dk: state.cargoCrates.filter((c) => c.docked).length,
      sat: state.satelliteLaunched,
    });

    if (!hudDirty && hudKey === lastHudSyncKey) return;
    hudDirty = false;
    lastHudSyncKey = hudKey;

    const hud: DiscoveryHudState = {
      zoneId: 'space-station',
      modeTabs,
      trayItems,
      statusPill: {
        icon: '🚀',
        labelId: 'Bintang Angkasa',
        labelEn: 'Space Stars',
        progress: spaceStarsEarned,
        max: 6,
        accent: '#0EA5E9',
      },
      hintText,
    };
    ctx.updateHud(hud);
  }

  function handleModuleSwitch(target: SpaceModuleId, fromHatchDir?: 'prev' | 'next'): void {
    const ctx = ctxRef;
    const changed = fromHatchDir
      ? (stepAdjacentModule(state, fromHatchDir), true)
      : switchModule(state, target);

    if (!changed) return;

    activePointerMode = null;
    cabinTransitionOffset = fromHatchDir === 'next' ? 0.65 : fromHatchDir === 'prev' ? -0.65 : 0.35;
    hatchSpinTimer = 0.6;
    ctx?.audio.playHatchWhoosh();
    updateCameraTarget();
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleWaterBubbleSpawn(): void {
    if (state.activeModule !== 'core') {
      handleModuleSwitch('core');
    }
    dispenseWaterBubbles(state, 7);
    syncVisualState(0, 0);
    ctxRef?.audio.playPop();
    if (particles) {
      tempBurstPos.set(WATER_POUCH_POS.x, WATER_POUCH_POS.y - 0.3, 0.2);
      particles.spawnBurst(tempBurstPos, 10, [0x38bdf8, 0x7dd3fc, 0xffffff], 'water');
    }
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleWaterMergeNudge(): void {
    if (state.waterBubbles.length < 2) {
      handleWaterBubbleSpawn();
      return;
    }
    attractBubblesTogether(state, 3.0);
    ctxRef?.audio.playUiTap();
    hudDirty = true;
  }

  function handleWaterSlurp(): void {
    const res = slurpGiantBubble(state);
    if (res.slurped) {
      ctxRef?.audio.playBubbleMerge();
      ctxRef?.audio.playChew();
      celebrateMoodTimer = 1.4;
      miniBot?.celebrate();
      if (particles) {
        tempBurstPos.set(state.astronaut.x, state.astronaut.y + 0.15, 0.4);
        particles.spawnBurst(tempBurstPos, 16, [0x38bdf8, 0xbae6fd, 0xfef08a], 'water');
      }
      syncEarnedStars(res.newlyEarnedStars);
      hudDirty = true;
      pushHudSnapshot();
    }
  }

  function handleSleepTrigger(): void {
    const stars = activateSleepBag(state);
    ctxRef?.audio.playSleepLullaby();
    if (particles) {
      tempBurstPos.set(SLEEP_BAG_POS.x, SLEEP_BAG_POS.y + 0.45, 0.2);
      particles.spawnBurst(tempBurstPos, 10, [0xc4b5fd, 0xfef08a, 0x7dd3fc], 'sparkle');
    }
    syncEarnedStars(stars);
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleTreadmillTrigger(): void {
    const stars = activateTreadmill(state);
    ctxRef?.audio.playSnap();
    if (particles) {
      tempBurstPos.set(TREADMILL_POS.x, TREADMILL_POS.y - 0.15, 0.25);
      particles.spawnBurst(tempBurstPos, 12, [0xfb923c, 0xfacc15, 0x38bdf8], 'sparkle');
    }
    syncEarnedStars(stars);
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleFoodSpawn(): void {
    if (state.activeModule !== 'manned') {
      handleModuleSwitch('manned');
    }
    dispenseSpaceFood(state);
    syncFoodBiteMeshes();
    ctxRef?.audio.playPop();
    if (particles) {
      tempBurstPos.set(FOOD_POUCH_POS.x + 0.3, FOOD_POUCH_POS.y, 0.2);
      particles.spawnBurst(tempBurstPos, 10, [0xfbbf24, 0xf97316, 0xfef08a], 'sparkle');
    }
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleRadarTrigger(): void {
    const stars = activateRadarConsole(state);
    ctxRef?.audio.playSnap();
    if (particles) {
      tempBurstPos.set(RADAR_CONSOLE_POS.x + 0.2, 0.1, -0.35);
      particles.spawnBurst(tempBurstPos, 12, [0x34d399, 0x38bdf8, 0xfef08a], 'sparkle');
    }
    syncEarnedStars(stars);
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleCupolaToggle(forceZoom?: boolean): void {
    const shouldZoom = forceZoom !== undefined ? forceZoom : !state.cupolaZoomed;
    if (shouldZoom) {
      const res = activateCupolaView(state);
      ctxRef?.audio.playUiTap();
      syncEarnedStars(res.newlyEarnedStars);
    } else {
      exitCupolaView(state);
      ctxRef?.audio.playUiTap();
    }
    updateCameraTarget();
    hudDirty = true;
    pushHudSnapshot();
  }

  function handleSatelliteLaunch(): void {
    const res = launchMiniSatellite(state);
    ctxRef?.audio.playHatchWhoosh();
    if (particles) {
      tempBurstPos.set(AIRLOCK_POS.x, AIRLOCK_POS.y, -0.8);
      particles.spawnBurst(tempBurstPos, 18, [0xfbbf24, 0x38bdf8, 0x34d399], 'sparkle');
    }
    syncEarnedStars(res.newlyEarnedStars);
    hudDirty = true;
    pushHudSnapshot();
  }

  function projectToCabinPlane(ev: DiscoveryPointerEvent): { x: number; y: number } | null {
    if (!cameraRef) return null;
    setRaycasterFromEvent(raycaster, ev, cameraRef);
    const hit = raycaster.ray.intersectPlane(cabinPlane, tempPlaneHit);
    if (!hit) return null;
    return { x: hit.x, y: hit.y };
  }

  function findInteractiveData(obj: THREE.Object3D | null): InteractiveUserData | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const ud = cur.userData as InteractiveUserData | undefined;
      if (ud && ud.interactType) return ud;
      cur = cur.parent;
    }
    return null;
  }

  function syncVisualState(dt: number, elapsed: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));

    // Toggle visible module group
    if (coreGroup) coreGroup.visible = state.activeModule === 'core';
    if (mannedGroup) mannedGroup.visible = state.activeModule === 'manned';
    if (cargoGroup) cargoGroup.visible = state.activeModule === 'cargo';

    // Hide central portholes in Manned so the panoramic Cupola sits cleanly at center
    if (leftPorthole) leftPorthole.visible = state.activeModule !== 'manned';
    if (rightPorthole) rightPorthole.visible = state.activeModule !== 'manned';

    // Gentle cabin slide-in damping on hatch switch
    if (stationGroup) {
      cabinTransitionOffset *= Math.exp(-8 * safeDt);
      stationGroup.position.x = cabinTransitionOffset;
    }

    // Sky dome subtle drift
    if (skyDomeMesh) {
      skyDomeMesh.rotation.y = elapsed * 0.015;
    }

    // Cabin interior lighting (dim gently to cozy starlight while sleeping)
    const isSleeping = state.activeModule === 'core' && state.astronaut.activity === 'sleep';
    if (cabinInteriorLight) {
      const targetIntensity = isSleeping ? 0.62 : 1.35;
      cabinInteriorLight.intensity += (targetIntensity - cabinInteriorLight.intensity) * 0.12;
      cabinInteriorLight.color.setHex(isSleeping ? 0xa5b4fc : 0xffffff);
    }
    if (lights) {
      const targetHemi = isSleeping ? 0.45 : 1.08;
      lights.hemi.intensity += (targetHemi - lights.hemi.intensity) * 0.1;
    }

    // Hatch ring colors match adjacent module accents
    const modIdx = SPACE_MODULES_ORDER.indexOf(state.activeModule);
    const prevMod =
      SPACE_MODULES_ORDER[(modIdx - 1 + SPACE_MODULES_ORDER.length) % SPACE_MODULES_ORDER.length];
    const nextMod = SPACE_MODULES_ORDER[(modIdx + 1) % SPACE_MODULES_ORDER.length];
    if (leftHatchRingMat) {
      leftHatchRingMat.color.setHex(MODULE_ACCENTS[prevMod]);
      leftHatchRingMat.emissive.setHex(MODULE_ACCENTS[prevMod]);
      leftHatchRingMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 3.2) * 0.2;
    }
    if (rightHatchRingMat) {
      rightHatchRingMat.color.setHex(MODULE_ACCENTS[nextMod]);
      rightHatchRingMat.emissive.setHex(MODULE_ACCENTS[nextMod]);
      rightHatchRingMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 3.2 + 1.2) * 0.2;
    }

    if (hatchSpinTimer > 0) {
      hatchSpinTimer = Math.max(0, hatchSpinTimer - safeDt);
      if (leftHatchWheel) leftHatchWheel.rotation.z += safeDt * 7;
      if (rightHatchWheel) rightHatchWheel.rotation.z -= safeDt * 7;
    }

    // Update Astronaut position, orientation & animation
    if (avatarHolder && avatarRig) {
      avatarHolder.position.set(state.astronaut.x, state.astronaut.y, 0.22);
      avatarHolder.rotation.z = state.astronaut.tilt;
      const targetYaw = state.astronaut.facing * 0.24;
      avatarHolder.rotation.y += (targetYaw - avatarHolder.rotation.y) * Math.min(1, safeDt * 8);

      if (celebrateMoodTimer > 0) {
        celebrateMoodTimer = Math.max(0, celebrateMoodTimer - safeDt);
        avatarRig.setMood('excited');
      } else if (isSleeping) {
        avatarRig.setMood('sleepy');
      } else if (state.astronaut.chewTimer > 0) {
        avatarRig.setMood('chew');
      } else if (state.astronaut.activity === 'treadmill') {
        avatarRig.setMood('excited');
      } else {
        avatarRig.setMood('happy');
      }

      if (isSleeping) {
        avatarRig.animateIdle(elapsed * 0.7);
      } else if (state.astronaut.activity === 'treadmill') {
        avatarRig.animateRun(elapsed);
      } else {
        avatarRig.animateFloat(elapsed);
      }

      // Puff thruster visual feedback while propelling
      if (state.astronaut.thrusterTime > 0) {
        thrusterFxCooldown -= safeDt;
        if (thrusterFxCooldown <= 0 && particles) {
          thrusterFxCooldown = 0.085;
          tempBurstPos.set(
            state.astronaut.x - state.astronaut.facing * 0.24,
            state.astronaut.y + 0.02,
            0.05
          );
          particles.spawnBurst(tempBurstPos, 2, [0xe0f2fe, 0x7dd3fc, 0xffffff], 'water');
        }
      }
    }

    // Mini-Bot companion floats smoothly beside astronaut inside cabin bounds
    if (miniBot) {
      const botOffsetX = state.astronaut.x > 1.4 ? -1.05 : 1.05;
      const botTargetX = Math.max(CABIN_BOUNDS.minX + 0.4, Math.min(CABIN_BOUNDS.maxX - 0.4, state.astronaut.x + botOffsetX));
      const botTargetY = Math.max(CABIN_BOUNDS.minY + 0.4, Math.min(CABIN_BOUNDS.maxY - 0.2, state.astronaut.y + 0.48));
      tempBotTarget.set(botTargetX, botTargetY, -0.05);
      miniBot.update(elapsed, tempBotTarget);
    }

    // Module-specific visual sync
    if (state.activeModule === 'core') {
      // Sleep bag straps close & Zzz orbs float when sleeping
      const strapTargetX = isSleeping ? 0.22 : 0.44;
      const strapTargetRot = isSleeping ? 0 : 0.45;
      if (sleepStrapLeft) {
        sleepStrapLeft.position.x += (-strapTargetX - sleepStrapLeft.position.x) * 0.14;
        sleepStrapLeft.rotation.z += (strapTargetRot - sleepStrapLeft.rotation.z) * 0.14;
      }
      if (sleepStrapRight) {
        sleepStrapRight.position.x += (strapTargetX - sleepStrapRight.position.x) * 0.14;
        sleepStrapRight.rotation.z += (-strapTargetRot - sleepStrapRight.rotation.z) * 0.14;
      }
      if (sleepNightLightMat) {
        sleepNightLightMat.emissiveIntensity = isSleeping
          ? 0.9 + Math.sin(elapsed * 2.5) * 0.2
          : 0.35;
      }
      sleepZzzOrbs.forEach((orb, idx) => {
        orb.visible = isSleeping;
        if (isSleeping) {
          const cycle = (elapsed * 0.55 + idx * 0.33) % 1;
          orb.position.set(0.25 + Math.sin(cycle * Math.PI * 2) * 0.14, 0.5 + cycle * 1.15, 0.35);
          orb.scale.setScalar(0.6 + Math.sin(cycle * Math.PI) * 0.55);
        }
      });

      // Treadmill scrolling belt & bungee straps
      const isRunning = state.astronaut.activity === 'treadmill';
      if (treadmillBeltMat && treadmillBeltMat.map && isRunning) {
        treadmillBeltMat.map.offset.x -= safeDt * 1.6;
      }
      for (const strap of [bungeeStrapLeft, bungeeStrapRight]) {
        if (!strap) continue;
        strap.scale.y = isRunning ? 1 + Math.sin(elapsed * 12) * 0.1 : 0.85;
        strap.rotation.z = isRunning ? 0.28 + Math.sin(elapsed * 10) * 0.08 : 0.08;
      }

      if (waterPouchGroup) {
        waterPouchGroup.position.y = WATER_POUCH_POS.y + Math.sin(elapsed * 2.2) * 0.06;
        waterPouchGroup.rotation.z = Math.sin(elapsed * 1.5) * 0.08;
      }

      // Glossy Water Spheres with squash-and-stretch merge wobble
      for (let i = 0; i < MAX_BUBBLE_MESHES; i++) {
        const mesh = bubbleMeshes[i];
        const bubble = state.waterBubbles[i];
        if (!bubble) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.position.set(bubble.x, bubble.y, bubble.z + 0.18);
        const wobbleAmp = Math.sin(elapsed * 18) * 0.26 * bubble.wobble;
        mesh.scale.set(
          bubble.radius * (1 + wobbleAmp),
          bubble.radius * (1 - wobbleAmp * 0.85),
          bubble.radius * (1 + wobbleAmp * 0.45)
        );
        mesh.children.forEach((child) => {
          child.userData = {
            interactType: 'water-bubble',
            bubbleId: bubble.id,
          } satisfies InteractiveUserData;
        });
      }
    } else if (state.activeModule === 'manned') {
      if (foodPouchGroup) {
        foodPouchGroup.position.y = FOOD_POUCH_POS.y + Math.sin(elapsed * 2.0) * 0.06;
        foodPouchGroup.rotation.z = Math.cos(elapsed * 1.6) * 0.07;
      }
      syncFoodBiteMeshes();

      // Radar sweep & expanding pulse rings
      if (radarSweepMesh) {
        radarSweepMesh.rotation.z = -elapsed * (state.radarPingTimer > 0 ? 5.5 : 1.6);
      }
      if (radarDishGroup) {
        radarDishGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.45;
      }
      radarButtons.forEach((btn, idx) => {
        btn.position.y =
          state.radarPingTimer > 0 ? 0.22 + Math.abs(Math.sin(elapsed * 8 + idx)) * 0.035 : 0.22;
      });
      radarPulseRings.forEach((ring, idx) => {
        if (state.radarPingTimer > 0) {
          ring.visible = true;
          const p = (elapsed * 0.9 + idx * 0.33) % 1;
          ring.position.set(0.32, 0.95 + p * 1.15, -0.18 - p * 0.5);
          ring.scale.setScalar(0.7 + p * 2.4);
          ring.rotation.x = Math.PI * 0.35;
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, (1 - p) * 0.85);
        } else {
          ring.visible = false;
        }
      });

      // Rotating 3D Earth + Clouds + Aurora outside Cupola
      if (earthMesh) {
        earthMesh.rotation.y = elapsed * 0.14;
      }
      if (earthCloudsMesh) {
        earthCloudsMesh.rotation.y = elapsed * 0.185;
      }
      const auroraIntensity = state.cupolaAuroraTimer > 0 ? 0.72 : 0.24;
      auroraArcMats.forEach((mat, idx) => {
        mat.opacity = auroraIntensity * (0.75 + Math.sin(elapsed * 3.0 + idx * 1.1) * 0.25);
      });
    } else if (state.activeModule === 'cargo') {
      // Cargo crates & slot glow
      for (const crate of state.cargoCrates) {
        const g = crateGroups.get(crate.id);
        if (g) {
          g.position.set(crate.x, crate.y, crate.docked ? -0.14 : 0.1);
          g.rotation.y = crate.docked ? 0 : Math.sin(elapsed * 1.5 + crate.slotX) * 0.18;
          g.rotation.z = crate.docked ? 0 : Math.cos(elapsed * 1.2 + crate.slotX) * 0.1;
        }
        const ringMat = slotRingMats.get(crate.id);
        if (ringMat) {
          ringMat.emissiveIntensity = crate.docked
            ? 1.0
            : 0.45 + Math.sin(elapsed * 3.5) * 0.25;
        }
      }

      // Airlock iris & Mini-Satellite unfolding solar wings
      const p = state.satelliteLaunched ? state.satelliteLaunchProgress : 0;
      const irisOpen = state.satelliteLaunched ? Math.min(1, p * 3.5) : 0;
      if (airlockIrisTop) airlockIrisTop.position.y = 0.28 + irisOpen * 0.42;
      if (airlockIrisBottom) airlockIrisBottom.position.y = -0.28 - irisOpen * 0.42;
      if (airlockButtonMat) {
        airlockButtonMat.emissiveIntensity = state.satelliteLaunched
          ? 0.25
          : 0.6 + Math.sin(elapsed * 4) * 0.28;
      }

      if (miniSatelliteGroup) {
        if (!state.satelliteLaunched) {
          miniSatelliteGroup.position.set(
            AIRLOCK_POS.x,
            AIRLOCK_POS.y + Math.sin(elapsed * 2.2) * 0.05,
            -1.15
          );
          miniSatelliteGroup.rotation.set(0.15, Math.sin(elapsed * 0.9) * 0.25, 0);
          miniSatelliteGroup.scale.setScalar(1);
        } else {
          const ease = 1 - Math.pow(1 - p, 2);
          miniSatelliteGroup.position.set(
            AIRLOCK_POS.x + ease * 0.6,
            AIRLOCK_POS.y + Math.sin(ease * Math.PI) * 0.55 + ease * 0.45,
            -1.15 - ease * 4.8
          );
          miniSatelliteGroup.rotation.set(0.25, elapsed * 1.1, Math.sin(elapsed * 1.6) * 0.15);
          miniSatelliteGroup.scale.setScalar(1 - ease * 0.25);
        }
      }

      const wingOpen = state.satelliteLaunched ? Math.min(1, p * 2.2) : 0;
      const wingAngle = (1 - wingOpen) * (Math.PI * 0.44);
      if (satWingLeft) satWingLeft.rotation.y = wingAngle;
      if (satWingRight) satWingRight.rotation.y = -wingAngle;
      if (satBeaconMat) {
        satBeaconMat.emissiveIntensity = 0.45 + Math.abs(Math.sin(elapsed * 5)) * 0.75;
      }
    }
  }

  return {
    id: 'space-station',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;
      isPortraitMode = ctx.isPortrait();

      state = createSpaceStationState();
      // Mirror any previously earned Space Station stars into local logic state
      const existingProgress = ctx.getProgress();
      for (const sid of existingProgress.earnedStarIds) {
        if (sid.startsWith('space-') || sid.startsWith('exp-')) {
          if (!state.earnedStarIds.includes(sid)) {
            state.earnedStarIds.push(sid);
          }
        }
      }

      cameraRig = new SmartCameraRig();
      lights = createStandardStudioLights(scene, disposal, 'space');
      particles = new BurstParticleSystem(scene, disposal);

      stationGroup = new THREE.Group();
      stationGroup.name = 'space-station-root';
      scene.add(stationGroup);

      buildCabinShell(stationGroup);
      buildCoreModule(stationGroup);
      buildMannedModule(stationGroup);
      buildCargoModule(stationGroup);
      rebuildAvatarIfNeeded(existingProgress);

      updateCameraTarget(true);
      if (cameraRef) {
        cameraRig.update(cameraRef, 0.016);
      }

      hudDirty = true;
      pushHudSnapshot();
    },

    update(dt, elapsed) {
      if (!sceneRef || !cameraRef || !cameraRig) return;

      const stepEvents = stepSpaceStation(state, dt);

      if (stepEvents.enteredActivity === 'sleep') {
        ctxRef?.audio.playSleepLullaby();
      } else if (stepEvents.enteredActivity === 'treadmill') {
        ctxRef?.audio.playSnap();
      }

      if (stepEvents.mergedBubbles.length > 0) {
        ctxRef?.audio.playBubbleMerge();
        if (particles) {
          for (const ev of stepEvents.mergedBubbles) {
            tempBurstPos.set(ev.x, ev.y, 0.25);
            particles.spawnBurst(tempBurstPos, 8, [0x67e8f9, 0x38bdf8, 0xffffff], 'water');
          }
        }
        if (activePointerMode && activePointerMode.kind === 'bubble') {
          for (const ev of stepEvents.mergedBubbles) {
            if (ev.absorbedId === activePointerMode.id) {
              activePointerMode.id = ev.survivorId;
            }
          }
        }
      }

      if (stepEvents.caughtFoodBiteIds.length > 0) {
        ctxRef?.audio.playChew();
        if (particles) {
          tempBurstPos.set(state.astronaut.x, state.astronaut.y + 0.2, 0.35);
          particles.spawnBurst(tempBurstPos, 10, [0xfbbf24, 0xfef08a, 0x34d399], 'sparkle');
        }
      }

      if (stepEvents.dockedCrateIds.length > 0) {
        ctxRef?.audio.playSnap();
        if (particles) {
          for (const cid of stepEvents.dockedCrateIds) {
            const c = state.cargoCrates.find((cr) => cr.id === cid);
            if (c) {
              tempBurstPos.set(c.slotX, c.slotY, 0.2);
              particles.spawnBurst(tempBurstPos, 12, [CRATE_COLORS[cid].main, 0xffffff], 'sparkle');
            }
          }
        }
      }

      if (stepEvents.newlyEarnedStars.length > 0) {
        syncEarnedStars(stepEvents.newlyEarnedStars);
      }

      if (thrusterAudioCooldown > 0) {
        thrusterAudioCooldown = Math.max(0, thrusterAudioCooldown - dt);
      }

      syncVisualState(dt, elapsed);
      particles?.update(dt);
      cameraRig.update(cameraRef, dt);
      pushHudSnapshot();
    },

    onResize(_width, _height, isPortrait) {
      isPortraitMode = isPortrait;
      updateCameraTarget();
    },

    onPointerDown(ev) {
      if (!cameraRef || !ctxRef) return;
      pointerDownX = ev.clientX;
      pointerDownY = ev.clientY;

      // While zoomed into Cupola, tapping anywhere smoothly exits back to cabin or peeks
      if (state.activeModule === 'manned' && state.cupolaZoomed) {
        activePointerMode = { kind: 'peek' };
        return;
      }

      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(interactables, true);

      for (const hit of hits) {
        // Only match objects inside currently visible module or shared cabin
        let visible = true;
        let p: THREE.Object3D | null = hit.object;
        while (p) {
          if (!p.visible) {
            visible = false;
            break;
          }
          p = p.parent;
        }
        if (!visible) continue;

        const ud = findInteractiveData(hit.object);
        if (!ud) continue;

        if (ud.interactType === 'hatch' && ud.direction) {
          handleModuleSwitch(state.activeModule, ud.direction);
          return;
        }
        if (ud.interactType === 'sleep-bag') {
          handleSleepTrigger();
          return;
        }
        if (ud.interactType === 'treadmill') {
          handleTreadmillTrigger();
          return;
        }
        if (ud.interactType === 'water-pouch') {
          handleWaterBubbleSpawn();
          return;
        }
        if (ud.interactType === 'water-bubble' && ud.bubbleId !== undefined) {
          const planePt = projectToCabinPlane(ev);
          activePointerMode = {
            kind: 'bubble',
            id: ud.bubbleId,
            moved: false,
            lastX: planePt?.x ?? 0,
            lastY: planePt?.y ?? 0,
          };
          return;
        }
        if (ud.interactType === 'food-pouch') {
          handleFoodSpawn();
          return;
        }
        if (ud.interactType === 'food-bite' && ud.biteId !== undefined) {
          const res = catchFoodBite(state, ud.biteId);
          if (res.caught) {
            const bite = state.foodBites.find((b) => b.id === ud.biteId);
            if (bite) {
              setAstronautFloatTarget(state, bite.x, bite.y);
              if (particles) {
                tempBurstPos.set(bite.x, bite.y, 0.25);
                particles.spawnBurst(tempBurstPos, 10, [0xfbbf24, 0xfef08a, 0x38bdf8], 'sparkle');
              }
            }
            ctxRef.audio.playChew();
            syncEarnedStars(res.newlyEarnedStars);
            hudDirty = true;
            pushHudSnapshot();
          }
          return;
        }
        if (ud.interactType === 'radar') {
          handleRadarTrigger();
          return;
        }
        if (ud.interactType === 'cupola') {
          handleCupolaToggle(true);
          return;
        }
        if (ud.interactType === 'cargo-crate' && ud.crateId) {
          const crate = state.cargoCrates.find((c) => c.id === ud.crateId);
          if (crate && !crate.docked) {
            crate.dragging = true;
            crate.autoDocking = false;
            activePointerMode = { kind: 'crate', id: ud.crateId, moved: false };
          }
          return;
        }
        if (ud.interactType === 'airlock') {
          handleSatelliteLaunch();
          return;
        }
        if (ud.interactType === 'avatar') {
          if (state.activeModule === 'core' && hasGiantWaterBubble(state)) {
            handleWaterSlurp();
            return;
          }
        }
      }

      // Check if tap/drag started inside the cabin interior -> zero-G float control!
      const cabinHit = projectToCabinPlane(ev);
      if (
        cabinHit &&
        Math.abs(cabinHit.x) <= 3.35 &&
        cabinHit.y >= -1.75 &&
        cabinHit.y <= 1.75
      ) {
        activePointerMode = { kind: 'float' };
        setAstronautFloatTarget(state, cabinHit.x, cabinHit.y);
        if (thrusterAudioCooldown <= 0) {
          thrusterAudioCooldown = 0.28;
          ctxRef.audio.playThruster();
        }
      } else {
        activePointerMode = { kind: 'peek' };
      }
    },

    onPointerMove(ev) {
      if (!activePointerMode || !cameraRig) return;

      if (activePointerMode.kind === 'peek') {
        cameraRig.applyPeekDelta(ev.dx * 0.005, ev.dy * 0.005);
        return;
      }

      const pt = projectToCabinPlane(ev);
      if (!pt) return;

      if (activePointerMode.kind === 'float') {
        setAstronautFloatTarget(state, pt.x, pt.y);
        return;
      }

      if (activePointerMode.kind === 'bubble') {
        const moveDist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
        if (moveDist > 6) {
          activePointerMode.moved = true;
        }
        const bubbleId = activePointerMode.id;
        const bubble = state.waterBubbles.find((b) => b.id === bubbleId);
        if (bubble) {
          const dx = pt.x - activePointerMode.lastX;
          const dy = pt.y - activePointerMode.lastY;
          bubble.x = Math.max(CABIN_BOUNDS.minX + bubble.radius, Math.min(CABIN_BOUNDS.maxX - bubble.radius, pt.x));
          bubble.y = Math.max(CABIN_BOUNDS.minY + bubble.radius, Math.min(CABIN_BOUNDS.maxY - bubble.radius, pt.y));
          bubble.vx = Math.max(-3.5, Math.min(3.5, dx * 24));
          bubble.vy = Math.max(-3.5, Math.min(3.5, dy * 24));
          bubble.wobble = Math.max(bubble.wobble, 0.35);
          activePointerMode.lastX = pt.x;
          activePointerMode.lastY = pt.y;
        }
        return;
      }

      if (activePointerMode.kind === 'crate') {
        const moveDist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
        if (moveDist > 6) {
          activePointerMode.moved = true;
        }
        const crateId = activePointerMode.id;
        const assist = ctxRef?.getSettings().toddlerAssist ?? true;
        const res = moveCargoCrate(state, crateId, pt.x, pt.y, assist);
        if (res.docked) {
          const c = state.cargoCrates.find((cr) => cr.id === crateId);
          ctxRef?.audio.playSnap();
          if (c && particles) {
            tempBurstPos.set(c.slotX, c.slotY, 0.2);
            particles.spawnBurst(tempBurstPos, 12, [CRATE_COLORS[c.id].main, 0xffffff], 'sparkle');
          }
          syncEarnedStars(res.newlyEarnedStars);
          activePointerMode = null;
          hudDirty = true;
          pushHudSnapshot();
        }
      }
    },

    onPointerUp(ev) {
      if (!activePointerMode) {
        cameraRig?.releasePeek();
        return;
      }

      if (activePointerMode.kind === 'peek') {
        cameraRig?.releasePeek();
        if (
          state.activeModule === 'manned' &&
          state.cupolaZoomed &&
          Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY) < 10
        ) {
          handleCupolaToggle(false);
        }
      } else if (activePointerMode.kind === 'bubble' && !activePointerMode.moved) {
        // Simple tap on bubble: slurp giant sphere if ready, otherwise swirl bubbles together!
        if (hasGiantWaterBubble(state)) {
          handleWaterSlurp();
        } else {
          handleWaterMergeNudge();
        }
      } else if (activePointerMode.kind === 'crate') {
        const crateId = activePointerMode.id;
        const crate = state.cargoCrates.find((c) => c.id === crateId);
        if (crate) {
          crate.dragging = false;
          if (!activePointerMode.moved && (ctxRef?.getSettings().toddlerAssist ?? true)) {
            // Toddler Assist: 1-tap smoothly magnet-guides crate into its glowing slot
            guideCrateToSlot(state, crate.id);
            ctxRef?.audio.playUiTap();
          }
        }
      }

      activePointerMode = null;
    },

    onHudAction(actionId) {
      switch (actionId) {
        case 'mod-core':
          handleModuleSwitch('core');
          break;
        case 'mod-manned':
          handleModuleSwitch('manned');
          break;
        case 'mod-cargo':
          handleModuleSwitch('cargo');
          break;
        case 'act-sleep':
          handleSleepTrigger();
          break;
        case 'act-treadmill':
          handleTreadmillTrigger();
          break;
        case 'act-water-pouch':
          handleWaterBubbleSpawn();
          break;
        case 'act-water-merge':
          handleWaterMergeNudge();
          break;
        case 'act-water-slurp':
          handleWaterSlurp();
          break;
        case 'act-food-pouch':
          handleFoodSpawn();
          break;
        case 'act-radar':
          handleRadarTrigger();
          break;
        case 'act-cupola':
          handleCupolaToggle();
          break;
        case 'act-dock-cargo': {
          const assist = ctxRef?.getSettings().toddlerAssist ?? true;
          if (assist) {
            const next = state.cargoCrates.find((c) => !c.docked);
            if (next) {
              guideCrateToSlot(state, next.id);
              ctxRef?.audio.playUiTap();
            }
          } else {
            const res = dockNextCargoCrate(state);
            if (res.dockedId) {
              ctxRef?.audio.playSnap();
              syncEarnedStars(res.newlyEarnedStars);
            }
          }
          hudDirty = true;
          pushHudSnapshot();
          break;
        }
        case 'act-launch-sat':
          handleSatelliteLaunch();
          break;
        case 'act-reset-cargo':
          resetCargoMission(state);
          ctxRef?.audio.playUiTap();
          hudDirty = true;
          pushHudSnapshot();
          break;
        default:
          break;
      }
    },

    onSettingsChange(_settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress) {
      rebuildAvatarIfNeeded(progress);
      hudDirty = true;
      pushHudSnapshot();
    },

    dispose() {
      particles?.dispose();
      particles = null;
      earthTextures?.dispose();
      earthTextures = null;
      avatarDisposal.disposeAll();
      botDisposal.disposeAll();
      disposal.disposeAll(sceneRef ?? undefined);

      interactables.length = 0;
      sleepZzzOrbs.length = 0;
      bubbleMeshes.length = 0;
      foodBitePool.length = 0;
      foodKindMats.clear();
      radarButtons.length = 0;
      radarPulseRings.length = 0;
      auroraArcMats.length = 0;
      crateGroups.clear();
      slotRingMats.clear();

      avatarHolder = null;
      avatarRig = null;
      miniBot = null;
      builtAvatarKey = '';
      builtBotKey = '';
      stationGroup = null;
      skyDomeMesh = null;
      cabinInteriorLight = null;
      leftHatchRingMat = null;
      rightHatchRingMat = null;
      leftHatchWheel = null;
      rightHatchWheel = null;
      leftPorthole = null;
      rightPorthole = null;
      coreGroup = null;
      mannedGroup = null;
      cargoGroup = null;
      sleepStrapLeft = null;
      sleepStrapRight = null;
      sleepNightLightMat = null;
      treadmillBeltMat = null;
      bungeeStrapLeft = null;
      bungeeStrapRight = null;
      waterPouchGroup = null;
      foodPouchGroup = null;
      foodBiteRoot = null;
      radarSweepMesh = null;
      radarDishGroup = null;
      earthMesh = null;
      earthCloudsMesh = null;
      airlockIrisTop = null;
      airlockIrisBottom = null;
      airlockButtonMat = null;
      miniSatelliteGroup = null;
      satWingLeft = null;
      satWingRight = null;
      satBeaconMat = null;
      cameraRig = null;
      lights = null;
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
