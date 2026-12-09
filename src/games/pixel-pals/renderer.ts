import { getWorldTheme } from './levels';
import {
  applyFrame,
  luminance,
  parsePicture,
  resolveFrameColors,
  tint,
  toGrey,
} from './parser';
import type { PixelEffectSystem } from './effects';
import type { AliveMotion, PictureDef, PixelGameState } from './types';

export interface ThumbnailOptions {
  silhouette?: boolean;
  mystery?: boolean;
  /** Pass elapsed seconds (>= 0) to animate the picture "coming alive" */
  aliveTime?: number;
  background?: string;
}

/**
 * Draws a Pixel Pals picture cleanly onto any Canvas (gallery frames, museum, victory stage).
 */
export function drawPictureThumbnail(
  ctx: CanvasRenderingContext2D,
  picture: PictureDef,
  width: number,
  height: number,
  opts: ThumbnailOptions = {}
): void {
  ctx.clearRect(0, 0, width, height);
  if (opts.background) {
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, width, height);
  }

  if (opts.mystery) {
    // Soft mystery card with giant playful '?'
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#E9D8FD');
    grad.addColorStop(1, '#C4B5FD');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle pixel checkerboard sparkle
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    const step = Math.max(10, Math.floor(width / 8));
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (((x / step) + (y / step)) % 2 === 0) {
          ctx.fillRect(x, y, step, step);
        }
      }
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(Math.min(width, height) * 0.56)}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(88, 28, 135, 0.25)';
    ctx.shadowBlur = 8;
    ctx.fillText('?', width * 0.5, height * 0.54);
    ctx.shadowBlur = 0;
    return;
  }

  const parsed = parsePicture(picture);
  let grid = parsed.composite;
  const colorTable = resolveFrameColors(picture, parsed.palette);

  const aliveTime = opts.aliveTime;
  if (aliveTime !== undefined && picture.alive.frames && picture.alive.frames.length > 0) {
    const totalFrames = picture.alive.frames.length + 1;
    const frameIdx = Math.floor(aliveTime * 2.2) % totalFrames;
    if (frameIdx > 0) {
      grid = applyFrame(
        picture,
        parsed.palette,
        parsed.composite,
        parsed.cols,
        picture.alive.frames[frameIdx - 1]
      );
    }
  }

  const pad = Math.round(Math.min(width, height) * 0.1);
  const availW = width - pad * 2;
  const availH = height - pad * 2;
  const cell = Math.min(availW / parsed.cols, availH / parsed.rows);
  const drawW = cell * parsed.cols;
  const drawH = cell * parsed.rows;
  const ox = (width - drawW) * 0.5;
  const oy = (height - drawH) * 0.5;

  ctx.save();
  if (aliveTime !== undefined) {
    applyAliveTransform(ctx, picture.alive.motion, aliveTime, width * 0.5, height * 0.5, drawH);
  }

  for (let y = 0; y < parsed.rows; y++) {
    for (let x = 0; x < parsed.cols; x++) {
      const idx = grid[y * parsed.cols + x];
      if (idx < 0) continue;
      if (opts.silhouette) {
        const hex = colorTable[idx] ?? '#94A3B8';
        ctx.fillStyle = toGrey(hex);
      } else {
        ctx.fillStyle = colorTable[idx] ?? '#FF595E';
      }
      ctx.fillRect(
        ox + x * cell - 0.3,
        oy + y * cell - 0.3,
        cell + 0.6,
        cell + 0.6
      );
    }
  }
  ctx.restore();
}

