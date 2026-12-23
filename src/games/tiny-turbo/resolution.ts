import type * as THREE from 'three';

/** Above this many drawn pixels, a sharper picture costs more smoothness than it is worth. */
const PIXEL_BUDGET = 3_000_000;
const MAX_RATIO = 2;
const SLOW_FRAME_MS = 19;
const WINDOW_MS = 700;
const SETTLE_FRAMES = 6;
const STEP = 0.84;
const MIN_SCALE = 0.5;

/** Kept between races, so a slow device does not have to rediscover its limit every level. */
let learnedScale = 1;

/**
 * Keeps the race smooth on weak GPUs by drawing fewer pixels when frames run long. If fewer
 * pixels do not help, the device is slow for another reason and the sharpness is given back.
 */
export class ResolutionGovernor {
  private width = 1;
  private height = 1;
  private lastTime = 0;
  private skip = SETTLE_FRAMES;
  private frames = 0;
  private total = 0;
  private averageBeforeStep = 0;
  private settled = false;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    // Try one step sharper each race, so a brief hiccup does not blur the game for good.
    learnedScale = Math.min(1, learnedScale / STEP);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.apply();
    this.restartWindow();
  }

  /** Call once per drawn frame, before rendering. */
  sample(now: number): void {
    const elapsed = now - this.lastTime;
    this.lastTime = now;
    if (this.settled) return;
    // A long gap is a hidden tab or a level opening, not a slow frame.
    if (elapsed > 500) {
      this.restartWindow();
      return;
    }
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.total += elapsed;
    this.frames++;
    if (this.total < WINDOW_MS) return;

    const average = this.total / this.frames;
    if (this.averageBeforeStep > 0 && average > this.averageBeforeStep * 0.95) {
      learnedScale /= STEP;
      this.settled = true;
      this.apply();
    } else if (average > SLOW_FRAME_MS && learnedScale * STEP >= MIN_SCALE) {
      this.averageBeforeStep = average;
      learnedScale *= STEP;
      this.apply();
    } else {
      this.averageBeforeStep = 0;
    }
    this.restartWindow();
  }

  private restartWindow(): void {
    this.skip = SETTLE_FRAMES;
    this.frames = 0;
    this.total = 0;
  }

  private apply(): void {
    const native = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
    const affordable = Math.sqrt(PIXEL_BUDGET / (this.width * this.height));
    const ratio = Math.min(native, Math.max(1, affordable)) * learnedScale;
    this.renderer.setPixelRatio(Math.max(0.75, ratio));
    this.renderer.setSize(this.width, this.height, false);
  }
}
