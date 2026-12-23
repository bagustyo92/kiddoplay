import { getTheme } from '../../ui/theme';
import { getTankChassis, getTankSkin } from './catalog';
import { TankRoyaleEngine, formatElevationDeg } from './engine';
import { WorldSceneryCache } from './scenery';
import { BattleSpriteCache } from './sprites';
import { INK, drawRoundedRectPath, drawTankHullAndTurret, tracePuff } from './tankArt';
import type { ChapterBiomeId, TankBattleState, TankEntity } from './types';

export { drawWorkshopTank, renderTankPreviewSvg } from './tankArt';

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

type PopupGlyph =
  | 'none'
  | 'heart'
  | 'bolt'
  | 'coin'
  | 'crate'
  | 'frost'
  | 'star'
  | 'shield'
  | 'trophy'
  | 'flame'
  | 'blast'
  | 'down';

const FONT_KIDS = "'Fredoka', ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";

const EMOJI_STRIP_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0E\uFE0F\u200D]/gu;

function parsePopupVisual(raw: string): { glyph: PopupGlyph; text: string } {
  let glyph: PopupGlyph = 'none';
  if (raw.includes('❤')) glyph = 'heart';
  else if (raw.includes('⚡')) glyph = 'bolt';
  else if (raw.includes('🪙')) glyph = 'coin';
  else if (raw.includes('📦')) glyph = 'crate';
  else if (raw.includes('❄') || raw.includes('🌨')) glyph = 'frost';
  else if (raw.includes('🌠') || raw.includes('★')) glyph = 'star';
  else if (raw.includes('🛡')) glyph = 'shield';
  else if (raw.includes('🏆')) glyph = 'trophy';
  else if (raw.includes('🔥') || raw.includes('🌋')) glyph = 'flame';
  else if (raw.includes('💥')) glyph = 'blast';
  else if (raw.includes('⬇')) glyph = 'down';
  const text = raw.replace(EMOJI_STRIP_RE, '').replace(/\s+/g, ' ').trim();
  return { glyph, text };
}

function hashTankId(id: string): number {
  let h = 11;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return (h % 63) / 10;
}

