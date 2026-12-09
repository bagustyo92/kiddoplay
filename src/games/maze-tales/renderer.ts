import { cellKey, sameCell } from './generator';
import {
  drawCritterOnCanvas,
  drawFriendOnCanvas,
  drawHeroOnCanvas,
  drawPropOnCanvas,
  drawStoryVignette,
  traceStarPath,
} from './illustrations';
import type { GateColor, MazeRuntimeState } from './types';

const GATE_COLORS: Record<GateColor, { main: string; stroke: string; glow: string }> = {
  gold: { main: '#FFD93D', stroke: '#B87600', glow: 'rgba(255, 217, 61, 0.45)' },
  coral: { main: '#FF6B8A', stroke: '#B8294A', glow: 'rgba(255, 107, 138, 0.45)' },
  aqua: { main: '#38BDF8', stroke: '#0369A1', glow: 'rgba(56, 189, 248, 0.48)' },
  violet: { main: '#C084FC', stroke: '#6B21A8', glow: 'rgba(192, 132, 252, 0.48)' },
};

export interface BoardMetrics {
  originX: number;
  originY: number;
  cellSize: number;
  boardW: number;
  boardH: number;
  width: number;
  height: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
}

export class MazeCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private metrics: BoardMetrics = {
    originX: 0,
    originY: 0,
    cellSize: 48,
    boardW: 240,
    boardH: 240,
    width: 1,
    height: 1,
  };
  private ambient: AmbientParticle[] = [];
  private lastAmbientChapter = -1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  getMetrics(): BoardMetrics {
    return this.metrics;
  }

  /** Converts viewport client coordinates into continuous maze cell coordinates. */
  clientToCell(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: (localX - this.metrics.originX) / this.metrics.cellSize,
      y: (localY - this.metrics.originY) / this.metrics.cellSize,
    };
  }

  private computeMetrics(cols: number, rows: number, hasDpad: boolean): BoardMetrics {
    const topSafe = Math.min(78, Math.max(60, this.height * 0.1));
    const isPortrait = this.height > this.width * 1.05;
    const bottomSafe = hasDpad
      ? isPortrait
        ? Math.min(188, this.height * 0.25)
        : Math.min(176, this.height * 0.24)
      : Math.max(18, this.height * 0.035);
    const sidePad = Math.max(14, this.width * 0.03);

    const availW = Math.max(120, this.width - sidePad * 2);
    const availH = Math.max(120, this.height - topSafe - bottomSafe);
    const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;
    const originX = Math.round((this.width - boardW) / 2);
    const originY = Math.round(topSafe + (availH - boardH) / 2);

    this.metrics = {
      originX,
      originY,
      cellSize,
      boardW,
      boardH,
      width: this.width,
      height: this.height,
    };
    return this.metrics;
  }

  private ensureAmbient(state: MazeRuntimeState): void {
    if (this.lastAmbientChapter === state.theme.id && this.ambient.length > 0) return;
    this.lastAmbientChapter = state.theme.id;
    const colorsByKind: Record<string, string[]> = {
      petals: ['#FFB3D2', '#FFF3B0', '#FFFFFF'],
      pollen: ['#FFE066', '#FFF3BF', '#FFD43B'],
      bubbles: ['rgba(255,255,255,0.65)', 'rgba(184,243,255,0.7)'],
      sprinkles: ['#FF5E9C', '#FFD93D', '#60A5FA', '#4ADE80'],
      snow: ['#FFFFFF', '#E0F2FE'],
      fireflies: ['#FFF380', '#80F2FF'],
      sparkles: ['#FFFFFF', '#FFD93D', '#FF9CE3'],
      stars: ['#FFFFFF', '#FDE047', '#67E8F9'],
    };
    const palette = colorsByKind[state.theme.ambient] ?? ['#FFFFFF'];
    this.ambient = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 4) * 0.005),
      vy: state.theme.ambient === 'bubbles' ? -(0.025 + (i % 3) * 0.01) : 0.015 + (i % 3) * 0.008,
      size: 3 + (i % 4) * 1.8,
      phase: i * 0.9,
      color: palette[i % palette.length],
    }));
  }

  render(
    state: MazeRuntimeState,
    opts: { hasDpad: boolean; dragTarget: { x: number; y: number } | null }
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;
    const { theme, maze } = state;
    const m = this.computeMetrics(maze.cols, maze.rows, opts.hasDpad);

    // 1. Storybook backdrop gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, theme.palette.skyTop);
    bgGrad.addColorStop(1, theme.palette.skyBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle decorative background circles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(w * 0.12, h * 0.18, Math.min(w, h) * 0.18, 0, Math.PI * 2);
    ctx.arc(w * 0.88, h * 0.82, Math.min(w, h) * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // 2. Render Maze Board when cameraZoom > 0.02
    if (state.cameraZoom > 0.02) {
      ctx.save();
      if (state.cameraZoom < 0.999) {
        const sc = 0.84 + 0.16 * state.cameraZoom;
        ctx.translate(w / 2, h / 2);
        ctx.scale(sc, sc);
        ctx.translate(-w / 2, -h / 2);
        ctx.globalAlpha = state.cameraZoom;
      }
      this.renderMazeBoard(ctx, state, m, opts.dragTarget);
      ctx.restore();
    }

    // 3. Render Ambient Floating Theme Particles
    this.ensureAmbient(state);
    this.renderAmbientParticles(ctx, state, w, h);

    // 4. Render Live Animated Vignette overlay during Intro / Outro / Victory backdrop!
    if (state.phase === 'intro') {
      const vignetteAlpha = 1 - state.cameraZoom;
      if (vignetteAlpha > 0.01) {
        const norm = Math.min(1, state.phaseTime / 2.6);
        drawStoryVignette(ctx, w, h, {
          profileId: state.profileId,
          hatId: state.hatId,
          episode: state.episode,
          mode: 'intro',
          progress: norm,
          time: state.elapsed,
          alpha: vignetteAlpha,
          showCritterCameo: !state.peacefulMode,
        });
      }
    } else if (state.phase === 'outro' || state.phase === 'victory') {
      const vignetteAlpha = Math.max(0, 1 - state.cameraZoom);
      const norm = state.phase === 'victory' ? 1 : Math.min(1, state.phaseTime / 2.5);
      drawStoryVignette(ctx, w, h, {
        profileId: state.profileId,
        hatId: state.hatId,
        episode: state.episode,
        mode: 'outro',
        progress: norm,
        time: state.elapsed,
        alpha: Math.max(0.25, vignetteAlpha),
      });
    }

    ctx.restore();
  }

  private renderAmbientParticles(
    ctx: CanvasRenderingContext2D,
    state: MazeRuntimeState,
    w: number,
    h: number
  ): void {
    const t = state.elapsed;
    for (const p of this.ambient) {
      const px = (((p.x + p.vx * t) % 1) + 1) % 1 * w;
      const py = (((p.y + p.vy * t) % 1) + 1) % 1 * h;
      const sway = Math.sin(t * 2.2 + p.phase) * 8;
      ctx.save();
      ctx.fillStyle = p.color;
      if (state.theme.ambient === 'fireflies') {
        const glow = 0.45 + 0.5 * Math.sin(t * 4.5 + p.phase);
        ctx.globalAlpha = glow;
        ctx.beginPath();
        ctx.arc(px + sway, py, p.size * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.theme.ambient === 'bubbles') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px + sway, py, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (state.theme.ambient === 'sprinkles') {
        ctx.translate(px + sway, py);
        ctx.rotate(t + p.phase);
        ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
      } else {
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(px + sway, py, p.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderMazeBoard(
    ctx: CanvasRenderingContext2D,
    state: MazeRuntimeState,
    m: BoardMetrics,
    dragTarget: { x: number; y: number } | null
  ): void {
    const { maze, theme } = state;
    const cs = m.cellSize;
    const pad = Math.max(8, cs * 0.22);

    // Outer storybook board frame + soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(18, 28, 52, 0.26)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = theme.palette.wallSide;
    ctx.beginPath();
    ctx.roundRect(
      m.originX - pad,
      m.originY - pad,
      m.boardW + pad * 2,
      m.boardH + pad * 2 + 5,
      Math.max(16, cs * 0.36)
    );
    ctx.fill();
    ctx.restore();

    // Inner storybook floor canvas
    ctx.fillStyle = theme.palette.floorLight;
    ctx.beginPath();
    ctx.roundRect(
      m.originX - 2,
      m.originY - 2,
      m.boardW + 4,
      m.boardH + 4,
      Math.max(10, cs * 0.2)
    );
    ctx.fill();

    // 1. Subtle checkerboard & dead-end dimming tiles
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const x = m.originX + c * cs;
        const y = m.originY + r * cs;
        if ((c + r) % 2 === 1) {
          ctx.fillStyle = theme.palette.floorAlt;
          ctx.fillRect(x, y, cs, cs);
        }
        // Visited dead-end soft dimming!
        if (state.dimmedDeadEnds.has(cellKey(c, r))) {
          ctx.fillStyle = theme.palette.dimColor;
          ctx.fillRect(x, y, cs, cs);
        }
      }
    }

    // 2. Special Floor Tiles: Ice Strips, Syrup Puddles, Boost Pads
    for (const ic of maze.iceCells) {
      const x = m.originX + ic.c * cs;
      const y = m.originY + ic.r * cs;
      ctx.fillStyle = 'rgba(128, 216, 255, 0.62)';
      ctx.beginPath();
      ctx.roundRect(x + cs * 0.08, y + cs * 0.08, cs * 0.84, cs * 0.84, cs * 0.18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.5, cs * 0.05);
      ctx.beginPath();
      ctx.moveTo(x + cs * 0.24, y + cs * 0.34);
      ctx.lineTo(x + cs * 0.44, y + cs * 0.18);
      ctx.moveTo(x + cs * 0.52, y + cs * 0.78);
      ctx.lineTo(x + cs * 0.76, y + cs * 0.56);
      ctx.stroke();
    }

    for (const sc of maze.syrupCells) {
      const cx = m.originX + (sc.c + 0.5) * cs;
      const cy = m.originY + (sc.r + 0.5) * cs;
      ctx.fillStyle = state.theme.id === 2 ? 'rgba(245, 166, 35, 0.58)' : 'rgba(255, 118, 178, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cs * 0.36, cs * 0.3, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx - cs * 0.1, cy - cs * 0.1, cs * 0.1, cs * 0.06, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const bc of maze.boostCells) {
      const cx = m.originX + (bc.c + 0.5) * cs;
      const cy = m.originY + (bc.r + 0.5) * cs;
      const pulse = 0.86 + 0.14 * Math.sin(state.elapsed * 6);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.36 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = Math.max(2, cs * 0.075);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - cs * 0.14, cy + cs * 0.12);
      ctx.lineTo(cx, cy - cs * 0.12);
      ctx.lineTo(cx + cs * 0.14, cy + cs * 0.12);
      ctx.stroke();
    }

    // 3. Soft Breadcrumb Footprints
    for (const fp of state.footprints) {
      const px = m.originX + fp.x * cs;
      const py = m.originY + fp.y * cs;
      ctx.fillStyle = theme.palette.pathDot;
      ctx.globalAlpha = fp.alpha * 0.65;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.5, cs * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Tap-to-go / Drag visual ribbon (soft glowing dots!)
    if (state.tapQueue.length > 0) {
      ctx.strokeStyle = 'rgba(255, 217, 61, 0.72)';
      ctx.lineWidth = Math.max(3, cs * 0.12);
      ctx.setLineDash([cs * 0.14, cs * 0.14]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.originX + state.playerX * cs, m.originY + state.playerY * cs);
      for (const wp of state.tapQueue) {
        ctx.lineTo(m.originX + (wp.c + 0.5) * cs, m.originY + (wp.r + 0.5) * cs);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (dragTarget && state.phase === 'playing') {
      const dx = m.originX + Math.max(0.2, Math.min(maze.cols - 0.2, dragTarget.x)) * cs;
      const dy = m.originY + Math.max(0.2, Math.min(maze.rows - 0.2, dragTarget.y)) * cs;
      ctx.fillStyle = 'rgba(255, 217, 61, 0.35)';
      ctx.beginPath();
      ctx.arc(dx, dy, cs * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Color Portals (swirling twin magic rings)
    for (const portal of maze.portals) {
      const pal = GATE_COLORS[portal.color];
      for (const end of [portal.a, portal.b]) {
        const cx = m.originX + (end.c + 0.5) * cs;
        const cy = m.originY + (end.r + 0.5) * cs;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(0, 0, cs * 0.38, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(state.elapsed * 3.2);
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = Math.max(2.5, cs * 0.09);
        ctx.beginPath();
        ctx.arc(0, 0, cs * 0.27, 0, Math.PI * 1.45);
        ctx.stroke();

        ctx.rotate(-state.elapsed * 5.2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.8, cs * 0.06);
        ctx.beginPath();
        ctx.arc(0, 0, cs * 0.16, 0, Math.PI * 1.25);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Start Home Pad & Goal Friend + Story Target
    const startX = m.originX + (maze.start.c + 0.5) * cs;
    const startY = m.originY + (maze.start.r + 0.5) * cs;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(startX, startY, cs * 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Goal pedestal
    const goalX = m.originX + (maze.goal.c + 0.5) * cs;
    const goalY = m.originY + (maze.goal.r + 0.5) * cs;
    const reqPending = maze.requiredItem !== null && !maze.requiredItem.collected;
    const goalPulse = 1 + 0.08 * Math.sin(state.elapsed * 4.5);

    ctx.fillStyle = reqPending ? 'rgba(203, 213, 225, 0.45)' : 'rgba(255, 232, 102, 0.55)';
    ctx.beginPath();
    ctx.arc(goalX, goalY, cs * 0.44 * goalPulse, 0, Math.PI * 2);
    ctx.fill();

    // Draw Friend next to Goal Prop on Finale (Ep 5) or Goal Prop with cheerful sparkle!
    if (state.episode.episodeNum === 5) {
      drawFriendOnCanvas(
        ctx,
        theme.friendId,
        goalX - cs * 0.14,
        goalY + cs * 0.02,
        cs * 0.34,
        state.elapsed,
        reqPending ? 'curious' : 'happy'
      );
      drawPropOnCanvas(
        ctx,
        state.episode.goalProp,
        goalX + cs * 0.2,
        goalY + cs * 0.08,
        cs * 0.46,
        state.elapsed
      );
    } else {
      drawPropOnCanvas(
        ctx,
        state.episode.goalProp,
        goalX,
        goalY - Math.sin(state.elapsed * 4) * cs * 0.04,
        cs * 0.72 * goalPulse,
        state.elapsed
      );
    }

    // If required item not yet collected, show tiny visual thought-bubble reminder on goal!
    if (reqPending && maze.requiredItem) {
      const nudgeScale = state.goalNudgeTimer > 0 ? 1.25 : 1;
      ctx.save();
      ctx.translate(goalX + cs * 0.22, goalY - cs * 0.32);
      ctx.scale(nudgeScale, nudgeScale);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FF9F1C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, cs * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPropOnCanvas(ctx, maze.requiredItem.prop, 0, 0, cs * 0.3, state.elapsed);
      ctx.restore();
    }

    // 7. Required Story Item Pickup
    if (maze.requiredItem && !maze.requiredItem.collected) {
      const rx = m.originX + (maze.requiredItem.cell.c + 0.5) * cs;
      const ry = m.originY + (maze.requiredItem.cell.r + 0.5) * cs;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.55)';
      ctx.beginPath();
      ctx.arc(rx, ry, cs * 0.38 * (0.9 + 0.1 * Math.sin(state.elapsed * 6)), 0, Math.PI * 2);
      ctx.fill();
      drawPropOnCanvas(
        ctx,
        maze.requiredItem.prop,
        rx,
        ry - Math.sin(state.elapsed * 5) * cs * 0.05,
        cs * 0.64,
        state.elapsed
      );
    }

    // 8. Bonus Collectibles (2-3 stars/treats)
    for (const b of maze.bonuses) {
      if (b.collected) continue;
      const bx = m.originX + (b.cell.c + 0.5) * cs;
      const by = m.originY + (b.cell.r + 0.5) * cs;
      const bob = Math.sin(state.elapsed * 4.5 + b.id * 1.4) * cs * 0.05;
      drawPropOnCanvas(ctx, b.prop, bx, by + bob, cs * 0.52, state.elapsed);
    }

    // 9. Firefly Pickups (Chapter 6)
    for (const ff of maze.fireflies) {
      if (ff.collected) continue;
      const fx = m.originX + (ff.cell.c + 0.5) * cs;
      const fy = m.originY + (ff.cell.r + 0.5) * cs;
      drawPropOnCanvas(
        ctx,
        'firefly',
        fx + Math.cos(state.elapsed * 3 + ff.id) * cs * 0.08,
        fy + Math.sin(state.elapsed * 4 + ff.id) * cs * 0.08,
        cs * 0.54,
        state.elapsed
      );
    }

    // 9b. Rainbow Power Stars (Pac-Man Turn-the-Tables Pickups!)
    for (const ps of maze.powerStars) {
      if (ps.collected) continue;
      const px = m.originX + (ps.cell.c + 0.5) * cs;
      const py = m.originY + (ps.cell.r + 0.5) * cs;
      this.renderRainbowPowerStar(ctx, px, py, cs * 0.34, state.elapsed + ps.id);
    }

    // 9c. Subtle Chaser Home Nests (so napping critters clearly snooze at home)
    for (const ch of maze.chasers) {
      const hx = m.originX + (ch.homeCell.c + 0.5) * cs;
      const hy = m.originY + (ch.homeCell.r + 0.5) * cs;
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = Math.max(1.5, cs * 0.04);
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(hx, hy, cs * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 10. Color Keys & Floor Switches
    for (const kg of maze.keyGates) {
      if (kg.unlocked) continue;
      const kx = m.originX + (kg.keyCell.c + 0.5) * cs;
      const ky = m.originY + (kg.keyCell.r + 0.5) * cs;
      const pal = GATE_COLORS[kg.color];
      ctx.save();
      ctx.translate(kx, ky - Math.sin(state.elapsed * 5) * cs * 0.05);
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(0, 0, cs * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = Math.max(1.8, cs * 0.055);
      ctx.beginPath();
      ctx.arc(-cs * 0.1, 0, cs * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(0, -cs * 0.045, cs * 0.24, cs * 0.09);
      ctx.strokeRect(0, -cs * 0.045, cs * 0.24, cs * 0.09);
      ctx.fillRect(cs * 0.14, cs * 0.045, cs * 0.06, cs * 0.09);
      ctx.restore();
    }

    for (const sb of maze.switchBridges) {
      const sx = m.originX + (sb.switchCell.c + 0.5) * cs;
      const sy = m.originY + (sb.switchCell.r + 0.5) * cs;
      const pal = GATE_COLORS[sb.color];
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = Math.max(1.8, cs * 0.05);
      ctx.beginPath();
      ctx.arc(sx, sy, cs * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = sb.activated ? '#4ADE80' : pal.main;
      ctx.beginPath();
      ctx.arc(sx, sy, cs * (sb.activated ? 0.15 : 0.2), 0, Math.PI * 2);
      ctx.fill();
    }

    // 11. 2.5D Illustrated Maze Walls!
    this.renderThemedWalls(ctx, state, m);

    // 12. Locked Gates & Retracted/Active Bridges (drawn crisply over wall seams)
    for (const kg of maze.keyGates) {
      if (kg.unlocked) continue;
      const pal = GATE_COLORS[kg.color];
      const gx = m.originX + ((kg.gateFrom.c + kg.gateTo.c) * 0.5 + 0.5) * cs;
      const gy = m.originY + ((kg.gateFrom.r + kg.gateTo.r) * 0.5 + 0.5) * cs;
      const isVerticalGate = kg.gateFrom.c !== kg.gateTo.c;

      ctx.save();
      ctx.translate(gx, gy);
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = Math.max(2, cs * 0.05);
      if (isVerticalGate) {
        ctx.beginPath();
        ctx.roundRect(-cs * 0.14, -cs * 0.44, cs * 0.28, cs * 0.88, cs * 0.08);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-cs * 0.44, -cs * 0.14, cs * 0.88, cs * 0.28, cs * 0.08);
        ctx.fill();
        ctx.stroke();
      }
      // Mini padlock dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, cs * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const sb of maze.switchBridges) {
      const pal = GATE_COLORS[sb.color];
      const bx = m.originX + ((sb.bridgeFrom.c + sb.bridgeTo.c) * 0.5 + 0.5) * cs;
      const by = m.originY + ((sb.bridgeFrom.r + sb.bridgeTo.r) * 0.5 + 0.5) * cs;
      const isVerticalEdge = sb.bridgeFrom.c !== sb.bridgeTo.c;

      ctx.save();
      ctx.translate(bx, by);
      if (!sb.activated) {
        // Dotted water/cloud chasm gap
        ctx.fillStyle = 'rgba(30, 58, 138, 0.45)';
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = Math.max(2, cs * 0.055);
        ctx.setLineDash([4, 4]);
        if (isVerticalEdge) {
          ctx.fillRect(-cs * 0.14, -cs * 0.42, cs * 0.28, cs * 0.84);
          ctx.strokeRect(-cs * 0.14, -cs * 0.42, cs * 0.28, cs * 0.84);
        } else {
          ctx.fillRect(-cs * 0.42, -cs * 0.14, cs * 0.84, cs * 0.28);
          ctx.strokeRect(-cs * 0.42, -cs * 0.14, cs * 0.84, cs * 0.28);
        }
        ctx.setLineDash([]);
      } else {
        // Solid cheerful rainbow-wooden bridge!
        ctx.fillStyle = pal.main;
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = 2;
        if (isVerticalEdge) {
          ctx.beginPath();
          ctx.roundRect(-cs * 0.2, -cs * 0.34, cs * 0.4, cs * 0.68, 4);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.roundRect(-cs * 0.34, -cs * 0.2, cs * 0.68, cs * 0.4, 4);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 13. Mischievous Pac-Man Chasers!
    const fleeEndingFlash = state.rainbowTimer > 0 && state.rainbowTimer < 1.5;
    for (const ch of maze.chasers) {
      const gx = m.originX + ch.x * cs;
      const gy = m.originY + ch.y * cs;
      drawCritterOnCanvas(ctx, ch.kind, gx, gy, cs * 0.33, {
        role: ch.role,
        mode: ch.mode,
        time: state.elapsed + ch.id * 0.7,
        alertTimer: ch.alertTimer,
        confusedTimer: ch.confusedTimer,
        dashTelegraph: ch.dashTelegraph,
        fleeEndingFlash,
      });
    }

    // 14. Hero Character (+ Rainbow Power Super Aura!)
    const heroPx = m.originX + state.playerX * cs;
    const heroPy = m.originY + state.playerY * cs;
    const boingScale = state.boingTimer > 0 ? 1 + Math.sin(state.boingTimer * 28) * 0.18 : 1;
    const heroAlpha = state.invulnTimer > 0 && Math.floor(state.elapsed * 14) % 2 === 0 ? 0.65 : 1;
    ctx.save();
    ctx.globalAlpha = heroAlpha;
    if (state.rainbowTimer > 0) {
      const rainbowCols = ['#FF5E7E', '#FFD93D', '#4ADE80', '#38BDF8', '#C084FC'];
      const colIdx = Math.floor(state.elapsed * 10) % rainbowCols.length;
      const pulse = 1 + 0.1 * Math.sin(state.elapsed * 14);
      const frac = Math.max(0, Math.min(1, state.rainbowTimer / Math.max(1, state.rainbowMaxDuration)));
      ctx.fillStyle = 'rgba(255, 240, 150, 0.35)';
      ctx.beginPath();
      ctx.arc(heroPx, heroPy, cs * 0.48 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Remaining Rainbow Power circular ring right around Hero!
      ctx.strokeStyle = rainbowCols[colIdx];
      ctx.lineWidth = Math.max(3, cs * 0.085);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(heroPx, heroPy, cs * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    } else if (state.boostTimer > 0) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
      ctx.beginPath();
      ctx.arc(heroPx, heroPy, cs * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
    drawHeroOnCanvas(ctx, state.profileId, heroPx, heroPy, cs * 0.35, {
      hatId: state.hatId,
      facing: state.facing,
      emotion:
        state.boingTimer > 0
          ? 'surprised'
          : state.rainbowTimer > 0 || state.nearGoal
            ? 'celebrate'
            : 'happy',
      walkCycle: state.isMoving ? state.walkCycle : 0,
      time: state.elapsed,
      scale: boingScale,
    });
    ctx.restore();

    // 15. Cozy Lantern Fog (Chapter 6 — permanently revealed along explored path, never scary!)
    if (maze.lanternFog) {
      this.renderLanternFog(ctx, state, m);
      // Glowing cute critter eyes faintly visible through fog when nearby (no blind ambushes!)
      for (const ch of maze.chasers) {
        if (ch.mode === 'napping') continue;
        const dHero = Math.hypot(ch.x - state.playerX, ch.y - state.playerY);
        if (dHero > state.lanternRadius * 0.9 && dHero < 4.8) {
          const ex = m.originX + ch.x * cs;
          const ey = m.originY + ch.y * cs - cs * 0.04;
          const eyeR = Math.max(2.2, cs * 0.065);
          ctx.save();
          ctx.fillStyle = ch.mode === 'flee' ? '#93C5FD' : '#FFF380';
          ctx.beginPath();
          ctx.arc(ex - eyeR * 1.9, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ex + eyeR * 1.9, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 16. Magic Beams (Key -> Gate / Switch -> Bridge) & Floating Bursts
    for (const beam of state.beams) {
      const bx = m.originX + (beam.fromX + (beam.toX - beam.fromX) * beam.progress) * cs;
      const by = m.originY + (beam.fromY + (beam.toY - beam.fromY) * beam.progress) * cs;
      ctx.save();
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = Math.max(3, cs * 0.1);
      ctx.globalAlpha = 1 - beam.progress * 0.5;
      ctx.beginPath();
      ctx.moveTo(m.originX + beam.fromX * cs, m.originY + beam.fromY * cs);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx, by, cs * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const burst of state.bursts) {
      const bp = burst.age / burst.maxAge;
      const bx = m.originX + burst.x * cs;
      const by = m.originY + burst.y * cs - bp * cs * 0.5;
      ctx.save();
      ctx.globalAlpha = 1 - bp;
      ctx.strokeStyle = burst.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, cs * (0.2 + bp * 0.45), 0, Math.PI * 2);
      ctx.stroke();
      if (burst.prop) {
        drawPropOnCanvas(ctx, burst.prop, bx, by, cs * 0.45, state.elapsed);
      }
      ctx.restore();
    }

    // 17. Guide Butterfly ✨ (Drawn ABOVE fog so it always guides clearly!)
    if (state.butterfly.active) {
      this.renderGuideButterfly(ctx, state, m);
    }
  }

  private renderThemedWalls(
    ctx: CanvasRenderingContext2D,
    state: MazeRuntimeState,
    m: BoardMetrics
  ): void {
    const { maze, theme } = state;
    const cs = m.cellSize;
    const thick = Math.max(5.5, cs * 0.18);
    const depth = Math.max(2.5, thick * 0.42);

    const drawWallSegment = (x1: number, y1: number, x2: number, y2: number, isShadowPass: boolean) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1 + (isShadowPass ? depth : 0));
      ctx.lineTo(x2, y2 + (isShadowPass ? depth : 0));
      ctx.stroke();
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Pass 1: 2.5D Wall Side / Depth Shadow
    ctx.strokeStyle = theme.palette.wallSide;
    ctx.lineWidth = thick + 1.5;
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const w = maze.cells[r][c].walls;
        const x0 = m.originX + c * cs;
        const y0 = m.originY + r * cs;
        if (w.up) drawWallSegment(x0, y0, x0 + cs, y0, true);
        if (w.left) drawWallSegment(x0, y0, x0, y0 + cs, true);
        if (r === maze.rows - 1 && w.down) drawWallSegment(x0, y0 + cs, x0 + cs, y0 + cs, true);
        if (c === maze.cols - 1 && w.right) drawWallSegment(x0 + cs, y0, x0 + cs, y0 + cs, true);
      }
    }

    // Pass 2: Bold Storybook Outline
    ctx.strokeStyle = theme.palette.wallBorder;
    ctx.lineWidth = thick + 2;
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const w = maze.cells[r][c].walls;
        const x0 = m.originX + c * cs;
        const y0 = m.originY + r * cs;
        if (w.up) drawWallSegment(x0, y0, x0 + cs, y0, false);
        if (w.left) drawWallSegment(x0, y0, x0, y0 + cs, false);
        if (r === maze.rows - 1 && w.down) drawWallSegment(x0, y0 + cs, x0 + cs, y0 + cs, false);
        if (c === maze.cols - 1 && w.right) drawWallSegment(x0 + cs, y0, x0 + cs, y0 + cs, false);
      }
    }

    // Pass 3: Main Illustrated Wall Top Surface
    ctx.strokeStyle = theme.palette.wallTop;
    ctx.lineWidth = thick - 1.5;
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const w = maze.cells[r][c].walls;
        const x0 = m.originX + c * cs;
        const y0 = m.originY + r * cs;
        if (w.up) drawWallSegment(x0, y0, x0 + cs, y0, false);
        if (w.left) drawWallSegment(x0, y0, x0, y0 + cs, false);
        if (r === maze.rows - 1 && w.down) drawWallSegment(x0, y0 + cs, x0 + cs, y0 + cs, false);
        if (c === maze.cols - 1 && w.right) drawWallSegment(x0 + cs, y0, x0 + cs, y0 + cs, false);
      }
    }

    // Pass 4: Themed Decorative Accents on Wall Posts (flowers, crystal dots, candy sprinkles, cloud puffs, stars!)
    const postR = Math.max(2.2, thick * 0.28);
    for (let r = 0; r <= maze.rows; r++) {
      for (let c = 0; c <= maze.cols; c++) {
        if ((c + r * 3) % 3 !== 0) continue;
        // Only decorate corners that actually touch a wall
        const hasWall =
          (r < maze.rows && c < maze.cols && (maze.cells[r][c].walls.up || maze.cells[r][c].walls.left)) ||
          (r > 0 && c > 0 && (maze.cells[r - 1][c - 1].walls.down || maze.cells[r - 1][c - 1].walls.right));
        if (!hasWall) continue;
        const px = m.originX + c * cs;
        const py = m.originY + r * cs;
        ctx.fillStyle = theme.palette.wallAccent;
        ctx.beginPath();
        ctx.arc(px, py, postR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderRainbowPowerStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    t: number
  ): void {
    const colors = ['#FF5E7E', '#FFD93D', '#4ADE80', '#38BDF8', '#C084FC'];
    const pulse = 0.92 + 0.12 * Math.sin(t * 7);
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4.5) * r * 0.14);

    // Spinning rainbow petal aura
    ctx.save();
    ctx.rotate(t * 2.4);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.fillStyle = colors[i];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.55 * pulse, Math.sin(a) * r * 0.55 * pulse, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp sparkling star core
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.save();
    ctx.rotate(Math.sin(t * 3) * 0.2);
    traceStarPath(ctx, r * 0.92 * pulse, r * 0.42 * pulse);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Bright center sparkle
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderLanternFog(
    ctx: CanvasRenderingContext2D,
    state: MazeRuntimeState,
    m: BoardMetrics
  ): void {
    const cs = m.cellSize;
    for (let r = 0; r < state.maze.rows; r++) {
      for (let c = 0; c < state.maze.cols; c++) {
        const key = cellKey(c, r);
        const dist = Math.hypot(c + 0.5 - state.playerX, r + 0.5 - state.playerY);
        const isGoal = sameCell({ c, r }, state.maze.goal);
        if (dist <= state.lanternRadius) continue;

        // Soft violet twilight fog (permanently lit cells stay clear, goal always gently glows!)
        let fogAlpha = 0.68;
        if (state.litCells.has(key)) {
          fogAlpha = 0.18;
        } else if (isGoal) {
          fogAlpha = 0.3;
        }
        ctx.fillStyle = `rgba(26, 17, 64, ${fogAlpha})`;
        ctx.fillRect(m.originX + c * cs, m.originY + r * cs, cs, cs);
      }
    }

    // Warm golden lantern aura around Hero!
    const px = m.originX + state.playerX * cs;
    const py = m.originY + state.playerY * cs;
    const rad = cs * state.lanternRadius;
    const grad = ctx.createRadialGradient(px, py, cs * 0.2, px, py, rad);
    grad.addColorStop(0, 'rgba(255, 244, 150, 0.25)');
    grad.addColorStop(1, 'rgba(255, 244, 150, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderGuideButterfly(
    ctx: CanvasRenderingContext2D,
    state: MazeRuntimeState,
    m: BoardMetrics
  ): void {
    const bf = state.butterfly;
    const cs = m.cellSize;

    // Sparkling golden trail dots along suggested path
    ctx.save();
    for (let i = 1; i < bf.path.length; i++) {
      const cell = bf.path[i];
      const px = m.originX + (cell.c + 0.5) * cs;
      const py = m.originY + (cell.r + 0.5) * cs;
      const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 7 - i * 0.8);
      ctx.fillStyle = `rgba(255, 232, 102, ${0.85 * pulse})`;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(3, cs * 0.11 * pulse), 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated fluttering Butterfly!
    const bx = m.originX + bf.x * cs;
    const by = m.originY + bf.y * cs + Math.sin(state.elapsed * 12) * cs * 0.08;
    const wingFlap = 0.45 + 0.55 * Math.abs(Math.sin(state.elapsed * 16));
    const r = Math.max(10, cs * 0.28);

    ctx.translate(bx, by);
    // Warm aura
    ctx.fillStyle = 'rgba(255, 242, 128, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Left & right golden-pink wings
    ctx.fillStyle = '#FF9CE3';
    ctx.strokeStyle = '#C9428B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-r * 0.55 * wingFlap, -r * 0.15, r * 0.65 * wingFlap, r * 0.55, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.55 * wingFlap, -r * 0.15, r * 0.65 * wingFlap, r * 0.55, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.ellipse(-r * 0.4 * wingFlap, r * 0.3, r * 0.45 * wingFlap, r * 0.38, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.4 * wingFlap, r * 0.3, r * 0.45 * wingFlap, r * 0.38, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny star head
    ctx.fillStyle = '#FFF9DB';
    traceStarPath(ctx, r * 0.32, r * 0.15);
    ctx.fill();
    ctx.restore();
  }
}
