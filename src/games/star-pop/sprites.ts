import {
  BOX,
  circle,
  darken,
  ellipse,
  heartD,
  lighten,
  mix,
  paintShapes,
  plumpStarD,
  roundRectD,
  starD,
  type Shape,
} from './shapes';
import type {
  EnemyBullet,
  PickupEntity,
  PopParticle,
  PowerUpKind,
  ShotStyleConfig,
  ShotStyleId,
} from './types';

const PAD = 4;
const CELL = BOX + PAD * 2;
const CENTER = 24;
const BODY = 17;

const SHINE = 'rgba(255,255,255,0.84)';
const SOFT_RIM = { color: 'rgba(255, 250, 232, 0.56)', width: 1.1 };
const DANGER_RIM = { color: 'rgba(255, 42, 91, 0.58)', width: 1.35 };

function fillSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.closePath();
  ctx.fill();
}

export function starShotShapes(fill: string, outline: string): Shape[] {
  const shade = mix(fill, outline, 0.34);
  const edge = darken(outline, 0.28);
  return [
    { d: plumpStarD(CENTER, CENTER, 19.5, 9.6, 0), fill: shade, stroke: edge, width: 3.1 },
    { d: plumpStarD(CENTER - 0.7, CENTER - 0.9, 17.6, 8.4, 0), fill },
    { d: plumpStarD(CENTER - 0.5, CENTER - 0.8, 8.8, 4.4, 0), fill: '#FFFDF2' },
    { d: circle(CENTER - 2.4, CENTER - 2.6, 2.2), fill: '#FFFFFF' },
  ];
}

function bubbleShotShapes(fill: string, outline: string): Shape[] {
  const deep = mix(fill, outline, 0.42);
  const edge = darken(outline, 0.3);
  return [
    { d: circle(CENTER, CENTER, 17.5), fill: deep, stroke: edge, width: 3.1 },
    { d: circle(CENTER - 1.2, CENTER - 1.5, 14.8), fill },
    { d: circle(CENTER - 2.5, CENTER - 3, 10.6), fill: lighten(fill, 0.42), alpha: 0.55 },
    { d: 'M13 21C13.8 14.5 17.5 11.2 23 10.6', stroke: '#FFFFFF', width: 3.6 },
    { d: circle(14.6, 26.8, 2.2), fill: '#FFFFFF', alpha: 0.9 },
  ];
}

function heartShotShapes(fill: string, outline: string): Shape[] {
  const shade = mix(fill, outline, 0.34);
  const edge = darken(outline, 0.28);
  return [
    { d: heartD(CENTER, CENTER + 1.5, 19), fill: shade, stroke: edge, width: 3.1 },
    { d: heartD(CENTER - 0.8, CENTER + 0.4, 16.5), fill },
    { d: 'M12.5 19.2C12.2 15.6 14.5 13 17.8 12.8', stroke: SHINE, width: 3.3 },
    { d: circle(14.2, 23.6, 1.8), fill: '#FFFFFF', alpha: 0.85 },
  ];
}

function laserShotShapes(fill: string): Shape[] {
  const edge = darken(fill, 0.48);
  const hi = lighten(fill, 0.48);
  return [
    {
      d: 'M24 3L34 15.5L32.4 39.5Q24 45.5 15.6 39.5L14 15.5Z',
      fill,
      stroke: edge,
      width: 2.8,
    },
    {
      d: 'M24 6.5L30.5 16L29.2 37Q24 41.5 18.8 37L17.5 16Z',
      fill: hi,
    },
    {
      d: 'M24 9.5L27.5 16.5L26.5 34.5Q24 37.5 21.5 34.5L20.5 16.5Z',
      fill: '#FFFFFF',
    },
  ];
}

function lightningShotShapes(fill: string, outline: string): Shape[] {
  const shade = mix(fill, outline, 0.34);
  const edge = darken(outline, 0.3);
  return [
    {
      d: 'M29 3L11.5 25H23L18.5 45L36.5 22.5H25Z',
      fill: shade,
      stroke: edge,
      width: 3.1,
    },
    {
      d: 'M27.8 6L14 23.6H24.2L20.2 41.2L34 23.2H24Z',
      fill,
    },
    {
      d: 'M25.6 11L18.5 21.8H25.2L22.8 33.4L29.5 24.4H23.2Z',
      fill: '#FFFFFF',
    },
  ];
}

