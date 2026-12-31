#!/usr/bin/env node
/**
 * Offline Static PNG Asset Baker for Cosmo Gulp (Game #16).
 * Generates compact, pre-baked PNG textures under public/assets/cosmo-gulp/
 * so the browser never burns CPU redrawing world surfaces, skies, prop atlases,
 * or particle/vortex sheets at runtime.
 *
 * Pure Node (zero external dependencies) using built-in zlib + CRC32.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/cosmo-gulp');
fs.mkdirSync(OUT_DIR, { recursive: true });

/* -------------------------------------------------------------------------
 * Minimal Deterministic PNG Encoder (RGBA8, zlib level 9, adaptive filter)
 * ---------------------------------------------------------------------- */

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 4; // Paeth filter for compact gradients & crisp lines
    for (let x = 0; x < stride; x++) {
      const cur = rgba[y * stride + x];
      const a = x >= 4 ? rgba[y * stride + x - 4] : 0;
      const b = y > 0 ? rgba[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? rgba[(y - 1) * stride + x - 4] : 0;
      raw[rowStart + 1 + x] = (cur - paethPredictor(a, b, c)) & 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/* -------------------------------------------------------------------------
 * Tiny Software Canvas (Anti-Aliased Primitives & Seeded Noise)
 * ---------------------------------------------------------------------- */

function hexToRgba(hex, a = 255) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    a,
  ];
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hash2d(x, y, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed = 1) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

class PixelCanvas {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.data = new Uint8ClampedArray(width * height * 4);
    this.clipX0 = 0;
    this.clipY0 = 0;
    this.clipX1 = width;
    this.clipY1 = height;
  }

  setClip(x0, y0, w, h) {
    this.clipX0 = Math.max(0, x0);
    this.clipY0 = Math.max(0, y0);
    this.clipX1 = Math.min(this.w, x0 + w);
    this.clipY1 = Math.min(this.h, y0 + h);
  }

  clearClip() {
    this.clipX0 = 0;
    this.clipY0 = 0;
    this.clipX1 = this.w;
    this.clipY1 = this.h;
  }

  blendPixel(x, y, r, g, b, a) {
    if (x < this.clipX0 || y < this.clipY0 || x >= this.clipX1 || y >= this.clipY1 || a <= 0) return;
    const idx = (y * this.w + x) * 4;
    const alpha = a / 255;
    const inv = 1 - alpha;
    const dstA = this.data[idx + 3] / 255;
    const outA = alpha + dstA * inv;
    if (outA <= 0) return;
    this.data[idx] = Math.round((r * alpha + this.data[idx] * dstA * inv) / outA);
    this.data[idx + 1] = Math.round((g * alpha + this.data[idx + 1] * dstA * inv) / outA);
    this.data[idx + 2] = Math.round((b * alpha + this.data[idx + 2] * dstA * inv) / outA);
    this.data[idx + 3] = Math.round(outA * 255);
  }

  fillRect(x0, y0, w, h, rgba) {
    const sx = Math.max(0, Math.floor(x0));
    const sy = Math.max(0, Math.floor(y0));
    const ex = Math.min(this.w, Math.ceil(x0 + w));
    const ey = Math.min(this.h, Math.ceil(y0 + h));
    for (let y = sy; y < ey; y++) {
      for (let x = sx; x < ex; x++) {
        this.blendPixel(x, y, rgba[0], rgba[1], rgba[2], rgba[3]);
      }
    }
  }

  fillCircle(cx, cy, r, rgba, feather = 1.2) {
    const sx = Math.max(0, Math.floor(cx - r - feather));
    const sy = Math.max(0, Math.floor(cy - r - feather));
    const ex = Math.min(this.w - 1, Math.ceil(cx + r + feather));
    const ey = Math.min(this.h - 1, Math.ceil(cy + r + feather));
    for (let y = sy; y <= ey; y++) {
      for (let x = sx; x <= ex; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const cov = clamp((r + feather * 0.5 - d) / feather, 0, 1);
        if (cov > 0) {
          this.blendPixel(x, y, rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * cov));
        }
      }
    }
  }

  strokeCircle(cx, cy, r, thickness, rgba, feather = 1.2) {
    const half = thickness * 0.5;
    const outer = r + half + feather;
    const sx = Math.max(0, Math.floor(cx - outer));
    const sy = Math.max(0, Math.floor(cy - outer));
    const ex = Math.min(this.w - 1, Math.ceil(cx + outer));
    const ey = Math.min(this.h - 1, Math.ceil(cy + outer));
    for (let y = sy; y <= ey; y++) {
      for (let x = sx; x <= ex; x++) {
        const d = Math.abs(Math.hypot(x - cx, y - cy) - r);
        const cov = clamp((half + feather * 0.5 - d) / feather, 0, 1);
        if (cov > 0) {
          this.blendPixel(x, y, rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * cov));
        }
      }
    }
  }

  fillStar(cx, cy, outerR, innerR, points, rgba) {
    const sx = Math.max(0, Math.floor(cx - outerR - 2));
    const sy = Math.max(0, Math.floor(cy - outerR - 2));
    const ex = Math.min(this.w - 1, Math.ceil(cx + outerR + 2));
    const ey = Math.min(this.h - 1, Math.ceil(cy + outerR + 2));
    const step = Math.PI / points;
    for (let y = sy; y <= ey; y++) {
      for (let x = sx; x <= ex; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > outerR + 1.5) continue;
        let ang = Math.atan2(dy, dx) + Math.PI / 2;
        if (ang < 0) ang += Math.PI * 2;
        const sector = (ang % (step * 2)) / step;
        const t = sector <= 1 ? sector : 2 - sector;
        const limit = lerp(outerR, innerR, t);
        const cov = clamp((limit + 0.8 - dist) / 1.5, 0, 1);
        if (cov > 0) {
          this.blendPixel(x, y, rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * cov));
        }
      }
    }
  }

  drawSegment(x1, y1, x2, y2, thickness, rgba) {
    const pad = thickness + 2;
    const sx = Math.max(0, Math.floor(Math.min(x1, x2) - pad));
    const sy = Math.max(0, Math.floor(Math.min(y1, y2) - pad));
    const ex = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2) + pad));
    const ey = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2) + pad));
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = Math.max(1e-6, vx * vx + vy * vy);
    const half = thickness * 0.5;
    for (let y = sy; y <= ey; y++) {
      for (let x = sx; x <= ex; x++) {
        const t = clamp(((x - x1) * vx + (y - y1) * vy) / lenSq, 0, 1);
        const px = x1 + vx * t;
        const py = y1 + vy * t;
        const d = Math.hypot(x - px, y - py);
        const cov = clamp((half + 0.7 - d) / 1.3, 0, 1);
        if (cov > 0) {
          this.blendPixel(x, y, rgba[0], rgba[1], rgba[2], Math.round(rgba[3] * cov));
        }
      }
    }
  }

  save(filename) {
    const buf = encodePng(this.w, this.h, this.data);
    const full = path.join(OUT_DIR, filename);
    fs.writeFileSync(full, buf);
    return { filename, bytes: buf.length };
  }
}

