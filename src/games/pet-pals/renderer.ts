import { StageBrush } from './brush';
import { getPetSpec } from './catalog';
import { PET_STAGE_HEIGHT, PET_STAGE_WIDTH } from './engine';
import { itemShapes } from './itemArt';
import { INK } from './petParts';
import { paintRoom, type Bounds, type RoomId } from './rooms';
import { drawScene } from './scene';
import { box, paintShapes, placed } from './shapes';
import type { PetPalsState } from './types';

export interface PetStageViewport {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computePetStageViewport(viewWidth: number, viewHeight: number): PetStageViewport {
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

function visible({ scale, offsetX, offsetY }: PetStageViewport, width: number, height: number): Bounds {
  const k = 1 / Math.max(0.01, scale);
  return { minX: -offsetX * k, maxX: (width - offsetX) * k, minY: -offsetY * k, maxY: (height - offsetY) * k };
}

const roomOf = (s: PetPalsState): RoomId => (s.station === 'play' && s.lampDimmed ? 'night' : s.station);

const KEEP_ROOMS = 3;

/** Draws the playfield and owns every bitmap it is made of. */
export class PetStage {
  private brush: StageBrush | null = null;
  private readonly rooms = new Map<string, HTMLCanvasElement>();

  draw(
    ctx: CanvasRenderingContext2D,
    state: PetPalsState,
    width: number,
    height: number,
    dpr: number,
    look: { dark: boolean; still: boolean }
  ): PetStageViewport {
    const vp = computePetStageViewport(width, height);
    const at = visible(vp, width, height);
    // Half steps, so that a tray that grows by a few pixels does not repaint every piece.
    const density = Math.max(1, Math.ceil(vp.scale * dpr * 1.2 * 2) / 2);
    if (this.brush?.density !== density || this.brush.dark !== look.dark) {
      this.brush?.dispose();
      this.brush = new StageBrush(look.dark, density);
    }
    const brush = this.brush;
    ctx.drawImage(this.room(brush, roomOf(state), vp, at, width, height, dpr), 0, 0, width, height);
    ctx.save();
    ctx.translate(vp.offsetX, vp.offsetY);
    ctx.scale(vp.scale, vp.scale);
    brush.ctx = ctx;
    drawScene(brush, state, at, look.still);
    ctx.restore();
    return vp;
  }

  private room(
    brush: StageBrush,
    id: RoomId,
    vp: PetStageViewport,
    at: Bounds,
    width: number,
    height: number,
    dpr: number
  ): HTMLCanvasElement {
    const key = `${id} ${brush.dark} ${width} ${height} ${dpr}`;
    const known = this.rooms.get(key);
    if (known) {
      if (this.rooms.size > 1) {
        this.rooms.delete(key);
        this.rooms.set(key, known);
      }
      return known;
    }
    while (this.rooms.size >= KEEP_ROOMS) {
      const [oldest, canvas] = this.rooms.entries().next().value!;
      canvas.width = canvas.height = 0;
      this.rooms.delete(oldest);
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.translate(vp.offsetX, vp.offsetY);
      ctx.scale(vp.scale, vp.scale);
      paintRoom(ctx, brush.felt(ctx), id, brush.dark, at);
    }
    this.rooms.set(key, canvas);
    return canvas;
  }

  dispose(): void {
    this.brush?.dispose();
    this.brush = null;
    for (const canvas of this.rooms.values()) canvas.width = canvas.height = 0;
    this.rooms.clear();
  }
}

const PHOTO = 304;
const PHOTO_WIDTH = 432;

/** Paper photo of the pet, in daylight colours so an album reads as one set. */
export function capturePetPolaroidDataUrl(state: PetPalsState): string {
  const off = document.createElement('canvas');
  off.width = 340;
  off.height = 400;
  const ctx = off.getContext('2d');
  if (!ctx) return '';
  const brush = new StageBrush(false, 1);
  brush.ctx = ctx;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, 340, 400);
  paintShapes(ctx, [{ d: box(8, 8, 324, 384, 8), stroke: '#dcb79c', width: 2, dash: [8, 7] }]);

  const vp = computePetStageViewport(PHOTO_WIDTH, PHOTO);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(18, 18, PHOTO, PHOTO, 12);
  ctx.clip();
  ctx.translate(18 - (PHOTO_WIDTH - PHOTO) / 2 + vp.offsetX, 18 + vp.offsetY);
  ctx.scale(vp.scale, vp.scale);
  const at = visible(vp, PHOTO_WIDTH, PHOTO);
  // No fibres on the wall: the photo is a JPEG in local storage, and at this size they only add bytes.
  paintRoom(ctx, null, roomOf(state), false, at);
  drawScene(
    brush,
    { ...state, cursorActive: false, idleTimer: 0, isBlinking: false, mood: state.lampDimmed ? 'sleeping' : 'sparkle' },
    at,
    false
  );
  ctx.restore();
  paintShapes(ctx, [{ d: box(18, 18, PHOTO, PHOTO, 12), stroke: INK, width: 3 }]);

  const { name } = getPetSpec(state.petId);
  ctx.fillStyle = INK;
  ctx.font = "600 28px 'Fredoka', ui-rounded, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 170, 360);
  const side = ctx.measureText(name).width / 2 + 26;
  paintShapes(ctx, [
    ...placed(itemShapes('heart'), 170 - side, 358, -0.12, 0.5),
    ...placed(itemShapes('star'), 170 + side, 358, 0.12, 0.5),
  ]);
  brush.dispose();

  try {
    return off.toDataURL('image/jpeg', 0.66);
  } catch {
    return off.toDataURL('image/png');
  }
}
