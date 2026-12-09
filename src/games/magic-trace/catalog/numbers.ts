import type { MagicTraceSheet } from '../types';
import { arcPts, cubicPts, joinPts, linePts, pt } from './geom';

/**
 * 10 Canonical Preschool Numbers (0–9) with countable animated celebration objects.
 */
export const NUMBER_SHEETS: readonly MagicTraceSheet[] = [
  {
    id: 'num-0',
    category: 'numbers',
    title: '0 • Magic Hat',
    badge: '0',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#A855F7',
    strokes: [arcPts(0.5, 0.5, 0.25, 0.34, -90, -450, 26)],
    artworkId: 'art-count-0',
    countValue: 0,
    sfxVariant: 2,
  },
  {
    id: 'num-1',
    category: 'numbers',
    title: '1 • One Star',
    badge: '1',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#F59E0B',
    strokes: [linePts(0.52, 0.16, 0.52, 0.84, 12)],
    artworkId: 'art-count-1',
    countValue: 1,
    sfxVariant: 2,
  },
  {
    id: 'num-2',
    category: 'numbers',
    title: '2 • Two Apples',
    badge: '2',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#EF4444',
    strokes: [
      joinPts(
        arcPts(0.49, 0.34, 0.21, 0.18, -165, 25, 16),
        linePts(0.68, 0.42, 0.27, 0.83, 10),
        linePts(0.27, 0.83, 0.74, 0.83, 8)
      ),
    ],
    artworkId: 'art-count-2',
    countValue: 2,
    sfxVariant: 0,
  },
  {
    id: 'num-3',
    category: 'numbers',
    title: '3 • Three Flowers',
    badge: '3',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#EC4899',
    strokes: [
      joinPts(
        arcPts(0.48, 0.33, 0.2, 0.17, -155, 85, 16),
        arcPts(0.49, 0.67, 0.22, 0.17, -85, 155, 16)
      ),
    ],
    artworkId: 'art-count-3',
    countValue: 3,
    sfxVariant: 1,
  },
  {
    id: 'num-4',
    category: 'numbers',
    title: '4 • Four Fish',
    badge: '4',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#0EA5E9',
    strokes: [
      joinPts(linePts(0.6, 0.16, 0.24, 0.6, 8), linePts(0.24, 0.6, 0.76, 0.6, 8)),
      linePts(0.6, 0.16, 0.6, 0.84, 10),
    ],
    artworkId: 'art-count-4',
    countValue: 4,
    sfxVariant: 3,
  },
  {
    id: 'num-5',
    category: 'numbers',
    title: '5 • Five Hearts',
    badge: '5',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#F43F5E',
    strokes: [
      joinPts(
        linePts(0.34, 0.18, 0.31, 0.46, 6),
        arcPts(0.49, 0.64, 0.21, 0.2, -135, 145, 18)
      ),
      linePts(0.32, 0.18, 0.72, 0.18, 7),
    ],
    artworkId: 'art-count-5',
    countValue: 5,
    sfxVariant: 2,
  },
  {
    id: 'num-6',
    category: 'numbers',
    title: '6 • Six Bees',
    badge: '6',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#EAB308',
    strokes: [
      joinPts(
        cubicPts(pt(0.66, 0.18), pt(0.36, 0.24), pt(0.26, 0.5), pt(0.28, 0.66), 14),
        arcPts(0.5, 0.66, 0.22, 0.18, 180, -180, 22)
      ),
    ],
    artworkId: 'art-count-6',
    countValue: 6,
    sfxVariant: 1,
  },
  {
    id: 'num-7',
    category: 'numbers',
    title: '7 • Seven Balloons',
    badge: '7',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#10B981',
    strokes: [
      joinPts(linePts(0.26, 0.18, 0.74, 0.18, 8), linePts(0.74, 0.18, 0.4, 0.84, 12)),
    ],
    artworkId: 'art-count-7',
    countValue: 7,
    sfxVariant: 0,
  },
  {
    id: 'num-8',
    category: 'numbers',
    title: '8 • Eight Bubbles',
    badge: '8',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#38BDF8',
    strokes: [
      joinPts(
        cubicPts(pt(0.5, 0.16), pt(0.26, 0.16), pt(0.26, 0.48), pt(0.5, 0.5), 14),
        cubicPts(pt(0.5, 0.5), pt(0.76, 0.52), pt(0.76, 0.84), pt(0.5, 0.84), 14),
        cubicPts(pt(0.5, 0.84), pt(0.24, 0.84), pt(0.24, 0.52), pt(0.5, 0.5), 14),
        cubicPts(pt(0.5, 0.5), pt(0.74, 0.48), pt(0.74, 0.16), pt(0.5, 0.16), 14)
      ),
    ],
    artworkId: 'art-count-8',
    countValue: 8,
    sfxVariant: 3,
  },
  {
    id: 'num-9',
    category: 'numbers',
    title: '9 • Nine Stars',
    badge: '9',
    mode: 'trace',
    revealMode: 'instant',
    accent: '#6366F1',
    strokes: [
      arcPts(0.49, 0.35, 0.21, 0.19, -20, -340, 22),
      linePts(0.7, 0.34, 0.62, 0.84, 10),
    ],
    artworkId: 'art-count-9',
    countValue: 9,
    sfxVariant: 2,
  },
];
