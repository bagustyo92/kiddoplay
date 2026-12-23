type Ctx = CanvasRenderingContext2D;

/** One sheet for the whole building site: the sandy yard on top, four building tiles below it. */
export const SHEET = 1024;
const YARD_PX = 760;
/** The yard in world units: width, depth and the middle of its depth. */
export const YARD = { w: 13.2, d: 9.8, z: 0.1 } as const;
const TILE = 240;
const TILE_Y = 772;
const TILE_X = [24, 272, 520, 768] as const;

const cut = (x: number, y: number, w: number, h: number): readonly [number, number, number, number] => [
  x / SHEET,
  1 - (y + h) / SHEET,
  (x + w) / SHEET,
  1 - y / SHEET,
];
const tile = (i: number) => cut(TILE_X[i], TILE_Y, TILE, TILE);
export const SITE_PICTURES = { yard: cut(0, 0, SHEET, YARD_PX), brickWindow: tile(0), brickCrack: tile(1), roofTiles: tile(2), planks: tile(3) };

const noise = (i: number, k: number): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function paintYard(ctx: Ctx): void {
  const unit = SHEET / YARD.w;
  const at = (x: number, z: number): [number, number] => [(x + YARD.w / 2) * unit, ((z - YARD.z + YARD.d / 2) / YARD.d) * YARD_PX];
  ctx.fillStyle = '#E7C98F';
  ctx.fillRect(0, 0, SHEET, YARD_PX);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(214, 178, 116, 0.35)' : 'rgba(246, 226, 180, 0.5)';
    ctx.beginPath();
    ctx.ellipse(noise(i, 1) * SHEET, noise(i, 2) * YARD_PX, 22 + noise(i, 3) * 60, 10 + noise(i, 4) * 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#CBA365';
  for (let i = 0; i < 130; i++) {
    ctx.beginPath();
    ctx.arc(noise(i, 5) * SHEET, noise(i, 6) * YARD_PX, 1.6 + noise(i, 7) * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tyre tracks between the pit, the pad and the parking spots.
  const routes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
    [[-5.6, 3.6], [-3.6, 2.9], [-2.9, 1.4], [-1.6, 0.6]],
    [[4.6, 4.2], [3.2, 3.2], [2.2, 2.6], [0.6, 1.2]],
    [[2.4, 3.2], [-0.6, 3.6], [-3.2, 2.4], [-4.6, 0.8]],
  ];
  ctx.lineWidth = 15;
  ctx.setLineDash([7, 8]);
  ctx.strokeStyle = 'rgba(184, 143, 82, 0.55)';
  for (const route of routes) {
    for (const side of [-0.42, 0.42]) {
      const points = route.map(([x, z]) => at(x + side, z + side * 0.5));
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      ctx.bezierCurveTo(...points[1], ...points[2], ...points[3]);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  // Worn chalk marks for the crane and its goods.
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.85)';
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 14]);
  const [left, top] = at(3.4, -2.45);
  const [right, bottom] = at(6.2, 1.2);
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.setLineDash([]);
}

function paintBricks(ctx: Ctx, extra: (ctx: Ctx) => void): void {
  ctx.fillStyle = '#F2C7A6';
  ctx.fillRect(0, 0, TILE, TILE);
  const tones = ['#DE8566', '#D67A5B', '#E69374'];
  for (let row = 0; row < 6; row++) {
    for (let col = -1; col < 4; col++) {
      ctx.fillStyle = tones[Math.abs(row * 2 + col) % 3];
      ctx.beginPath();
      ctx.roundRect(col * 80 + (row % 2) * 40 + 3, row * 40 + 3, 74, 34, 6);
      ctx.fill();
    }
  }
  extra(ctx);
}

function crack(ctx: Ctx, points: ReadonlyArray<readonly [number, number]>, width: number): void {
  ctx.strokeStyle = '#6B3324';
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

const TILES: ReadonlyArray<(ctx: Ctx) => void> = [
  (ctx) =>
    paintBricks(ctx, () => {
      ctx.fillStyle = '#FBE9CF';
      ctx.beginPath();
      ctx.roundRect(62, 46, 116, 132, 10);
      ctx.fill();
      ctx.fillStyle = '#4C6376';
      ctx.fillRect(74, 58, 92, 108);
      ctx.fillStyle = '#C08A4F';
      for (const [turn, colour] of [[0.62, '#B47C43'], [-0.62, '#CB955A']] as const) {
        ctx.save();
        ctx.translate(120, 112);
        ctx.rotate(turn);
        ctx.fillStyle = colour;
        ctx.fillRect(-82, -14, 164, 28);
        ctx.fillStyle = '#6E4722';
        for (const x of [-68, 68]) ctx.fillRect(x - 4, -4, 8, 8);
        ctx.restore();
      }
      crack(ctx, [[204, 240], [190, 204], [212, 182], [196, 150]], 6);
    }),
  (ctx) =>
    paintBricks(ctx, () => {
      crack(ctx, [[92, 0], [120, 48], [88, 92], [134, 138], [104, 178], [128, 214]], 9);
      crack(ctx, [[120, 48], [158, 66], [172, 96]], 6);
      crack(ctx, [[134, 138], [176, 150]], 5);
      ctx.fillStyle = '#B5563C';
      for (const [x, y] of [[34, 96], [196, 194]]) ctx.fillRect(x, y, 30, 24);
    }),
  (ctx) => {
    ctx.fillStyle = '#8E2F2A';
    ctx.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 6; row++) {
      for (let col = -1; col < 6; col++) {
        ctx.fillStyle = ['#C4463B', '#B53D34', '#D05548'][Math.abs(row + col * 2) % 3];
        ctx.beginPath();
        ctx.roundRect(col * 48 + (row % 2) * 24 + 2, row * 40 - 6, 44, 43, [0, 0, 20, 20]);
        ctx.fill();
      }
    }
  },
  (ctx) => {
    ctx.fillStyle = '#B9803F';
    ctx.fillRect(0, 0, TILE, TILE);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#E2B26D' : '#DBA85F';
      ctx.fillRect(3, i * 60 + 3, TILE - 6, 54);
      ctx.fillStyle = '#C68F4C';
      ctx.fillRect(40 + i * 30, i * 60 + 20, 70, 4);
      ctx.fillRect(20 + i * 14, i * 60 + 38, 46, 4);
    }
    ctx.fillStyle = '#CB9450';
    for (const x of [0, TILE - 34]) ctx.fillRect(x, 0, 34, TILE);
    ctx.fillStyle = '#7A5226';
    for (const x of [17, TILE - 17]) for (let i = 0; i < 4; i++) ctx.fillRect(x - 4, i * 60 + 26, 8, 8);
  },
];

export function paintSiteSheet(ctx: Ctx): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, SHEET, SHEET);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SHEET, YARD_PX);
  ctx.clip();
  paintYard(ctx);
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  TILES.forEach((paint, i) => {
    // Paint a little past the edge, so shrunken copies of the sheet do not let the next tile shine through.
    ctx.save();
    ctx.beginPath();
    ctx.rect(TILE_X[i] - 4, TILE_Y - 4, TILE + 8, TILE + 8);
    ctx.clip();
    ctx.translate(TILE_X[i] - 4, TILE_Y - 4);
    ctx.scale((TILE + 8) / TILE, (TILE + 8) / TILE);
    paint(ctx);
    ctx.restore();
  });
}
