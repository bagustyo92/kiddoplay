import type { BallSkinDef, BallSkinId } from './types';

export const BALL_SKINS: readonly BallSkinDef[] = [
  {
    id: 'rainbow',
    name: 'Rainbow Swirl',
    previewBg: 'linear-gradient(135deg, #FF6B6B, #FFD93D, #6BCB77, #4D96FF, #C77DFF)',
    borderColor: '#FF6B6B',
    sparkleColors: ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF'],
  },
  {
    id: 'watermelon',
    name: 'Juicy Melon',
    previewBg: 'radial-gradient(circle at 35% 35%, #8AE68C, #2ECC71 65%, #1E8449)',
    borderColor: '#1E8449',
    sparkleColors: ['#FF595E', '#6BCB77', '#FFFFFF'],
  },
  {
    id: 'donut',
    name: 'Sprinkle Donut',
    previewBg: 'radial-gradient(circle at 35% 35%, #FF9EBB, #FF6B9D 70%, #F5B971)',
    borderColor: '#D63B7A',
    sparkleColors: ['#FF8FAB', '#FFD93D', '#5AC8FA', '#FFFFFF'],
  },
  {
    id: 'soccer',
    name: 'Soccer Star',
    previewBg: 'radial-gradient(circle at 35% 35%, #FFFFFF, #EDF2F7 65%, #CBD5E0)',
    borderColor: '#2D3748',
    sparkleColors: ['#FFFFFF', '#6BCB77', '#FFD93D'],
  },
  {
    id: 'basketball',
    name: 'Bouncy Hoop',
    previewBg: 'radial-gradient(circle at 35% 35%, #FFB347, #FF7A18 70%, #C84B00)',
    borderColor: '#C84B00',
    sparkleColors: ['#FFB347', '#FFD93D', '#FFFFFF'],
  },
  {
    id: 'dino_egg',
    name: 'Dino Egg',
    previewBg: 'radial-gradient(circle at 35% 35%, #F2FDE4, #C8F7C5 65%, #52C472)',
    borderColor: '#2E9E52',
    sparkleColors: ['#52C472', '#FFD93D', '#A8F0BE'],
  },
  {
    id: 'smiley',
    name: 'Sunny Smiley',
    previewBg: 'radial-gradient(circle at 35% 35%, #FFF699, #FFD93D 70%, #F59E0B)',
    borderColor: '#D98B00',
    sparkleColors: ['#FFD93D', '#FFF3B0', '#FF8FA3'],
  },
  {
    id: 'strawberry',
    name: 'Sweet Berry',
    previewBg: 'radial-gradient(circle at 35% 35%, #FF7B89, #FF4757 70%, #C02935)',
    borderColor: '#C02935',
    sparkleColors: ['#FF6B81', '#FFD93D', '#6BCB77'],
  },
  {
    id: 'galaxy',
    name: 'Starry Marble',
    previewBg: 'radial-gradient(circle at 35% 35%, #9B5DE5, #433D8B 70%, #1E1B4B)',
    borderColor: '#6E35B8',
    sparkleColors: ['#C77DFF', '#7BDFF2', '#FFE66D'],
  },
  {
    id: 'icecream',
    name: 'Ice Cream Swirl',
    previewBg: 'linear-gradient(135deg, #FF9EBB 0%, #FFF3B0 50%, #7BDFF2 100%)',
    borderColor: '#48BFE3',
    sparkleColors: ['#FF9EBB', '#FFF3B0', '#7BDFF2'],
  },
  {
    id: 'frost_crystal',
    name: 'Frost Crystal',
    previewBg: 'radial-gradient(circle at 35% 35%, #FFFFFF, #9CE8FF 60%, #38BDF8)',
    borderColor: '#0284C7',
    sparkleColors: ['#FFFFFF', '#BAE6FD', '#38BDF8'],
  },
  {
    id: 'lava_magma',
    name: 'Lava Magma',
    previewBg: 'radial-gradient(circle at 35% 35%, #FFD93D, #FF5900 55%, #3D1A1A)',
    borderColor: '#D9480F',
    sparkleColors: ['#FFD93D', '#FF7A18', '#FF4500'],
  },
  {
    id: 'froggy',
    name: 'Froggy Hop',
    previewBg: 'radial-gradient(circle at 35% 35%, #A3F7B5, #40C057 68%, #2B8A3E)',
    borderColor: '#2B8A3E',
    sparkleColors: ['#8CE99A', '#FFE066', '#FFFFFF'],
  },
  {
    id: 'lollipop',
    name: 'Swirl Lollipop',
    previewBg: 'conic-gradient(#FF5D8F, #FFFFFF, #5AC8FA, #FFFFFF, #FFD93D, #FFFFFF, #FF5D8F)',
    borderColor: '#E64980',
    sparkleColors: ['#FF5D8F', '#5AC8FA', '#FFD93D', '#FFFFFF'],
  },
  {
    id: 'royal_gold',
    name: 'Royal Crown',
    previewBg: 'radial-gradient(circle at 32% 32%, #FFF7B2, #FFD43B 55%, #D98B00)',
    borderColor: '#B87300',
    sparkleColors: ['#FFE066', '#FFFFFF', '#FF595E'],
  },
  {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    previewBg: 'linear-gradient(135deg, #1E1B4B 0%, #00F5D4 50%, #F15BB5 100%)',
    borderColor: '#00BBF9',
    sparkleColors: ['#00F5D4', '#F15BB5', '#FEE440'],
  },
] as const;

