import type { CosmoGulpInput } from './types';

export interface CosmoGulpControlsOptions {
  onFirstInteract?: () => void;
  /** Ground offset from the hole to a point on screen, in hole radii. Null when nothing is drawn. */
  aim: (clientX: number, clientY: number) => { x: number; z: number } | null;
}

/** Pointer distance from the hole's centre, in hole radii: rest inside the first, full speed past the second. */
const REST_RADII = 0.35;
const FULL_SPEED_RADII = 1.15;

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
 * Press-and-point steering with no on-screen joystick: while held, the hole heads for the pointer.
 * The aim is measured again on every step, because the hole also moves on screen.
 */
export class CosmoGulpControls {
  private readonly element: HTMLElement;
  private readonly onFirstInteract?: () => void;
  private readonly aim: CosmoGulpControlsOptions['aim'];

  private activePointerId: number | null = null;
  private pointerX = 0;
  private pointerY = 0;

  private readonly keysDown = new Set<string>();
  private surgeQueued = false;
  private interacted = false;
  private disposed = false;

  constructor(element: HTMLElement, options: CosmoGulpControlsOptions) {
    this.element = element;
    this.onFirstInteract = options.onFirstInteract;
    this.aim = options.aim;

    this.element.addEventListener('pointerdown', this.handlePointerDown);
    this.element.addEventListener('pointermove', this.handlePointerMove);
    this.element.addEventListener('pointerup', this.handlePointerUp);
    this.element.addEventListener('pointercancel', this.handlePointerUp);
    this.element.addEventListener('lostpointercapture', this.handlePointerUp);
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
    // The first finger keeps the drag; later fingers are free to press buttons.
    if (this.activePointerId !== null) return;

    this.notifyInteract();
    this.activePointerId = e.pointerId;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;

    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer IDs
    }
  };

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.disposed || e.pointerId !== this.activePointerId) return;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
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
    this.keysDown.clear();
    this.surgeQueued = false;
  }

  /** Call once per simulation step: a queued surge is handed to exactly one step. */
  sample(): CosmoGulpInput {
    let kx = 0;
    let kz = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kx += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) kz -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) kz += 1;

    let moveX = 0;
    let moveZ = 0;
    if (kx !== 0 || kz !== 0) {
      const kLen = Math.hypot(kx, kz);
      moveX = kx / kLen;
      moveZ = kz / kLen;
    } else if (this.activePointerId !== null) {
      const to = this.aim(this.pointerX, this.pointerY);
      const far = to ? Math.hypot(to.x, to.z) : 0;
      if (to && far > REST_RADII) {
        const speed = Math.min(1, (far - REST_RADII) / (FULL_SPEED_RADII - REST_RADII));
        moveX = (to.x / far) * speed;
        moveZ = (to.z / far) * speed;
      }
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
    this.element.removeEventListener('lostpointercapture', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.reset();
  }
}
