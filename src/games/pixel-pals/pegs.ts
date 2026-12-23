import { luminance, toGrey } from './parser';
import { BOX, INK, circle, mix, paintShapes, roundRect, stepRect, type Shape } from './shapes';

/** Pegs, holes, the pegboard and its wooden frame: the board, every thumbnail and the hub card use these. */

export interface BoardTone {
  board: string;
  boardEdge: string;
  hole: string;
  holeRim: string;
  /** Unpainted cells are the paint colour mixed this far into `fade`. */
  fade: string;
  fadeBy: number;
  /** Paler or stronger hint for pictures without numbers. */
  sketchBy: number;
  number: string;
  plain: string;
  plainRing: string;
}

export const DAY: BoardTone = {
  board: '#faf4e8',
  boardEdge: '#e3d8c3',
  hole: '#e4d9c6',
  holeRim: '#cdbfa7',
  fade: '#ffffff',
  fadeBy: 0.7,
  sketchBy: 0.56,
  number: '#4a4350',
  plain: '#e6ddcd',
  plainRing: '#8f8577',
};

export const NIGHT: BoardTone = {
  board: '#474151',
  boardEdge: '#332e3c',
  hole: '#383240',
  holeRim: '#2b2632',
  fade: '#2b2632',
  fadeBy: 0.68,
  sketchBy: 0.4,
  number: '#f7f2ea',
  plain: '#37313f',
  plainRing: '#a79fb3',
};

export const toneFor = (dark: boolean): BoardTone => (dark ? NIGHT : DAY);

/** toGrey() returns rgb(); the drawing code mixes hex colours. */
export function greyHex(hex: string): string {
  const level = Number(/\d+/.exec(toGrey(hex))![0]);
  return `#${level.toString(16).padStart(2, '0').repeat(3)}`;
}

/** The face of a peg is the picture's own colour, untouched. */
export function pegShapes(hex: string): Shape[] {
  const dark = luminance(hex) < 0.3;
  return [
    { d: roundRect(0.6, 0.6, 46.8, 46.8, 9), fill: mix(hex, INK, 0.62) },
    { d: roundRect(1.8, 1.8, 44.4, 44.4, 8), fill: mix(hex, '#2a1c2c', 0.3) },
    { d: roundRect(1.8, 1.8, 44.4, 39.2, 8), fill: hex },
    { d: 'M9 6.4H39', stroke: '#ffffff', width: 3.2, alpha: dark ? 0.34 : 0.62 },
    { d: circle(24, 22.4, 9.6), stroke: dark ? '#ffffff' : mix(hex, '#2a1c2c', 0.42), width: 2.6, alpha: dark ? 0.2 : 0.36 },
  ];
}

/** The hole a peg came out of, or a bare cell of the board. */
export function socketShapes(tone: BoardTone, r = 5): Shape[] {
  return [
    { d: circle(24, 24, r + 1.4), fill: tone.holeRim },
    { d: circle(24, 24 + r * 0.16, r), fill: tone.hole },
  ];
}

export interface HoleLook {
  hex: string;
  tone: BoardTone;
  selected: boolean;
  /** False when a parent turned the colour hint off: numbers only. */
  tinted: boolean;
}

/** A cell that still needs paint. The number goes on top, in `holeInk`. */
export function holeShapes({ hex, tone, selected, tinted }: HoleLook): Shape[] {
  if (selected) {
    const ring = tinted ? hex : tone.plainRing;
    return [
      { d: circle(24, 24, 22.6), fill: mix(ring, INK, 0.7) },
      { d: circle(24, 24, 20.6), fill: ring },
      { d: circle(24, 24, 15.4), fill: mix(ring, INK, 0.55) },
      { d: circle(24, 24.6, 14.4), fill: '#fffdf8' },
    ];
  }
  const fill = tinted ? mix(hex, tone.fade, tone.fadeBy) : tone.plain;
  return [
    { d: circle(24, 24, 20.6), fill: mix(fill, INK, 0.34) },
    { d: circle(24, 25.2, 19.2), fill },
  ];
}

export const holeInk = (look: HoleLook): string => (look.selected ? '#231d29' : look.tone.number);

const FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';

export function paintNumber(ctx: CanvasRenderingContext2D, n: number, look: HoleLook): void {
  const size = look.selected ? (n > 9 ? 22 : 26) : n > 9 ? 26 : 30;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = holeInk(look);
  ctx.fillText(String(n), 24, 26);
}

/** `stepRect` as a canvas path. */
export function stepPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, s: number): void {
  const turns: ReadonlyArray<readonly [number, number]> = [
    [w - s * 4, 0], [0, s], [s, 0], [0, s], [s, 0],
    [0, h - s * 4], [-s, 0], [0, s], [-s, 0], [0, s],
    [s * 4 - w, 0], [0, -s], [-s, 0], [0, -s], [-s, 0],
    [0, s * 4 - h], [s, 0], [0, -s], [s, 0],
  ];
  let px = x + s * 2;
  let py = y;
  ctx.beginPath();
  ctx.moveTo(px, py);
  for (const [dx, dy] of turns) ctx.lineTo((px += dx), (py += dy));
  ctx.closePath();
}

