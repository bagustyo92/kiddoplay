import * as THREE from 'three';
import type { DiscoveryZoneId } from '../../../core/types';
import { paintPlanetMap } from '../art/planetArt';
import { Sculpture, painted, starShape, tapTarget, turned, type Region, type ToyPaints } from './craft';
import { addApple, addBroccoli, addCone, addFace, addSun, addSunRays, heartShape } from './props';
import type { DisposalRegistry } from './shared';

type Ctx = CanvasRenderingContext2D;

const CELL = 384;
const ATLAS_W = CELL * 3;
const ATLAS_H = CELL * 2;
const region = (x: number, y: number, w: number, h: number): Region => [
  x / ATLAS_W,
  1 - (y + h) / ATLAS_H,
  (x + w) / ATLAS_W,
  1 - y / ATLAS_H,
];
const cell = (col: number, row: number): Region => region(col * CELL, row * CELL, CELL, CELL);

const TOPS: Record<DiscoveryZoneId | 'pad', Region> = {
  'human-body': cell(0, 0),
  'solar-system': cell(1, 0),
  'space-station': cell(2, 0),
  construction: cell(0, 1),
  pad: cell(1, 1),
};
const EARTH = region(CELL * 2, CELL, 256, 128);
const SATURN = region(CELL * 2, CELL + 128, 256, 128);
const MARS = region(CELL * 2, CELL + 256, 256, 128);
const PANEL = region(CELL * 2 + 256, CELL, 128, 256);

const circle = (ctx: Ctx, x: number, y: number, r: number): void => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
};
const fillCircle = (ctx: Ctx, x: number, y: number, r: number, colour: string): void => {
  ctx.fillStyle = colour;
  circle(ctx, x, y, r);
  ctx.fill();
};
const ringLine = (ctx: Ctx, r: number, width: number, colour: string, dash: number[] = []): void => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  circle(ctx, 192, 192, r);
  ctx.stroke();
  ctx.setLineDash([]);
};

