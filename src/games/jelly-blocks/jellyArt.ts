import { JELLY_PALETTES } from './pieces';
import { BOX, circle, ellipse, mix, type Shape } from './shapes';
import type { CellCoord, JellyColorId } from './types';

/**
 * The one jelly drawing: board, falling piece, plates, cake stand, mode scenes, result card and
 * hub card all come from jellyShapes. A piece is BOX units per cell, origin at its top-left cell.
 */

const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

interface Inset {
  top: number;
  side: number;
  bottom: number;
}

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Contour of joined cells, with soft corners and a shallow waist where two cells meet, so a child
 * can still count the cells of one piece.
 */
export function outline(cells: readonly CellCoord[], inset: Inset, radius: number, waist = 0): string {
  const filled = new Set(cells.map((p) => `${p.c},${p.r}`));
  const has = (x: number, y: number) => filled.has(`${x},${y}`);
  const edges = new Map<string, number[]>();
  const add = (x: number, y: number, dir: number) => {
    const key = `${x},${y}`;
    edges.set(key, [...(edges.get(key) ?? []), dir]);
  };
  for (const { c: x, r: y } of cells) {
    if (!has(x, y - 1)) add(x, y, 0);
    if (!has(x + 1, y)) add(x + 1, y, 1);
    if (!has(x, y + 1)) add(x + 1, y + 1, 2);
    if (!has(x - 1, y)) add(x, y + 1, 3);
  }

  const depth = [inset.top, inset.side, inset.bottom, inset.side];
  const inX = (dir: number) => -DY[dir] * depth[dir];
  const inY = (dir: number) => DX[dir] * depth[dir];
  let d = '';

  while (edges.size) {
    const [startKey, dirs] = edges.entries().next().value as [string, number[]];
    const [startX, startY] = startKey.split(',').map(Number);
    let x = startX;
    let y = startY;
    let dir = dirs[0];
    const walk: Array<{ x: number; y: number; dir: number }> = [];
    for (;;) {
      const key = `${x},${y}`;
      const left = edges.get(key);
      if (!left?.length) break;
      const turn = [(dir + 1) % 4, dir, (dir + 3) % 4].find((k) => left.includes(k));
      const next = walk.length === 0 ? dir : turn ?? left[0];
      const rest = left.filter((k) => k !== next);
      if (rest.length) edges.set(key, rest);
      else edges.delete(key);
      walk.push({ x, y, dir: next });
      dir = next;
      x += DX[dir];
      y += DY[dir];
    }

    let pen = 'M';
    walk.forEach((step, i) => {
      const from = walk[(i + walk.length - 1) % walk.length].dir;
      const to = step.dir;
      let px = step.x * BOX + inX(to);
      let py = step.y * BOX + inY(to);
      if (from === to) {
        if (!waist) return;
        const at = (along: number, into: number) =>
          `${round(px + DX[to] * along - DY[to] * into)} ${round(py + DY[to] * along + DX[to] * into)}`;
        const gap = waist * 3.4;
        d += `${pen}${at(-gap, 0)}C${at(-gap * 0.45, 0)} ${at(-gap * 0.4, waist)} ${at(0, waist)}C${at(gap * 0.4, waist)} ${at(gap * 0.45, 0)} ${at(gap, 0)}`;
        pen = 'L';
        return;
      }
      px += inX(from);
      py += inY(from);
      const r = to === (from + 1) % 4 ? radius : radius * 0.6;
      d += `${pen}${round(px - DX[from] * r)} ${round(py - DY[from] * r)}Q${round(px)} ${round(py)} ${round(px + DX[to] * r)} ${round(py + DY[to] * r)}`;
      pen = 'L';
    });
    d += 'Z';
  }
  return d;
}

interface JellyInk {
  glow: string;
  body: string;
  deep: string;
  lip: string;
  edge: string;
  mark: string;
}

const PLUM = '#3a1023';

const inkOf = (id: JellyColorId): JellyInk => {
  const p = JELLY_PALETTES[id];
  return {
    glow: mix(p.light, p.fill, 0.28),
    body: p.fill,
    deep: mix(p.fill, p.dark, 0.55),
    lip: mix(p.dark, p.border, 0.5),
    edge: mix(p.border, PLUM, 0.34),
    mark: mix(p.dark, p.border, 0.55),
  };
};

export const JELLY_INK: Record<JellyColorId, JellyInk> = {
  strawberry: inkOf('strawberry'),
  tangerine: inkOf('tangerine'),
  lemon: inkOf('lemon'),
  mint: inkOf('mint'),
  sky: inkOf('sky'),
  grape: inkOf('grape'),
  rainbow: { glow: '#ffd9e6', body: '#ff9dbd', deep: '#b98cf0', lip: '#8257c9', edge: '#4f2a80', mark: '#8257c9' },
};

