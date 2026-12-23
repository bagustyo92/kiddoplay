import { bubbleShapes, flowerShapes, plumpStar } from './artwork';
import { canvasOf, mix, oval, paintShapes, pathOf, poly, seeded, solid, starD, type Shape } from './shapes';
import type { MagicBrushId } from './types';

type Ctx = CanvasRenderingContext2D;

/** A brush is a strip of texture laid along the path, plus things dropped on it. Unit: 1/100 of its width. */
interface BrushLook {
  /** Length after which the strip repeats. */
  period: number;
  /** How tall the strip is, for brushes whose edge leaves the plain ribbon. */
  tall: number;
  /** Colour used when the child has not picked one. */
  color: string;
  strip: (ctx: Ctx, color: string, period: number) => void;
  drops?: { every: number; behind: number; pick: (i: number, rnd: number, color: string) => Drop };
}

interface Drop {
  key: string;
  shapes: () => Shape[];
  size: number;
  side: number;
  turn: number;
  /** Turns with the path instead of standing upright. */
  along?: boolean;
}

/** Runs `paint` twice so that whatever crosses the seam of a repeating strip continues on the other side. */
function wrapped(ctx: Ctx, period: number, paint: () => void): void {
  for (const x of [-period, 0, period]) {
    ctx.save();
    ctx.translate(x, 0);
    paint();
    ctx.restore();
  }
}

function edge(ctx: Ctx, color: string, period: number, y0 = 0, y1 = 100, w = 5): void {
  ctx.fillStyle = color;
  ctx.fillRect(-10, y0, period + 60, w);
  ctx.fillRect(-10, y1 - w, period + 60, w);
}

