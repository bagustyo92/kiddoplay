import { hexToRgba } from './themes';
import type { SegmentTheme, VictoryAnimState } from './types';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv * inv;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotationRad: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotationRad + (i * Math.PI * 2) / sides;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawChamferRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
): void {
  const c = Math.min(cut, w * 0.45, h * 0.45);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function renderReducedMotionVictory(
  ctx: CanvasRenderingContext2D,
  state: VictoryAnimState,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const fade = easeOutCubic(state.elapsedSec / 0.35);
  const cx = width * 0.5;
  const cy = height * 0.44;
  const radius = Math.min(width, height) * 0.24;

  ctx.save();
  ctx.fillStyle = hexToRgba(theme.ground, 0.52 * fade);
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius * 2.1);
  halo.addColorStop(0, hexToRgba(theme.accent, 0.34 * fade));
  halo.addColorStop(0.55, hexToRgba(theme.primary, 0.14 * fade));
  halo.addColorStop(1, hexToRgba(theme.ground, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Calm architectural emblem frame
  drawPolygonPath(ctx, cx, cy, radius, 8, Math.PI / 8);
  ctx.fillStyle = hexToRgba(theme.surface, 0.92 * fade);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.95 * fade);
  ctx.stroke();

  drawPolygonPath(ctx, cx, cy, radius * 0.68, 8, Math.PI / 8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = hexToRgba(theme.primary, 0.8 * fade);
  ctx.stroke();

  // Inner geometric diamond core
  drawPolygonPath(ctx, cx, cy, radius * 0.32, 4, 0);
  ctx.fillStyle = hexToRgba(theme.accent, 0.92 * fade);
  ctx.fill();
  ctx.restore();
}

/**
 * Segment 0 (Classic Vaults): Heavy beveled steel vault doors parting open
 * to reveal golden radial sunbeams and cascading geometric bricks.
 */
function renderVaultVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.46;
  const openProgress = easeOutCubic(clamp01((t - 0.04) / 0.58));
  const fade = easeOutCubic(clamp01(t / 0.14));

  // Subtle dark staging wash
  ctx.fillStyle = hexToRgba(theme.ground, 0.38 * fade);
  ctx.fillRect(0, 0, width, height);

  // Golden radial shutter sunbeams pouring out from behind parting doors
  const beamRays = 12;
  const maxR = Math.hypot(width, height) * 0.72;
  const beamAlpha = fade * (0.28 + 0.18 * openProgress);
  const rot = sec * 0.28;
  for (let i = 0; i < beamRays; i++) {
    const a0 = rot + (i * Math.PI * 2) / beamRays;
    const a1 = a0 + Math.PI / beamRays * 0.52;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
    grad.addColorStop(0, hexToRgba(theme.accent, beamAlpha));
    grad.addColorStop(0.6, hexToRgba(theme.primary, beamAlpha * 0.4));
    grad.addColorStop(1, hexToRgba(theme.accent, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Sliding heavy chamfered steel vault doors
  const halfW = width * 0.5;
  const slideOffset = openProgress * (halfW + 18);
  const doorFade = clamp01(1 - Math.max(0, t - 0.72) / 0.28) * fade;
  if (doorFade > 0.01) {
    const leftX = -slideOffset;
    const rightX = halfW + slideOffset;
    const doorColor = hexToRgba(theme.steelFill, 0.9 * doorFade);
    const edgeColor = hexToRgba(theme.steelEdge, 0.95 * doorFade);
    const rivetColor = hexToRgba(theme.ground, 0.75 * doorFade);

    // Left door slab
    ctx.fillStyle = doorColor;
    ctx.fillRect(leftX, 0, halfW - 2, height);
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(leftX + 2, 4, halfW - 6, height - 8);
    // Right door slab
    ctx.fillStyle = doorColor;
    ctx.fillRect(rightX + 2, 0, halfW - 2, height);
    ctx.strokeRect(rightX + 4, 4, halfW - 6, height - 8);

    // Interlocking vault teeth along seam
    ctx.fillStyle = hexToRgba(theme.accent, 0.85 * doorFade);
    for (let k = 0; k < 5; k++) {
      const ty = height * (0.18 + k * 0.16);
      ctx.fillRect(leftX + halfW - 14, ty, 12, 18);
      ctx.fillRect(rightX + 2, ty + 18, 12, 18);
      ctx.fillStyle = rivetColor;
      ctx.fillRect(leftX + halfW - 26, ty + 6, 4, 4);
      ctx.fillRect(rightX + 22, ty + 24, 4, 4);
      ctx.fillStyle = hexToRgba(theme.accent, 0.85 * doorFade);
    }
  }

  // Cascading beveled geometric bricks tumbling smoothly
  const brickCount = 26;
  for (let i = 0; i < brickCount; i++) {
    const seed = (i * 1.6180339) % 1;
    const startDelay = seed * 0.35;
    const localT = clamp01((t - startDelay) / 0.72);
    if (localT <= 0) continue;
    const bx = 24 + ((i * 53 + 19) % (width - 48));
    const by = -20 + localT * (height + 50);
    const tumble = Math.cos(sec * (4 + (i % 4)) + i);
    const bw = 14;
    const bh = Math.max(2.5, Math.abs(tumble) * 9);
    const col = i % 3 === 0 ? theme.accent : i % 2 === 0 ? theme.primary : theme.brickColors[1];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(sec * (i % 2 === 0 ? 1.8 : -1.8) + i);
    ctx.fillStyle = hexToRgba(col, 0.9 * fade);
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.strokeStyle = hexToRgba('#FFFFFF', 0.5 * fade);
    ctx.lineWidth = 1;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.restore();
  }
}

/**
 * Segment 1 (Neon Splitters): Central hexagonal prism fracturing into
 * sweeping refracted cyan and coral light ribbons.
 */
function renderPrismVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.45;
  const fade = easeOutCubic(clamp01(t / 0.14));
  const split = easeOutCubic(clamp01((t - 0.18) / 0.56));

  ctx.fillStyle = hexToRgba(theme.ground, 0.42 * fade);
  ctx.fillRect(0, 0, width, height);

  // Sweeping refracted light ribbons fanning outward
  const ribbonCount = 6;
  const maxLen = Math.hypot(width, height) * 0.72;
  for (let i = 0; i < ribbonCount; i++) {
    const baseAngle = (i * Math.PI * 2) / ribbonCount - Math.PI / 2;
    const sweep = Math.sin(sec * 2.1 + i * 0.9) * 0.16;
    const angle = baseAngle + sweep * split;
    const spread = (0.14 + 0.12 * split) * (i % 2 === 0 ? 1 : 0.8);
    const len = maxLen * (0.25 + 0.75 * split);
    const ribbonCol = i % 3 === 0 ? theme.accent : i % 2 === 0 ? theme.primary : theme.secondary;

    const grad = ctx.createLinearGradient(
      cx,
      cy,
      cx + Math.cos(angle) * len,
      cy + Math.sin(angle) * len
    );
    grad.addColorStop(0, hexToRgba(ribbonCol, 0.56 * fade));
    grad.addColorStop(0.65, hexToRgba(ribbonCol, 0.18 * fade));
    grad.addColorStop(1, hexToRgba(ribbonCol, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle - spread) * len, cy + Math.sin(angle - spread) * len);
    ctx.lineTo(cx + Math.cos(angle + spread) * len, cy + Math.sin(angle + spread) * len);
    ctx.closePath();
    ctx.fill();
  }

  // Fracturing hexagonal prism segments drifting outward cleanly
  const prismR = 46 * easeOutBack(clamp01(t / 0.24));
  for (let i = 0; i < 6; i++) {
    const a0 = (i * Math.PI) / 3 - Math.PI / 6;
    const a1 = a0 + Math.PI / 3;
    const midA = (a0 + a1) * 0.5;
    const drift = split * 48;
    const ox = cx + Math.cos(midA) * drift;
    const oy = cy + Math.sin(midA) * drift;
    const col = i % 2 === 0 ? theme.primary : theme.secondary;

    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a0) * prismR, oy + Math.sin(a0) * prismR);
    ctx.lineTo(ox + Math.cos(a1) * prismR, oy + Math.sin(a1) * prismR);
    ctx.closePath();
    ctx.fillStyle = hexToRgba(col, 0.45 * fade);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.9 * fade);
    ctx.stroke();
  }

  // Central refracted diamond core flash
  const coreR = 14 + split * 12;
  drawPolygonPath(ctx, cx, cy, coreR, 6, sec * 0.6);
  ctx.fillStyle = hexToRgba(theme.accent, (0.85 - 0.35 * split) * fade);
  ctx.fill();
}

