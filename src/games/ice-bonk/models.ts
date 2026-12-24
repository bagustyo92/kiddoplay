import * as THREE from 'three';
import {
  CHAR_ATLAS_COLS,
  CHAR_ATLAS_ROWS,
  CHAR_TILE,
  PARTICLE_ATLAS_COLS,
  PARTICLE_ATLAS_ROWS,
  PARTICLE_TILE,
  createAtlasSubTexture,
  type DisposalRegistry,
} from './assets';
import { getGoalieDef, getSkaterDef } from './catalog';
import {
  PUCK_BASE_RADIUS,
  type IceBonkGoalieId,
  type IceBonkGoalieState,
  type IceBonkPowerUpKind,
  type IceBonkPowerUpState,
  type IceBonkPuckState,
  type IceBonkSkaterId,
  type IceBonkSkaterState,
  type IceBonkTeam,
} from './types';

export const TEAM_HEX: Record<IceBonkTeam, string> = {
  0: '#0D6499',
  1: '#D63A32',
};

const TEAM_LIGHT_HEX: Record<IceBonkTeam, string> = {
  0: '#38BDF8',
  1: '#FF7B72',
};

const COLOR_CHARGE_LOW = new THREE.Color('#38BDF8');
const COLOR_CHARGE_MID = new THREE.Color('#F5B727');
const COLOR_CHARGE_HIGH = new THREE.Color('#D63A32');
const COLOR_BONK_LOW = new THREE.Color('#F5B727');
const COLOR_BONK_MID = new THREE.Color('#F97316');
const COLOR_BONK_MAX = new THREE.Color('#FF3B30');
const COLOR_FIRE_A = new THREE.Color('#FF8C24');
const COLOR_FIRE_B = new THREE.Color('#FFE04A');
const COLOR_ROCKET = new THREE.Color('#FF4B5C');
const COLOR_WHITE = new THREE.Color('#FFFFFF');
const TMP_COLOR = new THREE.Color();

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createArrowShape(): THREE.Shape {
  // Points along +X from x = 0.0 to x = 1.0 so scaling X extends shaft + tip cleanly.
  const shape = new THREE.Shape();
  shape.moveTo(0.0, -0.14);
  shape.lineTo(0.62, -0.14);
  shape.lineTo(0.62, -0.34);
  shape.lineTo(1.0, 0.0);
  shape.lineTo(0.62, 0.34);
  shape.lineTo(0.62, 0.14);
  shape.lineTo(0.0, 0.14);
  shape.closePath();
  return shape;
}

function createBonkWedgeShape(): THREE.Shape {
  // Forward fan wedge pointing along +X from inner ring to outer tip.
  const shape = new THREE.Shape();
  const innerR = 0.56;
  const outerR = 1.0;
  const halfArc = 0.44;
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const a = -halfArc + (i / steps) * (halfArc * 2);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = -halfArc + (i / steps) * (halfArc * 2);
    shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  shape.closePath();
  return shape;
}

function createShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.28);
  s.lineTo(0.27, 0.28);
  s.lineTo(0.27, -0.02);
  s.quadraticCurveTo(0.24, -0.24, 0, -0.34);
  s.quadraticCurveTo(-0.24, -0.24, -0.27, -0.02);
  s.closePath();
  return s;
}

function buildBlobShadow(reg: DisposalRegistry, radius: number, opacity = 0.42): THREE.Mesh {
  const tex = createAtlasSubTexture(
    'particles-atlas.png',
    PARTICLE_TILE.SHADOW.col,
    PARTICLE_TILE.SHADOW.row,
    PARTICLE_ATLAS_COLS,
    PARTICLE_ATLAS_ROWS
  );
  const geo = reg.trackGeo(new THREE.PlaneGeometry(radius * 2.25, radius * 2.25));
  geo.rotateX(-Math.PI / 2);
  const mat = reg.trackMat(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  mesh.renderOrder = 1;
  return mesh;
}

function buildDizzyStarsGroup(
  reg: DisposalRegistry,
  heightY: number
): { group: THREE.Group; stars: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.position.y = heightY;
  const starGeo = reg.trackGeo(
    new THREE.ExtrudeGeometry(createStarShape(0.14, 0.062, 5), {
      depth: 0.045,
      bevelEnabled: false,
    })
  );
  starGeo.center();
  const starMat = reg.trackMat(
    new THREE.MeshLambertMaterial({
      color: '#F5B727',
      emissive: '#B87A08',
      emissiveIntensity: 0.45,
    })
  );
  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46);
    star.rotation.x = Math.PI * 0.35;
    group.add(star);
    stars.push(star);
  }
  group.visible = false;
  return { group, stars };
}

function getPatternTexture(species: string): THREE.Texture {
  if (species === 'bear') {
    return createAtlasSubTexture(
      'characters-atlas.png',
      CHAR_TILE.PATTERN_BEAR.col,
      CHAR_TILE.PATTERN_BEAR.row,
      CHAR_ATLAS_COLS,
      CHAR_ATLAS_ROWS
    );
  }
  if (species === 'cat') {
    return createAtlasSubTexture(
      'characters-atlas.png',
      CHAR_TILE.PATTERN_CAT.col,
      CHAR_TILE.PATTERN_CAT.row,
      CHAR_ATLAS_COLS,
      CHAR_ATLAS_ROWS
    );
  }
  if (species === 'dino') {
    return createAtlasSubTexture(
      'characters-atlas.png',
      CHAR_TILE.PATTERN_DINO.col,
      CHAR_TILE.PATTERN_DINO.row,
      CHAR_ATLAS_COLS,
      CHAR_ATLAS_ROWS
    );
  }
  return createAtlasSubTexture(
    'characters-atlas.png',
    CHAR_TILE.PATTERN_JERSEY.col,
    CHAR_TILE.PATTERN_JERSEY.row,
    CHAR_ATLAS_COLS,
    CHAR_ATLAS_ROWS
  );
}

function getFaceTexture(idx: 0 | 1 | 2 | 3): THREE.Texture {
  const tile =
    idx === 0
      ? CHAR_TILE.FACE_HAPPY
      : idx === 1
        ? CHAR_TILE.FACE_FOCUSED
        : idx === 2
          ? CHAR_TILE.FACE_DIZZY
          : CHAR_TILE.FACE_GOALIE;
  return createAtlasSubTexture(
    'characters-atlas.png',
    tile.col,
    tile.row,
    CHAR_ATLAS_COLS,
    CHAR_ATLAS_ROWS
  );
}

export class SkaterRig {
  readonly root = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly shadow: THREE.Mesh;
  private readonly teamRing: THREE.Mesh;
  private readonly chargeArrowGroup = new THREE.Group();
  private readonly chargeArrowRimMesh: THREE.Mesh;
  private readonly chargeArrowRimMat: THREE.MeshBasicMaterial;
  private readonly chargeArrowMesh: THREE.Mesh;
  private readonly chargeArrowMat: THREE.MeshBasicMaterial;
  private readonly bonkGaugeGroup = new THREE.Group();
  private readonly bonkWedgeMesh: THREE.Mesh;
  private readonly bonkWedgeMat: THREE.MeshBasicMaterial;
  private readonly bonkMaxRing: THREE.Mesh;
  private readonly bonkMaxRingMat: THREE.MeshBasicMaterial;
  private readonly faceMat: THREE.MeshLambertMaterial;
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly stickPivot = new THREE.Group();
  private readonly dizzyRing: THREE.Group;
  private readonly dizzyStars: THREE.Mesh[];
  private readonly fireAura: THREE.Mesh;
  private readonly fireAuraMat: THREE.MeshBasicMaterial;
  private readonly tailPivot: THREE.Group | null = null;
  private readonly scarfTailPivot: THREE.Group | null = null;

  private faceIndex: 0 | 1 | 2 = 0;
  private swingFlash = 0;
  private wasCharging = false;
  private prevHasPuck = false;
  private blinkTime = 0;