const RAINBOW_LAYERS = ['#ff8fa9', '#ffb566', '#ffe066', '#7fe0a3', '#74cdf7', '#bb95fb'];

const wedges = (): string => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const mid = ((i + 0.5) / 6) * Math.PI * 2;
    const at = (a: number, r: number) =>
      `${round(Math.cos(mid) * 1.7 + Math.cos(a) * r)} ${round(Math.sin(mid) * 1.7 + Math.sin(a) * r)}`;
    d += `M${at(mid, 0)}L${at(mid - 0.42, 5.4)}A5.4 5.4 0 0 1 ${at(mid + 0.42, 5.4)}Z`;
  }
  return d;
};

/** One small sign per colour, so pieces can be told apart without seeing the hue. Centre 0,0. */
const MARKS: Record<Exclude<JellyColorId, 'rainbow'>, string> = {
  strawberry:
    'M0 9.4C-6 5 -10.2 1.4 -10.2 -3.4C-10.2 -7 -7.6 -9.2 -4.9 -9.2C-2.7 -9.2 -1 -8 0 -6.1C1 -8 2.7 -9.2 4.9 -9.2C7.6 -9.2 10.2 -7 10.2 -3.4C10.2 1.4 6 5 0 9.4Z',
  tangerine: `${wedges()}M-10.2 0A10.2 10.2 0 1 0 10.2 0A10.2 10.2 0 1 0 -10.2 0ZM-8.3 0A8.3 8.3 0 1 1 8.3 0A8.3 8.3 0 1 1 -8.3 0Z`,
  lemon: 'M0 -11C5.2 -4.6 8.4 -.6 8.4 3.2A8.4 8.2 0 0 1 -8.4 3.2C-8.4 -.6 -5.2 -4.6 0 -11Z',
  mint: 'M-.9 9.4C-9 7.4 -12.4 .4 -11 -8.2C-3.6 -7 .2 -.6 -.9 9.4ZM.9 9.4C9 7.4 12.4 .4 11 -8.2C3.6 -7 -.2 -.6 .9 9.4Z',
  sky: 'M-6.8 7.4A5.2 5.2 0 0 1 -8 -2.8A5.8 5.8 0 0 1 -.8 -7.4A6.6 6.6 0 0 1 7.6 -2.5A5 5 0 0 1 6.8 7.4Z',
  grape: `${circle(-5.4, -4, 4.9)}${circle(5.4, -4, 4.9)}${circle(0, 5.4, 4.9)}`,
};

export type FaceMood = 'idle' | 'blink' | 'excited' | 'cheer';

const FACE_INK = '#3a1023';

/** Centre 0,0 and about one cell wide. */
export function faceShapes(mood: FaceMood): Shape[] {
  const cheeks: Shape[] = [
    { d: ellipse(-15.4, 5.6, 3.7, 2.5), fill: '#ff5c86', alpha: 0.82 },
    { d: ellipse(15.4, 5.6, 3.7, 2.5), fill: '#ff5c86', alpha: 0.82 },
  ];
  const openEyes = (y: number): Shape[] => [
    { d: `${ellipse(-8.8, y, 3.5, 4.7)}${ellipse(8.8, y, 3.5, 4.7)}`, fill: FACE_INK },
    { d: `${circle(-7.6, y - 1.8, 1.5)}${circle(10, y - 1.8, 1.5)}`, fill: '#ffffff' },
  ];
  const smile: Shape = { d: 'M-4.2 5.4Q0 9.8 4.2 5.4', stroke: FACE_INK, width: 2.3 };
  switch (mood) {
    case 'blink':
      return [...cheeks, { d: 'M-12.4 -1Q-8.8 2.4 -5.2 -1M5.2 -1Q8.8 2.4 12.4 -1', stroke: FACE_INK, width: 2.4 }, smile];
    case 'excited':
      return [...cheeks, ...openEyes(-2.6), { d: ellipse(0, 7, 3.1, 3.7), fill: FACE_INK }, { d: ellipse(0, 8.7, 1.8, 1.4), fill: '#ff7d9c' }];
    case 'cheer':
      return [
        ...cheeks,
        { d: 'M-12.6 .6Q-8.8 -6.2 -5 .6M5 .6Q8.8 -6.2 12.6 .6', stroke: FACE_INK, width: 2.6 },
        { d: 'M-6 4.2H6C6 9.4 3.4 11.8 0 11.8C-3.4 11.8 -6 9.4 -6 4.2Z', fill: FACE_INK },
        { d: 'M-3.4 9.6C-1.8 7.6 1.8 7.6 3.4 9.6C2 11.6 -2 11.6 -3.4 9.6Z', fill: '#ff7d9c' },
      ];
    default:
      return [...cheeks, ...openEyes(-1.4), smile];
  }
}

