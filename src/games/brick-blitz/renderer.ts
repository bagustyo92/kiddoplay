import { getBallTrail, getPaddleSkin } from './cosmetics';
import { getSegmentTheme, hexToRgba, parseHexRgb, shiftHexHue } from './themes';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BALL_BASE_RADIUS,
  BRICK_ARMOR,
  BRICK_CORE_SHIELD,
  BRICK_EMPTY,
  BRICK_GLASS,
  BRICK_KEY_BOMB,
  BRICK_LOCKED_STEEL,
  BRICK_NORMAL,
  BRICK_REGEN,
  BRICK_STEEL,
  BRICK_SWITCH,
  BRICK_TNT,
  CELL_H,
  CELL_W,
  CODE_TO_ORB_KIND,
  DANGER_LINE_Y,
  GRID_CELL_COUNT,
  GRID_COLS,
  GRID_OFFSET_X,
  GRID_OFFSET_Y,
  PADDLE_HEIGHT,
  PADDLE_Y,
  TRAIL_HISTORY,
  type BallTrailDef,
  type BlitzRuntimeSnapshot,
  type BossRuntimeState,
  type BumperRuntimeState,
  type FluxLaneDef,
  type LevelBlueprint,
  type OrbKind,
  type PaddleSkinDef,
  type PortalPairDef,
  type SegmentTheme,
  type ShutterRuntimeState,
  type SplitGateDef,
  type VictoryAnimState,
  type VortexDef,
  type WedgeDef,
} from './types';
import { renderSegmentVictoryOverlay } from './victories';

const STAMP_SIZE = 32;
const HALF_STAMP = STAMP_SIZE / 2;

interface BallStampSet {
  normal: HTMLCanvasElement;
  gold: HTMLCanvasElement;
  solar: HTMLCanvasElement;
  nova: HTMLCanvasElement;
  fire: HTMLCanvasElement;
  mega: HTMLCanvasElement;
}

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, width);
  c.height = Math.max(1, height);
  return c;
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawChamferRect(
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

function unpackColorRgba(val: number, theme: SegmentTheme, alphaMult: number): string {
  const clampedAlpha = alphaMult < 0 ? 0 : alphaMult > 1 ? 1 : alphaMult;
  if (val <= 7) {
    const palette = [
      theme.primary,
      theme.brickColors[1],
      theme.secondary,
      theme.accent,
      '#FFFFFF',
      '#FF5A36',
      '#4CC9F0',
      theme.steelEdge,
    ];
    return hexToRgba(palette[val] ?? theme.primary, clampedAlpha);
  }
  const r = (val >>> 24) & 0xff;
  const g = (val >>> 16) & 0xff;
  const b = (val >>> 8) & 0xff;
  const a = ((val & 0xff) / 255) * clampedAlpha;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  if (factor >= 1) {
    const t = Math.min(1, factor - 1);
    return `rgb(${clampByte(r + (255 - r) * t)}, ${clampByte(g + (255 - g) * t)}, ${clampByte(b + (255 - b) * t)})`;
  }
  return `rgb(${clampByte(r * factor)}, ${clampByte(g * factor)}, ${clampByte(b * factor)})`;
}

// ============================================================================
// Pre-Baked 32x32 Sprite Stamps (Zero Per-Frame Canvas Blur)
// ============================================================================

function bakeSingleBallStamp(
  coreColor: string,
  rimColor: string,
  haloColor: string,
  ringAccent?: string
): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(STAMP_SIZE, STAMP_SIZE);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const halo = ctx.createRadialGradient(HALF_STAMP, HALF_STAMP, 4, HALF_STAMP, HALF_STAMP, 15.5);
  halo.addColorStop(0, hexToRgba(haloColor, 0.52));
  halo.addColorStop(0.55, hexToRgba(haloColor, 0.16));
  halo.addColorStop(1, hexToRgba(haloColor, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, STAMP_SIZE, STAMP_SIZE);

  // Crisp dark toy-arcade outline ring so white/gold balls pop on every bright arena
  ctx.beginPath();
  ctx.arc(HALF_STAMP, HALF_STAMP, 9.2, 0, Math.PI * 2);
  ctx.fillStyle = '#142334';
  ctx.fill();

  // Outer rim sphere
  ctx.beginPath();
  ctx.arc(HALF_STAMP, HALF_STAMP, 7.9, 0, Math.PI * 2);
  ctx.fillStyle = rimColor;
  ctx.fill();

  // Bright core body
  ctx.beginPath();
  ctx.arc(HALF_STAMP, HALF_STAMP, 6.4, 0, Math.PI * 2);
  ctx.fillStyle = coreColor;
  ctx.fill();

  // Crisp top-left specular gleam
  ctx.beginPath();
  ctx.arc(HALF_STAMP - 2.2, HALF_STAMP - 2.3, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();

  if (ringAccent) {
    ctx.beginPath();
    ctx.arc(HALF_STAMP, HALF_STAMP, 10.6, 0, Math.PI * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = hexToRgba(ringAccent, 0.85);
    ctx.stroke();
  }

  return canvas;
}

function bakeBallStampSet(trail: BallTrailDef): BallStampSet {
  return {
    normal: bakeSingleBallStamp(trail.headColor, trail.tailColor, trail.tailColor),
    gold: bakeSingleBallStamp('#FFF9DB', '#F5C518', '#F5C518', '#FFF3B0'),
    solar: bakeSingleBallStamp('#FFF3D6', '#FF9F1C', '#FF7B29', '#FFD166'),
    nova: bakeSingleBallStamp('#FFFFFF', '#FFB703', '#E63946', '#FFB703'),
    fire: bakeSingleBallStamp('#FFF1C1', '#FF5A36', '#FF4D2E', '#FFD166'),
    mega: bakeSingleBallStamp('#F7D060', '#C85A32', '#F7D060', '#FFF1C1'),
  };
}

function bakeOrbStamp(kind: OrbKind): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(STAMP_SIZE, STAMP_SIZE);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cx = HALF_STAMP;
  const cy = HALF_STAMP;

  const drawHalo = (hex: string, alpha = 0.34) => {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 15.8);
    grad.addColorStop(0, hexToRgba(hex, alpha));
    grad.addColorStop(1, hexToRgba(hex, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAMP_SIZE, STAMP_SIZE);
  };

  ctx.lineJoin = 'miter';
  ctx.lineCap = 'square';

  switch (kind) {
    case 'plus3': {
      drawHalo('#3BC9DB');
      drawPolygon(ctx, cx, cy, 11.5, 6, -Math.PI / 2);
      ctx.fillStyle = '#0D2C36';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#3BC9DB';
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 6.5, cy);
      ctx.lineTo(cx - 1.5, cy);
      ctx.moveTo(cx - 4, cy - 2.5);
      ctx.lineTo(cx - 4, cy + 2.5);
      ctx.stroke();
      // Crisp "3"
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy - 3.5);
      ctx.lineTo(cx + 5.5, cy - 3.5);
      ctx.lineTo(cx + 3, cy);
      ctx.lineTo(cx + 5.5, cy);
      ctx.lineTo(cx + 5.5, cy + 3.5);
      ctx.lineTo(cx + 1, cy + 3.5);
      ctx.stroke();
      break;
    }
    case 'mul3': {
      drawHalo('#69DB7C');
      drawPolygon(ctx, cx, cy, 12.2, 4, 0);
      ctx.fillStyle = '#132B18';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#69DB7C';
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 2.5);
      ctx.lineTo(cx - 1.5, cy + 2.5);
      ctx.moveTo(cx - 1.5, cy - 2.5);
      ctx.lineTo(cx - 5.5, cy + 2.5);
      ctx.moveTo(cx + 1, cy - 3.2);
      ctx.lineTo(cx + 5.2, cy - 3.2);
      ctx.lineTo(cx + 2.8, cy);
      ctx.lineTo(cx + 5.2, cy);
      ctx.lineTo(cx + 5.2, cy + 3.2);
      ctx.lineTo(cx + 1, cy + 3.2);
      ctx.stroke();
      break;
    }
    case 'wide': {
      drawHalo('#40C057');
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 7.5);
      ctx.lineTo(cx + 8, cy - 7.5);
      ctx.lineTo(cx + 13, cy);
      ctx.lineTo(cx + 8, cy + 7.5);
      ctx.lineTo(cx - 8, cy + 7.5);
      ctx.lineTo(cx - 13, cy);
      ctx.closePath();
      ctx.fillStyle = '#102C20';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#40C057';
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 3.5);
      ctx.lineTo(cx - 8, cy);
      ctx.lineTo(cx - 4, cy + 3.5);
      ctx.moveTo(cx + 4, cy - 3.5);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx + 4, cy + 3.5);
      ctx.moveTo(cx - 6.5, cy);
      ctx.lineTo(cx + 6.5, cy);
      ctx.stroke();
      break;
    }
    case 'fire': {
      drawHalo('#FF6B4A');
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx + 9.5, cy - 2);
      ctx.lineTo(cx + 7, cy + 10);
      ctx.lineTo(cx, cy + 12.5);
      ctx.lineTo(cx - 7, cy + 10);
      ctx.lineTo(cx - 9.5, cy - 2);
      ctx.closePath();
      ctx.fillStyle = '#36140D';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FF6B4A';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6.5);
      ctx.lineTo(cx + 5, cy + 1);
      ctx.lineTo(cx + 2.5, cy + 7);
      ctx.lineTo(cx, cy + 4.5);
      ctx.lineTo(cx - 2.5, cy + 7);
      ctx.lineTo(cx - 5, cy + 1);
      ctx.closePath();
      ctx.fillStyle = '#FFD166';
      ctx.fill();
      break;
    }
    case 'laser': {
      drawHalo('#2EC4B6');
      drawChamferRect(ctx, cx - 10.5, cy - 10.5, 21, 21, 4.5);
      ctx.fillStyle = '#10292B';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#2EC4B6';
      ctx.stroke();
      ctx.fillStyle = '#FF9F1C';
      ctx.fillRect(cx - 5.5, cy - 4, 3, 10);
      ctx.fillRect(cx + 2.5, cy - 4, 3, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 5.5, cy - 6.5, 3, 2.5);
      ctx.fillRect(cx + 2.5, cy - 6.5, 3, 2.5);
      break;
    }
    case 'mega': {
      drawHalo('#F7D060');
      drawPolygon(ctx, cx, cy, 12, 8, Math.PI / 8);
      ctx.fillStyle = '#2E220D';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#F7D060';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#C85A32';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFF1C1';
      ctx.stroke();
      break;
    }
    case 'mul5': {
      drawHalo('#FFB703', 0.44);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 12.8 : 7.8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#332308';
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = '#FFB703';
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 2.5);
      ctx.lineTo(cx - 1.5, cy + 2.5);
      ctx.moveTo(cx - 1.5, cy - 2.5);
      ctx.lineTo(cx - 5.5, cy + 2.5);
      ctx.moveTo(cx + 5.2, cy - 3.2);
      ctx.lineTo(cx + 1.2, cy - 3.2);
      ctx.lineTo(cx + 1.2, cy);
      ctx.lineTo(cx + 5, cy);
      ctx.lineTo(cx + 5, cy + 3.2);
      ctx.lineTo(cx + 1, cy + 3.2);
      ctx.stroke();
      break;
    }
    case 'heart': {
      drawHalo('#FF6B8B');
      drawPolygon(ctx, cx, cy, 11.5, 6, -Math.PI / 2);
      ctx.fillStyle = '#33111A';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FF6B8B';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + 6.5);
      ctx.lineTo(cx - 6, cy + 0.5);
      ctx.lineTo(cx - 6, cy - 2.5);
      ctx.lineTo(cx - 3.5, cy - 5);
      ctx.lineTo(cx - 1.2, cy - 5);
      ctx.lineTo(cx, cy - 3.2);
      ctx.lineTo(cx + 1.2, cy - 5);
      ctx.lineTo(cx + 3.5, cy - 5);
      ctx.lineTo(cx + 6, cy - 2.5);
      ctx.lineTo(cx + 6, cy + 0.5);
      ctx.closePath();
      ctx.fillStyle = '#FF8FA3';
      ctx.fill();
      break;
    }
    case 'shrink': {
      drawHalo('#FF5A36', 0.36);
      drawPolygon(ctx, cx, cy, 12, 8, Math.PI / 8);
      ctx.fillStyle = '#33110D';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FF5A36';
      ctx.stroke();
      ctx.strokeStyle = '#FFF1C1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 3.5);
      ctx.lineTo(cx - 3, cy);
      ctx.lineTo(cx - 7, cy + 3.5);
      ctx.moveTo(cx + 7, cy - 3.5);
      ctx.lineTo(cx + 3, cy);
      ctx.lineTo(cx + 7, cy + 3.5);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.stroke();
      break;
    }
    case 'fast': {
      drawHalo('#FF4D4F', 0.36);
      drawPolygon(ctx, cx, cy, 12, 8, Math.PI / 8);
      ctx.fillStyle = '#360D15';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FF4D4F';
      ctx.stroke();
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.moveTo(cx - 6.5, cy - 4.5);
      ctx.lineTo(cx - 0.5, cy);
      ctx.lineTo(cx - 6.5, cy + 4.5);
      ctx.lineTo(cx - 4.2, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, cy - 4.5);
      ctx.lineTo(cx + 6.5, cy);
      ctx.lineTo(cx + 0.5, cy + 4.5);
      ctx.lineTo(cx + 2.8, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'halve': {
      drawHalo('#FF4D4F', 0.36);
      drawPolygon(ctx, cx, cy, 12, 8, Math.PI / 8);
      ctx.fillStyle = '#330F0F';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FF4D4F';
      ctx.stroke();
      ctx.strokeStyle = '#FFB703';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 4.5);
      ctx.lineTo(cx - 0.5, cy - 4.5);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx + 1.5, cy - 3.2);
      ctx.lineTo(cx + 6, cy - 3.2);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx + 1.5, cy);
      ctx.lineTo(cx + 1.5, cy + 3.5);
      ctx.lineTo(cx + 6.2, cy + 3.5);
      ctx.stroke();
      break;
    }
  }

  return canvas;
}

