import type { Point2D } from '../types';

/** Rounds normalized coordinates to 3 decimals for clean, deterministic paths. */
export function pt(x: number, y: number): Point2D {
  return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 };
}

/** Generates a straight line polyline between two normalized points. */
export function linePts(x1: number, y1: number, x2: number, y2: number, steps = 8): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push(pt(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t));
  }
  return out;
}

/** Generates an elliptical arc from startDeg to endDeg (0° = right, 90° = down). */
export function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 20
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / steps;
    const rad = (deg * Math.PI) / 180;
    out.push(pt(cx + Math.cos(rad) * rx, cy + Math.sin(rad) * ry));
  }
  return out;
}

/** Generates a quadratic Bézier curve polyline. */
export function quadPts(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  steps = 16
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push(
      pt(u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y)
    );
  }
  return out;
}

/** Generates a cubic Bézier curve polyline. */
export function cubicPts(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  steps = 18
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push(
      pt(
        u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
      )
    );
  }
  return out;
}

/** Joins multiple polyline segments while removing duplicate joint points. */
export function joinPts(...segments: Point2D[][]): Point2D[] {
  const out: Point2D[] = [];
  for (const seg of segments) {
    for (let i = 0; i < seg.length; i++) {
      const p = seg[i];
      const prev = out[out.length - 1];
      if (!prev || Math.hypot(prev.x - p.x, prev.y - p.y) > 0.002) {
        out.push(p);
      }
    }
  }
  return out;
}

/** Generates a smooth sine wave horizontally. */
export function wavePts(
  x1: number,
  x2: number,
  cy: number,
  amp: number,
  cycles: number,
  steps = 36
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push(pt(x1 + (x2 - x1) * t, cy - Math.sin(t * Math.PI * 2 * cycles) * amp));
  }
  return out;
}

/** Generates a snail-like inward or outward spiral. */
export function spiralPts(
  cx: number,
  cy: number,
  rStart: number,
  rEnd: number,
  turns: number,
  steps = 44
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = rStart + (rEnd - rStart) * t;
    const ang = -Math.PI / 2 + t * Math.PI * 2 * turns;
    out.push(pt(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
  }
  return out;
}

/** Generates a closed regular star polyline (5 points). */
export function starPts(cx: number, cy: number, outerR: number, innerR: number): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(pt(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
  }
  return pts;
}
