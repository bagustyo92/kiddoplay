import type { TilePainter } from './painter';

/**
 * Walls, windows, doors, roofs and shop signs, painted in a virtual 256 x 256 square.
 *
 * Two kinds of tile. Tinted ones (`wall-`, `roof-`, `door-panel`, `win-shutter`, `planks`) are drawn in
 * near-white greys and take the wall or accent colour. Fixed ones (`win-`, `goods-`, `deck-`,
 * `shopsign-`) hold their own colours and go on white parts.
 */
type Ctx = CanvasRenderingContext2D;

const INK = '#2f4650', CREAM = '#fff3d9', CREAM_SHADE = '#dcc79f', WOOD = '#c58a4e', WOOD_DARK = '#8d5a33';
const RED = '#e4513f', YELLOW = '#f5b52e', BLUE = '#2f8fd0', GREEN = '#3fa968', ORANGE = '#f08a3c', PINK = '#e8739c';

/** `aspect` = width / height of the wall panel, so circles stay round once the tile is stretched. */
const tile = (paint: (c: Ctx, w: number) => void, aspect = 1): TilePainter => (c, size) => {
  c.scale(size / 256 / aspect, size / 256);
  c.lineJoin = c.lineCap = 'round';
  paint(c, 256 * aspect);
};

const random = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const grey = (v: number, warm = 0.97): string => `rgb(${v | 0},${(v * (0.985 + warm * 0.01)) | 0},${(v * warm) | 0})`;

const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const disc = (c: Ctx, x: number, y: number, r: number, fill: string, ry = r): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  c.fill();
};
const line = (c: Ctx, pts: readonly number[], stroke: string, width: number): void => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
};
const poly = (c: Ctx, pts: readonly number[], fill: string): void => {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};
const fade = (c: Ctx, y0: number, y1: number, from: string, to: string): CanvasGradient => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
};

/** Shadow thrown by the eaves, and a little dirt at the foot. */
const wallShade = (c: Ctx): void => {
  box(c, 0, 0, 256, 56, fade(c, 0, 56, 'rgba(58,44,74,.42)', 'rgba(58,44,74,0)'));
  box(c, 0, 216, 256, 40, fade(c, 216, 256, 'rgba(70,54,50,0)', 'rgba(70,54,50,.2)'));
};

/** Sky in a pane: deep at the top, pale low down, with two slanted glints. */
const glass = (c: Ctx, x: number, y: number, w: number, h: number, top = '#3a7ba3', low = '#9adcf0'): void => {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  box(c, x, y, w, h, fade(c, y, y + h, top, low));
  c.globalAlpha = 0.55;
  poly(c, [x + w * 0.12, y + h, x + w * 0.62, y, x + w * 0.86, y, x + w * 0.36, y + h], '#d9f5fc');
  c.globalAlpha = 0.4;
  poly(c, [x + w * 0.48, y + h, x + w * 0.98, y, x + w * 1.06, y, x + w * 0.56, y + h], '#ffffff');
  c.globalAlpha = 1;
  box(c, x, y, w, 9, 'rgba(18,44,66,.45)');
  box(c, x, y, 6, h, 'rgba(18,44,66,.28)');
  c.restore();
};
const curtains = (c: Ctx, x: number, y: number, w: number, h: number, main: string, fold: string): void => {
  for (const s of [0, 1]) {
    c.save();
    c.translate(s ? x + w : x, y);
    c.scale(s ? -1 : 1, 1);
    c.fillStyle = main;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w * 0.46, 0);
    c.quadraticCurveTo(w * 0.36, h * 0.5, w * 0.1, h * 0.72);
    c.lineTo(w * 0.16, h);
    c.lineTo(0, h);
    c.fill();
    line(c, [w * 0.14, 2, w * 0.08, h * 0.6], fold, 5);
    line(c, [w * 0.29, 2, w * 0.18, h * 0.5], fold, 5);
    c.restore();
  }
};
/** Raised painted frame: dark reveal, cream face, lit top and left edge. */
const frame = (c: Ctx, x: number, y: number, w: number, h: number, t: number, face = CREAM, shade = CREAM_SHADE): void => {
  for (const [bx, by, bw, bh, f] of [
    [x, y, w, t, face], [x, y, t, h, face], [x + w - t, y, t, h, shade], [x, y + h - t, w, t, shade],
  ] as const) box(c, bx, by, bw, bh, f);
  c.strokeStyle = 'rgba(60,44,40,.55)';
  c.lineWidth = 4;
  c.strokeRect(x + t, y + t, w - t * 2, h - t * 2);
};
const sill = (c: Ctx): void => {
  box(c, 0, 222, 256, 34, CREAM);
  box(c, 0, 222, 256, 7, '#ffffff');
  box(c, 0, 246, 256, 10, '#b99e74');
};