/**
 * Segment 2 (Blast Factory): Synchronized perimeter domino foundry firework
 * rings and ascending brass spark plumes.
 */
function renderBlastVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const fade = easeOutCubic(clamp01(t / 0.12));
  ctx.fillStyle = hexToRgba(theme.ground, 0.38 * fade);
  ctx.fillRect(0, 0, width, height);

  // Synchronized domino ring nodes along perimeter frame
  const cols = 8;
  const rows = 10;
  const totalNodes = cols * 2 + rows * 2;
  for (let i = 0; i < totalNodes; i++) {
    let nx = 14;
    let ny = 14;
    if (i < cols) {
      nx = 20 + (i / (cols - 1)) * (width - 40);
      ny = 14;
    } else if (i < cols + rows) {
      nx = width - 14;
      ny = 26 + ((i - cols) / (rows - 1)) * (height - 52);
    } else if (i < cols * 2 + rows) {
      nx = width - 20 - ((i - cols - rows) / (cols - 1)) * (width - 40);
      ny = height - 14;
    } else {
      nx = 14;
      ny = height - 26 - ((i - cols * 2 - rows) / (rows - 1)) * (height - 52);
    }

    const wave = (t * 2.2 - i / totalNodes) % 1;
    const hit = wave >= 0 && wave < 0.24 ? 1 - wave / 0.24 : 0;
    const sz = 5 + hit * 5;
    ctx.fillStyle = hexToRgba(hit > 0.4 ? theme.accent : theme.primary, (0.35 + 0.65 * hit) * fade);
    ctx.fillRect(nx - sz * 0.5, ny - sz * 0.5, sz, sz);
  }

  // 5 staggered foundry firework rings with brass spark plumes
  const bursts = [
    { x: width * 0.5, y: height * 0.36, start: 0.04, maxR: 88, col: theme.primary },
    { x: width * 0.26, y: height * 0.28, start: 0.18, maxR: 66, col: theme.secondary },
    { x: width * 0.74, y: height * 0.28, start: 0.3, maxR: 66, col: theme.accent },
    { x: width * 0.32, y: height * 0.54, start: 0.44, maxR: 72, col: theme.primary },
    { x: width * 0.68, y: height * 0.54, start: 0.56, maxR: 72, col: theme.secondary },
  ];

  for (let b = 0; b < bursts.length; b++) {
    const burst = bursts[b];
    const bt = clamp01((t - burst.start) / 0.55);
    if (bt <= 0 || bt >= 1) continue;
    const eb = easeOutCubic(bt);
    const alpha = (1 - bt) * fade;

    // Octagonal shockwave frame
    drawPolygonPath(ctx, burst.x, burst.y, 10 + eb * burst.maxR, 8, Math.PI / 8 + b * 0.2);
    ctx.lineWidth = 3 * (1 - bt * 0.6);
    ctx.strokeStyle = hexToRgba(burst.col, 0.9 * alpha);
    ctx.stroke();

    drawPolygonPath(ctx, burst.x, burst.y, 4 + eb * burst.maxR * 0.62, 8, Math.PI / 8);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.85 * alpha);
    ctx.stroke();

    // 12 directional foundry sparks
    for (let s = 0; s < 12; s++) {
      const a = (s * Math.PI * 2) / 12 + b * 0.25;
      const dist = eb * (burst.maxR * 0.95);
      const sx = burst.x + Math.cos(a) * dist;
      const sy = burst.y + Math.sin(a) * dist + bt * bt * 26;
      ctx.fillStyle = hexToRgba(s % 2 === 0 ? theme.accent : theme.secondary, alpha);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + sec * 3);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
  }
}

