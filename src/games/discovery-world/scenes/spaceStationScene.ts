import * as THREE from 'three';
import type {
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
} from '../../../core/types';
import { getStarById } from '../catalog';
import { createChildAvatarMesh, createMiniBotHelperMesh, type ChildAvatarRig, type MiniBotRig } from '../three/explorer';
import { ToyPaints, followTheme, skipTaps, tapTarget, wantsCalm } from '../three/craft';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createStandardStudioLights,
  setRaycasterFromEvent,
  type StudioLightsRig,
} from '../three/shared';
import { buildSpaceSky } from '../three/solarArt';
import {
  MODULE_GLOW,
  buildAirlock,
  buildCargoSlot,
  buildCrate,
  buildCupolaTap,
  buildEarthView,
  buildHatch,
  buildRadar,
  buildRoom,
  buildSatellite,
  buildShell,
  buildSleepNook,
  buildSnackPouch,
  buildSnackShapes,
  buildTreadmill,
  buildWaterBalls,
  buildWaterPouch,
  paintStation,
  type AirlockToy,
  type EarthView,
  type HatchToy,
  type RadarToy,
  type SatelliteToy,
  type SleepNook,
  type TreadmillToy,
} from '../three/station';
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
  type FloatingFoodBite,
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
    | 'airlock'
    | 'avatar';
  direction?: 'prev' | 'next';
  bubbleId?: number;
  biteId?: number;
  crateId?: CargoCrateColor;
}

/** Sparkles thrown when a crate clicks into place. */
const CRATE_SPARKS: Record<CargoCrateColor, number> = { blue: 0x38bdf8, orange: 0xfb923c, mint: 0x34d399 };