export function applyAliveTransform(
  ctx: CanvasRenderingContext2D,
  motion: AliveMotion,
  t: number,
  cx: number,
  cy: number,
  height: number
): void {
  ctx.translate(cx, cy);
  switch (motion) {
    case 'bounce': {
      const hop = Math.abs(Math.sin(t * 4.2));
      const squash = 1 + (0.5 - hop) * 0.08;
      ctx.translate(0, -hop * height * 0.08);
      ctx.scale(squash, 2 - squash);
      break;
    }
    case 'wiggle': {
      ctx.rotate(Math.sin(t * 4.5) * 0.11);
      const s = 1 + Math.sin(t * 9) * 0.025;
      ctx.scale(s, s);
      break;
    }
    case 'float': {
      ctx.translate(Math.sin(t * 1.9) * height * 0.03, Math.sin(t * 3.0) * height * 0.055);
      ctx.rotate(Math.sin(t * 2.1) * 0.04);
      break;
    }
    case 'swim': {
      ctx.translate(Math.sin(t * 2.6) * height * 0.06, Math.sin(t * 5.2) * height * 0.025);
      ctx.rotate(Math.cos(t * 2.6) * 0.08);
      break;
    }
    case 'launch': {
      const cycle = t % 2.4;
      if (cycle < 0.7) {
        // Rumble
        ctx.translate(Math.sin(t * 45) * 2.5, Math.cos(t * 38) * 1.5);
      } else if (cycle < 1.5) {
        const p = (cycle - 0.7) / 0.8;
        const ease = p * p;
        ctx.translate(0, -ease * height * 0.22);
        ctx.scale(1 - ease * 0.06, 1 + ease * 0.08);
      } else {
        const p = (cycle - 1.5) / 0.9;
        const ease = 1 - Math.pow(1 - p, 2);
        ctx.translate(0, -(1 - ease) * height * 0.22);
      }
      break;
    }
    case 'pulse': {
      const s = 1 + Math.sin(t * 3.8) * 0.055;
      ctx.scale(s, s);
      break;
    }
    case 'sway': {
      ctx.translate(0, height * 0.45);
      ctx.rotate(Math.sin(t * 2.8) * 0.09);
      ctx.translate(0, -height * 0.45);
      break;
    }
    case 'spin': {
      ctx.rotate(Math.sin(t * 1.8) * 0.22);
      const s = 1 + Math.sin(t * 3.6) * 0.04;
      ctx.scale(s, s);
      break;
    }
  }
  ctx.translate(-cx, -cy);
}

// ---- Main Gameplay Board Renderer ----

export interface RenderOptions {
  hintTint: boolean;
  hintActive: boolean;
  time: number;
  celebrateTime: number; // < 0 during play; >= 0 during victory alive sequence
}