const homeWindow = (main: string, fold: string): TilePainter =>
  tile((c) => {
    glass(c, 18, 18, 220, 206);
    curtains(c, 20, 20, 216, 204, main, fold);
    box(c, 120, 18, 16, 206, CREAM);
    box(c, 131, 18, 5, 206, CREAM_SHADE);
    box(c, 18, 104, 220, 14, CREAM);
    box(c, 18, 114, 220, 5, CREAM_SHADE);
    frame(c, 0, 0, 256, 236, 22);
    sill(c);
  });

/** Shop front: painted frame, warm inside, two shelves. `goods` draws in a 400 x 256 space. */
const shopWindow = (back: string, goods: (c: Ctx) => void): TilePainter =>
  tile((c, w) => {
    box(c, 0, 0, w, 256, fade(c, 0, 256, back, '#fff1cf'));
    box(c, 0, 14, w, 34, 'rgba(60,34,30,.3)');
    for (const y of [122, 224]) {
      box(c, 0, y, w, 12, WOOD);
      box(c, 0, y + 9, w, 6, WOOD_DARK);
    }
    goods(c);
    c.globalAlpha = 0.3;
    poly(c, [60, 256, 190, 0, 240, 0, 110, 256], '#ffffff');
    poly(c, [270, 256, 400, 0, 416, 0, 286, 256], '#ffffff');
    c.globalAlpha = 1;
    frame(c, 0, 0, w, 256, 18);
  }, 1.56);

/** Round-cornered picture board. No letters: a child reads the shape. */
const shopSign = (field: string, edge: string, picture: (c: Ctx) => void): TilePainter =>
  tile((c) => {
    box(c, 0, 0, 256, 256, edge);
    box(c, 14, 14, 228, 228, CREAM);
    box(c, 26, 26, 204, 204, field);
    box(c, 26, 26, 204, 12, 'rgba(40,30,40,.22)');
    picture(c);
  });

const loaf = (c: Ctx, x: number, y: number, s: number): void => {
  disc(c, x, y, 34 * s, '#a9622b', 21 * s);
  disc(c, x, y - 3 * s, 32 * s, '#e09a4a', 17 * s);
  for (const d of [-15, 0, 15]) line(c, [x + (d - 4) * s, y - 14 * s, x + (d + 5) * s, y + 3 * s], '#fbdc9c', 6 * s);
};
const flower = (c: Ctx, x: number, y: number, r: number, petal: string, heart = '#ffd84f'): void => {
  for (let i = 0; i < 5; i++) disc(c, x + Math.cos(i * 1.257 - 1.57) * r * 0.62, y + Math.sin(i * 1.257 - 1.57) * r * 0.62, r * 0.48, petal);
  disc(c, x, y, r * 0.36, heart);
};
const bear = (c: Ctx, x: number, y: number, s: number): void => {
  for (const d of [-1, 1]) {
    disc(c, x + d * 26 * s, y - 26 * s, 14 * s, '#8d5a33');
    disc(c, x + d * 26 * s, y - 26 * s, 7 * s, '#e9b98a');
  }
  disc(c, x, y, 38 * s, '#b0743f', 34 * s);
  disc(c, x, y + 12 * s, 18 * s, '#f1cfa2', 14 * s);
  for (const d of [-1, 1]) disc(c, x + d * 15 * s, y - 6 * s, 5 * s, INK);
  disc(c, x, y + 6 * s, 6 * s, INK, 4.5 * s);
};
const ball = (c: Ctx, x: number, y: number, r: number): void => {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  box(c, x - r, y - r, r * 2, r * 2, CREAM);
  for (const [a, f] of [[-0.5, RED], [1.6, BLUE], [3.7, YELLOW]] as const) {
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, r, a, a + 1.05);
    c.fill();
  }
  c.restore();
  disc(c, x - r * 0.35, y - r * 0.4, r * 0.18, 'rgba(255,255,255,.8)');
};

