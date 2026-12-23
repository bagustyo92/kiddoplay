import { circle, roundRect, type Shape } from './shapes';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TrayInk {
  paper: string;
  paperEdge: string;
  paperShade: string;
  drop: string;
  icing: string;
  icingEdge: string;
  icingShine: string;
  floor: string;
  floorEdge: string;
  well: string;
  wellAlt: string;
  wellDip: string;
  wellLip: string;
}

export const TRAY_LIGHT: TrayInk = {
  paper: '#fffaf3',
  paperEdge: '#a4708a',
  paperShade: '#f3dfd8',
  drop: 'rgba(122,79,98,0.28)',
  icing: '#ff9dbd',
  icingEdge: '#c74a7e',
  icingShine: '#ffe3ec',
  floor: '#fff3e4',
  floorEdge: '#dcb7a8',
  well: '#f8e4d2',
  wellAlt: '#f5dcc8',
  wellDip: '#e6c4ae',
  wellLip: '#fffaf2',
};

export const TRAY_DARK: TrayInk = {
  paper: '#6b4659',
  paperEdge: '#a67c92',
  paperShade: '#553646',
  drop: 'rgba(12,5,10,0.5)',
  icing: '#e58bab',
  icingEdge: '#8d3560',
  icingShine: '#ffd3e0',
  floor: '#38222f',
  floorEdge: '#1f1019',
  well: '#2c1a25',
  wellAlt: '#311d29',
  wellDip: '#1c0f17',
  wellLip: '#4c3140',
};

const grow = (r: Rect, by: number): Rect => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 });

const f = (v: number) => Math.round(v * 100) / 100;

/** Paper edge of half circles that always closes on a whole number of scallops. */
export function scallopRect(r: Rect, bump: number): string {
  const across = Math.max(3, Math.round(r.w / bump));
  const down = Math.max(3, Math.round(r.h / bump));
  const dx = r.w / across;
  const dy = r.h / down;
  const arc = (x: number, y: number, chord: number) => `a${f(chord * 0.54)} ${f(chord * 0.54)} 0 0 1 ${f(x)} ${f(y)}`;
  return (
    `M${f(r.x)} ${f(r.y)}` +
    arc(dx, 0, dx).repeat(across) +
    arc(0, dy, dy).repeat(down) +
    arc(-dx, 0, dx).repeat(across) +
    arc(0, -dy, dy).repeat(down) +
    'Z'
  );
}

function scallopCircle(cx: number, cy: number, radius: number, bumps: number): string {
  const chord = 2 * radius * Math.sin(Math.PI / bumps);
  let d = `M${f(cx)} ${f(cy - radius)}`;
  for (let i = 1; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    d += `A${f(chord * 0.54)} ${f(chord * 0.54)} 0 0 1 ${f(cx + Math.sin(a) * radius)} ${f(cy - Math.cos(a) * radius)}`;
  }
  return `${d}Z`;
}

/** One squeezed shell of cream, tip to the right, in a box of 20 x 16. Relative, so a bead is a start point and a copy. */
const SHELL = {
  body: 'm-10 0c0 -6.4 4.6 -8 9 -8c6 0 11 4.6 12 8c-1 3.4 -6 8 -12 8c-4.4 0 -9 -1.6 -9 -8Z',
  folds: 'm-6.6 -2.8c5 -2.2 10.2 -.6 14.2 2.2m-14.2 3.4c5 2.2 10.2 .6 14.2 -2.2',
  shine: 'm-6.4 -5c2.6 -1.4 5.8 -1.4 8.4 -.4',
};

/** Sizes a path of x y pairs, then rotates it by quarter turns. */
function fitted(d: string, kx: number, ky: number, turns: number): string {
  const c = [1, 0, -1, 0][turns];
  const s = [0, 1, 0, -1][turns];
  return d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, a: string, b: string) => {
    const x = Number(a) * kx;
    const y = Number(b) * ky;
    return `${f(x * c - y * s)} ${f(x * s + y * c)}`;
  });
}

function pipedBorder(r: Rect, thick: number, ink: TrayInk): Shape[] {
  const k = thick / 16;
  const parts = { body: '', folds: '', shine: '' };
  const runs = [
    { x: r.x, y: r.y, dx: 1, dy: 0, len: r.w, turn: 0 },
    { x: r.x + r.w, y: r.y, dx: 0, dy: 1, len: r.h, turn: 1 },
    { x: r.x + r.w, y: r.y + r.h, dx: -1, dy: 0, len: r.w, turn: 2 },
    { x: r.x, y: r.y + r.h, dx: 0, dy: -1, len: r.h, turn: 3 },
  ];
  const corner = thick * 0.78;
  for (const run of runs) {
    const room = run.len - corner * 2;
    const count = Math.max(1, Math.round(room / (thick * 1.5)));
    const step = room / count;
    const kx = step / 20.4;
    for (const key of ['body', 'folds', 'shine'] as const) {
      const bead = fitted(SHELL[key], kx, k, run.turn);
      for (let i = 0; i < count; i++) {
        const at = corner + step * (i + 0.5);
        parts[key] += `M${f(run.x + run.dx * at)} ${f(run.y + run.dy * at)}${bead}`;
      }
    }
  }
  const line = Math.max(1.4, thick * 0.12);
  const shapes: Shape[] = [
    { d: parts.body, fill: ink.icing, stroke: ink.icingEdge, width: line },
    { d: parts.folds, stroke: ink.icingEdge, width: line * 0.72, alpha: 0.6 },
    { d: parts.shine, stroke: ink.icingShine, width: line * 1.2 },
  ];
  for (const [x, y] of [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]) {
    shapes.push(
      { d: scallopCircle(x, y, corner * 0.98, 7), fill: ink.icing, stroke: ink.icingEdge, width: line },
      { d: circle(x, y, corner * 0.46), stroke: ink.icingEdge, width: line * 0.72, alpha: 0.6 },
      { d: circle(x, y, corner * 0.24), fill: '#e2385f', stroke: ink.icingEdge, width: line * 0.72 }
    );
  }
  return shapes;
}

