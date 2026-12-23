import * as THREE from 'three';
import type { RollWorldTheme, TrackSegment } from './types';

export interface AssetPool {
  trackGeo<T extends THREE.BufferGeometry>(g: T): T;
  trackMat<T extends THREE.Material>(m: T): T;
  trackTex<T extends THREE.Texture>(t: T): T;
}

// ---------------------------------------------------------------------------
// Color Helpers
// ---------------------------------------------------------------------------

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  if (factor >= 0) {
    return toHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
  }
  const keep = 1 + factor;
  return toHex(r * keep, g * keep, b * keep);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeColorTexture(
  pool: AssetPool,
  canvas: HTMLCanvasElement,
  repeat = false,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = pool.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawWoodFibers(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  darkColor: string,
  lightColor: string,
  horizontal: boolean,
  seedOffset = 0
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const lines = horizontal ? Math.max(8, Math.round(h / 7)) : Math.max(8, Math.round(w / 7));
  for (let i = 0; i < lines; i++) {
    const s = Math.sin((i + seedOffset) * 17.31) * 43758.5453;
    const rand = s - Math.floor(s);
    const wave = (rand - 0.5) * 9;
    ctx.strokeStyle = i % 3 === 0 ? lightColor : darkColor;
    ctx.lineWidth = 1.1 + (i % 2) * 0.9;
    ctx.beginPath();
    if (horizontal) {
      const py = y + ((i + 0.5) / lines) * h;
      ctx.moveTo(x, py);
      ctx.bezierCurveTo(x + w * 0.33, py + wave, x + w * 0.66, py - wave * 0.8, x + w, py);
    } else {
      const px = x + ((i + 0.5) / lines) * w;
      ctx.moveTo(px, y);
      ctx.bezierCurveTo(px + wave, y + h * 0.33, px - wave * 0.8, y + h * 0.66, px, y + h);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawPegDot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fillHex = '#F2CA8B',
  rimHex = '#6E421B'
): void {
  ctx.fillStyle = rimHex;
  ctx.beginPath();
  ctx.arc(cx, cy + 1.2, r + 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fillHex;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Track Deck, Side Fascia, Crumble Tiles & Painted Wood Rails
// ---------------------------------------------------------------------------

export function createTrackDeckTexture(
  pool: AssetPool,
  theme: RollWorldTheme,
  kind: TrackSegment['kind']
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    if (kind === 'finish') {
      // Celebratory wooden bowling alley & checkered wood deck!
      const sq = 64;
      const woodLight = '#FFF8E3';
      const woodWarm = '#F4C96B';
      const woodRich = '#C9853A';
      for (let y = 0; y < 512; y += sq) {
        for (let x = 0; x < 512; x += sq) {
          const row = y / sq;
          const col = x / sq;
          const odd = (row + col) % 2 === 0;
          ctx.fillStyle = odd ? woodLight : row % 2 === 0 ? woodWarm : woodRich;
          ctx.fillRect(x, y, sq, sq);
        }
      }
      drawWoodFibers(ctx, 36, 0, 440, 512, 'rgba(92, 52, 18, 0.14)', 'rgba(255, 250, 232, 0.22)', false, 11);

      // Crisp checker border grooves
      ctx.strokeStyle = 'rgba(74, 42, 16, 0.28)';
      ctx.lineWidth = 2;
      for (let p = sq; p < 512; p += sq) {
        ctx.beginPath();
        ctx.moveTo(36, p);
        ctx.lineTo(476, p);
        ctx.stroke();
      }

      // Twin walnut bowling-lane guide pinstripes
      ctx.fillStyle = 'rgba(90, 50, 18, 0.45)';
      ctx.fillRect(184, 0, 6, 512);
      ctx.fillRect(322, 0, 6, 512);

      // Center inlaid star medallion every half-tile
      for (const cy of [128, 384]) {
        ctx.fillStyle = '#5A3314';
        drawStarPath(ctx, 256, cy, 24, 11);
        ctx.fill();
        ctx.fillStyle = '#FFE066';
        drawStarPath(ctx, 256, cy, 19, 8.5);
        ctx.fill();
      }

      // Varnished walnut-trimmed side rails with brass pegs
      const trimCol = shadeHex(theme.trackTrim, -0.14);
      ctx.fillStyle = trimCol;
      ctx.fillRect(0, 0, 38, 512);
      ctx.fillRect(474, 0, 38, 512);
      ctx.fillStyle = 'rgba(255,245,215,0.45)';
      ctx.fillRect(38, 0, 6, 512);
      ctx.fillRect(468, 0, 6, 512);
      for (let py = 64; py < 512; py += 128) {
        drawPegDot(ctx, 19, py, 7, '#FFE07D', '#5A3314');
        drawPegDot(ctx, 493, py, 7, '#FFE07D', '#5A3314');
      }
    } else if (kind === 'start') {
      // Crisp hand-painted checkered maple starting gate!
      const sq = 64;
      const altCol = mixHex(theme.trackMain, '#E3A857', 0.3);
      for (let y = 0; y < 512; y += sq) {
        for (let x = 0; x < 512; x += sq) {
          const odd = ((x / sq + y / sq) & 1) === 0;
          ctx.fillStyle = odd ? '#FFFDF4' : altCol;
          ctx.fillRect(x, y, sq, sq);
        }
      }
      drawWoodFibers(ctx, 36, 0, 440, 512, 'rgba(92, 52, 18, 0.13)', 'rgba(255, 255, 255, 0.22)', false, 5);

      // Subtle dark-maple groove along center
      ctx.fillStyle = 'rgba(90, 51, 20, 0.14)';
      ctx.fillRect(216, 0, 80, 512);

      // Crisp forward chevron inlaid in center
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const cy of [150, 390]) {
        ctx.beginPath();
        ctx.moveTo(222, cy + 28);
        ctx.lineTo(256, cy - 12);
        ctx.lineTo(290, cy + 28);
        ctx.stroke();
      }

      ctx.fillStyle = theme.trackTrim;
      ctx.fillRect(0, 0, 36, 512);
      ctx.fillRect(476, 0, 36, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(36, 0, 6, 512);
      ctx.fillRect(470, 0, 6, 512);
      for (let py = 64; py < 512; py += 128) {
        drawPegDot(ctx, 18, py, 6.5, '#F6D69C', '#5A3314');
        drawPegDot(ctx, 494, py, 6.5, '#F6D69C', '#5A3314');
      }
    } else if (kind === 'ice') {
      // Multi-faceted frosted crystal glacier deck!
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, '#B8F3FF');
      grad.addColorStop(0.5, '#DDF9FF');
      grad.addColorStop(1, '#9BE8FC');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Geometric beveled crystal facets
      const icePolys: Array<[number[], string]> = [
        [[38, 0, 210, 42, 132, 178, 38, 146], 'rgba(255, 255, 255, 0.34)'],
        [[210, 42, 474, 0, 394, 152, 260, 126], 'rgba(72, 198, 240, 0.22)'],
        [[132, 178, 260, 126, 336, 268, 178, 306], 'rgba(255, 255, 255, 0.42)'],
        [[38, 146, 132, 178, 178, 306, 38, 344], 'rgba(56, 189, 248, 0.2)'],
        [[394, 152, 474, 176, 474, 366, 336, 268], 'rgba(255, 255, 255, 0.28)'],
        [[178, 306, 336, 268, 388, 434, 224, 512], 'rgba(56, 189, 248, 0.24)'],
        [[38, 344, 178, 306, 224, 512, 38, 512], 'rgba(255, 255, 255, 0.3)'],
        [[336, 268, 474, 366, 474, 512, 388, 434], 'rgba(186, 244, 255, 0.4)'],
      ];
      for (const [pts, fill] of icePolys) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Diagonal frosty crystalline specular gleams
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 14;
      for (let i = -256; i < 640; i += 148) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 168, 512);
        ctx.stroke();
      }

      // Subtle carved frosted center lane markers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.roundRect(242, 44, 28, 148, 14);
      ctx.roundRect(242, 300, 28, 148, 14);
      ctx.fill();

      // Beveled sapphire crystal side rails with snowflake rivets
      ctx.fillStyle = '#259AD8';
      ctx.fillRect(0, 0, 36, 512);
      ctx.fillRect(476, 0, 36, 512);
      ctx.fillStyle = '#9CE8FF';
      ctx.fillRect(30, 0, 10, 512);
      ctx.fillRect(472, 0, 10, 512);
      for (let py = 64; py < 512; py += 128) {
        drawPegDot(ctx, 16, py, 6, '#E0F9FF', '#0C5C8A');
        drawPegDot(ctx, 496, py, 6, '#E0F9FF', '#0C5C8A');
      }
    } else if (kind === 'beam') {
      // Riveted honey-oak timber & brass balance beam!
      ctx.fillStyle = '#E8B872';
      ctx.fillRect(0, 0, 512, 512);

      // Lengthwise wooden timber planks
      const plankColors = ['#EAC07A', '#DFA85B', '#F0CA88', '#DFAB60'];
      const plankW = (512 - 128) / 4;
      for (let i = 0; i < 4; i++) {
        const px = 64 + i * plankW;
        ctx.fillStyle = plankColors[i];
        ctx.fillRect(px, 0, plankW, 512);
        drawWoodFibers(ctx, px, 0, plankW, 512, 'rgba(105, 58, 16, 0.18)', 'rgba(255, 244, 214, 0.25)', false, i * 9);
        ctx.fillStyle = 'rgba(90, 48, 14, 0.45)';
        ctx.fillRect(px, 0, 3, 512);
      }

      // Cross-timber tie bars
      for (let py = 0; py < 512; py += 256) {
        ctx.fillStyle = 'rgba(90, 48, 14, 0.35)';
        ctx.fillRect(64, py, 384, 5);
        ctx.fillStyle = 'rgba(255, 244, 214, 0.35)';
        ctx.fillRect(64, py + 5, 384, 3);
      }

      // High-contrast diagonal toybox red & gold painted edge rails
      for (const sideX of [0, 448]) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sideX, 0, 64, 512);
        ctx.clip();
        ctx.fillStyle = '#FFD43B';
        ctx.fillRect(sideX, 0, 64, 512);
        ctx.fillStyle = '#DF4B3B';
        for (let y = -64; y < 576; y += 96) {
          ctx.beginPath();
          ctx.moveTo(sideX, y);
          ctx.lineTo(sideX + 64, y + 36);
          ctx.lineTo(sideX + 64, y + 84);
          ctx.lineTo(sideX, y + 48);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        // Brass border trim line
        ctx.fillStyle = '#6B3D16';
        ctx.fillRect(sideX === 0 ? 62 : 446, 0, 4, 512);
      }

      // Brass rivets spaced along both side rails
      for (let py = 64; py < 512; py += 128) {
        drawPegDot(ctx, 32, py, 8.5, '#FFE07D', '#5A3314');
        drawPegDot(ctx, 480, py, 8.5, '#FFE07D', '#5A3314');
      }

      // Recessed cream center guide dashes
      ctx.fillStyle = 'rgba(92, 50, 16, 0.25)';
      ctx.fillRect(224, 0, 64, 512);
      ctx.fillStyle = '#FFFDF2';
      ctx.beginPath();
      ctx.roundRect(238, 42, 36, 152, 16);
      ctx.roundRect(238, 298, 36, 152, 16);
      ctx.fill();
    } else {
      // 'normal' / 'halfpipe' / 'moving': Hand-crafted maple/birch wood planks with world inlays & carved marble groove!
      const plankA = mixHex(theme.trackMain, '#EBC48A', 0.28);
      const plankB = mixHex(theme.trackStripe, '#F5DCB0', 0.24);
      const plankC = shadeHex(plankA, -0.04);
      const plankD = shadeHex(plankB, -0.03);
      const planks = [plankA, plankB, plankC, plankD];

      for (let i = 0; i < 4; i++) {
        const py = i * 128;
        ctx.fillStyle = planks[i];
        ctx.fillRect(0, py, 512, 128);
        drawWoodFibers(
          ctx,
          36,
          py,
          440,
          128,
          'rgba(88, 52, 20, 0.14)',
          'rgba(255, 250, 236, 0.22)',
          false,
          i * 13 + theme.worldNumber * 7
        );

        // Staggered subtle longitudinal board seams
        const seamX = i % 2 === 0 ? 156 : 356;
        ctx.fillStyle = 'rgba(88, 52, 20, 0.18)';
        ctx.fillRect(seamX, py, 3, 128);

        // Horizontal plank joint bevel
        ctx.fillStyle = 'rgba(74, 42, 16, 0.34)';
        ctx.fillRect(36, py, 440, 4);
        ctx.fillStyle = 'rgba(255, 252, 240, 0.38)';
        ctx.fillRect(36, py + 4, 440, 3);
      }

      // Carved center wooden marble groove (subtle depth cue, never clutters readability!)
      const grooveGrad = ctx.createLinearGradient(204, 0, 308, 0);
      grooveGrad.addColorStop(0, 'rgba(74, 42, 16, 0)');
      grooveGrad.addColorStop(0.14, 'rgba(74, 42, 16, 0.22)');
      grooveGrad.addColorStop(0.5, 'rgba(74, 42, 16, 0.1)');
      grooveGrad.addColorStop(0.86, 'rgba(74, 42, 16, 0.22)');
      grooveGrad.addColorStop(1, 'rgba(74, 42, 16, 0)');
      ctx.fillStyle = grooveGrad;
      ctx.fillRect(204, 0, 104, 512);

      // Crisp inlaid cream center dashes
      ctx.fillStyle = 'rgba(255, 253, 244, 0.84)';
      ctx.beginPath();
      ctx.roundRect(242, 46, 28, 152, 12);
      ctx.roundRect(242, 302, 28, 152, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(74, 42, 16, 0.26)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Painted wood outer trim strips with bevel highlight & wooden dowel pegs
      const trimDark = shadeHex(theme.trackTrim, -0.2);
      ctx.fillStyle = theme.trackTrim;
      ctx.fillRect(0, 0, 38, 512);
      ctx.fillRect(474, 0, 38, 512);
      drawWoodFibers(ctx, 0, 0, 38, 512, 'rgba(60, 30, 8, 0.16)', 'rgba(255,255,255,0.16)', false, 21);
      drawWoodFibers(ctx, 474, 0, 38, 512, 'rgba(60, 30, 8, 0.16)', 'rgba(255,255,255,0.16)', false, 29);

      ctx.fillStyle = trimDark;
      ctx.fillRect(36, 0, 4, 512);
      ctx.fillRect(472, 0, 4, 512);
      ctx.fillStyle = 'rgba(255, 252, 240, 0.62)';
      ctx.fillRect(40, 0, 8, 512);
      ctx.fillRect(464, 0, 8, 512);

      for (let py = 64; py < 512; py += 128) {
        drawPegDot(ctx, 19, py, 6.5, '#F5D399', '#5A3314');
        drawPegDot(ctx, 493, py, 6.5, '#F5D399', '#5A3314');
      }
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createTrackSideTexture(
  pool: AssetPool,
  theme: RollWorldTheme,
  isIcy: boolean
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    if (isIcy) {
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#67D8FA');
      grad.addColorStop(0.5, '#259AD8');
      grad.addColorStop(1, '#156A9E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      for (let x = -32; x < 288; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 38, 128);
        ctx.stroke();
      }
    } else {
      const base = mixHex(theme.trackTrim, '#9A5B2A', 0.45);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, shadeHex(base, 0.12));
      grad.addColorStop(0.18, base);
      grad.addColorStop(0.84, shadeHex(base, -0.22));
      grad.addColorStop(1, shadeHex(base, -0.38));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);

      drawWoodFibers(ctx, 0, 0, 256, 128, 'rgba(55, 28, 10, 0.25)', 'rgba(255, 240, 210, 0.16)', true, 7);

      // Horizontal carved bevel shadow under the deck lip
      ctx.fillStyle = 'rgba(42, 20, 8, 0.35)';
      ctx.fillRect(0, 0, 256, 12);

      // Vertical carpenter joinery seams & wooden dowels
      ctx.fillStyle = 'rgba(42, 20, 8, 0.35)';
      ctx.fillRect(126, 0, 4, 128);
      drawPegDot(ctx, 64, 64, 9, '#F3CFA0', '#4A2810');
      drawPegDot(ctx, 192, 64, 9, '#F3CFA0', '#4A2810');
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createPaintedWoodTexture(pool: AssetPool, hexColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 128, 128);
    drawWoodFibers(ctx, 0, 0, 128, 128, 'rgba(48, 26, 10, 0.14)', 'rgba(255, 255, 255, 0.2)', true, 19);
    // Faint turned lacquer highlight band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(0, 22, 128, 16);
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createCrumbleTileTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Aged slatted wooden bridge planks with gaps & amber warning cracks
    const slats = ['#C9723B', '#B6602E', '#D47F46', '#B25C2A'];
    for (let i = 0; i < 4; i++) {
      const y = i * 64;
      ctx.fillStyle = slats[i];
      ctx.fillRect(0, y, 256, 60);
      drawWoodFibers(ctx, 0, y, 256, 60, 'rgba(65, 28, 10, 0.24)', 'rgba(255, 224, 180, 0.18)', true, i * 11);
      // Dark gap between wooden slats
      ctx.fillStyle = '#4A1F0E';
      ctx.fillRect(0, y + 60, 256, 4);
      // Corner iron nail dots
      drawPegDot(ctx, 20, y + 30, 5.5, '#706562', '#2E1A12');
      drawPegDot(ctx, 236, y + 30, 5.5, '#706562', '#2E1A12');
    }

    // Outer burnt-wood frame
    ctx.strokeStyle = '#5C2612';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);

    // Jagged fracture cracks (dark chasm + warm glowing amber splinter lip)
    const drawCrack = (color: string, width: number, ox = 0, oy = 0) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(36 + ox, 26 + oy);
      ctx.lineTo(94 + ox, 86 + oy);
      ctx.lineTo(126 + ox, 122 + oy);
      ctx.lineTo(214 + ox, 66 + oy);
      ctx.moveTo(126 + ox, 122 + oy);
      ctx.lineTo(92 + ox, 222 + oy);
      ctx.moveTo(126 + ox, 122 + oy);
      ctx.lineTo(202 + ox, 198 + oy);
      ctx.moveTo(94 + ox, 86 + oy);
      ctx.lineTo(42 + ox, 150 + oy);
      ctx.stroke();
    };
    drawCrack('#FFD43B', 11, 0, 0);
    drawCrack('#3B160A', 5.5, 0, 0);
  }
  return finalizeColorTexture(pool, c, false, 4);
}

