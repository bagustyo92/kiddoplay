import { nestShapes } from './critterArt';
import { boostShapes } from './propArt';
import { box, circle, ellipse, heart, mix, paintShapes, placed, poly, seeded, star, type Rng, type Shape } from './shapes';
import type { ChapterTheme, GeneratedMaze, WallStyle } from './types';

/** Wall thickness and height as a share of one cell. */
const THICK = 0.2;
const RISE = 0.11;

export interface Ground {
  /** Beside the path. */
  verge: string;
  path: string;
  speck: string;
  edge: string;
  side: string;
  top: string;
  light: string;
}

const DAY: Record<WallStyle, Ground> = {
  hedge: { verge: '#EFD9A3', path: '#FBF0D0', speck: '#CFAE6C', edge: '#1C5227', side: '#2C8039', top: '#4DB250', light: '#8CDB76' },
  woodland: { verge: '#EBCB92', path: '#FBEBC9', speck: '#C79A55', edge: '#432410', side: '#744320', top: '#B0733C', light: '#DDAA6E' },
  coral: { verge: '#C4E8EC', path: '#EBFAF8', speck: '#83C3CE', edge: '#842043', side: '#C74168', top: '#FA7D97', light: '#FFB9C4' },
  candy: { verge: '#F6D5AF', path: '#FFF3E0', speck: '#DDAA74', edge: '#8A2354', side: '#CF4B85', top: '#FF97C0', light: '#FFD6E6' },
  ice: { verge: '#D3E7F8', path: '#F8FCFF', speck: '#9FC8E8', edge: '#1D4F87', side: '#367DC2', top: '#73BDF5', light: '#D3F0FF' },
  'crystal-cave': { verge: '#4C3F82', path: '#6A5AA8', speck: '#8D7DCB', edge: '#1A0E3E', side: '#3A2473', top: '#9474E8', light: '#C6AEFF' },
  cloud: { verge: '#A9D3F7', path: '#CDE8FF', speck: '#7FB4E6', edge: '#4B69AC', side: '#A3BDEB', top: '#FFFFFF', light: '#FFFFFF' },
  'space-hull': { verge: '#28316F', path: '#404C9A', speck: '#6A78CC', edge: '#0C1132', side: '#5C69AE', top: '#AEBAE6', light: '#E2E8FF' },
};

const DUSK = '#221A38';

/** After dark the ground keeps a hue of its own; mixing it down would turn all eight the same grey. */
const NIGHT_GROUND: Record<WallStyle, Pick<Ground, 'verge' | 'path' | 'speck'>> = {
  hedge: { verge: '#2E3850', path: '#47536E', speck: '#7485A6' },
  woodland: { verge: '#3A2C42', path: '#54425A', speck: '#8D6F92' },
  coral: { verge: '#1F3D4D', path: '#2F566B', speck: '#5589A0' },
  candy: { verge: '#432A44', path: '#61405F', speck: '#93698E' },
  ice: { verge: '#293B58', path: '#3E557A', speck: '#6F90BE' },
  'crystal-cave': { verge: '#352B62', path: '#51448A', speck: '#7566B4' },
  cloud: { verge: '#2B3963', path: '#405186', speck: '#687DB8' },
  'space-hull': { verge: '#1E2558', path: '#343E84', speck: '#5866B4' },
};

export function groundOf(style: WallStyle, night: boolean): Ground {
  const g = DAY[style];
  if (!night) return g;
  return {
    ...NIGHT_GROUND[style],
    edge: mix(g.edge, '#0B0716', 0.6),
    side: mix(g.side, DUSK, 0.38),
    top: mix(g.top, DUSK, style === 'cloud' ? 0.24 : 0.14),
    light: mix(g.light, DUSK, style === 'cloud' ? 0.1 : 0.12),
  };
}

interface Run {
  x: number;
  y: number;
  len: number;
  upright: boolean;
}

