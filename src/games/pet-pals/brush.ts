import { matrix, paintShapes, pathOf, seeded, times, type Matrix, type Shape } from './shapes';

export type Box = readonly [x: number, y: number, w: number, h: number];

export interface PieceLook {
  /** Fibres over the paint, for things that are cut from felt. */
  felt?: boolean;
  /** Sticker edge, for props that have no `edge` call of their own: in the dark theme, or always. */
  rim?: 'dark' | 'always';
}

/** Where a drawing goes. The same drawing code fills the playfield and the DOM pictures. */
export interface Brush {
  readonly dark: boolean;
  push(x: number, y: number, turn?: number, kx?: number, ky?: number): void;
  pop(): void;
  /** Multiplies the opacity until the matching pop. */
  fade(alpha: number): void;
  /** Outline drawn under the pieces, so that overlapping pieces share one silhouette. */
  edge(d: string, color: string, width: number): void;
  piece(key: string, box: Box, shapes: () => readonly Shape[], look?: PieceLook): void;
}

export const RIM = 'rgba(255, 233, 205, 0.62)';
const RIM_WIDTH = 2.2;
const FELT = 160;

/** Fibres run past the tile edge and come back in on the other side, so the seam never shows. */
function feltTile(density: number): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = tile.height = Math.round(FELT * density);
  const ctx = tile.getContext('2d');
  if (!ctx) return tile;
  const k = tile.width / FELT;
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  const rand = seeded(11);
  for (const [color, width, count] of [
    ['rgba(255, 255, 255, 0.15)', 1.1, 260],
    ['rgba(74, 40, 30, 0.05)', 1.1, 260],
    ['rgba(255, 255, 255, 0.13)', 0.7, 260],
    ['rgba(74, 40, 30, 0.06)', 0.6, 220],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const x = rand() * FELT;
      const y = rand() * FELT;
      const a = rand() * Math.PI * 2;
      const len = 3 + rand() * 6;
      const bend = (rand() - 0.5) * 5;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;
      for (const ox of x < 12 ? [0, FELT] : x > FELT - 12 ? [0, -FELT] : [0]) {
        for (const oy of y < 12 ? [0, FELT] : y > FELT - 12 ? [0, -FELT] : [0]) {
          ctx.moveTo(x + ox, y + oy);
          ctx.quadraticCurveTo(x + ox + ex / 2 - ey * 0.1 * bend, y + oy + ey / 2 + ex * 0.1 * bend, x + ox + ex, y + oy + ey);
        }
      }
    }
    ctx.stroke();
  }
  return tile;
}

/**
 * Paints on the playfield. Every piece is painted once at `density` pixels per stage unit and
 * reused; the frame loop only strokes outlines and copies bitmaps.
 */
export class StageBrush implements Brush {
  ctx!: CanvasRenderingContext2D;
  private readonly bitmaps = new Map<string, HTMLCanvasElement>();
  private readonly groups = new Map<string, { canvas: HTMLCanvasElement; state: readonly unknown[] }>();
  private tile: HTMLCanvasElement | null = null;

  constructor(
    readonly dark: boolean,
    readonly density: number
  ) {}

  /** The fibre pattern for a context that already works in stage units. */
  felt(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    this.tile ??= feltTile(this.density);
    const pattern = ctx.createPattern(this.tile, 'repeat');
    const k = FELT / this.tile.width;
    pattern?.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
    return pattern;
  }

  push(x: number, y: number, turn = 0, kx = 1, ky = kx): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (kx !== 1 || ky !== 1) ctx.scale(kx, ky);
  }

  pop(): void {
    this.ctx.restore();
  }

  fade(alpha: number): void {
    this.ctx.globalAlpha *= alpha;
  }

  edge(d: string, color: string, width: number): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(pathOf(d));
  }

  piece(key: string, box: Box, shapes: () => readonly Shape[], look: PieceLook = {}): void {
    const image = this.bitmaps.get(key) ?? this.paint(key, box, shapes(), look);
    this.ctx.drawImage(image, box[0], box[1], box[2], box[3]);
  }

  /** Several drawings kept as one bitmap per name. `paint` runs again only when something in `state` changed. */
  group(name: string, state: readonly unknown[], [x, y, w, h]: Box, paint: () => void): void {
    let known = this.groups.get(name);
    if (!known || known.state.some((value, i) => value !== state[i])) {
      const canvas = known?.canvas ?? document.createElement('canvas');
      canvas.width = Math.ceil(w * this.density);
      canvas.height = Math.ceil(h * this.density);
      const live = this.ctx;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(canvas.width / w, canvas.height / h);
        ctx.translate(-x, -y);
        this.ctx = ctx;
        paint();
        this.ctx = live;
      }
      known = { canvas, state };
      this.groups.set(name, known);
    }
    this.ctx.drawImage(known.canvas, x, y, w, h);
  }

  private paint(key: string, [x, y, w, h]: Box, shapes: readonly Shape[], look: PieceLook): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * this.density);
    canvas.height = Math.ceil(h * this.density);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(canvas.width / w, canvas.height / h);
      ctx.translate(-x, -y);
      if (look.rim === 'always' || (look.rim && this.dark)) {
        paintShapes(
          ctx,
          shapes
            .filter((s) => s.alpha === undefined && !s.clip && !s.dash)
            .map(({ d, stroke, width, t }) => ({
              d,
              t,
              stroke: look.rim === 'always' ? '#fffaf0' : RIM,
              width: (stroke ? width ?? 2.5 : 0) + RIM_WIDTH * 2,
            }))
        );
      }
      paintShapes(ctx, shapes);
      const felt = look.felt ? this.felt(ctx) : null;
      if (felt) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = felt;
        ctx.fillRect(x, y, w, h);
      }
    }
    this.bitmaps.set(key, canvas);
    return canvas;
  }

  /** Safari keeps canvas memory until the size is zero, even after the last reference is gone. */
  dispose(): void {
    for (const canvas of this.bitmaps.values()) canvas.width = canvas.height = 0;
    this.bitmaps.clear();
    for (const { canvas } of this.groups.values()) canvas.width = canvas.height = 0;
    this.groups.clear();
    if (this.tile) this.tile.width = this.tile.height = 0;
    this.tile = null;
  }
}

/** Collects the same drawing as shapes, for SVG. */
export class ShapeBrush implements Brush {
  readonly dark = false;
  readonly shapes: Shape[] = [];
  private m: Matrix = [1, 0, 0, 1, 0, 0];
  private alpha = 1;
  private readonly stack: Array<[Matrix, number]> = [];

  push(x: number, y: number, turn = 0, kx = 1, ky = kx): void {
    this.stack.push([this.m, this.alpha]);
    this.m = times(this.m, matrix(x, y, turn, kx, ky));
  }

  pop(): void {
    const last = this.stack.pop();
    if (last) [this.m, this.alpha] = last;
  }

  fade(alpha: number): void {
    this.alpha *= alpha;
  }

  edge(d: string, stroke: string, width: number): void {
    this.add({ d, stroke, width });
  }

  piece(_key: string, _box: Box, shapes: () => readonly Shape[]): void {
    for (const shape of shapes()) this.add(shape);
  }

  private add(shape: Shape): void {
    const alpha = this.alpha < 1 ? (shape.alpha ?? 1) * this.alpha : shape.alpha;
    this.shapes.push({ ...shape, alpha, t: shape.t ? times(this.m, shape.t) : this.m });
  }
}