// ============================================================================
// Shared Paddle Chassis Renderer (Live Playfield + Armory Live Preview)
// ============================================================================

interface PaddleRenderOpts {
  wideActive?: boolean;
  shrinkActive?: boolean;
  laserActive?: boolean;
  hitFlash?: number;
}

function drawPaddleChassis(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  skin: PaddleSkinDef,
  opts: PaddleRenderOpts = {}
): void {
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const x = cx - halfW;
  const y = cy - halfH;

  ctx.save();

  // Active wide wing extensions
  if (opts.wideActive) {
    ctx.fillStyle = 'rgba(64, 192, 87, 0.35)';
    ctx.fillRect(x - 5, y + 2, 5, height - 4);
    ctx.fillRect(x + width, y + 2, 5, height - 4);
  }

  // Distinct outer chassis silhouette per skin style
  switch (skin.chassisStyle) {
    case 'prism': {
      ctx.beginPath();
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + width - 7, y);
      ctx.lineTo(x + width, y + halfH);
      ctx.lineTo(x + width - 5, y + height);
      ctx.lineTo(x + 5, y + height);
      ctx.lineTo(x, y + halfH);
      ctx.closePath();
      break;
    }
    case 'bumper': {
      drawChamferRect(ctx, x, y, width, height, 4.5);
      break;
    }
    case 'heavy': {
      ctx.beginPath();
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + width - 3, y);
      ctx.lineTo(x + width, y + 3);
      ctx.lineTo(x + width - 2, y + height);
      ctx.lineTo(x + 2, y + height);
      ctx.lineTo(x, y + 3);
      ctx.closePath();
      break;
    }
    case 'imperial': {
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.lineTo(cx - 8, y);
      ctx.lineTo(cx, y - 2);
      ctx.lineTo(cx + 8, y);
      ctx.lineTo(x + width - 6, y);
      ctx.lineTo(x + width, y + halfH);
      ctx.lineTo(x + width - 6, y + height);
      ctx.lineTo(x + 6, y + height);
      ctx.lineTo(x, y + halfH);
      ctx.closePath();
      break;
    }
    default: {
      drawChamferRect(ctx, x, y, width, height, 3.6);
      break;
    }
  }

  ctx.fillStyle = skin.bodyFill;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = opts.hitFlash && opts.hitFlash > 0.02 ? '#FFFFFF' : skin.edgeStroke;
  ctx.stroke();

  // Top highlight bevel for tactile depth
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(x + 6, y + 1, Math.max(0, width - 12), 2.2);

  // Recessed dark core channel
  const innerW = Math.max(12, width * 0.56);
  ctx.fillStyle = 'rgba(11, 14, 18, 0.72)';
  ctx.fillRect(cx - innerW * 0.5, cy - 2.3, innerW, 4.6);

  // Style-specific machined chassis accents
  ctx.fillStyle = skin.coreAccent;
  switch (skin.chassisStyle) {
    case 'riveted': {
      ctx.fillRect(cx - 9, cy - 1.8, 18, 3.6);
      ctx.fillStyle = skin.edgeStroke;
      ctx.fillRect(x + 6, cy - 1.2, 2.4, 2.4);
      ctx.fillRect(x + width - 8.4, cy - 1.2, 2.4, 2.4);
      break;
    }
    case 'bumper': {
      ctx.beginPath();
      ctx.arc(x + 6, cy, 3.2, 0, Math.PI * 2);
      ctx.arc(x + width - 6, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.edgeStroke;
      ctx.fillRect(cx - 10, cy - 1.5, 20, 3);
      break;
    }
    case 'fortress': {
      ctx.fillRect(cx - 13, cy - 1.8, 7, 3.6);
      ctx.fillRect(cx + 6, cy - 1.8, 7, 3.6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 2, cy - 1.8, 4, 3.6);
      break;
    }
    case 'ringed': {
      ctx.strokeStyle = skin.coreAccent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx - 12, cy, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(cx - 4, cy - 1.5, 8, 3);
      break;
    }
    case 'prism': {
      drawPolygon(ctx, cx, cy, 4, 4, 0);
      ctx.fill();
      ctx.fillRect(cx - 16, cy - 1, 8, 2);
      ctx.fillRect(cx + 8, cy - 1, 8, 2);
      break;
    }
    case 'heavy': {
      ctx.fillRect(cx - 14, cy - 2, 28, 4);
      ctx.fillStyle = skin.edgeStroke;
      ctx.fillRect(x + 3, y + 1, 3, height - 2);
      ctx.fillRect(x + width - 6, y + 1, 3, height - 2);
      break;
    }
    case 'imperial': {
      drawPolygon(ctx, cx, cy, 4.2, 4, 0);
      ctx.fill();
      ctx.fillStyle = skin.edgeStroke;
      ctx.fillRect(cx - 18, cy - 1.4, 10, 2.8);
      ctx.fillRect(cx + 8, cy - 1.4, 10, 2.8);
      break;
    }
    default: {
      const accentW = Math.max(10, width * 0.26);
      ctx.fillRect(cx - accentW * 0.5, cy - 1.7, accentW, 3.4);
      break;
    }
  }

  // Debuff shrink clamps
  if (opts.shrinkActive) {
    ctx.strokeStyle = '#FF5A36';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 1);
    ctx.lineTo(x + 4, cy);
    ctx.lineTo(x - 2, y + height + 1);
    ctx.moveTo(x + width + 2, y - 1);
    ctx.lineTo(x + width - 4, cy);
    ctx.lineTo(x + width + 2, y + height + 1);
    ctx.stroke();
  }

  // Twin mounted laser turrets when Laser power-up active
  if (opts.laserActive) {
    ctx.fillStyle = '#FF9F1C';
    ctx.fillRect(x + 6, y - 5, 3.5, 5);
    ctx.fillRect(x + width - 9.5, y - 5, 3.5, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 6.75, y - 6.5, 2, 2);
    ctx.fillRect(x + width - 8.75, y - 6.5, 2, 2);
  }

  // Brief impact rim flash on paddle rebound
  if (opts.hitFlash && opts.hitFlash > 0.02) {
    ctx.fillStyle = hexToRgba('#FFFFFF', Math.min(0.85, opts.hitFlash * 2.5));
    ctx.fillRect(x + 4, y - 1, Math.max(0, width - 8), 2.8);
  }

  ctx.restore();
}

// ============================================================================
// Brick Cell Renderer (Drawn to Offscreen Dirty-Rect Cache Canvas)
// ============================================================================

