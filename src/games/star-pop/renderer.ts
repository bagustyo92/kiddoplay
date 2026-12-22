import { getShotStyleById } from './hangar';
import type {
  BossEntity,
  CelebrationFriend,
  EnemyBullet,
  EnemyEntity,
  LaserBeamEntity,
  PickupEntity,
  ShipConfig,
  ShotStyleConfig,
  StarPopGameState,
} from './types';

export interface StarPopViewport {
  scale: number;
  offsetX: number;
  offsetY: number;
  arenaWidth: number;
  arenaHeight: number;
}

export function computeStarPopViewport(
  state: StarPopGameState,
  viewWidth: number,
  viewHeight: number
): StarPopViewport {
  const scale = Math.min(viewWidth / state.arenaWidth, viewHeight / state.arenaHeight);
  const drawW = state.arenaWidth * scale;
  const drawH = state.arenaHeight * scale;
  return {
    scale,
    offsetX: (viewWidth - drawW) * 0.5,
    offsetY: (viewHeight - drawH) * 0.5,
    arenaWidth: state.arenaWidth,
    arenaHeight: state.arenaHeight,
  };
}

export function screenToArena(
  screenX: number,
  screenY: number,
  vp: StarPopViewport
): { x: number; y: number } {
  return {
    x: (screenX - vp.offsetX) / vp.scale,
    y: (screenY - vp.offsetY) / vp.scale,
  };
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rotation = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = rotation - Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.65);
  ctx.bezierCurveTo(x - size * 1.15, y, x - size * 0.9, y - size * 0.95, x, y - size * 0.3);
  ctx.bezierCurveTo(x + size * 0.9, y - size * 0.95, x + size * 1.15, y, x, y + size * 0.65);
  ctx.closePath();
}