/* -------------------------------------------------------------------------
 * 1. Props Atlas (512 x 512, 4x4 grid of 128x128 tiles)
 *    Clean neutral-light/white-friendly surface detail so InstancedMesh.setColorAt
 *    tinting looks rich across all 28 toybox prop archetypes.
 *
 *    Row 0 (top):
 *      (0,0) Wood Planks         (1,0) Painted Window Grid
 *      (2,0) Candy Stripes       (3,0) Roof Shingles
 *    Row 1:
 *      (0,1) Metallic Rivets     (1,1) Foliage Stipple
 *      (2,1) Stone / Cobble      (3,1) Golden Relic Sheen
 *    Row 2:
 *      (0,2) Speed-Pad Chevrons  (1,2) Pinata Stripes
 *      (2,2) Hay Weave           (3,2) Barn Slats
 *    Row 3 (bottom):
 *      (0,3) Neon Metro Panels   (1,3) Toy Polka Dots
 *      (2,3) Gift Ribbon & Wrap  (3,3) Clock / Landmark Dial
 * ---------------------------------------------------------------------- */

function bakePropsAtlas() {
  const W = 512;
  const H = 512;
  const T = 128;
  const c = new PixelCanvas(W, H);

  // (0,0) Wood Planks
  {
    const ox = 0;
    const oy = 0;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [246, 241, 232, 255]);
    const plankH = 32;
    for (let p = 0; p < 4; p++) {
      const py = oy + p * plankH;
      const shade = p % 2 === 0 ? [252, 248, 241, 255] : [238, 231, 218, 255];
      c.fillRect(ox, py, T, plankH, shade);
      // Soft grain streaks
      for (let g = 0; g < 4; g++) {
        const gy = py + 6 + g * 6;
        c.fillRect(ox + 6, gy, T - 12, 2, [224, 215, 200, 120]);
      }
      // Plank divider groove
      c.fillRect(ox, py + plankH - 2, T, 2, [196, 184, 165, 255]);
      // Staggered end joint + nails
      const jx = ox + ((p * 48 + 36) % (T - 24));
      c.fillRect(jx, py, 2, plankH, [196, 184, 165, 220]);
      c.fillCircle(jx - 6, py + 8, 2, [170, 160, 146, 230]);
      c.fillCircle(jx + 8, py + plankH - 8, 2, [170, 160, 146, 230]);
    }
  }

  // (1,0) Painted Window Grid
  {
    const ox = T;
    const oy = 0;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [248, 248, 245, 255]);
    // Subtle plaster horizontal molding
    c.fillRect(ox, oy + 62, T, 4, [225, 226, 222, 255]);
    c.fillRect(ox, oy + 124, T, 4, [215, 218, 214, 255]);
    for (let wy = 0; wy < 2; wy++) {
      for (let wx = 0; wx < 2; wx++) {
        const x = ox + 16 + wx * 56;
        const y = oy + 12 + wy * 60;
        // Frame outer
        c.fillRect(x - 3, y - 3, 46, 46, [214, 220, 224, 255]);
        // Warm sky-tinted window pane
        c.fillRect(x, y, 40, 40, [132, 182, 206, 255]);
        // Glass reflection slash
        c.drawSegment(x + 7, y + 32, x + 28, y + 8, 4.5, [238, 250, 255, 220]);
        c.drawSegment(x + 18, y + 34, x + 33, y + 17, 2.5, [238, 250, 255, 190]);
        // Mullion crossbars
        c.fillRect(x + 18, y, 4, 40, [252, 252, 250, 255]);
        c.fillRect(x, y + 18, 40, 4, [252, 252, 250, 255]);
        // Window sill
        c.fillRect(x - 5, y + 40, 50, 5, [255, 255, 255, 255]);
      }
    }
  }

  // (2,0) Candy / Carnival Stripes
  {
    const ox = T * 2;
    const oy = 0;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [255, 255, 255, 255]);
    const stripeW = 16;
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 1) {
        c.fillRect(ox + i * stripeW, oy, stripeW, T, [212, 218, 226, 255]);
      }
    }
    // Scalloped awning trim at bottom edge
    for (let i = 0; i < 8; i++) {
      c.fillCircle(ox + i * 16 + 8, oy + T - 10, 8, [255, 255, 255, 240], 1.2);
    }
    c.fillRect(ox, oy + T - 4, T, 4, [196, 204, 214, 220]);
  }

  // (3,0) Roof Shingles
  {
    const ox = T * 3;
    const oy = 0;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [242, 238, 232, 255]);
    const rows = 4;
    const rh = T / rows;
    for (let r = 0; r < rows; r++) {
      const y = oy + r * rh;
      const offset = (r % 2) * 16;
      c.fillRect(ox, y, T, rh, r % 2 === 0 ? [246, 243, 238, 255] : [236, 232, 226, 255]);
      for (let sx = -16; sx < T + 16; sx += 32) {
        const cx = ox + sx + offset + 16;
        c.strokeCircle(cx, y + rh - 6, 16, 2.5, [196, 190, 180, 235]);
        c.fillRect(cx - 16, y, 2, rh - 6, [206, 200, 190, 180]);
      }
    }
  }

  // (0,1) Metallic Rivets / Toy Enamel
  {
    const ox = 0;
    const oy = T;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [244, 247, 250, 255]);
    // Subtle top sheen band
    c.fillRect(ox, oy, T, 28, [255, 255, 255, 230]);
    // Panel seam inset
    c.fillRect(ox + 6, oy + 6, T - 12, 2, [208, 216, 224, 255]);
    c.fillRect(ox + 6, oy + T - 8, T - 12, 2, [198, 206, 216, 255]);
    c.fillRect(ox + 6, oy + 6, 2, T - 12, [208, 216, 224, 255]);
    c.fillRect(ox + T - 8, oy + 6, 2, T - 12, [198, 206, 216, 255]);
    // 4 Corner rivets + mid rivets
    for (const [rx, ry] of [
      [16, 16],
      [T - 16, 16],
      [16, T - 16],
      [T - 16, T - 16],
      [T / 2, 16],
      [T / 2, T - 16],
    ]) {
      c.fillCircle(ox + rx + 1, oy + ry + 1, 4.5, [175, 184, 196, 220]);
      c.fillCircle(ox + rx, oy + ry, 4, [255, 255, 255, 255]);
    }
  }

  // (1,1) Foliage Stipple
  {
    const ox = T;
    const oy = T;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [234, 244, 228, 255]);
    for (let i = 0; i < 48; i++) {
      const lx = ox + 10 + hash2d(i, 1, 42) * (T - 20);
      const ly = oy + 10 + hash2d(i, 2, 42) * (T - 20);
      const lr = 8 + hash2d(i, 3, 42) * 11;
      const col = i % 3 === 0 ? [255, 255, 255, 225] : i % 3 === 1 ? [216, 232, 208, 210] : [242, 250, 236, 220];
      c.fillCircle(lx, ly, lr, col, 2.2);
    }
  }

  // (2,1) Stone / Cobble
  {
    const ox = T * 2;
    const oy = T;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [212, 207, 198, 255]);
    const rows = 4;
    const rh = T / rows;
    for (let r = 0; r < rows; r++) {
      const y = oy + r * rh + 3;
      const off = (r % 2) * 20;
      for (let x = -20; x < T; x += 40) {
        const bx = ox + x + off + 3;
        const bw = 34;
        const bh = rh - 6;
        const tint = (r + x) % 3 === 0 ? [250, 248, 243, 255] : [238, 234, 227, 255];
        c.fillRect(bx, y, bw, bh, tint);
        c.fillRect(bx, y, bw, 3, [255, 255, 255, 190]);
      }
    }
  }

  // (3,1) Golden Relic Sheen
  {
    const ox = T * 3;
    const oy = T;
    c.setClip(ox, oy, T, T);
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        const diag = (x + y) / (T * 2);
        const glint = Math.exp(-((diag - 0.36) ** 2) * 55);
        const r = clamp(Math.round(lerp(245, 255, glint)), 0, 255);
        const g = clamp(Math.round(lerp(184, 248, glint)), 0, 255);
        const b = clamp(Math.round(lerp(42, 185, glint)), 0, 255);
        c.blendPixel(ox + x, oy + y, r, g, b, 255);
      }
    }
    c.strokeCircle(ox + 64, oy + 64, 42, 4, [255, 248, 200, 220]);
    c.fillStar(ox + 64, oy + 64, 28, 12, 5, [255, 252, 225, 245]);
  }

  // (0,2) Speed-Pad Chevrons
  {
    const ox = 0;
    const oy = T * 2;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [24, 54, 72, 255]);
    c.fillRect(ox + 4, oy + 4, T - 8, T - 8, [34, 78, 98, 255]);
    // Outer neon border
    c.fillRect(ox + 2, oy + 2, T - 4, 4, [101, 226, 212, 255]);
    c.fillRect(ox + 2, oy + T - 6, T - 4, 4, [101, 226, 212, 255]);
    c.fillRect(ox + 2, oy + 2, 4, T - 4, [101, 226, 212, 255]);
    c.fillRect(ox + T - 6, oy + 2, 4, T - 4, [101, 226, 212, 255]);
    // Triple luminous chevrons pointing UP (-Y)
    const cols = [
      [101, 240, 224, 255],
      [255, 224, 102, 255],
      [101, 240, 224, 255],
    ];
    for (let i = 0; i < 3; i++) {
      const cy = oy + 32 + i * 32;
      c.drawSegment(ox + 24, cy + 16, ox + 64, cy - 12, 9, cols[i]);
      c.drawSegment(ox + 104, cy + 16, ox + 64, cy - 12, 9, cols[i]);
    }
  }

  // (1,2) Pinata Stripes
  {
    const ox = T;
    const oy = T * 2;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [255, 255, 255, 255]);
    const bandH = 21;
    for (let b = 0; b < 6; b++) {
      const by = oy + b * bandH;
      const shade = b % 2 === 0 ? [255, 255, 255, 255] : [214, 220, 228, 255];
      c.fillRect(ox, by, T, bandH, shade);
      // Fringed zigzag edge
      for (let x = 0; x < T; x += 16) {
        c.drawSegment(ox + x, by + bandH - 3, ox + x + 8, by + bandH + 3, 2.5, [190, 198, 208, 215]);
        c.drawSegment(ox + x + 8, by + bandH + 3, ox + x + 16, by + bandH - 3, 2.5, [190, 198, 208, 215]);
      }
    }
  }

  // (2,2) Hay Weave
  {
    const ox = T * 2;
    const oy = T * 2;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [246, 238, 214, 255]);
    for (let i = 0; i < 64; i++) {
      const hx = ox + hash2d(i, 1, 77) * (T - 18);
      const hy = oy + hash2d(i, 2, 77) * (T - 6);
      const dy = (hash2d(i, 3, 77) - 0.5) * 6;
      const col = i % 2 === 0 ? [255, 252, 238, 210] : [216, 196, 146, 210];
      c.drawSegment(hx, hy, hx + 18, hy + dy, 2.2, col);
    }
    // Twin twine straps
    c.fillRect(ox, oy + 30, T, 6, [198, 162, 102, 240]);
    c.fillRect(ox, oy + 92, T, 6, [198, 162, 102, 240]);
  }

  // (3,2) Barn Slats
  {
    const ox = T * 3;
    const oy = T * 2;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [244, 238, 232, 255]);
    for (let x = 0; x < T; x += 16) {
      c.fillRect(ox + x, oy, 2, T, [202, 192, 182, 235]);
    }
    // Classic barn X-brace frame in crisp white
    c.fillRect(ox + 6, oy + 6, T - 12, 8, [255, 255, 255, 255]);
    c.fillRect(ox + 6, oy + T - 14, T - 12, 8, [255, 255, 255, 255]);
    c.fillRect(ox + 6, oy + 6, 8, T - 12, [255, 255, 255, 255]);
    c.fillRect(ox + T - 14, oy + 6, 8, T - 12, [255, 255, 255, 255]);
    c.drawSegment(ox + 12, oy + 12, ox + T - 12, oy + T - 12, 7, [255, 255, 255, 255]);
    c.drawSegment(ox + T - 12, oy + 12, ox + 12, oy + T - 12, 7, [255, 255, 255, 255]);
  }

  // (0,3) Neon Metro Panels
  {
    const ox = 0;
    const oy = T * 3;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [224, 235, 245, 255]);
    c.fillRect(ox + 6, oy + 6, T - 12, T - 12, [238, 246, 252, 255]);
    // Glowing cyan & amber accent trims
    c.fillRect(ox + 10, oy + 18, T - 20, 6, [104, 236, 226, 255]);
    c.fillRect(ox + 10, oy + 58, T - 20, 5, [196, 214, 228, 255]);
    c.fillRect(ox + 10, oy + 96, T - 20, 6, [255, 206, 98, 255]);
    for (let k = 0; k < 4; k++) {
      c.fillCircle(ox + 22 + k * 28, oy + 40, 4.5, [118, 228, 224, 255]);
      c.fillCircle(ox + 22 + k * 28, oy + 78, 4.5, [255, 198, 92, 255]);
    }
  }

  // (1,3) Toy Polka Dots
  {
    const ox = T;
    const oy = T * 3;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [255, 255, 255, 255]);
    for (let r = 0; r < 4; r++) {
      for (let q = 0; q < 4; q++) {
        const px = ox + 16 + q * 32 + (r % 2) * 12;
        const py = oy + 16 + r * 32;
        c.fillCircle(px % (ox + T), py, 7, (r + q) % 2 === 0 ? [216, 226, 238, 255] : [234, 218, 228, 255]);
      }
    }
    // Glossy highlight arc
    c.drawSegment(ox + 18, oy + 24, ox + 52, oy + 14, 6, [255, 255, 255, 230]);
  }

  // (2,3) Gift Ribbon & Wrap
  {
    const ox = T * 2;
    const oy = T * 3;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [248, 248, 250, 255]);
    for (let s = -T; s < T * 2; s += 20) {
      c.drawSegment(ox + s, oy, ox + s + T, oy + T, 4, [232, 236, 242, 200]);
    }
    // Cross ribbon with crisp edge shadow
    c.fillRect(ox + 50, oy, 28, T, [202, 210, 220, 255]);
    c.fillRect(ox + 53, oy, 22, T, [255, 255, 255, 255]);
    c.fillRect(ox, oy + 50, T, 28, [202, 210, 220, 255]);
    c.fillRect(ox, oy + 53, T, 22, [255, 255, 255, 255]);
    c.fillCircle(ox + 64, oy + 64, 14, [255, 255, 255, 255]);
    c.strokeCircle(ox + 64, oy + 64, 14, 2.5, [196, 204, 216, 255]);
  }

  // (3,3) Clock / Landmark Dial & Trim
  {
    const ox = T * 3;
    const oy = T * 3;
    c.setClip(ox, oy, T, T);
    c.fillRect(ox, oy, T, T, [244, 240, 234, 255]);
    // Fluted architectural columns at top/bottom
    for (let x = 8; x < T; x += 16) {
      c.fillRect(ox + x, oy, 6, 18, [224, 218, 208, 255]);
      c.fillRect(ox + x, oy + T - 18, 6, 18, [224, 218, 208, 255]);
    }
    // Brass observatory clock dial
    c.fillCircle(ox + 64, oy + 64, 42, [226, 192, 108, 255]);
    c.fillCircle(ox + 64, oy + 64, 35, [255, 253, 245, 255]);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      c.drawSegment(
        ox + 64 + Math.cos(a) * 26,
        oy + 64 + Math.sin(a) * 26,
        ox + 64 + Math.cos(a) * 31,
        oy + 64 + Math.sin(a) * 31,
        2.5,
        [58, 78, 94, 255]
      );
    }
    c.drawSegment(ox + 64, oy + 64, ox + 64, oy + 41, 3.5, [36, 54, 68, 255]);
    c.drawSegment(ox + 64, oy + 64, ox + 81, oy + 72, 3, [202, 84, 42, 255]);
    c.fillCircle(ox + 64, oy + 64, 4, [214, 168, 64, 255]);
  }

  c.clearClip();
  return c.save('props-atlas.png');
}

