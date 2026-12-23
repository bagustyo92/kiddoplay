import type { PaintEffectId, PixelEffectSystem } from './effects';
import { AlivePicture } from './framed';
import {
  greyHex,
  holeShapes,
  paintBoard,
  paintCell,
  paintFrame,
  paintNumber,
  pegShapes,
  socketShapes,
  stepPath,
  toneFor,
  type HoleLook,
} from './pegs';
import { CROWN, STAR, TOOLS, TOOL_TIP, WORLD_KITS } from './props';
import { BOX, INK, circle, mix, paintShapes, placeShapes, type Shape } from './shapes';
import { SpriteSheet, releaseCanvas, type Sprite } from './sprites';
import { paintWall, type Box } from './studio';
import type { PaletteEntry, PixelGameState, WorldId } from './types';

export interface RenderOptions {
  hintTint: boolean;
  hintActive: boolean;
  time: number;
  celebrateTime: number; // < 0 during play; >= 0 during victory alive sequence
  /** Where the child is painting right now, in canvas pixels. */
  tool: { id: PaintEffectId; x: number; y: number } | null;
}

/** What a cell shows. The low six bits of a cell's look hold its colour. */
const BARE = 0;
const SOCKET = 1;
const PEG = 2;
const GREY = 3;
const HOLE = 4;
const PICKED = 5;
const FAINT = 6;
const LOOK_COUNT = 5;

const POP = 0.24;
const WRONG = 0.36;
const FLASH = 0.65;
/** Seconds the finished picture stays in the board before it comes alive. */
const LIFT_AT = 0.6;
const BULB = 18;

interface Drift {
  area: Box;
  at: number;
  phase: number;
  speed: number;
  k: number;
}

const drop = (fill: string, line: string): Shape[] => [
  { d: 'M24 6C34 14 40 22 38 31C36 40 28 43 22 41C13 38 9 30 12 21C14 14 19 10 24 6Z', fill, stroke: line, width: 3.4 },
  { d: 'M24 13C27 21 27 29 23 36', stroke: line, width: 2.6 },
];

/** Small things that drift over the wall, beside the board only. */
const DRIFTERS: Record<WorldId, Shape[]> = {
  1: drop('#ffd75e', '#a8761a'),
  2: [
    { d: circle(24, 24, 17), fill: '#ffffff', alpha: 0.45 },
    { d: circle(24, 24, 17), stroke: '#3f8fb5', width: 3 },
    { d: 'M14 21A11 11 0 0 1 21 14', stroke: '#ffffff', width: 4 },
  ],
  3: drop('#7ad07f', '#2f7a43'),
  4: [
    { d: 'M13 35L35 13', stroke: '#a83b73', width: 15 },
    { d: 'M13 35L35 13', stroke: '#ffe06b', width: 9 },
  ],
  5: WORLD_KITS[5].emblem,
  6: STAR,
};

const TOOL_MAX = 72;

/** A brush whose anchor is its painting tip. Needs `size + 8` square on the sheet. */
export function addTool(sheet: SpriteSheet, id: PaintEffectId, size: number): Sprite {
  const k = size / BOX;
  const [tx, ty] = TOOL_TIP[id];
  return sheet.add(size + 8, size + 8, tx * k + 4, ty * k + 4, (ctx) => {
    ctx.scale(k, k);
    ctx.translate(-tx, -ty);
    paintShapes(ctx, TOOLS[id], { color: '#fffaf1', width: 1.6 });
  });
}

/**
 * The studio, the board and every cell live in one offscreen canvas. A frame copies it and adds
 * only what moves; painting a cell redraws that cell alone.
 */