/** The tabletops, seen from above with the near edge at the bottom of each 384 pixel square. */
const TOP_PAINTERS: Record<DiscoveryZoneId | 'pad', (ctx: Ctx) => void> = {
  'human-body': (ctx) => {
    fillCircle(ctx, 192, 192, 192, '#F3C4B8');
    fillCircle(ctx, 192, 192, 164, '#FBE4D8');
    ringLine(ctx, 178, 5, '#FFF6EF', [14, 12]);
    ctx.strokeStyle = '#DD6A55';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(34, 290);
    for (const [x, y] of [[96, 290], [116, 262], [136, 330], [156, 290], [236, 290], [254, 252], [276, 336], [294, 290], [350, 290]]) ctx.lineTo(x, y);
    ctx.stroke();
    for (const [x, y] of [[70, 120], [316, 126], [300, 60], [96, 66]]) {
      ctx.fillStyle = '#EE9D8B';
      ctx.fillRect(x - 5, y - 15, 10, 30);
      ctx.fillRect(x - 15, y - 5, 30, 10);
    }
  },
  'solar-system': (ctx) => {
    fillCircle(ctx, 192, 192, 192, '#2B3372');
    fillCircle(ctx, 192, 192, 170, '#1D2455');
    ringLine(ctx, 181, 5, '#D9A84A', [3, 11]);
    for (const r of [96, 124, 152]) ringLine(ctx, r, 3, '#6F7CC4', r === 124 ? [10, 9] : []);
    const signs = [
      [[52, 146], [78, 118], [110, 126], [128, 96]],
      [[262, 72], [292, 96], [282, 130], [320, 144], [334, 118]],
      [[78, 262], [104, 286], [140, 282], [152, 312], [190, 322]],
      [[276, 258], [306, 240], [318, 274], [288, 296], [276, 258]],
    ];
    for (const sign of signs) {
      ctx.strokeStyle = '#8D98D6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      sign.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      sign.forEach(([x, y], i) => fillCircle(ctx, x, y, i % 2 ? 4 : 6, '#FFF1BF'));
    }
  },
  'space-station': (ctx) => {
    fillCircle(ctx, 192, 192, 192, '#AEB4C6');
    fillCircle(ctx, 192, 192, 176, '#C6CBD9');
    for (const [x, y, r] of [[84, 118, 30], [300, 92, 24], [322, 226, 34], [70, 250, 20], [128, 58, 16], [246, 330, 22], [116, 320, 13], [336, 160, 11]]) {
      fillCircle(ctx, x, y, r * 1.24, '#DDE1EA');
      fillCircle(ctx, x + r * 0.1, y + r * 0.12, r, '#9BA2B7');
      fillCircle(ctx, x + r * 0.2, y + r * 0.26, r * 0.74, '#ABB1C4');
    }
    ringLine(ctx, 78, 20, '#3E4756');
    ringLine(ctx, 78, 20, '#F4C63D', [20, 20.84]);
    fillCircle(ctx, 192, 192, 66, '#8E96AC');
  },
  construction: (ctx) => {
    fillCircle(ctx, 192, 192, 192, '#7DB85A');
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4;
      fillCircle(ctx, 192 + Math.cos(a) * 176, 192 + Math.sin(a) * 176, 5 + (i % 3) * 2, i % 2 ? '#94CB6C' : '#69A34A');
    }
    fillCircle(ctx, 192, 192, 158, '#D9B06E');
    fillCircle(ctx, 192, 192, 148, '#EBCB8E');
    for (const offset of [0, 34]) {
      ctx.strokeStyle = '#CDA566';
      ctx.lineWidth = 15;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(60 + offset, 268);
      ctx.bezierCurveTo(130 + offset, 300, 190, 270 - offset, 330 - offset, 296);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const [x, y] of [[92, 116], [150, 86], [256, 330], [300, 210], [74, 190]]) fillCircle(ctx, x, y, 6, '#C79C5B');
  },
  pad: (ctx) => {
    fillCircle(ctx, 192, 192, 192, '#C98F54');
    fillCircle(ctx, 192, 192, 170, '#F6E8CB');
    ringLine(ctx, 146, 4, '#B9843F', [2, 13]);
    ringLine(ctx, 128, 3, '#D9B27A');
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0;
      const a = (i / 8) * Math.PI * 2;
      const reach = long ? 122 : 76;
      for (const half of [-1, 1]) {
        ctx.fillStyle = half < 0 ? (long ? '#E4573D' : '#3C8F98') : long ? '#B93F28' : '#2A6E76';
        ctx.beginPath();
        ctx.moveTo(192, 192);
        ctx.lineTo(192 + Math.sin(a) * reach, 192 - Math.cos(a) * reach);
        ctx.lineTo(192 + Math.sin(a + half * 0.55) * reach * 0.26, 192 - Math.cos(a + half * 0.55) * reach * 0.26);
        ctx.fill();
      }
    }
    fillCircle(ctx, 192, 192, 13, '#F2B544');
  },
};

export function paintHubAtlas(disposal: DisposalRegistry): THREE.CanvasTexture {
  return painted(disposal, ATLAS_W, ATLAS_H, (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    const inside = (x: number, y: number, draw: () => void): void => {
      ctx.save();
      ctx.translate(x, y);
      draw();
      ctx.restore();
    };
    (['human-body', 'solar-system', 'space-station'] as const).forEach((id, i) => inside(i * CELL, 0, () => TOP_PAINTERS[id](ctx)));
    inside(0, CELL, () => TOP_PAINTERS.construction(ctx));
    inside(CELL, CELL, () => TOP_PAINTERS.pad(ctx));
    (['earth', 'saturn', 'mars'] as const).forEach((id, i) =>
      inside(CELL * 2, CELL + i * 128, () => {
        ctx.beginPath();
        ctx.rect(0, 0, 256, 128);
        ctx.clip();
        paintPlanetMap(ctx, id, 256, 128);
      })
    );
    inside(CELL * 2 + 256, CELL, () => {
      ctx.fillStyle = '#1F5FA8';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#2F7BC8';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) ctx.fillRect(x * 32, y * 32, 32, 32);
      ctx.strokeStyle = '#A9D3F2';
      ctx.lineWidth = 3;
      for (let x = 0; x <= 4; x++) ctx.strokeRect(x * 32, 0, 0.1, 256);
      for (let y = 0; y <= 8; y++) ctx.strokeRect(0, y * 32, 128, 0.1);
    });
  });
}