/* -------------------------------------------------------------------------
 * 2. Vortex & Particle Atlas (256 x 128, 4x2 grid of 64x64 RGBA tiles)
 *    Row 0: (0,0) SWIRL, (1,0) SHADOW, (2,0) STAR, (3,0) PUFF
 *    Row 1: (0,1) CONFETTI, (1,1) SPARK, (2,1) PETAL, (3,1) RING
 * ---------------------------------------------------------------------- */

function bakeVortexAtlas() {
  const W = 256;
  const H = 128;
  const c = new PixelCanvas(W, H);

  // (0,0) SWIRL: smooth concentric luminous alien spiral vortex with alpha edge
  c.setClip(0, 0, 64, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = x - 31.5;
      const dy = y - 31.5;
      const r = Math.hypot(dx, dy);
      if (r > 30) continue;
      const nr = r / 30;
      const ang = Math.atan2(dy, dx);
      const arms = Math.pow(Math.sin(ang * 3 + nr * 10.5) * 0.5 + 0.5, 1.3);
      const ring = Math.exp(-((nr - 0.8) ** 2) * 32) * 0.65;
      const centerGlow = Math.exp(-nr * nr * 5.0) * 0.9;
      const edgeFade = clamp((1 - nr) * 3.5, 0, 1);
      const alpha = clamp((arms * 0.82 + ring + centerGlow) * edgeFade, 0, 1);
      c.blendPixel(x, y, 255, 255, 255, Math.round(alpha * 255));
    }
  }

  // (1,0) SHADOW: soft radial dark contact shadow oval
  c.setClip(64, 0, 64, 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 64; x < 128; x++) {
      const dx = (x - 95.5) / 27;
      const dy = (y - 31.5) / 25;
      const d = Math.hypot(dx, dy);
      if (d >= 1) continue;
      const falloff = 1 - d * d;
      c.blendPixel(x, y, 16, 30, 44, Math.round(falloff * falloff * 145));
    }
  }

  // (2,0) STAR: crisp 5-point toy star (pure white for clean color tinting)
  c.setClip(128, 0, 64, 64);
  c.fillStar(160, 32, 25, 11.5, 5, [255, 255, 255, 255]);

  // (3,0) PUFF: soft comic cloud puff
  c.setClip(192, 0, 64, 64);
  c.fillCircle(224, 34, 15, [255, 255, 255, 240], 4);
  c.fillCircle(211, 37, 11, [255, 255, 255, 225], 4);
  c.fillCircle(237, 37, 11, [255, 255, 255, 225], 4);
  c.fillCircle(224, 23, 11, [255, 255, 255, 245], 4);

  // (0,1) CONFETTI: crisp diamond/ribbon
  c.setClip(0, 64, 64, 64);
  for (let y = 64; y < 128; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = (x - 31.5) / 14;
      const dy = (y - 95.5) / 23;
      const dist = Math.abs(dx) + Math.abs(dy);
      const cov = clamp((1.02 - dist) * 6, 0, 1);
      if (cov > 0) {
        c.blendPixel(x, y, 255, 255, 255, Math.round(cov * 255));
      }
    }
  }

  // (1,1) SPARK: 4-point glint
  c.setClip(64, 64, 64, 64);
  for (let y = 64; y < 128; y++) {
    for (let x = 64; x < 128; x++) {
      const dx = Math.abs(x - 95.5);
      const dy = Math.abs(y - 95.5);
      const r = Math.hypot(dx, dy);
      if (r > 28) continue;
      const cross = Math.exp(-(dx * dx * 0.08 + dy * 0.08)) + Math.exp(-(dy * dy * 0.08 + dx * 0.08));
      const core = Math.exp(-r * r * 0.035);
      const a = clamp(cross * 0.85 + core * 0.9, 0, 1);
      c.blendPixel(x, y, 255, 255, 255, Math.round(a * 255));
    }
  }

  // (2,1) PETAL: leaf/petal silhouette
  c.setClip(128, 64, 64, 64);
  for (let y = 64; y < 128; y++) {
    for (let x = 128; x < 192; x++) {
      const nx = (x - 159.5) / 16;
      const ny = (y - 95.5) / 24;
      if (Math.abs(ny) > 1.05) continue;
      const widthAtY = Math.sqrt(Math.max(0, 1 - ny * ny)) * (1 - ny * 0.25);
      const cov = clamp((widthAtY - Math.abs(nx)) * 8, 0, 1);
      if (cov > 0) {
        const vein = Math.abs(nx) < 0.09 ? 235 : 255;
        c.blendPixel(x, y, vein, 255, vein, Math.round(cov * 255));
      }
    }
  }

  // (3,1) RING: soft ripple ring
  c.setClip(192, 64, 64, 64);
  c.strokeCircle(224, 96, 22, 6.5, [255, 255, 255, 245], 2.5);
  c.strokeCircle(224, 96, 13, 2.5, [255, 255, 255, 130], 2);
  c.clearClip();

  return c.save('vortex-atlas.png');
}

