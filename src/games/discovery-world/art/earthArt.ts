import type { EarthSeason } from '../scenes/solarSystemLogic';

type Ctx = CanvasRenderingContext2D;
type LonLat = readonly [number, number];

/** Coastlines in degrees, simplified until a small child can still name them. */
const LANDS: ReadonlyArray<readonly LonLat[]> = [
  // North America
  [[-166, 66], [-150, 71], [-125, 71], [-95, 73], [-80, 74], [-64, 60], [-55, 51], [-66, 44], [-76, 36], [-81, 30], [-80, 25], [-85, 30], [-97, 28], [-97, 19], [-88, 21], [-88, 15], [-79, 8], [-92, 14], [-106, 21], [-116, 31], [-125, 41], [-125, 49], [-136, 58], [-152, 59], [-166, 54]],
  // Greenland
  [[-56, 82], [-24, 82], [-20, 72], [-42, 59], [-54, 67], [-70, 77]],
  // South America
  [[-79, 9], [-62, 11], [-50, 1], [-34, -6], [-39, -18], [-48, -28], [-58, -38], [-66, -47], [-68, -56], [-75, -50], [-72, -32], [-70, -18], [-82, -5]],
  // Africa
  [[-17, 15], [-16, 25], [-6, 36], [11, 38], [20, 32], [34, 31], [43, 12], [52, 12], [40, -5], [40, -17], [33, -28], [25, -35], [17, -34], [11, -16], [9, 4], [-8, 4]],
  // Europe and Asia
  [[-10, 36], [-9, 44], [-1, 48], [8, 54], [5, 61], [14, 69], [28, 72], [45, 68], [70, 74], [105, 78], [140, 74], [170, 70], [179, 66], [163, 60], [157, 51], [140, 54], [135, 43], [127, 35], [121, 39], [122, 29], [109, 20], [108, 10], [102, 1], [98, 14], [90, 22], [80, 14], [77, 7], [72, 19], [66, 25], [57, 26], [49, 30], [59, 21], [44, 12], [35, 29], [36, 37], [26, 37], [22, 37], [16, 41], [8, 44], [0, 39]],
  // Australia
  [[113, -22], [122, -17], [131, -11], [142, -11], [147, -19], [154, -27], [150, -38], [140, -38], [130, -32], [116, -35]],
  // Nusantara, a little larger than life
  [[94, 6], [100, 4], [107, -5], [103, -5]],
  [[106, -6], [115, -7.5], [115, -9.5], [106, -8.5]],
  [[109, 3], [117, 7], [118, -1], [114, -4], [109, -1]],
  [[119, 1], [125, 2], [123, -2], [121, -5], [119, -4]],
  [[131, 0], [141, -2], [151, -9], [143, -9], [135, -4]],
  // Britain, Japan, Madagascar, New Zealand, Philippines
  [[-6, 58], [0, 54], [1, 51], [-5, 50]],
  [[131, 32], [141, 38], [145, 44], [140, 43], [135, 36]],
  [[44, -16], [50, -14], [47, -25], [43, -23]],
  [[166, -46], [173, -35], [178, -38], [171, -45]],
  [[120, 18], [125, 11], [122, 7]],
];

const DRY: ReadonlyArray<readonly [lon: number, lat: number, rx: number, ry: number]> = [
  [10, 23, 26, 7], [48, 24, 9, 7], [88, 42, 20, 5], [132, -25, 13, 6], [-110, 34, 9, 6], [21, -24, 6, 5],
];

interface SeasonPaint {
  sea: string;
  shallows: string;
  land: string;
  dry: string;
  dabs: string;
  /** Snow reaches this many degrees from the poles. */
  snow: number;
}

const SEASONS: Record<EarthSeason, SeasonPaint> = {
  spring: { sea: '#2F8FD0', shallows: '#74C6E6', land: '#79C267', dry: '#E3CF8C', dabs: '#F29AC0', snow: 18 },
  summer: { sea: '#2387C8', shallows: '#66C4DE', land: '#4FA84B', dry: '#E6C368', dabs: '#8ED06B', snow: 13 },
  autumn: { sea: '#2F86C2', shallows: '#7CC2DC', land: '#D98A35', dry: '#E3BE72', dabs: '#B9512A', snow: 19 },
  winter: { sea: '#3F82C0', shallows: '#A9D8EA', land: '#E9F1F5', dry: '#D9DDD3', dabs: '#A9C9DD', snow: 38 },
};

