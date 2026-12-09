import type {
  CharacterGuideDef,
  CharacterGuideId,
  MagicBrushDef,
  MagicBrushId,
  MagicTraceUnlockReward,
  Point2D,
} from './types';

export const MAGIC_BRUSHES: readonly MagicBrushDef[] = [
  {
    id: 'rainbow',
    label: 'Rainbow',
    emoji: '🌈',
    swatchGradient: 'linear-gradient(135deg, #FF595E, #FFCA3A, #8AC926, #1982C4, #A855F7)',
    primaryColor: '#FF595E',
    tintable: false,
  },
  {
    id: 'sparkles',
    label: 'Starlight',
    emoji: '✨',
    swatchGradient: 'linear-gradient(135deg, #FFF3B0, #FFD166, #F59E0B)',
    primaryColor: '#F59E0B',
    tintable: true,
  },
  {
    id: 'crayon',
    label: 'Crayon',
    emoji: '🖍️',
    swatchGradient: 'linear-gradient(135deg, #FF758F, #FF4D6D)',
    primaryColor: '#FF4D6D',
    tintable: true,
  },
  {
    id: 'candy',
    label: 'Candy',
    emoji: '🍬',
    swatchGradient:
      'repeating-linear-gradient(45deg, #FF5D8F, #FF5D8F 6px, #FFFFFF 6px, #FFFFFF 12px)',
    primaryColor: '#FF5D8F',
    tintable: false,
  },
  {
    id: 'bubbles',
    label: 'Bubbles',
    emoji: '🫧',
    swatchGradient: 'linear-gradient(135deg, #BAE6FD, #38BDF8, #818CF8)',
    primaryColor: '#38BDF8',
    tintable: false,
  },
  {
    id: 'flame',
    label: 'Rocket Flame',
    emoji: '🔥',
    swatchGradient: 'linear-gradient(135deg, #FEF08A, #FB923C, #EF4444)',
    primaryColor: '#FB923C',
    tintable: false,
  },
  {
    id: 'blossom',
    label: 'Blossom',
    emoji: '🌸',
    swatchGradient: 'linear-gradient(135deg, #FBCFE8, #F472B6, #4ADE80)',
    primaryColor: '#F472B6',
    tintable: false,
  },
  {
    id: 'neon',
    label: 'Galaxy Neon',
    emoji: '⚡',
    swatchGradient: 'linear-gradient(135deg, #22D3EE, #A855F7, #EC4899)',
    primaryColor: '#A855F7',
    tintable: false,
  },
];

export const CHARACTER_GUIDES: readonly CharacterGuideDef[] = [
  {
    id: 'star',
    label: 'Shooting Star',
    emoji: '⭐',
    accent: '#F59E0B',
    softBg: '#FEF3C7',
  },
  {
    id: 'bee',
    label: 'Buzzy Bee',
    emoji: '🐝',
    accent: '#EAB308',
    softBg: '#FEF9C3',
  },
  {
    id: 'rocket',
    label: 'Tiny Rocket',
    emoji: '🚀',
    accent: '#EF4444',
    softBg: '#FEE2E2',
  },
  {
    id: 'train',
    label: 'Mini Train',
    emoji: '🚂',
    accent: '#2563EB',
    softBg: '#DBEAFE',
  },
  {
    id: 'butterfly',
    label: 'Butterfly',
    emoji: '🦋',
    accent: '#EC4899',
    softBg: '#FCE7F3',
  },
  {
    id: 'car',
    label: 'Zippy Car',
    emoji: '🚗',
    accent: '#10B981',
    softBg: '#D1FAE5',
  },
];

export const ALL_MAGIC_BRUSH_IDS: readonly MagicBrushId[] = MAGIC_BRUSHES.map((b) => b.id);
export const ALL_CHARACTER_GUIDE_IDS: readonly CharacterGuideId[] = CHARACTER_GUIDES.map((g) => g.id);

