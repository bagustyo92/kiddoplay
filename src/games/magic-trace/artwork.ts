import type { MagicTraceSheet } from './types';

function drawCuteFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
): void {
  const blink = Math.sin(t * 2.4) > 0.94;
  ctx.save();
  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 117, 143, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx - 0.14 * scale, cy + 0.05 * scale, 0.055 * scale, 0.036 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 0.14 * scale, cy + 0.05 * scale, 0.055 * scale, 0.036 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = Math.max(2, scale * 0.025);
  ctx.lineCap = 'round';
  if (blink) {
    ctx.beginPath();
    ctx.arc(cx - 0.09 * scale, cy - 0.02 * scale, 0.035 * scale, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 0.09 * scale, cy - 0.02 * scale, 0.035 * scale, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx - 0.09 * scale, cy - 0.02 * scale, 0.034 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 0.09 * scale, cy - 0.02 * scale, 0.034 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 0.1 * scale, cy - 0.032 * scale, 0.012 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 0.08 * scale, cy - 0.032 * scale, 0.012 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Happy smile
  ctx.beginPath();
  ctx.arc(cx, cy + 0.03 * scale, 0.075 * scale, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawStarPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.35);
  ctx.bezierCurveTo(cx - r * 0.4, cy - r * 1.05, cx - r * 1.15, cy - r * 0.35, cx, cy + r * 0.88);
  ctx.bezierCurveTo(cx + r * 1.15, cy - r * 0.35, cx + r * 0.4, cy - r * 1.05, cx, cy - r * 0.35);
  ctx.closePath();
}

function drawMiniCountProp(
  ctx: CanvasRenderingContext2D,
  kind: number,
  x: number,
  y: number,
  r: number,
  t: number
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4.5 + x * 0.05) * r * 0.14);
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.strokeStyle = '#FFFFFF';
  const palette = ['#F59E0B', '#EF4444', '#EC4899', '#0EA5E9', '#F43F5E', '#EAB308', '#10B981', '#38BDF8', '#8B5CF6'];
  const color = palette[kind % palette.length];

  if (kind % 3 === 0) {
    ctx.fillStyle = color;
    drawStarPoly(ctx, 0, 0, r, r * 0.48);
    ctx.fill();
    ctx.stroke();
  } else if (kind % 3 === 1) {
    ctx.fillStyle = color;
    drawHeartPath(ctx, 0, 0, r * 0.92);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.28, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders vibrant animated procedural Canvas 2D artwork centered in (0..size, 0..size).
 * Used for Magic Paint Reveal, Comes-Alive Celebrations, Living Sticker Album, and Free Draw stamps!
 */
export function renderProceduralArtwork(
  ctx: CanvasRenderingContext2D,
  artworkId: string,
  size: number,
  t: number,
  options?: { silhouette?: boolean; animate?: boolean }
): void {
  const animate = options?.animate ?? true;
  const time = animate ? t : 0;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const s = size;
  const bob = animate ? Math.sin(time * 3.8) * s * 0.024 : 0;
  const sway = animate ? Math.sin(time * 2.8) * 0.055 : 0;

  ctx.save();
  if (options?.silhouette) {
    ctx.filter = 'grayscale(100%) brightness(1.32) opacity(0.45)';
  }
  ctx.translate(cx, cy + bob);
  ctx.rotate(sway);
  ctx.translate(-cx, -cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Countable numbers celebration (art-count-0 .. art-count-9)
  if (artworkId.startsWith('art-count-')) {
    const n = Math.max(0, Math.min(9, Number(artworkId.replace('art-count-', '')) || 0));
    if (n === 0) {
      // Cute magic top hat with sparkles!
      ctx.fillStyle = '#7C3AED';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.roundRect(s * 0.26, s * 0.24, s * 0.48, s * 0.42, s * 0.06);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(s * 0.27, s * 0.54, s * 0.46, s * 0.09);
      ctx.fillStyle = '#5B21B6';
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.68, s * 0.36, s * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.41, s * 0.48, time);
    } else {
      const cols = n <= 3 ? n : n <= 6 ? 3 : 3;
      const rows = Math.ceil(n / cols);
      const cellW = (s * 0.72) / cols;
      const cellH = (s * 0.66) / Math.max(1, rows);
      const startX = s * 0.14 + cellW * 0.5;
      const startY = s * 0.17 + cellH * 0.5;
      const propR = Math.min(cellW, cellH) * (n <= 2 ? 0.36 : 0.38);

      for (let i = 0; i < n; i++) {
        const rIdx = Math.floor(i / cols);
        const cIdx = i % cols;
        const rowCount = rIdx === rows - 1 ? n - rIdx * cols : cols;
        const rowOffset = ((cols - rowCount) * cellW) / 2;
        const popScale = animate ? Math.min(1, Math.max(0.2, (time * 3.5 - i * 0.22) * 1.4)) : 1;
        ctx.save();
        const px = startX + cIdx * cellW + rowOffset;
        const py = startY + rIdx * cellH;
        ctx.translate(px, py);
        ctx.scale(popScale, popScale);
        drawMiniCountProp(ctx, n, 0, 0, propR, time + i * 0.6);
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  switch (artworkId) {
    case 'art-shape-circle': {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(s * 0.38, s * 0.34, s * 0.09, s * 0.05, -0.5, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, cy + s * 0.02, s * 0.65, time);
      break;
    }

    case 'art-shape-square': {
      ctx.fillStyle = '#FB923C';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.roundRect(s * 0.2, s * 0.2, s * 0.6, s * 0.6, s * 0.08);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, cy + s * 0.03, s * 0.65, time);
      break;
    }

    case 'art-shape-triangle': {
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.16);
      ctx.lineTo(s * 0.84, s * 0.8);
      ctx.lineTo(s * 0.16, s * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.58, s * 0.56, time);
      break;
    }

    case 'art-star': {
      const spin = animate ? Math.sin(time * 4) * 0.12 : 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spin);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = s * 0.026;
      drawStarPoly(ctx, 0, 0, s * 0.36, s * 0.17);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, 0, s * 0.02, s * 0.48, time);
      ctx.restore();
      break;
    }

    case 'art-heart': {
      const beat = animate ? 1 + Math.sin(time * 6) * 0.05 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(beat, beat);
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = s * 0.026;
      drawHeartPath(ctx, 0, 0, s * 0.36);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-s * 0.14, -s * 0.12, s * 0.07, s * 0.04, -0.5, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, 0, s * 0.02, s * 0.52, time);
      ctx.restore();
      break;
    }

    case 'art-moon': {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.32, 0.45, Math.PI * 2 - 0.45);
      ctx.arc(cx + s * 0.15, cy - s * 0.02, s * 0.25, Math.PI * 2 - 0.6, 0.6, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little companion stars
      ctx.fillStyle = '#818CF8';
      drawStarPoly(ctx, s * 0.72, s * 0.3, s * 0.075, s * 0.036);
      ctx.fill();
      drawStarPoly(ctx, s * 0.78, s * 0.52, s * 0.05, s * 0.025);
      ctx.fill();
      drawCuteFace(ctx, s * 0.36, s * 0.52, s * 0.35, time);
      break;
    }

    case 'art-diamond': {
      ctx.fillStyle = '#22D3EE';
      ctx.strokeStyle = '#0891B2';
      ctx.lineWidth = s * 0.026;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.14);
      ctx.lineTo(s * 0.82, cy);
      ctx.lineTo(cx, s * 0.86);
      ctx.lineTo(s * 0.18, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.18);
      ctx.lineTo(s * 0.62, cy);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
      drawCuteFace(ctx, cx, cy + s * 0.03, s * 0.48, time);
      break;
    }

    case 'art-cloud': {
      const puffs: Array<[number, number, number]> = [
        [0.33, 0.57, 0.16],
        [0.49, 0.43, 0.2],
        [0.68, 0.56, 0.17],
      ];
      // Outer stroke pass first, then clean solid interior fill so puffs fuse seamlessly!
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = s * 0.048;
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(s * px, s * py, s * pr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#E0F2FE';
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(s * px, s * py, s * pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(s * 0.32, s * 0.5, s * 0.36, s * 0.22);
      drawCuteFace(ctx, cx, s * 0.57, s * 0.52, time);
      break;
    }

    case 'art-sun': {
      const rays = 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.5);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = s * 0.04;
      for (let i = 0; i < rays; i++) {
        const ang = (i * Math.PI * 2) / rays;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * s * 0.27, Math.sin(ang) * s * 0.27);
        ctx.lineTo(Math.cos(ang) * s * 0.39, Math.sin(ang) * s * 0.39);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, cy + s * 0.01, s * 0.56, time);
      break;
    }

    case 'art-house': {
      // Chimney
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(s * 0.62, s * 0.2, s * 0.1, s * 0.18);
      // Wall
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.roundRect(s * 0.24, s * 0.46, s * 0.52, s * 0.36, s * 0.04);
      ctx.fill();
      ctx.stroke();
      // Roof
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#C2410C';
      ctx.beginPath();
      ctx.moveTo(s * 0.16, s * 0.48);
      ctx.lineTo(cx, s * 0.16);
      ctx.lineTo(s * 0.84, s * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Door & windows
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.roundRect(s * 0.43, s * 0.6, s * 0.14, s * 0.22, [s * 0.07, s * 0.07, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = s * 0.015;
      ctx.fillRect(s * 0.29, s * 0.55, s * 0.1, s * 0.1);
      ctx.strokeRect(s * 0.29, s * 0.55, s * 0.1, s * 0.1);
      ctx.fillRect(s * 0.61, s * 0.55, s * 0.1, s * 0.1);
      ctx.strokeRect(s * 0.61, s * 0.55, s * 0.1, s * 0.1);
      break;
    }

    case 'art-fish': {
      const wag = animate ? Math.sin(time * 9) * s * 0.03 : 0;
      // Tail
      ctx.fillStyle = '#FB923C';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(s * 0.66, cy);
      ctx.lineTo(s * 0.88, s * 0.32 + wag);
      ctx.lineTo(s * 0.88, s * 0.68 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Top fin
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(s * 0.46, s * 0.3, s * 0.12, s * 0.07, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.beginPath();
      ctx.ellipse(s * 0.44, cy, s * 0.27, s * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stripes
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(s * 0.44, s * 0.32, s * 0.06, s * 0.36);
      // Eye & smile
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s * 0.3, s * 0.45, s * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(s * 0.29, s * 0.45, s * 0.028, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'art-butterfly': {
      const flap = animate ? 0.78 + Math.sin(time * 10) * 0.2 : 1;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = s * 0.022;
      // Upper wings (separate paths so stroke never bridges across!)
      ctx.fillStyle = '#F472B6';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + side * s * 0.19 * flap, s * 0.4, s * 0.2 * flap, s * 0.17, side * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Lower wings
      ctx.fillStyle = '#C084FC';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + side * s * 0.15 * flap, s * 0.62, s * 0.15 * flap, s * 0.13, -side * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Wing dots
      ctx.fillStyle = '#FEF08A';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * s * 0.2 * flap, s * 0.4, s * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      // Body & antennae
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.52, s * 0.055, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = s * 0.016;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.02, s * 0.31);
      ctx.quadraticCurveTo(cx - s * 0.1, s * 0.18, cx - s * 0.13, s * 0.22);
      ctx.moveTo(cx + s * 0.02, s * 0.31);
      ctx.quadraticCurveTo(cx + s * 0.1, s * 0.18, cx + s * 0.13, s * 0.22);
      ctx.stroke();
      break;
    }

    case 'art-car': {
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#047857';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.roundRect(s * 0.14, s * 0.46, s * 0.72, s * 0.22, s * 0.07);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(s * 0.28, s * 0.28, s * 0.42, s * 0.24, s * 0.08);
      ctx.fill();
      ctx.stroke();
      // Window
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.roundRect(s * 0.34, s * 0.33, s * 0.3, s * 0.13, s * 0.04);
      ctx.fill();
      // Headlight
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(s * 0.81, s * 0.56, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
      // Wheels
      for (const wx of [s * 0.3, s * 0.7]) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(wx, s * 0.7, s * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.arc(wx, s * 0.7, s * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'art-rocket': {
      const lift = animate ? Math.sin(time * 8) * s * 0.025 : 0;
      ctx.save();
      ctx.translate(0, lift);
      // Exhaust flame
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.moveTo(s * 0.41, s * 0.72);
      ctx.lineTo(cx, s * 0.9 + (animate ? Math.sin(time * 24) * s * 0.04 : 0));
      ctx.lineTo(s * 0.59, s * 0.72);
      ctx.closePath();
      ctx.fill();
      // Fins
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(s * 0.36, s * 0.54);
      ctx.lineTo(s * 0.18, s * 0.78);
      ctx.lineTo(s * 0.38, s * 0.72);
      ctx.closePath();
      ctx.moveTo(s * 0.64, s * 0.54);
      ctx.lineTo(s * 0.82, s * 0.78);
      ctx.lineTo(s * 0.62, s * 0.72);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.46, s * 0.17, s * 0.31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Nose
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx, s * 0.25, s * 0.125, Math.PI, 0);
      ctx.fill();
      // Window
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.arc(cx, s * 0.44, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'art-flower': {
      // Stem & leaves
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = s * 0.04;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.45);
      ctx.lineTo(cx, s * 0.86);
      ctx.stroke();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(s * 0.39, s * 0.72, s * 0.1, s * 0.055, -0.45, 0, Math.PI * 2);
      ctx.ellipse(s * 0.61, s * 0.68, s * 0.1, s * 0.055, 0.45, 0, Math.PI * 2);
      ctx.fill();
      // Petals
      const petalColors = ['#F472B6', '#FB7185', '#F472B6', '#FB7185', '#F472B6', '#FB7185'];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6 + (animate ? Math.sin(time * 2) * 0.1 : 0);
        ctx.fillStyle = petalColors[i];
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = s * 0.018;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * s * 0.17, s * 0.38 + Math.sin(ang) * s * 0.17, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx, s * 0.38, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.39, s * 0.38, time);
      break;
    }

    case 'art-icecream': {
      // Cone
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(s * 0.3, s * 0.48);
      ctx.lineTo(cx, s * 0.88);
      ctx.lineTo(s * 0.7, s * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Scoops
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#DB2777';
      ctx.beginPath();
      ctx.arc(cx, s * 0.42, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cherry
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx, s * 0.18, s * 0.065, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.42, s * 0.48, time);
      break;
    }

    case 'art-cat': {
      // Ears
      ctx.fillStyle = '#FB923C';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(s * 0.26, s * 0.44);
      ctx.lineTo(s * 0.22, s * 0.18);
      ctx.lineTo(s * 0.45, s * 0.32);
      ctx.closePath();
      ctx.moveTo(s * 0.74, s * 0.44);
      ctx.lineTo(s * 0.78, s * 0.18);
      ctx.lineTo(s * 0.55, s * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Face
      ctx.beginPath();
      ctx.arc(cx, s * 0.56, s * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Whiskers
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = s * 0.016;
      for (const dy of [-0.03, 0.04]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.18, s * (0.58 + dy));
        ctx.lineTo(s * 0.33, s * (0.58 + dy * 0.5));
        ctx.moveTo(s * 0.82, s * (0.58 + dy));
        ctx.lineTo(s * 0.67, s * (0.58 + dy * 0.5));
        ctx.stroke();
      }
      drawCuteFace(ctx, cx, s * 0.56, s * 0.56, time);
      break;
    }

    case 'art-boat': {
      // Water wave
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.82, s * 0.38, s * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      // Mast & sails
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = s * 0.03;
      ctx.beginPath();
      ctx.moveTo(s * 0.48, s * 0.62);
      ctx.lineTo(s * 0.48, s * 0.18);
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.2);
      ctx.lineTo(s * 0.8, s * 0.56);
      ctx.lineTo(s * 0.5, s * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(s * 0.46, s * 0.28);
      ctx.lineTo(s * 0.24, s * 0.56);
      ctx.lineTo(s * 0.46, s * 0.56);
      ctx.closePath();
      ctx.fill();
      // Hull
      ctx.fillStyle = '#0284C7';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(s * 0.16, s * 0.62);
      ctx.lineTo(s * 0.84, s * 0.62);
      ctx.lineTo(s * 0.72, s * 0.82);
      ctx.lineTo(s * 0.28, s * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'art-tree': {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(s * 0.43, s * 0.7, s * 0.14, s * 0.18);
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.34);
      ctx.lineTo(s * 0.82, s * 0.74);
      ctx.lineTo(s * 0.18, s * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.14);
      ctx.lineTo(s * 0.74, s * 0.48);
      ctx.lineTo(s * 0.26, s * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little apples/ornaments
      ctx.fillStyle = '#EF4444';
      for (const [ox, oy] of [[0.45, 0.38], [0.58, 0.56], [0.38, 0.62]]) {
        ctx.beginPath();
        ctx.arc(s * ox, s * oy, s * 0.036, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'art-dino': {
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = s * 0.024;
      // Legs
      ctx.beginPath();
      ctx.roundRect(s * 0.34, s * 0.68, s * 0.11, s * 0.18, s * 0.04);
      ctx.roundRect(s * 0.56, s * 0.68, s * 0.11, s * 0.18, s * 0.04);
      ctx.fill();
      ctx.stroke();
      // Tail + Body
      ctx.beginPath();
      ctx.ellipse(s * 0.54, s * 0.62, s * 0.25, s * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Neck & Head
      ctx.beginPath();
      ctx.roundRect(s * 0.28, s * 0.26, s * 0.16, s * 0.38, s * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(s * 0.36, s * 0.28, s * 0.15, s * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Belly spots
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.6, s * 0.05, 0, Math.PI * 2);
      ctx.arc(s * 0.67, s * 0.63, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(s * 0.31, s * 0.26, s * 0.028, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'art-rainbow': {
      const bands = ['#EF4444', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#A855F7'];
      bands.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = s * 0.042;
        ctx.beginPath();
        ctx.arc(cx, s * 0.7, s * (0.36 - i * 0.038), Math.PI, 0);
        ctx.stroke();
      });
      // Fluffy clouds at ends
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = s * 0.032;
      for (const ex of [s * 0.2, s * 0.8]) {
        const cPuffs: Array<[number, number, number]> = [
          [ex - s * 0.06, s * 0.72, s * 0.07],
          [ex + s * 0.05, s * 0.72, s * 0.07],
          [ex, s * 0.66, s * 0.08],
        ];
        for (const [px, py, pr] of cPuffs) {
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF';
        for (const [px, py, pr] of cPuffs) {
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'art-crown': {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.moveTo(s * 0.16, s * 0.76);
      ctx.lineTo(s * 0.16, s * 0.32);
      ctx.lineTo(s * 0.36, s * 0.52);
      ctx.lineTo(cx, s * 0.22);
      ctx.lineTo(s * 0.64, s * 0.52);
      ctx.lineTo(s * 0.84, s * 0.32);
      ctx.lineTo(s * 0.84, s * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Jewels
      const jewels: Array<[number, string]> = [[0.32, '#EF4444'], [0.5, '#38BDF8'], [0.68, '#EC4899']];
      for (const [jx, jc] of jewels) {
        ctx.fillStyle = jc;
        ctx.beginPath();
        ctx.arc(s * jx, s * 0.64, s * 0.048, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'art-cupcake': {
      // Wrapper
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(s * 0.24, s * 0.52);
      ctx.lineTo(s * 0.32, s * 0.84);
      ctx.lineTo(s * 0.68, s * 0.84);
      ctx.lineTo(s * 0.76, s * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Frosting (seamless multi-puff outline)
      const frostPuffs: Array<[number, number, number]> = [
        [0.35, 0.48, 0.13],
        [0.65, 0.48, 0.13],
        [0.5, 0.38, 0.18],
      ];
      ctx.strokeStyle = '#DB2777';
      ctx.lineWidth = s * 0.044;
      for (const [px, py, pr] of frostPuffs) {
        ctx.beginPath();
        ctx.arc(s * px, s * py, s * pr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#F472B6';
      for (const [px, py, pr] of frostPuffs) {
        ctx.beginPath();
        ctx.arc(s * px, s * py, s * pr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cherry
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx, s * 0.2, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.68, s * 0.45, time);
      break;
    }

    case 'art-ladybug': {
      // Head
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx, s * 0.32, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      // Shell
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, s * 0.58, s * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.32);
      ctx.lineTo(cx, s * 0.84);
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      for (const [sx, sy] of [[0.38, 0.5], [0.62, 0.5], [0.36, 0.68], [0.64, 0.68]]) {
        ctx.beginPath();
        ctx.arc(s * sx, s * sy, s * 0.048, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - s * 0.05, s * 0.28, s * 0.025, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.05, s * 0.28, s * 0.025, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'art-apple': {
      // Seamless dual-lobe apple with crisp outer border & zero interior seam!
      const lobes: Array<[number, number, number]> = [
        [0.42, 0.56, 0.22],
        [0.58, 0.56, 0.22],
        [0.5, 0.58, 0.23],
      ];
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = s * 0.048;
      for (const [lx, ly, lr] of lobes) {
        ctx.beginPath();
        ctx.arc(s * lx, s * ly, s * lr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#EF4444';
      for (const [lx, ly, lr] of lobes) {
        ctx.beginPath();
        ctx.arc(s * lx, s * ly, s * lr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glossy highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.ellipse(s * 0.36, s * 0.46, s * 0.06, s * 0.036, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // Leaf & stem
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = s * 0.032;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.36);
      ctx.lineTo(cx + s * 0.03, s * 0.2);
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(s * 0.6, s * 0.26, s * 0.11, s * 0.06, -0.4, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.58, s * 0.52, time);
      break;
    }

    case 'art-bee': {
      const wing = animate ? Math.sin(time * 20) * s * 0.03 : 0;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = s * 0.02;
      for (const [wx, rot] of [[0.4, -0.4], [0.6, 0.4]]) {
        ctx.beginPath();
        ctx.ellipse(s * wx, s * 0.31 - wing, s * 0.14, s * 0.1, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.56, s * 0.29, s * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(s * 0.42, s * 0.37, s * 0.07, s * 0.38);
      ctx.fillRect(s * 0.56, s * 0.38, s * 0.07, s * 0.36);
      drawCuteFace(ctx, s * 0.32, s * 0.56, s * 0.34, time);
      break;
    }

    case 'art-raindrop': {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = s * 0.026;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.14);
      ctx.bezierCurveTo(s * 0.78, s * 0.48, s * 0.82, s * 0.84, cx, s * 0.84);
      ctx.bezierCurveTo(s * 0.18, s * 0.84, s * 0.22, s * 0.48, cx, s * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.62, s * 0.5, time);
      break;
    }

    case 'art-carrot': {
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(cx - s * 0.07, s * 0.22, s * 0.06, s * 0.12, -0.35, 0, Math.PI * 2);
      ctx.ellipse(cx + s * 0.07, s * 0.22, s * 0.06, s * 0.12, 0.35, 0, Math.PI * 2);
      ctx.ellipse(cx, s * 0.2, s * 0.055, s * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB923C';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(s * 0.32, s * 0.32);
      ctx.quadraticCurveTo(cx, s * 0.25, s * 0.68, s * 0.32);
      ctx.lineTo(cx, s * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.48, s * 0.42, time);
      break;
    }

    case 'art-train': {
      ctx.fillStyle = '#3B82F6';
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.roundRect(s * 0.18, s * 0.28, s * 0.28, s * 0.4, s * 0.05);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(s * 0.42, s * 0.4, s * 0.42, s * 0.28, s * 0.06);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(s * 0.62, s * 0.24, s * 0.11, s * 0.17);
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(s * 0.68, s * 0.16, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
      for (const wx of [0.3, 0.56, 0.74]) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(s * wx, s * 0.72, s * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(s * wx, s * 0.72, s * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'art-snail': {
      ctx.fillStyle = '#86EFAC';
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.roundRect(s * 0.16, s * 0.62, s * 0.68, s * 0.18, s * 0.09);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#BE185D';
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.52, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.52, s * 0.12, 0, Math.PI * 1.7);
      ctx.stroke();
      drawCuteFace(ctx, s * 0.28, s * 0.68, s * 0.3, time);
      break;
    }

    case 'art-whale': {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.ellipse(s * 0.45, s * 0.58, s * 0.3, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail
      ctx.beginPath();
      ctx.moveTo(s * 0.72, s * 0.56);
      ctx.lineTo(s * 0.88, s * 0.4);
      ctx.lineTo(s * 0.88, s * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Water spout
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(s * 0.44, s * 0.36);
      ctx.quadraticCurveTo(s * 0.42, s * 0.18, s * 0.32, s * 0.22);
      ctx.moveTo(s * 0.44, s * 0.36);
      ctx.quadraticCurveTo(s * 0.46, s * 0.18, s * 0.56, s * 0.22);
      ctx.stroke();
      drawCuteFace(ctx, s * 0.36, s * 0.58, s * 0.46, time);
      break;
    }

    case 'art-elephant': {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = s * 0.024;
      // Big ears (separate paths)
      for (const [ex, rot] of [[0.24, -0.2], [0.76, 0.2]]) {
        ctx.beginPath();
        ctx.ellipse(s * ex, s * 0.48, s * 0.14, s * 0.22, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Head
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(cx, s * 0.48, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Trunk
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.58);
      ctx.quadraticCurveTo(cx, s * 0.84, cx + s * 0.14, s * 0.78);
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.44, s * 0.46, time);
      break;
    }

    case 'art-giraffe': {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.roundRect(s * 0.4, s * 0.42, s * 0.2, s * 0.44, s * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.36, s * 0.18, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ossicones
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.moveTo(s * 0.43, s * 0.22);
      ctx.lineTo(s * 0.4, s * 0.13);
      ctx.moveTo(s * 0.57, s * 0.22);
      ctx.lineTo(s * 0.6, s * 0.13);
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(s * 0.48, s * 0.64, s * 0.045, 0, Math.PI * 2);
      ctx.arc(s * 0.54, s * 0.76, s * 0.036, 0, Math.PI * 2);
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.37, s * 0.42, time);
      break;
    }

    case 'art-jellyfish': {
      // Tentacles
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = s * 0.035;
      for (const tx of [0.34, 0.45, 0.55, 0.66]) {
        ctx.beginPath();
        ctx.moveTo(s * tx, s * 0.54);
        ctx.quadraticCurveTo(s * (tx + Math.sin(time * 5 + tx * 8) * 0.05), s * 0.7, s * tx, s * 0.84);
        ctx.stroke();
      }
      // Dome
      ctx.fillStyle = '#E879F9';
      ctx.strokeStyle = '#A21CAF';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, s * 0.52, s * 0.26, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.42, s * 0.44, time);
      break;
    }

    case 'art-kite': {
      // Tail
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.68);
      ctx.quadraticCurveTo(s * 0.66, s * 0.78, s * 0.44, s * 0.88);
      ctx.stroke();
      // Diamond kite
      ctx.fillStyle = '#14B8A6';
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.14);
      ctx.lineTo(s * 0.78, s * 0.42);
      ctx.lineTo(cx, s * 0.7);
      ctx.lineTo(s * 0.22, s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.14);
      ctx.lineTo(s * 0.78, s * 0.42);
      ctx.lineTo(cx, s * 0.42);
      ctx.closePath();
      ctx.fill();
      drawCuteFace(ctx, cx, s * 0.44, s * 0.42, time);
      break;
    }

    case 'art-lion': {
      // Mane
      ctx.fillStyle = '#EA580C';
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI * 2) / 10;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * s * 0.24, cy + Math.sin(ang) * s * 0.24, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = s * 0.022;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, cy + s * 0.02, s * 0.5, time);
      break;
    }

    case 'art-bird': {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.54, s * 0.26, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.ellipse(s * 0.56, s * 0.58, s * 0.14, s * 0.09, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(s * 0.24, s * 0.48);
      ctx.lineTo(s * 0.14, s * 0.54);
      ctx.lineTo(s * 0.26, s * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(s * 0.36, s * 0.48, s * 0.032, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'art-octopus': {
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = s * 0.065;
      for (const ang of [0.3, 0.7, 1.1, 1.5, 1.9, 2.3, 2.8]) {
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * s * 0.14, s * 0.58);
        ctx.quadraticCurveTo(
          cx + Math.cos(ang) * s * 0.28,
          s * 0.76,
          cx + Math.cos(ang) * s * 0.34,
          s * 0.82
        );
        ctx.stroke();
      }
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#BE185D';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, s * 0.44, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, cx, s * 0.46, s * 0.5, time);
      break;
    }

    case 'art-penguin': {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.54, s * 0.25, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, s * 0.58, s * 0.17, s * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.06, s * 0.45);
      ctx.lineTo(cx + s * 0.06, s * 0.45);
      ctx.lineTo(cx, s * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx - s * 0.07, s * 0.38, s * 0.03, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.07, s * 0.38, s * 0.03, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'art-umbrella': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = s * 0.035;
      ctx.beginPath();
      ctx.moveTo(cx, s * 0.42);
      ctx.lineTo(cx, s * 0.78);
      ctx.arc(cx - s * 0.06, s * 0.78, s * 0.06, 0, Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#EC4899';
      ctx.strokeStyle = '#BE185D';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, s * 0.5, s * 0.32, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx, s * 0.5, s * 0.16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'art-xylophone': {
      const bars = ['#EF4444', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#A855F7'];
      bars.forEach((col, i) => {
        const bx = s * (0.16 + i * 0.115);
        const h = s * (0.56 - i * 0.045);
        const by = cy - h * 0.5;
        ctx.fillStyle = col;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = s * 0.018;
        ctx.beginPath();
        ctx.roundRect(bx, by, s * 0.095, h, s * 0.03);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }

    case 'art-zebra': {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = s * 0.024;
      ctx.beginPath();
      ctx.arc(cx, s * 0.52, s * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      for (const [sx, sy] of [[0.3, 0.42], [0.7, 0.42], [0.34, 0.62], [0.66, 0.62]]) {
        ctx.beginPath();
        ctx.ellipse(s * sx, s * sy, s * 0.06, s * 0.025, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawCuteFace(ctx, cx, s * 0.54, s * 0.5, time);
      break;
    }

    default: {
      ctx.fillStyle = '#FACC15';
      drawStarPoly(ctx, cx, cy, s * 0.34, s * 0.16);
      ctx.fill();
      drawCuteFace(ctx, cx, cy, s * 0.46, time);
      break;
    }
  }

  ctx.restore();
}

/**
 * Generates a compact data-URL sticker thumbnail (cached per artworkId+silhouette)
 * for smooth scrolling in Living Sticker Album and Free Draw stamper drawer.
 */
const thumbCache = new Map<string, string>();

export function getStickerThumbDataUrl(sheet: MagicTraceSheet, collected: boolean): string {
  const key = `${sheet.artworkId}:${collected ? '1' : '0'}`;
  const cached = thumbCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  renderProceduralArtwork(ctx, sheet.artworkId, 96, 0, {
    silhouette: !collected,
    animate: false,
  });

  const url = canvas.toDataURL('image/png');
  thumbCache.set(key, url);
  return url;
}
