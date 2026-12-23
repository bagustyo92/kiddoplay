import type { JellyBlocksEngine } from './engine';
import {
  blockedShapes,
  ghostShapes,
  hintShapes,
  jellyShapes,
  planPiece,
  shadowShapes,
  type FaceMood,
  type FaceSpot,
} from './jellyArt';
import { computeJellyLayout, type JellyCanvasLayout } from './layout';
import { getShapeBounds } from './pieces';
import { BOX, paintShapes, type Shape } from './shapes';
import { BANNER_LETTER, BitSheet, drawSprite, SpriteSheet, type BannerIcon, type Sprite } from './sprites';
import { caseShapes, plateShapes, scallopRect, trayShapes, TRAY_DARK, TRAY_LIGHT } from './tray';
import type {
  BoardCell,
  CellCoord,
  FloatingBanner,
  JellyColorId,
  NextFallingPreview,
  SpecialBlockKind,
  TrayPiece,
} from './types';

export interface PlacementDragRenderState {
  trayIndex: number;
  piece: TrayPiece;
  pointerX: number;
  pointerY: number;
  liftY: number;
  hoverRow: number | null;
  hoverCol: number | null;
  hoverValid: boolean;
}

/** A piece as it is drawn: joined cells, one face, at most one emblem. */
interface Figure {
  key: string;
  cells: readonly CellCoord[];
  rows: number;
  cols: number;
  color: JellyColorId;
  special: number;
  kind: SpecialBlockKind;
  face: FaceSpot | null;
}

/** A figure that rests on the board. */
interface Settled {
  figure: Figure;
  row: number;
  col: number;
  cell: BoardCell;
  born: number;
}

interface BannerPicture {
  icon: Sprite | null;
  letters: Array<{ sprite: Sprite; x: number }>;
  width: number;
}

type Look = 'jelly' | 'ghost' | 'hint' | 'blocked' | 'shadow';

const ACCENT = '#3fbfa8';
const ACCENT_EDGE = '#0e2b26';
const GOLD = '#ffc93c';
const BLOCKED_LIGHT = '#b3203c';
const BLOCKED_DARK = '#ff9aa8';
const RIM_COLORS = ['#FF6B8B', '#FF9F43', '#FFD93D', '#4ED986', '#4FC3F7', '#B388FF'];
const WOBBLE_SECONDS = 0.75;
const ICON_GAP = 8;
const SPACE = 9;

/** Which drawing stands in for the symbol that engine.ts puts in front of a banner. */
const BANNER_ICONS: ReadonlyArray<readonly [RegExp, BannerIcon]> = [
  [/SLOW/, 'snow'],
  [/STAR|CROSS/, 'star'],
  [/BOOM/, 'bomb'],
  [/SPEED/, 'speed'],
  [/RAINBOW/, 'rainbow'],
  [/COMBO/, 'cake'],
  [/SUPER/, 'popper'],
  [/^[^\w+]+\+/, 'lolly'],
];

const wobble = (age: number): number =>
  age >= 0 && age < WOBBLE_SECONDS ? Math.exp(-5.5 * age) * Math.cos(23 * age) : 0;

const isBlinking = (seed: number, time: number): boolean => (time * 0.8 + seed * 0.37) % 4.6 > 4.44;

export class JellyRenderer {
  layout: JellyCanvasLayout;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly tray = document.createElement('canvas');
  private pieces: SpriteSheet | null = null;
  private bits: BitSheet | null = null;
  private density = 0;
  private shiftX = 0;
  private shiftY = 0;
  private stale = true;
  private destroyed = false;

  private readonly shown: Array<BoardCell | null>;
  private readonly landings = new WeakMap<BoardCell, { batch: number; at: number }>();
  private batch = 0;
  private settled: Settled[] = [];
  private figures = new WeakMap<readonly CellCoord[], Figure>();
  private banners = new WeakMap<FloatingBanner, BannerPicture>();
  private casePaths: Path2D[] = [];
  private rimSpots: Array<{ x: number; y: number }> = [];
  private clearBand: { tag: string; rows: number[]; cols: number[] } = { tag: '', rows: [], cols: [] };

