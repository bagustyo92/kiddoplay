type Ctx = CanvasRenderingContext2D;

/** One sheet for the whole station: the padded cabin wall on top, smaller pictures below it. */
export const SHEET = 1024;
const WALL_PX = 640;
/** The wall unrolled, in world units: along the cabin, and up the curve on either side of the middle. */
export const WALL = { half: 3.72, reach: 3 } as const;

type Cut = readonly [x: number, y: number, w: number, h: number];
const CUTS = {
  deck: [12, 656, 640, 200],
  quilt: [668, 656, 164, 196],
  crate: [848, 656, 164, 164],
  solar: [848, 836, 164, 176],
  snack: [28, 872, 112, 140],
  water: [156, 872, 112, 140],
  radar: [284, 872, 280, 140],
  lockers: [580, 872, 252, 140],
} as const satisfies Record<string, Cut>;

const region = ([x, y, w, h]: Cut): readonly [number, number, number, number] => [x / SHEET, 1 - (y + h) / SHEET, (x + w) / SHEET, 1 - y / SHEET];
export const STATION_PICTURES = {
  wall: region([0, 0, SHEET, WALL_PX]),
  deck: region(CUTS.deck),
  quilt: region(CUTS.quilt),
  crate: region(CUTS.crate),
  solar: region(CUTS.solar),
  snack: region(CUTS.snack),
  water: region(CUTS.water),
  radar: region(CUTS.radar),
  lockers: region(CUTS.lockers),
};

const rounded = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const dot = (ctx: Ctx, x: number, y: number, r: number, fill: string): void => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const TONES = ['#F6F8FA', '#EAF0F4', '#DDE8EF'];

/** A cushioned panel with a lit upper lip, a shaded foot and a screw in every corner. */
function pad(ctx: Ctx, x: number, y: number, w: number, h: number, tone: string, detail: number): void {
  rounded(ctx, x, y + 0.02, w, h, 0.09, '#B4C2CD');
  rounded(ctx, x, y, w, h - 0.01, 0.09, tone);
  rounded(ctx, x + 0.05, y + 0.045, w - 0.1, 0.025, 0.012, '#FFFFFF');
  for (const sx of [x + 0.075, x + w - 0.075]) for (const sy of [y + 0.1, y + h - 0.085]) dot(ctx, sx, sy, 0.018, '#A8B8C4');
  if (detail === 1) for (let i = 0; i < 5; i++) rounded(ctx, x + w * 0.24, y + h * 0.32 + i * 0.075, w * 0.52, 0.032, 0.016, '#A9BAC7');
  if (detail === 2) {
    rounded(ctx, x + w * 0.2, y + h * 0.26, w * 0.6, h * 0.5, 0.07, '#C6D6E1');
    rounded(ctx, x + w * 0.2, y + h * 0.24, w * 0.6, h * 0.5, 0.07, '#D2E0E9');
    rounded(ctx, x + w * 0.4, y + h * 0.32, w * 0.2, 0.05, 0.025, '#F0A04B');
  }
  if (detail === 3) {
    ctx.strokeStyle = '#C3D0DA';
    ctx.lineWidth = 0.016;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 0.12, y + (h * i) / 4);
      ctx.lineTo(x + w - 0.12, y + (h * i) / 4);
      ctx.stroke();
    }
  }
}

/** Drawn in world units, x along the cabin and y down the curve. */
function paintWall(ctx: Ctx): void {
  ctx.fillStyle = '#C9D5DE';
  ctx.fillRect(-WALL.half, -WALL.reach, WALL.half * 2, WALL.reach * 2);
  const bays = [[-3.66, -2.82], [-2.58, -1.07], [-0.83, 0.83], [1.07, 2.58], [2.82, 3.66]] as const;
  const rows = [[-2.95, 0.86], [-2.02, 0.74], [-1.18, 1.0], [-0.12, 1.0], [0.96, 0.8], [1.96, 0.98]] as const;
  bays.forEach(([left, right], bay) =>
    rows.forEach(([top, h], row) => {
      const split = right - left > 1 && (row + bay) % 2 === 0;
      const w = split ? (right - left - 0.05) / 2 : right - left;
      for (let i = 0; i < (split ? 2 : 1); i++) {
        const n = bay * 3 + row * 2 + i;
        pad(ctx, left + i * (w + 0.05), top, w, h, TONES[n % 3], split ? [1, 0, 3, 2][n % 4] : [0, 3][n % 2]);
      }
    })
  );
  // Cable duct along the wall, clipped down every so often.
  ctx.fillStyle = '#8FA3B2';
  ctx.fillRect(-WALL.half, 1.8, WALL.half * 2, 0.1);
  ctx.fillStyle = '#AFC0CC';
  ctx.fillRect(-WALL.half, 1.8, WALL.half * 2, 0.035);
  for (let i = 0; i < 15; i++) rounded(ctx, -3.6 + i * 0.5, 1.78, 0.07, 0.14, 0.02, '#F0A04B');
}