function wallRuns(maze: GeneratedMaze): Run[] {
  const runs: Run[] = [];
  const { cols, rows, cells } = maze;
  for (let r = 0; r <= rows; r++) {
    let from = -1;
    for (let c = 0; c <= cols; c++) {
      const solid = c < cols && (r < rows ? cells[r][c].walls.up : cells[r - 1][c].walls.down);
      if (solid && from < 0) from = c;
      if (!solid && from >= 0) {
        runs.push({ x: from, y: r, len: c - from, upright: false });
        from = -1;
      }
    }
  }
  for (let c = 0; c <= cols; c++) {
    let from = -1;
    for (let r = 0; r <= rows; r++) {
      const solid = r < rows && (c < cols ? cells[r][c].walls.left : cells[r][c - 1].walls.right);
      if (solid && from < 0) from = r;
      if (!solid && from >= 0) {
        runs.push({ x: c, y: from, len: r - from, upright: true });
        from = -1;
      }
    }
  }
  return runs;
}

/** Calls back at even steps along every run, in pixels. */
function along(runs: readonly Run[], cs: number, step: number, at: (x: number, y: number, upright: boolean, share: number) => void): void {
  for (const run of runs) {
    const total = run.len * cs;
    const n = Math.max(1, Math.round(total / (step * cs)));
    for (let i = 0; i <= n; i++) {
      const d = (total * i) / n;
      at(run.x * cs + (run.upright ? 0 : d), run.y * cs + (run.upright ? d : 0), run.upright, i / n);
    }
  }
}

const PUFFY: Partial<Record<WallStyle, { step: number; r: number }>> = {
  hedge: { step: 0.17, r: 0.128 },
  cloud: { step: 0.27, r: 0.168 },
  coral: { step: 0.33, r: 0.122 },
};

function outline(runs: readonly Run[], cs: number, style: WallStyle, rng: Rng): Path2D {
  const t = THICK * cs;
  const path = new Path2D();
  const slim = PUFFY[style] ? 0.82 : 1;
  const corner = style === 'space-hull' || style === 'ice' ? 0.24 : 0.5;
  for (const { x, y, len, upright } of runs) {
    const w = (upright ? 0 : len * cs) + t * slim;
    const h = (upright ? len * cs : 0) + t * slim;
    path.roundRect(x * cs - (t * slim) / 2, y * cs - (t * slim) / 2, w, h, t * slim * corner);
  }
  const puff = PUFFY[style];
  if (puff) {
    along(runs, cs, puff.step, (x, y) => {
      const r = puff.r * cs * (0.84 + rng() * 0.3);
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, Math.PI * 2);
    });
  }
  return path;
}

const PETALS = [0, 1, 2, 3, 4].map((i) => circle(Math.sin(i * 1.2566) * 5.4, -Math.cos(i * 1.2566) * 5.4, 4.4)).join('');

const flower = (petal: string, edge: string): Shape[] => [
  { d: PETALS, fill: petal, stroke: edge, width: 3.2 },
  { d: PETALS, fill: petal },
  { d: circle(0, 0, 3.4), fill: '#FFD23F' },
];

