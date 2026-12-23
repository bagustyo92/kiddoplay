import type { ProfileId } from '../../core/types';
import { FEET, friendShapes, heroShapes, MIDDLE, type HeroPose, type Mood, type Step } from './castArt';
import { critterShapes } from './critterArt';
import { propShapes } from './propArt';
import { paintShapes, placed, type Shape } from './shapes';
import type { ChaserMode, CritterKind, FriendId, PropId } from './types';

type Box = readonly [x: number, y: number, w: number, h: number];

const PROP: Box = [-27, -27, 54, 54];
const CRITTER: Box = [-40, -48, 80, 88];
/** Room above the head for the tallest hat. */
const FIGURE: Box = [-10, -32, 140, 188];

interface Sprite {
  image: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Facing = 'front' | 'back' | 'left' | 'right';

/**
 * Bitmaps of everything that keeps its shape while playing. One cache per screen size and theme;
 * the frame loop only calls drawImage. Sizes are in CSS pixels per drawing unit.
 */
export class SpriteCache {
  private readonly sprites = new Map<string, Sprite>();
  private readonly rim: string | undefined;

  constructor(
    private readonly dpr: number,
    /** Light sticker edge, for figures that walk on a dark ground. */
    rimmed: boolean
  ) {
    this.rim = rimmed ? 'rgba(255,248,224,0.85)' : undefined;
  }

  get(key: string, k: number, box: Box, shapes: () => readonly Shape[]): Sprite {
    const cached = this.sprites.get(key);
    if (cached) return cached;
    const image = document.createElement('canvas');
    const [x, y, w, h] = box;
    image.width = Math.ceil(w * k * this.dpr);
    image.height = Math.ceil(h * k * this.dpr);
    const ctx = image.getContext('2d');
    if (ctx) {
      ctx.scale(k * this.dpr, k * this.dpr);
      ctx.translate(-x, -y);
      paintShapes(ctx, shapes(), { rim: this.rim ? { color: this.rim, width: 1.2 / k } : undefined });
    }
    const sprite = { image, x: x * k, y: y * k, w: image.width / this.dpr, h: image.height / this.dpr };
    this.sprites.set(key, sprite);
    return sprite;
  }

  /** Puts the drawing's own origin at (x, y). */
  put(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, zoom = 1): void {
    ctx.drawImage(sprite.image, x + sprite.x * zoom, y + sprite.y * zoom, sprite.w * zoom, sprite.h * zoom);
  }

  prop(ctx: CanvasRenderingContext2D, id: PropId, k: number, x: number, y: number, zoom = 1): void {
    this.put(ctx, this.get(`${id} ${k}`, k, PROP, () => propShapes(id)), x, y, zoom);
  }

  /** Anything drawn on the 48 unit prop square. */
  thing(ctx: CanvasRenderingContext2D, key: string, k: number, shapes: () => readonly Shape[], x: number, y: number, zoom = 1): void {
    this.put(ctx, this.get(`${key} ${k}`, k, PROP, shapes), x, y, zoom);
  }

  critter(ctx: CanvasRenderingContext2D, kind: CritterKind, mode: ChaserMode, step: 0 | 1, boss: boolean, k: number, x: number, y: number): void {
    const sprite = this.get(`${kind} ${mode} ${step} ${boss} ${k}`, k, CRITTER, () => critterShapes(kind, mode, step, boss));
    this.put(ctx, sprite, x, y);
  }

  /** (x, y) is the spot between the feet. */
  hero(ctx: CanvasRenderingContext2D, id: ProfileId, hatId: string, facing: Facing, mood: Mood, step: Step, k: number, x: number, y: number, zoom = 1): void {
    const sprite = this.get(`${id} ${hatId} ${facing} ${mood} ${step} ${k}`, k, [FIGURE[0] - MIDDLE, FIGURE[1] - FEET, FIGURE[2], FIGURE[3]], () => {
      const pose: HeroPose = { hatId, mood, step, view: facing === 'front' || facing === 'back' ? facing : 'side' };
      return facing === 'left' ? placed(heroShapes(id, pose), MIDDLE, -FEET, -1, 1) : placed(heroShapes(id, pose), -MIDDLE, -FEET);
    });
    this.put(ctx, sprite, x, y, zoom);
  }

  friend(ctx: CanvasRenderingContext2D, id: FriendId, mood: Mood, k: number, x: number, y: number, zoom = 1): void {
    const sprite = this.get(`${id} ${mood} ${k}`, k, [FIGURE[0] - MIDDLE, FIGURE[1] - FEET, FIGURE[2], FIGURE[3]], () =>
      placed(friendShapes(id, mood), -MIDDLE, -FEET)
    );
    this.put(ctx, sprite, x, y, zoom);
  }

  release(): void {
    this.sprites.forEach(({ image }) => {
      image.width = 0;
      image.height = 0;
    });
    this.sprites.clear();
  }
}
