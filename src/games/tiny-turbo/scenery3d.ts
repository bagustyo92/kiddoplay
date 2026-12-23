import * as THREE from 'three';
import { sampleTrackAt, toWorld } from './engine';
import { type ToyFinishes, bakeStatic, instanceStatic } from './meshBatch';
import type {
  TurboRaceState,
  TurboTrack,
  TurboTrackSample,
  TurboWorldTheme,
} from './types';
import {
  type ArtResourceTracker,
  createBalloonGoreTexture,
  createCheckeredTexture,
  createFoliageTexture,
  createGantryBannerTexture,
  createPlanetTexture,
  createLollipopSwirlTexture,
  createNumberRoundelTexture,
  createStripeTexture,
  createUmbrellaTexture,
  createWickerTexture,
  createWoodBarkTexture,
  seeded,
} from './textures3d';

export interface AnimatedSceneryItem {
  obj: THREE.Object3D;
  kind: 'balloon' | 'seagull' | 'neon_ring' | 'neon_crystal' | 'planet';
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

export interface PennantString {
  mesh: THREE.InstancedMesh;
  anchors: THREE.Vector3[];
}

interface StartFinishHandles {
  startLightMats: THREE.MeshStandardMaterial[];
  startRingMats: THREE.MeshBasicMaterial[];
  finishFlags: THREE.Object3D[];
  lampMat: THREE.MeshStandardMaterial;
  bunting: PennantString[];
}

interface WorldSceneryHandles {
  animatedScenery: AnimatedSceneryItem[];
  roadsideFlags: THREE.Object3D[];
  lampMat: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
}

export function orientToTrack(obj: THREE.Object3D, sample: TurboTrackSample): void {
  obj.rotation.order = 'YXZ';
  obj.rotation.y = sample.yaw;
  obj.rotation.x = -sample.pitch;
  obj.rotation.z = sample.bank;
}

function buildTrussTower(
  tracker: ArtResourceTracker,
  height: number,
  width: number,
  steelMat: THREE.Material,
  accentMat: THREE.Material,
  plinthMat: THREE.Material,
  tireRedMat: THREE.Material,
  tireWhiteMat: THREE.Material,
  addTireGuards: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const half = width * 0.42;

  const plinth = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.42, 0.72, width + 0.42)),
    plinthMat
  );
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  grp.add(plinth);

  const collar = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.48, 0.2, width + 0.48)),
    accentMat
  );
  collar.position.y = 0.66;
  grp.add(collar);

  const postGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.085, 0.095, height, 8));
  const corners: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(postGeo, steelMat);
    post.position.set(cx, 0.72 + height * 0.5, cz);
    post.castShadow = true;
    grp.add(post);
  }

  const bayCount = Math.max(3, Math.round(height / 1.45));
  const bayH = height / bayCount;
  const strutLen = Math.hypot(width * 0.84, bayH);
  const hBarGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, width * 0.84, 6));
  const diagGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.048, 0.048, strutLen, 6));
  const tilt = Math.atan2(width * 0.84, bayH);

  for (let b = 0; b <= bayCount; b++) {
    const y = 0.72 + b * bayH;
    for (const sz of [-half, half]) {
      const hBar = new THREE.Mesh(hBarGeo, steelMat);
      hBar.rotation.z = Math.PI / 2;
      hBar.position.set(0, y, sz);
      grp.add(hBar);
    }
    for (const sx of [-half, half]) {
      const sBar = new THREE.Mesh(hBarGeo, steelMat);
      sBar.rotation.x = Math.PI / 2;
      sBar.position.set(sx, y, 0);
      grp.add(sBar);
    }
    if (b < bayCount) {
      const midY = y + bayH * 0.5;
      const dir = b % 2 === 0 ? 1 : -1;
      for (const sz of [-half, half]) {
        const diag = new THREE.Mesh(diagGeo, accentMat);
        diag.position.set(0, midY, sz);
        diag.rotation.z = dir * tilt;
        grp.add(diag);
      }
      for (const sx of [-half, half]) {
        const diag = new THREE.Mesh(diagGeo, steelMat);
        diag.position.set(sx, midY, 0);
        diag.rotation.x = -dir * tilt;
        grp.add(diag);
      }
    }
  }

  if (addTireGuards) {
    const tireGeo = tracker.trackGeo(new THREE.TorusGeometry(0.32, 0.14, 8, 14));
    tireGeo.rotateX(Math.PI / 2);
    for (let t = 0; t < 2; t++) {
      const tire = new THREE.Mesh(tireGeo, t % 2 === 0 ? tireRedMat : tireWhiteMat);
      tire.position.set(0, 0.16 + t * 0.27, -(width * 0.5 + 0.44));
      grp.add(tire);
    }
  }

  return grp;
}

const PENNANT_COLORS = ['#E03A32', '#FFC72C', '#2B8BC6', '#3DDC97', '#FFFFFF'];
const pennantDummy = new THREE.Object3D();

function addPennantBunting(
  tracker: ArtResourceTracker,
  finishes: ToyFinishes,
  parent: THREE.Group,
  spanHalfX: number,
  yTop: number,
  zOffset: number,
  sag: number,
  count: number
): PennantString {
  const ropeAt = (t: number) =>
    new THREE.Vector3(-spanHalfX + spanHalfX * 2 * t, yTop - Math.sin(t * Math.PI) * sag, zOffset);
  const rope = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => ropeAt(i / 12)));
  parent.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(rope, 14, 0.032, 5, false),
      tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FAF8F0', roughness: 0.6 }))
    )
  );

  // Two back-to-back triangles, so the flags need no double-sided shader of their own.
  const flag = new THREE.BufferGeometry();
  flag.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.3, 0, 0, 0, -0.72, 0, 0.3, 0, 0, 0.3, 0, 0, 0, -0.72, 0, -0.3, 0, 0],
      3
    )
  );
  flag.computeVertexNormals();
  const mesh = tracker.trackInstanced(
    new THREE.InstancedMesh(tracker.trackGeo(flag), finishes.instanced.matte, count)
  );
  const anchors = Array.from({ length: count }, (_, i) => ropeAt((i + 0.5) / count));
  const color = new THREE.Color();
  anchors.forEach((_, i) => mesh.setColorAt(i, color.set(PENNANT_COLORS[i % PENNANT_COLORS.length])));
  parent.add(mesh);
  const bunting = { mesh, anchors };
  swayPennants(bunting, 0);
  mesh.computeBoundingSphere();
  return bunting;
}

