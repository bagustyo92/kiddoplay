import type { PetEquippedAccessories, PetId, PetStationId } from '../../core/types';
import { getAccessorySpec, getFoodSpec, getPetSpec } from './catalog';
import { PET_STAGE_HEIGHT, PET_STAGE_WIDTH } from './engine';
import type { PetPalsState } from './types';

const INK = '#4A3528';

export interface PetStageViewport {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computePetStageViewport(
  viewWidth: number,
  viewHeight: number
): PetStageViewport {
  const scale = Math.min(viewWidth / PET_STAGE_WIDTH, viewHeight / PET_STAGE_HEIGHT);
  const offsetX = (viewWidth - PET_STAGE_WIDTH * scale) * 0.5;
  const offsetY = (viewHeight - PET_STAGE_HEIGHT * scale) * 0.5;
  return { scale, offsetX, offsetY };
}

export function screenToPetStage(
  screenX: number,
  screenY: number,
  vp: PetStageViewport
): { x: number; y: number } {
  return {
    x: (screenX - vp.offsetX) / Math.max(0.01, vp.scale),
    y: (screenY - vp.offsetY) / Math.max(0.01, vp.scale),
  };
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rot = 0
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.45);
  ctx.bezierCurveTo(
    x - size * 0.85,
    y - size * 0.15,
    x - size * 0.65,
    y - size * 0.88,
    x,
    y - size * 0.35
  );
  ctx.bezierCurveTo(
    x + size * 0.65,
    y - size * 0.88,
    x + size * 0.85,
    y - size * 0.15,
    x,
    y + size * 0.45
  );
  ctx.closePath();
}