/** Flat roof seen from above: boundary shadow under the parapet, so the deck reads as sunken. */
const deckShade = (c: Ctx): void => {
  box(c, 0, 0, 256, 26, 'rgba(44,34,60,.3)');
  box(c, 0, 0, 20, 256, 'rgba(44,34,60,.24)');
  box(c, 246, 0, 10, 256, 'rgba(255,255,255,.18)');
};
const shrub = (c: Ctx, x: number, y: number, r: number, leaf = '#4b9d4c'): void => {
  disc(c, x + r * 0.22, y + r * 0.26, r, 'rgba(30,60,40,.35)');
  disc(c, x, y, r, leaf);
  disc(c, x - r * 0.25, y - r * 0.28, r * 0.6, '#83c95f');
  disc(c, x - r * 0.36, y - r * 0.4, r * 0.24, '#b4e07c');
};

/** Row of tiles, slates or scales. Every piece gets its own shade, a lit lip and a shadow above. */
const roofRows = (rows: number, cols: number, seed: number, round: boolean): TilePainter =>
  tile((c) => {
    const rnd = random(seed), rh = 256 / rows, cw = 256 / cols;
    box(c, 0, 0, 256, 256, grey(176));
    for (let r = rows; r >= -1; r--) {
      for (let i = -1; i <= cols; i++) {
        const x = (i + (r & 1 ? 0.5 : 0)) * cw, y = r * rh, v = 214 + rnd() * 41;
        c.fillStyle = 'rgba(66,46,72,.42)';
        c.beginPath();
        if (round) c.ellipse(x + cw / 2, y + rh * 0.62 + 5, cw * 0.52, rh * 0.86, 0, 0, Math.PI);
        else c.roundRect(x, y, cw, rh * 1.2 + 5, 4);
        c.fill();
        c.fillStyle = fade(c, y, y + rh * 1.5, grey(v * 0.84), grey(v));
        c.beginPath();
        if (round) {
          c.moveTo(x + 1, y);
          c.lineTo(x + 1, y + rh * 0.62);
          c.ellipse(x + cw / 2, y + rh * 0.62, cw * 0.49, rh * 0.82, 0, Math.PI, 0, true);
          c.lineTo(x + cw - 1, y);
        } else c.roundRect(x + 1.5, y, cw - 3, rh * 1.18, 4);
        c.fill();
      }
    }
    box(c, 0, 0, 256, 20, fade(c, 0, 20, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)'));
    box(c, 0, 226, 256, 30, fade(c, 226, 256, 'rgba(66,46,72,0)', 'rgba(66,46,72,.22)'));
  });

export const BUILDING_TILES = {
  'wall-siding': tile((c) => {
    const rnd = random(3);
    for (let i = 0; i < 9; i++) {
      const y = (i * 256) / 9, h = 256 / 9;
      box(c, 0, y, 256, h + 1, fade(c, y, y + h, '#ffffff', grey(226)));
      for (let k = 0; k < 3; k++) {
        const x = rnd() * 220;
        line(c, [x, y + 8 + rnd() * 12, x + 20 + rnd() * 50, y + 8 + rnd() * 12], 'rgba(120,96,80,.12)', 2);
      }
      box(c, 0, y + h - 4, 256, 4, grey(168));
      box(c, rnd() * 250, y, 2.5, h - 3, grey(196));
    }
    wallShade(c);
  }),
  'wall-brick': tile((c) => {
    const rnd = random(11);
    box(c, 0, 0, 256, 256, '#ffffff');
    for (let r = 0; r < 12; r++) {
      for (let i = -1; i < 6; i++) {
        const x = i * 46 + (r & 1 ? 23 : 0), y = r * 21.4, v = 192 + rnd() * 46;
        box(c, x + 2, y + 2, 42, 17.5, grey(v, 0.95), 2);
        box(c, x + 2, y + 15.5, 42, 4, grey(v * 0.82, 0.95), 2);
      }
    }
    wallShade(c);
  }),
  'wall-plaster': tile((c) => {
    const rnd = random(23);
    box(c, 0, 0, 256, 256, '#ffffff');
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 256, y = rnd() * 256;
      line(c, [x, y, x + 26 + rnd() * 36, y - 6 + rnd() * 12], rnd() < 0.5 ? 'rgba(130,104,92,.09)' : 'rgba(150,130,110,.07)', 7 + rnd() * 9);
    }
    for (const [bx, by] of [[22, 176], [196, 96]]) {
      for (let k = 0; k < 5; k++) box(c, bx + (k % 2) * 21 + (k > 1 && k < 4 ? 9 : 0), by + Math.floor(k / 2) * 12, 18, 9, grey(196 + rnd() * 20, 0.92), 2);
    }
    wallShade(c);
  }),
  'wall-stone': tile((c) => {
    const rnd = random(31);
    box(c, 0, 0, 256, 256, grey(166));
    for (let r = 0; r < 4; r++) {
      let x = r & 1 ? -34 : -8;
      while (x < 256) {
        const w = 52 + rnd() * 34, v = 220 + rnd() * 34;
        box(c, x + 3, r * 64 + 3, w - 5, 58, grey(v), 7);
        box(c, x + 6, r * 64 + 4, w - 12, 7, 'rgba(255,255,255,.75)', 4);
        box(c, x + 5, r * 64 + 52, w - 10, 8, grey(v * 0.86), 4);
        x += w;
      }
    }
  }),
  'roof-scale': roofRows(8, 8, 5, true),
  'roof-slate': roofRows(7, 7, 9, false),
  'roof-seam': tile((c) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 32;
      const g = c.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, grey(255)); g.addColorStop(0.3, grey(238)); g.addColorStop(1, grey(212));
      box(c, x, 0, 33, 256, g);
      box(c, x, 0, 5, 256, '#ffffff');
      box(c, x + 5, 0, 4, 256, grey(166));
    }
    box(c, 0, 224, 256, 32, fade(c, 224, 256, 'rgba(66,46,72,0)', 'rgba(66,46,72,.25)'));
  }),
  'win-red': homeWindow('#e8705c', '#b9483c'),
  'win-gold': homeWindow('#f6c65a', '#cf9430'),
  'win-arch': tile((c) => {
    glass(c, 0, 0, 256, 236);
    curtains(c, 20, 60, 216, 170, '#f3ede0', '#cdbfa8');
    box(c, 120, 0, 16, 236, CREAM);
    box(c, 0, 112, 256, 14, CREAM);
    box(c, 0, 122, 256, 5, CREAM_SHADE);
    c.strokeStyle = CREAM;
    c.lineWidth = 46;
    c.beginPath();
    c.moveTo(0, 256); c.lineTo(0, 118);
    c.ellipse(128, 118, 128, 118, 0, Math.PI, 0);
    c.lineTo(256, 256);
    c.stroke();
    c.strokeStyle = 'rgba(60,44,40,.55)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(24, 226); c.lineTo(24, 118);
    c.ellipse(128, 118, 104, 95, 0, Math.PI, 0);
    c.lineTo(232, 226);
    c.stroke();
    sill(c);
  }),
  'win-ribbon': tile((c, w) => {
    for (let i = 0; i < 4; i++) {
      const x = 10 + (i * (w - 20)) / 4, pw = (w - 20) / 4;
      glass(c, x, 14, pw, 214, i === 2 ? '#c98f3c' : '#2f6f97', i === 2 ? '#ffe7a4' : '#8dd6ee');
      if (i !== 2) box(c, x, 14, pw, 40 + ((i * 37) % 50), 'rgba(246,238,220,.86)');
      if (i === 1) { shrub(c, x + pw * 0.5, 196, 25); box(c, x + pw * 0.5 - 15, 206, 30, 24, ORANGE, 3); }
    }
    for (let i = 1; i < 4; i++) { box(c, 6 + (i * (w - 20)) / 4, 8, 10, 222, CREAM); box(c, 13 + (i * (w - 20)) / 4, 8, 4, 222, CREAM_SHADE); }
    frame(c, 0, 0, w, 238, 14);
    box(c, 0, 230, w, 26, CREAM);
    box(c, 0, 246, w, 10, '#b99e74');
  }, 2),
  'win-grid': tile((c) => {
    const lit = new Set([2, 7, 9]);
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 4; i++) {
        const on = lit.has(r * 4 + i);
        glass(c, i * 64, r * 64, 64, 64, on ? '#d79a45' : ['#2c6b94', '#35789f', '#3f86ab', '#4d94b6'][r], on ? '#ffecb0' : ['#6cc0de', '#7acce6', '#8ad5ec', '#a2e1f2'][r]);
      }
    }
    for (let i = 0; i <= 4; i++) {
      box(c, i * 64 - 4, 0, 8, 256, '#f4f1e6'); box(c, i * 64 + 2, 0, 3, 256, '#a9b4b4');
      box(c, 0, i * 64 - 4, 256, 9, '#f4f1e6'); box(c, 0, i * 64 + 3, 256, 3, '#8f9c9e');
    }
  }),
  'win-shutter': tile((c) => {
    box(c, 0, 0, 256, 256, grey(240));
    for (let i = 0; i < 9; i++) {
      const y = 26 + i * 23;
      box(c, 34, y, 188, 21, fade(c, y, y + 21, '#ffffff', grey(182)));
      box(c, 34, y + 18, 188, 5, grey(140));
    }
    box(c, 26, 122, 204, 18, grey(244));
    c.strokeStyle = grey(168);
    c.lineWidth = 8;
    c.strokeRect(4, 4, 248, 248);
  }),
  'flowerbox': tile((c, w) => {
    const rnd = random(41);
    box(c, 0, 0, w, 256, '#3f8a45');
    for (let i = 0; i < 34; i++) disc(c, rnd() * w, rnd() * 170, 18 + rnd() * 14, rnd() < 0.5 ? '#5fb254' : '#86cc5c');
    for (let i = 0; i < 15; i++) flower(c, 30 + (i * (w - 60)) / 14, 40 + (i % 3) * 44, 30, [RED, '#ffd24d', PINK, CREAM][i % 4], i % 4 === 1 ? '#b8642a' : undefined);
    box(c, 0, 176, w, 80, WOOD);
    box(c, 0, 176, w, 10, '#e3ad6c');
    box(c, 0, 214, w, 5, WOOD_DARK);
    box(c, 0, 246, w, 10, WOOD_DARK);
  }, 3),
  'door-panel': tile((c) => {
    box(c, 0, 0, 256, 256, grey(236));
    frame(c, 0, 0, 256, 256, 20, '#ffffff', grey(205));
    glass(c, 60, 34, 136, 70);
    line(c, [128, 34, 128, 104], grey(250), 9);
    c.strokeStyle = grey(168);
    c.lineWidth = 6;
    c.strokeRect(58, 32, 140, 74);
    for (const x of [48, 138]) {
      box(c, x, 130, 70, 100, grey(170), 4);
      box(c, x + 6, 136, 64, 94, grey(250), 4);
      box(c, x + 12, 142, 52, 82, grey(222), 3);
    }
    disc(c, 214, 124, 11, '#5a4326');
    disc(c, 211, 121, 7, '#ffdf7a');
  }),
  'door-glass': tile((c) => {
    box(c, 0, 0, 256, 256, WOOD);
    glass(c, 34, 26, 188, 146);
    box(c, 34, 190, 188, 46, WOOD_DARK, 4);
    box(c, 42, 198, 172, 32, '#b17a42', 3);
    box(c, 0, 0, 256, 12, '#e3ad6c');
    box(c, 0, 0, 12, 256, '#e3ad6c');
    box(c, 244, 0, 12, 256, WOOD_DARK);
    box(c, 84, 60, 88, 52, CREAM, 8);
    disc(c, 128, 86, 17, GREEN);
    line(c, [96, 60, 128, 34, 160, 60], '#f7ead0', 4);
    box(c, 198, 108, 12, 60, '#ffdf7a', 6);
  }),
  'door-lobby': tile((c, w) => {
    box(c, 0, 0, w, 256, '#f0dfb6');
    glass(c, 14, 16, w - 28, 50, '#c98f3c', '#ffe7a4');
    for (const s of [0, 1]) {
      const x = 16 + s * (w / 2 - 10);
      box(c, x, 78, w / 2 - 22, 178, WOOD_DARK);
      glass(c, x + 14, 92, w / 2 - 50, 118);
      box(c, s ? x + 16 : x + w / 2 - 50, 134, 9, 48, '#ffdf7a', 4);
    }
    frame(c, 0, 0, w, 256, 14);
  }, 1.3),
  'goods-bakery': shopWindow('#e9a45e', (c) => {
    loaf(c, 70, 104, 1); loaf(c, 146, 104, 1);
    for (const [x, f] of [[222, PINK], [282, CREAM], [340, '#8d5a33']] as const) {
      poly(c, [x - 20, 92, x + 20, 92, x + 14, 121, x - 14, 121], '#c98242');
      disc(c, x, 86, 25, f, 18); disc(c, x, 66, 8, RED);
    }
    for (const [y, r] of [[208, 52], [178, 38], [154, 24]]) { box(c, 200 - r, y - 14, r * 2, 28, '#f9d9a8', 5); box(c, 200 - r, y - 16, r * 2, 13, PINK, 6); }
    disc(c, 200, 132, 9, RED);
    loaf(c, 84, 206, 1.15); loaf(c, 318, 206, 1.15);
  }),
  'goods-toys': shopWindow('#6db4d2', (c) => {
    ball(c, 66, 88, 33);
    bear(c, 146, 90, 0.86);
    poly(c, [214, 121, 214, 76, 236, 40, 258, 76, 258, 121], CREAM); poly(c, [214, 76, 236, 40, 258, 76], RED); disc(c, 236, 90, 10, BLUE);
    for (const [x, y, f] of [[296, 88, YELLOW], [332, 88, RED], [314, 54, GREEN]] as const) { box(c, x, y, 34, 34, f, 4); box(c, x + 8, y + 8, 18, 18, CREAM, 3); }
    box(c, 40, 184, 92, 34, RED, 8); box(c, 56, 162, 48, 28, YELLOW, 5); for (const x of [62, 110]) disc(c, x, 218, 14, INK);
    bear(c, 200, 192, 0.95);
    box(c, 258, 172, 92, 52, YELLOW, 6); box(c, 258, 172, 92, 10, RED); box(c, 258, 214, 92, 10, RED); line(c, [264, 184, 288, 212, 312, 184, 336, 212, 346, 192], CREAM, 6);
  }),
  'goods-market': shopWindow('#8cc27a', (c) => {
    const pile = (x: number, y: number, f: string, hi: string): void => {
      for (const [dx, dy] of [[-28, 0], [0, 0], [28, 0], [-14, -20], [14, -20]]) { disc(c, x + dx, y + dy, 17, f); disc(c, x + dx - 5, y + dy - 6, 5, hi); }
      box(c, x - 48, y + 8, 96, 26, WOOD, 4); box(c, x - 48, y + 18, 96, 4, WOOD_DARK);
    };
    pile(76, 86, RED, '#ffc2b0'); pile(202, 86, ORANGE, '#ffe0a8'); pile(326, 86, '#79b843', '#d6f0a0');
    pile(76, 190, YELLOW, '#fff3bd'); pile(326, 190, '#8b5fa8', '#d9bfe8');
    for (let i = 0; i < 5; i++) flower(c, 158 + i * 22, 160 + (i % 2) * 18, 22, [PINK, CREAM, RED][i % 3]);
    poly(c, [160, 182, 244, 182, 232, 224, 172, 224], BLUE);
  }),
  'shopsign-bread': shopSign('#9fd3c8', '#8a4c2a', (c) => { loaf(c, 128, 146, 2.5); }),
  'shopsign-toy': shopSign('#f5b52e', '#c23c30', (c) => { bear(c, 128, 142, 2.05); }),
  'shopsign-flower': shopSign('#ffe39a', '#2f7d50', (c) => { line(c, [128, 130, 128, 222], '#3c8a4b', 15); disc(c, 98, 188, 30, '#5fb254', 13); disc(c, 158, 200, 28, '#5fb254', 12); flower(c, 128, 110, 72, RED); }),
  'shopsign-cup': shopSign('#f08a3c', '#2a4858', (c) => {
    c.strokeStyle = CREAM; c.lineWidth = 16; c.beginPath(); c.arc(182, 140, 27, -1.5, 1.6); c.stroke();
    box(c, 70, 104, 108, 92, CREAM, 20); disc(c, 124, 108, 54, '#ffffff', 15); disc(c, 124, 109, 43, '#7a4526', 10);
    box(c, 54, 198, 142, 14, CREAM, 7);
    for (const x of [100, 124, 148]) line(c, [x, 88, x + 8, 74, x - 4, 62, x + 5, 48], '#fff7e6', 9);
  }),
  'clock': tile((c) => {
    box(c, 0, 0, 256, 256, '#8a5f1e');
    disc(c, 128, 128, 127, '#ffc63d'); disc(c, 128, 128, 112, '#b17a1c'); disc(c, 128, 128, 107, '#fffaf0');
    c.save(); c.translate(128, 128);
    for (let i = 0; i < 12; i++) { box(c, i % 3 ? -5 : -8, -98, i % 3 ? 10 : 16, i % 3 ? 20 : 32, i % 3 ? '#59727c' : '#2a4858', 3); c.rotate(Math.PI / 6); }
    c.rotate(-0.96); box(c, -9, -62, 18, 76, '#2a4858', 8); c.rotate(0.96 + 0.96); box(c, -6.5, -88, 13, 106, RED, 6);
    c.restore();
    disc(c, 128, 128, 15, '#2a4858'); disc(c, 128, 128, 7, '#ffc63d');
  }),
  'deck-planks': tile((c) => {
    const rnd = random(61);
    for (let i = 0; i < 10; i++) { const v = 0.88 + rnd() * 0.12; box(c, 0, i * 25.6, 256, 26, `rgb(${222 * v},${184 * v},${134 * v})`); box(c, 0, i * 25.6 + 23, 256, 3, '#a9784a'); box(c, 40 + rnd() * 170, i * 25.6, 3, 24, '#a9784a'); }
    deckShade(c);
  }),
  'deck-pavers': tile((c) => {
    const rnd = random(67);
    box(c, 0, 0, 256, 256, '#a7a18f');
    for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const v = 0.93 + rnd() * 0.07, k = (r + i) & 1; box(c, i * 42.7 + 1.5, r * 42.7 + 1.5, 39.7, 39.7, k ? `rgb(${226 * v},${217 * v},${196 * v})` : `rgb(${206 * v},${198 * v},${180 * v})`, 3); }
    deckShade(c);
  }),
  'deck-garden': tile((c) => {
    const rnd = random(71);
    for (let i = 0; i < 8; i++) box(c, i * 32, 0, 33, 256, i & 1 ? '#7cc25d' : '#8dcd68');
    c.strokeStyle = '#c4a873'; c.lineWidth = 48; c.beginPath(); c.moveTo(128, 262); c.bezierCurveTo(128, 180, 50, 170, 96, 104); c.bezierCurveTo(124, 64, 190, 90, 262, 62); c.stroke();
    c.strokeStyle = '#f2dfb2'; c.lineWidth = 38; c.stroke();
    for (const [x, y, r] of [[40, 46, 26], [84, 34, 18], [214, 22, 17], [220, 128, 27], [30, 214, 24], [74, 232, 17]]) shrub(c, x, y, r);
    disc(c, 184, 190, 46, '#8a5a38'); disc(c, 184, 188, 41, '#4f9a4b');
    for (let i = 0; i < 13; i++) flower(c, 184 + Math.cos(i * 2.4) * (8 + i * 2.2), 188 + Math.sin(i * 2.4) * (8 + i * 2.2), 14, [RED, '#ffd24d', PINK, CREAM][i % 4]);
    for (let i = 0; i < 18; i++) disc(c, rnd() * 256, rnd() * 256, 3, '#fff6cf');
    deckShade(c);
  }),
  'deck-pool': tile((c) => {
    box(c, 0, 0, 256, 256, '#ecdcb8');
    for (let i = 0; i < 9; i++) { line(c, [0, i * 32, 256, i * 32], '#d2be94', 3); line(c, [i * 32, 0, i * 32, 256], '#d2be94', 3); }
    box(c, 24, 32, 158, 194, '#fffaf0', 44); box(c, 34, 42, 138, 174, '#2f9cc9', 36); box(c, 40, 52, 126, 158, '#5cc4e6', 32);
    for (const [x, y] of [[62, 84], [104, 118], [66, 160], [112, 186], [122, 78]]) { c.strokeStyle = '#d6f5fd'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 14, 3.5, 5.9); c.stroke(); }
    disc(c, 126, 146, 21, RED); disc(c, 126, 146, 10, '#5cc4e6'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; line(c, [126 + Math.cos(a) * 12, 146 + Math.sin(a) * 12, 126 + Math.cos(a) * 19, 146 + Math.sin(a) * 19], CREAM, 8); }
    for (const [y, f] of [[56, RED], [118, YELLOW], [180, GREEN]] as const) { box(c, 198, y, 42, 26, 'rgba(60,40,50,.3)', 5); box(c, 194, y - 4, 42, 24, CREAM, 5); for (const d of [8, 24]) box(c, 194 + d, y - 4, 8, 24, f); }
    deckShade(c);
  }),
  'deck-helipad': tile((c) => {
    box(c, 0, 0, 256, 256, '#8c98a0');
    for (let i = 1; i < 4; i++) { line(c, [0, i * 64, 256, i * 64], '#76838c', 3); line(c, [i * 64, 0, i * 64, 256], '#76838c', 3); }
    disc(c, 128, 128, 112, '#fff3d9'); disc(c, 128, 128, 100, '#e4513f'); disc(c, 128, 128, 82, '#fff3d9');
    poly(c, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i & 1 ? 30 : 68; return [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]; }).flat(), YELLOW);
    for (const [x, y] of [[18, 18], [238, 18], [18, 238], [238, 238]]) disc(c, x, y, 9, '#ffe9a3');
  }),
  'solar': tile((c) => {
    box(c, 0, 0, 256, 256, '#e8eef0');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) glass(c, 10 + i * 60, 10 + r * 60, 54, 54, '#1f4f86', '#4f93c8');
  }),
  'skylight': tile((c) => {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) glass(c, i * 64, r * 85.4, 64, 86, '#4c9cbc', '#c4f0f6');
    for (let i = 0; i <= 4; i++) box(c, i * 64 - 6, 0, 12, 256, '#fffaf0');
    for (let i = 0; i <= 3; i++) box(c, 0, i * 85.4 - 6, 256, 12, '#fffaf0');
    for (const [x, y] of [[34, 212], [96, 224], [164, 208], [222, 222]]) { c.globalAlpha = 0.5; disc(c, x, y, 22, '#5fb254'); c.globalAlpha = 1; }
  }),
  'fan': tile((c) => {
    box(c, 0, 0, 256, 256, '#d4dade'); box(c, 0, 0, 256, 14, '#ffffff'); box(c, 0, 0, 14, 256, '#ffffff'); box(c, 0, 240, 256, 16, '#9aa6ae');
    disc(c, 128, 128, 100, '#6b7982'); disc(c, 128, 134, 90, '#38464f');
    c.save(); c.translate(128, 128); for (let i = 0; i < 5; i++) { c.rotate(1.2566); disc(c, 44, 8, 40, '#aeb9c2', 18); } c.restore();
    disc(c, 128, 128, 20, '#e8eef0');
  }),
  'planks': tile((c) => {
    const rnd = random(83);
    for (let i = 0; i < 8; i++) { const v = 218 + rnd() * 37; box(c, i * 32, 0, 33, 256, grey(v)); box(c, i * 32, 0, 5, 256, '#ffffff'); box(c, i * 32 + 28, 0, 5, 256, grey(150)); }
    for (const y of [36, 206]) { box(c, 0, y, 256, 16, grey(128)); box(c, 0, y, 256, 5, grey(186)); }
  }),
} satisfies Record<string, TilePainter>;