export class PixelBoardRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private width = 320;
  private height = 320;

  // Computed board layout in CSS pixels
  boardX = 0;
  boardY = 0;
  boardW = 240;
  boardH = 240;
  cellSize = 20;
  private lastCols = 0;
  private lastRows = 0;

  // Per-cell transient animations (seconds remaining)
  private wiggleTimers = new Map<number, number>();
  private popTimers = new Map<number, number>();
  private stageFlash = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D context for Pixel Pals');
    this.ctx = ctx;
  }

  resize(cssWidth: number, cssHeight: number): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = Math.max(120, Math.floor(cssWidth));
    this.height = Math.max(120, Math.floor(cssHeight));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  triggerWrong(cell: number): void {
    this.wiggleTimers.set(cell, 0.36);
  }

  triggerPop(cells: number[]): void {
    for (const c of cells) {
      this.popTimers.set(c, 0.24);
    }
  }

  triggerStageFlash(): void {
    this.stageFlash = 0.65;
  }

  stepAnimations(dt: number): void {
    for (const [cell, t] of this.wiggleTimers) {
      const next = t - dt;
      if (next <= 0) this.wiggleTimers.delete(cell);
      else this.wiggleTimers.set(cell, next);
    }
    for (const [cell, t] of this.popTimers) {
      const next = t - dt;
      if (next <= 0) this.popTimers.delete(cell);
      else this.popTimers.set(cell, next);
    }
    if (this.stageFlash > 0) {
      this.stageFlash = Math.max(0, this.stageFlash - dt);
    }
  }

  private computeLayout(cols: number, rows: number): void {
    this.lastCols = cols;
    this.lastRows = rows;
    const padX = Math.max(12, Math.min(26, this.width * 0.04));
    const padY = Math.max(12, Math.min(26, this.height * 0.04));
    const availW = Math.max(80, this.width - padX * 2);
    const availH = Math.max(80, this.height - padY * 2);
    this.cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    this.cellSize = Math.max(10, this.cellSize);
    this.boardW = this.cellSize * cols;
    this.boardH = this.cellSize * rows;
    this.boardX = Math.floor((this.width - this.boardW) * 0.5);
    this.boardY = Math.floor((this.height - this.boardH) * 0.5);
  }

  clientToCell(clientX: number, clientY: number): { x: number; y: number } | null {
    if (this.lastCols === 0 || this.lastRows === 0) return null;
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const x = Math.floor((px - this.boardX) / this.cellSize);
    const y = Math.floor((py - this.boardY) / this.cellSize);
    if (x < 0 || y < 0 || x >= this.lastCols || y >= this.lastRows) return null;
    return { x, y };
  }

  cellCenter(cell: number, cols: number): { x: number; y: number } {
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    return {
      x: this.boardX + (cx + 0.5) * this.cellSize,
      y: this.boardY + (cy + 0.5) * this.cellSize,
    };
  }

  render(
    state: PixelGameState,
    effects: PixelEffectSystem,
    opts: RenderOptions
  ): void {
    this.computeLayout(state.cols, state.rows);
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Soft themed backdrop
    const theme = getWorldTheme(state.level.worldId);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, theme.bgTop);
    bgGrad.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawAmbientDecor(ctx, state.level.worldId, opts.time);

    // 2. Rounded board paper card
    const framePad = Math.max(8, Math.round(this.cellSize * 0.28));
    const cardX = this.boardX - framePad;
    const cardY = this.boardY - framePad;
    const cardW = this.boardW + framePad * 2;
    const cardH = this.boardH + framePad * 2;

    ctx.save();
    ctx.shadowColor = state.level.worldId === 6 ? 'rgba(0, 0, 0, 0.38)' : 'rgba(30, 41, 59, 0.16)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.restore();

    // Armed power-up glowing border cue
    if (state.armedPowerUp !== null && opts.celebrateTime < 0) {
      const pulse = 0.5 + 0.5 * Math.sin(opts.time * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 193, 7, ${0.55 + pulse * 0.45})`;
      ctx.lineWidth = 5;
      roundRect(ctx, cardX - 2, cardY - 2, cardW + 4, cardH + 4, 22);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Draw either the active color-by-number board OR the "comes alive" celebration art
    if (opts.celebrateTime >= 0) {
      this.drawCelebrationBoard(ctx, state, opts.celebrateTime);
    } else {
      this.drawPlayBoard(ctx, state, opts);
    }

    // 4. Shimmer sweep overlay across board
    if (effects.shimmerProgress >= 0 && effects.shimmerProgress <= 1.2) {
      ctx.save();
      roundRect(ctx, this.boardX, this.boardY, this.boardW, this.boardH, 10);
      ctx.clip();
      const sx = this.boardX - this.boardW * 0.4 + effects.shimmerProgress * this.boardW * 1.6;
      const g = ctx.createLinearGradient(sx, this.boardY, sx + this.boardW * 0.35, this.boardY + this.boardH * 0.5);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.68)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(this.boardX, this.boardY, this.boardW, this.boardH);
      ctx.restore();
    }

    // Stage 2 pop-in flash
    if (this.stageFlash > 0) {
      ctx.save();
      ctx.globalAlpha = (this.stageFlash / 0.65) * 0.42;
      ctx.fillStyle = '#FFE066';
      roundRect(ctx, cardX, cardY, cardW, cardH, 20);
      ctx.fill();
      ctx.restore();
    }

    // 5. Particles, mirror trails, floating score callouts
    effects.draw(ctx);

    ctx.restore();
  }

  private drawPlayBoard(
    ctx: CanvasRenderingContext2D,
    state: PixelGameState,
    opts: RenderOptions
  ): void {
    const cs = this.cellSize;
    const cols = state.cols;
    const rows = state.rows;
    const mirrorCut = Math.ceil(cols / 2);
    const fontSize = Math.max(8, Math.floor(cs * 0.48));
    ctx.font = `800 ${fontSize}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const pulseWave = 0.5 + 0.5 * Math.sin(opts.time * 6.5);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const cx = this.boardX + x * cs;
        const cy = this.boardY + y * cs;
        const targetColor = state.target[idx];
        const under = state.underColor[idx];
        const isPainted = state.painted[idx] === 1;
        const isMirrorRight = state.mirror && x >= mirrorCut;

        // Empty cell (and no under-layer color)
        if (targetColor < 0 && under < 0) {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(cx, cy, cs, cs);
          continue;
        }

        // Stage-2 non-overlay cell: show locked-in Stage 1 pixel underneath!
        if (targetColor < 0 && under >= 0) {
          const hex = state.palette[under]?.hex ?? '#CBD5E1';
          ctx.fillStyle = state.mystery && !state.mysteryRevealed ? toGrey(hex) : hex;
          ctx.fillRect(cx - 0.25, cy - 0.25, cs + 0.5, cs + 0.5);
          continue;
        }

        const entry = state.palette[targetColor];
        if (!entry) continue;

        if (isPainted) {
          const popT = this.popTimers.get(idx) ?? 0;
          const color = state.mystery && !state.mysteryRevealed ? toGrey(entry.hex) : entry.hex;

          if (popT > 0) {
            const p = 1 - popT / 0.24;
            const scale = p < 0.5 ? 0.65 + p * 0.96 : 1.13 - (p - 0.5) * 0.26;
            ctx.save();
            ctx.translate(cx + cs * 0.5, cy + cs * 0.5);
            ctx.scale(scale, scale);
            ctx.fillStyle = color;
            ctx.fillRect(-cs * 0.5, -cs * 0.5, cs, cs);
            ctx.restore();
          } else {
            ctx.fillStyle = color;
            ctx.fillRect(cx - 0.3, cy - 0.3, cs + 0.6, cs + 0.6);
            // Tiny subtle sheen along top edge for juicy pixel look
            if (cs >= 16) {
              ctx.fillStyle = 'rgba(255,255,255,0.14)';
              ctx.fillRect(cx + 1, cy + 1, cs - 2, Math.max(1.5, cs * 0.12));
            }
          }

          // Twinkle glint on discovered sparkle cells
          if (state.sparkleFound.has(idx)) {
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(opts.time * 4 + idx));
            ctx.save();
            ctx.globalAlpha = tw;
            ctx.fillStyle = '#FFFFFF';
            const r = Math.max(2, cs * 0.14);
            ctx.beginPath();
            ctx.arc(cx + cs * 0.72, cy + cs * 0.28, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          continue;
        }

        // ---- Unpainted target cell ----
        const isSelected = targetColor === state.selectedColor;
        const wiggleT = this.wiggleTimers.get(idx) ?? 0;
        let offsetX = 0;
        if (wiggleT > 0) {
          offsetX = Math.sin(wiggleT * 46) * (wiggleT / 0.36) * Math.min(5, cs * 0.25);
        }

        ctx.save();
        if (offsetX !== 0) ctx.translate(offsetX, 0);

        // Cell fill
        if (opts.hintTint) {
          // Gentle target tint; slightly richer when selected!
          ctx.fillStyle = tint(entry.hex, isSelected ? 0.56 : 0.8);
        } else {
          // Pure number mode: crisp light grey, darker highlight when selected
          ctx.fillStyle = isSelected ? '#CFD8E3' : '#F4F6F9';
        }
        if (isMirrorRight) {
          ctx.globalAlpha = 0.46;
        }
        ctx.fillRect(cx, cy, cs, cs);

        // Textured highlight pattern on selected-color cells (super scannable!)
        if (isSelected && !isMirrorRight) {
          ctx.fillStyle = opts.hintTint ? 'rgba(44, 58, 71, 0.08)' : 'rgba(44, 58, 71, 0.1)';
          const dot = Math.max(2, cs * 0.14);
          ctx.fillRect(cx + 2, cy + 2, dot, dot);
          ctx.fillRect(cx + cs - dot - 2, cy + cs - dot - 2, dot, dot);
        }

        // Layer Stage-2 subtle bright badge inset so new overlay pops over Stage 1
        if (state.stage === 2) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx + 1, cy + 1, cs - 2, cs - 2);
        }

        // Hint pulse on remaining cells of selected color (idle or magnifier)
        if (opts.hintActive && isSelected && !isMirrorRight) {
          ctx.fillStyle = `rgba(255, 217, 61, ${0.22 + pulseWave * 0.36})`;
          ctx.fillRect(cx + 1, cy + 1, cs - 2, cs - 2);
          ctx.strokeStyle = `rgba(230, 145, 0, ${0.55 + pulseWave * 0.45})`;
          ctx.lineWidth = Math.max(1.8, cs * 0.09);
          ctx.strokeRect(cx + 1.5, cy + 1.5, cs - 3, cs - 3);
        }

        // Wrong tap soft red halo
        if (wiggleT > 0) {
          ctx.fillStyle = `rgba(255, 89, 94, ${(wiggleT / 0.36) * 0.42})`;
          ctx.fillRect(cx, cy, cs, cs);
        }

        // Subtle grid line
        ctx.strokeStyle = isSelected && !isMirrorRight ? 'rgba(44, 58, 71, 0.28)' : 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, cs - 1, cs - 1);

        // Number text
        const bgLum = opts.hintTint ? luminance(entry.hex) * 0.4 + 0.6 : 0.85;
        ctx.fillStyle = isSelected && !isMirrorRight
          ? '#1E293B'
          : bgLum < 0.45
            ? '#FFFFFF'
            : '#475569';
        ctx.fillText(String(entry.number), cx + cs * 0.5, cy + cs * 0.54);

        ctx.restore();
      }
    }

    // Mirror vertical magic divider line
    if (state.mirror) {
      const divX = this.boardX + (cols / 2) * cs;
      ctx.save();
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.72)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(divX, this.boardY - 4);
      ctx.lineTo(divX, this.boardY + this.boardH + 4);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCelebrationBoard(
    ctx: CanvasRenderingContext2D,
    state: PixelGameState,
    celebrateTime: number
  ): void {
    const cs = this.cellSize;
    const cols = state.cols;
    const rows = state.rows;
    const colorTable = resolveFrameColors(state.picture, state.palette);

    // Phase 1 (0..0.65s): dissolve grid cleanly; Phase 2 (0.65s+): picture comes alive!
    const aliveT = Math.max(0, celebrateTime - 0.6);
    let grid = state.finalTarget;
    if (aliveT > 0 && state.picture.alive.frames && state.picture.alive.frames.length > 0) {
      const total = state.picture.alive.frames.length + 1;
      const idx = Math.floor(aliveT * 2.2) % total;
      if (idx > 0) {
        grid = applyFrame(
          state.picture,
          state.palette,
          state.finalTarget,
          cols,
          state.picture.alive.frames[idx - 1]
        );
      }
    }

    ctx.save();
    if (aliveT > 0) {
      applyAliveTransform(
        ctx,
        state.picture.alive.motion,
        aliveT,
        this.boardX + this.boardW * 0.5,
        this.boardY + this.boardH * 0.5,
        this.boardH
      );
    }

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = grid[y * cols + x];
        if (c < 0) continue;
        ctx.fillStyle = colorTable[c] ?? '#FF595E';
        ctx.fillRect(
          this.boardX + x * cs - 0.35,
          this.boardY + y * cs - 0.35,
          cs + 0.7,
          cs + 0.7
        );
      }
    }

    // Soft fading grid lines during first 0.5s
    if (celebrateTime < 0.5) {
      ctx.strokeStyle = `rgba(255,255,255,${(1 - celebrateTime / 0.5) * 0.45})`;
      ctx.lineWidth = 1;
      for (let y = 0; y <= rows; y++) {
        ctx.beginPath();
        ctx.moveTo(this.boardX, this.boardY + y * cs);
        ctx.lineTo(this.boardX + this.boardW, this.boardY + y * cs);
        ctx.stroke();
      }
      for (let x = 0; x <= cols; x++) {
        ctx.beginPath();
        ctx.moveTo(this.boardX + x * cs, this.boardY);
        ctx.lineTo(this.boardX + x * cs, this.boardY + this.boardH);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawAmbientDecor(ctx: CanvasRenderingContext2D, worldId: number, time: number): void {
    ctx.save();
    if (worldId === 6) {
      // Twinkling space stars
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 137.5) % 100) * 0.01 * this.width;
        const sy = ((i * 73.1) % 100) * 0.01 * this.height;
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 2 + i));
        ctx.fillStyle = `rgba(255, 240, 160, ${alpha})`;
        const r = i % 3 === 0 ? 3 : 1.8;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (worldId === 2 || worldId === 5) {
      // Gentle rising bubbles (ocean) or drifting snowflakes (snow)
      const isSnow = worldId === 5;
      for (let i = 0; i < 12; i++) {
        const x = ((i * 97 + Math.sin(time + i) * 20) % this.width + this.width) % this.width;
        const rawY = isSnow
          ? (i * 67 + time * 18) % this.height
          : this.height - ((i * 67 + time * 20) % this.height);
        ctx.fillStyle = isSnow ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(x, rawY, 4 + (i % 3) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Soft floating pastel bokeh dots
      for (let i = 0; i < 8; i++) {
        const x = ((i * 131) % 100) * 0.01 * this.width;
        const y = ((i * 89) % 100) * 0.01 * this.height + Math.sin(time * 1.1 + i) * 8;
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath();
        ctx.arc(x, y, 16 + (i % 3) * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
