type Ctx = CanvasRenderingContext2D;

/** One sheet for the checkup room: wallpaper, panelling, planks, posters and the height chart. */
export const SHEET = 1024;
type Cut = readonly [x: number, y: number, w: number, h: number];
const CUTS = {
  paper: [12, 12, 300, 300],
  panel: [328, 12, 300, 300],
  planks: [644, 12, 300, 300],
  plate: [12, 330, 240, 310],
  tooth: [268, 330, 240, 310],
  heart: [524, 330, 240, 310],
  chart: [790, 330, 130, 560],
} as const satisfies Record<string, Cut>;

type Region = readonly [number, number, number, number];
const region = ([x, y, w, h]: Cut): Region => [x / SHEET, 1 - (y + h) / SHEET, (x + w) / SHEET, 1 - y / SHEET];
export const CLINIC_PICTURES = {
  paper: region(CUTS.paper),
  panel: region(CUTS.panel),
  planks: region(CUTS.planks),
  plate: region(CUTS.plate),
  tooth: region(CUTS.tooth),
  heart: region(CUTS.heart),
  chart: region(CUTS.chart),
};

const dot = (ctx: Ctx, x: number, y: number, r: number, fill: string): void => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
const line = (ctx: Ctx, d: string, stroke: string, width: number): void => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
};
const patch = (ctx: Ctx, d: string, fill: string): void => {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(d));
};
const rounded = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const smile = (ctx: Ctx, x: number, y: number, s: number): void => {
  for (const side of [-1, 1]) {
    dot(ctx, x + side * 20 * s, y, 6.5 * s, '#3B2320');
    dot(ctx, x + side * 20 * s - 2 * s, y - 2.4 * s, 2 * s, '#FFFFFF');
    dot(ctx, x + side * 34 * s, y + 13 * s, 7 * s, 'rgba(240, 110, 110, 0.55)');
  }
  line(ctx, `M${x - 11 * s} ${y + 10 * s} Q${x} ${y + 22 * s} ${x + 11 * s} ${y + 10 * s}`, '#3B2320', 4.4 * s);
};

function paintPaper(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#FBEBD3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#F8E3C5';
  for (let i = 0; i < 3; i++) ctx.fillRect(i * 100, 0, 50, h);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = col * 100 + 25 + (row % 2) * 50;
    const y = row * 100 + 50;
    if ((row + col) % 2) patch(ctx, `M${x} ${y + 9} C${x - 18} ${y - 3} ${x - 9} ${y - 14} ${x} ${y - 6} C${x + 9} ${y - 14} ${x + 18} ${y - 3} ${x} ${y + 9} Z`, '#F2BFA6');
    else {
      ctx.fillStyle = '#A9D3C6';
      ctx.fillRect(x - 3, y - 10, 6, 20);
      ctx.fillRect(x - 10, y - 3, 20, 6);
    }
  }
}

function paintPanel(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#7FBDB6';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) {
    const x = i * 150;
    rounded(ctx, x + 14, 22, 122, 236, 12, '#68A8A2');
    rounded(ctx, x + 17, 28, 116, 230, 10, '#92CCC5');
    rounded(ctx, x + 30, 44, 90, 198, 8, '#86C3BC');
  }
  ctx.fillStyle = '#5C9A95';
  ctx.fillRect(0, h - 26, w, 26);
}

function paintPlanks(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#B98351';
  ctx.fillRect(0, 0, w, h);
  const tones = ['#E3B57F', '#DDAC74', '#E8BD8A', '#D9A66C'];
  for (let i = 0; i < 4; i++) {
    const seam = [90, 210, 30, 160][i];
    ctx.fillStyle = tones[i];
    ctx.fillRect(0, i * 75 + 2, seam - 2, 71);
    ctx.fillStyle = tones[(i + 2) % 4];
    ctx.fillRect(seam + 2, i * 75 + 2, w - seam - 2, 71);
    for (const [x, y, long] of [[20, 22, 60], [120, 48, 90], [230, 26, 50]])
      line(ctx, `M${x} ${i * 75 + y} q${long / 2} ${i % 2 ? 5 : -5} ${long} 0`, 'rgba(150, 98, 52, 0.4)', 2.4);
  }
}

function paintPlate(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#FFF9EC';
  ctx.fillRect(0, 0, w, h);
  rounded(ctx, 0, 0, w, 54, 0, '#5DB38C');
  dot(ctx, w / 2, 27, 10, '#FFF9EC');
  const [x, y] = [w / 2, 184];
  dot(ctx, x, y, 98, '#CFDDE3');
  dot(ctx, x, y - 3, 95, '#FFFFFF');
  const slice = (from: number, to: number, fill: string): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.arc(x, y - 3, 76, from, to);
    ctx.fill();
  };
  slice(-Math.PI / 2, Math.PI * 0.5, '#8FD07F');
  slice(Math.PI * 0.5, Math.PI, '#F7CB6B');
  slice(Math.PI, Math.PI * 1.5, '#F59A7A');
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, y - 84);
  ctx.lineTo(x, y + 78);
  ctx.moveTo(x - 80, y - 3);
  ctx.lineTo(x, y - 3);
  ctx.stroke();
  for (const [dx, dy, r] of [[34, -34, 16], [48, -18, 13], [24, -14, 13]]) dot(ctx, x + dx, y + dy, r, '#3E9A3C');
  dot(ctx, x + 38, y + 32, 19, '#E0402F');
  patch(ctx, `M${x + 38} ${y + 14} q10 -16 20 -10 q-6 12 -20 10 Z`, '#55A83F');
  dot(ctx, x - 34, y + 28, 17, '#E3AE67');
  dot(ctx, x - 34, y + 26, 14, '#F2D2A0');
  dot(ctx, x - 36, y - 36, 18, '#FFF3E0');
  dot(ctx, x - 34, y - 34, 8, '#FFC23C');
}

