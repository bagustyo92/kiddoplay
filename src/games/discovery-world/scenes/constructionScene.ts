import * as THREE from 'three';
import type { DiscoveryWorldProgress } from '../../../core/types';
import { getVehiclePaintPalette } from '../catalog';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createCheckerPadTexture,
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

interface VehiclePaintMaterials {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
}

type HitTargetInfo =
  | { kind: 'vehicle'; vehicleId: ConstructionVehicleId }
  | { kind: 'unsafe-building' }
  | { kind: 'debris'; debrisId: string }
  | { kind: 'dump-chute' }
  | { kind: 'pickup-piece'; pieceId: BuildingPieceKind }
  | { kind: 'build-pad' }
  | { kind: 'load-test'; loadKind: CraneLoadKind };

interface ExcavatorVisual {
  root: THREE.Group;
  cabGroup: THREE.Group;
  boomPivot: THREE.Group;
  stickPivot: THREE.Group;
  bucketPivot: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  activeRing: THREE.Mesh;
}

interface BulldozerVisual {
  root: THREE.Group;
  bladeGroup: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  activeRing: THREE.Mesh;
}

interface TowerCraneVisual {
  root: THREE.Group;
  jibGroup: THREE.Group;
  counterweightGroup: THREE.Group;
  cwIndicatorMat: THREE.MeshStandardMaterial;
  trolleyGroup: THREE.Group;
  cableMesh: THREE.Mesh;
  hookGroup: THREE.Group;
  magnetMat: THREE.MeshStandardMaterial;
  groundMarker: THREE.Mesh;
  activeRing: THREE.Mesh;
}

interface ProjectLandmarkRig {
  pieces: Record<BuildingPieceKind, THREE.Group>;
  animatedParts: {
    ferrisWheel?: THREE.Group;
    swingSeat?: THREE.Group;
    observatoryDome?: THREE.Group;
    atomRingA?: THREE.Mesh;
    atomRingB?: THREE.Mesh;
    windmillBlades?: THREE.Group;
  };
}

function tagHitTarget(obj: THREE.Object3D, info: HitTargetInfo): void {
  obj.traverse((child) => {
    child.userData.hitTarget = info;
  });
}

function createCrackDecalTexture(disposal: DisposalRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E07A5F';
    ctx.fillRect(0, 0, 128, 128);

    // Brick seams
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.lineWidth = 3;
    for (let y = 24; y < 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }

    // Cartoon warning crack
    ctx.strokeStyle = '#3B1D14';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 16);
    ctx.lineTo(62, 46);
    ctx.lineTo(48, 72);
    ctx.lineTo(74, 108);
    ctx.stroke();
  }
  const tex = disposal.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHazardStripeTexture(
  disposal: DisposalRegistry,
  colorA = '#FACC15',
  colorB = '#1E293B'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = colorB;
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i + 144, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = disposal.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildSafetyCone(disposal: DisposalRegistry, stripeTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const baseMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  const coneMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
  );
  const bandMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.35 })
  );

  const base = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.42, 0.06, 0.42)),
    baseMat
  );
  base.position.y = 0.03;
  base.castShadow = true;

  const cone = new THREE.Mesh(
    disposal.trackGeo(new THREE.ConeGeometry(0.16, 0.48, 14)),
    coneMat
  );
  cone.position.y = 0.28;
  cone.castShadow = true;

  const band = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.088, 0.12, 0.14, 14)),
    bandMat
  );
  band.position.y = 0.25;

  g.add(base, cone, band);
  return g;
}

function buildExcavatorVisual(
  disposal: DisposalRegistry,
  mats: VehiclePaintMaterials
): ExcavatorVisual {
  const root = new THREE.Group();
  root.name = 'vehicle-excavator';

  const trackMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
  );
  const steelMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.45 })
  );
  const glassMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.15,
      metalness: 0.15,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.15,
    })
  );
  const beaconMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xfb923c,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );

  // Active highlight ring
  const activeRing = new THREE.Mesh(
    disposal.trackGeo(new THREE.RingGeometry(1.05, 1.24, 32)),
    disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    )
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.03;
  root.add(activeRing);

  // Undercarriage & twin tracks
  const trackGeo = disposal.trackGeo(new THREE.CapsuleGeometry(0.18, 0.92, 6, 12));
  const rollerGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 12));
  for (const side of [-1, 1]) {
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.rotation.x = Math.PI / 2;
    track.position.set(side * 0.48, 0.18, 0);
    track.castShadow = true;
    root.add(track);

    for (const zOff of [-0.36, 0, 0.36]) {
      const roller = new THREE.Mesh(rollerGeo, mats.secondary);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(side * 0.48, 0.18, zOff);
      root.add(roller);
    }
  }

  const chassis = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.76, 0.18, 0.92)),
    mats.secondary
  );
  chassis.position.y = 0.24;
  chassis.castShadow = true;
  root.add(chassis);

  // Rotating Upper Cab
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0, 0.36, 0);
  root.add(cabGroup);

  const deck = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.92, 0.28, 1.05)),
    mats.primary
  );
  deck.position.set(0, 0.18, -0.08);
  deck.castShadow = true;
  cabGroup.add(deck);

  // Rear engine hump
  const engine = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.84, 0.32, 0.48)),
    mats.accent
  );
  engine.position.set(0, 0.42, -0.34);
  engine.castShadow = true;
  cabGroup.add(engine);

  // Driver cabin on left side
  const cabin = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.54)),
    mats.primary
  );
  cabin.position.set(-0.2, 0.58, 0.14);
  cabin.castShadow = true;
  cabGroup.add(cabin);

  const windshield = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.38, 0.34, 0.46)),
    glassMat
  );
  windshield.position.set(-0.2, 0.62, 0.21);
  cabGroup.add(windshield);

  const roof = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.52, 0.08, 0.6)),
    mats.trim
  );
  roof.position.set(-0.2, 0.89, 0.14);
  cabGroup.add(roof);

  const beacon = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12)),
    beaconMat
  );
  beacon.position.set(-0.2, 0.98, 0.14);
  cabGroup.add(beacon);

  // Hydraulic Boom -> Stick -> Bucket
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.2, 0.34, 0.32);
  cabGroup.add(boomPivot);

  const boomArm = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.18, 0.95, 0.22)),
    mats.primary
  );
  boomArm.position.set(0, 0.44, 0.14);
  boomArm.rotation.x = 0.28;
  boomArm.castShadow = true;
  boomPivot.add(boomArm);

  const piston = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 10)),
    steelMat
  );
  piston.position.set(0, 0.28, 0.28);
  piston.rotation.x = 0.42;
  boomPivot.add(piston);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 0.86, 0.28);
  boomPivot.add(stickPivot);

  const stickArm = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.15, 0.78, 0.18)),
    mats.accent
  );
  stickArm.position.set(0, -0.32, 0.24);
  stickArm.rotation.x = -0.68;
  stickArm.castShadow = true;
  stickPivot.add(stickArm);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -0.62, 0.5);
  stickPivot.add(bucketPivot);

  const bucketBody = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.42, 0.3, 0.34)),
    mats.secondary
  );
  bucketBody.position.set(0, -0.06, 0.12);
  bucketBody.castShadow = true;
  bucketPivot.add(bucketBody);

  // Scoop teeth
  const toothGeo = disposal.trackGeo(new THREE.ConeGeometry(0.045, 0.14, 6));
  for (const xTooth of [-0.14, 0, 0.14]) {
    const tooth = new THREE.Mesh(toothGeo, steelMat);
    tooth.rotation.x = Math.PI / 2;
    tooth.position.set(xTooth, -0.15, 0.32);
    bucketPivot.add(tooth);
  }

  tagHitTarget(root, { kind: 'vehicle', vehicleId: 'excavator' });

  return {
    root,
    cabGroup,
    boomPivot,
    stickPivot,
    bucketPivot,
    beaconMat,
    activeRing,
  };
}

