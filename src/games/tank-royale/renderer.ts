import type { TankRoyaleId } from '../../core/types';
import { getTheme } from '../../ui/theme';
import { getTankChassis, getTankSkin } from './catalog';
import { TankRoyaleEngine, formatElevationDeg } from './engine';
import type { ChapterBiomeId, TankBattleState, TankEntity, TankSkinDef } from './types';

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

/** Dark-mode twilight sky & back-hill palettes keep bedtime play cozy while silhouettes pop. */
const DARK_BIOME_SKY: Record<
  ChapterBiomeId,
  { skyTop: string; skyMid: string; skyBottom: string; hillBack: string; hillMid: string }
> = {
  valley: {
    skyTop: '#16202C',
    skyMid: '#243546',
    skyBottom: '#3B4B44',
    hillBack: '#324837',
    hillMid: '#26392B',
  },
  desert: {
    skyTop: '#241B29',
    skyMid: '#4D2F32',
    skyBottom: '#8C5432',
    hillBack: '#6E452C',
    hillMid: '#56331F',
  },
  frost: {
    skyTop: '#101B2E',
    skyMid: '#1C3252',
    skyBottom: '#305275',
    hillBack: '#395A7A',
    hillMid: '#284563',
  },
  volcano: {
    skyTop: '#1A0E1F',
    skyMid: '#4C1B28',
    skyBottom: '#9C3B24',
    hillBack: '#421922',
    hillMid: '#2E1118',
  },
  moon: {
    skyTop: '#0A0D20',
    skyMid: '#16163C',
    skyBottom: '#2F205C',
    hillBack: '#262052',
    hillMid: '#372B6E',
  },
};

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