interface VisibleWorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function drawRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  station: PetStationId,
  lampDimmed: boolean,
  t: number,
  bounds: VisibleWorldBounds
): void {
  const { minX, maxX, minY, maxY } = bounds;
  const fullW = maxX - minX;
  const fullH = maxY - minY;
  const W = PET_STAGE_WIDTH;

  if (station === 'bath') {
    // Cozy pastel mint & cream tiled bathroom filling edge-to-edge!
    const grad = ctx.createLinearGradient(0, minY, 0, maxY);
    grad.addColorStop(0, '#E3F6F9');
    grad.addColorStop(0.65, '#FFF8EE');
    grad.addColorStop(1, '#F5E4CF');
    ctx.fillStyle = grad;
    ctx.fillRect(minX, minY, fullW, fullH);

    // Seamless pastel tile grid across full visible wall
    ctx.strokeStyle = 'rgba(137, 201, 223, 0.28)';
    ctx.lineWidth = 2;
    const startTileX = Math.floor(minX / 64) * 64;
    const startTileY = Math.floor(minY / 52) * 52;
    for (let x = startTileX; x <= maxX + 64; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, minY);
      ctx.lineTo(x, 382);
      ctx.stroke();
    }
    for (let y = startTileY; y <= 382; y += 52) {
      ctx.beginPath();
      ctx.moveTo(minX, y);
      ctx.lineTo(maxX, y);
      ctx.stroke();
    }

    // Round sunny bathroom window with gentle clouds
    ctx.save();
    ctx.translate(122, 118);
    ctx.fillStyle = '#B8E8FA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-16 + Math.sin(t * 0.6) * 4, 8, 16, 0, Math.PI * 2);
    ctx.arc(4 + Math.sin(t * 0.6) * 4, 4, 20, 0, Math.PI * 2);
    ctx.arc(22 + Math.sin(t * 0.6) * 4, 10, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(54, 0);
    ctx.moveTo(0, -54);
    ctx.lineTo(0, 54);
    ctx.stroke();
    ctx.restore();

    // Shelf with pastel shampoo bottles on right
    ctx.save();
    ctx.fillStyle = '#E6B88A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(620, 152, 134, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFB3C6';
    ctx.beginPath();
    ctx.roundRect(640, 104, 34, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(650, 94, 14, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.roundRect(688, 112, 30, 40, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Full-width floor & bath mat
    ctx.fillStyle = '#F5DFC6';
    ctx.fillRect(minX, 382, fullW, maxY - 382 + 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(minX, 382);
    ctx.lineTo(maxX, 382);
    ctx.stroke();

    ctx.fillStyle = '#FFD6E0';
    ctx.beginPath();
    ctx.ellipse(400, 495, 250, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (station === 'bento') {
    // Cozy sunlit storybook kitchen edge-to-edge!
    const grad = ctx.createLinearGradient(0, minY, 0, maxY);
    grad.addColorStop(0, '#FFF4E0');
    grad.addColorStop(0.62, '#FFE6CC');
    grad.addColorStop(1, '#F6CEAD');
    ctx.fillStyle = grad;
    ctx.fillRect(minX, minY, fullW, fullH);

    // Subtle pastel wall stripes across full width
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    const startStripeX = Math.floor(minX / 56) * 56;
    for (let x = startStripeX; x < maxX + 56; x += 56) {
      ctx.fillRect(x, minY, 26, 360 - minY);
    }

    // Hanging bunting flags spanning full width
    const flagColors = ['#FF8FAB', '#FFD166', '#80ED99', '#7CC6E8', '#F4A261'];
    const buntY = Math.min(24, minY + 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(minX - 20, buntY);
    ctx.quadraticCurveTo(W * 0.5, buntY + 36, maxX + 20, buntY);
    ctx.stroke();
    const flagStep = 86;
    const firstFlagX = Math.floor((minX - 40) / flagStep) * flagStep + 40;
    let flagIdx = 0;
    for (let fx = firstFlagX; fx < maxX + 40; fx += flagStep) {
      const norm = Math.max(0, Math.min(1, (fx - minX) / Math.max(1, fullW)));
      const fy = buntY + Math.sin(norm * Math.PI) * 18;
      ctx.fillStyle = flagColors[flagIdx % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx - 18, fy);
      ctx.lineTo(fx + 18, fy);
      ctx.lineTo(fx, fy + 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      flagIdx++;
    }

    // Full-width Warm Wooden Picnic Table + Centered Gingham Runner
    ctx.fillStyle = '#E8B886';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(minX - 4, 344, fullW + 8, maxY - 340);
    ctx.beginPath();
    ctx.moveTo(minX, 344);
    ctx.lineTo(maxX, 344);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(108, 354, 584, 196, 22);
    ctx.clip();
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(108, 354, 584, 196);
    ctx.fillStyle = 'rgba(255, 166, 158, 0.25)';
    for (let x = 108; x < 692; x += 36) ctx.fillRect(x, 354, 18, 196);
    for (let y = 354; y < 550; y += 36) ctx.fillRect(108, y, 584, 18);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(108, 354, 584, 196, 22);
    ctx.stroke();
    return;
  }

  if (station === 'care') {
    // Sunny pastel vanity care nook edge-to-edge!
    const grad = ctx.createLinearGradient(0, minY, 0, maxY);
    grad.addColorStop(0, '#E9F8EF');
    grad.addColorStop(0.7, '#FFF9EE');
    grad.addColorStop(1, '#F1E2CC');
    ctx.fillStyle = grad;
    ctx.fillRect(minX, minY, fullW, fullH);

    // Big warm storybook vanity mirror arch behind pet
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E9C46A';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(400, 290, 268, 224, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(400, 290, 273, 229, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(400, 290, 260, 216, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(210, 244, 255, 0.35)';
    ctx.fillRect(130, 60, 540, 460);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(210, 60);
    ctx.lineTo(290, 60);
    ctx.lineTo(190, 520);
    ctx.lineTo(130, 520);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFD166';
    drawStar(ctx, 130, 148, 12, 5, t);
    ctx.fill();
    drawStar(ctx, 675, 168, 10, 4.5, -t);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Station 4: Cozy Playroom & Starry Bedtime Nursery edge-to-edge!
  const grad = ctx.createLinearGradient(0, minY, 0, maxY);
  if (lampDimmed) {
    grad.addColorStop(0, '#232952');
    grad.addColorStop(0.65, '#3B3F7A');
    grad.addColorStop(1, '#2C2E57');
  } else {
    grad.addColorStop(0, '#FFF1E6');
    grad.addColorStop(0.65, '#FCE7F3');
    grad.addColorStop(1, '#F6D5C0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(minX, minY, fullW, fullH);

  if (lampDimmed) {
    for (let i = 0; i < 24; i++) {
      const sx = minX + 36 + (((i * 131) % Math.max(200, Math.round(fullW - 72))));
      const sy = minY + 28 + (((i * 67) % Math.max(120, Math.round(330 - minY))));
      const tw = 0.55 + Math.sin(t * 3 + i) * 0.45;
      ctx.fillStyle = `rgba(255, 241, 168, ${tw.toFixed(2)})`;
      drawStar(ctx, sx, sy, 4 + (i % 4) * 2, 2 + (i % 3), t * 0.4 + i);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(128, Math.min(102, minY + 95));
    ctx.fillStyle = '#FFE58F';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B3160';
    ctx.beginPath();
    ctx.arc(14, -8, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    const startDotX = Math.floor(minX / 88) * 88 + 44;
    const startDotY = Math.floor(minY / 78) * 78 + 44;
    for (let x = startDotX; x < maxX + 88; x += 88) {
      for (let y = startDotY; y < 370; y += 78) {
        const rowOffset = Math.abs(Math.round(y / 78) % 2) * 38;
        ctx.beginPath();
        ctx.arc(x + rowOffset, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Full-width Cozy Floor & Stitched Oval Rug
  ctx.fillStyle = lampDimmed ? '#373566' : '#EED3B7';
  ctx.fillRect(minX, 386, fullW, maxY - 386 + 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(minX, 386);
  ctx.lineTo(maxX, 386);
  ctx.stroke();

  ctx.fillStyle = lampDimmed ? '#6D68A8' : '#F8C8DC';
  ctx.beginPath();
  ctx.ellipse(400, 462, 290, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = lampDimmed ? '#A5B4FC' : '#FFFDF8';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.ellipse(400, 462, 266, 48, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cute Standing Cozy Floor Lamp on Right
  ctx.save();
  ctx.translate(690, 295);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, 128);
  ctx.stroke();
  ctx.fillStyle = '#E6B88A';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 128, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!lampDimmed) {
    ctx.fillStyle = 'rgba(255, 232, 133, 0.25)';
    ctx.beginPath();
    ctx.arc(0, -34, 72, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lampDimmed ? '#6B72B8' : '#FFE082';
  ctx.beginPath();
  ctx.moveTo(-36, -24);
  ctx.lineTo(-22, -74);
  ctx.lineTo(22, -74);
  ctx.lineTo(36, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAccessoryHat(
  ctx: CanvasRenderingContext2D,
  hatId: string | null,
  t: number
): void {
  if (!hatId) return;
  const spec = getAccessorySpec(hatId);
  if (!spec) return;

  ctx.save();
  ctx.translate(0, -108);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  if (hatId === 'hat-ribbon') {
    ctx.rotate(Math.sin(t * 2.5) * 0.04);
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.ellipse(-20, 4, 22, 14, -0.25, 0, Math.PI * 2);
    ctx.ellipse(20, 4, 22, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-crown') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-30, 14);
    ctx.lineTo(-34, -18);
    ctx.lineTo(-14, -4);
    ctx.lineTo(0, -24);
    ctx.lineTo(14, -4);
    ctx.lineTo(34, -18);
    ctx.lineTo(30, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7CC6E8';
    ctx.beginPath();
    ctx.arc(-16, 4, 4, 0, Math.PI * 2);
    ctx.arc(16, 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'hat-chef') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.arc(-20, -16, 18, 0, Math.PI * 2);
    ctx.arc(0, -24, 22, 0, Math.PI * 2);
    ctx.arc(20, -16, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(-28, -4, 56, 20, 6);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-flower') {
    ctx.translate(22, 4);
    ctx.rotate(t * 0.4);
    ctx.fillStyle = spec.primaryColor;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, Math.sin(a) * 14, 9, 6, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'hat-beret') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 2, 42, 18, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(6, -28, 12, -24);
    ctx.stroke();
  } else {
    // Party hat
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.lineTo(0, -34);
    ctx.lineTo(26, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawAccessoryFace(ctx: CanvasRenderingContext2D, faceId: string | null): void {
  if (!faceId) return;
  const spec = getAccessorySpec(faceId);
  if (!spec) return;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  if (faceId === 'face-star') {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.78)';
    drawStar(ctx, -30, -38, 22, 11, 0);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, 30, -38, 22, 11, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.lineTo(12, -38);
    ctx.stroke();
  } else if (faceId === 'face-round') {
    ctx.fillStyle = 'rgba(173, 232, 244, 0.35)';
    ctx.beginPath();
    ctx.arc(-28, -38, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(28, -38, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -38);
    ctx.lineTo(10, -38);
    ctx.stroke();
  } else if (faceId === 'face-heart') {
    ctx.fillStyle = 'rgba(255, 93, 143, 0.72)';
    drawHeart(ctx, -29, -34, 24);
    ctx.fill();
    ctx.stroke();
    drawHeart(ctx, 29, -34, 24);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.lineTo(12, -38);
    ctx.stroke();
  } else if (faceId === 'face-snorkel') {
    ctx.fillStyle = 'rgba(72, 202, 228, 0.5)';
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(-52, -56, 104, 34, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (faceId === 'face-blush') {
    ctx.fillStyle = '#FFD166';
    drawStar(ctx, -46, -18, 10, 4.5, 0.2);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, 46, -18, 10, 4.5, -0.2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawAccessoryNeck(
  ctx: CanvasRenderingContext2D,
  neckId: string | null,
  t: number
): void {
  if (!neckId) return;
  const spec = getAccessorySpec(neckId);
  if (!spec) return;

  ctx.save();
  ctx.translate(0, 26);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';

  if (neckId === 'neck-sunny' || neckId === 'neck-rainbow') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-56, -10, 112, 22, 11);
    ctx.fill();
    ctx.stroke();
    // Hanging scarf tail
    ctx.save();
    ctx.translate(22, 8);
    ctx.rotate(Math.sin(t * 3) * 0.06);
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-12, 0, 24, 38, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (neckId === 'neck-rainbow') {
      const stripes = ['#FF595E', '#FFD166', '#52B788', '#62C2DC', '#B388EB'];
      stripes.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(-44 + idx * 18, -7, 14, 16);
      });
    }
  } else if (neckId === 'neck-bowtie') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-24, -14);
    ctx.lineTo(-24, 14);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24, -14);
    ctx.lineTo(24, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (neckId === 'neck-bell') {
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-50, -6, 100, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(0, 12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 14, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (neckId === 'neck-cape') {
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-48, -6, 96, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    drawStar(ctx, 0, 2, 11, 5, 0);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHandcraftedPet(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  t: number,
  options: {
    mood: PetPalsState['mood'];
    isBlinking: boolean;
    gazeX: number;
    gazeY: number;
    wetness: number;
    fluffiness: number;
    chewTimer: number;
    equipped: PetEquippedAccessories;
    zoomCareMouth?: boolean;
  }
): void {
  const spec = getPetSpec(petId);
  const breathe = Math.sin(t * 2.7) * 0.02;
  const chewPuff = options.chewTimer > 0 ? Math.abs(Math.sin(t * 18)) * 7 : 0;
  const earWobble = Math.sin(t * 3.4) * 0.06;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX * (1 + breathe), scaleY * (1 - breathe));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft floor contact shadow
  ctx.fillStyle = 'rgba(74, 53, 40, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 108, 86, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hero Cape behind body if equipped
  if (options.equipped.neck === 'neck-cape') {
    ctx.save();
    ctx.fillStyle = '#7B66D8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-56, 20);
    ctx.quadraticCurveTo(-112, 74, -92 + Math.sin(t * 4) * 6, 114);
    ctx.lineTo(92 + Math.sin(t * 4) * 6, 114);
    ctx.quadraticCurveTo(112, 74, 56, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Tail behind body (species-specific!)
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  if (petId === 'mochi') {
    ctx.translate(64, 72);
    ctx.rotate(Math.sin(t * 3.6) * 0.16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(46, -12, 34, -56);
    ctx.stroke();
    ctx.strokeStyle = spec.secondaryColor;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (petId === 'bobo') {
    ctx.translate(68, 62);
    ctx.rotate(Math.sin(t * 9) * 0.25);
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(18, -12, 22, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (petId === 'lulu') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(68, 72, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Fluffy Poof Halo when hairdried!
  if (options.fluffiness > 0.35) {
    const fl = (options.fluffiness - 0.35) / 0.65;
    ctx.save();
    ctx.fillStyle = spec.bodyColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    const puffCount = 12;
    for (let i = 0; i < puffCount; i++) {
      const a = (i / puffCount) * Math.PI * 2 + t * 0.3;
      const rx = 86 + fl * 12;
      const ry = 74 + fl * 10;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rx, -28 + Math.sin(a) * ry, 18 + fl * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Chubby Body
  ctx.fillStyle = spec.bodyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, 56, 76, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Panda cozy dark shoulder band
  if (petId === 'koko') {
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 32, 72, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Belly patch
  ctx.fillStyle = spec.bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, 66, 46, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Side Paws / Wings
  if (petId === 'dodo') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 72, 48);
      ctx.rotate(side * (0.28 + Math.sin(t * 5) * 0.1));
      ctx.fillStyle = spec.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.fillStyle = petId === 'koko' ? spec.secondaryColor : spec.bodyColor;
      ctx.beginPath();
      ctx.ellipse(side * 58, 74, 22, 16, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Feet / Duck Webbed Feet
  for (const side of [-1, 1]) {
    ctx.fillStyle = petId === 'dodo' ? '#F3722C' : petId === 'koko' ? spec.secondaryColor : spec.bodyColor;
    ctx.beginPath();
    ctx.ellipse(side * 34, 104, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ears (Drawn behind/on top of head by species)
  const wetDroop = options.wetness * 0.22;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  if (petId === 'mochi') {
    // Pointed cat ears
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 48, -76);
      ctx.rotate(side * (earWobble + wetDroop));
      ctx.fillStyle = side > 0 ? spec.secondaryColor : spec.bodyColor;
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.lineTo(side * 12, -38);
      ctx.lineTo(24, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.earInnerColor;
      ctx.beginPath();
      ctx.moveTo(-11, 10);
      ctx.lineTo(side * 8, -22);
      ctx.lineTo(13, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (petId === 'bobo') {
    // Floppy puppy ears
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 76, -42);
      ctx.rotate(side * (-0.28 - earWobble - wetDroop));
      ctx.fillStyle = spec.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 14, 24, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (petId === 'lulu') {
    // Tall soft bunny ears (right ear adorably bent!)
    ctx.save();
    ctx.translate(-36, -92);
    ctx.rotate(-0.14 - earWobble - wetDroop);
    ctx.fillStyle = spec.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -34, 22, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.earInnerColor;
    ctx.beginPath();
    ctx.ellipse(0, -30, 11, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(38, -88);
    ctx.rotate(0.28 + earWobble + wetDroop);
    ctx.fillStyle = spec.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -28, 22, 48, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.earInnerColor;
    ctx.beginPath();
    ctx.ellipse(0, -24, 11, 30, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (petId === 'pipi' || petId === 'koko') {
    // Round hamster / panda ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = spec.secondaryColor;
      ctx.beginPath();
      ctx.arc(side * 58, -86, petId === 'koko' ? 27 : 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (petId === 'pipi') {
        ctx.fillStyle = spec.earInnerColor;
        ctx.beginPath();
        ctx.arc(side * 58, -86, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (petId === 'dodo') {
    // Cute bouncy duckling feather tufts on top
    ctx.fillStyle = spec.bodyColor;
    ctx.beginPath();
    ctx.ellipse(-10, -104, 10, 22, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4, -108, 11, 24, 0.08, 0, Math.PI * 2);
    ctx.ellipse(18, -100, 9, 18, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Head Shape (extra chubby cheeks for Pipi or while chewing!)
  ctx.fillStyle = spec.bodyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, -34, 84 + chewPuff + (petId === 'pipi' ? 8 : 0), 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Species facial markings
  if (petId === 'mochi') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -34, 82, 68, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.arc(52, -74, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Re-stroke head outline cleanly
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, -34, 84 + chewPuff, 70, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (petId === 'bobo') {
    ctx.fillStyle = spec.bellyColor;
    ctx.beginPath();
    ctx.ellipse(0, -14, 38, 25, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (petId === 'pipi') {
    ctx.fillStyle = spec.bellyColor;
    ctx.beginPath();
    ctx.ellipse(0, -10, 56, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (petId === 'koko') {
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-30, -38, 21, 17, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(30, -38, 21, 17, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wet slicked hair strands when wet!
  if (options.wetness > 0.25) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -102);
    ctx.quadraticCurveTo(-8, -82, -16, -74);
    ctx.moveTo(0, -104);
    ctx.quadraticCurveTo(6, -82, 0, -70);
    ctx.moveTo(14, -101);
    ctx.quadraticCurveTo(20, -84, 14, -74);
    ctx.stroke();
    // Glistening water drops on forehead
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.arc(-50, -56, 5, 0, Math.PI * 2);
    ctx.arc(48, -48, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rosy Blush Cheeks
  ctx.fillStyle = spec.cheekColor;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(-52 - chewPuff * 0.5, -18, 15 + chewPuff * 0.4, 9.5, 0, 0, Math.PI * 2);
  ctx.ellipse(52 + chewPuff * 0.5, -18, 15 + chewPuff * 0.4, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Expressive Eyes with Real-Time Gaze Tracking!
  const dxGaze = Math.max(-5, Math.min(5, (options.gazeX - x) / 48));
  const dyGaze = Math.max(-4, Math.min(4, (options.gazeY - (y - 38)) / 48));
  const isHappyArc =
    options.mood === 'giggle' || options.mood === 'sparkle' || options.mood === 'excited';
  const isSleeping = options.mood === 'sleeping' || options.mood === 'sleepy';
  const isSneeze = options.mood === 'sneeze';

  for (const side of [-1, 1]) {
    const ex = side * 30;
    const ey = -38;
    ctx.strokeStyle = petId === 'koko' && !isHappyArc && !isSleeping ? '#FFFFFF' : INK;
    ctx.lineWidth = 4.2;

    if (isSneeze) {
      // Cute > < squint!
      ctx.strokeStyle = petId === 'koko' ? '#FFFFFF' : INK;
      ctx.beginPath();
      ctx.moveTo(ex - side * 9, ey - 8);
      ctx.lineTo(ex + side * 6, ey);
      ctx.lineTo(ex - side * 9, ey + 8);
      ctx.stroke();
    } else if (isSleeping || options.isBlinking) {
      ctx.strokeStyle = petId === 'koko' ? '#FFFFFF' : INK;
      ctx.beginPath();
      ctx.arc(ex, ey - 2, 10, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (isHappyArc) {
      ctx.strokeStyle = petId === 'koko' ? '#FFFFFF' : INK;
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 11, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      // Big soulful shiny eyes
      ctx.fillStyle = petId === 'koko' ? '#1E1B18' : INK;
      ctx.beginPath();
      ctx.arc(ex + dxGaze * 0.5, ey + dyGaze * 0.5, 11.5, 0, Math.PI * 2);
      ctx.fill();
      if (petId === 'koko') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Bright storybook eye catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + dxGaze + 3.5, ey + dyGaze - 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + dxGaze - 3.5, ey + dyGaze + 3.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nose / Duckbill & Mouth
  if (options.zoomCareMouth) {
    // Big cheerful open mouth showing sparkling teeth for Sparkle Smile station!
    ctx.fillStyle = '#D95D77';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(-58, -4, 116, 56, 26);
    ctx.fill();
    ctx.stroke();

    // Rounded cute cartoon teeth (top & bottom row)
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.roundRect(-48 + i * 19.5, -2, 18, 19, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-48 + i * 19.5, 31, 18, 18, 6);
      ctx.fill();
      ctx.stroke();
    }
  } else if (petId === 'dodo') {
    // Cute rounded orange duckbill
    ctx.fillStyle = '#F8961E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -14, 22, 13 + (options.chewTimer > 0 ? 4 : 0), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -13);
    ctx.quadraticCurveTo(0, -7, 16, -13);
    ctx.stroke();
  } else {
    // Cute button nose
    ctx.fillStyle = petId === 'mochi' || petId === 'lulu' || petId === 'pipi' ? '#FF758F' : INK;
    ctx.beginPath();
    ctx.ellipse(0, -22, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers for Mochi, Lulu, Pipi
    if (petId === 'mochi' || petId === 'lulu' || petId === 'pipi') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 48, -22);
        ctx.lineTo(side * 72, -26);
        ctx.moveTo(side * 48, -14);
        ctx.lineTo(side * 74, -12);
        ctx.stroke();
      }
    }

    // Mouth (chewing / giggling / smiling)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    if (options.chewTimer > 0) {
      const open = 6 + Math.abs(Math.sin(t * 18)) * 9;
      ctx.fillStyle = '#FF758F';
      ctx.beginPath();
      ctx.ellipse(0, -7, 13, open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isHappyArc) {
      ctx.fillStyle = '#FF758F';
      ctx.beginPath();
      ctx.arc(0, -12, 13, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.quadraticCurveTo(-6, -3, 0, -10);
      ctx.quadraticCurveTo(6, -3, 12, -10);
      ctx.stroke();
    }
  }

  // Equipped Accessories layered cleanly onto the live pet!
  drawAccessoryNeck(ctx, options.equipped.neck, t);
  drawAccessoryFace(ctx, options.equipped.face);
  drawAccessoryHat(ctx, options.equipped.hat, t);

  ctx.restore();
}

function drawBathOverlay(ctx: CanvasRenderingContext2D, state: PetPalsState, t: number): void {
  const px = state.petX + state.petOffsetX;
  const py = state.petY + state.petOffsetY;

  // Mud splotches & stuck leaves/twigs
  for (const spot of state.dirtSpots) {
    if (spot.progress >= 1) continue;
    const remain = 1 - spot.progress;
    const sx = px + spot.ox;
    const sy = py + spot.oy;
    ctx.save();
    ctx.globalAlpha = remain;
    ctx.translate(sx, sy);
    ctx.rotate(spot.rotation);
    ctx.scale(0.5 + remain * 0.5, 0.5 + remain * 0.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;

    if (spot.kind === 'mud') {
      ctx.fillStyle = '#9C6B43';
      ctx.beginPath();
      ctx.arc(0, 0, spot.radius * 0.8, 0, Math.PI * 2);
      ctx.arc(spot.radius * 0.55, 5, spot.radius * 0.45, 0, Math.PI * 2);
      ctx.arc(-spot.radius * 0.5, 6, spot.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'leaf') {
      ctx.fillStyle = '#74C69D';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#7F5539';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-20, 4);
      ctx.lineTo(18, -4);
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Glossy stacked soap foam bubbles on fur!
  for (const fb of state.soapBubbles) {
    const bx = px + fb.ox;
    const by = py + fb.oy + Math.sin(t * 4 + fb.phase) * 2;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#89C9DF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(bx, by, fb.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx - fb.radius * 0.3, by - fb.radius * 0.3, fb.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pastel Mint Bathtub Rim in foreground + cute Rubber Ducky!
  ctx.save();
  ctx.translate(400, 434);
  ctx.fillStyle = '#A8E6CF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(-194, -36);
  ctx.lineTo(194, -36);
  ctx.lineTo(168, 62);
  ctx.quadraticCurveTo(158, 86, 126, 86);
  ctx.lineTo(-126, 86);
  ctx.quadraticCurveTo(-158, 86, -168, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White ceramic rim
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(-208, -50, 416, 26, 13);
  ctx.fill();
  ctx.stroke();

  // Tub decorative wave stripe
  ctx.strokeStyle = '#6CC4A8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-156, 14);
  ctx.quadraticCurveTo(-80, 0, 0, 14);
  ctx.quadraticCurveTo(80, 28, 156, 14);
  ctx.stroke();

  // Perched mini rubber ducky on tub ledge!
  ctx.save();
  ctx.translate(154, -64 + Math.sin(t * 4) * 2.5);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 8, 17, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, -7, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F3722C';
  ctx.beginPath();
  ctx.ellipse(-18, -6, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-9, -9, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawBentoOverlay(ctx: CanvasRenderingContext2D, state: PetPalsState, t: number): void {
  // Pet's Healthy Request Thought Bubble (top-right of pet!)
  ctx.save();
  const bx = 612;
  const by = 148 + Math.sin(t * 2.4) * 4;
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;

  // Little thought dots
  ctx.beginPath();
  ctx.arc(510, 212, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(528, 194, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main cloud bubble
  ctx.beginPath();
  ctx.roundRect(bx - 102, by - 64, 204, 122, 34);
  ctx.fill();
  ctx.stroke();

  // Render requested healthy items with visual count dots / checkmarks!
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.bentoPhase === 'full') {
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('😋 ⭐', bx, by);
  } else {
    const reqs = state.bentoRequest;
    const rowH = 34;
    const startY = by - ((reqs.length - 1) * rowH) * 0.5;
    reqs.forEach((req, idx) => {
      const food = getFoodSpec(req.foodId);
      const ry = startY + idx * rowH;
      const met = req.currentCount >= req.targetCount;
      ctx.font = '28px sans-serif';
      ctx.fillText(food.emoji, bx - 52, ry);
      ctx.font = '800 20px ui-rounded, sans-serif';
      ctx.fillStyle = met ? '#2D9A5D' : INK;
      ctx.fillText(`×${req.targetCount}`, bx - 10, ry + 1);
      // Visual pips so non-readers can count without reading numbers!
      for (let p = 0; p < req.targetCount; p++) {
        ctx.fillStyle = p < req.currentCount ? '#52B788' : '#E9DFD3';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx + 32 + p * 22, ry, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (met) {
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('✅', bx + 80, ry);
      }
    });
  }
  ctx.restore();

  // Handcrafted 4-Compartment Wooden Bento Box on the table!
  const boxX = 166;
  const boxY = 378;
  const boxW = 468;
  const boxH = 148;
  const pulseFeed = state.bentoPhase === 'feeding' ? 1 + Math.sin(t * 6) * 0.025 : 1;

  ctx.save();
  ctx.translate(boxX + boxW * 0.5, boxY + boxH * 0.5);
  ctx.scale(pulseFeed, pulseFeed);
  ctx.translate(-(boxX + boxW * 0.5), -(boxY + boxH * 0.5));

  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 26);
  ctx.fill();
  ctx.stroke();

  const slotHints = ['🍙', '🐟', '🥦', '🥛'];
  const slotBg = ['#FFFDF8', '#FFF8F0', '#F2FBF5', '#F0FAFF'];
  const slotW = 100;
  const slotGap = 12;
  const innerStartX = boxX + 16;

  for (let i = 0; i < 4; i++) {
    const sx = innerStartX + i * (slotW + slotGap);
    const sy = boxY + 18;
    const item = state.bentoSlots[i];

    ctx.fillStyle = slotBg[i];
    ctx.strokeStyle = item && !item.eaten ? '#E09F24' : '#E5C687';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(sx, sy, slotW, 112, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (item && !item.eaten) {
      const food = getFoodSpec(item.foodId);
      ctx.fillStyle = food.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sx + slotW * 0.5, sy + 56, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '46px sans-serif';
      ctx.fillText(food.emoji, sx + slotW * 0.5, sy + 58);
    } else if (item && item.eaten) {
      ctx.font = '32px sans-serif';
      ctx.fillText('✨', sx + slotW * 0.5, sy + 56);
    } else {
      ctx.globalAlpha = 0.28;
      ctx.font = '38px sans-serif';
      ctx.fillText(slotHints[i], sx + slotW * 0.5, sy + 56);
      ctx.globalAlpha = 1;
    }
  }

  // Feeding prompt badge when ready to feed!
  if (state.bentoPhase === 'feeding') {
    ctx.fillStyle = '#FF758F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(334, boxY - 24, 132, 36, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆 😋', 400, boxY - 6);
  }
  ctx.restore();
}

function drawCareOverlay(ctx: CanvasRenderingContext2D, state: PetPalsState, t: number): void {
  const px = state.petX + state.petOffsetX;
  const py = state.petY + state.petOffsetY;

  // Goofy cartoon sugar-bugs on teeth!
  for (const bug of state.toothBugs) {
    if (bug.progress >= 1) continue;
    const rem = 1 - bug.progress;
    const bx = px + bug.ox + Math.sin(t * 7 + bug.phase) * 3;
    const by = py + bug.oy + Math.cos(t * 6 + bug.phase) * 2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(0.45 + rem * 0.65, 0.45 + rem * 0.65);
    ctx.globalAlpha = rem;
    ctx.fillStyle = bug.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tiny funny bug eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-4, -2, 3.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-4, -2, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sparkling clean gleam when all tooth bugs are gone!
  if (state.toothBugs.every((b) => b.progress >= 1)) {
    ctx.save();
    const s1 = 9 + Math.sin(t * 7) * 3;
    ctx.fillStyle = '#FFF3B0';
    ctx.strokeStyle = '#E09F24';
    ctx.lineWidth = 1.6;
    drawStar(ctx, px - 34, py + 12, s1, s1 * 0.42, t);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, px + 36, py + 24, s1 * 0.85, s1 * 0.36, -t);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Cheek smudges
  for (const sm of state.cheekSmudges) {
    if (sm.progress >= 1) continue;
    const rem = 1 - sm.progress;
    ctx.save();
    ctx.globalAlpha = rem * 0.78;
    ctx.fillStyle = '#C68B59';
    ctx.beginPath();
    ctx.arc(px + sm.ox, py + sm.oy, sm.radius * rem + 4, 0, Math.PI * 2);
    ctx.arc(px + sm.ox + 9, py + sm.oy + 5, sm.radius * 0.55 * rem + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tiny Ouchie Scratch -> Pastel Star Band-Aid when healed!
  const ox = px + 66;
  const oy = py - 46;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(-0.35);
  if (!state.ouchieHealed) {
    ctx.strokeStyle = '#E63946';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(10, 4);
    ctx.moveTo(-8, 6);
    ctx.lineTo(8, -5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFE5B4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-22, -10, 44, 20, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF758F';
    drawStar(ctx, 0, 0, 7, 3.2, 0);
    ctx.fill();
  }
  ctx.restore();

  // Heartbeat pulse visual badge when chest checked
  if (state.heartChecked) {
    const pulse = 1 + Math.sin(t * 7) * 0.14;
    ctx.save();
    ctx.translate(px, py + 94);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FF758F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawHeart(ctx, 0, 0, 18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayOverlay(
  ctx: CanvasRenderingContext2D,
  state: PetPalsState,
  t: number,
  bounds: VisibleWorldBounds
): void {
  // Cozy patchwork bedtime blanket tucked over pet as sleepProgress rises!
  if (state.lampDimmed && state.sleepProgress > 0.1) {
    const lift = (1 - state.sleepProgress) * 90;
    ctx.save();
    ctx.translate(state.petX, state.petY + 58 + lift);
    ctx.fillStyle = '#A5B4FC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-108, -16, 216, 112, 26);
    ctx.fill();
    ctx.stroke();
    // Cute pastel quilt stars
    ctx.fillStyle = '#FFF3B0';
    drawStar(ctx, -56, 36, 12, 5.5, 0.2);
    ctx.fill();
    drawStar(ctx, 0, 26, 14, 6.2, -0.1);
    ctx.fill();
    drawStar(ctx, 58, 40, 12, 5.5, 0.3);
    ctx.fill();
    ctx.restore();
  }

  // Bouncy Plush Play Ball
  if (state.playBall.active) {
    const b = state.playBall;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rotation);
    ctx.fillStyle = b.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp white star stripe
    ctx.fillStyle = '#FFFDF8';
    drawStar(ctx, 0, 0, b.radius * 0.56, b.radius * 0.26, 0);
    ctx.fill();
    ctx.restore();
  }

  // Subtle ambient warm nightlight veil across full visible viewport
  if (state.lampDimmed) {
    ctx.fillStyle = `rgba(30, 35, 82, ${0.14 + Math.sin(t * 1.5) * 0.03})`;
    ctx.fillRect(bounds.minX, bounds.minY, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
  }
}

function drawActiveCursorTool(ctx: CanvasRenderingContext2D, state: PetPalsState, t: number): void {
  if (!state.cursorActive) return;
  if (state.station === 'bento') return;

  const tool =
    state.station === 'bath'
      ? state.bathTool
      : state.station === 'care'
        ? state.careTool
        : state.playTool;

  const iconMap: Record<string, string> = {
    hand: '🧤',
    shower: '🚿',
    soap: '🧼',
    towel: '🧣',
    dryer: '💨',
    brush: '🪮',
    toothbrush: '🪥',
    cloth: '🧽',
    bandaid: '🩹',
    stethoscope: '🩺',
    ball: '🏀',
    bubbles: '🫧',
    petting: '🤗',
    lamp: '🌙',
  };

  ctx.save();
  ctx.translate(state.cursorX, state.cursorY);
  ctx.rotate(Math.sin(t * 16) * 0.14);
  // Soft glow halo under active tool
  ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(iconMap[tool] ?? '✨', 0, 2);
  ctx.restore();
}

function drawIdleVisualHint(ctx: CanvasRenderingContext2D, state: PetPalsState, t: number): void {
  if (state.idleTimer < 3.8 || state.cursorActive) return;
  if (state.station === 'bento' && state.bentoPhase === 'full') return;
  if (state.station === 'bath' && state.bathDone) return;
  if (state.station === 'care' && state.careDone) return;
  if (state.station === 'play' && state.playDone) return;

  // Gentle animated hand scrubbing/tapping arc (zero text needed!)
  const swayX = Math.sin(t * 4.2) * 34;
  const swayY = Math.cos(t * 4.2) * 14;
  const hx = state.station === 'bento' ? 400 + swayX * 0.5 : state.petX + swayX;
  const hy =
    state.station === 'bento' && state.bentoPhase === 'feeding'
      ? 425 + Math.sin(t * 5) * 12
      : state.petY + swayY;

  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.font = '40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👆', hx, hy);
  ctx.restore();
}

export function renderPetPalsScene(
  ctx: CanvasRenderingContext2D,
  state: PetPalsState,
  viewWidth: number,
  viewHeight: number
): PetStageViewport {
  const vp = computePetStageViewport(viewWidth, viewHeight);
  const t = state.elapsed;

  // Compute full edge-to-edge visible world coordinates for seamless responsive rooms!
  const invScale = 1 / Math.max(0.01, vp.scale);
  const bounds: VisibleWorldBounds = {
    minX: -vp.offsetX * invScale,
    maxX: (viewWidth - vp.offsetX) * invScale,
    minY: -vp.offsetY * invScale,
    maxY: (viewHeight - vp.offsetY) * invScale,
  };

  ctx.save();
  ctx.clearRect(0, 0, viewWidth, viewHeight);
  ctx.translate(vp.offsetX, vp.offsetY);
  ctx.scale(vp.scale, vp.scale);

  drawRoomBackdrop(ctx, state.station, state.lampDimmed, t, bounds);

  // Determine gaze target (active cursor, bouncing ball, or friendly center)
  const gazeX =
    state.cursorActive
      ? state.cursorX
      : state.station === 'play' && state.playBall.active
        ? state.playBall.x
        : state.petX;
  const gazeY =
    state.cursorActive
      ? state.cursorY
      : state.station === 'play' && state.playBall.active
        ? state.playBall.y
        : state.petY - 24;

  const isCareZoom = state.station === 'care';
  const baseScale = isCareZoom ? 1.24 : state.station === 'bento' ? 0.92 : 1.04;

  drawHandcraftedPet(
    ctx,
    state.petId,
    state.petX + state.petOffsetX,
    state.petY + state.petOffsetY,
    state.petScaleX * baseScale,
    state.petScaleY * baseScale,
    t,
    {
      mood: state.mood,
      isBlinking: state.isBlinking,
      gazeX,
      gazeY,
      wetness: state.station === 'bath' ? state.wetness : 0,
      fluffiness: state.fluffiness,
      chewTimer: state.chewTimer,
      equipped: state.equipped,
      zoomCareMouth: isCareZoom,
    }
  );

  // Station foreground props & tactile entities
  if (state.station === 'bath') {
    drawBathOverlay(ctx, state, t);
  } else if (state.station === 'bento') {
    drawBentoOverlay(ctx, state, t);
  } else if (state.station === 'care') {
    drawCareOverlay(ctx, state, t);
  } else {
    drawPlayOverlay(ctx, state, t, bounds);
  }

  // Iridescent poppable floating bubbles
  for (const b of state.floatingBubbles) {
    ctx.save();
    ctx.fillStyle = `hsla(${b.hue}, 92%, 85%, 0.42)`;
    ctx.strokeStyle = `hsla(${b.hue}, 82%, 66%, 0.9)`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(b.x - b.radius * 0.34, b.y - b.radius * 0.34, b.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Expressive storybook particles
  for (const pt of state.particles) {
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.shape === 'heart') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      drawHeart(ctx, 0, 0, pt.radius);
      ctx.fill();
      ctx.stroke();
    } else if (pt.shape === 'star') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      drawStar(ctx, 0, 0, pt.radius * 1.25, pt.radius * 0.55, 0);
      ctx.fill();
      ctx.stroke();
    } else if (pt.shape === 'droplet') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -pt.radius * 1.3);
      ctx.quadraticCurveTo(pt.radius, 0, 0, pt.radius);
      ctx.quadraticCurveTo(-pt.radius, 0, 0, -pt.radius * 1.3);
      ctx.fill();
    } else if (pt.shape === 'zzz') {
      ctx.fillStyle = pt.color;
      ctx.font = `900 ${Math.round(pt.radius * 1.6)}px ui-rounded, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', 0, 0);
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

  // Funny "Sticky Teeth!" reminder bubble if sweet treats were just eaten!
  if (state.stickyTeeth && state.station !== 'care') {
    ctx.save();
    const sx = 186;
    const sy = 148 + Math.sin(t * 3.5) * 4;
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#FF758F';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(sx - 54, sy - 34, 108, 68, 24);
    ctx.fill();
    ctx.stroke();
    ctx.font = '34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🦷 🪥', sx, sy + 2);
    ctx.restore();
  }

  drawIdleVisualHint(ctx, state, t);
  drawActiveCursorTool(ctx, state, t);

  ctx.restore();
  return vp;
}

/**
 * Captures a lightweight framed Polaroid snapshot of the pet in its current
 * room & accessories for the profile's local Polaroid Album.
 */
export function capturePetPolaroidDataUrl(state: PetPalsState): string {
  const off = document.createElement('canvas');
  off.width = 340;
  off.height = 400;
  const ctx = off.getContext('2d');
  if (!ctx) return '';

  // Warm cream Polaroid paper frame
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, 340, 400);
  ctx.strokeStyle = '#E6D9C7';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 334, 394);

  // Render scene nicely cropped into inner 304×304 photo window
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(18, 18, 304, 304, 12);
  ctx.clip();
  const snapState: PetPalsState = {
    ...state,
    cursorActive: false,
    idleTimer: 0,
    mood: state.lampDimmed ? 'sleeping' : 'sparkle',
  };
  ctx.translate(18 - 64, 18);
  renderPetPalsScene(ctx, snapState, 432, 304);
  ctx.restore();

  // Warm caption strip at bottom of Polaroid
  const pet = getPetSpec(state.petId);
  ctx.fillStyle = INK;
  ctx.font = "800 22px ui-rounded, 'SF Pro Rounded', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${pet.emoji} ${pet.name} ⭐`, 170, 362);

  try {
    return off.toDataURL('image/jpeg', 0.78);
  } catch {
    return off.toDataURL('image/png');
  }
}
