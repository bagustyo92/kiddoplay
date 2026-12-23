import { DOLLOP_D, faceShapes, JELLY_INK, moveShapes, type FaceMood } from './jellyArt';
import { JELLY_PALETTES } from './pieces';
import { EMBLEMS, HAND, LAYER_CAKE, POPPER, RAINBOW, SPEED_ANIMALS } from './props';
import { BOX, circle, paintShapes, roundRect, type Shape } from './shapes';
import type { SpecialBlockKind, SpeedPreset } from './types';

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
 * One canvas, allocated when a level opens, that holds many drawings. Painting a new drawing
 * into it never allocates another canvas, so the frame loop stays free of that cost.
 */
export class SpriteSheet {
  readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sprites = new Map<string, Sprite>();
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

  get(key: string): Sprite | undefined {
    return this.sprites.get(key);
  }

  /** Null when the drawing cannot fit even into an empty sheet. */
  add(
    key: string,
    w: number,
    h: number,
    ax: number,
    ay: number,
    paint: (ctx: CanvasRenderingContext2D) => void
  ): Sprite | null {
    const sw = Math.ceil(w * this.density);
    const sh = Math.ceil(h * this.density);
    if (!this.place(sw, sh)) {
      this.clear();
      if (!this.place(sw, sh)) return null;
    }
    const sprite: Sprite = { sx: this.x, sy: this.y, sw, sh, w: sw / this.density, h: sh / this.density, ax, ay };
    this.x += sw + GUTTER;
    this.shelf = Math.max(this.shelf, sh);
    this.sprites.set(key, sprite);
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(this.density, 0, 0, this.density, sprite.sx + ax * this.density, sprite.sy + ay * this.density);
    paint(ctx);
    ctx.restore();
    return sprite;
  }

  private place(sw: number, sh: number): boolean {
    if (this.x + sw > this.canvas.width) {
      this.x = 0;
      this.y += this.shelf + GUTTER;
      this.shelf = 0;
    }
    return sw <= this.canvas.width && this.y + sh <= this.canvas.height;
  }