function buildBulldozerVisual(
  disposal: DisposalRegistry,
  mats: VehiclePaintMaterials,
  stripeTex: THREE.CanvasTexture
): BulldozerVisual {
  const root = new THREE.Group();
  root.name = 'vehicle-bulldozer';

  const trackMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
  );
  const steelMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 })
  );
  const glassMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.16,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.15,
    })
  );
  const stripeMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.4 })
  );
  const beaconMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xfb923c,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );

  const activeRing = new THREE.Mesh(
    disposal.trackGeo(new THREE.RingGeometry(1.12, 1.32, 32)),
    disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    )
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.03;
  root.add(activeRing);

  // Heavy Tracks
  const trackGeo = disposal.trackGeo(new THREE.CapsuleGeometry(0.22, 0.96, 6, 12));
  const hubGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 12));
  for (const side of [-1, 1]) {
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.rotation.x = Math.PI / 2;
    track.position.set(side * 0.52, 0.22, -0.06);
    track.castShadow = true;
    root.add(track);

    for (const zOff of [-0.42, 0, 0.34]) {
      const hub = new THREE.Mesh(hubGeo, mats.secondary);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 0.52, 0.22, zOff);
      root.add(hub);
    }
  }

  // Main Engine Hood & Cab
  const hood = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.84, 0.44, 0.72)),
    mats.primary
  );
  hood.position.set(0, 0.48, 0.14);
  hood.castShadow = true;
  root.add(hood);

  const grille = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.68, 0.32, 0.06)),
    mats.trim
  );
  grille.position.set(0, 0.48, 0.51);
  root.add(grille);

  const exhaust = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 10)),
    steelMat
  );
  exhaust.position.set(0.22, 0.84, 0.24);
  root.add(exhaust);

  const cab = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.76, 0.56, 0.52)),
    mats.accent
  );
  cab.position.set(0, 0.68, -0.34);
  cab.castShadow = true;
  root.add(cab);

  const windowBox = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.64, 0.34, 0.55)),
    glassMat
  );
  windowBox.position.set(0, 0.72, -0.34);
  root.add(windowBox);

  const roof = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.84, 0.08, 0.62)),
    mats.trim
  );
  roof.position.set(0, 0.99, -0.34);
  root.add(roof);

  const beacon = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 12)),
    beaconMat
  );
  beacon.position.set(0, 1.09, -0.34);
  root.add(beacon);

  // Articulated Front Push-Blade
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.26, 0.38);
  root.add(bladeGroup);

  const armGeo = disposal.trackGeo(new THREE.BoxGeometry(0.11, 0.12, 0.74));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, mats.secondary);
    arm.position.set(side * 0.44, 0.02, 0.32);
    arm.castShadow = true;
    bladeGroup.add(arm);
  }

  const bladePlate = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(1.56, 0.52, 0.14)),
    mats.primary
  );
  bladePlate.position.set(0, 0.16, 0.68);
  bladePlate.castShadow = true;
  bladeGroup.add(bladePlate);

  const bladeStrip = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(1.58, 0.14, 0.16)),
    stripeMat
  );
  bladeStrip.position.set(0, 0.34, 0.68);
  bladeGroup.add(bladeStrip);

  const bladeEdge = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(1.58, 0.08, 0.18)),
    steelMat
  );
  bladeEdge.position.set(0, -0.07, 0.7);
  bladeGroup.add(bladeEdge);

  tagHitTarget(root, { kind: 'vehicle', vehicleId: 'bulldozer' });

  return {
    root,
    bladeGroup,
    beaconMat,
    activeRing,
  };
}

