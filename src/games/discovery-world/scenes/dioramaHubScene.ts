import * as THREE from 'three';
import type {
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
  DiscoveryZoneId,
} from '../../../core/types';
import {
  DISCOVERY_ZONES,
  TOTAL_DISCOVERY_STARS,
  getVehiclePaintPalette,
  getZoneById,
  getZoneStars,
} from '../catalog';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createChildAvatarMesh,
  createMiniBotHelperMesh,
  createSkyDomeTexture,
  createStandardStudioLights,
  setRaycasterFromEvent,
  type ChildAvatarRig,
  type MiniBotRig,
} from '../three/shared';
import type {
  DiscoveryHudButton,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
} from '../types';

interface IslandNode {
  zoneId: DiscoveryZoneId;
  root: THREE.Group;
  bobGroup: THREE.Group;
  haloMesh: THREE.Mesh;
  starMeshes: THREE.Mesh[];
  phaseOffset: number;
  targetPos: THREE.Vector3;
  targetScale: number;
  pressBounce: number;
  burstColors: readonly number[];
}

interface ExcavatorAnimRig {
  group: THREE.Group;
  cab: THREE.Group;
  boom: THREE.Group;
  stick: THREE.Group;
  bucket: THREE.Group;
}

const ZONE_IDS: readonly DiscoveryZoneId[] = [
  'human-body',
  'solar-system',
  'space-station',
  'construction',
];

const ZONE_BURST_COLORS: Record<DiscoveryZoneId, readonly number[]> = {
  'human-body': [0xff6b8b, 0x34d399, 0xfde047, 0xffffff],
  'solar-system': [0x818cf8, 0xfacc15, 0x38bdf8, 0xf472b6],
  'space-station': [0x38bdf8, 0x67e8f9, 0xfef08a, 0xffffff],
  construction: [0xfbbf24, 0xf97316, 0x22c55e, 0x38bdf8],
};

function tagZoneId(obj: THREE.Object3D, zoneId: DiscoveryZoneId): void {
  obj.userData.zoneId = zoneId;
  obj.traverse((child) => {
    child.userData.zoneId = zoneId;
  });
}

function tagInteractiveKind(obj: THREE.Object3D, kind: 'avatar' | 'minibot'): void {
  obj.userData.interactiveKind = kind;
  obj.traverse((child) => {
    child.userData.interactiveKind = kind;
  });
}

function resolveZoneFromObject(obj: THREE.Object3D | null): DiscoveryZoneId | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const z = curr.userData?.zoneId as DiscoveryZoneId | undefined;
    if (z) return z;
    curr = curr.parent;
  }
  return null;
}

function resolveKindFromObject(obj: THREE.Object3D | null): 'avatar' | 'minibot' | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const k = curr.userData?.interactiveKind as 'avatar' | 'minibot' | undefined;
    if (k) return k;
    curr = curr.parent;
  }
  return null;
}

