import * as THREE from 'three';
import { type ToyFinishes, bakeStatic } from './meshBatch';
import type {
  TurboCarShape,
  TurboDriverId,
  TurboPaintDef,
} from './types';
import {
  type ArtResourceTracker,
  createAnimalFaceTexture,
  createAwningTexture,
  createDashboardDialTexture,
  createHeadlightPoolTexture,
  createKartLiveryTexture,
  createNumberRoundelTexture,
  createPoliceStarCrestTexture,
  createRadiatorGrilleTexture,
  createRearPanelTexture,
  createTireTreadTexture,
  createWaffleConeTexture,
  createWindshieldTexture,
} from './textures3d';

export interface KartArtShared {
  tireTreadMat: THREE.MeshStandardMaterial;
  chunkyTireTreadMat: THREE.MeshStandardMaterial;
  tireSidewallMat: THREE.MeshStandardMaterial;
  grilleMat: THREE.MeshStandardMaterial;
  windshieldMat: THREE.MeshStandardMaterial;
  dashboardMat: THREE.MeshStandardMaterial;
  waffleMat: THREE.MeshStandardMaterial;
  policeStarMat: THREE.MeshStandardMaterial;
  cockpitMat: THREE.MeshStandardMaterial;
  darkRubberMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  leatherMat: THREE.MeshStandardMaterial;
  goggleGlassMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  whiteMat: THREE.MeshStandardMaterial;
  headlampBezelGeo: THREE.TorusGeometry;
  headlampLensGeo: THREE.SphereGeometry;
  taillampBezelGeo: THREE.TorusGeometry;
  taillampLensGeo: THREE.SphereGeometry;
  exhaustPipeGeo: THREE.CylinderGeometry;
  exhaustBoreGeo: THREE.CylinderGeometry;
  headlightPoolGeo: THREE.PlaneGeometry;
  driverHeadGeo: THREE.SphereGeometry;
  faceMats: Map<TurboDriverId, THREE.MeshStandardMaterial>;
}

interface BuiltKartResult {
  wheels: THREE.Object3D[];
  frontPivots: THREE.Group[];
  wheelRadius: number;
  driverPos: { x: number; y: number; z: number };
  beaconMatA: THREE.MeshStandardMaterial | null;
  beaconMatB: THREE.MeshStandardMaterial | null;
  rocketCoreMat: THREE.MeshBasicMaterial | null;
  rearOffsetZ: number;
  trackHalfSpanX: number;
}

interface BuiltDriverResult {
  group: THREE.Group;
  scarfSegments: THREE.Object3D[];
}

export function createKartArtShared(
  tracker: ArtResourceTracker,
  finishes: ToyFinishes
): KartArtShared {
  const tireTreadTex = createTireTreadTexture(tracker, false);
  tireTreadTex.repeat.set(1, 3);
  const chunkyTreadTex = createTireTreadTexture(tracker, true);
  chunkyTreadTex.repeat.set(1, 3);

  const exhaustPipeGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.115, 0.105, 0.52, 12));
  exhaustPipeGeo.rotateX(Math.PI / 2);
  const exhaustBoreGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 10));
  exhaustBoreGeo.rotateX(Math.PI / 2);

  const headlightPoolGeo = new THREE.PlaneGeometry(3.4, 6.4).rotateX(-Math.PI / 2);
  headlightPoolGeo.rotateY(Math.PI).translate(0, 0.07, 3.2);

  return {
    tireTreadMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: tireTreadTex,
        roughness: 0.78,
        metalness: 0.05,
      })
    ),
    chunkyTireTreadMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: chunkyTreadTex,
        roughness: 0.82,
        metalness: 0.04,
      })
    ),
    tireSidewallMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#252932',
        roughness: 0.72,
        metalness: 0.06,
      })
    ),
    grilleMat: finishes.gloss(
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createRadiatorGrilleTexture(tracker),
          roughness: 0.28,
          metalness: 0.48,
        })
      )
    ),
    windshieldMat: finishes.gloss(
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createWindshieldTexture(tracker),
          emissive: '#3FA9FF',
          emissiveIntensity: 0.12,
          roughness: 0.12,
          metalness: 0.25,
        })
      )
    ),
    dashboardMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createDashboardDialTexture(tracker),
        roughness: 0.3,
      })
    ),
    waffleMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createWaffleConeTexture(tracker),
        roughness: 0.58,
      })
    ),
    policeStarMat: finishes.gloss(
      tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createPoliceStarCrestTexture(tracker),
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.28,
        metalness: 0.25,
      })
      )
    ),
    cockpitMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#242934',
        roughness: 0.75,
        metalness: 0.08,
      })
    ),
    darkRubberMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#20242D',
        roughness: 0.68,
        metalness: 0.08,
      })
    ),
    chromeMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EDF1F8',
        roughness: 0.18,
        metalness: 0.68,
      })
    ),
    brassMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F4C44E',
        roughness: 0.24,
        metalness: 0.65,
      })
    ),
    leatherMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#5C3A21',
        roughness: 0.72,
      })
    ),
    goggleGlassMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8DE2FF',
        roughness: 0.1,
      })
    ),
    headlightMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8A7F4C',
        emissive: '#FFE79A',
        roughness: 0.15,
        toneMapped: false,
      })
    ),
    taillightMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#5E0D0A',
        emissive: '#FF2A1F',
        roughness: 0.2,
        toneMapped: false,
      })
    ),
    beamMat: tracker.trackMat(
      new THREE.MeshBasicMaterial({
        map: createHeadlightPoolTexture(tracker),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
    whiteMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FAFBF8',
        roughness: 0.32,
      })
    ),
    headlampBezelGeo: tracker.trackGeo(new THREE.TorusGeometry(0.165, 0.036, 8, 16)),
    headlampLensGeo: tracker.trackGeo(new THREE.SphereGeometry(0.145, 12, 8)),
    taillampBezelGeo: tracker.trackGeo(new THREE.TorusGeometry(0.15, 0.036, 8, 18)),
    taillampLensGeo: tracker.trackGeo(new THREE.SphereGeometry(0.138, 14, 8)),
    exhaustPipeGeo,
    exhaustBoreGeo,
    headlightPoolGeo,
    driverHeadGeo: tracker.trackGeo(new THREE.SphereGeometry(0.45, 20, 16)),
    faceMats: new Map(),
  };
}

/** Extrudes a side profile across X. `pts` are [z, y] pairs, counter-clockwise, with +Z forward. */
function createExtrudedProfile(
  tracker: ArtResourceTracker,
  pts: ReadonlyArray<[number, number]>,
  spanX: number,
  bevelSize = 0.08,
  bevelThickness = 0.08
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([z, y], idx) => {
    if (idx === 0) shape.moveTo(z, y);
    else shape.lineTo(z, y);
  });
  shape.closePath();

  const innerDepth = Math.max(0.06, spanX - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelOffset: -bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return tracker.trackGeo(geo);
}

function createDecalMesh(
  tracker: ArtResourceTracker,
  size: number,
  mat: THREE.Material,
  facing: 'top' | 'left' | 'right'
): THREE.Mesh {
  const geo = tracker.trackGeo(new THREE.PlaneGeometry(size, size));
  if (facing === 'top') {
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(Math.PI);
  } else if (facing === 'left') {
    geo.rotateY(Math.PI / 2);
  } else if (facing === 'right') {
    geo.rotateY(-Math.PI / 2);
  }
  return new THREE.Mesh(geo, mat);
}