/**
 * Segment 3 (Pinball Arcade): Perimeter cabinet marquee jackpot chase bulbs
 * plus radial starburst bumper rings.
 */
function renderPinballVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.44;
  const fade = easeOutCubic(clamp01(t / 0.14));

  ctx.fillStyle = hexToRgba(theme.ground, 0.36 * fade);
  ctx.fillRect(0, 0, width, height);

  // Cabinet perimeter marquee chase bulbs
  const step = Math.floor(sec * 14);
  const perimPts: Array<{ x: number; y: number }> = [];
  for (let x = 20; x <= width - 20; x += 26) perimPts.push({ x, y: 14 });
  for (let y = 38; y <= height - 38; y += 28) perimPts.push({ x: width - 14, y });
  for (let x = width - 20; x >= 20; x -= 26) perimPts.push({ x, y: height - 14 });
  for (let y = height - 38; y >= 38; y -= 28) perimPts.push({ x: 14, y });

  for (let i = 0; i < perimPts.length; i++) {
    const pt = perimPts[i];
    const band = (i + step) % 3;
    const isLit = band === 0;
    const bulbColor = i % 2 === 0 ? theme.secondary : theme.accent;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isLit ? 5.2 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(isLit ? bulbColor : theme.primary, (isLit ? 0.95 : 0.32) * fade);
    ctx.fill();
    if (isLit) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(bulbColor, 0.2 * fade);
      ctx.fill();
    }
  }

  // Radial starburst bumper rings bouncing from center
  for (let r = 0; r < 3; r++) {
    const phase = (sec * 1.15 + r * 0.33) % 1;
    const rad = 18 + easeOutCubic(phase) * 124;
    const ringAlpha = (1 - phase) * fade;
    const ringCol = r === 0 ? theme.primary : r === 1 ? theme.secondary : theme.accent;

    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.lineWidth = 4 * (1 - phase * 0.5);
    ctx.strokeStyle = hexToRgba(ringCol, 0.85 * ringAlpha);
    ctx.stroke();
  }

  // Central rhythmic 10-point pinball jackpot bumper star
  const pulse = 1 + Math.abs(Math.sin(sec * 8)) * 0.14;
  const outerR = 44 * pulse;
  const innerR = 22 * pulse;
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 10 + sec * 0.7;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = hexToRgba(theme.primary, 0.42 * fade);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = hexToRgba(theme.secondary, 0.95 * fade);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 14 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(theme.accent, 0.92 * fade);
  ctx.fill();
}

