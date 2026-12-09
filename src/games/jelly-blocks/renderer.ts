import type { JellyBlocksEngine } from './engine';
import { JELLY_PALETTES, getMoodForScore } from './pieces';
import type { CellCoord, JellyColorId, SpecialBlockKind, TrayPiece } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface JellyCanvasLayout {
  width: number;
  height: number;
  board: Rect;
  cellSize: number;
  nextBox: Rect | null;
  traySlots: Rect[];
  isLandscapeTray: boolean;
}

export interface PlacementDragRenderState {
  trayIndex: number;
  piece: TrayPiece;
  pointerX: number;
  pointerY: number;
  liftY: number;
  hoverRow: number | null;
  hoverCol: number | null;
  hoverValid: boolean;
}

export function computeJellyLayout(
  width: number,
  height: number,
  mode: 'falling' | 'placement',
  rows: number,
  cols: number
): JellyCanvasLayout {
  const pad = Math.max(10, Math.min(20, Math.min(width, height) * 0.03));

  if (mode === 'falling') {
    const showSideNext = width > height * 0.85 && width >= 360;
    const nextW = showSideNext ? Math.min(110, Math.max(76, width * 0.2)) : 0;
    const availW = Math.max(120, width - pad * 2 - (showSideNext ? nextW + 14 : 0));
    const availH = Math.max(160, height - pad * 2);

    const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;

    const totalW = showSideNext ? boardW + 14 + nextW : boardW;
    const startX = Math.floor((width - totalW) / 2);
    const boardY = Math.floor((height - boardH) / 2);

    const nextBox: Rect | null = showSideNext
      ? {
          x: startX + boardW + 14,
          y: boardY,
          w: nextW,
          h: Math.min(boardH, nextW * 1.18),
        }
      : null;

    return {
      width,
      height,
      board: { x: startX, y: boardY, w: boardW, h: boardH },
      cellSize,
      nextBox,
      traySlots: [],
      isLandscapeTray: false,
    };
  }

  // Placement mode (8x8 + 3-piece tray)
  const isLandscapeTray = width > height * 1.18 && width >= 540;

  if (isLandscapeTray) {
    const trayColW = Math.min(168, Math.max(124, width * 0.27));
    const gap = 18;
    const availBoardW = Math.max(160, width - pad * 2 - trayColW - gap);
    const availBoardH = Math.max(160, height - pad * 2);

    const cellSize = Math.floor(Math.min(availBoardW / cols, availBoardH / rows));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;

    const totalW = boardW + gap + trayColW;
    const boardX = Math.floor((width - totalW) / 2);
    const boardY = Math.floor((height - boardH) / 2);

    const slotGap = 10;
    const slotH = Math.floor((boardH - slotGap * 2) / 3);
    const trayX = boardX + boardW + gap;
    const traySlots: Rect[] = [0, 1, 2].map((i) => ({
      x: trayX,
      y: boardY + i * (slotH + slotGap),
      w: trayColW,
      h: slotH,
    }));

    return {
      width,
      height,
      board: { x: boardX, y: boardY, w: boardW, h: boardH },
      cellSize,
      nextBox: null,
      traySlots,
      isLandscapeTray: true,
    };
  }

  // Portrait / square placement layout: board on top, 3 tray slots below
  const trayH = Math.min(126, Math.max(88, height * 0.22));
  const gap = 14;
  const availBoardW = Math.max(160, width - pad * 2);
  const availBoardH = Math.max(160, height - pad * 2 - trayH - gap);

  const cellSize = Math.floor(Math.min(availBoardW / cols, availBoardH / rows));
  const boardW = cellSize * cols;
  const boardH = cellSize * rows;

  const totalH = boardH + gap + trayH;
  const boardX = Math.floor((width - boardW) / 2);
  const boardY = Math.floor((height - totalH) / 2);

  const trayW = Math.min(width - pad * 2, Math.max(boardW, 290));
  const trayStartX = Math.floor((width - trayW) / 2);
  const slotGap = 10;
  const slotW = Math.floor((trayW - slotGap * 2) / 3);
  const trayY = boardY + boardH + gap;

  const traySlots: Rect[] = [0, 1, 2].map((i) => ({
    x: trayStartX + i * (slotW + slotGap),
    y: trayY,
    w: slotW,
    h: trayH,
  }));

  return {
    width,
    height,
    board: { x: boardX, y: boardY, w: boardW, h: boardH },
    cellSize,
    nextBox: null,
    traySlots,
    isLandscapeTray: false,
  };
}

