import * as THREE from 'three';
import type {
  TurboCarShape,
  TurboDriverId,
  TurboPaintDef,
  TurboWorldTheme,
} from './types';

export interface ArtResourceTracker {
  trackGeo<T extends THREE.BufferGeometry>(g: T): T;
  trackMat<T extends THREE.Material>(m: T): T;
  trackTex<T extends THREE.Texture>(t: T): T;
  trackInstanced<T extends THREE.InstancedMesh>(m: T): T;
}

export function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(
  tracker: ArtResourceTracker,
  canvas: HTMLCanvasElement,
  opts?: { repeat?: boolean; anisotropy?: number }
): THREE.CanvasTexture {
  const tex = tracker.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  if (opts?.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  if (opts?.anisotropy) {
    tex.anisotropy = opts.anisotropy;
  }
  return tex;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRivets(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  radius = 3.2
): void {
  for (const [x, y] of points) {
    ctx.fillStyle = 'rgba(20, 26, 36, 0.35)';
    ctx.beginPath();
    ctx.arc(x + 1, y + 1.2, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(130, 145, 165, 0.7)';
    ctx.beginPath();
    ctx.arc(x + 0.4, y + 0.4, radius * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------------------------------- Kart Textures ---------------------------------- */

export function createKartLiveryTexture(
  tracker: ArtResourceTracker,
  paint: TurboPaintDef,
  shape: TurboCarShape
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, paint.body);
    grad.addColorStop(0.55, paint.body);
    grad.addColorStop(1, paint.trim);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const sheen = ctx.createLinearGradient(0, 0, 256, 256);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.65, 'rgba(0,0,0,0.04)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);

    if (shape === 'fire_truck') {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(0, 110, 256, 28);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 104, 256, 6);
      ctx.fillRect(0, 138, 256, 6);
      ctx.fillStyle = 'rgba(225, 232, 242, 0.34)';
      ctx.fillRect(0, 198, 256, 58);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (let x = 8; x < 256; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 210);
        ctx.lineTo(x + 8, 222);
        ctx.moveTo(x + 12, 234);
        ctx.lineTo(x + 4, 246);
        ctx.stroke();
      }
      drawRivets(ctx, [
        [18, 24], [86, 24], [170, 24], [238, 24],
        [18, 190], [128, 190], [238, 190],
      ]);
    } else if (shape === 'police') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 92, 256, 68);
      ctx.fillStyle = paint.trim;
      ctx.fillRect(0, 86, 256, 7);
      ctx.fillRect(0, 159, 256, 7);
      const sq = 16;
      for (let x = 0; x < 256; x += sq) {
        ctx.fillStyle = (x / sq) % 2 === 0 ? '#1C2230' : '#FFFFFF';
        ctx.fillRect(x, 144, sq, 15);
      }
      ctx.fillStyle = '#FFC72C';
      ctx.fillRect(0, 97, 256, 6);
    } else if (shape === 'van') {
      ctx.fillStyle = '#FFF9F0';
      ctx.fillRect(0, 0, 256, 98);
      ctx.fillStyle = paint.accent;
      for (let x = 0; x <= 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x, 102, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF9F0';
      ctx.fillRect(0, 0, 256, 92);
      const spColors = ['#FF5A8A', '#FFD23F', '#4DDB7A', '#3FA9FF', '#B388FF'];
      for (let i = 0; i < 24; i++) {
        ctx.save();
        const sx = 14 + seeded(i * 5.7) * 228;
        const sy = 12 + seeded(i * 9.3) * 70;
        ctx.translate(sx, sy);
        ctx.rotate(seeded(i * 13.1) * Math.PI);
        ctx.fillStyle = spColors[i % spColors.length];
        ctx.beginPath();
        ctx.roundRect(-6, -2.4, 12, 4.8, 2.4);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = paint.accent;
      ctx.fillRect(0, 174, 256, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 168, 256, 5);
      ctx.fillRect(0, 197, 256, 5);
    } else if (shape === 'rocket') {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(102, 0, 20, 256);
      ctx.fillRect(134, 0, 20, 256);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(96, 0, 4, 256);
      ctx.fillRect(156, 0, 4, 256);
      ctx.strokeStyle = 'rgba(18, 24, 38, 0.34)';
      ctx.lineWidth = 3;
      for (const y of [58, 128, 198]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20, 26, 42, 0.55)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.roundRect(22, 146 + i * 11, 52, 5, 2.5);
        ctx.roundRect(182, 146 + i * 11, 52, 5, 2.5);
        ctx.fill();
      }
      drawRivets(ctx, [
        [16, 48], [64, 48], [192, 48], [240, 48],
        [16, 118], [64, 118], [192, 118], [240, 118],
        [16, 208], [64, 208], [192, 208], [240, 208],
      ]);
    } else if (shape === 'monster') {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(98, 0, 24, 256);
      ctx.fillRect(134, 0, 24, 256);
      ctx.fillStyle = paint.trim;
      ctx.fillRect(92, 0, 6, 256);
      ctx.fillRect(158, 0, 6, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(10 + i * 24, 210);
        ctx.lineTo(26 + i * 24, 165);
        ctx.lineTo(38 + i * 24, 165);
        ctx.lineTo(22 + i * 24, 210);
        ctx.closePath();
        ctx.fill();
      }
      drawRivets(ctx, [
        [20, 22], [80, 22], [176, 22], [236, 22],
        [20, 236], [80, 236], [176, 236], [236, 236],
      ]);
    } else {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(96, 0, 24, 256);
      ctx.fillRect(136, 0, 24, 256);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(89, 0, 5, 256);
      ctx.fillRect(162, 0, 5, 256);
      ctx.fillStyle = 'rgba(24, 28, 38, 0.36)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.roundRect(24, 56 + i * 16, 46, 7, 3.5);
        ctx.roundRect(186, 56 + i * 16, 46, 7, 3.5);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(18, 22, 32, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, 240, 240);
      drawRivets(ctx, [
        [20, 20], [236, 20], [20, 236], [236, 236],
      ]);
    }
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

function drawRoundel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  label: string,
  ringColor: string,
  crowned: boolean
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(radius / 82, radius / 82);
  const disc = (r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(82, '#22262B');
  disc(74, crowned ? '#FFF5D0' : '#FFFFFF');
  ctx.strokeStyle = crowned ? '#E59A00' : ringColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 63, 0, Math.PI * 2);
  ctx.stroke();

  if (crowned) {
    ctx.fillStyle = '#FFB800';
    ctx.strokeStyle = '#7A4200';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const [x, y] of [[-44, 28], [-52, -24], [-22, -4], [0, -40], [22, -4], [52, -24], [44, 28]]) {
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    disc(9, '#D93832');
  } else {
    ctx.fillStyle = '#1E232B';
    ctx.font = '700 108px Fredoka, "Arial Rounded MT Bold", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 7);
  }
  ctx.restore();
}

/** Racing number decal; a crowned roundel marks a boss and the start gantry. */
export function createNumberRoundelTexture(
  tracker: ArtResourceTracker,
  label: string,
  ringColor: string,
  crowned = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(192, 192);
  if (ctx) drawRoundel(ctx, 96, 96, 90, label, ringColor, crowned);
  return toTex(tracker, c, { anisotropy: 4 });
}

const REAR_PX = 176;

/**
 * Painted tail of a kart, the side the player looks at for the whole race.
 * `width` and `height` are the panel size in world units.
 */
export function createRearPanelTexture(
  tracker: ArtResourceTracker,
  shape: TurboCarShape,
  paint: TurboPaintDef,
  label: string,
  crowned: boolean,
  width: number,
  height: number
): THREE.CanvasTexture {
  const w = Math.round(width * REAR_PX);
  const h = Math.round(height * REAR_PX);
  const [c, ctx] = makeCanvas(w, h);
  if (ctx) {
    const cx = w / 2;
    let roundelY = h / 2;
    let roundelR = Math.min(h * 0.42, 52);
    ctx.fillStyle = paint.body;
    ctx.fillRect(0, 0, w, h);

    const seam = (x: number, y: number, sw: number, sh: number, r: number) => {
      ctx.strokeStyle = 'rgba(20, 24, 34, 0.42)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, sw, sh, r);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, sw, sh, r);
      ctx.stroke();
    };
    const chrome = (x: number, y: number, cw: number, ch: number) => {
      ctx.fillStyle = '#2A303B';
      ctx.beginPath();
      ctx.roundRect(x - 2, y - 2, cw + 4, ch + 4, ch / 2 + 2);
      ctx.fill();
      ctx.fillStyle = '#E8EDF5';
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, ch / 2);
      ctx.fill();
    };

    if (shape === 'fire_truck') {
      const band = h * 0.36;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, h - band, w, band);
      ctx.clip();
      ctx.fillStyle = '#FFD23F';
      ctx.fillRect(0, h - band, w, band);
      ctx.strokeStyle = paint.trim;
      ctx.lineWidth = 17;
      for (let i = -1; i < 9; i++) {
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + side * i * 36, h - band - 8);
          ctx.lineTo(cx + side * (i * 36 + band + 16), h + 8);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, h - band - 6, w, 6);
      for (const x of [34, w - 34 - 62]) {
        ctx.fillStyle = '#B9C3D2';
        ctx.fillRect(x, 14, 62, h - band - 30);
        ctx.fillStyle = 'rgba(30, 38, 52, 0.4)';
        for (let y = 20; y < h - band - 18; y += 9) ctx.fillRect(x, y, 62, 3);
        seam(x, 14, 62, h - band - 30, 4);
      }
      roundelY = h * 0.42;
      roundelR = 46;
    } else if (shape === 'monster') {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(cx - 74, 0, 24, h);
      ctx.fillRect(cx + 50, 0, 24, h);
      seam(12, 8, w - 24, h - 16, 10);
      chrome(56, h * 0.3, 16, 34);
      chrome(w - 72, h * 0.3, 16, 34);
      drawRivets(ctx, [[24, 20], [w - 24, 20], [24, h - 20], [w - 24, h - 20]], 4);
      roundelR = h * 0.44;
    } else if (shape === 'police') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, h * 0.42, w, h * 0.3);
      const sq = h * 0.1;
      for (let i = 0; i * sq < w; i++) {
        ctx.fillStyle = '#1C2230';
        ctx.fillRect(i * sq, h * (i % 2 ? 0.62 : 0.52), sq, sq);
      }
      ctx.fillStyle = '#FFC72C';
      ctx.fillRect(0, h * 0.42, w, 5);
      ctx.fillRect(0, h * 0.72, w, 5);
      seam(46, 8, w - 92, h - 20, 12);
      roundelR = h * 0.4;
    } else if (shape === 'van') {
      ctx.fillStyle = '#FFF9F0';
      ctx.beginPath();
      ctx.roundRect(14, 40, w - 28, h - 54, 16);
      ctx.fill();
      const sprinkles = ['#FF5A8A', '#FFB02E', '#2FBF71', '#2F9CE8', '#9B6BFF'];
      for (let i = 0; i < 26; i++) {
        ctx.save();
        ctx.translate(28 + seeded(i * 5.7) * (w - 56), 74 + seeded(i * 9.3) * (h - 104));
        ctx.rotate(seeded(i * 13.1) * Math.PI);
        ctx.fillStyle = sprinkles[i % sprinkles.length];
        ctx.beginPath();
        ctx.roundRect(-10, -3.6, 20, 7.2, 3.6);
        ctx.fill();
        ctx.restore();
      }
      seam(14, 40, (w - 28) / 2, h - 54, 12);
      seam(w / 2, 40, (w - 28) / 2, h - 54, 12);
      const scallop = w / 8;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#FFFFFF' : paint.trim;
        ctx.beginPath();
        ctx.rect(i * scallop, 0, scallop + 1, 34);
        ctx.arc((i + 0.5) * scallop, 34, scallop / 2, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(40, 20, 34, 0.16)';
      ctx.fillRect(0, 28, w, 6);
      roundelY = h * 0.6;
      roundelR = 54;
    } else {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(cx - 40, 0, 32, h);
      ctx.fillRect(cx + 8, 0, 32, h);
      ctx.fillStyle = 'rgba(20, 24, 34, 0.5)';
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.roundRect(cx + side * 72 - 15, 12 + i * 11, 30, 5, 2.5);
          ctx.fill();
        }
      }
      roundelR = h * 0.4;
    }
    drawRoundel(ctx, cx, roundelY, roundelR, label, paint.trim, crowned);
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createPoliceStarCrestTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(160, 160);
  if (ctx) {
    ctx.clearRect(0, 0, 160, 160);
    ctx.fillStyle = '#1D3557';
    ctx.beginPath();
    ctx.arc(80, 80, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFC72C';
    ctx.lineWidth = 6;
    ctx.stroke();

    drawStar(ctx, 80, 80, 50, 22, 5);
    ctx.fillStyle = '#FFC72C';
    ctx.fill();
    ctx.strokeStyle = '#7A4B00';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(80, 80, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createRadiatorGrilleTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const chrome = ctx.createLinearGradient(0, 0, 0, 128);
    chrome.addColorStop(0, '#F4F7FC');
    chrome.addColorStop(0.5, '#BCC6D6');
    chrome.addColorStop(1, '#7D899C');
    ctx.fillStyle = chrome;
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 120, 18);
    ctx.fill();

    ctx.fillStyle = '#1B202A';
    ctx.beginPath();
    ctx.roundRect(18, 18, 220, 92, 10);
    ctx.fill();

    for (let y = 28; y <= 98; y += 16) {
      const bar = ctx.createLinearGradient(0, y, 0, y + 8);
      bar.addColorStop(0, '#F5F8FD');
      bar.addColorStop(1, '#7A8699');
      ctx.fillStyle = bar;
      ctx.beginPath();
      ctx.roundRect(24, y, 208, 7, 3.5);
      ctx.fill();
    }

    ctx.fillStyle = '#D93832';
    ctx.beginPath();
    ctx.arc(128, 64, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRivets(ctx, [
      [14, 14], [242, 14], [14, 114], [242, 114],
    ], 3.5);
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createWindshieldTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#4FA3DB');
    grad.addColorStop(0.28, '#87D3F8');
    grad.addColorStop(0.75, '#C4EEFF');
    grad.addColorStop(1, '#6BB6E3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    ctx.fillStyle = 'rgba(28, 66, 112, 0.32)';
    ctx.fillRect(0, 0, 256, 22);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(84, 0);
    ctx.lineTo(44, 128);
    ctx.lineTo(2, 128);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(96, 0);
    ctx.lineTo(114, 0);
    ctx.lineTo(74, 128);
    ctx.lineTo(56, 128);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(25, 42, 64, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
  }
  return toTex(tracker, c);
}

export function createWaffleConeTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = '#E8AE5B';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#B87729';
    ctx.lineWidth = 4;
    for (let i = -128; i < 256; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 128);
      ctx.lineTo(i + 128, 0);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 232, 178, 0.4)';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i + 3, 0);
      ctx.lineTo(i + 131, 128);
      ctx.stroke();
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createAwningTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64);
  if (ctx) {
    const stripes = 8;
    const sw = 128 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, Math.ceil(sw), 64);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 52, 128, 12);
  }
  return toTex(tracker, c);
}