/** Small things that sit on wall corners, about 24 units wide. */
const ORNAMENTS: Record<WallStyle, Shape[][]> = {
  hedge: [
    flower('#BFD6FF', '#4A62A8'),
    flower('#FFFFFF', '#5C7A4A'),
    [
      { d: circle(-4, 1, 5) + circle(5, 3, 5), fill: '#F2566E', stroke: '#8E1F38', width: 1.8 },
      { d: circle(-5.6, -0.6, 1.4) + circle(3.4, 1.4, 1.4), fill: '#FFC4CC' },
    ],
  ],
  woodland: [
    [
      { d: 'M-3.6 0H3.6L4.6 9C4.6 11 -4.6 11 -4.6 9Z', fill: '#FFF3DC', stroke: '#6B3A12', width: 2 },
      { d: 'M-11 1C-11 -14 11 -14 11 1C6 4 -6 4 -11 1Z', fill: '#EF4F5E', stroke: '#8E1F38', width: 2 },
      { d: circle(-4, -4, 2) + circle(4.4, -5, 1.7) + circle(0.6, 0, 1.4), fill: '#FFFFFF' },
    ],
    [
      { d: 'M0 9C-10 6 -11 -6 -9 -9C-3 -8 1 -3 0 9ZM0 9C9 5 11 -3 10 -7C4 -7 0 -2 0 9Z', fill: '#7CC653', stroke: '#2F6B26', width: 2 },
    ],
    [
      { d: 'M-5 -1C-5 10 5 10 5 -1Z', fill: '#D99242', stroke: '#6B3A12', width: 2 },
      { d: 'M-7.6 -1C-7 -8 7 -8 7.6 -1ZM0 -6.4V-10', fill: '#8A5226', stroke: '#4E2A10', width: 2 },
    ],
  ],
  coral: [
    [{ d: star(0, 0, 10.4, 0.52), fill: '#FFC83D', stroke: '#9A5B00', width: 2.2 }, { d: circle(0, 0, 1.6) + circle(0, -5, 1.2) + circle(4.6, -1.6, 1.2) + circle(-4.6, -1.6, 1.2), fill: '#C97F00' }],
    [
      { d: 'M0 9C-1 0 -9 0 -8 -9M0 9C1 0 8 1 9 -7M0 9V-9', stroke: '#176E73', width: 6.2 },
      { d: 'M0 9C-1 0 -9 0 -8 -9M0 9C1 0 8 1 9 -7M0 9V-9', stroke: '#4FD0C7', width: 2.8 },
    ],
    [{ d: 'M0 -8C8 -8 11 -1 5 7H-5C-11 -1 -8 -8 0 -8Z', fill: '#FFF0F4', stroke: '#9E3F6F', width: 2.2 }, { d: 'M0 6V-5M-3 5L-5 -3M3 5L5 -3', stroke: '#F0A3C0', width: 1.8 }],
  ],
  candy: [
    [
      { d: circle(0, 0, 9.4), fill: '#FFE27A', stroke: '#8A5000', width: 2.2 },
      { d: 'M0 0C2 -3 6 -1 5 3C3 7 -5 6 -6 0C-6 -6 3 -8 7 -4', stroke: '#F08A2E', width: 2.2 },
    ],
    [{ d: 'M-9 7C-9 -13 9 -13 9 7C5 10 -5 10 -9 7Z', fill: '#6FD3C0', stroke: '#17675C', width: 2.2 }, { d: 'M-4 -3C-3 -6 -1 -7 1 -7', stroke: '#E4FFF9', width: 2.2 }],
    [{ d: heart(0, 0, 8), fill: '#F0445E', stroke: '#8E1F38', width: 2.2 }, { d: circle(-3.4, -3, 1.6), fill: '#FFC4CC' }],
  ],
  ice: [
    [
      { d: 'M0 -11L9 8H-9Z', fill: '#E8F8FF', stroke: '#1D4F87', width: 2.2 },
      { d: 'M0 -11L-9 8H-1Z', fill: '#A8DBFA' },
    ],
    [{ d: 'M-11 6C-13 -2 -5 -5 -3 -4C-1 -10 8 -8 7 -2C13 -1 12 6 8 7H-8Z', fill: '#FFFFFF', stroke: '#6F9DC8', width: 2 }],
  ],
  'crystal-cave': [
    [
      { d: poly([-2, -13], [5, -4], [3, 9], [-6, 9], [-8, -4]), fill: '#74E6F2', stroke: '#0F4F6E', width: 2.2 },
      { d: poly([-2, -13], [-8, -4], [-3, -2]), fill: '#D9FBFF' },
      { d: poly([8, -4], [12, 2], [9, 9], [4, 9]), fill: '#3FBCEB', stroke: '#0F4F6E', width: 2 },
    ],
    [
      { d: poly([2, -13], [8, -4], [6, 9], [-3, 9], [-5, -4]), fill: '#FF9BE4', stroke: '#7A2468', width: 2.2 },
      { d: poly([2, -13], [-5, -4], [1, -2]), fill: '#FFE0F7' },
      { d: poly([-8, -3], [-4, 9], [-9, 9], [-12, 3]), fill: '#D96FC4', stroke: '#7A2468', width: 2 },
    ],
  ],
  cloud: [
    [{ d: 'M0 -11C3 -5 8 -1 8 4A8 7.6 0 0 1 -8 4C-8 -1 -3 -5 0 -11Z', fill: '#6CC4FA', stroke: '#1F5C9A', width: 2.2 }, { d: 'M-4 3C-4 6 -2 7.6 0 8', stroke: '#E8F8FF', width: 2.2 }],
    [
      { d: 'M-9 5A9 9 0 0 1 9 5', stroke: '#7D4AA8', width: 8.6 },
      { d: 'M-10.6 5A10.6 10.6 0 0 1 10.6 5', stroke: '#FF6B7F', width: 2.2 },
      { d: 'M-8.4 5A8.4 8.4 0 0 1 8.4 5', stroke: '#FFD23F', width: 2.2 },
      { d: 'M-6.2 5A6.2 6.2 0 0 1 6.2 5', stroke: '#5AA9F5', width: 2.2 },
    ],
  ],
  'space-hull': [
    [{ d: circle(0, 0, 7.4), fill: '#FFD23F', stroke: '#0C1132', width: 2.4 }, { d: circle(-2, -2.4, 2), fill: '#FFF7D0' }],
    [{ d: circle(0, 0, 7.4), fill: '#5FE6F0', stroke: '#0C1132', width: 2.4 }, { d: circle(-2, -2.4, 2), fill: '#E8FEFF' }],
    [{ d: circle(0, 0, 7.4), fill: '#FF6F86', stroke: '#0C1132', width: 2.4 }, { d: circle(-2, -2.4, 2), fill: '#FFE3E8' }],
  ],
};

