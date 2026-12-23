import { mix, paintShapes, pathOf, circle, ellipse, type Shape } from './shapes';
import type { SnakeEntity, SnakeHat, SnakeSkin, ThreatRelation, Vec2 } from './types';

/**
 * The one snake drawing: playfield, wardrobe, run summary and map marker all call drawSnake.
 *
 * Collision contract with engine.ts: the head hits at `radius` around segments[0], and a body
 * segment is bitten at `radius * 0.84` around its centre (findClosestBodyHit). The drawn head
 * is `radius` wide and the drawn body edge sits on BODY_REACH, on the engine's own points.
 */
const BODY_REACH = 0.84;
const SPACING = 0.62;

const OUTLINE = 1.7;
const SUB = 3;
const TIP_SAMPLES = 4;
const MAX_POINTS = 42;
const MAX_SAMPLES = MAX_POINTS * SUB + TIP_SAMPLES + 2;
const TAIL_SPAN = 4.6;
const CROSSING_CHUNK = 4 * SUB;
const JOINT_SLACK = 5;

/** How far folded-back tail points sit from the body, in segment spacings. */
const STACKED = 0.2;
const CLEAR = 0.98;

const sx = new Float32Array(MAX_SAMPLES);
const sy = new Float32Array(MAX_SAMPLES);
const sr = new Float32Array(MAX_SAMPLES);

/** Drawn spine: points, position along the body in segments, and the link leaving each point. */
const spineX = new Float64Array(MAX_POINTS);
const spineY = new Float64Array(MAX_POINTS);
const along = new Float64Array(MAX_POINTS);
const linkX = new Float64Array(MAX_POINTS);
const linkY = new Float64Array(MAX_POINTS);

interface SnakeInk {
  base: string;
  shade: string;
  mark: string;
  spine: string;
  outline: string;
  jaw: string;
  cheek: string;
  gloss: string;
  bands: string[] | null;
}

const inkCache = new Map<string, SnakeInk>();

export function inkFor(skin: SnakeSkin): SnakeInk {
  let ink = inkCache.get(skin.id);
  if (!ink) {
    const [base, second = base] = skin.bodyColors;
    ink = {
      base,
      shade: mix(second, skin.outlineColor, 0.42),
      mark: mix(second, skin.outlineColor, 0.4),
      spine: mix(base, '#ffffff', 0.62),
      outline: mix(skin.outlineColor, '#101a14', 0.34),
      jaw: mix(base, '#ffffff', 0.5),
      cheek: skin.cheekColor,
      gloss: '#ffffff',
      bands: skin.pattern === 'rainbow' ? [...skin.bodyColors] : null,
    };
    inkCache.set(skin.id, ink);
  }
  return ink;
}

const SHIELD_HUES = 60;
const shieldColors: string[] = [];
for (let i = 0; i < SHIELD_HUES; i++) shieldColors.push(`hsl(${i * 6}, 92%, 65%)`);

function shieldShift(time: number): number {
  return Math.floor(time * 26) % SHIELD_HUES;
}

export interface SnakeView {
  time: number;
  dark: boolean;
  /** prefers-reduced-motion: no blinking, no tongue. */
  calm: boolean;
  threat: ThreatRelation | null;
}

const phases = new WeakMap<SnakeEntity, number>();

function phaseOf(snake: SnakeEntity): number {
  let phase = phases.get(snake);
  if (phase === undefined) {
    let hash = 7;
    for (let i = 0; i < snake.id.length; i++) hash = (hash * 31 + snake.id.charCodeAt(i)) % 997;
    phase = (hash % 97) / 9.7;
    phases.set(snake, phase);
  }
  return phase;
}

function bulgeAt(snake: SnakeEntity, u: number, total: number): number {
  if (snake.bellyBulges.length === 0 || total <= 1) return 1;
  const norm = u / (total - 1);
  let boost = 0;
  for (const b of snake.bellyBulges) {
    const d = Math.abs(norm - b.progress);
    if (d < 0.22) boost += Math.cos((d / 0.22) * (Math.PI * 0.5)) * b.strength;
  }
  return 1 + Math.min(0.55, boost);
}

/** 0 while everything behind the fold at `f` is stacked on the body, 1 once it has swung clear. */
function openness(segs: Vec2[], f: number, n: number, step: number): number {
  let far = 0;
  for (let j = f + 1; j < n; j++) {
    let near = Infinity;
    for (let k = Math.max(0, 2 * f - j); k <= f; k++) {
      const dx = segs[j].x - segs[k].x;
      const dy = segs[j].y - segs[k].y;
      near = Math.min(near, dx * dx + dy * dy);
    }
    far = Math.max(far, Math.sqrt(near) / step);
    if (far >= CLEAR) return 1;
  }
  const t = Math.max(0, (far - STACKED) / (CLEAR - STACKED));
  return t * t * (3 - 2 * t);
}