  constructor(reg: DisposalRegistry, skaterId: IceBonkSkaterId, team: IceBonkTeam) {
    const def = getSkaterDef(skaterId);
    const teamColor = TEAM_HEX[team];
    const teamLight = TEAM_LIGHT_HEX[team];

    // Contact shadow decal on ice (zero real-time shadow maps).
    this.shadow = buildBlobShadow(reg, 0.56, 0.44);
    this.root.add(this.shadow);

    // High-contrast team ground ring for instant 2P Top-Down identification.
    const ringGeo = reg.trackGeo(new THREE.RingGeometry(0.49, 0.67, 24));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: teamColor,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.teamRing = new THREE.Mesh(ringGeo, ringMat);
    this.teamRing.position.y = 0.025;
    this.teamRing.renderOrder = 2;
    this.root.add(this.teamRing);

    // Crisp white inner rim on team ring for readability against dark ice.
    const innerRingGeo = reg.trackGeo(new THREE.RingGeometry(0.44, 0.495, 24));
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 0.026;
    innerRing.renderOrder = 2;
    this.root.add(innerRing);

    // 3D flat glowing shot charge arrow on ice (y = 0.04) with MAX rim flash.
    const arrowGeo = reg.trackGeo(new THREE.ShapeGeometry(createArrowShape()));
    arrowGeo.rotateX(-Math.PI / 2);
    this.chargeArrowRimMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_WHITE.getHex(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.chargeArrowRimMesh = new THREE.Mesh(arrowGeo, this.chargeArrowRimMat);
    this.chargeArrowRimMesh.position.set(0.51, 0.036, 0);
    this.chargeArrowRimMesh.renderOrder = 3;
    this.chargeArrowRimMesh.visible = false;

    this.chargeArrowMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_CHARGE_LOW.getHex(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.chargeArrowMesh = new THREE.Mesh(arrowGeo, this.chargeArrowMat);
    this.chargeArrowMesh.position.set(0.55, 0.04, 0);
    this.chargeArrowMesh.renderOrder = 4;
    this.chargeArrowGroup.add(this.chargeArrowRimMesh, this.chargeArrowMesh);
    this.chargeArrowGroup.visible = false;
    this.root.add(this.chargeArrowGroup);

    // 3D forward-pointing Bonk Charge power wedge + pulsing white MAX ring on ice (y = 0.045).
    const bonkWedgeGeo = reg.trackGeo(new THREE.ShapeGeometry(createBonkWedgeShape()));
    bonkWedgeGeo.rotateX(-Math.PI / 2);
    this.bonkWedgeMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_BONK_LOW.getHex(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.bonkWedgeMesh = new THREE.Mesh(bonkWedgeGeo, this.bonkWedgeMat);
    this.bonkWedgeMesh.position.y = 0.045;
    this.bonkWedgeMesh.renderOrder = 4;

    const bonkMaxRingGeo = reg.trackGeo(new THREE.RingGeometry(0.76, 0.92, 24));
    bonkMaxRingGeo.rotateX(-Math.PI / 2);
    this.bonkMaxRingMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_WHITE.getHex(),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    this.bonkMaxRing = new THREE.Mesh(bonkMaxRingGeo, this.bonkMaxRingMat);
    this.bonkMaxRing.position.y = 0.048;
    this.bonkMaxRing.renderOrder = 5;
    this.bonkMaxRing.visible = false;

    this.bonkGaugeGroup.add(this.bonkWedgeMesh, this.bonkMaxRing);
    this.bonkGaugeGroup.visible = false;
    this.root.add(this.bonkGaugeGroup);

    // Fire / Turbo speed aura ring around feet.
    const auraGeo = reg.trackGeo(new THREE.RingGeometry(0.64, 0.82, 20));
    auraGeo.rotateX(-Math.PI / 2);
    this.fireAuraMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_FIRE_A.getHex(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.fireAura = new THREE.Mesh(auraGeo, this.fireAuraMat);
    this.fireAura.position.y = 0.032;
    this.fireAura.renderOrder = 3;
    this.fireAura.visible = false;
    this.root.add(this.fireAura);

    // Character body hierarchy (+X is forward!).
    this.root.add(this.bodyPivot);

    const primaryMat = reg.trackMat(
      new THREE.MeshLambertMaterial({
        color: def.primaryHex,
        map: getPatternTexture(def.species),
      })
    );
    const solidPrimaryMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.primaryHex }));
    const secondaryMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.secondaryHex }));
    const accentMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.accentHex }));
    const teamMat = reg.trackMat(new THREE.MeshPhongMaterial({ color: teamColor, shininess: 60 }));
    const teamTrimMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: teamLight }));
    const skateBootMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#243447' }));
    const bladeMat = reg.trackMat(new THREE.MeshPhongMaterial({ color: '#E6F2FA', shininess: 90 }));
    const woodMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D4A56A' }));
    const tapeMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: teamColor }));
    const skinHex =
      def.species === 'chibi'
        ? '#FFE0BD'
        : def.species === 'fox'
          ? '#FFF4E4'
          : def.species === 'bunny'
            ? '#FFF0F5'
            : def.species === 'bear'
              ? '#E5C097'
              : def.species === 'cat'
                ? '#FFD59E'
                : def.species === 'penguin'
                  ? '#FFFFFF'
                  : def.species === 'robot'
                    ? '#DCEAF7'
                    : def.species === 'yeti'
                      ? '#EAF7FC'
                      : '#D6F5B8';
    const headBaseMat = reg.trackMat(
      new THREE.MeshLambertMaterial({ color: def.species === 'penguin' ? '#263850' : def.primaryHex })
    );
    const chibiSkinMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFE0BD' }));

    // Skates + legs.
    const legGeo = reg.trackGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 10));
    const bootGeo = reg.trackGeo(new THREE.BoxGeometry(0.3, 0.14, 0.16));
    const bladeGeo = reg.trackGeo(new THREE.BoxGeometry(0.38, 0.045, 0.032));

    const buildSkateLeg = (pivot: THREE.Group, sideZ: number): void => {
      pivot.position.set(0, 0.34, sideZ);
      const leg = new THREE.Mesh(legGeo, solidPrimaryMat);
      leg.position.y = -0.11;
      const boot = new THREE.Mesh(bootGeo, skateBootMat);
      boot.position.set(0.05, -0.24, 0);
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(0.06, -0.32, 0);
      pivot.add(leg, boot, blade);
      this.bodyPivot.add(pivot);
    };
    buildSkateLeg(this.leftLegPivot, -0.17);
    buildSkateLeg(this.rightLegPivot, 0.17);

    // Chunky sculpted toy torso.
    const torsoRadius =
      def.species === 'yeti'
        ? 0.37
        : def.species === 'bear'
          ? 0.36
          : def.species === 'dino'
            ? 0.34
            : 0.31;
    const torsoGeo = reg.trackGeo(new THREE.CapsuleGeometry(torsoRadius, 0.26, 6, 12));
    const torso = new THREE.Mesh(torsoGeo, primaryMat);
    torso.position.y = 0.62;
    this.bodyPivot.add(torso);

    // Team shoulder trim yoke so team colors pop immediately from top-down AND stand fans POV.
    const collarGeo = reg.trackGeo(new THREE.TorusGeometry(torsoRadius * 0.86, 0.075, 8, 16));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, teamMat);
    collar.position.y = 0.88;
    this.bodyPivot.add(collar);

    // Species torso accents.
    if (def.species === 'penguin') {
      const bellyGeo = reg.trackGeo(new THREE.SphereGeometry(0.25, 10, 10));
      bellyGeo.scale(0.65, 1.05, 0.92);
      const belly = new THREE.Mesh(bellyGeo, secondaryMat);
      belly.position.set(0.18, 0.59, 0);
      this.bodyPivot.add(belly);
    }

    if (def.species === 'fox') {
      const chestGeo = reg.trackGeo(new THREE.SphereGeometry(0.23, 10, 8));
      chestGeo.scale(0.68, 0.95, 0.88);
      const chest = new THREE.Mesh(chestGeo, secondaryMat);
      chest.position.set(0.19, 0.62, 0);
      this.bodyPivot.add(chest);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.26, 0.45, 0);
      const foxTail = new THREE.Mesh(reg.trackGeo(new THREE.CapsuleGeometry(0.12, 0.3, 6, 8)), solidPrimaryMat);
      foxTail.rotation.z = Math.PI * 0.38;
      foxTail.position.set(-0.24, 0.12, 0);
      const foxTip = new THREE.Mesh(reg.trackGeo(new THREE.ConeGeometry(0.12, 0.24, 8)), secondaryMat);
      foxTip.rotation.z = Math.PI * 0.38;
      foxTip.position.set(-0.46, 0.2, 0);
      tailPivot.add(foxTail, foxTip);
      this.bodyPivot.add(tailPivot);
      this.tailPivot = tailPivot;
    }

    if (def.species === 'bunny') {
      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.32, 0.46, 0);
      const pom = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), secondaryMat);
      pom.position.set(-0.08, 0.02, 0);
      tailPivot.add(pom);
      this.bodyPivot.add(tailPivot);
      this.tailPivot = tailPivot;
    }

    if (def.species === 'robot') {
      const metalCapMat = reg.trackMat(
        new THREE.MeshPhongMaterial({ color: '#B7C9DA', shininess: 95, specular: '#FFFFFF' })
      );
      const capGeo = reg.trackGeo(new THREE.SphereGeometry(0.145, 10, 8));
      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, metalCapMat);
        cap.scale.set(1.05, 0.85, 1.0);
        cap.position.set(0.02, 0.8, side * (torsoRadius + 0.02));
        this.bodyPivot.add(cap);
      }
      const core = new THREE.Mesh(
        reg.trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12)),
        reg.trackMat(
          new THREE.MeshLambertMaterial({
            color: '#FFE04A',
            emissive: '#F5B727',
            emissiveIntensity: 0.65,
          })
        )
      );
      core.rotation.z = Math.PI / 2;
      core.position.set(torsoRadius * 0.9, 0.66, 0);
      this.bodyPivot.add(core);
    }

    if (def.species === 'yeti') {
      const fluffGeo = reg.trackGeo(new THREE.SphereGeometry(0.2, 10, 8));
      for (const side of [-1, 1]) {
        const tuft = new THREE.Mesh(fluffGeo, solidPrimaryMat);
        tuft.scale.set(1.0, 0.9, 1.05);
        tuft.position.set(-0.02, 0.78, side * 0.28);
        this.bodyPivot.add(tuft);
      }
      const belly = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.26, 10, 8)), secondaryMat);
      belly.scale.set(0.62, 0.95, 0.94);
      belly.position.set(0.21, 0.58, 0);
      this.bodyPivot.add(belly);
    }

    if (def.species === 'bear') {
      // Cozy flapping scarf tail behind Koko Bear.
      const scarfTailPivot = new THREE.Group();
      scarfTailPivot.position.set(-0.28, 0.84, 0.12);
      const scarfGeo = reg.trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.14));
      const scarfMesh = new THREE.Mesh(scarfGeo, accentMat);
      scarfMesh.position.set(-0.14, -0.06, 0);
      scarfMesh.rotation.z = 0.45;
      scarfTailPivot.add(scarfMesh);
      this.bodyPivot.add(scarfTailPivot);
      this.scarfTailPivot = scarfTailPivot;
    }

    if (def.species === 'cat' || def.species === 'dino') {
      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.28, 0.46, 0);
      const tailLen = def.species === 'dino' ? 0.42 : 0.46;
      const tailGeo = reg.trackGeo(
        new THREE.ConeGeometry(def.species === 'dino' ? 0.14 : 0.085, tailLen, 8)
      );
      tailGeo.rotateZ(Math.PI * 0.62);
      const tailMesh = new THREE.Mesh(tailGeo, solidPrimaryMat);
      tailMesh.position.set(-tailLen * 0.45, 0.06, 0);
      tailPivot.add(tailMesh);
      this.bodyPivot.add(tailPivot);
      this.tailPivot = tailPivot;
    }

    // Chunky head tilted slightly upward (~14 deg) so faces stay adorable in 2P Top-Down POV.
    const headGroup = new THREE.Group();
    headGroup.position.set(0.02, 1.16, 0);
    headGroup.rotation.z = 0.22;
    this.bodyPivot.add(headGroup);

    const headR = def.species === 'yeti' ? 0.33 : def.species === 'bear' ? 0.32 : 0.3;
    if (def.species === 'robot') {
      // Beveled rounded-box retro toy robot head built from layered overlapping boxes.
      const coreBox = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(headR * 1.72, headR * 1.56, headR * 1.84)),
        headBaseMat
      );
      const bevelTB = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(headR * 1.48, headR * 1.76, headR * 1.62)),
        headBaseMat
      );
      const bevelSide = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(headR * 1.48, headR * 1.38, headR * 2.02)),
        secondaryMat
      );
      headGroup.add(coreBox, bevelTB, bevelSide);
    } else {
      const headGeo = reg.trackGeo(new THREE.SphereGeometry(headR, 14, 12));
      const headSphere = new THREE.Mesh(headGeo, def.species === 'chibi' ? chibiSkinMat : headBaseMat);
      headGroup.add(headSphere);
    }

    // Painted face plate using characters-atlas.png Row 0.
    const faceGeo = reg.trackGeo(new THREE.CircleGeometry(headR * (def.species === 'robot' ? 0.6 : 0.72), 16));
    faceGeo.rotateY(Math.PI / 2);
    this.faceMat = reg.trackMat(
      new THREE.MeshLambertMaterial({
        map: getFaceTexture(0),
        color: def.species === 'chibi' ? '#FFFFFF' : skinHex,
      })
    );
    const faceMesh = new THREE.Mesh(faceGeo, this.faceMat);
    faceMesh.position.set(
      def.species === 'robot' ? headR * 0.89 : headR * 0.86,
      def.species === 'robot' ? -0.05 : -0.01,
      0
    );
    headGroup.add(faceMesh);

    // Species headgear & distinct silhouettes.
    if (def.species === 'chibi') {
      const helmetGeo = reg.trackGeo(
        new THREE.SphereGeometry(headR * 1.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)
      );
      const helmet = new THREE.Mesh(helmetGeo, teamMat);
      helmet.position.y = 0.03;
      headGroup.add(helmet);

      const stripeGeo = reg.trackGeo(new THREE.BoxGeometry(headR * 1.65, 0.09, 0.14));
      const stripe = new THREE.Mesh(stripeGeo, teamTrimMat);
      stripe.position.set(0, headR * 1.02, 0);
      headGroup.add(stripe);

      const brimGeo = reg.trackGeo(new THREE.CylinderGeometry(headR * 1.02, headR * 1.08, 0.08, 12, 1, false, -0.9, 1.8));
      const brim = new THREE.Mesh(brimGeo, secondaryMat);
      brim.position.set(0.08, 0.12, 0);
      headGroup.add(brim);
    } else if (def.species === 'fox') {
      const earGeo = reg.trackGeo(new THREE.ConeGeometry(0.115, 0.3, 6));
      const innerGeo = reg.trackGeo(new THREE.ConeGeometry(0.068, 0.18, 6));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, solidPrimaryMat);
        ear.position.set(-0.02, 0.32, side * 0.21);
        ear.rotation.x = side * -0.28;
        const inner = new THREE.Mesh(innerGeo, secondaryMat);
        inner.position.set(0.04, 0.3, side * 0.21);
        inner.rotation.x = side * -0.28;
        headGroup.add(ear, inner);
      }
      const snoutGeo = reg.trackGeo(new THREE.ConeGeometry(0.115, 0.28, 8));
      snoutGeo.rotateZ(-Math.PI / 2);
      const snout = new THREE.Mesh(snoutGeo, secondaryMat);
      snout.position.set(headR * 1.05, -0.07, 0);
      const nose = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), skateBootMat);
      nose.position.set(headR * 1.5, -0.06, 0);
      const bandGeo = reg.trackGeo(new THREE.TorusGeometry(headR * 0.94, 0.042, 6, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, teamMat);
      band.position.y = 0.17;
      headGroup.add(snout, nose, band);
    } else if (def.species === 'bunny') {
      const earGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.076, 0.34, 4, 8));
      const innerGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.044, 0.24, 4, 6));
      const pinkInnerMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FF9EC2' }));
      for (const side of [-1, 1]) {
        const earPivot = new THREE.Group();
        earPivot.position.set(-0.03, 0.26, side * 0.16);
        earPivot.rotation.z = side === 1 ? 0.26 : 0.14;
        earPivot.rotation.x = side * -0.18;
        const ear = new THREE.Mesh(earGeo, solidPrimaryMat);
        ear.position.y = 0.2;
        const inner = new THREE.Mesh(innerGeo, pinkInnerMat);
        inner.position.set(0.052, 0.19, 0);
        earPivot.add(ear, inner);
        headGroup.add(earPivot);
      }
      const nose = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), secondaryMat);
      nose.position.set(headR * 1.0, -0.05, 0);
      const bandGeo = reg.trackGeo(new THREE.TorusGeometry(headR * 0.94, 0.044, 6, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, teamMat);
      band.position.y = 0.17;
      headGroup.add(nose, band);
    } else if (def.species === 'robot') {
      const visorMat = reg.trackMat(
        new THREE.MeshLambertMaterial({
          color: '#FFE04A',
          emissive: '#F5B727',
          emissiveIntensity: 0.72,
        })
      );
      const visor = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(0.11, 0.12, headR * 1.48)),
        visorMat
      );
      visor.position.set(headR * 0.9, 0.14, 0);
      const stem = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.025, 0.032, 0.22, 6)), secondaryMat);
      stem.position.set(0, headR * 1.15, 0);
      const coil = new THREE.Mesh(reg.trackGeo(new THREE.TorusGeometry(0.055, 0.018, 6, 10)), teamMat);
      coil.rotateX(Math.PI / 2);
      coil.position.set(0, headR * 1.12, 0);
      const antBall = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.078, 8, 8)), accentMat);
      antBall.position.set(0, headR * 1.56, 0);
      headGroup.add(visor, stem, coil, antBall);
    } else if (def.species === 'yeti') {
      const hornMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#5CB8E6' }));
      const hornBaseGeo = reg.trackGeo(new THREE.ConeGeometry(0.075, 0.22, 8));
      const hornTipGeo = reg.trackGeo(new THREE.ConeGeometry(0.052, 0.18, 8));
      for (const side of [-1, 1]) {
        const hGroup = new THREE.Group();
        hGroup.position.set(-0.02, 0.24, side * 0.25);
        hGroup.rotation.x = side * -0.68;
        const hBase = new THREE.Mesh(hornBaseGeo, hornMat);
        hBase.position.y = 0.08;
        const hTip = new THREE.Mesh(hornTipGeo, hornMat);
        hTip.position.set(-0.06, 0.22, side * -0.02);
        hTip.rotation.z = 0.55;
        hGroup.add(hBase, hTip);
        headGroup.add(hGroup);
      }
      const browGeo = reg.trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.2));
      for (const side of [-1, 1]) {
        const brow = new THREE.Mesh(browGeo, secondaryMat);
        brow.position.set(headR * 0.86, 0.14, side * 0.11);
        brow.rotation.x = side * 0.18;
        headGroup.add(brow);
      }
      const bandGeo = reg.trackGeo(new THREE.TorusGeometry(headR * 0.94, 0.044, 6, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, teamMat);
      band.position.y = 0.2;
      headGroup.add(band);
    } else if (def.species === 'bear') {
      const earGeo = reg.trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
      const innerGeo = reg.trackGeo(new THREE.SphereGeometry(0.06, 8, 6));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, solidPrimaryMat);
        ear.position.set(-0.04, 0.25, side * 0.24);
        const inner = new THREE.Mesh(innerGeo, secondaryMat);
        inner.position.set(0.06, 0.25, side * 0.24);
        headGroup.add(ear, inner);
      }
      const snoutGeo = reg.trackGeo(new THREE.SphereGeometry(0.12, 10, 8));
      snoutGeo.scale(0.85, 0.72, 1.15);
      const snout = new THREE.Mesh(snoutGeo, secondaryMat);
      snout.position.set(headR * 0.94, -0.07, 0);
      const noseGeo = reg.trackGeo(new THREE.SphereGeometry(0.045, 8, 6));
      const nose = new THREE.Mesh(noseGeo, skateBootMat);
      nose.position.set(headR * 1.24, -0.04, 0);
      headGroup.add(snout, nose);
      // Team helmet band so team ID reads crisply from top-down.
      const bandGeo = reg.trackGeo(new THREE.TorusGeometry(headR * 0.92, 0.045, 6, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, teamMat);
      band.position.y = 0.18;
      headGroup.add(band);
    } else if (def.species === 'cat') {
      const earGeo = reg.trackGeo(new THREE.ConeGeometry(0.11, 0.24, 6));
      const earInnerGeo = reg.trackGeo(new THREE.ConeGeometry(0.06, 0.14, 6));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, solidPrimaryMat);
        ear.position.set(-0.02, 0.3, side * 0.2);
        ear.rotation.x = side * -0.25;
        const inner = new THREE.Mesh(earInnerGeo, accentMat);
        inner.position.set(0.04, 0.28, side * 0.2);
        inner.rotation.x = side * -0.25;
        headGroup.add(ear, inner);
      }
      const noseGeo = reg.trackGeo(new THREE.SphereGeometry(0.04, 8, 6));
      const nose = new THREE.Mesh(noseGeo, accentMat);
      nose.position.set(headR * 1.0, -0.04, 0);
      headGroup.add(nose);
    } else if (def.species === 'penguin') {
      // Knit beanie with team bobble pom-pom.
      const beanieGeo = reg.trackGeo(
        new THREE.SphereGeometry(headR * 1.08, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)
      );
      const beanie = new THREE.Mesh(beanieGeo, teamMat);
      beanie.position.y = 0.05;
      const pomGeo = reg.trackGeo(new THREE.SphereGeometry(0.1, 8, 8));
      const pom = new THREE.Mesh(pomGeo, secondaryMat);
      pom.position.set(-0.04, headR * 1.24, 0);
      const beakGeo = reg.trackGeo(new THREE.ConeGeometry(0.085, 0.2, 6));
      beakGeo.rotateZ(-Math.PI / 2);
      const beak = new THREE.Mesh(beakGeo, accentMat);
      beak.position.set(headR * 1.12, -0.06, 0);
      headGroup.add(beanie, pom, beak);
    } else if (def.species === 'dino') {
      const spineGeo = reg.trackGeo(new THREE.ConeGeometry(0.085, 0.19, 6));
      const positions: Array<[number, number, number]> = [
        [0.02, 0.34, 0],
        [-0.18, 0.27, 0.12],
        [-0.27, 0.1, 0.32],
        [-0.28, -0.04, 0.55],
      ];
      for (const [x, y, rz] of positions) {
        const sp = new THREE.Mesh(spineGeo, accentMat);
        sp.position.set(x, y, 0);
        sp.rotation.z = rz;
        headGroup.add(sp);
      }
      const snoutGeo = reg.trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.28));
      const snout = new THREE.Mesh(snoutGeo, solidPrimaryMat);
      snout.position.set(headR * 0.85, -0.06, 0);
      headGroup.add(snout);
    }

    // Arms (mittened or penguin flippers).
    const armGeo =
      def.species === 'penguin'
        ? reg.trackGeo(new THREE.CapsuleGeometry(0.08, 0.24, 4, 8))
        : reg.trackGeo(new THREE.CapsuleGeometry(0.085, 0.2, 4, 8));
    const mittGeo = reg.trackGeo(new THREE.SphereGeometry(0.105, 8, 8));

    const leftArm = new THREE.Group();
    leftArm.position.set(0.08, 0.72, -torsoRadius - 0.04);
    const lArmMesh = new THREE.Mesh(armGeo, solidPrimaryMat);
    lArmMesh.rotation.z = 0.55;
    lArmMesh.position.set(0.08, -0.09, 0);
    const lMitt = new THREE.Mesh(mittGeo, teamMat);
    lMitt.position.set(0.16, -0.17, 0);
    leftArm.add(lArmMesh, lMitt);
    this.bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.08, 0.72, torsoRadius + 0.04);
    const rArmMesh = new THREE.Mesh(armGeo, solidPrimaryMat);
    rArmMesh.rotation.z = 0.85;
    rArmMesh.position.set(0.11, -0.08, 0);
    const rMitt = new THREE.Mesh(mittGeo, teamMat);
    rMitt.position.set(0.22, -0.14, 0);
    rightArm.add(rArmMesh, rMitt);
    this.bodyPivot.add(rightArm);

    // Curved hockey stick anchored in right hand pivot.
    this.stickPivot.position.set(0.16, 0.58, torsoRadius * 0.92);
    const shaftGeo = reg.trackGeo(new THREE.BoxGeometry(0.065, 0.78, 0.055));
    const shaft = new THREE.Mesh(shaftGeo, woodMat);
    shaft.position.set(0.32, -0.24, 0.04);
    shaft.rotation.z = 0.74;
    const stickBladeGeo = reg.trackGeo(new THREE.BoxGeometry(0.46, 0.13, 0.065));
    const blade = new THREE.Mesh(stickBladeGeo, tapeMat);
    blade.position.set(0.68, -0.49, 0.04);
    blade.rotation.y = 0.22;
    this.stickPivot.add(shaft, blade);
    this.bodyPivot.add(this.stickPivot);

    // 3 orbiting golden dizzy stars above head (2 shown on light bonk, 3 larger on heavy knockdown).
    const dizzyBuilt = buildDizzyStarsGroup(reg, 1.72);
    this.dizzyRing = dizzyBuilt.group;
    this.dizzyStars = dizzyBuilt.stars;
    this.root.add(this.dizzyRing);
  }

  update(state: IceBonkSkaterState, dt: number, elapsed: number, reducedMotion: boolean): void {
    this.root.position.set(state.x, 0, state.z);
    // Physics angle 0 = +X, angle PI/2 = +Z -> Three.js rotation.y = -angle.
    this.root.rotation.y = -state.facing;

    // Distinct knockback states: Light upright wobble vs Heavy flat sprawl / KO.
    const isHeavyDown = (state.dizzyTimer > 0 && state.heavyKnockdown) || state.sitDownTimer > 0;
    const isLightDizzy = state.dizzyTimer > 0 && !state.heavyKnockdown && state.sitDownTimer <= 0;
    const isDizzy = isHeavyDown || isLightDizzy;

    // Expression swap only when face state changes.
    const nextFace: 0 | 1 | 2 = isDizzy ? 2 : state.charging || state.bonkCharging ? 1 : 0;
    if (nextFace !== this.faceIndex) {
      this.faceIndex = nextFace;
      this.faceMat.map = getFaceTexture(nextFace);
    }

    // Track shot release to trigger snappy stick swing animation.
    if (this.wasCharging && !state.charging) {
      this.swingFlash = 0.24;
    } else if (this.prevHasPuck && !state.hasPuck && state.dashTimer <= 0) {
      this.swingFlash = 0.18;
    }
    this.wasCharging = state.charging;
    this.prevHasPuck = state.hasPuck;
    if (this.swingFlash > 0) {
      this.swingFlash = Math.max(0, this.swingFlash - dt);
    }

    // Squash-and-stretch + bonk charge pounce crouch + hop.
    const squash = Math.max(0.68, Math.min(1.36, state.squash || 1));
    const widen = 1 / Math.sqrt(squash);
    const bonkRatio = Math.max(0, Math.min(1, state.bonkChargeRatio));
    const scaleY = state.bonkCharging ? squash * (1 - bonkRatio * 0.2) : squash;
    const scaleXZ = state.bonkCharging ? widen * (1 + bonkRatio * 0.14) : widen;
    const hopY = Math.max(0, state.celebrateHop);
    const dropY = isHeavyDown ? -0.16 : 0;

    this.bodyPivot.position.y = hopY + dropY;
    this.bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);

    // Banking, crouch, whiff forward stumble, light wobble, and heavy flat sprawl.
    // Right-handed +X forward / +Y up: +rotation.z reclines backward, -rotation.z leans forward.
    const speed = Math.hypot(state.vx, state.vz);
    if (isHeavyDown) {
      this.bodyPivot.rotation.z = 0.88;
      this.bodyPivot.rotation.x = reducedMotion ? 0 : Math.sin(elapsed * 10) * 0.05;
    } else if (isLightDizzy) {
      this.bodyPivot.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 11) * 0.1;
      this.bodyPivot.rotation.x = reducedMotion ? 0 : Math.sin(elapsed * 22) * 0.24;
    } else if (state.whiffTimer > 0) {
      this.bodyPivot.rotation.z = -0.28;
      this.bodyPivot.rotation.x = reducedMotion ? 0 : Math.sin(elapsed * 18) * 0.08;
    } else {
      const leanZ = state.bonkCharging
        ? -0.16 * bonkRatio
        : -Math.min(0.22, speed * 0.022);
      const bobRoll = reducedMotion ? 0 : Math.sin(state.stridePhase) * Math.min(0.08, speed * 0.012);
      this.bodyPivot.rotation.z = leanZ;
      this.bodyPivot.rotation.x = bobRoll;
    }

    // Alternating stride skate kick (or cute splayed sprawl pose!).
    if (isHeavyDown) {
      this.leftLegPivot.rotation.z = 1.25;
      this.rightLegPivot.rotation.z = 1.05;
      this.leftLegPivot.rotation.x = -0.22;
      this.rightLegPivot.rotation.x = 0.22;
    } else {
      const strideAmp = Math.min(0.62, speed * 0.075);
      this.leftLegPivot.rotation.z = Math.sin(state.stridePhase) * strideAmp;
      this.rightLegPivot.rotation.z = -Math.sin(state.stridePhase) * strideAmp;
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
    }

    // Tail / scarf wag.
    if (this.tailPivot) {
      this.tailPivot.rotation.y = reducedMotion ? 0 : Math.sin(elapsed * 9.5 + state.stridePhase) * 0.38;
    }
    if (this.scarfTailPivot) {
      this.scarfTailPivot.rotation.y = reducedMotion ? 0 : Math.sin(elapsed * 8 + state.stridePhase) * 0.25;
      this.scarfTailPivot.rotation.z = Math.min(0.35, speed * 0.03);
    }

    // Stick windup during charge, snappy follow-through on shot or dash.
    let stickAngleY = 0;
    if (state.charging) {
      stickAngleY = -0.45 - state.chargeRatio * 0.72;
    } else if (state.bonkCharging) {
      stickAngleY = -0.35 - bonkRatio * 0.55;
    } else if (this.swingFlash > 0) {
      stickAngleY = 0.95 * (this.swingFlash / 0.24);
    } else if (state.dashTimer > 0) {
      stickAngleY = 0.65;
    } else {
      stickAngleY = Math.sin(state.stridePhase) * 0.08;
    }
    this.stickPivot.rotation.y = stickAngleY;

    // Contact shadow shrinks softly while jumping.
    const shadowScale = Math.max(0.55, 1.0 - hopY * 0.45);
    this.shadow.scale.set(shadowScale, shadowScale, shadowScale);

    // Invulnerability shimmer after bonk recovery.
    this.blinkTime += dt;
    if (state.invulnTimer > 0 && !isDizzy) {
      this.bodyPivot.visible = Math.floor(this.blinkTime * 16) % 2 === 0;
    } else {
      this.bodyPivot.visible = true;
    }

    // Orbiting dizzy stars: 2 compact stars for light stumble, 3 larger fast stars for heavy KO.
    this.dizzyRing.visible = isDizzy;
    if (isHeavyDown) {
      this.dizzyRing.position.x = -0.45;
      this.dizzyRing.position.y = 1.62 + (reducedMotion ? 0 : Math.sin(elapsed * 8) * 0.06);
      this.dizzyRing.rotation.y = reducedMotion ? 0 : elapsed * 8.2;
      for (let i = 0; i < this.dizzyStars.length; i++) {
        const st = this.dizzyStars[i];
        st.visible = true;
        const a = (i / 3) * Math.PI * 2;
        st.position.set(Math.cos(a) * 0.54, 0, Math.sin(a) * 0.54);
        st.scale.setScalar(1.28);
      }
    } else if (isLightDizzy) {
      this.dizzyRing.position.x = 0;
      this.dizzyRing.position.y = 1.68 + (reducedMotion ? 0 : Math.sin(elapsed * 6.5) * 0.05);
      this.dizzyRing.rotation.y = reducedMotion ? 0 : elapsed * 5.2;
      for (let i = 0; i < this.dizzyStars.length; i++) {
        const st = this.dizzyStars[i];
        st.visible = i < 2;
        const a = i * Math.PI;
        st.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
        st.scale.setScalar(0.95);
      }
    }

    // Shot charge arrow extending smoothly along aimAngle in world coordinates.
    if (state.charging) {
      this.chargeArrowGroup.visible = true;
      // Undo root yaw so arrow aims cleanly at world aimAngle.
      this.chargeArrowGroup.rotation.y = state.facing - state.aimAngle;
      const ratio = Math.max(0, Math.min(1, state.chargeRatio));
      const sx = 0.75 + ratio * 2.35;
      const sz = 0.9 + ratio * 0.4;
      this.chargeArrowMesh.scale.set(sx, 1, sz);
      if (ratio < 0.5) {
        TMP_COLOR.lerpColors(COLOR_CHARGE_LOW, COLOR_CHARGE_MID, ratio * 2);
      } else {
        TMP_COLOR.lerpColors(COLOR_CHARGE_MID, COLOR_CHARGE_HIGH, (ratio - 0.5) * 2);
      }
      const isShotMax = ratio >= 0.94;
      this.chargeArrowRimMesh.visible = isShotMax;
      if (isShotMax) {
        const flash = reducedMotion ? 0.65 : 0.5 + 0.5 * Math.sin(elapsed * 26);
        this.chargeArrowRimMesh.scale.set(sx * 1.1, 1, sz * 1.38);
        this.chargeArrowRimMat.color.lerpColors(COLOR_FIRE_B, COLOR_WHITE, flash);
        this.chargeArrowRimMat.opacity = 0.72 + flash * 0.28;
        TMP_COLOR.lerp(COLOR_WHITE, flash * 0.35);
      }
      this.chargeArrowMat.color.copy(TMP_COLOR);
      this.chargeArrowMat.opacity = 0.78 + ratio * 0.2;
    } else {
      this.chargeArrowGroup.visible = false;
      this.chargeArrowRimMesh.visible = false;
    }

    // Bonk charge wedge extending along bonkAimAngle: Gold -> Orange -> Crimson MAX + white flash ring.
    if (state.bonkCharging) {
      this.bonkGaugeGroup.visible = true;
      this.bonkGaugeGroup.rotation.y = state.facing - state.bonkAimAngle;
      this.bonkWedgeMesh.scale.set(0.92 + bonkRatio * 1.48, 1, 0.86 + bonkRatio * 0.48);
      if (bonkRatio < 0.5) {
        TMP_COLOR.lerpColors(COLOR_BONK_LOW, COLOR_BONK_MID, bonkRatio * 2);
      } else {
        TMP_COLOR.lerpColors(COLOR_BONK_MID, COLOR_BONK_MAX, (bonkRatio - 0.5) * 2);
      }
      const isBonkMax = bonkRatio >= 0.94;
      if (isBonkMax && !reducedMotion) {
        const flash = 0.5 + 0.5 * Math.sin(elapsed * 28);
        TMP_COLOR.lerp(COLOR_WHITE, flash * 0.45);
      }
      this.bonkWedgeMat.color.copy(TMP_COLOR);
      this.bonkWedgeMat.opacity = 0.72 + bonkRatio * 0.26;
      this.bonkMaxRing.visible = isBonkMax;
      if (isBonkMax) {
        const pulse = reducedMotion ? 1.0 : 0.96 + Math.sin(elapsed * 24) * 0.14;
        this.bonkMaxRing.scale.set(pulse, 1, pulse);
        this.bonkMaxRingMat.opacity = reducedMotion
          ? 0.88
          : 0.55 + 0.45 * Math.abs(Math.sin(elapsed * 20));
      }
    } else {
      this.bonkGaugeGroup.visible = false;
      this.bonkMaxRing.visible = false;
    }

    // On-fire or Turbo foot aura.
    const energized = state.onFire || state.turboTimer > 0 || state.rocketReady;
    this.fireAura.visible = energized;
    if (energized) {
      const pulse = reducedMotion ? 1.0 : 0.95 + Math.sin(elapsed * 14) * 0.12;
      this.fireAura.scale.set(pulse, 1, pulse);
      this.fireAuraMat.color.copy(
        state.turboTimer > 0 ? COLOR_CHARGE_LOW : state.rocketReady ? COLOR_ROCKET : COLOR_FIRE_A
      );
    }
  }
}

