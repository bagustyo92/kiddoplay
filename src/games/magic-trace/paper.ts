import type { SceneId } from './artwork';
import { mix, oval, pathOf, poly, seeded, starD } from './shapes';

type Ctx = CanvasRenderingContext2D;

export type SheetKind = 'ruled' | 'plain';

export interface PaperInk {
  base: string;
  /** Handwriting lines and the grain of the sheet. */
  rule: string;
  margin: string;
  /** Pencil outlines. Keeps 3:1 on the sheet. */
  pencil: string;
  /** The hollow lane a stroke runs in. */
  lane: string;
}

/** At night the sheet is the same warm paper under a lamp, so every brush keeps its colour. */
export const PAPER: Record<'light' | 'dark', PaperInk> = {
  light: { base: '#fffaeb', rule: '#a9cdea', margin: '#f4a9a4', pencil: '#7a81a6', lane: '#ffffff' },
  dark: { base: '#e9dcc0', rule: '#8fafc9', margin: '#d78f88', pencil: '#646a91', lane: '#fbf3de' },
};

let grain: HTMLCanvasElement | null = null;

/** One tile of paper tooth, shared by every sheet. */
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const size = 192;
  grain = document.createElement('canvas');
  grain.width = size;
  grain.height = size;
  const ctx = grain.getContext('2d')!;
  const data = ctx.createImageData(size, size);
  const rnd = seeded(41);
  for (let i = 0; i < size * size; i++) {
    const v = rnd();
    const dark = v < 0.5;
    data.data[i * 4] = dark ? 120 : 255;
    data.data[i * 4 + 1] = dark ? 92 : 255;
    data.data[i * 4 + 2] = dark ? 58 : 250;
    // The digits after the first few are as random as a second draw, and cost nothing.
    data.data[i * 4 + 3] = Math.floor(((v * 997) % 1) * (dark ? 17 : 60));
  }
  ctx.putImageData(data, 0, 0);
  const strand = seeded(9);
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = strand() * size;
    const y = strand() * size;
    const a = strand() * Math.PI;
    const l = 2 + strand() * 6;
    ctx.strokeStyle = `rgba(150,112,66,${0.04 + strand() * 0.05})`;
    ctx.lineWidth = 0.7 + strand() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l, x + Math.cos(a) * l * 1.8, y + Math.sin(a) * l * 1.8);
    ctx.stroke();
  }
  return grain;
}