export function drawShotProjectile(
  ctx: CanvasRenderingContext2D,
  style: ShotStyleConfig,
  x: number,
  y: number,
  radius: number,
  colorIndex: number,
  time: number
): void {
  const fill = style.colors[colorIndex % style.colors.length];
  ctx.save();
  ctx.translate(x, y);

  if (style.id === 'starlight') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = style.outlineColor;
    ctx.lineWidth = 2.2;
    drawFivePointStar(ctx, 0, 0, radius * 1.15, radius * 0.52, time * 5 + colorIndex);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.id === 'bubble') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = style.outlineColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(-radius * 0.32, -radius * 0.32, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (style.id === 'rainbow') {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-radius * 0.52, -radius * 1.8, radius * 1.04, radius * 3.6, radius * 0.52);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-radius * 0.22, -radius * 1.3, radius * 0.44, radius * 2.6, radius * 0.22);
    ctx.fill();
  } else {
    ctx.fillStyle = fill;
    ctx.strokeStyle = style.outlineColor;
    ctx.lineWidth = 2.2;
    drawHeartPath(ctx, 0, 0, radius * 1.12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.18, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawShipModel(
  ctx: CanvasRenderingContext2D,
  ship: ShipConfig,
  x: number,
  y: number,
  scale: number,
  tilt: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.24);
  ctx.scale(scale, scale);

  const flameH = 18 + Math.sin(time * 28) * 5;
  ctx.fillStyle = ship.id === 'unicorn-jet' ? '#C77DFF' : '#FF922B';
  ctx.beginPath();
  ctx.moveTo(-11, 22);
  ctx.quadraticCurveTo(0, 26 + flameH, 11, 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ship.id === 'unicorn-jet' ? '#7BDFF2' : '#FFF3B0';
  ctx.beginPath();
  ctx.moveTo(-6, 22);
  ctx.quadraticCurveTo(0, 22 + flameH * 0.72, 6, 22);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ship.outlineColor;

  if (ship.id === 'bubble-ufo') {
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 10, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? ship.accentColor : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(i * 11, 13, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.arc(0, 2, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'candy-jet') {
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-34, 18);
    ctx.quadraticCurveTo(-22, 27, -12, 20);
    ctx.lineTo(12, 20);
    ctx.quadraticCurveTo(22, 27, 34, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(18, -18, 20, 8, 14, 24);
    ctx.lineTo(-14, 24);
    ctx.bezierCurveTo(-20, 8, -18, -18, 0, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.accentColor;
    ctx.fillRect(-13, 13, 26, 6);
  } else if (ship.id === 'bumble-ship') {
    const wingBeat = Math.sin(time * 24) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-26, 2 + wingBeat, 14, 9, -0.35, 0, Math.PI * 2);
    ctx.ellipse(26, 2 + wingBeat, 14, 9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.ellipse(0, -2, 22, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.secondaryColor;
    ctx.fillRect(-19, 8, 38, 6);
    ctx.fillRect(-15, 17, 30, 5);

    ctx.beginPath();
    ctx.moveTo(-7, -28);
    ctx.quadraticCurveTo(-14, -38, -10, -40);
    ctx.moveTo(7, -28);
    ctx.quadraticCurveTo(14, -38, 10, -40);
    ctx.stroke();
  } else if (ship.id === 'dino-shuttle') {
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-34, 8);
    ctx.lineTo(-22, 14);
    ctx.lineTo(-34, 24);
    ctx.lineTo(-14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(34, 8);
    ctx.lineTo(22, 14);
    ctx.lineTo(34, 24);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.bezierCurveTo(22, -20, 23, 8, 17, 25);
    ctx.lineTo(-17, 25);
    ctx.bezierCurveTo(-23, 8, -22, -20, 0, -35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.accentColor;
    ctx.beginPath();
    ctx.ellipse(0, 17, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (ship.id === 'starfish-fighter') {
    // 5-Pointed Winged Starfish Ship!
    ctx.fillStyle = ship.secondaryColor;
    drawFivePointStar(ctx, 0, 2, 36, 17, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    drawFivePointStar(ctx, 0, 2, 28, 14, 0);
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'unicorn-jet') {
    // Pastel Unicorn Jet with golden spiral horn & rainbow wings!
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-38, 4, -32, 24);
    ctx.lineTo(-12, 20);
    ctx.closePath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(38, 4, 32, 24);
    ctx.lineTo(12, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.bezierCurveTo(20, -18, 22, 6, 16, 24);
    ctx.lineTo(-16, 24);
    ctx.bezierCurveTo(-22, 6, -20, -18, 0, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden Unicorn Horn!
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.moveTo(-6, -26);
    ctx.lineTo(0, -45);
    ctx.lineTo(6, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'dragon-rocket') {
    // Friendly Dragon Wings & Horns!
    ctx.fillStyle = ship.accentColor;
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(-38, -8);
    ctx.lineTo(-32, 14);
    ctx.lineTo(-24, 10);
    ctx.lineTo(-22, 24);
    ctx.lineTo(-12, 20);
    ctx.closePath();
    ctx.moveTo(16, -2);
    ctx.lineTo(38, -8);
    ctx.lineTo(32, 14);
    ctx.lineTo(24, 10);
    ctx.lineTo(22, 24);
    ctx.lineTo(12, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(22, -20, 22, 6, 16, 24);
    ctx.lineTo(-16, 24);
    ctx.bezierCurveTo(-22, 6, -22, -20, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Little golden dragon horns
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-9, -24);
    ctx.lineTo(-17, -36);
    ctx.lineTo(-4, -30);
    ctx.closePath();
    ctx.moveTo(9, -24);
    ctx.lineTo(17, -36);
    ctx.lineTo(4, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'crown-cruiser') {
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(-36, 16);
    ctx.lineTo(-28, 25);
    ctx.lineTo(-12, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(36, 16);
    ctx.lineTo(28, 25);
    ctx.lineTo(12, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(22, -22, 24, 6, 18, 25);
    ctx.lineTo(-18, 25);
    ctx.bezierCurveTo(-24, 6, -22, -22, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.lineTo(-13, -34);
    ctx.lineTo(-4, -29);
    ctx.lineTo(0, -38);
    ctx.lineTo(4, -29);
    ctx.lineTo(13, -34);
    ctx.lineTo(10, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'galaxy-phoenix') {
    // Radiant Feathered Phoenix Wings!
    const flap = Math.sin(time * 16) * 3;
    ctx.fillStyle = ship.secondaryColor;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sign * 14, -6);
      ctx.lineTo(sign * 42, -10 + flap);
      ctx.lineTo(sign * 34, 6 + flap);
      ctx.lineTo(sign * 40, 16 + flap);
      ctx.lineTo(sign * 26, 20);
      ctx.lineTo(sign * 14, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.bezierCurveTo(20, -22, 22, 6, 15, 24);
    ctx.lineTo(-15, 24);
    ctx.bezierCurveTo(-22, 6, -20, -22, 0, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing aqua crest gem
    ctx.fillStyle = ship.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(6, -21);
    ctx.lineTo(0, -14);
    ctx.lineTo(-6, -21);
    ctx.closePath();
    ctx.fill();
  } else {
    // Default Star Rocket
    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(-33, 24);
    ctx.lineTo(-14, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, 4);
    ctx.lineTo(33, 24);
    ctx.lineTo(14, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(21, -22, 24, 5, 17, 24);
    ctx.lineTo(-17, 24);
    ctx.bezierCurveTo(-24, 5, -21, -22, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(9, -29, 14, -21, 15, -14);
    ctx.lineTo(-15, -14);
    ctx.bezierCurveTo(-14, -21, -9, -29, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.accentColor;
    ctx.fillRect(-16, 15, 32, 6);
  }

  // Cheerful smiling cockpit window shared by all 10 ships!
  const winY = ship.id === 'bubble-ufo' ? -6 : -1;
  ctx.fillStyle = ship.windowColor;
  ctx.strokeStyle = ship.outlineColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, winY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#233240';
  ctx.beginPath();
  ctx.arc(-4.3, winY - 1.5, 2.5, 0, Math.PI * 2);
  ctx.arc(4.3, winY - 1.5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-3.5, winY - 2.5, 0.95, 0, Math.PI * 2);
  ctx.arc(5.1, winY - 2.5, 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#233240';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, winY + 2, 4.2, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.restore();
}

interface ArenaSpacePalette {
  top: string;
  mid: string;
  bottom: string;
  starA: string;
  starB: string;
}

/**
 * Playfield space palettes stay richly dark in both Light and Dark app themes
 * (DESIGN.md dark-arena rule) while preserving each world's distinct hue.
 */
const ARENA_PALETTES: Record<StarPopGameState['world']['id'], ArenaSpacePalette> = {
  cloudy: {
    top: '#102042',
    mid: '#193563',
    bottom: '#254C82',
    starA: '#FFF3B0',
    starB: '#A8F0FF',
  },
  candy: {
    top: '#241238',
    mid: '#3D1D56',
    bottom: '#5A296B',
    starA: '#FFF3B0',
    starB: '#FFB3D9',
  },
  bubble: {
    top: '#0C1E36',
    mid: '#113554',
    bottom: '#17506E',
    starA: '#B2F7EF',
    starB: '#FFF3B0',
  },
  galaxy: {
    top: '#121636',
    mid: '#1E275E',
    bottom: '#2C3A82',
    starA: '#FFE66D',
    starB: '#B8F2E6',
  },
  cosmos: {
    top: '#0E1230',
    mid: '#1E1D52',
    bottom: '#32296E',
    starA: '#72EFDD',
    starB: '#FFE66D',
  },
};

function drawBackground(
  ctx: CanvasRenderingContext2D,
  state: StarPopGameState,
  viewW: number,
  viewH: number,
  calm: boolean
): void {
  const w = state.world;
  const pal = ARENA_PALETTES[w.id];
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  const scroll = calm ? 0 : state.scrollOffset;
  const t = calm ? 0 : state.elapsed;

  // Ambient twinkling starfield across every space sector
  for (let i = 0; i < 28; i++) {
    const sx = (i * 97 + 29) % viewW;
    const sy = ((i * 113 + scroll * (0.35 + (i % 3) * 0.25)) % (viewH + 20)) - 10;
    const twinkle = calm ? 0.65 : 0.42 + 0.52 * Math.sin(t * 3.1 + i * 1.7);
    ctx.fillStyle = i % 3 === 0 ? pal.starA : i % 3 === 1 ? pal.starB : '#FFFFFF';
    ctx.globalAlpha = twinkle;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 2.8 : 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (w.id === 'cloudy') {
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 197 + 45) % (viewW + 140)) - 70;
      const cy = ((i * 173 + scroll * (0.52 + (i % 3) * 0.18)) % (viewH + 140)) - 70;
      const r = 22 + (i % 3) * 11;
      ctx.fillStyle = 'rgba(186, 224, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx - r * 0.75 + r * 0.72, cy + r * 0.25);
      ctx.arc(cx - r * 0.75, cy + r * 0.25, r * 0.72, 0, Math.PI * 2);
      ctx.moveTo(cx + r * 0.75 + r * 0.72, cy + r * 0.25);
      ctx.arc(cx + r * 0.75, cy + r * 0.25, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (w.id === 'candy') {
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 223 + 60) % (viewW + 120)) - 60;
      const cy = ((i * 211 + scroll * 0.45) % (viewH + 140)) - 70;
      const r = 22 + (i % 3) * 10;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 179, 217, 0.18)' : 'rgba(255, 243, 176, 0.16)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 214, 236, 0.26)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.55, r * 0.42, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const sx = (i * 97 + 31) % viewW;
      const sy = ((i * 131 + scroll * 0.85) % (viewH + 40)) - 20;
      ctx.fillStyle = i % 3 === 0 ? '#FFF3B0' : i % 3 === 1 ? '#FFB3D9' : '#7BDFF2';
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.roundRect(sx, sy, 10, 4, 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (w.id === 'bubble') {
    for (let i = 0; i < 16; i++) {
      const bx = (i * 113 + Math.sin(t + i) * 14 + viewW) % viewW;
      const by = ((i * 149 + scroll * (0.55 + (i % 3) * 0.2)) % (viewH + 80)) - 40;
      const r = 10 + (i % 4) * 8;
      ctx.strokeStyle = 'rgba(168, 240, 255, 0.28)';
      ctx.fillStyle = 'rgba(114, 239, 221, 0.1)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (w.id === 'cosmos') {
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const yBase = viewH * (0.22 + b * 0.28) + Math.sin(t * 0.8 + b) * 28;
      ctx.fillStyle =
        b === 0
          ? 'rgba(114, 239, 221, 0.12)'
          : b === 1
            ? 'rgba(244, 185, 255, 0.12)'
            : 'rgba(255, 217, 61, 0.09)';
      ctx.beginPath();
      ctx.ellipse(viewW * 0.5, yBase, viewW * 0.72, 60, -0.14 + b * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const cx = (i * 137 + 42) % viewW;
      const cy = ((i * 151 + scroll * (0.48 + (i % 3) * 0.22)) % (viewH + 80)) - 40;
      const r = 10 + (i % 3) * 5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(114, 239, 221, 0.24)' : 'rgba(255, 214, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.65, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.65, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // galaxy: faint constellation lines & ringed planet silhouette
    ctx.save();
    ctx.strokeStyle = 'rgba(183, 191, 224, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(viewW * 0.82, viewH * 0.28, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(viewW * 0.82, viewH * 0.28, 56, 14, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle cockpit reticle corner ticks framing the dark space viewport
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 244, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const m = 16;
  const arm = 18;
  ctx.beginPath();
  ctx.moveTo(m, viewH - m - arm);
  ctx.lineTo(m, viewH - m);
  ctx.lineTo(m + arm, viewH - m);
  ctx.moveTo(viewW - m - arm, viewH - m);
  ctx.lineTo(viewW - m, viewH - m);
  ctx.lineTo(viewW - m, viewH - m - arm);
  ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  if (e.entryDelay > 0) return;

  ctx.save();
  const isCharging = e.chargeTimer > 0;
  const isDiveWarn = e.diveState === 'telegraph';
  const jitterX = (isCharging && e.archetype === 'burst') || isDiveWarn ? Math.sin(time * 65) * 4 : 0;
  ctx.translate(e.x + jitterX, e.y);

  let rot = Math.sin(time * 6 + e.phase) * 0.08;
  let sx = 1;
  let sy = 1;
  if (isCharging) {
    if (e.archetype === 'puffer' || e.archetype === 'split-orb') {
      const puff = 1 + (0.42 - e.chargeTimer) * 0.45;
      sx = puff;
      sy = puff;
    } else if (e.archetype === 'spinner' || e.archetype === 'mini-spiral') {
      rot += (0.42 - e.chargeTimer) * 14;
    } else if (e.archetype === 'aimed-fan') {
      rot += Math.sin(time * 32) * 0.22;
    }
  } else if (e.attackFlash > 0) {
    sx = 0.9;
    sy = 1.14;
  }

  if (e.hitFlash > 0) {
    sx *= 1.12;
    sy *= 0.9;
  }

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  const r = e.radius;

  // Telegraph ring for charge shot OR Galaga dive warning!
  if (isCharging || isDiveWarn) {
    ctx.fillStyle = isDiveWarn ? 'rgba(255, 217, 61, 0.45)' : 'rgba(255, 243, 176, 0.42)';
    ctx.strokeStyle = isDiveWarn ? '#FF922B' : '#FF5D8F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 8 + Math.sin(time * 35) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  if (e.kind === 'bonus-pinata') {
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FFD93D';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    drawFivePointStar(ctx, 0, 0, r * 1.15, r * 0.65, time * 1.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    drawCuteFace(ctx, 0, 1, 7, false);
  } else if (e.kind === 'balloon-cloud') {
    const puffs: Array<[number, number, number]> = [
      [-r * 0.52, r * 0.15, r * 0.55],
      [r * 0.52, r * 0.15, r * 0.55],
      [0, -r * 0.18, r * 0.68],
      [0, r * 0.22, r * 0.56],
    ];
    ctx.strokeStyle = '#5BA4CF';
    ctx.lineWidth = 6;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = e.hitFlash > 0 ? '#FFF9C4' : '#FFFFFF';
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCuteFace(ctx, 0, 3, 7, isCharging);
  } else if (e.kind === 'paper-bird') {
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : isCharging ? '#FFE066' : '#FFD166';
    ctx.strokeStyle = '#C97A00';
    const flap = Math.sin(time * (isCharging ? 28 : 12) + e.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.65);
    ctx.lineTo(-r * 1.15, -r * 0.35 + flap);
    ctx.lineTo(0, -r * 0.55);
    ctx.lineTo(r * 1.15, -r * 0.35 + flap);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, -2, 6, isCharging);
  } else if (e.kind === 'windmill-spinner') {
    // Colorful Spinning Pinwheel!
    ctx.save();
    ctx.rotate(time * (isCharging ? 10 : 4.2));
    const bladeColors = ['#FF6B9D', '#FFD93D', '#64DFDF', '#6BCB77'];
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2);
      ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : bladeColors[k];
      ctx.strokeStyle = '#2B3A67';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.65, r * 1.1, 0);
      ctx.quadraticCurveTo(r * 0.6, r * 0.45, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B3A67';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 1, 5.5, isCharging);
  } else if (e.kind === 'swirl-candy') {
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FF8FAB';
    ctx.strokeStyle = '#B8295E';
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(-r * 1.35, -r * 0.55);
    ctx.lineTo(-r * 1.35, r * 0.55);
    ctx.closePath();
    ctx.moveTo(r * 0.8, 0);
    ctx.lineTo(r * 1.35, -r * 0.55);
    ctx.lineTo(r * 1.35, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 1, 6.5, isCharging);
  } else if (e.kind === 'donut-ufo') {
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FF9A44';
    ctx.strokeStyle = '#A84E00';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 1.15, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF7EB6';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isCharging ? '#FFF3B0' : '#A8F0FF';
    ctx.strokeStyle = '#2D7CA8';
    ctx.beginPath();
    ctx.arc(0, -4, r * 0.56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, -10, 5.5, isCharging);
  } else if (e.kind === 'gummy-tank') {
    // Plump Gummy Bear Armored Candy Tank!
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#52C472';
    ctx.strokeStyle = '#1E6B38';
    // Cute round gummy ears
    ctx.beginPath();
    ctx.arc(-r * 0.62, -r * 0.62, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.62, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rounded gummy body
    ctx.beginPath();
    ctx.roundRect(-r * 0.92, -r * 0.72, r * 1.84, r * 1.52, r * 0.55);
    ctx.fill();
    ctx.stroke();
    // Belly cannon gem
    ctx.fillStyle = isCharging ? '#FF5D8F' : '#FFD93D';
    ctx.beginPath();
    ctx.arc(0, r * 0.42, 7.5, 0, Math.PI * 2);
    ctx.fill();
    drawCuteFace(ctx, 0, -4, 7.5, isCharging);
  } else if (e.kind === 'space-jelly') {
    ctx.strokeStyle = '#FFB3E6';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let t = -1; t <= 1; t++) {
      const sway = Math.sin(time * 9 + e.phase + t) * 5;
      ctx.beginPath();
      ctx.moveTo(t * 10, r * 0.3);
      ctx.quadraticCurveTo(t * 12 + sway, r * 0.8, t * 9 - sway, r * 1.15);
      ctx.stroke();
    }
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#C77DFF';
    ctx.strokeStyle = '#6A2C91';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, Math.PI, 0);
    ctx.quadraticCurveTo(r * 0.85, r * 0.45, 0, r * 0.35);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.45, -r * 0.85, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, -4, 6.5, isCharging);
  } else if (e.kind === 'starfish') {
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FF9F1C';
    ctx.strokeStyle = '#B85C00';
    drawFivePointStar(ctx, 0, 0, r * 1.12, r * 0.55, time * 1.6 + e.phase);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 1, 6, isCharging);
  } else if (e.kind === 'bubble-clam') {
    // Pastel Sea Clam that opens wide with a glowing pearl during charge!
    const openGap = isCharging ? 9 : 3;
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FF8FAB';
    ctx.strokeStyle = '#9D174D';
    ctx.beginPath();
    ctx.ellipse(0, -openGap, r * 1.05, r * 0.6, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, openGap, r * 1.05, r * 0.55, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Pearl inside!
    ctx.fillStyle = isCharging ? '#FFF3B0' : '#FFFFFF';
    ctx.strokeStyle = '#64DFDF';
    ctx.beginPath();
    ctx.arc(0, 1, isCharging ? 10 : 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, -openGap - 5, 6, isCharging);
  } else if (e.kind === 'mini-comet') {
    ctx.fillStyle = 'rgba(255, 217, 61, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.2);
    ctx.lineTo(0, -r * 1.75);
    ctx.lineTo(r * 0.6, -r * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#4D96FF';
    ctx.strokeStyle = '#1D4E9E';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 2, 6.5, isCharging);
  } else if (e.kind === 'meteor-crab') {
    // Cute Cosmic Scuttling Crab!
    const pinch = Math.sin(time * 12 + e.phase) * 0.2;
    ctx.fillStyle = '#FF595E';
    ctx.strokeStyle = '#9D0208';
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(sign * r * 0.95, -r * 0.2);
      ctx.rotate(sign * pinch);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#FF7B54';
    ctx.beginPath();
    ctx.ellipse(0, 3, r * 0.98, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 2, 7.5, isCharging);
  } else if (e.kind === 'prism-drone') {
    // Faceted Glowing Crystal Prism Drone (Mini-Laser shooter!)
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : isCharging ? '#FFF3B0' : '#72EFDD';
    ctx.strokeStyle = '#0077B6';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.9, 0);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(-r * 0.9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(r * 0.4, 0);
    ctx.lineTo(0, r * 0.9);
    ctx.lineTo(-r * 0.4, 0);
    ctx.closePath();
    ctx.fill();
    drawCuteFace(ctx, 0, 1, 6, isCharging);
  } else if (e.kind === 'crystal-captain') {
    // Faceted Royal Crystal Captain!
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#C77DFF';
    ctx.strokeStyle = '#4A148C';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 3;
      const px = Math.cos(ang) * r * 1.05;
      const py = Math.sin(ang) * r * 1.05;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 2, 7.5, isCharging);
  } else {
    // goofy-alien
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#6BCB77';
    ctx.strokeStyle = '#1F7A3E';
    ctx.beginPath();
    ctx.moveTo(-10, -r * 0.75);
    ctx.lineTo(-15, -r * 1.2);
    ctx.moveTo(10, -r * 0.75);
    ctx.lineTo(15, -r * 1.2);
    ctx.stroke();
    ctx.fillStyle = isCharging ? '#FF5D8F' : '#FFD93D';
    ctx.beginPath();
    ctx.arc(-15, -r * 1.2, isCharging ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.arc(15, -r * 1.2, isCharging ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : '#6BCB77';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, 0, 2, 7.5, isCharging);
  }

  // Little Golden Crown on Captain enemies!
  if (e.isCaptain) {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -r * 0.78);
    ctx.lineTo(-17, -r * 1.15);
    ctx.lineTo(-5, -r * 0.92);
    ctx.lineTo(0, -r * 1.24);
    ctx.lineTo(5, -r * 0.92);
    ctx.lineTo(17, -r * 1.15);
    ctx.lineTo(14, -r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Power-up carrier sparkle halo
  if (e.dropPowerUp) {
    ctx.strokeStyle = '#FFD93D';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 9 + Math.sin(time * 8) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  // Crisp Mini HP Bar (appears only after first hit so undamaged formations stay clean!)
  if (e.hp < e.maxHp && e.hp > 0) {
    const barW = Math.max(30, e.radius * 1.45);
    const barH = 5.5;
    const bx = e.x - barW * 0.5;
    const by = e.y - e.radius - (e.isCaptain ? 18 : 11);
    const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));

    ctx.save();
    ctx.fillStyle = 'rgba(20, 28, 46, 0.55)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, barW + 2, barH + 2, 4);
    ctx.fill();

    ctx.fillStyle = ratio > 0.55 ? '#6BCB77' : ratio > 0.28 ? '#FFD93D' : '#FF5D8F';
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(3, barW * ratio), barH, 3);
    ctx.fill();
    ctx.restore();
  }
}

function drawCuteFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  eyeSpread: number,
  surprised: boolean
): void {
  ctx.fillStyle = 'rgba(255, 118, 155, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - eyeSpread * 1.55, cy + 4, 4.2, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeSpread * 1.55, cy + 4, 4.2, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#233240';
  ctx.beginPath();
  ctx.arc(cx - eyeSpread, cy - 1, 3.2, 0, Math.PI * 2);
  ctx.arc(cx + eyeSpread, cy - 1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx - eyeSpread + 1, cy - 2.1, 1.2, 0, Math.PI * 2);
  ctx.arc(cx + eyeSpread + 1, cy - 2.1, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#233240';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  if (surprised) {
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(cx, cy + 5.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 3, 4.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
}

function drawBoss(ctx: CanvasRenderingContext2D, b: BossEntity, time: number): void {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.phase2) {
    const hue = (time * 160) % 360;
    ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.7)`;
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, b.def.radius * 1.22 + Math.sin(time * 10) * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (b.telegraphTimer > 0) {
    const pulse = 1 + Math.sin(time * 28) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255, 243, 176, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, b.def.radius * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (b.attackAnimTimer > 0) {
    const kick = Math.sin((b.attackAnimTimer / 0.34) * Math.PI);
    ctx.scale(1 + kick * 0.1, 1 - kick * 0.08);
  }
  if (b.hitFlash > 0) {
    ctx.scale(1.05, 0.95);
  }

  const r = b.def.radius;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  let faceY = 2;

  if (b.def.kind === 'fluffy-blimp') {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#C97A00';
    ctx.beginPath();
    ctx.roundRect(-24, r * 0.45, 48, 20, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF6B9D';
    ctx.strokeStyle = '#B8295E';
    ctx.beginPath();
    ctx.ellipse(-r * 0.95, 0, 16, 22, 0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.95, 0, 16, 22, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = b.hitFlash > 0 ? '#FFF9DB' : '#FFFFFF';
    ctx.strokeStyle = '#2C8EC9';
    ctx.beginPath();
    ctx.ellipse(0, -4, r * 1.05, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7BDFF2';
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -10, r * 1.7, 14, 7);
    ctx.fill();
    faceY = -4;
  } else if (b.def.kind === 'king-puff') {
    const puffs: Array<[number, number, number]> = [
      [-r * 0.56, r * 0.16, r * 0.52],
      [r * 0.56, r * 0.16, r * 0.52],
      [-r * 0.3, -r * 0.22, r * 0.56],
      [r * 0.3, -r * 0.22, r * 0.56],
      [0, r * 0.24, r * 0.62],
    ];
    ctx.strokeStyle = '#4B97C9';
    ctx.lineWidth = 9;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = b.hitFlash > 0 ? '#FFF9DB' : '#FFFFFF';
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 4.5;

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D98B00';
    ctx.beginPath();
    ctx.moveTo(-26, -r * 0.62);
    ctx.lineTo(-32, -r * 1.02);
    ctx.lineTo(-10, -r * 0.8);
    ctx.lineTo(0, -r * 1.1);
    ctx.lineTo(10, -r * 0.8);
    ctx.lineTo(32, -r * 1.02);
    ctx.lineTo(26, -r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (b.def.kind === 'lollipop-turret') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C94A76';
    ctx.beginPath();
    ctx.roundRect(-8, r * 0.55, 16, 36, 8);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(time * (b.phase2 ? 3.2 : 1.8));
    ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : '#FF8FAB';
    ctx.strokeStyle = '#B8295E';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFF3B0';
    ctx.lineWidth = 7;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.6, (k * Math.PI) / 2, (k * Math.PI) / 2 + 0.95);
      ctx.stroke();
    }
    ctx.restore();
    faceY = 0;
  } else if (b.def.kind === 'captain-donut') {
    ctx.fillStyle = b.hitFlash > 0 ? '#FFF3D6' : '#FFAD5A';
    ctx.strokeStyle = '#A84E00';
    ctx.beginPath();
    ctx.ellipse(0, 12, r * 1.18, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF7EB6';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 1.04, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprinkleColors = ['#FFD93D', '#6BCB77', '#64DFDF', '#FFFFFF', '#C77DFF'];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + time * 0.5;
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r * 0.72, 6 + Math.sin(ang) * r * 0.26, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#A8F0FF';
    ctx.strokeStyle = '#2D7CA8';
    ctx.beginPath();
    ctx.arc(0, -8, r * 0.6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    faceY = -22;
  } else if (b.def.kind === 'starfish-boss') {
    ctx.save();
    ctx.rotate(time * (b.phase2 ? 2.4 : 1.2));
    ctx.fillStyle = b.hitFlash > 0 ? '#FFF9DB' : '#FF9F1C';
    ctx.strokeStyle = '#B85C00';
    drawFivePointStar(ctx, 0, 0, r * 1.15, r * 0.56, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#64DFDF';
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r * 0.78, Math.sin(ang) * r * 0.78, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    faceY = 2;
  } else if (b.def.kind === 'giggle-octo') {
    ctx.strokeStyle = '#9B5DE5';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(time * (b.phase2 ? 8 : 5.5) + i * 1.1) * 14;
      ctx.beginPath();
      ctx.moveTo(i * 22, r * 0.28);
      ctx.quadraticCurveTo(i * 28 + sway, r * 0.78, i * 24 - sway, r * 1.05);
      ctx.stroke();
    }

    ctx.fillStyle = b.hitFlash > 0 ? '#F3D9FA' : '#B16CEA';
    ctx.strokeStyle = '#5F259F';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -4, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64DFDF';
    ctx.beginPath();
    ctx.arc(-24, -r * 0.45, 9, 0, Math.PI * 2);
    ctx.arc(24, -r * 0.45, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.def.kind === 'ufo-twins') {
    ctx.strokeStyle = '#FFD93D';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.lineTo(42, 4);
    ctx.stroke();

    for (const sign of [-1, 1]) {
      const ox = sign * 42;
      const bob = Math.sin(time * 7 + sign) * 6;
      ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : sign < 0 ? '#4D96FF' : '#FF6B9D';
      ctx.strokeStyle = '#2B3A67';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ox, 8 + bob, 40, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#B8F2E6';
      ctx.beginPath();
      ctx.arc(ox, 0 + bob, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    faceY = -4;
  } else if (b.def.kind === 'prism-sentinel') {
    // World 5 Mini-Boss: Orbiting Shimmering Crystal Guardian!
    for (let i = 0; i < 4; i++) {
      const ang = time * (b.phase2 ? 2.6 : 1.5) + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * r * 1.15;
      const sy = Math.sin(ang) * r * 0.8;
      ctx.fillStyle = i % 2 === 0 ? '#72EFDD' : '#F4B9FF';
      ctx.strokeStyle = '#3B1E8C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16);
      ctx.lineTo(sx + 11, sy);
      ctx.lineTo(sx, sy + 16);
      ctx.lineTo(sx - 11, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : '#9B5DE5';
    ctx.strokeStyle = '#3B1E8C';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.lineTo(r * 0.85, 0);
    ctx.lineTo(0, r * 0.96);
    ctx.lineTo(-r * 0.85, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    faceY = 0;
  } else if (b.def.kind === 'empress-nova') {
    // Stage 20 Grand Finale Boss: Radiant Crystal Star Empress!
    const hue = (time * 90) % 360;
    const flap = Math.sin(time * 7) * 8;
    for (const sign of [-1, 1]) {
      ctx.fillStyle = `hsl(${(hue + sign * 40 + 360) % 360}, 90%, 72%)`;
      ctx.strokeStyle = '#3E1D7A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sign * 34, -10);
      ctx.lineTo(sign * (r * 1.48), -32 + flap);
      ctx.lineTo(sign * (r * 1.24), 8 + flap);
      ctx.lineTo(sign * (r * 1.38), 34 + flap);
      ctx.lineTo(sign * 42, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glowing Star Empress Body
    ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : '#FFD93D';
    ctx.strokeStyle = '#B86B00';
    ctx.lineWidth = 5;
    drawFivePointStar(ctx, 0, 2, r * 0.95, r * 0.58, Math.sin(time * 2) * 0.08);
    ctx.fill();
    ctx.stroke();

    // Royal Crystal Tiara
    ctx.fillStyle = '#72EFDD';
    ctx.strokeStyle = '#1D4E89';
    ctx.beginPath();
    ctx.moveTo(-26, -r * 0.56);
    ctx.lineTo(-34, -r * 0.98);
    ctx.lineTo(-10, -r * 0.76);
    ctx.lineTo(0, -r * 1.12);
    ctx.lineTo(10, -r * 0.76);
    ctx.lineTo(34, -r * 0.98);
    ctx.lineTo(26, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    faceY = 4;
  } else {
    // Disco Alien King
    const discoHue = (time * 140) % 360;
    ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : `hsl(${discoHue}, 82%, 64%)`;
    ctx.strokeStyle = '#2D1E6B';
    ctx.beginPath();
    ctx.ellipse(0, 14, r * 1.2, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = `hsl(${(discoHue + i * 48) % 360}, 95%, 70%)`;
      ctx.beginPath();
      ctx.arc(i * 22, 18, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#6BCB77';
    ctx.strokeStyle = '#1E7438';
    ctx.beginPath();
    ctx.arc(0, -14, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D98B00';
    ctx.beginPath();
    ctx.moveTo(-22, -r * 0.62);
    ctx.lineTo(-28, -r * 0.96);
    ctx.lineTo(-8, -r * 0.78);
    ctx.lineTo(0, -r * 1.05);
    ctx.lineTo(8, -r * 0.78);
    ctx.lineTo(28, -r * 0.96);
    ctx.lineTo(22, -r * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    faceY = -22;
  }

  const eyeSpread = b.def.isGiant ? 22 : 18;
  for (const sign of [-1, 1]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#233240';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sign * eyeSpread, faceY - 4, b.def.isGiant ? 12.5 : 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (b.mood === 'dizzy') {
      ctx.strokeStyle = '#233240';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sign * eyeSpread, faceY - 4, 5, time * 8, time * 8 + Math.PI * 1.4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#233240';
      ctx.beginPath();
      ctx.arc(sign * eyeSpread, faceY - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sign * eyeSpread + 2, faceY - 6, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cheekR = b.mood === 'puff' ? 12 : 8;
  ctx.fillStyle = 'rgba(255, 110, 155, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-eyeSpread - 12, faceY + 11, cheekR, cheekR * 0.7, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeSpread + 12, faceY + 11, cheekR, cheekR * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#233240';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  if (b.mood === 'puff' || b.mood === 'oops') {
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(0, faceY + 15, b.mood === 'puff' ? 10 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (b.mood === 'super') {
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(0, faceY + 8, 12, 0.05, Math.PI - 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, faceY + 8, 11, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLaserBeam(
  ctx: CanvasRenderingContext2D,
  lb: LaserBeamEntity,
  arenaHeight: number,
  time: number
): void {
  ctx.save();
  const beamH = arenaHeight - lb.startY + 40;

  if (lb.phase === 'telegraph') {
    const blink = 0.32 + 0.35 * Math.abs(Math.sin(time * 16));
    ctx.fillStyle = `rgba(255, 93, 143, ${blink * 0.45})`;
    ctx.fillRect(lb.x - lb.width * 0.5, lb.startY, lb.width, beamH);

    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 + blink * 0.45})`;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(lb.x - lb.width * 0.5, lb.startY);
    ctx.lineTo(lb.x - lb.width * 0.5, arenaHeight + 20);
    ctx.moveTo(lb.x + lb.width * 0.5, lb.startY);
    ctx.lineTo(lb.x + lb.width * 0.5, arenaHeight + 20);
    ctx.stroke();
    ctx.setLineDash([]);

    const badgeR = lb.owner === 'enemy' ? 12 : 16;
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D90429';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY + 20, badgeR + Math.sin(time * 24) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp vector exclamation mark (zero font/emoji dependency)
    const s = lb.owner === 'enemy' ? 0.78 : 1;
    ctx.fillStyle = '#D90429';
    ctx.beginPath();
    ctx.roundRect(lb.x - 2.4 * s, lb.startY + 20 - 8.5 * s, 4.8 * s, 10.5 * s, 2.4 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY + 20 + 6.4 * s, 2.7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const fadeMult = lb.phase === 'fade' ? Math.max(0, lb.timer / lb.duration) : 1;
    const w = lb.width * (0.94 + Math.sin(time * 40) * 0.08) * fadeMult;

    ctx.globalAlpha = 0.55 * fadeMult;
    ctx.fillStyle = lb.color;
    ctx.fillRect(lb.x - w * 0.65, lb.startY, w * 1.3, beamH);

    ctx.globalAlpha = 0.92 * fadeMult;
    const hue = (time * 240) % 360;
    ctx.fillStyle = lb.color === '#FFD93D' ? `hsl(${hue}, 95%, 64%)` : lb.color;
    ctx.fillRect(lb.x - w * 0.48, lb.startY, w * 0.96, beamH);

    ctx.globalAlpha = fadeMult;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lb.x - w * 0.22, lb.startY, w * 0.44, beamH);

    ctx.beginPath();
    ctx.arc(lb.x, lb.startY, w * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.closePath();
}

function drawSpikyCirclePath(
  ctx: CanvasRenderingContext2D,
  spikes: number,
  outerR: number,
  innerR: number,
  rot: number
): void {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / spikes;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnemyBullet(ctx: CanvasRenderingContext2D, eb: EnemyBullet): void {
  const speed = Math.hypot(eb.vx, eb.vy) || 1;
  const dirX = eb.vx / speed;
  const dirY = eb.vy / speed;
  const flightAngle = Math.atan2(eb.vy, eb.vx);

  // DANGER VISUAL LANGUAGE:
  // Always dark charcoal-crimson core + blazing neon crimson-red sharp rim + motion trail
  // (Zero yellow/gold/mint/friendly circles or stars!)
  const dangerCore = '#2B0718';
  const dangerMid = '#D90429';
  const dangerNeon = '#FF2A5B';

  ctx.save();
  ctx.translate(eb.x, eb.y);

  // 1. Short crisp danger trajectory trail behind the bullet
  ctx.save();
  const trailLen = eb.radius * 2.1;
  const trailGrad = ctx.createLinearGradient(0, 0, -dirX * trailLen, -dirY * trailLen);
  trailGrad.addColorStop(0, 'rgba(255, 42, 91, 0.58)');
  trailGrad.addColorStop(1, 'rgba(43, 7, 24, 0)');
  ctx.strokeStyle = trailGrad;
  ctx.lineWidth = eb.radius * 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-dirX * trailLen, -dirY * trailLen);
  ctx.stroke();
  ctx.restore();

  const pulse = 1 + Math.sin(eb.age * (eb.shape === 'split' ? 22 : 13)) * 0.09;
  ctx.scale(pulse, pulse);

  // Subtle dark-red warning aura for contrast on both light & dark worlds
  ctx.fillStyle = 'rgba(255, 36, 76, 0.34)';
  ctx.beginPath();
  ctx.arc(0, 0, eb.radius + 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (eb.shape === 'split') {
    // Pulsing Spiky Mini-Bomb with flashing fuse spark & angry cartoon eyes!
    ctx.fillStyle = dangerCore;
    ctx.strokeStyle = dangerNeon;
    ctx.lineWidth = 3.6;
    drawSpikyCirclePath(ctx, 10, eb.radius * 1.25, eb.radius * 0.84, eb.age * 3.5);
    ctx.fill();
    ctx.stroke();

    // Inner crimson danger ring
    ctx.fillStyle = dangerMid;
    ctx.beginPath();
    ctx.arc(0, 0, eb.radius * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Flashing hazard spark on top
    const sparkR = Math.floor(eb.age * 14) % 2 === 0 ? 5.5 : 3.2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -eb.radius * 1.15, sparkR, 0, Math.PI * 2);
    ctx.fill();

    // Grumpy furrowed eyes (> <) so kids instantly recognize "ouch! dodge!"
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-1.5, 0);
    ctx.lineTo(-6, 3);
    ctx.moveTo(6, -3);
    ctx.lineTo(1.5, 0);
    ctx.lineTo(6, 3);
    ctx.stroke();
  } else if (eb.shape === 'diamond' || eb.shape === 'star') {
    // Sharp Velocity-Aligned Danger Dart / Fang (replaces confusing enemy star shape!)
    ctx.rotate(flightAngle);
    const r = eb.radius;
    ctx.fillStyle = dangerCore;
    ctx.strokeStyle = dangerNeon;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 1.48, 0); // Razor-sharp front tip
    ctx.lineTo(-r * 0.4, r * 0.92);
    ctx.lineTo(-r * 1.05, r * 0.45);
    ctx.lineTo(-r * 0.65, 0);
    ctx.lineTo(-r * 1.05, -r * 0.45);
    ctx.lineTo(-r * 0.4, -r * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright crimson inner core stripe
    ctx.fillStyle = dangerNeon;
    ctx.beginPath();
    ctx.moveTo(r * 0.92, 0);
    ctx.lineTo(-r * 0.2, r * 0.36);
    ctx.lineTo(-r * 0.2, -r * 0.36);
    ctx.closePath();
    ctx.fill();
  } else {
    // Spinning 8-Spike Thorn Ball (clearly sharp & hazardous vs friendly gift boxes!)
    ctx.fillStyle = dangerCore;
    ctx.strokeStyle = dangerNeon;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    drawSpikyCirclePath(ctx, 8, eb.radius * 1.26, eb.radius * 0.74, eb.age * 4.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dangerMid;
    ctx.beginPath();
    ctx.arc(0, 0, eb.radius * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Cute tiny grumpy eyes on regular spiky orbs
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eb.radius * 0.22, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(eb.radius * 0.22, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPickupSymbol(ctx: CanvasRenderingContext2D, item: PickupEntity): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (item.kind === 'weapon') {
    const wt = item.weaponType ?? 'starlight';
    if (wt === 'starlight') {
      ctx.fillStyle = '#FFF3B0';
      ctx.strokeStyle = '#7F4F00';
      ctx.lineWidth = 2.4;
      drawFivePointStar(ctx, 0, 0, 12.5, 6, 0);
      ctx.fill();
      ctx.stroke();
    } else if (wt === 'bubble') {
      ctx.fillStyle = '#A8F0FF';
      ctx.strokeStyle = '#124E66';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-3.6, -3.6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (wt === 'rainbow') {
      const bars = ['#E63946', '#FFD93D', '#38E58B'];
      bars.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.strokeStyle = '#1D2750';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-11, -9 + i * 6.5, 22, 4.8, 2.4);
        ctx.fill();
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = '#FF5D8F';
      ctx.strokeStyle = '#8C1443';
      ctx.lineWidth = 2.4;
      drawHeartPath(ctx, 0, 1, 11.5);
      ctx.fill();
      ctx.stroke();
    }
  } else if (item.kind === 'wingmen') {
    ctx.fillStyle = '#1D2750';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 12, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A8F0FF';
    ctx.strokeStyle = '#1D2750';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 1, 7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'shield') {
    const arcs: Array<[number, string]> = [
      [11, '#E63946'],
      [8, '#F7B32B'],
      [5, '#3B82F6'],
    ];
    ctx.lineWidth = 3.2;
    for (const [ar, col] of arcs) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(0, 6, ar, Math.PI, 0);
      ctx.stroke();
    }
  } else if (item.kind === 'nova') {
    ctx.fillStyle = '#FF7B54';
    ctx.strokeStyle = '#7A1D0E';
    ctx.lineWidth = 2.2;
    drawSpikyCirclePath(ctx, 8, 12.5, 6.2, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF6CF';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'magnet') {
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, 0, Math.PI);
    ctx.moveTo(-7.5, 1);
    ctx.lineTo(-7.5, -7.5);
    ctx.moveTo(7.5, 1);
    ctx.lineTo(7.5, -7.5);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1D2750';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10, -9.5, 5, 4.5);
    ctx.strokeRect(-10, -9.5, 5, 4.5);
    ctx.fillRect(5, -9.5, 5, 4.5);
    ctx.strokeRect(5, -9.5, 5, 4.5);
  } else {
    ctx.fillStyle = '#E63946';
    ctx.strokeStyle = '#801420';
    ctx.lineWidth = 2.4;
    drawHeartPath(ctx, 0, 1, 11.5);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  item: PickupEntity,
  time: number,
  playerX: number,
  playerY: number,
  magnetRadius: number
): void {
  const distToPlayer = Math.hypot(playerX - item.x, playerY - item.y);

  // COLLECTIBLE CUE #1: Glowing emerald-gold magnetic tractor line when pulling toward ship!
  if (distToPlayer < magnetRadius && distToPlayer > 28) {
    ctx.save();
    const alpha = Math.min(0.65, (1 - distToPlayer / magnetRadius) * 0.85 + 0.15);
    ctx.strokeStyle =
      item.kind === 'star'
        ? `rgba(255, 224, 102, ${alpha.toFixed(2)})`
        : `rgba(82, 229, 137, ${alpha.toFixed(2)})`;
    ctx.lineWidth = item.kind === 'star' ? 2.5 : 3.5;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -time * 60;
    ctx.beginPath();
    ctx.moveTo(item.x, item.y);
    ctx.lineTo(playerX, playerY);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  const swayX = Math.sin(time * 4.2 + item.id) * (item.kind === 'star' ? 2.5 : 5);
  ctx.translate(item.x + swayX, item.y);

  if (item.kind === 'star') {
    const pulse = 1 + Math.sin(time * 8 + item.id) * 0.09;
    ctx.scale(pulse, pulse);

    ctx.fillStyle = 'rgba(255, 243, 176, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 1.8;
    drawFivePointStar(ctx, 0, 0, item.radius * 0.56, item.radius * 0.27, 0);
    ctx.fill();
    ctx.stroke();

    const spX = Math.cos(time * 4 + item.id) * (item.radius + 3);
    const spY = Math.sin(time * 4 + item.id) * (item.radius + 3);
    ctx.fillStyle = '#FFFFFF';
    drawFourPointSparkle(ctx, spX, spY, 5.5);
    ctx.fill();
  } else {
    // Winged Gift Box Silhouette (100% distinct from spiky danger bullets)
    const bob = 1 + Math.sin(time * 6.5 + item.id) * 0.06;
    ctx.scale(bob, bob);

    let boxFill = '#38E58B';
    let ribbonColor = '#FFF3B0';

    if (item.kind === 'weapon') {
      const style = getShotStyleById(item.weaponType ?? 'starlight');
      boxFill =
        style.id === 'starlight'
          ? '#FFD93D'
          : style.id === 'bubble'
            ? '#38E5C5'
            : style.id === 'rainbow'
              ? '#56B4FF'
              : '#52E589';
      ribbonColor = '#FFFFFF';
    } else if (item.kind === 'wingmen') {
      boxFill = '#56B4FF';
      ribbonColor = '#FFF3B0';
    } else if (item.kind === 'shield') {
      boxFill = '#52E589';
      ribbonColor = '#FFFFFF';
    } else if (item.kind === 'nova') {
      boxFill = '#FFD93D';
      ribbonColor = '#FFFFFF';
    } else if (item.kind === 'magnet') {
      boxFill = '#38E5C5';
      ribbonColor = '#FFFFFF';
    } else if (item.kind === 'heart') {
      boxFill = '#52E589';
      ribbonColor = '#FFF3B0';
    }

    const r = item.radius;
    const flap = Math.sin(time * 14 + item.id) * 0.28;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (r * 0.85), -2);
      ctx.rotate(side * (-0.2 + flap));
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2EC4B6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(side * 10, -4, 13, 7.5, side * -0.25, 0, Math.PI * 2);
      ctx.ellipse(side * 8, 4, 10, 5.5, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = boxFill;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.92, -r * 0.92, r * 1.84, r * 1.84, 11);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#1E8A5B';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = ribbonColor;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-r * 0.9, -4, r * 1.8, 8);
    ctx.fillRect(-4, -r * 0.9, 8, r * 1.8);
    ctx.globalAlpha = 1;

    // Crisp vector pickup icon (zero emojis!)
    drawPickupSymbol(ctx, item);

    if (item.kind === 'weapon') {
      const upBounce = Math.sin(time * 9 + item.id) * 2.5;
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -r - 12 + upBounce);
      ctx.lineTo(9, -r - 1 + upBounce);
      ctx.lineTo(-9, -r - 1 + upBounce);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFF9DB';
    drawFourPointSparkle(ctx, r * 0.85, -r * 0.85, 6.5);
    ctx.fill();
  }

  ctx.restore();
}

function drawCelebrationFriend(
  ctx: CanvasRenderingContext2D,
  f: CelebrationFriend,
  time: number
): void {
  ctx.save();
  const bounceY = Math.sin(time * 7 + f.phase) * 12;
  ctx.translate(f.x, f.y + bounceY);

  const wave = Math.sin(time * 14 + f.phase) * 10;
  ctx.strokeStyle = '#233240';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.lineTo(-34, -10 + wave);
  ctx.moveTo(22, 4);
  ctx.lineTo(34, -10 - wave);
  ctx.stroke();

  if (f.kind === 'star') {
    ctx.fillStyle = f.color;
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 3.5;
    drawFivePointStar(ctx, 0, 0, 32, 16, Math.sin(time * 4 + f.phase) * 0.12);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = f.color;
    ctx.strokeStyle = '#2B3A67';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawCuteFace(ctx, 0, 2, 7.5, false);
  ctx.restore();
}

export function renderStarPopGame(
  ctx: CanvasRenderingContext2D,
  state: StarPopGameState,
  viewWidth: number,
  viewHeight: number,
  calm = false
): StarPopViewport {
  const vp = computeStarPopViewport(state, viewWidth, viewHeight);
  const t = state.elapsed;

  drawBackground(ctx, state, viewWidth, viewHeight, calm);

  ctx.save();
  const shakeX =
    !calm && state.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * state.shakeIntensity : 0;
  const shakeY =
    !calm && state.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * state.shakeIntensity : 0;
  ctx.translate(vp.offsetX + shakeX, vp.offsetY + shakeY);
  ctx.scale(vp.scale, vp.scale);

  for (const nw of state.novaWaves) {
    ctx.save();
    ctx.globalAlpha = nw.alpha;
    ctx.strokeStyle = '#FFD93D';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, nw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FF6B9D';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, Math.max(4, nw.radius - 14), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#64DFDF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, Math.max(2, nw.radius - 26), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const lb of state.laserBeams) {
    drawLaserBeam(ctx, lb, state.arenaHeight, t);
  }

  const perkMagnetBonus = state.ship.perk === 'wide-magnet' ? 150 : 0;
  const feverMagnetBonus = state.feverTimer > 0 ? 260 : 0;
  for (const item of state.pickups) {
    const magR =
      state.player.magnetTimer > 0
        ? 1100
        : (item.kind === 'star' ? 230 : 205) + perkMagnetBonus + feverMagnetBonus;
    drawPickup(ctx, item, t, state.player.x, state.player.y, magR);
  }

  ctx.save();
  ctx.globalAlpha = 0.84;
  for (const b of state.playerBullets) {
    if (b.isFeverShot) {
      // Glowing rainbow Star Fever homing mini-missile!
      const hue = (t * 360 + b.id * 45) % 360;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      ctx.fillStyle = `hsla(${hue}, 96%, 66%, 0.4)`;
      ctx.beginPath();
      ctx.arc(0, 6, b.radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsl(${hue}, 95%, 64%)`;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      drawFivePointStar(ctx, 0, 0, b.radius * 1.25, b.radius * 0.56, t * 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const style = getShotStyleById(b.kind);
    drawShotProjectile(ctx, style, b.x, b.y, b.radius, b.colorIndex, t);
  }
  ctx.restore();

  for (const e of state.enemies) {
    drawEnemy(ctx, e, t);
  }

  if (state.boss) {
    drawBoss(ctx, state.boss, t);
  }

  for (const f of state.celebrationFriends) {
    drawCelebrationFriend(ctx, f, t);
  }

  const p = state.player;
  if (p.wingmenTimer > 0) {
    const hover = Math.sin(t * 9) * 4;
    for (const side of [-1, 1]) {
      const wx = Math.max(24, Math.min(state.arenaWidth - 24, p.x + side * 56));
      const wy = p.y + 12 + hover;
      drawShipModel(ctx, state.ship, wx, wy, 0.48, p.tilt * 0.7, t + side);
    }
  }

  ctx.save();
  const invulnBlink = p.invulnTimer > 0 && Math.floor(t * 14) % 2 === 0;
  if (invulnBlink) {
    ctx.globalAlpha = 0.6;
  }
  const boingScaleX = p.boingAnimTimer > 0 ? 1 + Math.sin(p.boingAnimTimer * 28) * 0.18 : 1;
  const boingScaleY = p.boingAnimTimer > 0 ? 1 - Math.sin(p.boingAnimTimer * 28) * 0.18 : 1;
  ctx.translate(p.x, p.y + p.recoilOffset);
  ctx.scale(boingScaleX, boingScaleY);

  if (p.muzzleFlashTimer > 0) {
    const style = getShotStyleById(p.weaponType);
    ctx.fillStyle = style.colors[0];
    ctx.globalAlpha = invulnBlink ? 0.45 : 0.85;
    ctx.beginPath();
    ctx.arc(0, -p.radius - 10, 9 + p.weaponLevel * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -p.radius - 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = invulnBlink ? 0.6 : 1;
  }

  drawShipModel(ctx, state.ship, 0, 0, 1, p.tilt, t);

  if (p.grazeGlowTimer > 0 || state.enemyBullets.length > 0) {
    ctx.fillStyle = p.grazeGlowTimer > 0 ? '#64DFDF' : 'rgba(255, 255, 255, 0.75)';
    ctx.strokeStyle = p.grazeGlowTimer > 0 ? '#FFFFFF' : 'rgba(43, 58, 103, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.grazeGlowTimer > 0 ? 7.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (p.magnetTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(46, 196, 182, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 62 + Math.sin(t * 8) * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.feverTimer > 0) {
    // Vibrant rotating Star Fever Overdrive Aura + Wing Pods!
    ctx.save();
    const hue = (t * 280) % 360;
    const pulse = 1 + Math.sin(t * 16) * 0.08;
    ctx.strokeStyle = `hsl(${hue}, 98%, 64%)`;
    ctx.fillStyle = `hsla(${hue}, 98%, 66%, 0.2)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (p.radius + 26) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      const podX = p.x + side * 34;
      const podY = p.y + 2 + Math.sin(t * 14 + side) * 3;
      ctx.fillStyle = `hsl(${(hue + (side > 0 ? 90 : 210)) % 360}, 95%, 65%)`;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      drawFivePointStar(ctx, podX, podY, 12, 5.5, t * 6 * side);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (p.shieldTimer > 0 || p.invulnTimer > 0) {
    ctx.save();
    const isRainbow = p.shieldTimer > 0;
    const shieldR = isRainbow ? p.radius + 20 : p.radius + 14;
    const hue = (t * 180) % 360;
    ctx.strokeStyle = isRainbow ? `hsl(${hue}, 95%, 68%)` : '#FFF3B0';
    ctx.fillStyle = isRainbow ? `hsla(${hue}, 95%, 72%, 0.18)` : 'rgba(255, 243, 176, 0.15)';
    ctx.lineWidth = isRainbow ? 4.5 : 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, shieldR + Math.sin(t * 10) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const eb of state.enemyBullets) {
    drawEnemyBullet(ctx, eb);
  }

  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, pt.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'star') {
      ctx.fillStyle = pt.color;
      drawFivePointStar(ctx, 0, 0, pt.radius * 1.2, pt.radius * 0.55);
      ctx.fill();
    } else if (pt.shape === 'confetti') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.radius, -pt.radius * 0.55, pt.radius * 2, pt.radius * 1.1);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  return vp;
}