export class GoalieRig {
  readonly root = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly shadow: THREE.Mesh;
  private readonly faceMat: THREE.MeshLambertMaterial;
  private readonly freezeBlock = new THREE.Group();
  private readonly saveRingMat: THREE.MeshBasicMaterial;
  private isFrozenFace = false;

  constructor(reg: DisposalRegistry, goalieId: IceBonkGoalieId, team: IceBonkTeam) {
    const def = getGoalieDef(goalieId);
    const teamColor = TEAM_HEX[team];
    const widthScale = def.widthMult;

    this.shadow = buildBlobShadow(reg, 0.56 * widthScale, 0.45);
    this.root.add(this.shadow);

    // Goalie crease save-flash ring matched to GOALIE_BASE_RADIUS.
    const ringGeo = reg.trackGeo(new THREE.RingGeometry(0.46, 0.61, 24));
    ringGeo.rotateX(-Math.PI / 2);
    this.saveRingMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: teamColor,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, this.saveRingMat);
    ring.scale.set(widthScale, 1, 1);
    ring.position.y = 0.025;
    ring.renderOrder = 2;
    this.root.add(ring);

    this.bodyPivot.scale.setScalar(0.86);
    this.root.add(this.bodyPivot);

    const primaryMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.primaryHex }));
    const secondaryMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.secondaryHex }));
    const accentMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: def.accentHex }));
    const padMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#F8FBFF' }));
    const teamMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: teamColor }));
    const darkMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#1F2937' }));
    const woodMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D4A56A' }));

    // Wide sturdy goalie leg pads facing forward (+X).
    const padGeo = reg.trackGeo(new THREE.BoxGeometry(0.24, 0.6, 0.28));
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(0.24, 0.3, side * 0.25 * widthScale);
      const stripe = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(0.26, 0.11, 0.29)),
        teamMat
      );
      stripe.position.set(0.24, 0.42, side * 0.25 * widthScale);
      this.bodyPivot.add(pad, stripe);
    }

    // Chunky chest protector torso.
    const torsoGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.38, 0.32, 6, 12));
    torsoGeo.scale(0.88, 1.0, 1.08 * widthScale);
    const torso = new THREE.Mesh(torsoGeo, primaryMat);
    torso.position.y = 0.72;
    this.bodyPivot.add(torso);

    if (def.species === 'octopus') {
      // 4 cute curled stubby tentacles splaying around the base.
      const tentSegGeo = reg.trackGeo(new THREE.CapsuleGeometry(0.115, 0.28, 5, 8));
      const tentTipGeo = reg.trackGeo(new THREE.SphereGeometry(0.125, 8, 8));
      const suctionGeo = reg.trackGeo(new THREE.SphereGeometry(0.055, 6, 6));
      const tentAngles = [0.65, 2.45, -0.65, -2.45];
      for (const ang of tentAngles) {
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(ang) * 0.28, 0.22, Math.sin(ang) * 0.36 * widthScale);
        pivot.rotation.y = -ang;
        const arm = new THREE.Mesh(tentSegGeo, primaryMat);
        arm.rotation.z = -1.18;
        arm.position.set(0.16, -0.05, 0);
        const curl = new THREE.Mesh(tentTipGeo, primaryMat);
        curl.position.set(0.33, 0.02, 0);
        const padDot = new THREE.Mesh(suctionGeo, secondaryMat);
        padDot.position.set(0.24, -0.1, 0);
        pivot.add(arm, curl, padDot);
        this.bodyPivot.add(pivot);
      }
    } else if (def.species === 'knight') {
      // Broad shield-shaped chest pad mounted across front torso.
      const shieldGeo = reg.trackGeo(
        new THREE.ExtrudeGeometry(createShieldShape(), { depth: 0.09, bevelEnabled: false })
      );
      shieldGeo.rotateY(Math.PI / 2);
      const shield = new THREE.Mesh(shieldGeo, secondaryMat);
      shield.position.set(0.32, 0.74, 0);
      const innerShield = new THREE.Mesh(shieldGeo, teamMat);
      innerShield.scale.set(0.65, 0.65, 0.65);
      innerShield.position.set(0.37, 0.74, 0);
      this.bodyPivot.add(shield, innerShield);
    }

    const belt = new THREE.Mesh(
      reg.trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.11, 14)),
      def.species === 'santa' ? darkMat : teamMat
    );
    belt.scale.set(0.9, 1, 1.08 * widthScale);
    belt.position.y = 0.56;
    this.bodyPivot.add(belt);

    if (def.species === 'santa') {
      const buckle = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(0.1, 0.14, 0.18)),
        accentMat
      );
      buckle.position.set(0.35, 0.56, 0);
      this.bodyPivot.add(buckle);
    }

    // Blocker glove (left -Z) & Catch glove (right +Z).
    const blocker = new THREE.Mesh(
      reg.trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.24)),
      teamMat
    );
    blocker.position.set(0.28, 0.72, -0.5 * widthScale);
    const catcher = new THREE.Mesh(
      reg.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
      accentMat
    );
    catcher.scale.set(0.75, 1.15, 1.05);
    catcher.position.set(0.28, 0.76, 0.5 * widthScale);
    this.bodyPivot.add(blocker, catcher);

    // Wide goalie stick across front ice.
    const stickShaft = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(0.06, 0.85, 0.06)), woodMat);
    stickShaft.position.set(0.38, 0.44, -0.45 * widthScale);
    stickShaft.rotation.x = 0.55;
    const stickPaddle = new THREE.Mesh(reg.trackGeo(new THREE.BoxGeometry(0.07, 0.2, 0.58)), teamMat);
    stickPaddle.position.set(0.4, 0.14, -0.15);
    this.bodyPivot.add(stickShaft, stickPaddle);

    // Chunky head tilted slightly up.
    const headGroup = new THREE.Group();
    headGroup.position.set(0.04, 1.28, 0);
    headGroup.rotation.z = 0.2;
    this.bodyPivot.add(headGroup);

    const headR = 0.31;
    const headSphere = new THREE.Mesh(
      reg.trackGeo(new THREE.SphereGeometry(headR, 14, 12)),
      def.species === 'santa' ? reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFE0BD' })) : primaryMat
    );
    headGroup.add(headSphere);

    const faceGeo = reg.trackGeo(new THREE.CircleGeometry(headR * 0.7, 16));
    faceGeo.rotateY(Math.PI / 2);
    this.faceMat = reg.trackMat(
      new THREE.MeshLambertMaterial({
        map: getFaceTexture(3),
        color: def.species === 'santa' ? '#FFFFFF' : def.species === 'snowman' ? '#F2F9FF' : '#FFF4E6',
      })
    );
    const faceMesh = new THREE.Mesh(faceGeo, this.faceMat);
    faceMesh.position.set(headR * 0.88, 0.0, 0);
    headGroup.add(faceMesh);

    if (def.species === 'walrus') {
      const stacheGeo = reg.trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
      stacheGeo.scale(0.8, 0.65, 1.15);
      const tuskGeo = reg.trackGeo(new THREE.ConeGeometry(0.048, 0.28, 6));
      for (const side of [-1, 1]) {
        const stache = new THREE.Mesh(stacheGeo, secondaryMat);
        stache.position.set(0.3, -0.09, side * 0.09);
        const tusk = new THREE.Mesh(tuskGeo, padMat);
        tusk.position.set(0.33, -0.22, side * 0.11);
        tusk.rotation.z = Math.PI - 0.15;
        headGroup.add(stache, tusk);
      }
      const cap = new THREE.Mesh(
        reg.trackGeo(new THREE.SphereGeometry(headR * 1.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        accentMat
      );
      cap.position.y = 0.04;
      headGroup.add(cap);
    } else if (def.species === 'snowman') {
      const carrot = new THREE.Mesh(reg.trackGeo(new THREE.ConeGeometry(0.06, 0.26, 6)), accentMat);
      carrot.rotation.z = -Math.PI / 2;
      carrot.position.set(0.38, -0.02, 0);
      const brim = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 14)), darkMat);
      brim.position.y = 0.25;
      const hatTop = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 12)), darkMat);
      hatTop.position.y = 0.43;
      const hatBand = new THREE.Mesh(reg.trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 12)), teamMat);
      hatBand.position.y = 0.3;
      headGroup.add(carrot, brim, hatTop, hatBand);
    } else if (def.species === 'santa') {
      const beard = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), padMat);
      beard.scale.set(0.75, 0.85, 1.05);
      beard.position.set(0.22, -0.22, 0);
      const hatTrim = new THREE.Mesh(reg.trackGeo(new THREE.TorusGeometry(headR * 0.94, 0.07, 6, 14)), padMat);
      hatTrim.rotateX(Math.PI / 2);
      hatTrim.position.y = 0.16;
      const hatCone = new THREE.Mesh(reg.trackGeo(new THREE.ConeGeometry(0.28, 0.5, 10)), primaryMat);
      hatCone.position.set(-0.08, 0.42, 0);
      hatCone.rotation.z = 0.35;
      const pom = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), padMat);
      pom.position.set(-0.22, 0.62, 0);
      headGroup.add(beard, hatTrim, hatCone, pom);
    } else if (def.species === 'octopus') {
      const dome = new THREE.Mesh(
        reg.trackGeo(new THREE.SphereGeometry(headR * 1.12, 14, 10)),
        primaryMat
      );
      dome.scale.set(1.04, 1.14, 1.08);
      dome.position.set(-0.02, 0.08, 0);
      const band = new THREE.Mesh(
        reg.trackGeo(new THREE.TorusGeometry(headR * 1.08, 0.055, 8, 18)),
        accentMat
      );
      band.rotateX(Math.PI / 2);
      band.position.y = 0.16;
      const badge = new THREE.Mesh(
        reg.trackGeo(new THREE.ExtrudeGeometry(createStarShape(0.085, 0.04, 5), { depth: 0.04, bevelEnabled: false })),
        accentMat
      );
      badge.rotation.y = Math.PI / 2;
      badge.position.set(headR * 1.1, 0.17, 0);
      headGroup.add(dome, band, badge);
    } else if (def.species === 'knight') {
      const tinMat = reg.trackMat(
        new THREE.MeshPhongMaterial({ color: def.primaryHex, shininess: 95, specular: '#EBF5FF' })
      );
      const helmCyl = new THREE.Mesh(
        reg.trackGeo(new THREE.CylinderGeometry(headR * 1.08, headR * 1.14, headR * 1.1, 14)),
        tinMat
      );
      helmCyl.position.y = 0.04;
      const helmDome = new THREE.Mesh(
        reg.trackGeo(new THREE.SphereGeometry(headR * 1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        tinMat
      );
      helmDome.position.y = 0.2;
      const slit = new THREE.Mesh(
        reg.trackGeo(new THREE.BoxGeometry(0.14, 0.1, headR * 1.44)),
        darkMat
      );
      slit.position.set(headR * 0.94, 0.14, 0);
      const plume1 = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.125, 8, 8)), accentMat);
      plume1.scale.set(1.35, 0.95, 0.65);
      plume1.position.set(0.02, 0.58, 0);
      const plume2 = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.115, 8, 8)), accentMat);
      plume2.scale.set(1.4, 0.85, 0.6);
      plume2.position.set(-0.18, 0.56, 0);
      const plume3 = new THREE.Mesh(reg.trackGeo(new THREE.ConeGeometry(0.095, 0.28, 7)), accentMat);
      plume3.rotation.z = Math.PI * 0.62;
      plume3.position.set(-0.34, 0.48, 0);
      headGroup.add(helmCyl, helmDome, slit, plume1, plume2, plume3);
    } else if (def.species === 'panda') {
      const earGeo = reg.trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, darkMat);
        ear.position.set(-0.02, 0.26, side * 0.24);
        headGroup.add(ear);
      }
      const bambooCap = new THREE.Mesh(
        reg.trackGeo(new THREE.SphereGeometry(headR * 1.07, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46)),
        accentMat
      );
      bambooCap.position.y = 0.05;
      headGroup.add(bambooCap);
    }

    // Semi-transparent Ice Cream Freeze block wrapping goalie when frozenTimer > 0.
    const iceMat = reg.trackMat(
      new THREE.MeshPhongMaterial({
        color: '#8CE7FF',
        emissive: '#38BDF8',
        emissiveIntensity: 0.22,
        shininess: 110,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    const cube = new THREE.Mesh(
      reg.trackGeo(new THREE.BoxGeometry(1.12, 1.72, 1.28 * widthScale)),
      iceMat
    );
    cube.position.y = 0.86;
    const swirlMat = reg.trackMat(
      new THREE.MeshLambertMaterial({ color: '#FF9EBB', emissive: '#FF5D8F', emissiveIntensity: 0.15 })
    );
    const scoop = new THREE.Mesh(reg.trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), swirlMat);
    scoop.position.y = 1.94;
    const cone = new THREE.Mesh(reg.trackGeo(new THREE.ConeGeometry(0.24, 0.48, 8)), woodMat);
    cone.rotation.z = Math.PI - 0.18;
    cone.position.set(0.18, 2.24, 0);
    this.freezeBlock.add(cube, scoop, cone);
    this.freezeBlock.visible = false;
    this.root.add(this.freezeBlock);
  }

  update(state: IceBonkGoalieState, _dt: number, elapsed: number, reducedMotion: boolean): void {
    this.root.position.set(state.x, 0, state.z);
    this.root.rotation.y = -state.facing;

    const frozen = state.frozenTimer > 0;
    if (frozen !== this.isFrozenFace) {
      this.isFrozenFace = frozen;
      this.faceMat.map = getFaceTexture(frozen ? 2 : 3);
    }

    const hop = frozen || reducedMotion ? 0 : Math.abs(Math.sin(state.hopPhase)) * 0.08;
    this.bodyPivot.position.y = hop;
    const shadowScale = Math.max(0.7, 1.0 - hop * 0.5);
    this.shadow.scale.set(shadowScale, shadowScale, shadowScale);

    // Save flash ring highlight.
    if (state.saveFlashTimer > 0) {
      const f = Math.min(1, state.saveFlashTimer / 0.28);
      this.saveRingMat.color.set('#FFE04A');
      this.saveRingMat.opacity = 0.65 + f * 0.35;
    } else {
      this.saveRingMat.color.set(TEAM_HEX[state.team]);
      this.saveRingMat.opacity = 0.65;
    }

    // Ice Cream Freeze statue reveal.
    this.freezeBlock.visible = frozen;
    if (frozen) {
      const pop = Math.min(1, state.frozenTimer < 0.3 ? state.frozenTimer / 0.3 : 1);
      const s = 0.85 + 0.15 * pop;
      this.freezeBlock.scale.set(s, s, s);
      if (!reducedMotion) {
        this.freezeBlock.rotation.y = Math.sin(elapsed * 2.2) * 0.04;
      }
    }
  }
}

