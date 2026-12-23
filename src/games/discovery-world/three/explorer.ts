import * as THREE from 'three';
import type { DiscoveryAvatarGender, DiscoveryEquippedCosmetics } from '../../../core/types';
import {
  BOW,
  HAIR,
  OUTFITS,
  SKIN,
  SKIN_SHADE,
  botPalette,
  outfitLook,
  paintFace,
  type OutfitLook,
} from '../art/explorerArt';
import { paintOutfit } from '../art/outfitArt';
import type { DiscoveryAvatarMood, DiscoveryAvatarZoneMode } from '../types';
import {
  Sculpture,
  ToyPaints,
  WHOLE,
  painted,
  skipTaps,
  starShape,
  tapTarget,
  turned,
  wantsCalm,
  whitened,
  type PartOptions,
} from './craft';
import type { DisposalRegistry } from './shared';

export interface ChildAvatarOptions {
  gender: DiscoveryAvatarGender;
  zoneMode: DiscoveryAvatarZoneMode;
  equipped: DiscoveryEquippedCosmetics;
  /** Leaves the mouth off the painted face, for the world where it is a puzzle piece. */
  mouthless?: boolean;
}

export interface ChildAvatarRig {
  group: THREE.Group;
  head: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  setMood: (mood: DiscoveryAvatarMood) => void;
  animateIdle: (t: number) => void;
  animateRun: (t: number) => void;
  animateFloat: (t: number) => void;
}

const HEAD = 0.36;
const BODY_Y = 0.78;
const HEAD_Y = 1.27;

/** Chest and hips, evenly spaced in height so the jacket picture is not stretched. */
const TORSO = [0.175, 0.24, 0.262, 0.266, 0.258, 0.243, 0.217, 0.17, 0.09].map(
  (r, i) => [r, -0.34 + i * 0.085] as const
);

/** How far down the hair reaches, by angle from the middle of the forehead. */
const HAIRLINES: Record<DiscoveryAvatarGender, ReadonlyArray<readonly [number, number]>> = {
  boy: [[0, 1.02], [0.7, 1.06], [1.05, 1.24], [1.3, 1.52], [1.46, 1.34], [1.8, 1.4], [2.2, 1.98], [Math.PI, 2.2]],
  girl: [[0, 0.8], [0.3, 1.0], [0.8, 1.16], [1.1, 1.36], [1.32, 1.74], [1.48, 1.5], [1.85, 1.6], [2.2, 2.1], [Math.PI, 2.3]],
};

function hairline(gender: DiscoveryAvatarGender, angle: number): number {
  const line = HAIRLINES[gender];
  const a = Math.abs(angle);
  const i = Math.max(1, line.findIndex(([at]) => at >= a - 1e-6));
  const [a0, y0] = line[i - 1];
  const [a1, y1] = line[i];
  const t = (a - a0) / (a1 - a0);
  const locks = a < 1.15 ? Math.abs(Math.sin(angle * 2.9 + (gender === 'boy' ? 0.7 : 0))) * 0.17 : 0;
  return y0 + (y1 - y0) * t * t * (3 - 2 * t) + locks;
}