function boomerangShotShapes(fill: string, outline: string): Shape[] {
  const shade = mix(fill, outline, 0.34);
  const edge = darken(outline, 0.3);
  return [
    {
      d: 'M36 9.5C27.8 5.6 16.8 8.2 10.6 15.8C4.4 23.4 4.6 34.2 11.4 40.4C18.2 46.2 29.8 45.6 37 39.2C27.4 39.6 20 33.4 20 24.6C20 16.2 26.8 10.8 36 9.5Z',
      fill: shade,
      stroke: edge,
      width: 3.1,
    },
    {
      d: 'M33 11.6C26 9 17.6 11.2 12.6 17.6C7.6 24 8 32.8 13.4 38C18.6 42.8 27.6 42.8 33.6 38.4C25.2 38.4 18.6 32.6 18.6 24.6C18.6 17 24.6 12.4 33 11.6Z',
      fill,
    },
    {
      d: 'M15.4 16.8C12 21.2 11.4 26.4 13.2 31.4',
      stroke: '#FFFFFF',
      width: 3.4,
    },
    {
      d: circle(22.2, 24.6, 2.2),
      fill: '#D8B4FF',
      alpha: 0.9,
    },
  ];
}

/** Festive toy rocket pointing along +x so callers orient it by atan2(vy, vx). */
function fireworkShotShapes(fill: string, outline: string): Shape[] {
  const shade = mix(fill, outline, 0.35);
  const edge = darken(outline, 0.3);
  return [
    { d: 'M13 19L3 24L13 29Z', fill: '#FFD93D', stroke: '#9C4308', width: 2.3 },
    { d: 'M13.5 21.5L7.5 24L13.5 26.5Z', fill: '#FFFDF2' },
    { d: 'M14 16L9 9.5L21 15Z', fill: '#FFD93D', stroke: edge, width: 2.6 },
    { d: 'M14 32L9 38.5L21 33Z', fill: '#FFD93D', stroke: edge, width: 2.6 },
    { d: roundRectD(12, 15.5, 22, 17, 7), fill: shade, stroke: edge, width: 2.9 },
    { d: roundRectD(13, 16.4, 20, 12.8, 6), fill },
    { d: 'M21 16.4H26L23 31.4H18Z', fill: '#FFF3B0' },
    { d: 'M32.5 14.5L45.5 24L32.5 33.5Z', fill: '#FFD93D', stroke: edge, width: 2.8 },
    { d: 'M16 19.6H29', stroke: 'rgba(255,255,255,0.75)', width: 2.6 },
  ];
}

/*
 * Danger language: near-black core, neon crimson edge, points on every side, a grumpy face that
 * stays upright. Nothing friendly uses it, and no hostile shape may read as a heart, star or gift.
 */
const DANGER_CORE = '#280618';
const DANGER_RED = '#D90429';
const DANGER_NEON = '#FF2A5B';

function thornSpikeShapes(): Shape[] {
  return [
    { d: starD(CENTER, CENTER, 20.5, 13, 8), fill: DANGER_CORE, stroke: DANGER_NEON, width: 2.9 },
    { d: circle(CENTER, CENTER, 12), fill: DANGER_RED },
  ];
}

function thornFaceShapes(): Shape[] {
  return [
    {
      d: 'M13.6 17.6L23 22.2C23 26.8 20.8 29 18.2 28.4C14.8 27.6 13.2 23 13.6 17.6ZM34.4 17.6L25 22.2C25 26.8 27.2 29 29.8 28.4C33.2 27.6 34.8 23 34.4 17.6Z',
      fill: '#FFFFFF',
    },
    { d: circle(20, 24.6, 2.1) + circle(28, 24.6, 2.1), fill: DANGER_CORE },
  ];
}

