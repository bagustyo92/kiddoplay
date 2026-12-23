import { actorArt, plumpStar, shapesOf } from './artwork';
import { BrushBox, strokeAlong } from './brushes';
import type { PaperInk } from './paper';
import { canvasOf, mix, paintCut, paintPencil, paintShapes, pathOf, readable } from './shapes';
import type { MagicTraceSheet, Point2D } from './types';

type Ctx = CanvasRenderingContext2D;

const polyline = (points: readonly Point2D[]) =>
  points.map((p, i) => `${i ? 'L' : 'M'}${(p.x * 100).toFixed(1)} ${(p.y * 100).toFixed(1)}`).join('');

/** Small picture of a sheet: still to trace, or finished in crayon and colour. */
export function sheetImage(
  sheet: MagicTraceSheet,
  done: boolean,
  px: number,
  paper: PaperInk,
  box: BrushBox
): HTMLCanvasElement {
  return canvasOf(px, px, (ctx) => {
    ctx.scale(px / 100, px / 100);
    if (sheet.category === 'drawings' || sheet.category === 'dots') picture(ctx, sheet, done, paper);
    else strokes(ctx, sheet, done, paper, box);
    if (done) star(ctx, 86, 14, 0.27);
  });
}

function picture(ctx: Ctx, sheet: MagicTraceSheet, done: boolean, paper: PaperInk): void {
  const shapes = shapesOf(sheet.artworkId);
  ctx.save();
  ctx.translate(50, 50);
  ctx.scale(0.92, 0.92);
  ctx.translate(-50, -50);
  if (done) {
    paintShapes(ctx, shapes);
  } else if (sheet.mode === 'dots') {
    paintPencil(ctx, shapes, mix(paper.pencil, paper.base, 0.62), paper.base);
    const accent = readable(sheet.accent, paper.base, 3.2);
    for (const p of sheet.dots ?? []) {
      ctx.fillStyle = accent;
      ctx.strokeStyle = paper.lane;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x * 100, p.y * 100, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    }
  } else {
    paintPencil(ctx, shapes, paper.pencil, paper.base);
  }
  ctx.restore();
}

function strokes(ctx: Ctx, sheet: MagicTraceSheet, done: boolean, paper: PaperInk, box: BrushBox): void {
  const story = sheet.category === 'prewriting';
  const width = story ? 9 : 12;
  ctx.save();
  ctx.translate(50, 50);
  ctx.scale(story ? 0.94 : 1.12, story ? 0.94 : 1.12);
  ctx.translate(-50, -50);
  if (done) {
    for (const s of sheet.strokes) {
      strokeAlong(ctx, box, 'crayon', width + 1, s.map((p) => ({ x: p.x * 100, y: p.y * 100 })), sheet.accent);
    }
  } else {
    const lane = pathOf(sheet.strokes.map(polyline).join(''));
    const accent = readable(sheet.accent, paper.base, 3.2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pass = (style: string, w: number, dash: number[] = []) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.setLineDash(dash);
      ctx.stroke(lane);
    };
    pass(accent, width + 3);
    pass(paper.lane, width);
    pass(mix(accent, paper.lane, 0.4), 1.8, [0.3, 4.6]);
    ctx.setLineDash([]);
  }
  if (story) {
    const last = sheet.strokes.at(-1)?.at(-1);
    if (last && sheet.endActor) small(ctx, actorArt(sheet.endActor), last.x * 100, last.y * 100, 0.3);
    const first = sheet.strokes[0]?.[0];
    if (first && !done) {
      star(ctx, first.x * 100, first.y * 100, 0.23);
    }
  }
  ctx.restore();
  if (!story && done) small(ctx, sheet.artworkId, 80, 80, 0.36);
}

function star(ctx: Ctx, x: number, y: number, k: number): void {
  ctx.save();
  ctx.translate(x - 50 * k, y - 52 * k);
  ctx.scale(k, k);
  paintShapes(ctx, plumpStar('#ffc933', 38));
  ctx.restore();
}

function small(ctx: Ctx, artworkId: string, x: number, y: number, k: number): void {
  const shapes = shapesOf(artworkId);
  ctx.save();
  ctx.translate(x - 50 * k, y - 50 * k);
  ctx.scale(k, k);
  paintCut(ctx, shapes, '#ffffff', 5);
  paintShapes(ctx, shapes);
  ctx.restore();
}
