import type { CosmoGulpInput } from './types';

export interface CosmoGulpControlsOptions {
  onFirstInteract?: () => void;
}

const DEADZONE_PX = 6;
const MAX_DRAG_PX = 54;
const FOLLOW_ANCHOR_PX = 78;
const FOLLOW_FACTOR = 0.65;

const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/**
 * Pure tap-and-drag steering controller (zero floating virtual joystick).
 * Drag anywhere on the playfield relative to an invisible touch-down anchor;
 * when dragged past FOLLOW_ANCHOR_PX the invisible anchor glides behind the
 * pointer so mid-drag reversals stay instant.
 */
export class CosmoGulpControls {
  private readonly element: HTMLElement;
  private readonly onFirstInteract?: () => void;

  private activePointerId: number | null = null;
  private anchorX = 0;
  private anchorY = 0;
  private dragX = 0;
  private dragZ = 0;

  private readonly keysDown = new Set<string>();
  private surgeQueued = false;
  private interacted = false;
  private disposed = false;

  constructor(element: HTMLElement, options?: CosmoGulpControlsOptions) {
    this.element = element;
    this.onFirstInteract = options?.onFirstInteract;

    this.element.addEventListener('pointerdown', this.handlePointerDown);
    this.element.addEventListener('pointermove', this.handlePointerMove);
    this.element.addEventListener('pointerup', this.handlePointerUp);
    this.element.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  private notifyInteract(): void {
    if (!this.interacted) {
      this.interacted = true;
      this.onFirstInteract?.();
    }
  }

  private isInteractiveTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest('button, a, input, select, textarea, [role="dialog"], .modal-backdrop, .cg-spot-bar')
    );
  }

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (this.disposed) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.isInteractiveTarget(e.target)) return;
    if (this.activePointerId !== null) return;

    this.notifyInteract();
    this.activePointerId = e.pointerId;
    this.anchorX = e.clientX;
    this.anchorY = e.clientY;
    this.dragX = 0;
    this.dragZ = 0;

    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer IDs
    }
  };

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.disposed || e.pointerId !== this.activePointerId) return;

    let dx = e.clientX - this.anchorX;
    let dy = e.clientY - this.anchorY;
    let dist = Math.hypot(dx, dy);

    if (dist > FOLLOW_ANCHOR_PX) {
      const excess = dist - FOLLOW_ANCHOR_PX;
      const nx = dx / dist;
      const ny = dy / dist;
      this.anchorX += nx * excess * FOLLOW_FACTOR;
      this.anchorY += ny * excess * FOLLOW_FACTOR;
      dx = e.clientX - this.anchorX;
      dy = e.clientY - this.anchorY;
      dist = Math.hypot(dx, dy);
    }

    if (dist <= DEADZONE_PX) {
      this.dragX = 0;
      this.dragZ = 0;
      return;
    }

    const mag = Math.min(1, (dist - DEADZONE_PX) / (MAX_DRAG_PX - DEADZONE_PX));
    this.dragX = (dx / dist) * mag;
    this.dragZ = (dy / dist) * mag;
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.dragX = 0;
    this.dragZ = 0;
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (this.disposed) return;
    const tag = (document.activeElement?.tagName ?? '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (MOVE_KEYS.has(e.code)) {
      e.preventDefault();
      this.notifyInteract();
      this.keysDown.add(e.code);
      return;
    }

    if (e.code === 'Space' && !e.repeat) {
      const onButton =
        document.activeElement instanceof Element &&
        Boolean(document.activeElement.closest('button, [role="tab"]'));
      if (!onButton) {
        e.preventDefault();
        this.notifyInteract();
        this.surgeQueued = true;
      }
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private readonly handleWindowBlur = (): void => {
    this.reset();
  };

  requestSurge(): void {
    if (this.disposed) return;
    this.notifyInteract();
    this.surgeQueued = true;
  }

  reset(): void {
    this.activePointerId = null;
    this.dragX = 0;
    this.dragZ = 0;
    this.keysDown.clear();
    this.surgeQueued = false;
  }

  sample(): CosmoGulpInput {
    let kx = 0;
    let kz = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kx += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) kz -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) kz += 1;

    let moveX = this.dragX;
    let moveZ = this.dragZ;
    if (kx !== 0 || kz !== 0) {
      const kLen = Math.hypot(kx, kz);
      moveX = kx / kLen;
      moveZ = kz / kLen;
    }

    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    const triggerSurge = this.surgeQueued;
    this.surgeQueued = false;

    return { moveX, moveZ, triggerSurge };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.element.removeEventListener('pointerdown', this.handlePointerDown);
    this.element.removeEventListener('pointermove', this.handlePointerMove);
    this.element.removeEventListener('pointerup', this.handlePointerUp);
    this.element.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.reset();
  }
}
