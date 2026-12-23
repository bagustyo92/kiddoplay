import * as THREE from 'three';
import { createChildAvatarMesh, createMiniBotHelperMesh, type ChildAvatarRig, type MiniBotRig } from '../three/explorer';
import { outfitLook } from '../art/explorerArt';
import { buildClinic } from '../three/clinic';
import { ToyPaints, followTheme, skipTaps, tapTarget, wantsCalm, whitened } from '../three/craft';
import {
  ORGAN_PAINT,
  RECESS_FLOOR,
  ROUTES,
  STOMACH_AT,
  buildBolus,
  buildFizz,
  buildFood,
  buildTummy,
  createOrganKit,
  paintBoard,
  type OrganKit,
} from '../three/organs';
import {
  BurstParticleSystem,
  createStandardStudioLights,
  DisposalRegistry,
  setRaycasterFromEvent,
  SmartCameraRig,
} from '../three/shared';
import type {
  DiscoveryHudButton,
  DiscoveryHudState,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
} from '../types';
import type {
  DiscoveryAvatarGender,
  DiscoveryEquippedCosmetics,
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
} from '../../../core/types';
import {
  getDigestionPathProgress,
  getFoodDef,
  getOrganDef,
  HUMAN_BODY_FOODS,
  HUMAN_BODY_ORGAN_IDS,
  HumanBodyLogic,
  type DigestionStage,
  type HumanBodyEvent,
  type HumanBodyFoodId,
  type HumanBodyOrganId,
} from './humanBodyLogic';

interface OrganVisualSlot {
  id: HumanBodyOrganId;
  solidGroup: THREE.Group;
  /** Flat glowing shape that shows where the organ belongs. */
  recess: THREE.Mesh;
  recessGlow: THREE.MeshBasicMaterial;
  /** Circles the place a child should look at next. */
  ring: THREE.Mesh;
  hitMesh: THREE.Mesh;
  localAnchor: THREE.Vector3;
}

interface FlyAnimation {
  organId: HumanBodyOrganId;
  elapsed: number;
  duration: number;
  startLocal: THREE.Vector3;
}

interface AmbientBubble {
  mesh: THREE.Object3D;
  baseOffset: THREE.Vector3;
  phase: number;
  speed: number;
}

type DragMode = 'none' | 'peek' | 'organ-drag' | 'stomach-rub';

const STAGE_LABELS: Record<
  Exclude<DigestionStage, 'idle' | 'done'>,
  { icon: string; id: string; en: string }
> = {
  mouth: { icon: 'mouth', id: 'Mengunyah di Mulut', en: 'Chewing in Mouth' },
  esophagus: { icon: 'esophagus', id: 'Turun di Kerongkongan', en: 'Sliding Down Esophagus' },
  stomach: { icon: 'stomach', id: 'Mengaduk di Lambung', en: 'Churning in Stomach' },
  'small-intestine': { icon: 'smallIntestine', id: 'Menyerap Sari Makanan', en: 'Absorbing Nutrients' },
  'large-intestine': { icon: 'largeIntestine', id: 'Menuju Usus Besar', en: 'Moving to Large Intestine' },
};

const RECESS_COLOURS = Object.fromEntries(
  HUMAN_BODY_ORGAN_IDS.map((id) => [id, { floor: new THREE.Color(RECESS_FLOOR[id]), bright: new THREE.Color(ORGAN_PAINT[id]) }])
) as Record<HumanBodyOrganId, { floor: THREE.Color; bright: THREE.Color }>;

