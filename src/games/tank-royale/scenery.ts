import type { DestructibleTerrain } from './terrain';
import { INK, mixColor, tracePuff } from './tankArt';
import type { ChapterBiomeId, TankBattleState } from './types';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic fast hash in [0, 1) for column-anchored surface details (never jitters). */
function colHash(i: number, salt: number): number {
  let h = Math.imul(i ^ salt, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

interface BiomeSkyPalette {
  skyStops: readonly [string, string, string, string];
  farFill: string;
  farEdge: string;
  midFill: string;
  midEdge: string;
  nearFill: string;
  nearEdge: string;
  cloudFill: string;
  cloudShade: string;
  cloudEdge: string;
  landmarkAccent: string;
}

const LIGHT_WORLD: Record<ChapterBiomeId, BiomeSkyPalette> = {
  valley: {
    skyStops: ['#3F9BE8', '#7CCAF5', '#C2ECFA', '#F4F1DA'],
    farFill: '#95C5A3',
    farEdge: '#5D8E70',
    midFill: '#78B467',
    midEdge: '#47763E',
    nearFill: '#5F9A4E',
    nearEdge: '#365E2E',
    cloudFill: '#FFFDF5',
    cloudShade: '#D7EBF7',
    cloudEdge: '#5B809A',
    landmarkAccent: '#D95338',
  },
  desert: {
    skyStops: ['#E57B3C', '#F7AD59', '#FCE09B', '#FFF5D1'],
    farFill: '#D98E5B',
    farEdge: '#9E5631',
    midFill: '#C9753E',
    midEdge: '#87431E',
    nearFill: '#B3612E',
    nearEdge: '#6E3213',
    cloudFill: '#FFF7E4',
    cloudShade: '#F5CCA2',
    cloudEdge: '#A3653C',
    landmarkAccent: '#4C7A34',
  },
  frost: {
    skyStops: ['#3669A8', '#6EA6DF', '#B7DCF7', '#EAF6FF'],
    farFill: '#9CC1E3',
    farEdge: '#5F84AE',
    midFill: '#78A8D4',
    midEdge: '#456D99',
    nearFill: '#5E92C2',
    nearEdge: '#345880',
    cloudFill: '#FFFFFF',
    cloudShade: '#CBE1F5',
    cloudEdge: '#5B7FA3',
    landmarkAccent: '#C95A3A',
  },
  volcano: {
    skyStops: ['#2E1832', '#6B2435', '#BA412D', '#F2863D'],
    farFill: '#52202B',
    farEdge: '#2D0F18',
    midFill: '#3F1922',
    midEdge: '#210A11',
    nearFill: '#2E1319',
    nearEdge: '#17080C',
    cloudFill: '#533B46',
    cloudShade: '#8C4030',
    cloudEdge: '#24141D',
    landmarkAccent: '#FF8A2B',
  },
  moon: {
    skyStops: ['#0D1029', '#191B48', '#2E2668', '#4F368A'],
    farFill: '#342B6E',
    farEdge: '#1E1747',
    midFill: '#453887',
    midEdge: '#271E59',
    nearFill: '#5647A0',
    nearEdge: '#2E2363',
    cloudFill: '#8E7BD4',
    cloudShade: '#5A4A9E',
    cloudEdge: '#2B215C',
    landmarkAccent: '#6CE8FF',
  },
};

const DARK_WORLD: Record<ChapterBiomeId, BiomeSkyPalette> = {
  valley: {
    skyStops: ['#161F2D', '#213143', '#2E434F', '#3F4F44'],
    farFill: '#2D423A',
    farEdge: '#1B2A25',
    midFill: '#25392F',
    midEdge: '#16241D',
    nearFill: '#1E3024',
    nearEdge: '#111C14',
    cloudFill: '#46586B',
    cloudShade: '#2F3E4F',
    cloudEdge: '#1B2530',
    landmarkAccent: '#FFA84C',
  },
  desert: {
    skyStops: ['#1E1728', '#3B2532', '#663B33', '#8C5432'],
    farFill: '#5E3B2B',
    farEdge: '#382018',
    midFill: '#4D2D1F',
    midEdge: '#2B1710',
    nearFill: '#3D2217',
    nearEdge: '#21110B',
    cloudFill: '#6B4845',
    cloudShade: '#4A2F33',
    cloudEdge: '#29181D',
    landmarkAccent: '#3C592A',
  },
  frost: {
    skyStops: ['#0E172A', '#182A47', '#244163', '#365878'],
    farFill: '#355373',
    farEdge: '#1E344D',
    midFill: '#294463',
    midEdge: '#172940',
    nearFill: '#213854',
    nearEdge: '#122136',
    cloudFill: '#425E7D',
    cloudShade: '#2C435E',
    cloudEdge: '#18283B',
    landmarkAccent: '#FFD266',
  },
  volcano: {
    skyStops: ['#170C1C', '#381322', '#6B2125', '#A33E24'],
    farFill: '#3B1620',
    farEdge: '#1E0910',
    midFill: '#2E1119',
    midEdge: '#17070C',
    nearFill: '#220D13',
    nearEdge: '#100508',
    cloudFill: '#3D2730',
    cloudShade: '#783024',
    cloudEdge: '#1A0D12',
    landmarkAccent: '#FFA23D',
  },
  moon: {
    skyStops: ['#080B1A', '#131333', '#231B52', '#3B2670'],
    farFill: '#251E52',
    farEdge: '#141033',
    midFill: '#32286B',
    midEdge: '#1A1440',
    nearFill: '#403382',
    nearEdge: '#221A4D',
    cloudFill: '#6252A3',
    cloudShade: '#3D3073',
    cloudEdge: '#1E1642',
    landmarkAccent: '#70F2FF',
  },
};

interface StrataPalette {
  base: string;
  bands: readonly [string, string, string];
  pebbleA: string;
  pebbleB: string;
  pebbleEdge: string;
  detail: string;
  crustTop: string;
  crustMid: string;
  crustShadow: string;
  /** Crater rim from deepest to surface: exposed earth, scorched earth, char. */
  scorch: readonly [string, string, string];
  outline: string;
}

const STRATA_LIGHT: Record<ChapterBiomeId, StrataPalette> = {
  valley: {
    base: '#9E6E46',
    bands: ['#8B5D38', '#B17E52', '#744B2B'],
    pebbleA: '#B8AD96',
    pebbleB: '#8E8371',
    pebbleEdge: '#4A3828',
    detail: '#634025',
    crustTop: '#6CC949',
    crustMid: '#4BA436',
    crustShadow: '#356E25',
    scorch: ['#7D5030', '#553520', '#33241A'],
    outline: '#222817',
  },
  desert: {
    base: '#D98F45',
    bands: ['#C47430', '#E5A45C', '#A65922'],
    pebbleA: '#E8C58E',
    pebbleB: '#B06A35',
    pebbleEdge: '#5E3214',
    detail: '#8F481A',
    crustTop: '#F8D47C',
    crustMid: '#E3AC4F',
    crustShadow: '#B57428',
    scorch: ['#9C5526', '#70391A', '#432414'],
    outline: '#362010',
  },
  frost: {
    base: '#6BAFD8',
    bands: ['#5599C4', '#86C4E8', '#3F7BA6'],
    pebbleA: '#BCE9FF',
    pebbleB: '#4A89B5',
    pebbleEdge: '#244A6B',
    detail: '#D9F5FF',
    crustTop: '#F7FDFF',
    crustMid: '#CFEFFF',
    crustShadow: '#8BC5E8',
    scorch: ['#A9DDF5', '#3F7FAE', '#23507A'],
    outline: '#1E344A',
  },
  volcano: {
    base: '#463138',
    bands: ['#38242B', '#573D45', '#29191E'],
    pebbleA: '#6E555E',
    pebbleB: '#332229',
    pebbleEdge: '#1A0E12',
    detail: '#FF7529',
    crustTop: '#6E5056',
    crustMid: '#4A3238',
    crustShadow: '#2B1A1F',
    scorch: ['#7A2814', '#FF7A2B', '#2A1516'],
    outline: '#1A0D10',
  },
  moon: {
    base: '#5C5291',
    bands: ['#4A407A', '#7167A8', '#382F63'],
    pebbleA: '#9992C9',
    pebbleB: '#463C75',
    pebbleEdge: '#231C45',
    detail: '#86ECFF',
    crustTop: '#9AA0DB',
    crustMid: '#7671B5',
    crustShadow: '#4D4585',
    scorch: ['#463B7C', '#322960', '#201940'],
    outline: '#1B1538',
  },
};

const NIGHT_TINT: Record<ChapterBiomeId, string> = {
  valley: '#14191A',
  desert: '#1E120E',
  frost: '#0D1D38',
  volcano: '#12080C',
  moon: '#0F0B26',
};

function strataPalette(biomeId: ChapterBiomeId, dark: boolean): StrataPalette {
  const p = STRATA_LIGHT[biomeId];
  if (!dark) return p;
  const night = (hex: string, t: number) => mixColor(hex, NIGHT_TINT[biomeId], t);
  return {
    ...p,
    base: night(p.base, 0.25),
    bands: [night(p.bands[0], 0.27), night(p.bands[1], 0.25), night(p.bands[2], 0.29)],
    pebbleA: night(p.pebbleA, 0.24),
    pebbleB: night(p.pebbleB, 0.26),
    crustTop: night(p.crustTop, 0.2),
    crustMid: night(p.crustMid, 0.25),
    crustShadow: night(p.crustShadow, 0.27),
    scorch: [night(p.scorch[0], 0.24), night(p.scorch[1], 0.18), p.scorch[2]],
    outline: '#12160F',
  };
}

interface AmbientParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
}

const TAU = Math.PI * 2;

/** Wider than the default view, so the band pattern never shows twice on one screen. */
const STRATA_W = 1536;
/** Covers the tallest world plus its bottom margin: the tile only ever repeats sideways. */
const STRATA_H = 840;
const GROUND_MARGIN = 70;

const STRATA_SEED: Record<ChapterBiomeId, number> = {
  valley: 1103,
  desert: 2207,
  frost: 3313,
  volcano: 4421,
  moon: 5531,
};

const STRATA_SHAPE: Record<ChapterBiomeId, { thick: number; vary: number; wave: number }> = {
  valley: { thick: 34, vary: 42, wave: 11 },
  desert: { thick: 18, vary: 30, wave: 6 },
  frost: { thick: 36, vary: 40, wave: 10 },
  volcano: { thick: 32, vary: 38, wave: 9 },
  moon: { thick: 34, vary: 44, wave: 13 },
};

function buildStrataTile(biomeId: ChapterBiomeId, dark: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = STRATA_W;
  canvas.height = STRATA_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pal = strataPalette(biomeId, dark);
  const shape = STRATA_SHAPE[biomeId];
  const rng = seeded(STRATA_SEED[biomeId]);

  /** Whole-number frequencies make every band edge meet itself at the tile's left and right side. */
  const makeEdge = (y: number, amp: number) => {
    const [p1, p2, p3] = [rng() * TAU, rng() * TAU, rng() * TAU];
    const [f1, f2, f3] = [2 + Math.floor(rng() * 2), 5 + Math.floor(rng() * 3), 11 + Math.floor(rng() * 6)];
    return (x: number) => {
      const u = (x / STRATA_W) * TAU;
      return y + (Math.sin(u * f1 + p1) + Math.sin(u * f2 + p2) * 0.42 + Math.sin(u * f3 + p3) * 0.16) * amp;
    };
  };
  const traceEdge = (edge: (x: number) => number, dy: number) => {
    ctx.moveTo(-16, edge(-16) + dy);
    for (let x = 0; x <= STRATA_W + 16; x += 16) ctx.lineTo(x, edge(x) + dy);
  };
  /** Paints at x and at its copies one tile to each side, so nothing is cut at the seam. */
  const wrapX = (x: number, reach: number, paint: (px: number) => void) => {
    paint(x);
    if (x < reach) paint(x + STRATA_W);
    if (x > STRATA_W - reach) paint(x - STRATA_W);
  };

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, STRATA_W, STRATA_H);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  let y = 190;
  for (let band = 0; y < STRATA_H + 20; band++) {
    const thick = shape.thick + rng() * shape.vary;
    const edge = makeEdge(y, shape.wave);
    const tone = band % 4 === 3 ? pal.base : pal.bands[band % 4];
    ctx.fillStyle = tone;
    ctx.beginPath();
    traceEdge(edge, 0);
    ctx.lineTo(STRATA_W + 16, STRATA_H + 40);
    ctx.lineTo(-16, STRATA_H + 40);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = biomeId === 'frost' ? 'rgba(240, 252, 255, 0.2)' : 'rgba(255, 240, 214, 0.1)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    traceEdge(edge, 3);
    ctx.stroke();

    if (biomeId === 'desert' && band % 3 === 1) {
      // Wind-laid cross-bedding inside every third sandstone band
      ctx.strokeStyle = 'rgba(120, 56, 18, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const run = STRATA_W / 48;
      for (let x = 0; x < STRATA_W + run; x += run) {
        ctx.moveTo(x, edge(x) + 5);
        ctx.quadraticCurveTo(x - 9, edge(x) + thick * 0.55, x - 26, edge(x) + thick * 0.8);
      }
      ctx.stroke();
    } else if (biomeId === 'volcano' && band % 2 === 0) {
      // Columnar basalt joints
      ctx.strokeStyle = 'rgba(12, 6, 9, 0.34)';
      ctx.lineWidth = 1.8;
      const run = STRATA_W / 40;
      ctx.beginPath();
      for (let c = 0; c < 40; c++) {
        const jx = c * run + (rng() - 0.5) * 14;
        const top = edge(jx) + 3;
        const len = thick * (0.55 + rng() * 0.4);
        wrapX(jx, 20, (px) => {
          ctx.moveTo(px, top);
          ctx.lineTo(px + 3, top + len * 0.5);
          ctx.lineTo(px, top + len);
        });
      }
      ctx.stroke();
    } else if (biomeId === 'valley' && band % 2 === 1) {
      // Gravel seam running along the band
      ctx.fillStyle = pal.detail;
      for (let g = 0; g < 70; g++) {
        const gx = rng() * STRATA_W;
        const gy = edge(gx) + 9 + rng() * 7;
        const gr = 1.4 + rng() * 2;
        wrapX(gx, 8, (px) => {
          ctx.beginPath();
          ctx.ellipse(px, gy, gr * 1.4, gr, 0, 0, TAU);
          ctx.fill();
        });
      }
    }
    y += thick;
  }

  if (biomeId === 'frost') {
    // Slanted light shafts through the glacier
    ctx.fillStyle = pal.detail;
    for (let i = 0; i < 15; i++) {
      const x = (i + rng() * 0.7) * (STRATA_W / 15);
      const w = 14 + rng() * 34;
      const slant = 190;
      ctx.globalAlpha = (dark ? 0.07 : 0.11) + rng() * 0.07;
      wrapX(x, slant + 60, (px) => {
        ctx.beginPath();
        ctx.moveTo(px + slant * 0.5, 0);
        ctx.lineTo(px + slant * 0.5 + w, 0);
        ctx.lineTo(px - slant * 0.5 + w, STRATA_H);
        ctx.lineTo(px - slant * 0.5, STRATA_H);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = biomeId === 'frost' ? 'rgba(255, 255, 255, 0.34)' : 'rgba(20, 16, 12, 0.18)';
  for (let i = 0; i < 520; i++) {
    const x = rng() * STRATA_W;
    const py = 170 + rng() * (STRATA_H - 170);
    const r = 0.9 + rng() * 1.6;
    wrapX(x, 6, (px) => {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TAU);
      ctx.fill();
    });
  }

  const depth = ctx.createLinearGradient(0, 320, 0, 780);
  depth.addColorStop(0, 'rgba(14, 10, 10, 0)');
  depth.addColorStop(1, 'rgba(14, 10, 10, 0.4)');
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, STRATA_W, STRATA_H);

  return canvas;
}

type StampPainter = (ctx: CanvasRenderingContext2D, pal: StrataPalette, dark: boolean) => void;

/** Keepsakes and stones buried in the ground. `rare` ones turn up once or twice per screen. */
interface BuriedSet {
  common: readonly StampPainter[];
  rare: readonly StampPainter[];
  /** Share of grid cells holding a common stone. */
  fill: number;
}

const STAMP_UNITS = 72;
const STAMP_DENSITY = 2;

function paintStone(points: ReadonlyArray<readonly [number, number]>, lightFill: boolean): StampPainter {
  return (ctx, pal) => {
    const trace = () => {
      const n = points.length;
      const mid = (i: number) => {
        const a = points[i % n];
        const b = points[(i + 1) % n];
        return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
      };
      ctx.beginPath();
      ctx.moveTo(...mid(n - 1));
      for (let i = 0; i < n; i++) ctx.quadraticCurveTo(...points[i], ...mid(i));
      ctx.closePath();
    };
    trace();
    ctx.fillStyle = lightFill ? pal.pebbleA : pal.pebbleB;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(18, 12, 8, 0.2)';
    ctx.beginPath();
    ctx.ellipse(3, 11, 22, 9, -0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 252, 240, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-4, -6, 8, 2.6, -0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
    trace();
    ctx.strokeStyle = pal.pebbleEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  };
}

const paintBone: StampPainter = (ctx, pal, dark) => {
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(11, -3);
    ctx.bezierCurveTo(12, -10, 21, -8, 18, -1);
    ctx.bezierCurveTo(23, 4, 16, 10, 11, 4);
    ctx.lineTo(-11, 4);
    ctx.bezierCurveTo(-14, 10, -22, 6, -18, 0);
    ctx.bezierCurveTo(-22, -7, -13, -10, -11, -3);
    ctx.closePath();
  };
  trace();
  ctx.fillStyle = dark ? '#B5AB92' : '#EFE6CC';
  ctx.fill();
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
};

const paintAmmonite: StampPainter = (ctx, pal, dark) => {
  ctx.fillStyle = dark ? '#A08563' : '#DDBF8F';
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.2; a += 0.3) {
    const r = 11.5 - a * 0.78;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.stroke();
};

/** A lost tin-toy cog: ties the ground to the wind-up tanks above it. */
const paintLostCog: StampPainter = (ctx, pal, dark) => {
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU;
    const r = i % 4 < 2 ? 14 : 10.5;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = dark ? '#A87A33' : '#D9A548';
  ctx.fill();
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = pal.bands[0];
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, TAU);
  ctx.fill();
  ctx.stroke();
};

const paintJar: StampPainter = (ctx, pal, dark) => {
  ctx.fillStyle = dark ? '#9A5230' : '#CC7040';
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(4, -8);
  ctx.bezierCurveTo(17, -4, 14, 13, 5, 14);
  ctx.lineTo(-5, 14);
  ctx.bezierCurveTo(-14, 13, -17, -4, -4, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = dark ? '#D9B26A' : '#FBE0A4';
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  for (let i = 1; i <= 6; i++) ctx.lineTo(-10 + i * 3.4, i % 2 ? 5 : 1);
  ctx.stroke();
};

const paintIceShard = (tall: number): StampPainter => (ctx, pal) => {
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  ctx.moveTo(0, -tall);
  ctx.lineTo(9, -tall * 0.35);
  ctx.lineTo(7, tall * 0.55);
  ctx.lineTo(-1, tall);
  ctx.lineTo(-9, tall * 0.3);
  ctx.lineTo(-7, -tall * 0.5);
  ctx.closePath();
  ctx.fillStyle = pal.pebbleA;
  ctx.fill();
  ctx.fillStyle = pal.pebbleB;
  ctx.beginPath();
  ctx.moveTo(0, -tall);
  ctx.lineTo(9, -tall * 0.35);
  ctx.lineTo(7, tall * 0.55);
  ctx.lineTo(-1, tall);
  ctx.lineTo(1, -tall * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -tall);
  ctx.lineTo(9, -tall * 0.35);
  ctx.lineTo(7, tall * 0.55);
  ctx.lineTo(-1, tall);
  ctx.lineTo(-9, tall * 0.3);
  ctx.lineTo(-7, -tall * 0.5);
  ctx.closePath();
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 1.8;
  ctx.stroke();
};

const paintBubbles: StampPainter = (ctx) => {
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.75)';
  ctx.fillStyle = 'rgba(240, 252, 255, 0.2)';
  ctx.lineWidth = 1.5;
  for (const [x, y, r] of [[-7, 9, 5], [4, 1, 3.4], [-2, -9, 2.4], [8, -13, 1.7]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
};

const paintIceFish: StampPainter = (ctx, pal, dark) => {
  ctx.fillStyle = dark ? '#C98A4A' : '#FFB25E';
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(18, -8);
  ctx.quadraticCurveTo(15, 0, 18, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.bezierCurveTo(-8, -12, 6, -9, 10, 0);
  ctx.bezierCurveTo(6, 9, -8, 12, -15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-8, -2, 1.8, 0, TAU);
  ctx.fill();
};

const paintMagmaVein = (path: ReadonlyArray<readonly [number, number]>, fork: number): StampPainter => (ctx) => {
  const trace = () => {
    ctx.beginPath();
    path.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.moveTo(...path[fork]);
    ctx.lineTo(path[fork][0] + 9, path[fork][1] + 13);
  };
  for (const [color, width] of [
    ['rgba(255, 92, 30, 0.22)', 10],
    ['#C93F16', 5],
    ['#FFA63E', 2.2],
  ] as const) {
    trace();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
};

const paintMoonRing = (r: number): StampPainter => (ctx, pal) => {
  ctx.fillStyle = pal.pebbleB;
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.66, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(16, 10, 40, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.1, -r * 0.1, r * 0.72, r * 0.44, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = pal.pebbleA;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.84, r * 0.52, 0, 0.35, 2.2);
  ctx.stroke();
};

const paintCrystalCluster = (tint: string, shade: string): StampPainter => (ctx, pal) => {
  ctx.strokeStyle = pal.pebbleEdge;
  ctx.lineWidth = 1.7;
  for (const [x, tall, lean] of [[-7, 11, -5], [7, 13, 5], [0, 19, 0]] as const) {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(x - 4.5, 9);
    ctx.lineTo(x - 4.5 + lean * 0.7, 9 - tall * 0.7);
    ctx.lineTo(x + lean, 9 - tall);
    ctx.lineTo(x + 4.5 + lean * 0.7, 9 - tall * 0.7);
    ctx.lineTo(x + 4.5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x + 0.6, 8);
    ctx.lineTo(x + lean, 9 - tall + 1.5);
    ctx.lineTo(x + 3.4 + lean * 0.7, 9 - tall * 0.68);
    ctx.lineTo(x + 3.5, 8);
    ctx.closePath();
    ctx.fill();
  }
};

const ROUND_STONES = [
  paintStone([[-15, -4], [-6, -11], [8, -10], [16, -2], [10, 9], [-8, 10]], true),
  paintStone([[-11, -7], [2, -12], [13, -5], [11, 8], [-3, 11], [-13, 4]], false),
  paintStone([[-18, 0], [-7, -8], [10, -7], [18, 1], [5, 8], [-11, 8]], false),
  paintStone([[-9, -5], [3, -8], [10, 0], [3, 8], [-9, 6]], true),
];
const CHIPPED_STONES = [
  paintStone([[-15, 5], [-14, 1], [-5, -11], [-2, -11], [11, -8], [13, -6], [16, 7], [13, 9], [-2, 11], [-5, 11]], true),
  paintStone([[-12, -8], [-9, -10], [8, -9], [10, -7], [14, 4], [12, 7], [-4, 11], [-8, 10], [-14, 2]], false),
  paintStone([[-9, 4], [-6, -8], [-3, -9], [8, -4], [9, -1], [5, 8], [2, 9]], false),
];

const BURIED: Record<ChapterBiomeId, BuriedSet> = {
  valley: { common: ROUND_STONES, rare: [paintBone, paintAmmonite, paintLostCog], fill: 0.5 },
  desert: { common: ROUND_STONES, rare: [paintJar, paintAmmonite, paintBone, paintLostCog], fill: 0.34 },
  frost: {
    common: [paintIceShard(15), paintIceShard(10), paintBubbles, paintBubbles],
    rare: [paintIceFish, paintIceFish, paintLostCog],
    fill: 0.44,
  },
  volcano: {
    common: [
      ...CHIPPED_STONES,
      paintMagmaVein([[-26, -8], [-13, -3], [-7, -12], [6, -2], [14, -7], [27, 4]], 3),
      paintMagmaVein([[-22, 12], [-12, 2], [-2, 5], [5, -8], [20, -14]], 2),
    ],
    rare: [paintCrystalCluster('#FF9E57', '#D9502A'), paintCrystalCluster('#FFD36B', '#E0862E'), paintLostCog],
    fill: 0.5,
  },
  moon: {
    common: [paintMoonRing(17), paintMoonRing(12), paintMoonRing(8), ...CHIPPED_STONES.slice(1)],
    rare: [
      paintCrystalCluster('#86ECFF', '#3FA9D6'),
      paintCrystalCluster('#D9B8FF', '#9A6BE0'),
      paintLostCog,
    ],
    fill: 0.42,
  },
};

interface GroundArt {
  key: string;
  pal: StrataPalette;
  tile: HTMLCanvasElement;
  common: HTMLCanvasElement[];
  rare: HTMLCanvasElement[];
}

function buildStamp(paint: StampPainter, pal: StrataPalette, dark: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = STAMP_UNITS * STAMP_DENSITY;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(STAMP_DENSITY, STAMP_DENSITY);
    ctx.translate(STAMP_UNITS / 2, STAMP_UNITS / 2);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    paint(ctx, pal, dark);
  }
  return canvas;
}

/** Only the ground in use is kept, so replaying or switching biome never piles up canvases. */
let groundArt: GroundArt | null = null;

function getGroundArt(biomeId: ChapterBiomeId, dark: boolean): GroundArt {
  const key = `${biomeId}:${dark ? 'dark' : 'light'}`;
  if (groundArt?.key !== key) {
    const pal = strataPalette(biomeId, dark);
    const set = BURIED[biomeId];
    groundArt = {
      key,
      pal,
      tile: buildStrataTile(biomeId, dark),
      common: set.common.map((p) => buildStamp(p, pal, dark)),
      rare: set.rare.map((p) => buildStamp(p, pal, dark)),
    };
  }
  return groundArt;
}

/** Crescent outlined by two real arcs, so the sky and glow behind it stay untouched. */
function traceCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  biteX: number,
  biteY: number,
  biteR: number
): void {
  const d = Math.hypot(biteX, biteY);
  const toBite = Math.atan2(biteY, biteX);
  const along = (d * d + r * r - biteR * biteR) / (2 * d);
  const outer = Math.acos(along / r);
  const inner = Math.acos((along - d) / biteR);
  ctx.beginPath();
  ctx.arc(cx, cy, r, toBite + outer, toBite - outer + TAU);
  ctx.arc(cx + biteX, cy + biteY, biteR, toBite - inner, toBite + inner, true);
  ctx.closePath();
}

/**
 * One parallax ridge. Corners are fixed to the scrolling scene, so the outline does not wobble while
 * the camera pans, and it runs past both screen edges, so its closing sides never show.
 */
function paintRidge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scroll: number,
  step: number,
  yAt: (u: number) => number,
  fill: string,
  edge: string,
  lineWidth: number
): void {
  const first = Math.floor(-scroll / step) - 1;
  const last = Math.ceil((w - scroll) / step) + 1;
  ctx.beginPath();
  ctx.moveTo(first * step + scroll, h + 4);
  for (let i = first; i <= last; i++) ctx.lineTo(i * step + scroll, yAt(i * step));
  ctx.lineTo(last * step + scroll, h + 4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export class WorldSceneryCache {
  private pattern: {
    fill: CanvasPattern;
    tile: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
  } | null = null;
  private initialTerrains = new WeakMap<DestructibleTerrain, Float32Array>();
  private ribbons = new Map<string, HTMLCanvasElement>();
  private ambient: AmbientParticle[] = [];

  constructor() {
    const rng = seeded(8842);
    for (let i = 0; i < 42; i++) {
      this.ambient.push({
        x: rng(),
        y: rng(),
        size: 2.2 + rng() * 3.8,
        speed: 0.45 + rng() * 0.85,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  private getPattern(ctx: CanvasRenderingContext2D, art: GroundArt): CanvasPattern | null {
    if (this.pattern?.tile !== art.tile || this.pattern.ctx !== ctx) {
      const fill = ctx.createPattern(art.tile, 'repeat-x');
      this.pattern = fill && { fill, tile: art.tile, ctx };
    }
    return this.pattern?.fill ?? null;
  }

  private getInitialHeights(terrain: DestructibleTerrain): Float32Array {
    let snap = this.initialTerrains.get(terrain);
    if (!snap) {
      snap = new Float32Array(terrain.heights);
      this.initialTerrains.set(terrain, snap);
    }
    return snap;
  }

  /** 1. Rich multi-stop atmospheric storybook sky, stars, celestial centerpiece, and outlined clouds. */
  drawSky(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number,
    decorTime: number,
    dark: boolean
  ): void {
    const bId = state.biome.id;
    const pal = dark ? DARK_WORLD[bId] : LIGHT_WORLD[bId];

    // 4-stop storybook sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, pal.skyStops[0]);
    grad.addColorStop(0.36, pal.skyStops[1]);
    grad.addColorStop(0.72, pal.skyStops[2]);
    grad.addColorStop(1, pal.skyStops[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Organic twinkling stars for dark twilight skies & Neon Moon
    if (dark || bId === 'moon') {
      const starCount = bId === 'moon' ? 58 : bId === 'volcano' ? 22 : 46;
      ctx.save();
      for (let i = 0; i < starCount; i++) {
        const sx = colHash(i + 1, 71) * w;
        const sy = (0.04 + colHash(i + 1, 193) * 0.52) * h;
        const twinkle =
          decorTime === 0
            ? 0.72
            : 0.36 + 0.58 * (0.5 + 0.5 * Math.sin(decorTime * (1.8 + (i % 4) * 0.5) + i * 2.1));
        ctx.fillStyle =
          i % 5 === 0
            ? `rgba(255, 232, 168, ${twinkle.toFixed(2)})`
            : i % 7 === 0
              ? `rgba(170, 236, 255, ${twinkle.toFixed(2)})`
              : `rgba(248, 245, 230, ${twinkle.toFixed(2)})`;

        if (i % 6 === 0) {
          // 4-point storybook diamond star
          const sr = 3.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr);
          ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
          ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, i % 3 === 0 ? 1.85 : 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Biome-specific luminous celestial focal centerpiece
    this.drawCelestialCenterpiece(ctx, bId, w, h, decorTime, dark);

    // Drifting lush illustrated multi-puff clouds (move with live wind!)
    if (bId === 'moon') {
      this.drawSkyRibbon(ctx, w, h * 0.32, h * 0.12, 0.006, decorTime * 0.12, ['#5A4AC8', '#7A5CFF', '#3FA9D6'], 0.4);
      this.drawSkyRibbon(ctx, w, h * 0.5, h * 0.13, 0.0052, decorTime * 0.09 + 2, ['#3F6FD6', '#5A4AC8', '#A04FC8'], 0.36);
    } else {
      const windDrift = state.wind * 1.1 + 7;
      const span = w + 260;
      const clouds: ReadonlyArray<{ bx: number; by: number; scale: number; speed: number }> = [
        { bx: 0.14, by: 0.15, scale: 1.08, speed: 1.0 },
        { bx: 0.46, by: 0.11, scale: 0.78, speed: 0.68 },
        { bx: 0.72, by: 0.22, scale: 0.94, speed: 0.85 },
        { bx: 0.92, by: 0.16, scale: 0.7, speed: 0.56 },
      ];
      for (const c of clouds) {
        const rawX = c.bx * span + decorTime * windDrift * c.speed;
        const cx = (((rawX % span) + span) % span) - 130;
        this.drawIllustratedCloud(ctx, cx, h * c.by, c.scale, pal);
      }
    }
  }

  private drawCelestialCenterpiece(
    ctx: CanvasRenderingContext2D,
    bId: ChapterBiomeId,
    w: number,
    h: number,
    decorTime: number,
    dark: boolean
  ): void {
    ctx.save();
    if (bId === 'valley') {
      const cx = w * 0.83;
      const cy = h * 0.18;
      if (dark) {
        // Warm crescent moon with soft halo
        const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 68);
        halo.addColorStop(0, 'rgba(255, 240, 178, 0.32)');
        halo.addColorStop(1, 'rgba(255, 240, 178, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, 68, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FCE89B';
        ctx.strokeStyle = '#524B36';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        traceCrescent(ctx, cx, cy, 23, 10, -6, 19);
        ctx.fill();
        ctx.stroke();
      } else {
        // Warm sunny toybox sun with painted rays
        const halo = ctx.createRadialGradient(cx, cy, 14, cx, cy, 88);
        halo.addColorStop(0, 'rgba(255, 248, 180, 0.92)');
        halo.addColorStop(0.42, 'rgba(255, 224, 102, 0.34)');
        halo.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(decorTime * 0.08);
        ctx.strokeStyle = 'rgba(255, 226, 120, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
          ctx.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = '#FFE46B';
        ctx.strokeStyle = '#C98A1A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.arc(cx - 7, cy - 7, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (bId === 'desert') {
      const cx = w * 0.2;
      const cy = h * 0.22;
      const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 98);
      halo.addColorStop(0, dark ? 'rgba(255, 166, 77, 0.45)' : 'rgba(255, 245, 194, 0.94)');
      halo.addColorStop(0.45, dark ? 'rgba(224, 104, 48, 0.18)' : 'rgba(255, 186, 82, 0.36)');
      halo.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 98, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      if (dark) {
        ctx.fillStyle = '#FFC27A';
        ctx.strokeStyle = '#6E3A1E';
        traceCrescent(ctx, cx, cy, 26, 11, -8, 21);
      } else {
        ctx.fillStyle = '#FFF1B5';
        ctx.strokeStyle = '#D9862B';
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, TAU);
      }
      ctx.fill();
      ctx.stroke();
    } else if (bId === 'frost') {
      const glow = dark ? 0.62 : 0.34;
      this.drawSkyRibbon(ctx, w, h * 0.17, h * 0.13, 0.0085, decorTime * 0.6, ['#4FF5C4', '#7AE8FF', '#B58CFF'], glow);
      this.drawSkyRibbon(ctx, w, h * 0.29, h * 0.11, 0.0068, decorTime * 0.45 + 2.4, ['#7CE8FF', '#A996FF', '#5EF2C7'], glow);

      // Pale arctic sun / moon
      const cx = w * 0.8;
      const cy = h * 0.17;
      ctx.strokeStyle = 'rgba(230, 250, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = dark ? '#E6F5FF' : '#FFFDF2';
      ctx.strokeStyle = '#6B9CC4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (bId === 'volcano') {
      // Dramatic glowing magma sun / caldera sky glow
      const cx = w * 0.74;
      const cy = h * 0.34;
      const cal = ctx.createRadialGradient(cx, cy, 8, cx, cy, 115);
      cal.addColorStop(0, 'rgba(255, 168, 56, 0.65)');
      cal.addColorStop(0.45, 'rgba(235, 76, 36, 0.28)');
      cal.addColorStop(1, 'rgba(235, 60, 24, 0)');
      ctx.fillStyle = cal;
      ctx.beginPath();
      ctx.arc(cx, cy, 115, 0, Math.PI * 2);
      ctx.fill();
    } else if (bId === 'moon') {
      // Hand-illustrated ringed toy planet (matching snake-journey PLANET craft!)
      const px = w * 0.78;
      const py = h * 0.2;
      const r = 28;

      // Back half of ring
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.24);
      ctx.strokeStyle = '#221845';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 13, 0, Math.PI - 0.08, Math.PI * 2 + 0.08);
      ctx.stroke();
      ctx.strokeStyle = '#FFE08A';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();

      // Striped toy gas giant body
      ctx.save();
      const pGrad = ctx.createLinearGradient(px - r, py - r, px + r, py + r);
      pGrad.addColorStop(0, '#FFB478');
      pGrad.addColorStop(0.55, '#F0756E');
      pGrad.addColorStop(1, '#7D4AD1');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 232, 188, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px - r - 4, py - 8);
      ctx.quadraticCurveTo(px, py - 2, px + r + 4, py - 10);
      ctx.moveTo(px - r - 4, py + 7);
      ctx.quadraticCurveTo(px, py + 14, px + r + 4, py + 5);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#1C143D';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Front half of ring crossing in front of planet
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.24);
      ctx.strokeStyle = '#221845';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 13, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#FFE08A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 13, 0, -0.1, Math.PI + 0.1);
      ctx.stroke();
      ctx.strokeStyle = '#7CE8FF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 11.5, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawIllustratedCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    pal: BiomeSkyPalette
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Unified fluffy multi-puff cloud silhouette with flat cozy base
    const traceCloud = () => {
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.bezierCurveTo(-50, 12, -52, -4, -38, -7);
      ctx.bezierCurveTo(-37, -23, -16, -28, -5, -16);
      ctx.bezierCurveTo(3, -32, 28, -30, 32, -12);
      ctx.bezierCurveTo(46, -12, 52, 2, 42, 12);
      ctx.closePath();
    };

    traceCloud();
    ctx.fillStyle = pal.cloudFill;
    ctx.fill();

    // Soft underbelly cloud shading clipped to silhouette
    ctx.save();
    traceCloud();
    ctx.clip();
    ctx.fillStyle = pal.cloudShade;
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.quadraticCurveTo(-18, 9, 4, 4);
    ctx.quadraticCurveTo(28, 10, 54, 3);
    ctx.lineTo(54, 18);
    ctx.lineTo(-54, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Crisp storybook outline
    traceCloud();
    ctx.strokeStyle = pal.cloudEdge;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }

  /** Colour across, fading out upward from a bright lower hem. */
  private getRibbonTexture(colors: readonly [string, string, string]): HTMLCanvasElement {
    const key = colors.join();
    const cached = this.ribbons.get(key);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const hue = ctx.createLinearGradient(0, 0, 128, 0);
      colors.forEach((c, i) => hue.addColorStop(i / 2, c));
      ctx.fillStyle = hue;
      ctx.fillRect(0, 0, 128, 64);
      const fade = ctx.createLinearGradient(0, 0, 0, 64);
      fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      fade.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
      fade.addColorStop(0.88, 'rgba(0, 0, 0, 1)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 128, 64);
    }
    this.ribbons.set(key, canvas);
    return canvas;
  }

  /** Curtain of light. It runs past both screen edges, so its ends are never on screen. */
  private drawSkyRibbon(
    ctx: CanvasRenderingContext2D,
    w: number,
    hemY: number,
    tall: number,
    freq: number,
    phase: number,
    colors: readonly [string, string, string],
    alpha: number
  ): void {
    const texture = this.getRibbonTexture(colors);
    const stripW = 16;
    const hem = (x: number) => hemY + Math.sin(x * freq + phase) * 20 + Math.sin(x * freq * 2.6 - phase * 0.7) * 6;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let x = -stripW; x < w + stripW; x += stripW) {
      const y = hem(x);
      const rise = tall * (0.8 + 0.2 * Math.sin(x * freq * 4.2 + phase * 1.4));
      const u = Math.max(0, Math.min(1, x / w)) * 120;
      ctx.save();
      ctx.transform(1, (hem(x + stripW) - y) / stripW, 0, 1, x, y);
      ctx.drawImage(texture, u, 0, 4, 64, 0, -rise, stripW, rise * 1.08);
      ctx.restore();
    }
    ctx.restore();
  }

  /** 2. Multi-layer parallax storybook diorama backdrops with biome landmarks. */
  drawParallaxWorld(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number,
    offsetX: number,
    decorTime: number,
    dark: boolean
  ): void {
    const bId = state.biome.id;
    const pal = dark ? DARK_WORLD[bId] : LIGHT_WORLD[bId];
    const pFar = offsetX * 0.11;
    const pMid = offsetX * 0.22;
    const pNear = offsetX * 0.34;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (bId === 'valley') {
      this.drawValleyParallax(ctx, w, h, pFar, pMid, pNear, pal, state.wind, decorTime, dark);
    } else if (bId === 'desert') {
      this.drawDesertParallax(ctx, w, h, pFar, pMid, pNear, pal, dark);
    } else if (bId === 'frost') {
      this.drawFrostParallax(ctx, w, h, pFar, pMid, pNear, pal, dark);
    } else if (bId === 'volcano') {
      this.drawVolcanoParallax(ctx, w, h, pFar, pMid, pNear, pal, decorTime);
    } else {
      this.drawMoonParallax(ctx, w, h, pFar, pMid, pNear, pal, decorTime);
    }

    ctx.restore();
  }

  private drawPineCluster(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    fill: string,
    edge: string,
    snowCap = false
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;

    // 3-tier cutout toy pine tree
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(10, -20);
    ctx.lineTo(6, -20);
    ctx.lineTo(13, -8);
    ctx.lineTo(8, -8);
    ctx.lineTo(15, 4);
    ctx.lineTo(-15, 4);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-13, -8);
    ctx.lineTo(-6, -20);
    ctx.lineTo(-10, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (snowCap) {
      ctx.fillStyle = '#F2FAFF';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(7, -23);
      ctx.lineTo(2, -25);
      ctx.lineTo(0, -22);
      ctx.lineTo(-2, -25);
      ctx.lineTo(-7, -23);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWindmill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    pal: BiomeSkyPalette,
    wind: number,
    decorTime: number,
    dark: boolean
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Tapered wooden tower
    ctx.fillStyle = dark ? '#4F4A3E' : '#F4EAD0';
    ctx.strokeStyle = pal.midEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-6, -30);
    ctx.lineTo(6, -30);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute gabled roof
    ctx.fillStyle = pal.landmarkAccent;
    ctx.beginPath();
    ctx.moveTo(-8.5, -29);
    ctx.lineTo(0, -39);
    ctx.lineTo(8.5, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny glowing window in dark mode
    ctx.fillStyle = dark ? '#FFD970' : pal.midEdge;
    ctx.fillRect(-2.5, -14, 5, 7);

    // Rotating 4-blade windmill sails
    ctx.save();
    ctx.translate(0, -28);
    const spinRate = 0.55 + Math.abs(wind) * 0.045;
    const dir = wind < -1 ? -1 : 1;
    ctx.rotate(decorTime * spinRate * dir + 0.4);
    ctx.strokeStyle = pal.midEdge;
    ctx.fillStyle = dark ? '#B8AE94' : '#FFFDF4';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -22);
      ctx.stroke();
      ctx.fillRect(1, -21, 5.5, 13);
      ctx.strokeRect(1, -21, 5.5, 13);
    }
    ctx.fillStyle = pal.landmarkAccent;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawValleyParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pFar: number,
    pMid: number,
    pNear: number,
    pal: BiomeSkyPalette,
    wind: number,
    decorTime: number,
    dark: boolean
  ): void {
    // Layer 1 (Far): Soft mountain hills
    const farY = (wx: number) =>
      h * 0.55 + Math.sin(wx * 0.0055) * 44 + Math.cos(wx * 0.011 + 1.2) * 20;
    paintRidge(ctx, w, h, pFar, 24, farY, pal.farFill, pal.farEdge, 2.2);

    // Layer 2 (Mid): Rolling meadow hills + pine clusters + toy windmills
    const midY = (wx: number) =>
      h * 0.65 + Math.sin(wx * 0.008 + 1.8) * 34 + Math.cos(wx * 0.017) * 14;
    const span = 340;
    const startCell = Math.floor((-pMid - 120) / span);
    const endCell = Math.ceil((w - pMid + 120) / span);

    // Draw landmarks rooted behind/on the mid hill crest
    for (let cell = startCell; cell <= endCell; cell++) {
      const worldX = cell * span + 140;
      const sx = worldX + pMid;
      const sy = midY(worldX);
      if (Math.abs(cell) % 2 === 0) {
        this.drawWindmill(ctx, sx, sy + 2, 0.88, pal, wind, decorTime, dark);
      }
      this.drawPineCluster(ctx, sx - 68, midY(worldX - 68) + 4, 0.85, pal.midEdge, pal.nearEdge);
      this.drawPineCluster(ctx, sx - 48, midY(worldX - 48) + 6, 0.65, pal.midFill, pal.midEdge);
      this.drawPineCluster(ctx, sx + 74, midY(worldX + 74) + 5, 0.78, pal.midEdge, pal.nearEdge);
    }

    paintRidge(ctx, w, h, pMid, 22, midY, pal.midFill, pal.midEdge, 2.4);

    // Layer 3 (Near): Foreground meadow hedge mounds
    const nearY = (wx: number) =>
      h * 0.75 + Math.sin(wx * 0.012 + 3.1) * 22 + Math.cos(wx * 0.025) * 9;
    paintRidge(ctx, w, h, pNear, 20, nearY, pal.nearFill, pal.nearEdge, 2.4);
  }

  private drawDesertParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pFar: number,
    pMid: number,
    pNear: number,
    pal: BiomeSkyPalette,
    dark: boolean
  ): void {
    // Layer 1 (Far): banded sandstone mesas standing on a flat plain
    const plainY = h * 0.69;
    ctx.fillStyle = pal.farFill;
    ctx.fillRect(0, plainY, w, h - plainY);
    ctx.strokeStyle = pal.farEdge;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, plainY);
    ctx.lineTo(w + 10, plainY);
    ctx.stroke();

    const mesaSpan = 330;
    const farStart = Math.floor((-pFar - 260) / mesaSpan);
    const farEnd = Math.ceil((w - pFar + 260) / mesaSpan);
    const bandDark = mixColor(pal.farFill, pal.farEdge, 0.42);
    const bandLight = mixColor(pal.farFill, '#FFE3B0', dark ? 0.08 : 0.3);
    for (let cell = farStart; cell <= farEnd; cell++) {
      const tall = 78 + colHash(cell, 17) * 62;
      const half = 34 + colHash(cell, 19) * 46;
      const cx = cell * mesaSpan + pFar + 60 + colHash(cell, 23) * 120;
      const top = plainY - tall;
      // Half-width of the rock at each height: a cliff, a ledge, then a skirt of rubble
      const rock = [[0, 0], [0.08, 3], [0.5, 7], [0.55, 16], [0.8, 27], [1, 58]] as const;
      const reach = (v: number) => {
        const k = rock.findIndex(([at]) => at >= v);
        if (k <= 0) return half;
        const [v0, r0] = rock[k - 1];
        const [v1, r1] = rock[k];
        return half + r0 + ((v - v0) / (v1 - v0)) * (r1 - r0);
      };
      const trace = () => {
        ctx.beginPath();
        rock.forEach(([v]) => ctx.lineTo(cx - reach(v), top + tall * v));
        [...rock].reverse().forEach(([v]) => ctx.lineTo(cx + reach(v), top + tall * v));
        ctx.closePath();
      };
      trace();
      ctx.fillStyle = pal.farFill;
      ctx.fill();
      for (const [v0, v1, color] of [
        [0, 0.09, bandLight],
        [0.2, 0.29, bandDark],
        [0.38, 0.43, bandLight],
        [0.5, 0.56, bandDark],
      ] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - reach(v0), top + tall * v0);
        ctx.lineTo(cx + reach(v0), top + tall * v0);
        ctx.lineTo(cx + reach(v1), top + tall * v1);
        ctx.lineTo(cx - reach(v1), top + tall * v1);
        ctx.closePath();
        ctx.fill();
      }
      // Shaded side away from the sun
      ctx.fillStyle = pal.farEdge;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.moveTo(cx + half * 0.42, top);
      rock.forEach(([v]) => ctx.lineTo(cx + reach(v), top + tall * v));
      ctx.lineTo(cx + half * 0.3, top + tall);
      ctx.lineTo(cx + half * 0.55, top + tall * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      trace();
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Layer 2 (Mid): Rolling canyon dunes + saguaro cacti silhouettes
    const midY = (wx: number) =>
      h * 0.68 + Math.sin(wx * 0.009 + 0.6) * 28 + Math.cos(wx * 0.019) * 12;
    const cactusSpan = 240;
    const midStart = Math.floor((-pMid - 80) / cactusSpan);
    const midEnd = Math.ceil((w - pMid + 80) / cactusSpan);

    for (let cell = midStart; cell <= midEnd; cell++) {
      const wx = cell * cactusSpan + 110;
      const sx = wx + pMid;
      const sy = midY(wx) + 3;
      const s = 0.78 + (Math.abs(cell) % 3) * 0.14;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(s, s);
      ctx.strokeStyle = pal.midEdge;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -30);
      ctx.moveTo(0, -14);
      ctx.lineTo(-10, -14);
      ctx.lineTo(-10, -23);
      ctx.moveTo(0, -19);
      ctx.lineTo(10, -19);
      ctx.lineTo(10, -27);
      ctx.stroke();
      ctx.strokeStyle = pal.landmarkAccent;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.restore();
    }

    paintRidge(ctx, w, h, pMid, 22, midY, pal.midFill, pal.midEdge, 2.4);

    // Layer 3 (Near): Foreground sweeping sand dunes
    paintRidge(ctx, w, h, pNear, 20, (u) => h * 0.77 + Math.sin(u * 0.011 + 2.3) * 20, pal.nearFill, pal.nearEdge, 2.4);
  }

  private drawFrostParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pFar: number,
    pMid: number,
    pNear: number,
    pal: BiomeSkyPalette,
    dark: boolean
  ): void {
    // Layer 1 (Far): snow-capped peaks. The cap reuses the outline's own corners, so it cannot spill
    const peakSpan = 250;
    const farStart = Math.floor((-pFar - 240) / peakSpan);
    const farEnd = Math.ceil((w - pFar + 240) / peakSpan);
    const baseY = h * 0.73;
    const snow = dark ? '#CFE8FA' : '#FFFFFF';
    const snowShade = dark ? '#9FC4E0' : '#D3E8F8';

    for (let cell = farStart; cell <= farEnd; cell++) {
      const tall = 128 + colHash(cell, 37) * 74;
      const half = 118 + colHash(cell, 41) * 40;
      const px = cell * peakSpan + pFar + 125 + (colHash(cell, 43) - 0.5) * 60;
      const py = baseY - tall;
      const at = (dx: number, dy: number) => [px + dx * half, py + dy * tall] as const;
      const left = [at(0, 0), at(-0.2, 0.2), at(-0.34, 0.38), at(-0.68, 0.66), at(-1, 1)];
      const right = [at(0, 0), at(0.16, 0.22), at(0.38, 0.4), at(0.6, 0.7), at(1, 1)];
      const ridge = [at(0, 0), at(0.05, 0.24), at(-0.06, 0.45), at(0.12, 0.72), at(0.04, 1)];
      const poly = (pts: ReadonlyArray<readonly [number, number]>) => {
        ctx.beginPath();
        pts.forEach(([x, y]) => ctx.lineTo(x, y));
      };

      poly([...left, at(-1, 3), at(1, 3), ...[...right].reverse()]);
      ctx.fillStyle = pal.farFill;
      ctx.fill();
      poly([...right, ...[...ridge].reverse()]);
      ctx.fillStyle = mixColor(pal.farFill, pal.farEdge, 0.4);
      ctx.fill();

      poly([left[2], left[1], left[0], right[1], right[2], at(0.22, 0.35), at(0.13, 0.48), at(0.03, 0.36), at(-0.08, 0.5), at(-0.2, 0.34)]);
      ctx.closePath();
      ctx.fillStyle = snow;
      ctx.fill();
      poly([right[0], right[1], right[2], at(0.22, 0.35), at(0.13, 0.48), at(0.03, 0.36), ridge[1]]);
      ctx.closePath();
      ctx.fillStyle = snowShade;
      ctx.fill();

      poly([...[...left].reverse(), ...right.slice(1)]);
      ctx.strokeStyle = pal.farEdge;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Layer 2 (Mid): Glacier ridges with snow-laden pine clusters & alpine chalet
    const midY = (wx: number) =>
      h * 0.68 + Math.sin(wx * 0.0085 + 1.1) * 28 + Math.cos(wx * 0.018) * 14;
    const span = 300;
    const midStart = Math.floor((-pMid - 100) / span);
    const midEnd = Math.ceil((w - pMid + 100) / span);

    for (let cell = midStart; cell <= midEnd; cell++) {
      const wx = cell * span + 120;
      const sx = wx + pMid;
      const sy = midY(wx) + 4;
      this.drawPineCluster(ctx, sx - 42, midY(wx - 42) + 5, 0.85, pal.midEdge, pal.nearEdge, true);
      this.drawPineCluster(ctx, sx - 22, midY(wx - 22) + 6, 0.62, pal.midFill, pal.midEdge, true);
      if (Math.abs(cell) % 2 === 1) {
        // Tiny cozy alpine chalet
        ctx.save();
        ctx.translate(sx + 24, sy);
        ctx.fillStyle = dark ? '#543D32' : '#966343';
        ctx.strokeStyle = pal.nearEdge;
        ctx.lineWidth = 1.8;
        ctx.fillRect(-11, -14, 22, 16);
        ctx.strokeRect(-11, -14, 22, 16);
        ctx.fillStyle = dark ? '#D4ECFF' : '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-15, -13);
        ctx.lineTo(0, -25);
        ctx.lineTo(15, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFD966';
        ctx.fillRect(-6, -10, 4, 4);
        ctx.fillRect(2, -10, 4, 4);
        ctx.restore();
      }
    }

    paintRidge(ctx, w, h, pMid, 22, midY, pal.midFill, pal.midEdge, 2.4);

    // Layer 3 (Near): Snowdrift mounds
    paintRidge(ctx, w, h, pNear, 20, (u) => h * 0.77 + Math.sin(u * 0.011 + 2.8) * 18, pal.nearFill, pal.nearEdge, 2.4);
  }

  private drawVolcanoParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pFar: number,
    pMid: number,
    pNear: number,
    pal: BiomeSkyPalette,
    decorTime: number
  ): void {
    // Smoking cone with a glowing crater and lava running down its flanks
    const vx = w * 0.74 + ((pFar * 0.35) % 120);
    const topY = h * 0.32;
    const footY = h * 0.82;
    const lip = 38;
    const foot = Math.min(270, h * 0.36);

    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.cloudEdge;
    for (let i = 4; i >= 0; i--) {
      const cycle = (decorTime * 0.07 + i * 0.2) % 1;
      const r = 13 + cycle * 24;
      ctx.globalAlpha = Math.min(1, (1 - cycle) * 2.2) * 0.9;
      ctx.fillStyle = mixColor(pal.cloudShade, pal.cloudFill, Math.min(1, cycle * 2));
      tracePuff(ctx, vx + Math.sin(cycle * 5 + 0.6) * 10 + cycle * 44, topY - 4 - cycle * 116, r, i * 1.3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    const flank = (side: 1 | -1, v: number) => vx + side * (lip + (foot - lip) * v ** 1.7);
    const levels = [0, 0.12, 0.26, 0.42, 0.6, 0.8, 1];
    const coneY = (v: number) => topY + (footY - topY) * v;
    ctx.beginPath();
    levels.forEach((v) => ctx.lineTo(flank(-1, v), coneY(v)));
    ctx.lineTo(flank(-1, 1), h);
    ctx.lineTo(flank(1, 1), h);
    [...levels].reverse().forEach((v) => ctx.lineTo(flank(1, v), coneY(v)));
    ctx.closePath();
    ctx.fillStyle = pal.farFill;
    ctx.fill();
    ctx.strokeStyle = pal.farEdge;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = pal.farEdge;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(vx + lip * 0.3, topY);
    levels.forEach((v) => ctx.lineTo(flank(1, v), coneY(v)));
    ctx.lineTo(vx + foot * 0.34, footY);
    ctx.lineTo(vx + foot * 0.2, coneY(0.5));
    ctx.lineTo(vx + lip * 0.62, coneY(0.2));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.farEdge;
    ctx.beginPath();
    ctx.ellipse(vx, topY, lip, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.landmarkAccent;
    ctx.beginPath();
    ctx.ellipse(vx, topY + 1.5, lip - 6, 4.6, 0, 0, TAU);
    ctx.fill();
    for (const [color, wide] of [
      ['#B8321A', 1],
      [pal.landmarkAccent, 0.55],
    ] as const) {
      ctx.fillStyle = color;
      for (const [sx, bend, reach, thick] of [
        [-12, -16, 0.52, 9],
        [4, 9, 0.72, 11],
        [19, 26, 0.36, 7],
      ] as const) {
        // Narrows on the way down, then swells into a round drip
        const end = reach * (0.84 + wide * 0.12);
        const midX = (v: number) => vx + sx + bend * (v / reach) ** 1.5 + Math.sin(v * 21 + sx) * 2.4 * (v / reach);
        const halfW = (v: number) => (thick - thick * 0.62 * (v / end)) * wide;
        const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => k * end);
        const tip = halfW(end) * 1.35;
        ctx.beginPath();
        steps.forEach((v) => ctx.lineTo(midX(v) - halfW(v), coneY(v) + 4));
        ctx.arc(midX(end), coneY(end) + 4 + tip, tip, Math.PI * 1.15, -Math.PI * 0.15, true);
        [...steps].reverse().forEach((v) => ctx.lineTo(midX(v) + halfW(v), coneY(v) + 4));
        ctx.closePath();
        ctx.fill();
      }
    }

    // Layer 2 (Mid): Jagged basalt crags & obsidian ridges
    paintRidge(ctx, w, h, pMid, 26, (u) => {
      const crag = Math.abs(Math.sin(u * 0.012)) * -44 + Math.cos(u * 0.029) * 14;
      return h * 0.72 + crag;
    }, pal.midFill, pal.midEdge, 2.4);

    // Layer 3 (Near): Basalt foothills with subtle warm lava rim
    paintRidge(ctx, w, h, pNear, 22, (u) => h * 0.79 + Math.sin(u * 0.014 + 1.2) * 20, pal.nearFill, pal.nearEdge, 2.4);
  }

  private drawMoonParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    pFar: number,
    pMid: number,
    pNear: number,
    pal: BiomeSkyPalette,
    decorTime: number
  ): void {
    // Layer 1 (Far): Distant sharp lunar crater horizon
    paintRidge(ctx, w, h, pFar, 24, (u) => h * 0.6 + Math.sin(u * 0.008) * 36 + Math.abs(Math.cos(u * 0.014)) * -18, pal.farFill, pal.farEdge, 2.2);

    // Layer 2 (Mid): Sweeping lunar mounds + retro toy observatory domes & radar dishes
    const midY = (wx: number) =>
      h * 0.69 + Math.sin(wx * 0.009 + 2.1) * 26 + Math.cos(wx * 0.02) * 10;
    const span = 340;
    const midStart = Math.floor((-pMid - 100) / span);
    const midEnd = Math.ceil((w - pMid + 100) / span);

    for (let cell = midStart; cell <= midEnd; cell++) {
      const wx = cell * span + 160;
      const sx = wx + pMid;
      const sy = midY(wx) + 3;
      ctx.save();
      ctx.translate(sx, sy);
      if (Math.abs(cell) % 2 === 0) {
        // Retro toy observatory dome
        ctx.fillStyle = pal.midEdge;
        ctx.strokeStyle = pal.nearEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 18, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.landmarkAccent;
        ctx.fillRect(-10, -8, 6, 4);
        ctx.fillRect(3, -8, 6, 4);
        // Antenna beacon
        ctx.strokeStyle = pal.landmarkAccent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(0, -28);
        ctx.stroke();
        const blink = decorTime === 0 || Math.sin(decorTime * 4 + cell) > 0;
        ctx.fillStyle = blink ? '#FFE066' : pal.landmarkAccent;
        ctx.beginPath();
        ctx.arc(0, -29, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Toy radar dish on a braced mast
        ctx.strokeStyle = pal.cloudFill;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-9, 6);
        ctx.lineTo(0, -16);
        ctx.lineTo(9, 6);
        ctx.moveTo(-5, -4);
        ctx.lineTo(5, -4);
        ctx.stroke();
        ctx.save();
        ctx.translate(0, -19);
        ctx.rotate(-0.7);
        ctx.fillStyle = pal.cloudFill;
        ctx.strokeStyle = pal.nearEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(4, -15);
        ctx.quadraticCurveTo(-13, 0, 4, 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(4, 0, 3.6, 15, 0, 0, TAU);
        ctx.fillStyle = pal.midEdge;
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = pal.landmarkAccent;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.fillStyle = pal.landmarkAccent;
        ctx.beginPath();
        ctx.arc(14.5, 0, 2.4, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    paintRidge(ctx, w, h, pMid, 22, midY, pal.midFill, pal.midEdge, 2.4);

    // Layer 3 (Near): Foreground crater rims
    paintRidge(ctx, w, h, pNear, 20, (u) => h * 0.78 + Math.sin(u * 0.012 + 0.5) * 18, pal.nearFill, pal.nearEdge, 2.4);
  }

  /** 3. Drifting biome atmospheric particles (paused when decorTime === 0). */
  drawAmbientWindParticles(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number,
    decorTime: number
  ): void {
    const kind = state.biome.particleKind;
    if (kind === 'none') return;
    const windVel = state.wind * 0.012;

    ctx.save();
    for (const p of this.ambient) {
      const px = (((p.x + decorTime * (windVel * p.speed + 0.008)) % 1) + 1) % 1;
      const verticalDir = kind === 'ember' ? -0.055 : kind === 'star' ? 0.006 : 0.04;
      const py = (((p.y + decorTime * verticalDir * p.speed) % 1) + 1) % 1;
      const x = px * w;
      const y = py * h;

      if (kind === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sand') {
        // Tapered gust streaks leaning into the wind
        const len = p.size * (3 + Math.abs(state.wind) * 0.16);
        const dir = state.wind < 0 ? -1 : 1;
        ctx.fillStyle = 'rgba(255, 232, 178, 0.6)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - dir * len * 0.4, y - 2.4, x - dir * len, y - 1.2);
        ctx.quadraticCurveTo(x - dir * len * 0.4, y + 1.2, x, y);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.32, 0, TAU);
        ctx.fill();
      } else if (kind === 'ember') {
        ctx.fillStyle = p.size > 4 ? 'rgba(255, 224, 102, 0.82)' : 'rgba(255, 132, 42, 0.78)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'leaf') {
        if (Math.abs(state.wind) < 1 && p.size > 3.6) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(decorTime * 1.4 + p.phase);
        ctx.fillStyle = 'rgba(132, 206, 92, 0.85)';
        ctx.beginPath();
        ctx.moveTo(-p.size * 1.5, 0);
        ctx.quadraticCurveTo(0, -p.size, p.size * 1.5, 0);
        ctx.quadraticCurveTo(0, p.size, -p.size * 1.5, 0);
        ctx.fill();
        ctx.restore();
      } else if (kind === 'star') {
        const r = p.size * 0.9;
        ctx.fillStyle = 'rgba(150, 238, 255, 0.6)';
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * 4. Illustrated stratified destructible terrain.
   * Strictly follows `terrain.heights[i]` so physics hitboxes & tank placement match pixel-for-pixel.
   */
  drawTerrain(
    ctx: CanvasRenderingContext2D,
    terrain: DestructibleTerrain,
    dark: boolean,
    viewLeftX: number,
    viewRightX: number
  ): void {
    const bId = terrain.biomeId;
    const art = getGroundArt(bId, dark);
    const pal = art.pal;
    const initHeights = this.getInitialHeights(terrain);

    const { step, heights, width: w } = terrain;
    const last = heights.length - 1;
    const bottom = terrain.height + GROUND_MARGIN;
    const apron = 360;
    const iStart = Math.max(0, Math.floor((viewLeftX - 64) / step));
    const iEnd = Math.min(last, Math.ceil((viewRightX + 64) / step));
    const leftX = iStart === 0 ? -apron : iStart * step;
    const rightX = iEnd === last ? w + apron : iEnd * step;

    const traceSurface = () => {
      ctx.moveTo(leftX, heights[iStart]);
      for (let i = iStart; i <= iEnd; i++) ctx.lineTo(i * step, heights[i]);
      ctx.lineTo(rightX, heights[iEnd]);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // A. Strata, buried stones and surface crust, all clipped to the exact terrain body
    ctx.save();
    ctx.beginPath();
    traceSurface();
    ctx.lineTo(rightX, bottom);
    ctx.lineTo(leftX, bottom);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = this.getPattern(ctx, art) ?? pal.base;
    ctx.fillRect(leftX, 0, rightX - leftX, bottom);
    this.drawBuriedThings(ctx, terrain, initHeights, art, leftX, rightX, bottom);

    /** Fills the band between the surface and a copy of it pushed `depth(i)` into the ground. */
    const fillStrip = (depth: (i: number) => number, color: string) => {
      ctx.beginPath();
      traceSurface();
      ctx.lineTo(rightX, heights[iEnd] + depth(iEnd));
      for (let i = iEnd; i >= iStart; i--) {
        const dy = heights[Math.min(last, i + 1)] - heights[Math.max(0, i - 1)];
        const len = Math.hypot(step * 2, dy);
        const d = depth(i);
        ctx.lineTo(i * step - (dy / len) * d, heights[i] + ((step * 2) / len) * d);
      }
      ctx.lineTo(leftX, heights[iStart] + depth(iStart));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    const carved = (i: number) => heights[i] - initHeights[i];
    // Turf thins out over the first few units of digging while the scorched rim thickens to match
    const turf = (i: number) => Math.max(0, Math.min(1, 1.25 - carved(i) * 0.25));
    const burn = (i: number) => Math.max(0, Math.min(1, carved(i) * 0.16 - 0.16));
    const ragged = (i: number) => Math.sin(i * 0.83) * 0.5 + Math.sin(i * 0.31 + 1.7) * 0.5;
    const rough = bId === 'volcano' || bId === 'moon' ? 0.3 : 0.16;

    fillStrip((i) => 14.5 * turf(i) * (1 + ragged(i) * rough), pal.crustShadow);
    fillStrip((i) => 10.5 * turf(i) * (1 + ragged(i + 3) * rough), pal.crustMid);
    if (bId === 'valley' || bId === 'frost') {
      // Turf and snow hang over the earth in soft clumps
      ctx.fillStyle = pal.crustMid;
      ctx.beginPath();
      for (let i = iStart + ((4 - (iStart % 4)) % 4); i <= iEnd; i += 4) {
        if (carved(i) > 1 || carved(Math.min(last, i + 2)) > 1 || carved(Math.max(0, i - 2)) > 1) continue;
        const y = heights[i] + 8.5;
        const r = 3.6 + colHash(i, 31) * 5;
        ctx.moveTo(i * step + r, y);
        ctx.arc(i * step, y, r, 0, TAU);
      }
      ctx.fill();
    }
    fillStrip((i) => 5.4 * turf(i), pal.crustTop);

    let anyBurn = false;
    for (let i = iStart; i <= iEnd && !anyBurn; i++) anyBurn = burn(i) > 0;
    if (anyBurn) {
      fillStrip((i) => 16 * burn(i) * (1 + ragged(i) * 0.34), pal.scorch[0]);
      fillStrip((i) => 9.5 * burn(i) * (1 + ragged(i + 5) * 0.34), pal.scorch[1]);
      fillStrip((i) => 4.6 * burn(i) * (1 + ragged(i + 9) * 0.25), pal.scorch[2]);
      this.drawCraterRubble(ctx, terrain, burn, pal, iStart, iEnd);
    }
    ctx.restore();

    // B. Surface props sit on untouched ground only, so a blast clears them
    this.drawSurfaceMicroProps(ctx, terrain, initHeights, pal, iStart, iEnd, dark);

    // C. Ink outline centred on the exact destructible silhouette
    ctx.beginPath();
    traceSurface();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    ctx.restore();
  }

  /** Stones and keepsakes placed by world position, so no stretch of ground looks like another. */
  private drawBuriedThings(
    ctx: CanvasRenderingContext2D,
    terrain: DestructibleTerrain,
    initHeights: Float32Array,
    art: GroundArt,
    leftX: number,
    rightX: number,
    bottom: number
  ): void {
    const cellW = 62;
    const cellH = 46;
    const { step, heights } = terrain;
    const fill = BURIED[terrain.biomeId].fill;
    const salt = Math.round(initHeights[0] * 8) + Math.round(initHeights[initHeights.length >> 1] * 8) * 31;
    const c0 = Math.floor(leftX / cellW) - 1;
    const c1 = Math.ceil(rightX / cellW) + 1;
    const r0 = Math.floor((terrain.height * 0.34) / cellH);
    const r1 = Math.ceil(bottom / cellH);

    for (let c = c0; c <= c1; c++) {
      for (let r = r0; r <= r1; r++) {
        const id = c * 97 + r * 7919 + salt;
        const roll = colHash(id, 401);
        const isRare = roll > 0.986;
        if (!isRare && roll > fill) continue;
        const x = (c + 0.5 + (r % 2) * 0.5 + (colHash(id, 13) - 0.5) * 0.8) * cellW;
        const y = (r + 0.5 + (colHash(id, 29) - 0.5) * 0.8) * cellH;
        const i = Math.max(0, Math.min(heights.length - 1, Math.round(x / step)));
        if (y < initHeights[i] + 26 || y < heights[i] - 24) continue;

        const set = isRare ? art.rare : art.common;
        const stamp = set[Math.floor(colHash(id, 53) * set.length)];
        const size = STAMP_UNITS * (isRare ? 0.78 : 0.42 + colHash(id, 71) * 0.44);
        const flip = colHash(id, 83) < 0.5 ? -1 : 1;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((colHash(id, 97) - 0.5) * (isRare ? 0.9 : 0.7));
        ctx.scale(flip, 1);
        ctx.drawImage(stamp, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
  }

  /** Cracks and loose chips under a blast mark (drawn inside the terrain clip). */
  private drawCraterRubble(
    ctx: CanvasRenderingContext2D,
    terrain: DestructibleTerrain,
    burn: (i: number) => number,
    pal: StrataPalette,
    iStart: number,
    iEnd: number
  ): void {
    const { step, heights } = terrain;
    const frost = terrain.biomeId === 'frost';
    ctx.beginPath();
    for (let i = iStart - (iStart % 7) + 7; i < iEnd; i += 7) {
      if (burn(i) < 0.9) continue;
      const x = i * step + (colHash(i, 211) - 0.5) * 14;
      const y = heights[i] + 9;
      const lean = (colHash(i, 223) - 0.5) * 16;
      const len = 9 + colHash(i, 227) * 13;
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y + len * 0.5);
      ctx.lineTo(x + lean * 0.5, y + len);
    }
    ctx.strokeStyle = frost ? 'rgba(236, 250, 255, 0.85)' : pal.scorch[1];
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.beginPath();
    for (let i = iStart - (iStart % 5) + 5; i < iEnd; i += 5) {
      if (burn(i) < 0.9 || colHash(i, 239) > 0.6) continue;
      const x = i * step;
      const y = heights[i] + 11 + colHash(i, 241) * 7;
      const s = 2 + colHash(i, 251) * 2.4;
      ctx.moveTo(x - s, y + s * 0.5);
      ctx.lineTo(x - s * 0.3, y - s * 0.8);
      ctx.lineTo(x + s, y - s * 0.2);
      ctx.lineTo(x + s * 0.5, y + s * 0.8);
      ctx.closePath();
    }
    ctx.fillStyle = pal.pebbleA;
    ctx.fill();
    ctx.strokeStyle = pal.pebbleEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  private drawSurfaceMicroProps(
    ctx: CanvasRenderingContext2D,
    terrain: DestructibleTerrain,
    initHeights: Float32Array,
    pal: StrataPalette,
    iStart: number,
    iEnd: number,
    dark: boolean
  ): void {
    const bId = terrain.biomeId;
    const { step, heights } = terrain;
    const last = heights.length - 1;
    // Softer than the ground ink, so small growth does not read as spikes
    const edge = mixColor(pal.crustShadow, pal.outline, 0.45);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.2;

    for (let i = iStart - (iStart % 5) + 5; i < iEnd; i += 5) {
      const l = Math.max(0, i - 3);
      const r = Math.min(last, i + 3);
      if (Math.max(heights[l] - initHeights[l], heights[i] - initHeights[i], heights[r] - initHeights[r]) > 1) continue;
      if (Math.abs(heights[r] - heights[l]) / (step * 6) > 0.85) continue;

      const r1 = colHash(i, 101);
      const r2 = colHash(i, 307);
      ctx.save();
      ctx.translate(i * step, heights[i]);
      if (bId !== 'valley' && r1 < 0.45) {
        // Stones and drifts lie along the slope; plants and crystals stay upright
        ctx.rotate(Math.atan2(heights[r] - heights[l], (r - l) * step));
      }

      if (bId === 'valley') {
        if (r1 < 0.58) {
          const s = 0.7 + r2 * 0.5;
          ctx.scale(s, s);
          ctx.fillStyle = r2 > 0.5 ? pal.crustTop : pal.crustMid;
          ctx.beginPath();
          ctx.moveTo(-5, 1);
          ctx.quadraticCurveTo(-6, -6, -9, -9);
          ctx.quadraticCurveTo(-3, -7, -1.5, -1);
          ctx.quadraticCurveTo(-2, -9, 1, -13);
          ctx.quadraticCurveTo(3, -7, 1.8, -1);
          ctx.quadraticCurveTo(4, -6, 8.5, -8);
          ctx.quadraticCurveTo(6, -4, 5, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (r1 > 0.955) {
          // Toadstool
          ctx.fillStyle = dark ? '#C9BFA6' : '#FFF6E0';
          ctx.beginPath();
          ctx.moveTo(-2.4, 1);
          ctx.lineTo(-1.8, -6);
          ctx.lineTo(1.8, -6);
          ctx.lineTo(2.4, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = dark ? '#B8453A' : '#E5523F';
          ctx.beginPath();
          ctx.moveTo(-6.5, -5);
          ctx.bezierCurveTo(-6, -14, 6, -14, 6.5, -5);
          ctx.quadraticCurveTo(0, -3.4, -6.5, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF6E0';
          ctx.beginPath();
          ctx.arc(-2.4, -7.6, 1.3, 0, TAU);
          ctx.arc(2.2, -8.8, 1.1, 0, TAU);
          ctx.fill();
        } else if (r1 > 0.76) {
          const petal = r2 < 0.34 ? '#FFF9E0' : r2 < 0.68 ? '#FFE066' : '#FF94B8';
          ctx.strokeStyle = pal.crustShadow;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(0, 0.5);
          ctx.quadraticCurveTo(1.5, -4, 0, -8);
          ctx.stroke();
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * TAU;
            ctx.moveTo(Math.cos(a) * 2.7 + 2.1, -8 + Math.sin(a) * 2.7);
            ctx.arc(Math.cos(a) * 2.7, -8 + Math.sin(a) * 2.7, 2.1, 0, TAU);
          }
          ctx.strokeStyle = edge;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = petal;
          ctx.fill();
          ctx.fillStyle = '#F5A623';
          ctx.beginPath();
          ctx.arc(0, -8, 1.7, 0, TAU);
          ctx.fill();
        }
      } else if (bId === 'desert') {
        if (r1 < 0.3) {
          ctx.fillStyle = r2 > 0.5 ? pal.pebbleA : pal.pebbleB;
          ctx.beginPath();
          ctx.moveTo(-6, 1);
          ctx.quadraticCurveTo(-5, -5, 0, -4.4);
          ctx.quadraticCurveTo(6, -4, 6.5, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (r1 > 0.95) {
          // Barrel cactus with a bloom
          ctx.fillStyle = dark ? '#56803F' : '#6FA84C';
          ctx.beginPath();
          ctx.moveTo(-5, 1);
          ctx.bezierCurveTo(-8, -12, 8, -12, 5, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-1.6, 0);
          ctx.quadraticCurveTo(-2.6, -5, -1, -8.4);
          ctx.moveTo(1.8, 0);
          ctx.quadraticCurveTo(2.8, -5, 1.2, -8.4);
          ctx.stroke();
          ctx.fillStyle = '#FF7FA8';
          ctx.beginPath();
          ctx.arc(0, -9.4, 2.2, 0, TAU);
          ctx.fill();
          ctx.stroke();
        } else if (r1 > 0.8) {
          // Dry sprig
          ctx.strokeStyle = dark ? '#8F7A40' : '#8A6A2C';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(-5, -7);
          ctx.quadraticCurveTo(-3, -2, 0, 0.5);
          ctx.quadraticCurveTo(0.6, -5, -0.6, -9.5);
          ctx.moveTo(0, 0.5);
          ctx.quadraticCurveTo(3, -3, 5.5, -7.5);
          ctx.stroke();
        }
      } else if (bId === 'frost') {
        if (r1 < 0.28) {
          // Soft snow mound
          ctx.fillStyle = pal.crustTop;
          ctx.beginPath();
          ctx.moveTo(-8, 1);
          ctx.quadraticCurveTo(-5, -5 - r2 * 2, 0, -4.4 - r2 * 2);
          ctx.quadraticCurveTo(6, -4, 8, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (r1 > 0.86) {
          // Ice crystals
          for (const [x, tall] of [[-3, 7], [3.4, 6], [0, 11]] as const) {
            ctx.fillStyle = x ? pal.pebbleA : '#E4FAFF';
            ctx.beginPath();
            ctx.moveTo(x - 2.6, 1);
            ctx.lineTo(x * 1.5 - 1.6, -tall * 0.6);
            ctx.lineTo(x * 1.7, -tall);
            ctx.lineTo(x * 1.5 + 1.8, -tall * 0.6);
            ctx.lineTo(x + 2.6, 1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      } else if (bId === 'volcano') {
        if (r1 < 0.4) {
          const s = 0.75 + r2 * 0.6;
          ctx.scale(s, s);
          ctx.fillStyle = r2 > 0.4 ? pal.crustTop : pal.pebbleB;
          ctx.beginPath();
          ctx.moveTo(-6, 1);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-0.5, -6.5);
          ctx.lineTo(4, -3.6);
          ctx.lineTo(6, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (r2 > 0.7) {
            ctx.strokeStyle = '#FF9A3C';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-1, -4);
            ctx.lineTo(1, -1.6);
            ctx.lineTo(0, 0.4);
            ctx.stroke();
          }
        }
      } else if (r1 < 0.26) {
        ctx.fillStyle = pal.crustTop;
        ctx.beginPath();
        ctx.moveTo(-5.5, 1);
        ctx.quadraticCurveTo(-4.4, -4.6, 0, -4);
        ctx.quadraticCurveTo(5, -3.8, 5.5, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (r1 > 0.9) {
        // Glowing moon crystal
        ctx.fillStyle = r2 > 0.5 ? '#86ECFF' : '#D9B8FF';
        ctx.beginPath();
        ctx.moveTo(-3, 1);
        ctx.lineTo(-3.6, -5.5);
        ctx.lineTo(-0.6, -10.5);
        ctx.lineTo(3, -6);
        ctx.lineTo(3, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /** 5. Bubbling storybook magma lake for Volcano Ridge. */
  drawLavaLake(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    decorTime: number
  ): void {
    const lavaY = state.lavaY;
    if (lavaY === null) return;

    ctx.save();
    const grad = ctx.createLinearGradient(0, lavaY - 8, 0, state.worldHeight + 40);
    grad.addColorStop(0, '#FFF08A');
    grad.addColorStop(0.2, '#FF8C2B');
    grad.addColorStop(0.65, '#E03B24');
    grad.addColorStop(1, '#8C141E');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-360, state.worldHeight + GROUND_MARGIN);
    for (let x = -360; x <= state.worldWidth + 360; x += 24) {
      const wave =
        Math.sin(x * 0.036 + decorTime * 4.2) * 3.8 +
        Math.cos(x * 0.07 - decorTime * 2.6) * 1.6;
      ctx.lineTo(x, lavaY + wave);
    }
    ctx.lineTo(state.worldWidth + 360, state.worldHeight + GROUND_MARGIN);
    ctx.closePath();
    ctx.fill();

    // Bright molten foam crest & ink outline
    ctx.beginPath();
    for (let x = -360; x <= state.worldWidth + 360; x += 24) {
      const wave =
        Math.sin(x * 0.036 + decorTime * 4.2) * 3.8 +
        Math.cos(x * 0.07 - decorTime * 2.6) * 1.6;
      if (x === -360) ctx.moveTo(x, lavaY + wave);
      else ctx.lineTo(x, lavaY + wave);
    }
    ctx.strokeStyle = '#FFF5B0';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Occasional magma bubbles
    for (let bx = -300; bx < state.worldWidth + 340; bx += 130) {
      const phase = ((decorTime * 0.75 + colHash(bx, 55)) % 1 + 1) % 1;
      const r = Math.sin(phase * Math.PI) * 6.5;
      if (r < 1.2) continue;
      ctx.fillStyle = '#FFE46B';
      ctx.strokeStyle = '#A82616';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, lavaY + 2 - r * 0.5, r, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