function hairShell(gender: DiscoveryAvatarGender): THREE.BufferGeometry {
  const cols = 40;
  const rows = 4;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= cols; i++) {
    const angle = -Math.PI + (i / cols) * Math.PI * 2;
    const edge = hairline(gender, angle);
    for (let j = 0; j <= rows + 1; j++) {
      const tucked = j > rows;
      const t = tucked ? 1 : j / rows;
      const theta = edge * t + (tucked ? 0.03 : 0);
      const strand = Math.sin(angle * 11 + 1.2) * 0.006 * t;
      const r = tucked ? HEAD - 0.012 : HEAD + 0.03 + Math.sin(t * Math.PI) * 0.012 + strand;
      position.push(Math.sin(theta) * Math.sin(angle) * r, Math.cos(theta) * r, Math.sin(theta) * Math.cos(angle) * r);
    }
  }
  const width = rows + 2;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j <= rows; j++) {
      const a = i * width + j;
      if (j > 0) index.push(a, a + 1, a + width);
      index.push(a + 1, a + width + 1, a + width);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function hairPaint(gender: DiscoveryAvatarGender): (p: THREE.Vector3, out: THREE.Color) => void {
  const { base, shine } = HAIR[gender];
  const dark = new THREE.Color(base);
  const light = new THREE.Color(shine);
  return (p, out) => {
    const height = p.y / HEAD;
    const band = Math.max(0, 1 - Math.abs(height - 0.78) / 0.16);
    out.copy(dark).lerp(light, band * (0.55 + 0.45 * Math.sin(Math.atan2(p.x, p.z) * 11 + 1.2)));
  };
}

const COVERS_CROWN = new Set(['head-zone-hardhat', 'head-gold-hardhat', 'head-explorer-cap']);

function addHeadwear(s: Sculpture, id: string, lift: number): void {
  const gloss: PartOptions = { surface: 'gloss' };
  if (id === 'head-zone-hardhat' || id === 'head-gold-hardhat') {
    const gold = id === 'head-gold-hardhat';
    const shell = gold ? '#E8A21C' : '#F7C52E';
    const edge = gold ? '#C98312' : '#E0A41B';
    s.add(new THREE.SphereGeometry(HEAD + 0.062, 20, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), shell, { ...gloss, at: [0, 0.12 + lift, 0] });
    s.drum(HEAD + 0.1, HEAD + 0.11, 0.045, edge, { ...gloss, at: [0, 0.125 + lift, 0.03], segments: 22 });
    for (const [x, r] of [[0, 0.44], [-0.14, 0.405], [0.14, 0.405]])
      s.hoop(r, 0.026, edge, { ...gloss, at: [x, 0.12 + lift, 0], turn: [0, Math.PI / 2, 0], arc: Math.PI, segments: 14, tiny: true });
    if (gold) {
      s.drum(0.075, 0.075, 0.07, '#4A5A66', { ...gloss, at: [0, 0.27 + lift, HEAD + 0.05], turn: [Math.PI / 2, 0, 0], tiny: true });
      s.drum(0.055, 0.055, 0.02, '#FFF6C8', { surface: 'lit', at: [0, 0.27 + lift, HEAD + 0.09], turn: [Math.PI / 2, 0, 0] });
    }
  } else if (id === 'head-astro-star') {
    s.hoop(HEAD + 0.045, 0.032, '#2FA3D4', { ...gloss, at: [0, 0.03 + lift, 0], arc: Math.PI, segments: 20 });
    for (const side of [-1, 1]) {
      s.hoop(0.026, 0.01, '#F4F6F8', { at: [side * 0.2, 0.42 + lift, 0], turn: [Math.PI / 2, 0, 0], segments: 8, tiny: true });
      s.drum(0.014, 0.014, 0.16, '#2FA3D4', { at: [side * 0.225, 0.45 + lift, 0], turn: [0, 0, -side * 0.28], segments: 6, tiny: true });
      s.add(starShape(0.105, 0.045), '#F8CB3C', { ...gloss, at: [side * 0.255, 0.56 + lift, 0], turn: [0, 0, -side * 0.2] });
    }
  } else if (id === 'head-explorer-cap') {
    s.add(new THREE.SphereGeometry(HEAD + 0.06, 20, 6, 0, Math.PI * 2, 0, Math.PI * 0.48), '#2F8F86', { at: [0, 0.11 + lift, 0] });
    s.drum(0.29, 0.31, 0.035, '#F0833A', { at: [0, 0.155 + lift, 0.24], turn: [0.1, 0, 0], size: [1, 1, 0.95], segments: 18 });
    s.hoop(HEAD + 0.055, 0.022, '#1F6B64', { at: [0, 0.135 + lift, 0], turn: [Math.PI / 2, 0, 0], tiny: true });
    s.ball(0.035, '#F0833A', { at: [0, 0.53 + lift, 0], segments: 7, tiny: true });
    s.add(starShape(0.085, 0.03), '#F8CB3C', { ...gloss, at: [0, 0.32 + lift, 0.375], turn: [-0.46, 0, 0], tiny: true });
  } else if (id === 'head-crown-scientist') {
    s.add(turned([[0.205, -0.07], [0.225, -0.02], [0.25, 0.07], [0.215, 0.07], [0.18, -0.05]], 18), '#F2B22C', { ...gloss, at: [0, 0.4 + lift, 0] });
    s.hoop(0.212, 0.022, '#D08B14', { ...gloss, at: [0, 0.345 + lift, 0], turn: [Math.PI / 2, 0, 0], segments: 18, tiny: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      s.drum(0, 0.075, 0.15, '#F2B22C', { ...gloss, at: [Math.sin(a) * 0.225, 0.53 + lift, Math.cos(a) * 0.225], segments: 6 });
      s.ball(0.032, i % 2 ? '#E4573D' : '#2FA3D4', { ...gloss, at: [Math.sin(a) * 0.228, 0.62 + lift, Math.cos(a) * 0.228], segments: 7, tiny: true });
    }
    s.add(new THREE.OctahedronGeometry(0.062, 0), '#9A5CE0', { ...gloss, at: [0, 0.41 + lift, 0.245], tiny: true });
  }
}

/** The finger targets of the figure keep the size they always had, whatever it wears. */
function headTaps(disposal: DisposalRegistry, gender: DiscoveryAvatarGender, hat: string, lift: number, space: boolean): THREE.Mesh {
  const ball = (r: number, options?: PartOptions): [THREE.BufferGeometry, PartOptions?] => [new THREE.SphereGeometry(r, 14, 10), options];
  const parts: Array<[THREE.BufferGeometry, PartOptions?]> = [
    ball(HEAD + 0.012),
    ball(0.075, { at: [-0.34, -0.02, 0] }),
    ball(0.075, { at: [0.34, -0.02, 0] }),
    [new THREE.SphereGeometry(HEAD + 0.022, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), { turn: [-0.32, 0, 0] }],
  ];
  if (gender === 'girl') parts.push(ball(0.135, { at: [-0.35, 0.16, -0.06] }), ball(0.135, { at: [0.35, 0.16, -0.06] }));
  else parts.push(ball(0.14, { at: [0.05, 0.31, 0.17], size: [1.4, 0.65, 1.1] }));
  if (space) parts.push(ball(HEAD + 0.11));
  if (hat.endsWith('hardhat')) {
    parts.push([new THREE.SphereGeometry(HEAD + 0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), { at: [0, 0.08 + lift, 0] }]);
    parts.push([new THREE.CylinderGeometry(HEAD + 0.1, HEAD + 0.1, 0.04, 18), { at: [0, 0.09 + lift, 0.04] }]);
  } else if (hat === 'head-astro-star') {
    for (const side of [-1, 1]) parts.push(ball(0.085, { at: [side * 0.25, 0.52 + lift, 0] }));
  } else if (hat === 'head-explorer-cap') {
    parts.push([new THREE.SphereGeometry(HEAD + 0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), { at: [0, 0.09 + lift, 0] }]);
    parts.push([new THREE.BoxGeometry(0.42, 0.04, 0.28), { at: [0, 0.12 + lift, 0.3] }]);
  } else if (hat === 'head-crown-scientist') {
    parts.push([new THREE.CylinderGeometry(0.24, 0.2, 0.25, 12), { at: [0, 0.43 + lift, 0] }]);
  }
  return tapTarget(disposal, ...parts);
}

export function createChildAvatarMesh(disposal: DisposalRegistry, options: ChildAvatarOptions): ChildAvatarRig {
  const { gender, zoneMode, equipped, mouthless = false } = options;
  const look: OutfitLook = outfitLook(zoneMode, equipped.outfit);
  const colours = OUTFITS[look];
  const space = zoneMode === 'space';
  const paints = new ToyPaints(disposal);
  const group = new THREE.Group();
  group.name = 'child-avatar';

  const body = new THREE.Group();
  body.position.y = BODY_Y;
  const jacket = paints.pictured(painted(disposal, 512, 256, (ctx) => paintOutfit(ctx, look)));
  const chest = new Sculpture().add(turned(TORSO, 20), 0xffffff, { shade: 0.16, picture: WHOLE }).build(disposal, paints, { dull: jacket, receive: true });
  const kit = new Sculpture();
  if (space) {
    kit.box([0.36, 0.42, 0.17], '#E3E9EE', { at: [0, 0.03, -0.27], bevel: 0.05 });
    kit.box([0.2, 0.1, 0.03], '#1F87B8', { at: [0, 0.12, -0.36], tiny: true });
    for (const side of [-1, 1]) {
      kit.pill(0.055, 0.26, '#F0833A', { at: [side * 0.13, 0.0, -0.36], segments: 8, tiny: true });
      kit.hoop(0.13, 0.022, '#8FA1AD', { at: [side * 0.13, 0.06, -0.08], turn: [0, Math.PI / 2, 0], arc: Math.PI, segments: 8, tiny: true });
    }
  } else if (look === 'explorer') {
    kit.hoop(0.115, 0.05, colours.trim, { at: [0, 0.27, 0.01], turn: [Math.PI / 2 - 0.12, 0, 0], segments: 14 });
    kit.ball(0.045, '#C5402A', { at: [0, 0.225, 0.155], segments: 8, tiny: true });
    for (const side of [-1, 1])
      kit.drum(0, 0.055, 0.15, colours.trim, { at: [side * 0.05, 0.145, 0.225], turn: [0.22, 0, side * 0.42], size: [1, 1, 0.45], segments: 6, tiny: true });
    kit.box([0.26, 0.28, 0.13], '#B4562F', { at: [0, 0.03, -0.27], bevel: 0.05 });
    kit.box([0.2, 0.1, 0.05], '#D07C48', { at: [0, -0.02, -0.34], tiny: true });
  } else {
    kit.hoop(0.12, 0.04, colours.sleeve, { at: [0, 0.27, 0], turn: [Math.PI / 2 - 0.12, 0, 0], segments: 14 });
  }
  body.add(chest, kit.build(disposal, paints));
  const bodyTaps: Array<[THREE.BufferGeometry, PartOptions?]> = [[new THREE.CapsuleGeometry(0.248, 0.28, 4, 14)]];
  if (space) bodyTaps.push([new THREE.BoxGeometry(0.32, 0.36, 0.16), { at: [0, 0.04, -0.24] }]);
  body.add(tapTarget(disposal, ...bodyTaps));
  group.add(body);

  const hands = space ? colours.trim : SKIN;
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 0.94, 0);
    const arm = new Sculpture()
      .pill(0.086, 0.17, colours.sleeve, { at: [0, -0.115, 0] })
      .hoop(0.07, 0.026, space ? colours.badge : colours.torso, { at: [0, -0.245, 0], turn: [Math.PI / 2, 0, 0], segments: 12, tiny: true })
      .ball(0.09, hands, { at: [0, -0.315, 0], size: [0.92, 1, 0.8], segments: 10, tiny: true })
      .ball(0.036, hands, { at: [-side * 0.065, -0.29, 0.045], segments: 7, tiny: true });
    if (space) arm.box([0.05, 0.1, 0.09], colours.trim, { at: [side * 0.075, -0.09, 0], tiny: true });
    pivot.add(
      arm.build(disposal, paints),
      tapTarget(disposal, [new THREE.CapsuleGeometry(0.085, 0.2, 3, 8), { at: [0, -0.14, 0] }], [new THREE.SphereGeometry(0.09, 8, 6), { at: [0, -0.31, 0] }])
    );
    group.add(pivot);
    return pivot;
  };
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.48, 0);
    const sole = space ? '#5A6B78' : '#F4EBDD';
    const leg = new Sculpture()
      .pill(0.1, 0.13, colours.pants, { at: [0, -0.14, 0] })
      .drum(0.112, 0.105, 0.09, space ? colours.trim : colours.pants, { at: [0, -0.262, 0], segments: 12, tiny: true })
      .ball(0.112, colours.shoe, { at: [0, -0.362, 0.045], size: [0.98, 0.8, 1.32], segments: 11 })
      .drum(0.1, 0.104, 0.04, sole, { at: [0, -0.438, 0.045], size: [1.06, 1, 1.42], segments: 12, tiny: true });
    if (!space) leg.box([0.09, 0.022, 0.03], '#F4EBDD', { at: [0, -0.283, 0.105], turn: [0.5, 0, 0], tiny: true });
    pivot.add(
      leg.build(disposal, paints),
      tapTarget(disposal, [new THREE.CapsuleGeometry(0.095, 0.18, 3, 8), { at: [0, -0.18, 0] }], [
        new THREE.SphereGeometry(0.115, 8, 6),
        { at: [0, -0.38, 0.04], size: [1, 0.72, 1.32] },
      ])
    );
    group.add(pivot);
    return pivot;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const head = new THREE.Group();
  head.position.y = HEAD_Y;
  group.add(head);
  const hat = equipped.head === 'default-head' && zoneMode === 'construction' ? 'head-zone-hardhat' : equipped.head;
  const lift = space ? 0.1 : 0;
  const covered = COVERS_CROWN.has(hat);
  const hair = hairPaint(gender);
  const features = new Sculpture()
    .ball(HEAD, SKIN, { segments: 20, shade: 0.1 })
    .add(hairShell(gender), hair, { shade: 0.1, tiny: true });
  for (const side of [-1, 1]) {
    features.ball(0.078, SKIN, { at: [side * 0.35, -0.02, 0.0], size: [0.62, 1, 0.8], segments: 9, tiny: true });
    features.ball(0.045, SKIN_SHADE, { at: [side * 0.375, -0.02, 0.022], size: [0.62, 1, 0.8], segments: 7, tiny: true });
    if (gender === 'girl') {
      const y = covered ? -0.12 : 0.17;
      const x = covered ? 0.4 : 0.37;
      features.ball(0.14, hair, { at: [side * x, y, -0.07], segments: 11 });
      for (const wing of [-1, 1])
        features.drum(0, 0.062, 0.12, BOW, { at: [side * (x - 0.09), y - 0.02 + wing * 0.05, 0.075], turn: [0, 0, wing < 0 ? 0 : Math.PI], size: [1, 1, 0.5], segments: 6, tiny: true });
      features.ball(0.03, '#C5402A', { at: [side * (x - 0.09), y - 0.02, 0.08], segments: 7, tiny: true });
    }
  }
  if (gender === 'boy' && !covered) {
    features.ball(0.13, hair, { at: [0.06, 0.365, 0.08], size: [1.25, 0.5, 0.95], turn: [0.25, 0, -0.22], segments: 10 });
    features.drum(0, 0.075, 0.2, hair, { at: [0.2, 0.42, 0.09], turn: [0.2, 0, -1.05], size: [1, 1, 0.8], segments: 8, tiny: true });
    features.drum(0, 0.06, 0.16, hair, { at: [-0.1, 0.4, 0.06], turn: [0.1, 0, 0.8], size: [1, 1, 0.8], segments: 8, tiny: true });
  }
  if (space) {
    features.hoop(0.275, 0.06, '#E3E9EE', { at: [0, -0.31, 0], turn: [Math.PI / 2, 0, 0], segments: 20 });
    features.hoop(0.3, 0.025, colours.trim, { at: [0, -0.265, 0], turn: [Math.PI / 2, 0, 0], segments: 20, tiny: true });
    for (const side of [-1, 1]) features.drum(0.11, 0.12, 0.07, '#E3E9EE', { at: [side * 0.465, -0.02, 0], turn: [0, 0, -side * (Math.PI / 2)], segments: 12, tiny: true });
  }
  addHeadwear(features, hat, lift);
  head.add(features.build(disposal, paints), headTaps(disposal, gender, hat, lift, space));

  // Painted ahead of time or on first use, then kept, so a change of mood never waits for paint.
  const faces = new Map<DiscoveryAvatarMood, THREE.CanvasTexture>();
  const faceOf = (mood: DiscoveryAvatarMood): THREE.CanvasTexture => {
    let tex = faces.get(mood);
    if (!tex) {
      tex = painted(disposal, 256, 256, (ctx) => paintFace(ctx, mood, !mouthless));
      faces.set(mood, tex);
    }
    return tex;
  };
  let currentMood: DiscoveryAvatarMood = 'happy';
  const faceMat = paints.clear(faceOf(currentMood));
  const face = new THREE.Mesh(
    disposal.trackGeo(
      whitened(new THREE.SphereGeometry(HEAD + 0.006, 16, 12, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.26, Math.PI * 0.5))
    ),
    faceMat
  );
  head.add(skipTaps(face));

  if (space) {
    const glassMap = painted(disposal, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(214, 240, 252, 0.13)';
      ctx.fillRect(0, 0, w, h);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(176, 60, 22, 30, 0, Math.PI * 1.02, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(157, 70, 0.6, 0, Math.PI * 2);
      ctx.stroke();
    });
    const glass = new THREE.Mesh(disposal.trackGeo(whitened(new THREE.SphereGeometry(HEAD + 0.11, 18, 12))), paints.clear(glassMap));
    head.add(skipTaps(glass));
  }

  const setMood = (mood: DiscoveryAvatarMood): void => {
    if (currentMood === mood) return;
    currentMood = mood;
    faceMat.map = faceOf(mood);
  };

  const calm = wantsCalm();
  const animateIdle = (time: number): void => {
    const t = calm ? 0 : time;
    const breath = Math.sin(t * 2.4);
    body.position.y = BODY_Y + breath * 0.015;
    head.position.y = HEAD_Y + breath * 0.02;
    head.rotation.set(Math.sin(t * 1.1) * 0.04, Math.sin(t * 0.7) * 0.06, 0);
    leftArm.rotation.set(Math.sin(t * 1.8) * 0.06, 0, 0.14);
    rightArm.rotation.set(-Math.sin(t * 1.8) * 0.06, 0, -0.14);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
  };

  const animateRun = (t: number): void => {
    const swing = Math.sin(t * 10.5);
    const hop = Math.abs(Math.sin(t * 10.5)) * 0.08;
    body.position.y = BODY_Y + hop;
    body.rotation.x = 0.12;
    head.position.y = HEAD_Y + hop * 1.1;
    head.rotation.set(-0.04, Math.sin(t * 5.25) * 0.07, 0);
    leftArm.rotation.set(swing * 0.85, 0, 0.18);
    rightArm.rotation.set(-swing * 0.85, 0, -0.18);
    leftLeg.rotation.set(-swing * 0.82, 0, 0);
    rightLeg.rotation.set(swing * 0.82, 0, 0);
  };

  const animateFloat = (time: number): void => {
    const t = calm ? 0 : time;
    const bob = Math.sin(t * 2.1) * 0.07;
    body.position.y = BODY_Y + bob;
    body.rotation.x = 0;
    head.position.y = HEAD_Y + bob * 1.05;
    head.rotation.set(Math.sin(t * 1.4) * 0.08, Math.cos(t * 1.1) * 0.08, Math.sin(t * 1.2) * 0.06);
    leftArm.rotation.set(-0.35 + Math.sin(t * 2.2) * 0.2, 0, 0.48 + Math.cos(t * 1.9) * 0.12);
    rightArm.rotation.set(-0.35 - Math.sin(t * 2.2) * 0.2, 0, -0.48 - Math.cos(t * 1.9) * 0.12);
    leftLeg.rotation.set(0.24 + Math.sin(t * 2.3) * 0.18, 0, 0.06);
    rightLeg.rotation.set(0.24 - Math.sin(t * 2.3) * 0.18, 0, -0.06);
  };

  return { group, head, body, leftArm, rightArm, leftLeg, rightLeg, setMood, animateIdle, animateRun, animateFloat };
}