/* ---------------------------------- Wheels ---------------------------------- */

/** Rim, spokes and lugs sit on the +X face only: the inner face is never visible. */
function createCraftedWheel(
  tracker: ArtResourceTracker,
  shared: KartArtShared,
  finishes: ToyFinishes,
  radius: number,
  width: number,
  rimColor: string,
  capColor: string,
  chunkyTread: boolean
): THREE.Group {
  const wheel = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    wheel.add(mesh);
    return mesh;
  };
  const onAxle = (geometry: THREE.BufferGeometry) => geometry.rotateZ(Math.PI / 2);
  const facing = (geometry: THREE.BufferGeometry) => geometry.rotateY(Math.PI / 2);
  const paint = (color: string) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.02 });

  const shoulder = Math.min(width * 0.24, radius * 0.2);
  const treadWidth = width - shoulder * 1.4;
  add(
    onAxle(new THREE.CylinderGeometry(radius, radius, treadWidth, 20, 1, true)),
    chunkyTread ? shared.chunkyTireTreadMat : shared.tireTreadMat
  ).castShadow = true;
  for (const side of [-1, 1] as const) {
    add(
      facing(new THREE.TorusGeometry(radius - shoulder * 0.85, shoulder, 6, 20)),
      shared.tireSidewallMat
    ).position.x = side * (treadWidth * 0.5 - shoulder * 0.1);
  }

  const face = width * 0.43;
  const rimR = radius * 0.62;
  const rimMat = paint(rimColor);
  const capMat = paint(capColor);
  add(onAxle(new THREE.CylinderGeometry(rimR, rimR, width * 0.72, 18)), shared.cockpitMat);
  add(facing(new THREE.TorusGeometry(rimR * 0.95, radius * 0.075, 6, 20)), rimMat).position.x = face;

  const spokeGeo = new THREE.BoxGeometry(width * 0.16, rimR * 0.84, radius * 0.16);
  const lugGeo = onAxle(new THREE.CylinderGeometry(radius * 0.05, radius * 0.05, 0.05, 6));
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const spoke = add(spokeGeo, rimMat);
    spoke.position.set(face - width * 0.05, Math.cos(ang) * rimR * 0.5, Math.sin(ang) * rimR * 0.5);
    spoke.rotation.x = ang;
    add(lugGeo, shared.chromeMat).position.set(
      face + 0.03,
      Math.cos(ang + 0.63) * radius * 0.2,
      Math.sin(ang + 0.63) * radius * 0.2
    );
  }
  add(onAxle(new THREE.CylinderGeometry(radius * 0.26, radius * 0.28, width * 0.92, 14)), rimMat);
  add(onAxle(new THREE.CylinderGeometry(radius * 0.13, radius * 0.15, width * 1.06, 12)), capMat);

  if (chunkyTread) {
    const lugBlock = new THREE.BoxGeometry(width * 0.88, 0.13, 0.21);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const block = add(lugBlock, shared.tireSidewallMat);
      block.position.set(0, Math.cos(ang) * (radius - 0.03), Math.sin(ang) * (radius - 0.03));
      block.rotation.x = ang;
    }
  }

  bakeStatic(wheel, tracker, finishes);
  return wheel;
}

/* ---------------------------------- Shared Kart Parts ---------------------------------- */

function addCockpitControls(
  tracker: ArtResourceTracker,
  shared: KartArtShared,
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale = 1
): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.scale.setScalar(scale);

  const dash = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.76, 0.24, 0.26)),
    shared.cockpitMat
  );
  dash.position.set(0, 0.02, 0.16);
  const dial = new THREE.Mesh(
    tracker.trackGeo(new THREE.CircleGeometry(0.11, 14)),
    shared.dashboardMat
  );
  dial.rotation.y = Math.PI;
  dial.position.set(0, 0.05, 0.02);
  grp.add(dash, dial);

  const col = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.32, 8)),
    shared.chromeMat
  );
  col.rotation.x = 0.72;
  col.position.set(0, 0.08, 0.02);
  grp.add(col);

  const wheelGrp = new THREE.Group();
  wheelGrp.position.set(0, 0.19, -0.09);
  wheelGrp.rotation.x = -0.55;
  const rim = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.17, 0.032, 8, 16)),
    shared.darkRubberMat
  );
  const hub = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10)),
    shared.chromeMat
  );
  hub.rotation.x = Math.PI / 2;
  const bar = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.3, 0.035, 0.025)),
    shared.chromeMat
  );
  wheelGrp.add(rim, hub, bar);
  grp.add(wheelGrp);

  parent.add(grp);
}

function addFenderArches(
  tracker: ArtResourceTracker,
  parent: THREE.Group,
  mat: THREE.Material,
  wheelR: number,
  halfX: number,
  frontZ: number,
  rearZ: number,
  yOffset = 0
): void {
  const archGeo = tracker.trackGeo(
    new THREE.TorusGeometry(wheelR + 0.1, 0.075, 8, 14, Math.PI)
  );
  archGeo.rotateY(Math.PI / 2);
  const specs: Array<[number, number]> = [
    [halfX, frontZ],
    [-halfX, frontZ],
    [halfX, rearZ],
    [-halfX, rearZ],
  ];
  for (const [fx, fz] of specs) {
    const arch = new THREE.Mesh(archGeo, mat);
    arch.position.set(fx, wheelR + yOffset, fz);
    parent.add(arch);
  }
}

function addTwinExhausts(
  shared: KartArtShared,
  parent: THREE.Group,
  halfX: number,
  y: number,
  rearZ: number,
  scale = 1
): void {
  for (const s of [-1, 1] as const) {
    const pipe = new THREE.Mesh(shared.exhaustPipeGeo, shared.chromeMat);
    pipe.position.set(s * halfX, y, rearZ);
    pipe.scale.setScalar(scale);
    const bore = new THREE.Mesh(shared.exhaustBoreGeo, shared.darkRubberMat);
    bore.position.set(s * halfX, y, rearZ - 0.21 * scale);
    bore.scale.setScalar(scale);
    parent.add(pipe, bore);
  }
}

function addCraftedLamps(
  shared: KartArtShared,
  parent: THREE.Group,
  halfX: number,
  frontZ: number,
  rearZ: number,
  headY: number,
  tailY: number
): void {
  const pool = new THREE.Mesh(shared.headlightPoolGeo, shared.beamMat);
  pool.position.z = frontZ - 0.2;
  parent.add(pool);

  for (const s of [-1, 1] as const) {
    const hBezel = new THREE.Mesh(shared.headlampBezelGeo, shared.chromeMat);
    hBezel.position.set(s * halfX, headY, frontZ);
    const hLens = new THREE.Mesh(shared.headlampLensGeo, shared.headlightMat);
    hLens.scale.set(1, 1, 0.58);
    hLens.position.set(s * halfX, headY, frontZ + 0.02);

    parent.add(hBezel, hLens);

    const tBezel = new THREE.Mesh(shared.taillampBezelGeo, shared.chromeMat);
    tBezel.position.set(s * (halfX * 0.94), tailY, rearZ);
    const tLens = new THREE.Mesh(shared.taillampLensGeo, shared.taillightMat);
    tLens.scale.set(1, 1, 0.5);
    tLens.position.set(s * (halfX * 0.94), tailY, rearZ - 0.02);
    parent.add(tBezel, tLens);
  }
}