export interface FaceSpot {
  /** Centre in cells from the piece's top-left. */
  x: number;
  y: number;
  k: number;
}

interface JellyPlan {
  face: FaceSpot | null;
  marks: FaceSpot[];
}

const centre = (p: CellCoord): FaceSpot => ({ x: p.c + 0.5, y: p.r + 0.5, k: 1 });

/** One face per piece, a sign on the other cells. `special` is the cell that carries an emblem. */
export function planPiece(cells: readonly CellCoord[], special = -1): JellyPlan {
  const free = cells.filter((_, i) => i !== special);
  if (!free.length) return { face: null, marks: [] };
  if (cells.length === 1) return { face: { x: 0.5, y: 0.63, k: 0.86 }, marks: [{ x: 0.5, y: 0.27, k: 0.6 }] };

  const rows = Math.max(...cells.map((p) => p.r)) + 1;
  const cols = Math.max(...cells.map((p) => p.c)) + 1;
  if (special < 0 && cells.length === 4 && rows === 2 && cols === 2) {
    return { face: { x: 1, y: 0.86, k: 1.42 }, marks: [{ x: 0.5, y: 1.5, k: 0.84 }, { x: 1.5, y: 1.5, k: 0.84 }] };
  }
  if (special < 0 && cells.length === 4 && (rows === 1 || cols === 1)) {
    const ends = [cells[0], cells[3]].map(centre);
    return { face: { x: cols / 2, y: rows / 2, k: 1.16 }, marks: ends };
  }

  const midX = cells.reduce((sum, p) => sum + p.c + 0.5, 0) / cells.length;
  const midY = cells.reduce((sum, p) => sum + p.r + 0.5, 0) / cells.length;
  let host = free[0];
  let near = Infinity;
  for (const p of free) {
    const gap = Math.hypot(p.c + 0.5 - midX, p.r + 0.5 - midY);
    if (gap < near - 0.01) {
      near = gap;
      host = p;
    }
  }
  return { face: centre(host), marks: free.filter((p) => p !== host).map(centre) };
}

/** Straight stretches of open edge above (or below) the piece, for one long shine per stretch. */
function edgeRuns(cells: readonly CellCoord[], side: -1 | 1): Array<{ x0: number; x1: number; y: number }> {
  const filled = new Set(cells.map((p) => `${p.c},${p.r}`));
  const open = cells
    .filter((p) => !filled.has(`${p.c},${p.r + side}`))
    .sort((a, b) => a.r - b.r || a.c - b.c);
  const runs: Array<{ x0: number; x1: number; y: number }> = [];
  for (const p of open) {
    const last = runs[runs.length - 1];
    if (last && last.y === p.r && last.x1 === p.c) last.x1 = p.c + 1;
    else runs.push({ x0: p.c, x1: p.c + 1, y: p.r });
  }
  return runs;
}

/** Scales a path about 0,0 and moves it. Takes the commands used in this folder. */
export const move = (d: string, x: number, y: number, k: number): string => {
  let axis = 0;
  let command = '';
  return d.replace(/([A-Za-z])|(-?\d*\.?\d+)/g, (token, letter?: string) => {
    if (letter) {
      command = letter;
      axis = 0;
      return token;
    }
    const value = Number(token);
    const at = axis++;
    let out: number;
    if (command === 'A' || command === 'a') {
      const slot = at % 7;
      if (slot === 2 || slot === 3 || slot === 4) return ` ${token}`;
      out = slot < 2 || command === 'a' ? value * k : value * k + (slot === 5 ? x : y);
    } else {
      const vertical = command === 'V' || (command !== 'H' && at % 2 === 1);
      out = command === command.toLowerCase() ? value * k : value * k + (vertical ? y : x);
    }
    return ` ${round(out)}`;
  });
};

/** Moves a drawing centred on 0,0 to a spot of the piece. */
export function moveShapes(shapes: readonly Shape[], x: number, y: number, k: number): Shape[] {
  return shapes.map((s) => ({ ...s, d: move(s.d, x, y, k), width: s.width ? s.width * k : undefined }));
}

const OUTER: Inset = { top: 1.7, side: 1.7, bottom: 1.7 };
const TOP_FACE: Inset = { top: 4, side: 4.2, bottom: 9 };
const CORNER = 17;
const WAIST = 2.6;

