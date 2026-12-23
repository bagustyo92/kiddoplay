import { applyFrame, parsePicture, resolveFrameColors } from './parser';
import { MYSTERY, paintBoard, paintFrame, paintPicture, toneFor, type FrameKind, type PictureLook } from './pegs';
import { mix } from './shapes';
import { releaseCanvas } from './sprites';
import type { AliveMotion, PictureDef, PixelSnapshot } from './types';

/** Pictures outside the playfield: shelf, gallery, museum and the result card. */

export type Showing = 'done' | 'sketch' | 'mystery' | 'empty';

export interface FramedOptions {
  showing: Showing;
  frame: FrameKind;
  dark: boolean;
  /** A saved game, drawn the way the child left it. */
  progress?: PixelSnapshot | null;
}

function lookOf(picture: PictureDef, showing: Showing, progress?: PixelSnapshot | null): PictureLook {
  if (showing === 'mystery') return MYSTERY;
  const { cols, rows, palette, base, overlay, composite } = parsePicture(picture);
  const colors = palette.map((p) => p.hex);
  if (showing === 'done') return { cols, rows, colors, grid: composite };
  const painted = new Uint8Array(cols * rows);
  if (!progress || progress.painted.length !== painted.length) return { cols, rows, colors, grid: composite, painted };
  // In stage 2 the first picture is finished and only the overlay still has holes.
  const grid = progress.stage === 2 ? composite : base;
  for (let i = 0; i < painted.length; i++) {
    painted[i] = progress.painted[i] === '1' || (progress.stage === 2 && overlay[i] < 0) ? 1 : 0;
  }
  return { cols, rows, colors, grid, painted };
}

/** Paints a square framed picture that fills the canvas. */
export function paintFramed(canvas: HTMLCanvasElement, picture: PictureDef, opts: FramedOptions): void {
  const ctx = canvas.getContext('2d')!;
  const size = canvas.width;
  const tone = toneFor(opts.dark);
  const t = size * 0.072;
  const inner = size - t * 2;
  ctx.clearRect(0, 0, size, size);
  paintFrame(ctx, t, t, inner, inner, t, opts.frame, opts.dark);
  paintBoard(ctx, t, t, inner, inner, inner / 11, tone);
  if (opts.showing === 'empty') return;
  const look = lookOf(picture, opts.showing, opts.progress);
  const room = inner * (opts.showing === 'mystery' ? 0.72 : 0.94);
  const cell = room / Math.max(look.cols, look.rows);
  const x = t + (inner - cell * look.cols) / 2;
  const y = t + (inner - cell * look.rows) / 2;
  paintPicture(ctx, look, x, y, cell, tone, 1);
}

/** A finished picture as bitmaps, one per pose, plus one soft shadow, ready to be moved around. */
export class AlivePicture {
  private readonly poses: HTMLCanvasElement[] = [];
  private readonly grids: Int16Array[];
  private readonly shadow: HTMLCanvasElement;
  private readonly cols: number;
  private readonly rows: number;
  private readonly colors: string[];
  readonly width: number;
  readonly height: number;

  constructor(
    private readonly picture: PictureDef,
    private readonly cell: number,
    private readonly density: number,
    private readonly dark: boolean
  ) {
    const { cols, rows, palette, composite } = parsePicture(picture);
    this.cols = cols;
    this.rows = rows;
    this.width = cols * cell;
    this.height = rows * cell;
    this.colors = resolveFrameColors(picture, palette);
    this.grids = [composite, ...(picture.alive.frames ?? []).map((f) => applyFrame(picture, palette, composite, cols, f))];
    // Two pixels per cell: stretched back up it has a soft edge without any blur filter.
    this.shadow = document.createElement('canvas');
    this.shadow.width = cols * 2;
    this.shadow.height = rows * 2;
    const s = this.shadow.getContext('2d')!;
    s.fillStyle = mix('#2a1c2c', '#000000', dark ? 0.5 : 0);
    for (let i = 0; i < composite.length; i++) {
      if (composite[i] >= 0) s.fillRect((i % cols) * 2, Math.floor(i / cols) * 2, 2, 2);
    }
  }

  private paintPose(grid: Int16Array): HTMLCanvasElement {
    const { cols, rows, colors, cell, density } = this;
    const pose = document.createElement('canvas');
    pose.width = Math.ceil(this.width * density);
    pose.height = Math.ceil(this.height * density);
    const ctx = pose.getContext('2d')!;
    ctx.scale(density, density);
    paintPicture(ctx, { cols, rows, colors, grid }, 0, 0, cell, toneFor(this.dark), density);
    return pose;
  }