/**
 * Fills spineX/spineY from the engine's points and returns how many there are. Growth adds points on
 * top of the last one and the engine stacks them back over the body, which would draw as a
 * stub. Stacked points add no length here and ease to their true place as they swing clear.
 */
function layOutSpine(snake: SnakeEntity): number {
  const segs = snake.segments;
  const n = Math.min(MAX_POINTS, segs.length);
  const step = snake.radius * SPACING;
  spineX[0] = segs[0].x;
  spineY[0] = segs[0].y;
  along[0] = 0;
  let count = 1;
  let open = 1;
  let trueX = 0;
  let trueY = 0;
  let heading = 0;

  for (let i = 0; i < n - 1; i++) {
    let dx = segs[i + 1].x - segs[i].x;
    let dy = segs[i + 1].y - segs[i].y;
    const len = Math.hypot(dx, dy);
    if (len < step * 0.001) continue;
    dx /= len;
    dy /= len;
    const cos = dx * trueX + dy * trueY;
    const sin = trueX * dy - trueY * dx;
    if (cos < -0.5) {
      if (open === 1) heading = Math.atan2(trueY, trueX);
      open *= openness(segs, i, n, step);
      if (open < 0.02) break;
    }
    trueX = dx;
    trueY = dy;
    if (open < 1) {
      heading += Math.atan2(sin, cos) * open;
      dx = Math.cos(heading);
      dy = Math.sin(heading);
    }
    linkX[count - 1] = dx * len;
    linkY[count - 1] = dy * len;
    spineX[count] = spineX[count - 1] + dx * len * open;
    spineY[count] = spineY[count - 1] + dy * len * open;
    along[count] = along[count - 1] + open;
    count++;
  }
  return count;
}

/** Spine velocity at a point, weighted by link length so a short link never overshoots. */
function velocity(link: Float64Array, k: number, count: number): number {
  if (k === 0) return link[0];
  if (k === count - 1) return link[k - 1];
  const before = along[k] - along[k - 1];
  const after = along[k + 1] - along[k];
  return (after * link[k - 1] + before * link[k]) / (before + after);
}

/** A smooth curve through the spine points, so every segment centre lies on the drawn body. */
function sampleBody(snake: SnakeEntity): number {
  if (snake.segments.length < 2) return 0;
  const n = layOutSpine(snake);
  if (n < 2) return 0;

  const reach = snake.radius * BODY_REACH;
  const tip = BODY_REACH / SPACING;
  const end = along[n - 1];
  const length = end + tip;
  const total = Math.min(MAX_POINTS, snake.segments.length);
  const tailSpan = Math.min(TAIL_SPAN, length * 0.75);
  const hurtTail = snake.bodyBiteCooldown > 0 ? 1.15 : 1;

  const radiusAt = (u: number): number => {
    const q = Math.min(1, (length - u) / tailSpan);
    const taper = q < 1 ? 0.1 + 0.9 * Math.sin(q * Math.PI * 0.5) : 1;
    const neck = u < 1.2 ? 1 + 0.1 * (1 - u / 1.2) : 1;
    const hurt = u > end - 1 ? hurtTail : 1;
    return reach * taper * neck * bulgeAt(snake, u, total) * hurt;
  };

  let count = 0;
  let vx = velocity(linkX, 0, n);
  let vy = velocity(linkY, 0, n);
  for (let i = 0; i < n - 1; i++) {
    const w = along[i + 1] - along[i];
    const nextVx = velocity(linkX, i + 1, n);
    const nextVy = velocity(linkY, i + 1, n);
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB;
      const t2 = t * t;
      const t3 = t2 * t;
      const b = 3 * t2 - 2 * t3;
      const c = (t3 - 2 * t2 + t) * w;
      const d = (t3 - t2) * w;
      sx[count] = spineX[i] + b * (spineX[i + 1] - spineX[i]) + c * vx + d * nextVx;
      sy[count] = spineY[i] + b * (spineY[i + 1] - spineY[i]) + c * vy + d * nextVy;
      sr[count] = radiusAt(along[i] + t * w);
      count++;
    }
    vx = nextVx;
    vy = nextVy;
  }

  const len = Math.hypot(vx, vy) || 1;
  for (let s = 0; s <= TIP_SAMPLES; s++) {
    const f = s / TIP_SAMPLES;
    sx[count] = spineX[n - 1] + (vx / len) * reach * f;
    sy[count] = spineY[n - 1] + (vy / len) * reach * f;
    sr[count] = radiusAt(end + tip * f);
    count++;
  }
  return count;
}