/** Small things lying beside the path. */
const LITTER: Record<WallStyle, (g: Ground, rng: Rng) => Shape[]> = {
  hedge: (g, rng) =>
    rng() < 0.5
      ? [{ d: 'M-4 5C-4 0 -6 -4 -10 -5C-6 -7 -3 -5 -2 -2C-2 -6 -1 -9 2 -11C2 -7 2 -4 1.6 -1C3 -4 6 -5 9 -4C6 -2 4 1 4 5Z', fill: mix(g.top, g.verge, 0.2) }]
      : [{ d: ellipse(-4, 1, 4, 3) + ellipse(5, 3, 3, 2.2), fill: g.speck }],
  woodland: (g, rng) =>
    rng() < 0.5
      ? [{ d: 'M-7 5C-6 -5 3 -8 8 -6C7 2 0 7 -7 5ZM-9 7L2 -1', fill: rng() < 0.5 ? '#E58A3C' : '#D9B23C', stroke: g.speck, width: 1.8 }]
      : [{ d: 'M-8 4L8 -3M0 1L3 6', stroke: g.speck, width: 2.6 }],
  coral: (g, rng) =>
    rng() < 0.5
      ? [{ d: 'M-9 -2Q-4.5 -6 0 -2T9 -2M-6 4Q-2 1 2 4', stroke: g.speck, width: 2.4 }]
      : [{ d: circle(-3, 2, 3.6) + circle(5, -3, 2.4), stroke: g.speck, width: 2 }],
  candy: (_, rng) => {
    const c = ['#F0709E', '#58B8E8', '#7CC653', '#F0A83C'][Math.floor(rng() * 4)];
    return [{ d: 'M-6 3L-2 -3M4 5L7 0', stroke: c, width: 3.4 }];
  },
  ice: (g, rng) =>
    rng() < 0.5
      ? [{ d: 'M-6 0H6M-3 -5L3 5M3 -5L-3 5', stroke: g.speck, width: 2.2 }]
      : [{ d: 'M-9 3Q-3 -2 3 2T10 1', stroke: g.speck, width: 2.6 }],
  'crystal-cave': (g, rng) =>
    rng() < 0.4
      ? [{ d: poly([-4, 5], [-5, -2], [-1, -8], [3, -1], [2, 5]), fill: '#7FD8EE', stroke: g.edge, width: 1.8 }]
      : [{ d: ellipse(-4, 1, 5, 3.4) + ellipse(6, 3, 3, 2.2), fill: g.speck }],
  cloud: (g, rng) =>
    rng() < 0.6
      ? [{ d: 'M-8 2C-8 -4 0 -5 1 -1C1 2 -3 2 -3 0M5 3H10', stroke: g.speck, width: 2.4 }]
      : [{ d: star(0, 0, 5, 0.4, 4), fill: '#FFFFFF' }],
  'space-hull': (g, rng) =>
    rng() < 0.5
      ? [{ d: ellipse(0, 0, 7, 5), fill: g.speck }, { d: ellipse(1, 1, 5, 3), fill: g.verge }]
      : [{ d: star(0, 0, 5, 0.36, 4), fill: '#C9D4FF' }],
};