const WOOD = ['#B97C48', '#A86C3B', '#C78B55'] as const;
const woodAt = (p: THREE.Vector3, out: THREE.Color): void => {
  out.set(WOOD[Math.abs(Math.round(p.y * 9)) % 3]);
};

const topDisc = (radius: number): THREE.BufferGeometry => new THREE.CircleGeometry(radius, 36).rotateX(-Math.PI / 2);

const BANDS: Record<DiscoveryZoneId, readonly [string, string]> = {
  'human-body': ['#E8705C', '#C9503D'],
  'solar-system': ['#5A62B8', '#3E468F'],
  'space-station': ['#3F9BC4', '#2A7396'],
  construction: ['#F0AE2E', '#C98512'],
};

export interface Stand {
  root: THREE.Group;
  bobGroup: THREE.Group;
  setStars: (earned: number) => void;
}

/** Turned wooden museum stand with an enamel rim. Progress is six stars pinned along its front. */
export function buildStand(disposal: DisposalRegistry, paints: ToyPaints, dull: THREE.Material, zoneId: DiscoveryZoneId, props: Sculpture): Stand {
  const root = new THREE.Group();
  root.name = `hub-island-${zoneId}`;
  const bobGroup = new THREE.Group();
  root.add(bobGroup);
  const [band, bandEdge] = BANDS[zoneId];

  const plinth = new Sculpture()
    .add(
      turned([[0.0, -1.05], [0.4, -1.0], [0.5, -0.9], [0.42, -0.78], [0.46, -0.7], [0.74, -0.58], [0.98, -0.44], [1.02, -0.36], [1.24, -0.24], [1.36, -0.13]], 28),
      woodAt,
      { shade: 0.34 }
    )
    .add(topDisc(1.37), 0xffffff, { at: [0, 0.14, 0], shade: 0, picture: TOPS[zoneId] })
    .add(turned([[1.34, -0.16], [1.44, -0.12], [1.47, -0.02], [1.47, 0.08], [1.43, 0.16], [1.36, 0.155], [1.355, 0.13]], 36), band, { surface: 'gloss', shade: 0.2 })
    .hoop(1.475, 0.022, bandEdge, { surface: 'gloss', at: [0, 0.02, 0], turn: [Math.PI / 2, 0, 0], segments: 36, shade: 0 });
  bobGroup.add(plinth.build(disposal, paints, { cast: false, receive: true, dull }), props.build(disposal, paints, { dull }));

  bobGroup.add(
    tapTarget(
      disposal,
      [new THREE.CylinderGeometry(1.62, 1.5, 2.35, 16), { at: [0, 0.45, 0] }],
      [new THREE.CylinderGeometry(1.34, 0.48, 0.68, 24), { at: [0, -0.47, 0] }],
      [new THREE.TorusGeometry(1.48, 0.065, 8, 36), { at: [0, 0.02, 0], turn: [Math.PI / 2, 0, 0] }],
      [new THREE.SphereGeometry(0.49, 16, 12), { at: [0, -0.78, 0], size: [1, 0.55, 1] }]
    )
  );

  let pins: THREE.Group | null = null;
  const setStars = (earned: number): void => {
    if (pins) {
      bobGroup.remove(pins);
      (pins.children[0] as THREE.Mesh).geometry.dispose();
    }
    const row = new Sculpture();
    for (let i = 0; i < 6; i++) {
      const angle = -0.62 + (i / 5) * 1.24;
      const won = i < earned;
      row.add(starShape(won ? 0.155 : 0.1, won ? 0.05 : 0.025), won ? '#F8CB3C' : bandEdge, {
        surface: 'gloss',
        shade: 0,
        at: [Math.sin(angle) * 1.46, 0.12, Math.cos(angle) * 1.46],
        turn: [-0.75, angle, 0],
      });
    }
    pins = row.build(disposal, paints, { cast: false });
    bobGroup.add(pins);
  };
  return { root, bobGroup, setStars };
}

