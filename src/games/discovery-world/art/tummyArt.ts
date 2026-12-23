type Ctx = CanvasRenderingContext2D;

/** Half width and half height of the tummy window, in the units of the explorer's body. */
export const WINDOW = { x: 0.262, y: 0.316 } as const;

/** One punched-out place on the puzzle board: a row of circles that together trace the organ. */
export interface Recess {
  spots: ReadonlyArray<readonly [x: number, y: number, r: number]>;
  edge: string;
  floor: string;
}

function trace(ctx: Ctx, spots: Recess['spots'], grow: number, fill: string, dy = 0): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [x, y, r] of spots) {
    ctx.moveTo(x + r + grow, y + dy);
    ctx.arc(x, y + dy, r + grow, 0, Math.PI * 2);
  }
  ctx.fill();
}

/** The inside of the tummy window, painted as a wooden puzzle tray. */
export function paintTummyBoard(ctx: Ctx, w: number, h: number, recesses: readonly Recess[]): void {
  ctx.fillStyle = '#FFE9CB';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#FBDDB4';
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(-10, 30 + i * (h / 8.5));
    ctx.bezierCurveTo(w * 0.3, 6 + i * (h / 8.5), w * 0.6, 58 + i * (h / 8.5), w + 10, 26 + i * (h / 8.5));
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2 / WINDOW.x, -h / 2 / WINDOW.y);
  for (const { spots, edge, floor } of recesses) {
    trace(ctx, spots, 0.012, '#FFF6E6', -0.004);
    trace(ctx, spots, 0.008, edge);
    trace(ctx, spots, 0.001, '#C79A68');
    trace(ctx, spots, 0.001, floor, -0.005);
  }
  ctx.restore();
  // The rim of the window throws a soft shade on the board.
  const rim = ctx.createRadialGradient(0, 0, h * 0.4, 0, 0, h * 0.52);
  rim.addColorStop(0, 'rgba(140, 84, 40, 0)');
  rim.addColorStop(1, 'rgba(140, 84, 40, 0.42)');
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / h, 1);
  ctx.fillStyle = rim;
  ctx.fillRect(-h, -h, h * 2, h * 2);
  ctx.restore();
}

/** Reflections on the domed glass, clear everywhere else. */
export function paintTummyGlass(ctx: Ctx, w: number, h: number): void {
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2, h / 2);
  const edge = ctx.createRadialGradient(0, 0, 0.72, 0, 0, 1);
  edge.addColorStop(0, 'rgba(214, 240, 252, 0)');
  edge.addColorStop(1, 'rgba(214, 240, 252, 0.5)');
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.arc(0, 0, 0.99, 0, Math.PI * 2);
  ctx.fill();
  // The chin hangs in front of the upper edge, so the shine starts below it.
  const fade = ctx.createLinearGradient(0, -0.6, 0, 0.1);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 0.075;
  ctx.beginPath();
  ctx.arc(0, 0, 0.8, Math.PI * 1.06, Math.PI * 1.28);
  ctx.stroke();
}
