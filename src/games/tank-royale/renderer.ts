import type { TankRoyaleId } from '../../core/types';
import { getTankChassis, getTankSkin } from './catalog';
import { TankRoyaleEngine, formatElevationDeg } from './engine';
import type { TankBattleState, TankEntity, TankSkinDef } from './types';

interface AmbientParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
}

export interface ViewportTransform {
  scale: number;
  baseScale: number;
  minScale: number;
  minZoom: number;
  offsetX: number;
  offsetY: number;
  canvasW: number;
  canvasH: number;
  viewLeftX: number;
  viewRightX: number;
}

export interface EdgeBadgeHit {
  tankId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  worldX: number;
  worldY: number;
}

export interface MiniRadarRect {
  x: number;
  y: number;
  w: number;
  h: number;
  worldWidth: number;
}

export class TankRoyaleRenderer {
  private ambient: AmbientParticle[] = [];
  private edgeBadgeHits: EdgeBadgeHit[] = [];
  private miniRadarRect: MiniRadarRect | null = null;
  private aimArcScreenPts: Array<{ x: number; y: number }> = [];
  private lastTransform: ViewportTransform = {
    scale: 1,
    baseScale: 1,
    minScale: 0.5,
    minZoom: 0.5,
    offsetX: 0,
    offsetY: 0,
    canvasW: 800,
    canvasH: 500,
    viewLeftX: 0,
    viewRightX: 1280,
  };

