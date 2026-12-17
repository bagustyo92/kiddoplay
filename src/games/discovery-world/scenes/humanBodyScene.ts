import * as THREE from 'three';
import {
  BurstParticleSystem,
  createCheckerPadTexture,
  createChildAvatarMesh,
  createMiniBotHelperMesh,
  createSkyDomeTexture,
  createStandardStudioLights,
  DisposalRegistry,
  setRaycasterFromEvent,
  SmartCameraRig,
  type ChildAvatarRig,
  type MiniBotRig,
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
  socketGroup: THREE.Group;
  socketRing: THREE.Mesh;
  socketMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
  localAnchor: THREE.Vector3;
  inHead: boolean;
}

interface FlyAnimation {
  organId: HumanBodyOrganId;
  elapsed: number;
  duration: number;
  startLocal: THREE.Vector3;
}

interface AmbientBubble {
  mesh: THREE.Mesh;
  baseOffset: THREE.Vector3;
  phase: number;
  speed: number;
}

type DragMode = 'none' | 'peek' | 'organ-drag' | 'stomach-rub';

const STAGE_LABELS: Record<
  Exclude<DigestionStage, 'idle' | 'done'>,
  { icon: string; id: string; en: string }
> = {
  mouth: { icon: '👄', id: 'Mengunyah di Mulut', en: 'Chewing in Mouth' },
  esophagus: { icon: '🥤', id: 'Turun di Kerongkongan', en: 'Sliding Down Esophagus' },
  stomach: { icon: '🫘', id: 'Mengaduk di Lambung', en: 'Churning in Stomach' },
  'small-intestine': { icon: '✨', id: 'Menyerap Sari Makanan', en: 'Absorbing Nutrients' },
  'large-intestine': { icon: '➰', id: 'Menuju Usus Besar', en: 'Moving to Large Intestine' },
};

function resolveTorsoPalette(outfitId: string): {
  shell: number;
  trim: number;
  accent: number;
} {
  if (outfitId === 'outfit-rainbow-lab') {
    return { shell: 0xffffff, trim: 0x38bdf8, accent: 0xff7eb6 };
  }
  if (outfitId === 'outfit-galaxy-suit') {
    return { shell: 0x4338ca, trim: 0x22d3ee, accent: 0x6366f1 };
  }
  if (outfitId === 'outfit-neon-vest') {
    return { shell: 0x84cc16, trim: 0xfef08a, accent: 0xf97316 };
  }
  return { shell: 0x60a5fa, trim: 0xffffff, accent: 0x93c5fd };
}