export function createHumanBodyScene(): DiscoverySceneController {
  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;

  const sceneDisposal = new DisposalRegistry();
  const avatarDisposal = new DisposalRegistry();
  const miniBotDisposal = new DisposalRegistry();
  let bursts: BurstParticleSystem | null = null;

  const cameraRig = new SmartCameraRig();
  const raycaster = new THREE.Raycaster();
  const logic = new HumanBodyLogic();

  let avatar: ChildAvatarRig | null = null;
  let miniBot: MiniBotRig | null = null;
  let torsoOrganRoot: THREE.Group | null = null;
  let mouthAnchor: THREE.Group | null = null;
  let jawPivot: THREE.Object3D | null = null;
  let stomachGroup: THREE.Group | null = null;
  let esophagusPulseRing: THREE.Object3D | null = null;
  let largeIntestineBeads: THREE.Object3D[] = [];
  let calm = false;
  let boardMap: THREE.CanvasTexture | null = null;

  const organSlots = new Map<HumanBodyOrganId, OrganVisualSlot>();
  const organHitMeshes: THREE.Mesh[] = [];
  const flyAnimations = new Map<HumanBodyOrganId, FlyAnimation>();
  const snapPopTimers = new Map<HumanBodyOrganId, number>();
  const mismatchShakeTimers = new Map<HumanBodyOrganId, number>();

  // Ambient effect pools inside stomach / small intestine
  let gasBubbles: AmbientBubble[] = [];
  let greaseBubbles: AmbientBubble[] = [];
  let vitaminOrbs: AmbientBubble[] = [];

  // Active 3D food + bolus traveler
  let activeFoodContainer: THREE.Group | null = null;
  const foodToyMeshes = new Map<HumanBodyFoodId, THREE.Group>();
  let bolusMesh: THREE.Mesh | null = null;
  let bolusMat: THREE.MeshLambertMaterial | null = null;

  // Dragging ghost for puzzle phase
  let dragGhostGroup: THREE.Group | null = null;
  const dragGhostMeshes = new Map<HumanBodyOrganId, THREE.Group>();
  let draggedOrganId: HumanBodyOrganId | null = null;
  let dragMode: DragMode = 'none';
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.36);
  const dragHitPoint = new THREE.Vector3();

  // Cached cosmetic signature so we only rebuild avatar/bot when needed
  let lastAvatarSignature = '';
  let lastBuddyId = '';

  // Timers & state flags
  let isPortraitView = false;
  let chewSfxTimer = 0;
  let stomachChurnBounce = 0;
  let stomachRubCooldown = 0;
  let lastCueActive = false;

  const tempVecA = new THREE.Vector3();
  const tempVecB = new THREE.Vector3();
  const botTarget = new THREE.Vector3();

  const isToddlerAssist = (): boolean => ctxRef?.getSettings().toddlerAssist ?? true;

  function buildAmbientPools(parent: THREE.Group, paints: ToyPaints): void {
    const fizz = buildFizz(sceneDisposal, paints);
    const pool = (count: number, look: (i: number) => THREE.Mesh, at: (i: number) => THREE.Vector3, phase: (i: number) => number, speed: (i: number) => number): AmbientBubble[] =>
      Array.from({ length: count }, (_, i) => {
        const mesh = look(i).clone();
        mesh.visible = false;
        parent.add(mesh);
        return { mesh, baseOffset: at(i), phase: phase(i), speed: speed(i) };
      });
    gasBubbles = pool(
      6,
      () => fizz.gas,
      (i) => new THREE.Vector3(0.05 + ((i % 3) - 1) * 0.065, 0.02 + Math.floor(i / 3) * 0.05, 0.16),
      (i) => i * 1.15,
      (i) => 2.6 + (i % 3) * 0.55
    );
    greaseBubbles = pool(
      6,
      () => fizz.grease,
      (i) => new THREE.Vector3(0.05 + Math.cos(i * 1.05) * 0.06, 0.03 + Math.sin(i * 1.05) * 0.05, 0.165),
      (i) => i * 0.9,
      (i) => 1.9 + (i % 2) * 0.5
    );
    vitaminOrbs = pool(
      8,
      (i) => (i % 2 ? fizz.sparkle : fizz.vitamin),
      () => new THREE.Vector3(0, -0.12, 0.12),
      (i) => (i / 8) * Math.PI * 2,
      (i) => 2.2 + (i % 3) * 0.4
    );
  }

  /** Organs, their places on the board and the travelling food. They outlive a change of clothes. */
  function buildOrgans(paints: ToyPaints, kit: OrganKit): void {
    torsoOrganRoot = new THREE.Group();
    torsoOrganRoot.name = 'torso-organs';
    mouthAnchor = new THREE.Group();
    mouthAnchor.name = 'mouth-organ-anchor';
    mouthAnchor.position.set(0, -0.155, 0.348);

    const slotSpecs: Array<{ id: HumanBodyOrganId; anchor: THREE.Vector3; hitCenter: THREE.Vector3; hitRadius: number }> = [
      { id: 'mouth', anchor: new THREE.Vector3(), hitCenter: new THREE.Vector3(0, 0, 0.02), hitRadius: 0.16 },
      { id: 'esophagus', anchor: new THREE.Vector3(), hitCenter: new THREE.Vector3(0.01, 0.23, 0.08), hitRadius: 0.14 },
      { id: 'stomach', anchor: new THREE.Vector3(...STOMACH_AT), hitCenter: new THREE.Vector3(0.055, 0.03, 0.105), hitRadius: 0.16 },
      { id: 'small-intestine', anchor: new THREE.Vector3(), hitCenter: new THREE.Vector3(0, -0.125, 0.095), hitRadius: 0.135 },
      { id: 'large-intestine', anchor: new THREE.Vector3(), hitCenter: new THREE.Vector3(0, -0.14, 0.072), hitRadius: 0.2 },
    ];
    const ringGeo = sceneDisposal.trackGeo(whitened(new THREE.TorusGeometry(0.088, 0.008, 6, 28)));
    const ringMat = sceneDisposal.trackMat(paints.lit.clone());
    ringMat.color.set('#FFFFFF');

    for (const { id, anchor, hitCenter, hitRadius } of slotSpecs) {
      const parent = id === 'mouth' ? mouthAnchor : torsoOrganRoot;
      const organ = kit.make(id);
      jawPivot = organ.jaw ?? jawPivot;
      esophagusPulseRing = organ.ring ?? esophagusPulseRing;
      largeIntestineBeads = organ.beads ?? largeIntestineBeads;
      if (id === 'stomach') stomachGroup = organ.group;

      const { mesh: recess, material: recessGlow } = kit.glow(id);
      const ring = skipTaps(new THREE.Mesh(ringGeo, ringMat));
      ring.position.set(hitCenter.x, hitCenter.y, id === 'mouth' ? 0.03 : 0.17);
      const hitMesh = tapTarget(sceneDisposal, [new THREE.SphereGeometry(hitRadius, 10, 8)]);
      hitMesh.position.copy(hitCenter);
      hitMesh.userData.organId = id;
      parent.add(organ.group, recess, ring, hitMesh);
      organHitMeshes.push(hitMesh);
      organSlots.set(id, { id, solidGroup: organ.group, recess, recessGlow, ring, hitMesh, localAnchor: anchor });
    }

    activeFoodContainer = new THREE.Group();
    activeFoodContainer.visible = false;
    torsoOrganRoot.add(activeFoodContainer);
    for (const { id } of HUMAN_BODY_FOODS) {
      const toy = buildFood(sceneDisposal, paints, id);
      toy.visible = false;
      activeFoodContainer.add(toy);
      foodToyMeshes.set(id, toy);
    }
    const bolus = buildBolus(sceneDisposal, paints);
    bolusMesh = bolus.mesh;
    bolusMat = bolus.material;
    bolusMesh.visible = false;
    activeFoodContainer.add(bolusMesh);
    buildAmbientPools(torsoOrganRoot, paints);
  }

  function buildAvatar(scene: THREE.Scene, gender: DiscoveryAvatarGender, equipped: DiscoveryEquippedCosmetics): void {
    if (avatar) scene.remove(avatar.group);
    avatarDisposal.disposeAll();
    flyAnimations.clear();
    snapPopTimers.clear();
    mismatchShakeTimers.clear();

    avatar = createChildAvatarMesh(avatarDisposal, { gender, zoneMode: 'casual', equipped, mouthless: true });
    avatar.group.name = 'human-body-avatar';
    avatar.setMood(logic.state.avatarMood);
    scene.add(avatar.group);

    // The arms move out a little to make room for the tummy window, which takes the place of the chest.
    avatar.leftArm.position.set(-0.37, 1.02, 0);
    avatar.rightArm.position.set(0.37, 1.02, 0);
    for (const child of avatar.body.children) child.visible = false;
    if (boardMap) avatar.body.add(buildTummy(avatarDisposal, new ToyPaints(avatarDisposal), boardMap, outfitLook('casual', equipped.outfit)));
    if (torsoOrganRoot) avatar.body.add(torsoOrganRoot);
    if (mouthAnchor) avatar.head.add(mouthAnchor);
    for (const slot of organSlots.values()) slot.solidGroup.scale.setScalar(1);
    syncOrganVisibility();
  }

  function buildDragGhost(scene: THREE.Scene, kit: OrganKit): void {
    dragGhostMeshes.clear();
    dragGhostGroup = new THREE.Group();
    dragGhostGroup.name = 'organ-drag-ghost';
    dragGhostGroup.visible = false;

    for (const id of HUMAN_BODY_ORGAN_IDS) {
      const built = kit.make(id);
      // Re-center stomach & others around local origin for smooth dragging
      if (id === 'esophagus') {
        built.group.position.set(0, -0.23, -0.06);
      } else if (id === 'small-intestine') {
        built.group.position.set(0, 0.13, -0.08);
      } else if (id === 'large-intestine') {
        built.group.position.set(0, 0.13, -0.06);
      }
      const wrapper = new THREE.Group();
      wrapper.add(built.group);
      wrapper.scale.setScalar(1.35);
      wrapper.visible = false;
      dragGhostGroup.add(wrapper);
      dragGhostMeshes.set(id, wrapper);
    }

    scene.add(dragGhostGroup);
    sceneDisposal.trackObject(dragGhostGroup);
  }

  function buildMiniBot(scene: THREE.Scene, buddyId: string): void {
    if (miniBot) {
      scene.remove(miniBot.group);
    }
    miniBotDisposal.disposeAll();
    miniBot = createMiniBotHelperMesh(miniBotDisposal, buddyId);
    miniBot.group.position.set(isPortraitView ? 0.88 : 1.15, 1.45, 0.2);
    scene.add(miniBot.group);
  }

  function buildEnvironment(scene: THREE.Scene, paints: ToyPaints): void {
    const backdrop = new THREE.Color();
    scene.background = backdrop;
    followTheme(sceneDisposal, (night) => backdrop.set(night ? '#3B3A5E' : '#FBEBD3'));
    createStandardStudioLights(scene, sceneDisposal, 'clinic');
    scene.add(buildClinic(sceneDisposal, paints));
  }

  function updateCameraFraming(immediate = false): void {
    const s = logic.state;
    let lookY = isPortraitView ? 0.88 : 0.96;
    let lookX = isPortraitView ? 0.02 : 0.12;
    let baseZ = isPortraitView ? 4.45 : 3.45;
    let baseY = isPortraitView ? 1.15 : 1.12;
    const fov = isPortraitView ? 48 : 44;

    if (s.phase === 'digestion' && logic.isDigesting()) {
      if (s.stage === 'mouth') {
        lookY = 1.24;
        lookX = 0.04;
        baseZ -= 0.55;
        baseY = 1.32;
      } else if (s.stage === 'esophagus' || s.stage === 'stomach') {
        lookY = 0.92;
        lookX = 0.06;
        baseZ -= 0.4;
        baseY = 1.02;
      } else {
        lookY = 0.76;
        lookX = 0.04;
        baseZ -= 0.35;
        baseY = 0.92;
      }
    }

    cameraRig.setTarget(
      new THREE.Vector3(lookX, baseY, baseZ),
      new THREE.Vector3(lookX, lookY, 0),
      fov,
      immediate
    );
  }

  function syncOrganVisibility(): void {
    for (const [id, slot] of organSlots) {
      const placed = logic.isOrganPlaced(id);
      const isFlying = flyAnimations.has(id);
      slot.solidGroup.visible = placed || isFlying;
      if (!isFlying) {
        slot.solidGroup.position.copy(slot.localAnchor);
      }
      slot.recess.visible = !placed;
      slot.ring.visible = false;
    }
  }

  function getSocketWorldCenter(slot: OrganVisualSlot, out: THREE.Vector3): THREE.Vector3 {
    slot.hitMesh.getWorldPosition(out);
    return out;
  }

  function pushHud(): void {
    if (!ctxRef) return;
    const s = logic.state;

    if (s.phase === 'puzzle') {
      const remaining = logic.getRemainingOrgans();
      const nextOrgan = logic.getNextUnplacedOrgan();
      const cueActive = logic.isIdleCueActive();

      const trayItems: DiscoveryHudButton[] = remaining.map((o) => ({
        id: `organ-${o.id}`,
        icon: o.icon,
        labelId: o.labelId,
        labelEn: o.labelEn,
        active: s.selectedOrgan === o.id,
        accent: o.colorHex,
        pulse: cueActive && nextOrgan === o.id,
      }));

      const toggleButtons: DiscoveryHudButton[] = [];
      if (
        s.earnedStarIds.includes('body-puzzle') ||
        ctxRef.getProgress().earnedStarIds.includes('body-puzzle')
      ) {
        toggleButtons.push({
          id: 'jump-digestion',
          icon: 'apple',
          labelId: 'Makan',
          labelEn: 'Feed Food',
          accent: '#22C55E',
        });
      }

      const hud: DiscoveryHudState = {
        zoneId: 'human-body',
        trayItems,
        toggleButtons,
        primaryAction: null,
        showJoystick: false,
        statusPill: {
          icon: 'puzzle',
          labelId: 'Pasang 5 Organ',
          labelEn: 'Place 5 Organs',
          progress: s.placedOrgans.length,
          max: HUMAN_BODY_ORGAN_IDS.length,
          accent: '#FF6B8B',
        },
      };
      ctxRef.updateHud(hud);
      return;
    }

    // Digestion phase HUD
    const digesting = logic.isDigesting();
    const trayItems: DiscoveryHudButton[] = HUMAN_BODY_FOODS.map((f) => ({
      id: `food-${f.id}`,
      icon: f.icon,
      labelId: f.labelId,
      labelEn: f.labelEn,
      active: s.activeFood === f.id,
      disabled: digesting && s.activeFood !== f.id,
      accent: f.colorHex,
    }));

    const toggleButtons: DiscoveryHudButton[] = [
      {
        id: 'toggle-posture',
        icon: s.posture === 'sit' ? 'chair' : 'runner',
        labelId: s.posture === 'sit' ? 'Duduk Tenang' : 'Makan Sambil Lari',
        labelEn: s.posture === 'sit' ? 'Calm Sit' : 'Eat & Run',
        active: s.posture === 'run',
        accent: s.posture === 'run' ? '#EC4899' : '#22C55E',
      },
      {
        id: 'reset-puzzle',
        icon: 'puzzle',
        labelId: 'Ulang Puzzle',
        labelEn: 'Replay Puzzle',
      },
    ];

    const primaryAction: DiscoveryHudButton | null =
      s.stage === 'stomach'
        ? {
            id: 'churn-stomach',
            icon: 'churn',
            labelId: 'Aduk!',
            labelEn: 'Churn!',
            pulse: true,
            accent: '#FB7185',
          }
        : null;

    let statusPill: DiscoveryHudState['statusPill'];
    if (s.stage === 'done') {
      statusPill = {
        icon: 'party',
        labelId: 'Selesai Dicerna!',
        labelEn: 'Digested!',
        progress: 100,
        max: 100,
        accent: '#10B981',
      };
    } else if (s.stage !== 'idle' && s.activeFood) {
      const stageMeta = STAGE_LABELS[s.stage];
      const overallPct = Math.round(
        getDigestionPathProgress(s.stage, s.stageProgress) * 100
      );
      statusPill = {
        icon: stageMeta.icon,
        labelId: stageMeta.id,
        labelEn: stageMeta.en,
        progress: overallPct,
        max: 100,
        accent: s.isTummyUpset ? '#EC4899' : getFoodDef(s.activeFood).colorHex,
      };
    } else {
      statusPill = {
        icon: 'meal',
        labelId: 'Pilih Makanan',
        labelEn: 'Pick a Food',
        accent: '#22C55E',
      };
    }

    ctxRef.updateHud({
      zoneId: 'human-body',
      trayItems,
      toggleButtons,
      primaryAction,
      showJoystick: false,
      statusPill,
    });
  }

  function handleLogicEvents(events: HumanBodyEvent[]): void {
    if (!ctxRef) return;
    let shouldPushHud = false;

    for (const ev of events) {
      switch (ev.type) {
        case 'organ-selected': {
          ctxRef.audio.playUiTap();
          shouldPushHud = true;
          break;
        }
        case 'organ-placed': {
          const isFlying = flyAnimations.has(ev.organId);
          if (!isFlying) {
            ctxRef.audio.playSnap();
            snapPopTimers.set(ev.organId, 0.001);
            const slot = organSlots.get(ev.organId);
            if (slot && bursts) {
              getSocketWorldCenter(slot, tempVecA);
              const def = getOrganDef(ev.organId);
              bursts.spawnBurst(
                tempVecA,
                12,
                [def.meshColor, 0xfef08a, 0xffffff],
                'sparkle'
              );
            }
          }
          syncOrganVisibility();
          shouldPushHud = true;
          break;
        }
        case 'organ-mismatch': {
          ctxRef.audio.playPop();
          mismatchShakeTimers.set(ev.targetId, 0.45);
          break;
        }
        case 'puzzle-completed': {
          ctxRef.audio.playCelebration();
          miniBot?.celebrate();
          if (avatar && bursts) {
            tempVecA.copy(avatar.group.position).add(new THREE.Vector3(0, 1.15, 0.25));
            bursts.spawnBurst(
              tempVecA,
              22,
              [0xff6b8b, 0xfacc15, 0x38bdf8, 0x34d399],
              'confetti'
            );
          }
          ctxRef.showCallout(
            'puzzle',
            'Tubuh Lengkap! Ayo Makan!',
            "Body Complete! Let's Eat!",
            '#FF6B8B'
          );
          updateCameraFraming();
          shouldPushHud = true;
          break;
        }
        case 'puzzle-reset': {
          ctxRef.audio.playUiTap();
          flyAnimations.clear();
          hideDragGhost();
          syncOrganVisibility();
          updateCameraFraming();
          shouldPushHud = true;
          break;
        }
        case 'posture-changed': {
          ctxRef.audio.playUiTap();
          if (ev.isTummyUpset) {
            ctxRef.audio.playBurp();
            ctxRef.showCallout(
              'bubbles',
              'Perut Bergas Saat Lari!',
              'Fizzy Tummy While Running!',
              '#EC4899'
            );
          } else if (ev.posture === 'sit' && logic.isDigesting()) {
            ctxRef.showCallout(
              'chair',
              'Perut Tenang Kembali!',
              'Tummy Calm Again!',
              '#22C55E'
            );
          }
          shouldPushHud = true;
          break;
        }
        case 'food-started': {
          ctxRef.audio.playPop();
          chewSfxTimer = 0.25;
          updateCameraFraming();
          shouldPushHud = true;
          break;
        }
        case 'stage-changed': {
          if (ev.to === 'stomach') {
            ctxRef.audio.playGurgle();
          } else if (ev.to === 'small-intestine') {
            ctxRef.audio.playSnap();
          } else if (ev.to === 'large-intestine') {
            ctxRef.audio.playPop();
          }
          updateCameraFraming();
          shouldPushHud = true;
          break;
        }
        case 'stomach-churned': {
          stomachChurnBounce = 1.0;
          if (ev.isTummyUpset) {
            ctxRef.audio.playBurp();
          } else {
            ctxRef.audio.playGurgle();
          }
          if (stomachGroup && bursts) {
            stomachGroup.getWorldPosition(tempVecA);
            bursts.spawnBurst(
              tempVecA,
              6,
              ev.isTummyUpset
                ? [0xa3e635, 0xfef08a]
                : ev.isGreasy
                  ? [0xfacc15, 0xfb923c]
                  : [0x34d399, 0xfef08a],
              'sparkle'
            );
          }
          break;
        }
        case 'vitamin-burst': {
          if (torsoOrganRoot && bursts) {
            torsoOrganRoot.getWorldPosition(tempVecA);
            tempVecA.y -= 0.1;
            tempVecA.z += 0.12;
            bursts.spawnBurst(
              tempVecA,
              6,
              [0x34d399, 0xfde047, 0x38bdf8],
              'sparkle'
            );
          }
          break;
        }
        case 'grease-bubble': {
          if (stomachGroup && bursts) {
            stomachGroup.getWorldPosition(tempVecA);
            tempVecA.z += 0.1;
            bursts.spawnBurst(tempVecA, 4, [0xfacc15, 0xf97316], 'water');
          }
          break;
        }
        case 'tummy-upset-bubble': {
          ctxRef.audio.playBurp();
          if (stomachGroup && bursts) {
            stomachGroup.getWorldPosition(tempVecA);
            tempVecA.z += 0.1;
            bursts.spawnBurst(tempVecA, 5, [0xa3e635, 0xfef08a], 'water');
          }
          break;
        }
        case 'digestion-completed': {
          ctxRef.audio.playCelebration();
          miniBot?.celebrate();
          if (torsoOrganRoot && bursts) {
            tempVecA.set(0, -0.32, 0.08);
            torsoOrganRoot.localToWorld(tempVecA);
            bursts.spawnBurst(tempVecA, 12, [0xffffff, 0xfef08a, 0xd9f99d], 'dust');
            bursts.spawnBurst(
              tempVecA,
              16,
              [0x34d399, 0xfacc15, 0xff6b8b, 0x38bdf8],
              'confetti'
            );
          }
          const foodDef = getFoodDef(ev.foodId);
          ctxRef.showCallout(
            foodDef.icon,
            ev.category === 'healthy' ? 'Plop! Energi Penuh!' : 'Plop! Selesai Dicerna!',
            ev.category === 'healthy' ? 'Poof! Vitamin Boost!' : 'Poof! Digestion Complete!',
            ev.category === 'healthy' ? '#10B981' : '#F59E0B'
          );
          updateCameraFraming();
          shouldPushHud = true;
          break;
        }
        case 'star-earned': {
          ctxRef.awardStar(ev.starId);
          break;
        }
      }
    }

    if (avatar) {
      avatar.setMood(logic.state.avatarMood);
    }
    if (shouldPushHud) {
      pushHud();
    }
  }

  function startFlyPlacement(organId: HumanBodyOrganId): void {
    const slot = organSlots.get(organId);
    if (avatar && slot && slot.solidGroup.parent) {
      const startLocal = avatar.group.position
        .clone()
        .add(new THREE.Vector3(0, 0.16, 0.72));
      slot.solidGroup.parent.worldToLocal(startLocal);
      flyAnimations.set(organId, {
        organId,
        elapsed: 0,
        duration: 0.32,
        startLocal,
      });
    }

    const res = logic.placeOrgan(organId);
    if (!res.placed) {
      flyAnimations.delete(organId);
      return;
    }

    ctxRef?.audio.playPop();
    handleLogicEvents(res.events);
  }

  function hideDragGhost(): void {
    if (dragGhostGroup) {
      dragGhostGroup.visible = false;
    }
    for (const mesh of dragGhostMeshes.values()) {
      mesh.visible = false;
    }
    draggedOrganId = null;
  }

  function showDragGhostAt(organId: HumanBodyOrganId, ev: DiscoveryPointerEvent): void {
    if (!cameraRef || !dragGhostGroup) return;
    draggedOrganId = organId;
    for (const [id, mesh] of dragGhostMeshes) {
      mesh.visible = id === organId;
    }
    dragGhostGroup.visible = true;
    setRaycasterFromEvent(raycaster, ev, cameraRef);
    if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
      dragGhostGroup.position.copy(dragHitPoint);
    }
  }

  /** Food rides on the front of the organs, where a child can follow it. */
  function showBolusAt(spot: THREE.Vector3, forward: number): void {
    activeFoodContainer?.position.set(spot.x, spot.y, spot.z + forward);
  }

  function updateFoodTravelerVisual(elapsed: number): void {
    if (!activeFoodContainer || !bolusMesh || !bolusMat || !torsoOrganRoot) return;
    const s = logic.state;
    const foodId = s.activeFood;

    if (!foodId || s.stage === 'idle' || s.stage === 'done') {
      activeFoodContainer.visible = false;
      return;
    }

    const foodDef = getFoodDef(foodId);
    activeFoodContainer.visible = true;

    const showWholeToy = s.stage === 'mouth';
    for (const [id, toy] of foodToyMeshes) {
      toy.visible = showWholeToy && id === foodId;
    }
    bolusMesh.visible = !showWholeToy;

    if (s.stage === 'mouth' && mouthAnchor) {
      tempVecA.set(0, -0.005, 0.025);
      mouthAnchor.localToWorld(tempVecA);
      torsoOrganRoot.worldToLocal(tempVecA);
      activeFoodContainer.position.copy(tempVecA);
      const toy = foodToyMeshes.get(foodId);
      if (toy) {
        const chewScale = Math.max(0.55, 1.05 - s.stageProgress * 0.45);
        toy.scale.setScalar(chewScale);
        toy.rotation.y = elapsed * 2.5;
        toy.rotation.z = Math.sin(elapsed * 12) * 0.2;
      }
      return;
    }

    if (s.stage === 'esophagus') {
      ROUTES.esophagus.getPointAt(Math.min(1, Math.max(0, s.stageProgress)), tempVecA);
      showBolusAt(tempVecA, 0.03);
      bolusMat.color.setHex(foodDef.primaryColor);
      bolusMesh.scale.setScalar(0.95);
      return;
    }

    if (s.stage === 'stomach') {
      ROUTES.stomach.getPointAt(Math.min(0.85, s.stageProgress * 0.85), tempVecA);
      const swirlAngle = elapsed * (s.isTummyUpset ? 14 : 6.5) + stomachChurnBounce * 3;
      tempVecA.x += Math.cos(swirlAngle) * 0.028;
      tempVecA.y += Math.sin(swirlAngle) * 0.022;
      showBolusAt(tempVecA, 0.075);
      bolusMat.color.setHex(foodDef.primaryColor);
      bolusMesh.scale.setScalar(1.0 + Math.sin(elapsed * 10) * 0.14);
      return;
    }

    if (s.stage === 'small-intestine') {
      ROUTES['small-intestine'].getPointAt(Math.min(1, Math.max(0, s.stageProgress)), tempVecA);
      showBolusAt(tempVecA, 0.035);
      bolusMat.color.setHex(0xfde047);
      bolusMesh.scale.setScalar(0.82);
      return;
    }

    if (s.stage === 'large-intestine') {
      ROUTES['large-intestine'].getPointAt(Math.min(1, Math.max(0, s.stageProgress)), tempVecA);
      showBolusAt(tempVecA, 0.045);
      bolusMat.color.setHex(0xb7793a);
      bolusMesh.scale.setScalar(0.95);
    }
  }

  return {
    id: 'human-body',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;
      isPortraitView = ctx.isPortrait();

      const progress = ctx.getProgress();
      lastAvatarSignature = `${progress.avatarGender}|${progress.equipped.head}|${progress.equipped.outfit}`;
      lastBuddyId = progress.equipped.buddy;

      calm = wantsCalm();
      const paints = new ToyPaints(sceneDisposal);
      const kit = createOrganKit(sceneDisposal, paints);
      boardMap = paintBoard(sceneDisposal);
      buildEnvironment(scene, paints);
      buildOrgans(paints, kit);
      buildAvatar(scene, progress.avatarGender, progress.equipped);
      buildDragGhost(scene, kit);
      buildMiniBot(scene, progress.equipped.buddy);
      bursts = new BurstParticleSystem(scene, sceneDisposal);

      updateCameraFraming(true);
      pushHud();
    },

    update(dt, elapsed) {
      const safeDt = Math.min(0.05, Math.max(0, dt));
      const prevStage = logic.state.stage;
      const events = logic.tick(safeDt);

      // Detect automatic done -> idle transition so HUD refreshes cleanly
      if (prevStage === 'done' && logic.state.stage === 'idle') {
        pushHud();
      }

      if (events.length > 0) {
        handleLogicEvents(events);
      }

      // Check if idle cue just flipped on (at 4s) to trigger pulsing HUD button
      const cueNow = logic.isIdleCueActive();
      if (cueNow !== lastCueActive) {
        lastCueActive = cueNow;
        pushHud();
      }

      // Periodic chewing SFX while mouth chomps
      if (logic.state.stage === 'mouth') {
        chewSfxTimer -= safeDt;
        if (chewSfxTimer <= 0) {
          chewSfxTimer = logic.state.isTummyUpset ? 0.65 : 0.34;
          ctxRef?.audio.playChew();
        }
      }

      if (stomachRubCooldown > 0) {
        stomachRubCooldown = Math.max(0, stomachRubCooldown - safeDt);
      }
      if (stomachChurnBounce > 0) {
        stomachChurnBounce = Math.max(0, stomachChurnBounce - safeDt * 3.2);
      }

      // Animate avatar posture & custom taller torso proportions
      if (avatar) {
        if (logic.state.posture === 'run') {
          avatar.animateRun(elapsed);
        } else {
          avatar.animateIdle(elapsed);
        }
        avatar.body.position.y += 0.08;
        avatar.head.position.y += 0.17;
      }

      // Animate independent per-organ fly-in placements & snap bounce
      for (const [organId, anim] of flyAnimations) {
        anim.elapsed += safeDt;
        const slot = organSlots.get(organId);
        if (!slot) {
          flyAnimations.delete(organId);
          continue;
        }
        const t = Math.min(1, anim.elapsed / anim.duration);
        const eased = 1 - Math.pow(1 - t, 2);
        slot.solidGroup.visible = true;
        slot.solidGroup.position.lerpVectors(anim.startLocal, slot.localAnchor, eased);
        slot.solidGroup.position.y += Math.sin(t * Math.PI) * 0.24;
        slot.solidGroup.scale.setScalar(0.55 + 0.45 * eased);

        if (t >= 1) {
          flyAnimations.delete(organId);
          slot.solidGroup.position.copy(slot.localAnchor);
          slot.solidGroup.scale.setScalar(1);
          snapPopTimers.set(organId, 0.001);
          ctxRef?.audio.playSnap();
          if (bursts) {
            getSocketWorldCenter(slot, tempVecB);
            const def = getOrganDef(organId);
            bursts.spawnBurst(
              tempVecB,
              12,
              [def.meshColor, 0xfef08a, 0xffffff],
              'sparkle'
            );
          }
          syncOrganVisibility();
        }
      }

      for (const [organId, timer] of snapPopTimers) {
        const next = timer + safeDt * 3.5;
        const slot = organSlots.get(organId);
        if (slot) {
          if (next >= 1) {
            slot.solidGroup.scale.setScalar(1);
            snapPopTimers.delete(organId);
          } else {
            const pop = 1 + Math.sin(next * Math.PI) * 0.28;
            slot.solidGroup.scale.setScalar(pop);
            snapPopTimers.set(organId, next);
          }
        } else {
          snapPopTimers.delete(organId);
        }
      }

      for (const [organId, timer] of mismatchShakeTimers) {
        const next = timer - safeDt;
        const slot = organSlots.get(organId);
        if (slot) {
          if (next <= 0) {
            slot.recess.position.copy(slot.localAnchor);
            mismatchShakeTimers.delete(organId);
          } else {
            slot.recess.position.x =
              slot.localAnchor.x + Math.sin(next * 45) * 0.03;
            mismatchShakeTimers.set(organId, next);
          }
        } else {
          mismatchShakeTimers.delete(organId);
        }
      }

      // Empty places breathe gently; the one to look at next shines and gets a ring.
      const nextOrgan = logic.getNextUnplacedOrgan();
      for (const [id, slot] of organSlots) {
        if (logic.isOrganPlaced(id)) continue;
        const chosen = logic.state.selectedOrgan === id || draggedOrganId === id;
        const wanted = chosen || (cueNow && nextOrgan === id);
        const pulse = 0.5 + 0.5 * Math.sin((calm ? 0 : elapsed) * (wanted ? 6 : 2.8));
        const { floor, bright } = RECESS_COLOURS[id];
        slot.recessGlow.color.lerpColors(floor, bright, chosen ? 0.85 : wanted ? 0.45 + pulse * 0.35 : pulse * 0.3);
        slot.ring.visible = wanted;
        slot.ring.scale.setScalar(1 + pulse * 0.2);
      }

      // Mouth jaw chewing animation
      if (jawPivot) {
        if (logic.state.stage === 'mouth') {
          jawPivot.rotation.x = 0.06 + Math.abs(Math.sin(elapsed * 13.5)) * 0.48;
        } else {
          jawPivot.rotation.x = THREE.MathUtils.lerp(jawPivot.rotation.x, 0, safeDt * 10);
        }
      }

      // Esophagus peristalsis ring animation
      if (esophagusPulseRing) {
        if (logic.state.stage === 'esophagus') {
          esophagusPulseRing.visible = true;
          ROUTES.esophagus.getPointAt(
            Math.min(1, Math.max(0, logic.state.stageProgress)),
            tempVecA
          );
          esophagusPulseRing.position.copy(tempVecA);
          esophagusPulseRing.scale.setScalar(1.0 + Math.sin(elapsed * 12) * 0.16);
        } else {
          esophagusPulseRing.visible = false;
        }
      }

      // Stomach churning / wobble animation
      if (stomachGroup) {
        if (logic.state.stage === 'stomach') {
          const squash =
            Math.sin(elapsed * 9) * 0.08 + stomachChurnBounce * 0.22;
          stomachGroup.scale.set(
            1 + squash,
            1 - squash * 0.65,
            1 + squash * 0.8
          );
          stomachGroup.rotation.z = logic.state.isTummyUpset
            ? Math.sin(elapsed * 22) * 0.16
            : Math.sin(elapsed * 6) * 0.04;
        } else {
          stomachGroup.scale.lerp(tempVecA.set(1, 1, 1), safeDt * 8);
          stomachGroup.rotation.z = THREE.MathUtils.lerp(
            stomachGroup.rotation.z,
            0,
            safeDt * 8
          );
        }
      }

      // Large intestine bead wave
      if (largeIntestineBeads.length > 0) {
        const activeColon = logic.state.stage === 'large-intestine';
        const p = logic.state.stageProgress;
        largeIntestineBeads.forEach((bead, idx) => {
          const norm = idx / Math.max(1, largeIntestineBeads.length - 1);
          const dist = Math.abs(norm - p);
          const wave = activeColon && dist < 0.2 ? (1 - dist / 0.2) * 0.34 : 0;
          const s = 1 + wave;
          bead.scale.setScalar(s);
        });
      }

      // Ambient bubbles inside torso (gas / grease / vitamin stars)
      const activeFood = logic.state.activeFood
        ? getFoodDef(logic.state.activeFood)
        : null;
      const showGas = logic.state.isTummyUpset;
      const showGrease =
        !showGas &&
        logic.state.stage === 'stomach' &&
        activeFood?.category === 'greasy';
      const showVitamins =
        logic.state.stage === 'small-intestine' ||
        (!showGas &&
          logic.state.stage === 'stomach' &&
          activeFood?.category === 'healthy');

      for (const b of gasBubbles) {
        b.mesh.visible = showGas;
        if (showGas) {
          const cycle = (elapsed * b.speed + b.phase) % 1;
          b.mesh.position.set(
            b.baseOffset.x + Math.sin(elapsed * 9 + b.phase) * 0.03,
            b.baseOffset.y + cycle * 0.14,
            b.baseOffset.z
          );
          b.mesh.scale.setScalar(0.6 + Math.sin(cycle * Math.PI) * 0.65);
        }
      }

      for (const b of greaseBubbles) {
        b.mesh.visible = showGrease;
        if (showGrease) {
          b.mesh.position.set(
            b.baseOffset.x + Math.cos(elapsed * b.speed + b.phase) * 0.025,
            b.baseOffset.y + Math.sin(elapsed * b.speed * 1.3 + b.phase) * 0.025,
            b.baseOffset.z
          );
          b.mesh.scale.setScalar(0.8 + Math.sin(elapsed * 4 + b.phase) * 0.25);
        }
      }

      for (const v of vitaminOrbs) {
        v.mesh.visible = showVitamins;
        if (showVitamins) {
          const cycle = (elapsed * v.speed * 0.55 + v.phase) % 1;
          const r = 0.05 + cycle * 0.2;
          v.mesh.position.set(
            v.baseOffset.x + Math.cos(v.phase + elapsed * 1.4) * r,
            v.baseOffset.y + Math.sin(v.phase + elapsed * 1.4) * r * 0.85,
            v.baseOffset.z + 0.03
          );
          v.mesh.rotation.y = elapsed * 4;
          v.mesh.scale.setScalar(Math.max(0.2, 1.1 - cycle));
        }
      }

      updateFoodTravelerVisual(elapsed);

      if (miniBot) {
        botTarget.set(isPortraitView ? 0.86 : 1.16, 1.45 + Math.sin((calm ? 0 : elapsed) * 1.6) * 0.06, 0.22);
        miniBot.update(elapsed, botTarget);
      }

      bursts?.update(safeDt);
      if (cameraRef) {
        cameraRig.update(cameraRef, safeDt);
      }
    },

    onResize(_width, _height, isPortrait) {
      isPortraitView = isPortrait;
      updateCameraFraming(false);
    },

    onPointerDown(ev) {
      if (!cameraRef) return;
      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(organHitMeshes, false);

      if (logic.state.phase === 'puzzle') {
        const hitOrganId =
          hits.length > 0
            ? (hits[0].object.userData.organId as HumanBodyOrganId | undefined)
            : undefined;

        if (logic.state.selectedOrgan) {
          if (hitOrganId) {
            const res = logic.placeOrgan(logic.state.selectedOrgan, hitOrganId);
            handleLogicEvents(res.events);
            return;
          }
          // Start dragging selected organ ghost in 3D
          dragMode = 'organ-drag';
          showDragGhostAt(logic.state.selectedOrgan, ev);
          return;
        }

        if (hitOrganId && !logic.isOrganPlaced(hitOrganId)) {
          if (isToddlerAssist()) {
            const res = logic.placeOrgan(hitOrganId, hitOrganId);
            handleLogicEvents(res.events);
          } else {
            handleLogicEvents(logic.selectOrgan(hitOrganId));
            dragMode = 'organ-drag';
            showDragGhostAt(hitOrganId, ev);
          }
          return;
        }

        // Empty background -> gentle camera peek tilt
        dragMode = 'peek';
        return;
      }

      // Digestion phase: check if tapping/rubbing stomach
      if (logic.state.stage === 'stomach' && hits.length > 0) {
        const hitOrganId = hits[0].object.userData.organId as
          | HumanBodyOrganId
          | undefined;
        if (hitOrganId === 'stomach') {
          dragMode = 'stomach-rub';
          stomachRubCooldown = 0.16;
          handleLogicEvents(logic.churnStomach());
          return;
        }
      }

      dragMode = 'peek';
    },

    onPointerMove(ev) {
      if (!cameraRef) return;

      if (dragMode === 'organ-drag' && draggedOrganId && dragGhostGroup) {
        setRaycasterFromEvent(raycaster, ev, cameraRef);
        if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
          dragGhostGroup.position.copy(dragHitPoint);

          // Check proximity to matching socket for generous magnetic snap while dragging
          const slot = organSlots.get(draggedOrganId);
          if (slot) {
            getSocketWorldCenter(slot, tempVecA);
            const dx = dragHitPoint.x - tempVecA.x;
            const dy = dragHitPoint.y - tempVecA.y;
            const dist = Math.hypot(dx, dy);
            const snapRadius = isToddlerAssist() ? 0.42 : 0.25;
            if (dist <= snapRadius) {
              const res = logic.placeOrgan(draggedOrganId, draggedOrganId);
              hideDragGhost();
              dragMode = 'none';
              handleLogicEvents(res.events);
            }
          }
        }
        return;
      }

      if (dragMode === 'stomach-rub' && logic.state.stage === 'stomach') {
        if (stomachRubCooldown <= 0) {
          setRaycasterFromEvent(raycaster, ev, cameraRef);
          const hits = raycaster.intersectObjects(organHitMeshes, false);
          if (
            hits.some(
              (h) => (h.object.userData.organId as HumanBodyOrganId) === 'stomach'
            )
          ) {
            stomachRubCooldown = 0.16;
            handleLogicEvents(logic.churnStomach());
          }
        }
        return;
      }

      if (dragMode === 'peek') {
        const w = typeof window !== 'undefined' ? Math.max(320, window.innerWidth) : 800;
        const h = typeof window !== 'undefined' ? Math.max(320, window.innerHeight) : 600;
        cameraRig.applyPeekDelta((ev.dx / w) * 2.2, (ev.dy / h) * 2.2);
      }
    },

    onPointerUp(ev) {
      if (dragMode === 'organ-drag' && draggedOrganId && cameraRef) {
        setRaycasterFromEvent(raycaster, ev, cameraRef);
        const hits = raycaster.intersectObjects(organHitMeshes, false);
        let placed = false;

        if (hits.length > 0) {
          const hitId = hits[0].object.userData.organId as HumanBodyOrganId | undefined;
          if (hitId) {
            const res = logic.placeOrgan(draggedOrganId, hitId);
            handleLogicEvents(res.events);
            placed = res.placed;
          }
        } else if (dragGhostGroup) {
          const slot = organSlots.get(draggedOrganId);
          if (slot) {
            getSocketWorldCenter(slot, tempVecA);
            const dx = dragGhostGroup.position.x - tempVecA.x;
            const dy = dragGhostGroup.position.y - tempVecA.y;
            const snapRadius = isToddlerAssist() ? 0.5 : 0.3;
            if (Math.hypot(dx, dy) <= snapRadius) {
              const res = logic.placeOrgan(draggedOrganId, draggedOrganId);
              handleLogicEvents(res.events);
              placed = res.placed;
            }
          }
        }

        if (!placed) {
          // Keep selected if it wasn't snapped yet so user can tap the socket cleanly
          pushHud();
        }
        hideDragGhost();
      } else if (dragMode === 'peek') {
        cameraRig.releasePeek();
      }

      dragMode = 'none';
    },

    onHudAction(actionId) {
      if (actionId.startsWith('organ-')) {
        const organId = actionId.slice('organ-'.length) as HumanBodyOrganId;
        if (!HUMAN_BODY_ORGAN_IDS.includes(organId)) return;
        if (isToddlerAssist() || logic.state.selectedOrgan === organId) {
          startFlyPlacement(organId);
        } else {
          handleLogicEvents(logic.selectOrgan(organId));
        }
        return;
      }

      if (actionId.startsWith('food-')) {
        const foodId = actionId.slice('food-'.length) as HumanBodyFoodId;
        const validFood = HUMAN_BODY_FOODS.some((f) => f.id === foodId);
        if (!validFood) return;
        const res = logic.feedFood(foodId);
        handleLogicEvents(res.events);
        return;
      }

      if (actionId === 'toggle-posture') {
        handleLogicEvents(logic.togglePosture());
        return;
      }

      if (actionId === 'reset-puzzle') {
        handleLogicEvents(logic.resetPuzzle());
        return;
      }

      if (actionId === 'jump-digestion') {
        if (logic.jumpToDigestion()) {
          ctxRef?.audio.playUiTap();
          flyAnimations.clear();
          hideDragGhost();
          syncOrganVisibility();
          updateCameraFraming();
          pushHud();
        }
        return;
      }

      if (actionId === 'churn-stomach') {
        handleLogicEvents(logic.churnStomach());
      }
    },

    onSettingsChange(_settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress) {
      if (!sceneRef) return;

      const nextSig = `${progress.avatarGender}|${progress.equipped.head}|${progress.equipped.outfit}`;
      if (nextSig !== lastAvatarSignature) {
        lastAvatarSignature = nextSig;
        buildAvatar(sceneRef, progress.avatarGender, progress.equipped);
      }

      if (progress.equipped.buddy !== lastBuddyId) {
        lastBuddyId = progress.equipped.buddy;
        buildMiniBot(sceneRef, progress.equipped.buddy);
      }

      pushHud();
    },

    dispose() {
      hideDragGhost();
      flyAnimations.clear();
      snapPopTimers.clear();
      mismatchShakeTimers.clear();
      organSlots.clear();
      organHitMeshes.length = 0;
      foodToyMeshes.clear();
      gasBubbles = [];
      greaseBubbles = [];
      vitaminOrbs = [];
      largeIntestineBeads = [];

      bursts?.dispose();
      bursts = null;

      avatarDisposal.disposeAll(sceneRef ?? undefined);
      miniBotDisposal.disposeAll(sceneRef ?? undefined);
      sceneDisposal.disposeAll(sceneRef ?? undefined);

      avatar = null;
      miniBot = null;
      torsoOrganRoot = null;
      mouthAnchor = null;
      jawPivot = null;
      stomachGroup = null;
      esophagusPulseRing = null;
      activeFoodContainer = null;
      bolusMesh = null;
      bolusMat = null;
      dragGhostGroup = null;
      boardMap = null;
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
