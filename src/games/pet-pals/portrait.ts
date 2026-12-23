import type { PetEquippedAccessories, PetId } from '../../core/types';
import { StageBrush, type Box } from './brush';
import type { Feeling } from './faces';
import { drawPet, FACE_BOX } from './petArt';

const BARE: PetEquippedAccessories = { hat: null, face: null, neck: null };
const FULL: Box = [-150, -192, 300, 330];

function pose(petId: PetId, feeling: Feeling, equipped: PetEquippedAccessories, time: number) {
  return {
    petId,
    feeling,
    equipped,
    time,
    beat: time,
    blinking: time > 0 && time % 3.6 < 0.14,
    gazeX: 0,
    gazeY: 0,
    wetness: 0,
    fluffiness: 0,
    teeth: null,
  };
}

function fit(canvas: HTMLCanvasElement, brush: StageBrush, [x, y, w, h]: Box): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const k = Math.min(canvas.width / w, canvas.height / h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, canvas.width / 2 - (x + w / 2) * k, canvas.height / 2 - (y + h / 2) * k);
  brush.ctx = ctx;
  return ctx;
}

/** Small still picture of a pet's head, for chips and buttons. */
export function paintFace(canvas: HTMLCanvasElement, petId: PetId, dark: boolean, feeling: Feeling = 'happy'): void {
  const brush = new StageBrush(dark, 0.75);
  const ctx = fit(canvas, brush, FACE_BOX[petId]);
  if (!ctx) return;
  ctx.imageSmoothingQuality = 'high';
  drawPet(brush, pose(petId, feeling, BARE, 0));
  brush.dispose();
}

/** A whole pet in a dialog. It moves when the caller passes the time, and stands still at 0. */
export class Portrait {
  private brush: StageBrush | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  draw(petId: PetId, feeling: Feeling, equipped: PetEquippedAccessories, dark: boolean, time: number): void {
    if (this.brush?.dark !== dark) {
      this.brush?.dispose();
      this.brush = new StageBrush(dark, 1.5);
    }
    if (fit(this.canvas, this.brush, FULL)) drawPet(this.brush, pose(petId, feeling, equipped, time));
  }

  dispose(): void {
    this.brush?.dispose();
    this.brush = null;
    this.canvas.width = this.canvas.height = 0;
  }
}