function buildFoodToyMesh(
  disposal: DisposalRegistry,
  foodId: HumanBodyFoodId
): THREE.Group {
  const group = new THREE.Group();
  const def = getFoodDef(foodId);

  if (foodId === 'broccoli') {
    const stem = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.075, 10)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.4 }))
    );
    stem.position.y = -0.02;
    const crownMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 })
    );
    const crownGeo = disposal.trackGeo(new THREE.SphereGeometry(0.036, 12, 10));
    const offsets: [number, number, number][] = [
      [0, 0.032, 0],
      [-0.026, 0.018, 0.014],
      [0.026, 0.018, -0.01],
    ];
    group.add(stem);
    for (const [x, y, z] of offsets) {
      const floret = new THREE.Mesh(crownGeo, crownMat);
      floret.position.set(x, y, z);
      group.add(floret);
    }
  } else if (foodId === 'apple') {
    const body = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.052, 14, 12)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 })
      )
    );
    body.scale.set(1.06, 0.95, 1.06);
    const stem = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.007, 0.009, 0.03, 6)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 }))
    );
    stem.position.y = 0.055;
    const leaf = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.02, 8, 6)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 }))
    );
    leaf.scale.set(1.4, 0.45, 0.8);
    leaf.position.set(0.022, 0.058, 0);
    group.add(body, stem, leaf);
  } else if (foodId === 'burger') {
    const bunMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
    );
    const topBun = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.SphereGeometry(0.054, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)
      ),
      bunMat
    );
    topBun.position.y = 0.018;
    const lettuce = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 12)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.4 }))
    );
    lettuce.position.y = 0.012;
    const patty = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 12)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }))
    );
    patty.position.y = -0.004;
    const bottomBun = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.05, 0.048, 0.022, 12)),
      bunMat
    );
    bottomBun.position.y = -0.026;
    group.add(topBun, lettuce, patty, bottomBun);
  } else if (foodId === 'chicken') {
    const meatMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 })
    );
    const meat = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.046, 12, 10)),
      meatMat
    );
    meat.scale.set(1.25, 0.9, 0.9);
    meat.position.x = -0.015;
    const bone = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.013, 0.015, 0.06, 8)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.35 }))
    );
    bone.rotation.z = Math.PI / 2;
    bone.position.x = 0.045;
    group.add(meat, bone);
  } else {
    // 'milk'
    const drop = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.046, 14, 12)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xbae6fd,
          emissiveIntensity: 0.25,
          roughness: 0.18,
        })
      )
    );
    drop.scale.set(0.92, 1.16, 0.92);
    const ring = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.044, 0.01, 8, 16)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.25 }))
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.018;
    group.add(drop, ring);
  }

  return group;
}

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
  let jawPivot: THREE.Group | null = null;
  let stomachGroup: THREE.Group | null = null;
  let esophagusPulseRing: THREE.Mesh | null = null;
  let largeIntestineBeads: THREE.Mesh[] = [];

  // Curves in torso (`avatar.body`) local space (all z > 0.05 so organs sit cleanly in front of cavityBack)
  const esophagusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.36, 0.065),
    new THREE.Vector3(0.0, 0.27, 0.078),
    new THREE.Vector3(0.015, 0.18, 0.085),
    new THREE.Vector3(0.025, 0.11, 0.085),
  ]);
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.025, 0.11, 0.085),
    new THREE.Vector3(0.095, 0.08, 0.105),
    new THREE.Vector3(0.115, 0.005, 0.105),
    new THREE.Vector3(0.055, -0.045, 0.095),
    new THREE.Vector3(-0.015, -0.035, 0.09),
  ]);
  const smallIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.015, -0.035, 0.09),
    new THREE.Vector3(-0.075, -0.075, 0.092),
    new THREE.Vector3(0.075, -0.098, 0.094),
    new THREE.Vector3(-0.075, -0.128, 0.092),
    new THREE.Vector3(0.075, -0.158, 0.094),
    new THREE.Vector3(-0.065, -0.188, 0.09),
    new THREE.Vector3(0.055, -0.205, 0.084),
    new THREE.Vector3(-0.115, -0.205, 0.078),
  ]);
  const largeIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, -0.205, 0.074),
    new THREE.Vector3(-0.165, -0.12, 0.074),
    new THREE.Vector3(-0.16, -0.03, 0.074),
    new THREE.Vector3(-0.09, -0.005, 0.076),
    new THREE.Vector3(0.0, -0.002, 0.078),
    new THREE.Vector3(0.11, -0.01, 0.076),
    new THREE.Vector3(0.162, -0.045, 0.074),
    new THREE.Vector3(0.162, -0.15, 0.072),
    new THREE.Vector3(0.135, -0.23, 0.07),
    new THREE.Vector3(0.035, -0.27, 0.068),
    new THREE.Vector3(0.0, -0.305, 0.068),
  ]);

  const organSlots = new Map<HumanBodyOrganId, OrganVisualSlot>();
  const organHitMeshes: THREE.Mesh[] = [];
  const flyAnimations = new Map<HumanBodyOrganId, FlyAnimation>();
  const snapPopTimers = new Map<HumanBodyOrganId, number>();
  const mismatchShakeTimers = new Map<HumanBodyOrganId, number>();

  // Ambient effect pools inside stomach / small intestine
  const gasBubbles: AmbientBubble[] = [];
  const greaseBubbles: AmbientBubble[] = [];
  const vitaminOrbs: AmbientBubble[] = [];

  // Active 3D food + bolus traveler
  let activeFoodContainer: THREE.Group | null = null;
  const foodToyMeshes = new Map<HumanBodyFoodId, THREE.Group>();
  let bolusMesh: THREE.Mesh | null = null;
  let bolusMat: THREE.MeshStandardMaterial | null = null;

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

  const isToddlerAssist = (): boolean => ctxRef?.getSettings().toddlerAssist ?? true;

  function buildOrganMeshContent(
    disposal: DisposalRegistry,
    organId: HumanBodyOrganId,
    isSocket: boolean
  ): {
    group: THREE.Group;
    primaryMat: THREE.MeshStandardMaterial;
    jaw?: THREE.Group;
    pulseRing?: THREE.Mesh;
    beads?: THREE.Mesh[];
  } {
    const def = getOrganDef(organId);
    const group = new THREE.Group();
    const primaryMat = disposal.trackMat(
      isSocket
        ? new THREE.MeshStandardMaterial({
            color: def.glowColor,
            emissive: def.glowColor,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.34,
            roughness: 0.35,
            depthWrite: false,
          })
        : new THREE.MeshStandardMaterial({
            color: def.meshColor,
            emissive: def.meshColor,
            emissiveIntensity: 0.14,
            roughness: 0.3,
          })
    );

    if (organId === 'mouth') {
      const upperLip = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.068, 0.017, 8, 16, Math.PI)),
        primaryMat
      );
      upperLip.position.set(0, 0.012, 0);
      group.add(upperLip);

      const teethMat = isSocket
        ? primaryMat
        : disposal.trackMat(
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 })
          );
      const toothGeo = disposal.trackGeo(new THREE.BoxGeometry(0.02, 0.018, 0.014));
      for (const tx of [-0.036, -0.012, 0.012, 0.036]) {
        const t = new THREE.Mesh(toothGeo, teethMat);
        t.position.set(tx, 0.008, 0.006);
        group.add(t);
      }

      const jaw = new THREE.Group();
      jaw.position.set(0, -0.004, -0.01);
      const lowerLip = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(0.064, 0.017, 8, 16, Math.PI)),
        primaryMat
      );
      lowerLip.rotation.z = Math.PI;
      lowerLip.position.set(0, -0.014, 0.01);
      jaw.add(lowerLip);

      for (const tx of [-0.034, -0.011, 0.011, 0.034]) {
        const t = new THREE.Mesh(toothGeo, teethMat);
        t.position.set(tx, -0.012, 0.015);
        jaw.add(t);
      }

      if (!isSocket) {
        const tongue = new THREE.Mesh(
          disposal.trackGeo(new THREE.SphereGeometry(0.032, 10, 8)),
          disposal.trackMat(
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 })
          )
        );
        tongue.scale.set(1.2, 0.45, 0.8);
        tongue.position.set(0, -0.012, 0.004);
        jaw.add(tongue);
      }

      group.add(jaw);
      return { group, primaryMat, jaw };
    }

    if (organId === 'esophagus') {
      const tube = new THREE.Mesh(
        disposal.trackGeo(new THREE.TubeGeometry(esophagusCurve, 18, 0.034, 12, false)),
        primaryMat
      );
      group.add(tube);

      let pulseRing: THREE.Mesh | undefined;
      if (!isSocket) {
        pulseRing = new THREE.Mesh(
          disposal.trackGeo(new THREE.TorusGeometry(0.042, 0.011, 8, 16)),
          disposal.trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xfef08a,
              emissive: 0xfacc15,
              emissiveIntensity: 0.55,
              roughness: 0.25,
            })
          )
        );
        pulseRing.rotation.x = Math.PI / 2;
        pulseRing.visible = false;
        group.add(pulseRing);
      }
      return { group, primaryMat, pulseRing };
    }

    if (organId === 'stomach') {
      // Sculpt stomach centered around (0.055, 0.03, 0.095) for natural squash/stretch
      const stomachCenter = new THREE.Vector3(0.055, 0.03, 0.095);
      const localPoints = stomachCurve
        .getPoints(6)
        .map((p) => p.clone().sub(stomachCenter));
      const localCurve = new THREE.CatmullRomCurve3(localPoints);
      const jTube = new THREE.Mesh(
        disposal.trackGeo(new THREE.TubeGeometry(localCurve, 18, 0.048, 12, false)),
        primaryMat
      );
      const pouch = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.072, 16, 14)),
        primaryMat
      );
      pouch.scale.set(1.16, 0.9, 0.78);
      pouch.position.set(0.012, 0.005, 0.006);
      group.add(jTube, pouch);
      return { group, primaryMat };
    }

    if (organId === 'small-intestine') {
      const coil = new THREE.Mesh(
        disposal.trackGeo(new THREE.TubeGeometry(smallIntestineCurve, 44, 0.025, 10, false)),
        primaryMat
      );
      group.add(coil);
      return { group, primaryMat };
    }

    // 'large-intestine' — segmented mint-teal haustra beads along U-arch
    const beads: THREE.Mesh[] = [];
    const count = 13;
    const beadGeo = disposal.trackGeo(new THREE.SphereGeometry(0.039, 12, 10));
    for (let i = 0; i < count; i++) {
      const pt = largeIntestineCurve.getPointAt(i / (count - 1));
      const bead = new THREE.Mesh(beadGeo, primaryMat);
      bead.position.copy(pt);
      bead.scale.set(1.04, 0.96, 0.92);
      group.add(bead);
      beads.push(bead);
    }
    return { group, primaryMat, beads };
  }

  function buildAmbientPools(parent: THREE.Group): void {
    gasBubbles.length = 0;
    greaseBubbles.length = 0;
    vitaminOrbs.length = 0;

    const gasGeo = avatarDisposal.trackGeo(new THREE.SphereGeometry(0.026, 10, 8));
    const gasMat = avatarDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbef264,
        emissive: 0x84cc16,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.85,
        roughness: 0.2,
      })
    );
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(gasGeo, gasMat);
      mesh.visible = false;
      parent.add(mesh);
      gasBubbles.push({
        mesh,
        baseOffset: new THREE.Vector3(
          0.05 + ((i % 3) - 1) * 0.065,
          0.02 + Math.floor(i / 3) * 0.05,
          0.11
        ),
        phase: i * 1.15,
        speed: 2.6 + (i % 3) * 0.55,
      });
    }

    const greaseGeo = avatarDisposal.trackGeo(new THREE.SphereGeometry(0.022, 10, 8));
    const greaseMat = avatarDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.5,
        roughness: 0.18,
      })
    );
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(greaseGeo, greaseMat);
      mesh.visible = false;
      parent.add(mesh);
      greaseBubbles.push({
        mesh,
        baseOffset: new THREE.Vector3(
          0.05 + Math.cos(i * 1.05) * 0.06,
          0.03 + Math.sin(i * 1.05) * 0.05,
          0.12
        ),
        phase: i * 0.9,
        speed: 1.9 + (i % 2) * 0.5,
      });
    }

    const vitGeo = avatarDisposal.trackGeo(new THREE.OctahedronGeometry(0.024, 0));
    const vitGreenMat = avatarDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    const vitGoldMat = avatarDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      })
    );
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(vitGeo, i % 2 === 0 ? vitGreenMat : vitGoldMat);
      mesh.visible = false;
      parent.add(mesh);
      vitaminOrbs.push({
        mesh,
        baseOffset: new THREE.Vector3(0, -0.12, 0.1),
        phase: (i / 8) * Math.PI * 2,
        speed: 2.2 + (i % 3) * 0.4,
      });
    }
  }

  function buildAvatarAndOrgans(
    scene: THREE.Scene,
    gender: DiscoveryAvatarGender,
    equipped: DiscoveryEquippedCosmetics
  ): void {
    if (avatar) {
      scene.remove(avatar.group);
    }
    avatarDisposal.disposeAll();
    organSlots.clear();
    organHitMeshes.length = 0;
    foodToyMeshes.clear();
    flyAnimations.clear();
    snapPopTimers.clear();
    mismatchShakeTimers.clear();
    largeIntestineBeads = [];

    avatar = createChildAvatarMesh(avatarDisposal, {
      gender,
      zoneMode: 'casual',
      equipped,
    });
    avatar.group.name = 'human-body-avatar';
    avatar.setMood(logic.state.avatarMood);
    scene.add(avatar.group);

    // Widen arms slightly so they flank the glass-toy cutaway cleanly
    avatar.leftArm.position.set(-0.37, 1.02, 0);
    avatar.rightArm.position.set(0.37, 1.02, 0);

    // Hide default opaque chest meshes inside avatar.body and replace with glass-toy cutaway
    for (const child of avatar.body.children) {
      child.visible = false;
    }

    const palette = resolveTorsoPalette(equipped.outfit);

    // Solid outfit-colored back shell
    const backShell = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.SphereGeometry(0.305, 24, 18)),
      avatarDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: palette.shell, roughness: 0.42 })
      )
    );
    backShell.scale.set(1.02, 1.24, 0.48);
    backShell.position.set(0, 0, -0.095);
    backShell.castShadow = true;
    avatar.body.add(backShell);

    // Soft pastel inner cavity backdrop positioned behind z = 0.025 so organs stay clear in front
    const cavityBack = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.SphereGeometry(0.275, 22, 16)),
      avatarDisposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff1f2,
          emissive: 0xffe4e6,
          emissiveIntensity: 0.16,
          roughness: 0.65,
        })
      )
    );
    cavityBack.scale.set(0.95, 1.15, 0.2);
    cavityBack.position.set(0, 0, -0.03);
    avatar.body.add(cavityBack);

    // Cutaway window bezel ring
    const bezel = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.TorusGeometry(0.285, 0.03, 12, 32)),
      avatarDisposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: palette.trim,
          emissive: palette.accent,
          emissiveIntensity: 0.18,
          roughness: 0.3,
        })
      )
    );
    bezel.scale.set(0.98, 1.18, 0.68);
    bezel.position.set(0, 0, 0.045);
    avatar.body.add(bezel);

    // Collar & waist trim rings
    const collar = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.TorusGeometry(0.13, 0.034, 10, 20)),
      avatarDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.35 })
      )
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.34, 0);
    avatar.body.add(collar);

    const waistBelt = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.075, 20)),
      avatarDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.38 })
      )
    );
    waistBelt.position.set(0, -0.33, 0);
    avatar.body.add(waistBelt);

    // Translucent glass-toy front dome
    const glassDome = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.SphereGeometry(0.295, 24, 18)),
      avatarDisposal.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          transparent: true,
          opacity: 0.2,
          roughness: 0.06,
          metalness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          depthWrite: false,
        })
      )
    );
    glassDome.scale.set(0.98, 1.19, 0.52);
    glassDome.position.set(0, 0, 0.045);
    glassDome.renderOrder = 4;
    avatar.body.add(glassDome);

    // Containers for organs
    torsoOrganRoot = new THREE.Group();
    torsoOrganRoot.name = 'torso-organs';
    avatar.body.add(torsoOrganRoot);

    mouthAnchor = new THREE.Group();
    mouthAnchor.name = 'mouth-organ-anchor';
    mouthAnchor.position.set(0, -0.155, 0.348);
    avatar.head.add(mouthAnchor);

    const socketHitMat = avatarDisposal.trackMat(
      new THREE.MeshBasicMaterial({ visible: false })
    );
    const ringGeo = avatarDisposal.trackGeo(new THREE.TorusGeometry(0.085, 0.011, 8, 22));

    const slotSpecs: {
      id: HumanBodyOrganId;
      inHead: boolean;
      anchor: THREE.Vector3;
      hitCenter: THREE.Vector3;
      hitRadius: number;
    }[] = [
      {
        id: 'mouth',
        inHead: true,
        anchor: new THREE.Vector3(0, 0, 0),
        hitCenter: new THREE.Vector3(0, 0, 0.02),
        hitRadius: 0.16,
      },
      {
        id: 'esophagus',
        inHead: false,
        anchor: new THREE.Vector3(0, 0, 0),
        hitCenter: new THREE.Vector3(0.01, 0.23, 0.08),
        hitRadius: 0.14,
      },
      {
        id: 'stomach',
        inHead: false,
        anchor: new THREE.Vector3(0.055, 0.03, 0.095),
        hitCenter: new THREE.Vector3(0.055, 0.03, 0.105),
        hitRadius: 0.16,
      },
      {
        id: 'small-intestine',
        inHead: false,
        anchor: new THREE.Vector3(0, 0, 0),
        hitCenter: new THREE.Vector3(0, -0.125, 0.095),
        hitRadius: 0.135,
      },
      {
        id: 'large-intestine',
        inHead: false,
        anchor: new THREE.Vector3(0, 0, 0),
        hitCenter: new THREE.Vector3(0, -0.14, 0.072),
        hitRadius: 0.2,
      },
    ];

    for (const spec of slotSpecs) {
      const parent = spec.inHead ? mouthAnchor : torsoOrganRoot;
      const def = getOrganDef(spec.id);

      const solidBuilt = buildOrganMeshContent(avatarDisposal, spec.id, false);
      solidBuilt.group.position.copy(spec.anchor);
      solidBuilt.group.visible = logic.isOrganPlaced(spec.id);
      parent.add(solidBuilt.group);

      if (spec.id === 'mouth' && solidBuilt.jaw) {
        jawPivot = solidBuilt.jaw;
      } else if (spec.id === 'esophagus' && solidBuilt.pulseRing) {
        esophagusPulseRing = solidBuilt.pulseRing;
      } else if (spec.id === 'stomach') {
        stomachGroup = solidBuilt.group;
      } else if (spec.id === 'large-intestine' && solidBuilt.beads) {
        largeIntestineBeads = solidBuilt.beads;
      }

      const socketBuilt = buildOrganMeshContent(avatarDisposal, spec.id, true);
      socketBuilt.group.position.copy(spec.anchor);
      socketBuilt.group.visible = !logic.isOrganPlaced(spec.id);

      const ringMat = avatarDisposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: def.glowColor,
          transparent: true,
          opacity: 0.65,
        })
      );
      const socketRing = new THREE.Mesh(ringGeo, ringMat);
      socketRing.position.copy(spec.hitCenter);
      if (spec.inHead) {
        socketRing.position.z = 0.015;
      }
      parent.add(socketRing);
      socketRing.visible = !logic.isOrganPlaced(spec.id);
      parent.add(socketBuilt.group);

      const hitMesh = new THREE.Mesh(
        avatarDisposal.trackGeo(new THREE.SphereGeometry(spec.hitRadius, 10, 8)),
        socketHitMat
      );
      hitMesh.position.copy(spec.hitCenter);
      hitMesh.userData.organId = spec.id;
      parent.add(hitMesh);
      organHitMeshes.push(hitMesh);

      organSlots.set(spec.id, {
        id: spec.id,
        solidGroup: solidBuilt.group,
        socketGroup: socketBuilt.group,
        socketRing,
        socketMat: socketBuilt.primaryMat,
        hitMesh,
        localAnchor: spec.anchor.clone(),
        inHead: spec.inHead,
      });
    }

    // Active 3D food + bolus traveler inside torsoOrganRoot (positioned dynamically in world -> torso space)
    activeFoodContainer = new THREE.Group();
    activeFoodContainer.visible = false;
    torsoOrganRoot.add(activeFoodContainer);

    for (const f of HUMAN_BODY_FOODS) {
      const toy = buildFoodToyMesh(avatarDisposal, f.id);
      toy.visible = false;
      activeFoodContainer.add(toy);
      foodToyMeshes.set(f.id, toy);
    }

    bolusMat = avatarDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.25,
        roughness: 0.28,
      })
    );
    bolusMesh = new THREE.Mesh(
      avatarDisposal.trackGeo(new THREE.SphereGeometry(0.036, 12, 10)),
      bolusMat
    );
    bolusMesh.visible = false;
    activeFoodContainer.add(bolusMesh);

    buildAmbientPools(torsoOrganRoot);
  }

  function buildDragGhost(scene: THREE.Scene): void {
    dragGhostMeshes.clear();
    dragGhostGroup = new THREE.Group();
    dragGhostGroup.name = 'organ-drag-ghost';
    dragGhostGroup.visible = false;

    for (const id of HUMAN_BODY_ORGAN_IDS) {
      const built = buildOrganMeshContent(sceneDisposal, id, false);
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

  function buildEnvironment(scene: THREE.Scene): void {
    scene.background = sceneDisposal.trackTex(
      createSkyDomeTexture('#FCE7F3', '#E0F2FE', '#FEF3C7', false)
    );
    createStandardStudioLights(scene, sceneDisposal, 'bright');

    const floorTex = sceneDisposal.trackTex(
      createCheckerPadTexture('#FFFDF7', '#FFE4EC', 14)
    );
    floorTex.repeat.set(3, 3);
    const studioFloor = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.CylinderGeometry(10, 10, 0.24, 48)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 })
      )
    );
    studioFloor.position.y = -0.18;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor);

    const podium = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.CylinderGeometry(1.05, 1.18, 0.12, 36)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf0fdf4, roughness: 0.45 })
      )
    );
    podium.position.y = -0.06;
    podium.receiveShadow = true;
    scene.add(podium);

    const podiumRim = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.TorusGeometry(1.07, 0.036, 12, 42)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xff8fab,
          emissive: 0xff6b8b,
          emissiveIntensity: 0.22,
          roughness: 0.3,
        })
      )
    );
    podiumRim.rotation.x = Math.PI / 2;
    podiumRim.position.y = 0.0;
    scene.add(podiumRim);

    // Cozy pastel science studio side table in background
    const sideStand = new THREE.Group();
    sideStand.position.set(-1.65, 0, -1.05);
    const standCol = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 16)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.45 })
      )
    );
    standCol.position.y = 0.42;
    standCol.castShadow = true;
    const standTop = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.CylinderGeometry(0.38, 0.34, 0.08, 20)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
      )
    );
    standTop.position.y = 0.86;
    standTop.castShadow = true;
    const beaker = new THREE.Mesh(
      sceneDisposal.trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 0.24, 14)),
      sceneDisposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x6ee7b7,
          emissive: 0x34d399,
          emissiveIntensity: 0.25,
          roughness: 0.2,
        })
      )
    );
    beaker.position.set(-0.1, 1.02, 0.04);
    const miniAppleProp = buildFoodToyMesh(sceneDisposal, 'apple');
    miniAppleProp.scale.setScalar(1.65);
    miniAppleProp.position.set(0.12, 0.99, -0.02);
    sideStand.add(standCol, standTop, beaker, miniAppleProp);
    scene.add(sideStand);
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
      slot.socketGroup.visible = !placed;
      slot.socketRing.visible = !placed;
    }
  }

  function getSocketWorldCenter(slot: OrganVisualSlot, out: THREE.Vector3): THREE.Vector3 {
    slot.hitMesh.getWorldPosition(out);
    return out;
  }

  function pushHud(): void {
    if (!ctxRef) return;
    const s = logic.state;
    const assist = isToddlerAssist();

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
          icon: '🍎',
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
          icon: '🧩',
          labelId: 'Pasang 5 Organ',
          labelEn: 'Place 5 Organs',
          progress: s.placedOrgans.length,
          max: HUMAN_BODY_ORGAN_IDS.length,
          accent: '#FF6B8B',
        },
        hintText: assist
          ? {
              id: 'Ketuk organ di bawah untuk pasang!',
              en: 'Tap an organ below to snap it in!',
            }
          : {
              id: 'Pilih organ lalu ketuk tempat bercahaya!',
              en: 'Pick an organ, then tap its glowing spot!',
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
        icon: s.posture === 'sit' ? '🪑' : '🏃',
        labelId: s.posture === 'sit' ? 'Duduk Tenang' : 'Makan Sambil Lari',
        labelEn: s.posture === 'sit' ? 'Calm Sit' : 'Eat & Run',
        active: s.posture === 'run',
        accent: s.posture === 'run' ? '#EC4899' : '#22C55E',
      },
      {
        id: 'reset-puzzle',
        icon: '🧩',
        labelId: 'Ulang Puzzle',
        labelEn: 'Replay Puzzle',
      },
    ];

    const primaryAction: DiscoveryHudButton | null =
      s.stage === 'stomach'
        ? {
            id: 'churn-stomach',
            icon: '🌀',
            labelId: 'Aduk!',
            labelEn: 'Churn!',
            pulse: true,
            accent: '#FB7185',
          }
        : null;

    let statusPill: DiscoveryHudState['statusPill'];
    if (s.stage === 'done') {
      statusPill = {
        icon: '🎉',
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
        icon: '🍽️',
        labelId: 'Pilih Makanan',
        labelEn: 'Pick a Food',
        accent: '#22C55E',
      };
    }

    let hintText: DiscoveryHudState['hintText'];
    if (s.isTummyUpset) {
      hintText = {
        id: 'Ups! Perut bergas saat lari — coba Duduk Tenang!',
        en: 'Oops! Fizzy tummy while running — try Calm Sit!',
      };
    } else if (s.stage === 'stomach') {
      hintText = {
        id: 'Ketuk atau gosok lambung untuk membantu mencerna!',
        en: 'Tap or rub the stomach to churn faster!',
      };
    } else if (s.stage === 'idle') {
      hintText = {
        id: 'Beri makan & bandingkan Brokoli vs Burger atau Duduk vs Lari!',
        en: 'Feed foods & compare Broccoli vs Burger or Sit vs Run!',
      };
    } else {
      hintText = null;
    }

    ctxRef.updateHud({
      zoneId: 'human-body',
      trayItems,
      toggleButtons,
      primaryAction,
      showJoystick: false,
      statusPill,
      hintText,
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
            '🧩',
            'Tubuh Lengkap! Ayo Makan!',
            'Body Complete! Let’s Eat!',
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
              '🫧',
              'Perut Bergas Saat Lari!',
              'Fizzy Tummy While Running!',
              '#EC4899'
            );
          } else if (ev.posture === 'sit' && logic.isDigesting()) {
            ctxRef.showCallout(
              '🪑',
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
      esophagusCurve.getPointAt(Math.min(1, Math.max(0, s.stageProgress)), tempVecA);
      activeFoodContainer.position.copy(tempVecA);
      bolusMat.color.setHex(foodDef.primaryColor);
      bolusMat.emissive.setHex(foodDef.primaryColor);
      bolusMat.emissiveIntensity = 0.28;
      bolusMesh.scale.setScalar(0.95);
      return;
    }

    if (s.stage === 'stomach') {
      stomachCurve.getPointAt(Math.min(0.85, s.stageProgress * 0.85), tempVecA);
      const swirlAngle = elapsed * (s.isTummyUpset ? 14 : 6.5) + stomachChurnBounce * 3;
      tempVecA.x += Math.cos(swirlAngle) * 0.028;
      tempVecA.y += Math.sin(swirlAngle) * 0.022;
      activeFoodContainer.position.copy(tempVecA);
      bolusMat.color.setHex(foodDef.primaryColor);
      bolusMat.emissive.setHex(foodDef.accentColor);
      bolusMat.emissiveIntensity = 0.35;
      bolusMesh.scale.setScalar(1.0 + Math.sin(elapsed * 10) * 0.14);
      return;
    }

    if (s.stage === 'small-intestine') {
      smallIntestineCurve.getPointAt(
        Math.min(1, Math.max(0, s.stageProgress)),
        tempVecA
      );
      activeFoodContainer.position.copy(tempVecA);
      bolusMat.color.setHex(0xfde047);
      bolusMat.emissive.setHex(0x34d399);
      bolusMat.emissiveIntensity = 0.45;
      bolusMesh.scale.setScalar(0.82);
      return;
    }

    if (s.stage === 'large-intestine') {
      largeIntestineCurve.getPointAt(
        Math.min(1, Math.max(0, s.stageProgress)),
        tempVecA
      );
      activeFoodContainer.position.copy(tempVecA);
      bolusMat.color.setHex(0xa16207);
      bolusMat.emissive.setHex(0x78350f);
      bolusMat.emissiveIntensity = 0.1;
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

      buildEnvironment(scene);
      buildAvatarAndOrgans(scene, progress.avatarGender, progress.equipped);
      buildDragGhost(scene);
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
            slot.socketGroup.position.copy(slot.localAnchor);
            mismatchShakeTimers.delete(organId);
          } else {
            slot.socketGroup.position.x =
              slot.localAnchor.x + Math.sin(next * 45) * 0.03;
            mismatchShakeTimers.set(organId, next);
          }
        } else {
          mismatchShakeTimers.delete(organId);
        }
      }

      // Pulse unplaced organ sockets & highlight next expected organ after idle threshold
      const nextOrgan = logic.getNextUnplacedOrgan();
      for (const [id, slot] of organSlots) {
        if (logic.isOrganPlaced(id)) continue;
        const isSelected = logic.state.selectedOrgan === id;
        const isDraggedMatch = draggedOrganId === id;
        const isCueTarget = cueNow && nextOrgan === id;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * (isSelected || isCueTarget ? 6 : 2.8));

        slot.socketMat.emissiveIntensity =
          isSelected || isDraggedMatch ? 0.85 : isCueTarget ? 0.72 : 0.28 + pulse * 0.24;
        slot.socketMat.opacity =
          isSelected || isDraggedMatch ? 0.65 : isCueTarget ? 0.55 : 0.26 + pulse * 0.14;

        const ringScale =
          isSelected || isDraggedMatch || isCueTarget ? 1.0 + pulse * 0.2 : 0.88 + pulse * 0.08;
        slot.socketRing.scale.setScalar(ringScale);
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
          esophagusCurve.getPointAt(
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
          bead.scale.set(s * 1.04, s * 0.96, s * 0.92);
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
        const botTarget = new THREE.Vector3(
          isPortraitView ? 0.86 : 1.16,
          1.45 + Math.sin(elapsed * 1.6) * 0.06,
          0.22
        );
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
        buildAvatarAndOrgans(sceneRef, progress.avatarGender, progress.equipped);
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
      gasBubbles.length = 0;
      greaseBubbles.length = 0;
      vitaminOrbs.length = 0;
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
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