function paintDeck(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#A9BCC9';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * ((w - 12) / 6);
    rounded(ctx, x + 3, 10, (w - 12) / 6 - 6, h - 20, 12, i % 2 ? '#CFDDE6' : '#C3D4DF');
    ctx.fillStyle = i % 2 ? '#BACCD8' : '#B0C4D1';
    for (let row = 0; row < 6; row++) for (let col = 0; col < 4; col++) {
      ctx.beginPath();
      ctx.ellipse(x + 20 + col * 21, 30 + row * 28, 7, 3, (row + col) % 2 ? 0.7 : -0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function star(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const reach = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
  }
  ctx.fill();
}

function paintQuilt(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#3B8FC4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2F78A9';
  ctx.lineWidth = 3;
  for (let i = -3; i < 7; i++) for (const lean of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(i * 41, lean > 0 ? 0 : h);
    ctx.lineTo(i * 41 + h * 0.84, lean > 0 ? h : 0);
    ctx.stroke();
  }
  for (const [x, y, r, fill] of [[42, 40, 13, '#FFD66B'], [122, 74, 10, '#CFEAF7'], [60, 118, 9, '#CFEAF7'], [128, 150, 13, '#FFD66B'], [34, 168, 8, '#CFEAF7'], [84, 22, 6, '#CFEAF7']] as const)
    star(ctx, x, y, r, fill);
}

/** Nearly white, so each crate can tint it with its own colour. */
function paintCrate(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#B9B9B9';
  ctx.fillRect(0, 0, w, h);
  rounded(ctx, 8, 8, w - 16, h - 16, 14, '#F2F2F2');
  rounded(ctx, 26, 26, w - 52, h - 52, 10, '#D2D2D2');
  rounded(ctx, 30, 30, w - 60, h - 60, 8, '#FFFFFF');
  for (const x of [16, w - 16]) for (const y of [16, h - 16]) dot(ctx, x, y, 5, '#A4A4A4');
}

function paintSolar(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#D8B15A';
  ctx.fillRect(0, 0, w, h);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    const x = 4 + col * ((w - 4) / 4);
    const y = 4 + row * ((h - 4) / 4);
    ctx.fillStyle = (col + row) % 2 ? '#2C5C9E' : '#264F8C';
    ctx.fillRect(x, y, (w - 4) / 4 - 4, (h - 4) / 4 - 4);
    ctx.fillStyle = '#5D8FCC';
    ctx.fillRect(x + 4, y + 4, (w - 4) / 4 - 12, 3);
  }
}

function paintPouch(ctx: Ctx, w: number, h: number, foil: string, seam: string, badge: string): void {
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = seam;
  for (const y of [0, h - 14]) ctx.fillRect(0, y, w, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 14; i++) for (const y of [3, h - 11]) ctx.fillRect(i * 8 + 2, y, 3, 8);
  rounded(ctx, 12, 28, w - 24, h - 56, 26, badge);
}

function paintSnackLabel(ctx: Ctx, w: number, h: number): void {
  paintPouch(ctx, w, h, '#F0913F', '#D8742A', '#FFF3DA');
  dot(ctx, w / 2, h / 2 + 2, 25, '#C98A4B');
  dot(ctx, w / 2 - 1, h / 2, 23, '#E0A763');
  for (const [x, y] of [[-10, -9], [7, -12], [-3, 3], [12, 5], [-13, 9], [3, 14]]) dot(ctx, w / 2 + x, h / 2 + y, 3.6, '#6B3F22');
}

function paintWaterLabel(ctx: Ctx, w: number, h: number): void {
  paintPouch(ctx, w, h, '#DCE6EC', '#B7C7D2', '#FFFFFF');
  ctx.fillStyle = '#3FA3D6';
  ctx.beginPath();
  ctx.moveTo(w / 2, h / 2 - 32);
  ctx.bezierCurveTo(w / 2 + 12, h / 2 - 12, w / 2 + 24, h / 2, w / 2 + 24, h / 2 + 10);
  ctx.arc(w / 2, h / 2 + 10, 24, 0, Math.PI);
  ctx.bezierCurveTo(w / 2 - 24, h / 2, w / 2 - 12, h / 2 - 12, w / 2, h / 2 - 32);
  ctx.fill();
  ctx.fillStyle = '#BFE6F7';
  ctx.beginPath();
  ctx.ellipse(w / 2 - 10, h / 2 + 10, 5, 9, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function paintRadar(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#123640';
  ctx.fillRect(0, 0, w, h);
  dot(ctx, 86, h / 2, 62, '#1B5A5E');
  ctx.strokeStyle = '#46B79C';
  ctx.lineWidth = 2.5;
  for (const r of [61, 41, 21]) {
    ctx.beginPath();
    ctx.arc(86, h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(25, h / 2);
  ctx.lineTo(147, h / 2);
  ctx.moveTo(86, h / 2 - 61);
  ctx.lineTo(86, h / 2 + 61);
  ctx.stroke();
  for (const [x, y] of [[112, 44], [58, 92], [104, 104]]) dot(ctx, x, y, 5, '#FFD66B');
  // Beside the dish: the climbing line of a rocket above a row of signal bars.
  rounded(ctx, 164, 18, 100, 60, 8, '#1B5A5E');
  ctx.strokeStyle = '#8CE6F2';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(174, 66);
  ctx.quadraticCurveTo(220, 64, 252, 30);
  ctx.stroke();
  dot(ctx, 252, 30, 6, '#F0833A');
  [34, 20, 40, 28, 14].forEach((bar, i) => rounded(ctx, 168 + i * 19, 126 - bar, 12, bar, 4, ['#46B79C', '#FFD66B', '#8CE6F2'][i % 3]));
}

function paintLockers(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#A9BAC7';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = 5 + (i % 3) * ((w - 5) / 3);
    const y = 5 + Math.floor(i / 3) * ((h - 5) / 2);
    rounded(ctx, x, y, (w - 5) / 3 - 5, (h - 5) / 2 - 5, 9, i % 2 ? '#EDF2F5' : '#F8FAFB');
    rounded(ctx, x + 24, y + 12, 30, 9, 4.5, ['#F0A04B', '#3F9BC4', '#5DB38C'][i % 3]);
    rounded(ctx, x + 14, y + 34, 50, 4, 2, '#C9D5DE');
    rounded(ctx, x + 14, y + 44, 50, 4, 2, '#C9D5DE');
  }
}

export function paintStationSheet(ctx: Ctx): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, SHEET, SHEET);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SHEET, WALL_PX);
  ctx.clip();
  ctx.scale(SHEET / (WALL.half * 2), WALL_PX / (WALL.reach * 2));
  ctx.translate(WALL.half, WALL.reach);
  paintWall(ctx);
  ctx.restore();
  const painters: Record<keyof typeof CUTS, (ctx: Ctx, w: number, h: number) => void> = {
    deck: paintDeck, quilt: paintQuilt, crate: paintCrate, solar: paintSolar,
    snack: paintSnackLabel, water: paintWaterLabel, radar: paintRadar, lockers: paintLockers,
  };
  for (const name of Object.keys(CUTS) as Array<keyof typeof CUTS>) {
    // Paint a little past the edge, so shrunken copies of the sheet do not let the next picture shine through.
    const [x, y, w, h] = CUTS[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4, y - 4, w + 8, h + 8);
    ctx.clip();
    ctx.translate(x - 4, y - 4);
    ctx.scale((w + 8) / w, (h + 8) / h);
    painters[name](ctx, w, h);
    ctx.restore();
  }
}

export function paintBelt(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#3E4756';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#566173';
  for (let i = 0; i < 4; i++) ctx.fillRect(i * (w / 4), 0, w / 10, h);
  ctx.fillStyle = '#F4C63D';
  ctx.fillRect(w / 8, h * 0.44, w / 6, h * 0.12);
}

/** A wobbling ball of water: clear middle, deep rim, two bright glints. */
export function paintWaterBall(ctx: Ctx, w: number): void {
  const middle = w / 2;
  const body = ctx.createRadialGradient(middle * 0.86, middle * 0.8, w * 0.06, middle, middle, w * 0.47);
  body.addColorStop(0, 'rgba(196, 236, 250, 0.5)');
  body.addColorStop(0.62, 'rgba(104, 192, 230, 0.62)');
  body.addColorStop(0.9, 'rgba(47, 138, 194, 0.88)');
  body.addColorStop(1, 'rgba(210, 242, 252, 0.95)');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(middle, middle, w * 0.47, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(226, 248, 255, 0.75)';
  ctx.lineWidth = w * 0.035;
  ctx.beginPath();
  ctx.arc(middle, middle, w * 0.38, Math.PI * 0.12, Math.PI * 0.42);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.ellipse(w * 0.34, w * 0.3, w * 0.09, w * 0.055, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.235, w * 0.43, w * 0.024, 0, Math.PI * 2);
  ctx.fill();
}

/** Curtain of polar light: bright foot, fading top, uneven folds. */
export function paintAurora(ctx: Ctx, w: number, h: number): void {
  for (let x = 0; x < w; x++) {
    const fold = 0.55 + 0.28 * Math.sin(x * 0.19) + 0.17 * Math.sin(x * 0.47 + 1.3);
    const ends = Math.min(1, Math.min(x, w - x) / (w * 0.16));
    const beam = ctx.createLinearGradient(0, h, 0, h * (0.62 - fold * 0.6));
    beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
    beam.addColorStop(0.1, `rgba(255, 255, 255, ${(0.95 * fold * ends).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(x, 0, 1, h);
  }
}

/** Thin blue air around the Earth; `edge` is where the globe ends, as a share of the picture's half width. */
export function paintAir(ctx: Ctx, w: number, edge: number): void {
  const middle = w / 2;
  const air = ctx.createRadialGradient(middle, middle, middle * edge * 0.97, middle, middle, middle);
  air.addColorStop(0, 'rgba(150, 214, 255, 0.95)');
  air.addColorStop(0.3, 'rgba(92, 176, 240, 0.42)');
  air.addColorStop(1, 'rgba(64, 140, 220, 0)');
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, w, w);
}
