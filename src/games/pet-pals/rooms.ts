import type { PetStationId } from '../../core/types';
import { INK } from './petParts';
import { box, ellipse, heart, mix, paintShapes, placed, seeded, star, type Shape } from './shapes';

/** The part of the stage that is on screen, in stage units. It reaches past 800 x 560 on most screens. */
export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export type RoomId = PetStationId | 'night';

interface Inks {
  wall: string;
  patch: string;
  patch2: string;
  trim: string;
  floor: string;
  seam: string;
  rug: string;
  rugIn: string;
}

type Tone = (color: string) => string;

interface Room {
  ctx: CanvasRenderingContext2D;
  at: Bounds;
  ink: Inks;
  tone: Tone;
  line: string;
  stitch: string;
  /** Outside it is night: the dark theme, or the lamp is off. */
  night: boolean;
}

const LIGHT: Record<RoomId, Inks> = {
  bath: { wall: '#d6eae6', patch: '#bfdedb', patch2: '#e9f3ec', trim: '#fff6e6', floor: '#f0d8bb', seam: '#dcbd97', rug: '#f2a9ab', rugIn: '#f9c9c4' },
  bento: { wall: '#fce3b8', patch: '#f8d69c', patch2: '#fdeccb', trim: '#fff6e6', floor: '#e0ab74', seam: '#c98f58', rug: '#fff3df', rugIn: '#ec9583' },
  care: { wall: '#d9e8cf', patch: '#c6dcbb', patch2: '#e8f1de', trim: '#fff6e6', floor: '#eabf93', seam: '#d09f6e', rug: '#8fc7b6', rugIn: '#b6dccf' },
  play: { wall: '#fadccf', patch: '#f5c9ba', patch2: '#fdeae0', trim: '#fff6e6', floor: '#e6bd93', seam: '#cf9f70', rug: '#7cc0ad', rugIn: '#a5d7c8' },
  night: { wall: '#4d5a8c', patch: '#43507e', patch2: '#5a689b', trim: '#8f9ac4', floor: '#57567f', seam: '#46456b', rug: '#7a76ad', rugIn: '#8f8bc0' },
};

const DARK: Record<RoomId, Inks> = {
  bath: { wall: '#48605f', patch: '#3e5454', patch2: '#526b69', trim: '#8f7a68', floor: '#66503f', seam: '#523f31', rug: '#8f4f50', rugIn: '#a46260' },
  bento: { wall: '#6a5138', patch: '#5d462f', patch2: '#765c42', trim: '#a28968', floor: '#7f5a39', seam: '#654529', rug: '#8c705a', rugIn: '#9c5647' },
  care: { wall: '#4d5f49', patch: '#42533f', patch2: '#586b53', trim: '#8f8068', floor: '#76563c', seam: '#5d422c', rug: '#477568', rugIn: '#568779' },
  play: { wall: '#6b4c49', patch: '#5d413f', patch2: '#775754', trim: '#a08672', floor: '#6f523d', seam: '#583f2d', rug: '#40705f', rugIn: '#4f8472' },
  night: { wall: '#2d3454', patch: '#272d49', patch2: '#363e61', trim: '#5c6389', floor: '#37354f', seam: '#2b2940', rug: '#4c4a70', rugIn: '#5a5881' },
};

const DUSK: Tone = (c) => mix(c, '#39426f', 0.5);
const DEEP_DUSK: Tone = (c) => mix(c, '#222842', 0.62);
const EVENING: Tone = (c) => mix(c, '#3a2823', 0.4);