/** True when the body lies over itself, which needs tail-to-head layering. */
function crossesItself(snake: SnakeEntity): boolean {
  const segs = snake.segments;
  const limit = (snake.radius * BODY_REACH * 2 + 6) ** 2;
  for (let i = 0; i < segs.length - 5; i++) {
    for (let j = i + 5; j < segs.length; j++) {
      const dx = segs[i].x - segs[j].x;
      const dy = segs[i].y - segs[j].y;
      if (dx * dx + dy * dy < limit) return true;
    }
  }
  return false;
}

/** Joints between body layers show as a hairline inside a bend, so they move to a straighter spot. */
function straightestNear(at: number, last: number): number {
  let best = at;
  let least = Infinity;
  for (let i = at - JOINT_SLACK; i <= Math.min(at + JOINT_SLACK, last - 1); i++) {
    const ax = sx[i] - sx[i - 1];
    const ay = sy[i] - sy[i - 1];
    const bx = sx[i + 1] - sx[i];
    const by = sy[i + 1] - sy[i];
    const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1);
    const bend = 1 - cos + Math.abs(i - at) * 0.02;
    if (bend < least) {
      least = bend;
      best = i;
    }
  }
  return best;
}

/**
 * Paints samples [from..to] as one ribbon. Even stretches are a plain stroke. Where the width
 * changes (tail, neck, belly bulge) the ribbon is an outline polygon plus a stroked core: the
 * polygon alone would leave holes where a turn is tighter than the body is wide.
 * `reachBack` overlaps the chunk behind, as a share of one sample step, to hide the joint.
 * `core` is off for see-through layers, where painting twice would double the opacity.
 */
function layBody(
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number,
  scale: number,
  grow: number,
  last: number,
  reachBack: number,
  core = true
): void {
  let min = Infinity;
  let max = 0;
  for (let i = from; i <= to; i++) {
    if (sr[i] < min) min = sr[i];
    if (sr[i] > max) max = sr[i];
  }

  if (core) {
    ctx.lineWidth = Math.max(1, (min * scale + grow) * 2);
    tracePolyline(ctx, from, to, to < last ? reachBack : 0);
    ctx.stroke();
    if ((max - min) * scale < 0.4) return;
  }

  // Corners are rounded through the midpoints, so a tight turn does not show the samples.
  ctx.beginPath();
  let px = 0;
  let py = 0;
  for (let side = 1; side >= -1; side -= 2) {
    for (let k = from; k <= to; k++) {
      const i = side === 1 ? k : to - (k - from);
      const prev = Math.max(0, i - 1);
      const next = Math.min(last, i + 1);
      const tx = sx[next] - sx[prev];
      const ty = sy[next] - sy[prev];
      const l = Math.hypot(tx, ty) || 1;
      const w = Math.max(0.5, sr[i] * scale + grow) * side;
      const x = sx[i] - (ty / l) * w;
      const y = sy[i] + (tx / l) * w;
      if (k === from && side === 1) ctx.moveTo(x, y);
      else if (k === from && to === last) {
        const cap = Math.abs(w) * 1.5;
        ctx.quadraticCurveTo(sx[i] + (tx / l) * cap, sy[i] + (ty / l) * cap, x, y);
      } else if (k === from) ctx.lineTo(x, y);
      else {
        if (k > from + 1) ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        if (k === to) ctx.lineTo(x, y);
      }
      px = x;
      py = y;
    }
  }
  if (!core && from === 0) {
    const back = Math.atan2(sy[1] - sy[0], sx[1] - sx[0]);
    ctx.arc(sx[0], sy[0], sr[0] * scale + grow, back - Math.PI / 2, back + Math.PI / 2, true);
  }
  ctx.closePath();
  ctx.fill();
}

function setInk(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
}

function tracePolyline(ctx: CanvasRenderingContext2D, from: number, to: number, reachBack = 0): void {
  ctx.beginPath();
  ctx.moveTo(sx[from], sy[from]);
  for (let i = from + 1; i <= to; i++) ctx.lineTo(sx[i], sy[i]);
  if (reachBack > 0) {
    ctx.lineTo(sx[to] + (sx[to + 1] - sx[to]) * reachBack, sy[to] + (sy[to + 1] - sy[to]) * reachBack);
  }
}