export type FrameKind = 'wood' | 'gold' | 'plain';

interface FrameTone {
  face: string;
  light: string;
  shade: string;
  line: string;
  grain: string;
}

const FRAMES: Record<FrameKind, readonly [day: FrameTone, night: FrameTone]> = {
  wood: [
    { face: '#dba764', light: '#f0c88e', shade: '#b57c3f', line: '#6d4323', grain: '#c58d4b' },
    { face: '#8f6842', light: '#ad8458', shade: '#6a4a2c', line: '#33231a', grain: '#7c5836' },
  ],
  gold: [
    { face: '#f6c244', light: '#ffe08a', shade: '#cf8f1c', line: '#7d4a12', grain: '#e3a92c' },
    { face: '#c99630', light: '#e6bb5c', shade: '#96691a', line: '#3b2710', grain: '#b18324' },
  ],
  plain: [
    { face: '#d8d0c4', light: '#ebe5db', shade: '#b3a999', line: '#7f7568', grain: '#c8bfb1' },
    { face: '#5b5466', light: '#716a7e', shade: '#443e4e', line: '#28232f', grain: '#514a5c' },
  ],
};

/** Mitred frame around (x, y, w, h), growing outwards by `t`. */
export function paintFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  kind: FrameKind,
  dark: boolean
): void {
  const c = FRAMES[kind][dark ? 1 : 0];
  const line = Math.max(1.4, Math.min(3, t * 0.13));
  const s = Math.max(2, Math.round(t * 0.3));
  const ox = x - t;
  const oy = y - t;
  const ow = w + t * 2;
  const oh = h + t * 2;

  ctx.save();
  stepPath(ctx, ox, oy, ow, oh, s);
  ctx.fillStyle = c.line;
  ctx.fill();
  stepPath(ctx, ox + line, oy + line, ow - line * 2, oh - line * 2, s);
  ctx.fillStyle = c.face;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = c.light;
  ctx.fillRect(ox, oy, ow, line + t * 0.2);
  ctx.fillRect(ox, oy, line + t * 0.16, oh);
  ctx.fillStyle = c.shade;
  ctx.fillRect(ox, oy + oh - line - t * 0.24, ow, t);
  ctx.fillRect(ox + ow - line - t * 0.16, oy + t * 0.4, t, oh);

  if (t >= 9) {
    ctx.strokeStyle = c.grain;
    ctx.lineWidth = Math.max(1, t * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [from, to, at] of [[0.08, 0.3, 0.42], [0.38, 0.62, 0.56], [0.7, 0.93, 0.44]]) {
      ctx.moveTo(ox + ow * from, oy + t * at);
      ctx.lineTo(ox + ow * to, oy + t * at);
      ctx.moveTo(ox + ow * (1 - to), oy + oh - t * at);
      ctx.lineTo(ox + ow * (1 - from), oy + oh - t * at);
      ctx.moveTo(ox + t * at, oy + oh * from);
      ctx.lineTo(ox + t * at, oy + oh * to);
      ctx.moveTo(ox + ow - t * at, oy + oh * (1 - to));
      ctx.lineTo(ox + ow - t * at, oy + oh * (1 - from));
    }
    ctx.stroke();
  }

  ctx.strokeStyle = c.line;
  ctx.lineWidth = Math.max(1, line * 0.7);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  for (const [cx, cy, ix, iy] of [[ox, oy, x, y], [ox + ow, oy, x + w, y], [ox, oy + oh, x, y + h], [ox + ow, oy + oh, x + w, y + h]]) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(ix, iy);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = c.line;
  ctx.fillRect(x - line, y - line, w + line * 2, h + line * 2);
  ctx.restore();
}

export interface PictureLook {
  cols: number;
  rows: number;
  /** Colour index per cell, -1 for the bare board. */
  grid: Int16Array;
  colors: readonly string[];
  /** 1 where a peg is in; missing means every cell is painted. */
  painted?: Uint8Array;
}

/** Cells of one colour, split into pegs and open holes. */
function sortCells({ cols, rows, grid, painted }: PictureLook): Map<number, { pegs: number[]; holes: number[] }> {
  const byColor = new Map<number, { pegs: number[]; holes: number[] }>();
  for (let i = 0; i < cols * rows; i++) {
    const c = grid[i];
    if (c < 0) continue;
    let entry = byColor.get(c);
    if (!entry) byColor.set(c, (entry = { pegs: [], holes: [] }));
    (painted && !painted[i] ? entry.holes : entry.pegs).push(i);
  }
  return byColor;
}

