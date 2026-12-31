import * as THREE from 'three';
import type { CosmoGulpPilotId } from './types';

/**
 * Frees everything a stage created. Session-cached geometries and textures carry
 * `userData.sharedPool = true` and are skipped, so a rematch reuses them.
 */
export class DisposalRegistry {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly lights = new Set<THREE.Light>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    if (!geo.userData?.sharedPool) this.geometries.add(geo);
    return geo;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    if (!tex.userData?.sharedPool) this.textures.add(tex);
    return tex;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.add(mat);
    return mat;
  }

  trackObject<T extends THREE.Object3D>(obj: T): T {
    obj.traverse((child) => {
      const mesh = child as Partial<THREE.Mesh>;
      if (mesh.geometry instanceof THREE.BufferGeometry) this.trackGeo(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) if (m instanceof THREE.Material) this.trackMat(m);
      if (child instanceof THREE.Light) this.lights.add(child);
    });
    return obj;
  }

  disposeAll(scene?: THREE.Scene): void {
    if (scene) {
      this.trackObject(scene);
      scene.background = null;
      scene.clear();
    }
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    for (const l of this.lights) l.dispose();
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
    this.lights.clear();
  }
}

/** Display-space colour for the unlit layers, which write sRGB values straight to the screen. */
export const srgb = (hex: number | string): THREE.Vector3 => {
  const n = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex;
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const FONT = 'Fredoka';
const INK = '#0A2E36';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

function shared(tex: THREE.CanvasTexture): THREE.CanvasTexture {
  tex.userData.sharedPool = true;
  return tex;
}

/* ---- FX sheet: numerals, words and particle shapes ---- */

const SHEET = 1024;
const CELL = 128;
const COLS = SHEET / CELL;

/** Cell index on the sheet. 0..9 are the numerals. */
export const FX_CELL = {
  PLUS: 10,
  TEN: 11,
  PUFF: 12,
  STAR: 13,
  CONFETTI: 14,
  SPARK: 15,
  PETAL: 16,
  RINGLET: 17,
  BUBBLE: 18,
  COMET: 19,
  SEED: 20,
  CUBE: 21,
  BOLT: 22,
  PRISM: 23,
  /** The two letters "LV" in one cell. */
  LV: 48,
} as const;

export const FX_WORD = {
  LEVEL_UP: 'LV UP!',
  CHOMP: 'CHOMP!',
  BOUNTY: 'BOUNTY!',
  JACKPOT: 'JACKPOT!',
  FEVER: 'FEVER x5!',
} as const;
export type FxWord = (typeof FX_WORD)[keyof typeof FX_WORD];
const WORD_LAYOUT: Record<FxWord, { row: number; col: number; span: number; px: number }> = {
  'LV UP!': { row: 4, col: 0, span: 4, px: 104 },
  'CHOMP!': { row: 5, col: 0, span: 4, px: 104 },
  'BOUNTY!': { row: 4, col: 4, span: 4, px: 96 },
  'JACKPOT!': { row: 5, col: 4, span: 4, px: 88 },
  'FEVER x5!': { row: 7, col: 0, span: 4, px: 84 },
};

export interface SheetRect {
  u: number;
  v: number;
  du: number;
  dv: number;
  /** Ink width divided by cell height, for spacing glyphs. */
  advance: number;
}

const advances = new Float32Array(COLS * COLS).fill(1);
let sheet: THREE.CanvasTexture | null = null;

export function fxCellRect(cell: number): SheetRect {
  return {
    u: (cell % COLS) / COLS,
    v: Math.floor(cell / COLS) / COLS,
    du: 1 / COLS,
    dv: 1 / COLS,
    advance: advances[cell],
  };
}

export function fxWordRect(word: FxWord): SheetRect {
  const layout = WORD_LAYOUT[word];
  return { u: layout.col / COLS, v: layout.row / COLS, du: layout.span / COLS, dv: 1 / COLS, advance: layout.span };
}

function starPath(ctx: CanvasRenderingContext2D, points: number, outer: number, inner: number): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

/** Shapes are near white so the particle colour tints them; shading is baked in. */
const SHAPES: Partial<Record<number, (ctx: CanvasRenderingContext2D) => void>> = {
  [FX_CELL.PUFF]: (c) => {
    for (const [x, y, r] of [[-20, 10, 26], [20, 12, 24], [0, -12, 32]]) {
      c.fillStyle = 'rgba(190,206,212,1)';
      c.beginPath(); c.arc(x, y + 5, r, 0, 7); c.fill();
    }
    for (const [x, y, r] of [[-20, 6, 25], [20, 8, 23], [0, -16, 31]]) {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  },
  [FX_CELL.STAR]: (c) => {
    c.lineJoin = 'round';
    starPath(c, 5, 46, 23);
    c.strokeStyle = 'rgba(120,84,20,1)'; c.lineWidth = 12; c.stroke();
    c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(44, -14); c.lineTo(21, 7); c.lineTo(27, 37); c.lineTo(0, 23); c.fill();
  },
  [FX_CELL.CONFETTI]: (c) => {
    c.rotate(0.3);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.roundRect(-34, -20, 68, 40, 9); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-34, 4, 68, 12);
  },
  [FX_CELL.SPARK]: (c) => { starPath(c, 4, 54, 13); c.fillStyle = '#ffffff'; c.fill(); },
  [FX_CELL.PETAL]: (c) => {
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(0, 50); c.bezierCurveTo(-46, 14, -34, -44, 0, -50); c.bezierCurveTo(34, -44, 46, 14, 0, 50); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -22); c.stroke();
  },
  [FX_CELL.RINGLET]: (c) => { c.strokeStyle = '#ffffff'; c.lineWidth = 13; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.stroke(); },
  [FX_CELL.BUBBLE]: (c) => {
    c.fillStyle = 'rgba(255,255,255,0.32)'; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.stroke();
    c.lineCap = 'round'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 28, 3.5, 4.5); c.stroke();
  },
  [FX_CELL.COMET]: (c) => {
    const g = c.createLinearGradient(0, -20, 0, 56);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(-20, -16); c.lineTo(0, 56); c.lineTo(20, -16); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -22, 24, 0, 7); c.fill();
  },
  [FX_CELL.SEED]: (c) => {
    c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 6;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(0, 14); c.lineTo(Math.sin(i * 0.42) * 46, 14 - Math.cos(i * 0.42) * 50); c.stroke(); }
    c.lineWidth = 9; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 46); c.stroke();
  },
  [FX_CELL.CUBE]: (c) => {
    c.lineJoin = 'round';
    c.beginPath(); c.roundRect(-34, -34, 68, 68, 10);
    c.strokeStyle = 'rgba(10,46,54,0.88)'; c.lineWidth = 10; c.stroke();
    c.fillStyle = '#ffffff'; c.fill();
    // Voxel bevel planes so tinted cubes pop like arcade blocks.
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.beginPath(); c.moveTo(34, -26); c.lineTo(34, 24); c.arcTo(34, 34, 24, 34, 10);
    c.lineTo(-24, 34); c.lineTo(-14, 18); c.lineTo(18, 18); c.lineTo(18, -14); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.10)';
    c.beginPath(); c.moveTo(-24, 34); c.lineTo(-34, 24); c.lineTo(-34, -24); c.lineTo(-18, -14); c.lineTo(-18, 18); c.closePath(); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.roundRect(-20, -20, 40, 40, 5); c.fill();
  },
  [FX_CELL.BOLT]: (c) => {
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(12, -52); c.lineTo(-30, 6); c.lineTo(-2, 6);
    c.lineTo(-14, 52); c.lineTo(32, -8); c.lineTo(2, -8);
    c.closePath();
    c.strokeStyle = 'rgba(10,46,54,0.88)'; c.lineWidth = 12; c.stroke();
    c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = 'rgba(0,0,0,0.14)';
    c.beginPath(); c.moveTo(2, -8); c.lineTo(32, -8); c.lineTo(-14, 52); c.lineTo(0, 6); c.closePath(); c.fill();
  },
  [FX_CELL.PRISM]: (c) => {
    c.lineJoin = 'round';
    const outer = [[0, -52], [18, -16], [46, 0], [18, 16], [0, 52], [-18, 16], [-46, 0], [-18, -16]] as const;
    c.beginPath();
    c.moveTo(outer[0][0], outer[0][1]);
    for (let i = 1; i < outer.length; i++) c.lineTo(outer[i][0], outer[i][1]);
    c.closePath();
    c.strokeStyle = 'rgba(10,46,54,0.72)'; c.lineWidth = 10; c.stroke();
    c.fillStyle = '#ffffff'; c.fill();
    // Faceted crystal shading.
    c.fillStyle = 'rgba(0,0,0,0.14)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(18, -16); c.lineTo(46, 0); c.lineTo(18, 16); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(18, 16); c.lineTo(0, 52); c.lineTo(-18, 16); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.08)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-18, 16); c.lineTo(-46, 0); c.lineTo(-18, -16); c.closePath(); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(0, -18); c.lineTo(12, 0); c.lineTo(0, 18); c.lineTo(-12, 0); c.closePath(); c.fill();
  },
};

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  px: number,
  stroke: number,
  maxWidth = 0,
): number {
  let size = px;
  ctx.font = `600 ${size}px ${FONT}, ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  let m = ctx.measureText(text);
  if (maxWidth > 0 && m.width + stroke > maxWidth) {
    const scale = Math.max(0.5, (maxWidth - stroke) / Math.max(1, m.width));
    size = Math.floor(px * scale);
    ctx.font = `600 ${size}px ${FONT}, ui-rounded, system-ui, sans-serif`;
    m = ctx.measureText(text);
  }
  const y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  if (stroke > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = stroke;
    ctx.strokeText(text, cx, y);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, cx, y);
  return m.width;
}

function paintSheet(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, SHEET, SHEET);
  const at = (cell: number): [number, number] => [(cell % COLS) * CELL + CELL / 2, Math.floor(cell / COLS) * CELL + CELL / 2];
  for (let d = 0; d <= FX_CELL.TEN; d++) {
    const text = d < 10 ? String(d) : d === FX_CELL.PLUS ? '+' : '10';
    const w = drawText(ctx, text, ...at(d), text === '10' ? 84 : 104, 20);
    advances[d] = (w + 8) / CELL;
  }
  advances[FX_CELL.LV] = (drawText(ctx, 'LV', ...at(FX_CELL.LV), 84, 20) + 12) / CELL;
  for (const word of Object.keys(WORD_LAYOUT) as FxWord[]) {
    const layout = WORD_LAYOUT[word];
    const cx = (layout.col + layout.span / 2) * CELL;
    const cy = layout.row * CELL + CELL / 2;
    drawText(ctx, word, cx, cy, layout.px, 18, layout.span * CELL - 24);
  }
  for (const key of Object.keys(SHAPES)) {
    const cell = Number(key);
    ctx.save();
    ctx.translate(...at(cell));
    SHAPES[cell]!(ctx);
    ctx.restore();
  }
}

/**
 * Session-cached. Values are stored premultiplied and in display space, so layers that use it must
 * blend premultiplied and skip the output colour conversion.
 */
export function getFxSheet(): THREE.CanvasTexture {
  if (sheet) return sheet;
  const [canvas, ctx] = makeCanvas(SHEET, SHEET);
  paintSheet(ctx);
  const tex = shared(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.NoColorSpace;
  tex.premultiplyAlpha = true;
  tex.flipY = false;
  tex.anisotropy = 2;
  sheet = tex;
  if (document.fonts && !document.fonts.check(`600 104px ${FONT}`)) {
    // Same canvas size, so the second upload fits the storage the first one allocated.
    void document.fonts.load(`600 104px ${FONT}`, '0123456789+LVUPCHOMBNTYJAKFREx5!').then(() => {
      paintSheet(ctx);
      tex.needsUpdate = true;
    }, () => undefined);
  }
  return tex;
}

/* ---- Hole interior ---- */

let galaxy: THREE.CanvasTexture | null = null;
let starTile: THREE.CanvasTexture | null = null;

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Spiral seen on the pit floor. */
export function getGalaxyTexture(): THREE.CanvasTexture {
  if (galaxy) return galaxy;
  const N = 512, H = N / 2, rng = seeded(41);
  const [canvas, full] = makeCanvas(N, N);
  // The mist is painted small and scaled up, which smooths out its 8-bit steps.
  const [mist, ctx] = makeCanvas(N / 4, N / 4);
  ctx.fillStyle = '#050812';
  ctx.fillRect(0, 0, N, N);
  ctx.scale(0.25, 0.25);
  ctx.translate(H, H);
  ctx.globalCompositeOperation = 'lighter';
  const arms = ['56,170,176', '96,110,190', '217,164,65'];
  for (let i = 0; i < 1500; i++) {
    const t = rng() ** 0.8, arm = i % 3;
    const a = arm * 2.094 + t * 5.2 + (rng() - 0.5) * (0.35 + t * 0.7);
    const r = t * H * 0.9, x = Math.cos(a) * r, y = Math.sin(a) * r, s = 5 + rng() * 17 * (1 - t * 0.4);
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, `rgba(${arms[arm]},${0.085 * (1 - t * 0.75)})`);
    g.addColorStop(1, `rgba(${arms[arm]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - s, y - s, s * 2, s * 2);
  }
  full.imageSmoothingQuality = 'high';
  full.drawImage(mist, 0, 0, N, N);
  full.translate(H, H);
  for (let i = 0; i < 90; i++) {
    const a = rng() * 6.283, r = Math.sqrt(rng()) * H * 0.88, s = 1.2 + rng() * 2.6;
    full.fillStyle = `rgba(255,243,209,${0.45 + rng() * 0.55})`;
    full.beginPath(); full.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); full.fill();
  }
  galaxy = shared(new THREE.CanvasTexture(canvas));
  galaxy.colorSpace = THREE.NoColorSpace;
  return galaxy;
}

