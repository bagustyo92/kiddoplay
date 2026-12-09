import type { ChapterId, FriendId } from './types';

export interface MazeHatDef {
  id: string;
  chapterId: ChapterId;
  friendId: FriendId;
  accentColor: string;
  softBg: string;
}

export const MAZE_HATS: readonly MazeHatDef[] = [
  {
    id: 'carrot-crown',
    chapterId: 1,
    friendId: 'pip-bunny',
    accentColor: '#FF8A3D',
    softBg: '#E9FAD9',
  },
  {
    id: 'honey-beret',
    chapterId: 2,
    friendId: 'barnaby-bear',
    accentColor: '#F5A623',
    softBg: '#FFF3D1',
  },
  {
    id: 'bubble-tiara',
    chapterId: 3,
    friendId: 'lulu-whale',
    accentColor: '#2EC4E6',
    softBg: '#DEF8FF',
  },
  {
    id: 'chef-toque',
    chapterId: 4,
    friendId: 'mochi-cat',
    accentColor: '#FF5E9C',
    softBg: '#FFE8F3',
  },
  {
    id: 'pom-beanie',
    chapterId: 5,
    friendId: 'pingu-penguin',
    accentColor: '#4A90E2',
    softBg: '#E8F4FF',
  },
  {
    id: 'star-wizard',
    chapterId: 6,
    friendId: 'bubo-owl',
    accentColor: '#9B6BFF',
    softBg: '#EFE9FF',
  },
  {
    id: 'rainbow-halo',
    chapterId: 7,
    friendId: 'draco-rainbow',
    accentColor: '#FF6FB5',
    softBg: '#FFF0FA',
  },
  {
    id: 'astro-helmet',
    chapterId: 8,
    friendId: 'bip-robot',
    accentColor: '#38BDF8',
    softBg: '#E3F2FF',
  },
];

export const ALL_MAZE_HAT_IDS: readonly string[] = MAZE_HATS.map((h) => h.id);

export function getMazeHatDef(hatId: string): MazeHatDef | null {
  return MAZE_HATS.find((h) => h.id === hatId) ?? null;
}