function drawBrickCell(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  kind: number,
  hp: number,
  maxHp: number,
  colorIdx: number,
  theme: SegmentTheme
): void {
  const x = GRID_OFFSET_X + col * CELL_W;
  const y = GRID_OFFSET_Y + row * CELL_H;
  const bx = x + 0.5;
  const by = y + 0.5;
  const bw = CELL_W - 1;
  const bh = CELL_H - 1;

  if (kind === BRICK_EMPTY) return;

  switch (kind) {
    case BRICK_STEEL: {
      ctx.fillStyle = theme.steelFill;
      ctx.fillRect(bx, by, bw, bh);
      // Top-left bevel
      ctx.fillStyle = theme.steelEdge;
      ctx.fillRect(bx, by, bw, 1.5);
      ctx.fillRect(bx, by, 1.5, bh);
      // Bottom-right recess
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(bx, by + bh - 1.5, bw, 1.5);
      ctx.fillRect(bx + bw - 1.5, by, 1.5, bh);
      // Diagonal metallic sheen & 4 corner rivets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + 2.5, by + bh - 2.5);
      ctx.lineTo(bx + bw - 2.5, by + 2.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(11, 14, 18, 0.72)';
      ctx.fillRect(bx + 2, by + 2, 1.2, 1.2);
      ctx.fillRect(bx + bw - 3.2, by + 2, 1.2, 1.2);
      ctx.fillRect(bx + 2, by + bh - 3.2, 1.2, 1.2);
      ctx.fillRect(bx + bw - 3.2, by + bh - 3.2, 1.2, 1.2);
      break;
    }

    case BRICK_KEY_BOMB: {
      ctx.fillStyle = '#F5C518';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#FFF3B0';
      ctx.fillRect(bx, by, bw, 1.6);
      ctx.fillRect(bx, by, 1.6, bh);
      ctx.fillStyle = '#B8860B';
      ctx.fillRect(bx, by + bh - 1.6, bw, 1.6);
      ctx.fillRect(bx + bw - 1.6, by, 1.6, bh);
      // Centered dark diamond keyhole cutout + white pinpoint core
      const mx = bx + bw * 0.5;
      const my = by + bh * 0.5;
      drawPolygon(ctx, mx, my, 3.2, 4, 0);
      ctx.fillStyle = '#141B21';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx - 0.8, my - 0.8, 1.6, 1.6);
      break;
    }

    case BRICK_TNT: {
      ctx.fillStyle = '#D95D39';
      ctx.fillRect(bx, by, bw, bh);
      // Hazard stripes
      ctx.fillStyle = '#8F1D14';
      ctx.fillRect(bx + 1, by + 1, bw - 2, 2);
      ctx.fillRect(bx + 1, by + bh - 3, bw - 2, 2);
      // Crisp bright caution cross
      const mx = bx + bw * 0.5;
      const my = by + bh * 0.5;
      ctx.strokeStyle = '#FFF1C1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mx - 2.6, my - 2.2);
      ctx.lineTo(mx + 2.6, my + 2.2);
      ctx.moveTo(mx + 2.6, my - 2.2);
      ctx.lineTo(mx - 2.6, my + 2.2);
      ctx.stroke();
      break;
    }

    case BRICK_GLASS: {
      ctx.fillStyle = 'rgba(184, 242, 230, 0.34)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.82)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      // Crystalline diagonal facet gleam
      ctx.beginPath();
      ctx.moveTo(bx + 2, by + bh - 2);
      ctx.lineTo(bx + bw - 3, by + 2);
      ctx.moveTo(bx + 5.5, by + bh - 2);
      ctx.lineTo(bx + bw - 1.5, by + 4.5);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.stroke();
      break;
    }

    case BRICK_REGEN: {
      const ratio = maxHp > 0 ? hp / maxHp : 1;
      ctx.fillStyle = ratio < 1 ? shadeHex(theme.primary, 0.65) : theme.primary;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);
      // Pulsing geometric plus-diamond regen core
      const mx = bx + bw * 0.5;
      const my = by + bh * 0.5;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx - 2.5, my - 0.8, 5, 1.6);
      ctx.fillRect(mx - 0.8, my - 2.5, 1.6, 5);
      break;
    }

    case BRICK_SWITCH: {
      ctx.fillStyle = '#1D334A';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);
      // 4-point star switch emblem
      const mx = bx + bw * 0.5;
      const my = by + bh * 0.5;
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.moveTo(mx, my - 3.4);
      ctx.lineTo(mx + 1.2, my - 1.1);
      ctx.lineTo(mx + 3.6, my);
      ctx.lineTo(mx + 1.2, my + 1.1);
      ctx.lineTo(mx, my + 3.4);
      ctx.lineTo(mx - 1.2, my + 1.1);
      ctx.lineTo(mx - 3.6, my);
      ctx.lineTo(mx - 1.2, my - 1.1);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case BRICK_LOCKED_STEEL: {
      ctx.fillStyle = shadeHex(theme.steelFill, 0.82);
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = theme.steelEdge;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      // Horizontal amber lock bar + padlock clasp
      ctx.fillStyle = theme.accent;
      ctx.fillRect(bx + 1, by + bh * 0.5 - 1, bw - 2, 2);
      ctx.fillStyle = '#0D1114';
      ctx.fillRect(bx + bw * 0.5 - 1.8, by + bh * 0.5 - 2.2, 3.6, 4.4);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(bx + bw * 0.5 - 0.8, by + bh * 0.5 - 1.1, 1.6, 2.2);
      break;
    }

    case BRICK_CORE_SHIELD: {
      const dmgRatio = maxHp > 0 ? hp / maxHp : 1;
      ctx.fillStyle = shadeHex(theme.secondary, 0.72 + 0.28 * dmgRatio);
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(bx + 2, by + bh * 0.5 - 0.8, bw - 4, 1.6);
      if (hp < maxHp) {
        drawCrackLines(ctx, bx, by, bw, bh, maxHp - hp);
      }
      break;
    }

    case BRICK_ARMOR: {
      const base = theme.brickColors[colorIdx % 4] ?? theme.secondary;
      ctx.fillStyle = base;
      ctx.fillRect(bx, by, bw, bh);
      // Metallic left/right armor end-caps
      ctx.fillStyle = theme.steelEdge;
      ctx.fillRect(bx, by, 2, bh);
      ctx.fillRect(bx + bw - 2, by, 2, bh);
      ctx.fillStyle = shadeHex(base, 1.25);
      ctx.fillRect(bx + 2, by, bw - 4, 1.4);
      ctx.fillStyle = shadeHex(base, 0.62);
      ctx.fillRect(bx + 2, by + bh - 1.4, bw - 4, 1.4);
      if (hp < maxHp) {
        drawCrackLines(ctx, bx, by, bw, bh, maxHp - hp);
      } else if (maxHp >= 3) {
        // Subtle armor rivets for intact heavy blocks
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(bx + bw * 0.5 - 1.6, by + bh * 0.5 - 0.7, 1.2, 1.4);
        ctx.fillRect(bx + bw * 0.5 + 0.5, by + bh * 0.5 - 0.7, 1.2, 1.4);
      }
      break;
    }

    case BRICK_NORMAL:
    default: {
      const base = theme.brickColors[colorIdx % 4] ?? theme.primary;
      ctx.fillStyle = base;
      ctx.fillRect(bx, by, bw, bh);
      // Crisp top/left bevel highlight
      ctx.fillStyle = shadeHex(base, 1.28);
      ctx.fillRect(bx, by, bw, 1.5);
      ctx.fillRect(bx, by, 1.5, bh);
      // Bottom/right tactile shadow
      ctx.fillStyle = shadeHex(base, 0.65);
      ctx.fillRect(bx, by + bh - 1.5, bw, 1.5);
      ctx.fillRect(bx + bw - 1.5, by, 1.5, bh);
      if (hp < maxHp) {
        drawCrackLines(ctx, bx, by, bw, bh, maxHp - hp);
      }
      break;
    }
  }
}

function drawCrackLines(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  damageTaken: number
): void {
  ctx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.32, by + 1);
  ctx.lineTo(bx + bw * 0.48, by + bh * 0.52);
  ctx.lineTo(bx + bw * 0.36, by + bh - 1);
  if (damageTaken >= 2) {
    ctx.moveTo(bx + bw * 0.48, by + bh * 0.52);
    ctx.lineTo(bx + bw * 0.78, by + bh * 0.32);
    ctx.moveTo(bx + bw * 0.62, by + bh - 1);
    ctx.lineTo(bx + bw * 0.52, by + bh * 0.62);
  }
  ctx.stroke();
}

// ============================================================================
// BrickBlitzRenderer
// ============================================================================

