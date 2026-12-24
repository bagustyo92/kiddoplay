#!/usr/bin/env node
/**
 * Offline Static PNG Asset Baker for Ice Bonk (Game #15).
 * Generates compact, pre-baked PNG textures under public/assets/ice-bonk/
 * so the browser never burns CPU redrawing rink surfaces, skies, boards,
 * particle atlases, or character textures at runtime.
 *
 * Pure Node (zero external dependencies) using built-in zlib + CRC32.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/ice-bonk');
fs.mkdirSync(OUT_DIR, { recursive: true });

/* -------------------------------------------------------------------------
 * Minimal Deterministic PNG Encoder (RGBA8, zlib level 9)
 * ---------------------------------------------------------------------- */

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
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
    raw[rowStart] = 1; // Sub filter for smooth gradients -> tiny PNGs
    for (let x = 0; x < stride; x++) {
      const cur = rgba[y * stride + x];
      const left = x >= 4 ? rgba[y * stride + x - 4] : 0;
      raw[rowStart + 1 + x] = (cur - left) & 0xff;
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
  }

  blendPixel(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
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
 * 1. Five Arena Ice Surfaces (512 x 256)
 * ---------------------------------------------------------------------- */

function bakeRinkIce(filename, opts) {
  const W = 512;
  const H = 256;
  const c = new PixelCanvas(W, H);
  const baseA = hexToRgba(opts.iceLight);
  const baseB = hexToRgba(opts.iceMid);
  const rimC = hexToRgba(opts.iceEdge);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x / W) * 2 - 1;
      const ny = (y / H) * 2 - 1;
      const radial = clamp(Math.hypot(nx * 0.85, ny), 0, 1.15);
      // Soft stadium floodlight pools + subtle ice frost grain
      const pool1 = Math.exp(-((nx + 0.45) ** 2 * 4.5 + ny ** 2 * 3.2)) * 0.14;
      const pool2 = Math.exp(-((nx - 0.45) ** 2 * 4.5 + ny ** 2 * 3.2)) * 0.14;
      const grain = (smoothNoise(x * 0.045, y * 0.045, opts.seed) - 0.5) * 0.09;
      const scratch = (smoothNoise(x * 0.18, y * 0.03, opts.seed + 19) - 0.5) * 0.04;
      const edgeMix = clamp((radial - 0.55) / 0.58, 0, 1);
      const t = clamp(radial * 0.48 - pool1 - pool2 + grain + scratch, 0, 1);

      let r = lerp(baseA[0], baseB[0], t);
      let g = lerp(baseA[1], baseB[1], t);
      let b = lerp(baseA[2], baseB[2], t);
      r = lerp(r, rimC[0], edgeMix * 0.45);
      g = lerp(g, rimC[1], edgeMix * 0.45);
      b = lerp(b, rimC[2], edgeMix * 0.45);

      const idx = (y * W + x) * 4;
      c.data[idx] = clamp(Math.round(r), 0, 255);
      c.data[idx + 1] = clamp(Math.round(g), 0, 255);
      c.data[idx + 2] = clamp(Math.round(b), 0, 255);
      c.data[idx + 3] = 255;
    }
  }

  const redLine = hexToRgba(opts.centerLineHex, 145);
  const blueLine = hexToRgba(opts.zoneLineHex, 145);
  const creaseFill = hexToRgba(opts.creaseFillHex, 105);
  const creaseLine = hexToRgba(opts.centerLineHex, 155);

  // Subtle Zamboni ice-resurfacer bands
  for (let band = 0; band < 8; band++) {
    if (band % 2 === 0) {
      c.fillRect(0, band * 32, W, 32, [255, 255, 255, 10]);
    }
  }

  // Goal lines flush with 3D goal frames at rink ends
  c.fillRect(6, 20, 4, H - 40, redLine);
  c.fillRect(W - 10, 20, 4, H - 40, redLine);

  // Blue zone lines
  c.fillRect(Math.round(W * 0.33), 6, 6, H - 12, blueLine);
  c.fillRect(Math.round(W * 0.67) - 6, 6, 6, H - 12, blueLine);

  // Dashed center red line
  for (let y = 10; y < H - 10; y += 18) {
    c.fillRect(W / 2 - 3, y, 6, 11, redLine);
  }

  // Center face-off circle + arena emblem
  c.fillCircle(W / 2, H / 2, 42, hexToRgba(opts.medallionBgHex, 78));
  c.strokeCircle(W / 2, H / 2, 42, 4, redLine);
  if (opts.emblem === 'star') {
    c.fillStar(W / 2, H / 2, 24, 11, 5, hexToRgba(opts.emblemHex, 150));
  } else if (opts.emblem === 'pine') {
    // Stylized snowflake/pine compass
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      c.drawSegment(W / 2, H / 2, W / 2 + Math.cos(a) * 24, H / 2 + Math.sin(a) * 24, 3.5, hexToRgba(opts.emblemHex, 145));
    }
    c.fillCircle(W / 2, H / 2, 8, hexToRgba(opts.emblemHex, 165));
  } else if (opts.emblem === 'carnival') {
    c.strokeCircle(W / 2, H / 2, 26, 5, hexToRgba(opts.emblemHex, 140));
    c.fillStar(W / 2, H / 2, 18, 9, 8, hexToRgba(opts.zoneLineHex, 130));
  } else if (opts.emblem === 'igloo') {
    c.strokeCircle(W / 2, H / 2, 24, 3.5, hexToRgba(opts.emblemHex, 155));
    c.fillStar(W / 2, H / 2, 20, 7, 6, hexToRgba(opts.emblemHex, 145));
  } else {
    // Space ringed emblem
    c.fillCircle(W / 2, H / 2, 15, hexToRgba(opts.emblemHex, 155));
    c.strokeCircle(W / 2, H / 2, 27, 3.5, hexToRgba(opts.zoneLineHex, 150));
  }
  c.fillCircle(W / 2, H / 2, 6, redLine);

  // 4 corner face-off dots + rings
  for (const [fx, fy] of [
    [104, 62],
    [104, H - 62],
    [W - 104, 62],
    [W - 104, H - 62],
  ]) {
    c.strokeCircle(fx, fy, 20, 2.5, hexToRgba(opts.centerLineHex, 95));
    c.fillCircle(fx, fy, 4.5, redLine);
  }

  // Goal creases flush against widened goal mouths (left Blue team, right Red team)
  c.fillCircle(6, H / 2, 54, creaseFill);
  c.strokeCircle(6, H / 2, 54, 3.5, creaseLine);
  c.fillCircle(W - 6, H / 2, 54, creaseFill);
  c.strokeCircle(W - 6, H / 2, 54, 3.5, creaseLine);

  // Subtle baked frost sparkles & curved skate texture hints
  for (let i = 0; i < 38; i++) {
    const sx = 45 + hash2d(i, 1, opts.seed + 7) * (W - 90);
    const sy = 25 + hash2d(i, 2, opts.seed + 7) * (H - 50);
    const ang = hash2d(i, 3, opts.seed + 7) * Math.PI;
    const len = 10 + hash2d(i, 4, opts.seed + 7) * 18;
    c.drawSegment(
      sx,
      sy,
      sx + Math.cos(ang) * len,
      sy + Math.sin(ang) * len,
      1.2,
      [255, 255, 255, 42]
    );
  }

  return c.save(filename);
}

