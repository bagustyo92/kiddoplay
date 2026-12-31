import * as THREE from 'three';
import {
  BACK,
  FRONT,
  RIGHT,
  SIDES,
  TOP,
  TRIM,
  WALL,
  awning,
  block,
  coneRoof,
  cornice,
  finial,
  flag,
  flat,
  gores,
  hipRoof,
  mass,
  panel,
  panels,
  place,
  reach,
  ring,
  surface,
  walls,
} from './buildings';
import type { FamilyModels, ModelBuilder } from './family';
import { MAT, assemble, cutout, plainBox, post, puff, turned, type ToyPart } from './toyKit';

type Pt = readonly [number, number, number];

/* ---- Shared helpers ---- */

/** Round clock with a deep gold rim, facing +Z, origin at its centre. */
const clockFace = (r: number): ToyPart[] => {
  const n = 16,
    at = (i: number, k: number, z: number): Pt => [
      Math.sin((i * Math.PI * 2) / n) * k,
      Math.cos((i * Math.PI * 2) / n) * k,
      z,
    ];
  const rim: Pt[][] = [];
  for (let i = 0; i < n; i++) rim.push([at(i, r, 0), at(i + 1, r, 0), at(i + 1, r * 0.95, 0.2), at(i, r * 0.95, 0.2)]);
  return [
    { geo: surface([Array.from({ length: n }, (_, i) => at(i, r * 0.96, 0.2))], [0, 0, -1]), tile: 'clock' },
    { geo: surface(rim, [0, 0, -1]), color: MAT.GOLD },
  ];
};

const turret = (h: number): ToyPart[] => [
  { geo: walls(ring(0.72, 8), h), ...WALL('wall-stone') },
  { geo: walls(ring(0.84, 8), 0.2, true), at: [0, 2.5, 0], ...TRIM },
  { geo: walls(ring(0.88, 8), 0.24), at: [0, h - 0.12, 0], ...TRIM },
  ...coneRoof(0.96, 1.9, 8, h + 0.12, TOP()),
  ...flag(h + 1.9, 0.95, 0.6),
];

/** Five-pointed chunky star standing upright facing +Z, origin at its centre. */
const starBadge = (r: number, inner: number, depth: number, color: number): ToyPart => {
  const pts: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? inner : r;
    return [Math.cos(a) * k, Math.sin(a) * k];
  });
  return { geo: cutout(pts, depth), color };
};

/** Thin beam from a to b using a rotated box. */
const beam = (a: Pt, b: Pt, thickness: number, color: number): ToyPart => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 0.001;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const mz = (a[2] + b[2]) / 2;
  const yaw = Math.atan2(dx, dz);
  const horiz = Math.hypot(dx, dz);
  const pitch = Math.atan2(horiz, dy);
  return {
    geo: plainBox(thickness, len, thickness).translate(0, -len / 2, 0),
    color,
    at: [mx, my, mz],
    rot: [pitch, yaw, 0],
  };
};

/* ---- 1. Sunny Toytown: Grand Clocktower (kept intact) ---- */

const clocktower = (): THREE.BufferGeometry => {
  const hall = reach(6.0, 6.0),
    shaft = reach(3.9, 3.9);
  const parts: ToyPart[] = [
    block(8.3, 0.2, 8.3, { color: MAT.STONE }),
    flat(8.3, 8.3, 0.21, 'deck-pavers'),
    block(7.4, 0.2, 7.4, { color: MAT.CREAM }, 0, 0.2, 0),
    mass(6.0, 3.4, 6.0, WALL('wall-brick'), 0.4, 0.2),
    cornice(6.4, 6.4, 3.7, 0.26),
    ...panels(SIDES, hall, [0], [0.42], 1.9, 2.5, 'win-arch'),
    ...panels(SIDES, reach(6.0, 6.0, 0.06), [0], [0.42], 1.25, 1.35, 'door-lobby'),
    ...panels(SIDES, hall, [-1.65, 1.65], [1.1], 0.95, 1.6, 'win-arch'),
    ...hipRoof(6.7, 6.7, 1.5, 3.98, TOP('roof-slate'), 0, 0.62),
    mass(3.9, 5.2, 3.9, WALL('wall-brick'), 5.2, 0),
    ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) =>
      block(0.62, 5.1, 0.62, TRIM, x * 1.82, 5.2, z * 1.82),
    ),
    ...panels(SIDES, shaft, [-0.68, 0.68], [5.95], 0.9, 1.7, 'win-arch'),
    ...panels(SIDES, shaft, [0], [8.15], 1.2, 1.7, 'win-arch'),
    cornice(4.6, 4.6, 10.1, 0.24),
    mass(4.7, 3.5, 4.7, WALL('wall-siding'), 10.34, 0.3),
    cornice(5.2, 5.2, 13.7, 0.3),
    ...SIDES.flatMap((yaw) => place(clockFace(1.62), Math.sin(yaw) * 2.36, 12.05, Math.cos(yaw) * 2.36, yaw)),
    ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([x, z]) => [
      block(0.55, 1.5, 0.55, WALL('plain'), x * 1.65, 13.98, z * 1.65),
      ...place(finial(0, 0.24), x * 2.28, 13.98, z * 2.28),
    ]),
    flat(4.0, 4.0, 14.02, 'deck-planks'),
    ...place(gores([[1.25, 0], [0.9, 0.42], [0.72, 0.95], [0, 1.25]], 10, { color: MAT.GOLD }, { color: 0xffd76b }), 0, 14.2, 0),
    cornice(4.3, 4.3, 15.45, 0.24),
    ...hipRoof(4.5, 4.5, 3.3, 15.68, TOP()),
    ...finial(18.75, 0.38),
    ...SIDES.flatMap((yaw) =>
      place(
        [
          { geo: surface([[[-0.5, 0, 0], [0.5, 0, 0], [0.5, 0.7, 0], [0, 1.15, 0], [-0.5, 0.7, 0]]], [0, 0.3, -1]), ...TRIM },
          panel(FRONT, 0.02, 0, 0.06, 0.62, 0.85, 'win-arch'),
          {
            geo: surface(
              [-1, 1].map((s) => [[0, 1.25, 0.08], [s * 0.64, 0.62, 0.08], [s * 0.64, 0.62, -0.9], [0, 1.25, -0.9]] as Pt[]),
              [0, 0, 0],
            ),
            ...TOP('plain'),
          },
        ],
        Math.sin(yaw) * 2.0,
        15.95,
        Math.cos(yaw) * 2.0,
        yaw,
      ),
    ),
    ...place(awning(2.3, 0.35, 0.55, 7), 0, 3.05, 3.02),
  ];
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    parts.push(
      ...place(
        [
          ...turret(5.0),
          panel(0, 0.74, 0, 3.2, 0.44, 1.0, 'win-gold'),
          panel(Math.PI / 2, 0.74, 0, 3.2, 0.44, 1.0, 'win-gold'),
          panel(-Math.PI / 2, 0.74, 0, 3.2, 0.44, 1.0, 'win-gold'),
        ],
        x * 3.1,
        0.2,
        z * 3.1,
      ),
    );
  }
  return assemble(parts, { groundShade: 0.3, shadeHeight: 2.4 });
};