/** Points along +x; the caller turns it to the flight angle. */
function dangerDartShapes(): Shape[] {
  return [
    {
      d: 'M46 24L23 34.5L25.6 28.4L4.5 31.8L10.5 24L4.5 16.2L25.6 19.6L23 13.5Z',
      fill: DANGER_CORE,
      stroke: DANGER_NEON,
      width: 2.9,
    },
    { d: 'M40.5 24L27 30L29 24L27 18Z', fill: DANGER_RED },
    { d: 'M12.5 24H26', stroke: '#FF8FA3', width: 2.4 },
  ];
}

function splitSpikeShapes(): Shape[] {
  return [
    { d: starD(CENTER, CENTER, 20.5, 14.6, 10), fill: DANGER_CORE, stroke: DANGER_NEON, width: 3 },
    { d: circle(CENTER, CENTER, 12.8), fill: DANGER_RED, stroke: '#FF8FA3', width: 1.8 },
  ];
}

function splitFaceShapes(): Shape[] {
  return [
    { d: 'M15.4 19.6L21.6 23.4L15.4 27.2M32.6 19.6L26.4 23.4L32.6 27.2', stroke: '#FFFFFF', width: 3 },
    { d: 'M20.4 31C22.4 28.8 25.6 28.8 27.6 31', stroke: '#FFFFFF', width: 2.4 },
  ];
}

function starCoinShapes(): Shape[] {
  return [
    { d: circle(CENTER, CENTER, 18.2), fill: '#E39A12', stroke: '#6E3F00', width: 3 },
    { d: circle(CENTER - 0.6, CENTER - 0.8, 15.8), fill: '#FFD93D' },
    { d: circle(CENTER, CENTER, 13.4), fill: '#F7B32B', stroke: '#C97A00', width: 1.6 },
    { d: 'M12.8 18.8C14.2 13.6 18.2 10.6 23.6 10.4', stroke: '#FFF9D6', width: 3 },
    { d: plumpStarD(CENTER, CENTER + 0.4, 10.8, 5.2, 0), fill: '#FFFDF2', stroke: '#A35E00', width: 2.1 },
    { d: circle(CENTER - 1.6, CENTER - 1.6, 1.8), fill: '#FFFFFF' },
  ];
}