/* -------------------------------------------------------------------------
 * 2. Boards & Trim Texture (512 x 128)
 * ---------------------------------------------------------------------- */

function bakeBoardsAtlas() {
  const W = 512;
  const H = 128;
  const c = new PixelCanvas(W, H);
  // Warm cream toybox rink board with yellow kick-plate & colored top rail stripe
  c.fillRect(0, 0, W, H, hexToRgba('#F6F1E7'));
  // Subtle wood/enamel panel seams
  for (let x = 0; x < W; x += 64) {
    c.fillRect(x, 0, 2, H, [190, 182, 168, 120]);
  }
  // Top bumper trim
  c.fillRect(0, 0, W, 16, hexToRgba('#15659B'));
  c.fillRect(0, 16, W, 4, hexToRgba('#0D4A73'));
  // Middle cheerful stripes (toybox dash motif)
  for (let x = 14; x < W; x += 64) {
    c.fillRect(x, 42, 36, 18, hexToRgba('#E3EFF7'));
    c.fillCircle(x + 18, 51, 5, hexToRgba('#D63A32', 175));
  }
  // Bottom yellow hockey kick-plate
  c.fillRect(0, H - 24, W, 24, hexToRgba('#F2B830'));
  c.fillRect(0, H - 26, W, 2, hexToRgba('#C89014'));
  return c.save('boards-atlas.png');
}