  private seenCells: readonly CellCoord[] | null = null;
  private seenRow = 0;
  private seenCol = 0;
  private seenNext: NextFallingPreview | null = null;
  private readonly seenTray: Array<TrayPiece | null> = [null, null, null];
  private lean = 0;
  private leanAt = -9;
  private squashAt = -9;
  private movingUntil = 0;
  private blinkMask = 0;
  private wasBusy = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly engine: JellyBlocksEngine,
    private dark: boolean,
    /** prefers-reduced-motion: no blinking, wobble, shake or loops. */
    private calm: boolean
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.layout = computeJellyLayout(360, 480, engine.mode, engine.rows, engine.cols);
    this.shown = Array<BoardCell | null>(engine.rows * engine.cols).fill(null);
  }

  resize(width: number, height: number): void {
    const density = Math.min(2, window.devicePixelRatio || 1);
    if (this.pieces && width === this.layout.width && height === this.layout.height && density === this.density) return;
    this.density = density;
    this.layout = computeJellyLayout(width, height, this.engine.mode, this.engine.rows, this.engine.cols);
    this.canvas.width = this.tray.width = Math.floor(width * density);
    this.canvas.height = this.tray.height = Math.floor(height * density);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.paint();
  }

  setTheme(dark: boolean): void {
    this.dark = dark;
    this.paint();
  }

  setCalm(calm: boolean): void {
    this.calm = calm;
    this.stale = true;
  }

  destroy(): void {
    this.destroyed = true;
    this.pieces?.release();
    this.bits?.release();
    this.tray.width = this.tray.height = 0;
    this.canvas.width = this.canvas.height = 0;
  }

  /** Paints everything that stays the same until the next resize or theme change. */
  private paint(): void {
    const { board, cellSize, rim, nextBox, traySlots } = this.layout;
    const ink = this.dark ? TRAY_DARK : TRAY_LIGHT;
    const c = this.tray.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.tray.width, this.tray.height);
    c.setTransform(this.density, 0, 0, this.density, 0, 0);
    paintShapes(c, [
      ...trayShapes(board, this.engine.rows, this.engine.cols, rim, ink),
      ...(nextBox ? plateShapes(nextBox, board.x + board.w + rim, ink) : []),
      ...traySlots.flatMap((slot) => caseShapes(slot, ink)),
    ]);
    this.casePaths = traySlots.map((s) => new Path2D(scallopRect({ x: s.x + 5, y: s.y + 5, w: s.w - 10, h: s.h - 10 }, Math.min(18, s.w / 7))));

    const spots: Array<{ x: number; y: number }> = [];
    const out = rim * 0.44;
    const across = Math.round(board.w / (cellSize * 1.6));
    const down = Math.round(board.h / (cellSize * 1.6));
    for (let i = 0; i < across; i++) spots.push({ x: board.x + ((i + 0.5) / across) * board.w, y: board.y - out });
    for (let i = 0; i < down; i++) spots.push({ x: board.x + board.w + out, y: board.y + ((i + 0.5) / down) * board.h });
    for (let i = 0; i < across; i++) spots.push({ x: board.x + board.w - ((i + 0.5) / across) * board.w, y: board.y + board.h + out });
    for (let i = 0; i < down; i++) spots.push({ x: board.x - out, y: board.y + board.h - ((i + 0.5) / down) * board.h });
    this.rimSpots = spots;

    this.pieces?.release();
    this.pieces = new SpriteSheet(cellSize * 10, cellSize * 20, Math.min(this.density, 150 / cellSize));
    this.paintBits();
    this.stale = true;
    if (!document.fonts.check('700 30px Fredoka')) {
      void document.fonts.load('700 30px Fredoka').then(() => {
        if (!this.destroyed) this.paintBits();
      });
    }
  }

  private paintBits(): void {
    this.bits?.release();
    const { board, cellSize } = this.layout;
    this.bits = new BitSheet(cellSize, Math.max(board.w, board.h), this.density, this.engine.speedPreset);
    this.banners = new WeakMap();
    this.stale = true;
  }

  private figureOf(cells: readonly CellCoord[], color: JellyColorId, special = -1, kind: SpecialBlockKind = 'none'): Figure {
    let figure = this.figures.get(cells);
    if (!figure) {
      const bounds = getShapeBounds(cells);
      const at = kind === 'none' ? -1 : special;
      const body = cells.length === 1 && (kind === 'star' || kind === 'wildcard') ? 'rainbow' : color;
      figure = {
        key: `${body}${cells.map((p) => `${p.r}${p.c}`).join('.')}/${at}`,
        cells,
        rows: bounds.rows,
        cols: bounds.cols,
        color: body,
        special: at,
        kind,
        face: planPiece(cells, at).face,
      };
      this.figures.set(cells, figure);
    }
    return figure;
  }

  private sprite(look: Look, figure: Figure): Sprite | null {
    const pieces = this.pieces!;
    const key = look + figure.key;
    const ready = pieces.get(key);
    if (ready) return ready;
    const shapes = (): Shape[] => {
      switch (look) {
        case 'ghost':
          return ghostShapes(figure.cells, figure.color, this.dark);
        case 'hint':
          return hintShapes(figure.cells, ACCENT, ACCENT_EDGE);
        case 'blocked':
          return blockedShapes(figure.cells, this.dark ? BLOCKED_DARK : BLOCKED_LIGHT);
        case 'shadow':
          return shadowShapes(figure.cells);
        default:
          return jellyShapes(figure.cells, figure.color, figure.special);
      }
    };
    const { cellSize } = this.layout;
    const pad = 3;
    return pieces.add(key, figure.cols * cellSize + pad * 2, figure.rows * cellSize + pad * 2, pad, pad, (c) => {
      c.scale(cellSize / BOX, cellSize / BOX);
      paintShapes(c, shapes());
    });
  }

  private stamp(look: Look, figure: Figure, x: number, y: number, k = 1): void {
    const sprite = this.sprite(look, figure);
    if (sprite) drawSprite(this.ctx, this.pieces!, sprite, x, y, k);
  }

  /** Body, emblem and face at one spot; `k` is relative to the size on the board. */
  private drawFigure(figure: Figure, x: number, y: number, k: number, mood: FaceMood, pulse: number): void {
    this.stamp('jelly', figure, x, y, k);
    const bits = this.bits!;
    const step = this.layout.cellSize * k;
    if (figure.special >= 0) {
      const at = figure.cells[figure.special];
      drawSprite(this.ctx, bits.sheet, bits.emblems.get(figure.kind)!, x + (at.c + 0.5) * step, y + (at.r + 0.5) * step, k * pulse);
    }
    if (figure.face) {
      const { face } = figure;
      drawSprite(this.ctx, bits.sheet, bits.faces.get(mood)!, x + face.x * step, y + face.y * step, (k * face.k) / 1.42);
    }
  }

  /** Same as drawFigure, stretched about the middle of its foot. */
  private drawSprung(
    figure: Figure,
    x: number,
    y: number,
    sx: number,
    sy: number,
    skew: number,
    mood: FaceMood,
    pulse: number
  ): void {
    const { ctx, density } = this;
    const { cellSize } = this.layout;
    const w = figure.cols * cellSize;
    const h = figure.rows * cellSize;
    const footX = x + w / 2 + this.shiftX;
    const footY = y + h + this.shiftY;
    ctx.setTransform(sx * density, 0, skew * density, sy * density, footX * density, footY * density);
    this.drawFigure(figure, -w / 2, -h, 1, mood, pulse);
    this.resetTransform();
  }

  private resetTransform(): void {
    const { density } = this;
    this.ctx.setTransform(density, 0, 0, density, this.shiftX * density, this.shiftY * density);
  }

  /** Cells that arrived together are one piece, and stay one piece while they still touch. */
  private readBoard(): boolean {
    const { grid, rows, cols, elapsed } = this.engine;
    let changed = false;
    let fresh = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (this.shown[r * cols + c] === cell) continue;
        this.shown[r * cols + c] = cell;
        changed = true;
        if (cell && !this.landings.has(cell)) {
          if (!fresh) this.batch += 1;
          fresh = true;
          this.landings.set(cell, { batch: this.batch, at: elapsed });
        }
      }
    }
    if (!changed) return false;
    if (fresh) this.movingUntil = Math.max(this.movingUntil, elapsed + WOBBLE_SECONDS);

    const taken = new Uint8Array(rows * cols);
    const next: Settled[] = [];
    for (let start = 0; start < taken.length; start++) {
      const cell = this.shown[start];
      if (!cell || taken[start]) continue;
      const landing = this.landings.get(cell)!;
      const found = [start];
      taken[start] = 1;
      for (let i = 0; i < found.length; i++) {
        const r = Math.floor(found[i] / cols);
        const c = found[i] % cols;
        const visit = (at: number) => {
          const other = this.shown[at];
          if (!other || taken[at] || other.colorId !== cell.colorId || this.landings.get(other)!.batch !== landing.batch) return;
          taken[at] = 1;
          found.push(at);
        };
        if (r > 0) visit(found[i] - cols);
        if (r < rows - 1) visit(found[i] + cols);
        if (c > 0) visit(found[i] - 1);
        if (c < cols - 1) visit(found[i] + 1);
      }
      found.sort((a, b) => a - b);
      const row = Math.min(...found.map((at) => Math.floor(at / cols)));
      const col = Math.min(...found.map((at) => at % cols));
      const special = found.findIndex((at) => this.shown[at]!.special !== 'none');
      const cells = found.map((at) => ({ r: Math.floor(at / cols) - row, c: (at % cols) - col }));
      const kind = special < 0 ? 'none' : this.shown[found[special]]!.special;
      next.push({ figure: this.figureOf(cells, cell.colorId, special, kind), row, col, cell, born: landing.at });
    }
    this.settled = next;
    return true;
  }

  /** Watches the falling piece so it leans into a move and springs when it turns. */
  private readActive(): boolean {
    const piece = this.engine.activePiece;
    const time = this.engine.elapsed;
    const cells = piece?.cells ?? null;
    const row = piece?.row ?? 0;
    const col = piece?.col ?? 0;
    if (cells === this.seenCells && row === this.seenRow && col === this.seenCol) return false;
    if (cells !== this.seenCells) {
      this.squashAt = time;
      this.leanAt = -9;
    } else if (col !== this.seenCol) {
      this.lean = col > this.seenCol ? 1 : -1;
      this.leanAt = time;
    }
    this.seenCells = cells;
    this.seenRow = row;
    this.seenCol = col;
    this.movingUntil = Math.max(this.movingUntil, time + WOBBLE_SECONDS);
    return true;
  }

  private readTrays(): boolean {
    const { tray, nextPiece } = this.engine;
    let changed = nextPiece !== this.seenNext;
    this.seenNext = nextPiece;
    for (let i = 0; i < 3; i++) {
      if (tray[i] === this.seenTray[i]) continue;
      this.seenTray[i] = tray[i];
      changed = true;
    }
    return changed;
  }

  private readBlinks(): boolean {
    if (this.calm) return false;
    const time = this.engine.elapsed;
    let mask = 0;
    for (let i = 0; i < this.settled.length; i++) {
      if (isBlinking(this.settled[i].cell.faceSeed, time)) mask = (mask * 31 + i + 1) | 0;
    }
    for (const piece of this.engine.tray) {
      if (piece && isBlinking(piece.faceSeed, time)) mask = (mask * 31 + piece.uid + 97) | 0;
    }
    if (this.engine.nextPiece && isBlinking(29, time)) mask = (mask * 31 + 101) | 0;
    if (mask === this.blinkMask) return false;
    this.blinkMask = mask;
    return true;
  }

  /** Draws a frame, or nothing at all when the picture would be the same as the last one. */
  render(drag: PlacementDragRenderState | null): void {
    const { engine } = this;
    if (!this.pieces || !this.bits) return;
    // Every watcher runs on every frame, so none of them misses a change.
    const changes = [this.readBoard(), this.readActive(), this.readTrays(), this.readBlinks()];
    const busy =
      drag !== null ||
      engine.activeHint !== null ||
      engine.flyingAssist !== null ||
      engine.beams.length > 0 ||
      engine.banners.length > 0 ||
      engine.particles.length > 0 ||
      engine.shakeTimer > 0 ||
      engine.isFeverActive ||
      engine.isSnowSlowActive ||
      engine.elapsed < this.movingUntil;
    if (!busy && !this.wasBusy && !this.stale && !changes.includes(true)) return;
    this.wasBusy = busy;
    this.stale = false;
    this.draw(drag);
  }

  private draw(drag: PlacementDragRenderState | null): void {
    const { ctx, engine, calm } = this;
    const { width, height, cellSize, nextBox } = this.layout;
    const time = engine.elapsed;
    const pulse = calm ? 1 : 1 + Math.sin(time * 5) * 0.05;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.shiftX = this.shiftY = 0;
    if (engine.shakeTimer > 0 && !calm) {
      const mag = engine.shakeIntensity * Math.min(1, engine.shakeTimer / 0.16);
      this.shiftX = Math.trunc(Math.sin(time * 70) * mag);
      this.shiftY = Math.trunc(Math.cos(time * 82) * mag);
    }
    this.resetTransform();
    ctx.drawImage(this.tray, 0, 0, width, height);

    if (engine.isSnowSlowActive) this.drawFrost();
    if (drag?.hoverValid) this.drawClearBand(drag);
    this.drawSettled(time);
    if (engine.activeHint?.mode === 'falling') this.drawFallingHint(time);
    if (engine.activePiece) this.drawActive(time, pulse);
    if (nextBox && engine.nextPiece) {
      const next = engine.nextPiece;
      const figure = this.figureOf(next.cells, next.colorId, next.specialCellIdx, next.special);
      const room = nextBox.w * 0.56;
      const k = Math.min(0.8, room / (figure.cols * cellSize), room / (figure.rows * cellSize));
      this.drawCentred(figure, nextBox.x + nextBox.w / 2, nextBox.y + nextBox.h / 2, k, this.idleMood(29, time), pulse);
    }
    if (drag && drag.hoverRow !== null && drag.hoverCol !== null) this.drawLanding(drag, drag.hoverRow, drag.hoverCol);

    this.drawBeams();
    if (engine.isFeverActive) this.drawRimStars(time);
    if (engine.mode === 'placement') {
      this.drawCases(drag, time, pulse);
      if (engine.activeHint?.mode === 'placement' && !drag) this.drawPlacementHint(time);
    }
    if (!calm) this.drawCrumbs();
    if (engine.flyingAssist) this.drawFlying(pulse);
    if (drag) {
      const figure = this.trayFigure(drag.piece);
      const y = drag.pointerY - drag.liftY;
      this.stamp('shadow', figure, drag.pointerX - (figure.cols * cellSize) / 2, y - (figure.rows * cellSize) / 2 + 11);
      this.drawCentred(figure, drag.pointerX, y, 1.03, 'excited', pulse);
    }
    this.drawBanners(width);
    ctx.globalAlpha = 1;
  }

  private trayFigure(piece: TrayPiece): Figure {
    return this.figureOf(piece.cells, piece.colorId, piece.specialCellIdx, piece.special);
  }

  private idleMood(seed: number, time: number): FaceMood {
    return !this.calm && isBlinking(seed, time) ? 'blink' : 'idle';
  }

  private drawCentred(figure: Figure, x: number, y: number, k: number, mood: FaceMood, pulse: number): void {
    const step = this.layout.cellSize * k;
    this.drawFigure(figure, x - (figure.cols * step) / 2, y - (figure.rows * step) / 2, k, mood, pulse);
  }

  private drawSettled(time: number): void {
    const { board, cellSize } = this.layout;
    const { cols, isFeverActive } = this.engine;
    for (const { figure, row, col, cell, born } of this.settled) {
      const x = board.x + col * cellSize;
      const y = board.y + row * cellSize;
      const cheering = cell.moodJump > 0;
      const mood: FaceMood = cheering || isFeverActive ? 'cheer' : this.idleMood(cell.faceSeed, time);
      if (this.calm) {
        this.drawFigure(figure, x, y, 1, mood, 1);
        continue;
      }
      if (cheering) {
        const p = (1 - cell.moodJump) * 1.5 - (col / cols) * 0.5;
        if (p > 0 && p < 1) {
          const hop = Math.sin(p * Math.PI);
          this.drawSprung(figure, x, y - hop * cellSize * 0.18, 1 - hop * 0.04, 1 + hop * 0.07, 0, mood, 1);
          continue;
        }
      }
      const spring = wobble(time - born);
      if (spring) this.drawSprung(figure, x, y, 1 + spring * 0.08, 1 - spring * 0.13, 0, mood, 1);
      else this.drawFigure(figure, x, y, 1, mood, 1);
    }
  }

  private drawActive(time: number, pulse: number): void {
    const piece = this.engine.activePiece!;
    const { board, cellSize } = this.layout;
    const figure = this.figureOf(piece.cells, piece.colorId, piece.specialCellIdx, piece.special);
    const x = board.x + piece.col * cellSize;
    const landing = this.engine.getFallingGhostRow();
    if (landing > piece.row) this.stamp('ghost', figure, x, board.y + landing * cellSize);
    const spring = this.calm ? 0 : wobble(time - this.squashAt);
    const lean = this.calm ? 0 : wobble(time - this.leanAt) * this.lean;
    const y = board.y + piece.row * cellSize;
    if (spring || lean) this.drawSprung(figure, x, y, 1 - spring * 0.06, 1 + spring * 0.06, lean * 0.13, 'excited', pulse);
    else this.drawFigure(figure, x, y, 1, 'excited', pulse);
  }

  private drawFallingHint(time: number): void {
    const hint = this.engine.activeHint!;
    const { board, cellSize } = this.layout;
    const figure = this.figureOf(hint.cells, 'mint');
    const x = board.x + hint.targetCol * cellSize;
    const y = board.y + hint.targetRow * cellSize;
    this.ctx.globalAlpha = this.calm ? 1 : 0.8 + Math.sin(time * 6.5) * 0.2;
    this.stamp('hint', figure, x, y);
    this.ctx.globalAlpha = 1;
    const bounce = this.calm ? 0 : Math.abs(Math.sin(time * 3.5)) * -10;
    const bits = this.bits!;
    drawSprite(this.ctx, bits.sheet, bits.hand, x + (figure.cols * cellSize) / 2, y + cellSize * 0.24 + bounce, cellSize / 52);
  }

  /** The helper's hand travels from the paper case to the free spot. */
  private drawPlacementHint(time: number): void {
    const hint = this.engine.activeHint!;
    if (hint.mode !== 'placement') return;
    const { ctx } = this;
    const bits = this.bits!;
    const { board, cellSize, traySlots } = this.layout;
    const figure = this.figureOf(hint.cells, 'mint');
    const slot = traySlots[hint.trayIndex];
    const x = board.x + hint.targetCol * cellSize;
    const y = board.y + hint.targetRow * cellSize;
    ctx.globalAlpha = this.calm ? 1 : 0.8 + Math.sin(time * 6.5) * 0.2;
    this.stamp('hint', figure, x, y);
    ctx.globalAlpha = 1;
    const x0 = slot.x + slot.w / 2;
    const y0 = slot.y + slot.h / 2;
    const x1 = x + (figure.cols * cellSize) / 2;
    const y1 = y + (figure.rows * cellSize) / 2;
    const bend = Math.min(60, Math.hypot(x1 - x0, y1 - y0) * 0.2);
    const pathX = (p: number) => x0 + (x1 - x0) * p;
    const pathY = (p: number) => y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * bend;
    for (let i = 1; i < 9; i++) drawSprite(ctx, bits.sheet, bits.dot, pathX(i / 9), pathY(i / 9));
    const phase = this.calm ? 1 : (time * 0.62) % 1;
    const go = Math.min(1, phase / 0.72);
    const eased = go * go * (3 - 2 * go);
    ctx.globalAlpha = this.calm ? 1 : Math.min(1, phase * 8, (1 - phase) * 8);
    drawSprite(ctx, bits.sheet, bits.hand, pathX(eased), pathY(eased), Math.min(1.1, cellSize / 48));
    ctx.globalAlpha = 1;
  }

  private drawCases(drag: PlacementDragRenderState | null, time: number, pulse: number): void {
    const { ctx, engine } = this;
    const { cellSize, traySlots } = this.layout;
    const hinted = engine.activeHint?.mode === 'placement' ? engine.activeHint.trayIndex : -1;
    for (let i = 0; i < traySlots.length; i++) {
      const piece = engine.tray[i];
      if (!piece) continue;
      const slot = traySlots[i];
      if (i === hinted) {
        ctx.strokeStyle = ACCENT_EDGE;
        ctx.lineWidth = 7;
        ctx.stroke(this.casePaths[i]);
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 3.6;
        ctx.stroke(this.casePaths[i]);
      }
      if (drag?.trayIndex === i || engine.flyingAssist?.trayIndex === i) continue;
      const figure = this.trayFigure(piece);
      const pad = 24;
      const k = Math.min(
        figure.cells.length === 1 ? 1 : 0.8,
        (slot.w - pad * 2) / (figure.cols * cellSize),
        (slot.h - pad * 2) / (figure.rows * cellSize)
      );
      const lift = i === hinted && !this.calm ? Math.sin(time * 7) * 3 : 0;
      this.drawCentred(figure, slot.x + slot.w / 2, slot.y + slot.h / 2 + lift, k, this.idleMood(piece.faceSeed, time), pulse);
    }
  }

  private drawFlying(pulse: number): void {
    const { trayIndex, piece, targetCol, targetRow, progress } = this.engine.flyingAssist!;
    const { board, cellSize, traySlots } = this.layout;
    const slot = traySlots[trayIndex];
    const ease = 1 - Math.pow(1 - Math.min(1, progress), 3);
    const x0 = slot.x + slot.w / 2;
    const y0 = slot.y + slot.h / 2;
    const x = x0 + (board.x + (targetCol + piece.cols / 2) * cellSize - x0) * ease;
    const y = y0 + (board.y + (targetRow + piece.rows / 2) * cellSize - y0) * ease - Math.sin(ease * Math.PI) * 38;
    this.drawCentred(this.trayFigure(piece), x, y, 0.72 + 0.28 * ease, 'excited', pulse);
  }

  private drawLanding(drag: PlacementDragRenderState, row: number, col: number): void {
    const { ctx } = this;
    const { board, cellSize } = this.layout;
    const x = board.x + col * cellSize;
    const y = board.y + row * cellSize;
    const figure = this.trayFigure(drag.piece);
    if (drag.hoverValid) {
      this.stamp('ghost', figure, x, y);
      return;
    }
    // The hover spot may reach past the tray; only the part on the tray is shown.
    ctx.save();
    ctx.beginPath();
    ctx.rect(board.x, board.y, board.w, board.h);
    ctx.clip();
    this.stamp('blocked', figure, x, y);
    ctx.restore();
  }

  /** Rows and columns that the dragged piece would clear. */
  private drawClearBand({ piece, hoverRow, hoverCol }: PlacementDragRenderState): void {
    if (hoverRow === null || hoverCol === null) return;
    const { ctx, engine, clearBand } = this;
    const { grid, rows, cols } = engine;
    const tag = `${piece.uid} ${hoverRow} ${hoverCol}`;
    if (clearBand.tag !== tag) {
      const mine = new Set(piece.cells.map((p) => (hoverRow + p.r) * cols + hoverCol + p.c));
      const full = (r: number, c: number) => grid[r][c] !== null || mine.has(r * cols + c);
      const range = (n: number) => Array.from({ length: n }, (_, i) => i);
      clearBand.tag = tag;
      clearBand.rows = range(rows).filter((r) => (piece.special === 'star' && r === hoverRow) || range(cols).every((c) => full(r, c)));
      clearBand.cols = range(cols).filter((c) => (piece.special === 'star' && c === hoverCol) || range(rows).every((r) => full(r, c)));
    }
    const { board, cellSize } = this.layout;
    ctx.fillStyle = GOLD;
    ctx.globalAlpha = this.calm ? 0.55 : 0.55 + Math.sin(engine.elapsed * 10) * 0.15;
    for (const r of clearBand.rows) ctx.fillRect(board.x, board.y + r * cellSize, board.w, cellSize);
    for (const c of clearBand.cols) ctx.fillRect(board.x + c * cellSize, board.y, cellSize, board.h);
    ctx.globalAlpha = 1;
  }

  private drawFrost(): void {
    const { ctx } = this;
    const { board, cellSize } = this.layout;
    const bits = this.bits!;
    ctx.fillStyle = this.dark ? 'rgba(132, 205, 245, 0.2)' : 'rgba(120, 200, 245, 0.3)';
    ctx.fillRect(board.x, board.y, board.w, board.h);
    const spin = this.calm ? 0 : Math.sin(this.engine.elapsed * 1.6) * 0.12;
    const k = (cellSize / 30) * (0.92 + spin);
    const off = cellSize * 0.5;
    drawSprite(ctx, bits.sheet, bits.flake, board.x + off, board.y + off, k);
    drawSprite(ctx, bits.sheet, bits.flake, board.x + board.w - off, board.y + off, k);
    drawSprite(ctx, bits.sheet, bits.flake, board.x + off * 3.6, board.y + off * 1.3, k * 0.56);
    drawSprite(ctx, bits.sheet, bits.flake, board.x + board.w - off * 3.6, board.y + off * 1.3, k * 0.56);
  }

  private drawRimStars(time: number): void {
    const bits = this.bits!;
    const turn = this.calm ? 0 : Math.floor(time * 5);
    const k = this.layout.cellSize / 44;
    for (let i = 0; i < this.rimSpots.length; i++) {
      const { x, y } = this.rimSpots[i];
      const color = RIM_COLORS[(i + turn) % RIM_COLORS.length];
      const beat = this.calm ? 1 : 1 + Math.sin(time * 9 + i * 1.7) * 0.16;
      drawSprite(this.ctx, bits.sheet, bits.stars.get(color)!, x, y, k * beat);
    }
  }

  private drawBeams(): void {
    const { ctx, density } = this;
    const { board, cellSize } = this.layout;
    const bits = this.bits!;
    for (const beam of this.engine.beams) {
      const left = Math.max(0, beam.life / beam.maxLife);
      ctx.globalAlpha = Math.min(1, left * 2.2);
      if (beam.kind === 'bomb') {
        const x = board.x + ((beam.index % 100) + 0.5) * cellSize;
        const y = board.y + (Math.floor(beam.index / 100) + 0.5) * cellSize;
        drawSprite(ctx, bits.sheet, bits.burst, x, y, 0.55 + (1 - left) * 0.6);
        continue;
      }
      const ribbon = beam.kind === 'rescue' ? bits.rescue : bits.ribbon;
      const upright = beam.kind === 'col';
      const mid = (beam.index + 0.5) * cellSize;
      const x = upright ? board.x + mid : board.x;
      const y = upright ? board.y : board.y + mid;
      const along = (upright ? board.h : board.w) / bits.length;
      const across = 0.4 + 0.75 * left;
      const tx = (x + this.shiftX) * density;
      const ty = (y + this.shiftY) * density;
      if (upright) ctx.setTransform(0, along * density, -across * density, 0, tx, ty);
      else ctx.setTransform(along * density, 0, 0, across * density, tx, ty);
      drawSprite(ctx, bits.sheet, ribbon, 0, 0);
      this.resetTransform();
    }
    ctx.globalAlpha = 1;
  }

  private drawCrumbs(): void {
    const { ctx, density } = this;
    const { board, cellSize } = this.layout;
    const bits = this.bits!;
    for (const p of this.engine.particles) {
      const sprite = p.kind === 'snow' ? bits.flake : (p.kind === 'star' ? bits.stars : bits.sprinkles).get(p.color);
      if (!sprite) continue;
      const k = BitSheet.crumbScale(p.size * cellSize) * density;
      const cos = Math.cos(p.rotation) * k;
      const sin = Math.sin(p.rotation) * k;
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
      ctx.setTransform(
        cos, sin, -sin, cos,
        (board.x + p.x * cellSize + this.shiftX) * density,
        (board.y + p.y * cellSize + this.shiftY) * density
      );
      drawSprite(ctx, bits.sheet, sprite, 0, 0);
    }
    ctx.globalAlpha = 1;
    this.resetTransform();
  }

  private bannerPicture(banner: FloatingBanner): BannerPicture {
    let picture = this.banners.get(banner);
    if (picture) return picture;
    const bits = this.bits!;
    const name = BANNER_ICONS.find(([word]) => word.test(banner.text))?.[1];
    const icon = name ? bits.icons.get(name)! : null;
    const letters: BannerPicture['letters'] = [];
    let x = icon ? icon.w + ICON_GAP : 0;
    for (const letter of banner.text.replace(/^[^A-Z+]+/, '')) {
      const entry = bits.letters.get(letter);
      if (entry) letters.push({ sprite: entry.sprite, x: x + entry.advance / 2 });
      x += entry?.advance ?? SPACE;
    }
    picture = { icon, letters, width: x };
    this.banners.set(banner, picture);
    return picture;
  }

  private drawBanners(width: number): void {
    const { ctx } = this;
    const { board } = this.layout;
    const bits = this.bits!;
    for (const b of this.engine.banners) {
      const picture = this.bannerPicture(b);
      const pop = this.calm ? 1 : Math.min(1, (b.maxLife - b.life) * 8);
      const k = Math.min((24 / BANNER_LETTER) * b.scale, (width - 16) / picture.width) * (0.7 + 0.3 * pop);
      const half = (picture.width * k) / 2;
      const left = Math.max(8, Math.min(width - 8 - half * 2, board.x + b.x * board.w - half));
      const y = board.y + b.y * board.h;
      ctx.globalAlpha = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.6));
      if (picture.icon) drawSprite(ctx, bits.sheet, picture.icon, left + (picture.icon.w / 2) * k, y, k * 1.12);
      for (const letter of picture.letters) drawSprite(ctx, bits.sheet, letter.sprite, left + letter.x * k, y, k);
    }
    ctx.globalAlpha = 1;
  }
}