export function bodyProps(): Sculpture {
  const s = new Sculpture()
    .drum(0.5, 0.58, 0.16, '#C78B55', { at: [-0.08, 0.22, -0.04], segments: 22 })
    .hoop(0.47, 0.035, '#E9B24A', { surface: 'gloss', at: [-0.08, 0.31, -0.04], turn: [Math.PI / 2, 0, 0], segments: 24 })
    .ball(0.07, '#E9B24A', { surface: 'gloss', at: [-0.08, 1.4, -0.04], segments: 9, tiny: true });
  addApple(s, [-0.8, 0.36, 0.36], 0.21);
  addFace(s, { at: [-0.8, 0.36, 0.565], size: 0.19, surface: 'gloss' });
  return s;
}

export function buildHeart(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const s = new Sculpture().add(heartShape(0.29), '#E8485A', { surface: 'gloss', shade: 0.3 });
  addFace(s, { at: [0, 0.02, 0.2], size: 0.26, mouth: 'open', cheeks: '#FF9AA0', surface: 'gloss' });
  return s.build(disposal, paints, { cast: false });
}

export function buildBroccoli(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const s = new Sculpture();
  addBroccoli(s, [0, -0.26, 0], 0.16);
  addFace(s, { at: [0, -0.1, 0.135], size: 0.16 });
  return s.build(disposal, paints);
}

/** Glass bell over the heart. The streaks of light are painted on. */
export function buildBellJar(disposal: DisposalRegistry, paints: ToyPaints): THREE.Mesh {
  const glint = painted(disposal, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(222, 243, 250, 0.2)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (const [x, wide, top, tall] of [[88, 10, 34, 74], [104, 4, 40, 56], [168, 5, 50, 50]]) {
      ctx.beginPath();
      ctx.roundRect(x, top, wide, tall, 5);
      ctx.fill();
    }
  });
  const shape = turned([[0.45, 0.3], [0.45, 0.52], [0.45, 0.74], [0.44, 0.96], [0.37, 1.16], [0.22, 1.3], [0, 1.36]], 20);
  const jar = new Sculpture().add(shape, 0xffffff, { shade: 0, picture: [0, 0, 1, 1] }).build(disposal, paints, { cast: false, dull: paints.clear(glint) });
  jar.position.set(-0.08, 0, -0.04);
  return jar.children[0] as THREE.Mesh;
}

const BRASS = '#D9A84A';
const SUN_RADIUS = 0.36;

/** The solar stand is an orrery: a brass machine that carries the planets round on arms. */
export function solarProps(): Sculpture {
  const s = new Sculpture()
    .drum(0.2, 0.27, 0.12, '#A86C3B', { at: [0, 0.2, 0], segments: 18 })
    .drum(0.045, 0.06, 0.4, BRASS, { surface: 'gloss', at: [0, 0.4, 0], segments: 10 })
    .ball(0.09, BRASS, { surface: 'gloss', at: [0, 0.3, 0], segments: 10, tiny: true });
  addSun(s, [0, 0.78, 0], SUN_RADIUS);
  return s;
}

export function buildSunRays(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  return addSunRays(new Sculpture(), SUN_RADIUS).build(disposal, paints);
}

const arm = (s: Sculpture, reach: number, drop: number): Sculpture =>
  s
    .box([reach, 0.024, 0.036], BRASS, { surface: 'gloss', at: [reach / 2, -drop, 0], tiny: true })
    .drum(0.016, 0.016, drop, BRASS, { surface: 'gloss', at: [reach, -drop / 2, 0], segments: 6, tiny: true });

export interface OrreryPlanets {
  earthPivot: THREE.Group;
  earth: THREE.Group;
  saturnPivot: THREE.Group;
  marsPivot: THREE.Group;
}