/**
 * Segment 4 (Cyber Fortress): Perimeter lockdown sweep + twin crossing
 * amber-teal victory laser salutes.
 */
function renderFortressVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.44;
  const fade = easeOutCubic(clamp01(t / 0.14));

  ctx.fillStyle = hexToRgba(theme.ground, 0.42 * fade);
  ctx.fillRect(0, 0, width, height);

  // Top-to-bottom horizontal bunker lockdown clear sweep
  const sweepY = easeOutCubic(clamp01(t / 0.65)) * height;
  const sweepGrad = ctx.createLinearGradient(0, sweepY - 56, 0, sweepY + 8);
  sweepGrad.addColorStop(0, hexToRgba(theme.primary, 0));
  sweepGrad.addColorStop(0.85, hexToRgba(theme.primary, 0.28 * fade));
  sweepGrad.addColorStop(1, hexToRgba(theme.accent, 0.65 * fade));
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(10, Math.max(0, sweepY - 56), width - 20, 64);

  // Twin crossing victory laser salutes from bottom corners
  const sweepAngle = Math.sin(sec * 2.4) * 0.24;
  const lockIn = easeOutCubic(clamp01((t - 0.2) / 0.4));
  const leftTargetX = cx + (1 - lockIn) * 80 + Math.sin(sweepAngle) * 34;
  const rightTargetX = cx - (1 - lockIn) * 80 - Math.sin(sweepAngle) * 34;
  const topY = 26;

  // Outer amber beam + crisp teal inner core
  const drawSaluteBeam = (x0: number, y0: number, x1: number, y1: number, col: string) => {
    ctx.strokeStyle = hexToRgba(col, 0.28 * fade);
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(col, 0.88 * fade);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba('#FFFFFF', 0.9 * fade);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  drawSaluteBeam(20, height - 20, leftTargetX, topY, theme.accent);
  drawSaluteBeam(width - 20, height - 20, rightTargetX, topY, theme.primary);

  // Precision chamfered lock-in reticle at center
  const retSize = 54 - lockIn * 14;
  drawChamferRectPath(ctx, cx - retSize, cy - retSize, retSize * 2, retSize * 2, 14);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = hexToRgba(theme.primary, 0.9 * fade);
  ctx.stroke();

  drawPolygonPath(ctx, cx, cy, 18 + Math.sin(sec * 5) * 2.5, 4, 0);
  ctx.fillStyle = hexToRgba(theme.accent, 0.32 * fade);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(theme.accent, 0.95 * fade);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * Segment 5 (Portal Lab): Concentric twin wormhole rings pulsing in harmonic
 * phase with orbiting ion nodes weaving a figure-8 transfer loop.
 */
function renderPortalVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const fade = easeOutCubic(clamp01(t / 0.14));
  const open = easeOutBack(clamp01(t / 0.35));

  ctx.fillStyle = hexToRgba(theme.ground, 0.42 * fade);
  ctx.fillRect(0, 0, width, height);

  const ax = width * 0.32;
  const ay = height * 0.4;
  const bx = width * 0.68;
  const by = height * 0.5;

  // Concentric twin wormhole rings
  const drawPortalNode = (px: number, py: number, color: string, phaseShift: number) => {
    for (let r = 0; r < 4; r++) {
      const pulse = (sec * 0.9 + r * 0.25 + phaseShift) % 1;
      const rad = (12 + pulse * 58) * open;
      const a = (1 - pulse) * 0.85 * fade;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.lineWidth = 2.5 - pulse * 1.4;
      ctx.strokeStyle = hexToRgba(color, a);
      ctx.stroke();
    }
    drawPolygonPath(ctx, px, py, 16 * open, 6, sec * (phaseShift === 0 ? 1.2 : -1.2));
    ctx.fillStyle = hexToRgba(color, 0.28 * fade);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = hexToRgba(theme.accent, 0.92 * fade);
    ctx.stroke();
  };

  drawPortalNode(ax, ay, theme.primary, 0);
  drawPortalNode(bx, by, theme.secondary, 0.5);

  // Harmonic figure-8 transfer link & 12 orbiting ion nodes
  const midX = (ax + bx) * 0.5;
  const midY = (ay + by) * 0.5;
  const spanX = (bx - ax) * 0.95;
  const spanY = 58;

  ctx.beginPath();
  for (let s = 0; s <= 48; s++) {
    const u = (s / 48) * Math.PI * 2;
    const lx = midX + Math.sin(u) * spanX * open;
    const ly = midY + Math.sin(u * 2) * spanY * 0.5 * open + Math.sin(u) * (by - ay) * 0.5;
    if (s === 0) ctx.moveTo(lx, ly);
    else ctx.lineTo(lx, ly);
  }
  ctx.strokeStyle = hexToRgba(theme.accent, 0.26 * fade);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const u = sec * 2.1 + (i * Math.PI * 2) / 12;
    const ix = midX + Math.sin(u) * spanX * open;
    const iy = midY + Math.sin(u * 2) * spanY * 0.5 * open + Math.sin(u) * (by - ay) * 0.5;
    const col = i % 3 === 0 ? theme.accent : i % 2 === 0 ? theme.primary : theme.secondary;
    drawPolygonPath(ctx, ix, iy, 4.2, 4, u);
    ctx.fillStyle = hexToRgba(col, 0.95 * fade);
    ctx.fill();
  }
}