/** Below this many canvas pixels per cell a peg is three flat bars; above it, the full drawing. */
const DETAIL_PX = 15;

/**
 * A whole picture made of pegs. Small ones share one path per colour, so a 20 by 24 thumbnail
 * costs about forty fills; larger ones stamp one tile per colour.
 */
export function paintPicture(
  ctx: CanvasRenderingContext2D,
  look: PictureLook,
  x: number,
  y: number,
  cell: number,
  tone: BoardTone,
  density: number
): void {
  const { cols, colors } = look;
  const px = (i: number) => x + (i % cols) * cell;
  const py = (i: number) => y + Math.floor(i / cols) * cell;
  const color = (c: number) => colors[c] ?? '#ff595e';
  const groups = sortCells(look);

  for (const [c, { holes }] of groups) {
    if (holes.length === 0) continue;
    ctx.fillStyle = mix(color(c), tone.fade, tone.sketchBy);
    ctx.beginPath();
    for (const i of holes) {
      ctx.moveTo(px(i) + cell * 0.9, py(i) + cell / 2);
      ctx.arc(px(i) + cell / 2, py(i) + cell / 2, cell * 0.4, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  if (cell * density >= DETAIL_PX) {
    const side = Math.ceil(cell * density);
    const tile = document.createElement('canvas');
    tile.width = tile.height = side;
    const t = tile.getContext('2d')!;
    for (const [c, { pegs }] of groups) {
      if (pegs.length === 0) continue;
      t.clearRect(0, 0, side, side);
      paintCell(t, pegShapes(color(c)), 0, 0, side);
      for (const i of pegs) ctx.drawImage(tile, px(i), py(i), cell, cell);
    }
    tile.width = tile.height = 0;
    return;
  }

  const bars = (cells: Iterable<number>, dx: number, dy: number, w: number, h: number) => {
    ctx.beginPath();
    for (const i of cells) ctx.rect(px(i) + dx, py(i) + dy, w, h);
    ctx.fill();
  };
  const gap = cell * 0.05;
  const all: number[] = [];
  for (const [c, { pegs }] of groups) {
    if (pegs.length === 0) continue;
    const face = color(c);
    all.push(...pegs);
    ctx.fillStyle = mix(face, '#2a1c2c', 0.34);
    bars(pegs, 0, 0, cell + 0.2, cell + 0.2);
    ctx.fillStyle = face;
    bars(pegs, gap, gap, cell - gap * 2, cell * 0.84);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  bars(all, cell * 0.14, cell * 0.1, cell * 0.72, cell * 0.12);
}

const QUESTION = ['.xxxx.', 'xx..xx', '....xx', '...xx.', '..xx..', '......', '..xx..'];

/** The covered picture: a question mark in pegs. */
export const MYSTERY: PictureLook = (() => {
  const cols = QUESTION[0].length;
  const grid = new Int16Array(cols * QUESTION.length);
  QUESTION.forEach((row, y) => [...row].forEach((ch, x) => (grid[y * cols + x] = ch === 'x' ? 0 : -1)));
  return { cols, rows: QUESTION.length, grid, colors: ['#8a6fd8'] };
})();

/** Bare pegboard with a hole every `step`, centred in the area. */
export function paintBoard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  tone: BoardTone
): void {
  ctx.fillStyle = tone.board;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = tone.hole;
  ctx.beginPath();
  const r = Math.max(0.8, step * 0.13);
  for (let py = y + ((h % step) + step) / 2; py < y + h - r; py += step) {
    for (let px = x + ((w % step) + step) / 2; px < x + w - r; px += step) {
      ctx.moveTo(px + r, py);
      ctx.arc(px, py, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

export function paintCell(ctx: CanvasRenderingContext2D, shapes: readonly Shape[], x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / BOX, size / BOX);
  paintShapes(ctx, shapes);
  ctx.restore();
}

/** Same frame for the hub card, as SVG paths. */
export function frameShapes(x: number, y: number, w: number, h: number, t: number): Shape[] {
  const c = FRAMES.wood[0];
  return [
    { d: stepRect(x - t, y - t, w + t * 2, h + t * 2, Math.round(t * 0.3)), fill: c.face, stroke: c.line, width: 3 },
    { d: `M${x - t * 0.3} ${y - t * 0.72}H${x + w * 0.4}M${x + w * 0.56} ${y - t * 0.72}H${x + w * 0.86}M${x - t * 0.68} ${y + h * 0.1}V${y + h * 0.7}`, stroke: c.light, width: 3 },
    { d: `M${x} ${y + h + t * 0.62}H${x + w * 0.5}M${x + w * 0.62} ${y + h + t * 0.62}H${x + w}`, stroke: c.shade, width: 3 },
    { d: roundRect(x - 1, y - 1, w + 2, h + 2, 3), fill: DAY.board, stroke: c.line, width: 3 },
  ];
}
