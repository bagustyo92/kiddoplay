import * as THREE from 'three';
import type { DiscoveryWorldProgress } from '../../../core/types';
import { getVehiclePaintPalette } from '../catalog';
import { ToyPaints, wantsCalm } from '../three/craft';
import { createChildAvatarMesh, createMiniBotHelperMesh, type ChildAvatarRig, type MiniBotRig } from '../three/explorer';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createStandardStudioLights,
  setRaycasterFromEvent,
} from '../three/shared';
import { buildLandmark, type Landmark } from '../three/landmarks';
import {
  buildBeam,
  buildClouds,
  buildCrate,
  buildDebris,
  buildDumpArrow,
  buildFadingRing,
  buildFoundationTest,
  buildGroundTaps,
  buildNightLamps,
  buildRubble,
  buildShakyBlock,
  buildYard,
  paintSite,
  type FoundationTestRig,
} from '../three/site';
import { buildToySky } from '../three/sky';
import {
  buildBulldozer,
  buildCrane,
  buildExcavator,
  type BulldozerRig,
  type CraneRig,
  type ExcavatorRig,
  type VehicleRig,
} from '../three/vehicles';
import type {
  DiscoveryHudButton,
  DiscoveryHudState,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
} from '../types';
import {
  BUILDING_PIECE_ORDER,
  CONSTRUCTION_STAR_IDS,
  SITE_LAYOUT,
  advanceToNextProject,
  createConstructionState,
  getCraneHookWorldPosition,
  getPlacedPieceCount,
  getRemainingDebris,
  getRemainingUnsafeBlocks,
  setActiveVehicle,
  setJoystickInput,
  setVehicleAutoTarget,
  stepConstruction,
  switchProject,
  triggerBulldozerPush,
  triggerCraneAction,
  triggerCraneLoadTest,
  triggerExcavatorDig,
  triggerFoundationTest,
  type BuildingPieceKind,
  type ConstructionProjectId,
  type ConstructionState,
  type ConstructionStepEvents,
  type ConstructionVehicleId,
  type CraneLoadKind,
} from './constructionLogic';

type HitTargetInfo =
  | { kind: 'vehicle'; vehicleId: ConstructionVehicleId }
  | { kind: 'unsafe-building' }
  | { kind: 'debris'; debrisId: string }
  | { kind: 'dump-chute' }
  | { kind: 'pickup-piece'; pieceId: BuildingPieceKind }
  | { kind: 'build-pad' }
  | { kind: 'load-test'; loadKind: CraneLoadKind };

function tagHitTarget(obj: THREE.Object3D, info: HitTargetInfo): void {
  obj.traverse((child) => {
    child.userData.hitTarget = info;
  });
}