/** Body of a piece without its face: set jelly with a lip, light inside and one long shine. */
export function jellyShapes(cells: readonly CellCoord[], color: JellyColorId, special = -1): Shape[] {
  const ink = JELLY_INK[color];
  const height = (Math.max(...cells.map((p) => p.r)) + 1) * BOX;
  const body = outline(cells, OUTER, CORNER, WAIST);
  const stops: Array<readonly [number, string]> =
    color === 'rainbow'
      ? RAINBOW_LAYERS.flatMap((layer, i) => [
          [i / 6 + 0.001, layer] as const,
          [(i + 1) / 6 - 0.001, layer] as const,
        ])
      : [
          [0, ink.glow],
          [0.42, ink.body],
          [1, ink.deep],
        ];
  const shapes: Shape[] = [
    { d: body, fill: ink.lip },
    {
      d: outline(cells, TOP_FACE, CORNER - 3, WAIST),
      fill: { id: `jb-${color}-${height}`, y0: 3, y1: height - 9, stops },
    },
  ];
  for (const run of edgeRuns(cells, 1)) {
    const y = (run.y + 1) * BOX - 12.4;
    shapes.push({
      d: `M${run.x0 * BOX + 15} ${y}H${run.x1 * BOX - 15}`,
      stroke: '#ffffff',
      width: 2.6,
      alpha: 0.3,
    });
  }
  shapes.push({ d: body, stroke: ink.edge, width: 2.6 });
  for (const run of edgeRuns(cells, -1)) {
    const x0 = run.x0 * BOX + 12.5;
    const x1 = run.x1 * BOX;
    const y = run.y * BOX + 8.6;
    shapes.push(
      { d: `M${x0} ${y + 2.4}Q${x0 + 1.6} ${y} ${x0 + 5} ${y}H${x1 - 21}`, stroke: '#ffffff', width: 4, alpha: 0.78 },
      { d: circle(x1 - 12.6, y + 1, 2), fill: '#ffffff', alpha: 0.78 }
    );
  }
  if (color !== 'rainbow') {
    for (const m of planPiece(cells, special).marks) {
      const x = m.x * BOX;
      const y = m.y * BOX - 1.4;
      shapes.push(
        { d: move(MARKS[color], x, y + 1.5, m.k), fill: '#ffffff', alpha: 0.62, evenOdd: false },
        { d: move(MARKS[color], x, y, m.k), fill: ink.mark }
      );
    }
  }
  return shapes;
}

/** A whole piece for DOM pictures: body and face together. */
export function jellyFigure(cells: readonly CellCoord[], color: JellyColorId, mood: FaceMood = 'idle'): Shape[] {
  const { face } = planPiece(cells);
  const body = jellyShapes(cells, color);
  return face ? [...body, ...moveShapes(faceShapes(mood), face.x * BOX, face.y * BOX, face.k)] : body;
}

/** Where a piece would land: its own contour, pressed into the mould. */
export function ghostShapes(cells: readonly CellCoord[], color: JellyColorId, dark: boolean): Shape[] {
  const ink = JELLY_INK[color];
  const d = outline(cells, { top: 4, side: 4, bottom: 4 }, CORNER - 2, WAIST);
  return [
    { d, fill: ink.body, alpha: dark ? 0.3 : 0.34 },
    { d, stroke: dark ? ink.glow : ink.edge, width: 2.6, dash: [0.1, 5.4], alpha: 0.95 },
  ];
}

export function hintShapes(cells: readonly CellCoord[], accent: string, edge: string): Shape[] {
  const d = outline(cells, { top: 4, side: 4, bottom: 4 }, CORNER - 2, WAIST);
  return [
    { d, fill: accent, alpha: 0.38 },
    { d, stroke: edge, width: 6 },
    { d, stroke: accent, width: 3.2 },
  ];
}

/** The piece does not fit here: an empty contour with a cross in every cell. */
export function blockedShapes(cells: readonly CellCoord[], edge: string): Shape[] {
  const d = outline(cells, { top: 4, side: 4, bottom: 4 }, CORNER - 2, WAIST);
  const crosses = cells.map((p) => {
    const x = (p.c + 0.5) * BOX;
    const y = (p.r + 0.5) * BOX;
    return `M${x - 6} ${y - 6}L${x + 6} ${y + 6}M${x + 6} ${y - 6}L${x - 6} ${y + 6}`;
  });
  return [
    { d, fill: edge, alpha: 0.16 },
    { d: d + crosses.join(''), stroke: edge, width: 3 },
  ];
}

export const shadowShapes = (cells: readonly CellCoord[]): Shape[] => [
  { d: outline(cells, OUTER, CORNER, WAIST), fill: PLUM, alpha: 0.24 },
];

/** Swirl of cream under an emblem, so every power reads on every jelly colour. */
export const DOLLOP_D = (() => {
  let d = '';
  const bumps = 10;
  for (let i = 0; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2 - Math.PI / 2;
    const x = round(Math.cos(a) * 16.6);
    const y = round(Math.sin(a) * 16.6);
    d += i ? `A5.6 5.6 0 0 1 ${x} ${y}` : `M${x} ${y}`;
  }
  return `${d}Z`;
})();

