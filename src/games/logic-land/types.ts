import type { LogicLabelLang, LogicWorldId } from '../../core/types';

export type LogicTier = 1 | 2 | 3;

export interface BilingualText {
  id: string;
  en: string;
}

export type MusicInstrumentId = 'piano' | 'xylophone' | 'drum' | 'guitar' | 'trumpet' | 'bell';

export type ShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'hexagon'
  | 'pentagon'
  | 'oval'
  | 'crescent';

export type TextureKind = 'polka' | 'stripes' | 'checker' | 'zigzag' | 'waves' | 'stars';

export type CountryId =
  | 'id'
  | 'jp'
  | 'fr'
  | 'eg'
  | 'it'
  | 'us'
  | 'gb'
  | 'cn'
  | 'au'
  | 'br'
  | 'in'
  | 'mx'
  | 'nl'
  | 'kr'
  | 'ca';

/**
 * Self-contained visual token rendered crisply by artwork.ts.
 * Zero external assets — every token renders cleanly offline on iPad & iPhone.
 */
export interface VisualToken {
  id: string;
  kind:
    | 'emoji-badge'
    | 'shape'
    | 'number'
    | 'count-dots'
    | 'letter'
    | 'color-swatch'
    | 'texture'
    | 'flag'
    | 'landmark'
    | 'instrument'
    | 'twin-art'
    | 'layer-scene'
    | 'tile-pattern';
  /** Short localized caption (hidden automatically when labelLang === 'off') */
  label?: BilingualText;
  /** Primary color or background tint */
  color?: string;
  /** Secondary accent color */
  accent?: string;
  /** Emoji or symbol for emoji-badge / letter / number */
  glyph?: string;
  /** Repeat count for count-dots */
  count?: number;
  /** Geometric shape id */
  shape?: ShapeKind;
  /** Dark silhouette rendering (Shadow Match) */
  silhouette?: boolean;
  /** Texture pattern id */
  texture?: TextureKind;
  /** Country code for flags & landmarks */
  countryId?: CountryId;
  /** Instrument id for Music world */
  instrument?: MusicInstrumentId;
  /** Variant index for twin-art / layer-scene / tile-pattern */
  variant?: number;
  /** Subtle mutation flag for twin-art distractors (0 = canonical twin) */
  mutation?: number;
  /** Optional relative scale (0.65 .. 1.25) for Big/Small ordering */
  scale?: number;
  /** Optional numeric badge or highlight */
  badge?: string;
}

export interface AudioCueNote {
  instrument: MusicInstrumentId;
  freq: number;
  delay: number;
  duration: number;
}

export interface AudioCueSpec {
  notes: AudioCueNote[];
  /** Optional visual hint icon next to speaker (e.g. '🐦' vs '🐻' or '⚡' vs '🐢') */
  icon?: string;
}

export type ChoicePromptLayout =
  | 'hero'
  | 'odd-one-out'
  | 'pattern'
  | 'matrix-2x2'
  | 'pair-arrow'
  | 'balance'
  | 'magic-sum'
  | 'sound'
  | 'twin'
  | 'hidden-shape';

export interface ChoiceOption {
  id: string;
  token: VisualToken;
  /** Optional audio cue played when tapping/previewing */
  audioCue?: AudioCueSpec;
}

export interface ChoicePuzzle {
  kind: 'choice';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  layout: ChoicePromptLayout;
  /** Main visual item(s) displayed in the prompt stage */
  promptTokens: VisualToken[];
  /** Extra prompt metadata (balance weights, magic-sum targets, twin reference, etc.) */
  promptMeta?: {
    leftTokens?: VisualToken[];
    rightTokens?: VisualToken[];
    tilt?: 'left' | 'right' | 'level';
    rowSums?: [number, number];
    colSums?: [number, number];
    gridValues?: [number | null, number | null, number | null, number | null];
    operator?: '+' | '=' | '→' | '↔';
    audioCue?: AudioCueSpec;
    highlightHintText?: BilingualText;
  };
  options: ChoiceOption[];
  correctOptionId: string;
}

export interface SortBucket {
  id: string;
  token: VisualToken;
  color: string;
}

export interface SortItem {
  id: string;
  token: VisualToken;
  bucketId: string;
}

export interface SortPuzzle {
  kind: 'sort';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  buckets: SortBucket[];
  items: SortItem[];
}