/** Leaf pairs either side of the spine. One path, one fill per chunk. */
function traceLeafMarks(ctx: CanvasRenderingContext2D, from: number, to: number): void {
  ctx.beginPath();
  for (let i = Math.ceil((from + 1) / (SUB * 2)) * SUB * 2 + SUB; i < to - 1; i += SUB * 2) {
    const r = sr[i];
    if (r < 6) continue;
    const tx = sx[i + 1] - sx[i - 1];
    const ty = sy[i + 1] - sy[i - 1];
    const l = Math.hypot(tx, ty) || 1;
    const ux = (tx / l) * r;
    const uy = (ty / l) * r;
    for (let side = -1; side <= 1; side += 2) {
      const nx = -uy * side;
      const ny = ux * side;
      const ax = sx[i] - ux * 0.42 + nx * 0.2;
      const ay = sy[i] - uy * 0.42 + ny * 0.2;
      const bx = sx[i] + ux * 0.5 + nx * 0.86;
      const by = sy[i] + uy * 0.5 + ny * 0.86;
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(sx[i] - ux * 0.42 + nx * 0.92, sy[i] - uy * 0.42 + ny * 0.92, bx, by);
      ctx.quadraticCurveTo(sx[i] + ux * 0.5 + nx * 0.16, sy[i] + uy * 0.5 + ny * 0.16, ax, ay);
    }
  }
}

function traceSpots(ctx: CanvasRenderingContext2D, from: number, to: number, scale: number): void {
  ctx.beginPath();
  for (let i = Math.ceil((from + 1) / (SUB * 2)) * SUB * 2 + SUB; i < to - 1; i += SUB * 2) {
    const r = sr[i];
    if (r < 6) continue;
    const big = r * 0.42 * scale;
    ctx.moveTo(sx[i] + big, sy[i]);
    ctx.arc(sx[i], sy[i], big, 0, Math.PI * 2);
    if (scale < 1) continue;
    const j = Math.max(from + 1, i - SUB);
    const tx = sx[j + 1] - sx[j - 1];
    const ty = sy[j + 1] - sy[j - 1];
    const l = Math.hypot(tx, ty) || 1;
    const small = r * 0.17;
    for (let side = -1; side <= 1; side += 2) {
      const cx = sx[j] - (ty / l) * r * 0.62 * side;
      const cy = sy[j] + (tx / l) * r * 0.62 * side;
      ctx.moveTo(cx + small, cy);
      ctx.arc(cx, cy, small, 0, Math.PI * 2);
    }
  }
}

