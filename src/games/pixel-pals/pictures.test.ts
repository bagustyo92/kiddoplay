import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { buildPalette, colorDistance, parsePicture } from './parser';
import { ALL_PICTURES } from './pictures';
import { MAX_GRID_HEIGHT, MAX_GRID_WIDTH, PICTURE_SPECS } from './pictures/spec';
import type { PictureDef } from './types';

const isPalindrome = (row: string) => row === row.split('').reverse().join('');

function checkPicture(p: PictureDef): string[] {
  const errors: string[] = [];
  const spec = PICTURE_SPECS[p.id];
  if (!spec) return [`${p.id}: no spec entry`];
  const [w, h] = spec.size;

  if (w > MAX_GRID_WIDTH || h > MAX_GRID_HEIGHT) errors.push(`${p.id}: spec exceeds caps`);
  if (p.rows.length !== h) errors.push(`${p.id}: expected ${h} rows, got ${p.rows.length}`);
  p.rows.forEach((r, i) => {
    if (r.length !== w) errors.push(`${p.id}: row ${i} length ${r.length} != ${w}`);
  });

  const keys = new Set(Object.keys(p.palette));
  for (const [k, hex] of Object.entries(p.palette)) {
    if (k.length !== 1 || k === '.' || k === '_') errors.push(`${p.id}: bad palette key '${k}'`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) errors.push(`${p.id}: bad hex ${hex} for '${k}'`);
  }

  const checkChars = (rows: readonly string[], label: string, allowClear: boolean) => {
    rows.forEach((r, y) => {
      for (const ch of r) {
        if (ch === '.') continue;
        if (allowClear && ch === '_') continue;
        if (!keys.has(ch)) errors.push(`${p.id}: ${label} row ${y} unknown char '${ch}'`);
      }
    });
  };
  checkChars(p.rows, 'rows', false);

  if (spec.layer) {
    if (!p.layer) errors.push(`${p.id}: layer required`);
    else {
      if (p.layer.length !== h) errors.push(`${p.id}: layer rows ${p.layer.length} != ${h}`);
      p.layer.forEach((r, i) => {
        if (r.length !== w) errors.push(`${p.id}: layer row ${i} length ${r.length} != ${w}`);
      });
      checkChars(p.layer, 'layer', false);
      const layerCells = p.layer.join('').replace(/\./g, '').length;
      if (layerCells < 12) errors.push(`${p.id}: layer needs >= 12 cells (has ${layerCells})`);
    }
  } else if (p.layer) {
    errors.push(`${p.id}: layer not allowed (spec has no layer twist)`);
  }

  (p.alive.frames ?? []).forEach((frame, fi) => {
    if (frame.length !== h) errors.push(`${p.id}: frame ${fi} rows ${frame.length} != ${h}`);
    frame.forEach((r, i) => {
      if (r.length !== w) errors.push(`${p.id}: frame ${fi} row ${i} length ${r.length} != ${w}`);
    });
    checkChars(frame, `frame ${fi}`, true);
  });

  if (spec.symmetric) {
    p.rows.forEach((r, i) => {
      if (!isPalindrome(r)) errors.push(`${p.id}: row ${i} not symmetric`);
    });
    (p.layer ?? []).forEach((r, i) => {
      if (!isPalindrome(r)) errors.push(`${p.id}: layer row ${i} not symmetric`);
    });
  }

  // Palette usage & color counts
  const palette = buildPalette(p);
  const declared = Object.keys(p.palette).length;
  const frameChars = new Set((p.alive.frames ?? []).flat().join(''));
  for (const k of keys) {
    const usedInPicture = palette.some((e) => e.char === k);
    if (!usedInPicture && !frameChars.has(k)) errors.push(`${p.id}: palette key '${k}' unused`);
  }
  const [minC, maxC] = spec.colors;
  if (palette.length < minC || palette.length > maxC) {
    errors.push(`${p.id}: ${palette.length} colors, expected ${minC}-${maxC} (declared ${declared})`);
  }

  // Every color must have at least 2 cells in its stage, and stage composites must not be too empty
  const parsed = parsePicture(p);
  const counts = new Array(palette.length).fill(0);
  for (let i = 0; i < parsed.base.length; i++) {
    if (parsed.base[i] >= 0) counts[parsed.base[i]]++;
    if (parsed.overlay[i] >= 0) counts[parsed.overlay[i]]++;
  }
  counts.forEach((c, i) => {
    if (c < 2) errors.push(`${p.id}: color ${palette[i].char} has only ${c} cell(s)`);
  });
  const filled = parsed.composite.filter((v) => v >= 0).length;
  const emptyRatio = 1 - filled / parsed.composite.length;
  if (emptyRatio > 0.45) errors.push(`${p.id}: too empty (${Math.round(emptyRatio * 100)}% empty, max 45%)`);

  // Distinguishable colors
  const minDist = spec.gradient ? 22 : 45;
  for (let i = 0; i < palette.length; i++) {
    for (let j = i + 1; j < palette.length; j++) {
      const d = colorDistance(palette[i].hex, palette[j].hex);
      if (d < minDist) {
        errors.push(`${p.id}: colors '${palette[i].char}' & '${palette[j].char}' too similar (${d.toFixed(0)} < ${minDist})`);
      }
    }
  }

  if (spec.gradient) {
    // Need at least 2 close-shade pairs (distance < 90) for the gradient challenge
    let closePairs = 0;
    for (let i = 0; i < palette.length; i++) {
      for (let j = i + 1; j < palette.length; j++) {
        if (colorDistance(palette[i].hex, palette[j].hex) < 90) closePairs++;
      }
    }
    if (closePairs < 2) errors.push(`${p.id}: gradient needs >= 2 close shade pairs (has ${closePairs})`);
  }

  return errors;
}

describe('Pixel Pals pictures', () => {
  it('has unique ids', () => {
    const ids = ALL_PICTURES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every authored picture matches its spec', () => {
    const errors = ALL_PICTURES.flatMap(checkPicture);
    expect(errors).toEqual([]);
  });

  it('every level references an authored picture', () => {
    const ids = new Set(ALL_PICTURES.map((p) => p.id));
    const missing = LEVELS.filter((l) => !ids.has(l.pictureId)).map((l) => l.pictureId);
    expect(missing).toEqual([]);
  });

  it('every spec entry is used by a level', () => {
    const levelIds = new Set(LEVELS.map((l) => l.pictureId));
    expect(Object.keys(PICTURE_SPECS).filter((id) => !levelIds.has(id))).toEqual([]);
  });
});

export { checkPicture };