function pickupGlyphShapes(kind: PowerUpKind, weaponType?: ShotStyleId): Shape[] {
  if (kind === 'weapon') {
    const wt = weaponType ?? 'starlight';
    if (wt === 'starlight') {
      return [
        { d: plumpStarD(CENTER, CENTER, 15.5, 7.6, 0), fill: '#FFF3B0', stroke: '#7A4A00', width: 2.8 },
        { d: circle(CENTER - 2.2, CENTER - 2.2, 2.4), fill: '#FFFFFF' },
      ];
    }
    if (wt === 'bubble') {
      return [
        { d: circle(22, 26, 11.8), fill: '#A8F0FF', stroke: '#104A66', width: 2.8 },
        { d: 'M15.8 22.5C16.6 18.6 19.2 16.8 22.4 16.6', stroke: '#FFFFFF', width: 2.8 },
        { d: circle(34.5, 16, 5.6), fill: '#D8FAFF', stroke: '#104A66', width: 2.3 },
      ];
    }
    if (wt === 'rainbow') {
      return [
        { d: roundRectD(10, 11.5, 28, 6.2, 3.1), fill: '#FF595E', stroke: '#1D2750', width: 2.2 },
        { d: roundRectD(10, 20.8, 28, 6.2, 3.1), fill: '#FFD93D', stroke: '#1D2750', width: 2.2 },
        { d: roundRectD(10, 30.1, 28, 6.2, 3.1), fill: '#38E58B', stroke: '#1D2750', width: 2.2 },
      ];
    }
    if (wt === 'lightning') {
      return [
        { d: 'M27.5 7.5L14 25H23.2L19.8 40.5L34.5 22H25Z', fill: '#FFE66D', stroke: '#023E8A', width: 2.7 },
        { d: 'M25.2 13L19.6 22.4H25L23.2 31.2', stroke: '#FFFFFF', width: 2 },
        { d: circle(11.5, 13.5, 3.6) + circle(37, 32, 3.6), fill: '#48CAE4', stroke: '#023E8A', width: 2 },
      ];
    }
    if (wt === 'boomerang') {
      return [
        {
          d: 'M34 11.5C27.4 8.6 18.4 10.6 13.2 17C8 23.4 8.2 32.4 13.6 37.6C19 42.6 28.4 42.4 34.8 37.6C26.6 37.4 20.8 32.2 20.8 24.6C20.8 17 26.4 12.2 34 11.5Z',
          fill: '#FFE066',
          stroke: '#4A1D7A',
          width: 2.7,
        },
        { d: 'M16.8 17.4C14 21 13.4 25.4 14.8 29.8', stroke: '#FFFFFF', width: 2.6 },
      ];
    }
    if (wt === 'firework') {
      return [
        { d: 'M15 33L9.5 40.5L18.5 36.5Z', fill: '#FFD93D', stroke: '#8B1E24', width: 2.2 },
        {
          d: 'M37.5 10.5C30.4 11 23 14.4 15.8 24.4L23.4 32C33.4 24.8 36.8 17.4 37.5 10.5Z',
          fill: '#FF6B4A',
          stroke: '#8B1E24',
          width: 2.6,
        },
        {
          d: 'M37.5 10.5C33 11 29 12.4 26 15L33 22C35.6 19 37 15 37.5 10.5Z',
          fill: '#FFD93D',
          stroke: '#8B1E24',
          width: 2.2,
        },
        { d: circle(24, 24, 3.6), fill: '#FFF3B0', stroke: '#8B1E24', width: 2 },
      ];
    }
    return [
      { d: heartD(CENTER, CENTER + 1.4, 14.5), fill: '#FF5D8F', stroke: '#7A113C', width: 2.8 },
      { d: 'M15.4 20.5C15.2 17.8 16.8 16.2 19.2 16', stroke: SHINE, width: 2.6 },
    ];
  }
  if (kind === 'wingmen') {
    return [
      { d: ellipse(CENTER, 29, 14.8, 6.4), fill: '#2B4A91', stroke: '#141E44', width: 2.6 },
      { d: 'M14 26.5C15 17 19 13.5 24 13.5C29 13.5 33 17 34 26.5Z', fill: '#A8F0FF', stroke: '#141E44', width: 2.6 },
      { d: circle(16, 29.6, 2.2) + circle(24, 31, 2.2) + circle(32, 29.6, 2.2), fill: '#FFD93D' },
    ];
  }
  if (kind === 'shield') {
    return [
      { d: 'M8 33C8 22 15 13.5 24 13.5C33 13.5 40 22 40 33H30.5C30.5 27.6 27.8 24 24 24C20.2 24 17.5 27.6 17.5 33Z', fill: '#E63946', stroke: '#1D2750', width: 2.5 },
      { d: 'M12.2 32.4C12.2 24.4 17.2 18 24 18C30.8 18 35.8 24.4 35.8 32.4', stroke: '#FFD93D', width: 3.8 },
      { d: 'M16.2 32.4C16.2 26.8 19.4 22.2 24 22.2C28.6 22.2 31.8 26.8 31.8 32.4', stroke: '#3B82F6', width: 3.6 },
    ];
  }
  if (kind === 'nova') {
    return [
      { d: starD(CENTER, CENTER, 17, 9.4, 8), fill: '#FFB02E', stroke: '#9A4B00', width: 2.8 },
      { d: circle(CENTER, CENTER, 7), fill: '#FFF6CF' },
    ];
  }
  if (kind === 'magnet') {
    return [
      {
        d: 'M11.5 11.5H19.5V25C19.5 27.6 21.3 29.4 24 29.4C26.7 29.4 28.5 27.6 28.5 25V11.5H36.5V25C36.5 32.6 31.2 37.6 24 37.6C16.8 37.6 11.5 32.6 11.5 25Z',
        fill: '#E63946',
        stroke: '#7A1019',
        width: 2.6,
      },
      { d: 'M11.5 11.5H19.5V17.6H11.5ZM28.5 11.5H36.5V17.6H28.5Z', fill: '#EEF4FA', stroke: '#7A1019', width: 2.4 },
    ];
  }
  // heart
  return [
    { d: heartD(CENTER, CENTER + 1.4, 15.2), fill: '#E63946', stroke: '#7A1019', width: 2.8 },
    { d: 'M15 20.4C14.8 17.6 16.6 15.8 19.2 15.6', stroke: SHINE, width: 2.8 },
  ];
}

