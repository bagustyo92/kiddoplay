import type { Rect } from './tray';
import type { JellyBlocksMode } from './types';

export interface JellyCanvasLayout {
  width: number;
  height: number;
  board: Rect;
  cellSize: number;
  /** Free space around the board for the piped edge. */
  rim: number;
  nextBox: Rect | null;
  traySlots: Rect[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function computeJellyLayout(
  width: number,
  height: number,
  mode: JellyBlocksMode,
  rows: number,
  cols: number
): JellyCanvasLayout {
  const edge = Math.min(width, height) < 380 ? 13 : 18;
  /** Room beside (dx) or under (dy) the board that the cake case or the plate needs. */
  const fit = (dx: number, dy: number) => {
    const cellSize = Math.max(
      14,
      Math.floor(Math.min((width - edge * 2 - dx) / cols, (height - edge * 2 - dy) / rows))
    );
    const w = cellSize * cols;
    const h = cellSize * rows;
    const rim = clamp(Math.min((width - w - dx) / 2, (height - h - dy) / 2), edge * 0.8, Math.min(26, cellSize * 0.42));
    return { cellSize, rim, w, h, x: Math.floor((width - w - dx) / 2), y: Math.floor((height - h - dy) / 2) };
  };

  if (mode === 'falling') {
    const hasNext = width > height * 0.85 && width >= 360;
    const nextW = hasNext ? clamp(Math.min(width * 0.2, height * 0.32), 76, 128) : 0;
    const gap = edge + 22;
    const { cellSize, rim, ...board } = fit(hasNext ? nextW + gap : 0, 0);
    return {
      width,
      height,
      board,
      cellSize,
      rim,
      nextBox: hasNext ? { x: board.x + board.w + gap, y: board.y - rim * 0.7, w: nextW, h: nextW } : null,
      traySlots: [],
    };
  }

  if (width > height * 1.18 && width >= 540) {
    const caseW = clamp(width * 0.27, 124, 176);
    const gap = edge + 22;
    const slotGap = 12;
    const { cellSize, rim, ...board } = fit(caseW + gap, 0);
    const top = board.y - rim * 0.7;
    const slotH = Math.floor((board.h + rim * 1.4 - slotGap * 2) / 3);
    return {
      width,
      height,
      board,
      cellSize,
      rim,
      nextBox: null,
      traySlots: [0, 1, 2].map((i) => ({
        x: board.x + board.w + gap,
        y: top + i * (slotH + slotGap),
        w: caseW,
        h: slotH,
      })),
    };
  }

  const caseH = clamp(height * 0.22, 88, 140);
  const gap = edge + 18;
  const slotGap = 10;
  const { cellSize, rim, ...board } = fit(0, caseH + gap);
  const rowW = Math.min(width - 20, Math.max(board.w + rim * 1.4, 290));
  const slotW = Math.floor((rowW - slotGap * 2) / 3);
  return {
    width,
    height,
    board,
    cellSize,
    rim,
    nextBox: null,
    traySlots: [0, 1, 2].map((i) => ({
      x: Math.floor((width - rowW) / 2) + i * (slotW + slotGap),
      y: board.y + board.h + gap,
      w: slotW,
      h: caseH,
    })),
  };
}
