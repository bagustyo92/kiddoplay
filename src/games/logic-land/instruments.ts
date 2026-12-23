import { BELL, DRUM, GUITAR, PIANO, TRUMPET, XYLOPHONE } from './glyphs/things';
import type { MusicInstrumentId } from './types';

export const INSTRUMENTS: Readonly<Record<MusicInstrumentId, string>> = {
  piano: PIANO,
  xylophone: XYLOPHONE,
  drum: DRUM,
  guitar: GUITAR,
  trumpet: TRUMPET,
  bell: BELL,
};