/** Repeating star specks for the pit wall: brightness in red. */
export function getStarTile(): THREE.CanvasTexture {
  if (starTile) return starTile;
  const N = 256, rng = seeded(7);
  const [canvas, ctx] = makeCanvas(N, N);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 26; i++) {
    const s = 1.6 + rng() * 3.4, x = 8 + rng() * (N - 16), y = 8 + rng() * (N - 16);
    ctx.fillStyle = `rgba(255,255,255,${0.4 + rng() * 0.6})`;
    ctx.save(); ctx.translate(x, y);
    if (s > 3.6) { starPath(ctx, 4, s * 1.9, s * 0.6); ctx.fill(); } else { ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  starTile = shared(new THREE.CanvasTexture(canvas));
  starTile.colorSpace = THREE.NoColorSpace;
  starTile.wrapS = starTile.wrapT = THREE.RepeatWrapping;
  return starTile;
}

/* ---- Pilot faces ---- */

const FACE = 256;
const FACE_COLS = 8;
const FACE_ROWS = 3;
export const PILOT_FACE_ORDER: readonly CosmoGulpPilotId[] = ['zib', 'luma', 'bloop', 'kiki', 'boto', 'nova'];
/** Sheet slot that stays pure white, for every part that is not a face. */
export const PILOT_PLAIN_SLOT = 7;
let faces: THREE.CanvasTexture | null = null;

type Ctx = CanvasRenderingContext2D;
type FaceMood = 0 | 1 | 2;
const dot = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void => {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
};
const eyes = (c: Ctx, gap: number, y: number, r: number, ink = INK): void => {
  for (const s of [-1, 1]) {
    dot(c, s * gap, y, r, r * 1.2, ink);
    dot(c, s * gap + r * 0.3, y - r * 0.45, r * 0.38, r * 0.38, '#ffffff');
  }
};
const happyEyes = (c: Ctx, gap: number, y: number, r: number, ink = INK): void => {
  c.strokeStyle = ink; c.lineWidth = Math.max(7, r * 0.46); c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath(); c.arc(s * gap, y + r * 0.4, r * 0.92, Math.PI + 0.32, Math.PI * 2 - 0.32); c.stroke();
  }
};
const shockEyes = (c: Ctx, gap: number, y: number, r: number, ink = INK): void => {
  for (const s of [-1, 1]) {
    dot(c, s * gap, y, r * 1.18, r * 1.28, ink);
    dot(c, s * gap, y, r * 0.92, r * 1.02, '#ffffff');
    dot(c, s * gap, y + r * 0.08, r * 0.42, r * 0.46, ink);
    dot(c, s * gap + r * 0.2, y - r * 0.16, r * 0.19, r * 0.19, '#ffffff');
  }
};
const smile = (c: Ctx, y: number, r: number, ink = INK): void => {
  c.strokeStyle = ink; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.arc(0, y, r, 0.35, Math.PI - 0.35); c.stroke();
};
const openGrin = (c: Ctx, y: number, w: number, h: number, ink = INK): void => {
  c.save();
  c.beginPath();
  c.moveTo(-w, y); c.lineTo(w, y);
  c.bezierCurveTo(w * 0.96, y + h, -w * 0.96, y + h, -w, y);
  c.closePath();
  c.fillStyle = '#3B1020'; c.fill();
  c.clip();
  dot(c, 0, y + h * 0.88, w * 0.62, h * 0.45, '#F26B7A');
  c.restore();
  c.strokeStyle = ink; c.lineWidth = 7; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-w, y); c.lineTo(w, y);
  c.bezierCurveTo(w * 0.96, y + h, -w * 0.96, y + h, -w, y);
  c.closePath();
  c.stroke();
};
const worriedMouth = (c: Ctx, y: number, w: number, ink = INK): void => {
  c.strokeStyle = ink; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-w, y + 6);
  c.quadraticCurveTo(-w * 0.5, y - 8, 0, y + 6);
  c.quadraticCurveTo(w * 0.5, y + 20, w, y + 6);
  c.stroke();
};
const sweatDrop = (c: Ctx, x: number, y: number): void => {
  c.save();
  c.translate(x, y);
  c.rotate(0.18);
  c.beginPath();
  c.moveTo(0, -24);
  c.bezierCurveTo(20, -2, 20, 22, 0, 22);
  c.bezierCurveTo(-20, 22, -20, -2, 0, -24);
  c.closePath();
  c.fillStyle = '#4CE0F5'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
  dot(c, -5, 4, 4, 7, '#E8FCFF');
  c.restore();
};
const cheeks = (c: Ctx, gap: number, y: number, fill: string): void => {
  dot(c, -gap, y, 13, 9, fill); dot(c, gap, y, 13, 9, fill);
};