export const ALL_BALL_SKIN_IDS: readonly BallSkinId[] = BALL_SKINS.map((s) => s.id);

export function getBallSkinById(id: string): BallSkinDef {
  return BALL_SKINS.find((s) => s.id === id) ?? BALL_SKINS[0];
}

/**
 * Paints a crisp equirectangular 2:1 texture onto a Canvas2D context for Three.js SphereGeometry
 * (and also reusable for swatch/preview rendering!).
 */
export function paintBallSkinCanvas(canvas: HTMLCanvasElement, skinId: string): void {
  const resolvedId: BallSkinId = getBallSkinById(skinId).id;
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  switch (resolvedId) {
    case 'rainbow': {
      const stripes = ['#FF595E', '#FF9F1C', '#FFD93D', '#6BCB77', '#4D96FF', '#9B5DE5'];
      const bandH = h / stripes.length;
      for (let i = 0; i < stripes.length; i++) {
        ctx.fillStyle = stripes[i];
        ctx.fillRect(0, i * bandH, w, bandH + 2);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = h * 0.045;
      for (let x = -w; x < w * 2; x += w / 4) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.8, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 8; i++) {
        drawTinyStar(ctx, (i + 0.5) * (w / 8), h * (i % 2 === 0 ? 0.32 : 0.68), h * 0.055);
      }
      break;
    }

    case 'watermelon': {
      ctx.fillStyle = '#4CD964';
      ctx.fillRect(0, 0, w, h);
      const cols = 10;
      const colW = w / cols;
      ctx.fillStyle = '#197D3A';
      for (let i = 0; i < cols; i++) {
        const cx = (i + 0.5) * colW;
        ctx.beginPath();
        ctx.moveTo(cx - colW * 0.18, 0);
        for (let y = 0; y <= h; y += h / 8) {
          const zig = ((y / (h / 8)) % 2 === 0 ? 1 : -1) * colW * 0.09;
          ctx.lineTo(cx - colW * 0.18 + zig, y);
        }
        for (let y = h; y >= 0; y -= h / 8) {
          const zig = ((y / (h / 8)) % 2 === 0 ? 1 : -1) * colW * 0.09;
          ctx.lineTo(cx + colW * 0.18 + zig, y);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#E8FCEB';
      ctx.fillRect(0, h * 0.41, w, h * 0.18);
      ctx.fillStyle = '#FF5C77';
      ctx.fillRect(0, h * 0.44, w, h * 0.12);
      ctx.fillStyle = '#2B2D42';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.ellipse((i + 0.5) * (w / 12), h * 0.5, w * 0.01, h * 0.028, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'donut': {
      ctx.fillStyle = '#F5C17A';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FF7EB6';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.6);
      for (let i = 12; i >= 0; i--) {
        const x = (i / 12) * w;
        const drip = i % 2 === 0 ? h * 0.56 : h * 0.72;
        ctx.quadraticCurveTo(x + w / 24, drip, x, h * 0.62);
      }
      ctx.closePath();
      ctx.fill();
      const sprinkleColors = ['#FFD93D', '#5AC8FA', '#6BCB77', '#FFFFFF', '#9B5DE5'];
      for (let i = 0; i < 42; i++) {
        const sx = (((i * 73) % 97) / 97) * w;
        const sy = (((i * 41) % 52) / 100) * h + h * 0.06;
        const angle = (i * 0.9) % Math.PI;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
        ctx.beginPath();
        ctx.roundRect(-w * 0.018, -h * 0.014, w * 0.036, h * 0.028, h * 0.014);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'soccer': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      const cols = 6;
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = ((c + (r % 2) * 0.5) / cols) * w;
          const cy = ((r + 0.5) / rows) * h;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#233240' : '#4D96FF';
          if (r === 1 || c % 2 === 0) {
            drawPolygon(ctx, cx, cy, h * 0.11, 5);
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = '#233240';
      for (let c = 0; c < 6; c++) {
        drawPolygon(ctx, (c + 0.5) * (w / 6), h * 0.5, h * 0.095, 5);
        ctx.fill();
      }
      break;
    }

    case 'basketball': {
      ctx.fillStyle = '#FF8C24';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(180, 70, 0, 0.22)';
      for (let y = 8; y < h; y += 16) {
        for (let x = 8; x < w; x += 16) {
          ctx.beginPath();
          ctx.arc(x + ((y / 16) % 2) * 8, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = h * 0.035;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const x = (i + 0.5) * (w / 4);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(w * 0.25, h * 0.5, h * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.5, h * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'dino_egg': {
      ctx.fillStyle = '#EBFCE0';
      ctx.fillRect(0, 0, w, h);
      const spots: Array<[number, number, number, string]> = [
        [0.12, 0.28, 0.09, '#52C472'],
        [0.32, 0.62, 0.11, '#2ECC71'],
        [0.52, 0.32, 0.1, '#52C472'],
        [0.72, 0.66, 0.095, '#3BB273'],
        [0.88, 0.34, 0.105, '#2ECC71'],
        [0.22, 0.48, 0.06, '#FFD93D'],
        [0.64, 0.44, 0.065, '#FFD93D'],
        [0.42, 0.24, 0.055, '#7BDFF2'],
        [0.82, 0.54, 0.055, '#FF9EBB'],
        [0.08, 0.72, 0.07, '#52C472'],
        [0.48, 0.76, 0.08, '#52C472'],
      ];
      for (const [fx, fy, fr, col] of spots) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(fx * w, fy * h, fr * h * 1.15, fr * h * 0.9, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'smiley': {
      ctx.fillStyle = '#FFD93D';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFE875';
      ctx.fillRect(0, 0, w, h * 0.24);
      ctx.fillRect(0, h * 0.76, w, h * 0.24);
      for (const cx of [w * 0.25, w * 0.75]) {
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.09, h * 0.56, w * 0.03, h * 0.036, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + w * 0.09, h * 0.56, w * 0.03, h * 0.036, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#233240';
        ctx.beginPath();
        ctx.arc(cx - w * 0.055, h * 0.44, h * 0.05, 0, Math.PI * 2);
        ctx.arc(cx + w * 0.055, h * 0.44, h * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - w * 0.048, h * 0.42, h * 0.018, 0, Math.PI * 2);
        ctx.arc(cx + w * 0.062, h * 0.42, h * 0.018, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#233240';
        ctx.lineWidth = h * 0.035;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, h * 0.51, h * 0.11, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      break;
    }

    case 'strawberry': {
      ctx.fillStyle = '#FF4D6D';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#4CD964';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.22);
      for (let i = 10; i >= 0; i--) {
        const x = (i / 10) * w;
        const y = i % 2 === 0 ? h * 0.16 : h * 0.32;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE66D';
      for (let row = 0; row < 4; row++) {
        const y = h * (0.36 + row * 0.16);
        const count = 10;
        for (let c = 0; c < count; c++) {
          const x = ((c + (row % 2) * 0.5) / count) * w;
          ctx.beginPath();
          ctx.ellipse(x, y, w * 0.011, h * 0.025, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'galaxy': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#2B1F5C');
      grad.addColorStop(0.35, '#6C3CE9');
      grad.addColorStop(0.65, '#3A86FF');
      grad.addColorStop(1, '#2B1F5C');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 140, 220, 0.45)';
      ctx.lineWidth = h * 0.11;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.35);
      ctx.bezierCurveTo(w * 0.33, h * 0.1, w * 0.66, h * 0.85, w, h * 0.35);
      ctx.stroke();
      for (let i = 0; i < 36; i++) {
        const sx = (((i * 89) % 100) / 100) * w;
        const sy = (((i * 53) % 86) / 100) * h + h * 0.07;
        ctx.fillStyle = i % 3 === 0 ? '#FFE66D' : i % 3 === 1 ? '#7BDFF2' : '#FFFFFF';
        if (i % 4 === 0) {
          drawTinyStar(ctx, sx, sy, h * 0.045);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, h * 0.016, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'frost_crystal': {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#E0F7FF');
      grad.addColorStop(0.5, '#7DD3FC');
      grad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Icy crystal facets & snow stars
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = h * 0.025;
      for (let i = 0; i < 8; i++) {
        const cx = (i + 0.5) * (w / 8);
        const cy = h * (i % 2 === 0 ? 0.38 : 0.62);
        const r = h * 0.12;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(ang) * r, cy - Math.sin(ang) * r);
          ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.arc(((i + 0.3) / 16) * w, h * (0.2 + ((i * 37) % 60) / 100), h * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'lava_magma': {
      ctx.fillStyle = '#331C24';
      ctx.fillRect(0, 0, w, h);
      // Glowing magma rivers crisscrossing dark volcanic rock
      ctx.strokeStyle = '#FF5500';
      ctx.lineWidth = h * 0.095;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = (i / 4) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + w * 0.08, h * 0.35, x - w * 0.08, h * 0.65, x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h * 0.48);
      ctx.bezierCurveTo(w * 0.25, h * 0.32, w * 0.75, h * 0.68, w, h * 0.48);
      ctx.stroke();

      ctx.strokeStyle = '#FFD93D';
      ctx.lineWidth = h * 0.036;
      for (let i = 0; i < 5; i++) {
        const x = (i / 4) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + w * 0.08, h * 0.35, x - w * 0.08, h * 0.65, x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h * 0.48);
      ctx.bezierCurveTo(w * 0.25, h * 0.32, w * 0.75, h * 0.68, w, h * 0.48);
      ctx.stroke();
      break;
    }

    case 'froggy': {
      ctx.fillStyle = '#51CF66';
      ctx.fillRect(0, 0, w, h);
      // Cream belly band at bottom
      ctx.fillStyle = '#D8F5A2';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
      // Two cute froggy faces
      for (const cx of [w * 0.25, w * 0.75]) {
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.ellipse(cx - w * 0.09, h * 0.56, w * 0.03, h * 0.035, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + w * 0.09, h * 0.56, w * 0.03, h * 0.035, 0, 0, Math.PI * 2);
        ctx.fill();
        // Big white frog eyes
        for (const s of [-1, 1]) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx + s * w * 0.06, h * 0.38, h * 0.09, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(cx + s * w * 0.06, h * 0.38, h * 0.045, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx + s * w * 0.06 + h * 0.015, h * 0.365, h * 0.016, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#1B5E20';
        ctx.lineWidth = h * 0.032;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, h * 0.52, h * 0.12, 0.22, Math.PI - 0.22);
        ctx.stroke();
      }
      break;
    }

    case 'lollipop': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      const candy = ['#FF5D8F', '#FFFFFF', '#4CC9F0', '#FFFFFF', '#FFD93D', '#FFFFFF', '#72EFDD', '#FFFFFF'];
      const stripeW = w / 12;
      for (let i = -8; i < 20; i++) {
        ctx.fillStyle = candy[((i % candy.length) + candy.length) % candy.length];
        ctx.beginPath();
        ctx.moveTo(i * stripeW, 0);
        ctx.lineTo((i + 1) * stripeW, 0);
        ctx.lineTo((i + 4) * stripeW, h);
        ctx.lineTo((i + 3) * stripeW, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'royal_gold': {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FFF3B0');
      grad.addColorStop(0.5, '#FFD43B');
      grad.addColorStop(1, '#E09F00');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Crimson royal belt with jewel gems
      ctx.fillStyle = '#C92A3E';
      ctx.fillRect(0, h * 0.4, w, h * 0.2);
      ctx.strokeStyle = '#FFF7CC';
      ctx.lineWidth = h * 0.025;
      ctx.strokeRect(0, h * 0.4, w, h * 0.2);
      const jewels = ['#4D96FF', '#6BCB77', '#FF7EB6', '#FFFFFF'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = jewels[i % jewels.length];
        drawPolygon(ctx, (i + 0.5) * (w / 8), h * 0.5, h * 0.06, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 8; i++) {
        drawTinyStar(ctx, (i + 0.5) * (w / 8), h * (i % 2 === 0 ? 0.22 : 0.78), h * 0.05);
      }
      break;
    }

    case 'cyber_neon': {
      ctx.fillStyle = '#141236';
      ctx.fillRect(0, 0, w, h);
      // Neon grid lines
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.35)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += w / 12) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += h / 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Hot neon equator bands
      ctx.fillStyle = '#00F5D4';
      ctx.fillRect(0, h * 0.34, w, h * 0.07);
      ctx.fillStyle = '#F15BB5';
      ctx.fillRect(0, h * 0.46, w, h * 0.08);
      ctx.fillStyle = '#FEE440';
      ctx.fillRect(0, h * 0.59, w, h * 0.07);
      break;
    }

    case 'icecream':
    default: {
      const colors = ['#FF9EBB', '#FFF5C0', '#7BDFF2', '#B5F2C6'];
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        const x0 = (i / 8) * w;
        const x1 = ((i + 1) / 8) * w;
        ctx.moveTo(x0, 0);
        ctx.lineTo(x1, 0);
        ctx.bezierCurveTo(x1 + w * 0.12, h * 0.35, x1 - w * 0.12, h * 0.65, x1, h);
        ctx.lineTo(x0, h);
        ctx.bezierCurveTo(x0 - w * 0.12, h * 0.65, x0 + w * 0.12, h * 0.35, x0, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.arc(((i + 0.5) / 16) * w, h * (0.25 + (i % 3) * 0.25), h * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

function drawTinyStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number
): void {
  const innerR = outerR * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = (i * Math.PI * 2) / sides - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