  private clear(): void {
    this.sprites.clear();
    this.x = this.y = this.shelf = 0;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Safari keeps canvas memory until the size is zero. */
  release(): void {
    this.sprites.clear();
    this.canvas.width = this.canvas.height = 0;
  }
}

export function drawSprite(ctx: CanvasRenderingContext2D, sheet: SpriteSheet, s: Sprite, x: number, y: number, k = 1): void {
  ctx.drawImage(sheet.canvas, s.sx, s.sy, s.sw, s.sh, x - s.ax * k, y - s.ay * k, s.w * k, s.h * k);
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!+x';
const LETTER_PX = 30;
const LETTER_PAD = 5;
const TEXT_FONT = `700 ${LETTER_PX}px Fredoka, ui-rounded, system-ui, sans-serif`;
const TEXT_INK = '#4a1f33';

export type BannerIcon = 'star' | 'bomb' | 'snow' | 'lolly' | 'rainbow' | 'cake' | 'popper' | 'speed';

const MOODS: readonly FaceMood[] = ['idle', 'blink', 'excited', 'cheer'];
const POWERS: ReadonlyArray<Exclude<SpecialBlockKind, 'none'>> = ['star', 'bomb', 'snow', 'wildcard'];

/** Every colour engine.ts gives a crumb of confetti. */
const CRUMB_COLORS = [
  ...new Set([...Object.values(JELLY_PALETTES).flatMap((p) => [p.fill, p.light]), '#FFD93D', '#FFFFFF', '#B0E7FF']),
];

const CRUMB = 12;
const SUGAR_STAR = 'M0 -11C1 -11 1.6 -10.4 2 -9.6L4 -4.4L9.6 -4C11.4 -3.8 12 -1.8 10.8 -.6L6.6 3L7.8 8.6C8.2 10.4 6.4 11.4 5 10.6L0 7.6L-5 10.6C-6.4 11.4 -8.2 10.4 -7.8 8.6L-6.6 3L-10.8 -.6C-12 -1.8 -11.4 -3.8 -9.6 -4L-4 -4.4L-2 -9.6C-1.6 -10.4 -1 -11 0 -11Z';
const SPRINKLE = roundRect(-10, -4.4, 20, 8.8, 4.4);

const cream: Shape[] = [
  { d: DOLLOP_D, fill: '#fffaf0', stroke: '#5a2338', width: 2.2 },
  { d: 'M-10.4 11.6A15.6 15.6 0 0 0 10.4 11.6', stroke: '#efd9c4', width: 3 },
];

/** Splash of a popped bomb: three rings of icing drops, about 200 units wide. */
function burstShapes(): Shape[] {
  const ring = (points: number, far: number, near: number, turn: number): string => {
    let d = '';
    for (let i = 0; i < points; i++) {
      const at = (step: number, r: number) => {
        const a = ((i + step) / points) * Math.PI * 2 + turn;
        return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
      };
      d += `${i ? '' : `M${at(-0.5, near)}`}Q${at(-0.24, near * 1.02)} ${at(-0.13, far * 0.9)}Q${at(0, far * 1.08)} ${at(0.13, far * 0.9)}Q${at(0.24, near * 1.02)} ${at(0.5, near)}`;
    }
    return `${d}Z`;
  };
  return [
    { d: ring(11, 94, 60, 0.1), fill: '#e2467c', stroke: '#5a2338', width: 4 },
    { d: ring(9, 70, 44, 0.4), fill: '#ffc93c' },
    { d: ring(8, 46, 28, 0.2), fill: '#fffaf0' },
  ];
}

/** Everything that never changes during a level, painted once. */
export class BitSheet {
  readonly sheet: SpriteSheet;
  readonly faces = new Map<FaceMood, Sprite>();
  readonly emblems = new Map<SpecialBlockKind, Sprite>();
  readonly icons = new Map<BannerIcon, Sprite>();
  readonly sprinkles = new Map<string, Sprite>();
  readonly stars = new Map<string, Sprite>();
  readonly letters = new Map<string, { sprite: Sprite; advance: number }>();
  readonly flake: Sprite;
  readonly hand: Sprite;
  readonly dot: Sprite;
  readonly burst: Sprite;
  readonly ribbon: Sprite;
  readonly rescue: Sprite;

  constructor(
    readonly cell: number,
    readonly length: number,
    density: number,
    speed: SpeedPreset
  ) {
    const k = cell / BOX;
    const width = Math.max(length + 8, 420);
    this.sheet = new SpriteSheet(width, 250 + cell * 9, density);
    const add = (key: string, w: number, h: number, ax: number, ay: number, scale: number, shapes: readonly Shape[], rim = 0) =>
      this.sheet.add(key, w, h, ax, ay, (c) => {
        c.scale(scale, scale);
        paintShapes(c, shapes, rim ? { color: '#fffaf0', width: rim } : undefined);
      })!;

    for (const mood of MOODS) {
      this.faces.set(mood, add(`face ${mood}`, cell * 1.3, cell * 0.8, cell * 0.65, cell * 0.36, k * 1.42, faceShapes(mood)));
    }
    for (const kind of POWERS) {
      const art = moveShapes(EMBLEMS[kind], -13.4, kind === 'star' ? -13.6 : -13.4, 0.56);
      this.emblems.set(kind, add(`power ${kind}`, cell, cell, cell / 2, cell / 2, k, [...cream, ...art]));
    }
    const icon = (name: BannerIcon, shapes: readonly Shape[], box = BOX) =>
      this.icons.set(name, add(`icon ${name}`, 44, 44, 22, 22, 1, moveShapes(shapes, (-box / 2) * (38 / box), -19, 38 / box), 2.4));
    icon('star', EMBLEMS.star);
    icon('bomb', EMBLEMS.bomb);
    icon('snow', EMBLEMS.snow);
    icon('lolly', EMBLEMS.wildcard);
    icon('rainbow', RAINBOW);
    icon('cake', LAYER_CAKE);
    icon('popper', POPPER);
    icon('speed', SPEED_ANIMALS[speed], 64);

    for (const color of CRUMB_COLORS) {
      const edge = color === '#FFFFFF' || color === '#B0E7FF' ? '#8fb3c9' : '#5a2338';
      this.sprinkles.set(color, add(`sprinkle ${color}`, 26, 26, 13, 13, 1, [
        { d: SPRINKLE, fill: color, stroke: edge, width: 1.4 },
        { d: 'M-6 -1.6H2', stroke: '#ffffff', width: 1.6, alpha: 0.7 },
      ]));
      this.stars.set(color, add(`crumb ${color}`, 28, 28, 14, 14, 1, [
        { d: SUGAR_STAR, fill: color, stroke: edge, width: 1.6 },
        { d: 'M-4 -2.6L-1.6 -5.6', stroke: '#ffffff', width: 1.8, alpha: 0.8 },
      ]));
    }
    this.flake = add('flake', 30, 30, 15, 15, 0.58, moveShapes(EMBLEMS.snow, -24, -24, 1));
    this.hand = add('hand', 62, 62, 25, 59, 1.22, moveShapes(HAND, -20.6, -47.4, 1));
    this.dot = add('dot', 16, 16, 8, 8, 1, [{ d: circle(0, 0, 5.6), fill: '#3fbfa8', stroke: '#0e2b26', width: 2 }]);

    this.ribbon = this.addRibbon('ribbon', false);
    this.rescue = this.addRibbon('rescue', true);
    const burst = cell * 3.4;
    this.burst = add('burst', burst, burst, burst / 2, burst / 2, burst / 212, burstShapes());

    this.sheet.add('letters', 1, 1, 0, 0, (c) => {
      c.font = TEXT_FONT;
      for (const letter of LETTERS) this.letters.set(letter, { sprite: this.flake, advance: c.measureText(letter).width });
    });
    for (const [letter, entry] of this.letters) {
      const w = entry.advance + LETTER_PAD * 2;
      entry.sprite = this.sheet.add(`letter ${letter}`, w, LETTER_PX + LETTER_PAD * 2, w / 2, LETTER_PX / 2 + LETTER_PAD, (c) => {
        c.font = TEXT_FONT;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 8;
        c.strokeStyle = TEXT_INK;
        c.strokeText(letter, 0, 1);
        c.fillStyle = '#fffaf0';
        c.fillText(letter, 0, 1);
      })!;
    }
  }

  /** A sweep of icing one row high and one board long. */
  private addRibbon(key: string, rainbow: boolean): Sprite {
    const { cell, length } = this;
    const h = cell * 0.86;
    return this.sheet.add(key, length + 4, h + 6, 2, h / 2 + 3, (c) => {
      const waves = Math.round(length / cell) * 2;
      const step = length / waves;
      const edge = (y: number, dir: number, from: number, to: number) => {
        let d = '';
        for (let i = 0; i < waves; i++) {
          const x = from + ((to - from) * (i + 0.5)) / waves;
          const end = from + ((to - from) * (i + 1)) / waves;
          d += `Q${x.toFixed(1)} ${(y + dir * step * 0.42).toFixed(1)} ${end.toFixed(1)} ${y}`;
        }
        return d;
      };
      const band = (half: number) => `M0 ${-half}${edge(-half, -1, 0, length)}L${length} ${half}${edge(half, 1, length, 0)}Z`;
      const shapes: Shape[] = rainbow
        ? [
            { d: band(h * 0.36), fill: '#ff8fa9', stroke: '#5a2338', width: 2.4 },
            { d: band(h * 0.24), fill: '#ffd84d' },
            { d: band(h * 0.12), fill: '#7fe0a3' },
            { d: band(h * 0.02), fill: '#74cdf7' },
          ]
        : [
            { d: band(h * 0.32), fill: '#fffaf0', stroke: '#5a2338', width: 2.4 },
            { d: `M${step * 0.4} ${-h * 0.2}H${length - step * 0.4}`, stroke: '#ffffff', width: h * 0.1 },
          ];
      const crumbs = [JELLY_INK.strawberry.body, JELLY_INK.lemon.body, JELLY_INK.mint.body, JELLY_INK.sky.body];
      for (let i = 0; i < waves * 2; i++) {
        const x = ((i + 0.5) / (waves * 2)) * length;
        const y = Math.sin(i * 2.4) * h * 0.2;
        const lean = Math.cos(i * 1.7) * 3;
        shapes.push({ d: `M${x - 3} ${y - lean}L${x + 3} ${y + lean}`, stroke: crumbs[i % 4], width: h * 0.1 });
      }
      paintShapes(c, shapes);
    })!;
  }

  /** Confetti is sized by the engine: this is the scale for a crumb of that radius. */
  static crumbScale(radius: number): number {
    return radius / CRUMB;
  }

  release(): void {
    this.sheet.release();
  }
}

export const BANNER_LETTER = LETTER_PX;