function paintMaterial(ctx: CanvasRenderingContext2D, style: WallStyle, runs: readonly Run[], cs: number, g: Ground, body: Path2D, rng: Rng): void {
  const t = THICK * cs;
  const line = (d: string, color: string, width: number) => paintShapes(ctx, [{ d, stroke: color, width }], { once: true });
  ctx.save();
  ctx.clip(body);
  let marks = '';
  let bright = '';
  const deep = mix(g.top, g.side, 0.62);

  if (style === 'hedge') {
    along(runs, cs, 0.15, (x, y) => {
      const dx = (rng() - 0.5) * t * 0.9;
      const dy = (rng() - 0.5) * t * 0.9;
      const r = cs * 0.04;
      const leaf = `M${x + dx - r} ${y + dy}Q${x + dx} ${y + dy + r * 1.7} ${x + dx + r} ${y + dy}`;
      if (rng() < 0.5) marks += leaf;
      else bright += leaf;
    });
    line(marks, deep, cs * 0.03);
    line(bright, g.light, cs * 0.032);
  } else if (style === 'woodland') {
    for (const { x, y, len, upright } of runs) {
      for (const off of [-0.2, 0.24]) {
        let d = rng() * 0.2;
        while (d < len) {
          const piece = 0.2 + rng() * 0.45;
          const a = d * cs;
          const b = Math.min(len, d + piece) * cs;
          marks += upright ? `M${x * cs + off * t} ${y * cs + a}V${y * cs + b}` : `M${x * cs + a} ${y * cs + off * t}H${x * cs + b}`;
          d += piece + 0.12 + rng() * 0.2;
        }
      }
    }
    line(marks, deep, cs * 0.026);
    const ends = runs.flatMap(({ x, y, len, upright }) => [
      [x * cs, y * cs],
      [(x + (upright ? 0 : len)) * cs, (y + (upright ? len : 0)) * cs],
    ]);
    paintShapes(
      ctx,
      [
        { d: ends.map(([x, y]) => circle(x, y, t * 0.43)).join(''), fill: '#F0CB93', stroke: deep, width: cs * 0.024 },
        { d: ends.map(([x, y]) => circle(x, y, t * 0.2)).join(''), stroke: '#C08A4C', width: cs * 0.022 },
      ],
      { once: true }
    );
  } else if (style === 'coral') {
    along(runs, cs, 0.21, (x, y) => {
      const dot = circle(x + (rng() - 0.5) * t * 0.7, y + (rng() - 0.5) * t * 0.7, cs * (0.016 + rng() * 0.016));
      if (rng() < 0.55) bright += dot;
      else marks += dot;
    });
    paintShapes(ctx, [{ d: bright, fill: g.light }, { d: marks, fill: deep }], { once: true });
  } else if (style === 'candy') {
    for (const { x, y, len, upright } of runs) {
      for (let d = -t; d < len * cs + t; d += cs * 0.25) {
        marks += upright
          ? `M${x * cs - t} ${y * cs + d + t * 0.8}L${x * cs + t} ${y * cs + d - t * 0.8}`
          : `M${x * cs + d - t * 0.8} ${y * cs + t}L${x * cs + d + t * 0.8} ${y * cs - t}`;
      }
    }
    line(marks, '#FFF8F2', cs * 0.085);
  } else if (style === 'ice') {
    along(runs, cs, 0.5, (x, y, upright, share) => {
      if (share > 0 && share < 1) marks += upright ? `M${x - t} ${y}H${x + t}` : `M${x} ${y - t}V${y + t}`;
      bright += `M${x + cs * 0.1} ${y + t * 0.26}L${x + cs * 0.1 + t * 0.4} ${y - t * 0.26}`;
    });
    line(marks, deep, cs * 0.026);
    line(bright, '#FFFFFF', cs * 0.034);
  } else if (style === 'crystal-cave') {
    along(runs, cs, 0.34, (x, y, upright) => {
      const k = rng() < 0.5 ? 1 : -1;
      marks += upright
        ? `M${x - t * 0.6} ${y}L${x + t * 0.1 * k} ${y + cs * 0.08}L${x + t * 0.6} ${y - cs * 0.02}`
        : `M${x} ${y - t * 0.6}L${x + cs * 0.07} ${y + t * 0.1 * k}L${x - cs * 0.02} ${y + t * 0.6}`;
      bright += `M${x + cs * 0.13} ${y - t * 0.18}L${x + cs * 0.17} ${y - t * 0.3}`;
    });
    line(marks, deep, cs * 0.028);
    line(bright, g.light, cs * 0.036);
  } else if (style === 'cloud') {
    along(runs, cs, 0.5, (x, y) => {
      const r = cs * 0.055;
      const sx = x + cs * 0.12;
      marks += `M${sx - r * 1.5} ${y + r * 0.5}C${sx - r * 1.5} ${y - r * 1.3} ${sx + r} ${y - r * 1.3} ${sx + r * 0.7} ${y + r * 0.2}`;
    });
    line(marks, mix(g.top, g.side, 0.8), cs * 0.028);
  } else {
    along(runs, cs, 0.5, (x, y, upright, share) => {
      if (share > 0 && share < 1) marks += upright ? `M${x - t} ${y}H${x + t}` : `M${x} ${y - t}V${y + t}`;
      bright += circle(x + (upright ? 0 : cs * 0.25), y + (upright ? cs * 0.25 : 0), cs * 0.026);
    });
    line(marks, mix(g.top, g.edge, 0.55), cs * 0.026);
    paintShapes(ctx, [{ d: bright, fill: mix(g.top, g.edge, 0.55) }], { once: true });
  }
  ctx.restore();
}