  /** `t` < 0 keeps the picture still. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, lift = 1): void {
    const { width: w, height: h, poses, grids } = this;
    // One new pose per frame, so the first frame of the party stays short.
    if (poses.length < grids.length) poses.push(this.paintPose(grids[poses.length]));
    const pose = t > 0 ? Math.floor(t * 2.2) % poses.length : 0;
    const move = () => {
      if (t > 0) applyAliveTransform(ctx, this.picture.alive.motion, t, x + w / 2, y + h / 2, h);
    };
    ctx.save();
    move();
    ctx.globalAlpha = 0.3 * lift;
    ctx.drawImage(this.shadow, x + h * 0.012 * lift, y + h * 0.03 * lift, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(poses[pose], x, y, w, h);
    ctx.restore();
  }

  release(): void {
    this.poses.forEach(releaseCanvas);
    releaseCanvas(this.shadow);
  }
}

export function applyAliveTransform(
  ctx: CanvasRenderingContext2D,
  motion: AliveMotion,
  t: number,
  cx: number,
  cy: number,
  height: number
): void {
  ctx.translate(cx, cy);
  switch (motion) {
    case 'bounce': {
      const hop = Math.abs(Math.sin(t * 4.2));
      const squash = 1 + (0.5 - hop) * 0.08;
      ctx.translate(0, -hop * height * 0.08);
      ctx.scale(squash, 2 - squash);
      break;
    }
    case 'wiggle': {
      ctx.rotate(Math.sin(t * 4.5) * 0.11);
      const s = 1 + Math.sin(t * 9) * 0.025;
      ctx.scale(s, s);
      break;
    }
    case 'float': {
      ctx.translate(Math.sin(t * 1.9) * height * 0.03, Math.sin(t * 3.0) * height * 0.055);
      ctx.rotate(Math.sin(t * 2.1) * 0.04);
      break;
    }
    case 'swim': {
      ctx.translate(Math.sin(t * 2.6) * height * 0.06, Math.sin(t * 5.2) * height * 0.025);
      ctx.rotate(Math.cos(t * 2.6) * 0.08);
      break;
    }
    case 'launch': {
      const cycle = t % 2.4;
      if (cycle < 0.7) {
        // Rumble
        ctx.translate(Math.sin(t * 45) * 2.5, Math.cos(t * 38) * 1.5);
      } else if (cycle < 1.5) {
        const p = (cycle - 0.7) / 0.8;
        const ease = p * p;
        ctx.translate(0, -ease * height * 0.22);
        ctx.scale(1 - ease * 0.06, 1 + ease * 0.08);
      } else {
        const p = (cycle - 1.5) / 0.9;
        const ease = 1 - Math.pow(1 - p, 2);
        ctx.translate(0, -(1 - ease) * height * 0.22);
      }
      break;
    }
    case 'pulse': {
      const s = 1 + Math.sin(t * 3.8) * 0.055;
      ctx.scale(s, s);
      break;
    }
    case 'sway': {
      ctx.translate(0, height * 0.45);
      ctx.rotate(Math.sin(t * 2.8) * 0.09);
      ctx.translate(0, -height * 0.45);
      break;
    }
    case 'spin': {
      ctx.rotate(Math.sin(t * 1.8) * 0.22);
      const s = 1 + Math.sin(t * 3.6) * 0.04;
      ctx.scale(s, s);
      break;
    }
  }
  ctx.translate(-cx, -cy);
}

/** A framed picture that moves inside its frame until `stop`. Still under reduced motion. */
export function playFramed(canvas: HTMLCanvasElement, picture: PictureDef, frame: FrameKind, dark: boolean, calm: boolean): () => void {
  const ctx = canvas.getContext('2d')!;
  const back = document.createElement('canvas');
  back.width = back.height = canvas.width;
  paintFramed(back, picture, { showing: 'empty', frame, dark });
  const size = canvas.width;
  const room = size * 0.72;
  const { cols, rows } = parsePicture(picture);
  const alive = new AlivePicture(picture, room / Math.max(cols, rows), 1, dark);
  const x = (size - alive.width) / 2;
  const y = (size - alive.height) / 2;
  const paint = (t: number) => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(back, 0, 0);
    alive.draw(ctx, x, y, t);
  };
  let rafId = 0;
  let start = 0;
  const tick = (now: number) => {
    start ||= now;
    paint((now - start) * 0.001);
    rafId = requestAnimationFrame(tick);
  };
  paint(-1);
  if (!calm) rafId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(rafId);
    alive.release();
    releaseCanvas(back);
  };
}