export function createConstructionScene(): DiscoverySceneController {
  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;

  const disposal = new DisposalRegistry();
  const avatarDisposal = new DisposalRegistry();
  const cameraRig = new SmartCameraRig();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const tempVec3 = new THREE.Vector3();

  let particles: BurstParticleSystem | null = null;
  let state: ConstructionState = createConstructionState();
  let paints: ToyPaints | null = null;
  let calm = false;

  const vehicleDisposal = new DisposalRegistry();
  let excavator: ExcavatorRig | null = null;
  let bulldozer: BulldozerRig | null = null;
  let crane: CraneRig | null = null;

  let rubble: THREE.Group | null = null;
  let levelRingMat: THREE.MeshBasicMaterial | null = null;
  let dumpArrow: THREE.Group | null = null;
  let shakyBlocks: THREE.Group[] = [];
  let debrisPiles: THREE.Group[] = [];
  let lightCrate: THREE.Group | null = null;
  let heavyBeam: THREE.Group | null = null;
  let foundationTest: FoundationTestRig | null = null;
  let landmarks: Partial<Record<ConstructionProjectId, Landmark>> = {};
  let clouds: THREE.Group[] = [];

  let avatarRig: ChildAvatarRig | null = null;
  let miniBotRig: MiniBotRig | null = null;
  let lastAvatarKey = '';
  let lastPaintId = '';
  let lastHudSignature = '';
  let avatarMoodTimer = 0;

  let isPeeking = false;
  let pendingTapTarget: HitTargetInfo | null = null;
  let dustSpawnCooldown = 0;

  const PIECE_STACK_HEIGHTS: Record<BuildingPieceKind, number> = {
    foundation: 0.0,
    walls: 0.24,
    roof: 1.38,
    topper: 2.02,
  };

  function applyVehiclePaint(paintId: string): void {
    if (!sceneRef || !paints || paintId === lastPaintId) return;
    lastPaintId = paintId;
    if (excavator && bulldozer && crane) sceneRef.remove(excavator.root, bulldozer.root, crane.root, crane.marker);
    vehicleDisposal.disposeAll();
    const palette = getVehiclePaintPalette(paintId);
    excavator = buildExcavator(vehicleDisposal, paints, palette);
    bulldozer = buildBulldozer(vehicleDisposal, paints, palette);
    crane = buildCrane(vehicleDisposal, paints, palette, SITE_LAYOUT.craneBase);
    tagHitTarget(excavator.root, { kind: 'vehicle', vehicleId: 'excavator' });
    tagHitTarget(bulldozer.root, { kind: 'vehicle', vehicleId: 'bulldozer' });
    tagHitTarget(crane.root, { kind: 'vehicle', vehicleId: 'crane' });
    sceneRef.add(excavator.root, bulldozer.root, crane.root, crane.marker);
  }

  function rebuildAvatarAndBuddy(progress: DiscoveryWorldProgress): void {
    if (!sceneRef) return;
    const key = `${progress.avatarGender}:${progress.equipped.head}:${progress.equipped.outfit}:${progress.equipped.buddy}`;
    if (key === lastAvatarKey && avatarRig && miniBotRig) return;
    lastAvatarKey = key;

    if (avatarRig) {
      sceneRef.remove(avatarRig.group);
      avatarRig = null;
    }
    if (miniBotRig) {
      sceneRef.remove(miniBotRig.group);
      miniBotRig = null;
    }
    avatarDisposal.disposeAll();

    avatarRig = createChildAvatarMesh(avatarDisposal, {
      gender: progress.avatarGender,
      zoneMode: 'construction',
      equipped: progress.equipped,
    });
    avatarRig.group.position.set(-3.2, 0, -3.1);
    avatarRig.group.rotation.y = 0.78;
    sceneRef.add(avatarRig.group);

    miniBotRig = createMiniBotHelperMesh(avatarDisposal, progress.equipped.buddy);
    miniBotRig.group.position.set(-2.3, 1.85, -2.7);
    sceneRef.add(miniBotRig.group);
  }

  function updateCameraFraming(width: number, height: number, isPortrait: boolean, immediate = false): void {
    const aspect = Math.max(0.45, width / Math.max(1, height));
    if (isPortrait) {
      const targetPos = new THREE.Vector3(0.2, 12.2, 15.8);
      const targetLook = new THREE.Vector3(0.1, 0.5, -0.4);
      const dist = targetPos.distanceTo(targetLook);
      const neededHalfSpan = 6.55;
      const fovRad = 2 * Math.atan(neededHalfSpan / (dist * aspect));
      const fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(fovRad), 48, 66);
      cameraRig.setTarget(targetPos, targetLook, fov, immediate);
    } else {
      const targetPos = new THREE.Vector3(0.2, 8.6, 11.8);
      const targetLook = new THREE.Vector3(0.15, 0.75, -0.35);
      const dist = targetPos.distanceTo(targetLook);
      const neededHalfSpan = 6.8;
      const fovRad = 2 * Math.atan(neededHalfSpan / (dist * aspect));
      const fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(fovRad), 43, 54);
      cameraRig.setTarget(targetPos, targetLook, fov, immediate);
    }
  }

  function buildEnvironment(scene: THREE.Scene, paints: ToyPaints): void {
    buildToySky(scene, disposal, paints, 60, new THREE.Fog(0xffffff, 24, 48));
    createStandardStudioLights(scene, disposal, 'sunny');
    const sheet = paints.pictured(paintSite(disposal));
    const { buildPad, dumpChute, pickupPad, loadTestBay, foundationTestPatch } = SITE_LAYOUT;
    clouds = buildClouds(disposal, paints);
    scene.add(
      buildYard(disposal, paints, sheet, { pad: buildPad, dump: dumpChute, pickup: pickupPad, bay: loadTestBay, patch: foundationTestPatch }),
      buildNightLamps(disposal, paints),
      ...clouds
    );

    const levelRing = buildFadingRing(disposal, buildPad.radius + 0.08, buildPad.radius + 0.25, 0);
    levelRing.mesh.position.set(buildPad.x, 0.095, buildPad.z);
    levelRingMat = levelRing.material;
    levelRingMat.color.setHex(0x35c26b);

    rubble = buildRubble(disposal, paints);
    rubble.position.set(buildPad.x, 0.08, buildPad.z);
    tagHitTarget(rubble, { kind: 'build-pad' });

    dumpArrow = buildDumpArrow(disposal, paints);
    dumpArrow.position.set(dumpChute.x, 1.25, dumpChute.z);
    tagHitTarget(dumpArrow, { kind: 'dump-chute' });

    const ground = buildGroundTaps(disposal, buildPad, dumpChute);
    tagHitTarget(ground.pad, { kind: 'build-pad' });
    tagHitTarget(ground.dump, { kind: 'dump-chute' });

    lightCrate = buildCrate(disposal, paints, sheet);
    tagHitTarget(lightCrate, { kind: 'load-test', loadKind: 'light' });
    heavyBeam = buildBeam(disposal, paints);
    tagHitTarget(heavyBeam, { kind: 'load-test', loadKind: 'heavy' });

    foundationTest = buildFoundationTest(disposal, paints);
    scene.add(levelRing.mesh, rubble, dumpArrow, ground.pad, ground.dump, lightCrate, heavyBeam, foundationTest.group);

    shakyBlocks = state.unsafeBlocks.map((b, i) =>
      buildShakyBlock(disposal, paints, sheet, i, i === state.unsafeBlocks.length - 1, [b.width, b.height, b.depth])
    );
    for (const block of shakyBlocks) tagHitTarget(block, { kind: 'unsafe-building' });
    debrisPiles = state.debris.map((d, i) => {
      const pile = buildDebris(disposal, paints, d.kind, i);
      tagHitTarget(pile, { kind: 'debris', debrisId: d.id });
      return pile;
    });
    scene.add(...shakyBlocks, ...debrisPiles);


    for (const id of ['playground', 'science-tower', 'windmill-park'] as const) {
      const landmark = buildLandmark(id, disposal, paints);
      landmarks[id] = landmark;
      for (const kind of BUILDING_PIECE_ORDER) {
        tagHitTarget(landmark.pieces[kind], { kind: 'pickup-piece', pieceId: kind });
        scene.add(landmark.pieces[kind]);
      }
    }
  }

  function handleStepEvents(events: ConstructionStepEvents, elapsed: number): void {
    if (!ctxRef) return;

    if (events.excavatorHitCount > 0) {
      ctxRef.audio.playExcavatorDig();
      if (particles) {
        particles.spawnBurst(
          new THREE.Vector3(SITE_LAYOUT.buildPad.x, 0.9, SITE_LAYOUT.buildPad.z),
          12,
          [0xd6d3d1, 0xfbbf24, 0xf87171],
          'dust'
        );
      }
    }

    if (events.blockLandedCount > 0) {
      ctxRef.audio.playCrashSafe();
    }

    if (events.debrisDumpedCount > 0) {
      ctxRef.audio.playRockPush();
      if (particles) {
        particles.spawnBurst(
          new THREE.Vector3(SITE_LAYOUT.dumpChute.x, 0.4, SITE_LAYOUT.dumpChute.z),
          10,
          [0x94a3b8, 0xb45309, 0xfde047],
          'dust'
        );
      }
    }

    if (events.padJustFlattened) {
      ctxRef.audio.playSnap();
      ctxRef.showCallout('sparkGround', 'Lahan Rata!', 'Pad Smooth!', '#10B981');
      if (particles) {
        particles.spawnBurst(new THREE.Vector3(0, 0.4, 0), 16, [0x22c55e, 0xfacc15, 0x38bdf8], 'sparkle');
      }
    }

    if (events.cranePickedPiece) {
      ctxRef.audio.playCraneLift();
      if (particles) {
        const hp = getCraneHookWorldPosition(state.crane);
        particles.spawnBurst(new THREE.Vector3(hp.x, 0.5, hp.z), 8, [0x38bdf8, 0xfacc15], 'sparkle');
      }
    }

    if (events.cranePlacedPiece) {
      ctxRef.audio.playSnap();
      if (particles) {
        particles.spawnBurst(
          new THREE.Vector3(0, PIECE_STACK_HEIGHTS[events.cranePlacedPiece] + 0.5, 0),
          14,
          [0xfacc15, 0x38bdf8, 0x34d399],
          'sparkle'
        );
      }
    }

    if (events.foundationTestResult === 'uneven') {
      ctxRef.audio.playCrashSafe();
      avatarMoodTimer = 2.0;
      avatarRig?.setMood('oops');
      ctxRef.showCallout('wobbly', 'Miring! Tanah berbatu!', 'Wobbly! Bumpy ground!', '#EF4444');
    } else if (events.foundationTestResult === 'flat') {
      ctxRef.audio.playExperimentDiscover();
      avatarMoodTimer = 1.6;
      avatarRig?.setMood('excited');
      ctxRef.showCallout('level', 'Rata & Kokoh!', 'Level & Solid!', '#10B981');
    }

    if (events.craneLoadResult === 'light') {
      ctxRef.audio.playCraneLift();
      ctxRef.showCallout('lightBox', 'Ringan: Naik Cepat!', 'Light: Fast Lift!', '#0EA5E9');
    } else if (events.craneLoadResult === 'heavy') {
      ctxRef.audio.playExperimentDiscover();
      ctxRef.showCallout('weight', 'Berat: Pemberat Geser!', 'Heavy: Counterweight!', '#8B5CF6');
    }

    if (events.completedProjectId) {
      ctxRef.completeProject(events.completedProjectId);
      ctxRef.audio.playCelebration();
      avatarMoodTimer = 2.6;
      avatarRig?.setMood('excited');
      miniBotRig?.celebrate();
      if (particles) {
        particles.spawnBurst(
          new THREE.Vector3(0, 2.2, 0),
          28,
          [0xff6b8b, 0xfacc15, 0x38bdf8, 0x34d399, 0xa855f7],
          'confetti'
        );
      }
    }

    for (const starId of events.newlyEarnedStars) {
      const isNew = ctxRef.awardStar(starId);
      if (isNew) {
        miniBotRig?.celebrate();
        avatarMoodTimer = 2.4;
        avatarRig?.setMood('excited');
        if (particles) {
          particles.spawnBurst(
            new THREE.Vector3(0, 1.8, 0),
            20,
            [0xfacc15, 0x38bdf8, 0xff6b8b],
            'confetti'
          );
        }
      }
    }

    // Subtle dust puffs while driving bulldozer or excavator
    if (elapsed > 0 && dustSpawnCooldown <= 0 && particles) {
      const activePose =
        state.activeVehicle === 'excavator'
          ? state.excavator
          : state.activeVehicle === 'bulldozer'
            ? state.bulldozer
            : null;
      if (activePose && activePose.speed > 1.2) {
        dustSpawnCooldown = 0.24;
        particles.spawnBurst(
          new THREE.Vector3(activePose.x, 0.15, activePose.z),
          2,
          [0xd6d3d1, 0xe7e5e4],
          'dust'
        );
      }
    }
  }

  function buildHudState(): DiscoveryHudState {
    const blocksLeft = getRemainingUnsafeBlocks(state);
    const debrisLeft = getRemainingDebris(state);
    const placed = getPlacedPieceCount(state);
    const needFlattenHint =
      state.activeVehicle === 'crane' && !state.padFlat && state.crane.carryingPieceId !== null;

    const modeTabs: DiscoveryHudButton[] = [
      {
        id: 'veh-excavator',
        icon: 'excavator',
        labelId: 'Ekskavator',
        labelEn: 'Excavator',
        active: state.activeVehicle === 'excavator',
        accent: '#F59E0B',
        pulse: state.stage === 'demolition' && state.activeVehicle !== 'excavator',
      },
      {
        id: 'veh-bulldozer',
        icon: 'bulldozer',
        labelId: 'Buldoser',
        labelEn: 'Bulldozer',
        active: state.activeVehicle === 'bulldozer',
        accent: '#EA580C',
        pulse:
          (state.stage === 'clearing' || needFlattenHint) &&
          state.activeVehicle !== 'bulldozer',
      },
      {
        id: 'veh-crane',
        icon: 'crane',
        labelId: 'Crane',
        labelEn: 'Crane',
        active: state.activeVehicle === 'crane',
        accent: '#0284C7',
        pulse: state.stage === 'building' && state.activeVehicle !== 'crane',
      },
    ];

    let primaryAction: DiscoveryHudButton;
    if (state.activeVehicle === 'excavator') {
      primaryAction = {
        id: 'action-primary',
        icon: 'excavator',
        labelId: 'Keruk!',
        labelEn: 'Dig!',
        accent: '#F59E0B',
        pulse: blocksLeft > 0,
      };
    } else if (state.activeVehicle === 'bulldozer') {
      primaryAction = {
        id: 'action-primary',
        icon: 'bulldozer',
        labelId: 'Dorong!',
        labelEn: 'Push!',
        accent: '#EA580C',
        pulse: debrisLeft > 0,
      };
    } else if (state.crane.carryingPieceId !== null) {
      primaryAction = {
        id: 'action-primary',
        icon: 'lower',
        labelId: 'Pasang!',
        labelEn: 'Drop!',
        accent: '#0284C7',
        pulse: true,
      };
    } else {
      primaryAction = {
        id: 'action-primary',
        icon: 'crane',
        labelId: 'Angkat!',
        labelEn: 'Lift!',
        accent: '#0284C7',
        pulse: placed < 4,
      };
    }

    const expFoundationDone = state.earnedStarIds.includes(CONSTRUCTION_STAR_IDS.FOUNDATION_TEST);
    const toggleButtons: DiscoveryHudButton[] = [
      {
        id: 'test-foundation',
        icon: 'wobbly',
        labelId: 'Uji Fondasi',
        labelEn: 'Pad Test',
        active: state.foundationTestTimer > 0,
        badge: expFoundationDone ? 'check' : undefined,
      },
      {
        id: 'exp-load-light',
        icon: 'lightBox',
        labelId: 'Ringan',
        labelEn: 'Light',
        active: state.crane.loadTestActive === 'light',
        badge: state.testedLightLoad ? 'check' : undefined,
      },
      {
        id: 'exp-load-heavy',
        icon: 'weight',
        labelId: 'Berat',
        labelEn: 'Heavy',
        active: state.crane.loadTestActive === 'heavy',
        badge: state.testedHeavyLoad ? 'check' : undefined,
      },
    ];

    const trayItems: DiscoveryHudButton[] = [
      {
        id: 'proj-playground',
        icon: 'slide',
        labelId: 'Taman',
        labelEn: 'Park',
        active: state.activeProjectId === 'playground',
        badge: state.completedProjects.includes('playground') ? 'star' : undefined,
      },
      {
        id: 'proj-science-tower',
        icon: 'tower',
        labelId: 'Menara',
        labelEn: 'Tower',
        active: state.activeProjectId === 'science-tower',
        badge: state.completedProjects.includes('science-tower') ? 'star' : undefined,
      },
      {
        id: 'proj-windmill-park',
        icon: 'windmill',
        labelId: 'Kincir',
        labelEn: 'Windmill',
        active: state.activeProjectId === 'windmill-park',
        badge: state.completedProjects.includes('windmill-park') ? 'star' : undefined,
      },
      state.stage === 'complete'
        ? {
            id: 'next-project',
            icon: 'play',
            labelId: 'Proyek Baru',
            labelEn: 'Next Build',
            accent: '#10B981',
            pulse: true,
          }
        : {
            id: 'reset-site',
            icon: 'replay',
            labelId: 'Ulang',
            labelEn: 'Reset',
          },
    ];

    let statusPill: DiscoveryHudState['statusPill'];
    if (state.stage === 'demolition') {
      statusPill = {
        icon: 'excavator',
        labelId: 'Runtuhkan',
        labelEn: 'Demolish',
        progress: 6 - blocksLeft,
        max: 6,
        accent: '#F59E0B',
      };
    } else if (state.stage === 'clearing') {
      statusPill = {
        icon: 'bulldozer',
        labelId: 'Ratakan',
        labelEn: 'Clear Pad',
        progress: 6 - debrisLeft,
        max: 6,
        accent: '#EA580C',
      };
    } else if (state.stage === 'building') {
      statusPill = {
        icon: 'crane',
        labelId: 'Bangun',
        labelEn: 'Build',
        progress: placed,
        max: 4,
        accent: '#0284C7',
      };
    } else {
      statusPill = {
        icon: 'party',
        labelId: 'Selesai!',
        labelEn: 'Built!',
        progress: state.completedProjects.length,
        max: 3,
        accent: '#10B981',
      };
    }

    return {
      zoneId: 'construction',
      modeTabs,
      trayItems,
      toggleButtons,
      primaryAction,
      showJoystick: true,
      statusPill,
    };
  }

  function pushHud(force = false): void {
    if (!ctxRef) return;
    const sig = [
      state.activeVehicle,
      state.activeProjectId,
      state.stage,
      state.padFlat ? 1 : 0,
      getRemainingUnsafeBlocks(state),
      getRemainingDebris(state),
      getPlacedPieceCount(state),
      state.crane.carryingPieceId ?? 'none',
      state.crane.loadTestActive ?? 'none',
      state.foundationTestTimer > 0 ? 1 : 0,
      state.testedLightLoad ? 1 : 0,
      state.testedHeavyLoad ? 1 : 0,
      state.earnedStarIds.length,
      state.completedProjects.length,
    ].join('|');

    if (!force && sig === lastHudSignature) return;
    lastHudSignature = sig;
    ctxRef.updateHud(buildHudState());
  }

  function syncVisuals(dt: number, elapsed: number): void {
    // Idle motion only: anything the child or the logic moves keeps using the state.
    const t = calm ? 0 : elapsed;
    clouds.forEach((cloud, idx) => {
      cloud.position.x += calm ? 0 : dt * (0.14 + idx * 0.04);
      if (cloud.position.x > 13) cloud.position.x = -13;
    });

    if (rubble) {
      rubble.visible = state.padSmoothProgress < 0.96;
      rubble.scale.set(1, Math.max(0.001, 1 - state.padSmoothProgress), 1);
    }
    if (levelRingMat) {
      levelRingMat.opacity = state.padSmoothProgress * (0.7 + Math.sin(t * 3) * 0.15);
    }
    if (dumpArrow) {
      dumpArrow.position.y = 1.2 + Math.sin(t * 3.6) * 0.15;
      dumpArrow.visible = getRemainingDebris(state) > 0;
    }

    const syncDriven = (rig: VehicleRig, id: ConstructionVehicleId): void => {
      const driven = state.activeVehicle === id;
      rig.ring.visible = driven;
      rig.beacon.color.setScalar(driven ? 0.92 + Math.sin(t * 6) * 0.2 : 0.6);
    };
    if (excavator) {
      const ex = state.excavator;
      excavator.root.position.set(ex.x, 0, ex.z);
      excavator.root.rotation.y = ex.heading;
      excavator.cabYaw(ex.cabYaw);
      syncDriven(excavator, 'excavator');
      const digP = ex.digTimer > 0 ? 1 - ex.digTimer / 0.68 : 0;
      const swing = Math.sin(digP * Math.PI);
      excavator.reach(-0.1 + swing * 0.55, 0.2 - swing * 0.8, 0.2 + swing * 0.95);
    }

    if (bulldozer) {
      const dzr = state.bulldozer;
      bulldozer.root.position.set(dzr.x, 0, dzr.z);
      bulldozer.root.rotation.y = dzr.heading;
      bulldozer.blade.position.y = 0.26 - dzr.bladeTilt * 0.1;
      bulldozer.blade.rotation.x = dzr.bladeTilt * 0.14;
      syncDriven(bulldozer, 'bulldozer');
    }

    // Tower Crane visual sync
    const hookWorld = getCraneHookWorldPosition(state.crane);
    const distHookToPad = Math.hypot(
      hookWorld.x - SITE_LAYOUT.buildPad.x,
      hookWorld.z - SITE_LAYOUT.buildPad.z
    );
    const stackClearanceFactor =
      state.crane.carryingPieceId && distHookToPad < 2.2
        ? 1 - PIECE_STACK_HEIGHTS[state.crane.carryingPieceId] * 0.24
        : 1;
    const effectiveHookDrop = state.crane.hookDrop * stackClearanceFactor;
    const cableLength = 0.72 + effectiveHookDrop * 4.15;
    const hookWorldY = 5.65 - cableLength - 0.35;

    if (crane) {
      const c = state.crane;
      syncDriven(crane, 'crane');
      crane.jib.rotation.y = c.boomAngle;
      crane.jib.rotation.x = THREE.MathUtils.degToRad(c.boomFlexDeg);
      crane.counterweight.position.z = -1.2 - c.counterweightOffset * 1.1;
      crane.weightLamp.color.setHex(c.counterweightOffset > 0.5 ? 0xa98be0 : 0x5fc4ea);
      crane.trolley.position.z = c.trolleyRadius;
      crane.cable.scale.y = cableLength;
      crane.cable.position.y = -cableLength / 2;
      crane.hook.position.y = -cableLength;
      crane.magnet.color.setHex(c.carryingPieceId || c.loadTestActive ? 0x9df0ff : 0x4fa9cc);
      crane.marker.position.set(hookWorld.x, 0.045, hookWorld.z);
      crane.marker.visible = state.activeVehicle === 'crane';
      crane.marker.scale.setScalar(1 + Math.sin(t * 4.5) * 0.08);
    }

    // Load Test Bay Objects (either resting on bay or lifted by crane hook!)
    if (lightCrate) {
      if (state.crane.loadTestActive === 'light' && state.crane.loadTestProgress > 0.25 && state.crane.loadTestProgress < 0.85) {
        lightCrate.position.set(hookWorld.x, Math.max(0.1, hookWorldY), hookWorld.z);
      } else {
        lightCrate.position.set(
          SITE_LAYOUT.loadTestBay.x - 0.45,
          0.1,
          SITE_LAYOUT.loadTestBay.z
        );
      }
    }
    if (heavyBeam) {
      if (state.crane.loadTestActive === 'heavy' && state.crane.loadTestProgress > 0.25 && state.crane.loadTestProgress < 0.85) {
        heavyBeam.position.set(hookWorld.x, Math.max(0.1, hookWorldY), hookWorld.z);
      } else {
        heavyBeam.position.set(
          SITE_LAYOUT.loadTestBay.x + 0.45,
          0.1,
          SITE_LAYOUT.loadTestBay.z
        );
      }
    }

    // Unsafe Building Blocks
    state.unsafeBlocks.forEach((b, idx) => {
      const mesh = shakyBlocks[idx];
      if (!mesh) return;
      mesh.visible = !b.cleared;
      if (b.cleared) return;
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(b.rotX, b.rotY, b.rotZ);
      const fadeScale = b.knocked ? THREE.MathUtils.clamp(b.fadeTimer / 0.9, 0.05, 1) : 1;
      mesh.scale.setScalar(fadeScale);
    });

    // Debris Mounds
    state.debris.forEach((d, idx) => {
      const g = debrisPiles[idx];
      if (!g) return;
      g.visible = !d.cleared;
      if (d.cleared) return;
      const dropY = d.inDump ? -0.35 * (1 - d.fallTimer / 0.55) : 0;
      const dropScale = d.inDump ? Math.max(0.05, d.fallTimer / 0.55) : 1;
      g.position.set(d.x, dropY, d.z);
      g.rotation.y = d.rotY;
      g.scale.setScalar(dropScale);
    });

    // Project Landmarks (only activeProjectId is visible; staged, carried, or placed!)
    const nextUnplaced = state.pieces.find((p) => !p.placed && state.crane.carryingPieceId !== p.id);
    landmarks[state.activeProjectId]?.dress();
    for (const projId of Object.keys(landmarks) as ConstructionProjectId[]) {
      const rig = landmarks[projId]!;
      const isCurrent = projId === state.activeProjectId;

      for (const piece of state.pieces) {
        const pieceGroup = rig.pieces[piece.id];
        pieceGroup.visible = isCurrent;
        if (!isCurrent) continue;

        if (piece.placed) {
          const bounce =
            piece.placeProgress < 1
              ? Math.sin(piece.placeProgress * Math.PI) * 0.16
              : 0;
          pieceGroup.position.set(
            SITE_LAYOUT.buildPad.x,
            0.08 + PIECE_STACK_HEIGHTS[piece.id] + bounce,
            SITE_LAYOUT.buildPad.z
          );
          pieceGroup.scale.setScalar(0.85 + piece.placeProgress * 0.15);
          pieceGroup.rotation.set(0, 0, 0);
        } else if (state.crane.carryingPieceId === piece.id) {
          pieceGroup.position.set(hookWorld.x, Math.max(0.2, hookWorldY - 0.12), hookWorld.z);
          pieceGroup.scale.setScalar(0.56);
          pieceGroup.rotation.y = Math.sin(t * 2.2) * 0.08;
        } else {
          const isNext = nextUnplaced?.id === piece.id;
          const bob = isNext ? Math.sin(t * 3.5) * 0.06 : 0;
          pieceGroup.position.set(piece.pickupX, 0.1 + bob, piece.pickupZ);
          pieceGroup.scale.setScalar(isNext ? 0.44 + Math.sin(t * 4) * 0.02 : 0.4);
          pieceGroup.rotation.y = isNext ? Math.sin(t * 1.4) * 0.25 : 0;
        }
      }

      if (isCurrent && state.stage === 'complete') rig.play(t);
    }

    if (foundationTest) {
      const { group, block, bubble, halo } = foundationTest;
      group.visible = state.activeFoundationTest !== null && state.foundationTestTimer > 0;
      if (group.visible) {
        const isUneven = state.activeFoundationTest === 'uneven';
        const spot = isUneven && state.padFlat ? SITE_LAYOUT.foundationTestPatch : SITE_LAYOUT.buildPad;
        group.position.set(spot.x, 0.12, spot.z);
        if (isUneven) {
          block.rotation.z = Math.sin(state.foundationWobblePhase) * 0.32;
          block.rotation.x = Math.cos(state.foundationWobblePhase * 0.75) * 0.16;
        } else {
          block.rotation.set(0, 0, 0);
        }
        bubble.color.setHex(isUneven ? 0xe4573d : 0x35c26b);
        halo.color.copy(bubble.color);
      }
    }

    // Avatar & Mini-Bot Animation
    if (avatarRig) {
      if (avatarMoodTimer > 0) {
        avatarMoodTimer = Math.max(0, avatarMoodTimer - dt);
        if (avatarMoodTimer <= 0) avatarRig.setMood('happy');
      }
      avatarRig.animateIdle(elapsed);
      avatarRig.group.rotation.y = 0.78;
    }

    if (miniBotRig) {
      let botTarget: THREE.Vector3;
      if (state.activeVehicle === 'excavator') {
        botTarget = new THREE.Vector3(
          state.excavator.x - 0.9,
          1.95,
          state.excavator.z - 0.7
        );
      } else if (state.activeVehicle === 'bulldozer') {
        botTarget = new THREE.Vector3(
          state.bulldozer.x + 0.9,
          1.95,
          state.bulldozer.z - 0.7
        );
      } else {
        const hp = getCraneHookWorldPosition(state.crane);
        botTarget = new THREE.Vector3(hp.x - 1.1, 2.4, hp.z - 0.8);
      }
      miniBotRig.update(elapsed, botTarget);
    }
  }

  function resolveTapHit(ev: DiscoveryPointerEvent): HitTargetInfo | null {
    if (!cameraRef || !sceneRef) return null;
    setRaycasterFromEvent(raycaster, ev, cameraRef);
    const hits = raycaster.intersectObjects(sceneRef.children, true);
    for (const hit of hits) {
      if (hit.object.userData.shownWith?.visible === false) continue;
      const target = hit.object.userData.hitTarget as HitTargetInfo | undefined;
      if (target) return target;
    }
    return null;
  }

  function handleTapTarget(target: HitTargetInfo): void {
    if (!ctxRef) return;

    if (target.kind === 'vehicle') {
      setActiveVehicle(state, target.vehicleId);
      ctxRef.audio.playUiTap();
      pushHud(true);
      return;
    }

    if (target.kind === 'unsafe-building') {
      const events = triggerExcavatorDig(state);
      ctxRef.audio.playUiTap();
      handleStepEvents(events, 0);
      pushHud();
      return;
    }

    if (target.kind === 'debris' || target.kind === 'dump-chute') {
      const debrisId = target.kind === 'debris' ? target.debrisId : undefined;
      const events = triggerBulldozerPush(state, debrisId);
      ctxRef.audio.playUiTap();
      handleStepEvents(events, 0);
      pushHud();
      return;
    }

    if (target.kind === 'pickup-piece' || target.kind === 'build-pad') {
      if (state.activeVehicle === 'excavator' && getRemainingUnsafeBlocks(state) > 0) {
        const events = triggerExcavatorDig(state);
        handleStepEvents(events, 0);
      } else if (
        target.kind === 'build-pad' &&
        state.activeVehicle === 'bulldozer' &&
        getRemainingDebris(state) > 0
      ) {
        const events = triggerBulldozerPush(state);
        handleStepEvents(events, 0);
      } else {
        const pieceId = target.kind === 'pickup-piece' ? target.pieceId : undefined;
        const events = triggerCraneAction(state, pieceId);
        handleStepEvents(events, 0);
      }
      ctxRef.audio.playUiTap();
      pushHud();
      return;
    }

    if (target.kind === 'load-test') {
      const events = triggerCraneLoadTest(state, target.loadKind);
      ctxRef.audio.playUiTap();
      handleStepEvents(events, 0);
      pushHud();
      return;
    }
  }

  function handleGroundTapAutoDrive(ev: DiscoveryPointerEvent): void {
    if (!cameraRef || !state.toddlerAssist) return;
    if (state.activeVehicle !== 'excavator' && state.activeVehicle !== 'bulldozer') return;

    setRaycasterFromEvent(raycaster, ev, cameraRef);
    if (raycaster.ray.intersectPlane(groundPlane, tempVec3)) {
      setVehicleAutoTarget(state, state.activeVehicle, tempVec3.x, tempVec3.z, false);
      ctxRef?.audio.playPop();
    }
  }

  return {
    id: 'construction',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;

      const settings = ctx.getSettings();
      const progress = ctx.getProgress();

      const completedConstructionProjects = progress.completedProjects.filter(
        (p): p is ConstructionProjectId =>
          p === 'playground' || p === 'science-tower' || p === 'windmill-park'
      );

      state = createConstructionState({
        earnedStarIds: progress.earnedStarIds,
        completedProjects: completedConstructionProjects,
        toddlerAssist: settings.toddlerAssist,
      });

      particles = new BurstParticleSystem(scene, disposal);
      calm = wantsCalm();
      paints = new ToyPaints(disposal);
      buildEnvironment(scene, paints);
      lastPaintId = '';
      applyVehiclePaint(progress.equipped.vehiclePaint);
      lastAvatarKey = '';
      rebuildAvatarAndBuddy(progress);

      updateCameraFraming(
        window.innerWidth || 1024,
        window.innerHeight || 768,
        ctx.isPortrait(),
        true
      );
      cameraRig.update(camera, 0.016);
      syncVisuals(0.016, 0);
      pushHud(true);
    },

    update(dt, elapsed) {
      if (!sceneRef || !cameraRef) return;
      dustSpawnCooldown = Math.max(0, dustSpawnCooldown - dt);

      const events = stepConstruction(state, dt);
      handleStepEvents(events, elapsed);

      particles?.update(dt);
      cameraRig.update(cameraRef, dt);
      syncVisuals(dt, elapsed);
      pushHud();
    },

    onResize(width, height, isPortrait) {
      updateCameraFraming(width, height, isPortrait, false);
    },

    onPointerDown(ev) {
      pendingTapTarget = resolveTapHit(ev);
      isPeeking = pendingTapTarget === null;
    },

    onPointerMove(ev) {
      if (isPeeking) {
        const w = Math.max(1, window.innerWidth || 800);
        const h = Math.max(1, window.innerHeight || 600);
        cameraRig.applyPeekDelta((ev.dx / w) * 2, (ev.dy / h) * 2);
      }
    },

    onPointerUp(ev) {
      if (isPeeking) {
        cameraRig.releasePeek();
        isPeeking = false;
      }
      if (ev.isTap) {
        const target = pendingTapTarget ?? resolveTapHit(ev);
        if (target) {
          handleTapTarget(target);
        } else {
          handleGroundTapAutoDrive(ev);
        }
      }
      pendingTapTarget = null;
    },

    onJoystick(dx, dy, active) {
      setJoystickInput(state, dx, dy, active);
    },

    onHudAction(actionId) {
      if (!ctxRef) return;

      switch (actionId) {
        case 'veh-excavator':
          setActiveVehicle(state, 'excavator');
          ctxRef.audio.playUiTap();
          break;
        case 'veh-bulldozer':
          setActiveVehicle(state, 'bulldozer');
          ctxRef.audio.playUiTap();
          break;
        case 'veh-crane':
          setActiveVehicle(state, 'crane');
          ctxRef.audio.playUiTap();
          break;
        case 'action-primary': {
          let events: ConstructionStepEvents;
          if (state.activeVehicle === 'excavator') {
            events = triggerExcavatorDig(state);
          } else if (state.activeVehicle === 'bulldozer') {
            events = triggerBulldozerPush(state);
          } else {
            events = triggerCraneAction(state);
          }
          ctxRef.audio.playUiTap();
          handleStepEvents(events, 0);
          break;
        }
        case 'test-foundation':
        case 'exp-foundation': {
          const events = triggerFoundationTest(state, 'auto');
          ctxRef.audio.playUiTap();
          handleStepEvents(events, 0);
          break;
        }
        case 'test-crane-load': {
          const events = triggerCraneLoadTest(state, 'toggle');
          ctxRef.audio.playUiTap();
          handleStepEvents(events, 0);
          break;
        }
        case 'exp-load-light': {
          const events = triggerCraneLoadTest(state, 'light');
          ctxRef.audio.playUiTap();
          handleStepEvents(events, 0);
          break;
        }
        case 'exp-load-heavy': {
          const events = triggerCraneLoadTest(state, 'heavy');
          ctxRef.audio.playUiTap();
          handleStepEvents(events, 0);
          break;
        }
        case 'proj-playground':
          switchProject(state, 'playground', state.stage === 'complete');
          ctxRef.audio.playUiTap();
          break;
        case 'proj-science-tower':
          switchProject(state, 'science-tower', state.stage === 'complete');
          ctxRef.audio.playUiTap();
          break;
        case 'proj-windmill-park':
          switchProject(state, 'windmill-park', state.stage === 'complete');
          ctxRef.audio.playUiTap();
          break;
        case 'next-project':
          advanceToNextProject(state);
          ctxRef.audio.playPop();
          break;
        case 'reset-site':
          switchProject(state, state.activeProjectId, true);
          ctxRef.audio.playUiTap();
          break;
        default:
          break;
      }
      pushHud(true);
    },

    onSettingsChange(settings, progress) {
      state.toddlerAssist = settings.toddlerAssist;
      applyVehiclePaint(progress.equipped.vehiclePaint);
      rebuildAvatarAndBuddy(progress);
      pushHud(true);
    },

    dispose() {
      if (particles) {
        particles.dispose();
        particles = null;
      }
      avatarDisposal.disposeAll();
      vehicleDisposal.disposeAll();
      if (sceneRef) {
        sceneRef.fog = null;
        disposal.disposeAll(sceneRef);
      } else {
        disposal.disposeAll();
      }
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
      paints = null;
      excavator = null;
      bulldozer = null;
      crane = null;
      rubble = null;
      levelRingMat = null;
      dumpArrow = null;
      lightCrate = null;
      heavyBeam = null;
      foundationTest = null;
      avatarRig = null;
      miniBotRig = null;
      shakyBlocks = [];
      debrisPiles = [];
      clouds = [];
      landmarks = {};
    },
  };
}