export class TankRoyaleRenderer {
  private scenery = new WorldSceneryCache();
  private sprites: BattleSpriteCache;
  private edgeBadgeHits: EdgeBadgeHit[] = [];
  private miniRadarRect: MiniRadarRect | null = null;
  private aimArcScreenPts: Array<{ x: number; y: number }> = [];
  private dark: boolean = getTheme() === 'dark';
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
    this.sprites = new BattleSpriteCache(this.dark);
  }

  setDark(dark: boolean): void {
    this.dark = dark;
    this.sprites.setDark(dark);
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
    aimingNow: boolean,
    reducedMotion = false
  ): void {
    const state = engine.state;
    const biome = state.biome;
    const decorTime = reducedMotion ? 0 : state.time;

    const transform = this.computeTransform(state, canvasW, canvasH);
    this.lastTransform = transform;

    ctx.save();
    ctx.clearRect(0, 0, canvasW, canvasH);

    // 1. Atmospheric storybook sky, stars, celestial centerpiece & outlined clouds
    this.scenery.drawSky(ctx, state, canvasW, canvasH, decorTime, this.dark);

    // 2. Multi-layer parallax illustrated biome worlds (pines, windmills, mesas, chalets, domes)
    this.scenery.drawParallaxWorld(
      ctx,
      state,
      canvasW,
      canvasH,
      transform.offsetX,
      decorTime,
      this.dark
    );

    // 3. Drifting biome wind particles (paused under reduced-motion)
    this.scenery.drawAmbientWindParticles(ctx, state, canvasW, canvasH, decorTime);

    // 4. World space
    ctx.save();
    let shakeX = 0;
    let shakeY = 0;
    if (!reducedMotion && state.camera.shakeTimer > 0) {
      const m = state.camera.shakeMag * (state.camera.shakeTimer / 0.4);
      shakeX = (Math.random() - 0.5) * m * 2;
      shakeY = (Math.random() - 0.5) * m * 2;
    }
    ctx.translate(transform.offsetX + shakeX, transform.offsetY + shakeY);
    ctx.scale(transform.scale, transform.scale);

    // Stratified destructible terrain with intact turf crust & scorched crater rims
    this.scenery.drawTerrain(
      ctx,
      engine.terrain,
      this.dark,
      transform.viewLeftX,
      transform.viewRightX
    );
    if (state.lavaY !== null) {
      this.scenery.drawLavaLake(ctx, state, decorTime);
    }

    this.sprites.drawNapalmZones(ctx, state, engine.terrain, decorTime);
    this.sprites.drawMines(ctx, state, decorTime);
    this.sprites.drawCrates(ctx, state, engine.terrain, reducedMotion);

    this.aimArcScreenPts = [];
    const active = engine.getActiveTank();
    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.drawLastShotGhost(ctx, engine, active);
      this.aimArcScreenPts = this.sprites.drawTrajectoryPreview(
        ctx,
        engine,
        active,
        aimingNow,
        (wx, wy) => this.worldToScreen(wx, wy)
      );
    }

    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTank(ctx, tank, state, decorTime, reducedMotion);
    }
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTankHealthBar(ctx, tank, tank.id === active.id, state, decorTime);
    }

    this.sprites.drawProjectiles(ctx, state, decorTime);
    this.sprites.drawLasers(ctx, state);
    this.sprites.drawExplosions(ctx, state);
    this.sprites.drawParachutes(ctx, state);
    this.drawParticles(ctx, state);
    this.drawPopups(ctx, state);

    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.sprites.drawAimReadoutRing(ctx, active, aimingNow, decorTime, this.uiScale(1.7), (c, x, y, w, h, r) =>
        this.drawTinPlate(c, x, y, w, h, r)
      );
    }

    ctx.restore();

    // 5. Screen-space riveted HUD overlays (Offscreen indicators + Mini-Radar)
    this.edgeBadgeHits = [];
    if (!state.camera.overview) {
      this.drawOffscreenIndicators(ctx, state, canvasW, canvasH);
    }
    this.drawMiniRadar(ctx, engine, transform, canvasW);

    // 6. Overview banner (crisp drawn radar glyph + Fredoka text, zero emoji)
    if (state.camera.overview) {
      const alive = state.tanks.filter((t) => t.alive).length;
      const bw = 186;
      const bh = 28;
      const bx = (canvasW - bw) * 0.5;
      const by = 40;
      ctx.save();
      this.drawTinPlate(ctx, bx, by, bw, bh, 10);
      this.drawMiniRadarGlyph(ctx, bx + 20, by + bh * 0.5, this.dark ? '#B5CB7A' : '#54682A');
      ctx.fillStyle = this.dark ? '#F3F0DE' : '#2F3320';
      ctx.font = `700 13px ${FONT_KIDS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`FULL MAP · ${alive} TANKS`, bx + 34, by + bh * 0.5 + 0.5);
      ctx.restore();
    }

    // 7. Mid-air Cluster Bomb split prompt (crisp drawn starburst + Fredoka, zero emoji)
    if (
      state.turnPhase === 'projectiles_active' &&
      state.projectiles.some((p) => p.canTapMidAir && !p.hasSplit)
    ) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(state.time * 10) * 0.05;
      ctx.save();
      ctx.translate(canvasW * 0.5, 58);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#C63B24';
      drawRoundedRectPath(ctx, -104, -18, 208, 36, 12);
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      this.drawStarburstGlyph(ctx, -78, 0, 9, '#FFE066', '#242818');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 14px ${FONT_KIDS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAP TO SPLIT!', -62, 1);
      ctx.restore();
    }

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
      vig.addColorStop(1, 'rgba(10,6,20,0.24)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.restore();
  }

  /** Labels stay readable when the world is drawn small (phones, zoomed-out map). */
  private uiScale(max: number): number {
    return Math.max(1, Math.min(max, 0.8 / this.lastTransform.scale));
  }

  private isBrightSky(biomeId: ChapterBiomeId): boolean {
    if (this.dark) return false;
    return biomeId === 'valley' || biomeId === 'desert' || biomeId === 'frost';
  }

  private drawTinPlate(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.fillStyle = this.dark ? 'rgba(46, 51, 36, 0.94)' : 'rgba(255, 252, 242, 0.94)';
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = this.dark ? '#8A8E6D' : '#7D8060';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = this.dark ? '#C2C3A6' : '#7D8060';
    const inset = Math.min(6, h * 0.24);
    for (const [rx, ry] of [
      [x + inset, y + inset],
      [x + w - inset, y + inset],
      [x + inset, y + h - inset],
      [x + w - inset, y + h - inset],
    ] as const) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawMiniRadarGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 4.5, cy - 4.5);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawStarburstGlyph(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    fill: string,
    stroke: string
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.46;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  private drawPopupGlyph(
    ctx: CanvasRenderingContext2D,
    glyph: PopupGlyph,
    cx: number,
    cy: number,
    r: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    if (glyph === 'heart') {
      ctx.scale(r / 9, r / 9);
      ctx.fillStyle = '#FF5E6C';
      ctx.beginPath();
      ctx.moveTo(0, 7.5);
      ctx.bezierCurveTo(-9, 1.5, -9, -7, -4.2, -7);
      ctx.bezierCurveTo(-1.4, -7, 0, -4.5, 0, -3.5);
      ctx.bezierCurveTo(0, -4.5, 1.4, -7, 4.2, -7);
      ctx.bezierCurveTo(9, -7, 9, 1.5, 0, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'bolt') {
      ctx.scale(r / 9, r / 9);
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.moveTo(2, -8.5);
      ctx.lineTo(-5.5, 0.5);
      ctx.lineTo(0, 0.5);
      ctx.lineTo(-2, 8.5);
      ctx.lineTo(5.5, -0.5);
      ctx.lineTo(0, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'coin') {
      ctx.fillStyle = '#F5B82E';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'shield') {
      ctx.fillStyle = '#69DBFF';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.8, -r * 0.45);
      ctx.lineTo(r * 0.8, r * 0.15);
      ctx.quadraticCurveTo(r * 0.5, r * 0.75, 0, r * 0.95);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.75, -r * 0.8, r * 0.15);
      ctx.lineTo(-r * 0.8, -r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'flame') {
      ctx.fillStyle = '#FF7B29';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.1, r * 0.65, r * 0.6);
      ctx.quadraticCurveTo(0, r * 1.05, -r * 0.65, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.9, -r * 0.1, 0, -r);
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'frost') {
      ctx.strokeStyle = '#7CE8FF';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * r * 0.85, -Math.sin(a) * r * 0.85);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
    } else if (glyph === 'blast') {
      this.drawStarburstGlyph(ctx, 0, 0, r, '#FF7B29', INK);
    } else if (glyph === 'trophy' || glyph === 'star') {
      ctx.scale(r / 9, r / 9);
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 8.5 : 3.8;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'crate') {
      ctx.fillStyle = '#D99B43';
      drawRoundedRectPath(ctx, -r * 0.75, -r * 0.75, r * 1.5, r * 1.5, 2.5);
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'down') {
      ctx.fillStyle = '#FF7875';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.lineTo(-r * 0.75, -r * 0.35);
      ctx.lineTo(r * 0.75, -r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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

    const minScale = Math.min(canvasW / state.worldWidth, (canvasH * 0.92) / state.worldHeight);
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

  private drawLastShotGhost(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    tank: TankEntity
  ): void {
    if (tank.lastShotAngleRad === null || tank.lastShotPower === null) return;
    const brightSky = this.isBrightSky(engine.state.biome.id);
    const pivotY = tank.y - 16;
    const len = 46 + tank.lastShotPower * 54;
    const gx = tank.x + Math.cos(tank.lastShotAngleRad) * len;
    const gy = pivotY + Math.sin(tank.lastShotAngleRad) * len;

    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = brightSky ? 'rgba(24, 27, 18, 0.58)' : 'rgba(243, 240, 222, 0.6)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(tank.x, pivotY);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = brightSky ? '#242818' : '#FFFCF2';
    ctx.strokeStyle = brightSky ? '#FFFCF2' : INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const { deg } = formatElevationDeg(tank.lastShotAngleRad);
    const pct = Math.round(tank.lastShotPower * 100);
    ctx.font = `700 11px ${FONT_KIDS}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(24, 27, 18, 0.88)';
    ctx.strokeText(`${deg}° · ${pct}%`, gx, gy - 11);
    ctx.fillStyle = '#FFFCF2';
    ctx.fillText(`${deg}° · ${pct}%`, gx, gy - 11);
    ctx.restore();
  }

  private drawTank(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    state: TankBattleState,
    decorTime: number,
    reducedMotion: boolean
  ): void {
    const skin = getTankSkin(tank.skinId);
    const chassis = getTankChassis(tank.chassisId);
    const scale = tank.isBoss ? 1.24 : 1.0;
    const hpRatio = tank.hp / Math.max(1, tank.maxHp);

    ctx.save();
    ctx.translate(tank.x, tank.y);
    ctx.scale(scale, scale);

    drawTankHullAndTurret(ctx, {
      silhouette: chassis.silhouette,
      skin,
      facing: tank.facing,
      aimAngleRad: tank.aimAngleRad,
      bodyTilt: tank.angle,
      recoil: tank.recoil,
      hitFlash: tank.hitFlash,
      isBoss: tank.isBoss,
      // Tie road wheel & caterpillar lug rotation cleanly to tank ground travel
      wheelPhase: tank.x * 0.14,
      wind: state.wind,
      decorTime,
      reducedMotion,
      dark: this.dark,
      hpRatio,
      team: tank.controller,
      phaseOffset: hashTankId(tank.id),
      halo:
        tank.controller === 'ai'
          ? undefined
          : {
              color: tank.controller === 'player1' ? '#FFF0A3' : '#8FF0FF',
              width: Math.max(2.2, Math.min(4.6, 1.7 / this.lastTransform.scale)),
            },
    });

    if (tank.shieldActive) this.drawGuardDome(ctx, tank.angle);
    if (tank.frozenTurns > 0) this.drawIceBlock(ctx, tank.angle);

    if (hpRatio < 0.35) {
      for (let p = 2; p >= 0; p--) {
        const rise = decorTime === 0 ? 0.2 + p * 0.3 : (decorTime * 0.55 + tank.x * 0.03 + p / 3) % 1;
        const px = -tank.facing * 13 + state.wind * 0.5 * rise + Math.sin(rise * 5 + p) * 3;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - rise) * 2.4);
        tracePuff(ctx, px, -27 - rise * 24, 3.6 + rise * 5, p + rise * 1.4);
        ctx.fillStyle = p === 1 ? '#8A8878' : '#6A695D';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /** Glass guard dome standing on a riveted brass ring, seated on the slope under the tank. */
  private drawGuardDome(ctx: CanvasRenderingContext2D, tilt: number): void {
    ctx.save();
    ctx.rotate(tilt);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -4, 35, Math.PI, 0);
    ctx.ellipse(0, -4, 35, 7, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = 'rgba(124, 232, 255, 0.24)';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.strokeStyle = '#8DEBFF';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 29, Math.PI * 1.14, Math.PI * 1.36);
    ctx.moveTo(-6, -32.4);
    ctx.arc(0, -4, 29, Math.PI * 1.435, Math.PI * 1.47);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -4, 35, 7, 0, 0, Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.6;
    ctx.stroke();
    ctx.strokeStyle = '#E8A93A';
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.fillStyle = '#6E3D00';
    for (const a of [0.12, 0.31, 0.5, 0.69, 0.88]) {
      ctx.beginPath();
      ctx.arc(Math.cos(a * Math.PI) * 35, -4 + Math.sin(a * Math.PI) * 7, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Facetted ice block with a snow cap: the tank inside stays visible. */
  private drawIceBlock(ctx: CanvasRenderingContext2D, tilt: number): void {
    ctx.save();
    ctx.rotate(tilt);
    ctx.lineJoin = 'round';
    const outline = [[-31, 3], [-32, -17], [-22, -32], [-4, -37], [16, -35], [29, -22], [32, 3]] as const;
    const trace = () => {
      ctx.beginPath();
      outline.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
    };
    trace();
    ctx.fillStyle = 'rgba(150, 226, 252, 0.5)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-22, -32);
    ctx.lineTo(-4, -37);
    ctx.lineTo(-15, 3);
    ctx.lineTo(-31, 3);
    ctx.lineTo(-32, -17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(38, 110, 160, 0.26)';
    ctx.beginPath();
    ctx.moveTo(16, -35);
    ctx.lineTo(29, -22);
    ctx.lineTo(32, 3);
    ctx.lineTo(18, 3);
    ctx.closePath();
    ctx.fill();
    trace();
    ctx.strokeStyle = '#1D547A';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-26, -26);
    ctx.quadraticCurveTo(-24, -37, -6, -41);
    ctx.quadraticCurveTo(14, -43, 23, -29);
    ctx.quadraticCurveTo(18, -22, 14, -30);
    ctx.quadraticCurveTo(8, -21, 2, -31);
    ctx.quadraticCurveTo(-4, -25, -9, -31);
    ctx.quadraticCurveTo(-16, -17, -20, -27);
    ctx.quadraticCurveTo(-24, -22, -26, -26);
    ctx.closePath();
    ctx.fillStyle = '#FBFEFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawTankHealthBar(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    isActive: boolean,
    state: TankBattleState,
    decorTime: number
  ): void {
    const ui = this.uiScale(2.2);
    const mine = tank.controller !== 'ai';
    const accent =
      tank.controller === 'player1' ? '#FFE87A' : tank.controller === 'player2' ? '#7CE8FF' : '#FF9A94';
    const barW = (tank.isBoss ? 68 : 54) * Math.min(ui, 1.5);
    const barH = 8 * ui;

    const hpFrac = Math.max(0, Math.min(1, tank.hp / Math.max(1, tank.maxHp)));
    const dispFrac = Math.max(hpFrac, Math.min(1, tank.displayHp / Math.max(1, tank.maxHp)));

    const label =
      tank.controller === 'player1' && state.mode !== 'passplay'
        ? `YOU · ${tank.hp}`
        : `${tank.name} · ${tank.hp}`;
    const fontSize = (mine ? 12 : isActive ? 11.5 : 10.5) * ui;

    ctx.save();
    ctx.font = `${isActive || mine ? 700 : 600} ${fontSize}px ${FONT_KIDS}`;

    // Stacked upward from the tank's roof: bar, name, turn arrow
    let dodge = 0;
    if (mine && isActive && state.turnPhase === 'player_aim') {
      // On small screens the aim knob would cover the numbers: lean the stack away from it
      const ringR = 54 + tank.aimPower * 44;
      const knobX = Math.cos(tank.aimAngleRad) * ringR;
      const knobY = -16 + Math.sin(tank.aimAngleRad) * ringR;
      const knobR = 15 * Math.min(ui, 1.35);
      const stackTop = -47 - barH - 5 * ui - fontSize;
      const inBand = Math.max(0, Math.min(1, (knobY + knobR - stackTop) / 12));
      const half = Math.max(barW * 0.5, ctx.measureText(label).width * 0.5) + 4 * ui;
      dodge = -Math.sign(knobX) * inBand * Math.max(0, Math.min(34, half + knobR - Math.abs(knobX)));
    }
    ctx.translate(tank.x + dodge, tank.y - (tank.isBoss ? 60 : 47));
    const bx = -barW * 0.5;
    const by = -barH;

    ctx.fillStyle = 'rgba(24, 27, 18, 0.92)';
    drawRoundedRectPath(ctx, bx - 2 * ui, by - 2 * ui, barW + 4 * ui, barH + 4 * ui, 5 * ui);
    ctx.fill();
    if (mine) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5 * ui;
      ctx.stroke();
    }

    if (dispFrac > hpFrac) {
      ctx.fillStyle = '#FFE066';
      drawRoundedRectPath(ctx, bx, by, barW * dispFrac, barH, 3 * ui);
      ctx.fill();
    }
    if (hpFrac > 0) {
      const fillW = Math.max(4, barW * hpFrac);
      ctx.fillStyle = hpFrac > 0.55 ? '#66C957' : hpFrac > 0.25 ? '#F2B33D' : '#E0503B';
      drawRoundedRectPath(ctx, bx, by, fillW, barH, 3 * ui);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      drawRoundedRectPath(ctx, bx + 1.5 * ui, by + 1.2 * ui, Math.max(1, fillW - 3 * ui), 2 * ui, ui);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const baseline = by - 5 * ui;
    ctx.lineWidth = 3.2 * ui;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.92)';
    ctx.strokeText(label, 0, baseline);
    ctx.fillStyle = mine ? accent : tank.isBoss ? '#FFAFD8' : '#FFFCF2';
    ctx.fillText(label, 0, baseline);

    if (isActive && (state.turnPhase === 'player_aim' || state.turnPhase === 'ai_thinking')) {
      const hop = decorTime === 0 ? 0 : (1 + Math.sin(decorTime * 7)) * 2.4;
      ctx.translate(0, baseline - fontSize * 0.74 - (4.5 + hop) * ui);
      ctx.scale(ui, ui);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-3.6, -9);
      ctx.lineTo(-3.6, -15);
      ctx.lineTo(3.6, -15);
      ctx.lineTo(3.6, -9);
      ctx.lineTo(9, -9);
      ctx.closePath();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = tank.controller === 'player1' ? '#FFA24D' : tank.controller === 'player2' ? '#6CF2FF' : '#FF7875';
      ctx.fill();
    }
    ctx.restore();
  }

  /** Sparks and dust shrink away instead of fading, so overlapping bits stay crisp. */
  private drawParticles(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.8)';
    ctx.lineWidth = 1.2;
    for (const pt of state.particles) {
      const left = Math.max(0, pt.life / pt.maxLife);
      const r = pt.size * 0.8 * left ** 0.6;
      if (r < 0.7) continue;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (r > 1.6) ctx.stroke();
    }
    ctx.restore();
  }

  private drawPopups(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const pop of state.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      const { glyph, text } = parsePopupVisual(pop.text);
      const fontSize = Math.round(16 * pop.scale);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${fontSize}px ${FONT_KIDS}`;
      ctx.textBaseline = 'middle';

      const textW = ctx.measureText(text).width;
      const glyphW = glyph === 'none' ? 0 : fontSize * 0.95;
      const gap = glyph === 'none' || !text ? 0 : 5;
      const totalW = glyphW + gap + textW;
      const startX = pop.x - totalW * 0.5;

      if (glyph !== 'none') {
        this.drawPopupGlyph(ctx, glyph, startX + glyphW * 0.5, pop.y, fontSize * 0.48);
      }
      if (text) {
        ctx.textAlign = 'left';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(20, 23, 15, 0.92)';
        ctx.strokeText(text, startX + glyphW + gap, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(text, startX + glyphW + gap, pop.y);
      }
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
      const bx = isLeft ? 8 : canvasW - 64;
      const by = Math.max(50, Math.min(canvasH - 98, 52 + idx * 38));
      const bw = 56;
      const bh = 30;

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
      ctx.fillStyle = this.dark ? '#2E3324' : '#FFFCF2';
      drawRoundedRectPath(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = tank.controller === 'player1' ? '#E07B1F' : skin.bodyMain;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const arrowColor = this.dark ? '#F3F0DE' : '#2F3320';
      ctx.fillStyle = arrowColor;
      const cy = by + bh * 0.5;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(bx + 8, cy);
        ctx.lineTo(bx + 15, cy - 4.5);
        ctx.lineTo(bx + 15, cy + 4.5);
      } else {
        ctx.moveTo(bx + bw - 8, cy);
        ctx.lineTo(bx + bw - 15, cy - 4.5);
        ctx.lineTo(bx + bw - 15, cy + 4.5);
      }
      ctx.closePath();
      ctx.fill();

      ctx.font = `700 12px ${FONT_KIDS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tank.hp), bx + (isLeft ? 34 : 22), cy + 0.5);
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
    this.drawTinPlate(ctx, rx, ry, rw, rh, 10);

    ctx.save();
    drawRoundedRectPath(ctx, rx + 2, ry + 2, rw - 4, rh - 4, 8);
    ctx.clip();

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
    ctx.fillStyle = this.dark ? 'rgba(181, 203, 122, 0.28)' : 'rgba(84, 104, 42, 0.24)';
    ctx.fill();

    const vx1 = rx + (t.viewLeftX / state.worldWidth) * rw;
    const vx2 = rx + (t.viewRightX / state.worldWidth) * rw;
    const vw = Math.max(12, vx2 - vx1);
    ctx.fillStyle = this.dark ? 'rgba(243, 240, 222, 0.14)' : 'rgba(47, 51, 32, 0.12)';
    ctx.fillRect(vx1, ry + 2, vw, rh - 4);
    ctx.strokeStyle = this.dark ? '#F3F0DE' : '#2F3320';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx1 + 0.5, ry + 2.5, vw - 1, rh - 5);

    for (const c of state.crates) {
      const cx = rx + (c.x / state.worldWidth) * rw;
      const cy = ry + Math.max(4, Math.min(rh - 5, (c.y / state.worldHeight) * rh));
      ctx.fillStyle = c.kind === 'heal' ? '#35A856' : '#E07B1F';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }

    const active = engine.getActiveTank();
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      const tx = rx + (tank.x / state.worldWidth) * rw;
      const ty = ry + Math.max(5, Math.min(rh - 5, ((tank.y - 12) / state.worldHeight) * rh));
      const skin = getTankSkin(tank.skinId);
      const isPlayer = tank.controller === 'player1';
      ctx.fillStyle = isPlayer
        ? '#E07B1F'
        : tank.controller === 'player2'
          ? '#218BA8'
          : skin.bodyMain;
      ctx.beginPath();
      ctx.arc(tx, ty, isPlayer || tank.isBoss ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (tank.id === active.id) {
        ctx.strokeStyle = this.dark ? '#F3F0DE' : '#2F3320';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.restore();
  }
}