const GIFT_FILL: Record<PowerUpKind, string> = {
  weapon: '#55E693',
  wingmen: '#59B4FF',
  shield: '#3CE58F',
  nova: '#FFD43B',
  magnet: '#38E0CA',
  heart: '#3CE58F',
};
const WEAPON_GIFT_FILL: Record<ShotStyleId, string> = {
  starlight: '#FFD43B',
  bubble: '#38E0CA',
  rainbow: '#59B4FF',
  heart: '#55E693',
  lightning: '#48CAE4',
  boomerang: '#D8B4FF',
  firework: '#FF6B4A',
};

/** Ribboned gift box with a cream label that carries the glyph. */
function giftBoxShapes(kind: PowerUpKind, weaponType?: ShotStyleId): Shape[] {
  const fill =
    kind === 'weapon' ? WEAPON_GIFT_FILL[weaponType ?? 'starlight'] : GIFT_FILL[kind];
  const edge = darken(fill, 0.6);
  const ribbon = '#FFFDF2';
  const box: Shape[] = [
    { d: roundRectD(6.5, 6.5, 35, 35, 10), fill: darken(fill, 0.22), stroke: edge, width: 3.1 },
    { d: roundRectD(8, 8, 32, 29.6, 8.6), fill },
    { d: 'M20.4 8H27.6V40H20.4ZM8 20.4H40V27.6H8Z', fill: ribbon },
    { d: 'M12.6 15.4C12.8 13 14 12 16.4 11.9', stroke: 'rgba(255,255,255,0.85)', width: 2.8 },
    { d: circle(CENTER, CENTER, 13), fill: ribbon, stroke: edge, width: 1.8 },
  ];
  // Weapon gifts carry the bouncing upgrade arrow in this spot instead.
  if (kind !== 'weapon') {
    box.push({
      d: 'M24 7.6C19.6 -2.4 10.4 -0.6 12 4.6C13.2 8.6 19.4 9 24 7.6C28.6 9 34.8 8.6 36 4.6C37.6 -0.6 28.4 -2.4 24 7.6Z',
      fill: '#FF8FB4',
      stroke: '#7A1D43',
      width: 2.2,
    });
  }
  return box;
}

function popStarParticleShapes(color: string): Shape[] {
  return [
    { d: plumpStarD(CENTER, CENTER, 18.5, 8.8, 0), fill: color, stroke: darken(color, 0.48), width: 3 },
    { d: circle(CENTER - 2.5, CENTER - 2.5, 3.6), fill: '#FFFFFF', alpha: 0.85 },
  ];
}

/** Small items drawn once at full pixel density, so the frame loop only calls drawImage. */
class StarPopSpriteCache {
  private readonly bitmaps = new Map<string, HTMLCanvasElement>();

  constructor(private readonly density: number) {}

  get currentDensity(): number {
    return this.density;
  }