/** Rainbow and shield: each two-segment band ends in a round scale edge over the band behind. */
function paintBands(
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number,
  last: number,
  colors: readonly string[],
  hueStep: number,
  shift: number
): void {
  const band = SUB * 2;
  for (let b = Math.floor((to - 1) / band); b * band >= from; b--) {
    const start = b * band;
    const end = Math.min(to, start + band);
    if (end <= start) continue;
    setInk(ctx, colors[(b * hueStep + shift) % colors.length]);
    layBody(ctx, start, end, 1, -OUTLINE, last, 0);
    if (end < last - 1) {
      ctx.beginPath();
      ctx.ellipse(
        sx[end],
        sy[end],
        Math.max(1, sr[end] * 0.55),
        Math.max(1, sr[end] - OUTLINE),
        Math.atan2(sy[end + 1] - sy[end], sx[end + 1] - sx[end]),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
}

function paintChunk(
  ctx: CanvasRenderingContext2D,
  snake: SnakeEntity,
  ink: SnakeInk,
  from: number,
  to: number,
  last: number,
  time: number
): void {
  const r = snake.radius;
  const shield = snake.shieldTimer > 0;
  const bands = shield ? shieldColors : ink.bands;

  if (bands) {
    paintBands(ctx, from, to, last, bands, shield ? 7 : 1, shield ? shieldShift(time) : 0);
  } else {
    setInk(ctx, ink.shade);
    layBody(ctx, from, to, 1, -OUTLINE, last, 0.6);
    ctx.save();
    ctx.translate(-r * 0.03, -r * 0.07);
    setInk(ctx, ink.base);
    layBody(ctx, from, to, 0.88, -OUTLINE, last, 1);
    ctx.restore();
    ctx.fillStyle = ink.mark;
    if (snake.skin.pattern === 'spots') {
      traceSpots(ctx, from, to, 1);
      ctx.fill();
      ctx.fillStyle = ink.spine;
      traceSpots(ctx, from, to, 0.5);
      ctx.fill();
    } else {
      traceLeafMarks(ctx, from, to);
      ctx.fill();
      ctx.strokeStyle = ink.spine;
      ctx.lineWidth = r * 0.2;
      const end = Math.min(to, last - SUB - TIP_SAMPLES);
      if (end > from) {
        ctx.lineCap = end < to || to === last ? 'round' : 'butt';
        tracePolyline(ctx, from, end, end < to ? 0 : 1);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
  }

  const glossEnd = Math.min(to, last - SUB * 3);
  if (glossEnd > from + 1) {
    const step = r * SPACING;
    ctx.save();
    ctx.translate(-r * 0.2, -r * 0.44);
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = ink.gloss;
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    ctx.setLineDash([step * 1.4, step * 0.6]);
    tracePolyline(ctx, from, glossEnd);
    ctx.stroke();
    ctx.restore();
  }
}

/** Head outline in units of the snake radius, facing +x. Stays within 0.02 of the engine's circle in front and at the sides. */
export const HEAD_D =
  'M-0.96 0C-0.96 -0.56 -0.64 -0.96 -0.14 -0.99C0.38 -1.02 0.72 -0.77 0.9 -0.44C1.06 -0.15 1.06 0.15 0.9 0.44C0.72 0.77 0.38 1.02 -0.14 0.99C-0.64 0.96 -0.96 0.56 -0.96 0Z';

/** Leaf crest between neck and eyes, the game's motif on every head. */
const CREST_D = 'M-0.98 0C-0.8 -0.4 -0.46 -0.42 -0.12 0C-0.46 0.42 -0.8 0.4 -0.98 0Z';

const MOUTH_D = 'M0.3 -0.82C0.7 -0.74 0.93 -0.35 0.93 0C0.93 0.35 0.7 0.74 0.3 0.82C0 0.48 0 -0.48 0.3 -0.82Z';

/** The upper jaw folds back as the mouth opens; the lower jaw keeps the closed silhouette. */
function traceUpperLip(ctx: CanvasRenderingContext2D, open: number): void {
  const cx = 0.9 - 0.6 * open;
  const cy = 0.44 + 0.4 * open;
  const lip = 1.06 - 0.98 * open;
  ctx.moveTo(cx, -cy);
  ctx.bezierCurveTo(lip, -0.16 - 0.24 * open, lip, 0.16 + 0.24 * open, cx, cy);
}

function traceOpenHead(ctx: CanvasRenderingContext2D, open: number): void {
  const cx = 0.9 - 0.6 * open;
  const cy = 0.44 + 0.4 * open;
  const jaw = 0.67 - 0.47 * open;
  ctx.beginPath();
  traceUpperLip(ctx, open);
  ctx.bezierCurveTo(jaw + 0.05, cy + 0.33 - 0.22 * open, jaw - 0.29, 1.02, -0.14, 0.99);
  ctx.bezierCurveTo(-0.64, 0.96, -0.96, 0.56, -0.96, 0);
  ctx.bezierCurveTo(-0.96, -0.56, -0.64, -0.96, -0.14, -0.99);
  ctx.bezierCurveTo(jaw - 0.29, -1.02, jaw + 0.05, -cy - 0.33 + 0.22 * open, cx, -cy);
  ctx.closePath();
}

function paintTongue(ctx: CanvasRenderingContext2D, reach: number, r: number): void {
  const tip = 1 + reach * 0.62;
  ctx.strokeStyle = '#e0365c';
  ctx.lineWidth = Math.max(0.09, 2.6 / r);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0.8, 0);
  ctx.lineTo(tip - 0.12 * reach, 0);
  ctx.lineTo(tip + 0.12, -0.17 * reach);
  ctx.moveTo(tip - 0.12 * reach, 0);
  ctx.lineTo(tip + 0.12, 0.17 * reach);
  ctx.stroke();
}

function paintEyes(
  ctx: CanvasRenderingContext2D,
  snake: SnakeEntity,
  ink: SnakeInk,
  threat: ThreatRelation | null,
  blink: boolean,
  back: number
): void {
  const px = 1 / snake.radius;
  const ex = 0.1 - back;
  const ey = 0.53;
  const er = snake.isPanicked ? 0.4 : 0.36;
  const happy = snake.happyTimer > 0;
  const look = Math.atan2(snake.lookY - snake.y, snake.lookX - snake.x) - snake.angle;
  const shiftX = Math.cos(look) * er * 0.32;
  const shiftY = Math.sin(look) * er * 0.32;

  for (let side = -1; side <= 1; side += 2) {
    const y = ey * side;
    if (happy || blink) {
      ctx.strokeStyle = '#1b2430';
      ctx.lineWidth = Math.max(0.12, 3.2 * px);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (happy) ctx.arc(ex + er * 0.42, y, er * 0.66, Math.PI - 1, Math.PI + 1);
      else ctx.arc(ex - er * 0.4, y, er * 0.8, -0.85, 0.85);
      ctx.stroke();
      continue;
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink.outline;
    ctx.lineWidth = Math.max(0.07, 2 * px);
    ctx.beginPath();
    ctx.arc(ex, y, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pr = er * (snake.isPanicked ? 0.32 : 0.6);
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(ex + shiftX, y + shiftY, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + shiftX - pr * 0.34, y + shiftY - pr * 0.36, pr * 0.36, 0, Math.PI * 2);
    ctx.fill();

    if (threat === 'danger') {
      // A slanted lid, low on the inside, reads as a frown at any size.
      const mid = Math.PI + side * 0.5;
      ctx.beginPath();
      ctx.arc(ex, y, er, mid - 1.25, mid + 1.25);
      ctx.closePath();
      ctx.fillStyle = ink.mark;
      ctx.fill();
      ctx.stroke();
    }
  }
}

function paintHead(
  ctx: CanvasRenderingContext2D,
  snake: SnakeEntity,
  ink: SnakeInk,
  view: SnakeView,
  pass: 'edge' | 'face'
): void {
  const r = snake.radius;
  const chomp = snake.chompAnimTimer > 0 ? Math.sin(Math.min(1, snake.chompAnimTimer * 6) * Math.PI) : 0;
  const shield = snake.shieldTimer > 0;
  const open = Math.max(0, Math.min(1, snake.mouthOpen));
  const isOpen = open > 0.14;
  const amount = isOpen ? Math.min(1, (open - 0.08) * 1.15) : 0;

  ctx.save();
  ctx.translate(snake.x + Math.cos(snake.angle) * chomp * 7, snake.y + Math.sin(snake.angle) * chomp * 7);
  ctx.rotate(snake.angle);
  ctx.scale(r * (1 + chomp * 0.14), r * (1 - chomp * 0.06));

  if (pass === 'edge') {
    const beat = (view.time + phaseOf(snake)) % 3.4;
    if (!view.calm && !isOpen && snake.hurtFlashTimer <= 0 && beat < 0.5) {
      paintTongue(ctx, Math.sin((beat / 0.5) * Math.PI), r);
    }
    ctx.strokeStyle = shield ? '#4a3390' : ink.outline;
    ctx.lineWidth = (OUTLINE * 2.4) / r;
    ctx.stroke(pathOf(HEAD_D));
    ctx.restore();
    return;
  }

  const skinFill = shield ? shieldColors[shieldShift(view.time)] : ink.base;

  if (isOpen) {
    ctx.fillStyle = ink.jaw;
    ctx.fill(pathOf(HEAD_D));
    ctx.fillStyle = '#7a1431';
    ctx.fill(pathOf(MOUTH_D));
    ctx.fillStyle = '#ff7d97';
    ctx.beginPath();
    ctx.ellipse(0.72, 0, 0.25, 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    const edge = 0.9 - 0.74 * amount;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      const y = 0.44 * side;
      ctx.moveTo(edge - 0.1, y - 0.15);
      ctx.quadraticCurveTo(edge + 0.1 + 0.62 * amount, y, edge - 0.1, y + 0.15);
    }
    ctx.fill();

    traceOpenHead(ctx, amount);
    ctx.fillStyle = skinFill;
    ctx.fill();
    ctx.strokeStyle = shield ? '#4a3390' : ink.outline;
    ctx.lineWidth = (OUTLINE * 1.5) / r;
    ctx.lineCap = 'round';
    ctx.beginPath();
    traceUpperLip(ctx, amount);
    ctx.stroke();
  } else {
    ctx.fillStyle = skinFill;
    ctx.fill(pathOf(HEAD_D));
  }

  ctx.fillStyle = shield ? 'rgba(255,255,255,0.55)' : ink.bands ? ink.bands[3 % ink.bands.length] : ink.mark;
  ctx.fill(pathOf(CREST_D));

  ctx.fillStyle = ink.cheek;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  const cheekX = 0.44 - amount * 0.42;
  ctx.ellipse(cheekX, -0.74, 0.15, 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(cheekX, 0.74, 0.15, 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (!isOpen) {
    ctx.strokeStyle = ink.outline;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.1, 2.8 / r);
    ctx.beginPath();
    if (snake.hurtFlashTimer > 0) {
      ctx.ellipse(0.74, 0, 0.17, 0.23, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7a1431';
      ctx.fill();
    } else {
      ctx.moveTo(0.62, -0.42);
      ctx.quadraticCurveTo(1, 0, 0.62, 0.42);
    }
    ctx.stroke();
    if (snake.hurtFlashTimer <= 0) {
      ctx.fillStyle = ink.outline;
      ctx.beginPath();
      ctx.arc(0.6, -0.12, 0.045, 0, Math.PI * 2);
      ctx.arc(0.6, 0.12, 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const blinkBeat = (view.time + phaseOf(snake) * 1.7) % 3.9;
  paintEyes(ctx, snake, ink, view.threat, !view.calm && blinkBeat < 0.13, amount * 0.34);

  if (!snake.isPlayer && snake.isPanicked) {
    const bob = view.calm ? 0 : Math.sin(view.time * 14) * 0.08;
    ctx.fillStyle = '#5ed0f7';
    ctx.strokeStyle = '#0f6d9e';
    ctx.lineWidth = 1.8 / r;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(-0.1 + bob, side * 1.02);
      ctx.quadraticCurveTo(-0.3 + bob, side * 1.42, -0.52 + bob, side * 1.32);
      ctx.quadraticCurveTo(-0.6 + bob, side * 1.02, -0.1 + bob, side * 1.02);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (snake.hat.kind !== 'none') drawHat(ctx, snake.hat);
  ctx.restore();
}

export function drawSnake(ctx: CanvasRenderingContext2D, snake: SnakeEntity, view: SnakeView): void {
  const ink = inkFor(snake.skin);
  const count = sampleBody(snake);
  const last = count - 1;
  const r = snake.radius;

  ctx.save();
  ctx.lineJoin = 'round';

  ctx.fillStyle = view.dark ? 'rgba(4, 10, 8, 0.36)' : 'rgba(38, 44, 24, 0.2)';
  ctx.save();
  ctx.translate(0, r * 0.26);
  if (count > 1) {
    layBody(ctx, 0, last, 1, 0, last, 0, false);
  } else {
    ctx.beginPath();
    ctx.arc(snake.x, snake.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const edge = snake.shieldTimer > 0 ? '#4a3390' : ink.outline;
  if (count > 1) {
    const chunk = crossesItself(snake) ? CROSSING_CHUNK : last;
    let to = last;
    for (let at = Math.floor((last - 1) / chunk) * chunk; at >= 0; at -= chunk) {
      const from = at === 0 ? 0 : straightestNear(at, last);
      setInk(ctx, edge);
      layBody(ctx, from, to, 1, OUTLINE, last, 0.15);
      if (from === 0) paintHead(ctx, snake, ink, view, 'edge');
      paintChunk(ctx, snake, ink, from, to, last, view.time);
      to = from;
    }
    if (snake.bodyBiteCooldown > 0) {
      setInk(ctx, '#fff3b0');
      layBody(ctx, Math.max(0, last - TIP_SAMPLES - SUB), last, 0.8, 0, last, 0);
    }
    if (snake.hurtFlashTimer > 0) {
      ctx.globalAlpha = Math.min(0.6, snake.hurtFlashTimer * 1.6);
      ctx.fillStyle = '#ffffff';
      layBody(ctx, 0, last, 0.9, -OUTLINE, last, 0, false);
      ctx.globalAlpha = 1;
    }
  } else {
    paintHead(ctx, snake, ink, view, 'edge');
  }

  paintHead(ctx, snake, ink, view, 'face');
  ctx.restore();
}

/** Hats are drawn upright in head units (up is -y) and turned to sit behind the eyes. */
export const HAT_ART: Record<SnakeHat['kind'], readonly Shape[]> = {
  none: [],
  sunhat: [
    { d: ellipse(0, -0.52, 1.02, 0.34), fill: '#ffdf7e', stroke: '#9a5b00', width: 0.1 },
    { d: 'M-0.58 -0.56C-0.62 -1.3 0.62 -1.3 0.58 -0.56C0.3 -0.42 -0.3 -0.42 -0.58 -0.56Z', fill: '#ffe9a6', stroke: '#9a5b00', width: 0.1 },
    { d: 'M-0.6 -0.72C-0.3 -0.56 0.3 -0.56 0.6 -0.72L0.58 -0.52C0.3 -0.38 -0.3 -0.38 -0.58 -0.52Z', fill: '#ff6f9f' },
    { d: circle(0.42, -0.56, 0.17), fill: '#ffffff', stroke: '#b81d53', width: 0.06 },
    { d: circle(0.42, -0.56, 0.06), fill: '#ffc233' },
  ],
  bow: [
    { d: 'M0 -0.62C-0.2 -1.12 -0.84 -1.16 -0.88 -0.64C-0.86 -0.16 -0.22 -0.2 0 -0.62Z', fill: '#ff5d8f', stroke: '#8e1440', width: 0.09 },
    { d: 'M0 -0.62C0.2 -1.12 0.84 -1.16 0.88 -0.64C0.86 -0.16 0.22 -0.2 0 -0.62Z', fill: '#ff5d8f', stroke: '#8e1440', width: 0.09 },
    { d: 'M-0.24 -0.66C-0.4 -0.82 -0.56 -0.84 -0.68 -0.76M0.24 -0.66C0.4 -0.82 0.56 -0.84 0.68 -0.76', stroke: '#ffc2d6', width: 0.08 },
    { d: circle(0, -0.62, 0.2), fill: '#ffd23f', stroke: '#8e1440', width: 0.09 },
  ],
  party: [
    { d: 'M-0.52 -0.42L0 -1.52L0.52 -0.42C0.26 -0.28 -0.26 -0.28 -0.52 -0.42Z', fill: '#3f8cf0', stroke: '#143f82', width: 0.1 },
    { d: 'M-0.36 -0.76L0.24 -1.0M-0.44 -0.5L0.36 -0.76', stroke: '#ffd23f', width: 0.13 },
    { d: circle(0, -1.5, 0.19), fill: '#ff6f9f', stroke: '#8e1440', width: 0.08 },
  ],
  crown: [
    { d: 'M-0.6 -0.4L-0.74 -1.1L-0.34 -0.8L0 -1.26L0.34 -0.8L0.74 -1.1L0.6 -0.4C0.3 -0.28 -0.3 -0.28 -0.6 -0.4Z', fill: '#ffc928', stroke: '#8f5a00', width: 0.1 },
    { d: circle(0, -0.58, 0.13), fill: '#e8433f' },
    { d: `${circle(-0.38, -0.56, 0.08)}${circle(0.38, -0.56, 0.08)}`, fill: '#3f8cf0' },
    { d: `${circle(-0.74, -1.12, 0.08)}${circle(0, -1.28, 0.09)}${circle(0.74, -1.12, 0.08)}`, fill: '#fff3c0', stroke: '#8f5a00', width: 0.05 },
  ],
  astro: [
    { d: circle(0, 0.08, 1.22), fill: '#d5f2ff', alpha: 0.3 },
    { d: circle(0, 0.08, 1.22), stroke: '#4f7f9c', width: 0.17 },
    { d: circle(0, 0.08, 1.22), stroke: '#eaf9ff', width: 0.09 },
    { d: 'M-0.86 -0.42C-0.62 -0.86 -0.24 -1.02 0.1 -1.02', stroke: '#ffffff', width: 0.13 },
    { d: 'M-0.78 -1.02C-0.4 -1.3 0.4 -1.3 0.78 -1.02L0.66 -0.78C0.34 -1 -0.34 -1 -0.66 -0.78Z', fill: '#f2f7fb', stroke: '#4f7f9c', width: 0.07 },
    { d: circle(0, -1.05, 0.08), fill: '#e8433f' },
  ],
};

/** Expects the context in head units, facing +x (as set up by drawSnake). */
function drawHat(ctx: CanvasRenderingContext2D, hat: SnakeHat): void {
  ctx.save();
  ctx.rotate(-Math.PI / 2);
  paintShapes(ctx, HAT_ART[hat.kind]);
  ctx.restore();
}

/** A resting snake for previews. `points` run head to tail, one per engine segment. */
export function posedSnake(
  skin: SnakeSkin,
  hat: SnakeHat,
  points: Vec2[],
  radius: number,
  angle: number
): SnakeEntity {
  const head = points[0];
  return {
    id: `pose-${skin.id}`,
    isPlayer: true,
    skin,
    hat,
    x: head.x,
    y: head.y,
    angle,
    speed: 0,
    snakeLevel: 1,
    xp: 0,
    xpToNext: 1,
    score: 0,
    radius,
    targetSegments: points.length,
    segments: points,
    invulnTimer: 0,
    bodyBiteCooldown: 0,
    panicBoostTimer: 0,
    speedTimer: 0,
    magnetTimer: 0,
    shieldTimer: 0,
    hurtFlashTimer: 0,
    chompAnimTimer: 0,
    happyTimer: 0,
    levelUpTimer: 0,
    mouthOpen: 0,
    isPanicked: false,
    isDashing: false,
    bellyBulges: [],
    lookX: head.x + Math.cos(angle) * 100,
    lookY: head.y + Math.sin(angle) * 100,
    aiTurnTimer: 0,
    aiWanderAngle: 0,
    aiDashTimer: 0,
  };
}

/** Points that follow a wave behind the head at the engine's own segment spacing. */
export function wavePoints(
  x: number,
  y: number,
  radius: number,
  count: number,
  angle: number,
  sway: number,
  phase = 0,
  bend = 0.55
): Vec2[] {
  const step = radius * SPACING;
  const points: Vec2[] = [{ x, y }];
  for (let i = 1; i < count; i++) {
    const a = angle + Math.PI + Math.sin(i * bend + phase) * sway;
    const prev = points[i - 1];
    points.push({ x: prev.x + Math.cos(a) * step, y: prev.y + Math.sin(a) * step });
  }
  return points;
}
