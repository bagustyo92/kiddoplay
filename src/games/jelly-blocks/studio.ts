import { getTheme, subscribeTheme } from '../../ui/theme';
import { jellyFigure } from './jellyArt';
import { COOKIE, CUPCAKE, MACARON, PIPING_BAG, STRAWBERRY, WHISK } from './props';
import { BOX, mix, paintShapes, seeded, type Shape } from './shapes';

/**
 * Confectioner's counter seen from above, behind the menu and the tray. It is painted once with
 * a clear background; the counter colour and the mood live in CSS behind it.
 */

interface Item {
  shapes: readonly Shape[];
  /** Share of the width and height, then a nudge in pixels. */
  at: readonly [x: number, y: number, dx: number, dy: number];
  size: number;
  turn: number;
}

const JELLY_BITE = jellyFigure([{ r: 0, c: 0 }], 'mint', 'cheer');

const WIDE: readonly Item[] = [
  { shapes: CUPCAKE, at: [0, 0.27, 66, 0], size: 124, turn: -8 },
  { shapes: COOKIE, at: [0, 0.8, 20, 0], size: 82, turn: 14 },
  { shapes: WHISK, at: [1, 0.24, -58, 0], size: 138, turn: 24 },
  { shapes: MACARON, at: [1, 0.76, -30, 0], size: 84, turn: 12 },
  { shapes: STRAWBERRY, at: [0, 0.96, 44, 0], size: 86, turn: -16 },
  { shapes: JELLY_BITE, at: [0, 0.98, 138, 4], size: 58, turn: 10 },
  { shapes: PIPING_BAG, at: [1, 0.93, -52, 0], size: 122, turn: -38 },
];

const TALL: readonly Item[] = [
  { shapes: CUPCAKE, at: [0, 0.13, 22, 0], size: 86, turn: -10 },
  { shapes: WHISK, at: [1, 0.13, -20, 0], size: 104, turn: 28 },
  { shapes: STRAWBERRY, at: [0, 0.88, 16, 0], size: 66, turn: -18 },
  { shapes: MACARON, at: [1, 0.88, -20, 0], size: 70, turn: 14 },
];

const SPRINKLES = ['#ff8fa9', '#ffc93c', '#5fd39a', '#5fb9f0', '#bb95fb'];

function paintStudio(canvas: HTMLCanvasElement, width: number, height: number, dark: boolean): void {
  // Scenery behind the tray does not need more than about three million pixels.
  const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3.2e6 / (width * height)));
  canvas.width = Math.floor(width * density);
  canvas.height = Math.floor(height * density);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(density, density);
  const random = seeded(41);
  const wide = width > height * 1.05;
  const unit = Math.min(width, height);

  // Dusting of icing sugar on the counter
  ctx.fillStyle = dark ? 'rgba(255, 232, 240, 0.045)' : 'rgba(255, 255, 255, 0.55)';
  for (const [px, py, pr] of [[0.06, 0.3, 0.26], [0.95, 0.34, 0.25], [0.16, 0.95, 0.26], [0.88, 0.94, 0.24], [0.5, 0.04, 0.2]]) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      const r = pr * unit * (0.78 + random() * 0.44);
      return { x: px * width + Math.cos(a) * r * 1.25, y: py * height + Math.sin(a) * r };
    });
    const mid = (i: number) => {
      const p = points[i % 10];
      const q = points[(i + 1) % 10];
      return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    };
    ctx.beginPath();
    ctx.moveTo(mid(0).x, mid(0).y);
    for (let i = 1; i <= 10; i++) ctx.quadraticCurveTo(points[i % 10].x, points[i % 10].y, mid(i).x, mid(i).y);
    ctx.fill();
  }

  // Test lines of piped icing next to the bag
  const pipe = (x: number, y: number, waves: number, step: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < waves; i++) {
      ctx.bezierCurveTo(x + step * (i + 0.1), y - 20, x + step * (i + 0.9), y - 20, x + step * (i + 0.5), y + 2);
      ctx.bezierCurveTo(x + step * (i + 0.3), y + 14, x + step * (i + 0.9), y + 14, x + step * (i + 1), y);
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (wide) pipe(width - 236, height - 22, 4, 26);
  else pipe(width * 0.5 - 52, height * 0.115, 4, 26);
  ctx.strokeStyle = dark ? '#8d3560' : '#d9709a';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = dark ? '#d97fa3' : '#ffb6cd';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Spilled sprinkles, in clusters near the edges
  ctx.lineWidth = 5;
  const spills = wide
    ? [[0.02, 0.36], [0.17, 0.17], [0.98, 0.34], [0.84, 0.15], [0.13, 0.985], [0.8, 0.99]]
    : [[0.2, 0.17], [0.82, 0.19], [0.24, 0.9], [0.76, 0.86], [0.03, 0.5], [0.97, 0.55]];
  for (const [px, py] of spills) {
    for (let i = 0; i < 9; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * 54;
      const x = px * width + Math.cos(a) * r;
      const y = py * height + Math.sin(a) * r * 0.8;
      const lean = random() * Math.PI;
      const color = SPRINKLES[Math.floor(random() * SPRINKLES.length)];
      ctx.strokeStyle = dark ? mix(color, '#2a1a24', 0.35) : color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(lean) * 8, y + Math.sin(lean) * 8);
      ctx.stroke();
    }
  }

  // Each object goes through one small canvas, so its hard shadow is a single clean outline.
  const stampCanvas = document.createElement('canvas');
  const grow = wide ? Math.min(1.25, Math.max(0.8, width / 1100)) : Math.min(1.5, Math.max(0.9, width / 420));
  for (const { shapes, at, size, turn } of wide ? WIDE : TALL) {
    const side = Math.ceil(size * grow * density * 1.5);
    stampCanvas.width = stampCanvas.height = side;
    const c = stampCanvas.getContext('2d')!;
    c.translate(side / 2, side / 2);
    c.rotate((turn * Math.PI) / 180);
    const k = (size * grow * density) / BOX;
    c.scale(k, k);
    c.translate(-BOX / 2, -BOX / 2);
    paintShapes(c, shapes, dark ? { color: 'rgba(255, 239, 243, 0.4)', width: 1 } : undefined);
    const px = at[0] * width + at[2] * grow;
    const py = at[1] * height + at[3] * grow;
    ctx.shadowColor = dark ? 'rgba(12, 5, 10, 0.55)' : 'rgba(122, 79, 98, 0.24)';
    ctx.shadowOffsetY = 6 * density;
    ctx.drawImage(stampCanvas, px - side / density / 2, py - side / density / 2, side / density, side / density);
    ctx.shadowColor = 'transparent';
  }
  stampCanvas.width = stampCanvas.height = 0;
}

/** Keeps the counter painted to the size of `root` and in the current theme. Returns the cleanup. */
export function mountStudio(canvas: HTMLCanvasElement, root: HTMLElement): () => void {
  let painted = '';
  const paint = () => {
    const { clientWidth: width, clientHeight: height } = root;
    const tag = `${width} ${height} ${getTheme()}`;
    if (!width || !height || tag === painted) return;
    painted = tag;
    paintStudio(canvas, width, height, getTheme() === 'dark');
  };
  const resizeObserver = new ResizeObserver(paint);
  resizeObserver.observe(root);
  const unsubTheme = subscribeTheme(paint);
  return () => {
    resizeObserver.disconnect();
    unsubTheme();
    canvas.width = canvas.height = 0;
  };
}