const MAX_BUBBLE_MESHES = 8;
/** Turns Asia and Australia towards the cupola when the module opens. */
const EARTH_START = 2.7;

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

  let state: SpaceStationState = createSpaceStationState();
  let isPortraitMode = false;

  // Dynamic Avatar & MiniBot state
  let avatarHolder: THREE.Group | null = null;
  let avatarRig: ChildAvatarRig | null = null;
  let miniBot: MiniBotRig | null = null;
  let builtAvatarKey = '';
  let builtBotKey = '';

  let calm = false;
  let stationGroup: THREE.Group | null = null;
  let sky: THREE.Group | null = null;
  const rooms: Partial<Record<SpaceModuleId, THREE.Group>> = {};
  let hatches: HatchToy[] = [];
  let cabinTransitionOffset = 0;
  /** Lamp levels of the current theme, and how far they are turned down for a nap. */
  const lampLevel = { hemi: 1, key: 1, dim: 1 };
  /** 0 beside the cupola, 1 with the nose against its glass. */
  let windowPeek = 0;

  let sleepNook: SleepNook | null = null;
  let treadmill: TreadmillToy | null = null;
  let waterPouchGroup: THREE.Group | null = null;
  let waterBalls: THREE.Group[] = [];

  let foodPouchGroup: THREE.Group | null = null;
  let snackShapes: Record<FloatingFoodBite['kind'], THREE.BufferGeometry> | null = null;
  const snacks: Array<{ group: THREE.Group; mesh: THREE.Mesh }> = [];
  let radar: RadarToy | null = null;
  let earth: EarthView | null = null;

  const crateGroups = new Map<CargoCrateColor, THREE.Group>();
  const slotRings = new Map<CargoCrateColor, THREE.MeshBasicMaterial>();
  let airlock: AirlockToy | null = null;
  let satellite: SatelliteToy | null = null;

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

  function buildStationModules(root: THREE.Group): void {
    const paints = new ToyPaints(disposal);
    const sheet = paints.pictured(paintStation(disposal));

    sky = buildSpaceSky(disposal, paints, 42, 90);
    root.add(sky, buildShell(disposal, paints, sheet));

    hatches = ([-1, 1] as const).map((side) => {
      const hatch = buildHatch(disposal, paints, side);
      hatch.group.userData = { interactType: 'hatch', direction: side < 0 ? 'prev' : 'next' } satisfies InteractiveUserData;
      root.add(hatch.group);
      interactables.push(hatch.group);
      return hatch;
    });

    for (const id of SPACE_MODULES_ORDER) {
      const room = new THREE.Group();
      room.name = `module-${id}`;
      room.visible = id === state.activeModule;
      room.add(buildRoom(disposal, paints, sheet, id));
      root.add(room);
      rooms[id] = room;
    }
    furnishCore(rooms.core!, paints, sheet);
    furnishManned(rooms.manned!, paints, sheet);
    furnishCargo(rooms.cargo!, paints, sheet);
  }

  function place(room: THREE.Group, toy: THREE.Group, data: InteractiveUserData, x: number, y: number, z: number): void {
    toy.position.set(x, y, z);
    toy.userData = data;
    room.add(toy);
    interactables.push(toy);
  }

  function furnishCore(room: THREE.Group, paints: ToyPaints, sheet: THREE.Material): void {
    sleepNook = buildSleepNook(disposal, paints, sheet);
    place(room, sleepNook.group, { interactType: 'sleep-bag' }, SLEEP_BAG_POS.x, SLEEP_BAG_POS.y, -0.82);

    treadmill = buildTreadmill(disposal, paints);
    place(room, treadmill.group, { interactType: 'treadmill' }, TREADMILL_POS.x, -1.35, -0.45);

    waterPouchGroup = buildWaterPouch(disposal, paints, sheet);
    place(room, waterPouchGroup, { interactType: 'water-pouch' }, WATER_POUCH_POS.x, WATER_POUCH_POS.y, -0.35);

    waterBalls = buildWaterBalls(disposal, MAX_BUBBLE_MESHES);
    for (const ball of waterBalls) place(room, ball, { interactType: 'water-bubble' }, 0, 0, 0);
  }

  function furnishManned(room: THREE.Group, paints: ToyPaints, sheet: THREE.Material): void {
    foodPouchGroup = buildSnackPouch(disposal, paints, sheet);
    place(room, foodPouchGroup, { interactType: 'food-pouch' }, FOOD_POUCH_POS.x, FOOD_POUCH_POS.y, -0.45);

    snackShapes = buildSnackShapes(disposal, paints);
    for (let i = 0; i < 5; i++) {
      const group = new THREE.Group();
      group.visible = false;
      const mesh = skipTaps(new THREE.Mesh(snackShapes.berry, paints.dull));
      group.add(mesh, tapTarget(disposal, [new THREE.SphereGeometry(0.32, 8, 8)]));
      place(room, group, { interactType: 'food-bite' }, 0, 0, 0);
      snacks.push({ group, mesh });
    }

    radar = buildRadar(disposal, paints, sheet);
    place(room, radar.group, { interactType: 'radar' }, RADAR_CONSOLE_POS.x, -1.02, -0.62);

    const glass = buildCupolaTap(disposal);
    place(room, glass, { interactType: 'cupola' }, CUPOLA_POS.x, CUPOLA_POS.y, -2.05);

    earth = buildEarthView(disposal, paints);
    room.add(earth.group);
  }

  function furnishCargo(room: THREE.Group, paints: ToyPaints, sheet: THREE.Material): void {
    for (const crate of state.cargoCrates) {
      const slot = buildCargoSlot(disposal, paints, crate.id);
      slot.group.position.set(crate.slotX, crate.slotY - 0.34, -0.18);
      room.add(slot.group);
      slotRings.set(crate.id, slot.ring);

      const toy = buildCrate(disposal, paints, sheet, crate.id);
      place(room, toy, { interactType: 'cargo-crate', crateId: crate.id }, crate.x, crate.y, 0.05);
      crateGroups.set(crate.id, toy);
    }

    airlock = buildAirlock(disposal, paints);
    place(room, airlock.group, { interactType: 'airlock' }, AIRLOCK_POS.x, AIRLOCK_POS.y, -1.78);

    satellite = buildSatellite(disposal, paints, sheet);
    place(room, satellite.group, { interactType: 'airlock' }, AIRLOCK_POS.x, AIRLOCK_POS.y, -1.2);
  }

  function syncFoodBiteMeshes(): void {
    if (!snackShapes) return;
    for (let i = 0; i < snacks.length; i++) {
      const { group, mesh } = snacks[i];
      const bite = state.foodBites[i];
      group.visible = !!bite && !bite.caught;
      if (!group.visible) continue;
      mesh.geometry = snackShapes[bite.kind];
      (group.userData as InteractiveUserData).biteId = bite.id;
      group.position.set(bite.x, bite.y, 0.18);
      group.rotation.set(bite.spin * 0.6, bite.spin, 0);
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
        icon: 'cabin',
        labelId: 'Kabin Inti',
        labelEn: 'Core Cabin',
        active: state.activeModule === 'core',
        accent: '#0EA5E9',
        badge:
          state.coreDidSleep && state.coreDidExercise && state.earnedStarIds.includes('exp-water-bubbles')
            ? 'check'
            : undefined,
      },
      {
        id: 'mod-manned',
        icon: 'astronaut',
        labelId: 'Kapsul Astronot',
        labelEn: 'Manned',
        active: state.activeModule === 'manned',
        accent: '#6366F1',
        badge:
          state.mannedDidEat && state.mannedDidRadar && state.cupolaViewed ? 'check' : undefined,
      },
      {
        id: 'mod-cargo',
        icon: 'crate',
        labelId: 'Kapsul Kargo',
        labelEn: 'Cargo',
        active: state.activeModule === 'cargo',
        accent: '#14B8A6',
        badge: state.cargoUnloaded && state.satelliteLaunched ? 'check' : undefined,
      },
    ];

    let trayItems: DiscoveryHudButton[] = [];

    if (state.activeModule === 'core') {
      const giantReady = hasGiantWaterBubble(state);
      trayItems = [
        {
          id: 'act-sleep',
          icon: 'sleepbag',
          labelId: 'Tidur',
          labelEn: 'Sleep',
          active: state.astronaut.activity === 'sleep',
          accent: '#0EA5E9',
          badge: state.coreDidSleep ? 'check' : undefined,
        },
        {
          id: 'act-treadmill',
          icon: 'treadmill',
          labelId: 'Lari',
          labelEn: 'Treadmill',
          active: state.astronaut.activity === 'treadmill',
          accent: '#F97316',
          badge: state.coreDidExercise ? 'check' : undefined,
        },
        {
          id: 'act-water-pouch',
          icon: 'drop',
          labelId: 'Bola Air',
          labelEn: 'Water Ball',
          accent: '#38BDF8',
          pulse: state.waterBubbles.length === 0 && !state.earnedStarIds.includes('exp-water-bubbles'),
        },
        giantReady
          ? {
              id: 'act-water-slurp',
              icon: 'pouch',
              labelId: 'Minum!',
              labelEn: 'Slurp!',
              accent: '#22C55E',
              pulse: true,
            }
          : {
              id: 'act-water-merge',
              icon: 'mergeDrops',
              labelId: 'Satukan!',
              labelEn: 'Merge!',
              accent: '#06B6D4',
              disabled: state.waterBubbles.length < 2,
              pulse: state.waterBubbles.length >= 2,
            },
      ];
    } else if (state.activeModule === 'manned') {
      const activeBites = state.foodBites.filter((f) => !f.caught).length;
      trayItems = [
        {
          id: 'act-food-pouch',
          icon: 'cookie',
          labelId: 'Camilan',
          labelEn: 'Space Snack',
          accent: '#F59E0B',
          badge: `${Math.min(3, state.foodCaughtCount)}/3`,
          pulse: !state.mannedDidEat && activeBites === 0,
        },
        {
          id: 'act-radar',
          icon: 'radar',
          labelId: 'Radar',
          labelEn: 'Radar',
          accent: '#6366F1',
          active: state.radarPingTimer > 0,
          badge: state.mannedDidRadar ? 'check' : undefined,
        },
        {
          id: 'act-cupola',
          icon: state.cupolaZoomed ? 'back' : 'earth',
          labelId: state.cupolaZoomed ? 'Kembali' : 'Cupola',
          labelEn: state.cupolaZoomed ? 'Back' : 'Cupola',
          accent: '#22C55E',
          active: state.cupolaZoomed,
          badge: state.cupolaViewed ? 'check' : undefined,
        },
      ];
    } else {
      const dockedCount = state.cargoCrates.filter((c) => c.docked).length;
      trayItems = [
        {
          id: 'act-dock-cargo',
          icon: 'magnet',
          labelId: 'Parkir Kargo',
          labelEn: 'Dock Cargo',
          accent: '#14B8A6',
          badge: `${dockedCount}/3`,
          disabled: state.cargoUnloaded,
          pulse: !state.cargoUnloaded,
        },
        {
          id: 'act-launch-sat',
          icon: 'satellite',
          labelId: 'Luncur Satelit',
          labelEn: 'Launch Sat',
          accent: '#F59E0B',
          badge: state.satelliteLaunched ? 'check' : undefined,
          pulse: !state.satelliteLaunched,
        },
      ];
      if (state.cargoUnloaded && state.satelliteLaunched) {
        trayItems.push({
          id: 'act-reset-cargo',
          icon: 'replay',
          labelId: 'Ulangi',
          labelEn: 'Replay',
          accent: '#64748B',
        });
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

    const idle = calm ? 0 : elapsed;

    for (const id of SPACE_MODULES_ORDER) if (rooms[id]) rooms[id].visible = state.activeModule === id;

    if (stationGroup) {
      cabinTransitionOffset *= Math.exp(-8 * safeDt);
      stationGroup.position.x = cabinTransitionOffset;
    }
    if (sky) sky.rotation.y = idle * 0.015;

    const isSleeping = state.activeModule === 'core' && state.astronaut.activity === 'sleep';
    if (lights) {
      lampLevel.dim += ((isSleeping ? 0.5 : 1) - lampLevel.dim) * 0.1;
      lights.hemi.intensity = lampLevel.hemi * lampLevel.dim;
      lights.key.intensity = lampLevel.key * lampLevel.dim;
    }

    // Each hatch glows in the colour of the module behind it.
    const count = SPACE_MODULES_ORDER.length;
    const here = SPACE_MODULES_ORDER.indexOf(state.activeModule);
    hatches.forEach(({ glow }, i) => {
      const beyond = SPACE_MODULES_ORDER[(here + (i ? 1 : count - 1)) % count];
      glow.color.set(MODULE_GLOW[beyond]).multiplyScalar(0.86 + Math.sin(idle * 3.2 + i * 1.2) * 0.14);
    });

    if (hatchSpinTimer > 0) {
      hatchSpinTimer = Math.max(0, hatchSpinTimer - safeDt);
      hatches.forEach(({ wheel }, i) => (wheel.rotation.z += safeDt * (i ? -7 : 7)));
    }

    // Update Astronaut position, orientation & animation
    if (avatarHolder && avatarRig) {
      avatarHolder.position.set(state.astronaut.x, state.astronaut.y, 0.22);
      avatarHolder.rotation.z = state.astronaut.tilt;
      const targetYaw = state.astronaut.facing * 0.24;
      avatarHolder.rotation.y += (targetYaw - avatarHolder.rotation.y) * Math.min(1, safeDt * 8);

      // At the cupola the explorer slips to the corner and looks out too, instead of filling the window.
      if (state.activeModule !== 'manned') windowPeek = 0;
      else windowPeek += (Number(state.cupolaZoomed) - windowPeek) * Math.min(1, safeDt * 5);
      const cornerX = isPortraitMode ? -0.42 : -0.86;
      avatarRig.group.position.set(
        (cornerX - state.astronaut.x) * windowPeek,
        -0.62 - (0.5 + state.astronaut.y) * windowPeek,
        -0.45 * windowPeek
      );
      avatarRig.group.rotation.y = 2.5 * windowPeek;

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
      if (sleepNook) {
        const strapX = isSleeping ? 0.22 : 0.44;
        const strapTurn = isSleeping ? 0 : 0.45;
        sleepNook.straps.forEach((strap, i) => {
          const side = i ? 1 : -1;
          strap.position.x += (side * strapX - strap.position.x) * 0.14;
          strap.rotation.z += (-side * strapTurn - strap.rotation.z) * 0.14;
        });
        sleepNook.lamp.color.setScalar(isSleeping ? 1 + Math.sin(idle * 2.5) * 0.12 : 0.82);
        sleepNook.dreams.forEach((dream, i) => {
          dream.visible = isSleeping;
          if (!isSleeping) return;
          const cycle = (idle * 0.55 + i * 0.33) % 1;
          dream.position.set(0.25 + Math.sin(cycle * Math.PI * 2) * 0.14, 0.5 + cycle * 1.15, 0.35);
          dream.scale.setScalar(0.6 + Math.sin(cycle * Math.PI) * 0.55);
        });
      }

      if (treadmill) {
        const isRunning = state.astronaut.activity === 'treadmill';
        if (isRunning && !calm) treadmill.belt.offset.x -= safeDt * 1.6;
        for (const cord of treadmill.bungees) {
          cord.scale.y = isRunning ? 1 + Math.sin(idle * 12) * 0.1 : 0.85;
          cord.rotation.z = isRunning ? 0.28 + Math.sin(idle * 10) * 0.08 : 0.08;
        }
      }

      if (waterPouchGroup) {
        waterPouchGroup.position.y = WATER_POUCH_POS.y + Math.sin(idle * 2.2) * 0.06;
        waterPouchGroup.rotation.z = Math.sin(idle * 1.5) * 0.08;
      }

      waterBalls.forEach((ball, i) => {
        const bubble = state.waterBubbles[i];
        ball.visible = !!bubble;
        if (!bubble) return;
        ball.position.set(bubble.x, bubble.y, bubble.z + 0.18);
        const wobble = Math.sin(elapsed * 18) * 0.26 * bubble.wobble;
        ball.scale.set(bubble.radius * (1 + wobble), bubble.radius * (1 - wobble * 0.85), bubble.radius * (1 + wobble * 0.45));
        (ball.userData as InteractiveUserData).bubbleId = bubble.id;
      });
    } else if (state.activeModule === 'manned') {
      if (foodPouchGroup) {
        foodPouchGroup.position.y = FOOD_POUCH_POS.y + Math.sin(idle * 2.0) * 0.06;
        foodPouchGroup.rotation.z = Math.cos(idle * 1.6) * 0.07;
      }
      syncFoodBiteMeshes();

      if (radar) {
        const pinging = state.radarPingTimer > 0;
        radar.sweep.rotation.z = -idle * (pinging ? 5.5 : 1.6);
        radar.dish.rotation.y = Math.sin(idle * 1.2) * 0.45;
        radar.buttons.forEach((button, i) => {
          button.position.y = pinging ? 0.22 + Math.abs(Math.sin(idle * 8 + i)) * 0.035 : 0.22;
        });
        radar.waves.forEach((wave, i) => {
          wave.visible = pinging;
          if (!pinging) return;
          const p = (idle * 0.9 + i * 0.33) % 1;
          wave.position.set(0.32, 0.95 + p * 1.15, -0.18 - p * 0.5);
          wave.scale.setScalar(0.7 + p * 2.4);
          wave.rotation.x = Math.PI * 0.35;
          wave.material.opacity = (1 - p) * 0.85;
        });
      }

      if (earth) {
        earth.globe.rotation.y = EARTH_START + idle * 0.14;
        earth.clouds.rotation.y = idle * 0.185;
        const strength = state.cupolaAuroraTimer > 0 ? 0.95 : 0.5;
        earth.auroras.forEach((skin, i) => {
          skin.opacity = strength * (0.75 + Math.sin(idle * 3 + i * 1.1) * 0.25);
        });
      }
    } else if (state.activeModule === 'cargo') {
      for (const crate of state.cargoCrates) {
        const toy = crateGroups.get(crate.id);
        if (toy) {
          toy.position.set(crate.x, crate.y, crate.docked ? -0.14 : 0.1);
          toy.rotation.y = crate.docked ? 0 : Math.sin(idle * 1.5 + crate.slotX) * 0.18;
          toy.rotation.z = crate.docked ? 0 : Math.cos(idle * 1.2 + crate.slotX) * 0.1;
        }
        slotRings.get(crate.id)?.color.setScalar(crate.docked ? 1.2 : 0.9 + Math.sin(idle * 3.5) * 0.14);
      }

      const p = state.satelliteLaunched ? state.satelliteLaunchProgress : 0;
      if (airlock) {
        const open = Math.min(1, p * 3.5);
        for (const shutter of airlock.shutters) shutter.scale.y = 1 - open * 0.94;
        airlock.button.color.setScalar(state.satelliteLaunched ? 0.7 : 0.94 + Math.sin(idle * 4) * 0.1);
      }

      if (satellite) {
        const { group, wings, beacon } = satellite;
        if (!state.satelliteLaunched) {
          group.position.set(AIRLOCK_POS.x, AIRLOCK_POS.y + Math.sin(idle * 2.2) * 0.05, -1.15);
          group.rotation.set(0.15, Math.sin(idle * 0.9) * 0.25, 0);
          group.scale.setScalar(1);
        } else {
          const ease = 1 - Math.pow(1 - p, 2);
          group.position.set(
            AIRLOCK_POS.x + ease * 0.6,
            AIRLOCK_POS.y + Math.sin(ease * Math.PI) * 0.55 + ease * 0.45,
            -1.15 - ease * 4.8
          );
          group.rotation.set(0.25, elapsed * 1.1, Math.sin(elapsed * 1.6) * 0.15);
          group.scale.setScalar(1 - ease * 0.25);
        }
        const wingAngle = (1 - Math.min(1, p * 2.2)) * (Math.PI * 0.44);
        wings[0].rotation.y = wingAngle;
        wings[1].rotation.y = -wingAngle;
        beacon.color.setScalar(0.7 + Math.abs(Math.sin(idle * 5)) * 0.4);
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
      calm = wantsCalm();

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
      const rig = createStandardStudioLights(scene, disposal, 'cabin');
      lights = rig;
      followTheme(disposal, () => {
        lampLevel.hemi = rig.hemi.intensity;
        lampLevel.key = rig.key.intensity;
      });
      particles = new BurstParticleSystem(scene, disposal);

      stationGroup = new THREE.Group();
      stationGroup.name = 'space-station-root';
      scene.add(stationGroup);

      buildStationModules(stationGroup);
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
              particles.spawnBurst(tempBurstPos, 12, [CRATE_SPARKS[cid], 0xffffff], 'sparkle');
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
        // Finger targets are never drawn, so what counts is whether the toy that owns them is showing.
        let visible = true;
        let p: THREE.Object3D | null = hit.object.parent;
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
            particles.spawnBurst(tempBurstPos, 12, [CRATE_SPARKS[c.id], 0xffffff], 'sparkle');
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
      avatarDisposal.disposeAll();
      botDisposal.disposeAll();
      disposal.disposeAll(sceneRef ?? undefined);

      interactables.length = 0;
      snacks.length = 0;
      waterBalls = [];
      hatches = [];
      crateGroups.clear();
      slotRings.clear();
      for (const id of SPACE_MODULES_ORDER) delete rooms[id];

      avatarHolder = null;
      avatarRig = null;
      miniBot = null;
      builtAvatarKey = '';
      builtBotKey = '';
      stationGroup = null;
      sky = null;
      sleepNook = null;
      treadmill = null;
      waterPouchGroup = null;
      foodPouchGroup = null;
      snackShapes = null;
      radar = null;
      earth = null;
      airlock = null;
      satellite = null;
      cameraRig = null;
      lights = null;
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