export function paintRoom(
  ctx: CanvasRenderingContext2D,
  felt: CanvasPattern | null,
  id: RoomId,
  dark: boolean,
  at: Bounds
): void {
  const ink = (dark ? DARK : LIGHT)[id];
  const room: Room = {
    ctx,
    at,
    ink,
    tone: id === 'night' ? (dark ? DEEP_DUSK : DUSK) : dark ? EVENING : (c) => c,
    line: mix(ink.wall, dark ? '#1c1112' : INK, dark || id === 'night' ? 0.62 : 0.6),
    stitch: mix(ink.wall, '#ffffff', dark || id === 'night' ? 0.34 : 0.8),
    night: dark || id === 'night',
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = ink.wall;
  ctx.fillRect(at.minX, at.minY, at.maxX - at.minX, at.maxY - at.minY);
  PAINT[id === 'night' ? 'play' : id](room);
  if (felt) {
    ctx.globalAlpha = room.night ? 0.45 : 1;
    ctx.fillStyle = felt;
    ctx.fillRect(at.minX, at.minY, at.maxX - at.minX, at.maxY - at.minY);
    ctx.globalAlpha = 1;
  }
}

const LINE = 3.2;

function run(room: Room, y: number, color = room.stitch, width = 2.2): void {
  const { ctx, at } = room;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  ctx.moveTo(at.minX, y);
  ctx.lineTo(at.maxX, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function band(room: Room, y: number, h: number, fill: string): void {
  const { ctx, at, line } = room;
  ctx.fillStyle = fill;
  ctx.fillRect(at.minX, y, at.maxX - at.minX, h);
  ctx.strokeStyle = line;
  ctx.lineWidth = LINE;
  ctx.beginPath();
  ctx.moveTo(at.minX, y);
  ctx.lineTo(at.maxX, y);
  ctx.moveTo(at.minX, y + h);
  ctx.lineTo(at.maxX, y + h);
  ctx.stroke();
}

function floor(room: Room, y: number): void {
  const { ctx, at, ink, line } = room;
  ctx.fillStyle = ink.floor;
  ctx.fillRect(at.minX, y, at.maxX - at.minX, at.maxY - y);
  ctx.strokeStyle = ink.seam;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  let row = 0;
  for (let top = y; top < at.maxY; top += 46 + row * 9, row++) {
    if (row) {
      ctx.moveTo(at.minX, top);
      ctx.lineTo(at.maxX, top);
    }
    const next = top + 46 + row * 9;
    for (let x = Math.floor(at.minX / 220) * 220 + (row % 2) * 110; x < at.maxX; x += 220) {
      ctx.moveTo(x, top + 4);
      ctx.lineTo(x, next - 4);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = line;
  ctx.lineWidth = LINE + 0.6;
  ctx.beginPath();
  ctx.moveTo(at.minX, y);
  ctx.lineTo(at.maxX, y);
  ctx.stroke();
  run(room, y + 11, mix(ink.floor, '#ffffff', room.night ? 0.24 : 0.6));
}

/** Squares of felt sewn together, from y0 down to y1. */
function patchwork(room: Room, y0: number, y1: number, cell: number): void {
  const { ctx, at, ink, stitch } = room;
  const rows = Math.round((y1 - y0) / cell);
  const h = (y1 - y0) / rows;
  const first = Math.floor(at.minX / cell);
  const last = Math.ceil(at.maxX / cell);
  for (let r = 0; r < rows; r++) {
    for (let c = first; c < last; c++) {
      ctx.fillStyle = (r + c) % 2 ? ink.patch : ink.patch2;
      ctx.fillRect(c * cell, y0 + r * h, cell + 0.5, h + 0.5);
    }
  }
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  for (let r = 1; r < rows; r++) {
    ctx.moveTo(at.minX, y0 + r * h);
    ctx.lineTo(at.maxX, y0 + r * h);
  }
  for (let c = first; c <= last; c++) {
    ctx.moveTo(c * cell, y0);
    ctx.lineTo(c * cell, y1);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function rug(room: Room, cx: number, cy: number, rx: number, ry: number): void {
  const { ink, line, ctx } = room;
  paintShapes(ctx, [
    { d: ellipse(cx, cy + 5, rx + 1, ry + 1), fill: line, alpha: 0.35 },
    { d: ellipse(cx, cy, rx, ry), fill: ink.rug, stroke: line, width: LINE },
    { d: ellipse(cx, cy - 1, rx * 0.74, ry * 0.68), fill: ink.rugIn },
    { d: ellipse(cx, cy, rx - 13, ry - 9), stroke: mix(ink.rug, '#ffffff', 0.6), width: 2.4, dash: [10, 9] },
  ]);
}

type Spot = readonly [x0: number, y0: number, x1: number, y1: number];

/** Little felt cut-outs sewn on the wall, kept clear of the pet and of the things listed in `busy`. */
function cutouts(room: Room, top: number, bottom: number, busy: readonly Spot[], make: (rand: () => number) => Shape[]): void {
  const { ctx, at } = room;
  const rand = seeded(5);
  const stepX = 128;
  const stepY = 104;
  for (let y = bottom - 46, row = 0; y > top + 10; y -= stepY, row++) {
    for (let x = Math.floor(at.minX / stepX) * stepX + (row % 2) * 64; x < at.maxX; x += stepX) {
      const px = x + (rand() - 0.5) * 30;
      const py = y + (rand() - 0.5) * 26;
      const shapes = make(rand);
      if (Math.abs(px - 400) < 150 && py > 40) continue;
      if (busy.some(([x0, y0, x1, y1]) => px > x0 - 34 && px < x1 + 34 && py > y0 - 34 && py < y1 + 34)) continue;
      paintShapes(ctx, placed(shapes, px, py, (rand() - 0.5) * 0.5));
    }
  }
}

const sewnOn = (room: Room, d: string, fill: string): Shape[] => [
  { d, fill },
  { d, stroke: mix(fill, room.night ? '#ffffff' : INK, 0.28), width: 1.8, dash: [5, 4.5] },
];

function windowShapes(room: Room, w: number, h: number, round: boolean): Shape[] {
  const { tone, line, night } = room;
  const pane = round ? ellipse(0, 0, w / 2, h / 2) : box(-w / 2, -h / 2, w, h, 16);
  const cloud = (x: number, y: number, k: number): string =>
    `M${x - 24 * k} ${y + 8 * k}C${x - 34 * k} ${y - 4 * k} ${x - 20 * k} ${y - 14 * k} ${x - 12 * k} ${y - 9 * k}C${x - 6 * k} ${y - 22 * k} ${x + 12 * k} ${y - 20 * k} ${x + 14 * k} ${y - 8 * k}C${x + 28 * k} ${y - 12 * k} ${x + 34 * k} ${y + 4 * k} ${x + 24 * k} ${y + 8 * k}Z`;
  const sky: Shape[] = night
    ? [
        { d: pane, fill: '#27335a' },
        { d: `M-4 ${-h * 0.3}C${-w * 0.3} ${-h * 0.3} ${-w * 0.32} ${h * 0.14} 0 ${h * 0.14}C8 ${h * 0.14} 15 ${h * 0.1} 19 ${h * 0.04}C2 ${h * 0.06} -12 ${-h * 0.14} -4 ${-h * 0.3}Z`, fill: '#ffe6a1', stroke: '#c79a45', width: 2 },
        { d: `${star(w * 0.26, -h * 0.22, 7)}${star(-w * 0.32, h * 0.2, 5)}${star(w * 0.3, h * 0.18, 5)}${star(w * 0.1, -h * 0.36, 4)}`, fill: '#ffe6a1' },
        { d: `M${-w} ${h * 0.34}Q${-w * 0.2} ${h * 0.12} ${w * 0.1} ${h * 0.36}T${w} ${h * 0.3}V${h}H${-w}Z`, fill: '#33456a', clip: pane },
      ]
    : [
        { d: pane, fill: '#a9dcec' },
        { d: ellipse(w * 0.22, -h * 0.22, 17), fill: '#ffd76a', stroke: '#e0a834', width: 2 },
        { d: cloud(-w * 0.16, -h * 0.06, 0.95), fill: '#ffffff', stroke: '#9cc9d8', width: 1.8 },
        { d: `M${-w} ${h * 0.3}Q${-w * 0.2} ${h * 0.06} ${w * 0.1} ${h * 0.3}T${w} ${h * 0.24}V${h}H${-w}Z`, fill: '#9ccf9a', clip: pane },
        { d: `M${-w} ${h * 0.42}Q0 ${h * 0.2} ${w} ${h * 0.42}V${h}H${-w}Z`, fill: '#7fbb85', clip: pane },
      ];
  const frame = tone('#fff3df');
  return [
    { d: pane, stroke: line, width: 17 },
    { d: pane, stroke: frame, width: 11 },
    ...sky,
    { d: round ? `M0 ${-h / 2}V${h / 2}M${-w / 2} 0H${w / 2}` : `M0 ${-h / 2}V${h / 2}M${-w / 2} ${-h * 0.04}H${w / 2}`, stroke: line, width: 8 },
    { d: round ? `M0 ${-h / 2}V${h / 2}M${-w / 2} 0H${w / 2}` : `M0 ${-h / 2}V${h / 2}M${-w / 2} ${-h * 0.04}H${w / 2}`, stroke: frame, width: 4.4 },
    { d: pane, stroke: line, width: 2.6 },
  ];
}

function curtains(room: Room, w: number, h: number, color: string): Shape[] {
  const { tone, line } = room;
  const fill = tone(color);
  const x = w / 2 + 26;
  const y = -h / 2 - 18;
  const drape = (s: number) =>
    `M${s * x} ${y}H${s * (x - 46)}C${s * (x - 44)} ${y + h * 0.4} ${s * (x - 22)} ${y + h * 0.56} ${s * (x - 14)} ${y + h * 0.66}C${s * (x - 20)} ${y + h * 0.86} ${s * (x - 24)} ${y + h * 0.98} ${s * (x - 26)} ${y + h + 34}H${s * (x + 6)}C${s * (x + 8)} ${y + h * 0.6} ${s * (x + 4)} ${y + h * 0.3} ${s * x} ${y}Z`;
  const both = drape(-1) + drape(1);
  return [
    { d: `M${-x - 16} ${y - 3}H${x + 16}`, stroke: line, width: 11 },
    { d: `M${-x - 16} ${y - 3}H${x + 16}`, stroke: tone('#c98a55'), width: 5 },
    { d: both, fill, stroke: line, width: LINE },
    {
      d: [-1, 1].map((s) => `M${s * (x - 12)} ${y + 6}C${s * (x - 12)} ${y + h * 0.36} ${s * (x - 6)} ${y + h * 0.5} ${s * (x - 4)} ${y + h * 0.62}M${s * (x - 6)} ${y + h * 0.76}V${y + h + 24}`).join(''),
      stroke: mix(fill, line, 0.4),
      width: 2.4,
    },
    { d: [-1, 1].map((s) => `M${s * (x - 18)} ${y + h * 0.66}Q${s * (x - 4)} ${y + h * 0.72} ${s * (x + 7)} ${y + h * 0.66}`).join(''), stroke: line, width: 9 },
    { d: [-1, 1].map((s) => `M${s * (x - 18)} ${y + h * 0.66}Q${s * (x - 4)} ${y + h * 0.72} ${s * (x + 7)} ${y + h * 0.66}`).join(''), stroke: tone('#ffd166'), width: 4.4 },
  ];
}

function shelf(room: Room, w: number): Shape[] {
  const { tone, line } = room;
  return [
    { d: `M${-w / 2 + 18} 14V30M${w / 2 - 18} 14V30`, stroke: line, width: 8 },
    { d: box(-w / 2, 0, w, 15, 7), fill: tone('#dca873'), stroke: line, width: LINE },
    { d: `M${-w / 2 + 10} 7.500H${w / 2 - 10}`, stroke: tone('#fff0d8'), width: 1.8, dash: [7, 6] },
  ];
}

function bottle(room: Room, x: number, w: number, h: number, color: string, mark: string): Shape[] {
  const { tone, line } = room;
  const fill = tone(color);
  return [
    { d: box(x - w * 0.2, -h - 12, w * 0.4, 14, 3), fill: tone('#fff3df'), stroke: line, width: 2.6 },
    { d: box(x - w / 2, -h, w, h, 10), fill, stroke: line, width: LINE },
    { d: box(x - w / 2 + 5, -h * 0.68, w - 10, h * 0.42, 4), fill: tone('#fff6e6') },
    { d: mark === 'heart' ? heart(x, -h * 0.47, 5) : ellipse(x, -h * 0.47, 5), fill: mix(fill, line, 0.3) },
  ];
}

function bunting(room: Room, y: number, colors: readonly string[]): void {
  const { ctx, at, tone, line } = room;
  const span = 200;
  let i = 0;
  for (let x = Math.floor(at.minX / span) * span; x < at.maxX; x += span) {
    const drop = (t: number) => y + Math.sin(t * Math.PI) * 22;
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + span / 2, y + 44, x + span, y);
    ctx.stroke();
    for (const t of [0.14, 0.38, 0.62, 0.86]) {
      const fill = tone(colors[i++ % colors.length]);
      const fx = x + span * t;
      const flag = 'M-19 -2H19L3 29Q0 33 -3 29Z';
      paintShapes(ctx, placed([
        { d: flag, fill, stroke: line, width: 2.8 },
        { d: 'M-13 2.500H13L1 25', stroke: mix(fill, '#ffffff', 0.6), width: 1.7, dash: [4.500, 4] },
      ], fx, drop(t) + 2, (0.5 - t) * -0.3));
    }
  }
}

/** Washing on a line, for the tall wall above the bath on a phone. */
function washing(room: Room, y: number): void {
  const { ctx, at, tone, line } = room;
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(at.minX, y);
  ctx.quadraticCurveTo(400, y + 46, at.maxX, y);
  ctx.stroke();
  const peg: Shape = { d: box(-4, -10, 8, 20, 3), fill: tone('#dca873'), stroke: line, width: 2.2 };
  const sock = (color: string): Shape[] => {
    const d = 'M-13 0H11V34C11 40 16 44 24 47C32 51 28 63 18 63H2C-8 63 -13 56 -13 46Z';
    return [
      { d, fill: tone(color), stroke: line, width: LINE },
      { d: 'M-13 9H11M-13 17H11', stroke: tone('#fff6e6'), width: 4.4, clip: d },
      { ...peg, t: [1, 0, 0, 1, -1, 0] },
    ];
  };
  const shirt: Shape[] = [
    { d: 'M-24 0L-46 16L-36 36L-24 29V66H24V29L36 36L46 16L24 0Q0 14 -24 0Z', fill: tone('#f6c766'), stroke: line, width: LINE },
    { d: heart(0, 38, 9), fill: tone('#e9806c') },
    { ...peg, t: [1, 0, 0, 1, -20, 2] },
    { ...peg, t: [1, 0, 0, 1, 20, 2] },
  ];
  const cloth: Shape[] = [
    { d: 'M-34 0H34V58Q17 52 0 58T-34 58Z', fill: tone('#e9a0ad'), stroke: line, width: LINE },
    { d: 'M-26 46Q-9 41 0 46T26 46', stroke: tone('#fff6e6'), width: 2.4, dash: [6, 5] },
    { ...peg, t: [1, 0, 0, 1, -28, 0] },
    { ...peg, t: [1, 0, 0, 1, 28, 0] },
  ];
  const line0 = (x: number) => {
    const t = (x - at.minX) / (at.maxX - at.minX);
    return y + 2 * t * (1 - t) * 46;
  };
  // The heart tag hangs in front of the middle.
  const things = [cloth, sock('#86bfd6'), sock('#86bfd6'), shirt, sock('#8cc49a'), sock('#8cc49a'), shirt, cloth];
  const xs = [48, 116, 170, 240, 552, 606, 684, 762];
  xs.forEach((x, i) => paintShapes(ctx, placed(things[i], x, line0(x) + 2, i % 2 ? 0.04 : -0.04)));
}

function pottedPlant(room: Room): Shape[] {
  const { tone, line } = room;
  const leaf = 'M0 -58C-6 -92 -44 -104 -58 -92C-58 -66 -30 -52 0 -58C-22 -72 -34 -80 -42 -84M2 -60C0 -104 20 -132 36 -132C48 -108 34 -74 2 -60C14 -86 24 -104 32 -116M0 -54C24 -78 56 -76 64 -62C54 -44 24 -40 0 -54C22 -58 40 -60 52 -60';
  return [
    { d: ellipse(0, 4, 44, 8), fill: line, alpha: 0.25 },
    { d: leaf, fill: tone('#7dbb8c'), stroke: line, width: LINE },
    { d: 'M-34 -50H34L26 0Q25 4 20 4H-20Q-25 4 -26 0Z', fill: tone('#e9806c'), stroke: line, width: LINE },
    { d: box(-40, -62, 80, 16, 6), fill: tone('#f4a08c'), stroke: line, width: LINE },
    { d: 'M-24 -28H24', stroke: tone('#ffe3d4'), width: 2.4, dash: [8, 7] },
  ];
}

function basket(room: Room): Shape[] {
  const { tone, line } = room;
  return [
    { d: ellipse(0, 4, 60, 9), fill: line, alpha: 0.25 },
    { d: 'M-40 -62C-44 -88 -14 -96 0 -84C14 -98 44 -86 40 -62Z', fill: tone('#fff6e6'), stroke: line, width: LINE },
    { d: 'M-6 -62C-10 -82 20 -86 26 -64Z', fill: tone('#86bfd6'), stroke: line, width: 2.8 },
    { d: 'M-54 -64H54L44 -2Q43 4 36 4H-36Q-43 4 -44 -2Z', fill: tone('#dca873'), stroke: line, width: LINE },
    { d: 'M-50 -46H50M-48 -28H48M-46 -11H46M-26 -62L-22 3M0 -62V3M26 -62L22 3', stroke: mix(tone('#dca873'), line, 0.45), width: 2.6 },
  ];
}

function toyBlocks(room: Room): Shape[] {
  const { tone, line } = room;
  const block = (x: number, y: number, color: string, mark: string, turn = 0): Shape[] =>
    placed([
      { d: box(-22, -22, 44, 44, 7), fill: tone(color), stroke: line, width: LINE },
      { d: box(-16, -16, 32, 32, 4), stroke: tone('#fff6e6'), width: 1.8, dash: [5, 4.500] },
      { d: mark, fill: tone('#fff6e6') },
    ], x, y, turn);
  return [
    ...block(-24, -20, '#e9806c', heart(0, 1, 9)),
    ...block(24, -20, '#86bfd6', star(0, 1, 11)),
    ...block(-2, -65, '#f6c766', ellipse(0, 0, 9), 0.1),
  ];
}

function teddy(room: Room): Shape[] {
  const { tone, line } = room;
  const fur = tone('#cf9a68');
  const pale = tone('#f3d3ae');
  const body = 'M-30 -52C-46 -58 -44 -80 -28 -78C-18 -92 18 -92 28 -78C44 -80 46 -58 30 -52C32 -44 26 -36 20 -33C32 -26 36 -10 32 0C28 8 -28 8 -32 0C-36 -10 -32 -26 -20 -33C-26 -36 -32 -44 -30 -52Z';
  return [
    { d: body, fill: fur, stroke: line, width: LINE },
    { d: ellipse(0, -48, 13, 9.5) + ellipse(0, -12, 17, 13), fill: pale },
    { d: 'M-3 -52H3L0 -48Z', fill: line, stroke: line, width: 2.4 },
    { d: `${ellipse(-12, -62, 2.6)}${ellipse(12, -62, 2.6)}`, fill: line },
    { d: 'M0 -48V-45M-5 -44Q0 -40 5 -44', stroke: line, width: 2.2 },
    { d: 'M-12 -33L0 -28L12 -33L12 -23L0 -28L-12 -23Z', fill: tone('#e9806c'), stroke: line, width: 2.2 },
  ];
}

const at = (room: Room, shapes: Shape[], x: number, y: number, k = 1, turn = 0) =>
  paintShapes(room.ctx, placed(shapes, x, y, turn, k));

function bathroom(room: Room): void {
  const { at: b, ink, tone, line } = room;
  cutouts(room, b.minY < -90 ? b.minY + 190 : b.minY, 210, [[56, 50, 188, 182], [610, 90, 764, 182]], (rand) => {
    const r = 7 + rand() * 11;
    return [...sewnOn(room, ellipse(0, 0, r), ink.patch2), ...sewnOn(room, ellipse(r + 11, -r - 5, r * 0.45), ink.patch)];
  });
  if (b.minY < -90) washing(room, b.minY + 84);
  patchwork(room, 222, 382, 53.4);
  band(room, 206, 17, tone('#fff6e6'));
  run(room, 214.5, mix(ink.wall, INK, 0.3), 2);
  at(room, windowShapes(room, 112, 112, true), 122, 116);
  at(room, shelf(room, 150), 687, 152);
  at(room, [
    ...bottle(room, -44, 34, 46, '#e9a0ad', 'heart'),
    ...bottle(room, -4, 30, 38, '#f6c766', 'dot'),
    { d: 'M26 0C22 -14 30 -28 42 -28C56 -28 62 -14 58 0Z', fill: tone('#fff3df'), stroke: line, width: LINE },
    { d: 'M31 -4C34 -12 34 -20 42 -26M52 -4C52 -14 50 -20 44 -26', stroke: mix(tone('#fff3df'), line, 0.4), width: 2.2 },
  ], 687, 152);
  at(room, [
    { d: 'M-52 0H52', stroke: line, width: 10 },
    { d: 'M-52 0H52', stroke: tone('#dca873'), width: 4.6 },
    { d: 'M-34 0H34V84Q17 78 0 84T-34 84Z', fill: tone('#86bfd6'), stroke: line, width: LINE },
    { d: 'M-34 58Q-17 52 0 58T34 58V68Q17 62 0 68T-34 68Z', fill: tone('#fff6e6') },
    { d: 'M-26 10V48M26 10V48', stroke: tone('#dff1f7'), width: 2, dash: [6, 5.500] },
  ], 690, 252, 0.94);
  floor(room, 382);
  rug(room, 400, 497, 252, 44);
  if (b.minX < -90) at(room, pottedPlant(room), -92, 440, 1.15);
  if (b.maxX > 890) at(room, basket(room), 900, 446, 1.1);
  if (b.maxY > 660) {
    const slipper: Shape[] = [
      { d: 'M-17 -34C-22 -54 22 -54 17 -34L15 28C14 42 -14 42 -15 28Z', fill: tone('#fff3df'), stroke: line, width: LINE },
      { d: 'M-18 -40C-20 -56 20 -56 18 -40V-8Q0 -18 -18 -8Z', fill: tone('#e9806c'), stroke: line, width: LINE },
      { d: `${ellipse(-6, -34, 2.4)}${ellipse(6, -34, 2.4)}`, fill: line },
      { d: 'M-4 -26Q0 -22 4 -26', stroke: line, width: 2.4 },
    ];
    at(room, slipper, 604, 620, 1, 0.25);
    at(room, slipper, 652, 612, 1, 0.42);
    at(room, basket(room), 150, 656, 1.15);
  }
}

function kitchen(room: Room): void {
  const { ctx, at: b, ink, tone, line, night } = room;
  cutouts(room, b.minY + 96, 250, [[20, 70, 212, 240], [620, 220, 780, 300], [510, 70, 720, 210], [820, 150, 990, 240]], (rand) =>
    rand() > 0.5
      ? sewnOn(room, 'M0 14C-10 12 -15 2 -12 -5C-8 -11 -3 -9 0 -6C3 -9 8 -11 12 -5C15 2 10 12 0 14Z', ink.patch)
      : sewnOn(room, 'M-14 0C-6 -12 8 -12 16 0C8 12 -6 12 -14 0Z', ink.patch)
  );
  const buntY = Math.max(b.minY + 14, Math.min(b.minY + 22, 18));
  bunting(room, buntY, ['#e9806c', '#f6c766', '#8cc49a', '#86bfd6', '#f4a08c']);
  patchwork(room, 262, 344, 41);
  band(room, 248, 15, tone('#fff6e6'));
  run(room, 255.5, mix(ink.wall, INK, 0.3), 2);
  at(room, [...windowShapes(room, 104, 112, false), ...curtains(room, 104, 112, '#e9806c')], 116, 150);
  at(room, [
    { d: 'M-74 0H74', stroke: line, width: 10 },
    { d: 'M-74 0H74', stroke: tone('#dca873'), width: 4.6 },
    { d: 'M-46 0V34M0 0V36M46 0V30', stroke: line, width: 7.500 },
    { d: 'M-46 0V34M0 0V36M46 0V30', stroke: tone('#c98a55'), width: 2.6 },
    { d: 'M-58 34H-34L-37 62Q-46 68 -55 62Z', fill: tone('#8cc49a'), stroke: line, width: 2.8 },
    { d: ellipse(0, 50, 13, 16), fill: tone('#dca873'), stroke: line, width: 2.8 },
    { d: 'M46 30C34 36 34 58 38 66M46 30C58 36 58 58 54 66M46 30V68', stroke: line, width: 3.4 },
  ], 700, 232, 0.86);
  if (b.minX < -90) at(room, pottedPlant(room), -86, 352, 1);
  if (b.maxX > 890) {
    at(room, shelf(room, 150), 905, 214);
    at(room, [...bottle(room, -40, 40, 50, '#f4a08c', 'heart'), ...bottle(room, 8, 34, 40, '#8cc49a', 'dot'), ...bottle(room, 48, 30, 32, '#f6c766', 'heart')], 905, 214);
  }

  const edge = 588;
  ctx.fillStyle = ink.floor;
  ctx.fillRect(b.minX, 344, b.maxX - b.minX, b.maxY - 344);
  ctx.strokeStyle = ink.seam;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (const y of [396, 452, 512]) {
    ctx.moveTo(b.minX, y);
    ctx.lineTo(b.maxX, y);
  }
  ctx.stroke();
  ctx.strokeStyle = line;
  ctx.lineWidth = LINE + 0.6;
  ctx.beginPath();
  ctx.moveTo(b.minX, 344);
  ctx.lineTo(b.maxX, 344);
  ctx.stroke();
  if (b.maxY > edge) {
    band(room, edge, 26, mix(ink.floor, '#ffffff', night ? 0.1 : 0.22));
    run(room, edge + 13, mix(ink.floor, '#ffffff', night ? 0.36 : 0.75));
    ctx.fillStyle = mix(ink.floor, line, 0.26);
    ctx.fillRect(b.minX, edge + 27, b.maxX - b.minX, b.maxY - edge);
    for (let x = Math.floor(b.minX / 200) * 200; x < b.maxX; x += 200) {
      const h = Math.max(90, b.maxY - edge - 58);
      paintShapes(ctx, [
        { d: box(x + 14, edge + 44, 172, h, 14), fill: ink.floor, stroke: line, width: LINE },
        { d: box(x + 25, edge + 55, 150, h - 22, 9), stroke: mix(ink.floor, '#ffffff', night ? 0.3 : 0.6), width: 2.2, dash: [9, 8] },
        { d: ellipse(x + 100, edge + 74, 9), fill: tone('#f6c766'), stroke: line, width: 2.8 },
      ]);
    }
  }

  const cloth = box(108, 356, 584, 190, 20);
  const checks: string[] = [];
  const across: string[] = [];
  for (let x = 108; x < 692; x += 36.5) checks.push(box(x, 356, 18.25, 190));
  for (let y = 356; y < 546; y += 38) across.push(box(108, y, 584, 19));
  paintShapes(ctx, [
    { d: box(110, 361, 584, 190, 20), fill: line, alpha: 0.35 },
    { d: cloth, fill: ink.rug },
    { d: checks.join(''), fill: ink.rugIn, alpha: 0.36, clip: cloth },
    { d: across.join(''), fill: ink.rugIn, alpha: 0.36, clip: cloth },
    { d: cloth, stroke: line, width: LINE },
    { d: box(116, 364, 568, 174, 14), stroke: mix(ink.rugIn, line, 0.3), width: 2.4, dash: [9, 8] },
  ]);
}

function careCorner(room: Room): void {
  const { ctx, at: b, ink, tone, line, night } = room;
  cutouts(room, b.minY + (b.minY < -90 ? 120 : 0), 480, [[124, 58, 676, 480], [40, 390, 150, 480], [-170, 380, -20, 480], [840, 380, 960, 480]], (rand) => {
    const leaf = 'M0 18C-16 8 -14 -12 0 -20C14 -12 16 8 0 18Z';
    return rand() > 0.35 ? sewnOn(room, leaf, ink.patch) : sewnOn(room, star(0, 0, 13, 0.6), ink.patch2);
  });
  if (b.minY < -90) bunting(room, b.minY + 24, ['#8cc49a', '#fff3df', '#86bfd6', '#f6c766']);

  const glass = ellipse(400, 290, 258, 214);
  paintShapes(ctx, [
    { d: ellipse(400, 290, 276, 232), fill: line },
    { d: ellipse(400, 290, 272, 228), fill: tone('#e3a857') },
    { d: ellipse(400, 290, 266, 222), stroke: mix(tone('#e3a857'), '#ffffff', 0.62), width: 2.6, dash: [11, 9] },
    { d: glass, fill: night ? '#4c6670' : '#e2f2f4', stroke: line, width: LINE },
    { d: 'M178 60H262L150 520H60Z M292 60H318L206 520H180Z', fill: '#ffffff', alpha: night ? 0.07 : 0.5, clip: glass },
  ]);

  const top = 470;
  ctx.fillStyle = ink.floor;
  ctx.fillRect(b.minX, top, b.maxX - b.minX, b.maxY - top);
  ctx.strokeStyle = line;
  ctx.lineWidth = LINE + 0.6;
  ctx.beginPath();
  ctx.moveTo(b.minX, top);
  ctx.lineTo(b.maxX, top);
  ctx.stroke();
  run(room, top + 11, mix(ink.floor, '#ffffff', night ? 0.24 : 0.6));
  if (b.maxY > 592) {
    band(room, 574, 18, mix(ink.floor, '#ffffff', night ? 0.1 : 0.22));
    ctx.fillStyle = mix(ink.floor, line, 0.22);
    ctx.fillRect(b.minX, 593, b.maxX - b.minX, b.maxY - 592);
    for (let x = Math.floor(b.minX / 266) * 266; x < b.maxX; x += 266) {
      for (let y = 612; y < b.maxY; y += 104) {
        paintShapes(ctx, [
          { d: box(x + 14, y, 238, 86, 14), fill: ink.floor, stroke: line, width: LINE },
          { d: box(x + 24, y + 10, 218, 66, 9), stroke: mix(ink.floor, '#ffffff', night ? 0.3 : 0.6), width: 2.2, dash: [9, 8] },
          { d: heart(x + 133, y + 43, 11), fill: tone('#e9806c'), stroke: line, width: 2.8 },
        ]);
      }
    }
  }
  paintShapes(ctx, [
    { d: ellipse(400, 466, 176, 30), fill: line, alpha: 0.3 },
    { d: ellipse(400, 458, 172, 30), fill: ink.rug, stroke: line, width: LINE },
    { d: ellipse(400, 454, 150, 21), stroke: mix(ink.rug, '#ffffff', 0.6), width: 2.4, dash: [9, 8] },
  ]);
  at(room, [
    { d: 'M-14 -46L-20 -92M6 -46L14 -88', stroke: line, width: 11 },
    { d: 'M-14 -46L-20 -92', stroke: tone('#86bfd6'), width: 5 },
    { d: 'M6 -46L14 -88', stroke: tone('#f4a08c'), width: 5 },
    { d: 'M-28 -108L-13 -111L-10 -92L-25 -89ZM6 -108L21 -105L18 -86L3 -89Z', fill: tone('#ffffff'), stroke: line, width: 2.8 },
    { d: 'M-28 -52H28L23 0Q22 4 17 4H-17Q-22 4 -23 0Z', fill: tone('#f6c766'), stroke: line, width: LINE },
    { d: 'M-22 -36H22', stroke: tone('#fff6e6'), width: 2.4, dash: [7, 6] },
    { d: heart(0, -17, 8), fill: tone('#e9806c') },
  ], 92, 512, 1.05);
  at(room, [
    { d: 'M-40 -14L30 -20Q42 -10 30 0L-40 -6Z', fill: tone('#fff6e6'), stroke: line, width: LINE },
    { d: 'M-40 -16H-52V-4H-40Z', fill: tone('#e9806c'), stroke: line, width: LINE },
    { d: 'M-22 -10.500H14', stroke: tone('#8cc49a'), width: 6 },
  ], 694, 520, 1.1, -0.06);
  at(room, [
    { d: 'M-24 -40C-28 -58 -8 -62 0 -54C8 -64 28 -56 24 -40Z', fill: tone('#ffffff'), stroke: line, width: 2.8 },
    { d: box(-28, -44, 56, 48, 10), fill: tone('#86bfd6'), stroke: line, width: LINE },
    { d: 'M-18 -30V-8', stroke: tone('#e4f4fa'), width: 4.4 },
  ], 716, 490, 1);
  if (b.minX < -90) at(room, pottedPlant(room), -92, 500, 1.1);
  if (b.maxX > 890) at(room, teddy(room), 900, 502, 1.35);
}

function playroom(room: Room): void {
  const { ctx, at: b, ink, tone, line, night } = room;
  const dim = ink === LIGHT.night || ink === DARK.night;
  cutouts(room, b.minY + (b.minY < -90 ? 110 : 0), 300, [[42, 60, 252, 258], [650, 200, 730, 400]], (rand) => {
    if (dim) return [];
    return rand() > 0.5
      ? sewnOn(room, 'M-26 9C-37 -4 -22 -15 -13 -10C-6 -24 13 -22 15 -9C31 -13 37 5 26 9Z', ink.patch2)
      : sewnOn(room, star(0, 0, 13, 0.6), ink.patch);
  });
  ctx.fillStyle = ink.patch;
  for (const [span, offset, base, rise, fill] of [[380, 30, 322, 78, ink.patch2], [520, 250, 352, 74, ink.patch]] as const) {
    ctx.beginPath();
    ctx.moveTo(b.minX, 390);
    for (let x = Math.floor(b.minX / span) * span - span + offset; x < b.maxX + span; x += span) {
      ctx.lineTo(x, base + 20);
      ctx.quadraticCurveTo(x + span / 2, base - rise, x + span, base + 20);
    }
    ctx.lineTo(b.maxX, 390);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = room.stitch;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (b.minY < -90) bunting(room, b.minY + 24, ['#86bfd6', '#f6c766', '#e9806c', '#8cc49a']);
  at(room, [...windowShapes(room, 124, 128, false), ...curtains(room, 124, 128, '#7fc0ae')], 146, 146);

  floor(room, 386);
  rug(room, 400, 466, 292, 64);

  // Standing lamp: the one light in this room.
  if (!dim) {
    const glow = ctx.createRadialGradient(690, 250, 20, 690, 250, night ? 210 : 120);
    glow.addColorStop(0, night ? 'rgba(255, 214, 130, 0.5)' : 'rgba(255, 232, 150, 0.6)');
    glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(460, 20, 460, 460);
  }
  const shade = 'M-34 -28L-22 -78Q0 -84 22 -78L34 -28Q0 -14 -34 -28Z';
  at(room, [
    { d: ellipse(2, 134, 42, 10), fill: line, alpha: 0.35 },
    { d: 'M0 -30V126', stroke: line, width: 12 },
    { d: 'M0 -30V126', stroke: tone('#dca873'), width: 6 },
    { d: 'M-34 130C-34 114 34 114 34 130C34 138 -34 138 -34 130Z', fill: tone('#dca873'), stroke: line, width: LINE },
    { d: shade, fill: dim ? tone('#f6c766') : '#ffe08a', stroke: line, width: LINE },
    { d: 'M-27 -34Q0 -22 27 -34M-19 -72Q0 -77 19 -72', stroke: dim ? tone('#fff0d8') : '#c98f2c', width: 2.2, dash: [6, 5.500] },
    { d: star(0, -51, 10), fill: dim ? tone('#fff0d8') : '#fffaf0' },
    { d: 'M20 -22V4', stroke: line, width: 2.4 },
    { d: ellipse(20, 7, 4), fill: tone('#e9806c'), stroke: line, width: 2 },
  ], 690, 295);
  at(room, toyBlocks(room), 78, 440, 1);
  if (b.minX < -90) {
    at(room, teddy(room), -80, 444, 1.4);
  }
  if (b.maxX > 890) {
    at(room, [
      { d: 'M-58 -74H58V4H-58Z', fill: tone('#dca873'), stroke: line, width: LINE },
      { d: 'M-58 -36H58', stroke: line, width: 2.8 },
      { d: 'M-48 -74V-40M-36 -72V-40M-22 -74V-40M-8 -70V-40', stroke: line, width: 2.4 },
      { d: 'M-52 -68h10v28h-10ZM-24 -70h12v30h-12Z', fill: tone('#e9806c'), stroke: line, width: 2.4 },
      { d: 'M-40 -66h14v26h-14Z', fill: tone('#8cc49a'), stroke: line, width: 2.4 },
      { d: ellipse(24, -55, 15), fill: tone('#86bfd6'), stroke: line, width: 2.8 },
      { d: box(-46, -28, 92, 24, 6), stroke: tone('#fff0d8'), width: 2, dash: [7, 6] },
    ], 912, 440, 1.25);
  }
  if (b.maxY > 660) {
    at(room, toyBlocks(room), 648, 690, 1.25, 0.03);
    at(room, teddy(room), 150, 690, 1.35, -0.06);
  }
}

const PAINT: Record<PetStationId, (room: Room) => void> = {
  bath: bathroom,
  bento: kitchen,
  care: careCorner,
  play: playroom,
};