export function renderMazeHatSvg(hatId: string): string {
  switch (hatId) {
    case 'carrot-crown':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <ellipse cx="40" cy="54" rx="31" ry="10" fill="#F4C95D" stroke="#B7791F" stroke-width="3.2"/>
        <path d="M18 52 Q21 26 40 26 Q59 26 62 52 Z" fill="#FDE08D" stroke="#B7791F" stroke-width="3.2"/>
        <path d="M20 46 Q40 52 60 46" fill="none" stroke="#52C472" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M44 35 L58 29 L53 41 Z" fill="#FF7A2F" stroke="#C04A0D" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M56 29 L62 23 M57 31 L65 29" stroke="#3FA34D" stroke-width="2.8" stroke-linecap="round"/>
      </svg>`;
    case 'honey-beret':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M20 56 Q22 32 40 32 Q58 32 60 56" fill="none" stroke="#5A3921" stroke-width="5" stroke-linecap="round"/>
        <path d="M30 34 Q24 18 20 15" fill="none" stroke="#5A3921" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M50 34 Q56 18 60 15" fill="none" stroke="#5A3921" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="19" cy="14" r="7.5" fill="#FFD93D" stroke="#C98600" stroke-width="2.6"/>
        <circle cx="61" cy="14" r="7.5" fill="#FFD93D" stroke="#C98600" stroke-width="2.6"/>
        <ellipse cx="40" cy="40" rx="16" ry="11" fill="#FFD93D" stroke="#B7791F" stroke-width="3"/>
        <path d="M31 32 V49 M40 29 V51 M49 32 V49" stroke="#5A3921" stroke-width="3.2"/>
      </svg>`;
    case 'bubble-tiara':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M14 54 L22 28 L33 42 L40 20 L47 42 L58 28 L66 54 Z" fill="#6AE3FF" stroke="#1886B4" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="40" cy="20" r="6" fill="#FFFDF5" stroke="#1886B4" stroke-width="2.4"/>
        <circle cx="22" cy="28" r="4.5" fill="#FFFDF5" stroke="#1886B4" stroke-width="2.2"/>
        <circle cx="58" cy="28" r="4.5" fill="#FFFDF5" stroke="#1886B4" stroke-width="2.2"/>
        <path d="M40 34 L42.5 41 L50 41 L44 45.5 L46 52 L40 48 L34 52 L36 45.5 L30 41 L37.5 41 Z" fill="#FF7EB6" stroke="#C43272" stroke-width="2"/>
      </svg>`;
    case 'chef-toque':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="26" cy="30" r="14" fill="#FFFFFF" stroke="#D97AA6" stroke-width="3"/>
        <circle cx="40" cy="24" r="16" fill="#FFFFFF" stroke="#D97AA6" stroke-width="3"/>
        <circle cx="54" cy="30" r="14" fill="#FFFFFF" stroke="#D97AA6" stroke-width="3"/>
        <rect x="20" y="34" width="40" height="24" rx="5" fill="#FFFFFF" stroke="#D97AA6" stroke-width="3"/>
        <rect x="20" y="48" width="40" height="8" rx="3" fill="#FF85B3"/>
        <circle cx="52" cy="21" r="6.5" fill="#FF3B5C" stroke="#B81D3A" stroke-width="2.4"/>
        <path d="M52 15 Q56 9 62 11" fill="none" stroke="#3FA34D" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case 'pom-beanie':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="17" r="9" fill="#FFFFFF" stroke="#2C6BB5" stroke-width="2.8"/>
        <path d="M16 54 Q18 22 40 22 Q62 22 64 54 Z" fill="#5CA9FF" stroke="#2C6BB5" stroke-width="3.2"/>
        <path d="M19 41 Q40 36 61 41" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-dasharray="6 5"/>
        <rect x="13" y="48" width="54" height="12" rx="6" fill="#FF6B8A" stroke="#C43558" stroke-width="3"/>
      </svg>`;
    case 'star-wizard':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <ellipse cx="40" cy="56" rx="31" ry="9" fill="#6F42C1" stroke="#3F1E84" stroke-width="3.2"/>
        <path d="M18 54 L38 14 Q41 10 44 16 L62 54 Z" fill="#8B5CF6" stroke="#3F1E84" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M22 49 Q40 53 58 49" fill="none" stroke="#FFD93D" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M40 26 L42.5 32 L49 33 L44 37.5 L45.5 44 L40 40.5 L34.5 44 L36 37.5 L31 33 L37.5 32 Z" fill="#FFF380"/>
      </svg>`;
    case 'rainbow-halo':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M16 50 A24 24 0 0 1 64 50" fill="none" stroke="#FF5E7E" stroke-width="7" stroke-linecap="round"/>
        <path d="M22 50 A18 18 0 0 1 58 50" fill="none" stroke="#FFD93D" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M28 50 A12 12 0 0 1 52 50" fill="none" stroke="#4ADE80" stroke-width="6" stroke-linecap="round"/>
        <path d="M34 50 A6 6 0 0 1 46 50" fill="none" stroke="#60A5FA" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="18" cy="53" r="8" fill="#FFFFFF" stroke="#B6D4FF" stroke-width="2.4"/>
        <circle cx="27" cy="54" r="7" fill="#FFFFFF" stroke="#B6D4FF" stroke-width="2.4"/>
        <circle cx="62" cy="53" r="8" fill="#FFFFFF" stroke="#B6D4FF" stroke-width="2.4"/>
        <circle cx="53" cy="54" r="7" fill="#FFFFFF" stroke="#B6D4FF" stroke-width="2.4"/>
      </svg>`;
    case 'astro-helmet':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <line x1="40" y1="22" x2="40" y2="11" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="40" cy="10" r="5.5" fill="#FFD93D" stroke="#D98B00" stroke-width="2.2"/>
        <path d="M15 54 A25 25 0 0 1 65 54 Z" fill="#E2E8F0" stroke="#334155" stroke-width="3.2"/>
        <rect x="21" y="34" width="38" height="17" rx="8.5" fill="#38BDF8" stroke="#0369A1" stroke-width="2.8"/>
        <path d="M27 39 H42" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>
        <rect x="13" y="51" width="54" height="8" rx="4" fill="#FF6B6B" stroke="#B91C1C" stroke-width="2.5"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="24" fill="none" stroke="#CBD5E1" stroke-width="4" stroke-dasharray="6 5"/>
      </svg>`;
  }
}

/**
 * Draws the equipped Chapter Reward Hat centered above a hero's head on Canvas 2D.
 * (x, y) is the top-center of the hero's head, r is the hero head radius.
 */
export function drawMazeHatOnCanvas(
  ctx: CanvasRenderingContext2D,
  hatId: string,
  x: number,
  y: number,
  r: number,
  time: number
): void {
  if (!hatId || hatId === 'none') return;
  ctx.save();
  ctx.translate(x, y - r * 0.72);
  const s = r / 20;
  ctx.scale(s, s);
  const bob = Math.sin(time * 5) * 0.8;
  ctx.translate(0, bob);

  switch (hatId) {
    case 'carrot-crown': {
      // Sun hat + mini carrot
      ctx.fillStyle = '#F4C95D';
      ctx.strokeStyle = '#9C6214';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FDE08D';
      ctx.beginPath();
      ctx.arc(0, 3, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#48BB78';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-12, 1);
      ctx.quadraticCurveTo(0, 4, 12, 1);
      ctx.stroke();

      // Mini carrot pinned on side
      ctx.fillStyle = '#FF7A2F';
      ctx.beginPath();
      ctx.moveTo(4, -5);
      ctx.lineTo(15, -9);
      ctx.lineTo(11, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'honey-beret': {
      // Cute bee antennae headband
      ctx.strokeStyle = '#5A3921';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.quadraticCurveTo(-12, -10, -14, -13);
      ctx.moveTo(7, 2);
      ctx.quadraticCurveTo(12, -10, 14, -13);
      ctx.stroke();

      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#B7791F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-14, -13, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(14, -13, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bubble-tiara': {
      ctx.fillStyle = '#6AE3FF';
      ctx.strokeStyle = '#1886B4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-15, 4);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-4, -2);
      ctx.lineTo(0, -14);
      ctx.lineTo(4, -2);
      ctx.lineTo(10, -10);
      ctx.lineTo(15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -14, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF7EB6';
      ctx.beginPath();
      ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'chef-toque': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#D97AA6';
      ctx.lineWidth = 2;
      for (const [cx, cy, cr] of [
        [-8, -9, 7.5],
        [0, -13, 9],
        [8, -9, 7.5],
      ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.roundRect(-12, -6, 24, 11, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF85B3';
      ctx.fillRect(-11, 1, 22, 4);

      ctx.fillStyle = '#FF3B5C';
      ctx.beginPath();
      ctx.arc(7, -14, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pom-beanie': {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2C6BB5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -16, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#5CA9FF';
      ctx.beginPath();
      ctx.arc(0, 2, 15, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF6B8A';
      ctx.strokeStyle = '#C43558';
      ctx.beginPath();
      ctx.roundRect(-17, -1, 34, 7, 3.5);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'star-wizard': {
      ctx.fillStyle = '#6F42C1';
      ctx.strokeStyle = '#3F1E84';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8B5CF6';
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.lineTo(1, -20);
      ctx.lineTo(13, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF380';
      ctx.beginPath();
      ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rainbow-halo': {
      const colors = ['#FF5E7E', '#FFD93D', '#4ADE80', '#60A5FA'];
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 4, 16 - i * 3, Math.PI, 0);
        ctx.stroke();
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-14, 4, 5, 0, Math.PI * 2);
      ctx.arc(14, 4, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'astro-helmet': {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -18);
      ctx.stroke();

      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.arc(0, -19, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, 3, 15, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(-10, -7, 20, 8, 4);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}
