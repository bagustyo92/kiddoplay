import type { RollWorldId } from './types';

export interface MapBand {
  world: RollWorldId;
  top: number;
  height: number;
}

export interface MapPoint {
  x: number;
  y: number;
}

export interface RollMapScene {
  bands: MapBand[];
  /** Stage pocket centers, stage 1..24 in pixels relative to the map wrapper. */
  nodes: MapPoint[];
  /** Highest reached stage number (1..24); the polished maple run extends up to here. */
  reached: number;
  dark: boolean;
}

const MAX_PIXELS = 10_000_000;

interface BandPalette {
  top: string;
  bottom: string;
  plank: string;
  plankEdge: string;
  grain: string;
}

const BAND_COLORS: Record<RollWorldId, { light: BandPalette; dark: BandPalette }> = {
  sky: {
    light: { top: '#CFEFF9', bottom: '#E5F6FA', plank: '#C29A6A', plankEdge: '#7D5832', grain: '#A4D8EB' },
    dark: { top: '#222F42', bottom: '#2B3A4E', plank: '#6E5037', plankEdge: '#3D2A1B', grain: '#374A63' },
  },
  candy: {
    light: { top: '#FBE3EE', bottom: '#FFF1E8', plank: '#C99668', plankEdge: '#805232', grain: '#F0C7D9' },
    dark: { top: '#372434', bottom: '#432C3C', plank: '#75503C', plankEdge: '#40291D', grain: '#52374C' },
  },
  ocean: {
    light: { top: '#CBEFF2', bottom: '#E5F7F5', plank: '#C29664', plankEdge: '#78542E', grain: '#9CD9E0' },
    dark: { top: '#1C3440', bottom: '#25424F', plank: '#6B4F38', plankEdge: '#3A281A', grain: '#315563' },
  },
  galaxy: {
    light: { top: '#DDD8F5', bottom: '#EAE6FA', plank: '#A98A68', plankEdge: '#684F36', grain: '#C5BDE8' },
    dark: { top: '#251F3E', bottom: '#30284D', plank: '#6B5240', plankEdge: '#3A2A20', grain: '#413766' },
  },
  frost: {
    light: { top: '#D4EFFA', bottom: '#EBF8FC', plank: '#B89B7A', plankEdge: '#70583F', grain: '#AEDBF0' },
    dark: { top: '#1E3142', bottom: '#283F52', plank: '#695340', plankEdge: '#392B20', grain: '#355169' },
  },
  lava: {
    light: { top: '#F7DFD0', bottom: '#FCECE0', plank: '#B37B54', plankEdge: '#6E4024', grain: '#E8C2AD' },
    dark: { top: '#382221', bottom: '#452A26', plank: '#784A32', plankEdge: '#402418', grain: '#573632' },
  },
};

const RAIL_INK = {
  light: {
    outer: '#6B411E',
    body: '#DFAB6C',
    highlight: '#F6D7A6',
    groove: '#B37B3E',
    grooveInner: '#96612B',
    peg: '#F3D09B',
    pegShade: '#7A4C24',
    unreachedOuter: '#8F7354',
    unreachedBody: '#EBDAC3',
    unreachedDash: '#9A7D5B',
  },
  dark: {
    outer: '#26180D',
    body: '#8F6543',
    highlight: '#BA8F64',
    groove: '#5E3F27',
    grooveInner: '#472E1B',
    peg: '#C79B6E',
    pegShade: '#362112',
    unreachedOuter: '#5E4B3A',
    unreachedBody: '#3C3026',
    unreachedDash: '#9C8465',
  },
};

interface SampledPoint extends MapPoint {
  stage: number;
  tx: number;
  ty: number;
}