export class PuckRig {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly shadow: THREE.Mesh;
  private readonly glowRing: THREE.Mesh;
  private readonly glowMat: THREE.MeshBasicMaterial;
  private curScale = 1.0;

  constructor(reg: DisposalRegistry) {
    this.shadow = buildBlobShadow(reg, PUCK_BASE_RADIUS * 1.45, 0.45);
    this.root.add(this.shadow);

    // Single playfield luminous accent when puck is fiery or rocket-charged.
    const glowGeo = reg.trackGeo(new THREE.RingGeometry(PUCK_BASE_RADIUS * 1.05, PUCK_BASE_RADIUS * 1.9, 24));
    glowGeo.rotateX(-Math.PI / 2);
    this.glowMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: COLOR_FIRE_A.getHex(),
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.glowRing = new THREE.Mesh(glowGeo, this.glowMat);
    this.glowRing.position.y = 0.032;
    this.glowRing.renderOrder = 3;
    this.glowRing.visible = false;
    this.root.add(this.glowRing);

    const puckMat = reg.trackMat(
      new THREE.MeshPhongMaterial({
        color: '#1A2433',
        emissive: '#0B121C',
        emissiveIntensity: 0.25,
        shininess: 95,
        specular: '#7CAAD0',
      })
    );
    const bevelCyl = new THREE.Mesh(
      reg.trackGeo(new THREE.CylinderGeometry(PUCK_BASE_RADIUS * 0.96, PUCK_BASE_RADIUS * 1.04, 0.16, 18)),
      puckMat
    );
    bevelCyl.position.y = 0.09;
    this.body.add(bevelCyl);

    // Crisp white highlight ring on top so puck reads clearly on dark AND bright ice.
    const rimGeo = reg.trackGeo(new THREE.RingGeometry(PUCK_BASE_RADIUS * 0.56, PUCK_BASE_RADIUS * 0.84, 18));
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = reg.trackMat(new THREE.MeshBasicMaterial({ color: '#F0F7FC' }));
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = 0.175;
    this.body.add(rim);

    // Tiny center star emblem to show spin clearly.
    const dotGeo = reg.trackGeo(new THREE.CircleGeometry(PUCK_BASE_RADIUS * 0.34, 5));
    dotGeo.rotateX(-Math.PI / 2);
    const dotMat = reg.trackMat(new THREE.MeshBasicMaterial({ color: '#F5B727' }));
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.y = 0.178;
    this.body.add(dot);

    this.root.add(this.body);
  }

