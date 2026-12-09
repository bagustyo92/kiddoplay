import type { PaletteEntry, PictureDef } from './types';

export const EMPTY = '.';
export const CLEAR = '_';

/** Palette entries actually used by the picture (rows + layer), numbered in palette declaration order. */
export function buildPalette(picture: PictureDef): PaletteEntry[] {
  const used = new Set<string>();
  const scan = (rows: readonly string[] | undefined) => {
    if (!rows) return;
    for (const row of rows) {
      for (const ch of row) {
        if (ch !== EMPTY) used.add(ch);
      }
    }
  };
  scan(picture.rows);
  scan(picture.layer);

  const entries: PaletteEntry[] = [];
  for (const [char, hex] of Object.entries(picture.palette)) {
    if (!used.has(char)) continue;
    entries.push({ index: entries.length, number: entries.length + 1, char, hex });
  }
  return entries;
}

export interface ParsedPicture {
  cols: number;
  rows: number;
  palette: PaletteEntry[];
  /** Stage-1 color index per cell (-1 empty) */
  base: Int16Array;
  /** Stage-2 overlay color index per cell (-1 none) */
  overlay: Int16Array;
  /** Final composite (overlay on top of base) */
  composite: Int16Array;
}

export function parsePicture(picture: PictureDef): ParsedPicture {
  const palette = buildPalette(picture);
  const charToIndex = new Map(palette.map((p) => [p.char, p.index]));
  const rows = picture.rows.length;
  const cols = picture.rows.reduce((m, r) => Math.max(m, r.length), 0);
  const size = rows * cols;

  const base = new Int16Array(size).fill(-1);
  const overlay = new Int16Array(size).fill(-1);

  const fill = (src: readonly string[] | undefined, out: Int16Array) => {
    if (!src) return;
    for (let y = 0; y < rows; y++) {
      const row = src[y] ?? '';
      for (let x = 0; x < cols; x++) {
        const ch = row[x] ?? EMPTY;
        const idx = charToIndex.get(ch);
        out[y * cols + x] = idx === undefined ? -1 : idx;
      }
    }
  };
  fill(picture.rows, base);
  fill(picture.layer, overlay);

  const composite = new Int16Array(size);
  for (let i = 0; i < size; i++) {
    composite[i] = overlay[i] >= 0 ? overlay[i] : base[i];
  }
  return { cols, rows, palette, base, overlay, composite };
}

/**
 * Applies an alive-animation overlay frame on top of a composite grid.
 * Returns color index per cell (-1 = empty).
 */
export function applyFrame(
  picture: PictureDef,
  palette: PaletteEntry[],
  composite: Int16Array,
  cols: number,
  frame: readonly string[]
): Int16Array {
  const out = new Int16Array(composite);
  const charToIndex = new Map(palette.map((p) => [p.char, p.index]));
  // Frames may use palette chars that are not used by the base picture.
  const extra = new Map<string, number>();
  for (let y = 0; y < frame.length; y++) {
    const row = frame[y];
    for (let x = 0; x < cols && x < row.length; x++) {
      const ch = row[x];
      if (ch === EMPTY) continue;
      const i = y * cols + x;
      if (i >= out.length) continue;
      if (ch === CLEAR) {
        out[i] = -1;
        continue;
      }
      const idx = charToIndex.get(ch) ?? extra.get(ch);
      if (idx !== undefined) out[i] = idx;
      else if (picture.palette[ch]) {
        // not part of numbered palette: encode as negative-offset extras (renderer resolves via picture palette)
        const extraIdx = palette.length + extra.size;
        extra.set(ch, extraIdx);
        out[i] = extraIdx;
      }
    }
  }
  return out;
}

/** Resolves a color index (including frame-only extras) to hex. */
export function resolveFrameColors(picture: PictureDef, palette: PaletteEntry[]): string[] {
  const list = palette.map((p) => p.hex);
  for (const [ch, hex] of Object.entries(picture.palette)) {
    if (!palette.some((p) => p.char === ch)) list.push(hex);
  }
  return list;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/** Mixes a hex color toward white by `amount` (0..1). */
export function tint(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const m = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`;
}

/** Relative luminance 0..1 */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function toGrey(hex: string): string {
  const l = Math.round(luminance(hex) * 255 * 0.55 + 255 * 0.4);
  return `rgb(${l}, ${l}, ${l})`;
}