/** Paints floor and walls with the maze's top left corner at 0,0. Meant for one bitmap per level. */
export function paintMaze(ctx: CanvasRenderingContext2D, maze: GeneratedMaze, theme: ChapterTheme, cs: number, night: boolean): void {
  const style = theme.wallStyle;
  const g = groundOf(style, night);
  const rng = seeded(theme.id * 977 + maze.cols * 31 + maze.rows * 7 + maze.goal.c * 13 + maze.goal.r);
  const w = maze.cols * cs;
  const h = maze.rows * cs;
  const runs = wallRuns(maze);
  const t = THICK * cs;

  ctx.save();
  ctx.fillStyle = g.path;
  ctx.beginPath();
  ctx.roundRect(-t * 0.3, -t * 0.3, w + t * 0.6, h + t * 0.6, t);
  ctx.fill();

  // Untrodden ground follows the walls, so what is left reads as the path.
  const beside = new Path2D();
  for (const { x, y, len, upright } of runs) {
    beside.moveTo(x * cs, y * cs);
    beside.lineTo((x + (upright ? 0 : len)) * cs, (y + (upright ? len : 0)) * cs);
  }
  ctx.save();
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = mix(g.path, g.verge, 0.5);
  ctx.lineWidth = cs * 0.48;
  ctx.stroke(beside);
  ctx.strokeStyle = g.verge;
  ctx.lineWidth = cs * 0.38;
  ctx.stroke(beside);
  ctx.restore();

  for (let r = 0; r < maze.rows; r++) {
    for (let c = 0; c < maze.cols; c++) {
      for (const [ox, oy] of [[0.24, 0.26], [0.77, 0.78]]) {
        if (rng() > 0.34) continue;
        paintShapes(ctx, placed(LITTER[style](g, rng), (c + ox) * cs, (r + oy) * cs, cs * 0.0115, cs * 0.0115, (rng() - 0.5) * 0.7));
      }
    }
  }

  paintCells(ctx, maze, theme, cs, g);

  const body = outline(runs, cs, style, rng);
  const rise = Math.max(3, Math.round(RISE * cs));
  const ink = Math.max(1.4, cs * 0.034);
  ctx.translate(0, -rise * 0.55);
  ctx.save();
  ctx.translate(0, rise + cs * 0.07);
  ctx.fillStyle = night ? 'rgba(6,3,16,0.42)' : 'rgba(44,24,20,0.2)';
  ctx.fill(body);
  ctx.restore();

  ctx.strokeStyle = g.edge;
  ctx.lineWidth = ink * 2;
  ctx.fillStyle = g.side;
  for (const pass of ['edge', 'side'] as const) {
    ctx.save();
    for (let k = 0; k <= rise; k++) {
      if (pass === 'edge') ctx.stroke(body);
      else ctx.fill(body);
      ctx.translate(0, 1);
    }
    ctx.restore();
  }
  ctx.fillStyle = g.light;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.translate(0, Math.max(1.2, cs * 0.03));
  ctx.fillStyle = g.top;
  ctx.fill(body);
  ctx.restore();
  paintMaterial(ctx, style, runs, cs, g, body, rng);

  const spots = new Set<string>();
  const sets = ORNAMENTS[style];
  for (const run of runs) {
    for (let i = 0; i <= run.len; i++) {
      const c = run.x + (run.upright ? 0 : i);
      const r = run.y + (run.upright ? i : 0);
      if (rng() > 0.3) continue;
      if ([...spots].some((k) => {
        const [oc, or] = k.split(',').map(Number);
        return Math.abs(oc - c) + Math.abs(or - r) < 2;
      })) continue;
      spots.add(`${c},${r}`);
      const k = cs * 0.0148;
      paintShapes(ctx, placed(sets[Math.floor(rng() * sets.length)], c * cs, r * cs - cs * 0.02, k, k, (rng() - 0.5) * 0.4));
    }
  }
  ctx.restore();
}

