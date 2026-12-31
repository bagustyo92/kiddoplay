import type { TilePainter } from './painter';

type Ctx = CanvasRenderingContext2D;

/** Lets every painter work on a 256 x 256 board, whatever the real cell size is. */
const tile = (paint: (c: Ctx) => void): TilePainter => (ctx, size) => {
  ctx.scale(size / 256, size / 256);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  paint(ctx);
};

const box = (c: Ctx, fill: string, x = 0, y = 0, w = 256, h = 256, r = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const dot = (c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, turn = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const line = (c: Ctx, stroke: string, width: number, pts: ReadonlyArray<readonly [number, number]>): void => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const poly = (c: Ctx, fill: string, pts: ReadonlyArray<readonly [number, number]>): void => {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const star = (c: Ctx, fill: string, x: number, y: number, r: number, inner = 0.48): void =>
  poly(c, fill, Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  }));

/** One glass pane: sky at the top, a deeper street reflection below, one slanted shine. */
const pane = (c: Ctx, x: number, y: number, w: number, h: number, r = 14): void => {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#bfeaf8');
  g.addColorStop(0.55, '#7cc3e2');
  g.addColorStop(1, '#4a8fb8');
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.clip();
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  poly(c, 'rgba(255,255,255,0.55)', [[x + w * 0.18, y + h], [x + w * 0.42, y], [x + w * 0.62, y], [x + w * 0.38, y + h]]);
  c.restore();
};

/** Cream picture card for toy blocks and signs. */
const card = (c: Ctx, ground: string): void => {
  box(c, '#fff3d9');
  box(c, ground, 18, 18, 220, 220, 30);
};

const face = (c: Ctx, cheeks: string): void => {
  dot(c, cheeks, 48, 158, 25, 19);
  dot(c, cheeks, 208, 158, 25, 19);
  for (const x of [84, 172]) {
    dot(c, '#2a2f3a', x, 112, 16, 22);
    dot(c, '#ffffff', x + 6, 103, 6);
  }
};

/** Street furniture, toys, vehicles and pickups. */
export const SMALL_TILES = {
  /* Vehicles. Tinted tiles stay in greys, the lamp and grille plates are full colour. */
  carSide: tile((c) => {
    line(c, '#8d8d8d', 5, [[70, 0], [70, 214], [128, 214], [128, 0]]);
    line(c, '#8d8d8d', 5, [[128, 214], [188, 214], [188, 0]]);
    box(c, '#6f6f6f', 98, 70, 22, 16, 5);
    box(c, '#6f6f6f', 158, 70, 22, 16, 5);
    box(c, '#d2d2d2', 0, 226, 256, 30);
  }),
  windscreen: tile((c) => {
    box(c, '#33414b');
    pane(c, 14, 16, 228, 218, 26);
    line(c, '#33414b', 6, [[70, 232], [128, 196]]);
    line(c, '#33414b', 6, [[140, 232], [198, 196]]);
  }),
  sideWindows: tile((c) => {
    box(c, '#33414b');
    pane(c, 14, 20, 106, 212, 20);
    pane(c, 136, 20, 106, 212, 20);
  }),
  busWindows: tile((c) => {
    box(c, '#33414b');
    const riders = ['#f6c9a0', '', '#a86f48', '#e3a878', ''];
    riders.forEach((skin, i) => {
      const x = 5 + i * 50;
      pane(c, x, 22, 45, 206, 9);
      if (!skin) return;
      // Drawn thin: this tile is stretched about six times wider than tall along a bus.
      dot(c, i % 4 ? '#e4513f' : '#f5b52e', x + 23, 226, 14, 52);
      dot(c, '#4b3226', x + 23, 112, 9, 50);
      dot(c, skin, x + 23, 128, 8, 46);
    });
  }),
  carFace: tile((c) => {
    box(c, '#2f3a43');
    for (let i = 0; i < 5; i++) box(c, '#7c8a95', 56, 26 + i * 26, 144, 12, 6);
    for (const x of [8, 212]) {
      box(c, '#dbe2e7', x, 18, 36, 126, 10);
      box(c, '#ff9a3c', x + 6, 26, 24, 110, 7);
    }
    box(c, '#dbe2e7', 0, 168, 256, 88);
    box(c, '#aeb9c2', 0, 216, 256, 40);
    box(c, '#fff3d9', 88, 178, 80, 56, 10);
    star(c, '#2f8fd0', 128, 207, 20);
  }),
  carTail: tile((c) => {
    box(c, '#2f3a43');
    for (const x of [4, 192]) {
      box(c, '#e5483a', x, 14, 60, 132, 14);
      box(c, '#ff9d72', x + 12, 28, 36, 40, 9);
    }
    box(c, '#fff3d9', 82, 40, 92, 84, 12);
    star(c, '#e4513f', 128, 84, 28);
    box(c, '#dbe2e7', 0, 168, 256, 88);
    box(c, '#aeb9c2', 0, 216, 256, 40);
  }),
  wheelHub: tile((c) => {
    box(c, '#2b3238');
    dot(c, '#465058', 128, 128, 104);
    dot(c, '#2b3238', 128, 128, 90);
    dot(c, '#e7ecef', 128, 128, 74);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      dot(c, '#7f8d98', 128 + Math.cos(a) * 45, 128 + Math.sin(a) * 45, 15);
    }
    dot(c, '#ffc63d', 128, 128, 23);
  }),
  checker: tile((c) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) box(c, '#ffffff', x * 64, y * 64, 64, 64);
      else box(c, '#3a434a', x * 64, y * 64, 64, 64);
  }),
  gingham: tile((c) => {
    box(c, '#ffffff');
    for (let i = 0; i < 4; i++) {
      box(c, 'rgba(0,0,0,0.2)', i * 64, 0, 32, 256);
      box(c, 'rgba(0,0,0,0.2)', 0, i * 64, 256, 32);
    }
  }),
  shutter: tile((c) => {
    box(c, '#ffffff');
    line(c, '#9b9b9b', 6, [[10, 10], [246, 10], [246, 246], [10, 246], [10, 10]]);
    for (let y = 40; y < 240; y += 32) {
      line(c, '#c3c3c3', 5, [[26, y], [230, y]]);
      line(c, '#ededed', 5, [[26, y + 6], [230, y + 6]]);
    }
    box(c, '#8a8a8a', 108, 214, 40, 14, 6);
  }),
  iceMenu: tile((c) => {
    box(c, '#fff3d9');
    box(c, '#33414b', 14, 14, 228, 134, 14);
    box(c, '#ffe9a3', 24, 24, 208, 114, 8);
    const scoops = ['#e8739c', '#8ed0b0', '#8d5a33'];
    scoops.forEach((col, i) => {
      const x = 62 + i * 66;
      poly(c, '#d99a4e', [[x - 17, 84], [x + 17, 84], [x, 130]]);
      dot(c, col, x, 70, 23);
      dot(c, 'rgba(255,255,255,0.65)', x - 8, 61, 6);
    });
    for (let i = 0; i < 8; i++) box(c, i % 2 ? '#fff3d9' : '#e8739c', i * 32, 170, 32, 86);
  }),

  /* Wood and stone, greys so any stain or paint works. */
  wood: tile((c) => {
    for (let i = 0; i < 9; i++) {
      const y = 14 + i * 29;
      c.strokeStyle = i % 2 ? '#c9c9c9' : '#dedede';
      c.lineWidth = i % 3 ? 5 : 8;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + 15, 170, y - 13, 256, y + 5);
      c.stroke();
    }
    for (const [x, y] of [[74, 92], [184, 176]]) {
      dot(c, '#bdbdbd', x, y, 20, 10);
      dot(c, '#9d9d9d', x, y, 10, 5);
    }
  }),
  slats: tile((c) => {
    for (let i = 0; i < 4; i++) {
      box(c, i % 2 ? '#e6e6e6' : '#ffffff', i * 64, 0, 64, 256);
      box(c, '#707070', i * 64 + 58, 0, 6, 256);
      line(c, '#d0d0d0', 4, [[i * 64 + 20, 24], [i * 64 + 24, 116], [i * 64 + 18, 230]]);
      for (const y of [22, 234]) dot(c, '#808080', i * 64 + 32, y, 6);
    }
  }),
  cobble: tile((c) => {
    box(c, '#b4b4b4');
    for (let row = 0; row < 4; row++) for (let i = -1; i < 4; i++) {
      box(c, ['#ffffff', '#e4e4e4', '#f1f1f1'][(i + row * 2 + 3) % 3], i * 80 + (row % 2) * 40 + 4, row * 64 + 4, 72, 56, 13);
    }
  }),
  ripples: tile((c) => {
    box(c, '#ffffff');
    for (const r of [112, 82, 52]) {
      c.strokeStyle = r === 82 ? '#c4c4c4' : '#dadada';
      c.lineWidth = 9;
      c.setLineDash([r * 0.95, r * 0.42]);
      c.beginPath();
      c.arc(128, 128, r, r, r + Math.PI * 2);
      c.stroke();
    }
    c.setLineDash([]);
  }),

  /* Toys. */
  wrapDots: tile((c) => {
    box(c, '#c9c9c9');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) dot(c, '#ffffff', x * 58 + (y % 2) * 29, y * 58 + 12, 15);
  }),
  stripes: tile((c) => {
    for (let i = 0; i < 8; i++) box(c, i % 2 ? '#c2c2c2' : '#ffffff', i * 32, 0, 32, 256);
  }),
  sprinkles: tile((c) => {
    const cols = ['#e4513f', '#2f8fd0', '#f5b52e', '#3fa968', '#ffffff'];
    for (let i = 0; i < 34; i++) {
      const x = (i * 97) % 256, y = (i * 61 + 23) % 256, a = i * 1.7;
      line(c, cols[i % cols.length], 10, [[x, y], [x + Math.cos(a) * 15, y + Math.sin(a) * 15]]);
    }
  }),
  fringe: tile((c) => {
    for (let row = 5; row >= 0; row--) {
      const y = row * 43;
      for (let i = 0; i < 9; i++) {
        box(c, row % 2 ? '#d4d4d4' : '#ffffff', i * 32 - (row % 2) * 16, y - 10, 29, 58, 9);
        box(c, 'rgba(0,0,0,0.16)', i * 32 - (row % 2) * 16, y + 38, 29, 10, 5);
      }
    }
  }),
  picApple: tile((c) => {
    card(c, '#bfe3ef');
    dot(c, '#e4513f', 104, 146, 48, 56);
    dot(c, '#e4513f', 152, 146, 48, 56);
    dot(c, '#ff9b86', 86, 122, 12, 18, 0.4);
    line(c, '#7a4a2a', 11, [[128, 100], [134, 62]]);
    dot(c, '#3fa968', 164, 68, 28, 14, -0.45);
  }),
  picFish: tile((c) => {
    card(c, '#2f8fd0');
    poly(c, '#f08a3c', [[156, 128], [218, 82], [218, 174]]);
    dot(c, '#f5b52e', 112, 128, 72, 50);
    poly(c, '#f08a3c', [[96, 84], [146, 86], [128, 52]]);
    line(c, '#f08a3c', 10, [[126, 98], [138, 128], [126, 158]]);
    dot(c, '#ffffff', 76, 116, 15);
    dot(c, '#2a2f3a', 74, 117, 8);
  }),
  picStar: tile((c) => {
    card(c, '#3fa968');
    star(c, '#fff3d9', 128, 134, 98);
    star(c, '#f5b52e', 128, 134, 80);
    dot(c, '#2a2f3a', 110, 128, 7, 10);
    dot(c, '#2a2f3a', 146, 128, 7, 10);
    line(c, '#2a2f3a', 6, [[112, 150], [128, 160], [144, 150]]);
  }),
  picBoat: tile((c) => {
    card(c, '#ffe0a0');
    poly(c, '#e4513f', [[120, 48], [120, 146], [48, 146]]);
    poly(c, '#2f8fd0', [[134, 72], [134, 146], [196, 146]]);
    poly(c, '#8d5a33', [[42, 160], [214, 160], [182, 208], [74, 208]]);
    line(c, '#2f8fd0', 12, [[34, 216], [74, 224], [128, 214], [182, 224], [222, 216]]);
  }),

  /* Faces. White takes the skin or shell colour of the part. */
  faceSmile: tile((c) => {
    face(c, '#ffb3a3');
    c.strokeStyle = '#8a3b34';
    c.lineWidth = 11;
    c.beginPath();
    c.arc(128, 146, 36, 0.35, Math.PI - 0.35);
    c.stroke();
  }),
  faceGrin: tile((c) => {
    face(c, '#ffab98');
    c.fillStyle = '#8a3b34';
    c.beginPath();
    c.arc(128, 154, 36, 0, Math.PI);
    c.fill();
    box(c, '#ffffff', 102, 154, 52, 12, 3);
  }),

  /* Street. */
  signWalk: tile((c) => {
    box(c, '#2f8fd0');
    poly(c, '#ffffff', [[128, 26], [234, 218], [22, 218]]);
    dot(c, '#2a4858', 132, 92, 15);
    line(c, '#2a4858', 17, [[130, 116], [124, 156]]);
    line(c, '#2a4858', 13, [[124, 156], [146, 196]]);
    line(c, '#2a4858', 13, [[124, 156], [98, 196]]);
    line(c, '#2a4858', 11, [[128, 124], [154, 142]]);
    line(c, '#2a4858', 11, [[128, 124], [102, 144]]);
  }),
  mailFront: tile((c) => {
    box(c, '#ffffff');
    box(c, '#4a4a4a', 38, 36, 180, 32, 14);
    box(c, '#dddddd', 34, 72, 188, 13, 6);
    box(c, '#ffffff', 58, 116, 140, 96, 10);
    line(c, '#7a7a7a', 8, [[58, 116], [198, 116], [198, 212], [58, 212], [58, 116], [128, 172], [198, 116]]);
  }),
} satisfies Record<string, TilePainter>;