  update(state: IceBonkPuckState, dt: number, elapsed: number, reducedMotion: boolean): void {
    this.root.position.set(state.x, 0, state.z);
    const targetScale = state.radius / PUCK_BASE_RADIUS;
    const smooth = 1 - Math.exp(-12 * Math.min(0.08, Math.max(0.001, dt)));
    this.curScale += (targetScale - this.curScale) * smooth;

    this.body.scale.set(this.curScale, Math.min(1.4, this.curScale * 0.85 + 0.15), this.curScale);
    this.body.rotation.y = state.spin;

    const shadowScale = this.curScale * 1.05;
    this.shadow.scale.set(shadowScale, shadowScale, shadowScale);

    const activeGlow = state.isFire || state.isRocket;
    this.glowRing.visible = activeGlow;
    if (activeGlow) {
      const pulse = reducedMotion ? 1.0 : 0.94 + Math.sin(elapsed * 18) * 0.14;
      this.glowRing.scale.set(this.curScale * pulse, 1, this.curScale * pulse);
      if (state.isRocket) {
        TMP_COLOR.lerpColors(COLOR_ROCKET, COLOR_FIRE_B, 0.5 + 0.5 * Math.sin(elapsed * 14));
      } else {
        TMP_COLOR.lerpColors(COLOR_FIRE_A, COLOR_FIRE_B, 0.5 + 0.5 * Math.sin(elapsed * 11));
      }
      this.glowMat.color.copy(TMP_COLOR);
    }
  }
}