/* -------------------------------------------------------------------------
 * 3. Five Chapter Ground Textures (512 x 512)
 * ---------------------------------------------------------------------- */

function bakeChapterGround(filename, opts) {
  const S = 384;
  const k = S / 512;
  const c = new PixelCanvas(S, S);
  const bgA = hexToRgba(opts.bgOuter);
  const bgB = hexToRgba(opts.bgInner);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = (x / S) * 2 - 1;
      const ny = (y / S) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const t = clamp(1 - r * 0.82, 0, 1);
      // Gentle low-frequency grain quantized slightly for compact PNG compression
      const n = (smoothNoise((x >> 1) * 0.07, (y >> 1) * 0.07, opts.seed) - 0.5) * 0.05;
      const mix = Math.round(clamp(t + n, 0, 1) * 24) / 24;
      const idx = (y * S + x) * 4;
      c.data[idx] = clamp(Math.round(lerp(bgA[0], bgB[0], mix)), 0, 255);
      c.data[idx + 1] = clamp(Math.round(lerp(bgA[1], bgB[1], mix)), 0, 255);
      c.data[idx + 2] = clamp(Math.round(lerp(bgA[2], bgB[2], mix)), 0, 255);
      c.data[idx + 3] = 255;
    }
  }

  const cx = S / 2;
  const cy = S / 2;

  if (opts.style === 'toytown') {
    const pathCol = hexToRgba('#F2E3C6');
    const borderCol = hexToRgba('#D9C39E');
    c.fillRect(cx - 28 * k, 0, 56 * k, S, borderCol);
    c.fillRect(cx - 22 * k, 0, 44 * k, S, pathCol);
    c.fillRect(0, cy - 28 * k, S, 56 * k, borderCol);
    c.fillRect(0, cy - 22 * k, S, 44 * k, pathCol);
    c.strokeCircle(cx, cy, 178 * k, 28 * k, borderCol, 2);
    c.strokeCircle(cx, cy, 178 * k, 20 * k, pathCol, 1.5);
    c.fillCircle(cx, cy, 86 * k, hexToRgba('#F7EFD9'));
    c.strokeCircle(cx, cy, 86 * k, 6 * k, hexToRgba('#D95D24', 175));
    c.strokeCircle(cx, cy, 52 * k, 5 * k, hexToRgba('#0D6A73', 165));
    c.fillStar(cx, cy, 24 * k, 11 * k, 5, hexToRgba('#F2B738', 185));
  } else if (opts.style === 'farm') {
    for (let y = 12; y < S; y += 18) {
      c.fillRect(0, y, S, 6, [255, 248, 210, 18]);
    }
    const dirt = hexToRgba('#DFB97E');
    const dirtEdge = hexToRgba('#C2985D');
    c.fillRect(cx - 26 * k, 0, 52 * k, S, dirtEdge);
    c.fillRect(cx - 20 * k, 0, 40 * k, S, dirt);
    c.fillRect(0, cy - 26 * k, S, 52 * k, dirtEdge);
    c.fillRect(0, cy - 20 * k, S, 40 * k, dirt);
    c.strokeCircle(cx, cy, 184 * k, 24 * k, dirtEdge, 2);
    c.strokeCircle(cx, cy, 184 * k, 16 * k, dirt, 1.5);
    c.fillCircle(cx, cy, 84 * k, hexToRgba('#E8C98F'));
    c.strokeCircle(cx, cy, 84 * k, 6 * k, hexToRgba('#C94A2D', 175));
    c.strokeCircle(cx, cy, 48 * k, 5 * k, hexToRgba('#6BA345', 175));
  } else if (opts.style === 'boardwalk') {
    c.strokeCircle(cx, cy, 250 * k, 44 * k, hexToRgba('#38BDD4'), 3);
    c.strokeCircle(cx, cy, 226 * k, 8 * k, hexToRgba('#EAFBFF', 200), 2);
    const wood = hexToRgba('#D6A66C');
    const seam = hexToRgba('#AE7D48');
    c.fillRect(cx - 32 * k, 0, 64 * k, S, wood);
    c.fillRect(0, cy - 32 * k, S, 64 * k, wood);
    for (let i = 0; i < S; i += 11) {
      c.fillRect(cx - 32 * k, i, 64 * k, 2, seam);
      c.fillRect(i, cy - 32 * k, 2, 64 * k, seam);
    }
    c.fillCircle(cx, cy, 92 * k, wood);
    c.strokeCircle(cx, cy, 92 * k, 6 * k, hexToRgba('#0F8B9C', 185));
    c.strokeCircle(cx, cy, 56 * k, 4 * k, hexToRgba('#FFF4D6', 210));
    c.strokeCircle(cx, cy, 178 * k, 22 * k, hexToRgba('#E0B67D'), 2);
  } else if (opts.style === 'carnival') {
    const lane = hexToRgba('#7D588F');
    const trim = hexToRgba('#F2B25C', 180);
    c.fillRect(cx - 26 * k, 0, 52 * k, S, lane);
    c.fillRect(0, cy - 26 * k, S, 52 * k, lane);
    c.strokeCircle(cx, cy, 182 * k, 24 * k, lane, 2);
    c.strokeCircle(cx, cy, 182 * k, 4 * k, trim, 1.5);
    c.fillCircle(cx, cy, 90 * k, hexToRgba('#78538A'));
    c.strokeCircle(cx, cy, 90 * k, 5 * k, hexToRgba('#E85A80', 210));
    c.strokeCircle(cx, cy, 54 * k, 4 * k, trim);
    c.fillStar(cx, cy, 28 * k, 13 * k, 8, hexToRgba('#FFC745', 195));
    for (let m = 0; m < 8; m++) {
      const a = (m * Math.PI) / 4;
      c.fillCircle(cx + Math.cos(a) * 182 * k, cy + Math.sin(a) * 182 * k, 16 * k, [255, 210, 120, 70], 6);
    }
  } else {
    const lane = hexToRgba('#385773');
    const cyan = hexToRgba('#42E0D4', 210);
    const amber = hexToRgba('#FFB247', 200);
    c.fillRect(cx - 28 * k, 0, 56 * k, S, lane);
    c.fillRect(0, cy - 28 * k, S, 56 * k, lane);
    c.fillRect(cx - 26 * k, 0, 3 * k, S, cyan);
    c.fillRect(cx + 23 * k, 0, 3 * k, S, cyan);
    c.fillRect(0, cy - 26 * k, S, 3 * k, cyan);
    c.fillRect(0, cy + 23 * k, S, 3 * k, cyan);
    c.strokeCircle(cx, cy, 182 * k, 24 * k, lane, 2);
    c.strokeCircle(cx, cy, 182 * k, 3 * k, amber, 1.5);
    c.fillCircle(cx, cy, 90 * k, hexToRgba('#34526B'));
    c.strokeCircle(cx, cy, 88 * k, 4 * k, cyan);
    c.strokeCircle(cx, cy, 54 * k, 4 * k, amber);
    c.fillCircle(cx, cy, 18 * k, cyan);
  }

  return c.save(filename);
}