/* ---- 2. Golden Farmstead: Red Barn & Windmill ---- */

const barnWindmill = (): THREE.BufferGeometry => {
  const BARN_RED = 0xc6372b;
  const BARN_DARK = 0x8f261d;
  const ROOF_WOOD = 0x6f4733;
  const SILO_BODY = 0xe8e0cf;
  const SILO_BAND = 0x8e9aa2;
  const MILL_STONE = 0xd9cbb1;
  const SAIL_CLOTH = 0xfff3d9;
  const HAY = 0xebbb3e;

  const barnParts: ToyPart[] = [
    // Stone plinth & red siding main hall.
    block(4.5, 0.45, 5.2, { color: MAT.STONE_DARK, tile: 'wall-stone' }, 0, 0, 0),
    block(4.4, 3.35, 5.1, { color: BARN_RED, tile: 'wall-siding' }, 0, 0.45, 0),
    // White corner trim posts.
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) =>
      block(0.24, 3.4, 0.24, TRIM, sx * 2.18, 0.45, sz * 2.53),
    ),
    // Cross-braced front double barn doors (y = 0.45..2.85, z = +2.58).
    block(2.6, 2.4, 0.14, { color: BARN_DARK }, 0, 0.45, 2.57),
    block(2.74, 0.16, 0.18, TRIM, 0, 2.78, 2.59),
    block(0.16, 2.42, 0.18, TRIM, -1.32, 0.45, 2.59),
    block(0.16, 2.42, 0.18, TRIM, 1.32, 0.45, 2.59),
    block(0.14, 2.4, 0.19, TRIM, 0, 0.45, 2.6),
    block(2.68, 0.14, 0.19, TRIM, 0, 0.46, 2.6),
    block(2.68, 0.14, 0.19, TRIM, 0, 1.6, 2.6),
    // White diagonal X braces on both doors.
    ...[-0.66, 0.66].flatMap((dx) => [
      beam([dx - 0.56, 0.56, 2.66], [dx + 0.56, 2.74, 2.66], 0.1, MAT.CREAM),
      beam([dx + 0.56, 0.56, 2.66], [dx - 0.56, 2.74, 2.66], 0.1, MAT.CREAM),
    ]),
    // Side & back barn windows with cream trim.
    ...[-1.3, 1.3].flatMap((z) => [
      panel(Math.PI / 2, 2.23, -z, 1.45, 0.9, 1.05, 'win-gold'),
      panel(-Math.PI / 2, 2.23, z, 1.45, 0.9, 1.05, 'win-gold'),
    ]),
    panel(Math.PI, 2.58, 0, 1.15, 1.4, 1.4, 'win-gold'),
    // Gambrel roof (2-pitch profile extruded along Z via gable end triangles + 4 slopes).
    ...(() => {
      const len = 5.6;
      const gPts: readonly [number, number][] = [
        [-2.42, 3.62],
        [-1.78, 5.15],
        [0, 6.08],
        [1.78, 5.15],
        [2.42, 3.62],
      ];
      const out: ToyPart[] = [];
      for (let i = 0; i < gPts.length - 1; i++) {
        const [x0, y0] = gPts[i];
        const [x1, y1] = gPts[i + 1];
        out.push({
          geo: surface([[[x0, y0, len / 2], [x1, y1, len / 2], [x1, y1, -len / 2], [x0, y0, -len / 2]]], [0, 4.0, 0]),
          color: ROOF_WOOD,
          tile: 'roof-scale',
        });
        // Cream barge-board fascia on front & back eaves.
        for (const sz of [-1, 1]) {
          out.push(beam([x0, y0 + 0.03, sz * (len / 2 + 0.02)], [x1, y1 + 0.03, sz * (len / 2 + 0.02)], 0.14, MAT.CREAM));
        }
      }
      // Front and back red gable end walls.
      for (const sz of [-1, 1]) {
        const z = sz * 2.55;
        out.push({
          geo: surface(
            [
              [[-2.2, 3.78, z], [2.2, 3.78, z], [1.65, 5.05, z], [0, 5.95, z], [-1.65, 5.05, z]],
            ],
            [0, 4.0, 0],
          ),
          color: BARN_RED,
          tile: 'wall-siding',
        });
      }
      // White ridge cap & hayloft overhang hood.
      out.push(block(0.28, 0.2, len + 0.14, TRIM, 0, 5.98, 0));
      out.push(block(1.36, 0.18, 0.72, TRIM, 0, 5.0, 2.75));
      out.push(block(1.02, 1.02, 0.12, { color: BARN_DARK }, 0, 3.85, 2.6));
      out.push(panel(FRONT, 2.67, 0, 3.92, 0.84, 0.88, 'win-gold'));
      out.push(block(0.14, 0.88, 0.08, TRIM, 0, 3.92, 2.68));
      out.push(block(0.88, 0.14, 0.08, TRIM, 0, 4.29, 2.68));
      return out;
    })(),
    // Roof cupola with vents and brass finial.
    block(1.26, 0.96, 1.26, { color: BARN_RED, tile: 'wall-siding' }, 0, 5.92, 0),
    cornice(1.48, 1.48, 6.84, 0.16),
    ...panels(SIDES, reach(1.26, 1.26, 0.03), [0], [6.1], 0.65, 0.62, 'win-shutter', TRIM),
    ...hipRoof(1.56, 1.56, 0.95, 7.0, { color: ROOF_WOOD, tile: 'roof-scale' }),
    ...finial(7.92, 0.2, MAT.GOLD),
  ];

  // Grain Silo (left-rear) with metallic bands & dome cap.
  const siloParts: ToyPart[] = [
    { geo: walls(ring(1.16, 10), 0.5, true), color: MAT.STONE_DARK, tile: 'wall-stone' },
    { geo: walls(ring(1.1, 10), 8.2), at: [0, 0.5, 0], color: SILO_BODY, tile: 'roof-seam' },
    ...[2.1, 4.1, 6.1, 8.1].map((y) => ({ geo: walls(ring(1.18, 10), 0.16, true), at: [0, y, 0] as Pt, color: SILO_BAND })),
    ...place(gores([[1.2, 0], [1.06, 0.62], [0.68, 1.15], [0, 1.38]], 10, { color: 0xc8d2da }, { color: 0xa2b0ba }), 0, 8.7, 0),
    ...finial(10.0, 0.2, MAT.GOLD),
    // Connecting feed chute toward barn.
    block(1.2, 1.2, 0.72, { color: SILO_BAND }, 1.15, 3.6, 0.3),
  ];

  // Tapered Windmill Tower (right-rear) with 4 angled wooden lattice sail blades.
  const sailParts: ToyPart[] = [];
  const bladeLen = 2.6;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4; // 45 deg X keeps tips cleanly inside halfX 4.2
    const c = Math.cos(a);
    const s = Math.sin(a);
    // Main wooden spar + framed sail canvas + cross lattice bars.
    sailParts.push({
      geo: plainBox(0.14, bladeLen, 0.12),
      color: MAT.WOOD_DARK,
      at: [0, 0, 0.08],
      rot: [0, 0, a],
    });
    const sailCenter = bladeLen * 0.62;
    sailParts.push({
      geo: plainBox(0.64, bladeLen * 0.66, 0.04).translate(0, -bladeLen * 0.33, 0),
      color: SAIL_CLOTH,
      at: [c * 0.34 - s * sailCenter, s * 0.34 + c * sailCenter, 0.13],
      rot: [0.16, 0.08, a],
    });
    // Cross-bars along sail lattice.
    for (let k = 0; k < 4; k++) {
      const dist = bladeLen * (0.34 + k * 0.2);
      sailParts.push({
        geo: plainBox(0.72, 0.06, 0.07),
        color: MAT.WOOD_DARK,
        at: [c * 0.34 - s * dist, s * 0.34 + c * dist, 0.15],
        rot: [0, 0, a],
      });
    }
  }

  const millParts: ToyPart[] = [
    // Octagonal stone base + tapered plaster/timber shaft.
    { geo: walls(ring(1.48, 8), 2.1, true), color: MAT.STONE_DARK, tile: 'wall-stone' },
    { geo: walls(ring(1.38, 8), 8.8, true, 0.62), at: [0, 2.1, 0], color: MILL_STONE, tile: 'wall-plaster' },
    // Timber gallery collar rings & door/windows.
    { geo: walls(ring(1.52, 8), 0.24, true), at: [0, 2.02, 0], color: MAT.WOOD_DARK },
    { geo: walls(ring(1.06, 8), 0.26, true), at: [0, 10.65, 0], color: MAT.WOOD_DARK },
    panel(FRONT, 1.46, 0, 0.12, 0.72, 1.42, 'door-panel', { color: BARN_RED }),
    panel(FRONT, 1.15, 0, 5.2, 0.56, 0.9, 'win-arch'),
    panel(RIGHT, 1.15, 0, 5.2, 0.56, 0.9, 'win-arch'),
    panel(BACK, 1.15, 0, 5.2, 0.56, 0.9, 'win-arch'),
    // Pointed wood-shingle cap roof.
    ...coneRoof(1.18, 2.6, 8, 10.9, { color: ROOF_WOOD, tile: 'roof-scale' }, { color: 0x86563d, tile: 'roof-scale' }),
    // Golden weathervane spire + star finial.
    { geo: post(0.05, 0.08, 1.75, 5, true), at: [0, 13.35, 0], color: MAT.GOLD },
    { ...starBadge(0.55, 0.24, 0.14, MAT.GOLD), at: [0, 15.2, 0] },
    // Windmill hub axle facing +Z toward the camera.
    { geo: post(0.28, 0.34, 1.25, 8), color: MAT.WOOD_DARK, at: [0, 10.45, 0.65], rot: [Math.PI / 2, 0, 0] },
    { geo: puff(0.32, 1, 0), color: MAT.GOLD, at: [0, 10.14, 1.82] },
    ...place(sailParts, 0, 10.45, 1.55, 0),
  ];

  // Rolled hay bales & split fence accent on the front platform corner.
  const hayProps: ToyPart[] = [
    { geo: post(0.46, 0.46, 0.86, 8), color: HAY, at: [2.75, 0.72, 2.55], rot: [0, 0.3, Math.PI / 2] },
    { geo: post(0.46, 0.46, 0.86, 8), color: 0xf0c752, at: [2.15, 0.72, 2.85], rot: [0, -0.2, Math.PI / 2] },
    { geo: post(0.42, 0.42, 0.82, 8), color: 0xe3b136, at: [2.5, 1.48, 2.7], rot: [0, 0.1, Math.PI / 2] },
    block(1.6, 0.14, 0.14, { color: MAT.WOOD_DARK }, -2.85, 0.82, 3.35),
    block(1.6, 0.14, 0.14, { color: MAT.WOOD_DARK }, -2.85, 0.45, 3.35),
    block(0.18, 0.82, 0.18, { color: MAT.WOOD_DARK }, -3.55, 0.28, 3.35),
    block(0.18, 0.82, 0.18, { color: MAT.WOOD_DARK }, -2.15, 0.28, 3.35),
  ];

  const parts: ToyPart[] = [
    // Stepped timber & stone farmstead platform (strictly inside +-4.2).
    block(8.2, 0.18, 8.2, { color: MAT.STONE_DARK, tile: 'deck-pavers' }),
    block(7.7, 0.16, 7.7, { color: MAT.WOOD, tile: 'deck-planks' }, 0, 0.18, 0),
    ...place(barnParts, -1.05, 0.34, 0.55),
    ...place(siloParts, -2.55, 0.34, -2.25),
    ...place(millParts, 1.56, 0.34, -0.85),
    ...hayProps,
  ];
  return assemble(parts, { groundShade: 0.3, shadeHeight: 2.2 });
};

