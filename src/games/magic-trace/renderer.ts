import { renderProceduralArtwork } from './artwork';
import {
  RAINBOW_STOPS,
  renderCharacterGuide,
  renderMagicBrushStroke,
} from './cosmetics';
import {
  MAGIC_REVEAL_BRUSH_RADIUS,
  getGuidePose,
  getIdleDemoPoint,
  type MagicTraceEngineState,
} from './engine';
import type { CharacterGuideId, MagicBrushId, Point2D } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'sparkle' | 'confetti' | 'ring';
  rot: number;
  vrot: number;
}

export class MagicTraceRenderer {
  private particles: Particle[] = [];
  private animTime = 0;
  private revealArtCanvas: HTMLCanvasElement | null = null;
  private revealMaskCanvas: HTMLCanvasElement | null = null;
  private lastRevealSheetId: string | null = null;
  private lastRevealSize = 0;

  resetEffects(): void {
    this.particles = [];
    this.lastRevealSheetId = null;
  }

  spawnSparkles(pt: Point2D, boardSize: number, count = 7, color?: string): void {
    const cx = pt.x * boardSize;
    const cy = pt.y * boardSize;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 120;
      const life = 0.4 + Math.random() * 0.35;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life,
        maxLife: life,
        color: color || RAINBOW_STOPS[Math.floor(Math.random() * RAINBOW_STOPS.length)],
        size: 4 + Math.random() * 5,
        kind: 'sparkle',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  spawnConfetti(boardSize: number, count = 48): void {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 140 + Math.random() * 240;
      const life = 1.2 + Math.random() * 0.9;
      this.particles.push({
        x: boardSize * (0.25 + Math.random() * 0.5),
        y: boardSize * (0.55 + Math.random() * 0.2),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life,
        maxLife: life,
        color: RAINBOW_STOPS[i % RAINBOW_STOPS.length],
        size: 6 + Math.random() * 6,
        kind: 'confetti',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  spawnPopBurst(pt: Point2D, boardSize: number, color: string): void {
    this.spawnSparkles(pt, boardSize, 14, color);
    this.particles.push({
      x: pt.x * boardSize,
      y: pt.y * boardSize,
      vx: 0,
      vy: 0,
      life: 0.38,
      maxLife: 0.38,
      color,
      size: boardSize * 0.06,
      kind: 'ring',
      rot: 0,
      vrot: 0,
    });
  }

  stepEffects(dt: number): void {
    const safeDt = Math.max(0, Math.min(0.1, dt));
    this.animTime += safeDt;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= safeDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'confetti') {
        p.vy += 280 * safeDt;
        p.vx *= 0.985;
      } else if (p.kind === 'sparkle') {
        p.vy += 120 * safeDt;
      }
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.rot += p.vrot * safeDt;
    }
  }

  private ensureRevealCanvases(size: number, sheetId: string): void {
    if (typeof document === 'undefined') return;
    if (!this.revealArtCanvas) {
      this.revealArtCanvas = document.createElement('canvas');
      this.revealMaskCanvas = document.createElement('canvas');
    }
    if (this.lastRevealSize !== size || this.lastRevealSheetId !== sheetId) {
      this.revealArtCanvas.width = size;
      this.revealArtCanvas.height = size;
      this.revealMaskCanvas!.width = size;
      this.revealMaskCanvas!.height = size;
      this.lastRevealSize = size;
      this.lastRevealSheetId = sheetId;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    guideId: CharacterGuideId
  ): void {
    const toPx = (p: Point2D): Point2D => ({ x: p.x * size, y: p.y * size });
    const trackWidthPx =
      state.trackWidth === 'toddler' ? Math.max(22, size * 0.088) : Math.max(16, size * 0.064);

    ctx.clearRect(0, 0, size, size);

    // 1. Warm storybook paper backdrop
    this.drawBackdrop(ctx, size, state);

    if (state.phase === 'tracing') {
      if (state.sheet.mode === 'dots') {
        this.drawDotsMode(ctx, size, state, brushId, guideId, trackWidthPx, toPx);
      } else {
        this.drawTraceMode(ctx, size, state, brushId, guideId, trackWidthPx, toPx);
      }
    } else if (state.phase === 'magic-reveal') {
      this.drawMagicRevealPhase(ctx, size, state, brushId, trackWidthPx, toPx);
    } else {
      this.drawCelebrationPhase(ctx, size, state, brushId, trackWidthPx, toPx);
    }

    // Idle demo hand/sparkle cue (after 3s idle during tracing or magic reveal)
    const demoPt = getIdleDemoPoint(state);
    if (demoPt) {
      this.drawIdleDemoCue(ctx, demoPt.x * size, demoPt.y * size, size);
    }

    // Particles & confetti on top
    this.drawParticles(ctx);
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState
  ): void {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, size);
    bgGrad.addColorStop(0, '#FFFDF7');
    bgGrad.addColorStop(1, '#FFF7EA');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Soft preschool handwriting guide lines for letters & numbers
    if (
      state.phase === 'tracing' &&
      (state.sheet.category === 'uppercase' ||
        state.sheet.category === 'lowercase' ||
        state.sheet.category === 'numbers')
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      for (const yFrac of [0.16, 0.84]) {
        ctx.beginPath();
        ctx.moveTo(size * 0.08, size * yFrac);
        ctx.lineTo(size * 0.92, size * yFrac);
        ctx.stroke();
      }
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.beginPath();
      ctx.moveTo(size * 0.08, size * 0.5);
      ctx.lineTo(size * 0.92, size * 0.5);
      ctx.stroke();
      ctx.restore();
    } else {
      // Subtle paper dot grid for prewriting, shapes, drawings, dots
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      const step = size / 12;
      for (let y = step; y < size; y += step) {
        for (let x = step; x < size; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Soft faint artwork hint behind Shapes/Drawings/Dots so kids see what they are making!
    if (
      state.phase === 'tracing' &&
      (state.sheet.category === 'drawings' || state.sheet.category === 'dots')
    ) {
      ctx.save();
      ctx.globalAlpha = 0.11;
      renderProceduralArtwork(ctx, state.sheet.artworkId, size, 0, {
        silhouette: true,
        animate: false,
      });
      ctx.restore();
    }
  }

  private drawTraceMode(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    guideId: CharacterGuideId,
    trackWidthPx: number,
    toPx: (p: Point2D) => Point2D
  ): void {
    const strokes = state.strokesCheckpoints;

    // 1. Dimmed upcoming strokes (Sequential Spotlight)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = state.strokeIndex + 1; i < strokes.length; i++) {
      const pts = strokes[i].map(toPx);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = trackWidthPx * 0.92;
      this.strokePoly(ctx, pts);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 10]);
      this.strokePoly(ctx, pts);
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 2. Active spotlight stroke track
    const activePts = strokes[state.strokeIndex]?.map(toPx) ?? [];
    if (activePts.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Wide glowing outer corridor
      ctx.strokeStyle = `${state.sheet.accent}24`;
      ctx.lineWidth = trackWidthPx * 1.42;
      this.strokePoly(ctx, activePts);

      // Clean white/cream inner rail
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = trackWidthPx * 1.02;
      ctx.shadowColor = `${state.sheet.accent}38`;
      ctx.shadowBlur = 10;
      this.strokePoly(ctx, activePts);
      ctx.shadowBlur = 0;

      // Dashed guide centerline marching subtly forward
      ctx.strokeStyle = `${state.sheet.accent}99`;
      ctx.lineWidth = Math.max(3, trackWidthPx * 0.14);
      ctx.setLineDash([10, 11]);
      ctx.lineDashOffset = -this.animTime * 22;
      this.strokePoly(ctx, activePts);
      ctx.setLineDash([]);

      // Directional chevrons along remaining part of active stroke
      this.drawDirectionalChevrons(ctx, activePts, state.cursor, state.sheet.accent, size);

      // Goal target star at end of active stroke
      const endPt = activePts[activePts.length - 1];
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(endPt.x, endPt.y, trackWidthPx * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // 3. Pre-writing story start/end actors (e.g. Bee -> Honey)
    if (state.sheet.category === 'prewriting' && state.sheet.startActor && state.sheet.endActor) {
      const firstStroke = strokes[0];
      const lastStroke = strokes[strokes.length - 1];
      if (firstStroke && lastStroke) {
        const sPx = toPx(firstStroke[0]);
        const ePx = toPx(lastStroke[lastStroke.length - 1]);
        this.drawActorBubble(ctx, sPx.x, sPx.y, state.sheet.startActor, size * 0.08, false);
        this.drawActorBubble(ctx, ePx.x, ePx.y, state.sheet.endActor, size * 0.088, true);
      }
    }

    // 4. Completed strokes rendered in active Magic Brush
    for (let i = 0; i < state.strokeIndex; i++) {
      renderMagicBrushStroke(
        ctx,
        strokes[i].map(toPx),
        brushId,
        trackWidthPx * 0.86,
        this.animTime
      );
    }

    // 5. Partially traced active stroke in active Magic Brush
    if (activePts.length > 0 && state.cursor > 0) {
      const tracedPts = activePts.slice(0, state.cursor + 1);
      renderMagicBrushStroke(ctx, tracedPts, brushId, trackWidthPx * 0.88, this.animTime);
    }

    // 6. Pulsing resume/start ring + Character Guide riding right on cursor!
    const pose = getGuidePose(state);
    if (pose) {
      const gx = pose.x * size;
      const gy = pose.y * size;
      if (!state.isPointerDown) {
        const ringR = trackWidthPx * (0.72 + Math.sin(this.animTime * 5) * 0.14);
        ctx.save();
        ctx.strokeStyle = state.sheet.accent;
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      renderCharacterGuide(
        ctx,
        guideId,
        gx,
        gy,
        pose.angle,
        Math.max(40, trackWidthPx * 1.45),
        this.animTime,
        !state.isPointerDown
      );
    }
  }

  private drawDotsMode(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    guideId: CharacterGuideId,
    trackWidthPx: number,
    toPx: (p: Point2D) => Point2D
  ): void {
    const dots = state.sheet.dots ?? [];
    if (dots.length === 0) return;
    const pts = dots.map(toPx);

    // 1. Faint dashed preview of the next segment
    if (state.connectedDots > 0 && state.connectedDots < pts.length) {
      const from = pts[state.connectedDots - 1];
      const to = pts[state.connectedDots];
      ctx.save();
      ctx.strokeStyle = `${state.sheet.accent}88`;
      ctx.lineWidth = Math.max(4, size * 0.012);
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -this.animTime * 24;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Live rubber-band line while dragging from last connected dot
    if (state.isPointerDown && state.activePointer && state.connectedDots > 0 && state.connectedDots < pts.length) {
      const from = pts[state.connectedDots - 1];
      const ptr = toPx(state.activePointer);
      ctx.save();
      ctx.strokeStyle = `${state.sheet.accent}66`;
      ctx.lineWidth = trackWidthPx * 0.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(ptr.x, ptr.y);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Connected segments rendered with active Magic Brush
    if (state.connectedDots >= 2) {
      const connectedPts = pts.slice(0, state.connectedDots);
      renderMagicBrushStroke(ctx, connectedPts, brushId, trackWidthPx * 0.62, this.animTime);
    }

    // 4. All dots (connected = bright star-check, next = pulsing beacon, upcoming = soft numbered)
    const dotR = Math.max(15, size * 0.042);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const isDone = i < state.connectedDots;
      const isNext = i === state.connectedDots;

      ctx.save();
      if (isNext) {
        const pulseR = dotR * (1.42 + Math.sin(this.animTime * 6.5) * 0.22);
        ctx.fillStyle = `${state.sheet.accent}35`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isDone ? '#22C55E' : isNext ? state.sheet.accent : '#FFFFFF';
      ctx.strokeStyle = isDone ? '#FFFFFF' : isNext ? '#FFFFFF' : '#94A3B8';
      ctx.lineWidth = isNext ? 4 : 3;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isNext ? dotR * 1.12 : dotR * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Crisp number or check label
      ctx.fillStyle = isDone || isNext ? '#FFFFFF' : '#475569';
      ctx.font = `900 ${Math.round(dotR * 1.02)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isDone ? '✓' : String(i + 1), p.x, p.y + 1);
      ctx.restore();
    }

    // 5. Character Guide gently beckoning beside the next pulsing dot
    const pose = getGuidePose(state);
    if (pose) {
      renderCharacterGuide(
        ctx,
        guideId,
        pose.x * size + dotR * 0.9,
        pose.y * size - dotR * 0.9,
        pose.angle,
        Math.max(36, dotR * 2.0),
        this.animTime,
        true
      );
    }
  }

  private drawMagicRevealPhase(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    trackWidthPx: number,
    toPx: (p: Point2D) => Point2D
  ): void {
    // 1. Soft pastel silhouette of the drawing waiting to be painted!
    ctx.save();
    ctx.globalAlpha = 0.22;
    renderProceduralArtwork(ctx, state.sheet.artworkId, size, this.animTime, {
      silhouette: true,
      animate: false,
    });
    ctx.restore();

    // 2. Keep the child's traced outline softly shining underneath
    this.drawFinishedTraceOutline(ctx, state, brushId, trackWidthPx * 0.55, toPx, 0.55);

    // 3. Offscreen masked full-color artwork revealed wherever the child rubs their finger!
    this.ensureRevealCanvases(size, state.sheet.id);
    if (this.revealArtCanvas && this.revealMaskCanvas && state.revealBrushPoints.length > 0) {
      const artCtx = this.revealArtCanvas.getContext('2d');
      const maskCtx = this.revealMaskCanvas.getContext('2d');
      if (artCtx && maskCtx) {
        artCtx.clearRect(0, 0, size, size);
        renderProceduralArtwork(artCtx, state.sheet.artworkId, size, this.animTime, {
          animate: false,
        });

        maskCtx.clearRect(0, 0, size, size);
        maskCtx.fillStyle = '#000000';
        const brushR = MAGIC_REVEAL_BRUSH_RADIUS * size * 1.1;
        maskCtx.lineCap = 'round';
        maskCtx.lineJoin = 'round';
        maskCtx.strokeStyle = '#000000';
        maskCtx.lineWidth = brushR * 2;
        for (let i = 0; i < state.revealBrushPoints.length; i++) {
          const p = state.revealBrushPoints[i];
          maskCtx.beginPath();
          maskCtx.arc(p.x * size, p.y * size, brushR, 0, Math.PI * 2);
          maskCtx.fill();
        }

        artCtx.save();
        artCtx.globalCompositeOperation = 'destination-in';
        artCtx.drawImage(this.revealMaskCanvas, 0, 0);
        artCtx.restore();

        ctx.drawImage(this.revealArtCanvas, 0, 0);
      }
    }

    // 4. Shimmering rainbow magic-paint prompt pill at top of board (pure icon progress bar, no reading required!)
    const barW = size * 0.54;
    const barH = Math.max(14, size * 0.038);
    const barX = (size - barW) * 0.5;
    const barY = size * 0.055;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, barH * 0.5);
    ctx.fill();
    ctx.stroke();

    const fillW = Math.max(barH, barW * Math.min(1, state.revealProgress / 0.72));
    const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    grad.addColorStop(0, '#FF595E');
    grad.addColorStop(0.35, '#FFCA3A');
    grad.addColorStop(0.7, '#38BDF8');
    grad.addColorStop(1, '#A855F7');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + 2, Math.max(0, fillW - 4), barH - 4, barH * 0.5);
    ctx.fill();
    ctx.restore();
  }

  private drawCelebrationPhase(
    ctx: CanvasRenderingContext2D,
    size: number,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    trackWidthPx: number,
    toPx: (p: Point2D) => Point2D
  ): void {
    // 1. Rotating warm sunlit celebration rays
    ctx.save();
    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(this.animTime * 0.35);
    const rayCount = 12;
    for (let i = 0; i < rayCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.26)' : 'rgba(251, 207, 232, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const a1 = (i * Math.PI * 2) / rayCount;
      const a2 = a1 + Math.PI / rayCount;
      ctx.arc(0, 0, size * 0.78, a1, a2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Pop-in spring curve
    const t = state.celebrateTime;
    const pop = t < 0.35 ? 0.5 + 0.62 * Math.sin((t / 0.35) * (Math.PI * 0.7)) : 1;

    if (state.sheet.revealMode === 'instant') {
      // Show finished traced letter/number/line glowing subtly on the left/top + lively companion illustration center!
      ctx.save();
      ctx.translate(size * 0.04, size * 0.04);
      ctx.scale(0.34, 0.34);
      this.drawFinishedTraceOutline(ctx, state, brushId, trackWidthPx * 1.1, toPx, 1);
      ctx.restore();

      ctx.save();
      ctx.translate(size * 0.5, size * 0.52);
      ctx.scale(pop * 0.88, pop * 0.88);
      ctx.translate(-size * 0.5, -size * 0.5);
      renderProceduralArtwork(ctx, state.sheet.artworkId, size, this.animTime, { animate: true });
      ctx.restore();
    } else {
      // Shapes / Drawings / Connect-the-Dots: Full-size dancing artwork comes alive!
      ctx.save();
      ctx.translate(size * 0.5, size * 0.5);
      ctx.scale(pop * 0.96, pop * 0.96);
      ctx.translate(-size * 0.5, -size * 0.5);
      renderProceduralArtwork(ctx, state.sheet.artworkId, size, this.animTime, { animate: true });
      ctx.restore();
    }

    // 3. Tappable floating balloons & stars!
    for (const b of state.balloons) {
      const bx = (b.x + Math.sin(state.celebrateTime * 2.2 + b.wobblePhase) * 0.03) * size;
      const by = b.y * size;
      const br = size * 0.068;

      if (b.popped) {
        if (b.popAnim < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - b.popAnim;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(bx, by, br * (1 + b.popAnim * 1.1), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }

      ctx.save();
      ctx.translate(bx, by);
      if (b.shape === 'balloon') {
        // String
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, br * 1.15);
        ctx.quadraticCurveTo(6, br * 1.6, -4, br * 2.05);
        ctx.stroke();
        // Balloon body
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, br * 0.92, br * 1.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.beginPath();
        ctx.ellipse(-br * 0.3, -br * 0.36, br * 0.22, br * 0.34, -0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Floating star!
        ctx.rotate(Math.sin(state.celebrateTime * 3 + b.wobblePhase) * 0.25);
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? br * 1.08 : br * 0.52;
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawFinishedTraceOutline(
    ctx: CanvasRenderingContext2D,
    state: MagicTraceEngineState,
    brushId: MagicBrushId,
    width: number,
    toPx: (p: Point2D) => Point2D,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (state.sheet.mode === 'dots' && state.sheet.dots && state.sheet.dots.length > 1) {
      const pts = state.sheet.dots.map(toPx);
      if (state.sheet.closeDotsLoop) pts.push(pts[0]);
      renderMagicBrushStroke(ctx, pts, brushId, width, this.animTime);
    } else {
      for (const stroke of state.strokesCheckpoints) {
        renderMagicBrushStroke(ctx, stroke.map(toPx), brushId, width, this.animTime);
      }
    }
    ctx.restore();
  }

  private drawDirectionalChevrons(
    ctx: CanvasRenderingContext2D,
    pts: Point2D[],
    cursor: number,
    color: string,
    size: number
  ): void {
    const startIdx = Math.max(2, cursor + 3);
    const step = Math.max(5, Math.floor(pts.length / 4));
    const chevronR = Math.max(6, size * 0.018);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, size * 0.008);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.72;

    for (let i = startIdx; i < pts.length - 2; i += step) {
      const p = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const ang = Math.atan2(next.y - p.y, next.x - p.x);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-chevronR * 0.6, -chevronR * 0.7);
      ctx.lineTo(chevronR * 0.55, 0);
      ctx.lineTo(-chevronR * 0.6, chevronR * 0.7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawActorBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    emoji: string,
    r: number,
    bounce: boolean
  ): void {
    const dy = bounce ? Math.sin(this.animTime * 4.5) * 4 : 0;
    ctx.save();
    ctx.translate(x, y + dy);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.font = `${Math.round(r * 0.88)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 0, 2);
    ctx.restore();
  }

  private drawIdleDemoCue(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    const r = Math.max(18, size * 0.052);
    ctx.save();
    // Glowing halo trail
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r * 1.45);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
    grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.3)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Friendly pointing hand emoji gliding gently along path
    ctx.font = `${Math.round(r * 1.55)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', x + r * 0.25, y + r * 0.45);
    ctx.restore();
  }

  private strokePoly(ctx: CanvasRenderingContext2D, pts: Point2D[]): void {
    if (pts.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'ring') {
        const expand = 1 + (1 - alpha) * 1.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * expand, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.32, -p.size * 0.32);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(p.size * 0.32, p.size * 0.32);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.32, p.size * 0.32);
        ctx.lineTo(-p.size, 0);
        ctx.lineTo(-p.size * 0.32, -p.size * 0.32);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