/** Drawn at the centre of a 256 px cell. Mood: 0 normal, 1 happy/chomp, 2 danger. */
const FACE_PAINT: Record<CosmoGulpPilotId, { base: string; draw: (c: Ctx, mood: FaceMood) => void }> = {
  zib: {
    base: '#52C46E',
    draw: (c, mood) => {
      dot(c, 0, 26, 62, 46, '#C9F0C4');
      if (mood === 1) { happyEyes(c, 36, 0, 20); openGrin(c, 22, 34, 38); cheeks(c, 66, 30, '#F27966'); }
      else if (mood === 2) { shockEyes(c, 36, -4, 19); worriedMouth(c, 34, 22); cheeks(c, 66, 34, '#E89B7E'); sweatDrop(c, 74, -50); }
      else { eyes(c, 36, 0, 19); smile(c, 26, 22); cheeks(c, 66, 30, '#F08A6A'); }
    },
  },
  luma: {
    base: '#E8FAFC',
    draw: (c, mood) => {
      c.fillStyle = INK; c.beginPath(); c.roundRect(-86, -36, 172, 78, 38); c.fill();
      c.fillStyle = 'rgba(101,206,212,0.35)'; c.beginPath(); c.roundRect(-74, -28, 60, 20, 10); c.fill();
      if (mood === 1) {
        happyEyes(c, 34, 4, 18, '#FFD34D');
        openGrin(c, 48, 28, 30, '#0D6A73');
      } else if (mood === 2) {
        for (const s of [-1, 1]) {
          dot(c, s * 34, 3, 21, 23, '#FFE169');
          dot(c, s * 34, 5, 8, 10, INK);
          dot(c, s * 34 + 6, -4, 4, 4, '#ffffff');
        }
        dot(c, 0, 62, 13, 15, '#0D6A73');
        dot(c, 0, 62, 7, 9, '#3EB8C4');
        sweatDrop(c, 80, -52);
      } else {
        for (const s of [-1, 1]) dot(c, s * 34, 4, 16, 20, '#F2B738');
        smile(c, 48, 18, '#3EB8C4');
      }
    },
  },
  bloop: {
    base: '#F07A32',
    draw: (c, mood) => {
      if (mood === 1) {
        c.strokeStyle = INK; c.lineWidth = 14; c.lineCap = 'round';
        c.beginPath(); c.arc(0, 6, 36, Math.PI + 0.28, Math.PI * 2 - 0.28); c.stroke();
        openGrin(c, 32, 40, 42);
      } else if (mood === 2) {
        dot(c, 0, -10, 58, 58, INK); dot(c, 0, -10, 50, 50, '#FFF6E4');
        dot(c, 0, -6, 15, 16, '#0D6A73'); dot(c, 0, -6, 8, 9, INK); dot(c, 12, -20, 9, 9, '#ffffff');
        dot(c, 0, 64, 16, 18, INK); dot(c, 0, 64, 10, 12, '#5C1B26');
        sweatDrop(c, 78, -52);
      } else {
        dot(c, 0, -8, 54, 54, INK); dot(c, 0, -8, 47, 47, '#FFF6E4'); dot(c, 0, -4, 27, 29, '#0D6A73'); dot(c, 0, -4, 15, 17, INK); dot(c, 10, -16, 9, 9, '#ffffff'); smile(c, 42, 26);
      }
    },
  },
  kiki: {
    base: '#E86A92',
    draw: (c, mood) => {
      dot(c, 0, 32, 48, 32, '#FFF0F5');
      if (mood === 1) { happyEyes(c, 40, -4, 20); }
      else if (mood === 2) { shockEyes(c, 40, -6, 19); }
      else { eyes(c, 40, -4, 19); }
      dot(c, 0, 18, 10, 7, INK);
      if (mood === 1) {
        openGrin(c, 28, 30, 34);
      } else if (mood === 2) {
        worriedMouth(c, 38, 22);
        sweatDrop(c, 78, -50);
      } else {
        c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round';
        for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 11, 26, 11, 0.1, Math.PI - 0.1); c.stroke(); }
      }
      cheeks(c, 72, 26, '#FFC640');
    },
  },
  boto: {
    base: '#5C82A8',
    draw: (c, mood) => {
      c.fillStyle = '#E8F2FA'; c.beginPath(); c.roundRect(-84, -46, 168, 104, 30); c.fill();
      if (mood === 1) {
        happyEyes(c, 38, -2, 22, INK);
        openGrin(c, 24, 34, 28, INK);
      } else if (mood === 2) {
        for (const s of [-1, 1]) {
          dot(c, s * 38, -6, 28, 28, INK);
          dot(c, s * 38, -6, 21, 21, '#FFFFFF');
          dot(c, s * 38, -4, 9, 9, '#198FA3');
          dot(c, s * 38 + 6, -12, 4, 4, '#ffffff');
        }
        worriedMouth(c, 38, 28, INK);
        sweatDrop(c, 80, -54);
      } else {
        for (const s of [-1, 1]) { dot(c, s * 38, -4, 24, 24, INK); dot(c, s * 38, -4, 16, 16, '#65CED4'); dot(c, s * 38 + 6, -10, 5, 5, '#ffffff'); }
        c.fillStyle = INK; c.beginPath(); c.roundRect(-30, 32, 60, 14, 7); c.fill();
      }
    },
  },
  nova: {
    base: '#F5B82E',
    draw: (c, mood) => {
      if (mood === 1) { happyEyes(c, 38, -2, 21, '#183642'); openGrin(c, 24, 36, 38, '#183642'); }
      else if (mood === 2) { shockEyes(c, 38, -4, 19, '#183642'); dot(c, 0, 42, 16, 18, '#183642'); dot(c, 0, 42, 10, 12, '#6E2430'); sweatDrop(c, 76, -50); }
      else { eyes(c, 38, -2, 20, '#183642'); smile(c, 24, 24, '#183642'); }
      cheeks(c, 68, 28, '#F08A3C');
    },
  },
};

