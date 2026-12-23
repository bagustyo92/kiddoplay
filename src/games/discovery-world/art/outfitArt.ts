import { OUTFITS, SKIN, type OutfitLook } from './explorerArt';

type Ctx = CanvasRenderingContext2D;

/**
 * Jackets are painted on a 512 by 256 map that wraps once around the body, middle of the chest at
 * x 256. The top edge is the neck and the bottom edge the hips.
 */
export function paintOutfit(ctx: Ctx, look: OutfitLook): void {
  const o = OUTFITS[look];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = o.torso;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = SKIN;
  ctx.fillRect(0, 0, 512, 22);
  PATTERNS[look](ctx);
  ctx.fillStyle = 'rgba(40, 26, 14, 0.14)';
  ctx.fillRect(0, 232, 512, 24);
}

function shape(ctx: Ctx, d: string, fill?: string, stroke?: string, width = 4): void {
  const path = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}

function dot(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function belt(ctx: Ctx, y: number, h: number, colour: string, buckle: string): void {
  ctx.fillStyle = colour;
  ctx.fillRect(0, y, 512, h);
  ctx.fillStyle = buckle;
  ctx.fillRect(238, y - 3, 36, h + 6);
  ctx.fillStyle = colour;
  ctx.fillRect(246, y + 4, 20, h - 8);
}

const star = (x: number, y: number, r: number): string => {
  const at = (i: number): string => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const size = i % 2 ? r * 0.48 : r;
    return `${(x + Math.cos(a) * size).toFixed(1)} ${(y + Math.sin(a) * size).toFixed(1)}`;
  };
  return `M${Array.from({ length: 10 }, (_, i) => at(i)).join(' L')} Z`;
};

const PATTERNS: Record<OutfitLook, (ctx: Ctx) => void> = {
  explorer: (ctx) => {
    shape(ctx, 'M196 14 L256 128 L316 14 Z', '#3C8F98');
    shape(ctx, 'M0 22 H190 L250 134 V256 H262 V134 L322 22 H512', undefined, '#8E6530', 6);
    for (const x of [150, 306]) {
      shape(ctx, `M${x} 92 h56 v44 q0 8 -8 8 h-40 q-8 0 -8 -8 Z`, '#C99C5E', '#8E6530', 4);
      shape(ctx, `M${x - 3} 90 h62 v14 q-31 13 -62 0 Z`, '#E5C48F', '#8E6530', 4);
      dot(ctx, x + 28, 108, 4, '#6E4A20');
    }
    for (const y of [150, 172]) dot(ctx, 246, y, 4.5, '#6E4A20');
    belt(ctx, 192, 22, '#7A4A28', '#F2B544');
    shape(ctx, 'M20 40 V186 M492 40 V186', undefined, '#C99C5E', 5);
  },
  space: (ctx) => {
    ctx.fillStyle = '#1F87B8';
    ctx.fillRect(0, 176, 512, 14);
    ctx.fillStyle = '#F0833A';
    ctx.fillRect(0, 194, 512, 7);
    shape(ctx, 'M150 24 V176 M362 24 V176 M0 60 H150 M362 60 H512 M0 128 H150 M362 128 H512', undefined, '#C3CED6', 4);
    shape(ctx, 'M196 58 h120 q10 0 10 10 v74 q0 10 -10 10 h-120 q-10 0 -10 -10 v-74 q0 -10 10 -10 Z', '#DCE5EB', '#8FA1AD', 5);
    shape(ctx, 'M202 74 h56 v30 h-56 Z', '#1E3A4C', '#8FA1AD', 3);
    shape(ctx, 'M208 90 l10 -8 l10 12 l10 -14 l14 10', undefined, '#7CE4F2', 4);
    dot(ctx, 282, 84, 9, '#E4573D');
    dot(ctx, 304, 84, 9, '#F2B544');
    dot(ctx, 282, 108, 9, '#35B98A');
    shape(ctx, 'M204 126 H308', undefined, '#8FA1AD', 6);
  },
  construction: (ctx) => {
    shape(ctx, 'M206 14 L256 104 L306 14 Z', '#3372C4');
    shape(ctx, 'M0 22 H200 L252 108 V256 H260 V108 L312 22 H512', undefined, '#B3541A', 6);
    for (const x of [150, 330]) {
      ctx.fillStyle = '#F26B2B';
      ctx.fillRect(x, 22, 32, 234);
      ctx.fillStyle = '#F4F1E4';
      ctx.fillRect(x + 7, 22, 18, 234);
    }
    ctx.fillStyle = '#F26B2B';
    ctx.fillRect(0, 158, 512, 36);
    ctx.fillStyle = '#F4F1E4';
    ctx.fillRect(0, 167, 512, 18);
    for (const y of [130, 210, 232]) dot(ctx, 256, y, 4.5, '#8E5A12');
  },
  rainbow: (ctx) => {
    ['#E4573D', '#F2A033', '#F6D743', '#4CB06A', '#3BA7D4', '#7D62D0'].forEach((colour, i) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 118 + i * 14, 512, 14);
    });
    shape(ctx, 'M202 14 L256 106 L310 14 Z', '#F07AA8');
    shape(ctx, 'M196 22 L252 112 V256 H260 V112 L316 22', undefined, '#B9BEC8', 5);
    shape(ctx, 'M306 62 h48 v40 h-48 Z', '#FFFFFF', '#B9BEC8', 4);
    shape(ctx, 'M318 62 V48 M330 62 V44 M342 62 V50', undefined, '#3BA7D4', 6);
    for (const y of [138, 178, 218]) dot(ctx, 256, y, 5, '#FFFFFF');
  },
  galaxy: (ctx) => {
    shape(ctx, 'M0 70 Q128 20 256 80 T512 70 V130 Q384 90 256 146 T0 130 Z', '#6A4FCB');
    shape(ctx, 'M0 170 Q128 130 256 182 T512 170 V200 Q384 170 256 214 T0 200 Z', '#2FC3DC');
    for (const [x, y, r] of [[60, 60, 8], [150, 104, 6], [206, 60, 5], [330, 150, 7], [390, 58, 9], [462, 130, 6], [110, 150, 5], [300, 44, 5]])
      shape(ctx, star(x, y, r), '#FFF6C8');
    shape(ctx, star(256, 104, 30), '#F7D94C', '#B88A17', 5);
  },
  neon: (ctx) => {
    shape(ctx, 'M206 14 L256 104 L306 14 Z', '#3A4654');
    shape(ctx, 'M150 22 L236 214 M362 22 L276 214', undefined, '#4C7010', 34);
    shape(ctx, 'M150 22 L236 214 M362 22 L276 214', undefined, '#F5F0A0', 22);
    ctx.fillStyle = '#4C7010';
    ctx.fillRect(0, 184, 512, 32);
    ctx.fillStyle = '#F5F0A0';
    ctx.fillRect(0, 190, 512, 20);
    shape(ctx, 'M256 110 V256', undefined, '#4C7010', 6);
    shape(ctx, 'M300 116 h40 v34 h-40 Z', '#3BA7D4', '#1C5E80', 4);
  },
};
