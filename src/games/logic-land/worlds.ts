import type { LogicWorldId } from '../../core/types';
import { mix } from './artwork';
import { picture } from './glyphs';
import { getLogicWorld } from './catalog';

/** Nine board colours far enough apart to tell the worlds from each other at a glance. */
const BANDS: Readonly<Record<LogicWorldId, string>> = {
  numbers: '#D8423A',
  letters: '#D96A12',
  colors: '#D4438A',
  shapes: '#1D86C6',
  logic: '#7A55C7',
  art: '#A87908',
  music: '#0E8C82',
  nature: '#3C8F34',
  countries: '#3A5FCB',
};

export function worldStyle(id: LogicWorldId): string {
  const band = BANDS[id];
  return `--band:${band};--band-edge:${mix(band, '#101828', 0.42)};--tint:${mix(band, '#FFFFFF', 0.84)};--tint-night:${mix(band, '#1F2C47', 0.76)};--sunk:${mix(band, '#EAF0F4', 0.72)};--sunk-night:${mix(band, '#141E33', 0.76)}`;
}

export const worldCrest = (id: LogicWorldId): string => picture(getLogicWorld(id).icon);