function paintTooth(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#CDEAF3';
  ctx.fillRect(0, 0, w, h);
  for (const [x, y, r] of [[34, 52, 15], [206, 78, 20], [30, 214, 11], [208, 232, 14], [66, 30, 8]]) {
    dot(ctx, x, y, r, '#F4FBFD');
    dot(ctx, x - r * 0.3, y - r * 0.3, r * 0.24, '#FFFFFF');
  }
  const tooth = 'M70 92 C92 74 108 88 120 88 C132 88 148 74 170 92 C190 110 182 146 172 172 C166 190 164 224 150 224 C136 224 140 184 120 184 C100 184 104 224 90 224 C76 224 74 190 68 172 C58 146 50 110 70 92 Z';
  ctx.save();
  ctx.translate(0, 5);
  patch(ctx, tooth, '#9CC9D8');
  ctx.restore();
  patch(ctx, tooth, '#FFFFFF');
  smile(ctx, 120, 126, 1);
  line(ctx, 'M44 272 H196', '#EF7B62', 15);
  line(ctx, 'M150 272 H194', '#F9C9BC', 6);
  for (let i = 0; i < 4; i++) line(ctx, `M${52 + i * 13} 262 V246`, '#FFFFFF', 9);
}

function paintHeart(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#FCE3DA';
  ctx.fillRect(0, 0, w, h);
  const heart = 'M120 232 C40 176 34 116 62 92 C86 72 110 86 120 108 C130 86 154 72 178 92 C206 116 200 176 120 232 Z';
  ctx.save();
  ctx.translate(0, 6);
  patch(ctx, heart, '#C24A48');
  ctx.restore();
  patch(ctx, heart, '#EF6A62');
  patch(ctx, 'M66 108 C72 96 84 92 92 96 C80 104 74 116 72 130 C64 124 62 116 66 108 Z', '#F9A79E');
  smile(ctx, 120, 138, 1.05);
  line(ctx, 'M22 274 H78 L90 252 L108 294 L122 266 L130 274 H218', '#3F9A92', 7);
}

function paintChart(ctx: Ctx, w: number, h: number): void {
  ctx.fillStyle = '#FFF6DE';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#F4C063';
  ctx.fillRect(0, 0, 26, h);
  for (let i = 0; i <= 28; i++) {
    ctx.fillStyle = '#7A4E1E';
    ctx.fillRect(0, i * 20 - 1.5, i % 5 === 0 ? 24 : 13, 3);
  }
  // A giraffe as tall as the chart.
  line(ctx, 'M78 160 V400', '#F2B24C', 30);
  patch(ctx, 'M52 390 H112 V470 C112 484 52 484 52 470 Z', '#F2B24C');
  for (const x of [60, 104]) line(ctx, `M${x} 470 V538`, '#F2B24C', 14);
  for (const x of [60, 104]) line(ctx, `M${x} 540 V546`, '#8A5A28', 15);
  for (const [x, y, r] of [[74, 190, 8], [84, 226, 9], [72, 262, 8], [84, 300, 10], [72, 340, 9], [66, 412, 11], [96, 428, 12], [72, 452, 9]]) dot(ctx, x, y, r, '#C9812C');
  line(ctx, 'M66 112 V88', '#C9812C', 6);
  line(ctx, 'M88 112 V88', '#C9812C', 6);
  dot(ctx, 66, 86, 6, '#8A5A28');
  dot(ctx, 88, 86, 6, '#8A5A28');
  rounded(ctx, 48, 106, 60, 62, 26, '#F6BE60');
  rounded(ctx, 56, 142, 46, 28, 14, '#FBE0AC');
  dot(ctx, 66, 130, 4.6, '#3B2320');
  dot(ctx, 90, 130, 4.6, '#3B2320');
  line(ctx, 'M71 154 Q78 161 86 154', '#3B2320', 3.4);
}

const PAINTERS: Record<keyof typeof CUTS, (ctx: Ctx, w: number, h: number) => void> = {
  paper: paintPaper, panel: paintPanel, planks: paintPlanks, plate: paintPlate, tooth: paintTooth, heart: paintHeart, chart: paintChart,
};

export function paintClinicSheet(ctx: Ctx): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, SHEET, SHEET);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const name of Object.keys(CUTS) as Array<keyof typeof CUTS>) {
    // Paint a little past the edge, so shrunken copies of the sheet do not let the next picture shine through.
    const [x, y, w, h] = CUTS[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 4, y - 4, w + 8, h + 8);
    ctx.clip();
    ctx.translate(x - 4, y - 4);
    ctx.scale((w + 8) / w, (h + 8) / h);
    PAINTERS[name](ctx, w, h);
    ctx.restore();
  }
}
