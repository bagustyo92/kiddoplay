import { CRAYONS, TOOLS, WORLD_KITS } from './props';
import { INK, circle, mix, paintShapes, placeShapes, type Shape } from './shapes';
import type { WorldId } from './types';

/** The painted pegboard wall behind the picture, with the world's own things on its hooks. */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const RIM = { color: '#fff4e0', width: 1.5 };

function paintHoles(ctx: CanvasRenderingContext2D, w: number, h: number, step: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  const r = step * 0.1;
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** A brass nail with a string that runs down to both points. */
function hang(ctx: CanvasRenderingContext2D, x: number, y: number, left: number, right: number, bottom: number, width: number, rope: string): void {
  paintShapes(ctx, [
    { d: `M${left} ${bottom}L${x} ${y}L${right} ${bottom}`, stroke: rope, width },
    { d: circle(x, y, 4.4), fill: '#ffc83d', stroke: INK, width: 2.2 },
  ]);
}

export function paintWall(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  worldId: WorldId,
  dark: boolean,
  board: Box
): void {
  const kit = WORLD_KITS[worldId];
  const [wall, hole] = dark ? kit.night : kit.day;
  const lowLight = dark || worldId === 6;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  paintHoles(ctx, width, height, 26, hole);

  const shadow = mix(hole, '#000000', lowLight ? 0.35 : 0.12);
  const rim = lowLight ? RIM : undefined;
  const rope = lowLight ? '#c9a878' : '#8a6236';
  const put = (shapes: readonly Shape[], cx: number, cy: number, size: number, turn = 0, hung = true) => {
    if (hung) hang(ctx, cx, cy - size * 0.62, cx - size * 0.13, cx + size * 0.13, cy - size * 0.1, 2.4, rope);
    placeShapes(ctx, shapes.filter((s) => s.alpha === undefined).map((s) => ({ d: s.d, fill: s.fill && shadow, stroke: s.stroke && shadow, width: s.width })), cx - size / 2 + 3, cy - size / 2 + 5, size, turn);
    placeShapes(ctx, shapes, cx - size / 2, cy - size / 2, size, turn, rim);
  };
  const ledge = (x0: number, x1: number, y: number) => {
    ctx.fillStyle = shadow;
    ctx.fillRect(x0 + 4, y + 10, x1 - x0 - 4, 7);
    for (const bx of [x0 + (x1 - x0) * 0.2, x0 + (x1 - x0) * 0.8]) {
      ctx.fillStyle = lowLight ? '#33231a' : '#6d4323';
      ctx.fillRect(bx - 5, y + 8, 10, 13);
    }
    paintShapes(ctx, [
      { d: `M${x0} ${y}H${x1}V${y + 11}H${x0}Z`, fill: lowLight ? '#8f6842' : '#dba764', stroke: lowLight ? '#33231a' : '#6d4323', width: 2.6 },
      { d: `M${x0 + 6} ${y + 3.6}H${x1 - 6}`, stroke: lowLight ? '#ad8458' : '#f0c88e', width: 2 },
    ]);
  };

  const left = board.x;
  const top = board.y;
  const below = height - board.y - board.h;
  if (left >= 74) {
    const size = Math.max(46, Math.min(104, left * 0.56, height * 0.32));
    const tall = height > size * 4;
    const sway = left > 210 ? left * 0.16 : 0;
    const l = left / 2;
    const r = width - left / 2;
    const roomy = height > size * 5.4;
    const high = tall ? height * 0.17 : height * 0.27;
    put(kit.emblem, tall ? l - sway : l, high, size, -6);
    if (tall) put(TOOLS.classic, l + sway, height * (roomy ? 0.45 : 0.5), size, 38);
    put(kit.props[1], tall ? r + sway : r, high, size, 6);
    if (tall) put(TOOLS.rainbow, r - sway, height * (roomy ? 0.45 : 0.5), size, 4);
    const y = height - Math.max(26, height * 0.07);
    const half = Math.min(left * 0.42, 116);
    ledge(l - half, l + half, y);
    ledge(r - half, r + half, y);
    put(kit.props[0], l, y - size * 0.46, size * 0.96, 0, false);
    put(CRAYONS, r, y - size * 0.46, size * 0.96, 0, false);
    return;
  }

  if (top >= 58) {
    const size = Math.min(76, top * 0.62);
    const y = top * 0.5 + 6;
    hang(ctx, width / 2, Math.max(16, top * 0.34), board.x + board.w * 0.3, board.x + board.w * 0.7, board.y + 3, 3.4, rope);
    put(kit.emblem, width * 0.13, y, size, -8);
    put(kit.props[1], width * 0.87, y, size, 8);
    if (width > 560) {
      put(TOOLS.classic, width * 0.29, y, size, 38);
      put(TOOLS.rainbow, width * 0.71, y, size, 4);
    }
  }
  if (below >= 58) {
    const size = Math.min(76, below * 0.6);
    const y = height - Math.max(24, (below - size) * 0.42);
    ledge(14, width - 14, y);
    put(kit.props[0], width * 0.16, y - size * 0.46, size, 0, false);
    put(CRAYONS, width * 0.4, y - size * 0.46, size, 0, false);
    put(TOOLS.bubbles, width * 0.62, y - size * 0.42, size * 0.9, 0, false);
    put(TOOLS.stars, width * 0.85, y - size * 0.46, size, 0, false);
  }
}