export function createDioramaHubScene(): DiscoverySceneController {
  const disposal = new DisposalRegistry();
  const dynamicDisposal = new DisposalRegistry();
  const cameraRig = new SmartCameraRig();
  const raycaster = new THREE.Raycaster();

  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;
  let particles: BurstParticleSystem | null = null;

  const islands = new Map<DiscoveryZoneId, IslandNode>();
  const raycastTargets: THREE.Object3D[] = [];

  // Animated sub-parts inside the 4 miniature islands
  let heartGroup: THREE.Group | null = null;
  let broccoliGroup: THREE.Group | null = null;
  let sunCoronaMesh: THREE.Mesh | null = null;
  let earthOrbitPivot: THREE.Group | null = null;
  let earthMeshGroup: THREE.Group | null = null;
  let saturnOrbitPivot: THREE.Group | null = null;
  let marsOrbitPivot: THREE.Group | null = null;
  let stationGroup: THREE.Group | null = null;
  let waterBubbleGroup: THREE.Group | null = null;
  let craneJibPivot: THREE.Group | null = null;
  let excavatorSlot: THREE.Group | null = null;
  let excavatorRig: ExcavatorAnimRig | null = null;

  // Ambient sky elements
  let cloudRingGroup: THREE.Group | null = null;
  let starFieldGroup: THREE.Group | null = null;

  // Center Explorer Pad + Dynamic Character & Mini-Bot
  let centerPadGroup: THREE.Group | null = null;
  let avatarSlot: THREE.Group | null = null;
  let avatarRig: ChildAvatarRig | null = null;
  let miniBotRig: MiniBotRig | null = null;
  let avatarExcitedTimer = 0;

  // Tracking equipped state to avoid redundant rebuilds
  let lastAvatarSignature = '';
  let lastPaintId = '';

  // Star indicator materials (shared across islands)
  let earnedStarMat: THREE.MeshStandardMaterial | null = null;
  let emptyStarMat: THREE.MeshStandardMaterial | null = null;

  // Layout / Viewport state
  let currentWidth = 1024;
  let currentHeight = 768;
  let currentIsPortrait = false;
  const centerPadTargetPos = new THREE.Vector3(0, -0.58, 0.52);
  const centerPadBasePos = new THREE.Vector3(0, -0.58, 0.52);

  // Pointer & Peek state
  let activePointerId: number | null = null;
  let isPeeking = false;
  let prevNdcX = 0;
  let prevNdcY = 0;
  let pressedZoneId: DiscoveryZoneId | null = null;

  // Smooth Zoom-to-Zone transition state
  let pendingZoneId: DiscoveryZoneId | null = null;
  let transitionElapsed = 0;
  const TRANSITION_DURATION = 0.28;

  const tempWorldPos = new THREE.Vector3();
  const tempZoomCamPos = new THREE.Vector3();
  const tempBotTarget = new THREE.Vector3();

  /* -----------------------------------------------------------------------
   * Island Builders
   * -------------------------------------------------------------------- */

  function createIslandBase(
    zoneId: DiscoveryZoneId,
    topColor: number,
    undersideColor: number,
    rimColor: number,
    phaseOffset: number
  ): IslandNode {
    const root = new THREE.Group();
    root.name = `hub-island-${zoneId}`;

    const bobGroup = new THREE.Group();
    root.add(bobGroup);

    // Top rounded grass/pad disc
    const topMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.45, metalness: 0.04 })
    );
    const topDisc = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.34, 1.38, 0.28, 32)),
      topMat
    );
    topDisc.position.y = 0;
    topDisc.castShadow = true;
    topDisc.receiveShadow = true;
    bobGroup.add(topDisc);

    // Rounded floating rock/cloud tapered underside
    const underMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: undersideColor, roughness: 0.62 })
    );
    const underCone = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.34, 0.48, 0.68, 24)),
      underMat
    );
    underCone.position.y = -0.47;
    underCone.castShadow = true;
    bobGroup.add(underCone);

    const underTip = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.49, 16, 12)),
      underMat
    );
    underTip.scale.set(1, 0.55, 1);
    underTip.position.y = -0.78;
    bobGroup.add(underTip);

    // Glowing pastel floating ring halo
    const haloMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: rimColor,
        emissive: rimColor,
        emissiveIntensity: 0.52,
        roughness: 0.25,
        transparent: true,
        opacity: 0.88,
      })
    );
    const haloMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(1.48, 0.065, 10, 36)),
      haloMat
    );
    haloMesh.rotation.x = Math.PI / 2;
    haloMesh.position.y = 0.02;
    bobGroup.add(haloMesh);

    // 6 miniature floating star pips along front arc of the island
    const starMeshes: THREE.Mesh[] = [];
    const starGeo = disposal.trackGeo(new THREE.OctahedronGeometry(0.085, 0));
    for (let i = 0; i < 6; i++) {
      const ang = -0.78 + (i / 5) * 1.56; // front-facing arc around +Z
      const pip = new THREE.Mesh(starGeo, emptyStarMat!);
      pip.position.set(Math.sin(ang) * 1.32, 0.22, Math.cos(ang) * 1.32);
      bobGroup.add(pip);
      starMeshes.push(pip);
    }

    // Generous invisible toddler-friendly tap hit volume
    const hitMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const hitProxy = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.62, 1.5, 2.35, 16)),
      hitMat
    );
    hitProxy.position.y = 0.45;
    bobGroup.add(hitProxy);

    const node: IslandNode = {
      zoneId,
      root,
      bobGroup,
      haloMesh,
      starMeshes,
      phaseOffset,
      targetPos: new THREE.Vector3(),
      targetScale: 1,
      pressBounce: 0,
      burstColors: ZONE_BURST_COLORS[zoneId],
    };

    return node;
  }

  function buildHumanBodyIsland(): IslandNode {
    const node = createIslandBase('human-body', 0xc7f9e5, 0xff9eb5, 0xff6b8b, 0.0);
    const g = node.bobGroup;

    // Soft pastel lab pedestal in center
    const pedMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    const ped = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.54, 0.62, 0.16, 24)),
      pedMat
    );
    ped.position.set(-0.08, 0.22, -0.04);
    ped.castShadow = true;
    g.add(ped);

    // Cute translucent glass torso dome
    const glassMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.36,
        roughness: 0.12,
        metalness: 0.08,
        depthWrite: false,
      })
    );
    const torsoDome = new THREE.Mesh(
      disposal.trackGeo(new THREE.CapsuleGeometry(0.42, 0.46, 12, 20)),
      glassMat
    );
    torsoDome.position.set(-0.08, 0.86, -0.04);
    g.add(torsoDome);

    // Subtle glowing collar ring at base of dome
    const collarRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.44, 0.045, 8, 24)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.3,
          roughness: 0.25,
        })
      )
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(-0.08, 0.33, -0.04);
    g.add(collarRing);

    // Beating glossy pink 3D heart inside torso dome
    heartGroup = new THREE.Group();
    heartGroup.position.set(-0.08, 0.9, 0.02);
    const heartMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4d79,
        emissive: 0xff2e63,
        emissiveIntensity: 0.38,
        roughness: 0.26,
      })
    );
    const lobeGeo = disposal.trackGeo(new THREE.SphereGeometry(0.16, 14, 12));
    const leftLobe = new THREE.Mesh(lobeGeo, heartMat);
    leftLobe.position.set(-0.1, 0.08, 0);
    const rightLobe = new THREE.Mesh(lobeGeo, heartMat);
    rightLobe.position.set(0.1, 0.08, 0);
    const tip = new THREE.Mesh(
      disposal.trackGeo(new THREE.ConeGeometry(0.22, 0.32, 16)),
      heartMat
    );
    tip.rotation.z = Math.PI;
    tip.position.set(0, -0.1, 0);
    heartGroup.add(leftLobe, rightLobe, tip);
    g.add(heartGroup);

    // Cute mini broccoli bouncing beside pedestal
    broccoliGroup = new THREE.Group();
    broccoliGroup.position.set(0.72, 0.42, 0.26);
    const stalkMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.5 })
    );
    const floretMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.48 })
    );
    const stalk = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 0.32, 12)),
      stalkMat
    );
    stalk.castShadow = true;
    broccoliGroup.add(stalk);

    const floretGeo = disposal.trackGeo(new THREE.SphereGeometry(0.15, 12, 10));
    const floretOffsets: ReadonlyArray<readonly [number, number, number]> = [
      [0, 0.25, 0],
      [-0.13, 0.18, 0.06],
      [0.13, 0.18, 0.06],
      [-0.08, 0.19, -0.11],
      [0.09, 0.19, -0.11],
    ];
    for (const [fx, fy, fz] of floretOffsets) {
      const f = new THREE.Mesh(floretGeo, floretMat);
      f.position.set(fx, fy, fz);
      f.castShadow = true;
      broccoliGroup.add(f);
    }
    g.add(broccoliGroup);

    // Mini glossy red apple on left side
    const appleGroup = new THREE.Group();
    appleGroup.position.set(-0.76, 0.34, 0.34);
    const appleBody = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.2, 14, 12)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.28 }))
    );
    appleBody.scale.set(1.06, 0.94, 1.06);
    appleBody.castShadow = true;
    const stem = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 8)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }))
    );
    stem.position.y = 0.2;
    const leaf = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.075, 8, 6)),
      floretMat
    );
    leaf.scale.set(1.4, 0.45, 0.8);
    leaf.position.set(0.08, 0.22, 0);
    leaf.rotation.z = 0.35;
    appleGroup.add(appleBody, stem, leaf);
    g.add(appleGroup);

    tagZoneId(node.root, 'human-body');
    return node;
  }

  function buildSolarSystemIsland(): IslandNode {
    const node = createIslandBase('solar-system', 0x282661, 0x1a1744, 0x818cf8, 1.55);
    const g = node.bobGroup;

    // Subtle glowing orbital rings on the cosmic disc
    const orbitMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xa5b4fc, transparent: true, opacity: 0.42 })
    );
    for (const radius of [0.68, 1.08]) {
      const track = new THREE.Mesh(
        disposal.trackGeo(new THREE.TorusGeometry(radius, 0.015, 6, 40)),
        orbitMat
      );
      track.rotation.x = Math.PI / 2;
      track.position.y = 0.78;
      g.add(track);
    }

    // Glowing miniature Sun in center
    const sunMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xffa600,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      })
    );
    const sun = new THREE.Mesh(disposal.trackGeo(new THREE.SphereGeometry(0.36, 20, 16)), sunMat);
    sun.position.set(0, 0.78, 0);
    g.add(sun);

    sunCoronaMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.46, 18, 14)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      )
    );
    sunCoronaMesh.position.set(0, 0.78, 0);
    g.add(sunCoronaMesh);

    // Orbiting miniature blue-green Earth + tiny Moon
    earthOrbitPivot = new THREE.Group();
    earthOrbitPivot.position.set(0, 0.78, 0);
    g.add(earthOrbitPivot);

    earthMeshGroup = new THREE.Group();
    earthMeshGroup.position.set(0.68, 0.04, 0);
    const oceanMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32 })
    );
    const landMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.45 })
    );
    const earthSphere = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.18, 16, 12)),
      oceanMat
    );
    earthSphere.castShadow = true;
    const landPatch1 = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.085, 10, 8)),
      landMat
    );
    landPatch1.scale.set(1.2, 0.85, 0.7);
    landPatch1.position.set(0.08, 0.05, 0.12);
    const landPatch2 = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.075, 10, 8)),
      landMat
    );
    landPatch2.position.set(-0.1, -0.04, 0.1);
    const miniMoon = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.055, 10, 8)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 }))
    );
    miniMoon.position.set(0.28, 0.08, 0.06);
    earthMeshGroup.add(earthSphere, landPatch1, landPatch2, miniMoon);
    earthOrbitPivot.add(earthMeshGroup);

    // Orbiting golden ringed Saturn
    saturnOrbitPivot = new THREE.Group();
    saturnOrbitPivot.position.set(0, 0.82, 0);
    saturnOrbitPivot.rotation.y = 2.4;
    g.add(saturnOrbitPivot);

    const saturnGroup = new THREE.Group();
    saturnGroup.position.set(1.08, 0.06, 0);
    saturnGroup.rotation.z = 0.36;
    const saturnPlanet = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.22, 16, 12)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.38 }))
    );
    saturnPlanet.castShadow = true;
    const saturnRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.RingGeometry(0.28, 0.44, 28)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          side: THREE.DoubleSide,
          roughness: 0.35,
          transparent: true,
          opacity: 0.9,
        })
      )
    );
    saturnRing.rotation.x = Math.PI / 2;
    saturnGroup.add(saturnPlanet, saturnRing);
    saturnOrbitPivot.add(saturnGroup);

    // Cute tiny red Mars orbiting opposite Earth
    marsOrbitPivot = new THREE.Group();
    marsOrbitPivot.position.set(0, 0.72, 0);
    marsOrbitPivot.rotation.y = 4.2;
    g.add(marsOrbitPivot);

    const mars = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 }))
    );
    mars.position.set(0.88, -0.05, 0);
    marsOrbitPivot.add(mars);

    tagZoneId(node.root, 'solar-system');
    return node;
  }

  function buildSpaceStationIsland(): IslandNode {
    const node = createIslandBase('space-station', 0x335382, 0x1e3557, 0x38bdf8, 3.1);
    const g = node.bobGroup;

    // Platform beacon lights around edge
    const beaconMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
      })
    );
    const beaconGeo = disposal.trackGeo(new THREE.SphereGeometry(0.06, 10, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const b = new THREE.Mesh(beaconGeo, beaconMat);
      b.position.set(Math.cos(a) * 1.12, 0.19, Math.sin(a) * 1.12);
      g.add(b);
    }

    // Miniature rotating white Space Station
    stationGroup = new THREE.Group();
    stationGroup.position.set(0, 0.86, 0);
    stationGroup.rotation.z = 0.16;
    g.add(stationGroup);

    const hullMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.18 })
    );
    const trimMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.3 })
    );
    const solarMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.35,
      })
    );
    const cupolaMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.12,
      })
    );

    // Core cylindrical habitat
    const core = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.86, 18)),
      hullMat
    );
    core.rotation.z = Math.PI / 2;
    core.castShadow = true;
    stationGroup.add(core);

    // Central node sphere + cupola window
    const hubNode = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.23, 16, 12)),
      hullMat
    );
    stationGroup.add(hubNode);

    const cupola = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.13, 14, 10)),
      cupolaMat
    );
    cupola.position.set(0, 0.04, 0.17);
    stationGroup.add(cupola);

    // Gold truss + Blue Solar Panel Wings (Left & Right)
    const truss = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 10)),
      trimMat
    );
    truss.rotation.z = Math.PI / 2;
    stationGroup.add(truss);

    const panelGeo = disposal.trackGeo(new THREE.BoxGeometry(0.46, 0.03, 0.78));
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(panelGeo, solarMat);
      panel.position.set(side * 0.76, 0, 0);
      panel.rotation.x = 0.22;
      panel.castShadow = true;
      stationGroup.add(panel);
    }

    // Transverse mini cargo pod
    const cargoPod = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 14)),
      hullMat
    );
    cargoPod.position.set(0, 0.28, 0);
    stationGroup.add(cargoPod);

    // Floating glossy Zero-G Water Bubbles hovering around the station!
    waterBubbleGroup = new THREE.Group();
    waterBubbleGroup.position.set(0, 0.86, 0);
    g.add(waterBubbleGroup);

    const waterMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.72,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    const bubbleSpecs: ReadonlyArray<readonly [number, number, number, number]> = [
      [0.64, 0.34, 0.48, 0.16],
      [-0.58, 0.42, 0.38, 0.12],
      [0.24, -0.32, 0.66, 0.1],
    ];
    for (const [bx, by, bz, br] of bubbleSpecs) {
      const bubble = new THREE.Mesh(disposal.trackGeo(new THREE.SphereGeometry(br, 14, 12)), waterMat);
      bubble.position.set(bx, by, bz);
      waterBubbleGroup.add(bubble);
    }

    tagZoneId(node.root, 'space-station');
    return node;
  }

  function buildMiniExcavator(paintId: string): ExcavatorAnimRig {
    const pal = getVehiclePaintPalette(paintId);
    const group = new THREE.Group();
    group.name = 'hub-mini-excavator';

    const bodyMat = dynamicDisposal.trackMat(
      new THREE.MeshStandardMaterial({ color: pal.primary, roughness: 0.32, metalness: 0.1 })
    );
    const darkMat = dynamicDisposal.trackMat(
      new THREE.MeshStandardMaterial({ color: pal.secondary, roughness: 0.55 })
    );
    const accentMat = dynamicDisposal.trackMat(
      new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.35 })
    );
    const glassMat = dynamicDisposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.18,
        roughness: 0.15,
      })
    );

    // Treads
    const treadGeo = dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.14));
    for (const side of [-1, 1]) {
      const tread = new THREE.Mesh(treadGeo, darkMat);
      tread.position.set(0, 0.07, side * 0.2);
      tread.castShadow = true;
      group.add(tread);
    }

    // Swiveling Cab
    const cab = new THREE.Group();
    cab.position.set(0, 0.14, 0);
    group.add(cab);

    const chassis = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.52, 0.2, 0.42)),
      bodyMat
    );
    chassis.position.set(-0.04, 0.12, 0);
    chassis.castShadow = true;
    cab.add(chassis);

    const cabin = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.34)),
      glassMat
    );
    cabin.position.set(0.02, 0.3, 0);
    cabin.castShadow = true;
    cab.add(cabin);

    const roof = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.38)),
      accentMat
    );
    roof.position.set(0.02, 0.44, 0);
    cab.add(roof);

    // Articulated Boom -> Stick -> Scoop Bucket
    const boom = new THREE.Group();
    boom.position.set(0.2, 0.22, 0);
    cab.add(boom);

    const boomArm = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.42, 0.09, 0.1)),
      bodyMat
    );
    boomArm.position.set(0.18, 0.14, 0);
    boomArm.rotation.z = 0.62;
    boomArm.castShadow = true;
    boom.add(boomArm);

    const stick = new THREE.Group();
    stick.position.set(0.34, 0.28, 0);
    boom.add(stick);

    const stickArm = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.09, 0.34, 0.09)),
      accentMat
    );
    stickArm.position.set(0.07, -0.13, 0);
    stickArm.rotation.z = 0.35;
    stick.add(stickArm);

    const bucket = new THREE.Group();
    bucket.position.set(0.14, -0.28, 0);
    stick.add(bucket);

    const scoop = new THREE.Mesh(
      dynamicDisposal.trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.22)),
      darkMat
    );
    scoop.position.set(0.04, -0.04, 0);
    scoop.rotation.z = -0.3;
    scoop.castShadow = true;
    bucket.add(scoop);

    tagZoneId(group, 'construction');
    return { group, cab, boom, stick, bucket };
  }

  function buildConstructionIsland(): IslandNode {
    const node = createIslandBase('construction', 0x86efac, 0xc98a5b, 0xfbbf24, 4.65);
    const g = node.bobGroup;

    // Warm sandy-tan construction pad inset on top of the grassy island
    const sandPad = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.06, 1.1, 0.07, 28)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.72 }))
    );
    sandPad.position.y = 0.14;
    sandPad.receiveShadow = true;
    g.add(sandPad);

    // Slot for mini excavator (populated & rebuilt cleanly when vehiclePaint cosmetic changes!)
    excavatorSlot = new THREE.Group();
    excavatorSlot.position.set(-0.34, 0.18, 0.24);
    excavatorSlot.rotation.y = -0.32;
    g.add(excavatorSlot);

    // Colorful stacked toy building blocks on front-right
    const blocksGroup = new THREE.Group();
    blocksGroup.position.set(0.54, 0.18, 0.28);
    g.add(blocksGroup);

    const blockA = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.3)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.38 }))
    );
    blockA.position.set(-0.14, 0.13, 0);
    blockA.castShadow = true;
    const blockB = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.3)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38 }))
    );
    blockB.position.set(0.2, 0.13, -0.04);
    blockB.castShadow = true;
    const blockC = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.34, 0.24, 0.3)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.38 }))
    );
    blockC.position.set(0.03, 0.38, -0.02);
    blockC.castShadow = true;
    const roofBlock = new THREE.Mesh(
      disposal.trackGeo(new THREE.ConeGeometry(0.26, 0.24, 4)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }))
    );
    roofBlock.rotation.y = Math.PI / 4;
    roofBlock.position.set(0.03, 0.62, -0.02);
    roofBlock.castShadow = true;
    blocksGroup.add(blockA, blockB, blockC, roofBlock);

    // Cute miniature Tower Crane in back-right
    const craneBase = new THREE.Group();
    craneBase.position.set(0.36, 0.18, -0.52);
    g.add(craneBase);

    const craneYellow = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34 })
    );
    const craneAccent = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.38 })
    );
    const cableMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
    );

    const mast = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.14, 1.05, 0.14)),
      craneYellow
    );
    mast.position.y = 0.52;
    mast.castShadow = true;
    craneBase.add(mast);

    craneJibPivot = new THREE.Group();
    craneJibPivot.position.y = 1.04;
    craneBase.add(craneJibPivot);

    const jib = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.96, 0.1, 0.12)),
      craneYellow
    );
    jib.position.set(-0.22, 0, 0);
    jib.castShadow = true;
    const counterweight = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.18)),
      craneAccent
    );
    counterweight.position.set(0.3, 0, 0);
    const cable = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6)),
      cableMat
    );
    cable.position.set(-0.56, -0.2, 0);
    const hook = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.055, 0.02, 8, 14, Math.PI * 1.4)),
      craneAccent
    );
    hook.position.set(-0.56, -0.4, 0);
    craneJibPivot.add(jib, counterweight, cable, hook);

    tagZoneId(node.root, 'construction');
    return node;
  }

  /* -----------------------------------------------------------------------
   * Center Explorer Pad, Avatar & Mini-Bot + Dynamic Rebuild
   * -------------------------------------------------------------------- */

  function buildCenterPad(scene: THREE.Scene): void {
    centerPadGroup = new THREE.Group();
    centerPadGroup.name = 'hub-center-pad';

    const padDisc = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.96, 0.88, 0.2, 28)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.42 }))
    );
    padDisc.receiveShadow = true;
    padDisc.castShadow = true;
    centerPadGroup.add(padDisc);

    const padRim = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.95, 0.055, 10, 32)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
      )
    );
    padRim.rotation.x = Math.PI / 2;
    padRim.position.y = 0.03;
    centerPadGroup.add(padRim);

    // Cute pastel cloud puffs underneath the explorer pad
    const cloudMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 })
    );
    const puffGeo = disposal.trackGeo(new THREE.SphereGeometry(0.32, 12, 10));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.scale.set(1.15, 0.65, 1.15);
      puff.position.set(Math.cos(a) * 0.56, -0.22, Math.sin(a) * 0.56);
      centerPadGroup.add(puff);
    }

    avatarSlot = new THREE.Group();
    avatarSlot.position.set(-0.1, 0.1, 0);
    centerPadGroup.add(avatarSlot);

    scene.add(centerPadGroup);
  }

  function rebuildDynamicCharacterAndPaint(progress: DiscoveryWorldProgress, force = false): void {
    const avatarSig = `${progress.avatarGender}|${progress.equipped.head}|${progress.equipped.outfit}|${progress.equipped.buddy}`;
    const paintId = progress.equipped.vehiclePaint;

    if (!force && avatarSig === lastAvatarSignature && paintId === lastPaintId) {
      return;
    }

    // Remove previous dynamic meshes before disposing dynamicDisposal
    if (avatarRig && avatarSlot) {
      avatarSlot.remove(avatarRig.group);
    }
    if (miniBotRig && centerPadGroup) {
      centerPadGroup.remove(miniBotRig.group);
    }
    if (excavatorRig && excavatorSlot) {
      excavatorSlot.remove(excavatorRig.group);
    }

    dynamicDisposal.disposeAll();
    avatarRig = null;
    miniBotRig = null;
    excavatorRig = null;

    if (avatarSlot) {
      avatarRig = createChildAvatarMesh(dynamicDisposal, {
        gender: progress.avatarGender,
        zoneMode: 'casual',
        equipped: progress.equipped,
      });
      avatarRig.group.scale.setScalar(0.9);
      tagInteractiveKind(avatarRig.group, 'avatar');
      avatarSlot.add(avatarRig.group);
    }

    if (centerPadGroup) {
      miniBotRig = createMiniBotHelperMesh(dynamicDisposal, progress.equipped.buddy);
      miniBotRig.group.scale.setScalar(0.95);
      miniBotRig.group.position.set(0.84, 1.18, 0.18);
      tagInteractiveKind(miniBotRig.group, 'minibot');
      centerPadGroup.add(miniBotRig.group);
    }

    if (excavatorSlot) {
      excavatorRig = buildMiniExcavator(paintId);
      excavatorSlot.add(excavatorRig.group);
    }

    lastAvatarSignature = avatarSig;
    lastPaintId = paintId;

    rebuildRaycastTargets();
  }

  function rebuildRaycastTargets(): void {
    raycastTargets.length = 0;
    for (const node of islands.values()) {
      raycastTargets.push(node.root);
    }
    if (avatarRig) {
      raycastTargets.push(avatarRig.group);
    }
    if (miniBotRig) {
      raycastTargets.push(miniBotRig.group);
    }
  }

  function syncIslandStarPips(progress: DiscoveryWorldProgress): void {
    if (!earnedStarMat || !emptyStarMat) return;
    const earnedSet = new Set(progress.earnedStarIds);
    for (const zoneId of ZONE_IDS) {
      const node = islands.get(zoneId);
      if (!node) continue;
      const zoneStars = getZoneStars(zoneId);
      const earnedCount = zoneStars.filter((s) => earnedSet.has(s.id)).length;
      node.starMeshes.forEach((mesh, idx) => {
        const earned = idx < earnedCount;
        mesh.material = earned ? earnedStarMat! : emptyStarMat!;
        mesh.scale.setScalar(earned ? 1.12 : 0.72);
      });
    }
  }

  /* -----------------------------------------------------------------------
   * Sky Dome & Ambient Pastel Clouds / Stars
   * -------------------------------------------------------------------- */

  function buildSkyEnvironment(scene: THREE.Scene): void {
    const skyTex = disposal.trackTex(createSkyDomeTexture('#4C5FD5', '#93D5FF', '#FFF6DA', true));
    const skyDome = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(42, 28, 20)),
      disposal.trackMat(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
        })
      )
    );
    scene.add(skyDome);

    // Distant fluffy pastel clouds drifting slowly around the diorama
    cloudRingGroup = new THREE.Group();
    const cloudMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xeef6ff,
        emissiveIntensity: 0.25,
        roughness: 0.85,
        transparent: true,
        opacity: 0.86,
      })
    );
    const puffGeo = disposal.trackGeo(new THREE.SphereGeometry(0.95, 12, 10));
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.25;
      const dist = 12.5 + (i % 3) * 2.2;
      const cloud = new THREE.Group();
      cloud.position.set(Math.cos(ang) * dist, -2.4 + (i % 4) * 1.6, Math.sin(ang) * dist - 2.0);
      const p1 = new THREE.Mesh(puffGeo, cloudMat);
      p1.scale.set(1.3, 0.75, 0.9);
      const p2 = new THREE.Mesh(puffGeo, cloudMat);
      p2.position.set(0.85, -0.12, 0.1);
      p2.scale.set(0.95, 0.65, 0.8);
      const p3 = new THREE.Mesh(puffGeo, cloudMat);
      p3.position.set(-0.82, -0.1, -0.1);
      p3.scale.set(0.9, 0.62, 0.8);
      cloud.add(p1, p2, p3);
      cloudRingGroup.add(cloud);
    }
    scene.add(cloudRingGroup);

    // Twinkling pastel golden stars in upper dome
    starFieldGroup = new THREE.Group();
    const starGeo = disposal.trackGeo(new THREE.OctahedronGeometry(0.16, 0));
    const starColors = [0xfef08a, 0xffffff, 0xbae6fd, 0xfbcfe8];
    const starMats = starColors.map((col) =>
      disposal.trackMat(new THREE.MeshBasicMaterial({ color: col }))
    );
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const rad = 11 + (i % 4) * 2.4;
      const star = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
      star.position.set(Math.cos(ang) * rad, 3.6 + (i % 5) * 1.15, Math.sin(ang) * rad - 3);
      starFieldGroup.add(star);
    }
    scene.add(starFieldGroup);
  }

  /* -----------------------------------------------------------------------
   * Responsive Layout (iPad Landscape & iPhone Portrait)
   * -------------------------------------------------------------------- */

  function applyResponsiveLayout(immediateCamera = false): void {
    const aspect = currentWidth / Math.max(1, currentHeight);

    const setIslandTarget = (id: DiscoveryZoneId, x: number, y: number, z: number, scale: number) => {
      const node = islands.get(id);
      if (!node) return;
      node.targetPos.set(x, y, z);
      node.targetScale = scale;
      if (immediateCamera) {
        node.root.position.copy(node.targetPos);
        node.root.scale.setScalar(scale);
      }
    };

    if (currentIsPortrait) {
      // Crisp 2x2 diamond-grid tailored for narrow iPhone Portrait with central Avatar & Mini-Bot
      setIslandTarget('human-body', -1.68, 2.38, -1.25, 0.84);
      setIslandTarget('solar-system', 1.68, 2.38, -1.25, 0.84);
      setIslandTarget('space-station', -1.68, -1.52, 0.82, 0.84);
      setIslandTarget('construction', 1.68, -1.52, 0.82, 0.84);
      centerPadTargetPos.set(0, -0.05, 0.35);

      const narrowBoost = aspect < 0.5 ? (0.5 - aspect) * 14 : 0;
      if (!pendingZoneId) {
        cameraRig.setTarget(
          new THREE.Vector3(0, 5.4, 14.1 + narrowBoost),
          new THREE.Vector3(0, 0.38, 0),
          48,
          immediateCamera
        );
      }
    } else {
      // Generous wide 2x2 floating diorama diamond for iPad Landscape & Desktop
      setIslandTarget('human-body', -3.22, 1.38, -1.55, 1.0);
      setIslandTarget('solar-system', 3.22, 1.38, -1.55, 1.0);
      setIslandTarget('space-station', -3.38, -0.42, 1.65, 1.0);
      setIslandTarget('construction', 3.38, -0.42, 1.65, 1.0);
      centerPadTargetPos.set(0, -0.62, 0.52);

      const tightLandscapeBoost = aspect < 1.38 ? (1.38 - aspect) * 4.2 : 0;
      if (!pendingZoneId) {
        cameraRig.setTarget(
          new THREE.Vector3(0, 5.0, 10.6 + tightLandscapeBoost),
          new THREE.Vector3(0, 0.28, 0.12),
          44,
          immediateCamera
        );
      }
    }

    if (immediateCamera && centerPadGroup) {
      centerPadBasePos.copy(centerPadTargetPos);
      centerPadGroup.position.copy(centerPadBasePos);
    }
  }

  /* -----------------------------------------------------------------------
   * HUD Sync & Zone Navigation Flow
   * -------------------------------------------------------------------- */

  function pushHubHud(progress: DiscoveryWorldProgress): void {
    if (!ctxRef) return;
    const earnedSet = new Set(progress.earnedStarIds);
    const totalEarned = progress.earnedStarIds.length;

    const trayItems: DiscoveryHudButton[] = DISCOVERY_ZONES.map((zone) => {
      const zoneStars = getZoneStars(zone.id);
      const earned = zoneStars.filter((s) => earnedSet.has(s.id)).length;
      return {
        id: zone.id,
        icon: zone.icon,
        labelId: zone.labelId,
        labelEn: zone.labelEn,
        accent: zone.accent,
        badge: `${earned}/6 ★`,
        active: pendingZoneId === zone.id,
      };
    });

    ctxRef.updateHud({
      zoneId: 'hub',
      trayItems,
      showJoystick: false,
      statusPill: {
        icon: '⭐',
        labelId: 'Bintang Penjelajah',
        labelEn: 'Explorer Stars',
        progress: totalEarned,
        max: TOTAL_DISCOVERY_STARS,
        accent: '#F59E0B',
      },
      hintText: {
        id: 'Ketuk pulau untuk mulai menjelajah!',
        en: 'Tap an island to start exploring!',
      },
    });
  }

  function triggerEnterZone(zoneId: DiscoveryZoneId): void {
    if (!ctxRef || pendingZoneId) return;
    const node = islands.get(zoneId);
    if (!node) {
      ctxRef.navigateTo(zoneId);
      return;
    }

    pendingZoneId = zoneId;
    transitionElapsed = 0;
    node.pressBounce = 1.0;

    ctxRef.audio.playUiTap();

    const zoneDef = getZoneById(zoneId);
    ctxRef.showCallout(zoneDef.icon, zoneDef.labelId, zoneDef.labelEn, zoneDef.accent);

    // Burst celebratory sparkles right above the tapped island
    node.bobGroup.getWorldPosition(tempWorldPos);
    if (particles) {
      particles.spawnBurst(
        tempWorldPos.clone().add(new THREE.Vector3(0, 0.7, 0)),
        22,
        node.burstColors,
        'sparkle'
      );
    }

    if (avatarRig) {
      avatarRig.setMood('excited');
      avatarExcitedTimer = 1.0;
    }
    if (miniBotRig) {
      miniBotRig.celebrate();
    }

    // Smoothly zoom camera toward the chosen island for ~0.28s
    cameraRig.releasePeek();
    tempZoomCamPos.copy(tempWorldPos).add(new THREE.Vector3(0, 1.55, 3.6));
    cameraRig.setTarget(
      tempZoomCamPos,
      tempWorldPos.clone().add(new THREE.Vector3(0, 0.52, 0)),
      34,
      false
    );

    pushHubHud(ctxRef.getProgress());
  }

  /* -----------------------------------------------------------------------
   * DiscoverySceneController Lifecycle Implementation
   * -------------------------------------------------------------------- */

  return {
    id: 'hub',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;

      pendingZoneId = null;
      transitionElapsed = 0;
      activePointerId = null;
      isPeeking = false;
      pressedZoneId = null;
      avatarExcitedTimer = 0;
      lastAvatarSignature = '';
      lastPaintId = '';

      currentIsPortrait = ctx.isPortrait();
      if (typeof window !== 'undefined') {
        currentWidth = window.innerWidth;
        currentHeight = window.innerHeight;
      }

      scene.fog = new THREE.FogExp2(0xdff2ff, 0.011);

      createStandardStudioLights(scene, disposal, 'bright');
      buildSkyEnvironment(scene);

      // Shared materials for the 6 floating star pips per island
      earnedStarMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd93d,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.25,
        })
      );
      emptyStarMat = disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.6,
          transparent: true,
          opacity: 0.58,
        })
      );

      const progress = ctx.getProgress();

      const bodyIsland = buildHumanBodyIsland();
      const solarIsland = buildSolarSystemIsland();
      const spaceIsland = buildSpaceStationIsland();
      const buildIsland = buildConstructionIsland();

      islands.clear();
      islands.set('human-body', bodyIsland);
      islands.set('solar-system', solarIsland);
      islands.set('space-station', spaceIsland);
      islands.set('construction', buildIsland);

      for (const node of islands.values()) {
        scene.add(node.root);
      }

      buildCenterPad(scene);
      rebuildDynamicCharacterAndPaint(progress, true);
      syncIslandStarPips(progress);

      particles = new BurstParticleSystem(scene, disposal);

      applyResponsiveLayout(true);
      cameraRig.update(camera, 0.016);
      pushHubHud(progress);
    },

    update(dt, elapsed) {
      const safeDt = Math.min(0.05, Math.max(0, dt));
      const lerpK = 1 - Math.exp(-8 * safeDt);

      // 1. Gently bob each of the 4 miniature islands + sparkle their earned stars
      for (const node of islands.values()) {
        node.root.position.lerp(node.targetPos, lerpK);

        const bob = Math.sin(elapsed * 1.55 + node.phaseOffset) * 0.13;
        node.bobGroup.position.y = bob;
        node.bobGroup.rotation.y = Math.sin(elapsed * 0.55 + node.phaseOffset) * 0.08;

        if (node.pressBounce > 0) {
          node.pressBounce = Math.max(0, node.pressBounce - safeDt * 3.4);
        }
        const pressLift =
          pressedZoneId === node.zoneId
            ? 1.07
            : 1 + Math.sin(node.pressBounce * Math.PI) * 0.14;
        const desiredScale = node.targetScale * pressLift;
        const currScale = node.root.scale.x + (desiredScale - node.root.scale.x) * lerpK;
        node.root.scale.setScalar(currScale);

        const haloPulse = 1 + Math.sin(elapsed * 2.4 + node.phaseOffset) * 0.03;
        node.haloMesh.scale.setScalar(haloPulse);

        node.starMeshes.forEach((pip, idx) => {
          pip.rotation.y = elapsed * 1.6 + idx * 0.6;
        });
      }

      // 2. Living diorama micro-animations inside every island
      if (heartGroup) {
        // Playful cartoon lub-dub heartbeat
        const beatPhase = (elapsed * 1.55) % 1;
        const beat =
          beatPhase < 0.14
            ? Math.sin((beatPhase / 0.14) * Math.PI) * 0.17
            : beatPhase > 0.22 && beatPhase < 0.34
              ? Math.sin(((beatPhase - 0.22) / 0.12) * Math.PI) * 0.1
              : 0;
        heartGroup.scale.setScalar(1 + beat);
      }

      if (broccoliGroup) {
        broccoliGroup.position.y = 0.42 + Math.abs(Math.sin(elapsed * 2.6)) * 0.06;
        broccoliGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.25;
      }

      if (sunCoronaMesh) {
        sunCoronaMesh.scale.setScalar(1 + Math.sin(elapsed * 3.0) * 0.08);
      }
      if (earthOrbitPivot) {
        earthOrbitPivot.rotation.y = elapsed * 0.72;
      }
      if (earthMeshGroup) {
        earthMeshGroup.rotation.y = elapsed * 1.8;
      }
      if (saturnOrbitPivot) {
        saturnOrbitPivot.rotation.y = 2.4 + elapsed * 0.42;
      }
      if (marsOrbitPivot) {
        marsOrbitPivot.rotation.y = 4.2 + elapsed * 0.56;
      }

      if (stationGroup) {
        stationGroup.rotation.y = elapsed * 0.62;
        stationGroup.position.y = 0.86 + Math.sin(elapsed * 2.1) * 0.07;
      }
      if (waterBubbleGroup) {
        waterBubbleGroup.rotation.y = -elapsed * 0.55;
        waterBubbleGroup.position.y = 0.86 + Math.cos(elapsed * 2.4) * 0.06;
      }

      if (excavatorRig) {
        excavatorRig.cab.rotation.y = Math.sin(elapsed * 1.1) * 0.38;
        excavatorRig.boom.rotation.z = Math.sin(elapsed * 1.8) * 0.14;
        excavatorRig.stick.rotation.z = Math.cos(elapsed * 1.8) * 0.16;
        excavatorRig.bucket.rotation.z = Math.sin(elapsed * 1.8 + 0.5) * 0.24;
      }
      if (craneJibPivot) {
        craneJibPivot.rotation.y = Math.sin(elapsed * 0.75) * 0.55;
      }

      // 3. Ambient clouds & twinkling sky stars
      if (cloudRingGroup) {
        cloudRingGroup.rotation.y = elapsed * 0.035;
      }
      if (starFieldGroup) {
        starFieldGroup.rotation.y = -elapsed * 0.025;
        starFieldGroup.children.forEach((child, idx) => {
          const twinkle = 0.7 + Math.sin(elapsed * 3.2 + idx * 1.3) * 0.32;
          child.scale.setScalar(twinkle);
        });
      }

      // 4. Center Explorer Pad + Waving Child Avatar + Floating Mini-Bot
      if (centerPadGroup) {
        centerPadBasePos.lerp(centerPadTargetPos, lerpK);
        centerPadGroup.position.set(
          centerPadBasePos.x,
          centerPadBasePos.y + Math.sin(elapsed * 1.9) * 0.075,
          centerPadBasePos.z
        );
      }

      if (avatarRig) {
        avatarRig.animateIdle(elapsed);
        // Cheerful friendly right-arm wave!
        const waveFreq = avatarExcitedTimer > 0 ? 11.5 : 5.2;
        avatarRig.rightArm.rotation.z = -2.45 + Math.sin(elapsed * waveFreq) * 0.34;
        avatarRig.rightArm.rotation.x = -0.25;

        if (avatarExcitedTimer > 0) {
          avatarExcitedTimer = Math.max(0, avatarExcitedTimer - safeDt);
          avatarRig.group.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.14;
          if (avatarExcitedTimer === 0 && !pendingZoneId) {
            avatarRig.setMood('happy');
          }
        } else {
          avatarRig.group.position.y = 0;
        }
      }

      if (miniBotRig) {
        tempBotTarget.set(
          0.86 + Math.sin(elapsed * 1.5) * 0.08,
          1.16 + Math.cos(elapsed * 2.2) * 0.07,
          0.22 + Math.cos(elapsed * 1.5) * 0.06
        );
        miniBotRig.update(elapsed, tempBotTarget);
      }

      // 5. Particles & SmartCameraRig
      if (particles) {
        particles.update(safeDt);
      }
      if (cameraRef) {
        cameraRig.update(cameraRef, safeDt);
      }

      // 6. Complete smooth zoom transition to selected zone
      if (pendingZoneId && ctxRef) {
        transitionElapsed += safeDt;
        if (transitionElapsed >= TRANSITION_DURATION) {
          const targetZone = pendingZoneId;
          pendingZoneId = null;
          ctxRef.navigateTo(targetZone);
        }
      }
    },

    onResize(width, height, isPortrait) {
      currentWidth = Math.max(1, width);
      currentHeight = Math.max(1, height);
      currentIsPortrait = isPortrait;
      applyResponsiveLayout(false);
    },

    onPointerDown(ev: DiscoveryPointerEvent) {
      if (pendingZoneId || !cameraRef) return;
      activePointerId = ev.pointerId;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;
      isPeeking = false;
      pressedZoneId = null;

      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(raycastTargets, true);
      if (hits.length > 0) {
        const hitZone = resolveZoneFromObject(hits[0].object);
        if (hitZone) {
          pressedZoneId = hitZone;
          return;
        }
        const hitKind = resolveKindFromObject(hits[0].object);
        if (hitKind) {
          return;
        }
      }

      // Empty background touched -> enable gentle peek tilt
      isPeeking = true;
    },

    onPointerMove(ev: DiscoveryPointerEvent) {
      if (activePointerId !== ev.pointerId || pendingZoneId) return;
      const dxNdc = ev.ndcX - prevNdcX;
      const dyNdc = ev.ndcY - prevNdcY;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;

      if (isPeeking) {
        cameraRig.applyPeekDelta(dxNdc, dyNdc);
      }
    },

    onPointerUp(ev: DiscoveryPointerEvent) {
      if (activePointerId !== null && activePointerId !== ev.pointerId) return;
      const wasPeeking = isPeeking;
      activePointerId = null;
      isPeeking = false;
      pressedZoneId = null;

      if (wasPeeking) {
        cameraRig.releasePeek();
      }

      if (pendingZoneId || !cameraRef || !ctxRef) return;

      // Tap check (support both ev.isTap === true and fallback small motion)
      const isTapGesture = ev.isTap ?? Math.hypot(ev.dx, ev.dy) < 18;
      if (!isTapGesture) return;

      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(raycastTargets, true);
      if (hits.length === 0) return;

      const hitZone = resolveZoneFromObject(hits[0].object);
      if (hitZone) {
        triggerEnterZone(hitZone);
        return;
      }

      const hitKind = resolveKindFromObject(hits[0].object);
      if (hitKind) {
        ctxRef.audio.playPop();
        if (avatarRig) {
          avatarRig.setMood('excited');
          avatarExcitedTimer = 1.1;
        }
        if (miniBotRig) {
          miniBotRig.celebrate();
        }
        if (particles && centerPadGroup) {
          centerPadGroup.getWorldPosition(tempWorldPos);
          particles.spawnBurst(
            tempWorldPos.clone().add(new THREE.Vector3(0, 1.1, 0.2)),
            14,
            [0xfacc15, 0x38bdf8, 0xff6b8b, 0x4ade80],
            'sparkle'
          );
        }
      }
    },

    onHudAction(actionId) {
      if (pendingZoneId) return;
      const normalized = actionId.replace(/^zone:/, '') as DiscoveryZoneId;
      if (ZONE_IDS.includes(normalized)) {
        triggerEnterZone(normalized);
      }
    },

    onSettingsChange(_settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress) {
      rebuildDynamicCharacterAndPaint(progress, false);
      syncIslandStarPips(progress);
      pushHubHud(progress);
    },

    dispose() {
      pendingZoneId = null;
      activePointerId = null;
      pressedZoneId = null;

      if (particles) {
        particles.dispose();
        particles = null;
      }

      if (sceneRef) {
        sceneRef.fog = null;
      }
      dynamicDisposal.disposeAll();
      disposal.disposeAll(sceneRef ?? undefined);

      islands.clear();
      raycastTargets.length = 0;

      heartGroup = null;
      broccoliGroup = null;
      sunCoronaMesh = null;
      earthOrbitPivot = null;
      earthMeshGroup = null;
      saturnOrbitPivot = null;
      marsOrbitPivot = null;
      stationGroup = null;
      waterBubbleGroup = null;
      craneJibPivot = null;
      excavatorSlot = null;
      excavatorRig = null;
      cloudRingGroup = null;
      starFieldGroup = null;
      centerPadGroup = null;
      avatarSlot = null;
      avatarRig = null;
      miniBotRig = null;
      earnedStarMat = null;
      emptyStarMat = null;

      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