export function getPilotFaces(): THREE.CanvasTexture {
  if (faces) return faces;
  const [canvas, ctx] = makeCanvas(FACE * FACE_COLS, FACE * FACE_ROWS);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, FACE * FACE_COLS, FACE * FACE_ROWS);
  for (let mood = 0 as FaceMood; mood < FACE_ROWS; mood = (mood + 1) as FaceMood) {
    PILOT_FACE_ORDER.forEach((id, i) => {
      ctx.save();
      ctx.translate(i * FACE, mood * FACE);
      ctx.fillStyle = FACE_PAINT[id].base;
      ctx.fillRect(0, 0, FACE, FACE);
      ctx.translate(FACE / 2, FACE / 2);
      FACE_PAINT[id].draw(ctx, mood);
      ctx.restore();
    });
  }
  faces = shared(new THREE.CanvasTexture(canvas));
  faces.colorSpace = THREE.SRGBColorSpace;
  return faces;
}

/** Face sheet UV for a point (x right, y up, both -1..1) on the front of the head. */
export function pilotFaceUv(slot: number, x: number, y: number, mood = 0): [number, number] {
  const col = slot % FACE_COLS;
  const row = slot === PILOT_PLAIN_SLOT ? 0 : Math.min(FACE_ROWS - 1, Math.max(0, Math.round(mood)));
  const px = (col + 0.5 + x * 0.47) * FACE;
  const py = (row + 0.5 - y * 0.47) * FACE;
  return [px / (FACE * FACE_COLS), 1 - py / (FACE * FACE_ROWS)];
}