/** Runs a breeze along the string; `t` = 0 is the rest pose. */
export function swayPennants({ mesh, anchors }: PennantString, t: number): void {
  anchors.forEach((anchor, i) => {
    pennantDummy.position.copy(anchor);
    pennantDummy.rotation.set(t === 0 ? 0 : 0.12 + Math.sin(t * 4.6 - i * 0.7) * 0.3, 0, 0);
    pennantDummy.updateMatrix();
    mesh.setMatrixAt(i, pennantDummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/* ---------------------------------- Start & Finish Gantries ---------------------------------- */

export function buildCraftedStartAndFinish(params: {
  tracker: ArtResourceTracker;
  scene: THREE.Scene;
  track: TurboTrack;
  state: TurboRaceState;
  theme: TurboWorldTheme;
  finishes: ToyFinishes;
  addTrackRoadOverlay: (sStart: number, sEnd: number, mat: THREE.Material, lift: number) => void;
}): StartFinishHandles {
  const {
    tracker,
    scene,
    track,
    state,
    theme,
    finishes,
    addTrackRoadOverlay,
  } = params;

  const startLightMats: THREE.MeshStandardMaterial[] = [];
  const startRingMats: THREE.MeshBasicMaterial[] = [];
  const finishFlags: THREE.Object3D[] = [];

  const steelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#EFF2F7', roughness: 0.34, metalness: 0.32 })
  );
  const darkMetalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#242934', roughness: 0.44, metalness: 0.25 })
  );
  const chromeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#EDF2FA', roughness: 0.18, metalness: 0.65 })
  );
  const accentMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: theme.curbA, roughness: 0.34 })
  );
  const plinthMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#D6D9DF', roughness: 0.72 })
  );
  const tireRedMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#D93832', roughness: 0.68 })
  );
  const tireWhiteMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.68 })
  );
  const goldMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFD93D',
      emissive: '#FF9F1C',
      emissiveIntensity: 0.36,
      roughness: 0.24,
      metalness: 0.42,
    })
  );

  const startLineS = state.startS + 13.5;
  const startLineTex = createCheckeredTexture(tracker, 12, 2, '#22262E');
  const startLineMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: startLineTex, roughness: 0.42 })
  );
  addTrackRoadOverlay(startLineS - 1.25, startLineS + 1.25, startLineMat, 0.045);

  const gridMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.78 })
  );
  const grid = new THREE.Group();
  const allStartRacers = [state.player, ...state.rivals];
  for (const r of allStartRacers) {
    const smp = sampleTrackAt(track, r.s + 1.2);
    const pos = toWorld(track, r.s + 1.2, r.u, 0.04);
    const boxGrp = new THREE.Group();
    boxGrp.position.set(pos.x, pos.y, pos.z);
    orientToTrack(boxGrp, smp);
    const barFront = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(2.2 * r.scale, 0.26)),
      gridMat
    );
    barFront.rotation.x = -Math.PI / 2;
    barFront.position.z = 0.6;
    const barLeft = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(0.22, 1.4)),
      gridMat
    );
    barLeft.rotation.x = -Math.PI / 2;
    barLeft.position.set(1.0 * r.scale, 0, -0.05);
    const barRight = barLeft.clone();
    barRight.position.set(-1.0 * r.scale, 0, -0.05);
    boxGrp.add(barFront, barLeft, barRight);
    grid.add(boxGrp);
  }
  bakeStatic(grid, tracker, finishes);
  scene.add(grid);

  const startSmp = sampleTrackAt(track, startLineS);
  const startPos = toWorld(track, startLineS, 0, 0);
  const startArch = new THREE.Group();
  startArch.position.set(startPos.x, startPos.y, startPos.z);
  orientToTrack(startArch, startSmp);

  const startSpan = startSmp.halfWidth + 1.35;
  const towerH = 6.4;

  const lTower = buildTrussTower(
    tracker, towerH, 1.05, steelMat, accentMat, plinthMat, tireRedMat, tireWhiteMat, true
  );
  lTower.position.set(startSpan, 0, 0);
  const rTower = buildTrussTower(
    tracker, towerH, 1.05, steelMat, accentMat, plinthMat, tireRedMat, tireWhiteMat, true
  );
  rTower.position.set(-startSpan, 0, 0);
  startArch.add(lTower, rTower);

  const startBannerTex = createGantryBannerTexture(tracker, PADDOCK_ACCENT[theme.sceneryKind], false);
  const startBannerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: startBannerTex,
      roughness: 0.34,
      emissive: '#FFFFFF',
      emissiveMap: startBannerTex,
      emissiveIntensity: 0.3,
    })
  );
  const bridgeW = startSpan * 2 + 1.6;
  const bannerBox = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(bridgeW, 1.85, 0.92)),
    startBannerMat
  );
  bannerBox.position.set(0, 8.15, 0);
  bannerBox.castShadow = true;

  const railGeo = tracker.trackGeo(new THREE.BoxGeometry(bridgeW + 0.35, 0.22, 1.12));
  const botRail = new THREE.Mesh(railGeo, goldMat);
  botRail.position.set(0, 7.16, 0);
  const topRail = new THREE.Mesh(railGeo, goldMat);
  topRail.position.set(0, 9.14, 0);
  startArch.add(bannerBox, botRail, topRail);

  const crestTex = createNumberRoundelTexture(tracker, 'GO', PADDOCK_ACCENT[theme.sceneryKind], true);
  const crestMat = finishes.gloss(
    tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: crestTex,
      transparent: true,
      alphaTest: 0.18,
      roughness: 0.28,
    })
    )
  );
  const plaqueGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 0.14, 20));
  plaqueGeo.rotateX(Math.PI / 2);
  const decalGeo = tracker.trackGeo(new THREE.PlaneGeometry(1.42, 1.42));
  decalGeo.rotateY(Math.PI);
  for (const s of [-1, 1] as const) {
    const plaque = new THREE.Mesh(plaqueGeo, steelMat);
    plaque.position.set(s * startSpan, 5.4, -0.58);
    const decal = new THREE.Mesh(decalGeo, crestMat);
    decal.position.set(s * startSpan, 5.4, -0.66);
    startArch.add(plaque, decal);
  }

  const floodLampMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF9DF',
      emissive: '#FFE285',
      roughness: 0.16,
    })
  );

  const lampHousingGeo = tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.56, 0.42));
  const lampLensGeo = tracker.trackGeo(new THREE.PlaneGeometry(0.98, 0.4));
  lampLensGeo.rotateY(Math.PI);
  for (const s of [-1, 1] as const) {
    const pod = new THREE.Group();
    const housing = new THREE.Mesh(lampHousingGeo, darkMetalMat);
    const lens = new THREE.Mesh(lampLensGeo, floodLampMat);
    lens.position.z = -0.22;
    const stem = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8)),
      steelMat
    );
    stem.position.y = -0.48;
    pod.add(housing, lens, stem);
    pod.position.set(s * (startSpan * 0.72), 9.75, -0.15);
    pod.rotation.x = 0.25;
    startArch.add(pod);
  }

  const startBunting = addPennantBunting(tracker, finishes, startArch, startSpan - 0.5, 7.05, -0.22, 0.58, 15);

  const podGroup = new THREE.Group();
  podGroup.position.set(0, 6.22, -0.28);

  const housing = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(5.15, 1.52, 0.92)),
    tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#7286B4', roughness: 0.4 }))
  );
  housing.castShadow = true;
  const housingTrim = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(5.26, 0.14, 0.98)),
    chromeMat
  );
  housingTrim.position.y = 0.75;
  const housingBot = housingTrim.clone();
  housingBot.position.y = -0.75;
  const housingEndGeo = tracker.trackGeo(new THREE.BoxGeometry(0.14, 1.5, 0.98));
  for (const sx of [-2.56, 2.56]) {
    const end = new THREE.Mesh(housingEndGeo, chromeMat);
    end.position.x = sx;
    podGroup.add(end);
  }

  for (const sx of [-1.8, 1.8]) {
    const strut = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8)),
      steelMat
    );
    strut.position.set(sx, 0.92, 0.1);
    podGroup.add(strut);
  }
  podGroup.add(housing, housingTrim, housingBot);

  const bulbGeo = tracker.trackGeo(new THREE.SphereGeometry(0.42, 16, 12));
  const bezelGeo = tracker.trackGeo(new THREE.TorusGeometry(0.46, 0.065, 8, 20));
  // An arc of tube stretched along the track makes a visor with real thickness.
  const hoodGeo = tracker.trackGeo(new THREE.TorusGeometry(0.6, 0.05, 6, 18, Math.PI * 1.08));
  hoodGeo.rotateZ(-Math.PI * 0.04);
  hoodGeo.scale(1, 1, 6.5);
  const backplateGeo = tracker.trackGeo(new THREE.CircleGeometry(0.7, 28));
  backplateGeo.rotateY(Math.PI);
  const glowRingGeo = tracker.trackGeo(new THREE.RingGeometry(0.45, 0.62, 22));
  glowRingGeo.rotateY(Math.PI);

  const bulbOffsets = [1.5, 0, -1.5]; // left -> center -> right facing approaching camera
  const bulbColors = ['#FF3B30', '#FFD60A', '#34C759'];
  for (let i = 0; i < 3; i++) {
    const mat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#20242E',
        emissive: bulbColors[i],
        roughness: 0.14,
        toneMapped: false,
      })
    );
    startLightMats.push(mat);

    const ringMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: bulbColors[i],
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      })
    );
    startRingMats.push(ringMat);

    const bx = bulbOffsets[i];
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.scale.set(1, 1, 0.68);
    bulb.position.set(bx, 0, -0.44);

    const bezel = new THREE.Mesh(bezelGeo, chromeMat);
    bezel.position.set(bx, 0, -0.48);

    const hood = new THREE.Mesh(hoodGeo, goldMat);
    hood.position.set(bx, 0, -0.74);

    const glowRing = new THREE.Mesh(glowRingGeo, ringMat);
    glowRing.position.set(bx, 0, -0.52);

    const backplate = new THREE.Mesh(backplateGeo, darkMetalMat);
    backplate.position.set(bx, 0, -0.47);

    podGroup.add(bulb, bezel, hood, glowRing, backplate);
  }
  startArch.add(podGroup);
  bakeStatic(startArch, tracker, finishes, new Set([startBunting.mesh]));
  scene.add(startArch);

  const finSmp = sampleTrackAt(track, state.finishS);
  const finPos = toWorld(track, state.finishS, 0, 0);

  const finRoadTex = createCheckeredTexture(tracker, 14, 3, '#1A1F33');
  const finRoadMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: finRoadTex, roughness: 0.38 })
  );
  addTrackRoadOverlay(state.finishS - 1.85, state.finishS + 1.85, finRoadMat, 0.05);

  const finArch = new THREE.Group();
  finArch.position.set(finPos.x, finPos.y, finPos.z);
  orientToTrack(finArch, finSmp);

  const finSpan = finSmp.halfWidth + 1.4;
  const finLeft = buildTrussTower(
    tracker, 6.9, 1.15, steelMat, darkMetalMat, plinthMat, tireRedMat, tireWhiteMat, true
  );
  finLeft.position.set(finSpan, 0, 0);
  const finRight = buildTrussTower(
    tracker, 6.9, 1.15, steelMat, darkMetalMat, plinthMat, tireRedMat, tireWhiteMat, true
  );
  finRight.position.set(-finSpan, 0, 0);
  finArch.add(finLeft, finRight);

  const finBannerTex = createGantryBannerTexture(tracker, '#1C2230', true);
  const finBannerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: finBannerTex,
      roughness: 0.3,
      emissive: '#FFFFFF',
      emissiveMap: finBannerTex,
      emissiveIntensity: 0.3,
    })
  );
  const finBanner = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(finSpan * 2 + 1.8, 2.3, 1.08)),
    finBannerMat
  );
  finBanner.position.set(0, 8.9, 0);
  finBanner.castShadow = true;

  const trimBar = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(finSpan * 2 + 2.2, 0.34, 1.26)),
    goldMat
  );
  trimBar.position.set(0, 7.68, 0);
  const topTrimBar = trimBar.clone();
  topTrimBar.position.set(0, 10.12, 0);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 1.62 : 0.74;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(px, py);
    else starShape.lineTo(px, py);
  }
  starShape.closePath();
  const starEmblemGeo = tracker.trackGeo(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.12,
      bevelSegments: 2,
    })
  );
  starEmblemGeo.center();
  const starEmblem = new THREE.Mesh(starEmblemGeo, goldMat);
  starEmblem.position.set(0, 11.65, 0);

  const finishBunting = addPennantBunting(tracker, finishes, finArch, finSpan - 0.5, 7.55, -0.25, 0.65, 16);

  const flagTex = createCheckeredTexture(tracker, 6, 4, '#1A1F33');
  const flagMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.35 })
  );
  const flagGeo = tracker.trackGeo(new THREE.BoxGeometry(2.7, 1.62, 0.1));
  const poleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.8, 8));
  const finialGeo = tracker.trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  for (const side of [-1, 1] as const) {
    const pole = new THREE.Mesh(poleGeo, goldMat);
    pole.position.set(side * (finSpan + 0.12), 11.1, 0);
    const finial = new THREE.Mesh(finialGeo, goldMat);
    finial.position.set(side * (finSpan + 0.12), 13.05, 0);
    finArch.add(pole, finial);

    const flagPivot = new THREE.Group();
    flagPivot.position.set(side * (finSpan + 0.12), 12.0, 0);
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(side * 1.4, 0, 0);
    flagPivot.add(flag);
    finArch.add(flagPivot);
    finishFlags.push(flagPivot);
  }

  finArch.add(finBanner, trimBar, topTrimBar, starEmblem);
  bakeStatic(finArch, tracker, finishes, new Set([finishBunting.mesh, ...finishFlags]));
  scene.add(finArch);

  return {
    startLightMats,
    startRingMats,
    finishFlags,
    lampMat: floodLampMat,
    bunting: [startBunting, finishBunting],
  };
}