/**
 * Segment 6 (Gravity Foundry): Antigravity shockwave lifting geometric armor
 * shards gently upward into curved orbits.
 */
function renderGravityVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.42;
  const fade = easeOutCubic(clamp01(t / 0.14));
  const lift = easeOutCubic(clamp01(t / 0.72));

  ctx.fillStyle = hexToRgba(theme.ground, 0.42 * fade);
  ctx.fillRect(0, 0, width, height);

  // Radiant solar gravity core + expanding antigravity shockwaves
  const coreHalo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
  coreHalo.addColorStop(0, hexToRgba(theme.accent, 0.42 * fade));
  coreHalo.addColorStop(0.5, hexToRgba(theme.primary, 0.16 * fade));
  coreHalo.addColorStop(1, hexToRgba(theme.ground, 0));
  ctx.fillStyle = coreHalo;
  ctx.fillRect(0, 0, width, height);

  for (let w = 0; w < 3; w++) {
    const wt = (sec * 0.75 + w * 0.33) % 1;
    const rx = 26 + easeOutCubic(wt) * 145;
    const ry = rx * 0.46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.22, 0, Math.PI * 2);
    ctx.lineWidth = 2.2 * (1 - wt * 0.5);
    ctx.strokeStyle = hexToRgba(w === 0 ? theme.accent : theme.secondary, (1 - wt) * 0.85 * fade);
    ctx.stroke();
  }

  // 28 geometric armor shards lifted from floor into gentle curved orbits
  const shardCount = 28;
  for (let i = 0; i < shardCount; i++) {
    const orbitRx = 42 + (i % 5) * 24;
    const orbitRy = orbitRx * 0.48;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.7 + (i % 4) * 0.22);
    const angle = (i * 2.39996) + sec * speed;

    const targetX = cx + Math.cos(angle) * orbitRx;
    const targetY = cy + Math.sin(angle) * orbitRy;
    const startX = 24 + ((i * 41) % (width - 48));
    const startY = height - 16;

    const x = startX + (targetX - startX) * lift;
    const y = startY + (targetY - startY) * lift;
    const sz = 5 + (i % 3) * 2.2;
    const col = i % 4 === 0 ? theme.accent : i % 2 === 0 ? theme.primary : theme.secondary;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + sec * 1.4);
    ctx.fillStyle = hexToRgba(col, 0.9 * fade);
    ctx.beginPath();
    ctx.moveTo(-sz, -sz * 0.45);
    ctx.lineTo(sz * 0.7, -sz * 0.7);
    ctx.lineTo(sz, sz * 0.55);
    ctx.lineTo(-sz * 0.6, sz * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.55 * fade);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Core diamond anchor
  drawPolygonPath(ctx, cx, cy, 14, 8, sec * 0.5);
  ctx.fillStyle = hexToRgba(theme.accent, 0.92 * fade);
  ctx.fill();
}