export interface MiniBotRig {
  group: THREE.Group;
  update: (t: number, targetPos?: THREE.Vector3) => void;
  celebrate: () => void;
}

export function createMiniBotHelperMesh(disposal: DisposalRegistry, buddyCosmeticId: string): MiniBotRig {
  const pal = botPalette(buddyCosmeticId);
  const paints = new ToyPaints(disposal);
  const star = buddyCosmeticId === 'buddy-star-bot';
  const group = new THREE.Group();
  group.name = 'mini-bot';
  const visual = new THREE.Group();
  group.add(visual);

  const shell = new Sculpture()
    .ball(0.24, pal.shell, { surface: 'gloss', segments: 20, shade: 0.24 })
    .hoop(0.236, 0.022, pal.accent, { surface: 'gloss', at: [0, -0.085, 0], turn: [Math.PI / 2, 0, 0], size: [0.965, 0.965, 1], segments: 20, tiny: true })
    .add(new THREE.SphereGeometry(0.252, 14, 8, Math.PI * 0.21, Math.PI * 0.58, Math.PI * 0.34, Math.PI * 0.27), '#1E2E38', { surface: 'gloss', shade: 0, tiny: true })
    .drum(0.06, 0.08, 0.03, pal.accent, { surface: 'gloss', at: [0, 0.24, 0], segments: 12, tiny: true })
    .drum(0.014, 0.018, 0.13, pal.accent, { surface: 'gloss', at: [0, 0.31, 0], segments: 6, tiny: true });
  for (const side of [-1, 1]) {
    shell.drum(0.075, 0.075, 0.05, pal.accent, { surface: 'gloss', at: [side * 0.245, 0.02, 0], turn: [0, 0, side * (Math.PI / 2)], segments: 12, tiny: true });
    shell.pill(0.045, 0.1, pal.accent, { surface: 'gloss', at: [side * 0.295, -0.05, 0], segments: 8, tiny: true });
  }
  visual.add(shell.build(disposal, paints));

  const eyes = new Sculpture();
  for (const side of [-1, 1]) eyes.ball(0.042, pal.glow, { surface: 'lit', at: [side * 0.078, 0, 0.236], size: [0.92, 1.16, 0.45], segments: 9 });
  const eyePair = eyes.build(disposal, paints);
  eyePair.position.y = 0.035;
  visual.add(eyePair);

  const glow = new Sculpture();
  if (star) glow.add(starShape(0.085, 0.04), pal.glow, { surface: 'lit', at: [0, 0.4, 0] });
  else glow.ball(0.052, pal.glow, { surface: 'lit', at: [0, 0.39, 0], segments: 9 });
  for (const side of [-1, 1]) glow.drum(0.036, 0.008, 0.07, pal.glow, { surface: 'lit', at: [side * 0.295, -0.165, 0], segments: 8 });
  if (star) glow.hoop(0.33, 0.016, pal.glow, { surface: 'lit', turn: [Math.PI * 0.38, 0, 0], segments: 26 });
  const glowMat = disposal.trackMat(paints.lit.clone());
  const lamps = glow.build(disposal, paints);
  (lamps.children[0] as THREE.Mesh).material = glowMat;
  visual.add(lamps);

  const taps: Array<[THREE.BufferGeometry, PartOptions?]> = [
    [new THREE.SphereGeometry(0.248, 14, 10)],
    [new THREE.BoxGeometry(0.3, 0.14, 0.12), { at: [0, 0.03, 0.18] }],
    [new THREE.CylinderGeometry(0.018, 0.022, 0.16, 6), { at: [0, 0.29, 0] }],
    [new THREE.SphereGeometry(0.055, 8, 6), { at: [0, 0.39, 0] }],
  ];
  for (const side of [-1, 1]) taps.push([new THREE.CapsuleGeometry(0.052, 0.09, 3, 8), { at: [side * 0.27, -0.045, 0] }]);
  if (star) taps.push([new THREE.TorusGeometry(0.32, 0.02, 5, 20), { turn: [Math.PI * 0.38, 0, 0] }]);
  visual.add(tapTarget(disposal, ...taps));

  const calm = wantsCalm();
  let celebrateTimer = 0;
  let lastT = 0;

  const update = (time: number, targetPos?: THREE.Vector3): void => {
    const dt = lastT === 0 ? 0.016 : Math.min(0.05, Math.max(0, time - lastT));
    lastT = time;
    const t = calm ? 0 : time;
    if (targetPos) group.position.lerp(targetPos, 1 - Math.exp(-6 * dt));

    let hop = Math.sin(t * 2.8) * 0.08;
    let spinY = Math.sin(t * 1.4) * 0.16;
    if (celebrateTimer > 0) {
      celebrateTimer = Math.max(0, celebrateTimer - dt);
      const progress = 1 - celebrateTimer / 0.8;
      hop += Math.sin(progress * Math.PI * 2) * 0.18;
      spinY += progress * Math.PI * 2;
      glowMat.color.setScalar(1);
    } else {
      glowMat.color.setScalar(0.86 + Math.sin(t * 4) * 0.12);
    }
    visual.position.y = hop;
    visual.rotation.y = spinY;
    eyePair.scale.y = Math.abs(Math.sin(t * 0.9)) > 0.992 ? 0.15 : 1;
  };

  return {
    group,
    update,
    celebrate: () => {
      celebrateTimer = 0.8;
    },
  };
}
