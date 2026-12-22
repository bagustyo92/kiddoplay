import { paintFloor } from './ground';
import { foodShapes, SCENERY } from './props';
import { BOX, paintShapes, type Shape } from './shapes';
import type { FruitKind, Vec2, WorldId } from './types';
import { GROUND } from './worlds';

interface Band {
  world: WorldId;
  top: number;
  height: number;
}

interface JourneyScene {
  bands: Band[];
  /** Leaf centres, stage 1 first, in the same pixels as the bands. */
  leaves: Vec2[];
  /** Stage number the child has reached; the vine is green up to here. */
  reached: number;
  dark: boolean;
}

const MAX_PIXELS = 9_000_000;

const VINE = {
  light: { stem: '#4c8f3a', rim: '#2a5a22', leaf: '#6bb450', bare: '#8a7a55', bareRim: '#fffdf4' },
  dark: { stem: '#6fae5c', rim: '#0f2415', leaf: '#8fd16a', bare: '#9a9071', bareRim: '#14251d' },
};

const TREATS: Record<WorldId, FruitKind[]> = {
  meadow: ['apple', 'berry', 'pear'],
  beach: ['watermelon', 'pineapple', 'coconut'],
  jungle: ['mango', 'banana', 'berry'],
  space: ['starfruit', 'donut', 'berry'],
};

/** Top edge of a band: one long ripple, so worlds meet like shore and water. */
function traceEdge(ctx: CanvasRenderingContext2D, w: number, y: number, phase: number): void {
  ctx.moveTo(-10, y + Math.sin(phase) * 9);
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, y + Math.sin(x / 74 + phase) * 9 + Math.sin(x / 31 + phase) * 3);
}

type Stamp = (shapes: readonly Shape[], x: number, y: number, size: number) => void;

/** Draws scenery; at dusk each object gets the evening tint without staining the floor. */
function stamper(ctx: CanvasRenderingContext2D, dark: boolean, scale: number): Stamp {
  const tile = document.createElement('canvas');
  const tileCtx = tile.getContext('2d');
  return (shapes, x, y, size) => {
    if (!tileCtx) return;
    const px = Math.ceil(size * scale);
    tile.width = px;
    tile.height = px;
    tileCtx.scale(px / BOX, px / BOX);
    paintShapes(tileCtx, shapes);
    if (dark) {
      tileCtx.globalCompositeOperation = 'source-atop';
      tileCtx.fillStyle = 'rgba(16, 28, 44, 0.42)';
      tileCtx.fillRect(0, 0, BOX, BOX);
    }
    ctx.drawImage(tile, x - size / 2, y - size / 2, size, size);
  };
}

/** Catmull-Rom through the leaves, sampled evenly enough to hang small leaves on. */
function vinePoints(leaves: readonly Vec2[], from: Vec2): Array<Vec2 & { stage: number }> {
  const p = [from, from, ...leaves, leaves[leaves.length - 1]];
  const out: Array<Vec2 & { stage: number }> = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let k = 0; k < 28; k++) {
      const t = k / 28;
      const at = (q0: number, q1: number, q2: number, q3: number) =>
        0.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t * t * t);
      out.push({ x: at(a.x, b.x, c.x, d.x), y: at(a.y, b.y, c.y, d.y), stage: i - 1 + t });
    }
  }
  const last = leaves[leaves.length - 1];
  out.push({ x: last.x, y: last.y, stage: leaves.length });
  return out;
}

function strokeThrough(ctx: CanvasRenderingContext2D, points: readonly Vec2[], width: number, color: string): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  points.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
  ctx.stroke();
}

function hangLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(len * 0.42, -len * 0.52, len, 0);
  ctx.quadraticCurveTo(len * 0.42, len * 0.52, 2, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function paintVine(ctx: CanvasRenderingContext2D, scene: JourneyScene): void {
  const ink = VINE[scene.dark ? 'dark' : 'light'];
  const first = scene.leaves[0];
  const points = vinePoints(scene.leaves, { x: first.x + 60, y: -30 });
  const grown = points.filter((pt) => pt.stage <= scene.reached);
  const ahead = points.filter((pt) => pt.stage >= scene.reached);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Not reached yet: a bare dotted runner.
  ctx.setLineDash([1, 20]);
  strokeThrough(ctx, ahead, 11, ink.bareRim);
  strokeThrough(ctx, ahead, 7, ink.bare);
  ctx.setLineDash([]);

  strokeThrough(ctx, grown, 15, ink.rim);
  strokeThrough(ctx, grown, 10, ink.stem);

  ctx.fillStyle = ink.leaf;
  ctx.strokeStyle = ink.rim;
  ctx.lineWidth = 2;
  let walked = 0;
  let side = 1;
  for (let i = 1; i < grown.length; i++) {
    const a = grown[i - 1];
    const b = grown[i];
    walked += Math.hypot(b.x - a.x, b.y - a.y);
    if (walked < 34) continue;
    walked = 0;
    side = -side;
    const angle = Math.atan2(b.y - a.y, b.x - a.x) + side * 0.95;
    hangLeaf(ctx, b.x + Math.cos(angle) * 5, b.y + Math.sin(angle) * 5, angle, 23);
  }
}

/** Trees and fruit go where no leaf, sign or vine is: beside the path, then out to the edges. */
function paintScenery(place: Stamp, band: Band, index: number, scene: JourneyScene, w: number): void {
  const [a, b] = [scene.leaves[index * 2], scene.leaves[index * 2 + 1]];
  const thing = SCENERY[band.world];
  const treats = TREATS[band.world].map((kind) => foodShapes(kind, ''));
  const big = Math.min(132, w * 0.27);
  const mirror = a.x < b.x ? 1 : -1;

  place(thing, a.x - mirror * 6, b.y + band.height * 0.02, big);
  place(treats[0], a.x + mirror * big * 0.62, b.y + band.height * 0.12, 34);

  const left = Math.min(a.x, b.x) - 120;
  const right = w - Math.max(a.x, b.x) - 120;
  for (const [room, dir] of [[left, -1], [right, 1]] as const) {
    const edge = dir < 0 ? Math.min(a.x, b.x) - 120 : Math.max(a.x, b.x) + 120;
    const count = Math.floor(room / 170);
    for (let i = 0; i < count; i++) {
      const x = edge + dir * (90 + i * 170);
      const high = (i + index + (dir > 0 ? 1 : 0)) % 2 === 0;
      place(thing, x, band.top + band.height * (high ? 0.3 : 0.66), big * (high ? 0.92 : 1.12));
      place(treats[(i + 1) % 3], x + dir * 34, band.top + band.height * (high ? 0.72 : 0.24), 40);
    }
  }
}

/** Paints the whole trip in one still picture: four floors, their scenery, and the vine. */
export function paintJourney(canvas: HTMLCanvasElement, scene: JourneyScene): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;
  const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  scene.bands.forEach((band, i) => {
    const ink = GROUND[band.world][scene.dark ? 'dark' : 'light'];
    const top = i ? band.top : -40;
    const region = (offset: number) => {
      ctx.beginPath();
      traceEdge(ctx, w, top + offset, i * 1.7);
      ctx.lineTo(w + 24, band.top + band.height + 30);
      ctx.lineTo(-10, band.top + band.height + 30);
      ctx.closePath();
    };
    ctx.fillStyle = ink.edge;
    region(-9);
    ctx.fill();
    ctx.save();
    region(0);
    ctx.clip();
    ctx.translate(0, top - 20);
    paintFloor(ctx, band.world, scene.dark, w, band.height + 90, 40 + i);
    ctx.restore();
  });

  paintVine(ctx, scene);
  const place = stamper(ctx, scene.dark, scale);
  scene.bands.forEach((band, i) => paintScenery(place, band, i, scene, w));
}