function paintCells(ctx: CanvasRenderingContext2D, maze: GeneratedMaze, theme: ChapterTheme, cs: number, g: Ground): void {
  const at = (cell: { c: number; r: number }, shapes: readonly Shape[], k: number, dy = 0) =>
    paintShapes(ctx, placed(shapes, (cell.c + 0.5) * cs, (cell.r + 0.5 + dy) * cs, cs * k));

  for (const cell of maze.iceCells) {
    at(cell, [
      { d: box(-39, -39, 78, 78, 15), fill: '#A9E2FA', stroke: '#3E8FC4', width: 3 },
      { d: box(-33, -33, 66, 40, 12), fill: '#CDF1FF' },
      { d: 'M-22 -8L-6 -24M-14 6L14 -22M6 24L24 6', stroke: '#FFFFFF', width: 5 },
    ], 0.01);
  }
  const honey = theme.id === 2;
  for (const cell of maze.syrupCells) {
    at(cell, [
      { d: 'M-34 2C-38 -20 -14 -30 0 -24C16 -34 38 -20 33 0C38 18 20 30 4 25C-12 33 -34 24 -34 2Z', fill: honey ? '#F0A12A' : '#F573A9', stroke: honey ? '#8A5000' : '#97285F', width: 3.4 },
      { d: 'M-26 1C-28 -15 -11 -23 0 -18C13 -25 29 -15 25 -1C15 -8 -12 -8 -26 1Z', fill: honey ? '#FFC757' : '#FFA3C8' },
      { d: 'M-16 -10C-13 -14 -8 -15 -4 -14', stroke: '#FFFFFF', width: 4.6 },
      { d: circle(12, 11, 4) + circle(-8, 14, 2.8), fill: honey ? '#FFD98A' : '#FFC9DF' },
    ], 0.01);
  }
  for (const cell of maze.boostCells) at(cell, boostShapes(), 0.0205);
  for (const chaser of maze.chasers) at(chaser.homeCell, nestShapes(g.edge), 0.0165, 0.02);
  at(maze.start, [
    { d: ellipse(0, 0, 36, 25), fill: mix(g.path, '#FFFFFF', 0.45), stroke: g.speck, width: 3.4 },
    { d: ellipse(0, 0, 27, 17), stroke: g.speck, width: 2.4, alpha: 0.7 },
  ], 0.01, 0.14);
}