export interface OrderPuzzle {
  kind: 'order';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  directionIcon: string;
  /** Items in scrambled starting order */
  items: VisualToken[];
  /** Expected sequence of item IDs */
  correctOrderIds: string[];
}

export interface ColorMixOption {
  id: string;
  color: string;
  label: BilingualText;
}

export interface ColorMixPuzzle {
  kind: 'mix';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  mode: 'forward' | 'reverse';
  /** In 'forward': two paint buckets given, pick resulting color. In 'reverse': target color given, pick 2 paint buckets to pour! */
  sourceColors: [ColorMixOption, ColorMixOption];
  targetColor: ColorMixOption;
  palette: ColorMixOption[];
}

export interface MelodyKeyDef {
  id: string;
  freq: number;
  color: string;
  noteLabel: string;
  instrument: MusicInstrumentId;
}

export interface MelodyPuzzle {
  kind: 'melody';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  instrumentMode: 'xylophone' | 'drum';
  keys: MelodyKeyDef[];
  /** Sequence of key IDs to echo */
  sequence: string[];
  /** Beat timing in ms between demo notes */
  stepMs: number;
}

export interface SymmetryPuzzle {
  kind: 'symmetry';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  mode: 'mirror' | 'mosaic';
  rows: number;
  cols: number;
  /** Palette hex colors indexed from 1..N (0 = blank) */
  palette: string[];
  /** Given grid (locked clues / reference cells, 0 = empty) */
  referenceGrid: number[][];
  /** Full target grid (player must match editable cells) */
  targetGrid: number[][];
}

export interface SudokuPuzzle {
  kind: 'sudoku';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  size: 3 | 4;
  symbols: VisualToken[];
  /** 0-indexed into symbols, or -1 for empty slot to fill */
  initialGrid: number[][];
  /** Complete valid solution grid */
  solutionGrid: number[][];
}

export interface SlotBuilderSlot {
  id: string;
  expectedTileId: string;
  /** Visual hint on slot (e.g., shape outline, stripe index, or letter slot number) */
  hintToken?: VisualToken;
  /** Optional color stripe position for flag builder */
  stripeStyle?: 'horizontal' | 'vertical' | 'circle';
  /** Optional relative position for tangram canvas (in %) */
  xPct?: number;
  yPct?: number;
  sizePct?: number;
}

export interface SlotBuilderTile {
  id: string;
  /** Canonical match key (multiple identical letters/colors share matchKey or match via expectedTileId) */
  matchKey: string;
  token: VisualToken;
}

export interface SlotBuilderPuzzle {
  kind: 'slot-build';
  id: string;
  worldId: LogicWorldId;
  promptBadge: string;
  variant: 'word' | 'tangram' | 'flag';
  heroToken: VisualToken;
  slots: SlotBuilderSlot[];
  tiles: SlotBuilderTile[];
  /** Flag layout metadata when variant === 'flag' */
  flagOrientation?: 'horizontal' | 'vertical' | 'japan-circle';
  /** Tangram compound scene id when variant === 'tangram' */
  tangramName?: BilingualText;
}

export type LogicPuzzle =
  | ChoicePuzzle
  | SortPuzzle
  | OrderPuzzle
  | ColorMixPuzzle
  | MelodyPuzzle
  | SymmetryPuzzle
  | SudokuPuzzle
  | SlotBuilderPuzzle;

export interface LogicWorldDef {
  id: LogicWorldId;
  index: number; // 0..8
  icon: string;
  title: BilingualText;
  accentColor: string;
  gradient: string;
  softBg: string;
}

export interface LogicStageDef {
  stageId: number; // 1..90
  worldId: LogicWorldId;
  stageNumber: number; // 1..10
  tier: LogicTier;
  title: BilingualText;
  icon: string;
  mechanicTag: string;
}

export interface LogicAchievementDef {
  id: string;
  icon: string;
  title: BilingualText;
  description: BilingualText;
  accentColor: string;
  category: 'milestone' | 'streak' | 'island' | 'crown';
  worldId?: LogicWorldId;
}

export interface WonderToyDef {
  id: string;
  worldId: LogicWorldId;
  title: BilingualText;
  soundVariant: number;
  animStyle: 'bounce' | 'wiggle' | 'spin' | 'float';
  renderSvg: () => string;
}

export function resolveLabel(
  text: BilingualText | undefined,
  lang: LogicLabelLang
): string {
  if (!text || lang === 'off') return '';
  return lang === 'en' ? text.en : text.id;
}