export class PixelBoardRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scene = document.createElement('canvas');
  private readonly sceneCtx = this.scene.getContext('2d')!;
  private dpr = 1;
  private width = 320;
  private height = 320;
  private dark: boolean;

  // Computed board layout in CSS pixels
  boardX = 0;
  boardY = 0;
  boardW = 240;
  boardH = 240;
  cellSize = 20;
  private cols = 0;
  private rows = 0;
  private frame = 10;
  private world: WorldId = 1;

  private cells: SpriteSheet | null = null;
  private readonly cellArt = new Map<number, Sprite>();
  private palette: readonly PaletteEntry[] = [];
  private extras: SpriteSheet | null = null;
  private pulse!: Sprite;
  private wrong!: Sprite;
  private gem!: Sprite;
  private shine!: Sprite;
  private drifter!: Sprite;
  private bulbs!: readonly [on: Sprite, off: Sprite];
  private readonly toolArt = new Map<PaintEffectId, Sprite>();
  private toolSheet: SpriteSheet | null = null;
  private drifts: Drift[] = [];
  private bulbSpots: ReadonlyArray<readonly [x: number, y: number]> = [];

  /** Look of every cell as it stands in the scene. */
  private shown = new Int16Array(0);
  private sceneStale = true;
  private cellsStale = true;
  private lastPainted = -1;
  private lastPicked = -1;
  private lastStage = 0;
  private lastTint = true;
  private lastReveal = false;
  private wasMoving = true;
  private alive: AlivePicture | null = null;

  // Per-cell transient animations (seconds remaining)
  private readonly wiggleTimers = new Map<number, number>();
  private readonly popTimers = new Map<number, number>();
  private stageFlash = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    dark: boolean,
    /** Reduced motion: nothing loops, only answers to a touch move. */
    private readonly calm: boolean
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D context for Pixel Pals');
    this.ctx = ctx;
    this.dark = dark;
  }

  setDark(dark: boolean): void {
    if (this.dark === dark) return;
    this.dark = dark;
    this.sceneStale = true;
  }

  resize(cssWidth: number, cssHeight: number): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(120, Math.floor(cssWidth));
    const height = Math.max(120, Math.floor(cssHeight));
    if (dpr === this.dpr && width === this.width && height === this.height && this.canvas.width === Math.round(width * dpr)) return;
    this.dpr = dpr;
    this.width = width;
    this.height = height;
    for (const c of [this.canvas, this.scene]) {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.sceneStale = true;
  }

  release(): void {
    releaseCanvas(this.scene);
    releaseCanvas(this.canvas);
    this.cells?.release();
    this.extras?.release();
    this.toolSheet?.release();
    this.alive?.release();
  }

  triggerWrong(cell: number): void {
    this.wiggleTimers.set(cell, WRONG);
    this.cellsStale = true;
  }

  triggerPop(cells: number[]): void {
    for (const c of cells) this.popTimers.set(c, POP);
    this.cellsStale = true;
  }

  triggerStageFlash(): void {
    this.stageFlash = FLASH;
  }

  stepAnimations(dt: number): void {
    for (const timers of [this.wiggleTimers, this.popTimers]) {
      for (const [cell, t] of timers) {
        if (t - dt <= 0) {
          timers.delete(cell);
          this.cellsStale = true;
        } else {
          timers.set(cell, t - dt);
        }
      }
    }
    if (this.stageFlash > 0) this.stageFlash = Math.max(0, this.stageFlash - dt);
  }

  private computeLayout(cols: number, rows: number): void {
    this.cols = cols;
    this.rows = rows;
    const padX = Math.max(12, Math.min(26, this.width * 0.04));
    const padY = Math.max(12, Math.min(26, this.height * 0.04));
    const availW = Math.max(80, this.width - padX * 2);
    const availH = Math.max(80, this.height - padY * 2);
    this.cellSize = Math.max(10, Math.floor(Math.min(availW / cols, availH / rows)));
    this.boardW = this.cellSize * cols;
    this.boardH = this.cellSize * rows;
    this.boardX = Math.floor((this.width - this.boardW) * 0.5);
    this.boardY = Math.floor((this.height - this.boardH) * 0.5);
    this.frame = Math.min(padX, padY, 22) - 1;
  }

  toLocal(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  clientToCell(clientX: number, clientY: number): { x: number; y: number } | null {
    if (this.cols === 0 || this.rows === 0) return null;
    const { x: px, y: py } = this.toLocal(clientX, clientY);
    const x = Math.floor((px - this.boardX) / this.cellSize);
    const y = Math.floor((py - this.boardY) / this.cellSize);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return null;
    return { x, y };
  }

  cellCenter(cell: number, cols: number): { x: number; y: number } {
    const cx = cell % cols;
    const cy = Math.floor(cell / cols);
    return {
      x: this.boardX + (cx + 0.5) * this.cellSize,
      y: this.boardY + (cy + 0.5) * this.cellSize,
    };
  }

  render(state: PixelGameState, effects: PixelEffectSystem, opts: RenderOptions): void {
    if (this.sceneStale || state.cols !== this.cols || state.rows !== this.rows) this.buildScene(state, opts);
    const celebrating = opts.celebrateTime >= 0;
    const changed = !celebrating && this.syncCells(state, opts);
    const moving =
      !this.calm ||
      celebrating ||
      effects.busy ||
      opts.tool !== null ||
      opts.hintActive ||
      state.armedPowerUp !== null ||
      this.stageFlash > 0 ||
      this.popTimers.size + this.wiggleTimers.size > 0;
    if (!moving && !changed && !this.wasMoving) return;
    this.wasMoving = moving;

    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.scene, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const time = this.calm ? 0 : opts.time;
    if (!this.calm) this.drawDrifts(time);
    if (celebrating) this.drawCelebration(state, opts.celebrateTime);
    else this.drawPlay(state, opts, time);

    if (effects.shimmerProgress >= 0 && effects.shimmerProgress <= 1.2) this.drawShimmer(effects.shimmerProgress);
    if (this.stageFlash > 0) {
      ctx.globalAlpha = (this.stageFlash / FLASH) * 0.42;
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(this.boardX, this.boardY, this.boardW, this.boardH);
      ctx.globalAlpha = 1;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    effects.draw(ctx);

    if (opts.tool) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const art = this.toolSprite(opts.tool.id);
      this.toolSheet!.draw(ctx, art, opts.tool.x, opts.tool.y);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  // ---- Offscreen scene ----

  private buildScene(state: PixelGameState, opts: RenderOptions): void {
    this.computeLayout(state.cols, state.rows);
    const { sceneCtx: ctx, dpr, frame: t, boardX, boardY, boardW, boardH } = this;
    const { worldId, isBoss } = state.level;
    const tone = toneFor(this.dark);
    this.world = worldId;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintWall(ctx, this.width, this.height, worldId, this.dark, {
      x: boardX - t,
      y: boardY - t,
      w: boardW + t * 2,
      h: boardH + t * 2,
    });
    const wall = WORLD_KITS[worldId][this.dark ? 'night' : 'day'][1];
    stepPath(ctx, boardX - t + 4, boardY - t + 7, boardW + t * 2, boardH + t * 2, Math.round(t * 0.3));
    ctx.fillStyle = mix(wall, '#000000', 0.18);
    ctx.fill();
    paintFrame(ctx, boardX, boardY, boardW, boardH, t, isBoss ? 'gold' : 'wood', this.dark);
    paintBoard(ctx, boardX, boardY, boardW, boardH, this.cellSize, tone);
    if (isBoss) {
      const size = Math.min(58, boardY + 8);
      placeShapes(ctx, CROWN, this.width / 2 - size / 2, boardY - size + 4, size, 0, { color: '#fff4e0', width: 1.6 });
    }

    this.buildCells(state, opts.hintTint);
    this.buildExtras(worldId);
    this.shown = new Int16Array(state.cols * state.rows).fill(-1);
    this.alive?.release();
    this.alive = null;
    this.sceneStale = false;
    this.cellsStale = true;
  }

  /** Room for every look of every colour. Each one is painted the first time a cell needs it. */
  private buildCells(state: PixelGameState, tinted: boolean): void {
    this.cells?.release();
    this.cellArt.clear();
    const cs = this.cellSize;
    const count = state.palette.length * LOOK_COUNT + 2;
    const perRow = Math.ceil(Math.sqrt(count));
    this.cells = new SpriteSheet((cs + 2) * perRow, (cs + 2) * Math.ceil(count / perRow), this.dpr);
    this.palette = state.palette;
    this.lastTint = tinted;
  }

  private cell(look: number): Sprite {
    let art = this.cellArt.get(look);
    if (!art) {
      art = this.paintLook(look >> 6, look & 63);
      this.cellArt.set(look, art);
    }
    return art;
  }

  private paintLook(kind: number, color: number): Sprite {
    const cs = this.cellSize;
    const tone = toneFor(this.dark);
    const add = (shapes: readonly Shape[], after?: (ctx: CanvasRenderingContext2D) => void) =>
      this.cells!.add(cs, cs, 0, 0, (ctx) => {
        ctx.fillStyle = tone.board;
        ctx.fillRect(0, 0, cs + 1, cs + 1);
        paintCell(ctx, shapes, 0, 0, cs);
        ctx.scale(cs / BOX, cs / BOX);
        after?.(ctx);
      });
    if (kind === BARE) return add(socketShapes(tone));
    if (kind === SOCKET) return add(socketShapes(tone, 14));
    const { hex, number } = this.palette[color];
    if (kind === PEG) return add(pegShapes(hex));
    if (kind === GREY) return add(pegShapes(greyHex(hex)));
    const look: HoleLook = {
      hex: kind === FAINT ? mix(hex, tone.board, 0.45) : hex,
      tone,
      tinted: this.lastTint,
      selected: kind === PICKED,
    };
    return add(holeShapes(look), (ctx) => {
      ctx.globalAlpha = kind === FAINT ? 0.6 : 1;
      paintNumber(ctx, number, look);
      ctx.globalAlpha = 1;
    });
  }

  private buildExtras(worldId: WorldId): void {
    this.extras?.release();
    const cs = this.cellSize;
    const big = cs * 1.3;
    const sheet = new SpriteSheet(big * 3 + 16 + 64, Math.max(big, 48) + BULB + 8, this.dpr);
    this.extras = sheet;
    const inCell = (shapes: readonly Shape[]) =>
      sheet.add(big, big, big / 2, big / 2, (ctx) => {
        ctx.scale(cs / BOX, cs / BOX);
        ctx.translate(-BOX / 2, -BOX / 2);
        paintShapes(ctx, shapes);
      });
    this.pulse = inCell([
      { d: circle(24, 24, 24), stroke: '#7d4a12', width: 7 },
      { d: circle(24, 24, 24), stroke: '#ffc83d', width: 4 },
    ]);
    this.wrong = inCell([{ d: circle(24, 24, 22), stroke: '#d8322f', width: 6 }]);
    this.gem = inCell(STAR);
    this.shine = sheet.add(56, 4, 0, 0, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 56, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 56, 4);
    });
    const bulb = (glass: string, glow: boolean) =>
      sheet.add(BULB, BULB, BULB / 2, BULB / 2, (ctx) => {
        ctx.scale(BULB / BOX, BULB / BOX);
        paintShapes(ctx, [
          ...(glow ? [{ d: circle(0, 0, 22), fill: '#ffe9a3', alpha: 0.55 }] : []),
          { d: circle(0, 0, 13), fill: glass, stroke: INK, width: 4 },
          { d: circle(-4, -5, 3.4), fill: '#ffffff', alpha: glow ? 1 : 0.4 },
        ]);
      });
    this.bulbs = [bulb('#ffd23f', true), bulb('#b98f52', false)];
    this.drifter = sheet.add(24, 24, 12, 12, (ctx) => {
      ctx.scale(0.46, 0.46);
      ctx.translate(-BOX / 2, -BOX / 2);
      paintShapes(ctx, DRIFTERS[worldId]);
    });

    const { boardX, boardY, boardW, boardH, frame } = this;
    const gapX = boardX - frame;
    const gapY = boardY - frame;
    const areas: Box[] =
      gapX >= 40
        ? [
            { x: 0, y: 0, w: gapX, h: this.height },
            { x: this.width - gapX, y: 0, w: gapX, h: this.height },
          ]
        : gapY >= 40
          ? [
              { x: 0, y: 0, w: this.width, h: gapY },
              { x: 0, y: this.height - gapY, w: this.width, h: gapY },
            ]
          : [];
    this.drifts = areas.length
      ? Array.from({ length: 8 }, (_, i) => ({
          area: areas[i % 2],
          at: ((i * 0.37 + 0.13) % 0.86) + 0.07,
          phase: (i * 0.291) % 1,
          speed: 0.05 + (i % 3) * 0.014,
          k: 0.6 + (i % 3) * 0.2,
        }))
      : [];

    const spots: Array<[number, number]> = [];
    const across = Math.max(4, Math.round(boardW / 52));
    const down = Math.max(4, Math.round(boardH / 52));
    const half = frame / 2;
    for (let i = 0; i <= across; i++) spots.push([boardX - half + ((boardW + frame) * i) / across, boardY - half]);
    for (let i = 1; i < down; i++) spots.push([boardX + boardW + half, boardY - half + ((boardH + frame) * i) / down]);
    for (let i = across; i >= 0; i--) spots.push([boardX - half + ((boardW + frame) * i) / across, boardY + boardH + half]);
    for (let i = down - 1; i > 0; i--) spots.push([boardX - half, boardY - half + ((boardH + frame) * i) / down]);
    this.bulbSpots = spots;
  }

  private toolSprite(id: PaintEffectId): Sprite {
    let art = this.toolArt.get(id);
    if (!art) {
      this.toolSheet ??= new SpriteSheet((TOOL_MAX + 8) * 3 + 6, (TOOL_MAX + 8) * 2 + 4, this.dpr);
      art = addTool(this.toolSheet, id, Math.min(TOOL_MAX, Math.max(50, this.cellSize * 1.5)));
      this.toolArt.set(id, art);
    }
    return art;
  }

  private lookOf(state: PixelGameState, i: number): number {
    const target = state.target[i];
    const veiled = state.mystery && !state.mysteryRevealed;
    if (target < 0) {
      const under = state.underColor[i];
      return under < 0 ? BARE << 6 : ((veiled ? GREY : PEG) << 6) | under;
    }
    if (state.painted[i] === 1) {
      return this.popTimers.has(i) ? SOCKET << 6 : ((veiled ? GREY : PEG) << 6) | target;
    }
    if (this.wiggleTimers.has(i)) return SOCKET << 6;
    if (state.mirror && i % state.cols >= Math.ceil(state.cols / 2)) return (FAINT << 6) | target;
    return ((target === state.selectedColor ? PICKED : HOLE) << 6) | target;
  }

  /** Brings the scene up to date with the game. Returns true when a cell was redrawn. */
  private syncCells(state: PixelGameState, opts: RenderOptions): boolean {
    if (opts.hintTint !== this.lastTint) {
      this.buildCells(state, opts.hintTint);
      this.shown.fill(-1);
      this.cellsStale = true;
    }
    if (
      !this.cellsStale &&
      state.paintedCount === this.lastPainted &&
      state.selectedColor === this.lastPicked &&
      state.stage === this.lastStage &&
      state.mysteryRevealed === this.lastReveal
    ) {
      return false;
    }
    this.cellsStale = false;
    this.lastPainted = state.paintedCount;
    this.lastPicked = state.selectedColor;
    this.lastStage = state.stage;
    this.lastReveal = state.mysteryRevealed;

    const { sceneCtx: ctx, cellSize: cs, cols, shown, cells } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    let changed = false;
    for (let i = 0; i < shown.length; i++) {
      const look = this.lookOf(state, i);
      if (look === shown[i]) continue;
      shown[i] = look;
      changed = true;
      cells!.draw(ctx, this.cell(look), this.boardX + (i % cols) * cs, this.boardY + Math.floor(i / cols) * cs);
    }
    if (changed && state.mirror) this.paintMirror(ctx);
    return changed;
  }

  /** Silver strip on the fold: everything left of it is copied to the right. */
  private paintMirror(ctx: CanvasRenderingContext2D): void {
    const x = this.boardX + (this.cols / 2) * this.cellSize;
    const top = this.boardY;
    const bottom = top + this.boardH;
    ctx.lineCap = 'butt';
    for (const [color, w] of [[INK, 5], ['#d9f3fb', 2.4]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
    }
    const r = Math.min(9, this.frame * 0.7);
    paintShapes(
      ctx,
      [top - this.frame / 2, bottom + this.frame / 2].map((y) => ({
        d: `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`,
        fill: '#bfeaf6',
        stroke: INK,
        width: 2.2,
      }))
    );
  }

  // ---- What moves ----

  private drawDrifts(time: number): void {
    const { ctx, extras, drifter } = this;
    const rise = this.world === 2 ? -1 : 1;
    for (const d of this.drifts) {
      const p = (d.phase + time * d.speed) % 1;
      const along = this.world === 6 ? d.phase : p;
      const y = rise > 0 ? along : 1 - along;
      ctx.globalAlpha = Math.min(0.9, 3.4 * p * (1 - p));
      extras!.draw(ctx, drifter, d.area.x + d.area.w * d.at + Math.sin(time * 0.9 + d.phase * 9) * 7, d.area.y + d.area.h * y, d.k);
    }
    ctx.globalAlpha = 1;
  }

  private drawPlay(state: PixelGameState, opts: RenderOptions, time: number): void {
    const { ctx, cellSize: cs, cols } = this;
    const sheet = this.extras!;
    const cx = (i: number) => this.boardX + (i % cols) * cs;
    const cy = (i: number) => this.boardY + Math.floor(i / cols) * cs;

    if (opts.hintActive) {
      const wave = this.calm ? 1 : 0.5 + 0.5 * Math.sin(time * 6.5);
      const picked = (PICKED << 6) | state.selectedColor;
      ctx.globalAlpha = 0.45 + wave * 0.55;
      for (let i = 0; i < this.shown.length; i++) {
        if (this.shown[i] === picked) sheet.draw(ctx, this.pulse, cx(i) + cs / 2, cy(i) + cs / 2, 0.92 + wave * 0.12);
      }
      ctx.globalAlpha = 1;
    }

    for (const [i, t] of this.popTimers) {
      const target = state.target[i] >= 0 ? state.target[i] : state.underColor[i];
      const veiled = state.mystery && !state.mysteryRevealed;
      if (target < 0) continue;
      const art = this.cell(((veiled ? GREY : PEG) << 6) | target);
      const p = 1 - t / POP;
      const k = p < 0.5 ? 0.65 + p * 0.96 : 1.13 - (p - 0.5) * 0.26;
      this.cells!.draw(ctx, art, cx(i) + (cs * (1 - k)) / 2, cy(i) + (cs * (1 - k)) / 2, k);
    }

    for (const [i, t] of this.wiggleTimers) {
      const target = state.target[i];
      if (target < 0 || state.painted[i]) continue;
      const art = this.cell(((target === state.selectedColor ? PICKED : HOLE) << 6) | target);
      const dx = Math.sin(t * 46) * (t / WRONG) * Math.min(5, cs * 0.25);
      this.cells!.draw(ctx, art, cx(i) + dx, cy(i));
      ctx.globalAlpha = t / WRONG;
      sheet.draw(ctx, this.wrong, cx(i) + cs / 2 + dx, cy(i) + cs / 2);
      ctx.globalAlpha = 1;
    }

    for (const i of state.sparkleFound) {
      const twinkle = this.calm ? 1 : 0.82 + 0.18 * Math.sin(time * 4 + i);
      sheet.draw(ctx, this.gem, cx(i) + cs / 2, cy(i) + cs * 0.46, 0.66 * twinkle);
    }

    if (state.armedPowerUp !== null) {
      const t = this.frame + 3;
      const wave = this.calm ? 1 : 0.5 + 0.5 * Math.sin(time * 8);
      stepPath(ctx, this.boardX - t, this.boardY - t, this.boardW + t * 2, this.boardH + t * 2, Math.round(t * 0.3));
      ctx.globalAlpha = 0.55 + wave * 0.45;
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffc83d';
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** The picture lifts out of its board and comes alive while the frame lights up around it. */
  private drawCelebration(state: PixelGameState, celebrateTime: number): void {
    const { ctx, boardX, boardY, boardW, boardH } = this;
    if (!this.alive) {
      this.alive = new AlivePicture(state.picture, this.cellSize, this.dpr, this.dark);
      const { sceneCtx } = this;
      sceneCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      paintBoard(sceneCtx, boardX, boardY, boardW, boardH, this.cellSize, toneFor(this.dark));
    }
    const beat = this.calm ? 0 : Math.floor(celebrateTime * 3);
    this.bulbSpots.forEach(([x, y], i) => {
      const lit = this.calm || (i + beat) % 2 === 0;
      this.extras!.draw(ctx, this.bulbs[lit ? 0 : 1], x, y);
    });
    const t = this.calm ? -1 : celebrateTime - LIFT_AT;
    const lift = Math.min(1, Math.max(0, celebrateTime / LIFT_AT));
    this.alive.draw(ctx, boardX, boardY, t, lift);
  }

  private drawShimmer(progress: number): void {
    const { ctx, boardX, boardY, boardW, boardH, shine } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(boardX, boardY, boardW, boardH);
    ctx.clip();
    const x = boardX - boardW * 0.4 + progress * boardW * 1.6;
    ctx.transform(1, 0, -0.35, 1, 0.35 * (boardY + boardH * 0.5), 0);
    const { sx, sy, sw, sh } = shine;
    ctx.drawImage(this.extras!.canvas, sx, sy, sw, sh, x, boardY, boardW * 0.35, boardH);
    ctx.restore();
  }
}
