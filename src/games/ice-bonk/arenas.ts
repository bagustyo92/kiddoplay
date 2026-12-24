import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getCachedTexture,
  getGoalNetTexture,
  type DisposalRegistry,
} from './assets';
import { getAmbienceDef, getArenaDef } from './catalog';
import { TEAM_HEX } from './models';
import {
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  RINK_CORNER_R,
  RINK_HALF_H,
  RINK_HALF_W,
  type IceBonkAmbienceId,
  type IceBonkArenaId,
  type IceBonkState,
  type IceBonkTeam,
} from './types';
import type { ThemeMode } from '../../ui/theme';

interface WallPoint {
  x: number;
  z: number;
  nx: number; // inward normal X
  nz: number; // inward normal Z
  dist: number; // cumulative arc length for seamless board UV tiling
}

interface CrowdMember {
  x: number;
  y: number;
  z: number;
  rotY: number;
  phase: number;
  scale: number;
}

const BOARD_THICKNESS = 0.28;
const FAR_BOARD_HEIGHT = 0.78;
const NEAR_BOARD_HEIGHT = 0.38;
const GOAL_HEIGHT = 1.28;

function boardHeightAtZ(z: number): number {
  if (z <= 0.8) return FAR_BOARD_HEIGHT;
  if (z >= 3.2) return NEAR_BOARD_HEIGHT;
  const t = (z - 0.8) / (3.2 - 0.8);
  const smooth = t * t * (3 - 2 * t);
  return FAR_BOARD_HEIGHT + (NEAR_BOARD_HEIGHT - FAR_BOARD_HEIGHT) * smooth;
}

function appendWallSpan(points: WallPoint[], segs: Array<[number, number, number, number]>): void {
  // Hand-assembled segments guarantee exact corner arcs matching physics hitboxes.
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    const [x, z, nx, nz] = segs[i];
    if (i > 0) {
      const prev = points[points.length - 1];
      acc += Math.hypot(x - prev.x, z - prev.z);
    }
    points.push({ x, z, nx, nz, dist: acc });
  }
}

function buildArcPoints(
  cx: number,
  cz: number,
  r: number,
  startAng: number,
  endAng: number,
  steps: number
): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startAng + (endAng - startAng) * t;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    out.push([cx + ca * r, cz + sa * r, -ca, -sa]);
  }
  return out;
}

function buildRinkIceShape(): THREE.Shape {
  const w = RINK_HALF_W;
  const h = RINK_HALF_H;
  const r = RINK_CORNER_R;
  const s = new THREE.Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, h - r);
  s.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, h);
  s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -h + r);
  s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

function buildBoardGeometries(
  points: WallPoint[],
  reg: DisposalRegistry
): {
  innerGeo: THREE.BufferGeometry;
  outerGeo: THREE.BufferGeometry;
  capGeo: THREE.BufferGeometry;
} {
  const innerPos: number[] = [];
  const innerUv: number[] = [];
  const innerIdx: number[] = [];

  const outerPos: number[] = [];
  const outerIdx: number[] = [];

  const capPos: number[] = [];
  const capIdx: number[] = [];

  const uvScale = 1 / 6.0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const h = boardHeightAtZ(p.z);
    const ox = p.x - p.nx * BOARD_THICKNESS;
    const oz = p.z - p.nz * BOARD_THICKNESS;
    const u = p.dist * uvScale;

    // Inner face vertices (bottom, top).
    innerPos.push(p.x, 0, p.z, p.x, h, p.z);
    innerUv.push(u, 0, u, 1);

    // Outer face vertices (bottom, top).
    outerPos.push(ox, 0, oz, ox, h, oz);

    // Cap vertices (inner top, outer top).
    capPos.push(p.x, h, p.z, ox, h, oz);

    if (i < points.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Inner wall faces inward toward rink center (+N); outer wall faces outward (-N); cap faces +Y.
      innerIdx.push(a, b, c, b, d, c);
      outerIdx.push(a, c, b, b, c, d);
      capIdx.push(a, b, c, b, d, c);
    }
  }

  const innerGeo = reg.trackGeo(new THREE.BufferGeometry());
  innerGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerPos, 3));
  innerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(innerUv, 2));
  innerGeo.setIndex(innerIdx);
  innerGeo.computeVertexNormals();

  const outerGeo = reg.trackGeo(new THREE.BufferGeometry());
  outerGeo.setAttribute('position', new THREE.Float32BufferAttribute(outerPos, 3));
  outerGeo.setIndex(outerIdx);
  outerGeo.computeVertexNormals();

  const capGeo = reg.trackGeo(new THREE.BufferGeometry());
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
  capGeo.setIndex(capIdx);
  capGeo.computeVertexNormals();

  return { innerGeo, outerGeo, capGeo };
}

