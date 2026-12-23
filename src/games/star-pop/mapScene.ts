import type { StarPopWorldId } from './types';

interface ChartBand {
  world: StarPopWorldId;
  top: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

export interface StarChartScene {
  bands: ChartBand[];
  /** Cockpit dial centers, stage 1..20, in the same coordinates as the bands. */
  dials: Point[];
  /** Highest unlocked stage (1..20); flight trajectory is lit up to here. */
  reached: number;
  dark: boolean;
}

interface BandPalette {
  top: string;
  bottom: string;
  edge: string;
  orbit: string;
  star: string;
  starAlt: string;
}

const MAX_PIXELS = 9_000_000;

const CHART_PALETTES: Record<StarPopWorldId, { light: BandPalette; dark: BandPalette }> = {
  cloudy: {
    light: {
      top: '#DCEEFF',
      bottom: '#C9E3FC',
      edge: '#7EA5CE',
      orbit: 'rgba(29, 39, 80, 0.1)',
      star: '#F7B32B',
      starAlt: '#FFFFFF',
    },
    dark: {
      top: '#172745',
      bottom: '#1E3359',
      edge: '#3D5787',
      orbit: 'rgba(183, 191, 224, 0.14)',
      star: '#FFC65C',
      starAlt: '#A8F0FF',
    },
  },
  candy: {
    light: {
      top: '#FDE8F2',
      bottom: '#F8D4E6',
      edge: '#C27E9F',
      orbit: 'rgba(122, 29, 67, 0.1)',
      star: '#F7B32B',
      starAlt: '#FFFFFF',
    },
    dark: {
      top: '#2A1B3D',
      bottom: '#38224E',
      edge: '#6F498C',
      orbit: 'rgba(232, 191, 232, 0.14)',
      star: '#FFC65C',
      starAlt: '#FFB3D9',
    },
  },
  bubble: {
    light: {
      top: '#D8F5F5',
      bottom: '#C1ECEE',
      edge: '#5B9FA8',
      orbit: 'rgba(18, 78, 102, 0.1)',
      star: '#F7B32B',
      starAlt: '#FFFFFF',
    },
    dark: {
      top: '#132C3E',
      bottom: '#183C52',
      edge: '#3E728A',
      orbit: 'rgba(168, 240, 255, 0.14)',
      star: '#FFC65C',
      starAlt: '#72EFDD',
    },
  },
  galaxy: {
    light: {
      top: '#E0E8FA',
      bottom: '#CDD9F5',
      edge: '#6F7BA6',
      orbit: 'rgba(29, 39, 80, 0.12)',
      star: '#F7B32B',
      starAlt: '#FFFFFF',
    },
    dark: {
      top: '#151B3A',
      bottom: '#1E2754',
      edge: '#4B5A94',
      orbit: 'rgba(183, 191, 224, 0.16)',
      star: '#FFC65C',
      starAlt: '#B7BFE0',
    },
  },
  cosmos: {
    light: {
      top: '#E6E4FA',
      bottom: '#D4D3F5',
      edge: '#7A74B3',
      orbit: 'rgba(46, 36, 99, 0.11)',
      star: '#F7B32B',
      starAlt: '#FFFFFF',
    },
    dark: {
      top: '#171A3D',
      bottom: '#242354',
      edge: '#595599',
      orbit: 'rgba(114, 239, 221, 0.15)',
      star: '#72EFDD',
      starAlt: '#FFC65C',
    },
  },
};

const ROUTE_INK = {
  light: {
    lit: '#C7352B',
    litRim: '#FFFFFF',
    chevron: '#FFF8EC',
    ahead: '#6F7BA6',
    aheadRim: '#FFFFFF',
  },
  dark: {
    lit: '#FF8A73',
    litRim: '#141A33',
    chevron: '#33100A',
    ahead: '#7C88B8',
    aheadRim: '#141A33',
  },
};

function traceHorizon(ctx: CanvasRenderingContext2D, w: number, y: number, phase: number): void {
  ctx.moveTo(-12, y + Math.sin(phase) * 8);
  for (let x = 0; x <= w + 24; x += 24) {
    ctx.lineTo(x, y + Math.sin(x / 86 + phase) * 8 + Math.cos(x / 39 + phase) * 3);
  }
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawOrbitArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle dial tick marks on the orbital compass ring
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const inner = radius - (i % 3 === 0 ? 7 : 4);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  x: number,
  y: number,
  size: number,
  dark: boolean,
  variant: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 60;
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (world === 'cloudy') {
    if (variant % 2 === 0) {
      const puffs: Array<[number, number, number]> = [
        [-18, 6, 15],
        [18, 6, 15],
        [0, -5, 20],
      ];
      ctx.strokeStyle = dark ? '#7EA5E0' : '#4C76A8';
      ctx.lineWidth = 6;
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = dark ? '#354F7D' : '#FFFFFF';
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Warm sun or crescent moon emblem
      ctx.fillStyle = dark ? '#FFC65C' : '#F7B32B';
      ctx.strokeStyle = dark ? '#8C5B0A' : '#8C5B0A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 21, Math.sin(a) * 21);
        ctx.lineTo(Math.cos(a) * 27, Math.sin(a) * 27);
        ctx.stroke();
      }
    }
  } else if (world === 'candy') {
    if (variant % 2 === 0) {
      // Striped frosted candy planet
      ctx.fillStyle = dark ? '#B85483' : '#FF8FAB';
      ctx.strokeStyle = dark ? '#F2B8D4' : '#8C2150';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFF3B0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.quadraticCurveTo(0, -10, 14, -5);
      ctx.moveTo(-15, 6);
      ctx.quadraticCurveTo(0, 11, 15, 6);
      ctx.stroke();
      ctx.strokeStyle = dark ? '#FFC65C' : '#F7B32B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 8, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Wrapped candy sweet
      ctx.fillStyle = dark ? '#D4669B' : '#FF7EB6';
      ctx.strokeStyle = dark ? '#FFD6EC' : '#8C2150';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-27, -11);
      ctx.lineTo(-27, 11);
      ctx.closePath();
      ctx.moveTo(14, 0);
      ctx.lineTo(27, -11);
      ctx.lineTo(27, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFF3B0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7, -9);
      ctx.quadraticCurveTo(0, -3, 7, -9);
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(0, 5, 10, 0);
      ctx.moveTo(-7, 9);
      ctx.quadraticCurveTo(0, 13, 7, 9);
      ctx.stroke();
    }
  } else if (world === 'bubble') {
    if (variant % 2 === 0) {
      // Glossy nebula bubble trio
      const bubbles: Array<[number, number, number]> = [
        [-6, 4, 17],
        [15, -10, 9.5],
        [14, 14, 6.5],
      ];
      for (const [bx, by, br] of bubbles) {
        ctx.fillStyle = dark ? 'rgba(100, 223, 223, 0.25)' : 'rgba(100, 223, 223, 0.45)';
        ctx.strokeStyle = dark ? '#72EFDD' : '#157D94';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.62, Math.PI * 1.1, Math.PI * 1.55);
        ctx.stroke();
      }
    } else {
      // Chunky five-point space starfish
      ctx.fillStyle = dark ? '#E88B2E' : '#FF9F1C';
      ctx.strokeStyle = dark ? '#FFD49E' : '#8F4500';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 22 : 10.5;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (world === 'galaxy') {
    // Ringed planet + moon
    ctx.strokeStyle = dark ? '#FFC65C' : '#E09A1B';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 32, 9, -0.32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = dark ? '#4D7CFE' : '#5882F5';
    ctx.strokeStyle = dark ? '#B7C8FF' : '#1D2750';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? '#FFC65C' : '#F7B32B';
    ctx.strokeStyle = dark ? '#1D2750' : '#7F4F00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(24, -18, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Faceted crystal prism
    ctx.fillStyle = dark ? '#5DD3C8' : '#72EFDD';
    ctx.strokeStyle = dark ? '#C7FAF3' : '#1D2750';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 25);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 22);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function buildFlightCurve(dials: readonly Point[], start: Point): Array<Point & { stage: number }> {
  if (!dials.length) return [];
  const p = [start, start, ...dials, dials[dials.length - 1]];
  const out: Array<Point & { stage: number }> = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const at = (q0: number, q1: number, q2: number, q3: number) =>
        0.5 *
        (2 * q1 +
          (q2 - q0) * t +
          (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t +
          (3 * q1 - q0 - 3 * q2 + q3) * t * t * t);
      out.push({ x: at(a.x, b.x, c.x, d.x), y: at(a.y, b.y, c.y, d.y), stage: i - 1 + t });
    }
  }
  const last = dials[dials.length - 1];
  out.push({ x: last.x, y: last.y, stage: dials.length });
  return out;
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  width: number,
  color: string
): void {
  if (points.length < 2) return;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  points.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
  ctx.stroke();
}