// ---------------------------------------------------------------------------
// Embossed Gold Coins & Faceted Crystal Jewels
// ---------------------------------------------------------------------------

/** Coin atlas: the struck face fills the square on top, the milled edge is the strip below it. */
export const COIN_FACE_V = 256 / 288;

export function createCoinTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 288);
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const ring = (r: number, width: number, color: string, from = 0, to = Math.PI * 2) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, r, from, to);
      ctx.stroke();
    };

    ctx.fillStyle = '#FFD02E';
    ctx.fillRect(0, 0, 256, 256);

    // Raised rim: lit from the top left, shaded bottom right, with a dark inner step
    ring(115, 22, '#FFDE5C');
    ring(121, 6, '#FFF3AE', Math.PI * 0.95, Math.PI * 1.75);
    ring(122, 6, '#E79A12', -Math.PI * 0.05, Math.PI * 0.75);
    ring(101, 7, '#B96F0C');
    ring(95, 4, '#FFE88A', 0, Math.PI * 0.8);

    // Recessed dish
    const dish = ctx.createLinearGradient(50, 50, 206, 206);
    dish.addColorStop(0, '#F5AE1B');
    dish.addColorStop(1, '#FFCB36');
    ctx.fillStyle = dish;
    ctx.beginPath();
    ctx.arc(cx, cy, 93, 0, Math.PI * 2);
    ctx.fill();

    // Raised star, same mark as the HUD coin
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#B96F0C';
    ctx.strokeStyle = '#B96F0C';
    ctx.lineWidth = 16;
    drawStarPath(ctx, cx + 2, cy + 6, 66, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF6CF';
    ctx.strokeStyle = '#FFF6CF';
    ctx.lineWidth = 9;
    drawStarPath(ctx, cx, cy + 1, 64, 31);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFCB36';
    ctx.fillRect(0, 256, 256, 32);
    ctx.fillStyle = '#D98E14';
    for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 256, 5, 32);
  }
  return finalizeColorTexture(pool, c, false, 4);
}