/** Alternating fair unlock sequence for Surprise Chests (every 4 completed sheets) */
export const CHEST_UNLOCK_ORDER: readonly MagicTraceUnlockReward[] = [
  { kind: 'guide', id: 'bee' },
  { kind: 'brush', id: 'sparkles' },
  { kind: 'guide', id: 'rocket' },
  { kind: 'brush', id: 'crayon' },
  { kind: 'guide', id: 'train' },
  { kind: 'brush', id: 'candy' },
  { kind: 'guide', id: 'butterfly' },
  { kind: 'brush', id: 'bubbles' },
  { kind: 'guide', id: 'car' },
  { kind: 'brush', id: 'flame' },
  { kind: 'brush', id: 'blossom' },
  { kind: 'brush', id: 'neon' },
];

export function getBrushDef(id: string): MagicBrushDef {
  return MAGIC_BRUSHES.find((b) => b.id === id) ?? MAGIC_BRUSHES[0];
}

export function getGuideDef(id: string): CharacterGuideDef {
  return CHARACTER_GUIDES.find((g) => g.id === id) ?? CHARACTER_GUIDES[0];
}

export const RAINBOW_STOPS = [
  '#FF595E',
  '#FF924C',
  '#FFCA3A',
  '#8AC926',
  '#1982C4',
  '#6A4C93',
  '#EC4899',
];

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawTinyFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  petalColor: string
): void {
  ctx.save();
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * r * 0.65, cy + Math.sin(ang) * r * 0.65, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a Canvas 2D polyline in any of the 8 Magic Brush styles.
 * `pts` are already in canvas pixel coordinates.
 */
export function renderMagicBrushStroke(
  ctx: CanvasRenderingContext2D,
  pts: readonly Point2D[],
  brushId: MagicBrushId,
  width: number,
  animTime: number,
  customColor?: string
): void {
  if (pts.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    const p = pts[0];
    ctx.fillStyle = customColor || getBrushDef(brushId).primaryColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, width * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  if (brushId === 'rainbow') {
    // Smooth colorful rainbow segments with glossy inner highlight
    for (let i = 1; i < pts.length; i++) {
      const hue = ((i * 11 + animTime * 32) % 360 + 360) % 360;
      ctx.strokeStyle = `hsl(${hue}, 92%, 58%)`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
      ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = width * 0.28;
    tracePath();
    ctx.stroke();
  } else if (brushId === 'sparkles') {
    const base = customColor || '#F59E0B';
    ctx.strokeStyle = base;
    ctx.lineWidth = width * 0.92;
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = width * 0.55;
    tracePath();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = width * 0.32;
    tracePath();
    ctx.stroke();

    // Twinkling stars studded along the stroke
    let distAcc = 0;
    const step = Math.max(18, width * 1.15);
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      distAcc += Math.hypot(dx, dy);
      if (distAcc >= step) {
        distAcc = 0;
        const twinkle = 0.72 + 0.35 * Math.sin(animTime * 6 + i * 1.3);
        const r = width * 0.44 * twinkle;
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FEF08A';
        drawStarShape(ctx, pts[i].x, pts[i].y, r, r * 0.44, animTime * 1.4 + i);
        ctx.fill();
      }
    }
  } else if (brushId === 'crayon') {
    const base = customColor || '#FF4D6D';
    // Wax-textured multi-pass stroke with organic grain dots
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = base;
    ctx.lineWidth = width * 0.96;
    tracePath();
    ctx.stroke();

    ctx.globalAlpha = 0.45;
    ctx.lineWidth = width * 0.62;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + 1.5, pts[0].y - 1.2);
    for (let i = 1; i < pts.length; i++) {
      const jitterX = Math.sin(i * 19.3) * width * 0.14;
      const jitterY = Math.cos(i * 13.7) * width * 0.14;
      ctx.lineTo(pts[i].x + jitterX, pts[i].y + jitterY);
    }
    ctx.stroke();

    // Paper tooth speckles
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#FFFDF7';
    for (let i = 0; i < pts.length; i += 2) {
      const ox = Math.sin(i * 7.1) * width * 0.28;
      const oy = Math.cos(i * 11.3) * width * 0.28;
      ctx.fillRect(pts[i].x + ox, pts[i].y + oy, 2.2, 2.2);
    }
  } else if (brushId === 'candy') {
    // Crisp red/pink peppermint candy stripe!
    ctx.strokeStyle = '#FF4D79';
    ctx.lineWidth = width * 1.06;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = width * 0.84;
    ctx.setLineDash([width * 0.65, width * 0.65]);
    ctx.lineDashOffset = -animTime * 12;
    tracePath();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = width * 0.22;
    tracePath();
    ctx.stroke();
  } else if (brushId === 'bubbles') {
    // Soft aqua ribbon studded with iridescent soap bubbles
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
    ctx.lineWidth = width * 0.86;
    tracePath();
    ctx.stroke();

    let distAcc = 0;
    const step = Math.max(14, width * 0.78);
    for (let i = 1; i < pts.length; i++) {
      distAcc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (distAcc >= step || i === pts.length - 1) {
        distAcc = 0;
        const bob = Math.sin(animTime * 4 + i) * 1.6;
        const r = width * (0.42 + (i % 3) * 0.08);
        const cx = pts[i].x + Math.cos(i * 3.1) * width * 0.14;
        const cy = pts[i].y + bob;
        const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        grad.addColorStop(0, 'rgba(255,255,255,0.92)');
        grad.addColorStop(0.55, 'rgba(125,211,252,0.58)');
        grad.addColorStop(1, 'rgba(167,139,250,0.68)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  } else if (brushId === 'flame') {
    // Vibrant rocket plasma glow: outer crimson → mid tangerine → blazing yellow core
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = width * 1.08;
    ctx.shadowColor = '#FB923C';
    ctx.shadowBlur = width * 0.6;
    tracePath();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = width * 0.72;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = width * 0.34;
    tracePath();
    ctx.stroke();
  } else if (brushId === 'blossom') {
    // Lush green vine with cheerful pink/lavender/peach blooms!
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = width * 0.72;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#86EFAC';
    ctx.lineWidth = width * 0.25;
    tracePath();
    ctx.stroke();

    const flowerPalette = ['#F472B6', '#FB7185', '#C084FC', '#FDBA74', '#60A5FA'];
    let distAcc = 0;
    const step = Math.max(22, width * 1.25);
    for (let i = 1; i < pts.length; i++) {
      distAcc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (distAcc >= step) {
        distAcc = 0;
        const side = i % 2 === 0 ? 1 : -1;
        const r = width * 0.42;
        drawTinyFlower(
          ctx,
          pts[i].x + side * width * 0.16,
          pts[i].y - side * width * 0.12,
          r,
          flowerPalette[i % flowerPalette.length]
        );
      }
    }
  } else {
    // Galaxy Neon: vivid electric magenta/cyan glow + bright laser core
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = width * 1.15;
    ctx.shadowColor = '#22D3EE';
    ctx.shadowBlur = width * 0.8;
    tracePath();
    ctx.stroke();

    ctx.shadowColor = '#EC4899';
    ctx.shadowBlur = width * 0.45;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = width * 0.62;
    tracePath();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = width * 0.26;
    tracePath();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the cute animated Character Guide sprite riding at the child's fingertip!
 */
export function renderCharacterGuide(
  ctx: CanvasRenderingContext2D,
  guideId: CharacterGuideId,
  x: number,
  y: number,
  angleRad: number,
  size: number,
  animTime: number,
  pulsing: boolean
): void {
  const pulse = pulsing ? 1 + Math.sin(animTime * 6.5) * 0.1 : 1;
  const r = size * 0.5 * pulse;

  ctx.save();
  ctx.translate(x, y);

  // Soft white glowing badge ring so the guide always pops cleanly
  if (pulsing) {
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.28 + Math.sin(animTime * 5) * 0.14), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
  }

  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  if (guideId === 'star') {
    ctx.rotate(Math.sin(animTime * 4) * 0.18);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.5, r * 0.14);
    drawStarShape(ctx, 0, 0, r * 1.05, r * 0.52, 0);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Cute eyes & smile
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.06, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.06, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(1.8, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, r * 0.05, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (guideId === 'bee') {
    ctx.rotate(Math.sin(animTime * 7) * 0.12);
    // Fluttering wings
    const wingLift = Math.sin(animTime * 22) * r * 0.14;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.62 - wingLift, r * 0.36, r * 0.26, -0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.25, -r * 0.62 - wingLift, r * 0.36, r * 0.26, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump yellow body + stripes
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-r * 0.32, -r * 0.54, r * 0.18, r * 1.08);
    ctx.fillRect(r * 0.02, -r * 0.56, r * 0.18, r * 1.12);
    // Cute eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.45, -r * 0.12, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(r * 0.48, -r * 0.12, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (guideId === 'rocket') {
    ctx.rotate(angleRad + Math.PI / 2);
    // Exhaust flame
    const flameH = r * (0.55 + Math.sin(animTime * 24) * 0.16);
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.55);
    ctx.lineTo(0, r * 0.55 + flameH);
    ctx.lineTo(r * 0.26, r * 0.55);
    ctx.closePath();
    ctx.fill();

    // Fins
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.22);
    ctx.lineTo(-r * 0.84, r * 0.68);
    ctx.lineTo(-r * 0.35, r * 0.56);
    ctx.closePath();
    ctx.moveTo(r * 0.45, r * 0.22);
    ctx.lineTo(r * 0.84, r * 0.68);
    ctx.lineTo(r * 0.35, r * 0.56);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.48, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Nose cone & porthole
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 0.32, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.05, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (guideId === 'train') {
    const chug = Math.sin(animTime * 10) * 1.4;
    ctx.translate(0, chug);
    // Puff of steam
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(r * 0.44, -r * 0.85, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Boiler & cab
    ctx.fillStyle = '#3B82F6';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.8, -r * 0.52, r * 0.72, r * 0.92, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-r * 0.14, -r * 0.24, r * 0.94, r * 0.64, 8);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Chimney + wheels
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 0.32, -r * 0.6, r * 0.24, r * 0.38);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.46, r * 0.24, 0, Math.PI * 2);
    ctx.arc(r * 0.36, r * 0.46, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.46, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.36, r * 0.46, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (guideId === 'butterfly') {
    const flap = 0.74 + Math.sin(animTime * 14) * 0.24;
    ctx.fillStyle = '#EC4899';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    // Upper wings
    ctx.beginPath();
    ctx.ellipse(-r * 0.46 * flap, -r * 0.22, r * 0.52 * flap, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.46 * flap, -r * 0.22, r * 0.52 * flap, r * 0.42, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lower wings
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36 * flap, r * 0.34, r * 0.36 * flap, r * 0.32, 0.25, 0, Math.PI * 2);
    ctx.ellipse(r * 0.36 * flap, r * 0.34, r * 0.36 * flap, r * 0.32, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Body
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, 0.04 * r, r * 0.16, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Zippy Car
    const bounce = Math.sin(animTime * 12) * 1.2;
    ctx.translate(0, bounce);
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.88, -r * 0.15, r * 1.76, r * 0.58, 9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 0.62, r * 0.96, r * 0.56, 9);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Window
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.roundRect(-r * 0.36, -r * 0.5, r * 0.7, r * 0.34, 5);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-r * 0.48, r * 0.46, r * 0.25, 0, Math.PI * 2);
    ctx.arc(r * 0.48, r * 0.46, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(-r * 0.48, r * 0.46, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.48, r * 0.46, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