function drawRoundedRectPath(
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

function drawBarrelShape(
  ctx: CanvasRenderingContext2D,
  silhouette: TankRoyaleId,
  skin: TankSkinDef,
  recoilShift: number
): void {
  ctx.strokeStyle = '#181B12';
  ctx.lineWidth = 2.4;

  if (silhouette === 'volt') {
    ctx.fillStyle = '#2B3548';
    drawRoundedRectPath(ctx, 2 + recoilShift, -5, 25, 4, 2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRectPath(ctx, 2 + recoilShift, 1, 25, 4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3CF4FF';
    ctx.fillRect(6 + recoilShift, -1.2, 20, 2.4);
  } else if (silhouette === 'nova') {
    ctx.fillStyle = skin.bodyDark;
    drawRoundedRectPath(ctx, 2 + recoilShift, -5.5, 28, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD54F';
    drawRoundedRectPath(ctx, 25 + recoilShift, -7, 6, 14, 2);
    ctx.fill();
    ctx.stroke();
  } else if (silhouette === 'frosty') {
    ctx.fillStyle = skin.bodyDark;
    drawRoundedRectPath(ctx, 2 + recoilShift, -4, 24, 8, 3);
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
    ctx.fillStyle = '#424834';
    drawRoundedRectPath(ctx, 2 + recoilShift, -4, 24, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.stripeColor;
    drawRoundedRectPath(ctx, 22 + recoilShift, -5.5, 5.5, 11, 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawSkinAccentShape(ctx: CanvasRenderingContext2D, skin: TankSkinDef): void {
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

function drawTankHullAndTurret(
  ctx: CanvasRenderingContext2D,
  silhouette: TankRoyaleId,
  skin: TankSkinDef,
  facing: 1 | -1,
  aimAngleRad: number,
  bodyTilt: number,
  recoilShift: number,
  hitFlash: number,
  isBoss: boolean,
  wheelPhase = 0
): void {
  // Ground contact shadow
  ctx.fillStyle = 'rgba(24, 27, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 27, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating cannon barrel (world aim angle)
  ctx.save();
  ctx.translate(0, -16);
  ctx.rotate(aimAngleRad);
  drawBarrelShape(ctx, silhouette, skin, recoilShift);
  ctx.restore();

  // Tilted treads & stamped riveted tin hull
  ctx.save();
  ctx.rotate(bodyTilt);

  // Armored treads
  ctx.fillStyle = '#2B2F22';
  ctx.strokeStyle = '#14170F';
  ctx.lineWidth = 2.6;
  drawRoundedRectPath(ctx, -24, -10, 48, 12, 6);
  ctx.fill();
  ctx.stroke();

  // Rolling road wheels with spoke notch so motion reads clearly
  for (let wx = -17; wx <= 17; wx += 8.5) {
    ctx.fillStyle = '#8F9679';
    ctx.beginPath();
    ctx.arc(wx, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (wheelPhase !== 0) {
      ctx.strokeStyle = '#242818';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx, -4);
      ctx.lineTo(wx + Math.cos(wheelPhase) * 2.6, -4 + Math.sin(wheelPhase) * 2.6);
      ctx.stroke();
    }
  }

  // Chassis Hull
  const hullGrad = ctx.createLinearGradient(0, -24, 0, -6);
  hullGrad.addColorStop(0, skin.bodyHighlight);
  hullGrad.addColorStop(0.45, skin.bodyMain);
  hullGrad.addColorStop(1, skin.bodyDark);
  ctx.fillStyle = hitFlash > 0.2 ? '#FFFFFF' : hullGrad;
  ctx.strokeStyle = '#181B12';
  ctx.lineWidth = 2.6;

  ctx.beginPath();
  if (silhouette === 'nova') {
    ctx.moveTo(-25, -8);
    ctx.lineTo(-21, -20);
    ctx.lineTo(21, -20);
    ctx.lineTo(25, -8);
  } else if (silhouette === 'boing') {
    drawRoundedRectPath(ctx, -22, -20, 44, 13, 7);
  } else {
    ctx.moveTo(-23, -8);
    ctx.lineTo(-18, -19);
    ctx.lineTo(18, -19);
    ctx.lineTo(23, -8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawSkinAccentShape(ctx, skin);

  // Subtle corner rivets stamped on hull plate
  ctx.fillStyle = 'rgba(20, 23, 15, 0.55)';
  for (const [rx, ry] of [
    [-17, -11],
    [17, -11],
    [-15, -17],
    [15, -17],
  ] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Turret dome tailored to chassis
  ctx.fillStyle = hitFlash > 0.2 ? '#FFFFFF' : skin.turretColor;
  ctx.strokeStyle = '#181B12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (silhouette === 'frosty') {
    ctx.moveTo(-13, -17);
    ctx.lineTo(-8, -28);
    ctx.lineTo(0, -31);
    ctx.lineTo(9, -28);
    ctx.lineTo(13, -17);
    ctx.closePath();
  } else if (silhouette === 'volt') {
    ctx.moveTo(-14, -17);
    ctx.lineTo(-10, -27);
    ctx.lineTo(12, -26);
    ctx.lineTo(14, -17);
    ctx.closePath();
  } else if (silhouette === 'blazer') {
    ctx.arc(0, -17, 13, Math.PI, 0);
    ctx.closePath();
  } else if (silhouette === 'nova') {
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

  // Turret visor
  ctx.fillStyle = skin.glowColor;
  ctx.beginPath();
  ctx.arc(facing * 5, -22, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Boss crown
  if (isBoss) {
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

  ctx.restore();
}

export class TankRoyaleRenderer {
  private ambient: AmbientParticle[] = [];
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

  setDark(dark: boolean): void {
    this.dark = dark;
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

    // 1. Sky gradient & celestial landmarks (follows Light / Dark theme!)
    this.drawSky(ctx, state, canvasW, canvasH, decorTime);

    // 2. Parallax background hills
    this.drawParallaxHills(ctx, state, canvasW, canvasH, transform);

    // 3. Drifting biome wind particles (paused under reduced-motion)
    this.drawAmbientWindParticles(ctx, state, canvasW, canvasH, decorTime);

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

    this.drawTerrain(ctx, engine);
    if (state.lavaY !== null) {
      this.drawLavaLake(ctx, state, decorTime);
    }

    this.drawNapalmZones(ctx, state, decorTime);
    this.drawMines(ctx, state, decorTime);
    this.drawCrates(ctx, state, reducedMotion);

    this.aimArcScreenPts = [];
    const active = engine.getActiveTank();
    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.drawLastShotGhost(ctx, engine, active);
      this.drawTrajectoryPreview(ctx, engine, active, aimingNow);
    }

    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTank(ctx, tank, tank.id === active.id, state, decorTime);
    }
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      this.drawTankHealthBar(ctx, tank, tank.id === active.id, state);
    }

    this.drawProjectiles(ctx, state);
    this.drawLasers(ctx, state);
    this.drawExplosions(ctx, state);
    this.drawParachutes(ctx, state);
    this.drawParticles(ctx, state);
    this.drawPopups(ctx, state);

    if (state.turnPhase === 'player_aim' && active.alive && active.controller !== 'ai') {
      this.drawAimReadoutRing(ctx, active, aimingNow, state, decorTime);
    }

    ctx.restore();

    // 5. Screen-space riveted HUD overlays (Offscreen indicators + Mini-Radar)
    this.edgeBadgeHits = [];
    if (!state.camera.overview) {
      this.drawOffscreenIndicators(ctx, state, canvasW, canvasH);
    }
    this.drawMiniRadar(ctx, engine, transform, canvasW);

    // 6. Overview banner (crisp drawn radar glyph + Fredoka text, zero emoji!)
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

    // 7. Mid-air Cluster Bomb split prompt (crisp drawn starburst + Fredoka, zero emoji!)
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
      vig.addColorStop(1, 'rgba(10,6,20,0.26)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.restore();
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

    // Four tiny corner rivets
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

  private drawCrateSymbol(
    ctx: CanvasRenderingContext2D,
    kind: 'heal' | 'points' | 'charge'
  ): void {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#181B12';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';

    if (kind === 'heal') {
      // Crisp vector heart
      ctx.beginPath();
      ctx.moveTo(0, 7.5);
      ctx.bezierCurveTo(-9, 1.5, -9, -7, -4.2, -7);
      ctx.bezierCurveTo(-1.4, -7, 0, -4.5, 0, -3.5);
      ctx.bezierCurveTo(0, -4.5, 1.4, -7, 4.2, -7);
      ctx.bezierCurveTo(9, -7, 9, 1.5, 0, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'charge') {
      // Crisp vector lightning bolt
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
    } else {
      // Crisp vector 5-point star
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
    }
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
    ctx.strokeStyle = '#181B12';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    if (glyph === 'heart') {
      ctx.scale(r / 9, r / 9);
      this.drawCrateSymbol(ctx, 'heal');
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
      this.drawStarburstGlyph(ctx, 0, 0, r, '#FF7B29', '#181B12');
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

  private drawSky(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    w: number,
    h: number,
    decorTime: number
  ): void {
    const b = state.biome;
    const palette = this.dark ? DARK_BIOME_SKY[b.id] : b;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(0.58, palette.skyMid);
    grad.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (this.dark && b.id !== 'volcano') {
      // Soft starlight scattered organically across dark-mode twilight skies
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const hx = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
        const hy = Math.sin(i * 78.233 + 1.7321) * 28461.1234;
        const sx = (hx - Math.floor(hx)) * w;
        const sy = (0.04 + (hy - Math.floor(hy)) * 0.54) * h;
        const twinkle = decorTime === 0 ? 0.65 : 0.4 + 0.5 * Math.sin(decorTime * 2.1 + i * 1.7);
        ctx.fillStyle = `rgba(243, 240, 222, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 4 === 0 ? 2.0 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (b.id === 'valley') {
      const sx = w * 0.82;
      const sy = h * 0.18;
      ctx.save();
      if (this.dark) {
        // Cozy bedtime crescent moon
        ctx.fillStyle = '#F7E7A8';
        ctx.beginPath();
        ctx.arc(sx, sy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.skyTop;
        ctx.beginPath();
        ctx.arc(sx + 8, sy - 5, 19, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const glow = ctx.createRadialGradient(sx, sy, 12, sx, sy, 76);
        glow.addColorStop(0, 'rgba(255, 248, 175, 0.95)');
        glow.addColorStop(0.45, 'rgba(255, 224, 102, 0.42)');
        glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 76, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF3A8';
        ctx.beginPath();
        ctx.arc(sx, sy, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const cloudAlpha = this.dark ? 0.22 : 0.82;
      this.drawCloud(ctx, ((w * 0.2 + decorTime * 8) % (w + 160)) - 80, h * 0.16, 1.0, cloudAlpha);
      this.drawCloud(ctx, ((w * 0.62 + decorTime * 5) % (w + 160)) - 80, h * 0.24, 0.8, cloudAlpha);
    } else if (b.id === 'desert') {
      const sx = w * 0.22;
      const sy = h * 0.22;
      if (this.dark) {
        ctx.fillStyle = '#FFA24D';
        ctx.beginPath();
        ctx.arc(sx, sy, 24, 0, Math.PI * 2);
        ctx.fill();
      } else {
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
      }
    } else if (b.id === 'frost') {
      ctx.save();
      ctx.globalAlpha = this.dark ? 0.34 : 0.26;
      const aur = ctx.createLinearGradient(0, h * 0.08, w, h * 0.28);
      aur.addColorStop(0, '#47F5C6');
      aur.addColorStop(0.5, '#7CE8FF');
      aur.addColorStop(1, '#B37FEB');
      ctx.fillStyle = aur;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.18);
      for (let x = 0; x <= w; x += 40) {
        ctx.lineTo(x, h * 0.14 + Math.sin(x * 0.01 + decorTime * 0.8) * 18);
      }
      ctx.lineTo(w, h * 0.28);
      ctx.lineTo(0, h * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.id === 'volcano') {
      ctx.save();
      ctx.fillStyle = '#381523';
      ctx.beginPath();
      ctx.moveTo(w * 0.56, h * 0.78);
      ctx.lineTo(w * 0.72, h * 0.34);
      ctx.lineTo(w * 0.78, h * 0.34);
      ctx.lineTo(w * 0.94, h * 0.78);
      ctx.closePath();
      ctx.fill();
      const cal = ctx.createRadialGradient(w * 0.75, h * 0.34, 4, w * 0.75, h * 0.34, 65);
      cal.addColorStop(0, 'rgba(255, 130, 45, 0.85)');
      cal.addColorStop(1, 'rgba(255, 80, 30, 0)');
      ctx.fillStyle = cal;
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.34, 65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (b.id === 'moon') {
      ctx.save();
      if (!this.dark) {
        for (let i = 0; i < 48; i++) {
          const sx = ((i * 197.3) % 1) * w;
          const sy = ((i * 91.7) % 0.65) * h;
          const twinkle = decorTime === 0 ? 0.75 : 0.45 + 0.55 * Math.sin(decorTime * 2.5 + i);
          ctx.fillStyle = `rgba(255, 255, 255, ${twinkle.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, i % 3 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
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

  private drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = `rgba(255, 252, 242, ${alpha})`;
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
    const palette = this.dark ? DARK_BIOME_SKY[b.id] : b;
    const parallax1 = (t.offsetX * 0.14) % 420;
    const parallax2 = (t.offsetX * 0.28) % 320;

    ctx.fillStyle = palette.hillBack;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -40; x <= w + 40; x += 28) {
      const y =
        h * 0.62 +
        Math.sin((x - parallax1) * 0.0075) * 42 +
        Math.cos((x - parallax1) * 0.015) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.hillMid;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -40; x <= w + 40; x += 24) {
      const y =
        h * 0.72 +
        Math.sin((x - parallax2) * 0.011 + 1.4) * 32 +
        Math.cos((x - parallax2) * 0.022) * 14;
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
    h: number,
    decorTime: number
  ): void {
    const kind = state.biome.particleKind;
    if (kind === 'none') return;
    const windVel = state.wind * 0.012;

    ctx.save();
    for (const p of this.ambient) {
      const px = (((p.x + decorTime * (windVel * p.speed + 0.01)) % 1) + 1) % 1;
      const verticalDir = kind === 'ember' ? -0.05 : kind === 'star' ? 0.008 : 0.045;
      const py = (((p.y + decorTime * verticalDir * p.speed) % 1) + 1) % 1;
      const x = px * w;
      const y = py * h;

      if (kind === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sand') {
        ctx.fillStyle = 'rgba(255, 224, 145, 0.5)';
        ctx.fillRect(x, y, p.size * 2.2, 2);
      } else if (kind === 'ember') {
        ctx.fillStyle = 'rgba(255, 160, 50, 0.78)';
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'leaf') {
        if (Math.abs(state.wind) < 1 && p.size > 3.5) continue;
        ctx.fillStyle = 'rgba(130, 235, 110, 0.6)';
        ctx.beginPath();
        ctx.ellipse(x, y, p.size, p.size * 0.5, decorTime + p.phase, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'star') {
        ctx.fillStyle = 'rgba(110, 242, 255, 0.48)';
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
    if (this.dark) {
      ctx.fillStyle = 'rgba(18, 22, 16, 0.16)';
      ctx.fillRect(-apron, 0, w + apron * 2, h + 180);
    }
    ctx.restore();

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

    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20, 26, 20, 0.5)';
    ctx.stroke();
    ctx.restore();
  }

  private drawLavaLake(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    decorTime: number
  ): void {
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
      const wave = Math.sin(x * 0.04 + decorTime * 4.5) * 4;
      ctx.lineTo(x, lavaY + wave);
    }
    ctx.lineTo(state.worldWidth, state.worldHeight + 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawNapalmZones(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    decorTime: number
  ): void {
    for (const z of state.napalmZones) {
      ctx.save();
      const flames = 7;
      for (let i = 0; i < flames; i++) {
        const fx = z.x - z.radius * 0.8 + (z.radius * 1.6 * i) / (flames - 1);
        const flicker = Math.sin(decorTime * 14 + i * 1.7) * 8;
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

  private drawMines(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    decorTime: number
  ): void {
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

      const blink = m.armed && (decorTime === 0 || Math.sin(decorTime * 12) > 0);
      ctx.fillStyle = blink ? '#FF4F6D' : '#D57CFF';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCrates(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    reducedMotion: boolean
  ): void {
    for (const c of state.crates) {
      ctx.save();
      const bob = c.landed && !reducedMotion ? Math.sin(c.bobPhase) * 2.5 : 0;
      ctx.translate(c.x, c.y + bob);

      if (!c.landed) {
        ctx.strokeStyle = '#FFFCF2';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(-18, -32);
        ctx.moveTo(10, -10);
        ctx.lineTo(18, -32);
        ctx.stroke();

        ctx.fillStyle =
          c.kind === 'heal' ? '#4AE880' : c.kind === 'charge' ? '#47D8FF' : '#FFD54F';
        ctx.strokeStyle = '#181B12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -32, 20, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle =
        c.kind === 'heal' ? '#28A85B' : c.kind === 'charge' ? '#218BA8' : '#E08B1F';
      ctx.strokeStyle = '#181B12';
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, -14, -14, 28, 28, 6);
      ctx.fill();
      ctx.stroke();

      this.drawCrateSymbol(ctx, c.kind);
      ctx.restore();
    }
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
    ctx.strokeStyle = brightSky ? 'rgba(24, 27, 18, 0.55)' : 'rgba(243, 240, 222, 0.58)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(tank.x, pivotY);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = brightSky ? '#242818' : '#FFFCF2';
    ctx.strokeStyle = brightSky ? '#FFFCF2' : '#181B12';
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

  private drawTrajectoryPreview(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    tank: TankEntity,
    aimingNow: boolean
  ): void {
    const preview = engine.computeTrajectoryPreview();
    if (preview.points.length === 0) return;

    const brightSky = this.isBrightSky(engine.state.biome.id);
    const start = engine.getMuzzlePosition(tank);

    this.aimArcScreenPts = [
      this.worldToScreen(start.x, start.y),
      ...preview.points.map((pt) => this.worldToScreen(pt.x, pt.y)),
    ];

    ctx.save();
    if (preview.isLaser) {
      const last = preview.points[preview.points.length - 1];
      ctx.strokeStyle = 'rgba(18, 22, 16, 0.72)';
      ctx.lineWidth = aimingNow ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      ctx.strokeStyle = brightSky ? '#00C8F0' : '#6CF2FF';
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

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);

      ctx.strokeStyle = brightSky ? 'rgba(24, 27, 18, 0.62)' : 'rgba(18, 20, 14, 0.72)';
      ctx.lineWidth = aimingNow ? 7.5 : 6;
      ctx.setLineDash([10, 10]);
      ctx.stroke();

      ctx.strokeStyle = brightSky ? '#E05524' : '#FFA24D';
      ctx.lineWidth = aimingNow ? 3.8 : 3;
      ctx.stroke();
      ctx.setLineDash([]);

      const primaryDot = brightSky ? '#E05524' : '#FFE066';
      const secondaryDot = brightSky ? '#FFE066' : '#B5CB7A';
      const outlineColor = '#181B12';

      for (let i = 0; i < total; i++) {
        const pt = pts[i];
        const frac = 1 - i / total;
        const r = (aimingNow ? 6.0 : 5.0) * (0.52 + frac * 0.55);
        ctx.globalAlpha = (aimingNow ? 1 : 0.92) * (0.45 + frac * 0.55);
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
    state: TankBattleState,
    decorTime: number
  ): void {
    const brightSky = this.isBrightSky(state.biome.id);
    const pivotY = tank.y - 16;
    const ringR = 54 + tank.aimPower * 44;
    const handleX = tank.x + Math.cos(tank.aimAngleRad) * ringR;
    const handleY = pivotY + Math.sin(tank.aimAngleRad) * ringR;
    const { deg } = formatElevationDeg(tank.aimAngleRad);
    const pct = Math.round(tank.aimPower * 100);

    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = brightSky
      ? aimingNow
        ? 'rgba(24, 27, 18, 0.58)'
        : 'rgba(24, 27, 18, 0.36)'
      : aimingNow
        ? 'rgba(243, 240, 222, 0.62)'
        : 'rgba(243, 240, 222, 0.34)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(tank.x, pivotY, ringR, -Math.PI, 0.2);
    ctx.stroke();
    ctx.setLineDash([]);

    const pulse = aimingNow ? 1.16 : decorTime === 0 ? 1 : 1 + Math.sin(decorTime * 5.5) * 0.08;
    const knobR = 12 * pulse;
    ctx.fillStyle = aimingNow ? '#C63B24' : '#E07B1F';
    ctx.strokeStyle = '#FFFCF2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#181B12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(handleX, handleY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Stamped tin angle/power plate
    const pillText = `${deg}° · ${pct}%`;
    ctx.font = `700 13px ${FONT_KIDS}`;
    const textW = ctx.measureText(pillText).width;
    const pw = textW + 20;
    const ph = 25;
    const px = handleX - pw * 0.5;
    const py = handleY - 39;
    this.drawTinPlate(ctx, px, py, pw, ph, 10);
    ctx.fillStyle = this.dark ? '#F3F0DE' : '#2F3320';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, handleX, py + ph * 0.5 + 0.5);
    ctx.restore();
  }

  private drawTank(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    isActive: boolean,
    state: TankBattleState,
    decorTime: number
  ): void {
    const skin = getTankSkin(tank.skinId);
    const chassis = getTankChassis(tank.chassisId);
    const scale = tank.isBoss ? 1.24 : 1.0;

    ctx.save();
    ctx.translate(tank.x, tank.y);
    ctx.scale(scale, scale);

    drawTankHullAndTurret(
      ctx,
      chassis.silhouette,
      skin,
      tank.facing,
      tank.aimAngleRad,
      tank.angle,
      -tank.recoil * 6,
      tank.hitFlash,
      tank.isBoss
    );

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
      drawRoundedRectPath(ctx, -26, -32, 52, 34, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Low HP rising smoke puffs (<35% HP)
    if (tank.hp / Math.max(1, tank.maxHp) < 0.35) {
      const puffPhase = decorTime === 0 ? 0.3 : (decorTime * 2.2 + tank.x) % 1;
      ctx.save();
      ctx.fillStyle = `rgba(60, 66, 54, ${(1 - puffPhase) * 0.55})`;
      ctx.beginPath();
      ctx.arc(
        Math.sin(decorTime * 4) * 5,
        -30 - puffPhase * 26,
        5 + puffPhase * 7,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Active turn pointer triangle
    if (isActive && (state.turnPhase === 'player_aim' || state.turnPhase === 'ai_thinking')) {
      const bounce = decorTime === 0 ? 0 : Math.sin(decorTime * 7) * 5;
      ctx.save();
      ctx.translate(0, -68 + bounce);
      ctx.fillStyle =
        tank.controller === 'player1'
          ? '#FFA24D'
          : tank.controller === 'player2'
            ? '#6CF2FF'
            : '#FF7875';
      ctx.strokeStyle = '#181B12';
      ctx.lineWidth = 2.2;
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
    ctx.fillStyle = 'rgba(24, 27, 18, 0.88)';
    drawRoundedRectPath(ctx, bx - 2, by - 2, barW + 4, barH + 4, 5);
    ctx.fill();

    if (dispFrac > hpFrac) {
      ctx.fillStyle = '#FFE066';
      drawRoundedRectPath(ctx, bx, by, barW * dispFrac, barH, 3);
      ctx.fill();
    }

    ctx.fillStyle = hpFrac > 0.55 ? '#66C957' : hpFrac > 0.25 ? '#F2B33D' : '#E0503B';
    if (hpFrac > 0) {
      drawRoundedRectPath(ctx, bx, by, Math.max(4, barW * hpFrac), barH, 3);
      ctx.fill();
    }

    const label =
      tank.controller === 'player1' && state.mode !== 'passplay'
        ? `YOU · ${tank.hp}`
        : `${tank.name} · ${tank.hp}`;
    ctx.font = isActive ? `700 11.5px ${FONT_KIDS}` : `600 10.5px ${FONT_KIDS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.9)';
    ctx.strokeText(label, tank.x, by - 3);
    ctx.fillStyle =
      tank.controller === 'player1'
        ? '#FFE87A'
        : tank.controller === 'player2'
          ? '#7CE8FF'
          : tank.isBoss
            ? '#FFAFD8'
            : '#FFFCF2';
    ctx.fillText(label, tank.x, by - 3);
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const p of state.projectiles) {
      ctx.save();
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
      ctx.strokeStyle = '#181B12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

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
      const t = 1 - ex.life / ex.maxLife;
      const alpha = Math.max(0, 1 - t);
      const r = ex.radius * (0.45 + t * 0.8);

      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = ex.ringColor;
      ctx.lineWidth = Math.max(2, (1 - t) * 7);
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r * 1.12, 0, Math.PI * 2);
      ctx.stroke();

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

      ctx.fillStyle = '#E07B1F';
      ctx.strokeStyle = '#181B12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -18, 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FFFCF2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -18);
      ctx.lineTo(-4, 0);
      ctx.moveTo(12, -18);
      ctx.lineTo(4, 0);
      ctx.stroke();

      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#181B12';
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

      // Drawn vector triangle arrow (no Unicode arrow glyph)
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

    // Miniature terrain silhouette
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

    // Camera viewport window highlight
    const vx1 = rx + (t.viewLeftX / state.worldWidth) * rw;
    const vx2 = rx + (t.viewRightX / state.worldWidth) * rw;
    const vw = Math.max(12, vx2 - vx1);
    ctx.fillStyle = this.dark ? 'rgba(243, 240, 222, 0.14)' : 'rgba(47, 51, 32, 0.12)';
    ctx.fillRect(vx1, ry + 2, vw, rh - 4);
    ctx.strokeStyle = this.dark ? '#F3F0DE' : '#2F3320';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx1 + 0.5, ry + 2.5, vw - 1, rh - 5);

    // Supply crate blips
    for (const c of state.crates) {
      const cx = rx + (c.x / state.worldWidth) * rw;
      const cy = ry + Math.max(4, Math.min(rh - 5, (c.y / state.worldHeight) * rh));
      ctx.fillStyle = c.kind === 'heal' ? '#35A856' : '#E07B1F';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }

    // Tank blips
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

/** Live riveted tin-toy workshop preview canvas for the Garage modal (eases to rest). */
export function drawWorkshopTank(
  ctx: CanvasRenderingContext2D,
  chassisId: TankRoyaleId,
  skinId: string,
  width: number,
  height: number,
  seconds: number,
  dark: boolean,
  reducedMotion: boolean
): void {
  const skin = getTankSkin(skinId);
  const chassis = getTankChassis(chassisId);

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Workshop backdrop (sunlit warm tin bench in light mode, warm lamp-lit olive bay in dark mode)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  if (dark) {
    bg.addColorStop(0, '#23281C');
    bg.addColorStop(0.68, '#2C3222');
    bg.addColorStop(1, '#1E2118');
  } else {
    bg.addColorStop(0, '#E6F1D8');
    bg.addColorStop(0.68, '#F4EED9');
    bg.addColorStop(1, '#E2D8B8');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle riveted wall seam line across backdrop
  const floorY = height * 0.72;
  ctx.strokeStyle = dark ? 'rgba(138, 142, 109, 0.35)' : 'rgba(125, 128, 96, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(width, floorY);
  ctx.stroke();

  // Workshop bench floor + stamped turntable plinth
  ctx.fillStyle = dark ? '#383E2B' : '#DFD5B5';
  ctx.fillRect(0, floorY, width, height - floorY);

  const cx = width * 0.5;
  const plinthW = Math.min(width * 0.72, 240);
  const plinthH = 26;
  ctx.fillStyle = dark ? '#2A2F21' : '#FFFCF2';
  ctx.strokeStyle = dark ? '#8A8E6D' : '#7D8060';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(cx, floorY + 8, plinthW * 0.5, plinthH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gentle roll-in and barrel salute that settles cleanly (0 motion when reducedMotion)
  const settle = reducedMotion ? 1 : Math.min(1, seconds / 1.1);
  const easeOut = 1 - Math.pow(1 - settle, 3);
  const driveOffset = reducedMotion ? 0 : (1 - easeOut) * -46;
  const barrelWave = reducedMotion
    ? -0.34
    : -0.32 - Math.sin(Math.min(seconds, 4.5) * 2.1) * 0.14 * Math.max(0, 1 - seconds / 4.5);
  const wheelPhase = reducedMotion ? 0 : seconds * 2.4;
  const scale = Math.min(width / 155, height / 95, 2.35);

  ctx.save();
  ctx.translate(cx + driveOffset, floorY + 5);
  ctx.scale(scale, scale);
  drawTankHullAndTurret(
    ctx,
    chassis.silhouette,
    skin,
    1,
    barrelWave,
    0,
    0,
    0,
    chassis.silhouette === 'nova',
    wheelPhase
  );
  ctx.restore();

  // Four workshop frame corner rivets
  ctx.fillStyle = dark ? '#8A8E6D' : '#7D8060';
  for (const [rx, ry] of [
    [10, 10],
    [width - 10, 10],
    [10, height - 10],
    [width - 10, height - 10],
  ] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Crisp inline SVG tank preview for Garage chassis cards, Menu, and 2P Duel cards */
export function renderTankPreviewSvg(chassisId: TankRoyaleId, skinId: string): string {
  const skin = getTankSkin(skinId);
  const chassis = getTankChassis(chassisId);
  const barrel =
    chassis.silhouette === 'volt'
      ? `<rect x="52" y="25" width="32" height="5" rx="2" fill="#2B3548" stroke="#181B12" stroke-width="2.2"/>
         <rect x="52" y="33" width="32" height="5" rx="2" fill="#2B3548" stroke="#181B12" stroke-width="2.2"/>
         <rect x="56" y="30" width="24" height="3" fill="#3CF4FF"/>`
      : chassis.silhouette === 'nova'
        ? `<rect x="50" y="23" width="34" height="12" rx="3" fill="${skin.bodyDark}" stroke="#181B12" stroke-width="2.4"/>
           <rect x="78" y="21" width="8" height="16" rx="2" fill="#FFD54F" stroke="#181B12" stroke-width="2.2"/>`
        : `<rect x="50" y="25" width="31" height="9" rx="3" fill="#424834" stroke="#181B12" stroke-width="2.4"/>
           <rect x="76" y="23" width="7" height="13" rx="2" fill="${skin.stripeColor}" stroke="#181B12" stroke-width="2.2"/>`;

  const turret =
    chassis.silhouette === 'frosty'
      ? `<polygon points="28,39 36,21 48,18 60,21 66,39" fill="${skin.turretColor}" stroke="#181B12" stroke-width="2.6"/>`
      : chassis.silhouette === 'nova'
        ? `<polygon points="24,40 31,20 63,20 70,40" fill="${skin.turretColor}" stroke="#181B12" stroke-width="2.6"/>
           <polygon points="39,20 37,11 44,15 47,8 50,15 57,11 55,20" fill="#FFD54F" stroke="#7A4700" stroke-width="1.8"/>`
        : `<path d="M 29 40 A 18 18 0 0 1 65 40 Z" fill="${skin.turretColor}" stroke="#181B12" stroke-width="2.6"/>`;

  return `
    <svg viewBox="0 0 100 68" class="tr-tank-svg" aria-hidden="true">
      <ellipse cx="47" cy="60" rx="33" ry="5" fill="rgba(24,27,18,0.22)"/>
      <g transform="rotate(-14 48 32)">${barrel}</g>
      ${turret}
      <circle cx="54" cy="31" r="4" fill="${skin.glowColor}"/>
      <polygon points="15,49 23,37 71,37 79,49" fill="${skin.bodyMain}" stroke="#181B12" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="24" y="41" width="46" height="4.2" rx="2" fill="${skin.stripeColor}"/>
      <circle cx="23" cy="45" r="1.4" fill="#181B12"/><circle cx="71" cy="45" r="1.4" fill="#181B12"/>
      <rect x="14" y="47" width="66" height="14" rx="7" fill="#2B2F22" stroke="#14170F" stroke-width="2.6"/>
      <circle cx="24" cy="54" r="4" fill="#8F9679"/>
      <circle cx="36" cy="54" r="4" fill="#8F9679"/>
      <circle cx="48" cy="54" r="4" fill="#8F9679"/>
      <circle cx="60" cy="54" r="4" fill="#8F9679"/>
      <circle cx="71" cy="54" r="4" fill="#8F9679"/>
    </svg>
  `;
}
