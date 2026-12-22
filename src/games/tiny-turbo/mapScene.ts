import type { TurboWorldId } from './types';

export interface CircuitBand {
  world: TurboWorldId;
  top: number;
  height: number;
}

export interface CircuitPoint {
  x: number;
  y: number;
}

export interface CircuitScene {
  bands: CircuitBand[];
  /** Stage roundel centres in stage order (1..16), in pixels relative to the circuit container. */
  nodes: CircuitPoint[];
  /** Highest unlocked stage (1..16). Track is painted as raced asphalt up to here. */
  reached: number;
  dark: boolean;
}

const MAX_PIXELS = 9_000_000;

interface WorldPaint {
  base: string;
  stripe: string;
  border: string;
  accentA: string;
  accentB: string;
  accentC: string;
}

const WORLD_GROUND: Record<TurboWorldId, { light: WorldPaint; dark: WorldPaint }> = {
  sunny: {
    light: {
      base: '#CBE7A8',
      stripe: '#BEDE96',
      border: '#5E8A42',
      accentA: '#54A245',
      accentB: '#D93832',
      accentC: '#FFC72C',
    },
    dark: {
      base: '#213426',
      stripe: '#283F2E',
      border: '#527358',
      accentA: '#3D7644',
      accentB: '#E06860',
      accentC: '#FFD35C',
    },
  },
  beach: {
    light: {
      base: '#BCEBE9',
      stripe: '#A8E2DF',
      border: '#3C8C90',
      accentA: '#F5D68E',
      accentB: '#2BA7C9',
      accentC: '#FF8A4C',
    },
    dark: {
      base: '#1B343D',
      stripe: '#22404A',
      border: '#4E7D8B',
      accentA: '#706041',
      accentB: '#49A3BD',
      accentC: '#FF9F6B',
    },
  },
  candy: {
    light: {
      base: '#F7D7E5',
      stripe: '#F2C5D9',
      border: '#A8587D',
      accentA: '#FF7EB6',
      accentB: '#FFF5FA',
      accentC: '#83D8F5',
    },
    dark: {
      base: '#382234',
      stripe: '#442A3F',
      border: '#8E587D',
      accentA: '#D96A9B',
      accentB: '#E8D5E2',
      accentC: '#6AB8D4',
    },
  },
  neon: {
    light: {
      base: '#302A5C',
      stripe: '#3A326E',
      border: '#7265B8',
      accentA: '#5CF2FF',
      accentB: '#FF6BD6',
      accentC: '#FFD35C',
    },
    dark: {
      base: '#1B1836',
      stripe: '#231F44',
      border: '#6A5EA8',
      accentA: '#5CF2FF',
      accentB: '#FF6BD6',
      accentC: '#FFD35C',
    },
  },
};

interface TrackStyle {
  asphalt: string;
  asphaltRim: string;
  curbA: string;
  curbB: string;
  dash: string;
  aheadRoad: string;
  aheadRim: string;
  aheadDash: string;
}

const TRACK_STYLE: Record<'light' | 'dark', TrackStyle> = {
  light: {
    asphalt: '#464C57',
    asphaltRim: '#22262B',
    curbA: '#C62F2F',
    curbB: '#FFFFFF',
    dash: '#FFC72C',
    aheadRoad: '#D8D9D1',
    aheadRim: '#7A818A',
    aheadDash: '#636A73',
  },
  dark: {
    asphalt: '#3A404B',
    asphaltRim: '#16191D',
    curbA: '#FF8378',
    curbB: '#E8EAEF',
    dash: '#FFD35C',
    aheadRoad: '#2D323A',
    aheadRim: '#6B7480',
    aheadDash: '#9DA6B2',
  },
};

function catmullPoints(nodes: readonly CircuitPoint[], start: CircuitPoint): Array<CircuitPoint & { stage: number }> {
  if (!nodes.length) return [];
  const pts = [start, start, ...nodes, nodes[nodes.length - 1]];
  const out: Array<CircuitPoint & { stage: number }> = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const evalAxis = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push({ x: evalAxis(p0.x, p1.x, p2.x, p3.x), y: evalAxis(p0.y, p1.y, p2.y, p3.y), stage: i - 1 + t });
    }
  }
  const last = nodes[nodes.length - 1];
  out.push({ x: last.x, y: last.y, stage: nodes.length });
  return out;
}

function strokePolyline(ctx: CanvasRenderingContext2D, pts: readonly CircuitPoint[]): void {
  if (pts.length < 2) return;
  ctx.beginPath();
  pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();
}

function paintCheckeredDivider(ctx: CanvasRenderingContext2D, w: number, y: number, dark: boolean): void {
  const cell = 12;
  const rows = 2;
  const a = dark ? '#22262B' : '#22262B';
  const b = dark ? '#C8CED6' : '#FFFFFF';
  for (let r = 0; r < rows; r++) {
    for (let x = 0; x < w + cell; x += cell) {
      const col = Math.floor(x / cell);
      ctx.fillStyle = (col + r) % 2 === 0 ? a : b;
      ctx.fillRect(x, y - cell + r * cell, cell, cell);
    }
  }
  ctx.fillStyle = dark ? '#565E69' : '#22262B';
  ctx.fillRect(0, y - cell - 2, w, 2);
  ctx.fillRect(0, y + cell, w, 2);
}