export function createTireTreadTexture(
  tracker: ArtResourceTracker,
  chunky: boolean
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  if (ctx) {
    ctx.fillStyle = '#252932';
    ctx.fillRect(0, 0, 128, 256);
    const step = chunky ? 32 : 24;
    for (let y = 0; y < 256; y += step) {
      ctx.fillStyle = '#343A47';
      ctx.beginPath();
      ctx.moveTo(6, y + 3);
      ctx.lineTo(56, y + 10);
      ctx.lineTo(56, y + step - 6);
      ctx.lineTo(6, y + step - 12);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(122, y + 3);
      ctx.lineTo(72, y + 10);
      ctx.lineTo(72, y + step - 6);
      ctx.lineTo(122, y + step - 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#15181E';
      ctx.fillRect(58, y, 12, step);
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createDashboardDialTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = '#1E2430';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF4';
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2A313E';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.78 + (i / 8) * Math.PI * 1.44;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34);
      ctx.lineTo(64 + Math.cos(a) * 45, 64 + Math.sin(a) * 45);
      ctx.stroke();
    }
    ctx.strokeStyle = '#D93832';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(94, 42);
    ctx.stroke();
    ctx.fillStyle = '#FFC72C';
    ctx.beginPath();
    ctx.arc(64, 64, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTex(tracker, c);
}

/* ---------------------------------- Driver Faces ---------------------------------- */

/** Wraps the head sphere; the face is centred on u = 0.5, which the head mesh turns to +Z. */
export function createAnimalFaceTexture(
  tracker: ArtResourceTracker,
  driverId: TurboDriverId
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const palettes: Record<
      TurboDriverId,
      { base: string; cheek: string; muzzle: string; accent: string; nose: string }
    > = {
      dino: { base: '#55C95A', cheek: '#FF9898', muzzle: '#9EE88B', accent: '#3DA344', nose: '#2A6E2F' },
      bunny: { base: '#FFF6F8', cheek: '#FFB0CF', muzzle: '#FFFFFF', accent: '#F2DCE2', nose: '#FF7EA8' },
      fox: { base: '#F57F2D', cheek: '#FFB47A', muzzle: '#FFF6EA', accent: '#D45C15', nose: '#242228' },
      bear: { base: '#AD6B3B', cheek: '#E8917B', muzzle: '#F0CFA3', accent: '#854B22', nose: '#2D1E16' },
      panda: { base: '#FAFBFD', cheek: '#FFA8C0', muzzle: '#FFFFFF', accent: '#22262E', nose: '#22262E' },
      cat: { base: '#FFCA82', cheek: '#FF9EB5', muzzle: '#FFF4E0', accent: '#E08B3C', nose: '#FF7D99' },
    };
    const p = palettes[driverId];

    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 128);

    const shade = ctx.createLinearGradient(0, 0, 0, 128);
    shade.addColorStop(0, 'rgba(255,255,255,0.22)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(30,20,10,0.16)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 128);

    if (driverId === 'fox') {
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.ellipse(128, 86, 46, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (driverId === 'cat') {
      ctx.fillStyle = p.accent;
      for (const ox of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.roundRect(124 + ox, 22, 8, 22, 4);
        ctx.fill();
      }
      for (const x of [0, 226]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.roundRect(x, 34 + i * 17, 30, 8, 4);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#6E4622';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(128 + s * 22, 74);
        ctx.lineTo(128 + s * 46, 70);
        ctx.moveTo(128 + s * 22, 80);
        ctx.lineTo(128 + s * 46, 83);
        ctx.stroke();
      }
    } else if (driverId === 'dino') {
      ctx.fillStyle = p.accent;
      for (const [dx, dy, r] of [
        [24, 58, 7], [44, 72, 5], [212, 62, 6], [234, 76, 5], [128, 32, 5],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (driverId === 'panda') {
      ctx.fillStyle = '#22262E';
      ctx.save();
      ctx.translate(105, 62);
      ctx.rotate(-0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(151, 62);
      ctx.rotate(0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (driverId === 'bear') {
      ctx.fillStyle = p.muzzle;
      ctx.beginPath();
      ctx.ellipse(128, 78, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = p.cheek;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(92, 76, 11, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(164, 76, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (const ex of [107, 149]) {
      if (driverId === 'panda') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, 61, 10.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1B2029';
      ctx.beginPath();
      ctx.arc(ex, 61, 8.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 2.8, 57.6, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 3.0, 64.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = p.nose;
    ctx.beginPath();
    ctx.ellipse(128, 73, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2A2226';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(121, 81, 7, 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(135, 81, 7, 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

/* ---------------------------------- Track, World & Prop Textures ---------------------------------- */

export function createCraftedRoadTexture(
  tracker: ArtResourceTracker,
  theme: TurboWorldTheme
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    ctx.fillStyle = theme.roadColor;
    ctx.fillRect(0, 0, 512, 512);

    if (theme.id === 'beach') {
      for (let y = 0; y < 512; y += 32) {
        const shade = seeded(y * 0.37);
        ctx.fillStyle =
          shade > 0.5
            ? `rgba(255, 240, 210, ${(0.04 + (shade - 0.5) * 0.14).toFixed(3)})`
            : `rgba(62, 32, 10, ${(0.04 + (0.5 - shade) * 0.16).toFixed(3)})`;
        ctx.fillRect(0, y, 512, 30);

        ctx.strokeStyle = 'rgba(72, 38, 14, 0.14)';
        ctx.lineWidth = 1.6;
        for (let g = 0; g < 3; g++) {
          const gy = y + 6 + g * 8 + (seeded(y + g * 19) - 0.5) * 3;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(170, gy + 2, 340, gy - 2, 512, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(54, 28, 10, 0.42)';
        ctx.fillRect(0, y + 30, 512, 2.5);
        const joinX = 96 + Math.floor(seeded(y * 1.91) * 320);
        ctx.fillRect(joinX, y, 2, 30);
        ctx.fillStyle = 'rgba(42, 24, 12, 0.48)';
        for (const nx of [46, joinX - 10, joinX + 10, 466]) {
          ctx.beginPath();
          ctx.arc(nx, y + 8, 2.2, 0, Math.PI * 2);
          ctx.arc(nx, y + 22, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const sandL = ctx.createLinearGradient(24, 0, 96, 0);
      sandL.addColorStop(0, 'rgba(255, 232, 175, 0.34)');
      sandL.addColorStop(1, 'rgba(255, 232, 175, 0)');
      ctx.fillStyle = sandL;
      ctx.fillRect(24, 0, 72, 512);
      const sandR = ctx.createLinearGradient(488, 0, 416, 0);
      sandR.addColorStop(0, 'rgba(255, 232, 175, 0.34)');
      sandR.addColorStop(1, 'rgba(255, 232, 175, 0)');
      ctx.fillStyle = sandR;
      ctx.fillRect(416, 0, 72, 512);
    } else if (theme.id === 'candy') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(0, y, 512, 32);
      }
      ctx.strokeStyle = 'rgba(255, 224, 244, 0.14)';
      ctx.lineWidth = 2;
      for (let i = -512; i < 1024; i += 48) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 512, 512);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(54, 20, 56, 0.14)';
      ctx.fillRect(120, 0, 76, 512);
      ctx.fillRect(316, 0, 76, 512);
    } else if (theme.id === 'neon') {
      for (let i = 0; i < 650; i++) {
        const sx = seeded(i * 3.17) * 512;
        const sy = seeded(i * 7.91) * 512;
        ctx.fillStyle =
          i % 3 === 0 ? 'rgba(130, 170, 255, 0.08)' : 'rgba(12, 8, 36, 0.14)';
        ctx.fillRect(sx, sy, 3, 5);
      }
      const laneGlow = ctx.createLinearGradient(0, 0, 512, 0);
      laneGlow.addColorStop(0.08, 'rgba(255, 77, 216, 0.25)');
      laneGlow.addColorStop(0.22, 'rgba(92, 242, 255, 0.06)');
      laneGlow.addColorStop(0.5, 'rgba(92, 242, 255, 0.14)');
      laneGlow.addColorStop(0.78, 'rgba(92, 242, 255, 0.06)');
      laneGlow.addColorStop(0.92, 'rgba(255, 77, 216, 0.25)');
      ctx.fillStyle = laneGlow;
      ctx.fillRect(28, 0, 456, 512);
    } else {
      for (let i = 0; i < 1400; i++) {
        const ax = seeded(i * 2.71) * 512;
        const ay = seeded(i * 6.13) * 512;
        const bright = seeded(i * 11.4);
        ctx.fillStyle =
          bright > 0.52
            ? `rgba(255, 252, 240, ${(0.03 + (bright - 0.5) * 0.09).toFixed(3)})`
            : `rgba(22, 25, 34, ${(0.04 + (0.52 - bright) * 0.12).toFixed(3)})`;
        const sz = bright > 0.8 ? 3 : 2;
        ctx.fillRect(ax, ay, sz, sz);
      }
      for (const cx of [146, 206, 306, 366]) {
        const wear = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
        wear.addColorStop(0, 'rgba(26, 30, 42, 0)');
        wear.addColorStop(0.5, 'rgba(26, 30, 42, 0.22)');
        wear.addColorStop(1, 'rgba(26, 30, 42, 0)');
        ctx.fillStyle = wear;
        ctx.fillRect(cx - 24, 0, 48, 512);
      }
    }

    ctx.fillStyle = theme.roadEdge;
    ctx.fillRect(0, 0, 24, 512);
    ctx.fillRect(488, 0, 24, 512);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillRect(27, 0, 7, 512);
    ctx.fillRect(478, 0, 7, 512);

    ctx.fillStyle = theme.roadStripe;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.roundRect(247, 36, 18, 160, 6);
    ctx.roundRect(247, 292, 18, 160, 6);
    ctx.fill();

    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.roundRect(142, 62, 10, 108, 4);
    ctx.roundRect(142, 318, 10, 108, 4);
    ctx.roundRect(360, 62, 10, 108, 4);
    ctx.roundRect(360, 318, 10, 108, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createCraftedCurbTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 128);
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = colorB;
    ctx.fillRect(0, 64, 64, 64);

    const bevel = ctx.createLinearGradient(0, 0, 64, 0);
    bevel.addColorStop(0, 'rgba(0,0,0,0.12)');
    bevel.addColorStop(0.2, 'rgba(255,255,255,0.12)');
    bevel.addColorStop(0.8, 'rgba(255,255,255,0.12)');
    bevel.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = bevel;
    ctx.fillRect(0, 0, 64, 128);

    ctx.fillStyle = 'rgba(18, 22, 32, 0.24)';
    ctx.fillRect(0, 62, 64, 2);
    ctx.fillRect(0, 126, 64, 2);
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createCraftedGroundTexture(
  tracker: ArtResourceTracker,
  theme: TurboWorldTheme
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    const kind = theme.sceneryKind;
    if (kind === 'neon') {
      ctx.fillStyle = '#181444';
      ctx.fillRect(0, 0, 512, 512);

      const nebulae: Array<[number, number, number, string]> = [
        [120, 140, 175, 'rgba(102, 56, 206, 0.32)'],
        [370, 340, 190, 'rgba(54, 180, 232, 0.24)'],
        [380, 110, 150, 'rgba(220, 70, 185, 0.22)'],
        [110, 390, 160, 'rgba(92, 66, 210, 0.26)'],
      ];
      for (const [nx, ny, nr, col] of nebulae) {
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            const g = ctx.createRadialGradient(nx + ox, ny + oy, 10, nx + ox, ny + oy, nr);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(24, 20, 68, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 512, 512);
          }
        }
      }

      ctx.strokeStyle = 'rgba(148, 224, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(256, 256, 170, 0.2, 2.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 256, 98, 3.1, 5.2);
      ctx.stroke();

      for (let i = 0; i < 95; i++) {
        const sx = seeded(i * 5.3 + 2) * 512;
        const sy = seeded(i * 9.7 + 5) * 512;
        const sr = 1.2 + seeded(i * 13.1) * 2.4;
        ctx.fillStyle =
          i % 5 === 0
            ? '#FFE17D'
            : i % 3 === 0
              ? '#80F6FF'
              : 'rgba(255, 250, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'beach') {
      ctx.fillStyle = '#26BCC7';
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 16; i++) {
        const bx = seeded(i * 4.7) * 512;
        const by = seeded(i * 8.3) * 512;
        const br = 45 + seeded(i * 12.1) * 75;
        const col = i % 2 === 0 ? 'rgba(92, 234, 232, 0.26)' : 'rgba(18, 138, 168, 0.22)';
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            const g = ctx.createRadialGradient(bx + ox, by + oy, 6, bx + ox, by + oy, br);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(38, 188, 199, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx + ox, by + oy, br, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.lineCap = 'round';
      for (let row = 0; row < 8; row++) {
        const y = row * 64 + 28;
        ctx.strokeStyle = row % 2 === 0 ? 'rgba(255, 255, 255, 0.36)' : 'rgba(202, 252, 255, 0.28)';
        ctx.lineWidth = row % 2 === 0 ? 5 : 3.5;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 32) {
          const wy = y + Math.sin((x / 512) * Math.PI * 4 + row * 1.3) * 8;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 255, 240, 0.55)';
      for (let i = 0; i < 28; i++) {
        const sx = seeded(i * 6.3) * 490 + 10;
        const sy = seeded(i * 11.7) * 490 + 10;
        ctx.beginPath();
        ctx.roundRect(sx, sy, 14 + seeded(i * 2.1) * 14, 3.5, 2);
        ctx.fill();
      }
    } else if (kind === 'candy') {
      ctx.fillStyle = '#FF9CCB';
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 18; i++) {
        const cx = seeded(i * 6.1) * 512;
        const cy = seeded(i * 9.9) * 512;
        const cr = 50 + seeded(i * 14.3) * 85;
        const col =
          i % 3 === 0
            ? 'rgba(150, 226, 255, 0.4)'
            : i % 3 === 1
              ? 'rgba(255, 214, 236, 0.5)'
              : 'rgba(255, 110, 184, 0.36)';
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            const g = ctx.createRadialGradient(cx + ox, cy + oy, 8, cx + ox, cy + oy, cr);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(255, 156, 203, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx + ox, cy + oy, cr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let row = 0; row < 4; row++) {
        const y = row * 128 + 64;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 32) {
          const wy = y + Math.sin((x / 512) * Math.PI * 2 + row * 1.5) * 22;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      const spCols = ['#FF5AA5', '#FFD23F', '#5CF2FF', '#A47CFF', '#FFFFFF'];
      for (let i = 0; i < 60; i++) {
        ctx.save();
        ctx.translate(seeded(i * 7.1) * 500 + 6, seeded(i * 13.7) * 500 + 6);
        ctx.rotate(seeded(i * 19.3) * Math.PI);
        ctx.fillStyle = spCols[i % spCols.length];
        ctx.beginPath();
        ctx.roundRect(-7, -2.6, 14, 5.2, 2.6);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#7ED25B';
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 24; i++) {
        const gx = seeded(i * 4.31) * 512;
        const gy = seeded(i * 8.77) * 512;
        const gr = 55 + seeded(i * 13.19) * 95;
        const col =
          i % 3 === 0
            ? 'rgba(154, 224, 98, 0.42)'
            : i % 3 === 1
              ? 'rgba(92, 179, 68, 0.36)'
              : 'rgba(195, 232, 114, 0.28)';
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            const g = ctx.createRadialGradient(gx + ox, gy + oy, 10, gx + ox, gy + oy, gr);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(126, 210, 91, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(gx + ox, gy + oy, gr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      for (let i = 0; i < 90; i++) {
        const tx = seeded(i * 3.7 + 11) * 496 + 8;
        const ty = seeded(i * 9.1 + 7) * 496 + 8;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(65, 146, 46, 0.44)' : 'rgba(176, 236, 112, 0.46)';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 4, ty - 10);
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 1, ty - 12);
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 5, ty - 9);
        ctx.stroke();
      }

      const flCols = ['#FFFDF4', '#FFE159', '#FFB0C8'];
      for (let i = 0; i < 36; i++) {
        const fx = seeded(i * 11.3 + 4) * 492 + 10;
        const fy = seeded(i * 17.9 + 9) * 492 + 10;
        ctx.fillStyle = flCols[i % flCols.length];
        ctx.beginPath();
        ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F5A623';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createWoodBarkTexture(
  tracker: ArtResourceTracker,
  baseHex = '#8C5934',
  darkHex = '#623A1E'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const x = seeded(i * 7.3) * 124 + 2;
      const y = seeded(i * 11.9) * 90;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (seeded(i * 3.1) - 0.5) * 10, y + 20, x, y + 36);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 224, 182, 0.15)';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(seeded(i * 5.1) * 116, seeded(i * 9.7) * 110, 5, 22);
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createFoliageTexture(
  tracker: ArtResourceTracker,
  lightHex: string,
  baseHex: string,
  shadeHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, lightHex);
    grad.addColorStop(0.55, baseHex);
    grad.addColorStop(1, shadeHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    for (let i = 0; i < 34; i++) {
      const lx = seeded(i * 5.7) * 128;
      const ly = seeded(i * 9.3) * 128;
      const lr = 7 + seeded(i * 13.7) * 10;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255, 250, 180, 0.22)'
          : i % 3 === 1
            ? 'rgba(28, 86, 30, 0.16)'
            : 'rgba(180, 245, 130, 0.18)';
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createBalloonGoreTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string,
  accentHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const gores = 12;
    const gw = 256 / gores;
    for (let i = 0; i < gores; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * gw, 0, Math.ceil(gw) + 1, 128);
      ctx.fillStyle = 'rgba(20, 24, 38, 0.14)';
      ctx.fillRect(i * gw, 0, 2, 128);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 50, 256, 26);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 54, 256, 18);
    ctx.fillStyle = '#FFFFFF';
    for (let x = 8; x < 256; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 56);
      ctx.lineTo(x + 7, 63);
      ctx.lineTo(x, 70);
      ctx.lineTo(x - 7, 63);
      ctx.closePath();
      ctx.fill();
    }
  }
  return toTex(tracker, c);
}

export function createWickerTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = '#C48A4E';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        const alt = ((x + y) / 16) % 2 === 0;
        ctx.fillStyle = alt ? '#D9A366' : '#9B6532';
        ctx.fillRect(x + 1, y + 1, 14, 14);
        ctx.strokeStyle = 'rgba(72, 42, 16, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 14, 14);
      }
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createUmbrellaTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string,
  repeat = 1
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  if (ctx) {
    const panels = 8;
    const pw = 256 / panels;
    for (let i = 0; i < panels; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * pw, 0, Math.ceil(pw) + 1, 64);
    }
    ctx.fillStyle = '#FFFDF4';
    ctx.fillRect(0, 54, 256, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, 52, 256, 2);
  }
  const tex = toTex(tracker, c, { repeat: true });
  tex.repeat.set(repeat, 1);
  return tex;
}

export function createCraftedCoinFaceTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(192, 192);
  if (ctx) {
    const bg = ctx.createRadialGradient(78, 72, 12, 96, 96, 96);
    bg.addColorStop(0, '#FFF6B8');
    bg.addColorStop(0.35, '#FFD93D');
    bg.addColorStop(0.82, '#F2A918');
    bg.addColorStop(1, '#B86E00');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 192, 192);

    ctx.strokeStyle = '#9E5C00';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(96, 96, 84, 0, Math.PI * 2);
    ctx.stroke();

    const dish = ctx.createRadialGradient(108, 108, 10, 96, 96, 74);
    dish.addColorStop(0, '#FFE46B');
    dish.addColorStop(0.75, '#F0A415');
    dish.addColorStop(1, '#C47704');
    ctx.fillStyle = dish;
    ctx.beginPath();
    ctx.arc(96, 96, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF4B8';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(96 + Math.cos(a) * 64, 96 + Math.sin(a) * 64, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawStar(ctx, 99, 100, 48, 22, 5);
    ctx.fillStyle = 'rgba(130, 68, 0, 0.55)';
    ctx.fill();

    drawStar(ctx, 96, 96, 48, 22, 5);
    const starGrad = ctx.createLinearGradient(56, 48, 136, 144);
    starGrad.addColorStop(0, '#FFFCE0');
    starGrad.addColorStop(0.5, '#FFE05C');
    starGrad.addColorStop(1, '#E5960A');
    ctx.fillStyle = starGrad;
    ctx.fill();
    ctx.strokeStyle = '#9E5C00';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(96, 96, 76, -Math.PI * 0.82, -Math.PI * 0.45);
    ctx.stroke();
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createCoinMilledRimTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 32);
  if (ctx) {
    ctx.fillStyle = '#F2A918';
    ctx.fillRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = '#FFE46B';
      ctx.fillRect(x, 0, 4, 32);
      ctx.fillStyle = '#A86200';
      ctx.fillRect(x + 4, 0, 2, 32);
    }
  }
  return toTex(tracker, c, { repeat: true });
}

export function createGantryBannerTexture(
  tracker: ArtResourceTracker,
  accentHex: string,
  isFinish: boolean
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  if (ctx) {
    ctx.fillStyle = isFinish ? '#1C2230' : accentHex;
    ctx.fillRect(0, 0, 512, 128);

    if (isFinish) {
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 32; col++) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#FFFFFF' : '#1C2230';
          ctx.fillRect(col * 16, r * 32, 16, 32);
        }
      }
    } else {
      for (let x = 0; x < 512; x += 16) {
        const even = (x / 16) % 2 === 0;
        ctx.fillStyle = even ? '#FFFFFF' : '#1E232E';
        ctx.fillRect(x, 0, 16, 16);
        ctx.fillStyle = even ? '#1E232E' : '#FFFFFF';
        ctx.fillRect(x, 112, 16, 16);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 22, 512, 10);
      ctx.fillRect(0, 96, 512, 10);

      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = (r + col) % 2 === 0 ? '#FFFFFF' : '#1C2230';
          ctx.fillRect(14 + col * 18, 28 + r * 18, 18, 18);
          ctx.fillRect(444 + col * 18, 28 + r * 18, 18, 18);
        }
      }

      for (const rx of [126, 386]) {
        ctx.fillStyle = '#1E232E';
        ctx.beginPath();
        ctx.arc(rx, 64, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(rx, 64, 29, 0, Math.PI * 2);
        ctx.fill();
        drawStar(ctx, rx, 64, 18, 8, 5);
        ctx.fillStyle = '#FFC72C';
        ctx.fill();
        ctx.strokeStyle = '#7A4B00';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.strokeStyle = '#FFF7D6';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const ox of [-56, -34, 34, 56]) {
        const dir = ox < 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(256 + ox - dir * 10, 44);
        ctx.lineTo(256 + ox + dir * 10, 64);
        ctx.lineTo(256 + ox - dir * 10, 84);
        ctx.stroke();
      }
    }
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createCraftedRampTexture(
  tracker: ArtResourceTracker,
  theme: TurboWorldTheme
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(192, 256);
  if (ctx) {
    ctx.fillStyle = theme.rampColor;
    ctx.fillRect(0, 0, 192, 256);

    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y + 30, 192, 2);
    }
    ctx.fillStyle = '#2B3140';
    ctx.fillRect(0, 0, 16, 256);
    ctx.fillRect(176, 0, 16, 256);
    drawRivets(ctx, [
      [8, 24], [8, 88], [8, 152], [8, 216],
      [184, 24], [184, 88], [184, 152], [184, 216],
    ], 3);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const y = 78 + i * 74;
      ctx.strokeStyle = 'rgba(30, 18, 10, 0.28)';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(32, y + 4);
      ctx.lineTo(96, y - 38 + 4);
      ctx.lineTo(160, y + 4);
      ctx.stroke();

      ctx.strokeStyle = theme.rampStripe;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(96, y - 38);
      ctx.lineTo(160, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(42, y - 3);
      ctx.lineTo(96, y - 36);
      ctx.lineTo(150, y - 3);
      ctx.stroke();
    }

    const sq = 16;
    for (let x = 16; x < 176; x += sq) {
      ctx.fillStyle = ((x - 16) / sq) % 2 === 0 ? '#FFFFFF' : '#22262B';
      ctx.fillRect(x, 0, sq, 18);
    }
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createCraftedBoostTexture(
  tracker: ArtResourceTracker,
  theme: TurboWorldTheme
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(192, 256);
  if (ctx) {
    ctx.fillStyle = theme.id === 'neon' ? '#171140' : '#242C42';
    ctx.fillRect(0, 0, 192, 256);

    const railGrad = ctx.createLinearGradient(0, 0, 16, 0);
    railGrad.addColorStop(0, '#F0F4FA');
    railGrad.addColorStop(1, '#768399');
    ctx.fillStyle = railGrad;
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(178, 0, 14, 256);

    ctx.fillStyle = theme.boostPadColor;
    ctx.fillRect(14, 0, 8, 256);
    ctx.fillRect(170, 0, 8, 256);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const chevron = (y: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(44, y + 40);
      ctx.lineTo(96, y - 40);
      ctx.lineTo(148, y + 40);
      ctx.stroke();
    };
    // Drawn one tile past each end so the scroll has no seam.
    for (let i = -1; i <= 4; i++) {
      const y = i * 64 + 32;
      const color = i % 2 === 0 ? theme.boostPadColor : '#FFF3B0';
      ctx.globalAlpha = 0.35;
      chevron(y, color, 40);
      ctx.globalAlpha = 1;
      chevron(y, color, 24);
      chevron(y - 5, 'rgba(255, 255, 255, 0.75)', 5);
    }
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createCraftedRoadblockTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    ctx.fillStyle = '#FFD426';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1E222D';
    for (let x = -128; x < 384; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 26, 0);
      ctx.lineTo(x - 36, 128);
      ctx.lineTo(x - 62, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFE866';
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillStyle = '#C99600';
    ctx.fillRect(0, 116, 256, 12);
    drawRivets(ctx, [
      [18, 22], [128, 22], [238, 22],
      [18, 106], [128, 106], [238, 106],
    ], 3.8);
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createCraftedConeTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 128);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#FF8338');
    grad.addColorStop(1, '#E04D12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);

    for (const [y, h] of [[32, 20], [72, 18]]) {
      ctx.fillStyle = '#D5DCE6';
      ctx.fillRect(0, y - 2, 64, h + 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, y, 64, h);
    }
  }
  return toTex(tracker, c);
}

export function createStripeTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 128);
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = colorB;
    ctx.fillRect(0, 64, 64, 64);
  }
  return toTex(tracker, c, { repeat: true });
}

/** Diagonal cushion stripes with stitched seams; wraps in both directions. */
export function createPaddedStripeTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const size = 256;
  const band = 64;
  const [c, ctx] = makeCanvas(size, size);
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, size, size);
    for (let x = -size; x < size * 2; x += band * 2) {
      ctx.fillStyle = colorB;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + band, 0);
      ctx.lineTo(x + band - band * 2, size);
      ctx.lineTo(x - band * 2, size);
      ctx.fill();
    }
    ctx.lineWidth = 3;
    for (let x = -size; x < size * 2; x += band) {
      ctx.strokeStyle = 'rgba(38, 26, 44, 0.28)';
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - band * 2, size);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(38, 26, 44, 0.4)';
      ctx.setLineDash([10, 9]);
      ctx.beginPath();
      ctx.moveTo(x + 9, 0);
      ctx.lineTo(x + 9 - band * 2, size);
      ctx.stroke();
    }
  }
  return toTex(tracker, c, { repeat: true, anisotropy: 4 });
}

export function createHammerPadTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  if (ctx) {
    ctx.fillStyle = '#E63946';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#FFD9B8';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(24, 24, 464, 144);
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFE14D';
    ctx.strokeStyle = '#8F1420';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    for (const [x, r] of [[256, 58], [118, 32], [394, 32]]) {
      drawStar(ctx, x, 100, r, r * 0.5);
      ctx.stroke();
      ctx.fill();
    }
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createCheckeredTexture(
  tracker: ArtResourceTracker,
  cols: number,
  rows: number,
  colorB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, Math.max(64, Math.round((256 * rows) / cols)));
  if (ctx) {
    const cw = c.width / cols;
    const ch = c.height / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#FFFFFF' : colorB;
        ctx.fillRect(col * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
      }
    }
  }
  return toTex(tracker, c, { anisotropy: 4 });
}

export function createLollipopSwirlTexture(
  tracker: ArtResourceTracker,
  colorA: string,
  colorB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = colorB;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 75; i++) {
      const a = i * 0.34;
      const r = i * 0.78;
      if (i === 0) ctx.moveTo(64, 64);
      else ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    ctx.stroke();
  }
  return toTex(tracker, c);
}

/** Banded gas-giant skin; `mist` tints the bands so neighbouring planets differ. */
export function createPlanetTexture(
  tracker: ArtResourceTracker,
  base: string,
  mist: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    const bands: Array<[number, number, string, number]> = [
      [14, 12, mist, 0.6],
      [38, 7, '#FFFFFF', 0.45],
      [54, 18, mist, 0.75],
      [82, 6, '#2A1A66', 0.3],
      [98, 14, mist, 0.55],
    ];
    for (const [y, h, color, alpha] of bands) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 128; x += 8) ctx.lineTo(x, y + Math.sin((x / 128) * Math.PI * 4) * 2.5);
      for (let x = 128; x >= 0; x -= 8) {
        ctx.lineTo(x, y + h + Math.sin((x / 128) * Math.PI * 6) * 2.5);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return toTex(tracker, c);
}

/** Round star with a soft halo; without a sprite, points draw as squares. */
export function createStarTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(32, 32);
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.4, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.55, 'rgba(255, 255, 255, 0.3)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  return toTex(tracker, c);
}

/** Two soft lamp pools thrown on the road ahead of a kart at night. */
export function createHeadlightPoolTexture(tracker: ArtResourceTracker): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 128);
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 64, 128);
    ctx.globalCompositeOperation = 'lighter';
    for (const x of [22, 42]) {
      ctx.save();
      ctx.translate(x, 78);
      ctx.scale(0.36, 1);
      const g = ctx.createRadialGradient(0, 18, 2, 0, 0, 52);
      g.addColorStop(0, 'rgb(255, 226, 150)');
      g.addColorStop(0.5, 'rgb(150, 122, 62)');
      g.addColorStop(1, 'rgb(0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  return toTex(tracker, c);
}

/** Painted light tent that karts and chrome reflect, so sides facing the camera are never unlit. */
export function createReflectionTexture(theme: TurboWorldTheme): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  if (ctx) {
    const neon = theme.id === 'neon';
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, neon ? '#8E7BFF' : '#BFE0F7');
    g.addColorStop(0.44, neon ? '#D7CBFF' : '#FFFFFF');
    g.addColorStop(0.52, neon ? '#6A55C4' : '#B9B4AC');
    g.addColorStop(0.6, neon ? '#3A2C8A' : '#6E6C70');
    g.addColorStop(1, neon ? '#241B5C' : '#4A4A52');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) ctx.fillRect(8 + i * 43, 30, 24, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}