/* ---- 3. Coral Boardwalk: Pier Ferris Wheel ---- */

const ferrisWheel = (): THREE.BufferGeometry => {
  const CORAL = 0xf26457;
  const TEAL = 0x1ca3b5;
  const DECK_WOOD = 0xdba970;
  const FRAME_CREAM = 0xfff5e0;
  const GONDOLA_COLORS = [CORAL, TEAL, MAT.GOLD, 0x4cc27c, 0x5288e0];

  const hubY = 9.9;
  const wheelR = 3.45;
  const spokes = 10;

  const parts: ToyPart[] = [
    // Coastal water apron + wooden pier deck with pilings.
    block(8.2, 0.1, 8.2, { color: MAT.WATER, tile: 'ripples' }, 0, 0, 0),
    block(7.9, 0.38, 7.7, { color: DECK_WOOD, tile: 'deck-planks' }, 0, 0.1, 0),
    block(8.0, 0.14, 7.8, { color: FRAME_CREAM }, 0, 0.44, 0),
    // Corner pier bollards / pilings + white railing posts.
    ...[[-3.6, -3.5], [3.6, -3.5], [-3.6, 3.5], [3.6, 3.5]].map(([x, z]) => ({
      geo: post(0.24, 0.28, 1.45, 7),
      color: MAT.WOOD_DARK,
      at: [x, 0.48, z] as Pt,
    })),
    // Back & side railings leaving front boardwalk open for visitors.
    block(7.1, 0.12, 0.12, { color: FRAME_CREAM }, 0, 1.18, -3.5),
    block(0.12, 0.12, 6.9, { color: FRAME_CREAM }, -3.6, 1.18, 0),
    block(0.12, 0.12, 6.9, { color: FRAME_CREAM }, 3.6, 1.18, 0),
    ...[-2.4, -1.2, 0, 1.2, 2.4].map((x) => block(0.14, 0.72, 0.14, { color: FRAME_CREAM }, x, 0.56, -3.5)),
    ...[-2.0, -0.5, 1.0, 2.3].flatMap((z) => [
      block(0.14, 0.72, 0.14, { color: FRAME_CREAM }, -3.6, 0.56, z),
      block(0.14, 0.72, 0.14, { color: FRAME_CREAM }, 3.6, 0.56, z),
    ]),

    // Twin sturdy A-frame support struts flanking the wheel (z = +-1.22).
    ...[-1.22, 1.22].flatMap((z) => [
      beam([-2.45, 0.56, z], [0, hubY, z], 0.34, FRAME_CREAM),
      beam([2.45, 0.56, z], [0, hubY, z], 0.34, FRAME_CREAM),
      // Cross braces halfway up each A-frame.
      beam([-1.42, 4.45, z], [1.42, 4.45, z], 0.2, CORAL),
      beam([-2.0, 2.25, z], [2.0, 2.25, z], 0.2, TEAL),
      // Base footing blocks.
      block(0.68, 0.38, 0.68, { color: TEAL }, -2.45, 0.52, z),
      block(0.68, 0.38, 0.68, { color: TEAL }, 2.45, 0.52, z),
    ]),

    // Heavy horizontal hub axle + front/back hub star medallions.
    { geo: post(0.32, 0.32, 2.8, 10), color: MAT.STEEL, at: [0, hubY - 0.32, -1.4], rot: [Math.PI / 2, 0, 0] },
    { geo: post(0.86, 0.86, 0.28, 10), color: CORAL, at: [0, hubY, 1.28], rot: [Math.PI / 2, 0, 0] },
    { geo: post(0.86, 0.86, 0.28, 10), color: CORAL, at: [0, hubY, -1.28], rot: [Math.PI / 2, 0, 0] },
    { ...starBadge(0.7, 0.3, 0.14, MAT.GOLD), at: [0, hubY, 1.48] },
    { ...starBadge(0.7, 0.3, 0.14, MAT.GOLD), at: [0, hubY, -1.48] },

    // Twin rim rings, inner truss ring, spokes & 10 hanging passenger gondolas.
    ...(() => {
      const wParts: ToyPart[] = [];
      for (const rz of [-0.52, 0.52]) {
        wParts.push({
          geo: new THREE.TorusGeometry(wheelR, 0.13, 5, 16),
          color: rz > 0 ? CORAL : TEAL,
          at: [0, hubY, rz],
        });
        wParts.push({
          geo: new THREE.TorusGeometry(wheelR * 0.72, 0.08, 4, 14),
          color: FRAME_CREAM,
          at: [0, hubY, rz],
        });
      }
      for (let i = 0; i < spokes; i++) {
        const a = (i * Math.PI * 2) / spokes;
        const px = Math.cos(a) * wheelR;
        const py = hubY + Math.sin(a) * wheelR;
        // Twin spokes + outer cross bar for gondola pivot.
        wParts.push(beam([0, hubY, -0.52], [px, py, -0.52], 0.08, FRAME_CREAM));
        wParts.push(beam([0, hubY, 0.52], [px, py, 0.52], 0.08, FRAME_CREAM));
        wParts.push(beam([px, py, -0.55], [px, py, 0.55], 0.09, MAT.GOLD));
        // Rim festoon bulb.
        wParts.push({ geo: plainBox(0.22, 0.22, 0.16), color: i % 2 ? MAT.GOLD : MAT.LAMP, at: [px * 1.01, py - 0.12, 0.6] });
        // Hanging colorful gondola carriage (strictly upright below pivot!).
        const gc = GONDOLA_COLORS[i % GONDOLA_COLORS.length];
        wParts.push(beam([px, py, 0], [px, py - 0.36, 0], 0.06, MAT.DARK_STEEL));
        wParts.push(block(0.68, 0.38, 0.76, { color: gc }, px, py - 0.88, 0));
        wParts.push(block(0.62, 0.24, 0.7, { color: MAT.GLASS }, px, py - 0.52, 0));
        wParts.push(block(0.76, 0.14, 0.82, { color: FRAME_CREAM }, px, py - 0.34, 0));
      }
      return wParts;
    })(),

    // Crown pennant mast above the A-frame hub.
    { geo: post(0.05, 0.08, 4.9, 5, true), color: MAT.GOLD, at: [0, hubY + 0.1, 0] },
    { ...starBadge(0.62, 0.28, 0.16, MAT.GOLD), at: [0, hubY + 5.15, 0] },
    ...flag(hubY + 3.85, 1.05, 0.88),

    // Striped Ticket Booth on front-left of boardwalk.
    ...place(
      [
        block(1.5, 1.48, 1.25, { color: TEAL, tile: 'wall-siding' }),
        block(1.66, 0.14, 1.4, { color: FRAME_CREAM }, 0, 1.44, 0),
        panel(FRONT, 0.65, 0, 0.56, 0.96, 0.72, 'win-gold'),
        block(1.16, 0.12, 0.26, { color: FRAME_CREAM }, 0, 0.5, 0.7),
        ...hipRoof(1.78, 1.54, 0.65, 1.58, { color: CORAL, tile: 'roof-scale' }, 0.32),
        ...finial(2.18, 0.16, MAT.GOLD),
      ],
      -2.25,
      0.56,
      2.35,
    ),
    // Festive corner pennant poles.
    ...[-3.25, 3.25].flatMap((x, idx) => [
      { geo: post(0.05, 0.07, 2.7, 5, true), color: FRAME_CREAM, at: [x, 0.56, 3.15] as Pt },
      {
        geo: surface([[[0, 0, 0], [0, -0.45, 0], [idx === 0 ? 0.68 : -0.68, -0.22, 0]]], [0, 0, -1]),
        color: idx === 0 ? CORAL : MAT.GOLD,
        at: [x, 3.15, 3.15] as Pt,
      },
      {
        geo: surface([[[0, 0, 0], [0, -0.45, 0], [idx === 0 ? 0.68 : -0.68, -0.22, 0]]], [0, 0, 1]),
        color: idx === 0 ? CORAL : MAT.GOLD,
        at: [x, 3.15, 3.15] as Pt,
      },
    ]),
  ];
  return assemble(parts, { groundShade: 0.28, shadeHeight: 2.0 });
};