function paintWorldTerrain(ctx: CanvasRenderingContext2D, band: CircuitBand, w: number, dark: boolean): void {
  const pal = WORLD_GROUND[band.world][dark ? 'dark' : 'light'];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, band.top, w, band.height);
  ctx.clip();

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, band.top, w, band.height);

  // Subtle mowed-turf / shore-swell / wafer-stripe bands so each world reads unmistakably
  ctx.fillStyle = pal.stripe;
  if (band.world === 'sunny') {
    for (let x = -band.height; x < w + band.height; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, band.top);
      ctx.lineTo(x + 30, band.top);
      ctx.lineTo(x + 30 - 90, band.top + band.height);
      ctx.lineTo(x - 90, band.top + band.height);
      ctx.closePath();
      ctx.fill();
    }
  } else if (band.world === 'beach') {
    ctx.strokeStyle = pal.stripe;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    for (let y = band.top + 48; y < band.top + band.height; y += 64) {
      ctx.beginPath();
      for (let x = -20; x <= w + 40; x += 40) {
        const wy = y + Math.sin(x * 0.032 + y * 0.02) * 10;
        if (x === -20) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else if (band.world === 'candy') {
    for (let y = band.top + 36; y < band.top + band.height; y += 72) {
      for (let x = 28; x < w; x += 88) {
        const offset = Math.floor(y / 72) % 2 === 0 ? 0 : 44;
        ctx.beginPath();
        ctx.arc(x + offset, y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Neon galaxy starfield
    ctx.fillStyle = pal.accentC;
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 41) % 997) / 997 * w;
      const sy = band.top + (((i * 313 + 17) % 991) / 991) * band.height;
      const r = i % 5 === 0 ? 2.4 : 1.4;
      ctx.globalAlpha = i % 3 === 0 ? 0.85 : 0.45;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Trackside world props parked cleanly near the outer margins
  const propsY = [0.24, 0.56, 0.82];
  const marginX = Math.max(36, Math.min(92, w * 0.1));
  propsY.forEach((ratio, idx) => {
    const py = band.top + band.height * ratio;
    const px = idx % 2 === 0 ? marginX : w - marginX;
    paintTracksideProp(ctx, band.world, px, py, pal, dark);
  });

  ctx.restore();
}

function paintTracksideProp(
  ctx: CanvasRenderingContext2D,
  world: TurboWorldId,
  x: number,
  y: number,
  pal: WorldPaint,
  dark: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  const stroke = dark ? '#12151A' : '#22262B';
  ctx.lineWidth = 2.4;

  if (world === 'sunny') {
    // Chunky trackside tree + racing tire stack
    ctx.fillStyle = pal.accentA;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, -10, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accentB;
    ctx.beginPath();
    ctx.arc(16, 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (world === 'beach') {
    // Sun umbrella top-down
    ctx.fillStyle = pal.accentA;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.accentC;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 20, i * (Math.PI / 2), i * (Math.PI / 2) + Math.PI / 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (world === 'candy') {
    // Swirl lollipop disc
    ctx.fillStyle = pal.accentA;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.accentB;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 1.6);
    ctx.stroke();
  } else {
    // Ringed cosmic planet
    ctx.fillStyle = '#5B42B8';
    ctx.strokeStyle = pal.accentA;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.accentB;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 7, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintCircuitTrack(ctx: CanvasRenderingContext2D, scene: CircuitScene): void {
  if (!scene.nodes.length) return;
  const style = TRACK_STYLE[scene.dark ? 'dark' : 'light'];
  const first = scene.nodes[0];
  const points = catmullPoints(scene.nodes, { x: first.x, y: -36 });
  const raced = points.filter((p) => p.stage <= scene.reached);
  const ahead = points.filter((p) => p.stage >= scene.reached);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ahead portion: blueprint gravel circuit track
  if (ahead.length > 1) {
    ctx.strokeStyle = style.aheadRim;
    ctx.lineWidth = 34;
    strokePolyline(ctx, ahead);

    ctx.strokeStyle = style.aheadRoad;
    ctx.lineWidth = 28;
    strokePolyline(ctx, ahead);

    ctx.setLineDash([8, 14]);
    ctx.strokeStyle = style.aheadDash;
    ctx.lineWidth = 4;
    strokePolyline(ctx, ahead);
    ctx.setLineDash([]);
  }

  // Unlocked portion: real curbed asphalt speedway
  if (raced.length > 1) {
    // Outer dark rim
    ctx.strokeStyle = style.asphaltRim;
    ctx.lineWidth = 44;
    strokePolyline(ctx, raced);

    // Red & white painted race curbs
    ctx.strokeStyle = style.curbA;
    ctx.lineWidth = 38;
    strokePolyline(ctx, raced);

    ctx.setLineDash([14, 14]);
    ctx.strokeStyle = style.curbB;
    ctx.lineWidth = 38;
    strokePolyline(ctx, raced);
    ctx.setLineDash([]);

    // Charcoal tarmac road bed
    ctx.strokeStyle = style.asphalt;
    ctx.lineWidth = 28;
    strokePolyline(ctx, raced);

    // Gold racing centerline
    ctx.setLineDash([12, 14]);
    ctx.strokeStyle = style.dash;
    ctx.lineWidth = 4;
    strokePolyline(ctx, raced);
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/** Paints the full 4-world paddock circuit map in one crisp canvas draw. */
export function paintCircuitMap(canvas: HTMLCanvasElement, scene: CircuitScene): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;

  const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  scene.bands.forEach((band) => paintWorldTerrain(ctx, band, w, scene.dark));
  scene.bands.forEach((band, i) => {
    if (i > 0) paintCheckeredDivider(ctx, w, band.top, scene.dark);
  });
  paintCircuitTrack(ctx, scene);
}