/** Bare spots where wax or paint missed the paper: dense at the edges, rare in the middle. */
function scuffs(ctx: Ctx, period: number, count: number, seed: number): void {
  const rnd = seeded(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const spots: Array<[number, number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    const far = 1 - rnd() ** 2.4 * 0.98;
    spots.push([rnd() * period, 50 + (rnd() < 0.5 ? -1 : 1) * far * 50, 1.4 + rnd() * 6, 1 + rnd() * 2.6]);
  }
  wrapped(ctx, period, () => {
    ctx.beginPath();
    for (const [x, y, rx, ry] of spots) {
      ctx.moveTo(x + rx, y);
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  });
  ctx.restore();
}

function streaks(ctx: Ctx, period: number, count: number, seed: number, colors: readonly string[], alpha: number): void {
  const rnd = seeded(seed);
  const rows = Array.from({ length: count }, (_, i) => ({
    x: rnd() * period,
    y: 6 + rnd() * 88,
    len: 20 + rnd() * 80,
    w: 1.4 + rnd() * 4,
    c: colors[i % colors.length],
  }));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  wrapped(ctx, period, () => {
    for (const r of rows) {
      ctx.strokeStyle = r.c;
      ctx.lineWidth = r.w;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x + r.len, r.y);
      ctx.stroke();
    }
  });
  ctx.restore();
}

const BANDS = ['#ee4a40', '#ff9a3d', '#ffd23f', '#54c873', '#3f9ff0', '#8f6df0'];

/** Flames that lean back from the way the line is going. `reach` and `base` count from the middle. */
const tongues = (period: number, count: number, reach: number, base: number): string => {
  const step = period / count;
  const side = (s: 1 | -1, from: number, to: number): string => {
    let d = '';
    for (let i = from; i !== to; i -= s) {
      const long = (i + 8) % 2 ? 1 : 0.62;
      const x = i * step;
      const tip = base + (reach - base) * long;
      const near = s < 0 ? [x, x + step] : [x + step, x];
      const bend = s < 0 ? [x + step * 0.02, x + step * 0.42] : [x + step * 0.42, x + step * 0.02];
      d += `L${near[0]} ${50 + s * base}Q${bend[0]} ${50 + s * (base + (tip - base) * 0.5)} ${x - step * 0.22} ${50 + s * tip}Q${bend[1]} ${50 + s * (base + (tip - base) * 0.5)} ${near[1]} ${50 + s * base}`;
    }
    return d;
  };
  return `M${-step} 50${side(-1, -1, count + 2)}${side(1, count + 1, -2)}Z`;
};

const glint = (fill: string): Shape[] => [
  { d: starD(50, 50, 48, 15, 4), fill, stroke: mix(fill, '#6b3d00', 0.5), width: 5 },
];

const LOOKS: Record<MagicBrushId, BrushLook> = {
  rainbow: {
    period: 340,
    tall: 1,
    color: '#ee4a40',
    strip(ctx, _color, period) {
      BANDS.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(-10, (i * 100) / 6, period + 60, 100 / 6 + 1);
      });
      streaks(ctx, period, 46, 11, ['#ffffff', '#fff3c4', '#7b2140'], 0.2);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(-10, 10, period + 60, 7);
      edge(ctx, 'rgba(70,30,90,0.45)', period, 0, 100, 4);
      scuffs(ctx, period, 60, 21);
    },
  },

  sparkles: {
    period: 340,
    tall: 1,
    color: '#f6a81c',
    strip(ctx, color, period) {
      ctx.fillStyle = color;
      ctx.fillRect(-10, 0, period + 60, 100);
      ctx.fillStyle = mix(color, '#ffffff', 0.28);
      ctx.fillRect(-10, 16, period + 60, 40);
      const rnd = seeded(5);
      const flecks = Array.from({ length: 190 }, (_, i) => ({
        x: rnd() * period,
        y: 5 + rnd() * 90,
        r: 1.8 + rnd() * 4.4,
        c: ['#ffffff', mix(color, '#ffffff', 0.62), mix(color, '#241f47', 0.3), '#fff0a0', '#ffd1ec'][i % 5],
      }));
      wrapped(ctx, period, () => {
        for (const f of flecks) {
          ctx.fillStyle = f.c;
          ctx.fill(pathOf(poly(f.x - f.r, f.y, f.x, f.y - f.r, f.x + f.r, f.y, f.x, f.y + f.r)));
        }
      });
      edge(ctx, mix(color, '#241f47', 0.42), period, 0, 100, 5);
    },
    drops: {
      every: 96,
      behind: 40,
      pick: (i, rnd) => ({ key: i % 2 ? 'glint-w' : 'glint-y', shapes: () => glint(i % 2 ? '#ffffff' : '#fff0a0'), size: 46 + rnd * 34, side: (rnd - 0.5) * 60, turn: rnd * 0.6 }),
    },
  },

  crayon: {
    period: 460,
    tall: 1.06,
    color: '#f0436a',
    strip(ctx, color, period) {
      ctx.fillStyle = color;
      ctx.fillRect(-10, -3, period + 60, 106);
      streaks(ctx, period, 70, 3, [mix(color, '#ffffff', 0.45), mix(color, '#241f47', 0.22), mix(color, '#ffffff', 0.25)], 0.55);
      scuffs(ctx, period, 260, 8);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const rnd = seeded(77);
      const bites = Array.from({ length: 44 }, () => ({ x: rnd() * period, r: 3 + rnd() * 8, h: rnd() * 5, top: rnd() < 0.5 }));
      wrapped(ctx, period, () => {
        for (const b of bites) ctx.fill(pathOf(oval(b.x, b.top ? -4 : 104, b.r, 3 + b.h)));
      });
      ctx.restore();
    },
  },

  candy: {
    period: 200,
    tall: 1,
    color: '#ee3f62',
    strip(ctx, _color, period) {
      ctx.fillStyle = '#fffafc';
      ctx.fillRect(-10, 0, period + 60, 100);
      wrapped(ctx, period, () => {
        for (const x of [0, 100]) {
          ctx.fillStyle = '#ee3f62';
          ctx.fill(pathOf(`M${x} 100C${x + 14} 70 ${x + 26} 30 ${x + 40} 0H${x + 88}C${x + 74} 30 ${x + 62} 70 ${x + 48} 100Z`));
          ctx.fillStyle = '#ff9fb4';
          ctx.fill(pathOf(`M${x + 66} 100C${x + 80} 70 ${x + 92} 30 ${x + 106} 0H${x + 114}C${x + 100} 30 ${x + 88} 70 ${x + 74} 100Z`));
        }
      });
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(-10, 15, period + 60, 11);
      ctx.fillStyle = 'rgba(90,20,60,0.14)';
      ctx.fillRect(-10, 76, period + 60, 24);
      edge(ctx, '#a3264b', period, 0, 100, 5);
    },
  },

  bubbles: {
    period: 300,
    tall: 1,
    color: '#38a9e4',
    strip(ctx, _color, period) {
      ctx.fillStyle = '#a5e0fa';
      ctx.fillRect(-10, 6, period + 60, 88);
      ctx.fillStyle = '#c9eefd';
      ctx.fillRect(-10, 20, period + 60, 30);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff';
      wrapped(ctx, period, () => ctx.stroke(pathOf('M20 34q22 -12 44 0M120 66q20 10 40 0M210 30q22 -10 44 0')));
      ctx.strokeStyle = '#6fc4ee';
      wrapped(ctx, period, () => ctx.stroke(pathOf('M70 78q22 8 44 0M180 82q18 6 36 0M260 72q18 8 36 0')));
      edge(ctx, '#4aa6d6', period, 6, 94, 5);
    },
    drops: {
      every: 46,
      behind: 34,
      pick: (i, rnd) => ({ key: 'bubble', shapes: () => bubbleShapes, size: [78, 48, 62, 40, 70][i % 5], side: [-16, 34, 14, -40, 26][i % 5] + (rnd - 0.5) * 14, turn: 0 }),
    },
  },

  flame: {
    period: 260,
    tall: 1.4,
    color: '#ff8a2f',
    strip(ctx, _color, period) {
      const layers: Array<[string, number, number]> = [
        ['#c92a2a', 69, 45],
        ['#ff5a2a', 60, 39],
        ['#ff962e', 45, 27],
        ['#ffd23f', 28, 16],
      ];
      for (const [color, reach, base] of layers) {
        ctx.fillStyle = color;
        ctx.fill(pathOf(tongues(period, 4, reach, base)));
      }
      ctx.fillStyle = '#fff6c9';
      ctx.fillRect(-10, 43, period + 60, 14);
    },
    drops: {
      every: 88,
      behind: 30,
      pick: (i, rnd) => ({ key: 'ember', shapes: () => [solid('M50 6C64 30 78 44 78 62C78 80 66 92 50 92C34 92 22 80 22 62C22 44 36 30 50 6Z', '#ffc02e', 0, 9)], size: 20 + rnd * 12, side: (i % 2 ? 1 : -1) * (60 + rnd * 18), turn: -Math.PI / 2, along: true }),
    },
  },

  blossom: {
    period: 260,
    tall: 1.3,
    color: '#f0689c',
    strip(ctx) {
      const vine = 'M-65 50C-40 42 -25 42 0 50C25 58 40 58 65 50C90 42 105 42 130 50C155 58 170 58 195 50C220 42 235 42 260 50C285 58 300 58 325 50';
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#1f6b3a';
      ctx.lineWidth = 46;
      ctx.stroke(pathOf(vine));
      ctx.strokeStyle = '#3fae57';
      ctx.lineWidth = 36;
      ctx.stroke(pathOf(vine));
      ctx.strokeStyle = '#8fdd83';
      ctx.lineWidth = 9;
      ctx.save();
      ctx.translate(0, -8);
      ctx.stroke(pathOf(vine));
      ctx.restore();
    },
    drops: {
      every: 47,
      behind: 40,
      pick: (i, rnd) => {
        if (i % 3 !== 1) {
          const up = i % 3 === 0;
          return { key: 'leaf', shapes: () => [solid('M50 98C16 80 14 36 50 2C86 36 84 80 50 98Z', '#6bcf58', 6, 7)], size: 52, side: up ? -38 : 38, turn: up ? 0.7 : Math.PI - 0.7, along: true };
        }
        const petals = ['#ff8fb8', '#ffd84d', '#a996f8', '#ff9a6b'];
        const c = petals[Math.floor(i / 3) % petals.length];
        return { key: `flower${c}`, shapes: () => flowerShapes(c), size: 92 + rnd * 12, side: (rnd - 0.5) * 24, turn: rnd };
      },
    },
  },

  neon: {
    period: 420,
    tall: 1,
    color: '#6a35d8',
    strip(ctx, _color, period) {
      ctx.fillStyle = '#2c1a78';
      ctx.fillRect(-10, 0, period + 60, 100);
      const rnd = seeded(31);
      const clouds = Array.from({ length: 16 }, (_, i) => ({ x: rnd() * period, y: 20 + rnd() * 60, r: 14 + rnd() * 26, c: ['#6a35d8', '#c23fc4', '#2f63d8'][i % 3] }));
      wrapped(ctx, period, () => {
        ctx.globalAlpha = 0.5;
        for (const c of clouds) {
          ctx.fillStyle = c.c;
          ctx.fill(pathOf(oval(c.x, c.y, c.r * 1.5, c.r * 0.7)));
        }
        ctx.globalAlpha = 1;
      });
      const stars = Array.from({ length: 60 }, () => ({ x: rnd() * period, y: 16 + rnd() * 68, r: 0.9 + rnd() * 2 }));
      ctx.fillStyle = '#ffffff';
      wrapped(ctx, period, () => {
        for (const s of stars) ctx.fill(pathOf(oval(s.x, s.y, s.r)));
      });
      ctx.fillStyle = '#25d6ee';
      ctx.fillRect(-10, 0, period + 60, 12);
      ctx.fillStyle = '#ff5fc8';
      ctx.fillRect(-10, 88, period + 60, 12);
      ctx.fillStyle = '#d3fbff';
      ctx.fillRect(-10, 3.6, period + 60, 4);
      ctx.fillStyle = '#ffdcf4';
      ctx.fillRect(-10, 92.4, period + 60, 4);
    },
    drops: {
      every: 130,
      behind: 40,
      pick: (i, rnd) =>
        i % 2
          ? { key: 'planet', shapes: () => [solid(oval(50, 50, 27), '#ffb45c', 0, 7), { d: 'M12 64C30 72 72 58 90 38', stroke: '#ffe9c4', width: 8 }], size: 58, side: (rnd - 0.5) * 24, turn: 0 }
          : { key: 'star', shapes: () => plumpStar('#ffe06b'), size: 56 + rnd * 12, side: (rnd - 0.5) * 24, turn: rnd * 0.8 },
    },
  },
};