/* ---- 4. Candy Carnival: Cake Carousel ---- */

const cakeCarousel = (): THREE.BufferGeometry => {
  const STRAWBERRY = 0xf078a0;
  const RASPBERRY = 0xd94476;
  const ICING = 0xfff6e9;
  const MINT = 0x56d1b8;
  const BUTTER = 0xffd15c;
  const CHERRY = 0xdf2e3e;
  const SPRINKLES = [0xffc63d, 0x45c4b0, 0xf25c84, 0x5eb8ff, 0x73d168];

  const parts: ToyPart[] = [
    // Tier 1: Giant frosted strawberry celebration-cake base (radius 3.9, inside 4.2).
    { geo: walls(ring(3.92, 12), 0.26, true), color: ICING },
    { geo: walls(ring(3.72, 12), 1.32, true), at: [0, 0.24, 0], color: STRAWBERRY, tile: 'sprinkles' },
    { geo: walls(ring(3.84, 12), 0.22, true), at: [0, 1.44, 0], color: ICING },
    // Scalloped cream icing drips & candy sprinkles ringing Tier 1 top edge.
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12;
      const sx = Math.sin(a) * 3.74;
      const sz = Math.cos(a) * 3.74;
      return [
        { geo: plainBox(0.66, 0.5 + (i % 2) * 0.2, 0.36), color: ICING, at: [sx, 1.0 - (i % 2) * 0.16, sz] as Pt, rot: [0, a, 0] as Pt },
        { geo: plainBox(0.24, 0.2, 0.16), color: SPRINKLES[i % SPRINKLES.length], at: [sx * 1.01, 1.66, sz * 1.01] as Pt, rot: [0, a + 0.4, 0] as Pt },
      ];
    }).flat(),
    // Front entrance cake steps.
    block(2.1, 0.34, 0.7, { color: ICING }, 0, 0.0, 3.75),
    block(1.7, 0.34, 0.5, { color: BUTTER }, 0, 0.34, 3.65),
    block(1.4, 0.34, 0.4, { color: STRAWBERRY }, 0, 0.68, 3.55),

    // Central fluted mint-cake column core (Tier 2 inner drum).
    { geo: walls(ring(1.38, 10), 4.05, true), at: [0, 1.66, 0], color: MINT, tile: 'stripes' },
    { geo: walls(ring(1.52, 10), 0.22, true), at: [0, 1.66, 0], color: MAT.GOLD },
    { geo: walls(ring(1.52, 10), 0.22, true), at: [0, 5.5, 0], color: MAT.GOLD },

    // 8 golden carousel columns ringing the open stage.
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
      return {
        geo: post(0.11, 0.13, 3.9, 5),
        color: MAT.GOLD,
        at: [Math.sin(a) * 3.12, 1.66, Math.cos(a) * 3.12] as Pt,
      };
    }),

    // 6 miniature carousel horses/ponies orbiting around the open stage!
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI * 2) / 6;
      const hx = Math.sin(a) * 2.38;
      const hz = Math.cos(a) * 2.38;
      const hy = 2.45 + (i % 2) * 0.45;
      const coat = [ICING, STRAWBERRY, BUTTER, MINT][i % 4];
      const saddle = [RASPBERRY, MAT.GOLD, 0x38b8e0][i % 3];
      const horseParts: ToyPart[] = [
        // Brass pole floor-to-canopy.
        { geo: post(0.045, 0.045, 3.95, 4), color: MAT.GOLD, at: [0, 1.66 - hy, 0] },
        // Rounded pony body, neck, head, saddle & legs.
        block(0.46, 0.44, 0.96, { color: coat }, 0, 0, 0),
        block(0.48, 0.14, 0.44, { color: saddle }, 0, 0.4, -0.02),
        { geo: plainBox(0.28, 0.56, 0.34), color: coat, at: [0, 0.32, 0.38], rot: [0.35, 0, 0] },
        block(0.26, 0.26, 0.42, { color: coat }, 0, 0.68, 0.56),
        block(0.2, 0.32, 0.22, { color: RASPBERRY }, 0, 0.72, 0.32),
        block(0.18, 0.36, 0.18, { color: RASPBERRY }, 0, 0.12, -0.52),
        ...[-0.14, 0.14].map((lx) => ({
          geo: plainBox(0.09, 0.44, 0.09),
          color: coat,
          at: [lx, -0.36, 0.32] as Pt,
          rot: [-0.35, 0, 0] as Pt,
        })),
        ...[-0.14, 0.14].map((lx) => ({
          geo: plainBox(0.09, 0.44, 0.09),
          color: coat,
          at: [lx, -0.36, -0.32] as Pt,
          rot: [0.35, 0, 0] as Pt,
        })),
      ];
      return place(horseParts, hx, hy, hz, a + Math.PI / 2);
    }).flat(),

    // Tier 2: Frosted upper carousel drum frieze with scalloped carnival valence.
    { geo: walls(ring(3.62, 12), 1.3, true), at: [0, 5.56, 0], color: BUTTER, tile: 'sprinkles' },
    { geo: walls(ring(3.74, 12), 0.24, true), at: [0, 6.72, 0], color: ICING },
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12;
      return [
        { geo: plainBox(0.95, 0.52, 0.34), color: i % 2 ? RASPBERRY : ICING, at: [Math.sin(a) * 3.55, 5.2, Math.cos(a) * 3.55] as Pt, rot: [0, a, 0] as Pt },
        { geo: plainBox(0.28, 0.28, 0.22), color: MAT.GOLD, at: [Math.sin(a + Math.PI / 12) * 3.64, 6.14, Math.cos(a + Math.PI / 12) * 3.64] as Pt, rot: [0, a, 0] as Pt },
      ];
    }).flat(),

    // Striped carnival big-top dome canopy (12 alternating gores!).
    ...place(
      gores(
        [
          [3.88, 0],
          [3.42, 1.35],
          [2.56, 2.75],
          [1.48, 4.05],
          [1.1, 4.75],
        ],
        12,
        { color: RASPBERRY },
        { color: ICING },
      ),
      0,
      6.9,
      0,
    ),

    // Tier 3: Giant frosted cupcake crown with swirled icing & cherry topper!
    { geo: walls(ring(1.22, 8), 1.15, true), at: [0, 11.6, 0], color: MAT.GOLD },
    {
      geo: turned(
        [
          [1.36, 0],
          [1.38, 0.48],
          [1.06, 1.12],
          [0.64, 1.62],
          [0.18, 1.98],
        ],
        8,
      ),
      color: ICING,
      at: [0, 12.68, 0],
    },
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI * 2) / 6;
      return {
        geo: plainBox(0.22, 0.2, 0.16),
        color: SPRINKLES[i % SPRINKLES.length],
        at: [Math.sin(a) * 1.12, 13.05 + (i % 2) * 0.25, Math.cos(a) * 1.12] as Pt,
        rot: [0, a, 0] as Pt,
      };
    }),
    // Glossy giant cherry + curved stem reaching ~17.3 <= 18.
    { geo: puff(0.82, 0.92, 1), color: CHERRY, at: [0, 14.3, 0] },
    beam([0, 15.65, 0], [0.42, 16.95, 0.1], 0.1, MAT.LEAF_DARK),
    { geo: plainBox(0.5, 0.16, 0.34), color: MAT.LEAF_LIGHT, at: [0.58, 16.92, 0.1], rot: [0, 0.2, 0.25] },
  ];
  return assemble(parts, { groundShade: 0.28, shadeHeight: 2.0 });
};