/* ---------------------------------- Karts ---------------------------------- */

export function buildCraftedKartShape(params: {
  tracker: ArtResourceTracker;
  shared: KartArtShared;
  finishes: ToyFinishes;
  bodyGroup: THREE.Group;
  shape: TurboCarShape;
  paint: TurboPaintDef;
  detailColor: string;
  racingNumber: string;
  isBoss: boolean;
}): BuiltKartResult {
  const {
    tracker,
    shared,
    finishes,
    bodyGroup,
    shape,
    paint,
    detailColor,
    racingNumber,
    isBoss,
  } = params;

  const wheels: THREE.Object3D[] = [];
  const frontPivots: THREE.Group[] = [];
  let beaconMatA: THREE.MeshStandardMaterial | null = null;
  let beaconMatB: THREE.MeshStandardMaterial | null = null;
  let rocketCoreMat: THREE.MeshBasicMaterial | null = null;

  const addRearPanel = (width: number, height: number, y: number, z: number, tilt = 0): void => {
    const map = createRearPanelTexture(tracker, shape, paint, racingNumber, isBoss, width, height);
    const mat = finishes.gloss(
      tracker.trackMat(new THREE.MeshStandardMaterial({ map, roughness: 0.3 }))
    );
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height).rotateY(Math.PI), mat);
    panel.position.set(0, y, z);
    panel.rotation.x = tilt;
    bodyGroup.add(panel);
  };

  const liveryTex = createKartLiveryTexture(tracker, paint, shape);
  const bodyMat = finishes.gloss(
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: liveryTex,
        roughness: 0.24,
        metalness: 0.14,
      })
    )
  );
  const solidBodyMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: paint.body,
      roughness: 0.24,
      metalness: 0.14,
    })
  );
  const accentMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: paint.accent,
      roughness: 0.28,
      metalness: 0.1,
    })
  );
  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: paint.trim,
      roughness: 0.34,
      metalness: 0.16,
    })
  );
  const detailMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: detailColor,
      roughness: 0.3,
      metalness: 0.14,
    })
  );
  const roundelMat = finishes.gloss(
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createNumberRoundelTexture(tracker, racingNumber, paint.trim, isBoss),
        transparent: true,
        alphaTest: 0.18,
        roughness: 0.26,
      })
    )
  );

  const addWheels = (
    r: number,
    w: number,
    halfX: number,
    frontZ: number,
    rearZ: number,
    rimColor: string,
    chunky = false
  ) => {
    const look = createCraftedWheel(tracker, shared, finishes, r, w, rimColor, paint.trim, chunky);
    for (const [wx, wz, isFront] of [
      [halfX, frontZ, true],
      [-halfX, frontZ, true],
      [halfX, rearZ, false],
      [-halfX, rearZ, false],
    ] as Array<[number, number, boolean]>) {
      const wheel = look.clone();
      wheel.rotation.y = wx > 0 ? 0 : Math.PI;
      if (isFront) {
        const pivot = new THREE.Group();
        pivot.position.set(wx, r, wz);
        pivot.add(wheel);
        bodyGroup.add(pivot);
        frontPivots.push(pivot);
      } else {
        wheel.position.set(wx, r, wz);
        bodyGroup.add(wheel);
      }
      wheels.push(wheel);
    }
  };

  /* -------------------- Fire truck -------------------- */
  if (shape === 'fire_truck') {
    const wheelRadius = 0.44;
    addWheels(wheelRadius, 0.36, 0.96, 1.15, -1.1, '#F1F5F9');

    const hullGeo = createExtrudedProfile(
      tracker,
      [
        [-1.72, 0.44],
        [1.7, 0.44],
        [1.74, 0.92],
        [1.64, 1.62],
        [1.46, 1.72],
        [0.52, 1.72],
        [0.44, 1.32],
        [-1.62, 1.32],
        [-1.72, 1.2],
      ],
      1.76,
      0.08,
      0.08
    );
    const hull = new THREE.Mesh(hullGeo, solidBodyMat);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const sidePanelGeo = tracker.trackGeo(new THREE.BoxGeometry(1.81, 0.64, 3.22));
    const sidePanel = new THREE.Mesh(sidePanelGeo, bodyMat);
    sidePanel.position.set(0, 0.84, 0.0);
    bodyGroup.add(sidePanel);

    addFenderArches(tracker, bodyGroup, trimMat, wheelRadius, 0.9, 1.15, -1.1, 0.02);

    const wind = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.48, 0.5, 0.12)),
      shared.windshieldMat
    );
    wind.position.set(0, 1.32, 1.68);
    wind.rotation.x = -0.1;
    const visor = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.62, 0.08, 0.24)),
      shared.chromeMat
    );
    visor.position.set(0, 1.62, 1.68);
    visor.rotation.x = 0.16;
    const grille = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.06, 0.44, 0.08)),
      shared.grilleMat
    );
    grille.position.set(0, 0.78, 1.73);
    const frontBumper = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.94, 0.22, 0.24)),
      shared.chromeMat
    );
    frontBumper.position.set(0, 0.44, 1.8);
    const rearStep = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.88, 0.16, 0.26)),
      shared.chromeMat
    );
    rearStep.position.set(0, 0.42, -1.78);
    bodyGroup.add(wind, visor, grille, frontBumper, rearStep);

    const bell = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.14, 0.2, 12)),
      shared.brassMat
    );
    bell.position.set(0.45, 0.62, 1.82);
    const bellCap = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.06, 8, 6)),
      shared.brassMat
    );
    bellCap.position.set(0.45, 0.73, 1.82);
    bodyGroup.add(bell, bellCap);

    const turntable = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 14)),
      shared.chromeMat
    );
    turntable.position.set(0, 1.38, -0.78);
    bodyGroup.add(turntable);

    const ladderGrp = new THREE.Group();
    const railGeo = tracker.trackGeo(new THREE.BoxGeometry(0.08, 0.14, 2.25));
    const lRail = new THREE.Mesh(railGeo, shared.chromeMat);
    lRail.position.x = 0.34;
    const rRail = new THREE.Mesh(railGeo, shared.chromeMat);
    rRail.position.x = -0.34;
    const goldStripGeo = tracker.trackGeo(new THREE.BoxGeometry(0.09, 0.05, 2.2));
    const lGold = new THREE.Mesh(goldStripGeo, detailMat);
    lGold.position.set(0.34, 0.07, 0);
    const rGold = new THREE.Mesh(goldStripGeo, detailMat);
    rGold.position.set(-0.34, 0.07, 0);
    ladderGrp.add(lRail, rRail, lGold, rGold);
    const rungGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.68, 8));
    rungGeo.rotateZ(Math.PI / 2);
    for (let z = -0.92; z <= 0.96; z += 0.32) {
      const rung = new THREE.Mesh(rungGeo, shared.chromeMat);
      rung.position.z = z;
      ladderGrp.add(rung);
    }
    ladderGrp.position.set(0, 1.56, -0.76);
    ladderGrp.rotation.x = -0.14;
    bodyGroup.add(ladderGrp);

    const reelGeo = tracker.trackGeo(new THREE.TorusGeometry(0.2, 0.06, 8, 14));
    reelGeo.rotateY(Math.PI / 2);
    for (const s of [-1, 1] as const) {
      const reel = new THREE.Mesh(reelGeo, shared.brassMat);
      reel.position.set(s * 0.91, 0.94, -0.45);
      bodyGroup.add(reel);
    }

    addRearPanel(1.62, 0.76, 0.88, -1.735);
    const leftRoundel = createDecalMesh(tracker, 0.56, roundelMat, 'left');
    leftRoundel.position.set(0.92, 0.92, 0.34);
    const rightRoundel = createDecalMesh(tracker, 0.56, roundelMat, 'right');
    rightRoundel.position.set(-0.92, 0.92, 0.34);
    bodyGroup.add(leftRoundel, rightRoundel);

    addCockpitControls(tracker, shared, bodyGroup, 0, 1.54, 1.18, 0.82);

    beaconMatA = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0EA5E9',
        emissiveIntensity: 1.15,
        roughness: 0.14,
      })
    );
    const beaconBase = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 14)),
      shared.chromeMat
    );
    beaconBase.position.set(0, 1.75, 1.44);
    const beaconDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 14)),
      beaconMatA
    );
    beaconDome.position.set(0, 1.9, 1.44);
    bodyGroup.add(beaconBase, beaconDome);

    addTwinExhausts(shared, bodyGroup, 0.52, 0.52, -1.72, 0.95);
    addCraftedLamps(shared, bodyGroup, 0.66, 1.74, -1.73, 0.72, 0.78);

    return {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos: { x: 0, y: 1.82, z: 0.85 },
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ: -1.75,
      trackHalfSpanX: 0.96,
    };
  }

  /* -------------------- Monster truck -------------------- */
  if (shape === 'monster') {
    const wheelRadius = 0.68;
    addWheels(wheelRadius, 0.56, 1.12, 1.12, -1.08, '#FFD93D', true);

    const frame = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.28, 0.28, 2.68)),
      shared.cockpitMat
    );
    frame.position.set(0, 0.76, 0);
    bodyGroup.add(frame);

    const axleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10));
    axleGeo.rotateZ(Math.PI / 2);
    for (const az of [1.12, -1.08]) {
      const axle = new THREE.Mesh(axleGeo, shared.darkRubberMat);
      axle.position.set(0, wheelRadius, az);
      bodyGroup.add(axle);
    }

    const coilGeo = tracker.trackGeo(new THREE.TorusGeometry(0.12, 0.036, 6, 12));
    coilGeo.rotateX(Math.PI / 2);
    const pistonGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 8));
    for (const sx of [-0.62, 0.62]) {
      for (const sz of [1.06, -1.02]) {
        const piston = new THREE.Mesh(pistonGeo, shared.chromeMat);
        piston.position.set(sx, 0.88, sz);
        bodyGroup.add(piston);
        for (let k = 0; k < 4; k++) {
          const coil = new THREE.Mesh(coilGeo, accentMat);
          coil.position.set(sx, 0.72 + k * 0.11, sz);
          bodyGroup.add(coil);
        }
      }
    }

    const hullGeo = createExtrudedProfile(
      tracker,
      [
        [-1.58, 0.94],
        [1.64, 0.94],
        [1.7, 1.32],
        [1.54, 1.54],
        [0.72, 1.56],
        [0.58, 1.48],
        [-0.58, 1.48],
        [-0.72, 1.54],
        [-1.56, 1.52],
      ],
      1.86,
      0.09,
      0.09
    );
    const hull = new THREE.Mesh(hullGeo, solidBodyMat);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const hoodStripe = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.56, 0.06, 1.0)),
      accentMat
    );
    hoodStripe.position.set(0, 1.56, 1.15);
    const bedFloor = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.56, 0.06, 0.86)),
      shared.cockpitMat
    );
    bedFloor.position.set(0, 1.52, -1.1);
    for (const s of [-1, 1] as const) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.96), solidBodyMat);
      wall.position.set(s * 0.83, 1.6, -1.1);
      bodyGroup.add(wall);
    }
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.1), trimMat);
    tailgate.position.set(0, 1.6, -1.53);
    bodyGroup.add(tailgate);
    const sideTrim = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.91, 0.18, 3.16)),
      accentMat
    );
    sideTrim.position.set(0, 1.12, 0.04);
    bodyGroup.add(hoodStripe, bedFloor, sideTrim);

    addFenderArches(tracker, bodyGroup, trimMat, 0.52, 0.96, 1.12, -1.08, 0.62);

    const blower = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.48, 0.24, 0.5)),
      shared.chromeMat
    );
    blower.position.set(0, 1.66, 1.14);
    const blowerIntake = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.38, 0.14, 0.08)),
      shared.cockpitMat
    );
    blowerIntake.position.set(0, 1.67, 1.38);
    const wind = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.52, 0.5, 0.11)),
      shared.windshieldMat
    );
    wind.position.set(0, 1.76, 0.78);
    wind.rotation.x = -0.24;
    const grille = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.02, 0.34, 0.08)),
      shared.grilleMat
    );
    grille.position.set(0, 1.24, 1.7);
    const bullbar = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.68, 0.07, 8, 16, Math.PI)),
      shared.chromeMat
    );
    bullbar.position.set(0, 1.0, 1.76);
    bullbar.scale.set(1.22, 0.68, 1);
    bodyGroup.add(blower, blowerIntake, wind, grille, bullbar);

    const rollBar = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.74, 0.095, 8, 18, Math.PI)),
      shared.chromeMat
    );
    rollBar.position.set(0, 1.52, -0.66);
    bodyGroup.add(rollBar);
    const kcLampGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12));
    kcLampGeo.rotateX(Math.PI / 2);
    for (const lx of [-0.34, 0.34]) {
      const kcHousing = new THREE.Mesh(kcLampGeo, shared.chromeMat);
      kcHousing.position.set(lx, 2.26, -0.64);
      const kcLens = new THREE.Mesh(shared.headlampLensGeo, shared.headlightMat);
      kcLens.scale.set(0.85, 0.85, 0.45);
      kcLens.position.set(lx, 2.26, -0.56);
      bodyGroup.add(kcHousing, kcLens);
    }

    addRearPanel(1.7, 0.52, 1.22, -1.59);
    const leftRoundel = createDecalMesh(tracker, 0.52, roundelMat, 'left');
    leftRoundel.position.set(0.97, 1.26, 0.04);
    const rightRoundel = createDecalMesh(tracker, 0.52, roundelMat, 'right');
    rightRoundel.position.set(-0.97, 1.26, 0.04);
    bodyGroup.add(leftRoundel, rightRoundel);

    addCockpitControls(tracker, shared, bodyGroup, 0, 1.52, 0.52, 0.9);
    addTwinExhausts(shared, bodyGroup, 0.54, 1.0, -1.62, 1.1);
    addCraftedLamps(shared, bodyGroup, 0.68, 1.7, -1.6, 1.24, 1.26);

    return {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos: { x: 0, y: 1.88, z: 0.12 },
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ: -1.62,
      trackHalfSpanX: 1.12,
    };
  }

  /* -------------------- Police cruiser -------------------- */
  if (shape === 'police') {
    const wheelRadius = 0.42;
    addWheels(wheelRadius, 0.34, 0.94, 1.12, -1.06, '#F1F5F9');

    const hullGeo = createExtrudedProfile(
      tracker,
      [
        [-1.68, 0.38],
        [1.72, 0.38],
        [1.76, 0.72],
        [1.56, 0.98],
        [0.86, 1.04],
        [-1.52, 1.04],
        [-1.7, 0.88],
      ],
      1.82,
      0.08,
      0.08
    );
    const hull = new THREE.Mesh(hullGeo, solidBodyMat);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const cabinGeo = createExtrudedProfile(
      tracker,
      [
        [-0.95, 0.98],
        [0.84, 0.98],
        [0.54, 1.48],
        [-0.64, 1.48],
      ],
      1.56,
      0.07,
      0.07
    );
    const cabin = new THREE.Mesh(cabinGeo, shared.whiteMat);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const liveryBelt = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.86, 0.38, 3.22)),
      bodyMat
    );
    liveryBelt.position.set(0, 0.72, 0.04);
    bodyGroup.add(liveryBelt);

    addFenderArches(tracker, bodyGroup, trimMat, wheelRadius, 0.9, 1.12, -1.06, 0.02);

    const wind = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.4, 0.44, 0.1)),
      shared.windshieldMat
    );
    wind.position.set(0, 1.24, 0.72);
    wind.rotation.x = -0.44;
    const grille = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.98, 0.3, 0.08)),
      shared.grilleMat
    );
    grille.position.set(0, 0.66, 1.76);
    const pushBar = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.78, 0.24, 0.18)),
      shared.chromeMat
    );
    pushBar.position.set(0, 0.46, 1.82);
    for (const px of [-0.46, 0.46]) {
      const upright = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.12, 0.48, 0.14)),
        shared.darkRubberMat
      );
      upright.position.set(px, 0.62, 1.86);
      bodyGroup.add(upright);
    }
    bodyGroup.add(wind, grille, pushBar);

    const rearWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.42).rotateY(Math.PI),
      shared.windshieldMat
    );
    rearWindow.position.set(0, 1.235, -0.815);
    rearWindow.rotation.x = 0.555;
    bodyGroup.add(rearWindow);

    const leftStar = createDecalMesh(tracker, 0.48, shared.policeStarMat, 'left');
    leftStar.position.set(0.94, 0.74, 0.04);
    const rightStar = createDecalMesh(tracker, 0.48, shared.policeStarMat, 'right');
    rightStar.position.set(-0.94, 0.74, 0.04);
    const hoodRoundel = createDecalMesh(tracker, 0.64, roundelMat, 'top');
    hoodRoundel.position.set(0, 1.055, 1.22);
    addRearPanel(1.68, 0.5, 0.68, -1.705, 0.03);
    bodyGroup.add(leftStar, rightStar, hoodRoundel);

    beaconMatA = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF3B30',
        emissive: '#FF2A1F',
        emissiveIntensity: 1.25,
        roughness: 0.14,
      })
    );
    beaconMatB = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#2F80ED',
        emissive: '#2F80ED',
        emissiveIntensity: 0.3,
        roughness: 0.14,
      })
    );
    const barMount = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.7, 0.09, 0.28)),
      shared.chromeMat
    );
    barMount.position.set(0, 1.52, 0.46);
    const centerPod = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.62, 0.2, 0.22)),
      shared.whiteMat
    );
    centerPod.position.set(0, 1.65, 0.46);
    const redPod = new THREE.Mesh(
      tracker.trackGeo(new THREE.CapsuleGeometry(0.13, 0.28, 6, 12)),
      beaconMatA
    );
    redPod.rotation.z = Math.PI / 2;
    redPod.position.set(0.56, 1.67, 0.46);
    const bluePod = new THREE.Mesh(
      tracker.trackGeo(new THREE.CapsuleGeometry(0.13, 0.28, 6, 12)),
      beaconMatB
    );
    bluePod.rotation.z = Math.PI / 2;
    bluePod.position.set(-0.56, 1.67, 0.46);
    bodyGroup.add(barMount, centerPod, redPod, bluePod);

    addCockpitControls(tracker, shared, bodyGroup, 0, 1.32, 0.24, 0.85);
    addTwinExhausts(shared, bodyGroup, 0.46, 0.44, -1.7, 0.9);
    addCraftedLamps(shared, bodyGroup, 0.66, 1.76, -1.7, 0.72, 0.76);

    return {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos: { x: 0, y: 1.66, z: -0.18 },
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ: -1.7,
      trackHalfSpanX: 0.94,
    };
  }

  /* -------------------- Ice cream van -------------------- */
  if (shape === 'van') {
    const wheelRadius = 0.42;
    addWheels(wheelRadius, 0.34, 0.94, 1.12, -1.08, '#FFF5F8');

    const hullGeo = createExtrudedProfile(
      tracker,
      [
        [-1.68, 0.4],
        [1.7, 0.4],
        [1.76, 0.96],
        [1.62, 1.56],
        [1.42, 1.66],
        [-1.52, 1.66],
        [-1.68, 1.5],
      ],
      1.84,
      0.1,
      0.1
    );
    const hull = new THREE.Mesh(hullGeo, solidBodyMat);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const wrap = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.88, 0.86, 3.24)),
      bodyMat
    );
    wrap.position.set(0, 0.92, 0.02);
    bodyGroup.add(wrap);

    addFenderArches(tracker, bodyGroup, trimMat, wheelRadius, 0.9, 1.12, -1.08, 0.02);

    const awningMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createAwningTexture(tracker, paint.accent, '#FFFFFF'),
        roughness: 0.35,
      })
    );
    const sideWin = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.9, 0.42, 1.24)),
      shared.windshieldMat
    );
    sideWin.position.set(0, 1.14, -0.42);
    bodyGroup.add(sideWin);

    const awningGeo = tracker.trackGeo(new THREE.BoxGeometry(0.32, 0.08, 1.38));
    for (const s of [-1, 1] as const) {
      const awning = new THREE.Mesh(awningGeo, awningMat);
      awning.position.set(s * 1.02, 1.39, -0.42);
      awning.rotation.z = -s * 0.42;
      bodyGroup.add(awning);
    }

    const wind = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.48, 0.48, 0.1)),
      shared.windshieldMat
    );
    wind.position.set(0, 1.24, 1.71);
    wind.rotation.x = -0.14;
    const grille = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.92, 0.32, 0.08)),
      shared.grilleMat
    );
    grille.position.set(0, 0.68, 1.75);
    const frontBumper = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.92, 0.2, 0.2)),
      shared.chromeMat
    );
    frontBumper.position.set(0, 0.42, 1.8);
    const rearBumper = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.92, 0.2, 0.2)),
      shared.chromeMat
    );
    rearBumper.position.set(0, 0.42, -1.75);
    bodyGroup.add(wind, grille, frontBumper, rearBumper);

    const coneGroup = new THREE.Group();
    const coneMesh = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.42, 0.96, 16)),
      shared.waffleMat
    );
    coneMesh.rotation.x = Math.PI;
    coneMesh.position.y = 0.46;
    const scoop1 = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.5, 16, 12)),
      detailMat
    );
    scoop1.position.y = 1.06;
    const scoop2 = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.36, 14, 10)),
      shared.whiteMat
    );
    scoop2.position.set(0.06, 1.44, -0.04);
    const rimPuffGeo = tracker.trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const puff = new THREE.Mesh(rimPuffGeo, detailMat);
      puff.position.set(Math.cos(a) * 0.4, 0.92, Math.sin(a) * 0.4);
      coneGroup.add(puff);
    }
    const cherryMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FF2E55', roughness: 0.16, metalness: 0.1 })
    );
    const cherry = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.15, 12, 8)),
      cherryMat
    );
    cherry.position.set(0.06, 1.82, -0.04);
    coneGroup.add(coneMesh, scoop1, scoop2, cherry);
    coneGroup.position.set(0.48, 1.6, -0.82);
    coneGroup.rotation.z = -0.16;
    bodyGroup.add(coneGroup);

    addRearPanel(1.66, 1.02, 1.0, -1.69);
    const leftRoundel = createDecalMesh(tracker, 0.5, roundelMat, 'left');
    leftRoundel.position.set(0.95, 0.76, 0.08);
    const rightRoundel = createDecalMesh(tracker, 0.5, roundelMat, 'right');
    rightRoundel.position.set(-0.95, 0.76, 0.08);
    bodyGroup.add(leftRoundel, rightRoundel);

    addCockpitControls(tracker, shared, bodyGroup, -0.1, 1.48, 0.82, 0.82);
    addTwinExhausts(shared, bodyGroup, 0.46, 0.44, -1.72, 0.9);
    addCraftedLamps(shared, bodyGroup, 0.66, 1.76, -1.7, 0.7, 0.72);

    return {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos: { x: -0.1, y: 1.82, z: 0.45 },
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ: -1.7,
      trackHalfSpanX: 0.94,
    };
  }

  /* -------------------- Rocket racer -------------------- */
  if (shape === 'rocket') {
    const wheelRadius = 0.38;
    addWheels(wheelRadius, 0.3, 0.88, 1.05, -1.05, '#5CF2FF');

    const lathePts = [
      new THREE.Vector2(0.46, -1.35),
      new THREE.Vector2(0.74, -1.1),
      new THREE.Vector2(0.8, -0.35),
      new THREE.Vector2(0.76, 0.55),
      new THREE.Vector2(0.64, 1.15),
      new THREE.Vector2(0.42, 1.75),
      new THREE.Vector2(0.18, 2.2),
      new THREE.Vector2(0.0, 2.42),
    ];
    const fuseGeo = tracker.trackGeo(new THREE.LatheGeometry(lathePts, 22));
    fuseGeo.rotateX(Math.PI / 2); // Lathe +Y -> +Z (nose forward!)
    const fuselage = new THREE.Mesh(fuseGeo, bodyMat);
    fuselage.position.set(0, 0.84, 0.0);
    fuselage.castShadow = true;
    bodyGroup.add(fuselage);

    const noseCollar = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.62, 0.055, 8, 20)),
      shared.chromeMat
    );
    noseCollar.position.set(0, 0.84, 1.16);
    const noseTip = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.24, 0.44, 14)),
      accentMat
    );
    noseTip.rotation.x = Math.PI / 2;
    noseTip.position.set(0, 0.84, 2.24);
    bodyGroup.add(noseCollar, noseTip);

    const podGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.26, 0.29, 1.32, 14));
    podGeo.rotateX(Math.PI / 2);
    const intakeRingGeo = tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.055, 8, 18));
    const fanGeo = tracker.trackGeo(new THREE.CircleGeometry(0.22, 12));
    for (const s of [-1, 1] as const) {
      const pod = new THREE.Mesh(podGeo, trimMat);
      pod.position.set(s * 0.84, 0.72, -0.25);
      pod.castShadow = true;
      const ring = new THREE.Mesh(intakeRingGeo, shared.chromeMat);
      ring.position.set(s * 0.84, 0.72, 0.41);
      const fan = new THREE.Mesh(fanGeo, shared.cockpitMat);
      fan.position.set(s * 0.84, 0.72, 0.42);
      const rearRing = new THREE.Mesh(intakeRingGeo, shared.chromeMat);
      rearRing.position.set(s * 0.84, 0.72, -0.91);
      bodyGroup.add(pod, ring, fan, rearRing);
    }

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.85, -0.58);
    wingShape.lineTo(0.85, -1.08);
    wingShape.lineTo(0, -0.95);
    wingShape.closePath();
    const wingGeo = tracker.trackGeo(
      new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.03,
        bevelThickness: 0.03,
      })
    );
    wingGeo.rotateX(-Math.PI / 2);
    const lWing = new THREE.Mesh(wingGeo, detailMat);
    lWing.position.set(0.62, 0.76, -0.3);
    lWing.rotation.z = -0.14;
    const rWing = new THREE.Mesh(wingGeo, detailMat);
    rWing.scale.x = -1;
    rWing.position.set(-0.62, 0.76, -0.3);
    rWing.rotation.z = 0.14;
    bodyGroup.add(lWing, rWing);

    const dorsalGeo = createExtrudedProfile(
      tracker,
      [
        [-1.28, 1.28],
        [-0.55, 1.38],
        [-1.08, 2.02],
        [-1.36, 1.98],
      ],
      0.14,
      0.03,
      0.03
    );
    const dorsal = new THREE.Mesh(dorsalGeo, detailMat);
    dorsal.castShadow = true;
    bodyGroup.add(dorsal);

    const canopyRim = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.56, 0.08, 8, 20)),
      shared.chromeMat
    );
    canopyRim.rotation.x = Math.PI / 2;
    canopyRim.position.set(0, 1.36, 0.24);
    const screenGeo = tracker.trackGeo(
      new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI, 0, Math.PI * 0.45)
    );
    const screen = new THREE.Mesh(screenGeo, shared.windshieldMat);
    screen.position.set(0, 1.34, 0.28);
    screen.rotation.y = 0;
    bodyGroup.add(canopyRim, screen);

    addCockpitControls(tracker, shared, bodyGroup, 0, 1.34, 0.56, 0.78);

    const nozzleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.44, 0.64, 0.58, 18));
    nozzleGeo.rotateX(Math.PI / 2);
    const nozzle = new THREE.Mesh(nozzleGeo, shared.chromeMat);
    nozzle.position.set(0, 0.84, -1.52);
    const nozzleCollar = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.62, 0.06, 8, 18)),
      trimMat
    );
    nozzleCollar.position.set(0, 0.84, -1.78);
    const throat = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24).rotateY(Math.PI), shared.cockpitMat);
    throat.position.set(0, 0.84, -1.82);
    const throatRing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 8, 24), shared.chromeMat);
    throatRing.position.set(0, 0.84, -1.83);
    rocketCoreMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#5CF2FF', toneMapped: false })
    );
    const core = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.3, 18, 12)),
      rocketCoreMat
    );
    core.position.set(0, 0.84, -1.74);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), detailMat);
      vane.position.set(Math.sin(ang) * 0.52, 0.84 + Math.cos(ang) * 0.52, -1.83);
      vane.rotation.z = -ang;
      bodyGroup.add(vane);
    }
    bodyGroup.add(nozzle, nozzleCollar, throat, throatRing, core);

    const hoodRoundel = createDecalMesh(tracker, 0.54, roundelMat, 'top');
    hoodRoundel.position.set(0, 1.51, 1.18);
    hoodRoundel.rotation.x = 0.22;
    const leftFinRoundel = createDecalMesh(tracker, 0.42, roundelMat, 'left');
    leftFinRoundel.position.set(0.085, 1.66, -1.04);
    const rightFinRoundel = createDecalMesh(tracker, 0.42, roundelMat, 'right');
    rightFinRoundel.position.set(-0.085, 1.66, -1.04);
    bodyGroup.add(hoodRoundel, leftFinRoundel, rightFinRoundel);

    addCraftedLamps(shared, bodyGroup, 0.84, 0.44, -0.94, 0.72, 0.72);

    return {
      wheels,
      frontPivots,
      wheelRadius,
      driverPos: { x: 0, y: 1.56, z: 0.22 },
      beaconMatA,
      beaconMatB,
      rocketCoreMat,
      rearOffsetZ: -1.76,
      trackHalfSpanX: 0.88,
    };
  }

  /* -------------------- Classic kart -------------------- */
  const wheelRadius = 0.42;
  addWheels(wheelRadius, 0.36, 0.94, 1.06, -0.96, '#F4F6FA');

  const hullGeo = createExtrudedProfile(
    tracker,
    [
      [-1.34, 0.36],
      [1.56, 0.34],
      [1.64, 0.56],
      [1.22, 0.88],
      [0.48, 0.98],
      [0.34, 0.74],
      [-0.46, 0.74],
      [-0.64, 1.06],
      [-1.3, 1.02],
      [-1.4, 0.94],
      [-1.4, 0.42],
    ],
    1.28,
    0.09,
    0.09
  );
  const hull = new THREE.Mesh(hullGeo, solidBodyMat);
  hull.castShadow = true;
  bodyGroup.add(hull);

  const sidePodGeo = createExtrudedProfile(
    tracker,
    [
      [-0.86, 0.36],
      [0.64, 0.36],
      [0.54, 0.78],
      [-0.78, 0.82],
    ],
    1.72,
    0.07,
    0.07
  );
  const sidePods = new THREE.Mesh(sidePodGeo, solidBodyMat);
  sidePods.castShadow = true;
  bodyGroup.add(sidePods);

  const hoodStripe = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.46, 0.05, 1.02)),
    accentMat
  );
  hoodStripe.position.set(0, 0.84, 0.98);
  hoodStripe.rotation.x = 0.25;
  const sideStripeGeo = tracker.trackGeo(new THREE.BoxGeometry(1.76, 0.16, 1.24));
  const sideStripe = new THREE.Mesh(sideStripeGeo, bodyMat);
  sideStripe.position.set(0, 0.58, -0.1);
  bodyGroup.add(hoodStripe, sideStripe);

  const cowlStripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.62), accentMat);
  cowlStripe.position.set(0, 1.03, -0.96);
  cowlStripe.rotation.x = -0.05;
  bodyGroup.add(cowlStripe);

  addFenderArches(tracker, bodyGroup, trimMat, wheelRadius, 0.88, 1.06, -0.96, 0.02);

  const cockpitWell = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.96, 0.24, 0.82)),
    shared.cockpitMat
  );
  cockpitWell.position.set(0, 0.76, -0.06);
  const wind = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.92, 0.34, 0.08)),
    shared.windshieldMat
  );
  wind.position.set(0, 1.05, 0.44);
  wind.rotation.x = -0.52;
  const frontBumper = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.66, 0.18, 0.24)),
    shared.chromeMat
  );
  frontBumper.position.set(0, 0.4, 1.66);
  const grille = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.76, 0.24, 0.08)),
    shared.grilleMat
  );
  grille.position.set(0, 0.56, 1.62);
  bodyGroup.add(cockpitWell, wind, frontBumper, grille);

  addCockpitControls(tracker, shared, bodyGroup, 0, 0.86, 0.28, 0.86);

  const rollHoop = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.42, 0.055, 8, 16, Math.PI)),
    shared.chromeMat
  );
  rollHoop.position.set(0, 0.98, -0.64);
  bodyGroup.add(rollHoop);

  const strutGeo = tracker.trackGeo(new THREE.BoxGeometry(0.09, 0.54, 0.22));
  const lStrut = new THREE.Mesh(strutGeo, shared.chromeMat);
  lStrut.position.set(0.54, 1.12, -1.16);
  lStrut.rotation.x = -0.18;
  const rStrut = new THREE.Mesh(strutGeo, shared.chromeMat);
  rStrut.position.set(-0.54, 1.12, -1.16);
  rStrut.rotation.x = -0.18;

  const wingGeo = tracker.trackGeo(new THREE.BoxGeometry(1.78, 0.11, 0.42));
  const mainWing = new THREE.Mesh(wingGeo, trimMat);
  mainWing.position.set(0, 1.38, -1.24);
  mainWing.rotation.x = -0.14;
  mainWing.castShadow = true;

  const wingStrip = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.72, 0.04, 0.14)),
    accentMat
  );
  wingStrip.position.set(0, 1.44, -1.32);
  wingStrip.rotation.x = -0.14;

  const endPlateGeo = tracker.trackGeo(new THREE.BoxGeometry(0.07, 0.34, 0.52));
  const lEnd = new THREE.Mesh(endPlateGeo, accentMat);
  lEnd.position.set(0.9, 1.38, -1.24);
  const rEnd = new THREE.Mesh(endPlateGeo, accentMat);
  rEnd.position.set(-0.9, 1.38, -1.24);
  bodyGroup.add(lStrut, rStrut, mainWing, wingStrip, lEnd, rEnd);

  const hoodRoundel = createDecalMesh(tracker, 0.62, roundelMat, 'top');
  hoodRoundel.position.set(0, 0.92, 0.98);
  hoodRoundel.rotation.x = 0.26;
  addRearPanel(1.14, 0.5, 0.7, -1.405);
  const leftRoundel = createDecalMesh(tracker, 0.44, roundelMat, 'left');
  leftRoundel.position.set(0.89, 0.6, -0.12);
  const rightRoundel = createDecalMesh(tracker, 0.44, roundelMat, 'right');
  rightRoundel.position.set(-0.89, 0.6, -0.12);
  bodyGroup.add(hoodRoundel, leftRoundel, rightRoundel);

  addTwinExhausts(shared, bodyGroup, 0.38, 0.52, -1.44, 1.0);
  addCraftedLamps(shared, bodyGroup, 0.58, 1.6, -1.38, 0.62, 0.72);

  return {
    wheels,
    frontPivots,
    wheelRadius,
    driverPos: { x: 0, y: 1.24, z: -0.05 },
    beaconMatA,
    beaconMatB,
    rocketCoreMat,
    rearOffsetZ: -1.45,
    trackHalfSpanX: 0.94,
  };
}