export const brushColor = (id: MagicBrushId, tint?: string): string => tint ?? LOOKS[id].color;

/* ---- laying a stroke ---- */

interface Strip {
  image: HTMLCanvasElement;
  /** In device pixels. */
  period: number;
}

/** Strips and drops at one pixel density. Belongs to a view and goes away with it. */
export class BrushBox {
  private readonly strips = new Map<string, Strip>();
  private readonly drops = new Map<string, HTMLCanvasElement>();

  constructor(readonly dpr: number) {}

  strip(id: MagicBrushId, width: number, tint?: string): Strip {
    const look = LOOKS[id];
    const px = Math.max(8, Math.round(width * this.dpr));
    const key = `${id} ${px} ${tint ?? ''}`;
    let strip = this.strips.get(key);
    if (!strip) {
      // A child who tries every colour and size should not collect strips without end.
      if (this.strips.size > 24) this.strips.clear();
      const k = px / 100;
      const period = Math.round(look.period * k);
      const image = canvasOf(period + 24, Math.ceil(px * look.tall), (ctx) => {
        ctx.scale(period / look.period, k);
        ctx.translate(0, (look.tall - 1) * 50);
        look.strip(ctx, brushColor(id, tint), look.period);
      });
      strip = { image, period };
      this.strips.set(key, strip);
    }
    return strip;
  }