/* -------------------------------------------------------------------------
 * 3. Characters Face & Jersey Atlas (512 x 256)
 *    4x2 tiles (each 128x128):
 *    Row 0: (0) Happy Face, (1) Focused Face, (2) Dizzy Face, (3) Goalie Smile Face
 *    Row 1: (0) Striped Jersey, (1) Bear Fur, (2) Cat Stripes, (3) Dino Scales
 * ---------------------------------------------------------------------- */

function bakeCharactersAtlas() {
  const W = 512;
  const H = 256;
  const c = new PixelCanvas(W, H);

  // Tile helper
  const drawFaceBase = (ox, oy, mood) => {
    // Transparent base so it blends or sits over skin/fur panel; fill warm cream skin
    c.fillRect(ox, oy, 128, 128, hexToRgba('#FFE3C4'));
    // Rosy cheeks
    c.fillCircle(ox + 28, oy + 76, 13, [242, 118, 118, 125], 6);
    c.fillCircle(ox + 100, oy + 76, 13, [242, 118, 118, 125], 6);

    const ink = hexToRgba('#1E293B');
    if (mood === 'dizzy') {
      // Cute X / spiral comic eyes
      for (const ex of [ox + 42, ox + 86]) {
        c.drawSegment(ex - 9, oy + 46, ex + 9, oy + 64, 4.5, ink);
        c.drawSegment(ex + 9, oy + 46, ex - 9, oy + 64, 4.5, ink);
      }
      // Wavy O mouth
      c.strokeCircle(ox + 64, oy + 92, 9, 4, ink);
    } else if (mood === 'focused') {
      // Bright eyes + determined eyebrows + cheerful grin
      for (const ex of [ox + 42, ox + 86]) {
        c.fillCircle(ex, oy + 56, 9.5, ink);
        c.fillCircle(ex - 3, oy + 52, 3.2, [255, 255, 255, 255]);
      }
      c.drawSegment(ox + 30, oy + 38, ox + 52, oy + 44, 4, ink);
      c.drawSegment(ox + 98, oy + 38, ox + 76, oy + 44, 4, ink);
      // Smile arc approximated with short segments
      c.drawSegment(ox + 48, oy + 86, ox + 64, oy + 94, 4.5, ink);
      c.drawSegment(ox + 64, oy + 94, ox + 80, oy + 86, 4.5, ink);
    } else if (mood === 'goalie') {
      // Friendly wide eyes + mustache/grin
      for (const ex of [ox + 42, ox + 86]) {
        c.fillCircle(ex, oy + 54, 10, ink);
        c.fillCircle(ex - 3, oy + 50, 3.5, [255, 255, 255, 255]);
      }
      c.fillCircle(ox + 64, oy + 74, 6, hexToRgba('#E57A63'));
      c.drawSegment(ox + 44, oy + 88, ox + 64, oy + 98, 5, ink);
      c.drawSegment(ox + 64, oy + 98, ox + 84, oy + 88, 5, ink);
    } else {
      // Happy wide eyes + joyful open smile
      for (const ex of [ox + 42, ox + 86]) {
        c.fillCircle(ex, oy + 54, 10.5, ink);
        c.fillCircle(ex - 3, oy + 50, 3.8, [255, 255, 255, 255]);
        c.fillCircle(ex + 3, oy + 58, 1.8, [255, 255, 255, 210]);
      }
      c.fillCircle(ox + 64, oy + 88, 12, hexToRgba('#C94242'));
      c.fillRect(ox + 48, oy + 74, 32, 14, hexToRgba('#FFE3C4'));
      c.drawSegment(ox + 48, oy + 84, ox + 64, oy + 95, 4, ink);
      c.drawSegment(ox + 64, oy + 95, ox + 80, oy + 84, 4, ink);
    }
  };

  drawFaceBase(0, 0, 'happy');
  drawFaceBase(128, 0, 'focused');
  drawFaceBase(256, 0, 'dizzy');
  drawFaceBase(384, 0, 'goalie');

  // Row 1, Tile 0: Striped Hockey Jersey (white + gray shading so Three.js material color tints cleanly)
  c.fillRect(0, 128, 128, 128, [245, 245, 245, 255]);
  c.fillRect(0, 198, 128, 14, [255, 255, 255, 255]);
  c.fillRect(0, 214, 128, 12, [195, 205, 215, 255]);
  c.fillStar(64, 166, 22, 10, 5, [255, 255, 255, 255]);
  c.strokeCircle(64, 166, 26, 3, [210, 220, 230, 255]);

  // Row 1, Tile 1: Soft Bear Fur Texture
  c.fillRect(128, 128, 128, 128, [238, 232, 224, 255]);
  for (let i = 0; i < 65; i++) {
    const fx = 132 + hash2d(i, 1, 11) * 120;
    const fy = 132 + hash2d(i, 2, 11) * 120;
    c.drawSegment(fx, fy, fx + 3, fy + 8, 2, [210, 200, 190, 160]);
  }
  c.fillCircle(192, 196, 28, [255, 252, 245, 210], 4);

  // Row 1, Tile 2: Playful Cat Stripes
  c.fillRect(256, 128, 128, 128, [245, 240, 234, 255]);
  for (let s = 0; s < 4; s++) {
    c.fillRect(256, 142 + s * 28, 128, 10, [205, 195, 185, 190]);
  }
  c.fillCircle(320, 198, 24, [255, 255, 255, 215], 4);

  // Row 1, Tile 3: Friendly Dino Belly & Spots
  c.fillRect(384, 128, 128, 128, [236, 244, 236, 255]);
  for (const [dx, dy, dr] of [
    [408, 152, 11],
    [486, 160, 13],
    [416, 218, 9],
    [482, 222, 10],
  ]) {
    c.fillCircle(dx, dy, dr, [185, 208, 185, 210]);
  }
  c.fillCircle(448, 194, 28, [255, 255, 240, 225], 3);

  return c.save('characters-atlas.png');
}

