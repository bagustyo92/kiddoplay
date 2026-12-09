import type { MagicTraceSheet } from '../types';
import { arcPts, cubicPts, joinPts, linePts, pt, quadPts, starPts } from './geom';

/**
 * 24 Shapes & Step-by-Step Trace-to-Draw Sheets (8 basic shapes + 16 multi-stroke drawings).
 * All use Magic Paint Reveal so kids trace -> magically paint -> watch it come alive!
 */
export const DRAWING_SHEETS: readonly MagicTraceSheet[] = [
  // ---- 8 Basic Shapes ----
  {
    id: 'shape-circle',
    category: 'drawings',
    title: 'Happy Circle',
    badge: '⭕',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#38BDF8',
    strokes: [arcPts(0.5, 0.5, 0.3, 0.3, -90, -450, 30)],
    artworkId: 'art-shape-circle',
    sfxVariant: 0,
  },
  {
    id: 'shape-square',
    category: 'drawings',
    title: 'Bouncy Square',
    badge: '🟧',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F97316',
    strokes: [
      joinPts(
        linePts(0.22, 0.22, 0.78, 0.22, 8),
        linePts(0.78, 0.22, 0.78, 0.78, 8),
        linePts(0.78, 0.78, 0.22, 0.78, 8),
        linePts(0.22, 0.78, 0.22, 0.22, 8)
      ),
    ],
    artworkId: 'art-shape-square',
    sfxVariant: 0,
  },
  {
    id: 'shape-triangle',
    category: 'drawings',
    title: 'Sunny Triangle',
    badge: '🔺',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#22C55E',
    strokes: [
      joinPts(
        linePts(0.5, 0.18, 0.82, 0.78, 10),
        linePts(0.82, 0.78, 0.18, 0.78, 10),
        linePts(0.18, 0.78, 0.5, 0.18, 10)
      ),
    ],
    artworkId: 'art-shape-triangle',
    sfxVariant: 2,
  },
  {
    id: 'shape-star',
    category: 'drawings',
    title: 'Magic Star',
    badge: '⭐',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F59E0B',
    strokes: [starPts(0.5, 0.52, 0.34, 0.15)],
    artworkId: 'art-star',
    sfxVariant: 2,
  },
  {
    id: 'shape-heart',
    category: 'drawings',
    title: 'Sweet Heart',
    badge: '❤️',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F43F5E',
    strokes: [
      joinPts(
        cubicPts(pt(0.5, 0.34), pt(0.4, 0.14), pt(0.16, 0.22), pt(0.2, 0.46), 14),
        cubicPts(pt(0.2, 0.46), pt(0.24, 0.64), pt(0.42, 0.76), pt(0.5, 0.84), 12),
        cubicPts(pt(0.5, 0.84), pt(0.58, 0.76), pt(0.76, 0.64), pt(0.8, 0.46), 12),
        cubicPts(pt(0.8, 0.46), pt(0.84, 0.22), pt(0.6, 0.14), pt(0.5, 0.34), 14)
      ),
    ],
    artworkId: 'art-heart',
    sfxVariant: 2,
  },
  {
    id: 'shape-moon',
    category: 'drawings',
    title: 'Sleepy Moon',
    badge: '🌙',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#6366F1',
    strokes: [
      arcPts(0.52, 0.5, 0.3, 0.32, -55, -305, 22),
      arcPts(0.65, 0.5, 0.22, 0.26, 130, 230, 14),
    ],
    artworkId: 'art-moon',
    sfxVariant: 2,
  },
  {
    id: 'shape-diamond',
    category: 'drawings',
    title: 'Sparkle Gem',
    badge: '💎',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#06B6D4',
    strokes: [
      joinPts(
        linePts(0.5, 0.16, 0.8, 0.5, 8),
        linePts(0.8, 0.5, 0.5, 0.84, 8),
        linePts(0.5, 0.84, 0.2, 0.5, 8),
        linePts(0.2, 0.5, 0.5, 0.16, 8)
      ),
    ],
    artworkId: 'art-diamond',
    sfxVariant: 2,
  },
  {
    id: 'shape-cloud',
    category: 'drawings',
    title: 'Fluffy Cloud',
    badge: '☁️',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#60A5FA',
    strokes: [
      joinPts(
        arcPts(0.32, 0.58, 0.15, 0.14, 90, 250, 10),
        arcPts(0.48, 0.44, 0.18, 0.18, 190, 350, 12),
        arcPts(0.68, 0.56, 0.15, 0.16, 270, 90, 10),
        linePts(0.68, 0.72, 0.32, 0.72, 8)
      ),
    ],
    artworkId: 'art-cloud',
    sfxVariant: 3,
  },

  // ---- 16 Step-by-Step Multi-Stroke Drawings ----
  {
    id: 'draw-sun',
    category: 'drawings',
    title: 'Smiling Sun',
    badge: '☀️',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F59E0B',
    strokes: [
      arcPts(0.5, 0.5, 0.21, 0.21, -90, -450, 26),
      linePts(0.5, 0.14, 0.5, 0.24, 4),
      linePts(0.5, 0.76, 0.5, 0.86, 4),
      linePts(0.14, 0.5, 0.24, 0.5, 4),
      linePts(0.76, 0.5, 0.86, 0.5, 4),
    ],
    artworkId: 'art-sun',
    sfxVariant: 2,
  },
  {
    id: 'draw-house',
    category: 'drawings',
    title: 'Cozy House',
    badge: '🏠',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F97316',
    strokes: [
      joinPts(linePts(0.2, 0.48, 0.5, 0.18, 8), linePts(0.5, 0.18, 0.8, 0.48, 8)),
      joinPts(
        linePts(0.26, 0.48, 0.26, 0.82, 7),
        linePts(0.26, 0.82, 0.74, 0.82, 8),
        linePts(0.74, 0.82, 0.74, 0.48, 7)
      ),
      joinPts(
        linePts(0.42, 0.82, 0.42, 0.6, 5),
        linePts(0.42, 0.6, 0.58, 0.6, 4),
        linePts(0.58, 0.6, 0.58, 0.82, 5)
      ),
    ],
    artworkId: 'art-house',
    sfxVariant: 0,
  },
  {
    id: 'draw-fish',
    category: 'drawings',
    title: 'Happy Fish',
    badge: '🐠',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#0EA5E9',
    strokes: [
      arcPts(0.44, 0.5, 0.26, 0.21, -90, -450, 26),
      joinPts(
        linePts(0.7, 0.5, 0.86, 0.34, 6),
        linePts(0.86, 0.34, 0.86, 0.66, 6),
        linePts(0.86, 0.66, 0.7, 0.5, 6)
      ),
    ],
    artworkId: 'art-fish',
    sfxVariant: 3,
  },
  {
    id: 'draw-butterfly',
    category: 'drawings',
    title: 'Butterfly',
    badge: '🦋',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EC4899',
    strokes: [
      linePts(0.5, 0.26, 0.5, 0.76, 8),
      joinPts(
        cubicPts(pt(0.5, 0.44), pt(0.24, 0.16), pt(0.14, 0.44), pt(0.32, 0.56), 14),
        cubicPts(pt(0.32, 0.56), pt(0.18, 0.68), pt(0.32, 0.82), pt(0.5, 0.66), 12)
      ),
      joinPts(
        cubicPts(pt(0.5, 0.44), pt(0.76, 0.16), pt(0.86, 0.44), pt(0.68, 0.56), 14),
        cubicPts(pt(0.68, 0.56), pt(0.82, 0.68), pt(0.68, 0.82), pt(0.5, 0.66), 12)
      ),
    ],
    artworkId: 'art-butterfly',
    sfxVariant: 1,
  },
  {
    id: 'draw-car',
    category: 'drawings',
    title: 'Little Car',
    badge: '🚗',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#10B981',
    strokes: [
      joinPts(
        linePts(0.16, 0.64, 0.16, 0.48, 5),
        linePts(0.16, 0.48, 0.3, 0.48, 5),
        linePts(0.3, 0.48, 0.38, 0.3, 6),
        linePts(0.38, 0.3, 0.64, 0.3, 6),
        linePts(0.64, 0.3, 0.72, 0.48, 6),
        linePts(0.72, 0.48, 0.84, 0.48, 5),
        linePts(0.84, 0.48, 0.84, 0.64, 5),
        linePts(0.84, 0.64, 0.16, 0.64, 8)
      ),
      arcPts(0.32, 0.68, 0.09, 0.09, -90, -450, 14),
      arcPts(0.68, 0.68, 0.09, 0.09, -90, -450, 14),
    ],
    artworkId: 'art-car',
    sfxVariant: 5,
  },
  {
    id: 'draw-rocket',
    category: 'drawings',
    title: 'Space Rocket',
    badge: '🚀',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EF4444',
    strokes: [
      joinPts(
        quadPts(pt(0.5, 0.14), pt(0.34, 0.3), pt(0.36, 0.68), 14),
        linePts(0.36, 0.68, 0.64, 0.68, 6),
        quadPts(pt(0.64, 0.68), pt(0.66, 0.3), pt(0.5, 0.14), 14)
      ),
      joinPts(linePts(0.36, 0.56, 0.22, 0.76, 6), linePts(0.22, 0.76, 0.36, 0.68, 5)),
      joinPts(linePts(0.64, 0.56, 0.78, 0.76, 6), linePts(0.78, 0.76, 0.64, 0.68, 5)),
      arcPts(0.5, 0.44, 0.08, 0.08, -90, -450, 12),
    ],
    artworkId: 'art-rocket',
    sfxVariant: 4,
  },
  {
    id: 'draw-flower',
    category: 'drawings',
    title: 'Daisy Flower',
    badge: '🌸',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F472B6',
    strokes: [
      arcPts(0.5, 0.38, 0.11, 0.11, -90, -450, 16),
      joinPts(
        arcPts(0.5, 0.21, 0.09, 0.09, 160, 380, 10),
        arcPts(0.66, 0.33, 0.09, 0.09, 240, 460, 10),
        arcPts(0.6, 0.51, 0.09, 0.09, 310, 530, 10),
        arcPts(0.4, 0.51, 0.09, 0.09, 30, 250, 10),
        arcPts(0.34, 0.33, 0.09, 0.09, 100, 320, 10)
      ),
      linePts(0.5, 0.52, 0.5, 0.86, 8),
    ],
    artworkId: 'art-flower',
    sfxVariant: 0,
  },
  {
    id: 'draw-icecream',
    category: 'drawings',
    title: 'Ice Cream',
    badge: '🍦',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EC4899',
    strokes: [
      joinPts(
        linePts(0.3, 0.48, 0.5, 0.86, 8),
        linePts(0.5, 0.86, 0.7, 0.48, 8),
        linePts(0.7, 0.48, 0.3, 0.48, 6)
      ),
      arcPts(0.5, 0.46, 0.22, 0.24, 180, 360, 18),
    ],
    artworkId: 'art-icecream',
    sfxVariant: 2,
  },
  {
    id: 'draw-cat',
    category: 'drawings',
    title: 'Cute Kitty',
    badge: '🐱',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#FB923C',
    strokes: [
      arcPts(0.5, 0.56, 0.26, 0.24, -90, -450, 24),
      joinPts(linePts(0.28, 0.42, 0.24, 0.2, 6), linePts(0.24, 0.2, 0.44, 0.34, 6)),
      joinPts(linePts(0.72, 0.42, 0.76, 0.2, 6), linePts(0.76, 0.2, 0.56, 0.34, 6)),
    ],
    artworkId: 'art-cat',
    sfxVariant: 0,
  },
  {
    id: 'draw-boat',
    category: 'drawings',
    title: 'Sailboat',
    badge: '⛵',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#0EA5E9',
    strokes: [
      joinPts(
        linePts(0.18, 0.62, 0.82, 0.62, 8),
        linePts(0.82, 0.62, 0.7, 0.8, 6),
        linePts(0.7, 0.8, 0.3, 0.8, 6),
        linePts(0.3, 0.8, 0.18, 0.62, 6)
      ),
      joinPts(
        linePts(0.48, 0.6, 0.48, 0.18, 8),
        linePts(0.48, 0.18, 0.78, 0.54, 8),
        linePts(0.78, 0.54, 0.48, 0.54, 6)
      ),
    ],
    artworkId: 'art-boat',
    sfxVariant: 3,
  },
  {
    id: 'draw-tree',
    category: 'drawings',
    title: 'Pine Tree',
    badge: '🌲',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#16A34A',
    strokes: [
      joinPts(
        linePts(0.5, 0.16, 0.74, 0.46, 7),
        linePts(0.74, 0.46, 0.26, 0.46, 7),
        linePts(0.26, 0.46, 0.5, 0.16, 7)
      ),
      joinPts(
        linePts(0.34, 0.46, 0.18, 0.72, 7),
        linePts(0.18, 0.72, 0.82, 0.72, 8),
        linePts(0.82, 0.72, 0.66, 0.46, 7)
      ),
      joinPts(
        linePts(0.43, 0.72, 0.43, 0.86, 4),
        linePts(0.43, 0.86, 0.57, 0.86, 4),
        linePts(0.57, 0.86, 0.57, 0.72, 4)
      ),
    ],
    artworkId: 'art-tree',
    sfxVariant: 1,
  },
  {
    id: 'draw-dino',
    category: 'drawings',
    title: 'Baby Dino',
    badge: '🦕',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#22C55E',
    strokes: [
      joinPts(
        arcPts(0.36, 0.28, 0.13, 0.1, 180, 380, 12),
        linePts(0.48, 0.3, 0.48, 0.52, 6),
        quadPts(pt(0.48, 0.52), pt(0.76, 0.48), pt(0.84, 0.74), 12),
        linePts(0.84, 0.74, 0.3, 0.74, 10),
        linePts(0.3, 0.74, 0.24, 0.3, 8)
      ),
      linePts(0.4, 0.74, 0.4, 0.86, 4),
      linePts(0.64, 0.74, 0.64, 0.86, 4),
    ],
    artworkId: 'art-dino',
    sfxVariant: 0,
  },
  {
    id: 'draw-rainbow',
    category: 'drawings',
    title: 'Rainbow Sky',
    badge: '🌈',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EC4899',
    strokes: [
      arcPts(0.5, 0.7, 0.34, 0.36, 180, 360, 20),
      arcPts(0.5, 0.7, 0.25, 0.27, 180, 360, 18),
      arcPts(0.5, 0.7, 0.16, 0.18, 180, 360, 16),
    ],
    artworkId: 'art-rainbow',
    sfxVariant: 2,
  },
  {
    id: 'draw-crown',
    category: 'drawings',
    title: 'Royal Crown',
    badge: '👑',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EAB308',
    strokes: [
      joinPts(
        linePts(0.18, 0.74, 0.18, 0.34, 7),
        linePts(0.18, 0.34, 0.36, 0.54, 6),
        linePts(0.36, 0.54, 0.5, 0.24, 7),
        linePts(0.5, 0.24, 0.64, 0.54, 7),
        linePts(0.64, 0.54, 0.82, 0.34, 6),
        linePts(0.82, 0.34, 0.82, 0.74, 7),
        linePts(0.82, 0.74, 0.18, 0.74, 8)
      ),
    ],
    artworkId: 'art-crown',
    sfxVariant: 2,
  },
  {
    id: 'draw-cupcake',
    category: 'drawings',
    title: 'Cupcake',
    badge: '🧁',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#F472B6',
    strokes: [
      joinPts(
        linePts(0.26, 0.52, 0.34, 0.82, 6),
        linePts(0.34, 0.82, 0.66, 0.82, 6),
        linePts(0.66, 0.82, 0.74, 0.52, 6),
        linePts(0.74, 0.52, 0.26, 0.52, 6)
      ),
      arcPts(0.5, 0.52, 0.24, 0.24, 180, 360, 18),
      arcPts(0.5, 0.23, 0.06, 0.06, -90, -450, 10),
    ],
    artworkId: 'art-cupcake',
    sfxVariant: 2,
  },
  {
    id: 'draw-ladybug',
    category: 'drawings',
    title: 'Ladybug',
    badge: '🐞',
    mode: 'trace',
    revealMode: 'magic-paint',
    accent: '#EF4444',
    strokes: [
      arcPts(0.5, 0.56, 0.25, 0.26, -90, -450, 24),
      arcPts(0.5, 0.31, 0.13, 0.1, 180, 360, 12),
      linePts(0.5, 0.32, 0.5, 0.82, 8),
    ],
    artworkId: 'art-ladybug',
    sfxVariant: 1,
  },
];