export function buildOrreryPlanets(disposal: DisposalRegistry, paints: ToyPaints, dull: THREE.Material): OrreryPlanets {
  const earthPivot = new THREE.Group();
  earthPivot.position.y = 0.78;
  earthPivot.add(arm(new Sculpture(), 0.68, 0.34).build(disposal, paints));
  const earth = new Sculpture()
    .ball(0.19, 0xffffff, { segments: 14, picture: EARTH, shade: 0.1 })
    .ball(0.06, '#D5D6DA', { at: [0.29, 0.08, 0.06], segments: 7, tiny: true })
    .build(disposal, paints, { dull });
  earth.position.set(0.68, 0.04, 0);
  earthPivot.add(earth);

  const saturnPivot = new THREE.Group();
  saturnPivot.position.y = 0.82;
  const tilt = new THREE.Group();
  tilt.position.set(1.08, 0.06, 0);
  tilt.rotation.z = 0.36;
  tilt.add(
    new Sculpture()
      .ball(0.22, 0xffffff, { segments: 14, picture: SATURN, shade: 0.1 })
      .hoop(0.34, 0.055, '#F4DDA6', { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.14], segments: 24, shade: 0 })
      .hoop(0.425, 0.022, '#C99F56', { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.3], segments: 24, shade: 0, tiny: true })
      .build(disposal, paints, { dull })
  );
  saturnPivot.add(arm(new Sculpture(), 1.08, 0.46).build(disposal, paints), tilt);

  const marsPivot = new THREE.Group();
  marsPivot.position.y = 0.72;
  marsPivot.add(
    arm(new Sculpture(), 0.88, 0.2)
      .ball(0.12, 0xffffff, { at: [0.88, -0.02, 0], segments: 12, picture: MARS, shade: 0.1 })
      .build(disposal, paints, { dull })
  );
  return { earthPivot, earth, saturnPivot, marsPivot };
}