/* -------------------------------------------------------------------------
 * 4. Particles & Contact Shadow Atlas (256 x 128, 4x2 grid of 64x64)
 *    (0,0) Soft Contact Shadow    (1,0) Snow Puff
 *    (2,0) Dizzy Star             (3,0) Boing Shock Ring
 *    (0,1) Flame / Sparkle        (1,1) Snowflake
 *    (2,1) Confetti Tile          (3,1) Ice Skate Scratch
 * ---------------------------------------------------------------------- */

function bakeParticlesAtlas() {
  const W = 256;
  const H = 128;
  const c = new PixelCanvas(W, H);

  // (0,0) Soft contact shadow (radial alpha)
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot((x - 32) / 26, (y - 32) / 26);
      const a = clamp(1 - d * d, 0, 1);
      c.blendPixel(x, y, 18, 36, 58, Math.round(a * a * 120));
    }
  }

  // (1,0) Fluffy snow puff
  c.fillCircle(96, 34, 16, [255, 255, 255, 240], 4);
  c.fillCircle(84, 38, 12, [242, 250, 255, 230], 4);
  c.fillCircle(108, 38, 12, [242, 250, 255, 230], 4);
  c.fillCircle(96, 24, 11, [255, 255, 255, 245], 4);

  // (2,0) Bright cartoon dizzy star
  c.fillStar(160, 32, 24, 11, 5, [255, 212, 59, 255]);
  c.fillStar(160, 32, 14, 6, 5, [255, 250, 210, 255]);

  // (3,0) Boing ring
  c.strokeCircle(224, 32, 23, 6, [255, 255, 255, 245], 2);

  // (0,1) Bright spark / fire orb
  c.fillCircle(32, 96, 22, [255, 190, 60, 175], 10);
  c.fillCircle(32, 96, 13, [255, 250, 220, 255], 5);

  // (1,1) Crisp snowflake
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    c.drawSegment(96, 96, 96 + Math.cos(a) * 20, 96 + Math.sin(a) * 20, 3.5, [255, 255, 255, 245]);
  }
  c.fillCircle(96, 96, 6, [255, 255, 255, 255]);

  // (2,1) Confetti ribbon square
  c.fillRect(142, 82, 36, 28, [255, 255, 255, 255]);

  // (3,1) Ice skate scratch mark
  c.drawSegment(198, 92, 250, 100, 3.2, [255, 255, 255, 165]);
  c.drawSegment(200, 97, 248, 104, 1.8, [205, 232, 248, 120]);

  return c.save('particles-atlas.png');
}