/**
 * Segment 7 (Chaos Citadel): Imperial 8-point geometric crown assembling at
 * center with concentric gold shockwaves and upward kinetic trail fountain.
 */
function renderCitadelVictory(
  ctx: CanvasRenderingContext2D,
  t: number,
  sec: number,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.42;
  const fade = easeOutCubic(clamp01(t / 0.14));
  const assemble = easeOutBack(clamp01((t - 0.06) / 0.46));

  ctx.fillStyle = hexToRgba(theme.ground, 0.46 * fade);
  ctx.fillRect(0, 0, width, height);

  // Upward kinetic trail fountain across the lower citadel
  const streakCount = 30;
  for (let i = 0; i < streakCount; i++) {
    const phase = (sec * 0.85 + (i * 0.137) % 1) % 1;
    const spread = ((i % 15) - 7) * 20;
    const fx = cx + spread * (0.4 + phase * 0.85);
    const fy = height + 10 - easeOutCubic(phase) * (height * 0.92);
    const tailLen = 18 + (1 - phase) * 28;
    const alpha = Math.sin(phase * Math.PI) * fade;
    const col = i % 3 === 0 ? theme.accent : i % 3 === 1 ? theme.primary : theme.secondary;

    ctx.strokeStyle = hexToRgba(col, 0.78 * alpha);
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - spread * 0.06, fy + tailLen);
    ctx.stroke();

    ctx.fillStyle = hexToRgba('#FFFFFF', 0.95 * alpha);
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric golden shockwaves pulsing on crown assembly
  for (let r = 0; r < 3; r++) {
    const rt = clamp01((t - 0.34 - r * 0.14) / 0.55);
    if (rt <= 0 || rt >= 1) continue;
    const rad = 24 + easeOutCubic(rt) * 155;
    drawPolygonPath(ctx, cx, cy, rad, 8, Math.PI / 8);
    ctx.lineWidth = 3.2 * (1 - rt * 0.55);
    ctx.strokeStyle = hexToRgba(r % 2 === 0 ? theme.accent : theme.primary, (1 - rt) * 0.9 * fade);
    ctx.stroke();
  }

  // 8-point imperial crown plates converging into center
  const offsetDist = (1 - assemble) * 115;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * offsetDist;
    const py = cy + Math.sin(a) * offsetDist;
    const tipR = i % 2 === 0 ? 58 : 42;
    const baseR = 22;
    const halfSpread = 0.24;

    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a - halfSpread) * baseR, py + Math.sin(a - halfSpread) * baseR);
    ctx.lineTo(px + Math.cos(a) * tipR, py + Math.sin(a) * tipR);
    ctx.lineTo(px + Math.cos(a + halfSpread) * baseR, py + Math.sin(a + halfSpread) * baseR);
    ctx.closePath();

    ctx.fillStyle = hexToRgba(i % 2 === 0 ? theme.accent : theme.secondary, 0.88 * fade);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = hexToRgba(theme.primary, 0.95 * fade);
    ctx.stroke();
  }

  // Imperial jewel octagon center
  drawPolygonPath(ctx, cx, cy, 20 * clamp01(assemble), 8, Math.PI / 8);
  ctx.fillStyle = hexToRgba(theme.surface, 0.96 * fade);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = hexToRgba(theme.accent, 0.98 * fade);
  ctx.stroke();

  drawPolygonPath(ctx, cx, cy, 10 * clamp01(assemble), 4, 0);
  ctx.fillStyle = hexToRgba(theme.secondary, 0.96 * fade);
  ctx.fill();
}

