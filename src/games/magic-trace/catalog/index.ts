import type { MagicTraceCategoryDef, MagicTraceCategoryId, MagicTraceSheet } from '../types';
import { DOTS_SHEETS } from './dots';
import { DRAWING_SHEETS } from './drawings';
import { LOWERCASE_SHEETS } from './lowercase';
import { NUMBER_SHEETS } from './numbers';
import { PREWRITING_SHEETS } from './prewriting';
import { UPPERCASE_SHEETS } from './uppercase';

export const MAGIC_TRACE_CATEGORIES: readonly MagicTraceCategoryDef[] = [
  {
    id: 'prewriting',
    title: 'Lines',
    emoji: '〰️',
    accent: '#0EA5E9',
    softBg: '#E0F2FE',
    gradient: 'linear-gradient(135deg, #38BDF8, #0284C7)',
  },
  {
    id: 'uppercase',
    title: 'A–Z',
    emoji: '🔤',
    accent: '#EF4444',
    softBg: '#FEE2E2',
    gradient: 'linear-gradient(135deg, #FB7185, #EF4444)',
  },
  {
    id: 'lowercase',
    title: 'a–z',
    emoji: '🔡',
    accent: '#8B5CF6',
    softBg: '#EDE9FE',
    gradient: 'linear-gradient(135deg, #A78BFA, #7C3AED)',
  },
  {
    id: 'numbers',
    title: '0–9',
    emoji: '🔢',
    accent: '#F59E0B',
    softBg: '#FEF3C7',
    gradient: 'linear-gradient(135deg, #FBBF24, #D97706)',
  },
  {
    id: 'drawings',
    title: 'Draw',
    emoji: '🎨',
    accent: '#EC4899',
    softBg: '#FCE7F3',
    gradient: 'linear-gradient(135deg, #F472B6, #DB2777)',
  },
  {
    id: 'dots',
    title: 'Dots',
    emoji: '✨',
    accent: '#10B981',
    softBg: '#D1FAE5',
    gradient: 'linear-gradient(135deg, #34D399, #059669)',
  },
];

export const MAGIC_TRACE_SHEETS: readonly MagicTraceSheet[] = [
  ...PREWRITING_SHEETS,
  ...UPPERCASE_SHEETS,
  ...LOWERCASE_SHEETS,
  ...NUMBER_SHEETS,
  ...DRAWING_SHEETS,
  ...DOTS_SHEETS,
];

export const TOTAL_MAGIC_TRACE_SHEETS = MAGIC_TRACE_SHEETS.length; // 114

const SHEET_BY_ID = new Map<string, MagicTraceSheet>(
  MAGIC_TRACE_SHEETS.map((s) => [s.id, s])
);

export function getMagicTraceSheet(id: string): MagicTraceSheet {
  return SHEET_BY_ID.get(id) ?? MAGIC_TRACE_SHEETS[0];
}

export function getSheetsByCategory(category: MagicTraceCategoryId): readonly MagicTraceSheet[] {
  return MAGIC_TRACE_SHEETS.filter((s) => s.category === category);
}

export function getCategoryDef(category: MagicTraceCategoryId): MagicTraceCategoryDef {
  return MAGIC_TRACE_CATEGORIES.find((c) => c.id === category) ?? MAGIC_TRACE_CATEGORIES[0];
}

/**
 * Returns the next sequential sheet in the catalog (wraps smoothly across categories).
 */
export function getNextSheetId(currentId: string): string {
  const idx = MAGIC_TRACE_SHEETS.findIndex((s) => s.id === currentId);
  if (idx < 0) return MAGIC_TRACE_SHEETS[0].id;
  return MAGIC_TRACE_SHEETS[(idx + 1) % MAGIC_TRACE_SHEETS.length].id;
}

/**
 * Picks a fun random sheet for the 🎲 Surprise button, prioritizing uncompleted sheets
 * and avoiding repeating the current sheet.
 */
export function pickSurpriseSheetId(
  currentId: string | null,
  completedIds: readonly string[],
  rng: () => number = Math.random
): string {
  const doneSet = new Set(completedIds);
  const uncompleted = MAGIC_TRACE_SHEETS.filter((s) => !doneSet.has(s.id) && s.id !== currentId);
  const pool =
    uncompleted.length > 0
      ? uncompleted
      : MAGIC_TRACE_SHEETS.filter((s) => s.id !== currentId);
  const list = pool.length > 0 ? pool : MAGIC_TRACE_SHEETS;
  const pickIdx = Math.min(list.length - 1, Math.floor(rng() * list.length));
  return list[pickIdx].id;
}