/** Curb colours are too pale in some worlds to carry banners and flags. */
const PADDOCK_ACCENT: Record<TurboWorldTheme['sceneryKind'], string> = {
  hills: '#E0352F',
  beach: '#1F86D1',
  candy: '#EA3F92',
  neon: '#7A35E8',
};

/** Course distance covered by one instancing chunk; the camera sees about three at once. */
const CHUNK_LENGTH = 210;

/* ---------------------------------- World Scenery ---------------------------------- */

export function buildCraftedWorldScenery(params: {
  tracker: ArtResourceTracker;
  scene: THREE.Scene;
  track: TurboTrack;
  theme: TurboWorldTheme;
  minTrackY: number;
  finishes: ToyFinishes;
  isClearOfTrack: (wx: number, wz: number, clearance: number) => boolean;
}): WorldSceneryHandles {
  const {
    tracker,
    scene,
    track,
    theme,
    minTrackY,
    finishes,
    isClearOfTrack,
  } = params;

  const animatedScenery: AnimatedSceneryItem[] = [];
  const roadsideFlags: THREE.Object3D[] = [];
  const statics: Array<{ root: THREE.Object3D; chunk: number }> = [];
  const place = (root: THREE.Object3D, s: number) =>
    statics.push({ root, chunk: Math.floor(s / CHUNK_LENGTH) });

  const groundY = minTrackY - 5.2;
  const kind = theme.sceneryKind;
  const palette = theme.sceneryColors;

  const sphereGeo = tracker.trackGeo(new THREE.SphereGeometry(1, 14, 10));
  const puffGeo = tracker.trackGeo(new THREE.SphereGeometry(1, 12, 7));
  const hillGeo = tracker.trackGeo(
    new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)
  );
  const barkTex = createWoodBarkTexture(tracker);
  const trunkMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.85 })
  );
  const stickMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.36 })
  );
  const darkMetalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#46536E', roughness: 0.45 })
  );
  const tireRedMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#D93832', roughness: 0.68 })
  );
  const tireWhiteMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.68 })
  );
  const lampBulbMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF9DE',
      emissive: '#FFD666',
      roughness: 0.2,
    })
  );

  const cloudMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: kind === 'candy' ? '#FFF0F8' : '#FFFFFF',
      emissive: kind === 'candy' ? '#FFD6EB' : '#DCEEFF',
      emissiveIntensity: 0.2,
      roughness: 0.88,
    })
  );

  const tireWallGeo = tracker.trackGeo(new THREE.TorusGeometry(0.46, 0.22, 6, 12));
  tireWallGeo.rotateX(Math.PI / 2);
  const flagPoleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 4.6, 8));
  const flagFinialGeo = tracker.trackGeo(new THREE.SphereGeometry(0.14, 8, 6));
  const flagBannerGeo = tracker.trackGeo(new THREE.BoxGeometry(1.45, 0.92, 0.06));
  const checkFlagMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: createCheckeredTexture(tracker, 6, 4, '#202533'),
      roughness: 0.4,
    })
  );
  const accentFlagMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: PADDOCK_ACCENT[kind], roughness: 0.4 })
  );
  const goldFlagMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFC72C', roughness: 0.36 })
  );
  const lampPostGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 5.2, 8));
  const lampGlobeGeo = tracker.trackGeo(new THREE.SphereGeometry(0.36, 12, 8));
  const lampCapGeo = tracker.trackGeo(new THREE.ConeGeometry(0.48, 0.26, 10));

  const hillMats =
    kind === 'hills'
      ? [
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createFoliageTexture(tracker, '#8CE062', '#64C247', '#489E35'),
              roughness: 0.82,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createFoliageTexture(tracker, '#77D458', '#52B13A', '#3D8C2B'),
              roughness: 0.84,
            })
          ),
        ]
      : [];

  const leafCrownMats =
    kind === 'hills'
      ? [
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createFoliageTexture(tracker, '#8FE668', '#4FC448', '#2E8B32'),
              roughness: 0.64,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createFoliageTexture(tracker, '#A3EC6A', '#6DD44E', '#3E9B34'),
              roughness: 0.64,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createFoliageTexture(tracker, '#60C764', '#389E44', '#236E2E'),
              roughness: 0.66,
            })
          ),
        ]
      : [];

  const treeTrunkGeo =
    kind === 'hills' ? tracker.trackGeo(new THREE.CylinderGeometry(0.28, 0.56, 3.8, 10)) : null;
  const pineTierGeo =
    kind === 'hills' ? tracker.trackGeo(new THREE.ConeGeometry(2.15, 2.8, 11)) : null;

  let balloonEnvGeo: THREE.LatheGeometry | null = null;
  let balloonEnvMats: THREE.MeshStandardMaterial[] = [];
  let wickerMat: THREE.MeshStandardMaterial | null = null;
  let balloonBasketGeo: THREE.CylinderGeometry | null = null;
  let balloonRopeGeo: THREE.CylinderGeometry | null = null;
  let burnerGlowMat: THREE.MeshBasicMaterial | null = null;
  let burnerGeo: THREE.SphereGeometry | null = null;
  let tentRoofMats: THREE.MeshStandardMaterial[] = [];
  let tentRoofGeo: THREE.ConeGeometry | null = null;
  let tentPoleGeo: THREE.CylinderGeometry | null = null;

  if (kind === 'hills') {
    const bPts = [
      new THREE.Vector2(0.55, -2.55),
      new THREE.Vector2(0.88, -2.1),
      new THREE.Vector2(1.65, -1.2),
      new THREE.Vector2(2.38, 0.0),
      new THREE.Vector2(2.5, 1.05),
      new THREE.Vector2(2.05, 2.05),
      new THREE.Vector2(1.12, 2.75),
      new THREE.Vector2(0.0, 3.0),
    ];
    balloonEnvGeo = tracker.trackGeo(new THREE.LatheGeometry(bPts, 20));
    balloonEnvMats = [
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createBalloonGoreTexture(tracker, '#E84A3C', '#FFFDF4', '#FFC72C'),
          roughness: 0.36,
        })
      ),
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createBalloonGoreTexture(tracker, '#2F9CE8', '#FFE159', '#E84A3C'),
          roughness: 0.36,
        })
      ),
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createBalloonGoreTexture(tracker, '#3DDC97', '#FFFDF4', '#FF7EB6'),
          roughness: 0.36,
        })
      ),
    ];
    wickerMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ map: createWickerTexture(tracker), roughness: 0.78 })
    );
    balloonBasketGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.68, 0.56, 0.92, 10));
    balloonRopeGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.5, 6));
    burnerGlowMat = tracker.trackMat(new THREE.MeshBasicMaterial({ color: '#FFB833' }));
    burnerGeo = tracker.trackGeo(new THREE.SphereGeometry(0.32, 10, 8));
    tentRoofGeo = tracker.trackGeo(new THREE.ConeGeometry(2.6, 1.35, 4, 6));
    tentPoleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6));
    tentRoofMats = [
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createUmbrellaTexture(tracker, '#D93832', '#FFFFFF', 2.5),
          roughness: 0.45,
        })
      ),
      tracker.trackMat(
        new THREE.MeshStandardMaterial({
          map: createUmbrellaTexture(tracker, '#2B8BC6', '#FFFFFF', 2.5),
          roughness: 0.45,
        })
      ),
    ];
  }

  const sandMat =
    kind === 'beach'
      ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FCE0A2', roughness: 0.86 }))
      : null;
  const frondMat =
    kind === 'beach'
      ? tracker.trackMat(
          new THREE.MeshStandardMaterial({
            map: createFoliageTexture(tracker, '#54D668', '#2EB34D', '#1F7D36'),
            roughness: 0.55,
          })
        )
      : null;
  const coconutMat =
    kind === 'beach'
      ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#6E4222', roughness: 0.75 }))
      : null;
  const umbrellaMats =
    kind === 'beach'
      ? [
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createUmbrellaTexture(tracker, '#FF5A5A', '#FFFFFF'),
              roughness: 0.4,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createUmbrellaTexture(tracker, '#2B9CE8', '#FFD93D'),
              roughness: 0.4,
            })
          ),
        ]
      : [];
  const palmSegGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 1.5, 10)) : null;
  const frondInnerGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.BoxGeometry(0.68, 0.1, 2.0)) : null;
  const frondTipGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.BoxGeometry(0.46, 0.08, 1.7)) : null;
  const umbPoleGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8)) : null;
  const umbCanopyGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.ConeGeometry(2.25, 0.92, 12)) : null;
  const gullBodyGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.CapsuleGeometry(0.18, 0.65, 6, 8)) : null;
  if (gullBodyGeo) gullBodyGeo.rotateX(Math.PI / 2);
  const gullWingGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.BoxGeometry(1.55, 0.09, 0.38)) : null;
  const gullBeakGeo =
    kind === 'beach' ? tracker.trackGeo(new THREE.ConeGeometry(0.09, 0.35, 6)) : null;
  if (gullBeakGeo) gullBeakGeo.rotateX(Math.PI / 2);
  const beakMat =
    kind === 'beach'
      ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FF9A2E', roughness: 0.4 }))
      : null;

  const candySwirlMats =
    kind === 'candy'
      ? [
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createLollipopSwirlTexture(tracker, '#FF5AA5', '#FFFFFF'),
              roughness: 0.22,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createLollipopSwirlTexture(tracker, '#5CF2FF', '#FFFFFF'),
              roughness: 0.22,
            })
          ),
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: createLollipopSwirlTexture(tracker, '#FFD23F', '#FFFFFF'),
              roughness: 0.22,
            })
          ),
        ]
      : [];
  const donutDoughMat =
    kind === 'candy'
      ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#E8B26A', roughness: 0.55 }))
      : null;
  const donutGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.TorusGeometry(2.6, 1.05, 14, 24)) : null;
  const lolliDiskGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.CylinderGeometry(2.45, 2.45, 0.62, 22)) : null;
  const candyFrostMats =
    kind === 'candy'
      ? [
          tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FF66B2', roughness: 0.24 })),
          tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#6BEFFF', roughness: 0.24 })),
          tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FFE066', roughness: 0.24 })),
        ]
      : [];
  const cupcakeWrapperGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.CylinderGeometry(4.4, 3.3, 3.6, 16)) : null;
  const cupcakeWrapperMat =
    kind === 'candy'
      ? tracker.trackMat(
          new THREE.MeshStandardMaterial({
            map: createStripeTexture(tracker, '#FFB3D8', '#FFF2F8'),
            roughness: 0.52,
          })
        )
      : null;
  const cherryMat =
    kind === 'candy'
      ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: '#FF2E55', roughness: 0.18 }))
      : null;
  const lolliStickGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 7.6, 10)) : null;
  const lolliRibbonGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.TorusGeometry(0.42, 0.14, 8, 12)) : null;
  const donutSprinkleGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.CapsuleGeometry(0.14, 0.34, 4, 6)) : null;
  const caneStemGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 7.2, 12)) : null;
  const caneHookGeo =
    kind === 'candy' ? tracker.trackGeo(new THREE.TorusGeometry(1.38, 0.46, 10, 18, Math.PI)) : null;
  let caneMat: THREE.MeshStandardMaterial | null = null;
  if (kind === 'candy') {
    const caneTex = createStripeTexture(tracker, '#FF4D6D', '#FFFFFF');
    caneTex.repeat.set(1, 5);
    caneMat = tracker.trackMat(new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.26 }));
  }

  const neonRingGeo =
    kind === 'neon' ? tracker.trackGeo(new THREE.TorusGeometry(4.4, 0.26, 6, 26)) : null;
  const neonInnerRingGeo =
    kind === 'neon' ? tracker.trackGeo(new THREE.TorusGeometry(3.3, 0.14, 5, 22)) : null;
  const neonCrystalGeo =
    kind === 'neon' ? tracker.trackGeo(new THREE.OctahedronGeometry(2.4, 0)) : null;
  const planetRingGeo =
    kind === 'neon' ? tracker.trackGeo(new THREE.TorusGeometry(4.2, 0.28, 5, 26)) : null;
  const neonMats =
    kind === 'neon'
      ? palette.map((col) =>
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.82,
              roughness: 0.22,
            })
          )
        )
      : [];

  const planetGeo =
    kind === 'neon' ? tracker.trackGeo(new THREE.SphereGeometry(1, 20, 12)) : null;
  const planetMats =
    kind === 'neon'
      ? palette.map((col, i) => {
          const skin = createPlanetTexture(tracker, col, palette[(i + 2) % palette.length]);
          return tracker.trackMat(
            new THREE.MeshStandardMaterial({
              map: skin,
              emissive: '#FFFFFF',
              emissiveMap: skin,
              emissiveIntensity: 0.32,
              roughness: 0.5,
            })
          );
        })
      : [];
  const crystalMats =
    kind === 'neon'
      ? palette.map((col) =>
          tracker.trackMat(
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.28,
              roughness: 0.2,
            })
          )
        )
      : [];

  // Drifting props repeat a few looks, so each look is baked once and cloned.
  const looks = new Map<string, THREE.Group>();
  const cloneLook = (key: string, build: (look: THREE.Group) => void): THREE.Group => {
    let look = looks.get(key);
    if (!look) {
      look = new THREE.Group();
      build(look);
      bakeStatic(look, tracker, finishes);
      looks.set(key, look);
    }
    return look.clone();
  };

  const addFluffyCloud = (s: number, x: number, y: number, z: number, scale: number) => {
    const cloud = new THREE.Group();
    const puffs: Array<[number, number, number, number]> = [
      [0, 0, 0, 2.35],
      [-2.05, -0.35, 0.2, 1.7],
      [2.05, -0.28, -0.1, 1.8],
      [0.45, 0.9, 0.2, 1.55],
      [-0.85, 0.65, -0.25, 1.35],
    ];
    for (const [ox, oy, oz, r] of puffs) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(r);
      cloud.add(m);
    }
    cloud.scale.setScalar(scale);
    cloud.position.set(x, y, z);
    place(cloud, s);
  };

  /* -------------------- Trackside, along the curbs -------------------- */
  for (let s = 42; s < track.length - 40; s += 38) {
    const smp = sampleTrackAt(track, s);
    for (const side of [-1, 1] as const) {
      const seed = s * 0.53 + (side > 0 ? 7.1 : 29.3);
      const r = seeded(seed);
      const shoulderU = side * (smp.halfWidth + 2.35);
      const wp = toWorld(track, s, shoulderU, 0);
      if (!isClearOfTrack(wp.x, wp.z, 1.5)) continue;

      if (r < 0.36) {
        const grp = new THREE.Group();
        const pole = new THREE.Mesh(flagPoleGeo, stickMat);
        pole.position.y = 2.3;
        const finial = new THREE.Mesh(flagFinialGeo, goldFlagMat);
        finial.position.y = 4.65;
        const pivot = new THREE.Group();
        pivot.position.set(0, 4.05, 0);
        const fMat = r < 0.18 ? checkFlagMat : r < 0.28 ? accentFlagMat : goldFlagMat;
        const banner = new THREE.Mesh(flagBannerGeo, fMat);
        banner.position.set(-side * 0.72, 0, 0);
        pivot.add(banner);
        grp.add(pole, finial);
        const flag = new THREE.Group();
        flag.add(pivot);
        for (const part of [grp, flag]) {
          part.position.set(wp.x, wp.y, wp.z);
          orientToTrack(part, smp);
        }
        place(grp, s);
        scene.add(flag);
        roadsideFlags.push(pivot);
      } else if (r < 0.66) {
        const barrier = new THREE.Group();
        for (let k = -1; k <= 1; k++) {
          for (let h = 0; h < 2; h++) {
            const tire = new THREE.Mesh(
              tireWallGeo,
              (k + h) % 2 === 0 ? tireRedMat : tireWhiteMat
            );
            tire.position.set(0, 0.22 + h * 0.42, k * 1.05);
            barrier.add(tire);
          }
        }
        barrier.position.set(wp.x, wp.y, wp.z);
        orientToTrack(barrier, smp);
        place(barrier, s);
      } else {
        const lamp = new THREE.Group();
        const post = new THREE.Mesh(lampPostGeo, darkMetalMat);
        post.position.y = 2.6;
        const globe = new THREE.Mesh(lampGlobeGeo, lampBulbMat);
        globe.position.y = 5.35;
        const cap = new THREE.Mesh(lampCapGeo, accentFlagMat);
        cap.position.y = 5.74;
        lamp.add(post, globe, cap);
        lamp.position.set(wp.x, wp.y, wp.z);
        orientToTrack(lamp, smp);
        place(lamp, s);
      }
    }
  }

  /* -------------------- Further out, per world -------------------- */
  const stepS = 24;
  for (let s = 10; s < track.length + 30; s += stepS) {
    const smp = sampleTrackAt(track, s);
    for (const side of [-1, 1] as const) {
      const seed = s * 0.37 + (side > 0 ? 13.7 : 41.3);
      const r1 = seeded(seed);
      const r2 = seeded(seed + 5.1);
      const r3 = seeded(seed + 9.7);

      const lat = side * (smp.halfWidth + 10.2 + r1 * 25);
      const wp = toWorld(track, s, lat, 0);
      if (!isClearOfTrack(wp.x, wp.z, 6.4)) continue;

      if (kind === 'hills') {
        if (r2 < 0.32 && hillMats.length > 0) {
          const hillGrp = new THREE.Group();
          let hillR = 6.5 + r3 * 7.5;
          while (hillR > 4 && !isClearOfTrack(wp.x, wp.z, hillR * 1.4)) hillR *= 0.85;
          const mainHill = new THREE.Mesh(hillGeo, hillMats[r1 > 0.5 ? 0 : 1]);
          mainHill.scale.set(hillR * 1.28, hillR * 0.68, hillR * 1.18);
          mainHill.position.set(0, hillR * 0.16, 0);
          const shoulderHill = new THREE.Mesh(hillGeo, hillMats[r1 > 0.5 ? 1 : 0]);
          shoulderHill.scale.set(hillR * 0.78, hillR * 0.46, hillR * 0.78);
          shoulderHill.position.set(hillR * 0.65, hillR * 0.08, hillR * 0.32);
          hillGrp.add(mainHill, shoulderHill);
          hillGrp.rotation.y = r3 * Math.PI * 2;
          hillGrp.position.set(wp.x, groundY, wp.z);
          place(hillGrp, s);
        } else if (r2 < 0.72 && treeTrunkGeo && pineTierGeo && leafCrownMats.length > 0) {
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(treeTrunkGeo, trunkMat);
          trunk.position.y = 1.9;
          tree.add(trunk);

          if (r1 > 0.44) {
            const crownMat = leafCrownMats[r3 > 0.5 ? 0 : 1];
            const shadeMat = leafCrownMats[2];
            const puffs: Array<[number, number, number, number, boolean]> = [
              [0, 5.1, 0, 2.0, false],
              [1.25, 4.15, 0.55, 1.48, true],
              [-1.2, 4.25, -0.4, 1.42, true],
              [0.25, 4.1, -1.15, 1.35, true],
              [-0.3, 4.35, 1.1, 1.32, false],
            ];
            for (const [px, py, pz, pr, useShade] of puffs) {
              const puff = new THREE.Mesh(puffGeo, useShade ? shadeMat : crownMat);
              puff.position.set(px, py, pz);
              puff.scale.setScalar(pr);
              tree.add(puff);
            }
          } else {
            const tiers: Array<[number, number, number]> = [
              [3.5, 1.12, 2],
              [5.1, 0.86, 0],
              [6.5, 0.6, 1],
            ];
            for (const [ty, ts, mIdx] of tiers) {
              const tier = new THREE.Mesh(pineTierGeo, leafCrownMats[mIdx]);
              tier.position.y = ty;
              tier.scale.setScalar(ts);
              tier.rotation.y = ty * 0.7;
              tree.add(tier);
            }
          }
          const sc = 0.88 + r3 * 0.52;
          tree.scale.setScalar(sc);
          tree.position.set(wp.x, groundY, wp.z);
          place(tree, s);
        } else if (r2 < 0.84 && tentRoofGeo && tentPoleGeo && tentRoofMats.length > 0) {
          const tent = new THREE.Group();
          const roof = new THREE.Mesh(tentRoofGeo, tentRoofMats[r1 > 0.5 ? 0 : 1]);
          roof.position.y = 3.05;
          roof.rotation.y = Math.PI / 4;
          tent.add(roof);
          for (const [px, pz] of [
            [-1.4, -1.4],
            [1.4, -1.4],
            [-1.4, 1.4],
            [1.4, 1.4],
          ]) {
            const pole = new THREE.Mesh(tentPoleGeo, stickMat);
            pole.position.set(px, 1.2, pz);
            tent.add(pole);
          }
          const bulb = new THREE.Mesh(lampGlobeGeo, lampBulbMat);
          bulb.scale.setScalar(0.75);
          bulb.position.y = 2.2;
          tent.add(bulb);
          tent.rotation.y = smp.yaw;
          tent.position.set(wp.x, groundY, wp.z);
          place(tent, s);
        } else if (balloonEnvMats.length > 0) {
          const paint = Math.floor(r3 * balloonEnvMats.length) % balloonEnvMats.length;
          const balloon = cloneLook(`balloon${paint}`, (look) => {
            const burner = new THREE.Mesh(burnerGeo!, burnerGlowMat!);
            burner.position.y = -2.55;
            const basket = new THREE.Mesh(balloonBasketGeo!, wickerMat!);
            basket.position.y = -4.25;
            look.add(new THREE.Mesh(balloonEnvGeo!, balloonEnvMats[paint]), burner, basket);
            for (let k = 0; k < 4; k++) {
              const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
              const rope = new THREE.Mesh(balloonRopeGeo!, stickMat);
              rope.position.set(Math.cos(ang) * 0.58, -3.22, Math.sin(ang) * 0.58);
              rope.rotation.z = -Math.cos(ang) * 0.14;
              rope.rotation.x = Math.sin(ang) * 0.14;
              look.add(rope);
            }
          });

          const by = wp.y + 11.5 + r1 * 11;
          balloon.position.set(wp.x, by, wp.z);
          scene.add(balloon);
          animatedScenery.push({
            obj: balloon,
            kind: 'balloon',
            baseX: wp.x,
            baseY: by,
            baseZ: wp.z,
            phase: r3 * Math.PI * 2,
            speed: 0.85 + r1 * 0.45,
          });
        }

        if (r3 > 0.54) {
          addFluffyCloud(s, wp.x, wp.y + 21 + r2 * 14, wp.z, 1.2 + r1 * 0.85);
        }
      } else if (kind === 'beach') {
        if (
          r2 < 0.7 &&
          sandMat &&
          frondMat &&
          coconutMat &&
          palmSegGeo &&
          frondInnerGeo &&
          frondTipGeo
        ) {
          const island = new THREE.Group();
          const sandR = 4.5 + r3 * 3.8;
          const mound = new THREE.Mesh(hillGeo, sandMat);
          mound.scale.set(sandR, 1.85, sandR);
          mound.position.y = 0.2;
          island.add(mound);

          const palm = new THREE.Group();
          let py = 1.2;
          let px = 0;
          for (let k = 0; k < 5; k++) {
            const seg = new THREE.Mesh(palmSegGeo, trunkMat);
            seg.position.set(px, py, 0);
            seg.rotation.z = -0.11 * k;
            seg.scale.set(1 - k * 0.08, 1, 1 - k * 0.08);
            palm.add(seg);
            px += 0.15 * k;
            py += 1.28;
          }
          for (let c = 0; c < 3; c++) {
            const ang = (c / 3) * Math.PI * 2;
            const coco = new THREE.Mesh(puffGeo, coconutMat);
            coco.scale.setScalar(0.32);
            coco.position.set(px + Math.cos(ang) * 0.36, py - 0.12, Math.sin(ang) * 0.36);
            palm.add(coco);
          }
          for (let f = 0; f < 7; f++) {
            const ang = (f / 7) * Math.PI * 2;
            const fPivot = new THREE.Group();
            fPivot.position.set(px, py + 0.1, 0);
            fPivot.rotation.y = ang;
            const inner = new THREE.Mesh(frondInnerGeo, frondMat);
            inner.position.set(0, 0.1, 0.95);
            inner.rotation.x = 0.16;
            const tip = new THREE.Mesh(frondTipGeo, frondMat);
            tip.position.set(0, -0.35, 2.45);
            tip.rotation.x = 0.58;
            fPivot.add(inner, tip);
            palm.add(fPivot);
          }
          palm.rotation.y = r1 * Math.PI * 2;
          island.add(palm);

          if (r3 > 0.36 && umbPoleGeo && umbCanopyGeo && umbrellaMats.length > 0) {
            const umb = new THREE.Group();
            const pole = new THREE.Mesh(umbPoleGeo, stickMat);
            pole.position.y = 2.0;
            const canopy = new THREE.Mesh(umbCanopyGeo, umbrellaMats[r1 > 0.5 ? 0 : 1]);
            canopy.position.y = 3.85;
            const finial = new THREE.Mesh(flagFinialGeo, goldFlagMat);
            finial.position.y = 4.35;
            umb.add(pole, canopy, finial);
            umb.position.set(-1.85, 0.42, 1.35);
            umb.rotation.z = 0.16;
            island.add(umb);
          }

          island.position.set(wp.x, groundY, wp.z);
          place(island, s);
        } else if (gullWingGeo) {
          const gull = cloneLook('gull', (look) => {
            const beak = new THREE.Mesh(gullBeakGeo!, beakMat!);
            beak.position.set(0, 0, 0.62);
            look.add(new THREE.Mesh(gullBodyGeo!, stickMat), beak);
            for (const s of [-1, 1] as const) {
              const wing = new THREE.Mesh(gullWingGeo!, stickMat);
              wing.position.set(s * 0.76, 0.08, 0);
              wing.rotation.z = s * 0.24;
              look.add(wing);
            }
          });
          const gy = wp.y + 12.5 + r1 * 8;
          gull.position.set(wp.x, gy, wp.z);
          scene.add(gull);
          animatedScenery.push({
            obj: gull,
            kind: 'seagull',
            baseX: wp.x,
            baseY: gy,
            baseZ: wp.z,
            phase: r3 * Math.PI * 2,
            speed: 1.45 + r2 * 0.55,
          });
        }

        if (r3 > 0.52) {
          addFluffyCloud(s, wp.x, wp.y + 22 + r1 * 12, wp.z, 1.25 + r2 * 0.8);
        }
      } else if (kind === 'candy') {
        if (r2 < 0.32 && lolliDiskGeo && lolliStickGeo && candySwirlMats.length > 0) {
          const lolli = new THREE.Group();
          const stick = new THREE.Mesh(lolliStickGeo, stickMat);
          stick.position.y = 3.8;
          const disk = new THREE.Mesh(
            lolliDiskGeo,
            candySwirlMats[Math.floor(r3 * candySwirlMats.length) % candySwirlMats.length]
          );
          disk.rotation.x = Math.PI / 2;
          disk.position.y = 8.45;
          const ribbon = new THREE.Mesh(lolliRibbonGeo!, candyFrostMats[0]);
          ribbon.rotation.x = Math.PI / 2;
          ribbon.position.y = 5.95;
          lolli.add(stick, disk, ribbon);
          lolli.rotation.y = smp.yaw + (r1 - 0.5) * 0.8;
          lolli.position.set(wp.x, groundY, wp.z);
          place(lolli, s);
        } else if (r2 < 0.6 && donutGeo && donutDoughMat && candyFrostMats.length > 0) {
          const donut = new THREE.Group();
          const dough = new THREE.Mesh(donutGeo, donutDoughMat);
          const frost = new THREE.Mesh(donutGeo, candyFrostMats[r3 > 0.5 ? 0 : 1]);
          frost.scale.set(1.01, 1.01, 0.7);
          frost.position.z = 0.52;
          donut.add(dough, frost);
          for (let sp = 0; sp < 6; sp++) {
            const ang = (sp / 6) * Math.PI * 2 + r1;
            const spr = new THREE.Mesh(
              donutSprinkleGeo!,
              candyFrostMats[(sp + 2) % candyFrostMats.length]
            );
            spr.position.set(Math.cos(ang) * 2.6, Math.sin(ang) * 2.6, 1.24);
            spr.rotation.z = ang + 0.5;
            donut.add(spr);
          }
          donut.position.set(wp.x, groundY + 3.4, wp.z);
          donut.rotation.y = smp.yaw + Math.PI - side * 0.4;
          place(donut, s);
        } else if (
          r2 < 0.84 &&
          cupcakeWrapperGeo &&
          cupcakeWrapperMat &&
          cherryMat &&
          candyFrostMats.length > 0
        ) {
          const cup = new THREE.Group();
          const wrapper = new THREE.Mesh(cupcakeWrapperGeo, cupcakeWrapperMat);
          wrapper.position.y = 1.8;
          const dome = new THREE.Mesh(sphereGeo, candyFrostMats[r1 > 0.5 ? 0 : 1]);
          dome.scale.set(4.55, 2.75, 4.55);
          dome.position.y = 3.7;
          const swirlTop = new THREE.Mesh(sphereGeo, stickMat);
          swirlTop.scale.set(1.9, 1.25, 1.9);
          swirlTop.position.y = 6.1;
          const cherry = new THREE.Mesh(puffGeo, cherryMat);
          cherry.scale.setScalar(0.85);
          cherry.position.y = 7.4;
          cup.add(wrapper, dome, swirlTop, cherry);
          const sc = 0.82 + r3 * 0.48;
          cup.scale.setScalar(sc);
          cup.position.set(wp.x, groundY, wp.z);
          place(cup, s);
        } else if (caneStemGeo && caneHookGeo && caneMat) {
          const cane = new THREE.Group();
          const stem = new THREE.Mesh(caneStemGeo, caneMat);
          stem.position.y = 3.6;
          const hook = new THREE.Mesh(caneHookGeo, caneMat);
          hook.position.set(1.38, 7.2, 0);
          cane.add(stem, hook);
          cane.rotation.y = r3 * Math.PI * 2;
          cane.position.set(wp.x, groundY, wp.z);
          place(cane, s);
        }

        if (r3 > 0.56) {
          addFluffyCloud(s, wp.x, wp.y + 19 + r1 * 12, wp.z, 1.15 + r2 * 0.7);
        }
      } else if (neonMats.length > 0) {
        const hue = Math.floor(r3 * neonMats.length) % neonMats.length;
        const nMatA = neonMats[hue];
        const nMatB = neonMats[(hue + 1) % neonMats.length];

        if (r2 < 0.36) {
          const portal = cloneLook(`portal${hue}`, (look) => {
            const inner = new THREE.Mesh(neonInnerRingGeo!, nMatB);
            inner.rotation.y = 0.5;
            look.add(new THREE.Mesh(neonRingGeo!, nMatA), inner);
          });
          const ry = wp.y + 5.5 + r1 * 11;
          portal.position.set(wp.x, ry, wp.z);
          portal.rotation.y = smp.yaw;
          scene.add(portal);
          animatedScenery.push({
            obj: portal,
            kind: 'neon_ring',
            baseX: wp.x,
            baseY: ry,
            baseZ: wp.z,
            phase: r1 * Math.PI * 2,
            speed: 0.65 + r3 * 0.55,
          });
        } else if (r2 < 0.66) {
          const planet = cloneLook(`planet${hue}`, (look) => {
            const orb = new THREE.Mesh(planetGeo!, planetMats[hue]);
            orb.scale.setScalar(2.4);
            const ring = new THREE.Mesh(planetRingGeo!, nMatB);
            ring.rotation.x = Math.PI * 0.38;
            ring.rotation.y = 0.25;
            look.add(orb, ring);
          });
          const py = wp.y + 9 + r1 * 11;
          planet.position.set(wp.x, py, wp.z);
          scene.add(planet);
          animatedScenery.push({
            obj: planet,
            kind: 'planet',
            baseX: wp.x,
            baseY: py,
            baseZ: wp.z,
            phase: r2 * Math.PI * 2,
            speed: 0.55 + r1 * 0.4,
          });
        } else {
          const cluster = cloneLook(`crystal${hue}`, (look) => {
            const shards: Array<[THREE.Material, number, number, number, number, number, number]> = [
              [crystalMats[hue], 0, 3.2, 0, 0.8, 1.8, 0],
              [crystalMats[(hue + 1) % crystalMats.length], 1.5, 2.0, 0.7, 0.55, 1.2, -0.35],
              [crystalMats[(hue + 1) % crystalMats.length], -1.3, 1.6, -0.6, 0.45, 0.95, 0.32],
            ];
            for (const [mat, x, y, z, girth, height, tilt] of shards) {
              const shard = new THREE.Mesh(neonCrystalGeo!, mat);
              shard.position.set(x, y, z);
              shard.scale.set(girth, height, girth);
              shard.rotation.z = tilt;
              look.add(shard);
            }
          });
          cluster.scale.setScalar(0.75 + r1 * 0.75);
          cluster.position.set(wp.x, groundY, wp.z);
          scene.add(cluster);
          animatedScenery.push({
            obj: cluster,
            kind: 'neon_crystal',
            baseX: wp.x,
            baseY: groundY,
            baseZ: wp.z,
            phase: r2 * Math.PI * 2,
            speed: 0.45 + r3 * 0.35,
          });
        }
      }
    }
  }

  instanceStatic(statics, scene, tracker, finishes);

  return { animatedScenery, roadsideFlags, lampMat: lampBulbMat, cloudMat };
}