function buildGlassGeometry(points: WallPoint[], reg: DisposalRegistry): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const glassBottom = FAR_BOARD_HEIGHT;
  const glassTop = FAR_BOARD_HEIGHT + 1.05;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.z > 0.6) continue;
    pos.push(p.x, glassBottom, p.z, p.x, glassTop, p.z);
  }
  const vertPairs = pos.length / 6;
  for (let i = 0; i < vertPairs - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, b, c, b, d, c);
  }

  const geo = reg.trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildGoalAssembly(
  reg: DisposalRegistry,
  team: IceBonkTeam
): { group: THREE.Group; lampMat: THREE.MeshLambertMaterial } {
  const group = new THREE.Group();
  const dir = team === 0 ? -1 : 1; // Blue extends -X, Red extends +X
  const baseX = dir * RINK_HALF_W;
  const backX = baseX + dir * GOAL_DEPTH;
  const hw = GOAL_HALF_WIDTH;
  const gh = GOAL_HEIGHT;

  const frameMat = reg.trackMat(
    new THREE.MeshPhongMaterial({
      color: TEAM_HEX[team],
      shininess: 75,
    })
  );
  const netMat = reg.trackMat(
    new THREE.MeshBasicMaterial({
      map: getGoalNetTexture(),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // Merge all 10 goal frame tubes into 1 single draw call & all 4 net panels into 1 draw call.
  const frameParts: THREE.BufferGeometry[] = [];
  const addFramePart = (
    geo: THREE.BufferGeometry,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    if (rx) geo.rotateX(rx);
    if (ry) geo.rotateY(ry);
    if (rz) geo.rotateZ(rz);
    geo.translate(px, py, pz);
    frameParts.push(geo);
  };

  for (const side of [-1, 1]) {
    addFramePart(new THREE.CylinderGeometry(0.065, 0.065, gh, 8), baseX, gh * 0.5, side * hw);
    addFramePart(
      new THREE.CylinderGeometry(0.05, 0.05, GOAL_DEPTH, 6),
      baseX + dir * GOAL_DEPTH * 0.5,
      0.05,
      side * hw,
      0,
      0,
      Math.PI / 2
    );
    addFramePart(
      new THREE.CylinderGeometry(0.045, 0.045, GOAL_DEPTH * 0.85, 6),
      baseX + dir * GOAL_DEPTH * 0.42,
      gh,
      side * hw,
      0,
      0,
      Math.PI / 2
    );
    addFramePart(
      new THREE.CylinderGeometry(0.048, 0.048, gh * 1.02, 6),
      backX - dir * 0.08,
      gh * 0.5,
      side * hw,
      0,
      0,
      dir * -0.14
    );
  }
  addFramePart(
    new THREE.CylinderGeometry(0.065, 0.065, hw * 2 + 0.08, 8),
    baseX,
    gh,
    0,
    Math.PI / 2
  );
  addFramePart(
    new THREE.CylinderGeometry(0.05, 0.05, hw * 2, 6),
    backX,
    0.05,
    0,
    Math.PI / 2
  );

  const mergedFrame = mergeGeometries(frameParts, false);
  for (const g of frameParts) g.dispose();
  if (mergedFrame) {
    group.add(new THREE.Mesh(reg.trackGeo(mergedFrame), frameMat));
  }

  const netParts: THREE.BufferGeometry[] = [];
  const backNetGeo = new THREE.PlaneGeometry(hw * 2, gh);
  backNetGeo.rotateY(Math.PI / 2);
  backNetGeo.translate(backX - dir * 0.04, gh * 0.5, 0);
  netParts.push(backNetGeo);

  const roofNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, hw * 2);
  roofNetGeo.rotateX(Math.PI / 2);
  roofNetGeo.translate(baseX + dir * GOAL_DEPTH * 0.48, gh, 0);
  netParts.push(roofNetGeo);

  for (const side of [-1, 1]) {
    const sNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, gh);
    sNetGeo.translate(baseX + dir * GOAL_DEPTH * 0.5, gh * 0.5, side * hw);
    netParts.push(sNetGeo);
  }
  const mergedNet = mergeGeometries(netParts, false);
  for (const g of netParts) g.dispose();
  if (mergedNet) {
    group.add(new THREE.Mesh(reg.trackGeo(mergedNet), netMat));
  }

  // Goal beacon lamp perched above the net back bar.
  const lampBase = new THREE.Mesh(
    reg.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10)),
    reg.trackMat(new THREE.MeshLambertMaterial({ color: '#1F2937' }))
  );
  lampBase.position.set(backX - dir * 0.22, gh + 0.08, 0);

  const lampMat = reg.trackMat(
    new THREE.MeshLambertMaterial({
      color: TEAM_HEX[team],
      emissive: TEAM_HEX[team],
      emissiveIntensity: 0.25,
    })
  );
  const lampDome = new THREE.Mesh(
    reg.trackGeo(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
    lampMat
  );
  lampDome.position.set(backX - dir * 0.22, gh + 0.14, 0);
  group.add(lampBase, lampDome);

  return { group, lampMat };
}

function buildCrowdLayout(): CrowdMember[] {
  const members: CrowdMember[] = [];
  // Two terraced far-side rows (z = -7.6 and z = -9.1) visible clearly in Stand Fans POV.
  for (let row = 0; row < 2; row++) {
    const count = row === 0 ? 22 : 24;
    const z = row === 0 ? -7.7 : -9.25;
    const y = row === 0 ? 0.62 : 1.48;
    const spanX = row === 0 ? 18.8 : 20.6;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = -spanX * 0.5 + t * spanX + Math.sin(i * 3.1 + row) * 0.14;
      members.push({
        x,
        y,
        z: z + Math.cos(i * 2.3) * 0.12,
        rotY: Math.atan2(-x * 0.25, 1),
        phase: (i * 0.85 + row * 1.9) % (Math.PI * 2),
        scale: 0.92 + ((i * 7 + row * 3) % 5) * 0.04,
      });
    }
  }
  // Cozy end-zone clusters flanking both goals.
  for (const sideX of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = -4.8 + (i / 9) * 9.0;
      if (Math.abs(z) < 2.85) continue;
      members.push({
        x: sideX * (12.2 + (i % 2) * 1.1),
        y: (i % 2) * 0.62,
        z,
        rotY: sideX < 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
        phase: (i * 1.15 + sideX) % (Math.PI * 2),
        scale: 0.94 + (i % 3) * 0.05,
      });
    }
  }
  return members;
}