  drop(drop: Drop, width: number): HTMLCanvasElement {
    const px = Math.max(6, Math.round((width * this.dpr * drop.size) / 100));
    const step = Math.ceil(px / 8) * 8;
    const key = `${drop.key} ${step}`;
    let image = this.drops.get(key);
    if (!image) {
      image = canvasOf(step, step, (ctx) => {
        ctx.scale(step / 100, step / 100);
        paintShapes(ctx, drop.shapes());
      });
      this.drops.set(key, image);
    }
    return image;
  }

  release(): void {
    this.strips.clear();
    this.drops.clear();
  }
}

interface Waiting {
  x: number;
  y: number;
  dir: number;
  at: number;
  i: number;
}

/** Slice width of a round end that stays on the paper. */
const FINE = 0.4;

const near = (a: number): number => {
  let t = a;
  while (t > Math.PI) t -= Math.PI * 2;
  while (t < -Math.PI) t += Math.PI * 2;
  return t;
};

/**
 * One stroke that only ever grows: every call paints the new piece and nothing else,
 * so a long line costs the same per frame as a short one.
 */
export class InkStroke {
  private readonly look: BrushLook;
  private readonly strip: Strip;
  private readonly tall: number;
  private dir = 0;
  private dist: number;
  private going = false;
  private nextDrop: number;
  private dropCount = 0;
  private readonly waiting: Waiting[] = [];
  private readonly rnd: () => number;

  constructor(
    private readonly ctx: Ctx,
    private readonly box: BrushBox,
    id: MagicBrushId,
    private readonly width: number,
    private x: number,
    private y: number,
    private readonly tint?: string,
    seed = 1
  ) {
    this.look = LOOKS[id];
    this.strip = box.strip(id, width, tint);
    this.tall = width * this.look.tall;
    this.dist = this.strip.period / box.dpr;
    this.nextDrop = this.dist + ((this.look.drops?.every ?? 0) * width) / 200;
    this.rnd = seeded(seed * 97 + 13);
  }