export function renderJellyCanvas(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  layout: JellyCanvasLayout,
  dragState: PlacementDragRenderState | null
): void {
  const { width, height, board, cellSize } = layout;
  const mood = getMoodForScore(engine.score, engine.isFeverActive);
  const t = engine.elapsed;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Subtle decorative sparkles/clouds behind board
  drawBackdropDecor(ctx, width, height, mood.id, t, engine.isFeverActive);

  // Screen micro-shake on big clears/bombs
  if (engine.shakeTimer > 0) {
    const mag = engine.shakeIntensity * Math.min(1, engine.shakeTimer / 0.16);
    ctx.translate((Math.sin(t * 70) * mag) | 0, (Math.cos(t * 82) * mag) | 0);
  }

  // Board container frame
  drawBoardFrame(ctx, board, mood.boardBg, mood.boardBorder, engine.isFeverActive, engine.isSnowSlowActive, t);

  // Empty grid cells
  const inset = Math.max(1.5, cellSize * 0.06);
  const cellR = Math.max(5, cellSize * 0.24);
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      const x = board.x + c * cellSize + inset;
      const y = board.y + r * cellSize + inset;
      const s = cellSize - inset * 2;
      fillRoundRect(ctx, x, y, s, s, cellR, mood.cellEmpty);
    }
  }

  // If dragging a placement piece over a valid spot, highlight rows/cols that WILL clear!
  if (dragState && dragState.hoverValid && dragState.hoverRow !== null && dragState.hoverCol !== null) {
    drawProjectedClearGlow(ctx, engine, board, cellSize, dragState.piece, dragState.hoverRow, dragState.hoverCol, t);
  }

  // Locked jelly blocks on the grid
  for (let r = 0; r < engine.rows; r++) {
    for (let c = 0; c < engine.cols; c++) {
      const cell = engine.grid[r][c];
      if (!cell) continue;

      const x = board.x + c * cellSize;
      const y = board.y + r * cellSize;
      const bounceScale = cell.spawnBounce > 0 ? 1 + Math.sin(cell.spawnBounce * Math.PI) * 0.12 : 1;
      const jumpY = cell.moodJump > 0 ? -Math.sin(cell.moodJump * Math.PI) * cellSize * 0.18 : 0;
      const happy = cell.moodJump > 0 || engine.isFeverActive;

      drawJellyCube(ctx, x, y + jumpY, cellSize, cell.colorId, cell.special, {
        time: t,
        faceSeed: cell.faceSeed,
        scale: bounceScale,
        mood: happy ? 'cheer' : 'idle',
      });
    }
  }

  // Active Hint overlay (glowing outline + pulsing sparkle!)
  if (engine.activeHint) {
    drawHintOverlay(ctx, board, cellSize, engine.activeHint.cells, engine.activeHint.targetRow, engine.activeHint.targetCol, t);
  }

  // Falling mode ghost + active piece + next piece panel
  if (engine.mode === 'falling' && engine.activePiece) {
    const piece = engine.activePiece;
    const ghostRow = engine.getFallingGhostRow();

    // Ghost landing preview
    if (ghostRow >= piece.row) {
      drawGhostCells(ctx, board, cellSize, piece.cells, ghostRow, piece.col, piece.colorId);
    }

    // Active falling jelly piece
    for (let i = 0; i < piece.cells.length; i++) {
      const cell = piece.cells[i];
      const r = piece.row + cell.r;
      const c = piece.col + cell.c;
      if (r < 0) continue;
      const sp: SpecialBlockKind = i === piece.specialCellIdx ? piece.special : 'none';
      drawJellyCube(ctx, board.x + c * cellSize, board.y + r * cellSize, cellSize, sp === 'star' ? 'rainbow' : piece.colorId, sp, {
        time: t,
        faceSeed: (piece.faceSeed + i * 17) % 100,
        scale: 1,
        mood: 'excited',
      });
    }
  }

  if (engine.mode === 'falling' && layout.nextBox && engine.nextPiece) {
    drawNextPieceBox(ctx, layout.nextBox, engine.nextPiece, t);
  }

  // Placement mode drag snap preview
  if (engine.mode === 'placement' && dragState && dragState.hoverRow !== null && dragState.hoverCol !== null) {
    drawPlacementSnapPreview(
      ctx,
      board,
      cellSize,
      dragState.piece,
      dragState.hoverRow,
      dragState.hoverCol,
      dragState.hoverValid
    );
  }

  // Clear beams (row, col, bomb, rescue)
  drawClearBeams(ctx, engine, board, cellSize);

  // Particles
  drawParticles(ctx, engine, board, cellSize);

  // Placement mode 3-piece tray
  if (engine.mode === 'placement' && layout.traySlots.length === 3) {
    drawPlacementTray(ctx, engine, layout, dragState, t);
  }

  // Flying 2nd-tap Hint Auto-Assist piece (Placement mode)
  if (engine.mode === 'placement' && engine.flyingAssist && layout.traySlots[engine.flyingAssist.trayIndex]) {
    const anim = engine.flyingAssist;
    const slot = layout.traySlots[anim.trayIndex];
    const startX = slot.x + slot.w / 2;
    const startY = slot.y + slot.h / 2;
    const endX = board.x + (anim.targetCol + anim.piece.cols / 2) * cellSize;
    const endY = board.y + (anim.targetRow + anim.piece.rows / 2) * cellSize;

    const ease = 1 - Math.pow(1 - Math.min(1, anim.progress), 3);
    const arcLift = Math.sin(ease * Math.PI) * 38;
    const cx = startX + (endX - startX) * ease;
    const cy = startY + (endY - startY) * ease - arcLift;
    const drawSize = cellSize * (0.72 + 0.28 * ease);

    drawFloatingPiece(ctx, anim.piece, cx, cy, drawSize, t, true);
  }

  // Dragged floating piece (drawn last so it's always on top of everything!)
  if (engine.mode === 'placement' && dragState) {
    const drawSize = cellSize * 1.03;
    drawFloatingPiece(
      ctx,
      dragState.piece,
      dragState.pointerX,
      dragState.pointerY - dragState.liftY,
      drawSize,
      t,
      true
    );
  }

  // Floating celebration banners (+100!, COMBO x2!, RAINBOW FEVER!)
  drawFloatingBanners(ctx, engine, board);

  ctx.restore();
}