export class IceBonkArena {
  readonly root = new THREE.Group();
  readonly hemiLight: THREE.HemisphereLight;
  readonly dirLight: THREE.DirectionalLight;
  readonly fillLight: THREE.PointLight;

  private readonly skyMesh: THREE.Mesh;
  private readonly skyMat: THREE.MeshBasicMaterial;
  private readonly auroraGroup = new THREE.Group();
  private readonly auroraMats: THREE.MeshBasicMaterial[] = [];
  private readonly lanternMats: THREE.MeshLambertMaterial[] = [];
  private readonly scoreboardLamps: [THREE.MeshLambertMaterial | null, THREE.MeshLambertMaterial | null] = [
    null,
    null,
  ];
  private readonly goalLampMats: [THREE.MeshLambertMaterial, THREE.MeshLambertMaterial];

  private readonly crowdMembers: CrowdMember[];
  private readonly crowdBodyInst: THREE.InstancedMesh;
  private readonly crowdHeadInst: THREE.InstancedMesh;
  private readonly dummyObj = new THREE.Object3D();

  private balloonsInst: THREE.InstancedMesh | null = null;
  private balloonBases: Array<{ x: number; y: number; z: number; phase: number }> = [];
  private lighthouseBeacon: THREE.Group | null = null;
  private starsInst: THREE.InstancedMesh | null = null;

  private currentAmbienceId: IceBonkAmbienceId;
  private themeMode: ThemeMode = 'light';
  private lastCrowdUpdateElapsed = -1;
  private crowdInitialized = false;
  private fog: THREE.FogExp2;