/* ---------------------------------- Animal Drivers ---------------------------------- */

export function buildCraftedAnimalDriver(
  tracker: ArtResourceTracker,
  shared: KartArtShared,
  driverId: TurboDriverId,
  paint: TurboPaintDef
): BuiltDriverResult {
  const grp = new THREE.Group();
  const scarfSegments: THREE.Object3D[] = [];

  let faceMat = shared.faceMats.get(driverId);
  if (!faceMat) {
    faceMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: createAnimalFaceTexture(tracker, driverId),
        roughness: 0.46,
      })
    );
    shared.faceMats.set(driverId, faceMat);
  }

  const jacketMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: paint.trim,
      roughness: 0.48,
    })
  );
  const scarfColors: Record<TurboDriverId, string> = {
    dino: '#FF5A5A',
    bunny: '#3FA9FF',
    fox: '#FFD23F',
    bear: '#D93832',
    panda: '#3DDC97',
    cat: '#9B6BFF',
  };
  const scarfMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: scarfColors[driverId],
      roughness: 0.55,
    })
  );

  const torso = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.42, 14)),
    jacketMat
  );
  torso.position.set(0, -0.46, -0.02);
  torso.castShadow = true;

  const collar = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.26, 0.065, 8, 16)),
    shared.whiteMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, -0.28, -0.01);

  const armGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8));
  for (const s of [-1, 1] as const) {
    const arm = new THREE.Mesh(armGeo, jacketMat);
    arm.position.set(s * 0.31, -0.4, 0.16);
    arm.rotation.x = 1.15;
    arm.rotation.z = -s * 0.28;
    grp.add(arm);
  }
  grp.add(torso, collar);

  const scarfNeck = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.078, 8, 16)),
    scarfMat
  );
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.set(0, -0.26, -0.02);
  grp.add(scarfNeck);

  let parentTail: THREE.Object3D = grp;
  const segWidths = [0.3, 0.27, 0.23];
  const segLens = [0.34, 0.32, 0.3];
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    if (i === 0) pivot.position.set(0.08, -0.13, -0.4);
    else pivot.position.z = -segLens[i - 1] * 0.94;
    const seg = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(segWidths[i], 0.05, segLens[i])),
      scarfMat
    );
    seg.position.z = -segLens[i] * 0.47;
    pivot.add(seg);
    parentTail.add(pivot);
    scarfSegments.push(pivot);
    parentTail = pivot;
  }

  const head = new THREE.Mesh(shared.driverHeadGeo, faceMat);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  grp.add(head);

  // Goggles pushed up on the brow: from the chase camera the head keeps its animal colours.
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.022, 6, 28), shared.leatherMat);
  strap.scale.z = 2.2;
  strap.rotation.x = Math.PI / 2 - 0.34;
  strap.position.set(0, 0.12, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.05), shared.brassMat);
  buckle.position.set(0, -0.04, -0.45);
  buckle.rotation.x = -0.3;
  grp.add(strap, buckle);

  const goggleRimGeo = new THREE.TorusGeometry(0.13, 0.034, 8, 18);
  const goggleLensGeo = new THREE.SphereGeometry(0.12, 12, 8);
  for (const s of [-1, 1] as const) {
    const goggle = new THREE.Group();
    const lens = new THREE.Mesh(goggleLensGeo, shared.goggleGlassMat);
    lens.scale.z = 0.4;
    goggle.add(new THREE.Mesh(goggleRimGeo, shared.brassMat), lens);
    goggle.position.set(s * 0.16, 0.32, 0.36);
    goggle.rotation.set(-0.62, s * 0.3, 0);
    grp.add(goggle);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), shared.brassMat);
  bridge.position.set(0, 0.32, 0.4);
  grp.add(bridge);

  if (driverId === 'dino') {
    const greenMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#55C95A', roughness: 0.42 })
    );
    const spikeMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFD23F', roughness: 0.3 })
    );
    const snout = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
      greenMat
    );
    snout.scale.set(1.12, 0.72, 1.15);
    snout.position.set(0, -0.06, 0.36);
    grp.add(snout);

    const spikeGeo = new THREE.ConeGeometry(0.15, 0.34, 10);
    for (let i = 0; i < 5; i++) {
      const lean = 0.35 - i * 0.52;
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.scale.setScalar([0.8, 1, 1.05, 0.95, 0.75][i]);
      spike.position.set(0, Math.cos(lean) * 0.52, Math.sin(lean) * 0.52);
      spike.rotation.x = lean;
      grp.add(spike);
    }
  } else if (driverId === 'bunny') {
    const furMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFF6F8', roughness: 0.48 })
    );
    const pinkMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFA3C7', roughness: 0.42 })
    );
    const earGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.12, 0.56, 8, 12));
    const innerGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.065, 0.42, 6, 8));
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(s * 0.24, 0.74, -0.06);
      ear.rotation.z = -s * 0.2;
      ear.rotation.x = -0.2;
      ear.castShadow = true;
      const inner = new THREE.Mesh(innerGeo, pinkMat);
      inner.position.set(s * 0.24, 0.74, 0.01);
      inner.rotation.z = -s * 0.2;
      inner.rotation.x = -0.2;
      grp.add(ear, inner);
    }
  } else if (driverId === 'fox') {
    const orangeMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#F57F2D', roughness: 0.42 })
    );
    const creamMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFF6EA', roughness: 0.46 })
    );
    const snout = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.2, 0.36, 12)),
      creamMat
    );
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.08, 0.46);
    const nose = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.06, 8, 6)),
      shared.darkRubberMat
    );
    nose.position.set(0, -0.08, 0.64);
    grp.add(snout, nose);

    const earGeo = tracker.trackGeo(new THREE.ConeGeometry(0.18, 0.48, 8));
    const innerGeo = tracker.trackGeo(new THREE.ConeGeometry(0.1, 0.3, 8));
    const tipGeo = tracker.trackGeo(new THREE.ConeGeometry(0.095, 0.17, 8));
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, orangeMat);
      ear.position.set(s * 0.3, 0.56, -0.04);
      ear.rotation.z = -s * 0.3;
      const inner = new THREE.Mesh(innerGeo, creamMat);
      inner.position.set(s * 0.29, 0.53, 0.05);
      inner.rotation.z = -s * 0.3;
      const tip = new THREE.Mesh(tipGeo, shared.darkRubberMat);
      tip.position.set(s * 0.36, 0.72, -0.04);
      tip.rotation.z = -s * 0.3;
      grp.add(ear, inner, tip);
    }
  } else if (driverId === 'bear') {
    const brownMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#AD6B3B', roughness: 0.5 })
    );
    const tanMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#F0CFA3', roughness: 0.48 })
    );
    const muzzle = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.18, 12, 10)),
      tanMat
    );
    muzzle.scale.set(1.15, 0.85, 0.9);
    muzzle.position.set(0, -0.08, 0.4);
    grp.add(muzzle);

    const earGeo = tracker.trackGeo(new THREE.SphereGeometry(0.19, 12, 10));
    const innerGeo = tracker.trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, brownMat);
      ear.scale.set(1, 1, 0.65);
      ear.position.set(s * 0.38, 0.44, -0.03);
      const inner = new THREE.Mesh(innerGeo, tanMat);
      inner.scale.set(1, 1, 0.5);
      inner.position.set(s * 0.38, 0.44, 0.05);
      grp.add(ear, inner);
    }
  } else if (driverId === 'panda') {
    const earGeo = tracker.trackGeo(new THREE.SphereGeometry(0.2, 12, 10));
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, shared.darkRubberMat);
      ear.scale.set(1, 1, 0.68);
      ear.position.set(s * 0.38, 0.44, -0.03);
      grp.add(ear);
    }
  } else {
    // 'cat'
    const peachMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFCA82', roughness: 0.45 })
    );
    const pinkMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#FF9EB5', roughness: 0.4 })
    );
    const earGeo = tracker.trackGeo(new THREE.ConeGeometry(0.17, 0.42, 8));
    const innerGeo = tracker.trackGeo(new THREE.ConeGeometry(0.095, 0.26, 8));
    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, peachMat);
      ear.position.set(s * 0.29, 0.54, -0.03);
      ear.rotation.z = -s * 0.26;
      const inner = new THREE.Mesh(innerGeo, pinkMat);
      inner.position.set(s * 0.29, 0.52, 0.04);
      inner.rotation.z = -s * 0.26;
      grp.add(ear, inner);
    }
  }

  return { group: grp, scarfSegments };
}
