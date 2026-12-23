import type { ProfileId } from '../../core/types';
import { shared } from './glyphs';
import { c, e, eye, l, p, shine } from './glyphs/pen';

/** The child's playing piece. The hub card, the map, the prompt buddy and the victory screen all use this one. */
export type PawnMood = 'idle' | 'happy' | 'oops' | 'dance';

interface Coat {
  fill: string;
  shade: string;
  edge: string;
  band: string;
}

const COATS: Readonly<Record<ProfileId, Coat>> = {
  dino: { fill: '#5CCB7C', shade: '#36A257', edge: '#17562B', band: '#FFC23D' },
  bunny: { fill: '#FF9BC6', shade: '#EC6FA6', edge: '#8A1F56', band: '#FFFFFF' },
  fox: { fill: '#FF9A44', shade: '#E2741B', edge: '#7A3406', band: '#FFF3E0' },
};

function headgear(id: ProfileId, k: Coat): string {
  if (id === 'dino') return p('M26 24 L22 8 L37 14 L42 -4 L53 11 L66 -1 L68 16 L82 14 L76 30 Z', '#FFC23D', k.edge);
  if (id === 'bunny') {
    return (
      p('M36 22 C22 4 22 -22 32 -24 C44 -24 48 -4 47 16 Z M64 22 C78 4 78 -22 68 -24 C56 -24 52 -4 53 16 Z', k.fill, k.edge) +
      p('M38 14 C31 0 31 -13 34 -15 C40 -14 42 0 42 12 Z M62 14 C69 0 69 -13 66 -15 C60 -14 58 0 58 12 Z', '#FFD9E9')
    );
  }
  return p('M23 34 L20 -4 L46 14 Z M77 34 L80 -4 L54 14 Z', k.fill, k.edge) + p('M28 20 L27 8 L36 14 Z M72 20 L73 8 L64 14 Z', '#5A2A0A');
}

function face(id: ProfileId, mood: PawnMood): string {
  const joy = mood === 'happy' || mood === 'dance';
  const eyes = joy
    ? l('M33 40 C35 33 43 33 45 40 M55 40 C57 33 65 33 67 40', '#1F2A3A', 4.6)
    : mood === 'oops'
      ? c(39, 38, 7.4, '#FFFFFF', '#1F2A3A', 3) + c(61, 38, 7.4, '#FFFFFF', '#1F2A3A', 3) + c(39, 39, 3, '#1F2A3A') + c(61, 39, 3, '#1F2A3A')
      : eye(39, 38, 5.4) + eye(61, 38, 5.4);
  const mouth = joy
    ? p('M40 48 H60 C60 62 40 62 40 48 Z', '#7A1F2B', '#1F2A3A', 3) + p('M44 56 C48 52 52 52 56 56 C53 60 47 60 44 56 Z', '#FF8FA6')
    : mood === 'oops'
      ? e(50, 53, 4.4, 5, '#7A1F2B', '#1F2A3A', 3)
      : l('M42 50 C46 56 54 56 58 50', '#1F2A3A', 4);
  const cheeks = e(29, 48, 5, 3.6, '#FF6F8F', undefined, undefined) + e(71, 48, 5, 3.6, '#FF6F8F');
  const muzzle = id === 'fox' ? p('M23 44 C32 42 42 44 50 48 C58 44 68 42 77 44 C74 60 62 67 50 67 C38 67 26 60 23 44 Z', '#FFF3E0') : '';
  return muzzle + cheeks + eyes + mouth;
}

export function pawnArt(id: ProfileId, mood: PawnMood = 'idle'): string {
  const k = COATS[id];
  const body = 'M22 134 C14 134 10 129 10 122 C10 113 19 109 27 106 C35 97 38 84 38 68 H62 C62 84 65 97 73 106 C81 109 90 113 90 122 C90 129 86 134 78 134 Z';
  return (
    p(body, k.fill, k.edge) +
    p('M62 68 C62 84 65 97 73 106 C81 109 90 113 90 122 C90 129 86 134 78 134 H64 C74 128 72 116 64 110 C54 100 52 84 52 68 Z', k.shade) +
    p('M12 116 C34 126 66 126 88 116 C90 119 90 121 90 124 C66 134 34 134 10 124 C10 121 11 118 12 116 Z', k.band, k.edge, 3) +
    l(body, k.edge) +
    headgear(id, k) +
    e(50, 72, 23, 7.4, k.band, k.edge) +
    c(50, 40, 29, k.fill, k.edge) +
    shine(36, 21, 7, 4, -36, 0.55) +
    face(id, mood)
  );
}

export function renderPawn(id: ProfileId, mood: PawnMood = 'idle'): string {
  return shared(`pawn/${id}/${mood}`, pawnArt(id, mood), '0 -26 100 164', 'll-pawn-art');
}