/* ---- 5. Starlight Metro: Orbital Spaceport ---- */

const orbitalSpaceport = (): THREE.BufferGeometry => {
  const SLATE_DARK = 0x263847;
  const SLATE_MID = 0x3b566e;
  const TEAL_METAL = 0x259aa8;
  const CYAN_GLOW = 0x45f0e6;
  const ROCKET_WHITE = 0xf2f7fa;
  const ROCKET_ORANGE = 0xff7e2e;

  const rocketParts: ToyPart[] = [
    // Four dark thruster nozzles resting above flame trench.
    ...[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([x, z]) => ({
      geo: post(0.24, 0.36, 0.85, 7),
      color: MAT.DARK_STEEL,
      at: [x, 0, z] as Pt,
    })),
    // Subtle cyan glow core inside flame trench.
    { geo: puff(0.55, 0.28, 0), color: CYAN_GLOW, at: [0, -0.05, 0] },

    // Stage 1 wide booster hull.
    {
      geo: turned(
        [
          [1.06, 0.8],
          [1.14, 1.8],
          [1.12, 4.9],
          [0.92, 6.2],
        ],
        12,
      ),
      color: ROCKET_WHITE,
    },
    { geo: walls(ring(1.16, 12), 0.28, true), at: [0, 1.85, 0], color: ROCKET_ORANGE },
    { geo: walls(ring(1.16, 12), 0.22, true), at: [0, 4.75, 0], color: CYAN_GLOW },

    // Four chunky swept orange tail fins anchored onto the pad deck!
    ...[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((yaw) => ({
      geo: cutout(
        [
          [0.92, 0.2],
          [2.02, 0.2],
          [1.92, 1.35],
          [1.02, 3.35],
          [0.9, 3.35],
        ],
        0.22,
      ),
      color: ROCKET_ORANGE,
      at: [0, 0, 0] as Pt,
      rot: [0, yaw, 0] as Pt,
    })),

    // Stage 2 sleek teal module + round cyan portholes.
    {
      geo: turned(
        [
          [0.92, 6.2],
          [0.9, 9.8],
          [0.72, 11.4],
        ],
        12,
      ),
      color: TEAL_METAL,
    },
    { geo: walls(ring(0.95, 12), 0.24, true), at: [0, 9.6, 0], color: ROCKET_ORANGE },
    ...SIDES.map((yaw) => ({
      geo: post(0.32, 0.32, 0.14, 8),
      color: MAT.CREAM,
      at: [Math.sin(yaw) * 0.88, 8.15, Math.cos(yaw) * 0.88] as Pt,
      rot: [Math.PI / 2, 0, -yaw] as Pt,
    })),
    ...SIDES.map((yaw) => ({
      geo: post(0.22, 0.22, 0.17, 8),
      color: CYAN_GLOW,
      at: [Math.sin(yaw) * 0.9, 8.15, Math.cos(yaw) * 0.9] as Pt,
      rot: [Math.PI / 2, 0, -yaw] as Pt,
    })),

    // Pointed nose cone fairing + slender telemetry spire (total y <= 17.5).
    {
      geo: turned(
        [
          [0.72, 11.4],
          [0.54, 12.8],
          [0.24, 14.05],
          [0.0, 14.75],
        ],
        12,
      ),
      color: ROCKET_WHITE,
    },
    { geo: walls(ring(0.45, 10), 0.35, true), at: [0, 13.0, 0], color: ROCKET_ORANGE },
    { geo: post(0.035, 0.08, 1.8, 5, true), color: MAT.STEEL, at: [0, 14.5, 0] },
    { geo: puff(0.18, 1, 0), color: CYAN_GLOW, at: [0, 16.25, 0] },
  ];

  // Helper for a sleek metallic-teal gantry tower with open cross-bracing.
  const gantry = (h: number, tiers: number): ToyPart[] => {
    const g: ToyPart[] = [block(1.36, 0.45, 1.36, { color: SLATE_DARK }, 0, 0, 0)];
    const cols: readonly [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]];
    for (const [cx, cz] of cols) {
      g.push(block(0.18, h, 0.18, { color: TEAL_METAL }, cx, 0.45, cz));
    }
    const step = h / tiers;
    for (let i = 1; i <= tiers; i++) {
      const y = 0.45 + i * step;
      const y0 = y - step;
      g.push(block(1.24, 0.18, 1.24, { color: SLATE_MID }, 0, y - 0.12, 0));
      // Diagonal X braces on front & back faces.
      for (const fz of [-0.5, 0.5]) {
        g.push(beam([-0.5, y0, fz], [0.5, y, fz], 0.08, MAT.STEEL));
        g.push(beam([0.5, y0, fz], [-0.5, y, fz], 0.08, MAT.STEEL));
      }
      // Glowing cyan indicator strip corner accent.
      g.push(block(0.08, step * 0.55, 0.08, { color: CYAN_GLOW }, 0.56, y0 + step * 0.22, 0.56));
    }
    return g;
  };

  const parts: ToyPart[] = [
    // Stepped octagonal launch pad with glowing cyan deck trim (strictly inside +-4.2).
    { geo: walls(ring(3.78, 8), 0.48, true), color: SLATE_DARK },
    { geo: walls(ring(3.85, 8), 0.12, true), at: [0, 0.36, 0], color: CYAN_GLOW },
    { geo: walls(ring(3.26, 8), 0.46, true), at: [0, 0.48, 0], color: SLATE_MID },
    { geo: walls(ring(2.75, 8), 0.08, true), at: [0, 0.9, 0], color: SLATE_DARK },
    { geo: walls(ring(2.25, 8), 0.08, true), at: [0, 0.93, 0], color: CYAN_GLOW },
    { geo: walls(ring(1.98, 8), 0.1, true), at: [0, 0.95, 0], color: 0x16222c },

    // Centered multi-stage rocket.
    ...place(rocketParts, 0, 1.0, 0),

    // Tall left launch gantry tower + rooftop telemetry radar dish.
    ...place(
      [
        ...gantry(10.4, 4),
        // Rooftop radar pedestal & angled dish.
        { geo: post(0.24, 0.32, 0.85, 6), color: MAT.STEEL, at: [0, 10.85, 0] },
        {
          geo: turned([[0.0, 0], [0.58, 0.16], [1.05, 0.52]], 10),
          color: ROCKET_WHITE,
          at: [0, 11.75, 0.15],
          rot: [0.65, 0.3, 0],
        },
        { geo: post(0.05, 0.05, 0.72, 4), color: MAT.DARK_STEEL, at: [0.16, 12.1, 0.45], rot: [0.65, 0.3, 0] },
        { geo: puff(0.16, 1, 0), color: CYAN_GLOW, at: [0.3, 12.55, 0.78] },
      ],
      -2.55,
      0.92,
      -0.35,
    ),

    // Right launch gantry tower + warning beacon.
    ...place(
      [
        ...gantry(7.8, 3),
        { geo: post(0.06, 0.09, 1.3, 5, true), color: MAT.STEEL, at: [0, 8.25, 0] },
        { geo: puff(0.22, 1, 0), color: ROCKET_ORANGE, at: [0, 9.52, 0] },
      ],
      2.55,
      0.92,
      -0.35,
    ),

    // Service umbilical bridges linking gantries to the rocket.
    block(1.75, 0.28, 0.56, { color: MAT.STEEL }, -1.55, 5.4, -0.35),
    block(1.75, 0.1, 0.62, { color: CYAN_GLOW }, -1.55, 5.64, -0.35),
    block(1.75, 0.28, 0.56, { color: MAT.STEEL }, -1.55, 8.65, -0.35),
    block(1.75, 0.1, 0.62, { color: CYAN_GLOW }, -1.55, 8.89, -0.35),
    block(1.65, 0.26, 0.52, { color: MAT.STEEL }, 1.55, 4.15, -0.35),
    block(1.65, 0.08, 0.58, { color: ROCKET_ORANGE }, 1.55, 4.38, -0.35),

    // Front pad floodlight bollards framing the entrance.
    ...[-2.15, 2.15].flatMap((x) => [
      block(0.32, 0.72, 0.32, { color: SLATE_DARK }, x, 0.9, 2.55),
      { geo: puff(0.18, 0.85, 0), color: CYAN_GLOW, at: [x, 1.62, 2.55] as Pt },
    ]),
  ];
  return assemble(parts, { groundShade: 0.28, shadeHeight: 2.0 });
};

const landmark: ModelBuilder = (chapter) => {
  switch (chapter) {
    case 'golden-farmstead':
      return [barnWindmill()];
    case 'coral-boardwalk':
      return [ferrisWheel()];
    case 'candy-carnival':
      return [cakeCarousel()];
    case 'starlight-metro':
      return [orbitalSpaceport()];
    case 'sunny-toytown':
    default:
      return [clocktower()];
  }
};

export const LANDMARKS: FamilyModels = { landmark };