/**
 * Painted reflection for shiny toys. The scene has no environment map, so a metalness material
 * renders almost black; a matcap gives moving highlights for one texture read.
 */
export function createMetalMatcap(pool: AssetPool, shade: string, mid: string, glint: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    const body = ctx.createRadialGradient(50, 42, 4, 64, 64, 66);
    body.addColorStop(0, mid);
    body.addColorStop(0.55, mid);
    body.addColorStop(0.86, shade);
    body.addColorStop(1, mid);
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, 128, 128);

    const blob = (x: number, y: number, r: number, squash: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.6);
      ctx.scale(1, squash);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, glint);
      g.addColorStop(0.45, glint);
      g.addColorStop(1, `${glint}00`);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    };
    blob(42, 34, 30, 0.6, 1);
    blob(92, 96, 22, 0.4, 0.55);
  }
  return finalizeColorTexture(pool, c, false, 1);
}

export function createGemTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#FFD6EE');
    grad.addColorStop(0.28, '#FF5CA8');
    grad.addColorStop(0.55, '#E01E7A');
    grad.addColorStop(0.84, '#A8105C');
    grad.addColorStop(1, '#FF8AC6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Cut crystal vertical facet planes
    const bands = 8;
    const bw = 256 / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(90, 0, 48, 0.18)';
      ctx.fillRect(i * bw, 0, bw, 256);

      // Crisp specular facet ridge line
      ctx.strokeStyle = 'rgba(255, 240, 250, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(i * bw, 0);
      ctx.lineTo(i * bw, 256);
      ctx.stroke();
    }

    // Bright equatorial girdle shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(0, 114, 256, 12);
    ctx.fillStyle = 'rgba(120, 8, 68, 0.35)';
    ctx.fillRect(0, 126, 256, 6);
  }
  return finalizeColorTexture(pool, c, true, 4);
}