export class PowerUpRig {
  readonly root = new THREE.Group();
  private readonly spinner = new THREE.Group();
  private readonly beaconMat: THREE.MeshBasicMaterial;
  private readonly models: Record<IceBonkPowerUpKind, THREE.Group>;
  private activeKind: IceBonkPowerUpKind | null = null;

  constructor(reg: DisposalRegistry) {
    const shadow = buildBlobShadow(reg, 0.52, 0.36);
    this.root.add(shadow);

    const beaconGeo = reg.trackGeo(new THREE.RingGeometry(0.46, 0.68, 24));
    beaconGeo.rotateX(-Math.PI / 2);
    this.beaconMat = reg.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#F5B727',
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    const beacon = new THREE.Mesh(beaconGeo, this.beaconMat);
    beacon.position.y = 0.03;
    beacon.renderOrder = 3;
    this.root.add(beacon);

    this.spinner.position.y = 0.68;
    this.root.add(this.spinner);

    // 1. Rocket Puck silhouette
    const rocket = new THREE.Group();
    const rBody = new THREE.Mesh(
      reg.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.56, 10)),
      reg.trackMat(new THREE.MeshPhongMaterial({ color: '#D63A32', shininess: 70 }))
    );
    const rNose = new THREE.Mesh(
      reg.trackGeo(new THREE.ConeGeometry(0.18, 0.28, 10)),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#F5B727' }))
    );
    rNose.position.y = 0.42;
    const finGeo = reg.trackGeo(new THREE.BoxGeometry(0.06, 0.24, 0.22));
    const finMat = reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(Math.cos(a) * 0.22, -0.18, Math.sin(a) * 0.22);
      fin.rotation.y = -a;
      rocket.add(fin);
    }
    rocket.rotation.z = -0.35;
    rocket.add(rBody, rNose);

    // 2. Jumbo Star-Puck silhouette
    const jumbo = new THREE.Group();
    const jDisc = new THREE.Mesh(
      reg.trackGeo(new THREE.CylinderGeometry(0.4, 0.42, 0.22, 16)),
      reg.trackMat(new THREE.MeshPhongMaterial({ color: '#1E293B', shininess: 90 }))
    );
    const jRim = new THREE.Mesh(
      reg.trackGeo(new THREE.TorusGeometry(0.39, 0.065, 8, 18)),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#F5B727' }))
    );
    jRim.rotation.x = Math.PI / 2;
    jRim.position.y = 0.08;
    const jStar = new THREE.Mesh(
      reg.trackGeo(new THREE.ExtrudeGeometry(createStarShape(0.22, 0.1, 5), { depth: 0.06, bevelEnabled: false })),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFE04A' }))
    );
    jStar.rotation.x = -Math.PI / 2;
    jStar.position.y = 0.12;
    jumbo.rotation.x = 0.4;
    jumbo.add(jDisc, jRim, jStar);

    // 3. Ice Cream Freeze silhouette
    const freeze = new THREE.Group();
    const wafer = new THREE.Mesh(
      reg.trackGeo(new THREE.ConeGeometry(0.22, 0.56, 8)),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#D9A05B' }))
    );
    wafer.rotation.x = Math.PI;
    wafer.position.y = -0.14;
    const scoop1 = new THREE.Mesh(
      reg.trackGeo(new THREE.SphereGeometry(0.25, 10, 8)),
      reg.trackMat(new THREE.MeshPhongMaterial({ color: '#7AE2F5', shininess: 60 }))
    );
    scoop1.position.y = 0.2;
    const scoop2 = new THREE.Mesh(
      reg.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
      reg.trackMat(new THREE.MeshPhongMaterial({ color: '#FF9EBB', shininess: 60 }))
    );
    scoop2.position.y = 0.45;
    freeze.add(wafer, scoop1, scoop2);

    // 4. Turbo Skates medallion silhouette
    const turbo = new THREE.Group();
    const disc = new THREE.Mesh(
      reg.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 14)),
      reg.trackMat(new THREE.MeshPhongMaterial({ color: '#1A8ED8', shininess: 75 }))
    );
    disc.rotation.x = Math.PI / 2;
    const boltShape = new THREE.Shape();
    boltShape.moveTo(0.05, 0.24);
    boltShape.lineTo(-0.14, -0.02);
    boltShape.lineTo(0.0, -0.02);
    boltShape.lineTo(-0.08, -0.25);
    boltShape.lineTo(0.16, 0.04);
    boltShape.lineTo(0.02, 0.04);
    boltShape.closePath();
    const bolt = new THREE.Mesh(
      reg.trackGeo(new THREE.ExtrudeGeometry(boltShape, { depth: 0.18, bevelEnabled: false })),
      reg.trackMat(new THREE.MeshLambertMaterial({ color: '#FFE04A' }))
    );
    bolt.position.z = -0.09;
    turbo.add(disc, bolt);

    this.models = { rocket, jumbo, freeze, turbo };
    for (const grp of Object.values(this.models)) {
      grp.visible = false;
      this.spinner.add(grp);
    }
    this.root.visible = false;
  }

  update(state: IceBonkPowerUpState, _dt: number, elapsed: number, reducedMotion: boolean): void {
    this.root.visible = state.active;
    if (!state.active) return;

    this.root.position.set(state.x, 0, state.z);
    if (this.activeKind !== state.kind) {
      this.activeKind = state.kind;
      for (const [k, grp] of Object.entries(this.models) as Array<[IceBonkPowerUpKind, THREE.Group]>) {
        grp.visible = k === state.kind;
      }
      const hex =
        state.kind === 'rocket'
          ? '#D63A32'
          : state.kind === 'jumbo'
            ? '#F5B727'
            : state.kind === 'freeze'
              ? '#5FD2F5'
              : '#1A8ED8';
      this.beaconMat.color.set(hex);
    }

    const bob = reducedMotion ? 0 : Math.sin(state.bobPhase) * 0.14;
    this.spinner.position.y = 0.72 + bob;
    if (!reducedMotion) {
      this.spinner.rotation.y = elapsed * 2.4;
      const pulse = 0.92 + Math.sin(elapsed * 5.2) * 0.1;
      this.beaconMat.opacity = 0.55 + Math.sin(elapsed * 5.2) * 0.25;
      this.root.scale.set(pulse, 1, pulse);
    } else {
      this.root.scale.set(1, 1, 1);
    }
  }
}
