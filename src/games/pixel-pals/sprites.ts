const GUTTER = 2;

/** A cut-out of a sheet. `w` and `h` are CSS pixels, `ax` and `ay` its anchor inside the cut-out. */
export interface Sprite {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

/**
 * One canvas, allocated when a view opens, that holds many small drawings. Painting a new one
 * into it never allocates another canvas, so the frame loop stays free of that cost.
 */
export class SpriteSheet {
  readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private shelf = 0;

  constructor(
    width: number,
    height: number,
    readonly density: number
  ) {
    this.canvas.width = Math.ceil(width * density);
    this.canvas.height = Math.ceil(height * density);
    this.ctx = this.canvas.getContext('2d')!;
  }

  /** `paint` draws in CSS pixels with the anchor at (0, 0). The caller sizes the sheet to fit. */
  add(w: number, h: number, ax: number, ay: number, paint: (ctx: CanvasRenderingContext2D) => void): Sprite {
    const sw = Math.ceil(w * this.density);
    const sh = Math.ceil(h * this.density);
    if (this.x + sw > this.canvas.width) {
      this.x = 0;
      this.y += this.shelf + GUTTER;
      this.shelf = 0;
    }
    const sprite: Sprite = { sx: this.x, sy: this.y, sw, sh, w: sw / this.density, h: sh / this.density, ax, ay };
    this.x += sw + GUTTER;
    this.shelf = Math.max(this.shelf, sh);
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(sprite.sx, sprite.sy, sw, sh);
    ctx.clip();
    ctx.setTransform(this.density, 0, 0, this.density, sprite.sx + ax * this.density, sprite.sy + ay * this.density);
    paint(ctx);
    ctx.restore();
    return sprite;
  }

  draw(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, k = 1): void {
    ctx.drawImage(this.canvas, s.sx, s.sy, s.sw, s.sh, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
  }

  release(): void {
    releaseCanvas(this.canvas);
  }
}

/** Safari keeps canvas memory until the size is zero. */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = canvas.height = 0;
}

export const releaseCanvases = (root: ParentNode): void => root.querySelectorAll('canvas').forEach(releaseCanvas);