/**
 * Cake tray around a board of wells. `rim` is the free space on every side; the wells sit on the
 * engine's own grid.
 */
export function trayShapes(board: Rect, rows: number, cols: number, rim: number, ink: TrayInk): Shape[] {
  const cell = board.w / cols;
  const paper = grow(board, rim * 0.74);
  const bump = rim * 0.94;
  const shapes: Shape[] = [
    { d: scallopRect({ ...paper, y: paper.y + rim * 0.24 }, bump), fill: ink.drop },
    { d: scallopRect(paper, bump), fill: ink.paper, stroke: ink.paperEdge, width: 2 },
    { d: roundRect(paper.x + 1, paper.y + 1, paper.w - 2, paper.h - 2, rim * 0.5), stroke: ink.paperShade, width: Math.max(1.6, rim * 0.1), dash: [0.1, rim * 0.34] },
  ];
  const floor = grow(board, Math.max(2, rim * 0.12));
  shapes.push(
    { d: roundRect(floor.x, floor.y, floor.w, floor.h, cell * 0.3), fill: ink.floor, stroke: ink.floorEdge, width: 2 }
  );
  const wells = { lip: '', dip: '', even: '', odd: '' };
  const pad = cell * 0.055;
  const side = cell - pad * 2;
  const dip = cell * 0.055;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = board.x + c * cell + pad;
      const y = board.y + r * cell + pad;
      wells.lip += roundRect(x, y + dip * 0.8, side, side, cell * 0.27);
      wells.dip += roundRect(x, y, side, side, cell * 0.27);
      const top = roundRect(x + 0.6, y + dip, side - 1.2, side - dip, cell * 0.25);
      if (c % 2) wells.odd += top;
      else wells.even += top;
    }
  }
  shapes.push(
    { d: wells.lip, fill: ink.wellLip },
    { d: wells.dip, fill: ink.wellDip },
    { d: wells.even, fill: ink.well },
    { d: wells.odd, fill: ink.wellAlt },
    ...pipedBorder(grow(board, rim * 0.44), rim * 0.56, ink)
  );
  return shapes;
}

/** Paper case that holds one piece in the placement game. */
export function caseShapes(r: Rect, ink: TrayInk): Shape[] {
  const bump = Math.min(18, r.w / 7);
  const paper = grow(r, -bump * 0.5);
  const well = grow(r, -bump * 0.78);
  const radius = Math.min(20, r.w * 0.16);
  return [
    { d: scallopRect({ ...paper, y: paper.y + 4 }, bump), fill: ink.drop },
    { d: scallopRect(paper, bump), fill: ink.paper, stroke: ink.paperEdge, width: 2 },
    { d: roundRect(well.x, well.y, well.w, well.h, radius), fill: ink.wellDip },
    { d: roundRect(well.x, well.y + 3, well.w, well.h - 3, radius), fill: ink.well },
  ];
}

/** Round doily plate for the next piece, with cream dots leading to the tray. */
export function plateShapes(r: Rect, trayEdge: number, ink: TrayInk): Shape[] {
  const radius = Math.min(r.w, r.h) / 2 - 5;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const dots: Shape[] = [];
  const gap = r.x - trayEdge;
  for (let i = 0; i < 2; i++) {
    dots.push({ d: circle(r.x - gap * (0.24 + i * 0.44), cy - radius * 0.1 * i, 3.6 - i * 0.7), fill: ink.icing, stroke: ink.icingEdge, width: 1.6 });
  }
  return [
    { d: scallopCircle(cx, cy + 5, radius, 18), fill: ink.drop },
    { d: scallopCircle(cx, cy, radius, 18), fill: ink.paper, stroke: ink.paperEdge, width: 2 },
    { d: circle(cx, cy, radius * 0.9), fill: ink.icing, stroke: ink.icingEdge, width: 1.6 },
    { d: circle(cx, cy, radius * 0.79), fill: ink.wellDip },
    { d: circle(cx, cy + 1.6, radius * 0.77), fill: ink.well },
    ...dots,
  ];
}