export function stationProps(): Sculpture {
  const s = new Sculpture()
    .drum(0.12, 0.17, 0.1, '#5C6779', { at: [0, 0.18, 0], segments: 14 })
    .drum(0.028, 0.04, 0.55, '#8E9AAA', { at: [0, 0.45, 0], segments: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    s.drum(0.05, 0.065, 0.06, '#3E4756', { at: [Math.cos(a) * 1.18, 0.17, Math.sin(a) * 1.18], segments: 9, tiny: true });
    s.ball(0.045, i % 2 ? '#8CE6F2' : '#FFD66B', { surface: 'lit', at: [Math.cos(a) * 1.18, 0.215, Math.sin(a) * 1.18], segments: 8 });
  }
  return s;
}

export function buildStation(disposal: DisposalRegistry, paints: ToyPaints, dull: THREE.Material): THREE.Group {
  const white = '#EEF1F4';
  const across = [0, 0, Math.PI / 2] as const;
  const s = new Sculpture()
    .drum(0.18, 0.18, 0.88, white, { at: [0, 0, 0], turn: across, segments: 16 })
    .drum(0.12, 0.18, 0.1, '#A9B4C0', { at: [0.47, 0, 0], turn: [0, 0, -Math.PI / 2], segments: 14, tiny: true })
    .drum(0.12, 0.18, 0.1, '#A9B4C0', { at: [-0.47, 0, 0], turn: across, segments: 14, tiny: true })
    .ball(0.24, '#F9FAFB', { segments: 14 })
    .drum(0.13, 0.13, 0.42, white, { at: [0, 0.28, 0], segments: 14 })
    .drum(0.09, 0.13, 0.07, '#F0833A', { at: [0, 0.52, 0], segments: 12, tiny: true })
    .drum(0.028, 0.028, 1.9, BRASS, { surface: 'gloss', turn: across, segments: 8, tiny: true })
    .ball(0.13, '#79CFE8', { surface: 'gloss', at: [0, 0.03, 0.165], segments: 10 })
    .hoop(0.12, 0.022, '#5C6779', { at: [0, 0.03, 0.2], segments: 14, tiny: true });
  for (const x of [-0.3, 0.3]) s.hoop(0.182, 0.018, '#3F9BC4', { at: [x, 0, 0], turn: [0, Math.PI / 2, 0], segments: 16, tiny: true });
  for (const side of [-1, 1]) {
    s.add(new THREE.BoxGeometry(0.46, 0.026, 0.8), 0xffffff, { at: [side * 0.76, 0, 0], turn: [0.22, 0, 0], picture: PANEL, shade: 0 });
    s.box([0.5, 0.02, 0.84], '#D8DEE4', { at: [side * 0.76, -0.012, 0], turn: [0.22, 0, 0], tiny: true, bevel: 0.006 });
  }
  return s.build(disposal, paints, { dull });
}

export function buildBubbles(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const shine = painted(disposal, 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(120, 205, 240, 0.55)';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    for (const x of [8, 40]) {
      ctx.beginPath();
      ctx.ellipse(x + 6, 18, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const s = new Sculpture();
  for (const [x, y, z, r] of [[0.64, 0.34, 0.48, 0.16], [-0.58, 0.42, 0.38, 0.12], [0.24, -0.32, 0.66, 0.1]])
    s.ball(r, 0xffffff, { at: [x, y, z], segments: 12, picture: [0, 0, 1, 1], shade: 0.2 });
  return s.build(disposal, paints, { cast: false, dull: paints.clear(shine) });
}

export function siteProps(): Sculpture {
  const s = new Sculpture();
  const block = (colour: string, edge: string, at: [number, number, number], size: [number, number, number]): void => {
    s.box(size, colour, { at, bevel: 0.035, shade: 0.2 });
    s.box([size[0] * 0.62, size[1] * 0.62, size[2] + 0.012], edge, { at, bevel: 0.02, shade: 0, tiny: true });
  };
  block('#E4573D', '#F2806B', [0.4, 0.31, 0.28], [0.32, 0.27, 0.3]);
  block('#2F8FC0', '#5FB2DC', [0.74, 0.31, 0.24], [0.32, 0.27, 0.3]);
  block('#4FA84B', '#7CC774', [0.57, 0.57, 0.26], [0.34, 0.25, 0.3]);
  s.drum(0, 0.25, 0.24, '#F2B02C', { at: [0.57, 0.81, 0.26], turn: [0, Math.PI / 4, 0], segments: 4 });
  addCone(s, [-0.92, 0.14, 0.62], 0.24);
  addCone(s, [0.2, 0.14, 0.94], 0.24);
  // Crane mast: four posts laced with slats.
  const post = (x: number, z: number): Sculpture => s.add(new THREE.BoxGeometry(0.035, 1.05, 0.035), '#F0A92A', { at: [0.36 + x, 0.7, -0.52 + z] });
  for (const x of [-0.06, 0.06]) for (const z of [-0.06, 0.06]) post(x, z);
  for (let i = 0; i < 6; i++)
    for (const z of [-0.06, 0.06])
      s.add(new THREE.BoxGeometry(0.17, 0.024, 0.02), '#D98A16', { at: [0.36, 0.28 + i * 0.17, -0.52 + z], turn: [0, 0, i % 2 ? 0.62 : -0.62], tiny: true });
  s.box([0.3, 0.08, 0.3], '#7D8B96', { at: [0.36, 0.18, -0.52], bevel: 0.03 });
  return s;
}

export function buildCraneJib(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  return new Sculpture()
    .box([0.98, 0.07, 0.1], '#F0A92A', { at: [-0.22, 0, 0], bevel: 0.02 })
    .box([0.2, 0.17, 0.17], '#5C6779', { at: [0.3, -0.03, 0], bevel: 0.03 })
    .box([0.15, 0.17, 0.15], '#E4573D', { surface: 'gloss', at: [0, 0.09, 0.01], bevel: 0.03 })
    .drum(0.011, 0.011, 0.34, '#3E4756', { at: [-0.56, -0.2, 0], segments: 5, tiny: true })
    .hoop(0.055, 0.019, '#E4573D', { at: [-0.56, -0.41, 0], turn: [0, 0, Math.PI * 0.9], arc: Math.PI * 1.4, segments: 10, tiny: true })
    .build(disposal, paints);
}

export function buildCompassPad(disposal: DisposalRegistry, paints: ToyPaints, dull: THREE.Material): THREE.Group {
  return new Sculpture()
    .add(turned([[0, -0.52], [0.3, -0.5], [0.36, -0.42], [0.3, -0.34], [0.5, -0.24], [0.82, -0.14], [0.9, -0.1]], 24), woodAt, { shade: 0.34 })
    .add(topDisc(0.93), 0xffffff, { at: [0, 0.1, 0], shade: 0, picture: TOPS.pad })
    .add(turned([[0.88, -0.12], [0.97, -0.08], [1.0, 0.0], [0.98, 0.08], [0.93, 0.115], [0.92, 0.095]], 32), BRASS, { surface: 'gloss', shade: 0.2 })
    .build(disposal, paints, { receive: true, dull });
}