  constructor(
    reg: DisposalRegistry,
    scene: THREE.Scene,
    arenaId: IceBonkArenaId,
    ambienceId: IceBonkAmbienceId
  ) {
    const arena = getArenaDef(arenaId);
    const ambience = getAmbienceDef(ambienceId);
    this.currentAmbienceId = ambienceId;

    // Exact 3-light rig (zero shadow maps, zero per-frame light allocation).
    this.hemiLight = new THREE.HemisphereLight(
      ambience.hemiSkyHex,
      ambience.hemiGroundHex,
      ambience.hemiIntensity
    );
    this.dirLight = new THREE.DirectionalLight(ambience.dirHex, ambience.dirIntensity);
    this.dirLight.position.set(10, 22, 16);
    this.fillLight = new THREE.PointLight(ambience.fillHex, ambience.fillIntensity, 48, 1.2);
    this.fillLight.position.set(0, 9.5, -6.5);
    scene.add(this.hemiLight, this.dirLight, this.fillLight);
    reg.trackObject(this.hemiLight);
    reg.trackObject(this.dirLight);
    reg.trackObject(this.fillLight);

    this.fog = new THREE.FogExp2(ambience.fogHex, 0.0085);
    scene.fog = this.fog;

    // Sky dome radius 115 keeps camera inside even in 2P Portrait on tall phones.
    const skyGeo = reg.trackGeo(new THREE.SphereGeometry(115, 24, 14));
    this.skyMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        map: getCachedTexture(ambience.skyTextureFile),
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.skyMesh.position.y = -4;
    this.root.add(this.skyMesh);

    // Undulating shader-free Aurora ribbons overhead (visible in aurora ambience only).
    this.buildAuroraRibbons(reg);
    this.root.add(this.auroraGroup);

    // Outer ground apron matching arena theme.
    const apronGeo = reg.trackGeo(new THREE.CircleGeometry(58, 32));
    apronGeo.rotateX(-Math.PI / 2);
    const apronMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: arena.floorAccent }));
    const apron = new THREE.Mesh(apronGeo, apronMat);
    apron.position.y = -0.06;
    this.root.add(apron);

    // Exact rounded-corner Ice Surface matching RINK_HALF_W / RINK_HALF_H / RINK_CORNER_R.
    const iceShapeGeo = reg.trackGeo(new THREE.ShapeGeometry(buildRinkIceShape(), 14));
    const posAttr = iceShapeGeo.attributes.position as THREE.BufferAttribute;
    const uvAttr = iceShapeGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      uvAttr.setXY(i, (x + RINK_HALF_W) / (RINK_HALF_W * 2), (y + RINK_HALF_H) / (RINK_HALF_H * 2));
    }
    uvAttr.needsUpdate = true;
    iceShapeGeo.rotateX(-Math.PI / 2);

    const iceMat = reg.trackMat(
      new THREE.MeshPhongMaterial({
        map: getCachedTexture(arena.iceTextureFile, { anisotropy: 4 }),
        shininess: 52,
        specular: '#DDEEFF',
      })
    );
    const iceMesh = new THREE.Mesh(iceShapeGeo, iceMat);
    iceMesh.position.y = 0;
    this.root.add(iceMesh);

    // Curved rounded-corner Rink Boards with goal mouth cutouts!
    const W = RINK_HALF_W;
    const H = RINK_HALF_H;
    const R = RINK_CORNER_R;
    const GH = GOAL_HALF_WIDTH;

    const farSpan: WallPoint[] = [];
    appendWallSpan(farSpan, [
      [W, -GH, -1, 0],
      ...buildArcPoints(W - R, -H + R, R, 0, -Math.PI / 2, 7),
      ...buildArcPoints(-W + R, -H + R, R, -Math.PI / 2, -Math.PI, 7),
      [-W, -GH, 1, 0],
    ]);

    const nearSpan: WallPoint[] = [];
    appendWallSpan(nearSpan, [
      [-W, GH, 1, 0],
      ...buildArcPoints(-W + R, H - R, R, Math.PI, Math.PI * 0.5, 7),
      ...buildArcPoints(W - R, H - R, R, Math.PI * 0.5, 0, 7),
      [W, GH, -1, 0],
    ]);

    const boardsTex = getCachedTexture('boards-atlas.png', { repeatS: true });
    const innerBoardMat = reg.trackMat(
      new THREE.MeshLambertMaterial({
        map: boardsTex,
        color: arena.boardColor,
      })
    );
    const outerBoardMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: arena.boardColor }));
    const capBoardMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: arena.trimColor }));
    const glassMat = reg.trackMat(
      new THREE.MeshPhongMaterial({
        color: '#DDF2FF',
        transparent: true,
        opacity: 0.2,
        shininess: 90,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    for (const span of [farSpan, nearSpan]) {
      const { innerGeo, outerGeo, capGeo } = buildBoardGeometries(span, reg);
      this.root.add(
        new THREE.Mesh(innerGeo, innerBoardMat),
        new THREE.Mesh(outerGeo, outerBoardMat),
        new THREE.Mesh(capGeo, capBoardMat)
      );
    }
    // Translucent plexiglass rim on far side only (never blocks 1P Stand Fans camera).
    const farGlass = new THREE.Mesh(buildGlassGeometry(farSpan, reg), glassMat);
    farGlass.renderOrder = 5;
    this.root.add(farGlass);

    // 2 proper 3D Goal Nets matching GOAL_HALF_WIDTH and GOAL_DEPTH.
    const blueGoal = buildGoalAssembly(reg, 0);
    const redGoal = buildGoalAssembly(reg, 1);
    this.goalLampMats = [blueGoal.lampMat, redGoal.lampMat];
    this.root.add(blueGoal.group, redGoal.group);

    // Bleacher terraces behind far boards.
    const stepMat = reg.trackMat(
      new THREE.MeshLambertMaterial({
        color: arenaId === 'starlight-dome' ? '#2A3F5B' : arenaId === 'polar-igloo' ? '#AED8EE' : '#C9B393',
      })
    );
    const step1 = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(22.5, 0.6, 1.8)), stepMat);
    step1.position.set(0, 0.3, -7.8);
    const step2 = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(24.0, 1.45, 2.0)), stepMat);
    step2.position.set(0, 0.72, -9.4);
    this.root.add(step1, step2);

    // Instanced Crowd (2 draw calls total: body + head/hat!).
    this.crowdMembers = buildCrowdLayout();
    const { bodyInst, headInst } = this.buildCrowdMeshes(reg, arenaId, this.crowdMembers);
    this.crowdBodyInst = bodyInst;
    this.crowdHeadInst = headInst;
    this.root.add(this.crowdBodyInst, this.crowdHeadInst);

    // Signature Arena Environment props.
    this.buildArenaProps(reg, arenaId);

    // Apply initial ambience lighting, fog, aurora, and lanterns.
    this.applyAmbience(ambienceId);
  }

  private buildAuroraRibbons(reg: DisposalRegistry): void {
    const colors = ['#46E0B8', '#5AD6F5', '#8FF0A4'];
    for (let i = 0; i < 3; i++) {
      const geo = reg.trackGeo(new THREE.PlaneGeometry(46, 4.4, 16, 1));
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        pos.setZ(v, Math.sin(x * 0.16 + i * 1.6) * 3.2);
      }
      geo.computeVertexNormals();
      const mat = reg.trackMat(
        new THREE.MeshBasicMaterial({
          color: colors[i],
          transparent: true,
          opacity: 0.36 - i * 0.05,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        })
      );
      this.auroraMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(-2 + i * 2.4, 4.8 + i * 1.6, -18 - i * 2.5);
      mesh.rotation.x = 0.14;
      this.auroraGroup.add(mesh);
    }
  }

  private buildCrowdMeshes(
    reg: DisposalRegistry,
    arenaId: IceBonkArenaId,
    members: CrowdMember[]
  ): { bodyInst: THREE.InstancedMesh; headInst: THREE.InstancedMesh } {
    let bodyGeo: THREE.BufferGeometry;
    let headGeo: THREE.BufferGeometry;

    if (arenaId === 'pinewood-pond') {
      // Cute stacked snowmen fans.
      bodyGeo = reg.trackGeo(new THREE.SphereGeometry(0.28, 8, 6));
      headGeo = reg.trackGeo(new THREE.SphereGeometry(0.19, 8, 6));
    } else if (arenaId === 'candy-carnival') {
      // Party-hat fans.
      bodyGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.2, 0.22, 4, 8));
      headGeo = reg.trackGeo(new THREE.ConeGeometry(0.19, 0.42, 6));
    } else if (arenaId === 'polar-igloo') {
      // Plump waddling penguins.
      bodyGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.22, 0.24, 4, 8));
      headGeo = reg.trackGeo(new THREE.SphereGeometry(0.17, 8, 6));
    } else if (arenaId === 'starlight-dome') {
      // Blocky toy robots.
      bodyGeo = reg.trackGeo(new THREE.BoxGeometry(0.42, 0.46, 0.3));
      headGeo = reg.trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.28));
    } else {
      // Classic wooden peg-people fans.
      bodyGeo = reg.trackGeo(new THREE.CylinderGeometry(0.17, 0.24, 0.48, 8));
      headGeo = reg.trackGeo(new THREE.SphereGeometry(0.19, 8, 6));
    }

    const bodyMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
    const headMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));

    const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, members.length);
    const headInst = new THREE.InstancedMesh(headGeo, headMat, members.length);

    const palette =
      arenaId === 'pinewood-pond'
        ? ['#EFF8FF', '#E2F1FA', '#D8EAF5']
        : arenaId === 'polar-igloo'
          ? ['#23364D', '#2F4663', '#1C2D40']
          : arenaId === 'starlight-dome'
            ? ['#5FA8D3', '#F5B727', '#E05A4F', '#4ECDC4', '#A78BFA']
            : ['#D63A32', '#0D6499', '#F5B727', '#2D9E5B', '#E8733A', '#8B5CF6'];

    const headPalette =
      arenaId === 'pinewood-pond'
        ? ['#FFFFFF', '#F2FAFF']
        : arenaId === 'candy-carnival'
          ? ['#D63A32', '#F5B727', '#38BDF8', '#EC4899']
          : arenaId === 'polar-igloo'
            ? ['#23364D', '#F59E0B']
            : arenaId === 'starlight-dome'
              ? ['#DCEAF7', '#FDE68A']
              : ['#FFE0BD', '#E5B88F', '#F9C89B', '#D63A32', '#0D6499'];

    const tmpColor = new THREE.Color();
    for (let i = 0; i < members.length; i++) {
      tmpColor.set(palette[i % palette.length]);
      bodyInst.setColorAt(i, tmpColor);
      tmpColor.set(headPalette[(i * 3) % headPalette.length]);
      headInst.setColorAt(i, tmpColor);
    }
    if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
    if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;

    return { bodyInst, headInst };
  }

  private buildArenaProps(reg: DisposalRegistry, arenaId: IceBonkArenaId): void {
    const addLanternMat = (hex: string): THREE.MeshLambertMaterial => {
      const m = reg.trackMat(
        new THREE.MeshLambertMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.2,
        })
      );
      this.lanternMats.push(m);
      return m;
    };

    if (arenaId === 'toybox-stadium') {
      // Far-side 3D Arena Scoreboard gantry with flashing Blue/Red goal lamps.
      const frameMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#1E344D' }));
      const panelMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#F3ECE1' }));
      for (const sx of [-3.6, 3.6]) {
        const leg = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(0.45, 5.2, 0.45)), frameMat);
        leg.position.set(sx, 2.6, -11.4);
        this.root.add(leg);
      }
      const board = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(8.6, 2.4, 0.55)), frameMat);
      board.position.set(0, 4.9, -11.4);
      const face = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(7.9, 1.8, 0.1)), panelMat);
      face.position.set(0, 4.9, -11.08);
      this.root.add(board, face);

      const blueLamp = reg.trackMat(
        new THREE.MeshLambertMaterial({
          color: '#0D6499',
          emissive: '#38BDF8',
          emissiveIntensity: 0.3,
        })
      );
      const redLamp = reg.trackMat(
        new THREE.MeshLambertMaterial({
          color: '#D63A32',
          emissive: '#FF7B72',
          emissiveIntensity: 0.3,
        })
      );
      this.scoreboardLamps[0] = blueLamp;
      this.scoreboardLamps[1] = redLamp;
      const bulbGeo = reg.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 16));
      bulbGeo.rotateX(Math.PI / 2);
      const bL = new THREE.Mesh(bulbGeo, blueLamp);
      bL.position.set(-2.6, 4.9, -11.0);
      const bR = new THREE.Mesh(bulbGeo, redLamp);
      bR.position.set(2.6, 4.9, -11.0);
      const bCenter = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(1.5, 0.9, 0.15)),
        addLanternMat('#F5B727')
      );
      bCenter.position.set(0, 4.9, -11.0);
      this.root.add(bL, bR, bCenter);

      // Overhead stadium light stanchions behind corners.
      const lampMat = addLanternMat('#FFF3C4');
      for (const sx of [-11.5, 11.5]) {
        const pole = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 8)), frameMat);
        pole.position.set(sx, 4.75, -10.5);
        const bar = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(2.6, 0.65, 0.45)), lampMat);
        bar.position.set(sx * 0.92, 9.3, -10.0);
        bar.rotation.y = sx < 0 ? 0.35 : -0.35;
        this.root.add(pole, bar);
      }

      // Wooden player benches beside far boards + side end-zone risers.
      const benchMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#C68B59' }));
      for (const bx of [-6.0, 6.0]) {
        const bench = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(3.2, 0.4, 0.65)), benchMat);
        bench.position.set(bx, 0.2, -6.75);
        this.root.add(bench);
      }
      const riserMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#C8B08F' }));
      for (const side of [-1, 1]) {
        const endStand = new THREE.Mesh(
          reg.trackGeo(new THREE.BoxGeometry(2.6, 0.45, 7.6)),
          riserMat
        );
        endStand.position.set(side * 12.6, 0.22, -0.4);
        this.root.add(endStand);
      }
      return;
    }

    if (arenaId === 'pinewood-pond') {
      // Instanced snow-topped pine trees (24 trees, 2 draw calls).
      const treeCoords: Array<[number, number, number]> = [];
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 1.45 - Math.PI * 1.22;
        const radius = 14.5 + (i % 3) * 3.2;
        const x = Math.cos(angle) * radius * 1.22;
        const z = Math.sin(angle) * radius - 2.0;
        if (z > 4.5 && Math.abs(x) < 12) continue;
        treeCoords.push([x, z, 0.85 + (i % 4) * 0.2]);
      }
      const trunkGeo = reg.trackGeo(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 6));
      const coneGeo = reg.trackGeo(new THREE.ConeGeometry(1.35, 3.6, 7));
      const trunkInst = new THREE.InstancedMesh(
        trunkGeo,
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#704B2D' })),
        treeCoords.length
      );
      const foliageInst = new THREE.InstancedMesh(
        coneGeo,
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#2F6F4E' })),
        treeCoords.length
      );
      treeCoords.forEach(([x, z, s], i) => {
        this.dummyObj.position.set(x, 0.75 * s, z);
        this.dummyObj.scale.setScalar(s);
        this.dummyObj.rotation.set(0, i * 0.7, 0);
        this.dummyObj.updateMatrix();
        trunkInst.setMatrixAt(i, this.dummyObj.matrix);

        this.dummyObj.position.set(x, 2.75 * s, z);
        this.dummyObj.updateMatrix();
        foliageInst.setMatrixAt(i, this.dummyObj.matrix);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      foliageInst.instanceMatrix.needsUpdate = true;
      this.root.add(trunkInst, foliageInst);

      // Cozy log cabin with glowing warm windows & snow roof.
      const cabin = new THREE.Group();
      cabin.position.set(-13.8, 0, -10.8);
      cabin.rotation.y = 0.55;
      const body = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(4.2, 2.5, 3.2)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#8C5230' }))
      );
      body.position.y = 1.25;
      const roof = new THREE.Mesh(
        reg.trackGeo(new THREE.ConeGeometry(3.4, 1.9, 4)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#EFF7FC' }))
      );
      roof.position.y = 3.45;
      roof.rotation.y = Math.PI / 4;
      const winMat = addLanternMat('#FFD46A');
      const win = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(0.9, 0.8, 0.1)), winMat);
      win.position.set(0.9, 1.4, 1.62);
      const chimney = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(0.65, 1.5, 0.65)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#6E7A85' }))
      );
      chimney.position.set(-1.1, 3.7, -0.4);
      cabin.add(body, roof, win, chimney);
      this.root.add(cabin);
      return;
    }

    if (arenaId === 'candy-carnival') {
      // Striped red & cream circus tents behind bleachers.
      for (const tx of [-12.5, 12.5]) {
        const tent = new THREE.Group();
        tent.position.set(tx, 0, -11.2);
        const wall = new THREE.Mesh(
          reg.trackGeo(new THREE.CylinderGeometry(2.8, 3.0, 2.4, 12)),
          reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFF3E4' }))
        );
        wall.position.y = 1.2;
        const cone = new THREE.Mesh(
          reg.trackGeo(new THREE.ConeGeometry(3.4, 2.8, 12)),
          reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D63A32' }))
        );
        cone.position.y = 3.7;
        const finial = new THREE.Mesh(
          reg.trackGeo(new THREE.SphereGeometry(0.32, 8, 8)),
          addLanternMat('#F5B727')
        );
        finial.position.y = 5.2;
        tent.add(wall, cone, finial);
        this.root.add(tent);
      }

      // Instanced floating pastel balloons bobbing gently.
      const count = 18;
      const bGeo = reg.trackGeo(new THREE.SphereGeometry(0.45, 10, 8));
      const bMat = reg.trackMat(new THREE.MeshPhongMaterial({ color: '#FFFFFF', shininess: 80 }));
      this.balloonsInst = new THREE.InstancedMesh(bGeo, bMat, count);
      const bColors = ['#FF7B9C', '#38BDF8', '#F5B727', '#6EE7B7', '#C084FC'];
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        const x = -11.5 + (i / (count - 1)) * 23;
        const y = 3.6 + (i % 3) * 1.1;
        const z = -10.8 - (i % 2) * 1.6;
        this.balloonBases.push({ x, y, z, phase: i * 0.9 });
        c.set(bColors[i % bColors.length]);
        this.balloonsInst.setColorAt(i, c);
      }
      if (this.balloonsInst.instanceColor) this.balloonsInst.instanceColor.needsUpdate = true;
      this.root.add(this.balloonsInst);

      // Warm festoon bulb line along far scoreboard rim.
      const bulbMat = addLanternMat('#FFE28A');
      const bulbGeo = reg.trackGeo(new THREE.SphereGeometry(0.18, 6, 6));
      for (let i = -8; i <= 8; i += 2) {
        const b = new THREE.Mesh(bulbGeo, bulbMat);
        b.position.set(i * 1.1, 2.75, -10.3);
        this.root.add(b);
      }
      return;
    }

    if (arenaId === 'polar-igloo') {
      // Instanced faceted glacial icebergs ringing the horizon.
      const iceCoords: Array<[number, number, number]> = [
        [-17, -14, 1.5],
        [-10, -18, 2.1],
        [-2, -20, 1.7],
        [7, -18, 2.0],
        [15, -15, 1.6],
        [-19, -4, 1.3],
        [19, -5, 1.4],
        [-16, -22, 2.4],
        [14, -22, 2.2],
        [0, -24, 2.6],
      ];
      const bergGeo = reg.trackGeo(new THREE.ConeGeometry(2.6, 5.2, 5));
      const bergInst = new THREE.InstancedMesh(
        bergGeo,
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#B5E4F7' })),
        iceCoords.length
      );
      iceCoords.forEach(([x, z, s], i) => {
        this.dummyObj.position.set(x, 2.2 * s, z);
        this.dummyObj.scale.set(s, s, s * 0.8);
        this.dummyObj.rotation.set(0, i * 1.1, 0);
        this.dummyObj.updateMatrix();
        bergInst.setMatrixAt(i, this.dummyObj.matrix);
      });
      bergInst.instanceMatrix.needsUpdate = true;
      this.root.add(bergInst);

      // Two cozy glowing snow igloos behind corners.
      const iglooMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#EFF9FF' }));
      const doorMat = addLanternMat('#FFD46A');
      for (const sx of [-12.2, 12.2]) {
        const igloo = new THREE.Group();
        igloo.position.set(sx, 0, -10.8);
        const dome = new THREE.Mesh(
          reg.trackGeo(new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
          iglooMat
        );
        const door = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 1.1, 8)), doorMat);
        door.rotation.x = Math.PI / 2;
        door.position.set(sx < 0 ? 1.1 : -1.1, 0.45, 1.75);
        igloo.add(dome, door);
        this.root.add(igloo);
      }

      // Red-and-white mini lighthouse with rotating warm lantern top.
      const lh = new THREE.Group();
      lh.position.set(0, 0, -12.6);
      const t1 = new THREE.Mesh(
        reg.trackGeo(new THREE.CylinderGeometry(0.95, 1.25, 2.6, 12)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }))
      );
      t1.position.y = 1.3;
      const t2 = new THREE.Mesh(
        reg.trackGeo(new THREE.CylinderGeometry(0.75, 0.95, 2.2, 12)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D63A32' }))
      );
      t2.position.y = 3.7;
      const beaconGroup = new THREE.Group();
      beaconGroup.position.y = 5.2;
      const lantern = new THREE.Mesh(
        reg.trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.8, 10)),
        addLanternMat('#FFF0A6')
      );
      const roof = new THREE.Mesh(
        reg.trackGeo(new THREE.ConeGeometry(0.85, 0.9, 10)),
        reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D63A32' }))
      );
      roof.position.y = 0.8;
      beaconGroup.add(lantern, roof);
      lh.add(t1, t2, beaconGroup);
      this.lighthouseBeacon = beaconGroup;
      this.root.add(lh);
      return;
    }

    // Starlight Dome: arched metallic dome ribs, ringed toy planet, instanced glowing stars.
    const ribMat = reg.trackMat(new THREE.MeshPhongMaterial({ color: '#4A688A', shininess: 65 }));
    for (const rx of [-9, -3, 3, 9]) {
      const rib = new THREE.Mesh(
        reg.trackGeo(new THREE.TorusGeometry(13.8, 0.24, 8, 28, Math.PI * 0.7)),
        ribMat
      );
      rib.position.set(rx, -2.5, -13.5);
      rib.rotation.y = Math.PI * 0.08;
      rib.rotation.z = Math.PI * 0.15;
      this.root.add(rib);
    }

    // Ringed toy planet hovering in sky beyond far glass.
    const planet = new THREE.Group();
    planet.position.set(-14, 11.5, -28);
    const pBody = new THREE.Mesh(
      reg.trackGeo(new THREE.SphereGeometry(3.8, 18, 14)),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#E59A24', emissive: '#6B3D08', emissiveIntensity: 0.25 }))
    );
    const pRing = new THREE.Mesh(
      reg.trackGeo(new THREE.RingGeometry(4.9, 6.8, 28)),
      reg.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#A7D8F8',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        })
      )
    );
    pRing.rotation.x = Math.PI * 0.36;
    pRing.rotation.y = 0.22;
    planet.add(pBody, pRing);
    this.root.add(planet);

    // Twinkling instanced glowing stars.
    const starCount = 36;
    const starGeo = reg.trackGeo(new THREE.OctahedronGeometry(0.28, 0));
    const starMat = reg.trackMat(new THREE.MeshBasicMaterial({ color: '#FFF7CC', fog: false }));
    this.starsInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const a = (i / starCount) * Math.PI * 2;
      const r = 18 + (i % 5) * 4.5;
      this.dummyObj.position.set(Math.cos(a) * r, 5.5 + (i % 6) * 2.4, -18 - Math.abs(Math.sin(a)) * 18);
      this.dummyObj.scale.setScalar(0.7 + (i % 3) * 0.45);
      this.dummyObj.updateMatrix();
      this.starsInst.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.starsInst.instanceMatrix.needsUpdate = true;
    this.root.add(this.starsInst);
  }

  applyAmbience(ambienceId: IceBonkAmbienceId): void {
    this.currentAmbienceId = ambienceId;
    const amb = getAmbienceDef(ambienceId);

    this.skyMat.map = getCachedTexture(amb.skyTextureFile);
    this.skyMat.needsUpdate = true;

    const darkMul = this.themeMode === 'dark' ? 0.86 : 1.0;
    this.hemiLight.color.set(amb.hemiSkyHex);
    this.hemiLight.groundColor.set(amb.hemiGroundHex);
    this.hemiLight.intensity = amb.hemiIntensity * darkMul;

    this.dirLight.color.set(amb.dirHex);
    this.dirLight.intensity = amb.dirIntensity * darkMul;

    this.fillLight.color.set(amb.fillHex);
    this.fillLight.intensity = amb.fillIntensity;

    this.fog.color.set(amb.fogHex);
    this.fog.density = amb.id === 'aurora' || amb.id === 'snowy' ? 0.0068 : 0.0046;

    this.auroraGroup.visible = amb.hasAurora;

    const emissiveBoost = amb.hasLanternGlow ? 0.95 : 0.18;
    for (const m of this.lanternMats) {
      m.emissiveIntensity = emissiveBoost;
    }
  }

  setThemeMode(mode: ThemeMode): void {
    this.themeMode = mode;
    this.applyAmbience(this.currentAmbienceId);
  }

  update(state: IceBonkState, elapsed: number, reducedMotion: boolean): void {
    const isGoal = state.phase === 'goal';
    const isFire = state.skaters[0].onFire || state.skaters[1].onFire;
    const excite = !reducedMotion && (isGoal || isFire);

    // Animate instanced crowd cheering wave (full rate during excitement, throttled when calm).
    const crowdStep = excite ? 0.016 : 0.066;
    if (
      !this.crowdInitialized ||
      (!reducedMotion && elapsed - this.lastCrowdUpdateElapsed >= crowdStep)
    ) {
      this.crowdInitialized = true;
      this.lastCrowdUpdateElapsed = elapsed;
      for (let i = 0; i < this.crowdMembers.length; i++) {
        const m = this.crowdMembers[i];
        let hop = 0;
        if (isGoal && !reducedMotion) {
          hop = Math.abs(Math.sin(elapsed * 9.0 + m.phase)) * 0.42;
        } else if (excite) {
          hop = Math.abs(Math.sin(elapsed * 5.5 + m.phase)) * 0.2;
        } else if (!reducedMotion) {
          hop = Math.abs(Math.sin(elapsed * 1.9 + m.phase)) * 0.06;
        }

        this.dummyObj.position.set(m.x, m.y + 0.26 + hop, m.z);
        this.dummyObj.rotation.set(0, m.rotY, 0);
        this.dummyObj.scale.setScalar(m.scale);
        this.dummyObj.updateMatrix();
        this.crowdBodyInst.setMatrixAt(i, this.dummyObj.matrix);

        this.dummyObj.position.set(m.x, m.y + 0.64 + hop, m.z);
        this.dummyObj.updateMatrix();
        this.crowdHeadInst.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.crowdBodyInst.instanceMatrix.needsUpdate = true;
      this.crowdHeadInst.instanceMatrix.needsUpdate = true;
    }

    // Flash goal lamps & scoreboard lights on scoring team!
    const pulse = isGoal ? (reducedMotion ? 1.0 : 0.55 + 0.45 * Math.sin(elapsed * 18)) : 0.2;
    const scoredIdx = state.lastScoringTeam;
    for (let t = 0; t < 2; t++) {
      const lit = isGoal && scoredIdx === t;
      this.goalLampMats[t].emissiveIntensity = lit ? 0.8 + pulse * 1.2 : 0.22;
      const sb = this.scoreboardLamps[t];
      if (sb) {
        sb.emissiveIntensity = lit ? 0.85 + pulse * 1.3 : 0.25;
      }
    }

    // Undulating aurora ribbons.
    if (this.auroraGroup.visible && !reducedMotion) {
      for (let i = 0; i < this.auroraMats.length; i++) {
        this.auroraMats[i].opacity = 0.28 + Math.sin(elapsed * 0.9 + i * 1.8) * 0.1;
      }
      this.auroraGroup.position.x = Math.sin(elapsed * 0.22) * 3.5;
    }

    // Floating balloons in Candy Carnival.
    if (this.balloonsInst && !reducedMotion) {
      for (let i = 0; i < this.balloonBases.length; i++) {
        const b = this.balloonBases[i];
        this.dummyObj.position.set(
          b.x + Math.sin(elapsed * 0.7 + b.phase) * 0.18,
          b.y + Math.sin(elapsed * 1.15 + b.phase) * 0.28,
          b.z
        );
        this.dummyObj.rotation.set(0, 0, 0);
        this.dummyObj.scale.setScalar(1);
        this.dummyObj.updateMatrix();
        this.balloonsInst.setMatrixAt(i, this.dummyObj.matrix);
      }
      this.balloonsInst.instanceMatrix.needsUpdate = true;
    }

    // Rotating lighthouse beacon in Polar Igloo Bay.
    if (this.lighthouseBeacon && !reducedMotion) {
      this.lighthouseBeacon.rotation.y = elapsed * 1.2;
    }
  }
}