const project = (w: number, h: number) => ([lon, lat]: LonLat): [number, number] => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];

function landPath(w: number, h: number): Path2D {
  const at = project(w, h);
  const path = new Path2D();
  for (const coast of LANDS) {
    const points = coast.map(at);
    const middle = (a: number[], b: number[]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    path.moveTo(...middle(points[points.length - 1], points[0]));
    points.forEach((point, i) => path.quadraticCurveTo(point[0], point[1], ...middle(point, points[(i + 1) % points.length])));
    path.closePath();
  }
  return path;
}

const noise = (i: number, k: number): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export function paintEarth(ctx: Ctx, season: EarthSeason, w: number, h: number): void {
  const paint = SEASONS[season];
  const unit = w / 512;
  const at = project(w, h);
  const land = landPath(w, h);
  ctx.fillStyle = paint.sea;
  ctx.fillRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = paint.shallows;
  ctx.lineWidth = 7 * unit;
  ctx.stroke(land);
  ctx.fillStyle = paint.land;
  ctx.fill(land);
  ctx.save();
  ctx.clip(land);
  ctx.fillStyle = paint.dry;
  for (const [lon, lat, rx, ry] of DRY) {
    const [x, y] = at([lon, lat]);
    ctx.beginPath();
    ctx.ellipse(x, y, (rx / 360) * w, (ry / 180) * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = paint.dabs;
  for (let i = 0; i < 170; i++) {
    ctx.beginPath();
    ctx.arc(noise(i, 1) * w, (0.12 + noise(i, 2) * 0.7) * h, (1.8 + noise(i, 3) * 2.2) * unit, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#F6FAFC';
  for (const south of [false, true]) {
    const reach = ((south ? Math.max(paint.snow, 20) : paint.snow) / 180) * h;
    const edge = south ? h : 0;
    const inward = south ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(0, edge);
    for (let x = 0; x <= w; x += w / 64)
      ctx.lineTo(x, edge + inward * (reach + Math.sin((x / w) * Math.PI * 14) * 4 * unit + Math.sin((x / w) * Math.PI * 34) * 2 * unit));
    ctx.lineTo(w, edge);
    ctx.fill();
  }
}

/** Town lamps on black. The night shader shows them only on the dark side. */
export function paintCityLights(ctx: Ctx, w: number, h: number): void {
  const land = landPath(w, h);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  let lit = 0;
  for (let i = 0; lit < 120 && i < 1200; i++) {
    const x = noise(i, 4) * w;
    const y = (0.2 + noise(i, 5) * 0.52) * h;
    if (!ctx.isPointInPath(land, x, y)) continue;
    lit++;
    const r = (1.6 + noise(i, 6) * 2) * (w / 512);
    ctx.fillStyle = 'rgba(255, 190, 80, 0.4)';
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 3 ? '#FFE08A' : '#FFF4C8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Chunky cotton clouds with a see-through sky between them. */
export function paintClouds(ctx: Ctx, w: number, h: number): void {
  const unit = w / 512;
  for (let i = 0; i < 17; i++) {
    const x = noise(i, 7) * w;
    const y = (0.16 + noise(i, 8) * 0.68) * h;
    const size = (9 + noise(i, 9) * 9) * unit;
    for (const wrap of [0, -w, w]) {
      for (const [colour, drop] of [['rgba(170, 200, 222, 0.75)', 2.4 * unit], ['rgba(255, 255, 255, 0.95)', 0]] as const) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (const [dx, dy, r] of [[0, 0, 1], [1.15, 0.18, 0.72], [-1.15, 0.2, 0.68], [2, 0.36, 0.44], [0.4, -0.42, 0.7]]) {
          const cx = x + wrap + dx * size;
          const cy = y + dy * size * 0.8 + drop;
          ctx.moveTo(cx + r * size, cy);
          ctx.ellipse(cx, cy, r * size, r * size * 0.62, 0, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
  }
}