// ---------------------------------------------------------------------------
// Bowling Pins, King Pin & Wooden Finish Arch Banner
// ---------------------------------------------------------------------------

export function createBowlingPinTexture(pool: AssetPool, stripeColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Glossy warm ivory-birch lacquered wood
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.35, '#FFFBF0');
    grad.addColorStop(0.82, '#F7EEDB');
    grad.addColorStop(1, '#E5D3B3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Very subtle lathe wood grain
    drawWoodFibers(ctx, 0, 0, 256, 256, 'rgba(130, 85, 42, 0.06)', 'rgba(255, 255, 255, 0.14)', false, 14);

    // Double crisp painted neck stripes (v ~ 0.65..0.77 => canvas y ~ 58..92)
    const drawNeckBand = (y: number, h: number) => {
      ctx.fillStyle = '#4A2B12';
      ctx.fillRect(0, y - 2, 256, h + 4);
      ctx.fillStyle = stripeColor;
      ctx.fillRect(0, y, 256, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(0, y + 2, 256, Math.max(2, h * 0.28));
    };
    drawNeckBand(62, 13);
    drawNeckBand(82, 11);

    // Subtle wooden foot ring at the bottom base
    ctx.fillStyle = '#C99B63';
    ctx.fillRect(0, 240, 256, 16);
    ctx.fillStyle = '#7A4C24';
    ctx.fillRect(0, 238, 256, 3);
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createKingPinTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Gleaming brushed royal gold lacquer
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#FFF5B8');
    grad.addColorStop(0.28, '#FFD84D');
    grad.addColorStop(0.7, '#F0A818');
    grad.addColorStop(1, '#C47A0A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Royal crimson neck collar with gold trim
    ctx.fillStyle = '#6B1818';
    ctx.fillRect(0, 62, 256, 28);
    ctx.fillStyle = '#D9323A';
    ctx.fillRect(0, 66, 256, 20);
    ctx.fillStyle = '#FFF3B0';
    ctx.fillRect(0, 65, 256, 3);
    ctx.fillRect(0, 84, 256, 3);

    // Royal diagonal crimson & gold sash around the pin belly (y ~ 125..195)
    ctx.fillStyle = '#6B1818';
    ctx.fillRect(0, 146, 256, 34);
    ctx.fillStyle = '#C92A38';
    ctx.fillRect(0, 150, 256, 26);
    ctx.fillStyle = '#FFE878';
    ctx.fillRect(0, 149, 256, 3);
    ctx.fillRect(0, 174, 256, 3);

    // Little golden star studs along the sash
    for (let i = 0; i < 6; i++) {
      const sx = (i + 0.5) * (256 / 6);
      ctx.fillStyle = '#FFF5B8';
      drawStarPath(ctx, sx, 163, 7, 3.2);
      ctx.fill();
    }

    // Polished dark bronze foot ring
    ctx.fillStyle = '#7A4A0A';
    ctx.fillRect(0, 240, 256, 16);
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createFinishBannerTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  if (ctx) {
    // Warm maple wooden frame
    ctx.fillStyle = '#B86E30';
    ctx.fillRect(0, 0, 512, 128);
    drawWoodFibers(ctx, 0, 0, 512, 128, 'rgba(65, 32, 10, 0.25)', 'rgba(255, 232, 188, 0.2)', true, 33);

    // Crisp inner checkered banner panel
    const pad = 14;
    const sq = 25;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, 512 - pad * 2, 128 - pad * 2, 10);
    ctx.clip();
    for (let y = pad; y < 128 - pad; y += sq) {
      for (let x = pad; x < 512 - pad; x += sq) {
        const odd = ((Math.floor((x - pad) / sq) + Math.floor((y - pad) / sq)) & 1) === 0;
        ctx.fillStyle = odd ? '#FFFDF4' : '#3B2A1A';
        ctx.fillRect(x, y, sq + 1, sq + 1);
      }
    }
    ctx.restore();

    // Golden frame border
    ctx.strokeStyle = '#FFD43B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(pad, pad, 512 - pad * 2, 128 - pad * 2, 10);
    ctx.stroke();

    // Center golden emblem medallion with star
    ctx.fillStyle = '#5A3314';
    ctx.beginPath();
    ctx.arc(256, 64, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC928';
    ctx.beginPath();
    ctx.arc(256, 64, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF8CC';
    drawStarPath(ctx, 256, 64, 28, 12.5);
    ctx.fill();
    ctx.strokeStyle = '#8A5208';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Corner brass bolts
    drawPegDot(ctx, 10, 10, 4.5, '#FFE07D', '#4A260C');
    drawPegDot(ctx, 502, 10, 4.5, '#FFE07D', '#4A260C');
    drawPegDot(ctx, 10, 118, 4.5, '#FFE07D', '#4A260C');
    drawPegDot(ctx, 502, 118, 4.5, '#FFE07D', '#4A260C');
  }
  return finalizeColorTexture(pool, c, false, 4);
}

// ---------------------------------------------------------------------------
// Crafted Toy Obstacle Textures
// ---------------------------------------------------------------------------

/** Points are square without a map. */
export function createSpeckTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTexture(pool, c);
}

export function createBoostPadTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  if (ctx) {
    // Deep recessed slate-walnut boost bed
    ctx.fillStyle = '#1E2A3D';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle slatted track ribs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    for (let y = 0; y < 512; y += 32) {
      ctx.fillRect(16, y, 224, 6);
    }

    // Glowing side runner tracks
    ctx.fillStyle = '#3BA7C9';
    ctx.fillRect(8, 0, 10, 512);
    ctx.fillRect(238, 0, 10, 512);

    // 4 layered bright toy chevrons (with inner bright core for luminous read)
    const colors = ['#FF5D5D', '#FFD43B', '#52C472', '#4AC7ED'];
    for (let i = 0; i < 4; i++) {
      const y = i * 128 + 94;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft outer halo stroke
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 32;
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(128, y - 62);
      ctx.lineTo(214, y);
      ctx.stroke();

      // Crisp luminous core
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(48, y - 2);
      ctx.lineTo(128, y - 60);
      ctx.lineTo(208, y - 2);
      ctx.stroke();
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createTrampolineDrumTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const cx = 128;
    const cy = 128;
    ctx.fillStyle = '#E84F70';
    ctx.fillRect(0, 0, 256, 256);

    // Concentric painted bullseye rings
    const rings: Array<[number, string]> = [
      [118, '#F25A7B'],
      [94, '#FFF8E6'],
      [68, '#3BA7C9'],
      [44, '#FFC928'],
    ];
    for (const [r, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5A2A1A';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Center stitched star
    ctx.fillStyle = '#FFFDF4';
    drawStarPath(ctx, cx, cy, 26, 12);
    ctx.fill();
    ctx.strokeStyle = '#9C5C08';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dashed perimeter canvas stitches around outer drum edge
    ctx.strokeStyle = '#FFF6DF';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  return finalizeColorTexture(pool, c, false, 4);
}

export function createHammerMalletTexture(pool: AssetPool, hexColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Painted hardwood mallet body
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 256, 256);
    drawWoodFibers(ctx, 0, 0, 256, 256, 'rgba(52, 22, 10, 0.16)', 'rgba(255, 255, 255, 0.18)', false, 42);

    // Turned cream & maple painted stripe bands along cylinder height (mapped along mallet length)
    const drawBand = (y: number, h: number, col: string) => {
      ctx.fillStyle = '#4A2612';
      ctx.fillRect(0, y - 3, 256, h + 6);
      ctx.fillStyle = col;
      ctx.fillRect(0, y, 256, h);
    };
    drawBand(28, 22, '#FFF8E6');
    drawBand(206, 22, '#FFF8E6');
    drawBand(114, 28, '#FFD43B');

    // Playful center chevrons / dots on the gold band
    for (let x = 22; x < 256; x += 44) {
      ctx.fillStyle = '#5A2E14';
      drawStarPath(ctx, x, 128, 9, 4.2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createQuiltedPillowTexture(pool: AssetPool, hexColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 256, 256);

    const step = 64;
    const darker = shadeHex(hexColor, -0.18);
    const lighter = shadeHex(hexColor, 0.2);

    // Soft quilted diamond pillows
    for (let y = -step; y <= 256 + step; y += step) {
      for (let x = -step; x <= 256 + step; x += step) {
        const g = ctx.createRadialGradient(x, y - 6, 4, x, y, step * 0.55);
        g.addColorStop(0, lighter);
        g.addColorStop(0.75, hexColor);
        g.addColorStop(1, darker);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, y - step * 0.5);
        ctx.lineTo(x + step * 0.5, y);
        ctx.lineTo(x, y + step * 0.5);
        ctx.lineTo(x - step * 0.5, y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Cream dashed stitching lines along diagonal quilt seams
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 7]);
    for (let i = -256; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.moveTo(i, 256);
      ctx.lineTo(i + 256, 0);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Tufted pinch dots at diamond corners
    for (let y = 0; y <= 256; y += step) {
      for (let x = 0; x <= 256; x += step) {
        ctx.fillStyle = darker;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createHazardStripeTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#2B303A';
    for (let i = -256; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i + 32 + 256, 256);
      ctx.lineTo(i + 256, 256);
      ctx.closePath();
      ctx.fill();
    }

    // Riveted iron outer plate frame
    ctx.strokeStyle = '#3E4554';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.strokeStyle = '#1D222B';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 216, 216);

    for (const [rx, ry] of [
      [14, 14],
      [242, 14],
      [14, 242],
      [242, 242],
    ]) {
      drawPegDot(ctx, rx, ry, 6, '#C8D1DC', '#1D222B');
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createSweeperBarTexture(pool: AssetPool, hexColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#FFFDF2';
    for (let i = -128; i < 384; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 26, 0);
      ctx.lineTo(i + 70, 128);
      ctx.lineTo(i + 44, 128);
      ctx.closePath();
      ctx.fill();
    }
    drawWoodFibers(ctx, 0, 0, 256, 128, 'rgba(60, 30, 10, 0.12)', 'rgba(255,255,255,0.16)', true, 51);
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createPusherPadTexture(pool: AssetPool, hexColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Painted toybox tin/wood housing
    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, 256, 256);
    drawWoodFibers(ctx, 0, 0, 256, 256, 'rgba(60, 28, 10, 0.16)', 'rgba(255,255,255,0.18)', true, 63);

    // Beveled wooden perimeter frame
    ctx.strokeStyle = '#5A3314';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 238);
    ctx.strokeStyle = '#F3CFA0';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 216, 216);

    // Bold cream painted caution chevrons
    ctx.strokeStyle = '#FFFDF4';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const cx of [96, 162]) {
      ctx.beginPath();
      ctx.moveTo(cx - 24, 72);
      ctx.lineTo(cx + 22, 128);
      ctx.lineTo(cx - 24, 184);
      ctx.stroke();
    }

    for (const [rx, ry] of [
      [28, 28],
      [228, 28],
      [28, 228],
      [228, 228],
    ]) {
      drawPegDot(ctx, rx, ry, 7, '#FFE07D', '#4A260C');
    }
  }
  return finalizeColorTexture(pool, c, false, 4);
}

export function createToyBlockTexture(
  pool: AssetPool,
  hexColor: string,
  motifIndex: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Classic beveled wooden nursery building block!
    ctx.fillStyle = '#E8BE82';
    ctx.fillRect(0, 0, 256, 256);
    drawWoodFibers(ctx, 0, 0, 256, 256, 'rgba(92, 52, 18, 0.16)', 'rgba(255, 246, 224, 0.24)', false, motifIndex * 11);

    // Outer chamfer bevel
    ctx.strokeStyle = '#7A481E';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    ctx.strokeStyle = '#FBE4BC';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 232, 232);

    // Recessed colorful painted panel
    ctx.fillStyle = shadeHex(hexColor, -0.25);
    ctx.beginPath();
    ctx.roundRect(26, 26, 204, 204, 18);
    ctx.fill();
    ctx.fillStyle = hexColor;
    ctx.beginPath();
    ctx.roundRect(32, 32, 192, 192, 14);
    ctx.fill();
    drawWoodFibers(ctx, 32, 32, 192, 192, 'rgba(60, 25, 10, 0.1)', 'rgba(255, 255, 255, 0.15)', false, motifIndex * 7);

    // Crisp embossed cream toy motif in center: no text, players are too young to read
    ctx.fillStyle = '#FFFDF4';
    ctx.strokeStyle = 'rgba(74, 42, 16, 0.45)';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const m = motifIndex % 6;
    if (m === 0) {
      drawStarPath(ctx, 128, 128, 62, 28);
      ctx.fill();
      ctx.stroke();
    } else if (m === 1) {
      // Friendly heart
      ctx.beginPath();
      ctx.moveTo(128, 178);
      ctx.bezierCurveTo(64, 134, 62, 74, 100, 74);
      ctx.bezierCurveTo(116, 74, 125, 86, 128, 96);
      ctx.bezierCurveTo(131, 86, 140, 74, 156, 74);
      ctx.bezierCurveTo(194, 74, 192, 134, 128, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (m === 2) {
      // Crescent moon
      ctx.beginPath();
      ctx.arc(132, 128, 56, 0.55, Math.PI * 2 - 0.55);
      ctx.arc(156, 118, 42, Math.PI * 2 - 0.85, 0.85, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (m === 3) {
      // Sunburst
      ctx.beginPath();
      ctx.arc(128, 128, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 46, 128 + Math.sin(a) * 46);
        ctx.lineTo(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62);
        ctx.strokeStyle = '#FFFDF4';
        ctx.lineWidth = 10;
        ctx.stroke();
      }
    } else if (m === 4) {
      // Diamond kite
      ctx.beginPath();
      ctx.moveTo(128, 64);
      ctx.lineTo(182, 128);
      ctx.lineTo(128, 192);
      ctx.lineTo(74, 128);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Clover flower
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(128 + Math.cos(a) * 28, 128 + Math.sin(a) * 28, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = shadeHex(hexColor, -0.05);
      ctx.beginPath();
      ctx.arc(128, 128, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(pool, c, false, 4);
}

export function createBonusGateBannerTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const sq = 32;
    for (let y = 0; y < 128; y += sq) {
      for (let x = 0; x < 256; x += sq) {
        const odd = ((x / sq + y / sq) & 1) === 0;
        ctx.fillStyle = odd ? '#FFFDF2' : '#FFD43B';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.strokeStyle = '#A8551C';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 118);

    ctx.fillStyle = '#E0483E';
    drawStarPath(ctx, 128, 64, 34, 15);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF4';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  return finalizeColorTexture(pool, c, false, 4);
}

/** Ribbons hanging from a half-round arch that fills the canvas. */
export function createRibbonCurtainTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    ctx.beginPath();
    ctx.arc(128, 128, 124, Math.PI, 0);
    ctx.closePath();
    ctx.clip();
    const colors = ['#FF8FB3', '#FFD43B', '#7BE0A0', '#6CD2F5', '#C9A2FF', '#6CD2F5', '#7BE0A0', '#FFD43B', '#FF8FB3'];
    const step = 256 / colors.length;
    colors.forEach((color, i) => {
      const x = i * step + 3;
      const w = step - 6;
      const bottom = i % 2 === 0 ? 124 : 108;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w, 0);
      ctx.lineTo(x + w, bottom);
      ctx.lineTo(x + w / 2, bottom - 10);
      ctx.lineTo(x, bottom);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(x + 3, 0, 4, bottom - 4);
    });
  }
  return finalizeColorTexture(pool, c, false, 2);
}

// ---------------------------------------------------------------------------
// World Scenery Textures (All 6 Storybook Worlds)
// ---------------------------------------------------------------------------

const BALLOON_PALETTES: ReadonlyArray<readonly [string, string, string, string]> = [
  ['#FF637D', '#FFF9EC', '#42B7E8', '#FFD43B'],
  ['#FF9E3D', '#FFF9EC', '#4DC98B', '#FF5D73'],
  ['#5AC8FA', '#FFF9EC', '#FFD43B', '#A678F0'],
  ['#F76E9C', '#FFF9EC', '#6CD6A4', '#FFD43B'],
];

export function createBalloonEnvelopeTexture(pool: AssetPool, variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  if (ctx) {
    const [colA, cream, colB, accent] = BALLOON_PALETTES[variant % BALLOON_PALETTES.length];
    const gores = 12;
    const gw = 512 / gores;

    // Alternating vertical gore panels
    for (let i = 0; i < gores; i++) {
      const col = i % 3 === 0 ? colA : i % 3 === 1 ? cream : colB;
      ctx.fillStyle = col;
      ctx.fillRect(i * gw, 0, gw + 1, 256);

      // Subtle gore panel seam stitching
      ctx.strokeStyle = 'rgba(65, 35, 16, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * gw, 0);
      ctx.lineTo(i * gw, 256);
      ctx.stroke();
    }

    // Crown cap & bottom throat collar bands
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 30);
    ctx.fillStyle = colA;
    ctx.fillRect(0, 224, 512, 32);

    // Decorative scalloped equatorial band around the widest girth
    const eqY = 104;
    const eqH = 44;
    ctx.fillStyle = accent;
    ctx.fillRect(0, eqY, 512, eqH);

    // Crisp scalloped borders above & below equatorial band
    ctx.fillStyle = '#4A2812';
    ctx.fillRect(0, eqY - 3, 512, 4);
    ctx.fillRect(0, eqY + eqH - 1, 512, 4);

    // Painted stars & medallions along the equatorial band
    for (let i = 0; i < gores; i++) {
      const cx = (i + 0.5) * gw;
      ctx.fillStyle = i % 2 === 0 ? cream : colA;
      if (i % 2 === 0) {
        drawStarPath(ctx, cx, eqY + eqH * 0.5, 13, 6);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx, eqY + eqH * 0.5, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeColorTexture(pool, c, true, 4);
}

export function createWickerTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = '#8F5724';
    ctx.fillRect(0, 0, 128, 128);
    const cell = 16;
    for (let y = 0; y < 128; y += cell) {
      for (let x = 0; x < 128; x += cell) {
        const horiz = ((x / cell + y / cell) & 1) === 0;
        if (horiz) {
          ctx.fillStyle = '#DCA25B';
          ctx.fillRect(x + 1, y + 3, cell - 2, cell - 6);
          ctx.fillStyle = '#F2CA8B';
          ctx.fillRect(x + 2, y + 4, cell - 4, 3);
        } else {
          ctx.fillStyle = '#C78840';
          ctx.fillRect(x + 3, y + 1, cell - 6, cell - 2);
          ctx.fillStyle = '#E6B36D';
          ctx.fillRect(x + 4, y + 2, 3, cell - 4);
        }
      }
    }
  }
  return finalizeColorTexture(pool, c, true, 2);
}

export function createLollipopSwirlTexture(pool: AssetPool, variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const palettes = [
      ['#FF6B9D', '#FFFDF5'],
      ['#56D69C', '#FFFDF5'],
      ['#52C4F5', '#FFF7B2'],
    ];
    const [col, cream] = palettes[variant % palettes.length];
    const cx = 128;
    const cy = 128;
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, 256, 256);

    // Painted Archimedean candy swirl
    ctx.strokeStyle = col;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 7.2; a += 0.14) {
      const r = a * 5.6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Candy gloss arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, Math.PI * 1.05, Math.PI * 1.52);
    ctx.stroke();
  }
  return finalizeColorTexture(pool, c, false, 4);
}

export function createDonutFrostingTexture(pool: AssetPool, variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const glazeColors = ['#FF7EB6', '#72E0C4', '#FFB668'];
    const base = glazeColors[variant % glazeColors.length];
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 128);

    // Colorful candy sprinkles scattered over glaze
    const sprinkles = ['#FFD43B', '#FFFFFF', '#5AC8FA', '#FF595E', '#A7F3D0'];
    for (let i = 0; i < 48; i++) {
      const sx = (((i * 67 + variant * 19) % 240) + 8);
      const sy = (((i * 41 + variant * 11) % 112) + 8);
      const ang = (i * 0.85) % Math.PI;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = sprinkles[i % sprinkles.length];
      ctx.beginPath();
      ctx.roundRect(-7, -2.5, 14, 5, 2.5);
      ctx.fill();
      ctx.restore();
    }
  }
  return finalizeColorTexture(pool, c, true, 2);
}

export function createSailTexture(pool: AssetPool, variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const stripeColors = ['#EF6A5B', '#3BA7C9', '#FFC928'];
    const stripe = stripeColors[variant % stripeColors.length];
    ctx.fillStyle = '#FFFDF4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = stripe;
    for (let y = 24; y < 256; y += 64) {
      ctx.fillRect(0, y, 256, 28);
    }
    ctx.strokeStyle = 'rgba(74, 42, 16, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 248);
  }
  return finalizeColorTexture(pool, c, true, 2);
}