/** Catmull-Rom spline through all marble pockets with unit tangents for peg placement. */
function sampleRun(nodes: readonly MapPoint[]): SampledPoint[] {
  if (nodes.length === 0) return [];
  const first = nodes[0];
  const entry: MapPoint = { x: first.x + (first.x < 320 ? -36 : 36), y: -36 };
  const pts = [entry, entry, ...nodes, nodes[nodes.length - 1]];
  const out: SampledPoint[] = [];

  for (let i = 1; i < pts.length - 2; i++) {
    const [a, b, c, d] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    const steps = 26;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const evalC = (q0: number, q1: number, q2: number, q3: number) =>
        0.5 *
        (2 * q1 +
          (q2 - q0) * t +
          (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t +
          (3 * q1 - q0 - 3 * q2 + q3) * t * t * t);
      const derivC = (q0: number, q1: number, q2: number, q3: number) =>
        0.5 *
        (q2 -
          q0 +
          2 * (2 * q0 - 5 * q1 + 4 * q2 - q3) * t +
          3 * (3 * q1 - q0 - 3 * q2 + q3) * t * t);
      const dx = derivC(a.x, b.x, c.x, d.x);
      const dy = derivC(a.y, b.y, c.y, d.y);
      const len = Math.hypot(dx, dy) || 1;
      out.push({
        x: evalC(a.x, b.x, c.x, d.x),
        y: evalC(a.y, b.y, c.y, d.y),
        stage: i - 1 + t,
        tx: dx / len,
        ty: dy / len,
      });
    }
  }
  const last = nodes[nodes.length - 1];
  const prev = out[out.length - 1] ?? { tx: 0, ty: 1 };
  out.push({ x: last.x, y: last.y, stage: nodes.length, tx: prev.tx, ty: prev.ty });
  return out;
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  pts: readonly MapPoint[],
  width: number,
  color: string,
  dash?: number[]
): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