  to(x: number, y: number): void {
    const len = Math.hypot(x - this.x, y - this.y);
    if (len < 0.05) return;
    const dir = Math.atan2(y - this.y, x - this.x);
    if (!this.going) {
      this.dir = dir;
      this.cap(this.ctx, -1, FINE);
      this.going = true;
    } else {
      this.fan(near(dir - this.dir));
      this.dir = dir;
    }
    this.lay(len);
    this.plan(len);
    this.x = x;
    this.y = y;
    this.dist += len;
    this.place((this.look.drops?.behind ?? 0) * 0.01 * this.width);
  }

  /** The round end of a stroke that is still being drawn. Goes on the screen, not into the ink. */
  tip(ctx: Ctx): void {
    if (!this.going) this.cap(ctx, -1, 2.4);
    this.cap(ctx, 1, 2.4);
  }

  end(): void {
    if (!this.going) {
      this.cap(this.ctx, -1, FINE);
      if (this.look.drops) this.waiting.push({ x: this.x, y: this.y, dir: 0, at: 0, i: 1 });
    }
    this.cap(this.ctx, 1, FINE);
    this.place(0);
  }

  private slice(ctx: Ctx, along: number, len: number, high: number, source: number): void {
    const { image, period } = this.strip;
    const dpr = this.box.dpr;
    const sx = ((source * dpr) % period + period) % period;
    const h = this.tall * high;
    ctx.drawImage(image, sx, 0, Math.max(1, len * dpr), image.height, along, -h / 2, len, h);
  }

  private lay(len: number): void {
    const ctx = this.ctx;
    const period = this.strip.period / this.box.dpr;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.dir);
    let done = 0;
    while (done < len) {
      const at = (this.dist + done) % period;
      const piece = Math.min(len - done, period - at);
      this.slice(ctx, done, piece + 0.9, 1, at);
      done += Math.max(0.2, piece);
    }
    ctx.restore();
  }

  /** Fills the open wedge on the outside of a bend. */
  private fan(turn: number): void {
    const gap = (Math.abs(turn) * this.tall) / 2;
    if (gap < 0.5) return;
    const steps = Math.ceil(gap / 2);
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.dir);
    ctx.rotate(turn / steps / 2);
    for (let i = 0; i < steps; i++) {
      this.slice(ctx, -1.5, 3, 1, this.dist);
      ctx.rotate(turn / steps);
    }
    ctx.restore();
  }

  private cap(ctx: Ctx, side: 1 | -1, slices: number): void {
    const r = this.width / 2;
    const steps = Math.max(6, Math.ceil(r / slices));
    const w = r / steps;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.dir);
    for (let i = 0; i < steps; i++) {
      const d = (i + 0.5) * w;
      const high = Math.sqrt(Math.max(0, 1 - (d / r) ** 2));
      this.slice(ctx, side * d - w / 2 - 0.25, w + 0.5, high, this.dist + side * d);
    }
    ctx.restore();
  }

  private plan(len: number): void {
    const drops = this.look.drops;
    if (!drops) return;
    const every = (drops.every * this.width) / 100;
    while (this.nextDrop < this.dist + len) {
      const k = this.nextDrop - this.dist;
      this.waiting.push({
        x: this.x + Math.cos(this.dir) * k,
        y: this.y + Math.sin(this.dir) * k,
        dir: this.dir,
        at: this.nextDrop,
        i: this.dropCount++,
      });
      this.nextDrop += every;
    }
  }

  /** Drops wait until the strip has moved on, otherwise its next piece would cut them in half. */
  private place(clearance: number): void {
    const drops = this.look.drops;
    while (drops && this.waiting.length && this.waiting[0].at <= this.dist - clearance) {
      const w = this.waiting.shift()!;
      const drop = drops.pick(w.i, this.rnd(), this.tint ?? this.look.color);
      const image = this.box.drop(drop, this.width);
      const size = (this.width * drop.size) / 100;
      const side = (this.width * drop.side) / 100;
      this.ctx.save();
      this.ctx.translate(w.x - Math.sin(w.dir) * side, w.y + Math.cos(w.dir) * side);
      this.ctx.rotate(drop.turn + (drop.along ? w.dir : 0));
      this.ctx.drawImage(image, -size / 2, -size / 2, size, size);
      this.ctx.restore();
    }
  }
}

export function strokeAlong(
  ctx: Ctx,
  box: BrushBox,
  id: MagicBrushId,
  width: number,
  points: ReadonlyArray<{ x: number; y: number }>,
  tint?: string,
  seed?: number
): void {
  if (!points.length) return;
  const stroke = new InkStroke(ctx, box, id, width, points[0].x, points[0].y, tint, seed);
  for (let i = 1; i < points.length; i++) stroke.to(points[i].x, points[i].y);
  stroke.end();
}
