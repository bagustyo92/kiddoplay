import { roundRectD, sourceOf } from './shapes';

type Matrix = [number, number, number, number, number, number];

interface PenState {
  m: Matrix;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
  globalAlpha: number;
  dash: number[];
}

const n = (v: number): string => String(Math.round(v * 100) / 100);

/**
 * Lightweight Canvas-to-SVG recorder so DOM ship badges, map icons, hub card art,
 * and summary portraits render with the exact same geometry as the live playfield.
 */
export class SvgPen {
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  private m: Matrix = [1, 0, 0, 1, 0, 0];
  private dash: number[] = [];
  private d = '';
  private open = false;
  private readonly stack: PenState[] = [];
  private readonly out: string[] = [];

  get markup(): string {
    return this.out.join('');
  }

  save(): void {
    const { m, fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, globalAlpha, dash } = this;
    this.stack.push({
      m,
      fillStyle,
      strokeStyle,
      lineWidth,
      lineCap,
      lineJoin,
      globalAlpha,
      dash: [...dash],
    });
  }

  restore(): void {
    const s = this.stack.pop();
    if (s) Object.assign(this, s);
  }

  private multiply(b: Matrix): void {
    const a = this.m;
    this.m = [
      a[0] * b[0] + a[2] * b[1],
      a[1] * b[0] + a[3] * b[1],
      a[0] * b[2] + a[2] * b[3],
      a[1] * b[2] + a[3] * b[3],
      a[0] * b[4] + a[2] * b[5] + a[4],
      a[1] * b[4] + a[3] * b[5] + a[5],
    ];
  }

  translate(x: number, y: number): void {
    this.multiply([1, 0, 0, 1, x, y]);
  }

  scale(x: number, y: number): void {
    this.multiply([x, 0, 0, y, 0, 0]);
  }

  rotate(a: number): void {
    const c = Math.cos(a);
    const s = Math.sin(a);
    this.multiply([c, s, -s, c, 0, 0]);
  }

  setLineDash(dash: number[]): void {
    this.dash = dash;
  }

  beginPath(): void {
    this.d = '';
    this.open = false;
  }

  moveTo(x: number, y: number): void {
    this.d += `M${n(x)} ${n(y)}`;
    this.open = true;
  }

  lineTo(x: number, y: number): void {
    this.d += `${this.open ? 'L' : 'M'}${n(x)} ${n(y)}`;
    this.open = true;
  }

  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    this.d += `Q${n(cx)} ${n(cy)} ${n(x)} ${n(y)}`;
  }

  bezierCurveTo(ax: number, ay: number, bx: number, by: number, x: number, y: number): void {
    this.d += `C${n(ax)} ${n(ay)} ${n(bx)} ${n(by)} ${n(x)} ${n(y)}`;
  }

  roundRect(x: number, y: number, w: number, h: number, r: number | number[] = 0): void {
    const rad = Array.isArray(r) ? (r[0] ?? 0) : r;
    this.d += roundRectD(x, y, w, h, rad);
    this.open = false;
  }

  closePath(): void {
    this.d += 'Z';
    this.open = false;
  }

  arc(x: number, y: number, r: number, from: number, to: number, back = false): void {
    this.ellipse(x, y, r, r, 0, from, to, back);
  }

  ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    turn: number,
    from: number,
    to: number,
    back = false
  ): void {
    const at = (a: number): string => {
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      return `${n(x + px * Math.cos(turn) - py * Math.sin(turn))} ${n(y + px * Math.sin(turn) + py * Math.cos(turn))}`;
    };
    const radii = `${n(rx)} ${n(ry)} ${n((turn * 180) / Math.PI)}`;
    const tau = Math.PI * 2;
    this.d += `${this.open ? 'L' : 'M'}${at(from)}`;

    if (!back) {
      const full = to - from >= tau - 1e-6;
      if (full) {
        this.d += `A${radii} 1 1 ${at(from + Math.PI)}A${radii} 1 1 ${at(from)}`;
      } else {
        const span = (((to - from) % tau) + tau) % tau;
        this.d += `A${radii} ${span > Math.PI ? 1 : 0} 1 ${at(to)}`;
      }
    } else {
      const span = (((from - to) % tau) + tau) % tau;
      this.d += `A${radii} ${span > Math.PI ? 1 : 0} 0 ${at(to)}`;
    }
    this.open = true;
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    const prevD = this.d;
    const prevOpen = this.open;
    this.d = `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
    this.emit(` fill="${this.fillStyle}"`);
    this.d = prevD;
    this.open = prevOpen;
  }

  private emit(paint: string, path?: Path2D): void {
    const d = path ? sourceOf(path) : this.d;
    if (!d) return;
    const [a, b, c, e, x, y] = this.m;
    const still = a === 1 && b === 0 && c === 0 && e === 1 && x === 0 && y === 0;
    const matrix = still
      ? ''
      : ` transform="matrix(${[a, b, c, e].map((v) => Math.round(v * 1e4) / 1e4).join(' ')} ${n(x)} ${n(y)})"`;
    const alpha = this.globalAlpha < 1 ? ` opacity="${n(this.globalAlpha)}"` : '';
    this.out.push(`<path d="${d}"${matrix}${paint}${alpha}/>`);
  }

  fill(pathOrRule?: Path2D | CanvasFillRule, maybeRule?: CanvasFillRule): void {
    if (typeof pathOrRule === 'object' && pathOrRule !== null) {
      const rule = maybeRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
      this.emit(` fill="${this.fillStyle}"${rule}`, pathOrRule);
    } else {
      const rule = pathOrRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
      this.emit(` fill="${this.fillStyle}"${rule}`);
    }
  }

  stroke(path?: Path2D): void {
    const dash = this.dash.length ? ` stroke-dasharray="${this.dash.map(n).join(' ')}"` : '';
    this.emit(
      ` fill="none" stroke="${this.strokeStyle}" stroke-width="${n(this.lineWidth)}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}"${dash}`,
      path
    );
  }
}