/* -------------------------------------------------------------------------
 * 5. Four Ambience Sky Domes (256 x 256)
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
      if (opts.aurora && v > 0.14 && v < 0.62) {
        const wave = Math.sin((x / W) * Math.PI * 4 + v * 6) * 0.5 + 0.5;
        const band = Math.exp(-((v - (0.34 + wave * 0.12)) ** 2) * 55);
        rr = lerp(rr, 72, band * 0.42);
        gg = lerp(gg, 242, band * 0.55);
        bb = lerp(bb, 198, band * 0.48);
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
      const sy = hash2d(i, 2, 91) * H * 0.68;
      const sr = 0.9 + hash2d(i, 3, 91) * 1.5;
      c.fillCircle(sx, sy, sr, palette[i % palette.length], 0.8);
    }
  }

  return c.save(filename);
}

/* -------------------------------------------------------------------------
 * Run All Bakers & Verify Footprint
 * ---------------------------------------------------------------------- */

const outputs = [
  bakeRinkIce('ice-toybox.png', {
    iceLight: '#F4FBFF',
    iceMid: '#DCEFF9',
    iceEdge: '#B8D9EC',
    centerLineHex: '#D63A32',
    zoneLineHex: '#1576B8',
    creaseFillHex: '#7CC6F0',
    medallionBgHex: '#FFFFFF',
    emblemHex: '#F5B727',
    emblem: 'star',
    seed: 11,
  }),
  bakeRinkIce('ice-pond.png', {
    iceLight: '#EEF9FD',
    iceMid: '#CBE6F0',
    iceEdge: '#9DC4D4',
    centerLineHex: '#C9473A',
    zoneLineHex: '#2E7D4B',
    creaseFillHex: '#8DD0C8',
    medallionBgHex: '#EBF8FA',
    emblemHex: '#2E7D4B',
    emblem: 'pine',
    seed: 22,
  }),
  bakeRinkIce('ice-carnival.png', {
    iceLight: '#FFF9F4',
    iceMid: '#E6F1FA',
    iceEdge: '#D2DDF0',
    centerLineHex: '#D63A32',
    zoneLineHex: '#E89B24',
    creaseFillHex: '#FAD38C',
    medallionBgHex: '#FFF6E3',
    emblemHex: '#D63A32',
    emblem: 'carnival',
    seed: 33,
  }),
  bakeRinkIce('ice-igloo.png', {
    iceLight: '#F2FCFF',
    iceMid: '#C8EBFA',
    iceEdge: '#91CBE8',
    centerLineHex: '#1E82B8',
    zoneLineHex: '#35A89C',
    creaseFillHex: '#8DE0DF',
    medallionBgHex: '#E6F9FF',
    emblemHex: '#1E82B8',
    emblem: 'igloo',
    seed: 44,
  }),
  bakeRinkIce('ice-space.png', {
    iceLight: '#EAF3FC',
    iceMid: '#C7DCF2',
    iceEdge: '#95B5DB',
    centerLineHex: '#E59A24',
    zoneLineHex: '#2C6DB8',
    creaseFillHex: '#8CB9ED',
    medallionBgHex: '#EDF4FC',
    emblemHex: '#E59A24',
    emblem: 'space',
    seed: 55,
  }),
  bakeBoardsAtlas(),
  bakeCharactersAtlas(),
  bakeParticlesAtlas(),
  bakeSky('sky-sunny.png', '#57B2EA', '#AEE0FA', '#EAF7FF', { clouds: true, seed: 5 }),
  bakeSky('sky-sunset.png', '#56649E', '#EC9669', '#FFE0A3', { clouds: true, seed: 9 }),
  bakeSky('sky-aurora.png', '#0D1C34', '#18365A', '#264E6E', { aurora: true, stars: true }),
  bakeSky('sky-snowy.png', '#8FAEC5', '#C2DAE8', '#E9F3F8', { clouds: true, seed: 13 }),
];

let totalBytes = 0;
for (const o of outputs) {
  totalBytes += o.bytes;
  console.log(`Baked ${o.filename.padEnd(22)} ${(o.bytes / 1024).toFixed(1).padStart(6)} KB`);
}
console.log(`Total offline Ice Bonk PNG assets: ${(totalBytes / 1024).toFixed(1)} KB (${outputs.length} files)`);