  constructor() {
    for (let i = 0; i < 42; i++) {
      this.ambient.push({
        x: Math.random(),
        y: Math.random(),
        size: 2.2 + Math.random() * 4,
        speed: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  getTransform(): ViewportTransform {
    return this.lastTransform;
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    const t = this.lastTransform;
    return {
      x: (sx - t.offsetX) / t.scale,
      y: (sy - t.offsetY) / t.scale,
    };
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const t = this.lastTransform;
    return {
      x: wx * t.scale + t.offsetX,
      y: wy * t.scale + t.offsetY,
    };
  }

  getAimZoneScreen(tank: TankEntity): {
    tankX: number;
    tankY: number;
    handleX: number;
    handleY: number;
  } {
    const pivotY = tank.y - 16;
    const ringR = 54 + tank.aimPower * 44;
    const tankSc = this.worldToScreen(tank.x, pivotY);
    const handleSc = this.worldToScreen(
      tank.x + Math.cos(tank.aimAngleRad) * ringR,
      pivotY + Math.sin(tank.aimAngleRad) * ringR
    );
    return {
      tankX: tankSc.x,
      tankY: tankSc.y,
      handleX: handleSc.x,
      handleY: handleSc.y,
    };
  }

  hitTestMiniRadar(sx: number, sy: number): { worldX: number } | null {
    const r = this.miniRadarRect;
    if (!r) return null;
    // Generous vertical touch padding so thumbs easily tap or scrub the radar strip
    if (sx >= r.x - 10 && sx <= r.x + r.w + 10 && sy >= r.y - 8 && sy <= r.y + r.h + 14) {
      const u = Math.max(0, Math.min(1, (sx - r.x) / Math.max(1, r.w)));
      return { worldX: u * r.worldWidth };
    }
    return null;
  }

  hitTestEdgeIndicator(sx: number, sy: number): EdgeBadgeHit | null {
    for (const b of this.edgeBadgeHits) {
      if (sx >= b.x - 8 && sx <= b.x + b.w + 8 && sy >= b.y - 6 && sy <= b.y + b.h + 6) {
        return b;
      }
    }
    return null;
  }

  /** Returns true if screen point (sx, sy) is within `radiusPx` of the live aim trajectory curve */
  hitTestAimTrajectory(sx: number, sy: number, radiusPx = 48): boolean {
    const pts = this.aimArcScreenPts;
    if (pts.length === 0) return false;
    const r2 = radiusPx * radiusPx;
    for (let i = 0; i < pts.length; i++) {
      const dx = sx - pts[i].x;
      const dy = sy - pts[i].y;
      if (dx * dx + dy * dy <= r2) return true;
      if (i > 0) {
        // Point-to-segment distance so fast-spaced dots are still 100% grabbable!
        const ax = pts[i - 1].x;
        const ay = pts[i - 1].y;
        const bx = pts[i].x;
        const by = pts[i].y;
        const vx = bx - ax;
        const vy = by - ay;
        const len2 = vx * vx + vy * vy;
        if (len2 > 1) {
          const t = Math.max(0, Math.min(1, ((sx - ax) * vx + (sy - ay) * vy) / len2));
          const px = ax + vx * t;
          const py = ay + vy * t;
          const sdx = sx - px;
          const sdy = sy - py;
          if (sdx * sdx + sdy * sdy <= r2) return true;
        }
      }
    }
    return false;
  }

  getAimArcScreenPoints(): readonly { x: number; y: number }[] {
    return this.aimArcScreenPts;
  }

  getMiniRadarRect(): MiniRadarRect | null {
    return this.miniRadarRect;
  }

  render(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    canvasW: number,
    canvasH: number,
    aimingNow: boolean
  ): void {
    const state = engine.state;
    const biome = state.biome;

    // 1. Compute responsive camera transform (works seamlessly on iPhone Portrait & iPad Landscape)
    const transform = this.computeTransform(state, canvasW, canvasH);
    this.lastTransform = transform;

    ctx.save();
    ctx.clearRect(0, 0, canvasW, canvasH);

    // 2. Sky gradient & celestial decor (screen space)
    this.drawSky(ctx, state, canvasW, canvasH);

    // 3. Parallax background hills (screen space shifted by camera X)
    this.drawParallaxHills(ctx, state, canvasW, canvasH, transform);

    // 4. Drifting biome wind particles
    this.drawAmbientWindParticles(ctx, state, canvasW, canvasH);

    // 5. Enter World Space (with optional explosion micro-shake)
    ctx.save();
    let shakeX = 0;
    let shakeY = 0;
    if (state.camera.shakeTimer > 0) {
      const m = state.camera.shakeMag * (state.camera.shakeTimer / 0.4);
      shakeX = (Math.random() - 0.5) * m * 2;
      shakeY = (Math.random() - 0.5) * m * 2;
    }
    ctx.translate(transform.offsetX + shakeX, transform.offsetY + shakeY);
    ctx.scale(transform.scale, transform.scale);

    // 6. Destructible terrain & Volcano lava lake
    this.drawTerrain(ctx, engine);
    if (state.lavaY !== null) {
      this.drawLavaLake(ctx, state);
    }

    // 7. Napalm fire zones & Armed mines
    this.drawNapalmZones(ctx, state);
    this.drawMines(ctx, state);

    // 8. Supply crates
    this.drawCrates(ctx, state);

    // 9. Last-Shot ghost marker & Live Trajectory preview (when human aiming)
    this.aimArcScreenPts = [];
    const active = engine.getActiveTank();
    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.drawLastShotGhost(ctx, engine, active);
      this.drawTrajectoryPreview(ctx, engine, active, aimingNow);
    }

    // 10. All Living Tanks + Health Bars
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTank(ctx, tank, tank.id === active.id, state);
    }
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTankHealthBar(ctx, tank, tank.id === active.id, state);
    }

    // 11. Projectiles, Lasers, Explosions, Parachutes, Particles & Floating Popups
    this.drawProjectiles(ctx, state);
    this.drawLasers(ctx, state);
    this.drawExplosions(ctx, state);
    this.drawParachutes(ctx, state);
    this.drawParticles(ctx, state);
    this.drawPopups(ctx, state);

    // 12. On-tank aim angle & power pill during human aim
    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.drawAimReadoutRing(ctx, active, aimingNow, state);
    }

    ctx.restore(); // Exit World Space

    // 13. Off-screen rival edge indicators (tappable!) + Live Mini-Radar Strip (screen space)
    this.edgeBadgeHits = [];
    if (!state.camera.overview) {
      this.drawOffscreenIndicators(ctx, state, canvasW, canvasH);
    }
    this.drawMiniRadar(ctx, engine, transform, canvasW);

    // 14. Overview mode banner hint (shifted cleanly below Mini-Radar)
    if (state.camera.overview) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      const bw = 196;
      const bh = 26;
      const bx = (canvasW - bw) * 0.5;
      const by = 40;
      this.roundRect(ctx, bx, by, bw, bh, 13);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🗺️ FULL MAP · ${state.tanks.filter((t) => t.alive).length} TANKS`, canvasW * 0.5, by + bh * 0.5);
      ctx.restore();
    }

    // 15. Mid-air TAP TO SPLIT prompt when Cluster Bomb is flying!
    if (
      state.turnPhase === 'projectiles_active' &&
      state.projectiles.some((p) => p.canTapMidAir && !p.hasSplit)
    ) {
      const pulse = 1 + Math.sin(state.time * 12) * 0.06;
      ctx.save();
      ctx.translate(canvasW * 0.5, 58);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(255, 78, 120, 0.92)';
      this.roundRect(ctx, -108, -18, 216, 36, 18);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💥 TAP ANYWHERE TO SPLIT!', 0, 1);
      ctx.restore();
    }

    // Subtle biome vignette polish
    if (biome.id === 'volcano' || biome.id === 'moon') {
      const vig = ctx.createRadialGradient(
        canvasW * 0.5,
        canvasH * 0.5,
        Math.min(canvasW, canvasH) * 0.38,
        canvasW * 0.5,
        canvasH * 0.5,
        Math.max(canvasW, canvasH) * 0.78
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,6,20,0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.restore();
  }

  private computeTransform(
    state: TankBattleState,
    canvasW: number,
    canvasH: number
  ): ViewportTransform {
    const cam = state.camera;
    const isPortrait = canvasH > canvasW * 1.05;

    // Exact Full-Arena Fit scale (maximum zoom-out)
    const minScale = Math.min(canvasW / state.worldWidth, (canvasH * 0.92) / state.worldHeight);

    // Comfortable default framing: slightly wider on Portrait so surroundings are readable, crisp on Landscape
    const targetVisibleW = isPortrait
      ? Math.min(state.worldWidth, 840)
      : state.worldWidth <= 1300
        ? state.worldWidth
        : 1240;
    let baseScale = Math.min(canvasW / targetVisibleW, (canvasH * 0.88) / state.worldHeight);
    if (!isPortrait && state.worldWidth <= 1300) {
      baseScale = Math.max(baseScale, minScale);
    }
    baseScale = Math.max(minScale, baseScale);

    const minZoom = Math.min(1, minScale / Math.max(0.001, baseScale));
    const maxScale = baseScale * 1.85;
    const rawScale = cam.overview ? minScale : baseScale * cam.zoom;
    const scale = Math.max(minScale, Math.min(maxScale, rawScale));

    const visibleW = canvasW / scale;
    const visibleH = canvasH / scale;

    // Allow subtle edge overscroll (~150px) so player tank near left/right spawn sits dead-center on screen!
    let cx = cam.x;
    if (visibleW >= state.worldWidth - 4) {
      cx = state.worldWidth * 0.5;
    } else {
      const halfW = visibleW * 0.5;
      const edgeOverscroll = Math.min(240, halfW * 0.65);
      const minCx = Math.max(0, halfW - edgeOverscroll);
      const maxCx = Math.min(state.worldWidth, state.worldWidth - halfW + edgeOverscroll);
      cx = Math.max(minCx, Math.min(maxCx, cx));
    }

    // Anchor terrain nicely in lower area so sky arcs + Mini-Radar have clean breathing room
    let cy = cam.y;
    const desiredBottomY = state.worldHeight + 22;
    const maxCy = desiredBottomY - visibleH * 0.5;
    const minCy = Math.min(maxCy, state.worldHeight * 0.24);
    cy = Math.max(minCy, Math.min(maxCy, cy));
    if (visibleH >= state.worldHeight) {
      cy = state.worldHeight - visibleH * 0.5 + 14;
    }

    const offsetX = canvasW * 0.5 - cx * scale;
    const offsetY = canvasH * 0.5 - cy * scale;
    const viewLeftX = Math.max(0, (0 - offsetX) / scale);
    const viewRightX = Math.min(state.worldWidth, (canvasW - offsetX) / scale);

    return {
      scale,
      baseScale,
      minScale,
      minZoom,
      offsetX,
      offsetY,
      canvasW,
      canvasH,
      viewLeftX,
      viewRightX,
    };
  }

  private drawSky(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number
  ): void {
    const b = state.biome;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, b.skyTop);
    grad.addColorStop(0.58, b.skyMid);
    grad.addColorStop(1, b.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Biome-specific sky landmarks
    if (b.id === 'valley') {
      // Bright sun + drifting fluffy cartoon clouds
      const sx = w * 0.82;
      const sy = h * 0.18;
      ctx.save();
      const glow = ctx.createRadialGradient(sx, sy, 12, sx, sy, 76);
      glow.addColorStop(0, 'rgba(255, 248, 175, 0.95)');
      glow.addColorStop(0.45, 'rgba(255, 224, 102, 0.45)');
      glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF3A8';
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      this.drawCloud(ctx, ((w * 0.2 + state.time * 8) % (w + 160)) - 80, h * 0.16, 1.0);
      this.drawCloud(ctx, ((w * 0.62 + state.time * 5) % (w + 160)) - 80, h * 0.24, 0.8);
    } else if (b.id === 'desert') {
      const sx = w * 0.22;
      const sy = h * 0.22;
      const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 90);
      glow.addColorStop(0, 'rgba(255, 244, 190, 0.95)');
      glow.addColorStop(0.5, 'rgba(255, 180, 70, 0.42)');
      glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF3C4';
      ctx.beginPath();
      ctx.arc(sx, sy, 30, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.id === 'frost') {
      // Shimmering polar aurora ribbon
      ctx.save();
      ctx.globalAlpha = 0.28;
      const aur = ctx.createLinearGradient(0, h * 0.08, w, h * 0.28);
      aur.addColorStop(0, '#47F5C6');
      aur.addColorStop(0.5, '#7CE8FF');
      aur.addColorStop(1, '#B37FEB');
      ctx.fillStyle = aur;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.18);
      for (let x = 0; x <= w; x += 40) {
        ctx.lineTo(x, h * 0.14 + Math.sin(x * 0.01 + state.time * 0.8) * 18);
      }
      ctx.lineTo(w, h * 0.28);
      ctx.lineTo(0, h * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.id === 'volcano') {
      // Distant smoking volcano cone
      ctx.save();
      ctx.fillStyle = '#381523';
      ctx.beginPath();
      ctx.moveTo(w * 0.56, h * 0.78);
      ctx.lineTo(w * 0.72, h * 0.34);
      ctx.lineTo(w * 0.78, h * 0.34);
      ctx.lineTo(w * 0.94, h * 0.78);
      ctx.closePath();
      ctx.fill();
      // Lava glow at caldera rim
      const cal = ctx.createRadialGradient(w * 0.75, h * 0.34, 4, w * 0.75, h * 0.34, 65);
      cal.addColorStop(0, 'rgba(255, 130, 45, 0.85)');
      cal.addColorStop(1, 'rgba(255, 80, 30, 0)');
      ctx.fillStyle = cal;
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.34, 65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.id === 'moon') {
      // Starfield + ringed cosmic planet
      ctx.save();
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 197.3) % 1) * w;
        const sy = ((i * 91.7) % 0.65) * h;
        const twinkle = 0.45 + 0.55 * Math.sin(state.time * 2.5 + i);
        ctx.fillStyle = `rgba(255, 255, 255, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 2.2 : 1.3), 0, Math.PI * 2);
        ctx.fill();
      }
      // Ringed planet
      const px = w * 0.78;
      const py = h * 0.2;
      const pGrad = ctx.createLinearGradient(px - 32, py - 32, px + 32, py + 32);
      pGrad.addColorStop(0, '#FF77D9');
      pGrad.addColorStop(1, '#6C4BFF');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 242, 255, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, py, 52, 12, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(18, -6, 22, 0, Math.PI * 2);
    ctx.arc(38, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawParallaxHills(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number,
    t: ViewportTransform
  ): void {
    const b = state.biome;
    const parallax1 = (t.offsetX * 0.14) % 420;
    const parallax2 = (t.offsetX * 0.28) % 320;

    // Back hill silhouette
    ctx.fillStyle = b.hillBack;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -40; x <= w + 40; x += 28) {
      const y = h * 0.62 + Math.sin((x - parallax1) * 0.0075) * 42 + Math.cos((x - parallax1) * 0.015) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Mid hill silhouette
    ctx.fillStyle = b.hillMid;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -40; x <= w + 40; x += 24) {
      const y = h * 0.72 + Math.sin((x - parallax2) * 0.011 + 1.4) * 32 + Math.cos((x - parallax2) * 0.022) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  private drawAmbientWindParticles(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number
  ): void {
    const kind = state.biome.particleKind;
    if (kind === 'none') return;
    const windVel = state.wind * 0.012;

    ctx.save();
    for (const p of this.ambient) {
      const px = (((p.x + state.time * (windVel * p.speed + 0.01)) % 1) + 1) % 1;
      const verticalDir = kind === 'ember' ? -0.05 : kind === 'star' ? 0.008 : 0.045;
      const py = (((p.y + state.time * verticalDir * p.speed) % 1) + 1) % 1;
      const x = px * w;
      const y = py * h;

      if (kind === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sand') {
        ctx.fillStyle = 'rgba(255, 224, 145, 0.55)';
        ctx.fillRect(x, y, p.size * 2.2, 2);
      } else if (kind === 'ember') {
        ctx.fillStyle = 'rgba(255, 160, 50, 0.8)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'leaf') {
        if (Math.abs(state.wind) < 1 && p.size > 3.5) continue;
        ctx.fillStyle = 'rgba(130, 235, 110, 0.65)';
        ctx.beginPath();
        ctx.ellipse(x, y, p.size, p.size * 0.5, state.time + p.phase, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'star') {
        ctx.fillStyle = 'rgba(110, 242, 255, 0.5)';
        ctx.fillRect(x, y, p.size * 1.4, 1.5);
      }
    }
    ctx.restore();
  }

  private drawTerrain(ctx: CanvasRenderingContext2D, engine: TankRoyaleEngine): void {
    const terrain = engine.terrain;
    const b = engine.state.biome;
    const h = terrain.height;
    const w = terrain.width;

    // 1. Subsoil main polygon (with seamless left/right border apron so tank centering near edges never shows void!)
    const leftEdgeY = terrain.heights[0] ?? h * 0.6;
    const rightEdgeY = terrain.heights[terrain.heights.length - 1] ?? h * 0.6;
    const apron = 360;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-apron, h + 180);
    ctx.lineTo(-apron, leftEdgeY);
    for (let i = 0; i < terrain.heights.length; i++) {
      ctx.lineTo(i * terrain.step, terrain.heights[i]);
    }
    ctx.lineTo(w + apron, rightEdgeY);
    ctx.lineTo(w + apron, h + 180);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, h * 0.32, 0, h);
    bodyGrad.addColorStop(0, b.groundMid);
    bodyGrad.addColorStop(1, b.groundDeep);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Subtle geological strata bands clipped inside terrain
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = h * 0.44; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(-apron, y);
      for (let x = -apron; x <= w + apron; x += 80) {
        ctx.lineTo(x, y + Math.sin(x * 0.015 + y) * 10);
      }
      ctx.lineTo(w + apron, y + 16);
      ctx.lineTo(-apron, y + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Crisp stylized biome top crust ribbon
    ctx.beginPath();
    ctx.moveTo(-apron, leftEdgeY);
    for (let i = 0; i < terrain.heights.length; i++) {
      const x = i * terrain.step;
      const y = terrain.heights[i];
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + apron, rightEdgeY);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = b.groundTop;
    ctx.stroke();

    // Bold comic outline along top edge
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20, 26, 38, 0.45)';
    ctx.stroke();
    ctx.restore();
  }

  private drawLavaLake(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    const lavaY = state.lavaY!;
    ctx.save();
    const grad = ctx.createLinearGradient(0, lavaY - 6, 0, state.worldHeight + 40);
    grad.addColorStop(0, '#FFE45E');
    grad.addColorStop(0.28, '#FF6D2E');
    grad.addColorStop(1, '#B31922');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, state.worldHeight + 60);
    for (let x = 0; x <= state.worldWidth; x += 28) {
      const wave = Math.sin(x * 0.04 + state.time * 4.5) * 4;
      ctx.lineTo(x, lavaY + wave);
    }
    ctx.lineTo(state.worldWidth, state.worldHeight + 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawNapalmZones(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const z of state.napalmZones) {
      ctx.save();
      const flames = 7;
      for (let i = 0; i < flames; i++) {
        const fx = z.x - z.radius * 0.8 + (z.radius * 1.6 * i) / (flames - 1);
        const flicker = Math.sin(state.time * 14 + i * 1.7) * 8;
        const fh = 22 + Math.abs(flicker);
        const grad = ctx.createRadialGradient(fx, z.y - 6, 2, fx, z.y - 10, fh);
        grad.addColorStop(0, '#FFF3A8');
        grad.addColorStop(0.5, '#FF7B29');
        grad.addColorStop(1, 'rgba(255, 48, 30, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx, z.y - 10, fh, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawMines(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const m of state.mines) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = '#33244D';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blinking armed light
      const blink = m.armed && Math.sin(state.time * 12) > 0;
      ctx.fillStyle = blink ? '#FF4F6D' : '#D57CFF';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCrates(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const c of state.crates) {
      ctx.save();
      const bob = c.landed ? Math.sin(c.bobPhase) * 2.5 : 0;
      ctx.translate(c.x, c.y + bob);

      // Cute parachute canopy while descending
      if (!c.landed) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(-18, -32);
        ctx.moveTo(10, -10);
        ctx.lineTo(18, -32);
        ctx.stroke();

        ctx.fillStyle = c.kind === 'heal' ? '#4AE880' : c.kind === 'charge' ? '#47D8FF' : '#FFD54F';
        ctx.strokeStyle = '#1B2233';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -32, 20, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Glowing supply crate box
      ctx.fillStyle = c.kind === 'heal' ? '#28C76F' : c.kind === 'charge' ? '#13C2E6' : '#FFB82E';
      ctx.strokeStyle = '#1B2233';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, -14, -14, 28, 28, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.kind === 'heal' ? '❤' : c.kind === 'charge' ? '⚡' : '★', 0, 1);
      ctx.restore();
    }
  }

  private drawLastShotGhost(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    tank: TankEntity
  ): void {
    if (tank.lastShotAngleRad === null || tank.lastShotPower === null) return;
    const biomeId = engine.state.biome.id;
    const isBrightSky = biomeId === 'valley' || biomeId === 'desert' || biomeId === 'frost';
    const pivotY = tank.y - 16;
    const len = 46 + tank.lastShotPower * 54;
    const gx = tank.x + Math.cos(tank.lastShotAngleRad) * len;
    const gy = pivotY + Math.sin(tank.lastShotAngleRad) * len;

    ctx.save();
    // Dark outline under-dash + inner contrasting dash for readability on any sky
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = isBrightSky ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(tank.x, pivotY);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isBrightSky ? '#1E293B' : '#FFFFFF';
    ctx.strokeStyle = isBrightSky ? '#FFFFFF' : '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const { deg } = formatElevationDeg(tank.lastShotAngleRad);
    const pct = Math.round(tank.lastShotPower * 100);
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeText(`${deg}°·${pct}%`, gx, gy - 11);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${deg}°·${pct}%`, gx, gy - 11);
    ctx.restore();
  }

  private drawTrajectoryPreview(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    tank: TankEntity,
    aimingNow: boolean
  ): void {
    const preview = engine.computeTrajectoryPreview();
    if (preview.points.length === 0) return;

    const biomeId = engine.state.biome.id;
    const isBrightSky = biomeId === 'valley' || biomeId === 'desert' || biomeId === 'frost';
    const start = engine.getMuzzlePosition(tank);

    // Record screen-space trajectory arc so players can grab ANYWHERE along the dotted track to aim!
    this.aimArcScreenPts = [
      this.worldToScreen(start.x, start.y),
      ...preview.points.map((pt) => this.worldToScreen(pt.x, pt.y)),
    ];

    ctx.save();
    if (preview.isLaser) {
      const last = preview.points[preview.points.length - 1];
      // High-contrast dark casing + electric laser core
      ctx.strokeStyle = 'rgba(10, 18, 34, 0.72)';
      ctx.lineWidth = aimingNow ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      ctx.strokeStyle = isBrightSky ? '#00D4FF' : '#6CF2FF';
      ctx.lineWidth = aimingNow ? 4.5 : 3.2;
      ctx.setLineDash([12, 7]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const pts = preview.points;
      const total = pts.length;

      // Adaptive bold contrasting dashed guide curve underneath the dots
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);

      ctx.strokeStyle = isBrightSky ? 'rgba(15, 23, 42, 0.62)' : 'rgba(10, 14, 30, 0.72)';
      ctx.lineWidth = aimingNow ? 7.5 : 6;
      ctx.setLineDash([10, 10]);
      ctx.stroke();

      ctx.strokeStyle = isBrightSky ? '#FF3B5C' : '#6CF2FF';
      ctx.lineWidth = aimingNow ? 3.8 : 3;
      ctx.stroke();
      ctx.setLineDash([]);

      // High-contrast alternating trajectory dots with strong dark/light outline
      const primaryDot = isBrightSky ? '#FF3B5C' : '#FFE866';
      const secondaryDot = isBrightSky ? '#FFE866' : '#6CF2FF';
      const outlineColor = isBrightSky ? '#0F172A' : '#121830';

      for (let i = 0; i < total; i++) {
        const pt = pts[i];
        const frac = 1 - i / total;
        const r = (aimingNow ? 6.0 : 5.0) * (0.52 + frac * 0.55);
        ctx.globalAlpha = (aimingNow ? 1 : 0.9) * (0.45 + frac * 0.55);
        ctx.fillStyle = i % 2 === 0 ? primaryDot : secondaryDot;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawAimReadoutRing(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    aimingNow: boolean,
    state: TankBattleState
  ): void {
    const isBrightSky =
      state.biome.id === 'valley' || state.biome.id === 'desert' || state.biome.id === 'frost';
    const pivotY = tank.y - 16;
    const ringR = 54 + tank.aimPower * 44;
    const handleX = tank.x + Math.cos(tank.aimAngleRad) * ringR;
    const handleY = pivotY + Math.sin(tank.aimAngleRad) * ringR;
    const { deg } = formatElevationDeg(tank.aimAngleRad);
    const pct = Math.round(tank.aimPower * 100);

    ctx.save();
    // Double-contrasted aiming arc ring around player tank (clearly visible on bright & dark skies)
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = isBrightSky
      ? aimingNow
        ? 'rgba(15, 23, 42, 0.58)'
        : 'rgba(15, 23, 42, 0.36)'
      : aimingNow
        ? 'rgba(255, 255, 255, 0.55)'
        : 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(tank.x, pivotY, ringR, -Math.PI, 0.2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold target crosshair drag handle knob
    const pulse = aimingNow ? 1.16 : 1 + Math.sin(state.time * 5.5) * 0.1;
    const knobR = 12 * pulse;
    ctx.fillStyle = aimingNow ? '#FF3B5C' : '#FF7B29';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp outer dark border on knob so it pops on white snow / yellow desert
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright center dot
    ctx.fillStyle = '#FFE866';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Crisp Angle° · Power% badge floating cleanly above handle
    const pillText = `${deg}° · ${pct}%`;
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText(pillText).width;
    const pw = textW + 18;
    const ph = 24;
    const px = handleX - pw * 0.5;
    const py = handleY - 38;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    this.roundRect(ctx, px, py, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, handleX, py + ph * 0.5 + 0.5);
    ctx.restore();
  }

  private drawTank(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    isActive: boolean,
    state: TankBattleState
  ): void {
    const skin = getTankSkin(tank.skinId);
    const chassis = getTankChassis(tank.chassisId);
    const scale = tank.isBoss ? 1.24 : 1.0;

    ctx.save();
    ctx.translate(tank.x, tank.y);
    ctx.scale(scale, scale);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 27, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating cannon barrel (drawn in world aim angle BEFORE body tilt so aim is accurate!)
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(tank.aimAngleRad);
    const recoilShift = -tank.recoil * 6;
    this.drawBarrelForChassis(ctx, chassis.silhouette, skin, recoilShift);
    ctx.restore();

    // Tilted tank treads & hull
    ctx.save();
    ctx.rotate(tank.angle);

    // Armored treads
    ctx.fillStyle = '#242B3A';
    ctx.strokeStyle = '#101521';
    ctx.lineWidth = 2.6;
    this.roundRect(ctx, -24, -10, 48, 12, 6);
    ctx.fill();
    ctx.stroke();

    // Track wheels
    ctx.fillStyle = '#57647D';
    for (let wx = -17; wx <= 17; wx += 8.5) {
      ctx.beginPath();
      ctx.arc(wx, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chassis Hull
    const hullGrad = ctx.createLinearGradient(0, -24, 0, -6);
    hullGrad.addColorStop(0, skin.bodyHighlight);
    hullGrad.addColorStop(0.45, skin.bodyMain);
    hullGrad.addColorStop(1, skin.bodyDark);
    ctx.fillStyle = tank.hitFlash > 0.2 ? '#FFFFFF' : hullGrad;
    ctx.strokeStyle = '#151B28';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    if (chassis.silhouette === 'nova') {
      // Heavy wide dreadnought hull
      ctx.moveTo(-25, -8);
      ctx.lineTo(-21, -20);
      ctx.lineTo(21, -20);
      ctx.lineTo(25, -8);
    } else if (chassis.silhouette === 'boing') {
      // Rounded bouncy hull
      this.roundRect(ctx, -22, -20, 44, 13, 7);
    } else {
      ctx.moveTo(-23, -8);
      ctx.lineTo(-18, -19);
      ctx.lineTo(18, -19);
      ctx.lineTo(23, -8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Skin accent pattern on hull
    this.drawSkinAccent(ctx, skin);

    // Turret dome tailored to chassis
    ctx.fillStyle = tank.hitFlash > 0.2 ? '#FFFFFF' : skin.turretColor;
    ctx.strokeStyle = '#151B28';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (chassis.silhouette === 'frosty') {
      // Crystalline faceted dome
      ctx.moveTo(-13, -17);
      ctx.lineTo(-8, -28);
      ctx.lineTo(0, -31);
      ctx.lineTo(9, -28);
      ctx.lineTo(13, -17);
      ctx.closePath();
    } else if (chassis.silhouette === 'volt') {
      // Sleek cyber wedge turret
      ctx.moveTo(-14, -17);
      ctx.lineTo(-10, -27);
      ctx.lineTo(12, -26);
      ctx.lineTo(14, -17);
      ctx.closePath();
    } else if (chassis.silhouette === 'blazer') {
      // Aggressive sloped turret + side pod
      ctx.arc(0, -17, 13, Math.PI, 0);
      ctx.closePath();
    } else if (chassis.silhouette === 'nova') {
      ctx.moveTo(-16, -18);
      ctx.lineTo(-12, -30);
      ctx.lineTo(12, -30);
      ctx.lineTo(16, -18);
      ctx.closePath();
    } else {
      ctx.arc(0, -17, 12.5, Math.PI, 0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Glowing turret visor / emblem
    ctx.fillStyle = skin.glowColor;
    ctx.beginPath();
    ctx.arc(tank.facing * 5, -22, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Boss crown
    if (tank.isBoss) {
      ctx.fillStyle = '#FFD54F';
      ctx.strokeStyle = '#7A4700';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -30);
      ctx.lineTo(-12, -40);
      ctx.lineTo(-5, -35);
      ctx.lineTo(0, -43);
      ctx.lineTo(5, -35);
      ctx.lineTo(12, -40);
      ctx.lineTo(10, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore(); // End body tilt

    // Shield bubble from Skip Turn
    if (tank.shieldActive) {
      ctx.save();
      ctx.strokeStyle = '#6CF2FF';
      ctx.fillStyle = 'rgba(108, 242, 255, 0.2)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -14, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Frozen crystal overlay
    if (tank.frozenTurns > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(130, 232, 255, 0.48)';
      ctx.strokeStyle = '#E0FBFF';
      ctx.lineWidth = 2;
      this.roundRect(ctx, -26, -32, 52, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Low HP rising dark cartoon smoke puffs (<35% HP)
    if (tank.hp / Math.max(1, tank.maxHp) < 0.35) {
      const puffPhase = (state.time * 2.2 + tank.x) % 1;
      ctx.save();
      ctx.fillStyle = `rgba(60, 68, 84, ${(1 - puffPhase) * 0.55})`;
      ctx.beginPath();
      ctx.arc(Math.sin(state.time * 4) * 5, -30 - puffPhase * 26, 5 + puffPhase * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active turn bouncing pointer chevron
    if (isActive && (state.turnPhase === 'player_aim' || state.turnPhase === 'ai_thinking')) {
      const bounce = Math.sin(state.time * 7) * 5;
      ctx.save();
      ctx.translate(0, -68 + bounce);
      ctx.fillStyle = tank.controller === 'player1' ? '#FFE066' : tank.controller === 'player2' ? '#6CF2FF' : '#FF7875';
      ctx.strokeStyle = '#151B28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(-8, -2);
      ctx.lineTo(8, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBarrelForChassis(
    ctx: CanvasRenderingContext2D,
    silhouette: TankRoyaleId,
    skin: TankSkinDef,
    recoilShift: number
  ): void {
    ctx.strokeStyle = '#151B28';
    ctx.lineWidth = 2.4;

    if (silhouette === 'volt') {
      // Twin neon plasma rails
      ctx.fillStyle = '#2B3548';
      this.roundRect(ctx, 2 + recoilShift, -5, 25, 4, 2);
      ctx.fill();
      ctx.stroke();
      this.roundRect(ctx, 2 + recoilShift, 1, 25, 4, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3CF4FF';
      ctx.fillRect(6 + recoilShift, -1.2, 20, 2.4);
    } else if (silhouette === 'nova') {
      // Heavy mega-cannon with gold muzzle ring
      ctx.fillStyle = skin.bodyDark;
      this.roundRect(ctx, 2 + recoilShift, -5.5, 28, 11, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      this.roundRect(ctx, 25 + recoilShift, -7, 6, 14, 2);
      ctx.fill();
      ctx.stroke();
    } else if (silhouette === 'frosty') {
      // Cryo barrel with icy tip
      ctx.fillStyle = skin.bodyDark;
      this.roundRect(ctx, 2 + recoilShift, -4, 24, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B5F4FF';
      ctx.beginPath();
      ctx.moveTo(24 + recoilShift, -6);
      ctx.lineTo(31 + recoilShift, 0);
      ctx.lineTo(24 + recoilShift, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#374151';
      this.roundRect(ctx, 2 + recoilShift, -4, 24, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skin.stripeColor;
      this.roundRect(ctx, 22 + recoilShift, -5.5, 5.5, 11, 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawSkinAccent(ctx: CanvasRenderingContext2D, skin: TankSkinDef): void {
    ctx.save();
    ctx.fillStyle = skin.stripeColor;
    if (skin.pattern === 'stripe') {
      ctx.fillRect(-16, -15, 32, 3.5);
    } else if (skin.pattern === 'chevron') {
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(0, -12);
      ctx.lineTo(6, -18);
      ctx.lineTo(3, -18);
      ctx.lineTo(0, -15);
      ctx.lineTo(-3, -18);
      ctx.closePath();
      ctx.fill();
    } else if (skin.pattern === 'star') {
      ctx.beginPath();
      ctx.arc(0, -13.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.pattern === 'neon') {
      ctx.fillRect(-15, -14, 30, 2.5);
      ctx.fillStyle = skin.glowColor;
      ctx.fillRect(-10, -11, 20, 2);
    } else if (skin.pattern === 'camo') {
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(-9, -13, 5, 3, 0.3, 0, Math.PI * 2);
      ctx.ellipse(7, -14, 6, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTankHealthBar(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    isActive: boolean,
    state: TankBattleState
  ): void {
    const barW = tank.isBoss ? 68 : 54;
    const barH = 8;
    const bx = tank.x - barW * 0.5;
    const by = tank.y - (tank.isBoss ? 58 : 48);

    const hpFrac = Math.max(0, Math.min(1, tank.hp / Math.max(1, tank.maxHp)));
    const dispFrac = Math.max(hpFrac, Math.min(1, tank.displayHp / Math.max(1, tank.maxHp)));

    ctx.save();
    // Crisp dark rounded container
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    this.roundRect(ctx, bx - 2, by - 2, barW + 4, barH + 4, 5);
    ctx.fill();

    // Trailing smooth damage drain
    if (dispFrac > hpFrac) {
      ctx.fillStyle = '#FFE066';
      this.roundRect(ctx, bx, by, barW * dispFrac, barH, 3);
      ctx.fill();
    }

    // Dynamic green -> yellow -> red HP fill
    ctx.fillStyle = hpFrac > 0.55 ? '#35E07B' : hpFrac > 0.25 ? '#FFC83D' : '#FF4F5E';
    if (hpFrac > 0) {
      this.roundRect(ctx, bx, by, Math.max(4, barW * hpFrac), barH, 3);
      ctx.fill();
    }

    // Name + numeric HP above bar
    const label = tank.controller === 'player1' && state.mode !== 'passplay'
      ? `YOU · ${tank.hp}`
      : `${tank.name} · ${tank.hp}`;
    ctx.font = isActive ? '800 11px system-ui, sans-serif' : '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 15, 28, 0.85)';
    ctx.strokeText(label, tank.x, by - 3);
    ctx.fillStyle =
      tank.controller === 'player1'
        ? '#FFE87A'
        : tank.controller === 'player2'
          ? '#7CE8FF'
          : tank.isBoss
            ? '#FF9FF3'
            : '#FFFFFF';
    ctx.fillText(label, tank.x, by - 3);
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const p of state.projectiles) {
      ctx.save();
      // Glowing tapered smoke/color trail
      if (p.trail.length > 1) {
        for (let i = 1; i < p.trail.length; i++) {
          const frac = i / p.trail.length;
          ctx.strokeStyle = p.trailColor;
          ctx.globalAlpha = frac * 0.72;
          ctx.lineWidth = Math.max(1.5, p.radius * 1.45 * frac);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#151B28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright white core shine
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x - p.radius * 0.25, p.y - p.radius * 0.25, p.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawLasers(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const l of state.lasers) {
      const alpha = Math.max(0, l.life / l.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 24 * alpha;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8 * alpha;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawExplosions(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const ex of state.explosions) {
      const t = 1 - ex.life / ex.maxLife; // 0 -> 1
      const alpha = Math.max(0, 1 - t);
      const r = ex.radius * (0.45 + t * 0.8);

      ctx.save();
      // Expanding outer shockwave ring
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = ex.ringColor;
      ctx.lineWidth = Math.max(2, (1 - t) * 7);
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r * 1.12, 0, Math.PI * 2);
      ctx.stroke();

      // Vibrant cartoon fireball
      const grad = ctx.createRadialGradient(ex.x, ex.y, r * 0.1, ex.x, ex.y, r);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.45, ex.color);
      grad.addColorStop(1, 'rgba(255, 80, 30, 0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawParachutes(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const p of state.parachutes) {
      const alpha = Math.min(1, p.life / 0.6);
      const sway = Math.sin(p.swayPhase) * 14;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x + sway, p.y);

      // Cute comic parachute canopy
      ctx.fillStyle = '#FF6B9D';
      ctx.strokeStyle = '#151B28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -18, 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Strings
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -18);
      ctx.lineTo(-4, 0);
      ctx.moveTo(12, -18);
      ctx.lineTo(4, 0);
      ctx.stroke();

      // Little driver helmet waving safely away!
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#151B28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(16 * pop.scale)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  private drawOffscreenIndicators(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    canvasW: number,
    canvasH: number
  ): void {
    let leftCount = 0;
    let rightCount = 0;

    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      const sp = this.worldToScreen(tank.x, tank.y - 20);
      if (sp.x >= 20 && sp.x <= canvasW - 20) continue;

      const isLeft = sp.x < 20;
      const idx = isLeft ? leftCount++ : rightCount++;
      const skin = getTankSkin(tank.skinId);
      const bx = isLeft ? 8 : canvasW - 58;
      const by = Math.max(52, Math.min(canvasH - 96, 56 + idx * 36));
      const bw = 50;
      const bh = 28;

      this.edgeBadgeHits.push({
        tankId: tank.id,
        x: bx,
        y: by,
        w: bw,
        h: bh,
        worldX: tank.x,
        worldY: tank.y - 50,
      });

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      this.roundRect(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = tank.controller === 'player1' ? '#FFE066' : skin.bodyMain;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isLeft ? `◀ ${tank.hp}` : `${tank.hp} ▶`, bx + bw * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }
  }

  private drawMiniRadar(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    t: ViewportTransform,
    canvasW: number
  ): void {
    const state = engine.state;
    const rw = Math.min(Math.max(170, canvasW - 110), 300);
    const rh = 26;
    const rx = (canvasW - rw) * 0.5;
    const ry = 8;

    this.miniRadarRect = { x: rx, y: ry, w: rw, h: rh, worldWidth: state.worldWidth };

    ctx.save();
    // Translucent radar glass pill
    ctx.fillStyle = 'rgba(10, 18, 34, 0.72)';
    this.roundRect(ctx, rx, ry, rw, rh, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Clip inside radar pill for terrain silhouette + camera viewport window
    ctx.save();
    this.roundRect(ctx, rx + 2, ry + 2, rw - 4, rh - 4, 9);
    ctx.clip();

    // Miniature live destructible terrain silhouette
    ctx.beginPath();
    ctx.moveTo(rx, ry + rh);
    const samples = 36;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const wx = u * state.worldWidth;
      const wy = engine.terrain.sampleHeight(wx);
      const px = rx + u * rw;
      const py = ry + (wy / state.worldHeight) * rh;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(rx + rw, ry + rh);
    ctx.closePath();
    ctx.fillStyle = 'rgba(130, 185, 160, 0.34)';
    ctx.fill();

    // Current visible camera window highlight box
    const vx1 = rx + (t.viewLeftX / state.worldWidth) * rw;
    const vx2 = rx + (t.viewRightX / state.worldWidth) * rw;
    const vw = Math.max(12, vx2 - vx1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(vx1, ry + 2, vw, rh - 4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(vx1 + 0.5, ry + 2.5, vw - 1, rh - 5);

    // Supply crate blips
    for (const c of state.crates) {
      const cx = rx + (c.x / state.worldWidth) * rw;
      const cy = ry + Math.max(4, Math.min(rh - 5, (c.y / state.worldHeight) * rh));
      ctx.fillStyle = c.kind === 'heal' ? '#35E07B' : '#FFD54F';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }

    // Living tank radar blips (player = bright gold ring, enemies = skin colored dots)
    const active = engine.getActiveTank();
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      const tx = rx + (tank.x / state.worldWidth) * rw;
      const ty = ry + Math.max(5, Math.min(rh - 5, ((tank.y - 12) / state.worldHeight) * rh));
      const skin = getTankSkin(tank.skinId);
      const isPlayer = tank.controller === 'player1';
      ctx.fillStyle = isPlayer ? '#FFE066' : tank.controller === 'player2' ? '#6CF2FF' : skin.bodyMain;
      ctx.beginPath();
      ctx.arc(tx, ty, isPlayer || tank.isBoss ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (tank.id === active.id) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.restore();
  }

  private roundRect(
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
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

/** Crisp inline SVG tank preview for Garage, Menu, and Pass-and-Play cards */
export function renderTankPreviewSvg(chassisId: TankRoyaleId, skinId: string): string {
  const skin = getTankSkin(skinId);
  const chassis = getTankChassis(chassisId);
  const barrel =
    chassis.silhouette === 'volt'
      ? `<rect x="52" y="25" width="32" height="5" rx="2" fill="#2B3548" stroke="#151B28" stroke-width="2.2"/>
         <rect x="52" y="33" width="32" height="5" rx="2" fill="#2B3548" stroke="#151B28" stroke-width="2.2"/>
         <rect x="56" y="30" width="24" height="3" fill="#3CF4FF"/>`
      : chassis.silhouette === 'nova'
        ? `<rect x="50" y="23" width="34" height="12" rx="3" fill="${skin.bodyDark}" stroke="#151B28" stroke-width="2.4"/>
           <rect x="78" y="21" width="8" height="16" rx="2" fill="#FFD54F" stroke="#151B28" stroke-width="2.2"/>`
        : `<rect x="50" y="25" width="31" height="9" rx="3" fill="#374151" stroke="#151B28" stroke-width="2.4"/>
           <rect x="76" y="23" width="7" height="13" rx="2" fill="${skin.stripeColor}" stroke="#151B28" stroke-width="2.2"/>`;

  const turret =
    chassis.silhouette === 'frosty'
      ? `<polygon points="28,39 36,21 48,18 60,21 66,39" fill="${skin.turretColor}" stroke="#151B28" stroke-width="2.6"/>`
      : chassis.silhouette === 'nova'
        ? `<polygon points="24,40 31,20 63,20 70,40" fill="${skin.turretColor}" stroke="#151B28" stroke-width="2.6"/>
           <polygon points="39,20 37,11 44,15 47,8 50,15 57,11 55,20" fill="#FFD54F" stroke="#7A4700" stroke-width="1.8"/>`
        : `<path d="M 29 40 A 18 18 0 0 1 65 40 Z" fill="${skin.turretColor}" stroke="#151B28" stroke-width="2.6"/>`;

  return `
    <svg viewBox="0 0 100 68" class="tr-tank-svg" aria-hidden="true">
      <ellipse cx="47" cy="60" rx="33" ry="5" fill="rgba(15,23,42,0.2)"/>
      <g transform="rotate(-14 48 32)">${barrel}</g>
      ${turret}
      <circle cx="54" cy="31" r="4" fill="${skin.glowColor}"/>
      <polygon points="15,49 23,37 71,37 79,49" fill="${skin.bodyMain}" stroke="#151B28" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="24" y="41" width="46" height="4.2" rx="2" fill="${skin.stripeColor}"/>
      <rect x="14" y="47" width="66" height="14" rx="7" fill="#242B3A" stroke="#101521" stroke-width="2.6"/>
      <circle cx="24" cy="54" r="4" fill="#64748B"/>
      <circle cx="36" cy="54" r="4" fill="#64748B"/>
      <circle cx="48" cy="54" r="4" fill="#64748B"/>
      <circle cx="60" cy="54" r="4" fill="#64748B"/>
      <circle cx="71" cy="54" r="4" fill="#64748B"/>
    </svg>
  `;
}