function paintFlightRoute(ctx: CanvasRenderingContext2D, scene: StarChartScene): void {
  if (!scene.dials.length) return;
  const ink = ROUTE_INK[scene.dark ? 'dark' : 'light'];
  const first = scene.dials[0];
  const points = buildFlightCurve(scene.dials, { x: first.x + 56, y: -28 });
  const lit = points.filter((pt) => pt.stage <= scene.reached);
  const ahead = points.filter((pt) => pt.stage >= scene.reached);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ahead of unlocked stage: crisp dotted radar flight track
  ctx.setLineDash([2, 18]);
  strokePolyline(ctx, ahead, 11, ink.aheadRim);
  strokePolyline(ctx, ahead, 6.5, ink.ahead);
  ctx.setLineDash([]);

  // Reached trajectory: bold aviation flight ribbon
  strokePolyline(ctx, lit, 14, ink.litRim);
  strokePolyline(ctx, lit, 9, ink.lit);

  // Directional flight chevrons along the reached trajectory
  ctx.strokeStyle = ink.chevron;
  ctx.lineWidth = 2.4;
  let walked = 0;
  for (let i = 1; i < lit.length; i++) {
    const a = lit[i - 1];
    const b = lit[i];
    walked += Math.hypot(b.x - a.x, b.y - a.y);
    if (walked < 46) continue;
    walked = 0;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-4.5, -4);
    ctx.lineTo(2.5, 0);
    ctx.lineTo(-4.5, 4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function paintBandDecor(
  ctx: CanvasRenderingContext2D,
  band: ChartBand,
  index: number,
  w: number,
  dark: boolean
): void {
  const pal = CHART_PALETTES[band.world][dark ? 'dark' : 'light'];

  // Subtle compass orbital ring anchored off-center in each sector
  const orbitX = index % 2 === 0 ? w * 0.78 : w * 0.22;
  const orbitY = band.top + band.height * 0.52;
  drawOrbitArc(ctx, orbitX, orbitY, Math.min(180, w * 0.34), pal.orbit);

  // Twinkling chart stars
  const starCount = Math.max(8, Math.floor(w / 75));
  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 157 + index * 73 + 38) % Math.max(120, w - 40)) + 20;
    const sy = band.top + 82 + ((i * 193 + index * 47) % Math.max(120, band.height - 130));
    if (i % 3 === 0) {
      drawFourPointStar(ctx, sx, sy, 5.5 + (i % 2) * 2, pal.star);
    } else {
      ctx.fillStyle = i % 2 === 0 ? pal.starAlt : pal.star;
      ctx.globalAlpha = dark ? 0.72 : 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Painted world props tucked cleanly in opposite margins from the zig-zag nodes
  const bandCenter = w * 0.5;
  const bandSpan = Math.min(w, 860);
  const leftEdge = bandCenter - bandSpan * 0.5;
  const rightEdge = bandCenter + bandSpan * 0.5;
  const propSize = Math.min(72, Math.max(48, bandSpan * 0.13));

  const anchors: Array<[number, number, number]> = [
    [rightEdge - bandSpan * 0.14, band.top + band.height * 0.23, 0],
    [leftEdge + bandSpan * 0.14, band.top + band.height * 0.45, 1],
    [rightEdge - bandSpan * 0.14, band.top + band.height * 0.67, 2],
    [leftEdge + bandSpan * 0.14, band.top + band.height * 0.87, 3],
  ];

  anchors.forEach(([px, py, v]) => {
    drawProp(ctx, band.world, px, py, propSize, dark, v + index);
  });

  // Extra outer props on wide tablets/desktops so margins feel illustrated, not bare
  if (leftEdge > 110) {
    drawProp(ctx, band.world, leftEdge * 0.5, band.top + band.height * 0.32, propSize * 1.1, dark, index);
    drawProp(
      ctx,
      band.world,
      w - leftEdge * 0.5,
      band.top + band.height * 0.72,
      propSize * 1.15,
      dark,
      index + 1
    );
  }
}

/** Paints the full 5-world Star Pop planetarium/observatory chart behind the cockpit dials. */
export function paintStarChart(canvas: HTMLCanvasElement, scene: StarChartScene): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;

  const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  scene.bands.forEach((band, i) => {
    const pal = CHART_PALETTES[band.world][scene.dark ? 'dark' : 'light'];
    const top = i ? band.top : -40;
    const region = (offset: number) => {
      ctx.beginPath();
      traceHorizon(ctx, w, top + offset, i * 1.9);
      ctx.lineTo(w + 24, band.top + band.height + 36);
      ctx.lineTo(-12, band.top + band.height + 36);
      ctx.closePath();
    };

    if (i > 0) {
      ctx.fillStyle = pal.edge;
      region(-5);
      ctx.fill();
    }

    ctx.save();
    region(0);
    ctx.clip();
    const grad = ctx.createLinearGradient(0, band.top, 0, band.top + band.height);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(1, pal.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, top - 16, w, band.height + 72);
    paintBandDecor(ctx, band, i, w, scene.dark);
    ctx.restore();
  });

  paintFlightRoute(ctx, scene);
}