export function createPlanetTexture(pool: AssetPool, variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const schemes: Array<[string, string, string]> = [
      ['#FF87B2', '#FFD6E6', '#D94B82'],
      ['#64DFDF', '#D9FAF7', '#2AA8B8'],
      ['#FFD452', '#FFF4C2', '#E08E26'],
      ['#A688FA', '#E2D6FF', '#6A4BC2'],
    ];
    const [base, bandLight, bandDark] = schemes[variant % schemes.length];
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 128);

    // Painted wavy cloud bands
    const bands = [
      [18, 16, bandLight],
      [44, 14, bandDark],
      [68, 20, bandLight],
      [96, 12, bandDark],
    ] as const;
    for (const [by, bh, col] of bands) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, by);
      ctx.bezierCurveTo(85, by - 8, 170, by + 8, 256, by);
      ctx.lineTo(256, by + bh);
      ctx.bezierCurveTo(170, by + bh + 8, 85, by + bh - 8, 0, by + bh);
      ctx.closePath();
      ctx.fill();
    }

    // Playful toy craters / storm spots
    for (let i = 0; i < 4; i++) {
      const cx = 36 + i * 62;
      const cy = i % 2 === 0 ? 48 : 82;
      ctx.fillStyle = bandDark;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - 3, cy - 2, 7, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(pool, c, true, 2);
}

