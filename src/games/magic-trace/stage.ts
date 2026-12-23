import { pictureOf, shapesOf, type Motion, type Part } from './artwork';
import { canvasOf, paintCut, paintPencil, paintShapes, type Shape } from './shapes';

type Ctx = CanvasRenderingContext2D;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Piece extends Box {
  image: HTMLCanvasElement;
  shut?: HTMLCanvasElement;
  /** White paper under a sticker or a guide, kept apart so that it never covers another piece. */
  cut?: HTMLCanvasElement;
  move?: Motion;
}

/** Measured at half size: a quarter of the pixels to read back. */
const PROBE = 72;
const MARGIN = 22;
let probe: CanvasRenderingContext2D | null = null;

/** Smallest box, in picture units, that holds the shapes with their outlines. */
function boundsOf(shapes: readonly Shape[], grow: number): Box {
  if (!probe) {
    const canvas = document.createElement('canvas');
    canvas.width = PROBE;
    canvas.height = PROBE;
    probe = canvas.getContext('2d', { willReadFrequently: true })!;
  }
  probe.setTransform(1, 0, 0, 1, 0, 0);
  probe.clearRect(0, 0, PROBE, PROBE);
  probe.scale(0.5, 0.5);
  probe.translate(MARGIN, MARGIN);
  // Blush and shine are see-through and paintCut leaves them out, but they need their room too.
  paintCut(probe, shapes.map((s) => ({ ...s, alpha: undefined })), '#000000', 0.6 + grow);
  const px = probe.getImageData(0, 0, PROBE, PROBE).data;
  let x0 = PROBE;
  let y0 = PROBE;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < PROBE; y++) {
    for (let x = 0; x < PROBE; x++) {
      if (!px[(y * PROBE + x) * 4 + 3]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < x0) return { x: 0, y: 0, w: 1, h: 1 };
  return { x: x0 * 2 - MARGIN - 1, y: y0 * 2 - MARGIN - 1, w: (x1 - x0) * 2 + 4, h: (y1 - y0) * 2 + 4 };
}

/** A picture cut into its moving pieces. Painted once; a frame only moves the bitmaps. */
export class LivePicture {
  private readonly pieces: Piece[];

  /** `scale` is device pixels per picture unit. `cut` adds the white die-cut edge, in units. */
  constructor(parts: readonly Part[], scale: number, cut = 0) {
    this.pieces = parts.map((part) => {
      const box = boundsOf(part.shapes, cut);
      const bake = (paint: (ctx: Ctx) => void) =>
        canvasOf(box.w * scale, box.h * scale, (ctx) => {
          ctx.scale(scale, scale);
          ctx.translate(-box.x, -box.y);
          paint(ctx);
        });
      return {
        ...box,
        image: bake((ctx) => paintShapes(ctx, part.shapes)),
        shut: part.shut && bake((ctx) => paintShapes(ctx, part.shut!)),
        cut: cut ? bake((ctx) => paintCut(ctx, part.shapes, '#ffffff', cut)) : undefined,
        move: part.move,
      };
    });
  }

  /** Expects a context in picture units. `t` stands still when motion is reduced. */
  draw(ctx: Ctx, t: number, still: boolean): void {
    const blink = !still && t % 3.7 > 3.55;
    for (const p of this.pieces) if (p.cut) this.put(ctx, p, p.cut, t, still);
    for (const p of this.pieces) this.put(ctx, p, blink && p.shut ? p.shut : p.image, t, still);
  }

  private put(ctx: Ctx, p: Piece, image: HTMLCanvasElement, t: number, still: boolean): void {
    const m = p.move;
    if (!m || still) {
      ctx.drawImage(image, p.x, p.y, p.w, p.h);
      return;
    }
    ctx.save();
    switch (m.kind) {
      case 'sway':
        ctx.translate(m.x, m.y);
        ctx.rotate(Math.sin(t * m.speed + (m.phase ?? 0)) * m.amp);
        ctx.translate(-m.x, -m.y);
        break;
      case 'spin':
        ctx.translate(m.x, m.y);
        ctx.rotate(t * m.speed);
        ctx.translate(-m.x, -m.y);
        break;
      case 'flap':
      case 'beat': {
        const k = 1 + Math.sin(t * m.speed) * m.amp - (m.kind === 'flap' ? m.amp : 0);
        const axis = m.kind === 'flap' ? (m.axis ?? 'x') : 'both';
        ctx.translate(m.x, m.y);
        ctx.scale(axis === 'y' ? 1 : k, axis === 'x' ? 1 : k);
        ctx.translate(-m.x, -m.y);
        break;
      }
      case 'float': {
        const s = Math.sin(t * m.speed + (m.phase ?? 0));
        ctx.translate(m.dx * s, m.dy * s);
        break;
      }
      case 'rise': {
        const k = (t * m.speed + (m.phase ?? 0)) % 1;
        ctx.globalAlpha *= k < 0.2 ? k / 0.2 : (1 - k) / 0.8;
        ctx.translate(0, m.dy * (k - 0.3));
        break;
      }
    }
    ctx.drawImage(image, p.x, p.y, p.w, p.h);
    ctx.restore();
  }
}

export const livePicture = (artworkId: string, scale: number): LivePicture =>
  new LivePicture(pictureOf(artworkId).parts, scale);

/** A sticker: the picture at rest on white paper, cut out along its edge. */
export function stickerImage(artworkId: string, px: number): HTMLCanvasElement {
  const shapes = shapesOf(artworkId);
  return canvasOf(px, px, (ctx) => {
    ctx.scale(px / 118, px / 118);
    ctx.translate(9, 9);
    ctx.save();
    ctx.translate(0, 1.4);
    paintCut(ctx, shapes, 'rgba(70, 50, 60, 0.34)', 4.4);
    ctx.restore();
    paintCut(ctx, shapes, '#ffffff', 4);
    paintShapes(ctx, shapes);
  });
}

/** The same picture waiting for its colours. */
export function pencilImage(artworkId: string, px: number, pencil: string, paper: string): HTMLCanvasElement {
  return canvasOf(px, px, (ctx) => {
    ctx.scale(px / 118, px / 118);
    ctx.translate(9, 9);
    paintPencil(ctx, shapesOf(artworkId), pencil, paper);
  });
}