/* -------------------------------------------------------------------------
 * 4. Five Sky Dome Gradient Textures (256 x 256)
 * ---------------------------------------------------------------------- */

function bakeSky(filename, topHex, midHex, botHex, opts = {}) {
  const W = 256;
  const H = 256;
  const c = new PixelCanvas(W, H);
  const top = hexToRgba(topHex);
  const mid = hexToRgba(midHex);
  const bot = hexToRgba(botHex);

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    let r, g, b;
    if (v < 0.52) {
      const t = v / 0.52;
      r = lerp(top[0], mid[0], t);
      g = lerp(top[1], mid[1], t);
      b = lerp(top[2], mid[2], t);
    } else {
      const t = (v - 0.52) / 0.48;
      r = lerp(mid[0], bot[0], t);
      g = lerp(mid[1], bot[1], t);
      b = lerp(mid[2], bot[2], t);
    }
    for (let x = 0; x < W; x++) {
      let rr = r;
      let gg = g;
      let bb = b;
      if (opts.aurora) {
        const wave = Math.sin((x / W) * Math.PI * 4 + v * 6) * 0.5 + 0.5;
        const env = Math.exp(-((v - 0.38) ** 2) * 28);
        const band = Math.exp(-((v - (0.34 + wave * 0.12)) ** 2) * 55) * env;
        rr = lerp(rr, 72, band * 0.45);
        gg = lerp(gg, 242, band * 0.58);
        bb = lerp(bb, 198, band * 0.5);
      }
      if (opts.clouds && v > 0.28 && v < 0.68) {
        const n = smoothNoise(x * 0.045, y * 0.09, opts.seed ?? 3);
        if (n > 0.58) {
          const cf = clamp((n - 0.58) / 0.32, 0, 1) * 0.35;
          rr = lerp(rr, 255, cf);
          gg = lerp(gg, 255, cf);
          bb = lerp(bb, 255, cf);
        }
      }
      const idx = (y * W + x) * 4;
      c.data[idx] = clamp(Math.round(rr), 0, 255);
      c.data[idx + 1] = clamp(Math.round(gg), 0, 255);
      c.data[idx + 2] = clamp(Math.round(bb), 0, 255);
      c.data[idx + 3] = 255;
    }
  }

  if (opts.stars) {
    const palette = [
      [255, 255, 255, 235],
      [254, 240, 138, 220],
      [186, 230, 253, 220],
    ];
    for (let i = 0; i < 64; i++) {
      const sx = hash2d(i, 1, 91) * W;
      const sy = hash2d(i, 2, 91) * H * 0.66;
      const sr = 0.9 + hash2d(i, 3, 91) * 1.4;
      c.fillCircle(sx, sy, sr, palette[i % palette.length], 0.8);
    }
  }

  return c.save(filename);
}

