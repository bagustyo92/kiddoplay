import type { MagicTraceTrackWidth, MagicTraceUnlockReward } from '../../core/types';

export interface Point2D {
  x: number;
  y: number;
}

export type MagicTraceCategoryId =
  | 'prewriting'
  | 'uppercase'
  | 'lowercase'
  | 'numbers'
  | 'drawings'
  | 'dots';

export type MagicTraceMode = 'trace' | 'dots';

export type MagicTraceRevealMode = 'instant' | 'magic-paint';

export type MagicBrushId =
  | 'rainbow'
  | 'sparkles'
  | 'crayon'
  | 'candy'
  | 'bubbles'
  | 'flame'
  | 'blossom'
  | 'neon';

export type CharacterGuideId = 'star' | 'bee' | 'rocket' | 'train' | 'butterfly' | 'car';

export interface MagicTraceCategoryDef {
  id: MagicTraceCategoryId;
  title: string;
  emoji: string;
  accent: string;
  softBg: string;
  gradient: string;
}

export interface MagicTraceSheet {
  id: string;
  category: MagicTraceCategoryId;
  title: string;
  badge: string;
  mode: MagicTraceMode;
  revealMode: MagicTraceRevealMode;
  accent: string;
  /** Ordered stroke polylines in normalized [0..1] space (used in 'trace' mode) */
  strokes: readonly (readonly Point2D[])[];
  /** Ordered dot coordinates in normalized [0..1] space (used in 'dots' mode) */
  dots?: readonly Point2D[];
  /** Whether connecting the last dot closes the polygon back to dot 0 */
  closeDotsLoop?: boolean;
  /** Artwork identifier for comes-alive / magic paint reveal / sticker rendering */
  artworkId: string;
  /** Prewriting start/end story actors */
  startActor?: string;
  endActor?: string;
  /** Numeric count (0..9) for countable objects celebration */
  countValue?: number;
  /** Procedural sticker sound motif index (0..5) */
  sfxVariant: number;
}

export interface MagicBrushDef {
  id: MagicBrushId;
  label: string;
  emoji: string;
  swatchGradient: string;
  primaryColor: string;
  /** Whether Free Draw color swatches can tint this brush */
  tintable: boolean;
}

export interface CharacterGuideDef {
  id: CharacterGuideId;
  label: string;
  emoji: string;
  accent: string;
  softBg: string;
}

export type TracePhase = 'tracing' | 'magic-reveal' | 'celebrating';

export interface CelebrationBalloon {
  id: number;
  x: number; // 0..1
  y: number; // 0..1
  vy: number;
  wobblePhase: number;
  color: string;
  shape: 'balloon' | 'star';
  popped: boolean;
  popAnim: number; // 0..1 when popped
}

export interface MagicTraceEngineConfig {
  sheet: MagicTraceSheet;
  trackWidth: MagicTraceTrackWidth;
}

export type { MagicTraceTrackWidth, MagicTraceUnlockReward };