export class BrickBlitzRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly brickCanvas: HTMLCanvasElement;
  private readonly brickCtx: CanvasRenderingContext2D | null;

  private cssWidth = ARENA_WIDTH;
  private cssHeight = ARENA_HEIGHT;
  private dpr = 1;
  private reducedMotion = false;

  private paddleSkin: PaddleSkinDef = getPaddleSkin('vault-terracotta');
  private ballTrail: BallTrailDef = getBallTrail('kinetic-white');
  private ballStamps: BallStampSet;
  private orbStamps: HTMLCanvasElement[];

  private currentLevel: LevelBlueprint | null = null;
  private currentTheme: SegmentTheme = getSegmentTheme(0);
  private shiftedBackdropColor = getSegmentTheme(0).backdropTint;
  private needsFullBrickRedraw = true;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    this.brickCanvas = createOffscreenCanvas(
      Math.round(ARENA_WIDTH * this.dpr),
      Math.round(ARENA_HEIGHT * this.dpr)
    );
    this.brickCtx = this.brickCanvas.getContext('2d');
    if (this.brickCtx) {
      this.brickCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    this.ballStamps = bakeBallStampSet(this.ballTrail);
    this.orbStamps = CODE_TO_ORB_KIND.map((kind) => bakeOrbStamp(kind));
  }

  resize(cssWidth: number, cssHeight: number): void {
    const safeW = Math.max(1, cssWidth);
    const safeH = Math.max(1, cssHeight);
    const nextDpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    this.cssWidth = safeW;
    this.cssHeight = safeH;
    this.canvas.width = Math.max(1, Math.round(safeW * nextDpr));
    this.canvas.height = Math.max(1, Math.round(safeH * nextDpr));

    if (nextDpr !== this.dpr) {
      this.dpr = nextDpr;
      this.brickCanvas.width = Math.max(1, Math.round(ARENA_WIDTH * this.dpr));
      this.brickCanvas.height = Math.max(1, Math.round(ARENA_HEIGHT * this.dpr));
      if (this.brickCtx) {
        this.brickCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
      this.needsFullBrickRedraw = true;
    }
  }

  setCosmetics(paddleSkinId: string, ballTrailId: string): void {
    this.paddleSkin = getPaddleSkin(paddleSkinId);
    const nextTrail = getBallTrail(ballTrailId);
    if (nextTrail.id !== this.ballTrail.id) {
      this.ballTrail = nextTrail;
      this.ballStamps = bakeBallStampSet(this.ballTrail);
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  prepareLevel(level: LevelBlueprint): void {
    this.currentLevel = level;
    this.currentTheme = getSegmentTheme(level.segmentIndex);
    this.shiftedBackdropColor = shiftHexHue(
      this.currentTheme.backdropTint,
      level.ambience.hueShiftDeg,
      (level.ambience.ambientEnergy - 0.85) * 0.08
    );

    // Ensure sprite stamps are baked for current cosmetics & all 11 orbs
    if (this.orbStamps.length !== CODE_TO_ORB_KIND.length) {
      this.orbStamps = CODE_TO_ORB_KIND.map((kind) => bakeOrbStamp(kind));
    }

    if (this.brickCtx) {
      this.brickCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.brickCtx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    }
    this.needsFullBrickRedraw = true;
  }

  render(
    snapshot: BlitzRuntimeSnapshot,
    aimPoints: ReadonlyArray<{ x: number; y: number }>,
    victoryAnim: VictoryAnimState | null,
    timeSec: number,
    onDirtyFlushed?: () => void
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    if (!this.currentLevel || this.currentLevel.id !== snapshot.level.id) {
      this.prepareLevel(snapshot.level);
    }

    const theme = this.currentTheme;
    const scaleX = this.cssWidth / ARENA_WIDTH;
    const scaleY = this.cssHeight / ARENA_HEIGHT;

    let shakeX = 0;
    let shakeY = 0;
    if (!this.reducedMotion && snapshot.shakeIntensity > 0.05) {
      const mag = Math.min(6, snapshot.shakeIntensity);
      shakeX = Math.sin(timeSec * 68) * mag;
      shakeY = Math.cos(timeSec * 79) * mag * 0.75;
    }

    ctx.save();
    ctx.setTransform(
      this.dpr * scaleX,
      0,
      0,
      this.dpr * scaleY,
      shakeX * this.dpr * scaleX,
      shakeY * this.dpr * scaleY
    );

    // 1. Deep playfield ground + evolving segment/level ambience backdrop
    ctx.fillStyle = theme.ground;
    ctx.fillRect(-8, -8, ARENA_WIDTH + 16, ARENA_HEIGHT + 16);
    this.renderAmbienceBackdrop(ctx, snapshot.level, theme, timeSec);

    // 2. Architectural chamfered vault frame
    this.renderArenaFrame(ctx, snapshot, theme, timeSec);

    // 3. Lower-layer arena mechanics (Flux lanes, Vortexes, Danger Line)
    this.renderFluxLanes(ctx, snapshot.level.fluxLanes, theme, timeSec);
    this.renderVortexes(ctx, snapshot.level.vortexes, theme, timeSec);
    if (
      snapshot.level.descendStepSec !== undefined ||
      snapshot.brickOffsetY > 0 ||
      snapshot.boss?.blueprint.descendSpeed
    ) {
      this.renderDangerLine(ctx, snapshot, timeSec);
    }

    // 4. Sync offscreen dirty-rect brick cache and blit in 1 drawImage
    this.syncBrickCache(snapshot, theme, onDirtyFlushed);
    ctx.drawImage(
      this.brickCanvas,
      0,
      0,
      this.brickCanvas.width,
      this.brickCanvas.height,
      0,
      snapshot.brickOffsetY,
      ARENA_WIDTH,
      ARENA_HEIGHT
    );

    // 5. Dynamic arena features (Wedges, Split Gates, Portals, Bumpers, Shutters, Boss)
    this.renderWedges(ctx, snapshot.level.wedges, theme);
    this.renderSplitGates(ctx, snapshot.level.splitGates, theme, timeSec);
    this.renderPortals(ctx, snapshot.level.portals, theme, timeSec);
    this.renderBumpers(ctx, snapshot.bumpers, theme);
    this.renderShutters(ctx, snapshot.shutters, theme);
    if (snapshot.boss) {
      this.renderBoss(ctx, snapshot.boss, theme, timeSec);
    }

    // 6. Aim guide before launch
    if (snapshot.phase === 'aiming' && aimPoints.length >= 2) {
      this.renderAimGuide(ctx, aimPoints, theme, timeSec);
    }

    // 7. Shockwaves, Lasers, Boss Shots, and Pre-Baked Orbs
    this.renderShockwaves(ctx, snapshot, theme);
    this.renderLasers(ctx, snapshot, theme);
    this.renderBossShots(ctx, snapshot, timeSec);
    this.renderOrbs(ctx, snapshot, timeSec);

    // 8. Chamfered Paddle Chassis
    drawPaddleChassis(
      ctx,
      snapshot.paddleX,
      PADDLE_Y,
      snapshot.paddleWidth,
      PADDLE_HEIGHT,
      this.paddleSkin,
      {
        wideActive: snapshot.wideSec > 0,
        shrinkActive: snapshot.shrinkSec > 0,
        laserActive: snapshot.laserSec > 0,
        hitFlash: snapshot.paddleHitFlash,
      }
    );

    // Pending launch ball indicator when aiming with 0 active balls in pool
    if (snapshot.phase === 'aiming' && snapshot.balls.count === 0) {
      const count = Math.max(1, Math.min(3, snapshot.pendingLaunchBalls));
      const drawSize = BALL_BASE_RADIUS * 4;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) * 0.5) * 11;
        const bx = Math.round(snapshot.paddleX + offset - drawSize * 0.5);
        const by = Math.round(PADDLE_Y - PADDLE_HEIGHT * 0.5 - BALL_BASE_RADIUS - 2 - drawSize * 0.5);
        ctx.drawImage(this.ballStamps.normal, bx, by, drawSize, drawSize);
      }
    }

    // 9. Adaptive-LOD Ball Trails + Pre-Baked Ball Sprite Stamps
    this.renderBallsAndTrails(ctx, snapshot);

    // 10. Particles & Floating Score Popups
    this.renderParticles(ctx, snapshot, theme);
    this.renderPopups(ctx, snapshot);

    // 11. Segment-specific Canvas Victory Choreography Overlay
    if (victoryAnim) {
      renderSegmentVictoryOverlay(ctx, victoryAnim, theme, ARENA_WIDTH, ARENA_HEIGHT);
    }

    ctx.restore();
  }

  dispose(): void {
    this.brickCanvas.width = 1;
    this.brickCanvas.height = 1;
    this.orbStamps = [];
    this.currentLevel = null;
  }

  // --------------------------------------------------------------------------
  // Offscreen Brick Dirty-Rect Cache
  // --------------------------------------------------------------------------

  private syncBrickCache(
    snapshot: BlitzRuntimeSnapshot,
    theme: SegmentTheme,
    onDirtyFlushed?: () => void
  ): void {
    const bctx = this.brickCtx;
    if (!bctx) return;

    if (this.needsFullBrickRedraw || snapshot.fullBrickRedraw) {
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      bctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      for (let idx = 0; idx < GRID_CELL_COUNT; idx++) {
        const kind = snapshot.brickKind[idx];
        if (kind === BRICK_EMPTY) continue;
        const col = idx % GRID_COLS;
        const row = (idx / GRID_COLS) | 0;
        drawBrickCell(
          bctx,
          col,
          row,
          kind,
          snapshot.brickHp[idx],
          snapshot.brickMaxHp[idx],
          snapshot.brickColorIdx[idx],
          theme
        );
      }
      this.needsFullBrickRedraw = false;
      onDirtyFlushed?.();
      return;
    }

    if (snapshot.dirtyBrickCount > 0) {
      bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const count = Math.min(snapshot.dirtyBrickCount, snapshot.dirtyBrickCells.length);
      for (let i = 0; i < count; i++) {
        const idx = snapshot.dirtyBrickCells[i];
        if (idx >= GRID_CELL_COUNT) continue;
        const col = idx % GRID_COLS;
        const row = (idx / GRID_COLS) | 0;
        const rx = GRID_OFFSET_X + col * CELL_W;
        const ry = GRID_OFFSET_Y + row * CELL_H;
        bctx.clearRect(rx, ry, CELL_W, CELL_H);
        const kind = snapshot.brickKind[idx];
        if (kind !== BRICK_EMPTY) {
          drawBrickCell(
            bctx,
            col,
            row,
            kind,
            snapshot.brickHp[idx],
            snapshot.brickMaxHp[idx],
            snapshot.brickColorIdx[idx],
            theme
          );
        }
      }
      onDirtyFlushed?.();
    }
  }

  // --------------------------------------------------------------------------
  // Per-Segment & Per-Level Evolving Ambience Backdrop (All 8 Motifs)
  // --------------------------------------------------------------------------

  private renderAmbienceBackdrop(
    ctx: CanvasRenderingContext2D,
    level: LevelBlueprint,
    theme: SegmentTheme,
    timeSec: number
  ): void {
    const amb = level.ambience;
    const tint = this.shiftedBackdropColor;
    const energy = amb.ambientEnergy;
    const speed = this.reducedMotion ? 0 : amb.motionScale;
    const animT = timeSec * speed;
    const density = amb.particleDensity;

    ctx.save();
    // Subtle top atmospheric wash calibrated by level ambience energy
    const topWash = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
    topWash.addColorStop(0, hexToRgba(tint, 0.09 * energy));
    topWash.addColorStop(0.55, hexToRgba(theme.ground, 0));
    topWash.addColorStop(1, hexToRgba(theme.surface, 0.25));
    ctx.fillStyle = topWash;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    switch (level.segmentIndex) {
      case 0: {
        // Vault architectural recessed framing ribs + drifting vault dust motes
        ctx.strokeStyle = hexToRgba(tint, 0.1 * energy);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(46, 20);
        ctx.lineTo(46, ARENA_HEIGHT - 24);
        ctx.moveTo(ARENA_WIDTH - 46, 20);
        ctx.lineTo(ARENA_WIDTH - 46, ARENA_HEIGHT - 24);
        ctx.moveTo(18, 196);
        ctx.lineTo(46, 196);
        ctx.moveTo(ARENA_WIDTH - 46, 196);
        ctx.lineTo(ARENA_WIDTH - 18, 196);
        ctx.stroke();

        const moteCount = Math.round(10 * density);
        ctx.fillStyle = hexToRgba(theme.accent, 0.14 * energy);
        for (let i = 0; i < moteCount; i++) {
          const mx = 22 + ((i * 73 + 17) % (ARENA_WIDTH - 44));
          const my = (i * 59 + animT * (9 + (i % 4) * 3)) % (ARENA_HEIGHT - 40) + 20;
          ctx.fillRect(mx, my, 2, 2);
        }
        break;
      }

      case 1: {
        // Prism refracting diagonal light beams sharpening across Lv 1..10
        const beamCount = 4 + Math.floor(amb.stepIndex / 3);
        const tilt = 64 + amb.stepIndex * 7;
        for (let i = 0; i < beamCount; i++) {
          const offset = ((i * 98 + animT * 14) % (ARENA_WIDTH + 140)) - 70;
          const beamW = 16 + (i % 2) * 10;
          ctx.fillStyle = hexToRgba(i % 2 === 0 ? tint : theme.secondary, 0.055 * energy);
          ctx.beginPath();
          ctx.moveTo(offset, 0);
          ctx.lineTo(offset + beamW, 0);
          ctx.lineTo(offset + beamW - tilt, ARENA_HEIGHT);
          ctx.lineTo(offset - tilt, ARENA_HEIGHT);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 2: {
        // Foundry lower furnace glow band + rising diamond ember sparks
        const furnace = ctx.createLinearGradient(0, ARENA_HEIGHT - 130, 0, ARENA_HEIGHT);
        furnace.addColorStop(0, hexToRgba(tint, 0));
        furnace.addColorStop(1, hexToRgba(tint, 0.18 * energy));
        ctx.fillStyle = furnace;
        ctx.fillRect(8, ARENA_HEIGHT - 130, ARENA_WIDTH - 16, 122);

        const emberCount = Math.round(14 * density);
        for (let i = 0; i < emberCount; i++) {
          const baseX = 24 + ((i * 57 + 13) % (ARENA_WIDTH - 48));
          const drift = Math.sin(animT * 1.4 + i) * 7;
          const rise = (i * 41 + animT * (18 + (i % 5) * 4)) % (ARENA_HEIGHT - 40);
          const ey = ARENA_HEIGHT - 18 - rise;
          const alpha = (1 - rise / (ARENA_HEIGHT - 40)) * 0.24 * energy;
          ctx.fillStyle = hexToRgba(i % 3 === 0 ? theme.accent : theme.secondary, alpha);
          drawPolygon(ctx, baseX + drift, ey, 2.3, 4, 0);
          ctx.fill();
        }
        break;
      }

      case 3: {
        // Pinball cabinet rail chase bulbs evolving pattern across Lv 1..10
        const bulbStep = Math.floor(animT * (3.2 + amb.stepIndex * 0.4));
        const modulo = amb.stepIndex >= 8 ? 2 : amb.stepIndex >= 4 ? 3 : 4;
        for (let i = 0; i < 16; i++) {
          const y = 34 + i * 29;
          const litL = (i + bulbStep) % modulo === 0;
          const litR = (i + bulbStep + 1) % modulo === 0;
          ctx.fillStyle = hexToRgba(
            litL ? theme.secondary : theme.primary,
            (litL ? 0.38 : 0.1) * energy
          );
          ctx.fillRect(4, y, 4, 8);
          ctx.fillStyle = hexToRgba(
            litR ? theme.accent : theme.primary,
            (litR ? 0.38 : 0.1) * energy
          );
          ctx.fillRect(ARENA_WIDTH - 8, y, 4, 8);
        }
        // Subtle lower table apron chevrons
        ctx.strokeStyle = hexToRgba(theme.secondary, 0.08 * energy);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(40, ARENA_HEIGHT - 70);
        ctx.lineTo(ARENA_WIDTH * 0.5, ARENA_HEIGHT - 44);
        ctx.lineTo(ARENA_WIDTH - 40, ARENA_HEIGHT - 70);
        ctx.stroke();
        break;
      }

      case 4: {
        // Cyber bunker concentric radar sweep & calibration ticks
        const rcx = ARENA_WIDTH * 0.5;
        const rcy = 235;
        ctx.strokeStyle = hexToRgba(tint, 0.09 * energy);
        ctx.lineWidth = 1;
        for (const r of [68, 122, 176]) {
          ctx.beginPath();
          ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        const sweepA = animT * (0.55 + amb.stepIndex * 0.07);
        const sweepGrad = ctx.createRadialGradient(rcx, rcy, 6, rcx, rcy, 176);
        sweepGrad.addColorStop(0, hexToRgba(tint, 0.14 * energy));
        sweepGrad.addColorStop(1, hexToRgba(tint, 0));
        ctx.fillStyle = sweepGrad;
        ctx.beginPath();
        ctx.moveTo(rcx, rcy);
        ctx.arc(rcx, rcy, 176, sweepA - 0.35, sweepA);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 5: {
        // Portal lab dual breathing concentric flux rings + ionized drift nodes
        const p1x = ARENA_WIDTH * 0.28;
        const p1y = 190;
        const p2x = ARENA_WIDTH * 0.72;
        const p2y = 330;
        const breathe = Math.sin(animT * 1.3) * 6;
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = hexToRgba(tint, (0.11 - k * 0.025) * energy);
          ctx.beginPath();
          ctx.arc(p1x, p1y, 34 + k * 24 + breathe, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = hexToRgba(theme.secondary, (0.11 - k * 0.025) * energy);
          ctx.beginPath();
          ctx.arc(p2x, p2y, 34 + k * 24 - breathe, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }

      case 6: {
        // Gravity foundry orbital ripple arcs & curved star streaks
        const gcx = ARENA_WIDTH * 0.5;
        const gcy = 240;
        ctx.strokeStyle = hexToRgba(tint, 0.1 * energy);
        ctx.lineWidth = 1.1;
        for (let r = 0; r < 4; r++) {
          const rad = 52 + r * 42;
          const start = animT * (0.28 - r * 0.04) + r * 1.1;
          ctx.beginPath();
          ctx.arc(gcx, gcy, rad, start, start + 1.4);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(gcx, gcy, rad, start + Math.PI, start + Math.PI + 1.4);
          ctx.stroke();
        }
        break;
      }

      default: {
        // Chaos Citadel architectural vertical light pillars + aurora shards
        const pillars = [54, 128, 232, 306];
        for (let i = 0; i < pillars.length; i++) {
          const px = pillars[i];
          const pulse = 0.75 + 0.25 * Math.sin(animT * 1.8 + i * 1.4);
          const col = i === 0 || i === 3 ? theme.secondary : tint;
          ctx.fillStyle = hexToRgba(col, 0.055 * energy * pulse);
          ctx.fillRect(px - 10, 14, 20, ARENA_HEIGHT - 28);
        }
        const shardCount = Math.round(8 * density);
        for (let i = 0; i < shardCount; i++) {
          const sx = 30 + ((i * 89) % (ARENA_WIDTH - 60));
          const sy = 40 + ((i * 67 + animT * 12) % (ARENA_HEIGHT - 80));
          drawPolygon(ctx, sx, sy, 3.2, 4, Math.PI / 4);
          ctx.fillStyle = hexToRgba(theme.accent, 0.13 * energy);
          ctx.fill();
        }
        break;
      }
    }

    ctx.restore();
  }

  private renderArenaFrame(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    theme: SegmentTheme,
    timeSec: number
  ): void {
    ctx.save();
    drawChamferRect(ctx, 4, 4, ARENA_WIDTH - 8, ARENA_HEIGHT - 8, 12);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hexToRgba(theme.border, 0.62);
    ctx.stroke();

    // Overcharge / Fever corner brackets (focused accent, never full-screen glow)
    let bracketColor = theme.border;
    let bracketAlpha = 0.72;
    if (snapshot.feverSec > 0 || snapshot.overchargeTier === 3) {
      bracketColor = '#FFB703';
      bracketAlpha = this.reducedMotion ? 0.9 : 0.75 + 0.2 * Math.sin(timeSec * 8);
    } else if (snapshot.overchargeTier === 2) {
      bracketColor = '#FF9F1C';
      bracketAlpha = 0.92;
    } else if (snapshot.overchargeTier === 1) {
      bracketColor = '#F5C518';
      bracketAlpha = 0.88;
    }

    ctx.strokeStyle = hexToRgba(bracketColor, bracketAlpha);
    ctx.lineWidth = 2.4;
    const arm = 18;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(4, 16 + arm);
    ctx.lineTo(4, 16);
    ctx.lineTo(16, 4);
    ctx.lineTo(16 + arm, 4);
    // Top-right
    ctx.moveTo(ARENA_WIDTH - 16 - arm, 4);
    ctx.lineTo(ARENA_WIDTH - 16, 4);
    ctx.lineTo(ARENA_WIDTH - 4, 16);
    ctx.lineTo(ARENA_WIDTH - 4, 16 + arm);
    // Bottom-left
    ctx.moveTo(4, ARENA_HEIGHT - 16 - arm);
    ctx.lineTo(4, ARENA_HEIGHT - 16);
    ctx.lineTo(16, ARENA_HEIGHT - 4);
    ctx.lineTo(16 + arm, ARENA_HEIGHT - 4);
    // Bottom-right
    ctx.moveTo(ARENA_WIDTH - 16 - arm, ARENA_HEIGHT - 4);
    ctx.lineTo(ARENA_WIDTH - 16, ARENA_HEIGHT - 4);
    ctx.lineTo(ARENA_WIDTH - 4, ARENA_HEIGHT - 16);
    ctx.lineTo(ARENA_WIDTH - 4, ARENA_HEIGHT - 16 - arm);
    ctx.stroke();
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Arena Mechanics Rendering
  // --------------------------------------------------------------------------

  private renderFluxLanes(
    ctx: CanvasRenderingContext2D,
    lanes: readonly FluxLaneDef[],
    theme: SegmentTheme,
    timeSec: number
  ): void {
    if (lanes.length === 0) return;
    ctx.save();
    for (const lane of lanes) {
      ctx.fillStyle = hexToRgba(theme.primary, 0.1);
      ctx.fillRect(lane.x, lane.y, lane.width, lane.height);
      ctx.strokeStyle = hexToRgba(theme.primary, 0.34);
      ctx.lineWidth = 1;
      ctx.strokeRect(lane.x, lane.y, lane.width, lane.height);

      const angle = Math.atan2(lane.forceY, lane.forceX);
      const cx = lane.x + lane.width * 0.5;
      const cy = lane.y + lane.height * 0.5;
      const travel = this.reducedMotion ? 0 : (timeSec * 24) % 18;
      ctx.save();
      ctx.beginPath();
      ctx.rect(lane.x, lane.y, lane.width, lane.height);
      ctx.clip();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = hexToRgba(theme.accent, 0.45);
      ctx.lineWidth = 1.6;
      const span = Math.max(lane.width, lane.height) * 0.65;
      for (let ox = -span; ox <= span; ox += 18) {
        const px = ox + travel - 9;
        ctx.beginPath();
        ctx.moveTo(px - 4, -5);
        ctx.lineTo(px + 2, 0);
        ctx.lineTo(px - 4, 5);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private renderVortexes(
    ctx: CanvasRenderingContext2D,
    vortexes: readonly VortexDef[],
    theme: SegmentTheme,
    timeSec: number
  ): void {
    if (vortexes.length === 0) return;
    ctx.save();
    for (const v of vortexes) {
      const grad = ctx.createRadialGradient(v.x, v.y, 2, v.x, v.y, v.radius);
      grad.addColorStop(0, hexToRgba(theme.accent, 0.28));
      grad.addColorStop(0.55, hexToRgba(theme.primary, 0.1));
      grad.addColorStop(1, hexToRgba(theme.ground, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
      ctx.fill();

      const spin = this.reducedMotion ? 0 : timeSec * (v.swirlStrength >= 0 ? 1.8 : -1.8);
      for (let ring = 0; ring < 3; ring++) {
        const rr = v.radius * (0.34 + ring * 0.28);
        ctx.strokeStyle = hexToRgba(ring === 0 ? theme.accent : theme.primary, 0.44 - ring * 0.1);
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 2; k++) {
          const a = spin * (1.3 - ring * 0.25) + k * Math.PI + ring * 0.8;
          ctx.beginPath();
          ctx.arc(v.x, v.y, rr, a, a + 1.15);
          ctx.stroke();
        }
      }

      drawPolygon(ctx, v.x, v.y, 4.5, 4, spin);
      ctx.fillStyle = theme.accent;
      ctx.fill();
    }
    ctx.restore();
  }

  private renderDangerLine(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    timeSec: number
  ): void {
    const pulse = this.reducedMotion ? 0.72 : 0.52 + 0.3 * Math.sin(timeSec * 5.5);
    ctx.save();
    ctx.strokeStyle = hexToRgba('#FF4D4F', pulse);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(10, DANGER_LINE_Y);
    ctx.lineTo(ARENA_WIDTH - 10, DANGER_LINE_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left and right triangular hazard chevrons
    ctx.fillStyle = hexToRgba('#FF4D4F', Math.min(1, pulse + 0.15));
    ctx.beginPath();
    ctx.moveTo(8, DANGER_LINE_Y - 4);
    ctx.lineTo(14, DANGER_LINE_Y);
    ctx.lineTo(8, DANGER_LINE_Y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ARENA_WIDTH - 8, DANGER_LINE_Y - 4);
    ctx.lineTo(ARENA_WIDTH - 14, DANGER_LINE_Y);
    ctx.lineTo(ARENA_WIDTH - 8, DANGER_LINE_Y + 4);
    ctx.closePath();
    ctx.fill();

    // Subtle danger highlight if wall is close
    if (snapshot.brickOffsetY > 40) {
      ctx.fillStyle = hexToRgba('#FF4D4F', 0.08);
      ctx.fillRect(8, DANGER_LINE_Y - 12, ARENA_WIDTH - 16, 12);
    }
    ctx.restore();
  }

  private renderWedges(
    ctx: CanvasRenderingContext2D,
    wedges: readonly WedgeDef[],
    theme: SegmentTheme
  ): void {
    if (wedges.length === 0) return;
    ctx.save();
    for (const w of wedges) {
      const { x, y, size, corner } = w;
      let p1: [number, number];
      let p2: [number, number];
      let p3: [number, number];
      // p2 -> p3 is the bounce hypotenuse
      if (corner === 'tl') {
        p1 = [x, y];
        p2 = [x + size, y];
        p3 = [x, y + size];
      } else if (corner === 'tr') {
        p1 = [x + size, y];
        p2 = [x, y];
        p3 = [x + size, y + size];
      } else if (corner === 'bl') {
        p1 = [x, y + size];
        p2 = [x, y];
        p3 = [x + size, y + size];
      } else {
        p1 = [x + size, y + size];
        p2 = [x + size, y];
        p3 = [x, y + size];
      }

      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = theme.steelFill;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = theme.steelEdge;
      ctx.stroke();

      // Highlighted bounce bevel along hypotenuse
      ctx.beginPath();
      ctx.moveTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = theme.accent;
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderSplitGates(
    ctx: CanvasRenderingContext2D,
    gates: readonly SplitGateDef[],
    theme: SegmentTheme,
    timeSec: number
  ): void {
    if (gates.length === 0) return;
    const pulse = this.reducedMotion ? 0.85 : 0.7 + 0.25 * Math.sin(timeSec * 5.2);
    ctx.save();
    for (const gate of gates) {
      const isHoriz = gate.orientation === 'horizontal';
      const cx = gate.x + gate.width * 0.5;
      const cy = gate.y + gate.height * 0.5;
      const beamCol = gate.multiplier === 3 ? '#69DB7C' : theme.primary;

      // Energy field barrier
      ctx.fillStyle = hexToRgba(beamCol, 0.22 * pulse);
      ctx.fillRect(gate.x, gate.y, gate.width, gate.height);

      ctx.strokeStyle = hexToRgba(beamCol, 0.92 * pulse);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(gate.x + 4, cy);
        ctx.lineTo(gate.x + gate.width - 4, cy);
      } else {
        ctx.moveTo(cx, gate.y + 4);
        ctx.lineTo(cx, gate.y + gate.height - 4);
      }
      ctx.stroke();

      // End pylons
      ctx.fillStyle = theme.steelEdge;
      if (isHoriz) {
        ctx.fillRect(gate.x, gate.y - 1, 5, gate.height + 2);
        ctx.fillRect(gate.x + gate.width - 5, gate.y - 1, 5, gate.height + 2);
      } else {
        ctx.fillRect(gate.x - 1, gate.y, gate.width + 2, 5);
        ctx.fillRect(gate.x - 1, gate.y + gate.height - 5, gate.width + 2, 5);
      }

      // Centered diamond multiplier badge ("x2" or "x3")
      drawPolygon(ctx, cx, cy, 10.5, 4, 0);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = beamCol;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 9px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`x${gate.multiplier}`, cx, cy + 0.5);
    }
    ctx.restore();
  }

  private renderPortals(
    ctx: CanvasRenderingContext2D,
    portals: readonly PortalPairDef[],
    theme: SegmentTheme,
    timeSec: number
  ): void {
    if (portals.length === 0) return;
    const rot = this.reducedMotion ? 0.35 : timeSec * 2.2;
    ctx.save();
    for (const pair of portals) {
      const col = pair.colorSlot === 0 ? theme.primary : theme.secondary;

      // Subtle dashed quantum link between paired portals
      ctx.strokeStyle = hexToRgba(col, 0.16);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(pair.ax, pair.ay);
      ctx.lineTo(pair.bx, pair.by);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawNode = (px: number, py: number, dir: number, tag: string) => {
        const grad = ctx.createRadialGradient(px, py, 2, px, py, pair.radius * 1.35);
        grad.addColorStop(0, hexToRgba(col, 0.42));
        grad.addColorStop(0.7, hexToRgba(col, 0.12));
        grad.addColorStop(1, hexToRgba(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pair.radius * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Segmented outer ring
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        for (let s = 0; s < 3; s++) {
          const a = rot * dir + (s * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(px, py, pair.radius, a, a + 1.35);
          ctx.stroke();
        }

        // Inner aperture
        ctx.beginPath();
        ctx.arc(px, py, pair.radius * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = theme.ground;
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = theme.accent;
        ctx.stroke();

        ctx.fillStyle = theme.textPrimary;
        ctx.font = '700 8px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pair.duplicate && tag === 'B' ? 'x2' : tag, px, py + 0.5);
      };

      drawNode(pair.ax, pair.ay, 1, 'A');
      drawNode(pair.bx, pair.by, -1, 'B');
    }
    ctx.restore();
  }

  private renderBumpers(
    ctx: CanvasRenderingContext2D,
    bumpers: readonly BumperRuntimeState[],
    theme: SegmentTheme
  ): void {
    if (bumpers.length === 0) return;
    ctx.save();
    for (const bumper of bumpers) {
      const { x, y, radius, hitsToSpawnBall } = bumper.def;
      const bounceScale = bumper.pulseSec > 0 ? 1 + Math.min(0.24, bumper.pulseSec * 1.6) : 1;
      const r = radius * bounceScale;

      if (bumper.pulseSec > 0) {
        ctx.beginPath();
        ctx.arc(x, y, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(theme.accent, Math.min(0.85, bumper.pulseSec * 3.5));
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Outer cabinet bumper rim
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = theme.primary;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = bumper.pulseSec > 0 ? '#FFFFFF' : theme.secondary;
      ctx.stroke();

      // Inner striker cap
      ctx.beginPath();
      ctx.arc(x, y, r * 0.66, 0, Math.PI * 2);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = theme.accent;
      ctx.stroke();

      // Hits remaining until bonus ball spawn
      const rem =
        hitsToSpawnBall > 0
          ? hitsToSpawnBall - (bumper.hitCount % hitsToSpawnBall)
          : 0;
      if (rem > 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 9px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(rem), x, y + 0.5);
      }
    }
    ctx.restore();
  }

  private renderShutters(
    ctx: CanvasRenderingContext2D,
    shutters: readonly ShutterRuntimeState[],
    theme: SegmentTheme
  ): void {
    if (shutters.length === 0) return;
    ctx.save();
    for (const s of shutters) {
      const { def, currentX, currentY } = s;

      // Subtle rail guide showing full travel range
      ctx.strokeStyle = hexToRgba(theme.steelEdge, 0.25);
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (def.slideAxis === 'x') {
        const cy = def.y + def.height * 0.5;
        ctx.moveTo(def.x - def.slideRange, cy);
        ctx.lineTo(def.x + def.width + def.slideRange, cy);
      } else {
        const cx = def.x + def.width * 0.5;
        ctx.moveTo(cx, def.y - def.slideRange);
        ctx.lineTo(cx, def.y + def.height + def.slideRange);
      }
      ctx.stroke();

      // Motorized chamfered steel shutter bar
      drawChamferRect(ctx, currentX, currentY, def.width, def.height, 3);
      ctx.fillStyle = theme.steelFill;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = theme.steelEdge;
      ctx.stroke();

      // Amber caution strip inside bar
      ctx.fillStyle = theme.accent;
      ctx.fillRect(currentX + 4, currentY + def.height * 0.5 - 1.3, Math.max(0, def.width - 8), 2.6);
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // All 8 Boss Core Archetypes
  // --------------------------------------------------------------------------

  private renderBoss(
    ctx: CanvasRenderingContext2D,
    boss: BossRuntimeState,
    theme: SegmentTheme,
    timeSec: number
  ): void {
    const bp = boss.blueprint;
    const { x, y } = boss;
    const r = bp.radius;
    const hpRatio = boss.maxHp > 0 ? Math.max(0, Math.min(1, boss.hp / boss.maxHp)) : 0;
    const flash = boss.hitFlashSec > 0.01;
    const spin = this.reducedMotion ? 0 : timeSec * (0.6 + boss.phase * 0.35);

    ctx.save();

    // Subtle focal glow behind active Boss Core (1 deliberate focal point per R-13)
    const aura = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.1);
    aura.addColorStop(0, hexToRgba(flash ? '#FFFFFF' : theme.accent, 0.32));
    aura.addColorStop(0.6, hexToRgba(theme.primary, 0.12));
    aura.addColorStop(1, hexToRgba(theme.ground, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting shield plates from shieldMask
    if (bp.shieldCount > 0 && bp.orbitRadius > 0) {
      ctx.strokeStyle = hexToRgba(theme.border, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, bp.orbitRadius, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < bp.shieldCount; i++) {
        if ((boss.shieldMask & (1 << i)) === 0) continue;
        const a = boss.shieldAngle + (i * Math.PI * 2) / bp.shieldCount;
        const sx = x + Math.cos(a) * bp.orbitRadius;
        const sy = y + Math.sin(a) * bp.orbitRadius;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI * 0.5);
        drawChamferRect(ctx, -11, -4.5, 22, 9, 2.5);
        ctx.fillStyle = theme.steelFill;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = theme.accent;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Archetype-distinct Boss Core silhouette
    const fillMain = flash ? '#FFFFFF' : theme.surface;
    const strokeMain = flash ? theme.accent : theme.primary;

    switch (bp.archetype) {
      case 'vault-lock': {
        drawPolygon(ctx, x, y, r, 8, Math.PI / 8);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = strokeMain;
        ctx.stroke();
        // 4 radial vault tumblers
        ctx.fillStyle = theme.accent;
        for (let k = 0; k < 4; k++) {
          const a = spin * 0.4 + (k * Math.PI) / 2;
          ctx.save();
          ctx.translate(x + Math.cos(a) * (r * 0.72), y + Math.sin(a) * (r * 0.72));
          ctx.rotate(a);
          ctx.fillRect(-5, -3, 10, 6);
          ctx.restore();
        }
        drawPolygon(ctx, x, y, r * 0.36, 4, 0);
        ctx.fillStyle = flash ? theme.primary : theme.accent;
        ctx.fill();
        break;
      }

      case 'prism-monolith': {
        drawPolygon(ctx, x, y, r * 1.05, 6, spin * 0.5);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = strokeMain;
        ctx.stroke();
        drawPolygon(ctx, x, y, r * 0.62, 6, -spin * 0.7);
        ctx.fillStyle = hexToRgba(theme.secondary, 0.45);
        ctx.fill();
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }

      case 'furnace-reactor': {
        drawPolygon(ctx, x, y, r, 8, Math.PI / 8);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = theme.primary;
        ctx.stroke();
        // Molten cross vents
        ctx.strokeStyle = flash ? '#FFFFFF' : theme.secondary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - r * 0.62, y);
        ctx.lineTo(x + r * 0.62, y);
        ctx.moveTo(x, y - r * 0.62);
        ctx.lineTo(x, y + r * 0.62);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        break;
      }

      case 'tilt-kingpin': {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = theme.primary;
        ctx.stroke();
        // 6-point rotating pinball jackpot star
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const rad = i % 2 === 0 ? r * 0.78 : r * 0.36;
          const a = spin + (i * Math.PI) / 6;
          const px = x + Math.cos(a) * rad;
          const py = y + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = flash ? '#FFFFFF' : theme.secondary;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, r * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        break;
      }

      case 'aegis-gatekeeper': {
        // Armored side blast shoulders + central hexagonal turret
        drawChamferRect(ctx, x - r * 1.18, y - r * 0.65, r * 0.5, r * 1.3, 4);
        ctx.fillStyle = theme.steelFill;
        ctx.fill();
        ctx.strokeStyle = theme.steelEdge;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        drawChamferRect(ctx, x + r * 0.68, y - r * 0.65, r * 0.5, r * 1.3, 4);
        ctx.fill();
        ctx.stroke();

        drawPolygon(ctx, x, y, r * 0.88, 6, 0);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = strokeMain;
        ctx.stroke();
        ctx.fillStyle = theme.accent;
        ctx.fillRect(x - 6, y - 3, 12, 6);
        break;
      }

      case 'chrono-singularity': {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = theme.primary;
        ctx.stroke();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(spin);
        ctx.strokeStyle = theme.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-spin * 2);
        ctx.strokeStyle = theme.accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.92, r * 0.42, Math.PI * 0.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'titan-press': {
        // Heavy trapezoidal crusher ram
        ctx.beginPath();
        ctx.moveTo(x - r * 1.05, y - r * 0.72);
        ctx.lineTo(x + r * 1.05, y - r * 0.72);
        ctx.lineTo(x + r * 0.84, y + r * 0.78);
        ctx.lineTo(x - r * 0.84, y + r * 0.78);
        ctx.closePath();
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = theme.primary;
        ctx.stroke();
        ctx.fillStyle = theme.accent;
        ctx.fillRect(x - r * 0.62, y + r * 0.25, r * 1.24, 5);
        break;
      }

      default: {
        // Omni-Core 8-point imperial citadel star shifting accent by phase
        const phaseCol =
          boss.phase === 3 ? theme.accent : boss.phase === 2 ? theme.secondary : theme.primary;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const rad = i % 2 === 0 ? r * 1.12 : r * 0.64;
          const a = spin * 0.65 + (i * Math.PI) / 8;
          const px = x + Math.cos(a) * rad;
          const py = y + Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = fillMain;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = flash ? '#FFFFFF' : phaseCol;
        ctx.stroke();
        drawPolygon(ctx, x, y, r * 0.36, 8, -spin);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        break;
      }
    }

    // Circular Boss HP arc around core
    ctx.beginPath();
    ctx.arc(x, y, r + 5.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * hpRatio);
    ctx.lineWidth = 3;
    ctx.strokeStyle = hpRatio < 0.3 ? '#FF4D4F' : theme.accent;
    ctx.stroke();

    // Compact top-center Boss HP Telemetry Bar
    const barW = 168;
    const barH = 8;
    const barX = (ARENA_WIDTH - barW) * 0.5;
    const barY = 9;
    drawChamferRect(ctx, barX - 2, barY - 2, barW + 4, barH + 4, 3);
    ctx.fillStyle = hexToRgba(theme.surface, 0.92);
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = hpRatio < 0.3 ? '#FF4D4F' : theme.accent;
    ctx.fillRect(barX, barY, Math.max(0, barW * hpRatio), barH);

    // Phase divider ticks
    ctx.fillStyle = theme.ground;
    ctx.fillRect(barX + barW / 3, barY, 1.5, barH);
    ctx.fillRect(barX + (barW * 2) / 3, barY, 1.5, barH);

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Aim Guide, Projectiles, Orbs, Balls & Adaptive Trail LOD
  // --------------------------------------------------------------------------

  private renderAimGuide(
    ctx: CanvasRenderingContext2D,
    aimPoints: ReadonlyArray<{ x: number; y: number }>,
    theme: SegmentTheme,
    timeSec: number
  ): void {
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.78);
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = this.reducedMotion ? 0 : -(timeSec * 28);

    ctx.beginPath();
    ctx.moveTo(aimPoints[0].x, aimPoints[0].y);
    for (let i = 1; i < aimPoints.length; i++) {
      ctx.lineTo(aimPoints[i].x, aimPoints[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Rebound nodes at intermediate reflection vertices
    ctx.fillStyle = '#FFFFFF';
    for (let i = 1; i < aimPoints.length - 1; i++) {
      drawPolygon(ctx, aimPoints[i].x, aimPoints[i].y, 3.4, 4, 0);
      ctx.fill();
    }

    // Crisp tip chevron
    const last = aimPoints[aimPoints.length - 1];
    const prev = aimPoints[aimPoints.length - 2];
    const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
    ctx.save();
    ctx.translate(last.x, last.y);
    ctx.rotate(angle);
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3, -3.5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  private renderShockwaves(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    theme: SegmentTheme
  ): void {
    const sw = snapshot.shockwaves;
    if (sw.count === 0) return;
    ctx.save();
    for (let i = 0; i < sw.count; i++) {
      const maxL = sw.maxLife[i] || 0.001;
      const ratio = Math.max(0, Math.min(1, sw.life[i] / maxL));
      ctx.beginPath();
      ctx.arc(sw.x[i], sw.y[i], sw.radius[i], 0, Math.PI * 2);
      ctx.lineWidth = 1.2 + ratio * 2.4;
      ctx.strokeStyle = unpackColorRgba(sw.colorRgba[i], theme, ratio * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderLasers(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    theme: SegmentTheme
  ): void {
    const lasers = snapshot.lasers;
    if (lasers.count === 0) return;
    ctx.save();
    for (let i = 0; i < lasers.count; i++) {
      const lx = lasers.x[i];
      const ly = lasers.y[i];
      ctx.fillStyle = theme.accent;
      ctx.fillRect(lx - 2, ly - 10, 4, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(lx - 0.9, ly - 11, 1.8, 12);
    }
    ctx.restore();
  }

  private renderBossShots(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    timeSec: number
  ): void {
    const shots = snapshot.bossShots;
    if (shots.count === 0) return;
    const rot = this.reducedMotion ? 0 : timeSec * 4.5;
    ctx.save();
    for (let i = 0; i < shots.count; i++) {
      const sx = shots.x[i];
      const sy = shots.y[i];
      const sr = Math.max(4, shots.radius[i]);
      drawPolygon(ctx, sx, sy, sr + 1.5, 4, rot);
      ctx.fillStyle = '#FF4D4F';
      ctx.fill();
      drawPolygon(ctx, sx, sy, sr * 0.55, 4, -rot);
      ctx.fillStyle = '#FFF1C1';
      ctx.fill();
    }
    ctx.restore();
  }

  private renderOrbs(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    timeSec: number
  ): void {
    const orbs = snapshot.orbs;
    if (orbs.count === 0) return;
    for (let i = 0; i < orbs.count; i++) {
      const code = orbs.kindCode[i];
      const stamp = this.orbStamps[code] ?? this.orbStamps[0];
      if (!stamp) continue;
      const pulse = this.reducedMotion ? 1 : 1 + Math.sin(timeSec * 6 + orbs.age[i] * 3) * 0.05;
      const sz = 24 * pulse;
      ctx.drawImage(
        stamp,
        Math.round(orbs.x[i] - sz * 0.5),
        Math.round(orbs.y[i] - sz * 0.5),
        sz,
        sz
      );
    }
  }

  private renderBallsAndTrails(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot
  ): void {
    const balls = snapshot.balls;
    const count = balls.count;
    if (count === 0) return;

    const trailDef = this.ballTrail;

    // Adaptive Trail LOD: <=60 full 5-pt cosmetic trail; 61..150 3-pt streak; >150 single motion streak
    ctx.save();
    if (count > 150) {
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = hexToRgba(trailDef.tailColor, 0.42);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const len = balls.trailLen[i];
        if (len === 0) continue;
        const base = i * TRAIL_HISTORY;
        const prevSlot = (balls.trailHead[i] + TRAIL_HISTORY - 1) % TRAIL_HISTORY;
        const px = balls.trailX[base + prevSlot];
        const py = balls.trailY[base + prevSlot];
        const bx = balls.x[i];
        const by = balls.y[i];
        const dx = bx - px;
        const dy = by - py;
        // Skip broken segments (portal teleports or fresh spawn)
        if (dx * dx + dy * dy > 900) continue;
        ctx.moveTo(bx, by);
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (count > 60) {
      const maxPts = 3;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = hexToRgba(trailDef.tailColor, 0.48);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const len = Math.min(balls.trailLen[i], maxPts);
        if (len === 0) continue;
        const base = i * TRAIL_HISTORY;
        let lastX = balls.x[i];
        let lastY = balls.y[i];
        const head = balls.trailHead[i];
        for (let step = 1; step <= len; step++) {
          const slot = (head + TRAIL_HISTORY - step) % TRAIL_HISTORY;
          const px = balls.trailX[base + slot];
          const py = balls.trailY[base + slot];
          const dx = lastX - px;
          const dy = lastY - py;
          if (dx * dx + dy * dy > 900) break;
          ctx.moveTo(lastX, lastY);
          ctx.lineTo(px, py);
          lastX = px;
          lastY = py;
        }
      }
      ctx.stroke();
    } else {
      // High-detail <=60 balls: honor equipped BallTrailDef.style
      renderDetailedBallTrails(ctx, balls, count, trailDef);
    }
    ctx.restore();

    // Blit pre-baked 32x32 ball stamps (zero per-frame blur)
    const stamps = this.ballStamps;
    for (let i = 0; i < count; i++) {
      let stamp = stamps.normal;
      if (balls.megaSec[i] > 0) {
        stamp = stamps.mega;
      } else if (balls.fireSec[i] > 0) {
        stamp = stamps.fire;
      } else {
        const tier = balls.tier[i];
        if (tier === 1) stamp = stamps.gold;
        else if (tier === 2) stamp = stamps.solar;
        else if (tier >= 3) stamp = stamps.nova;
      }

      const drawSize = balls.radius[i] * 3.85;
      const half = drawSize * 0.5;
      ctx.drawImage(
        stamp,
        Math.round(balls.x[i] - half),
        Math.round(balls.y[i] - half),
        drawSize,
        drawSize
      );
    }
  }

  private renderParticles(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot,
    theme: SegmentTheme
  ): void {
    const p = snapshot.particles;
    if (p.count === 0) return;
    ctx.save();
    for (let i = 0; i < p.count; i++) {
      const maxL = p.maxLife[i] || 0.001;
      const alpha = Math.max(0, Math.min(1, p.life[i] / maxL));
      const sz = p.size[i] * (0.45 + 0.55 * alpha);
      const x = p.x[i];
      const y = p.y[i];
      const shape = p.shape[i];
      ctx.fillStyle = unpackColorRgba(p.colorRgba[i], theme, alpha);
      if (shape === 1) {
        // Spark diamond
        drawPolygon(ctx, x, y, sz, 4, 0);
        ctx.fill();
      } else if (shape === 2) {
        // Rising ember dot
        ctx.beginPath();
        ctx.arc(x, y, sz * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp square brick shard
        ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
      }
    }
    ctx.restore();
  }

  private renderPopups(
    ctx: CanvasRenderingContext2D,
    snapshot: BlitzRuntimeSnapshot
  ): void {
    const pop = snapshot.popups;
    if (pop.count === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < pop.count; i++) {
      const maxL = pop.maxLife[i] || 0.001;
      const alpha = Math.max(0, Math.min(1, pop.life[i] / maxL));
      const large = pop.isLarge[i] !== 0;
      ctx.globalAlpha = alpha;
      ctx.font = large
        ? '800 13px system-ui, -apple-system, sans-serif'
        : '700 10px system-ui, -apple-system, sans-serif';
      const tx = pop.x[i];
      const ty = pop.y[i];
      const label = pop.text[i];
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(8, 11, 15, 0.9)';
      ctx.strokeText(label, tx, ty);
      ctx.fillStyle = pop.color[i] || '#FFFFFF';
      ctx.fillText(label, tx, ty);
    }
    ctx.restore();
  }
}

function renderDetailedBallTrails(
  ctx: CanvasRenderingContext2D,
  balls: BlitzRuntimeSnapshot['balls'],
  count: number,
  trail: BallTrailDef
): void {
  for (let i = 0; i < count; i++) {
    const len = Math.min(balls.trailLen[i], TRAIL_HISTORY);
    if (len === 0) continue;

    const base = i * TRAIL_HISTORY;
    const head = balls.trailHead[i];
    const isFire = balls.fireSec[i] > 0;
    const isMega = balls.megaSec[i] > 0;
    const tier = balls.tier[i];

    const tailCol = isFire
      ? '#FF5A36'
      : isMega
        ? '#F7D060'
        : tier === 3
          ? '#E63946'
          : tier === 2
            ? '#FF9F1C'
            : tier === 1
              ? '#F5C518'
              : trail.tailColor;
    const sparkCol = isFire ? '#FFD166' : trail.sparkColor;

    let prevX = balls.x[i];
    let prevY = balls.y[i];
    const r = balls.radius[i];

    for (let step = 1; step <= len; step++) {
      const slot = (head + TRAIL_HISTORY - step) % TRAIL_HISTORY;
      const px = balls.trailX[base + slot];
      const py = balls.trailY[base + slot];
      const dx = prevX - px;
      const dy = prevY - py;
      if (dx * dx + dy * dy > 900) break;

      const t = 1 - step / (len + 1);
      const alpha = t * 0.65;

      switch (trail.style) {
        case 'prism': {
          // Twin offset refracted beam threads
          ctx.lineWidth = Math.max(1, r * 0.55 * t);
          ctx.strokeStyle = hexToRgba(tailCol, alpha);
          ctx.beginPath();
          ctx.moveTo(prevX - 1.2, prevY);
          ctx.lineTo(px - 1.2, py);
          ctx.stroke();
          ctx.strokeStyle = hexToRgba(sparkCol, alpha * 0.85);
          ctx.beginPath();
          ctx.moveTo(prevX + 1.2, prevY);
          ctx.lineTo(px + 1.2, py);
          ctx.stroke();
          break;
        }
        case 'ember': {
          ctx.fillStyle = hexToRgba(step % 2 === 0 ? sparkCol : tailCol, alpha * 1.1);
          drawPolygon(ctx, px, py, r * 0.72 * t, 4, step * 0.6);
          ctx.fill();
          break;
        }
        case 'gold-dot': {
          ctx.fillStyle = hexToRgba(step === 1 ? sparkCol : tailCol, alpha * 1.15);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.2, r * 0.68 * t), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'pulse': {
          ctx.strokeStyle = hexToRgba(step % 2 === 1 ? tailCol : sparkCol, alpha * 1.05);
          ctx.lineWidth = Math.max(1.2, r * 0.85 * t);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
          break;
        }
        case 'ribbon': {
          const nx = -dy * 0.14;
          const ny = dx * 0.14;
          ctx.strokeStyle = hexToRgba(tailCol, alpha);
          ctx.lineWidth = Math.max(1.2, r * 0.9 * t);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px + nx, py + ny);
          ctx.stroke();
          ctx.strokeStyle = hexToRgba(sparkCol, alpha * 0.7);
          ctx.lineWidth = Math.max(0.9, r * 0.45 * t);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px - nx, py - ny);
          ctx.stroke();
          break;
        }
        case 'comet': {
          ctx.lineWidth = Math.max(1.4, r * 1.35 * t);
          ctx.lineCap = 'round';
          ctx.strokeStyle = hexToRgba(tailCol, alpha * 0.9);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
          if (step === 2) {
            ctx.fillStyle = hexToRgba(sparkCol, alpha);
            ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
          }
          break;
        }
        case 'crown': {
          ctx.lineWidth = Math.max(1.3, r * 1.05 * t);
          ctx.strokeStyle = hexToRgba(tailCol, alpha * 0.95);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
          if (step === 1 || step === 3) {
            drawPolygon(ctx, px, py, r * 0.65 * t, 4, 0);
            ctx.fillStyle = hexToRgba(sparkCol, alpha * 1.1);
            ctx.fill();
          }
          break;
        }
        case 'crisp':
        default: {
          ctx.lineWidth = Math.max(1.1, r * 0.95 * t);
          ctx.lineCap = 'round';
          ctx.strokeStyle = hexToRgba(tailCol, alpha);
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
          break;
        }
      }

      prevX = px;
      prevY = py;
    }
  }
}

// ============================================================================
// Armory Modal Live Mini-Preview Renderer
// ============================================================================

export function renderCosmeticPreview(
  canvas: HTMLCanvasElement,
  paddleSkin: PaddleSkinDef,
  trail: BallTrailDef,
  segmentIndex: number,
  timeSec: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
  const cssW = canvas.clientWidth || canvas.width || 220;
  const cssH = canvas.clientHeight || canvas.height || 110;
  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const theme = getSegmentTheme(segmentIndex);
  const t = reduced ? 0.6 : timeSec;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Miniature Chamfered Vault chamber backdrop
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, cssW, cssH);

  const wash = ctx.createLinearGradient(0, 0, 0, cssH);
  wash.addColorStop(0, hexToRgba(theme.primary, 0.14));
  wash.addColorStop(1, hexToRgba(theme.surface, 0.25));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, cssW, cssH);

  drawChamferRect(ctx, 3, 3, cssW - 6, cssH - 6, 8);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = hexToRgba(theme.border, 0.7);
  ctx.stroke();

  // Miniature beveled bricks along upper ceiling for arcade context
  const brickCount = 7;
  const gap = 3;
  const marginX = 16;
  const bw = (cssW - marginX * 2 - gap * (brickCount - 1)) / brickCount;
  const bh = 8;
  for (let i = 0; i < brickCount; i++) {
    const bx = marginX + i * (bw + gap);
    const col = theme.brickColors[i % 4] ?? theme.primary;
    ctx.fillStyle = col;
    ctx.fillRect(bx, 11, bw, bh);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(bx, 11, bw, 1.5);
  }

  // Animated kinetic ball arc showcasing the exact BallTrailDef style
  const orbitCx = cssW * 0.5;
  const orbitCy = cssH * 0.45;
  const ampX = Math.max(24, cssW * 0.28);
  const ampY = Math.max(10, cssH * 0.14);

  const samplePos = (sec: number): [number, number] => [
    orbitCx + Math.sin(sec * 2.4) * ampX,
    orbitCy + Math.sin(sec * 4.8) * ampY,
  ];

  const [headX, headY] = samplePos(t);
  let prevX = headX;
  let prevY = headY;
  const ballR = 4.8;

  for (let step = 1; step <= 6; step++) {
    const [px, py] = samplePos(t - step * 0.042);
    const frac = 1 - step / 7;
    const alpha = frac * 0.78;
    if (trail.style === 'ember' || trail.style === 'crown') {
      drawPolygon(ctx, px, py, ballR * 0.8 * frac, 4, step * 0.5);
      ctx.fillStyle = hexToRgba(step % 2 === 0 ? trail.sparkColor : trail.tailColor, alpha);
      ctx.fill();
    } else if (trail.style === 'gold-dot') {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.4, ballR * 0.75 * frac), 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(step === 1 ? trail.sparkColor : trail.tailColor, alpha);
      ctx.fill();
    } else {
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.4, ballR * 1.2 * frac);
      ctx.strokeStyle = hexToRgba(trail.tailColor, alpha);
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(px, py);
      ctx.stroke();
      if (trail.style === 'prism' || trail.style === 'ribbon') {
        ctx.lineWidth = Math.max(1, ballR * 0.55 * frac);
        ctx.strokeStyle = hexToRgba(trail.sparkColor, alpha * 0.85);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY + 2);
        ctx.lineTo(px, py + 2);
        ctx.stroke();
      }
    }
    prevX = px;
    prevY = py;
  }

  // Ball radial halo + crisp specular head (pre-baked radial wash)
  const halo = ctx.createRadialGradient(headX, headY, 2, headX, headY, 13);
  halo.addColorStop(0, hexToRgba(trail.tailColor, 0.5));
  halo.addColorStop(1, hexToRgba(trail.tailColor, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(headX, headY, ballR, 0, Math.PI * 2);
  ctx.fillStyle = trail.headColor;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = trail.tailColor;
  ctx.stroke();

  // Live chamfered paddle gliding smoothly along lower play lane
  const paddleX = orbitCx + Math.sin(t * 2.4) * (ampX * 0.52);
  const paddleY = cssH - 22;
  const paddleW = Math.min(82, Math.max(58, cssW * 0.34));
  drawPaddleChassis(ctx, paddleX, paddleY, paddleW, 12, paddleSkin);

  ctx.restore();
}