/* -------------------------------------------------------------------------
 * Run All Bakers & Verify Footprint (< 350 KB total)
 * ---------------------------------------------------------------------- */

const outputs = [
  bakePropsAtlas(),
  bakeVortexAtlas(),
  bakeChapterGround('ground-toytown.png', {
    bgOuter: '#78BE63',
    bgInner: '#98D982',
    style: 'toytown',
    seed: 101,
  }),
  bakeChapterGround('ground-farm.png', {
    bgOuter: '#A4B54A',
    bgInner: '#C8CF6E',
    style: 'farm',
    seed: 202,
  }),
  bakeChapterGround('ground-boardwalk.png', {
    bgOuter: '#E5CA84',
    bgInner: '#F4DFA8',
    style: 'boardwalk',
    seed: 303,
  }),
  bakeChapterGround('ground-carnival.png', {
    bgOuter: '#433259',
    bgInner: '#634A7C',
    style: 'carnival',
    seed: 404,
  }),
  bakeChapterGround('ground-metro.png', {
    bgOuter: '#1F3346',
    bgInner: '#2F4D66',
    style: 'metro',
    seed: 505,
  }),
  bakeSky('sky-morning.png', '#58B5E8', '#A8E2FA', '#E8F7FF', { clouds: true, seed: 7 }),
  bakeSky('sky-sunset.png', '#DC7B5C', '#F5B36E', '#FCE6B6', { clouds: true, seed: 13 }),
  bakeSky('sky-tropical.png', '#269FD4', '#72D5F0', '#D4F5FA', { clouds: true, seed: 19 }),
  bakeSky('sky-twilight.png', '#252448', '#5E426D', '#A4627E', { stars: true }),
  bakeSky('sky-aurora.png', '#0D1C2E', '#183652', '#26566E', { aurora: true, stars: true }),
];

let totalBytes = 0;
for (const o of outputs) {
  totalBytes += o.bytes;
  console.log(`Baked ${o.filename.padEnd(24)} ${(o.bytes / 1024).toFixed(1).padStart(6)} KB`);
}
console.log(
  `Total offline Cosmo Gulp PNG assets: ${(totalBytes / 1024).toFixed(1)} KB (${outputs.length} files)`
);
if (totalBytes >= 350 * 1024) {
  throw new Error(`Asset budget exceeded: ${totalBytes} bytes >= 358400 bytes`);
}