function buildTowerCraneVisual(
  disposal: DisposalRegistry,
  mats: VehiclePaintMaterials,
  stripeTex: THREE.CanvasTexture
): TowerCraneVisual {
  const root = new THREE.Group();
  root.name = 'vehicle-crane';
  root.position.set(SITE_LAYOUT.craneBase.x, 0, SITE_LAYOUT.craneBase.z);

  const concreteMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
  );
  const cableMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 })
  );
  const glassMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.15,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16,
    })
  );
  const stripeMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.4 })
  );
  const cwIndicatorMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    })
  );
  const magnetMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
  );

  const activeRing = new THREE.Mesh(
    disposal.trackGeo(new THREE.RingGeometry(1.15, 1.38, 32)),
    disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    )
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.03;
  root.add(activeRing);

  // Base Concrete Pedestal + Outriggers
  const plinth = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(1.35, 0.28, 1.35)),
    concreteMat
  );
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const legGeo = disposal.trackGeo(new THREE.BoxGeometry(0.18, 0.16, 1.9));
  for (const ang of [Math.PI / 4, -Math.PI / 4]) {
    const leg = new THREE.Mesh(legGeo, stripeMat);
    leg.position.y = 0.1;
    leg.rotation.y = ang;
    root.add(leg);
  }

  // Tall Lattice Mast (4 vertical struts + horizontal rings)
  const mastHeight = 5.4;
  const strutGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.065, 0.075, mastHeight, 8));
  for (const sx of [-0.26, 0.26]) {
    for (const sz of [-0.26, 0.26]) {
      const strut = new THREE.Mesh(strutGeo, mats.primary);
      strut.position.set(sx, 0.25 + mastHeight / 2, sz);
      strut.castShadow = true;
      root.add(strut);
    }
  }
  const ringGeo = disposal.trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.62));
  for (let y = 0.9; y <= 5.2; y += 0.85) {
    const brace = new THREE.Mesh(ringGeo, mats.secondary);
    brace.position.y = y;
    root.add(brace);
  }

  // Rotating Upper Jib Assembly (local forward along +Z)
  const jibGroup = new THREE.Group();
  jibGroup.position.set(0, 5.65, 0);
  root.add(jibGroup);

  // Turntable & Operator Cab
  const turntable = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16)),
    mats.secondary
  );
  jibGroup.add(turntable);

  const opCab = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.6)),
    mats.accent
  );
  opCab.position.set(0.44, -0.08, 0.22);
  opCab.castShadow = true;
  jibGroup.add(opCab);

  const opGlass = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.48, 0.34, 0.46)),
    glassMat
  );
  opGlass.position.set(0.44, -0.04, 0.32);
  jibGroup.add(opGlass);

  // Top A-Frame Peak + Tension Guy Cables
  const peak = new THREE.Mesh(
    disposal.trackGeo(new THREE.ConeGeometry(0.32, 0.95, 4)),
    mats.primary
  );
  peak.rotation.y = Math.PI / 4;
  peak.position.y = 0.6;
  jibGroup.add(peak);

  // Forward Boom (+Z, length 5.6)
  const boomBeam = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.38, 0.28, 5.65)),
    mats.primary
  );
  boomBeam.position.set(0, 0.22, 2.82);
  boomBeam.castShadow = true;
  jibGroup.add(boomBeam);

  const boomTop = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.16, 0.14, 5.5)),
    mats.trim
  );
  boomTop.position.set(0, 0.42, 2.75);
  jibGroup.add(boomTop);

  // Rear Counterweight Arm (-Z)
  const rearArm = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.36, 0.26, 2.7)),
    mats.secondary
  );
  rearArm.position.set(0, 0.22, -1.35);
  rearArm.castShadow = true;
  jibGroup.add(rearArm);

  // Sliding Counterweight Block
  const counterweightGroup = new THREE.Group();
  counterweightGroup.position.set(0, 0.08, -1.2);
  jibGroup.add(counterweightGroup);

  const cwBlock = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.76, 0.56, 0.72)),
    stripeMat
  );
  cwBlock.castShadow = true;
  counterweightGroup.add(cwBlock);

  const cwBar = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.8, 0.12, 0.76)),
    cwIndicatorMat
  );
  cwBar.position.y = 0.3;
  counterweightGroup.add(cwBar);

  // Sliding Trolley along +Z
  const trolleyGroup = new THREE.Group();
  trolleyGroup.position.set(0, 0.04, 4.4);
  jibGroup.add(trolleyGroup);

  const trolleyCar = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.46, 0.2, 0.48)),
    mats.accent
  );
  trolleyGroup.add(trolleyCar);

  // Extendable Cable (unit height 1, scaled along Y)
  const cableMesh = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1, 8)),
    cableMat
  );
  trolleyGroup.add(cableMesh);

  // Hook & Electromagnetic Grabber
  const hookGroup = new THREE.Group();
  trolleyGroup.add(hookGroup);

  const pulley = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.22)),
    mats.secondary
  );
  hookGroup.add(pulley);

  const magnetRing = new THREE.Mesh(
    disposal.trackGeo(new THREE.TorusGeometry(0.22, 0.055, 8, 20)),
    magnetMat
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = -0.18;
  hookGroup.add(magnetRing);

  // Ground drop-target ring beneath hook (world space child of scene, updated every frame)
  const groundMarker = new THREE.Mesh(
    disposal.trackGeo(new THREE.RingGeometry(0.42, 0.58, 28)),
    disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  groundMarker.rotation.x = -Math.PI / 2;
  groundMarker.position.y = 0.045;

  tagHitTarget(root, { kind: 'vehicle', vehicleId: 'crane' });

  return {
    root,
    jibGroup,
    counterweightGroup,
    cwIndicatorMat,
    trolleyGroup,
    cableMesh,
    hookGroup,
    magnetMat,
    groundMarker,
    activeRing,
  };
}

function createProjectLandmarkRig(
  projectId: ConstructionProjectId,
  disposal: DisposalRegistry
): ProjectLandmarkRig {
  const mkMat = (color: number, emissive = 0x000000, emissiveIntensity = 0, roughness = 0.4) =>
    disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity,
        roughness,
      })
    );

  const pieces: Record<BuildingPieceKind, THREE.Group> = {
    foundation: new THREE.Group(),
    walls: new THREE.Group(),
    roof: new THREE.Group(),
    topper: new THREE.Group(),
  };
  const animatedParts: ProjectLandmarkRig['animatedParts'] = {};

  if (projectId === 'playground') {
    // 1. Foundation: colorful safety rubber mat
    const base = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.75, 1.85, 0.24, 24)),
      mkMat(0x6ee7b7)
    );
    base.position.y = 0.12;
    base.receiveShadow = true;
    base.castShadow = true;
    const innerMat = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.25, 1.25, 0.26, 24)),
      mkMat(0x7dd3fc)
    );
    innerMat.position.y = 0.13;
    pieces.foundation.add(base, innerMat);

    // 2. Walls: twin play tower + yellow curved toy slide + grounded swing frame
    const towerMat = mkMat(0xf472b6);
    const tower = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.95, 1.14, 0.95)),
      towerMat
    );
    tower.position.set(-0.25, 0.57, 0);
    tower.castShadow = true;

    const door = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.38, 0.55, 0.08)),
      mkMat(0xfef08a)
    );
    door.position.set(-0.25, 0.28, 0.48);

    const slide = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.42, 0.12, 1.15)),
      mkMat(0xfacc15)
    );
    slide.position.set(0.55, 0.42, 0.25);
    slide.rotation.z = -0.58;
    slide.castShadow = true;

    const frameLegGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.12, 8));
    const frameMat = mkMat(0xf97316);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(frameLegGeo, frameMat);
      leg.position.set(0.62 + side * 0.34, 0.56, -0.55);
      leg.rotation.z = side * 0.16;
      leg.castShadow = true;
      pieces.walls.add(leg);
    }
    const frameBar = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 8)),
      frameMat
    );
    frameBar.rotation.z = Math.PI / 2;
    frameBar.position.set(0.62, 1.08, -0.55);

    const swingGroup = new THREE.Group();
    swingGroup.position.set(0.62, 1.06, -0.55);
    const ropeMat = mkMat(0xfef3c7);
    const seat = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.36, 0.06, 0.22)),
      mkMat(0x38bdf8)
    );
    seat.position.y = -0.62;
    for (const sx of [-0.15, 0.15]) {
      const rope = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 6)),
        ropeMat
      );
      rope.position.set(sx, -0.31, 0);
      swingGroup.add(rope);
    }
    swingGroup.add(seat);
    animatedParts.swingSeat = swingGroup;

    pieces.walls.add(tower, door, slide, frameBar, swingGroup);

    // 3. Roof: festive striped circus canopy
    const canopy = new THREE.Mesh(
      disposal.trackGeo(new THREE.ConeGeometry(0.84, 0.72, 8)),
      mkMat(0xfb7185)
    );
    canopy.position.set(-0.25, 0.36, 0);
    canopy.castShadow = true;

    const rim = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 8)),
      mkMat(0xfacc15)
    );
    rim.position.set(-0.25, 0.05, 0);

    pieces.roof.add(canopy, rim);

    // 4. Topper: Spinning Mini Ferris Wheel!
    const stand = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.08, 0.18, 0.7, 8)),
      mkMat(0x38bdf8)
    );
    stand.position.set(-0.25, 0.35, 0);

    const ferrisWheel = new THREE.Group();
    ferrisWheel.position.set(-0.25, 0.72, 0);
    const wheelRim = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.54, 0.045, 8, 24)),
      mkMat(0xfbbf24, 0xf59e0b, 0.25)
    );
    ferrisWheel.add(wheelRim);

    const spokeGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.06, 6));
    const gondolaGeo = disposal.trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
    const gColors = [0xff6b8b, 0x38bdf8, 0x34d399, 0xfacc15, 0xa855f7, 0xf97316];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      if (i < 3) {
        const spoke = new THREE.Mesh(spokeGeo, mkMat(0xfef08a));
        spoke.rotation.z = ang;
        ferrisWheel.add(spoke);
      }
      const pod = new THREE.Mesh(gondolaGeo, mkMat(gColors[i], gColors[i], 0.18));
      pod.position.set(Math.cos(ang) * 0.54, Math.sin(ang) * 0.54, 0);
      ferrisWheel.add(pod);
    }
    animatedParts.ferrisWheel = ferrisWheel;
    pieces.topper.add(stand, ferrisWheel);
  } else if (projectId === 'science-tower') {
    // 1. Foundation: Hexagonal Science Plaza
    const hexBase = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.65, 1.82, 0.16, 6)),
      mkMat(0xe0e7ff)
    );
    hexBase.position.y = 0.08;
    hexBase.castShadow = true;
    hexBase.receiveShadow = true;
    const step = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 0.1, 6)),
      mkMat(0x818cf8)
    );
    step.position.y = 0.19;
    pieces.foundation.add(hexBase, step);

    // 2. Walls: Cylindrical Observatory Tower with glowing portholes
    const tower = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.68, 0.78, 1.14, 20)),
      mkMat(0xf8fafc)
    );
    tower.position.y = 0.57;
    tower.castShadow = true;
    const trimBand = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.74, 0.74, 0.16, 20)),
      mkMat(0x6366f1)
    );
    trimBand.position.y = 0.96;
    const windowMat = mkMat(0x38bdf8, 0x7dd3fc, 0.55);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const win = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
        windowMat
      );
      win.position.set(Math.sin(ang) * 0.68, 0.6, Math.cos(ang) * 0.68);
      pieces.walls.add(win);
    }
    pieces.walls.add(tower, trimBand);

    // 3. Roof: Rotating Silver-Blue Observatory Dome + Telescope!
    const domeGroup = new THREE.Group();
    const dome = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.SphereGeometry(0.72, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)
      ),
      mkMat(0x93c5fd, 0x3b82f6, 0.15, 0.25)
    );
    dome.castShadow = true;
    const scope = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.75, 14)),
      mkMat(0x1e293b)
    );
    scope.rotation.x = Math.PI * 0.3;
    scope.position.set(0, 0.42, 0.46);
    const lens = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 14)),
      mkMat(0x67e8f9, 0x22d3ee, 0.75)
    );
    lens.rotation.x = Math.PI * 0.3;
    lens.position.set(0, 0.58, 0.72);

    domeGroup.add(dome, scope, lens);
    animatedParts.observatoryDome = domeGroup;
    pieces.roof.add(domeGroup);

    // 4. Topper: Glowing Star Spire & Orbiting Atom Rings
    const spire = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.68, 10)),
      mkMat(0xfbbf24)
    );
    spire.position.y = 0.34;
    const star = new THREE.Mesh(
      disposal.trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
      mkMat(0xfde047, 0xf59e0b, 0.7)
    );
    star.position.y = 0.76;

    const ringGeo = disposal.trackGeo(new THREE.TorusGeometry(0.36, 0.025, 8, 24));
    const atomRingA = new THREE.Mesh(ringGeo, mkMat(0x38bdf8, 0x38bdf8, 0.45));
    atomRingA.position.y = 0.76;
    atomRingA.rotation.x = 0.85;
    const atomRingB = new THREE.Mesh(ringGeo, mkMat(0xc084fc, 0xa855f7, 0.45));
    atomRingB.position.y = 0.76;
    atomRingB.rotation.y = 1.1;
    atomRingB.rotation.x = -0.85;

    animatedParts.atomRingA = atomRingA;
    animatedParts.atomRingB = atomRingB;
    pieces.topper.add(spire, star, atomRingA, atomRingB);
  } else {
    // 'windmill-park'
    // 1. Foundation: Lush eco-park lawn & stone path
    const lawn = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.72, 1.86, 0.24, 24)),
      mkMat(0x86efac)
    );
    lawn.position.y = 0.12;
    lawn.receiveShadow = true;
    const stone = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.54, 0.26, 1.35)),
      mkMat(0xe2e8f0)
    );
    stone.position.set(0, 0.13, 0.55);
    pieces.foundation.add(lawn, stone);

    // 2. Walls: Cozy Windmill Cottage + Blooming Toy Trees
    const millBody = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.54, 0.76, 1.14, 16)),
      mkMat(0xfffbeb)
    );
    millBody.position.y = 0.57;
    millBody.castShadow = true;
    const door = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.32, 0.5, 0.1)),
      mkMat(0xb45309)
    );
    door.position.set(0, 0.26, 0.71);

    const trunkMat = mkMat(0x92400e);
    const leafMat = mkMat(0x22c55e);
    for (const tx of [-1.05, 1.05]) {
      const trunk = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 8)),
        trunkMat
      );
      trunk.position.set(tx, 0.21, 0.28);
      const canopy = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.3, 12, 10)),
        leafMat
      );
      canopy.position.set(tx, 0.56, 0.28);
      canopy.castShadow = true;
      pieces.walls.add(trunk, canopy);
    }
    pieces.walls.add(millBody, door);

    // 3. Roof: Terracotta cone cap
    const cap = new THREE.Mesh(
      disposal.trackGeo(new THREE.ConeGeometry(0.68, 0.62, 16)),
      mkMat(0xf97316)
    );
    cap.position.y = 0.31;
    cap.castShadow = true;
    pieces.roof.add(cap);

    // 4. Topper: Sleek Windmill Nacelle Mast + 3-Blade White & Sky-Blue Rotor
    const mastNeck = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.66, 12)),
      mkMat(0xf8fafc)
    );
    mastNeck.position.set(0, 0.33, 0);

    const hub = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.16, 12, 10)),
      mkMat(0x0ea5e9)
    );
    hub.position.set(0, 0.66, 0.18);

    const windmillBlades = new THREE.Group();
    windmillBlades.position.set(0, 0.66, 0.26);
    const bladeGeo = disposal.trackGeo(new THREE.BoxGeometry(0.16, 0.58, 0.045));
    const bladeMat = mkMat(0xffffff);
    const tipMat = mkMat(0x38bdf8);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.y = 0.32;
      blade.castShadow = true;
      const tip = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.055)),
        tipMat
      );
      tip.position.y = 0.56;
      arm.add(blade, tip);
      windmillBlades.add(arm);
    }
    animatedParts.windmillBlades = windmillBlades;
    pieces.topper.add(mastNeck, hub, windmillBlades);
  }

  for (const kind of BUILDING_PIECE_ORDER) {
    tagHitTarget(pieces[kind], { kind: 'pickup-piece', pieceId: kind });
  }

  return { pieces, animatedParts };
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
  let paintMats: VehiclePaintMaterials | null = null;

  let excavatorVis: ExcavatorVisual | null = null;
  let bulldozerVis: BulldozerVisual | null = null;
  let craneVis: TowerCraneVisual | null = null;

  let bumpyPadGroup: THREE.Group | null = null;
  let padLevelRingMat: THREE.MeshBasicMaterial | null = null;
  let dumpArrowMesh: THREE.Mesh | null = null;
  let unsafeBlockMeshes: THREE.Mesh[] = [];
  let debrisMeshes: THREE.Group[] = [];
  let lightCrateMesh: THREE.Group | null = null;
  let heavyBeamMesh: THREE.Group | null = null;

  let foundationTestGroup: THREE.Group | null = null;
  let foundationBlockMesh: THREE.Mesh | null = null;
  let foundationBubbleMat: THREE.MeshStandardMaterial | null = null;
  let foundationHaloMat: THREE.MeshBasicMaterial | null = null;

  let landmarks: Partial<Record<ConstructionProjectId, ProjectLandmarkRig>> = {};
  let cloudMeshes: THREE.Group[] = [];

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
    if (!paintMats || paintId === lastPaintId) return;
    lastPaintId = paintId;
    const pal = getVehiclePaintPalette(paintId);
    paintMats.primary.color.setHex(pal.primary);
    paintMats.secondary.color.setHex(pal.secondary);
    paintMats.accent.color.setHex(pal.accent);
    paintMats.trim.color.setHex(pal.trim);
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

  function buildEnvironment(scene: THREE.Scene): void {
    scene.background = disposal.trackTex(
      createSkyDomeTexture('#52B6FF', '#A7E3FF', '#FFF3D6')
    );
    scene.fog = new THREE.Fog('#BDE6FF', 24, 48);

    createStandardStudioLights(scene, disposal, 'sunny');

    const stripeTex = createHazardStripeTexture(disposal);
    const padCheckerTex = disposal.trackTex(createCheckerPadTexture('#FBBF24', '#334155', 8));

    // Meadow Grass Base
    const grass = new THREE.Mesh(
      disposal.trackGeo(new THREE.CircleGeometry(24, 48)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x7ed957, roughness: 0.85 }))
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.04;
    grass.receiveShadow = true;
    scene.add(grass);

    // Rolling Toy Perimeter Hills
    const hillMatA = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x65c466, roughness: 0.82 })
    );
    const hillMatB = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8ce99a, roughness: 0.82 })
    );
    const hills: Array<[number, number, number, number]> = [
      [-10.5, -8.2, 4.4, 1.8],
      [-3.5, -10.4, 5.2, 2.2],
      [4.5, -10.0, 4.8, 2.0],
      [11.2, -7.2, 4.2, 1.9],
      [-11.8, 2.5, 3.6, 1.3],
      [11.5, 3.0, 3.8, 1.4],
    ];
    hills.forEach(([hx, hz, r, h], idx) => {
      const hill = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(r, 18, 12)),
        idx % 2 === 0 ? hillMatA : hillMatB
      );
      hill.scale.set(1.2, h / r, 1);
      hill.position.set(hx, -0.35, hz);
      scene.add(hill);
    });

    // Stylised Toy Trees
    const trunkMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    const leafMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
    );
    for (const [tx, tz] of [
      [-8.2, -5.8],
      [-6.8, -6.9],
      [7.8, -5.5],
      [8.6, 2.2],
      [-8.2, 2.8],
    ]) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 8)),
        trunkMat
      );
      trunk.position.y = 0.45;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(
        disposal.trackGeo(new THREE.SphereGeometry(0.68, 14, 12)),
        leafMat
      );
      crown.position.y = 1.2;
      crown.castShadow = true;
      tree.add(trunk, crown);
      scene.add(tree);
    }

    // Fluffy Sky Clouds
    const cloudMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
    );
    const cloudPuffGeo = disposal.trackGeo(new THREE.SphereGeometry(0.65, 12, 10));
    cloudMeshes = [];
    for (const [cx, cy, cz] of [
      [-7.5, 8.2, -12],
      [1.2, 9.0, -13.5],
      [8.4, 8.0, -11.5],
    ]) {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      for (const [ox, oy, sc] of [
        [-0.65, -0.08, 0.8],
        [0, 0.14, 1.15],
        [0.68, -0.06, 0.85],
      ]) {
        const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
        puff.position.set(ox, oy, 0);
        puff.scale.setScalar(sc);
        cg.add(puff);
      }
      scene.add(cg);
      cloudMeshes.push(cg);
    }

    // Sandy Construction Yard Apron
    const apron = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(13.2, 0.08, 9.8)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.9 }))
    );
    apron.position.set(0, -0.02, 0.1);
    apron.receiveShadow = true;
    scene.add(apron);

    // Site Office Cabin at (-4.8, -3.5)
    const office = new THREE.Group();
    office.position.set(-4.8, 0, -3.5);
    const officeWall = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.75, 1.2, 1.25)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }))
    );
    officeWall.position.y = 0.6;
    officeWall.castShadow = true;
    const officeRoof = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.95, 0.18, 1.42)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }))
    );
    officeRoof.position.y = 1.28;
    officeRoof.castShadow = true;
    const officeWin = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.75, 0.44, 0.08)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
      )
    );
    officeWin.position.set(0.15, 0.72, 0.64);
    office.add(officeWall, officeRoof, officeWin);
    scene.add(office);

    // Safety Cones around Yard Corners
    for (const [cx, cz] of [
      [-5.9, 3.9],
      [5.9, 3.9],
      [5.9, -3.8],
      [-5.9, -2.4],
      [-2.5, 4.1],
      [2.6, 4.1],
    ]) {
      const cone = buildSafetyCone(disposal, stripeTex);
      cone.position.set(cx, 0, cz);
      scene.add(cone);
    }

    // Main Build Pad at (0, 0)
    const padSlab = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(SITE_LAYOUT.buildPad.radius, SITE_LAYOUT.buildPad.radius + 0.12, 0.12, 28)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 }))
    );
    padSlab.position.set(SITE_LAYOUT.buildPad.x, 0.02, SITE_LAYOUT.buildPad.z);
    padSlab.receiveShadow = true;
    scene.add(padSlab);

    const padCollar = new THREE.Mesh(
      disposal.trackGeo(new THREE.RingGeometry(SITE_LAYOUT.buildPad.radius - 0.14, SITE_LAYOUT.buildPad.radius + 0.06, 32)),
      disposal.trackMat(new THREE.MeshBasicMaterial({ map: padCheckerTex, side: THREE.DoubleSide }))
    );
    padCollar.rotation.x = -Math.PI / 2;
    padCollar.position.set(SITE_LAYOUT.buildPad.x, 0.09, SITE_LAYOUT.buildPad.z);
    scene.add(padCollar);

    padLevelRingMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    const padLevelRing = new THREE.Mesh(
      disposal.trackGeo(new THREE.RingGeometry(SITE_LAYOUT.buildPad.radius + 0.08, SITE_LAYOUT.buildPad.radius + 0.25, 32)),
      padLevelRingMat
    );
    padLevelRing.rotation.x = -Math.PI / 2;
    padLevelRing.position.set(SITE_LAYOUT.buildPad.x, 0.095, SITE_LAYOUT.buildPad.z);
    scene.add(padLevelRing);

    tagHitTarget(padSlab, { kind: 'build-pad' });

    // Bumpy rocky overlay over Build Pad (shrinks down cleanly as padSmoothProgress -> 1)
    bumpyPadGroup = new THREE.Group();
    bumpyPadGroup.position.set(SITE_LAYOUT.buildPad.x, 0.08, SITE_LAYOUT.buildPad.z);
    const bumpMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.92 })
    );
    const bumpGeo = disposal.trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const dist = i === 0 ? 0 : 0.9 + (i % 3) * 0.42;
      const bump = new THREE.Mesh(bumpGeo, bumpMat);
      bump.scale.set(1.25, 0.42, 1.15);
      bump.position.set(Math.cos(ang) * dist, 0.03, Math.sin(ang) * dist);
      bump.rotation.y = ang;
      bumpyPadGroup.add(bump);
    }
    tagHitTarget(bumpyPadGroup, { kind: 'build-pad' });
    scene.add(bumpyPadGroup);

    // Rocky Comparison Patch for post-leveling Foundation Test
    const patchGroup = new THREE.Group();
    patchGroup.position.set(SITE_LAYOUT.foundationTestPatch.x, 0.02, SITE_LAYOUT.foundationTestPatch.z);
    const patchDisc = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.95, 1.02, 0.08, 16)),
      bumpMat
    );
    patchGroup.add(patchDisc);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const pebble = new THREE.Mesh(bumpGeo, bumpMat);
      pebble.scale.set(0.7, 0.45, 0.7);
      pebble.position.set(Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45);
      patchGroup.add(pebble);
    }
    scene.add(patchGroup);

    // Dump Chute Pit at (-4.8, -0.4)
    const dumpGroup = new THREE.Group();
    dumpGroup.position.set(SITE_LAYOUT.dumpChute.x, 0, SITE_LAYOUT.dumpChute.z);
    const pitMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 })
    );
    const pitFloor = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(1.25, 1.1, 0.14, 24)),
      pitMat
    );
    pitFloor.position.y = 0.01;
    const pitCollar = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(1.32, 0.12, 10, 28)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.45 }))
    );
    pitCollar.rotation.x = Math.PI / 2;
    pitCollar.position.y = 0.09;

    dumpArrowMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.ConeGeometry(0.28, 0.5, 4)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.65,
        })
      )
    );
    dumpArrowMesh.rotation.x = Math.PI;
    dumpArrowMesh.position.y = 1.25;

    dumpGroup.add(pitFloor, pitCollar, dumpArrowMesh);
    tagHitTarget(dumpGroup, { kind: 'dump-chute' });
    scene.add(dumpGroup);

    // Material Pickup Pad at (4.6, 0.0)
    const pickupMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.65 })
    );
    const pickupSlab = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(2.1, 0.1, 2.0)),
      pickupMat
    );
    pickupSlab.position.set(SITE_LAYOUT.pickupPad.x, 0.03, SITE_LAYOUT.pickupPad.z);
    pickupSlab.receiveShadow = true;
    scene.add(pickupSlab);

    // Crane Load Balance Test Bay at (4.9, -1.6)
    const baySlab = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(2.0, 0.12, 1.3)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 }))
    );
    baySlab.position.set(SITE_LAYOUT.loadTestBay.x, 0.04, SITE_LAYOUT.loadTestBay.z);
    baySlab.receiveShadow = true;
    scene.add(baySlab);

    // Light Wood/Foam Crate
    lightCrateMesh = new THREE.Group();
    const crateBox = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.54, 0.44, 0.54)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 }))
    );
    crateBox.position.y = 0.22;
    crateBox.castShadow = true;
    const crateBand = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.57, 0.1, 0.57)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }))
    );
    crateBand.position.y = 0.22;
    lightCrateMesh.add(crateBox, crateBand);
    lightCrateMesh.position.set(SITE_LAYOUT.loadTestBay.x - 0.45, 0.1, SITE_LAYOUT.loadTestBay.z);
    tagHitTarget(lightCrateMesh, { kind: 'load-test', loadKind: 'light' });
    scene.add(lightCrateMesh);

    // Heavy Steel I-Beam
    heavyBeamMesh = new THREE.Group();
    const steelMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.65 })
    );
    const beamTop = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.76, 0.1, 0.44)),
      steelMat
    );
    beamTop.position.y = 0.4;
    const beamWeb = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.68, 0.28, 0.16)),
      steelMat
    );
    beamWeb.position.y = 0.22;
    const beamBot = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.76, 0.1, 0.44)),
      steelMat
    );
    beamBot.position.y = 0.05;
    const beamHazard = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.78, 0.07, 0.46)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.4 }))
    );
    beamHazard.position.y = 0.42;
    heavyBeamMesh.add(beamBot, beamWeb, beamTop, beamHazard);
    heavyBeamMesh.position.set(SITE_LAYOUT.loadTestBay.x + 0.45, 0.1, SITE_LAYOUT.loadTestBay.z);
    tagHitTarget(heavyBeamMesh, { kind: 'load-test', loadKind: 'heavy' });
    scene.add(heavyBeamMesh);

    // Foundation Test Block + Bubble-Level Indicator
    foundationTestGroup = new THREE.Group();
    foundationTestGroup.visible = false;
    foundationBlockMesh = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(1.15, 0.45, 1.15)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }))
    );
    foundationBlockMesh.position.y = 0.24;
    foundationBlockMesh.castShadow = true;

    foundationBubbleMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    const levelBar = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.85, 12)),
      disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }))
    );
    levelBar.rotation.z = Math.PI / 2;
    levelBar.position.y = 0.72;
    const levelBubble = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
      foundationBubbleMat
    );
    levelBubble.position.y = 0.72;

    foundationHaloMat = disposal.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    const halo = new THREE.Mesh(
      disposal.trackGeo(new THREE.RingGeometry(0.75, 0.94, 24)),
      foundationHaloMat
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;

    foundationTestGroup.add(foundationBlockMesh, levelBar, levelBubble, halo);
    scene.add(foundationTestGroup);
  }

  function buildDynamicActors(scene: THREE.Scene): void {
    const stripeTex = createHazardStripeTexture(disposal);
    const crackTex = createCrackDecalTexture(disposal);

    paintMats = {
      primary: disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.35 })),
      secondary: disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })),
      accent: disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.38 })),
      trim: disposal.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })),
    };

    excavatorVis = buildExcavatorVisual(disposal, paintMats);
    bulldozerVis = buildBulldozerVisual(disposal, paintMats, stripeTex);
    craneVis = buildTowerCraneVisual(disposal, paintMats, stripeTex);
    scene.add(
      excavatorVis.root,
      bulldozerVis.root,
      craneVis.root,
      craneVis.groundMarker
    );

    // 6 Destructible Unsafe Blocks
    const blockMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ map: crackTex, roughness: 0.72 })
    );
    const roofBlockMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 })
    );
    unsafeBlockMeshes = state.unsafeBlocks.map((b, idx) => {
      const mesh = new THREE.Mesh(
        disposal.trackGeo(new THREE.BoxGeometry(b.width, b.height, b.depth)),
        idx === state.unsafeBlocks.length - 1 ? roofBlockMat : blockMat
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tagHitTarget(mesh, { kind: 'unsafe-building' });
      scene.add(mesh);
      return mesh;
    });

    // 6 Scattered Debris (Rocks & Dirt Mounds)
    const rockMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    const dirtMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.92 })
    );
    const rockGeo = disposal.trackGeo(new THREE.DodecahedronGeometry(0.38, 0));
    const dirtGeo = disposal.trackGeo(new THREE.SphereGeometry(0.36, 10, 8));

    debrisMeshes = state.debris.map((d) => {
      const g = new THREE.Group();
      if (d.kind === 'rock') {
        const main = new THREE.Mesh(rockGeo, rockMat);
        main.scale.set(1.1, 0.78, 0.95);
        main.position.y = 0.22;
        main.castShadow = true;
        g.add(main);
      } else {
        const moundA = new THREE.Mesh(dirtGeo, dirtMat);
        moundA.scale.set(1.2, 0.62, 1.15);
        moundA.position.y = 0.16;
        moundA.castShadow = true;
        const moundB = new THREE.Mesh(dirtGeo, dirtMat);
        moundB.scale.set(0.75, 0.55, 0.75);
        moundB.position.set(0.14, 0.26, -0.06);
        g.add(moundA, moundB);
      }
      tagHitTarget(g, { kind: 'debris', debrisId: d.id });
      scene.add(g);
      return g;
    });

    // 3 City Landmark Rigs (4 pieces each)
    landmarks = {
      playground: createProjectLandmarkRig('playground', disposal),
      'science-tower': createProjectLandmarkRig('science-tower', disposal),
      'windmill-park': createProjectLandmarkRig('windmill-park', disposal),
    };
    for (const projId of Object.keys(landmarks) as ConstructionProjectId[]) {
      const rig = landmarks[projId]!;
      for (const kind of BUILDING_PIECE_ORDER) {
        scene.add(rig.pieces[kind]);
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
      ctxRef.showCallout('✨', 'Lahan Rata!', 'Pad Smooth!', '#10B981');
      if (particles) {
        particles.spawnBurst(new THREE.Vector3(0, 0.4, 0), 16, [0x22c55e, 0xfacc15, 0x38bdf8], 'sparkle');
      }
    }

    if (events.cranePickedPiece) {
      ctxRef.audio.playCraneLift();
      if (particles && craneVis) {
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
      ctxRef.showCallout('⚠️', 'Miring! Tanah berbatu!', 'Wobbly! Bumpy ground!', '#EF4444');
    } else if (events.foundationTestResult === 'flat') {
      ctxRef.audio.playExperimentDiscover();
      avatarMoodTimer = 1.6;
      avatarRig?.setMood('excited');
      ctxRef.showCallout('✅', 'Rata & Kokoh!', 'Level & Solid!', '#10B981');
    }

    if (events.craneLoadResult === 'light') {
      ctxRef.audio.playCraneLift();
      ctxRef.showCallout('📦', 'Ringan: Naik Cepat!', 'Light: Fast Lift!', '#0EA5E9');
    } else if (events.craneLoadResult === 'heavy') {
      ctxRef.audio.playExperimentDiscover();
      ctxRef.showCallout('⚖️', 'Berat: Pemberat Geser!', 'Heavy: Counterweight!', '#8B5CF6');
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
        icon: '🚜',
        labelId: 'Ekskavator',
        labelEn: 'Excavator',
        active: state.activeVehicle === 'excavator',
        accent: '#F59E0B',
        pulse: state.stage === 'demolition' && state.activeVehicle !== 'excavator',
      },
      {
        id: 'veh-bulldozer',
        icon: '🚧',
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
        icon: '🏗️',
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
        icon: '🚜',
        labelId: 'Keruk!',
        labelEn: 'Dig!',
        accent: '#F59E0B',
        pulse: blocksLeft > 0,
      };
    } else if (state.activeVehicle === 'bulldozer') {
      primaryAction = {
        id: 'action-primary',
        icon: '🚧',
        labelId: 'Dorong!',
        labelEn: 'Push!',
        accent: '#EA580C',
        pulse: debrisLeft > 0,
      };
    } else if (state.crane.carryingPieceId !== null) {
      primaryAction = {
        id: 'action-primary',
        icon: '⬇️',
        labelId: 'Pasang!',
        labelEn: 'Drop!',
        accent: '#0284C7',
        pulse: true,
      };
    } else {
      primaryAction = {
        id: 'action-primary',
        icon: '🏗️',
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
        icon: '🧱',
        labelId: 'Uji Fondasi',
        labelEn: 'Pad Test',
        active: state.foundationTestTimer > 0,
        badge: expFoundationDone ? '✓' : undefined,
      },
      {
        id: 'exp-load-light',
        icon: '📦',
        labelId: 'Ringan',
        labelEn: 'Light',
        active: state.crane.loadTestActive === 'light',
        badge: state.testedLightLoad ? '✓' : undefined,
      },
      {
        id: 'exp-load-heavy',
        icon: '⚖️',
        labelId: 'Berat',
        labelEn: 'Heavy',
        active: state.crane.loadTestActive === 'heavy',
        badge: state.testedHeavyLoad ? '✓' : undefined,
      },
    ];

    const trayItems: DiscoveryHudButton[] = [
      {
        id: 'proj-playground',
        icon: '🎠',
        labelId: 'Taman',
        labelEn: 'Park',
        active: state.activeProjectId === 'playground',
        badge: state.completedProjects.includes('playground') ? '★' : undefined,
      },
      {
        id: 'proj-science-tower',
        icon: '🔭',
        labelId: 'Menara',
        labelEn: 'Tower',
        active: state.activeProjectId === 'science-tower',
        badge: state.completedProjects.includes('science-tower') ? '★' : undefined,
      },
      {
        id: 'proj-windmill-park',
        icon: '🌬️',
        labelId: 'Kincir',
        labelEn: 'Windmill',
        active: state.activeProjectId === 'windmill-park',
        badge: state.completedProjects.includes('windmill-park') ? '★' : undefined,
      },
      state.stage === 'complete'
        ? {
            id: 'next-project',
            icon: '➡️',
            labelId: 'Proyek Baru',
            labelEn: 'Next Build',
            accent: '#10B981',
            pulse: true,
          }
        : {
            id: 'reset-site',
            icon: '🔄',
            labelId: 'Ulang',
            labelEn: 'Reset',
          },
    ];

    let statusPill: DiscoveryHudState['statusPill'];
    let hintText: DiscoveryHudState['hintText'];
    if (state.stage === 'demolition') {
      statusPill = {
        icon: '🚜',
        labelId: 'Runtuhkan',
        labelEn: 'Demolish',
        progress: 6 - blocksLeft,
        max: 6,
        accent: '#F59E0B',
      };
      hintText = {
        id: 'Dekati gedung miring & tekan Keruk!',
        en: 'Drive near the crooked wall & tap Dig!',
      };
    } else if (state.stage === 'clearing') {
      statusPill = {
        icon: '🚧',
        labelId: 'Ratakan',
        labelEn: 'Clear Pad',
        progress: 6 - debrisLeft,
        max: 6,
        accent: '#EA580C',
      };
      hintText = {
        id: 'Dorong batu & tanah ke lubang buang!',
        en: 'Push rocks & dirt mounds into the dump pit!',
      };
    } else if (state.stage === 'building') {
      statusPill = {
        icon: '🏗️',
        labelId: 'Bangun',
        labelEn: 'Build',
        progress: placed,
        max: 4,
        accent: '#0284C7',
      };
      hintText = needFlattenHint
        ? {
            id: 'Lahan masih berbatu — ratakan dulu dengan Buldoser!',
            en: 'Pad is bumpy — level it with the Bulldozer first!',
          }
        : {
            id: 'Angkat balok & susun di lahan rata!',
            en: 'Lift pieces with Crane & stack on the pad!',
          };
    } else {
      statusPill = {
        icon: '🎉',
        labelId: 'Selesai!',
        labelEn: 'Built!',
        progress: state.completedProjects.length,
        max: 3,
        accent: '#10B981',
      };
      hintText = {
        id: 'Hebat! Coba bangun proyek kota berikutnya!',
        en: 'Awesome! Build the next city landmark!',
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
      hintText,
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
    // Clouds drift lazily
    cloudMeshes.forEach((cg, idx) => {
      cg.position.x += dt * (0.14 + idx * 0.04);
      if (cg.position.x > 13) cg.position.x = -13;
    });

    // Pad roughness & green level glow
    if (bumpyPadGroup) {
      const bumpScale = Math.max(0.001, 1 - state.padSmoothProgress);
      bumpyPadGroup.visible = state.padSmoothProgress < 0.96;
      bumpyPadGroup.scale.set(1, bumpScale, 1);
    }
    if (padLevelRingMat) {
      padLevelRingMat.opacity = state.padSmoothProgress * (0.55 + Math.sin(elapsed * 3) * 0.15);
    }
    if (dumpArrowMesh) {
      dumpArrowMesh.position.y = 1.2 + Math.sin(elapsed * 3.6) * 0.15;
      dumpArrowMesh.visible = getRemainingDebris(state) > 0;
    }

    // Excavator visual sync
    if (excavatorVis) {
      const ex = state.excavator;
      excavatorVis.root.position.set(ex.x, 0, ex.z);
      excavatorVis.root.rotation.y = ex.heading;
      excavatorVis.cabGroup.rotation.y = ex.cabYaw;
      const isExActive = state.activeVehicle === 'excavator';
      excavatorVis.activeRing.visible = isExActive;
      excavatorVis.beaconMat.emissiveIntensity = isExActive ? 0.9 + Math.sin(elapsed * 6) * 0.3 : 0.2;

      const digP = ex.digTimer > 0 ? 1 - ex.digTimer / 0.68 : 0;
      const swing = Math.sin(digP * Math.PI);
      excavatorVis.boomPivot.rotation.x = -0.1 + swing * 0.55;
      excavatorVis.stickPivot.rotation.x = 0.2 - swing * 0.8;
      excavatorVis.bucketPivot.rotation.x = 0.2 + swing * 0.95;
    }

    // Bulldozer visual sync
    if (bulldozerVis) {
      const dzr = state.bulldozer;
      bulldozerVis.root.position.set(dzr.x, 0, dzr.z);
      bulldozerVis.root.rotation.y = dzr.heading;
      bulldozerVis.bladeGroup.position.y = 0.26 - dzr.bladeTilt * 0.1;
      bulldozerVis.bladeGroup.rotation.x = dzr.bladeTilt * 0.14;
      const isDzActive = state.activeVehicle === 'bulldozer';
      bulldozerVis.activeRing.visible = isDzActive;
      bulldozerVis.beaconMat.emissiveIntensity = isDzActive ? 0.9 + Math.sin(elapsed * 6) * 0.3 : 0.2;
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

    if (craneVis) {
      const c = state.crane;
      const isCraneActive = state.activeVehicle === 'crane';
      craneVis.activeRing.visible = isCraneActive;
      craneVis.jibGroup.rotation.y = c.boomAngle;
      craneVis.jibGroup.rotation.x = THREE.MathUtils.degToRad(c.boomFlexDeg);
      craneVis.counterweightGroup.position.z = -1.2 - c.counterweightOffset * 1.1;
      craneVis.cwIndicatorMat.emissive.setHex(
        c.counterweightOffset > 0.5 ? 0x8b5cf6 : 0x38bdf8
      );
      craneVis.trolleyGroup.position.z = c.trolleyRadius;

      craneVis.cableMesh.scale.y = cableLength;
      craneVis.cableMesh.position.y = -cableLength / 2;
      craneVis.hookGroup.position.y = -cableLength;

      craneVis.magnetMat.emissiveIntensity =
        c.carryingPieceId || c.loadTestActive ? 1.15 : 0.45 + Math.sin(elapsed * 4) * 0.15;

      craneVis.groundMarker.position.set(hookWorld.x, 0.045, hookWorld.z);
      craneVis.groundMarker.visible = isCraneActive;
      craneVis.groundMarker.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.08);
    }

    // Load Test Bay Objects (either resting on bay or lifted by crane hook!)
    if (lightCrateMesh) {
      if (state.crane.loadTestActive === 'light' && state.crane.loadTestProgress > 0.25 && state.crane.loadTestProgress < 0.85) {
        lightCrateMesh.position.set(hookWorld.x, Math.max(0.1, hookWorldY), hookWorld.z);
      } else {
        lightCrateMesh.position.set(
          SITE_LAYOUT.loadTestBay.x - 0.45,
          0.1,
          SITE_LAYOUT.loadTestBay.z
        );
      }
    }
    if (heavyBeamMesh) {
      if (state.crane.loadTestActive === 'heavy' && state.crane.loadTestProgress > 0.25 && state.crane.loadTestProgress < 0.85) {
        heavyBeamMesh.position.set(hookWorld.x, Math.max(0.1, hookWorldY), hookWorld.z);
      } else {
        heavyBeamMesh.position.set(
          SITE_LAYOUT.loadTestBay.x + 0.45,
          0.1,
          SITE_LAYOUT.loadTestBay.z
        );
      }
    }

    // Unsafe Building Blocks
    state.unsafeBlocks.forEach((b, idx) => {
      const mesh = unsafeBlockMeshes[idx];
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
      const g = debrisMeshes[idx];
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
          pieceGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.08;
        } else {
          const isNext = nextUnplaced?.id === piece.id;
          const bob = isNext ? Math.sin(elapsed * 3.5) * 0.06 : 0;
          pieceGroup.position.set(piece.pickupX, 0.1 + bob, piece.pickupZ);
          pieceGroup.scale.setScalar(isNext ? 0.44 + Math.sin(elapsed * 4) * 0.02 : 0.4);
          pieceGroup.rotation.y = isNext ? Math.sin(elapsed * 1.4) * 0.25 : 0;
        }
      }

      // Alive animations when active project is complete
      if (isCurrent && state.stage === 'complete') {
        if (rig.animatedParts.ferrisWheel) {
          rig.animatedParts.ferrisWheel.rotation.z = elapsed * 0.95;
        }
        if (rig.animatedParts.swingSeat) {
          rig.animatedParts.swingSeat.rotation.x = Math.sin(elapsed * 2.6) * 0.34;
        }
        if (rig.animatedParts.observatoryDome) {
          rig.animatedParts.observatoryDome.rotation.y = Math.sin(elapsed * 0.7) * 0.65;
        }
        if (rig.animatedParts.atomRingA) {
          rig.animatedParts.atomRingA.rotation.z = elapsed * 1.6;
        }
        if (rig.animatedParts.atomRingB) {
          rig.animatedParts.atomRingB.rotation.z = -elapsed * 1.4;
        }
        if (rig.animatedParts.windmillBlades) {
          rig.animatedParts.windmillBlades.rotation.z = -elapsed * 2.1;
        }
      }
    }

    // Foundation Test Visual Indicator
    if (foundationTestGroup && foundationBlockMesh && foundationBubbleMat && foundationHaloMat) {
      if (state.activeFoundationTest && state.foundationTestTimer > 0) {
        foundationTestGroup.visible = true;
        const isUneven = state.activeFoundationTest === 'uneven';
        const spot =
          isUneven && state.padFlat
            ? SITE_LAYOUT.foundationTestPatch
            : SITE_LAYOUT.buildPad;
        foundationTestGroup.position.set(spot.x, 0.12, spot.z);

        if (isUneven) {
          foundationBlockMesh.rotation.z = Math.sin(state.foundationWobblePhase) * 0.32;
          foundationBlockMesh.rotation.x = Math.cos(state.foundationWobblePhase * 0.75) * 0.16;
          foundationBubbleMat.color.setHex(0xef4444);
          foundationBubbleMat.emissive.setHex(0xef4444);
          foundationHaloMat.color.setHex(0xef4444);
        } else {
          foundationBlockMesh.rotation.set(0, 0, 0);
          foundationBubbleMat.color.setHex(0x22c55e);
          foundationBubbleMat.emissive.setHex(0x22c55e);
          foundationHaloMat.color.setHex(0x22c55e);
        }
      } else {
        foundationTestGroup.visible = false;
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
      if (!hit.object.visible) continue;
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
      buildEnvironment(scene);
      buildDynamicActors(scene);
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
      if (sceneRef) {
        sceneRef.fog = null;
        disposal.disposeAll(sceneRef);
      } else {
        disposal.disposeAll();
      }
      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
      excavatorVis = null;
      bulldozerVis = null;
      craneVis = null;
      paintMats = null;
      avatarRig = null;
      miniBotRig = null;
      unsafeBlockMeshes = [];
      debrisMeshes = [];
      cloudMeshes = [];
      landmarks = {};
    },
  };
}