/** `width` and `height` are the units the context already works in. */
export function paintSheet(ctx: Ctx, width: number, height: number, kind: SheetKind, ink: PaperInk): void {
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, width, height);

  if (kind === 'ruled') {
    // The three handwriting lines letters hang on, at the heights the catalog draws them.
    ctx.lineWidth = Math.max(2, height * 0.0045);
    ctx.strokeStyle = ink.rule;
    ctx.beginPath();
    for (const y of [0.16, 0.84]) {
      ctx.moveTo(0, height * y);
      ctx.lineTo(width, height * y);
    }
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([height * 0.02, height * 0.018]);
    ctx.beginPath();
    ctx.moveTo(width * 0.1, height * 0.5);
    ctx.lineTo(width, height * 0.5);
    ctx.stroke();
    ctx.restore();
  } else {
    const gap = Math.max(26, Math.min(width, height) / 13);
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ink.rule;
    ctx.beginPath();
    for (let y = gap * 1.6; y < height; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  const left = Math.min(width, height) * 0.082;
  ctx.strokeStyle = ink.margin;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(left, 0);
  ctx.lineTo(left, height);
  ctx.stroke();

  ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat')!;
  ctx.fillRect(0, 0, width, height);
}

/* ---- watercolour grounds for finished pictures ---- */

const EDGE =
  'M6 12C5 6 10 4.6 18 5.6C30 7 38 3.6 50 4.6C62 5.6 72 3.4 82 5C92 5 96 7 95 15C93.6 27 96.4 38 95 50C93.6 62 96.4 72 95 84C96 93 92 96 83 95C71 93.6 62 96.4 50 95C38 93.6 29 96.4 17 95C7 96 3.6 92 5 83C6.4 71 3.6 62 5 50C6.4 38 3.6 27 6 12Z';

const flakes = (seed: number, count: number, top: number, bottom: number): Array<[number, number, number]> => {
  const rnd = seeded(seed);
  return Array.from({ length: count }, () => [6 + rnd() * 88, top + rnd() * (bottom - top), rnd()]);
};

const cloudAt = (x: number, y: number, s: number): string =>
  oval(x - 6 * s, y, 5 * s) + oval(x, y - 3 * s, 6.4 * s) + oval(x + 6.4 * s, y, 5 * s) + oval(x, y + 2 * s, 10 * s, 3.4 * s);

const SCENES: Record<SceneId, { top: string; bottom: string; paint: (ctx: Ctx) => void }> = {
  meadow: {
    top: '#bfe8fb',
    bottom: '#f2fbe0',
    paint(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fill(pathOf(cloudAt(20, 20, 1.1) + cloudAt(82, 27, 0.8)));
      ctx.fillStyle = '#b5e29a';
      ctx.fill(pathOf('M0 70C20 56 36 60 52 68C70 58 86 58 100 66V100H0Z'));
      ctx.fillStyle = '#93d177';
      ctx.fill(pathOf('M0 82C22 72 44 76 60 82C76 76 90 76 100 80V100H0Z'));
      ctx.strokeStyle = '#6fb55a';
      ctx.lineWidth = 1;
      for (const [x, y] of flakes(4, 26, 84, 94)) ctx.stroke(pathOf(`M${x - 1.4} ${y - 2.6}L${x} ${y}L${x + 1} ${y - 3}`));
      for (const [x, y, k] of flakes(12, 12, 80, 93)) {
        ctx.fillStyle = k < 0.5 ? '#ffffff' : '#ffb3d0';
        ctx.fill(pathOf(oval(x, y, 1.5)));
        ctx.fillStyle = '#ffc933';
        ctx.fill(pathOf(oval(x, y, 0.6)));
      }
    },
  },
  sea: {
    top: '#d3f3ff',
    bottom: '#79c9ee',
    paint(ctx) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.1;
      for (const [x, y] of flakes(3, 22, 12, 78)) ctx.stroke(pathOf(`M${x - 4} ${y}q2 -2 4 0t4 0`));
      ctx.fillStyle = '#ffe3a8';
      ctx.fill(pathOf('M0 88C18 80 34 86 50 86C68 86 84 80 100 88V100H0Z'));
      ctx.strokeStyle = '#4fae7c';
      ctx.lineWidth = 2.2;
      ctx.stroke(pathOf('M10 92C6 84 14 80 10 72M16 92C14 86 20 82 17 77M90 92C94 84 86 80 90 71M84 92C86 87 80 83 83 79'));
    },
  },
  sky: {
    top: '#a9dcf8',
    bottom: '#eefaff',
    paint(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fill(pathOf(cloudAt(18, 82, 1.7) + cloudAt(52, 90, 2) + cloudAt(86, 82, 1.6) + cloudAt(80, 18, 1) + cloudAt(16, 26, 0.8)));
    },
  },
  night: {
    top: '#34377c',
    bottom: '#8a78cf',
    paint(ctx) {
      ctx.fillStyle = '#fff2bd';
      for (const [x, y, k] of flakes(7, 34, 9, 82)) ctx.fill(pathOf(k < 0.7 ? oval(x, y, 0.4 + k * 0.7) : starD(x, y, 1.9, 0.8, 4)));
      ctx.fillStyle = '#6a5cb8';
      ctx.fill(pathOf('M0 88C20 78 38 86 54 88C72 80 88 82 100 88V100H0Z'));
    },
  },
  table: {
    top: '#fff0cf',
    bottom: '#ffe3b8',
    paint(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 74, 100, 26);
      ctx.fillStyle = 'rgba(238,74,64,0.38)';
      for (let x = 0; x < 100; x += 12) ctx.fillRect(x, 74, 6, 26);
      for (let y = 74; y < 100; y += 12) ctx.fillRect(0, y, 100, 6);
      ctx.fillStyle = '#e0a45a';
      ctx.fillRect(0, 72, 100, 2.4);
    },
  },
  road: {
    top: '#bfe8fb',
    bottom: '#f6fbe2',
    paint(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fill(pathOf(cloudAt(20, 22, 1) + cloudAt(78, 17, 0.9)));
      ctx.fillStyle = '#a7dc8b';
      ctx.fill(pathOf('M0 66C22 54 40 60 56 64C74 54 88 58 100 62V100H0Z'));
      ctx.fillStyle = '#8a8fb0';
      ctx.fillRect(0, 77, 100, 14);
      ctx.fillStyle = '#ffffff';
      for (let x = 4; x < 100; x += 14) ctx.fillRect(x, 83.2, 8, 1.8);
      ctx.fillStyle = '#6f749a';
      ctx.fillRect(0, 76, 100, 1.6);
    },
  },
  snow: {
    top: '#bcd9f7',
    bottom: '#eef6ff',
    paint(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fill(pathOf('M0 76C22 64 42 72 58 78C76 68 90 70 100 76V100H0Z'));
      ctx.fillStyle = '#d5e6fa';
      ctx.fill(pathOf('M0 88C24 82 44 84 62 88C78 84 90 84 100 87V100H0Z'));
      ctx.fillStyle = '#ffffff';
      for (const [x, y, k] of flakes(5, 30, 8, 70)) ctx.fill(pathOf(oval(x, y, 0.7 + k * 1.1)));
    },
  },
  party: {
    top: '#ffe0ec',
    bottom: '#fff4d8',
    paint(ctx) {
      ctx.strokeStyle = '#c98fb0';
      ctx.lineWidth = 0.8;
      ctx.stroke(pathOf('M4 9Q28 22 50 11Q74 0 97 13'));
      const flags = ['#ee4a40', '#ffd23f', '#54c873', '#4db8f5', '#a884f5', '#ff9a3d', '#ee4a40', '#54c873'];
      flags.forEach((c, i) => {
        const t = (i + 0.5) / 8;
        const x = 4 + t * 93;
        const y = 9 + (t < 0.5 ? Math.sin(t * 2 * Math.PI) * 6.4 : -Math.sin((t - 0.5) * 2 * Math.PI) * 5) + t * 3;
        ctx.fillStyle = c;
        ctx.fill(pathOf(poly(x - 3.6, y, x + 3.6, y, x, y + 7.6)));
      });
      for (const [x, y, k] of flakes(15, 40, 20, 93)) {
        ctx.fillStyle = flags[Math.floor(k * 7.99)];
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x, y, 1.8, 1.1);
        ctx.globalAlpha = 1;
      }
    },
  },
};

/** Paints on a 100 unit square. Leaves an uneven paper edge, like a page coloured in by hand. */
export function paintScene(ctx: Ctx, id: SceneId, ink: PaperInk): void {
  const scene = SCENES[id];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.clip(pathOf(EDGE));
  const fill = ctx.createLinearGradient(0, 0, 0, 100);
  fill.addColorStop(0, mix(scene.top, ink.base, 0.12));
  fill.addColorStop(1, mix(scene.bottom, ink.base, 0.12));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 100, 100);
  scene.paint(ctx);
  ctx.restore();
}

/** Tooth over the colour, so a painted page still feels like paper. Works in device pixels. */
export function paintGrain(ctx: Ctx, width: number, height: number): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat')!;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