  private bitmap(
    key: string,
    width: number,
    height: number,
    paint: (ctx: CanvasRenderingContext2D) => void
  ): HTMLCanvasElement {
    const cached = this.bitmaps.get(key);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width * this.density));
    canvas.height = Math.max(1, Math.ceil(height * this.density));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(this.density, this.density);
      paint(ctx);
    }
    this.bitmaps.set(key, canvas);
    return canvas;
  }

  private drawBoxSprite(
    ctx: CanvasRenderingContext2D,
    key: string,
    shapes: () => Shape[],
    x: number,
    y: number,
    radius: number,
    nominalRadius: number,
    rim?: { color: string; width: number },
    rotation = 0
  ): void {
    const k = nominalRadius / BODY;
    const size = CELL * k;
    const img = this.bitmap(key, size, size, (c) => {
      c.scale(k, k);
      c.translate(PAD, PAD);
      paintShapes(c, shapes(), rim);
    });
    const drawSize = CELL * (radius / BODY);
    if (rotation !== 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();
    } else {
      ctx.drawImage(img, x - drawSize * 0.5, y - drawSize * 0.5, drawSize, drawSize);
    }
  }

  playerShot(
    ctx: CanvasRenderingContext2D,
    style: ShotStyleConfig,
    x: number,
    y: number,
    radius: number,
    colorIndex: number,
    time: number,
    calm = false,
    opts?: { angle?: number; isShrapnel?: boolean; spin?: number }
  ): void {
    const idx = colorIndex % style.colors.length;
    const fill = style.colors[idx];

    if (style.id === 'starlight') {
      const rot = calm ? idx * 0.6 : time * 4.8 + colorIndex;
      this.drawBoxSprite(
        ctx,
        `shot:star:${fill}`,
        () => starShotShapes(fill, style.outlineColor),
        x,
        y,
        radius * 1.06,
        14,
        SOFT_RIM,
        rot
      );
    } else if (style.id === 'bubble') {
      this.drawBoxSprite(
        ctx,
        `shot:bubble:${fill}`,
        () => bubbleShotShapes(fill, style.outlineColor),
        x,
        y,
        radius * 1.04,
        14,
        SOFT_RIM
      );
    } else if (style.id === 'rainbow') {
      const k = 15 / BODY;
      const size = CELL * k;
      const img = this.bitmap(`shot:laser:${fill}`, size, size, (c) => {
        c.scale(k, k);
        c.translate(PAD, PAD);
        paintShapes(c, laserShotShapes(fill), { color: 'rgba(255,255,255,0.68)', width: 1.1 });
      });
      const drawW = radius * 2.55;
      const drawH = radius * 4.2;
      ctx.drawImage(img, x - drawW * 0.5, y - drawH * 0.5, drawW, drawH);
    } else if (style.id === 'lightning') {
      const glowPulse = calm ? 1 : 0.9 + Math.sin(time * 32 + colorIndex) * 0.2;
      ctx.save();
      ctx.fillStyle = 'rgba(72, 202, 228, 0.34)';
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.48 * glowPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const baseAngle = opts?.angle !== undefined ? opts.angle + Math.PI / 2 : 0;
      const jitter = calm ? 0 : Math.sin(time * 42 + colorIndex * 3.1) * 0.16;
      this.drawBoxSprite(
        ctx,
        `shot:lightning:${fill}`,
        () => lightningShotShapes(fill, style.outlineColor),
        x,
        y,
        radius * 1.18,
        15,
        { color: 'rgba(255, 255, 255, 0.78)', width: 1.2 },
        baseAngle + jitter
      );
    } else if (style.id === 'boomerang') {
      const spin = calm ? colorIndex * 0.8 : opts?.spin ?? time * 14 + colorIndex * 1.3;
      this.drawBoxSprite(
        ctx,
        `shot:boomerang:${fill}`,
        () => boomerangShotShapes(fill, style.outlineColor),
        x,
        y,
        radius * 1.22,
        15,
        SOFT_RIM,
        spin
      );
    } else if (style.id === 'firework') {
      if (opts?.isShrapnel) {
        const rot = calm ? colorIndex * 0.6 : time * 10 + colorIndex;
        this.drawBoxSprite(
          ctx,
          `shot:fwspark:${fill}`,
          () => starShotShapes(fill, style.outlineColor),
          x,
          y,
          radius * 1.14,
          14,
          { color: 'rgba(255, 250, 210, 0.86)', width: 1.2 },
          rot
        );
      } else {
        const angle = opts?.angle ?? -Math.PI / 2;
        if (!calm) {
          const tailDist = radius * 1.4;
          ctx.save();
          ctx.fillStyle = 'rgba(255, 217, 61, 0.55)';
          ctx.beginPath();
          ctx.arc(
            x - Math.cos(angle) * tailDist,
            y - Math.sin(angle) * tailDist,
            radius * (0.48 + Math.sin(time * 30 + colorIndex) * 0.14),
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();
        }
        this.drawBoxSprite(
          ctx,
          `shot:firework:${fill}`,
          () => fireworkShotShapes(fill, style.outlineColor),
          x,
          y,
          radius * 1.32,
          16,
          SOFT_RIM,
          angle
        );
      }
    } else {
      this.drawBoxSprite(
        ctx,
        `shot:heart:${fill}`,
        () => heartShotShapes(fill, style.outlineColor),
        x,
        y,
        radius * 1.08,
        14,
        SOFT_RIM
      );
    }
  }

  feverShot(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    vx: number,
    vy: number,
    id: number,
    time: number,
    calm = false
  ): void {
    const bucket = Math.floor(((calm ? 0 : time * 8) + id) % 6);
    const palette = ['#FF595E', '#FF9F1C', '#FFD93D', '#38E58B', '#56B4FF', '#C77DFF'];
    const fill = palette[bucket];
    const ang = Math.atan2(vy, vx) + Math.PI / 2;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = lighten(fill, 0.35);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.55, 2);
    ctx.quadraticCurveTo(0, radius * 2.5, radius * 0.55, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this.drawBoxSprite(
      ctx,
      `shot:fever:${fill}`,
      () => starShotShapes(fill, darken(fill, 0.36)),
      x,
      y,
      radius * 1.14,
      14,
      { color: 'rgba(255,255,255,0.8)', width: 1.3 },
      calm ? 0 : time * 7 + id
    );
  }

  enemyBullet(ctx: CanvasRenderingContext2D, eb: EnemyBullet, calm = false): void {
    const isSplit = eb.shape === 'split';
    const isDart = eb.shape === 'diamond' || eb.shape === 'star';
    const pulse = calm ? 1 : 1 + Math.sin(eb.age * (isSplit ? 20 : 12)) * 0.06;
    const r = eb.radius * pulse;

    ctx.save();
    ctx.translate(eb.x, eb.y);
    ctx.save();
    ctx.rotate(Math.atan2(eb.vy, eb.vx));
    const trail = this.bitmap('eb:trail', 40, 16, (c) => {
      const fade = c.createLinearGradient(40, 0, 0, 0);
      fade.addColorStop(0, 'rgba(255, 42, 91, 0.62)');
      fade.addColorStop(1, 'rgba(255, 42, 91, 0)');
      c.fillStyle = fade;
      c.beginPath();
      c.moveTo(40, 0);
      c.quadraticCurveTo(22, 2, 0, 8);
      c.quadraticCurveTo(22, 14, 40, 16);
      c.closePath();
      c.fill();
    });
    ctx.drawImage(trail, -r * 2.7, -r * 0.7, r * 2.7, r * 1.4);
    if (isDart) {
      this.drawBoxSprite(ctx, 'eb:dart', dangerDartShapes, 0, 0, r * 1.06, 16, DANGER_RIM);
    }
    ctx.restore();

    if (isSplit) {
      const spin = calm ? 0 : eb.age * 2.8;
      this.drawBoxSprite(ctx, 'eb:split', splitSpikeShapes, 0, 0, r, 16, DANGER_RIM, spin);
      this.drawBoxSprite(ctx, 'eb:split-face', splitFaceShapes, 0, 0, r, 16);
      const sparkR = !calm && Math.floor(eb.age * 14) % 2 === 0 ? 5.2 : 3.2;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = DANGER_NEON;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -r * 1.12, sparkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (!isDart) {
      const spin = calm ? 0 : eb.age * 3.8;
      this.drawBoxSprite(ctx, 'eb:thorn', thornSpikeShapes, 0, 0, r, 15, DANGER_RIM, spin);
      this.drawBoxSprite(ctx, 'eb:thorn-face', thornFaceShapes, 0, 0, r, 15);
    }
    ctx.restore();
  }

  starCoin(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, id: number, time: number, calm = false): void {
    const pulse = calm ? 1 : 1 + Math.sin(time * 7.5 + id) * 0.08;
    const r = radius * pulse;

    ctx.fillStyle = 'rgba(255, 224, 102, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.24, 0, Math.PI * 2);
    ctx.fill();

    this.drawBoxSprite(
      ctx,
      'pickup:star',
      starCoinShapes,
      x,
      y,
      r * 1.02,
      18,
      { color: 'rgba(255, 250, 220, 0.78)', width: 1.2 }
    );

    const ang = (calm ? 0.6 : time * 3.8) + id;
    const spX = x + Math.cos(ang) * (r + 3.5);
    const spY = y + Math.sin(ang) * (r + 3.5);
    ctx.fillStyle = '#FFFDF2';
    fillSparkle(ctx, spX, spY, 5.2);
  }

  powerCapsule(
    ctx: CanvasRenderingContext2D,
    item: PickupEntity,
    x: number,
    y: number,
    time: number,
    calm = false
  ): void {
    const r = item.radius;
    const bob = calm ? 1 : 1 + Math.sin(time * 6.2 + item.id) * 0.05;
    const flap = calm ? 0 : Math.sin(time * 13 + item.id) * 0.26;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(bob, bob);

    ctx.fillStyle = 'rgba(255, 253, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.84, -1);
      ctx.rotate(side * (-0.18 + flap));
      ctx.scale(1.18, 1.18);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.fillStyle = '#E0FAFF';
      ctx.strokeStyle = '#1D5C75';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(side * 12, 0, side * 16, 7);
      ctx.quadraticCurveTo(side * 9, 10.5, side * 1, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.bezierCurveTo(side * 9, -12, side * 22, -10, side * 22, -2);
      ctx.quadraticCurveTo(side * 16, 4.5, side * 10, 2);
      ctx.quadraticCurveTo(side * 5, 5, 0, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const kind = item.kind as PowerUpKind;
    const k = 24 / BODY;
    const box = this.bitmap(`gift:${kind}:${item.weaponType ?? ''}`, CELL * k, CELL * k, (c) => {
      c.scale(k, k);
      c.translate(PAD, PAD);
      paintShapes(c, giftBoxShapes(kind, item.weaponType), {
        color: 'rgba(255,255,255,0.9)',
        width: 1.5,
      });
      c.translate(CENTER, CENTER);
      c.scale(0.72, 0.72);
      c.translate(-CENTER, -CENTER);
      paintShapes(c, pickupGlyphShapes(kind, item.weaponType));
    });
    const drawSize = (CELL * r * 0.94) / BODY;
    ctx.drawImage(box, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);

    if (item.kind === 'weapon') {
      const bounce = calm ? 0 : Math.sin(time * 8.5 + item.id) * 2.5;
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r - 12.5 + bounce);
      ctx.lineTo(8.5, -r - 2 + bounce);
      ctx.lineTo(-8.5, -r - 2 + bounce);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  particle(ctx: CanvasRenderingContext2D, pt: PopParticle): void {
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;

    if (pt.shape === 'ring') {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        const from = pt.radius + 10;
        ctx.moveTo(pt.x + Math.cos(a) * from, pt.y + Math.sin(a) * from);
        ctx.lineTo(pt.x + Math.cos(a) * (from + 7), pt.y + Math.sin(a) * (from + 7));
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (pt.shape === 'star') {
      this.drawBoxSprite(
        ctx,
        `pt:star:${pt.color}`,
        () => popStarParticleShapes(pt.color),
        pt.x,
        pt.y,
        Math.max(4, pt.radius * 1.1),
        12,
        undefined,
        pt.rotation
      );
    } else if (pt.shape === 'confetti') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = darken(pt.color, 0.45);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-pt.radius, -pt.radius * 0.56, pt.radius * 2, pt.radius * 1.12, pt.radius * 0.35);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = darken(pt.color, 0.45);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.arc(pt.x - pt.radius * 0.28, pt.y - pt.radius * 0.28, pt.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

let sharedCache: StarPopSpriteCache | null = null;

export function getStarPopSprites(density: number): StarPopSpriteCache {
  const d = Math.max(1, Math.min(3, Math.round(density * 2) / 2));
  if (!sharedCache || sharedCache.currentDensity !== d) {
    sharedCache = new StarPopSpriteCache(d);
  }
  return sharedCache;
}

/** Single shot for the Hangar firing bay, from the same bitmaps the playfield uses. */
export function drawShotProjectile(
  ctx: CanvasRenderingContext2D,
  style: ShotStyleConfig,
  x: number,
  y: number,
  radius: number,
  colorIndex: number,
  time: number,
  opts?: { angle?: number; isShrapnel?: boolean; spin?: number }
): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  getStarPopSprites(dpr).playerShot(ctx, style, x, y, radius, colorIndex, time, false, opts);
}