function drawBackdropDecor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  moodId: string,
  t: number,
  fever: boolean
): void {
  ctx.save();
  if (moodId === 'starry') {
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 97 + 41) % 100) * 0.01 * w;
      const sy = ((i * 61 + 19) % 100) * 0.01 * h;
      const alpha = 0.35 + 0.55 * Math.sin(t * 2.4 + i * 1.3);
      ctx.fillStyle = `rgba(255, 245, 180, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft drifting pastel bubbles
    const count = fever ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const bx = (((i * 131 + t * (12 + (i % 3) * 5)) % (w + 120)) + w + 120) % (w + 120) - 60;
      const by = ((i * 89 + 40) % Math.max(100, h));
      const r = 18 + (i % 4) * 10;
      ctx.fillStyle = fever
        ? `hsla(${(i * 48 + t * 90) % 360}, 90%, 72%, 0.18)`
        : 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBoardFrame(
  ctx: CanvasRenderingContext2D,
  board: Rect,
  bg: string,
  border: string,
  fever: boolean,
  snow: boolean,
  t: number
): void {
  const pad = 8;
  const rx = board.x - pad;
  const ry = board.y - pad;
  const rw = board.w + pad * 2;
  const rh = board.h + pad * 2;
  const rad = 22;

  ctx.save();
  // Soft drop shadow
  ctx.shadowColor = fever
    ? `hsla(${(t * 180) % 360}, 95%, 58%, 0.45)`
    : snow
      ? 'rgba(79, 195, 247, 0.4)'
      : 'rgba(44, 58, 71, 0.14)';
  ctx.shadowBlur = fever || snow ? 22 : 16;
  ctx.shadowOffsetY = 6;

  fillRoundRect(ctx, rx, ry, rw, rh, rad, bg);
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = fever ? 5 : 4;
  ctx.strokeStyle = fever
    ? `hsl(${(t * 160) % 360}, 92%, 60%)`
    : snow
      ? '#4FC3F7'
      : border;
  strokeRoundRect(ctx, rx, ry, rw, rh, rad);
  ctx.restore();
}

function drawJellyCube(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colorId: JellyColorId,
  special: SpecialBlockKind,
  opts: {
    time: number;
    faceSeed: number;
    scale: number;
    mood: 'idle' | 'excited' | 'cheer';
    alpha?: number;
  }
): void {
  const pal = JELLY_PALETTES[colorId];
  const pad = Math.max(1.5, size * 0.055);
  const w = size - pad * 2;
  const r = Math.max(5, w * 0.26);

  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const cx = x + size / 2;
  const cy = y + size / 2;
  if (opts.scale !== 1) {
    ctx.translate(cx, cy);
    ctx.scale(opts.scale, opts.scale);
    ctx.translate(-cx, -cy);
  }

  const bx = x + pad;
  const by = y + pad;

  // Main glossy jelly body
  const grad = ctx.createLinearGradient(bx, by, bx, by + w);
  if (colorId === 'rainbow' || special === 'wildcard') {
    const hue = (opts.time * 120 + opts.faceSeed * 3.6) % 360;
    grad.addColorStop(0, `hsl(${hue}, 95%, 72%)`);
    grad.addColorStop(0.5, `hsl(${(hue + 65) % 360}, 92%, 64%)`);
    grad.addColorStop(1, `hsl(${(hue + 130) % 360}, 88%, 56%)`);
  } else {
    grad.addColorStop(0, pal.light);
    grad.addColorStop(0.28, pal.fill);
    grad.addColorStop(1, pal.dark);
  }

  fillRoundRect(ctx, bx, by, w, w, r, grad);

  // Border outline
  ctx.lineWidth = Math.max(1.8, size * 0.055);
  ctx.strokeStyle = colorId === 'rainbow' ? '#FFFFFF' : pal.border;
  strokeRoundRect(ctx, bx, by, w, w, r);

  // Top glossy jelly highlight pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  fillRoundRect(ctx, bx + w * 0.14, by + w * 0.1, w * 0.46, w * 0.17, w * 0.09, 'rgba(255,255,255,0.48)');

  // Special block icon OR cute smiling jelly face!
  if (special !== 'none') {
    drawSpecialGlyph(ctx, cx, cy, w, special, opts.time);
  } else if (w >= 18) {
    drawCuteJellyFace(ctx, cx, cy, w, pal.cheek, opts.time, opts.faceSeed, opts.mood);
  }

  ctx.restore();
}

function drawCuteJellyFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  cheekColor: string,
  time: number,
  seed: number,
  mood: 'idle' | 'excited' | 'cheer'
): void {
  const eyeOffsetX = w * 0.2;
  const eyeY = cy + w * 0.02;
  const eyeR = Math.max(1.8, w * 0.085);

  // Periodic blinking per block seed
  const blinkPhase = (time * 0.8 + seed * 0.37) % 4.6;
  const isBlinking = mood === 'idle' && blinkPhase > 4.44;

  // Rosy cheeks
  ctx.fillStyle = cheekColor;
  ctx.globalAlpha *= 0.72;
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.27, cy + w * 0.12, w * 0.085, w * 0.055, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + w * 0.27, cy + w * 0.12, w * 0.085, w * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#2B2D42';
  ctx.fillStyle = '#2B2D42';
  ctx.lineWidth = Math.max(1.6, w * 0.055);
  ctx.lineCap = 'round';

  if (mood === 'cheer') {
    // Joyful ^ ^ eyes!
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY + eyeR * 0.4, eyeR * 1.1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeOffsetX, eyeY + eyeR * 0.4, eyeR * 1.1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(cx - eyeOffsetX - eyeR, eyeY);
    ctx.lineTo(cx - eyeOffsetX + eyeR, eyeY);
    ctx.moveTo(cx + eyeOffsetX - eyeR, eyeY);
    ctx.lineTo(cx + eyeOffsetX + eyeR, eyeY);
    ctx.stroke();
  } else {
    // Glossy dark round eyes with white catchlight
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + eyeR * 0.32, eyeY - eyeR * 0.34, eyeR * 0.38, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + eyeR * 0.32, eyeY - eyeR * 0.34, eyeR * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute smile or excited 'o' mouth
  const mouthY = cy + w * 0.16;
  ctx.strokeStyle = '#2B2D42';
  if (mood === 'excited') {
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(cx, mouthY, Math.max(1.8, w * 0.065), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, mouthY - w * 0.02, w * 0.11, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
}

function drawSpecialGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  special: SpecialBlockKind,
  time: number
): void {
  const pulse = 1 + Math.sin(time * 6) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  if (special === 'star') {
    drawStarPath(ctx, 0, 0, 5, w * 0.34, w * 0.16);
    ctx.fillStyle = '#FFFDF0';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, w * 0.05);
    ctx.strokeStyle = '#D98B00';
    ctx.stroke();
  } else if (special === 'bomb') {
    // Cute round party bomb
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(0, w * 0.05, w * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-w * 0.08, -w * 0.02, w * 0.06, 0, Math.PI * 2);
    ctx.fill();
    // Sparking fuse
    ctx.strokeStyle = '#FFF3B0';
    ctx.lineWidth = Math.max(1.8, w * 0.055);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, -w * 0.18);
    ctx.quadraticCurveTo(w * 0.18, -w * 0.32, w * 0.24, -w * 0.25);
    ctx.stroke();
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.arc(w * 0.25, -w * 0.25, w * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (special === 'snow') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, w * 0.07);
    ctx.lineCap = 'round';
    const r = w * 0.28;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + time * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#E0F7FF';
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (special === 'wildcard') {
    // Sparkling diamond/rainbow heart star
    drawStarPath(ctx, 0, 0, 4, w * 0.34, w * 0.14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#7B43D6';
    ctx.stroke();
  }

  ctx.restore();
}

function drawGhostCells(
  ctx: CanvasRenderingContext2D,
  board: Rect,
  cellSize: number,
  cells: readonly CellCoord[],
  baseRow: number,
  baseCol: number,
  colorId: JellyColorId
): void {
  const pal = JELLY_PALETTES[colorId];
  const pad = Math.max(2, cellSize * 0.08);
  const w = cellSize - pad * 2;
  const r = Math.max(5, w * 0.24);

  ctx.save();
  for (const cell of cells) {
    const row = baseRow + cell.r;
    const col = baseCol + cell.c;
    if (row < 0) continue;
    const x = board.x + col * cellSize + pad;
    const y = board.y + row * cellSize + pad;
    ctx.globalAlpha = 0.22;
    fillRoundRect(ctx, x, y, w, w, r, pal.fill);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = pal.border;
    strokeRoundRect(ctx, x, y, w, w, r);
  }
  ctx.restore();
}

function drawHintOverlay(
  ctx: CanvasRenderingContext2D,
  board: Rect,
  cellSize: number,
  cells: readonly CellCoord[],
  baseRow: number,
  baseCol: number,
  time: number
): void {
  const pulse = 0.55 + 0.45 * Math.sin(time * 6.5);
  const pad = Math.max(2, cellSize * 0.07);
  const w = cellSize - pad * 2;
  const rad = Math.max(6, w * 0.25);

  ctx.save();
  let sumX = 0;
  let minY = Infinity;
  for (const cell of cells) {
    const x = board.x + (baseCol + cell.c) * cellSize + pad;
    const y = board.y + (baseRow + cell.r) * cellSize + pad;
    sumX += x + w / 2;
    if (y < minY) minY = y;

    ctx.fillStyle = `rgba(255, 217, 61, ${(0.22 + pulse * 0.24).toFixed(2)})`;
    fillRoundRect(ctx, x, y, w, w, rad, ctx.fillStyle);

    ctx.strokeStyle = '#FF9F1C';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 24;
    strokeRoundRect(ctx, x, y, w, w, rad);
  }

  // Bouncing golden sparkle arrow above the hint
  const centerX = sumX / Math.max(1, cells.length);
  const bounce = Math.sin(time * 7) * 5;
  const arrowY = Math.max(board.y + 12, minY - 12 + bounce);
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFD93D';
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(centerX, arrowY + 8);
  ctx.lineTo(centerX - 9, arrowY - 5);
  ctx.lineTo(centerX + 9, arrowY - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawNextPieceBox(
  ctx: CanvasRenderingContext2D,
  box: Rect,
  nextPiece: NonNullable<JellyBlocksEngine['nextPiece']>,
  time: number
): void {
  ctx.save();
  fillRoundRect(ctx, box.x, box.y, box.w, box.h, 20, 'rgba(255, 255, 255, 0.88)');
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#9BD4F5';
  strokeRoundRect(ctx, box.x, box.y, box.w, box.h, 20);

  // Small star badge header (non-reader icon!)
  ctx.fillStyle = '#7C93AA';
  ctx.font = '800 12px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEXT', box.x + box.w / 2, box.y + 20);

  const maxR = Math.max(...nextPiece.cells.map((p) => p.r)) + 1;
  const maxC = Math.max(...nextPiece.cells.map((p) => p.c)) + 1;
  const innerPad = 12;
  const availW = box.w - innerPad * 2;
  const availH = box.h - 34;
  const miniSize = Math.min(28, Math.floor(Math.min(availW / maxC, availH / maxR)));

  const pieceW = maxC * miniSize;
  const pieceH = maxR * miniSize;
  const startX = box.x + (box.w - pieceW) / 2;
  const startY = box.y + 26 + (availH - pieceH) / 2;

  for (let i = 0; i < nextPiece.cells.length; i++) {
    const cell = nextPiece.cells[i];
    const sp: SpecialBlockKind = i === nextPiece.specialCellIdx ? nextPiece.special : 'none';
    drawJellyCube(
      ctx,
      startX + cell.c * miniSize,
      startY + cell.r * miniSize,
      miniSize,
      sp === 'star' ? 'rainbow' : nextPiece.colorId,
      sp,
      { time, faceSeed: i * 29, scale: 1, mood: 'idle' }
    );
  }
  ctx.restore();
}

function drawPlacementSnapPreview(
  ctx: CanvasRenderingContext2D,
  board: Rect,
  cellSize: number,
  piece: TrayPiece,
  baseRow: number,
  baseCol: number,
  valid: boolean
): void {
  const pad = Math.max(2, cellSize * 0.06);
  const w = cellSize - pad * 2;
  const r = Math.max(5, w * 0.24);
  const pal = JELLY_PALETTES[piece.colorId];

  ctx.save();
  for (const cell of piece.cells) {
    const row = baseRow + cell.r;
    const col = baseCol + cell.c;
    if (row < 0 || row >= 8 || col < 0 || col >= 8) continue;
    const x = board.x + col * cellSize + pad;
    const y = board.y + row * cellSize + pad;

    ctx.globalAlpha = valid ? 0.45 : 0.25;
    fillRoundRect(ctx, x, y, w, w, r, valid ? pal.fill : '#FF595E');
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = valid ? '#FFFFFF' : '#E53E3E';
    strokeRoundRect(ctx, x, y, w, w, r);
  }
  ctx.restore();
}

function drawProjectedClearGlow(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  board: Rect,
  cellSize: number,
  piece: TrayPiece,
  baseRow: number,
  baseCol: number,
  time: number
): void {
  const occ = engine.grid.map((row) => row.map((cell) => cell !== null));
  for (const cell of piece.cells) {
    occ[baseRow + cell.r][baseCol + cell.c] = true;
  }

  const pulse = 0.25 + 0.15 * Math.sin(time * 10);
  ctx.save();
  ctx.fillStyle = `rgba(255, 217, 61, ${pulse.toFixed(2)})`;

  for (let r = 0; r < engine.rows; r++) {
    if (occ[r].every(Boolean) || (piece.special === 'star' && r === baseRow)) {
      fillRoundRect(ctx, board.x + 2, board.y + r * cellSize + 2, board.w - 4, cellSize - 4, 10, ctx.fillStyle);
    }
  }
  for (let c = 0; c < engine.cols; c++) {
    let full = true;
    for (let r = 0; r < engine.rows; r++) {
      if (!occ[r][c]) {
        full = false;
        break;
      }
    }
    if (full || (piece.special === 'star' && c === baseCol)) {
      fillRoundRect(ctx, board.x + c * cellSize + 2, board.y + 2, cellSize - 4, board.h - 4, 10, ctx.fillStyle);
    }
  }
  ctx.restore();
}

function drawPlacementTray(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  layout: JellyCanvasLayout,
  dragState: PlacementDragRenderState | null,
  time: number
): void {
  const hintTrayIdx =
    engine.activeHint && engine.activeHint.mode === 'placement' ? engine.activeHint.trayIndex : -1;

  for (let i = 0; i < 3; i++) {
    const slot = layout.traySlots[i];
    const piece = engine.tray[i];
    const isHinted = i === hintTrayIdx && piece !== null;
    const isDraggingThis = dragState?.trayIndex === i;
    const isFlyingThis = engine.flyingAssist?.trayIndex === i;

    ctx.save();
    fillRoundRect(
      ctx,
      slot.x,
      slot.y,
      slot.w,
      slot.h,
      20,
      isHinted ? 'rgba(255, 248, 204, 0.96)' : 'rgba(255, 255, 255, 0.85)'
    );

    ctx.lineWidth = isHinted ? 4 : 3;
    ctx.strokeStyle = isHinted ? '#FFB703' : '#D5E5F2';
    strokeRoundRect(ctx, slot.x, slot.y, slot.w, slot.h, 20);

    if (piece && !isDraggingThis && !isFlyingThis) {
      const innerPad = 12;
      const miniSize = Math.min(
        layout.cellSize * 0.72,
        Math.floor(Math.min((slot.w - innerPad * 2) / piece.cols, (slot.h - innerPad * 2) / piece.rows))
      );
      const bounce = isHinted ? Math.sin(time * 7) * 3 : 0;
      const cx = slot.x + slot.w / 2;
      const cy = slot.y + slot.h / 2 + bounce;

      drawFloatingPiece(ctx, piece, cx, cy, miniSize, time, false);
    }
    ctx.restore();
  }
}

function drawFloatingPiece(
  ctx: CanvasRenderingContext2D,
  piece: TrayPiece,
  centerX: number,
  centerY: number,
  cellSize: number,
  time: number,
  lifted: boolean
): void {
  const pieceW = piece.cols * cellSize;
  const pieceH = piece.rows * cellSize;
  const startX = centerX - pieceW / 2;
  const startY = centerY - pieceH / 2;

  ctx.save();
  if (lifted) {
    ctx.shadowColor = 'rgba(44, 58, 71, 0.25)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
  }

  for (let i = 0; i < piece.cells.length; i++) {
    const cell = piece.cells[i];
    const sp: SpecialBlockKind = i === piece.specialCellIdx ? piece.special : 'none';
    drawJellyCube(
      ctx,
      startX + cell.c * cellSize,
      startY + cell.r * cellSize,
      cellSize,
      sp === 'star' || sp === 'wildcard' ? 'rainbow' : piece.colorId,
      sp,
      {
        time,
        faceSeed: (piece.faceSeed + i * 23) % 100,
        scale: 1,
        mood: lifted ? 'excited' : 'idle',
      }
    );
  }
  ctx.restore();
}

function drawClearBeams(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  board: Rect,
  cellSize: number
): void {
  ctx.save();
  for (const beam of engine.beams) {
    const t = Math.max(0, beam.life / beam.maxLife);
    ctx.globalAlpha = t * 0.85;
    if (beam.kind === 'row' || beam.kind === 'rescue') {
      const y = board.y + beam.index * cellSize;
      const grad = ctx.createLinearGradient(board.x, y, board.x + board.w, y);
      if (beam.kind === 'rescue') {
        grad.addColorStop(0, '#FF6B8B');
        grad.addColorStop(0.5, '#FFD93D');
        grad.addColorStop(1, '#4FC3F7');
      } else {
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.5, beam.color);
        grad.addColorStop(1, '#FFFFFF');
      }
      fillRoundRect(ctx, board.x, y + cellSize * (1 - t) * 0.25, board.w, cellSize * (0.5 + 0.5 * t), 12, grad);
    } else if (beam.kind === 'col') {
      const x = board.x + beam.index * cellSize;
      fillRoundRect(ctx, x + cellSize * (1 - t) * 0.25, board.y, cellSize * (0.5 + 0.5 * t), board.h, 12, beam.color);
    } else if (beam.kind === 'bomb') {
      const r = Math.floor(beam.index / 100);
      const c = beam.index % 100;
      const cx = board.x + (c + 0.5) * cellSize;
      const cy = board.y + (r + 0.5) * cellSize;
      const rad = cellSize * (2.2 - t * 1.1);
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = 6 * t;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  board: Rect,
  cellSize: number
): void {
  ctx.save();
  for (const p of engine.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    const px = board.x + p.x * cellSize;
    const py = board.y + p.y * cellSize;
    const r = p.size * cellSize;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;

    if (p.kind === 'star') {
      drawStarPath(ctx, 0, 0, 5, r, r * 0.45);
      ctx.fill();
    } else if (p.kind === 'snow') {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-r * 0.6, -r * 0.35, r * 1.2, r * 0.7);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawFloatingBanners(
  ctx: CanvasRenderingContext2D,
  engine: JellyBlocksEngine,
  board: Rect
): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of engine.banners) {
    const alpha = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.6));
    const pop = Math.min(1, (b.maxLife - b.life) * 8);
    const scale = b.scale * (0.7 + 0.3 * pop);
    const px = board.x + b.x * board.w;
    const py = board.y + b.y * board.h;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    ctx.font = '900 22px Fredoka, Nunito, ui-rounded, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = b.color;
    ctx.fillText(b.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.stroke();
}