export function createPlanetRingTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const grad = ctx.createRadialGradient(cx, cy, 56, cx, cy, 128);
    grad.addColorStop(0, 'rgba(255, 228, 132, 0.0)');
    grad.addColorStop(0.14, 'rgba(255, 224, 118, 0.92)');
    grad.addColorStop(0.36, 'rgba(255, 249, 222, 0.95)');
    grad.addColorStop(0.52, 'rgba(235, 168, 56, 0.55)');
    grad.addColorStop(0.68, 'rgba(255, 242, 186, 0.92)');
    grad.addColorStop(0.88, 'rgba(244, 184, 68, 0.85)');
    grad.addColorStop(1, 'rgba(244, 184, 68, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  return finalizeColorTexture(pool, c, false, 2);
}

export function createFrostPeakTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Glacier-blue rock base
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.4, '#8CD8F8');
    grad.addColorStop(1, '#3B8BB8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Faceted vertical rock shading
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(20, 62, 102, 0.16)';
      ctx.fillRect(i * (256 / 6), 0, 256 / 6, 256);
    }

    // Crisp scalloped snow-cap drape at the summit (top of canvas = cone tip!)
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 102);
    for (let x = 256; x >= 0; x -= 32) {
      const dip = (x / 32) % 2 === 0 ? 124 : 92;
      ctx.lineTo(x, dip);
    }
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTexture(pool, c, true, 2);
}

export function createVolcanoTexture(pool: AssetPool): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    // Textured warm charcoal-basalt rock
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#6E3B3E');
    grad.addColorStop(0.35, '#4F303A');
    grad.addColorStop(1, '#331E29');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Rock facets
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 160, 110, 0.08)' : 'rgba(20, 8, 16, 0.22)';
      ctx.fillRect(i * (256 / 7), 0, 256 / 7, 256);
    }

    // Glowing lava rivers trickling down from the crater lip (canvas top = cone top!)
    for (let i = 0; i < 4; i++) {
      const x = 32 + i * 64;
      ctx.strokeStyle = '#FF5D1F';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 16, 65, x - 18, 125, x + 8, 185);
      ctx.stroke();

      ctx.strokeStyle = '#FFD93D';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 16, 65, x - 18, 125, x + 8, 185);
      ctx.stroke();
    }
  }
  return finalizeColorTexture(pool, c, true, 2);
}