export function renderSegmentVictoryOverlay(
  ctx: CanvasRenderingContext2D,
  state: VictoryAnimState,
  theme: SegmentTheme,
  width: number,
  height: number
): void {
  if (state.reducedMotion) {
    renderReducedMotionVictory(ctx, state, theme, width, height);
    return;
  }

  const duration = Math.max(0.25, state.durationSec);
  const t = clamp01(state.elapsedSec / duration);
  const sec = state.elapsedSec;

  ctx.save();
  switch (state.segmentIndex) {
    case 0:
      renderVaultVictory(ctx, t, sec, theme, width, height);
      break;
    case 1:
      renderPrismVictory(ctx, t, sec, theme, width, height);
      break;
    case 2:
      renderBlastVictory(ctx, t, sec, theme, width, height);
      break;
    case 3:
      renderPinballVictory(ctx, t, sec, theme, width, height);
      break;
    case 4:
      renderFortressVictory(ctx, t, sec, theme, width, height);
      break;
    case 5:
      renderPortalVictory(ctx, t, sec, theme, width, height);
      break;
    case 6:
      renderGravityVictory(ctx, t, sec, theme, width, height);
      break;
    default:
      renderCitadelVictory(ctx, t, sec, theme, width, height);
      break;
  }
  ctx.restore();
}