function drawWoodenPeg(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, dark: boolean): void {
  const ink = RAIL_INK[dark ? 'dark' : 'light'];
  ctx.save();
  // Drop shadow on wood board
  ctx.fillStyle = ink.pegShade;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fill();
  // Turned wood peg head
  ctx.fillStyle = ink.peg;
  ctx.strokeStyle = ink.outer;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Top dowel glint
  ctx.fillStyle = ink.highlight;
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWorldProp(
  ctx: CanvasRenderingContext2D,
  world: RollWorldId,
  x: number,
  y: number,
  scale: number,
  variant: number,
  dark: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const outline = dark ? '#241911' : '#5A3A20';

  switch (world) {
    case 'sky': {
      if (variant % 2 === 1) {
        // Painted toy hot-air balloon
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, 12);
        ctx.lineTo(-4, 21);
        ctx.moveTo(6, 12);
        ctx.lineTo(4, 21);
        ctx.stroke();
        ctx.fillStyle = dark ? '#8C623D' : '#D89E5E';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-7, 20, 14, 10, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#498BA3' : '#4DBAE0';
        ctx.beginPath();
        ctx.arc(0, -4, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#C48A3B' : '#FFC928';
        ctx.beginPath();
        ctx.ellipse(0, -4, 7.5, 16.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Clean single-outline fluffy cloud (zero overlapping interior lines)
        ctx.fillStyle = dark ? '#4F617A' : '#FFFAF0';
        ctx.strokeStyle = dark ? '#263447' : '#6A9BB3';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-22, 13);
        ctx.lineTo(22, 13);
        ctx.bezierCurveTo(32, 13, 33, -2, 22, -4);
        ctx.bezierCurveTo(21, -18, 2, -22, -5, -11);
        ctx.bezierCurveTo(-15, -17, -27, -9, -24, 1);
        ctx.bezierCurveTo(-32, 2, -31, 13, -22, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'candy': {
      if (variant % 2 === 1) {
        // Frosted sprinkle donut
        ctx.fillStyle = dark ? '#9E6E42' : '#E8B16C';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#A64D73' : '#FF86B8';
        ctx.beginPath();
        ctx.arc(0, -1, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark ? '#3D2738' : '#FBE3EE';
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = dark ? '#F5DCE6' : '#FFFDF4';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-10, -7);
        ctx.lineTo(-6, -10);
        ctx.moveTo(7, -10);
        ctx.lineTo(11, -6);
        ctx.moveTo(8, 8);
        ctx.lineTo(11, 5);
        ctx.stroke();
      } else {
        // Big swirled lollipop with wooden stick
        ctx.strokeStyle = dark ? '#8C623D' : '#C99668';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(0, 38);
        ctx.stroke();
        ctx.fillStyle = dark ? '#A64D73' : '#FF86B8';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, -4, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = dark ? '#F5DCE6' : '#FFFDF4';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(0, -4, 12, 0.25, Math.PI * 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -4, 5.5, Math.PI * 0.4, Math.PI * 1.6);
        ctx.stroke();
      }
      break;
    }
    case 'ocean': {
      // Toy sailboat on waves
      ctx.fillStyle = dark ? '#9E6E42' : '#DDA264';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-20, 4);
      ctx.lineTo(20, 4);
      ctx.lineTo(13, 16);
      ctx.lineTo(-13, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dark ? '#C7B8A1' : '#FFFAF0';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(16, 1);
      ctx.lineTo(0, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dark ? '#B85A4A' : '#EF6A5B';
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.lineTo(-14, 1);
      ctx.lineTo(-2, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'galaxy': {
      // Ringed planet
      ctx.fillStyle = dark ? '#7E65B8' : '#A48BE8';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = dark ? '#D4A84E' : '#FFC928';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 25, 7, -0.35, 0.15, Math.PI - 0.15);
      ctx.stroke();
      break;
    }
    case 'frost': {
      // Snow-capped crystal peak
      ctx.fillStyle = dark ? '#456D87' : '#8AD0EB';
      ctx.strokeStyle = dark ? '#1E3342' : '#2C6C8A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-24, 20);
      ctx.lineTo(0, -22);
      ctx.lineTo(24, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dark ? '#C5DCE8' : '#FFFAF0';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(-9, -6);
      ctx.lineTo(-2, -9);
      ctx.lineTo(2, -5);
      ctx.lineTo(9, -6);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lava': {
      // Friendly toy volcano with warm magma puff
      ctx.fillStyle = dark ? '#6B4842' : '#8F6258';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-24, 20);
      ctx.lineTo(-10, -10);
      ctx.lineTo(10, -10);
      ctx.lineTo(24, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = dark ? '#D96B27' : '#FF823A';
      ctx.beginPath();
      ctx.arc(0, -12, 9, Math.PI, 0);
      ctx.lineTo(6, -5);
      ctx.lineTo(0, -8);
      ctx.lineTo(-6, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/** Paints the full wooden marble-run map: 6 themed boards, world props, grooved rails & pegs. */
export function paintRollMap(canvas: HTMLCanvasElement, scene: RollMapScene): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;

  const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // 1. Paint each world board band with subtle horizontal toybox paneling + wooden divider plank
  scene.bands.forEach((band, idx) => {
    const pal = BAND_COLORS[band.world][scene.dark ? 'dark' : 'light'];
    const grad = ctx.createLinearGradient(0, band.top, 0, band.top + band.height);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(1, pal.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, band.top, w, band.height + 2);

    // Subtle inlaid wooden board slat lines (gentle rhythm, never a cluttered grid)
    ctx.strokeStyle = pal.grain;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;
    for (let sy = band.top + 88; sy < band.top + band.height - 20; sy += 136) {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Carved wooden shelf divider between world bands
    if (idx > 0) {
      ctx.fillStyle = pal.plank;
      ctx.fillRect(0, band.top - 7, w, 14);
      ctx.fillStyle = pal.plankEdge;
      ctx.fillRect(0, band.top - 7, w, 2.5);
      ctx.fillRect(0, band.top + 5, w, 2.5);
    }

    // World scenery props placed gracefully in the open spaces away from nodes & world sign
    const bandNodes = scene.nodes.slice(idx * 4, idx * 4 + 4);
    bandNodes.forEach((node, nIdx) => {
      const onLeft = node.x < w * 0.5;
      const propX = onLeft
        ? Math.min(w - 52, node.x + Math.max(132, Math.min(260, w * 0.34)))
        : Math.max(52, node.x - Math.max(132, Math.min(260, w * 0.34)));
      const propY = node.y + (nIdx % 2 === 0 ? -12 : 14);
      drawWorldProp(ctx, band.world, propX, propY, nIdx % 2 === 0 ? 1.05 : 0.92, idx + nIdx, scene.dark);
    });

    // On wider screens (tablet/desktop), dress the outer left & right flanks cleanly
    if (w > 960) {
      const flankInset = Math.max(76, (w - 900) * 0.5 - 32);
      drawWorldProp(ctx, band.world, flankInset, band.top + band.height * 0.36, 1.12, idx, scene.dark);
      drawWorldProp(ctx, band.world, w - flankInset, band.top + band.height * 0.68, 1.08, idx + 1, scene.dark);
    }
  });

  // 2. Paint the continuous grooved wooden marble-run rail through all 24 pockets
  const pts = sampleRun(scene.nodes);
  if (pts.length < 2) return;

  const rail = RAIL_INK[scene.dark ? 'dark' : 'light'];
  const reachedPts = pts.filter((p) => p.stage <= scene.reached);
  const aheadPts = pts.filter((p) => p.stage >= scene.reached);

  // Unreached track ahead: unvarnished grooved channel + dotted marble guide line
  if (aheadPts.length >= 2) {
    strokePolyline(ctx, aheadPts, 34, rail.unreachedOuter);
    strokePolyline(ctx, aheadPts, 28, rail.unreachedBody);
    strokePolyline(ctx, aheadPts, 6, rail.unreachedDash, [2, 16]);
  }

  // Reached track: warm varnished wooden marble chute with recessed center groove & bevel highlight
  if (reachedPts.length >= 2) {
    // Ground drop shadow under chute
    ctx.save();
    ctx.translate(0, 4);
    strokePolyline(ctx, reachedPts, 38, scene.dark ? 'rgba(10,6,3,0.42)' : 'rgba(90,51,20,0.18)');
    ctx.restore();

    // Outer dark carved wood rim
    strokePolyline(ctx, reachedPts, 38, rail.outer);
    // Raised maple/walnut rail shoulders
    strokePolyline(ctx, reachedPts, 32, rail.body);
    // Subtle sunlit bevel on upper shoulder
    ctx.save();
    ctx.translate(-1, -1.5);
    strokePolyline(ctx, reachedPts, 28, rail.highlight);
    ctx.restore();
    // Recessed wooden marble groove channel
    strokePolyline(ctx, reachedPts, 18, rail.groove);
    strokePolyline(ctx, reachedPts, 10, rail.grooveInner);

    // Turned wooden pegs guarding the outer rail shoulders every ~78px (staying clear of node cups)
    let walked = 24;
    let side = 1;
    for (let i = 1; i < reachedPts.length; i++) {
      const a = reachedPts[i - 1];
      const b = reachedPts[i];
      walked += Math.hypot(b.x - a.x, b.y - a.y);
      if (walked < 76) continue;
      const nearNode = scene.nodes.some((n) => Math.hypot(n.x - b.x, n.y - b.y) < 68);
      if (nearNode) continue;
      walked = 0;
      side = -side;
      // Perpendicular normal to the track
      const nx = -b.ty * side;
      const ny = b.tx * side;
      drawWoodenPeg(ctx, b.x + nx * 24, b.y + ny * 24, 6.2, scene.dark);
    }
  }
}
