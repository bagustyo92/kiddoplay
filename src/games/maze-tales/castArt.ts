import type { ProfileId } from '../../core/types';
import { hatShapes, type HatView } from './hats';
import { box, circle, ellipse, heart, placed, star, type Shape } from './shapes';
import type { FriendId } from './types';

/**
 * Heroes and friends: maze, story scenes, album, hat closet, map markers and hub card all draw
 * from here. Every figure is 120 wide, stands on y = FEET and has its middle at x = MIDDLE.
 */
export const MIDDLE = 60;
export const FEET = 152;

export type Mood = 'happy' | 'curious' | 'surprised' | 'celebrate' | 'blink';

/** 1 and 2 lift one foot each, 0 stands. */
export type Step = 0 | 1 | 2;

const LINE = 4.4;
const PUPIL = '#2A1C22';

interface EyeSpot {
  x: number;
  y: number;
  /** Narrower than 1 for the far eye of a turned head. */
  squash?: number;
}

function eyes(mood: Mood, spots: readonly EyeSpot[], look = 0): Shape[] {
  return spots.flatMap(({ x, y, squash = 1 }, i): Shape[] => {
    const w = 6.6 * squash;
    if (mood === 'celebrate') {
      return [{ d: `M${x - w - 0.6} ${y + 3}Q${x} ${y - 9.4} ${x + w + 0.6} ${y + 3}`, stroke: PUPIL, width: 4.8 }];
    }
    if (mood === 'blink') {
      return [{ d: `M${x - w} ${y}Q${x} ${y + 5.6} ${x + w} ${y}`, stroke: PUPIL, width: 4.4 }];
    }
    if (mood === 'surprised') {
      return [
        { d: ellipse(x, y, 9.6 * squash, 11), fill: '#FFFFFF', stroke: PUPIL, width: 3 },
        { d: ellipse(x + look, y, 5 * squash, 5.8), fill: PUPIL },
        { d: circle(x + look + 1.6 * squash, y - 2.2, 1.9), fill: '#FFFFFF' },
      ];
    }
    const eye: Shape[] = [
      { d: ellipse(x, y, w, 7.8), fill: PUPIL },
      { d: circle(x + (1.8 + look * 0.4) * squash, y - 3, 2.6), fill: '#FFFFFF' },
      { d: circle(x - 2 * squash, y + 3.2, 1.3), fill: '#FFFFFF', alpha: 0.75 },
    ];
    if (mood === 'curious') {
      eye.push({ d: `M${x - 6 * squash} ${y - 13 - i * 3}Q${x} ${y - 17 - i * 3} ${x + 6 * squash} ${y - 13 - i}`, stroke: PUPIL, width: 3.2 });
    }
    return eye;
  });
}

function mouth(mood: Mood, x: number, y: number, w: number, edge: string): Shape[] {
  if (mood === 'surprised') return [{ d: ellipse(x, y + 4, 4.6, 5.8), fill: '#8E2430', stroke: edge, width: 3 }];
  if (mood === 'curious') return [{ d: `M${x - w * 0.5} ${y + 2}Q${x + 1} ${y + 5} ${x + w * 0.6} ${y}`, stroke: edge, width: 3.8 }];
  if (mood === 'celebrate') {
    return [
      { d: `M${x - w} ${y}Q${x} ${y + 3} ${x + w} ${y}C${x + w * 0.8} ${y + w * 1.15} ${x - w * 0.8} ${y + w * 1.15} ${x - w} ${y}Z`, fill: '#8E2430', stroke: edge, width: 3.2 },
      { d: `M${x - w * 0.42} ${y + w * 0.66}Q${x} ${y + w * 0.3} ${x + w * 0.42} ${y + w * 0.66}Q${x} ${y + w * 0.92} ${x - w * 0.42} ${y + w * 0.66}Z`, fill: '#FF8E8E' },
    ];
  }
  return [{ d: `M${x - w} ${y}Q${x} ${y + w * 0.95} ${x + w} ${y}`, stroke: edge, width: 3.8 }];
}

const cheeks = (x1: number, x2: number, y: number, color: string, r = 6): Shape => ({
  d: ellipse(x1, y, r, r * 0.74) + ellipse(x2, y, r, r * 0.74),
  fill: color,
});

interface Ink {
  edge: string;
  base: string;
  /** Feet, paws and other parts that sit in the base colour's shade. */
  shade: string;
  belly: string;
}

/** Two feet. From the side the lifted foot swings forward, from the front it only lifts. */
function feet(ink: Ink, view: HatView, step: Step, toe = ink.shade): Shape[] {
  const side = view === 'side';
  const foot = (index: 1 | 2): Shape => {
    const up = step === index;
    const other = step !== 0 && !up;
    const x = side ? (index === 1 ? 50 : 70) + (up ? 12 : other ? -7 : 0) : index === 1 ? 44 : 76;
    return { d: ellipse(x + (side ? 3 : 0), 145 - (up ? 7 : 0), 13.4, 7.6), fill: toe, stroke: ink.edge, width: LINE };
  };
  return [foot(1), foot(2)];
}

const TORSO = 'M60 92C80 92 90 106 90 124C90 140 78 147 60 147C42 147 30 140 30 124C30 106 40 92 60 92Z';

function torso(ink: Ink, view: HatView): Shape[] {
  const shapes: Shape[] = [{ d: TORSO, fill: ink.base, stroke: ink.edge, width: LINE }];
  if (view === 'front') shapes.push({ d: ellipse(60, 126, 18, 17), fill: ink.belly });
  if (view === 'side') shapes.push({ d: 'M70 108C82 108 87 116 87 125C87 136 78 142 68 142C60 132 60 114 70 108Z', fill: ink.belly });
  return shapes;
}

/** Raised on a cheer, swinging against the feet while walking. */
function arms(ink: Ink, view: HatView, mood: Mood, step: Step, paw = ink.base): Shape[] {
  const line = { fill: paw, stroke: ink.edge, width: LINE };
  if (mood === 'celebrate' && view !== 'back') {
    return [
      { d: 'M36 112C24 108 12 96 14 88C17 81 25 84 29 91C33 97 39 102 43 104Z', ...line },
      { d: 'M84 112C96 108 108 96 106 88C103 81 95 84 91 91C87 97 81 102 77 104Z', ...line },
    ];
  }
  if (view === 'side') {
    const swing = step === 1 ? -7 : step === 2 ? 7 : 0;
    return [{ d: `M54 108C50 114 ${49 + swing} 126 ${54 + swing} 130C${60 + swing} 133 ${66 + swing} 127 66 110Z`, ...line }];
  }
  const l = step === 1 ? 4 : 0;
  const r = step === 2 ? 4 : 0;
  return [
    { d: `M35 107C25 110 20 121 ${24} ${128 - l}C29 ${133 - l} 37 ${128 - l} 41 117Z`, ...line },
    { d: `M85 107C95 110 100 121 ${96} ${128 - r}C91 ${133 - r} 83 ${128 - r} 79 117Z`, ...line },
  ];
}

interface HeroArt {
  ink: Ink;
  toe?: string;
  /** Tail and anything else that shows behind the body. */
  behind: (view: HatView) => Shape[];
  /** Drawn over the body when seen from the back. */
  tailBack: Shape[];
  /** Ears, horns and the head with its markings. `hatted` leaves room for a brim. */
  head: (view: HatView, hatted: boolean) => Shape[];
  face: (view: 'front' | 'side', mood: Mood) => Shape[];
  hat: { x: number; y: number; k: number; sideX: number };
}

const DINO: Ink = { edge: '#1B6535', base: '#4CBF6B', shade: '#35A356', belly: '#CDF3AE' };
const SPIKE = { fill: '#FFC833', stroke: DINO.edge, width: LINE };

const dino: HeroArt = {
  ink: DINO,
  behind: (view) =>
    view === 'side'
      ? [
          { d: 'M36 118L28 107L22 119ZM22 126L12 116L10 129Z', ...SPIKE },
          { d: 'M46 112C36 120 22 126 6 122C2 134 18 150 50 146Z', fill: DINO.base, stroke: DINO.edge, width: LINE },
        ]
      : view === 'front'
        ? [{ d: 'M82 142C100 146 114 136 113 122C112 113 102 113 101 121C100 128 92 130 84 124Z', fill: DINO.base, stroke: DINO.edge, width: LINE }]
        : [],
  tailBack: [
    { d: 'M47 128C48 110 72 110 73 128C74 142 92 146 104 138C104 152 78 158 60 154C48 151 46 142 47 128Z', fill: DINO.base, stroke: DINO.edge, width: LINE },
    { d: 'M54 122L60 111L66 122ZM55 137L61 126L67 138Z', ...SPIKE, width: 3.4 },
  ],
  head: (view, hatted) => {
    const skull = { fill: DINO.base, stroke: DINO.edge, width: LINE };
    if (view === 'side') {
      return [
        ...(hatted ? [] : [{ d: 'M44 26L49 6L66 23Z', ...SPIKE }, { d: 'M66 24L76 9L84 31Z', fill: '#FF8A3D', stroke: DINO.edge, width: LINE }]),
        { d: 'M29 40L11 32L24 55ZM22 62L5 60L19 78Z', ...SPIKE },
        { d: 'M55 21C76 21 88 32 89 48C102 53 113 62 112 77C110 96 86 104 62 104C38 104 20 95 17 78C15 66 20 57 26 50C27 33 37 21 55 21Z', ...skull },
        { d: 'M80 62C96 62 109 68 108.6 78C106 92 84 100 63 100C50 100 42 96 39 91C54 92 56 64 80 62Z', fill: DINO.belly },
        { d: circle(44, 36, 4.4) + circle(33, 47, 3) + circle(56, 32, 2.8), fill: '#2F9E50' },
      ];
    }
    if (view === 'back') {
      return [
        ...(hatted ? [] : [{ d: 'M33 34L27 15L48 23ZM87 34L93 15L72 23Z', fill: '#FF8A3D', stroke: DINO.edge, width: LINE }]),
        { d: 'M60 21C80 21 91 34 91 52C101 59 106 70 102 82C97 97 79 104 60 104C41 104 23 97 18 82C14 70 19 59 29 52C29 34 40 21 60 21Z', ...skull },
        ...(hatted ? [] : [{ d: 'M49 33L60 6L71 33C64 38 56 38 49 33Z', ...SPIKE }]),
        { d: 'M51 57L60 37L69 57C64 61 56 61 51 57ZM52 79L60 62L68 79C64 83 56 83 52 79ZM54 98L60 85L66 98C63 100 57 100 54 98Z', ...SPIKE },
      ];
    }
    return [
      ...(hatted
        ? []
        : [
            { d: 'M33 34L27 15L48 23ZM87 34L93 15L72 23Z', fill: '#FF8A3D', stroke: DINO.edge, width: LINE },
            { d: 'M46 25L60 4L74 25Z', ...SPIKE },
          ]),
      { d: 'M60 21C80 21 91 34 91 52C101 59 106 70 102 82C97 97 79 104 60 104C41 104 23 97 18 82C14 70 19 59 29 52C29 34 40 21 60 21Z', ...skull },
      { d: 'M60 65C82 65 97 71 97.6 80C97 92 79 100 60 100C41 100 23 92 22.4 80C23 71 38 65 60 65Z', fill: DINO.belly },
      { d: circle(60, 33, 4.4) + circle(71, 37, 2.8) + circle(49, 37, 2.8), fill: '#2F9E50' },
    ];
  },
  face: (view, mood) =>
    view === 'side'
      ? [
          cheeks(45, 45, 68, '#FF9A8B'),
          ...eyes(mood, [{ x: 57, y: 53 }, { x: 80, y: 51, squash: 0.78 }], 1.6),
          { d: ellipse(94, 70, 2.4, 2) + ellipse(103, 71.4, 1.8, 1.8), fill: DINO.edge },
          ...mouth(mood, 82, 83, 13, DINO.edge),
        ]
      : [
          cheeks(29, 91, 68, '#FF9A8B'),
          ...eyes(mood, [{ x: 42, y: 53 }, { x: 78, y: 53 }]),
          { d: ellipse(53, 73, 2.6, 2.1) + ellipse(67, 73, 2.6, 2.1), fill: DINO.edge },
          ...mouth(mood, 60, 82, 14, DINO.edge),
        ],
  hat: { x: 60, y: 32, k: 0.98, sideX: 55 },
};

const BUNNY: Ink = { edge: '#9A3560', base: '#FFF9F0', shade: '#FFE3EC', belly: '#FFC4D8' };
const BUNNY_LINE = { fill: BUNNY.base, stroke: BUNNY.edge, width: LINE };
const INNER_EAR = '#FF9CC0';

const bunny: HeroArt = {
  ink: BUNNY,
  behind: (view) => (view === 'side' ? [{ d: circle(28, 132, 11), ...BUNNY_LINE }] : []),
  tailBack: [{ d: star(60, 132, 15, 0.8, 9), ...BUNNY_LINE }],
  head: (view) => {
    if (view === 'side') {
      return [
        { d: 'M66 48C58 32 60 8 71 5C84 3 86 28 80 50Z', ...BUNNY_LINE },
        { d: 'M46 54C30 42 16 22 24 11C36 3 54 26 62 48Z', ...BUNNY_LINE },
        { d: 'M46 45C36 36 27 23 30.6 18C37 15 47 30 54 43Z', fill: INNER_EAR },
        { d: 'M58 41C80 41 93 52 97 66C104 70 104 79 98 84C90 98 76 105 58 105C40 105 26 96 23 80C20 58 36 41 58 41Z', ...BUNNY_LINE },
      ];
    }
    const ears: Shape[] = [
      { d: 'M37 54C27 38 26 10 38 5C50 1 57 26 55 50Z', ...BUNNY_LINE },
      { d: 'M66 50C64 28 69 11 82 9C97 7 110 27 110 45C110 54 100 56 95 49C91 42 88 36 84 35C83 41 83 47 84 54Z', ...BUNNY_LINE },
    ];
    const skull: Shape = {
      d: 'M60 41C80 41 93 52 96 67C101 71 100 79 95 82C90 97 76 105 60 105C44 105 30 97 25 82C20 79 19 71 24 67C27 52 40 41 60 41Z',
      ...BUNNY_LINE,
    };
    if (view === 'back') return [...ears, skull, { d: 'M52 60C56 56 64 56 68 60M54 70C58 67 62 67 66 70', stroke: '#F3CBD8', width: 3.4 }];
    return [
      ...ears,
      { d: 'M40 44C35 32 35 18 39.6 15C45 13.6 48 28 47.6 44Z', fill: INNER_EAR },
      { d: 'M86 26C93 29 99 37 102.6 45', stroke: INNER_EAR, width: 5.6 },
      skull,
    ];
  },
  face: (view, mood) => {
    const x = view === 'side' ? 17 : 0;
    const tooth = mood === 'happy' || mood === 'blink' || mood === 'curious';
    return [
      view === 'side' ? cheeks(46, 46, 81, '#FFA9C6', 6.6) : cheeks(35.6, 84.4, 81, '#FFA9C6', 6.6),
      ...eyes(mood, view === 'side' ? [{ x: 60, y: 67 }, { x: 87, y: 66, squash: 0.76 }] : [{ x: 44, y: 67 }, { x: 76, y: 67 }], x ? 1.6 : 0),
      ...(tooth ? [{ d: box(55.4 + x, 88, 9.2, 8.4, 2), fill: '#FFFFFF', stroke: BUNNY.edge, width: 2.4 }] : []),
      ...(tooth
        ? [{ d: `M${46 + x} 84Q${53 + x} 92 ${60 + x} 85Q${67 + x} 92 ${74 + x * 0.8} 84`, stroke: BUNNY.edge, width: 3.8 }]
        : mouth(mood, 60 + x, 85, 10, BUNNY.edge)),
      { d: `M${54 + x} 75.6C${54 + x} 72.6 ${66 + x} 72.6 ${66 + x} 75.6C${66 + x} 79 ${62.6 + x} 82 ${60 + x} 82C${57.4 + x} 82 ${54 + x} 79 ${54 + x} 75.6Z`, fill: '#F0558C' },
    ];
  },
  hat: { x: 60, y: 49, k: 0.94, sideX: 57 },
};

const FOX: Ink = { edge: '#8A3A0A', base: '#FF9238', shade: '#5A2A12', belly: '#FFF3E0' };
const FOX_LINE = { fill: FOX.base, stroke: FOX.edge, width: LINE };

const fox: HeroArt = {
  ink: FOX,
  behind: (view) => {
    if (view === 'back') return [];
    const flip = view === 'side' ? 1 : -1;
    const at = (x: number) => (flip === 1 ? x : 120 - x);
    return [
      { d: `M${at(46)} 140C${at(24)} 146 ${at(2)} 134 ${at(2)} 112C${at(2)} 100 ${at(8)} 92 ${at(16)} 88C${at(18)} 100 ${at(24)} 104 ${at(32)} 110C${at(42)} 116 ${at(48)} 126 ${at(46)} 140Z`, ...FOX_LINE },
      { d: `M${at(3)} 113C${at(3)} 101 ${at(8)} 93 ${at(15)} 90C${at(17)} 99 ${at(21)} 103 ${at(27)} 107C${at(20)} 113 ${at(11)} 116 ${at(3)} 113Z`, fill: FOX.belly },
    ];
  },
  tailBack: [
    { d: 'M52 142C38 130 44 104 62 98C80 104 88 130 70 144C64 148 57 147 52 142Z', ...FOX_LINE },
    { d: 'M48 117C51 106 56 101 62 98.6C69 102 75 109 77 118C68 113 57 112 48 117Z', fill: FOX.belly },
  ],
  head: (view) => {
    if (view === 'side') {
      return [
        { d: 'M66 46L78 8C90 14 96 28 94 46Z', ...FOX_LINE },
        { d: 'M24 56L24 9C40 13 52 26 58 40Z', ...FOX_LINE },
        { d: 'M31 40L30.6 19C38 23 44 30 48 38Z', fill: FOX.shade },
        { d: 'M56 33C74 33 86 40 92 50C101 56 113 66 115 74C114 82 100 88 90 92C82 101 70 106 56 106C38 106 25 96 20 82C15 58 32 33 56 33Z', ...FOX_LINE },
        { d: 'M111 74.6C94 65 74 66 70 78C66 90 50 92 36 94C42 100 48 102.6 56 102.6C70 102.6 80 98 88 89.6C98 86 108 81 111 74.6Z', fill: FOX.belly },
      ];
    }
    const ears: Shape[] = [
      { d: 'M25 56L19 9C34 13 47 24 54 38Z', ...FOX_LINE },
      { d: 'M95 56L101 9C86 13 73 24 66 38Z', ...FOX_LINE },
    ];
    const skull: Shape = {
      d: 'M60 33C74 33 86 38 93 47C99 56 105 64 112 73C103 78 97 84 90 90C82 100 71 106 60 106C49 106 38 100 30 90C23 84 17 78 8 73C15 64 21 56 27 47C34 38 46 33 60 33Z',
      ...FOX_LINE,
    };
    if (view === 'back') return [...ears, skull, { d: 'M53 52C57 48 63 48 67 52M50 63C56 58 64 58 70 63', stroke: '#D96F1C', width: 3.4 }];
    return [
      ...ears,
      { d: 'M24.6 17C31 20 36 23 41 28L27 38ZM95.4 17C89 20 84 23 79 28L93 38Z', fill: FOX.shade },
      skull,
      { d: 'M13.4 72.6C28 66 43 65 49 76C52.4 82.4 56 86 60 87.4C64 86 67.6 82.4 71 76C77 65 92 66 106.6 72.6C99.6 77 94 82.4 88 87.8C80.4 97.6 70.4 103.6 60 103.6C49.6 103.6 39.6 97.6 32 87.8C26 82.4 20.4 77 13.4 72.6Z', fill: FOX.belly },
    ];
  },
  face: (view, mood) =>
    view === 'side'
      ? [
          cheeks(46, 46, 80, '#FFB08F'),
          ...eyes(mood, [{ x: 59, y: 61 }, { x: 85, y: 59, squash: 0.76 }], 1.6),
          { d: 'M103 73C104 68 116 68 117 73C117 78 112 80.6 109 80C105.6 79.6 103 77 103 73Z', fill: FOX.shade },
          ...mouth(mood, 88, 86, 10, FOX.edge),
        ]
      : [
          cheeks(31, 89, 79, '#FFB08F'),
          ...eyes(mood, [{ x: 42, y: 60 }, { x: 78, y: 60 }]),
          { d: 'M52.6 80C52.6 76.4 67.4 76.4 67.4 80C67.4 84.4 63.2 87 60 87C56.8 87 52.6 84.4 52.6 80Z', fill: FOX.shade },
          ...mouth(mood, 60, 90, 9, FOX.edge),
        ],
  hat: { x: 60, y: 42, k: 0.92, sideX: 56 },
};

const HEROES: Record<ProfileId, HeroArt> = { dino, bunny, fox };

export interface HeroPose {
  hatId?: string;
  view?: HatView;
  mood?: Mood;
  step?: Step;
}

export function heroShapes(id: ProfileId, { hatId = 'none', view = 'front', mood = 'happy', step = 0 }: HeroPose = {}): Shape[] {
  const art = HEROES[id];
  const hat = hatShapes(hatId, view);
  const hatted = hat.length > 0;
  const { x, y, k, sideX } = art.hat;
  const lift = step ? 1.6 : 0;
  const upper = [
    ...art.head(view, hatted),
    ...(view === 'back' ? [] : art.face(view, mood)),
    ...(hatted ? placed(hat, view === 'side' ? sideX : x, y, k) : []),
  ];
  return [
    ...art.behind(view),
    ...feet(art.ink, view, step, art.toe),
    ...torso(art.ink, view),
    ...arms(art.ink, view, mood, step),
    ...(view === 'back' ? art.tailBack : []),
    ...(lift ? placed(upper, 0, -lift) : upper),
  ];
}

interface FriendArt {
  ink: Ink;
  body: (cheer: boolean) => Shape[];
  face: (mood: Mood) => Shape[];
}

const line = (ink: Ink, fill = ink.base, width = LINE) => ({ fill, stroke: ink.edge, width });

const PIP: Ink = { edge: '#7E4C26', base: '#F6D9AE', shade: '#E3B983', belly: '#FFF3DD' };
const BARNABY: Ink = { edge: '#5B3214', base: '#C1834A', shade: '#99602E', belly: '#F7DDB0' };
const LULU: Ink = { edge: '#155F8C', base: '#4FBCE8', shade: '#2C9ACB', belly: '#E8FAFF' };
const MOCHI: Ink = { edge: '#94365F', base: '#FFFBF5', shade: '#FFD9E6', belly: '#FF9FC3' };
const PINGU: Ink = { edge: '#16263F', base: '#3E5C88', shade: '#FFA42E', belly: '#FFFFFF' };
const BUBO: Ink = { edge: '#432780', base: '#9A79E0', shade: '#FFB52E', belly: '#EFE5FF' };
const DRACO: Ink = { edge: '#1F5F96', base: '#7CCBF5', shade: '#4FA9DE', belly: '#FFE68F' };
const BIP: Ink = { edge: '#1C4F73', base: '#7DE0F2', shade: '#4DB8D3', belly: '#E9FBFF' };

const FRIENDS: Record<FriendId, FriendArt> = {
  'pip-bunny': {
    ink: PIP,
    body: (cheer) => [
      ...feet(PIP, 'front', 0),
      ...torso(PIP, 'front'),
      ...arms(PIP, 'front', cheer ? 'celebrate' : 'happy', 0),
      { d: 'M46 50C30 36 28 8 40 5C53 3 60 24 59 48Z', ...line(PIP) },
      { d: 'M46 40C39 30 38 18 42 15C48 14 51 28 52 41Z', fill: '#F7A9A0' },
      { d: 'M72 46C84 34 104 36 112 52C120 68 114 88 104 88C94 88 94 72 84 60Z', ...line(PIP, PIP.shade) },
      { d: 'M60 40C80 40 94 52 97 68C100 86 84 103 60 103C36 103 20 86 23 68C26 52 40 40 60 40Z', ...line(PIP) },
      { d: 'M60 72C70 72 77 78 77 85C77 93 69 98 60 98C51 98 43 93 43 85C43 78 50 72 60 72Z', fill: PIP.belly },
      { d: 'M33 97C46 106 74 106 87 97L89 105C76 115 44 115 31 105Z', ...line({ ...PIP, edge: '#21602B' }, '#4DA552', 3.4) },
      { d: 'M72 106L86 122L70 124L64 110Z', ...line({ ...PIP, edge: '#21602B' }, '#5FBB62', 3.4) },
    ],
    face: (mood) => [
      cheeks(34, 86, 80, '#F6A48E'),
      ...eyes(mood, [{ x: 43, y: 65 }, { x: 77, y: 65 }]),
      { d: 'M54 75C54 72 66 72 66 75C66 79 62 81 60 81C58 81 54 79 54 75Z', fill: '#E0607C' },
      ...mouth(mood, 60, 85, 9, PIP.edge),
    ],
  },
  'barnaby-bear': {
    ink: BARNABY,
    body: (cheer) => [
      { d: circle(28, 37, 15) + circle(92, 37, 15), ...line(BARNABY) },
      { d: circle(29, 38, 7) + circle(91, 38, 7), fill: BARNABY.belly },
      ...feet(BARNABY, 'front', 0),
      { d: 'M60 90C84 90 95 106 95 124C95 141 80 148 60 148C40 148 25 141 25 124C25 106 36 90 60 90Z', ...line(BARNABY) },
      { d: ellipse(60, 127, 21, 18), fill: BARNABY.belly },
      ...arms(BARNABY, 'front', cheer ? 'celebrate' : 'happy', 0),
      { d: 'M60 28C84 28 100 44 101 66C102 88 84 103 60 103C36 103 18 88 19 66C20 44 36 28 60 28Z', ...line(BARNABY) },
      { d: 'M60 66C74 66 82 74 82 83C82 92 72 98 60 98C48 98 38 92 38 83C38 74 46 66 60 66Z', fill: BARNABY.belly },
      { d: 'M60 106L44 98C40 104 40 112 44 118ZM60 106L76 98C80 104 80 112 76 118Z', ...line({ ...BARNABY, edge: '#8A5200' }, '#FFC633', 3.4) },
      { d: circle(60, 107.6, 5.6), ...line({ ...BARNABY, edge: '#8A5200' }, '#FFD76A', 3) },
    ],
    face: (mood) => [
      cheeks(31, 89, 75, '#E98C6A'),
      ...eyes(mood, [{ x: 42, y: 60 }, { x: 78, y: 60 }]),
      { d: 'M51 72C51 68 69 68 69 72C69 77 64 80 60 80C56 80 51 77 51 72Z', fill: '#3B1F0E' },
      ...mouth(mood, 60, 84, 9, BARNABY.edge),
    ],
  },
  'lulu-whale': {
    ink: LULU,
    body: (cheer) => [
      { d: 'M62 40C60 24 50 17 40 20M64 40C66 22 76 14 87 18', stroke: '#FFFFFF', width: 9 },
      { d: 'M62 40C60 24 50 17 40 20M64 40C66 22 76 14 87 18', stroke: '#5CC7EE', width: 4.6 },
      { d: 'M24 104C12 96 8 84 9 72C2 68 -3 60 0 53C8 51 15 54 18 60C23 53 31 51 38 55C38 63 32 69 25 71C27 80 33 86 42 88Z', ...line(LULU, LULU.shade) },
      { d: 'M64 40C94 40 116 62 115 94C114 128 90 147 62 147C34 147 13 130 13 104C13 98 18 94 24 88C30 58 42 40 64 40Z', ...line(LULU) },
      { d: 'M110 108C106 128 87 143 62 143C40 143 23 133 18 116C44 126 84 126 110 108Z', fill: LULU.belly },
      { d: 'M38 122V138M54 125V142M70 125V142M86 121V136', stroke: '#A9DFF1', width: 3.4 },
      cheer
        ? { d: 'M28 102C14 100 6 88 9 82C18 80 34 86 38 96ZM104 98C116 94 122 82 118 76C108 76 96 84 94 94Z', ...line(LULU, LULU.shade) }
        : { d: 'M30 112C20 118 12 130 17 136C28 138 42 128 44 118ZM98 110C108 116 116 128 111 134C100 136 88 128 86 118Z', ...line(LULU, LULU.shade) },
      { d: 'M46 54C52 49 58 47 64 47', stroke: '#C9F0FF', width: 4 },
    ],
    face: (mood) => [
      cheeks(37, 99, 96, '#FF9EB4', 6.6),
      ...eyes(mood, [{ x: 49, y: 81 }, { x: 87, y: 81 }]),
      ...mouth(mood, 68, 96, 12, LULU.edge),
    ],
  },
  'mochi-cat': {
    ink: MOCHI,
    body: (cheer) => [
      { d: 'M88 140C106 142 116 128 112 112C110 104 100 106 101 114C102 124 96 128 86 126Z', ...line(MOCHI) },
      ...feet(MOCHI, 'front', 0),
      ...torso({ ...MOCHI, belly: MOCHI.base }, 'front'),
      { d: 'M40 108C50 113 70 113 80 108L86 134C72 145 48 145 34 134Z', ...line(MOCHI, '#FF9FC3', 3.4) },
      { d: heart(60, 124, 7), fill: '#FFF6FA' },
      ...arms(MOCHI, 'front', cheer ? 'celebrate' : 'happy', 0),
      { d: 'M22 60L22 14C36 18 48 28 53 40ZM98 60L98 14C84 18 72 28 67 40Z', ...line(MOCHI) },
      { d: 'M29 40L28.6 24C36 28 41 33 44 39ZM91 40L91.4 24C84 28 79 33 76 39Z', fill: '#FFA7C6' },
      { d: 'M60 34C84 34 101 48 102 69C103 90 84 104 60 104C36 104 17 90 18 69C19 48 36 34 60 34Z', ...line(MOCHI) },
      { d: 'M60 36C76 36 90 43 96 54C88 62 74 58 68 50C64 45 61 40 60 36Z', fill: '#FFC27E' },
      { d: 'M24 54C30 43 40 38 48 36.6C50 46 42 58 30 58C27 58 25 56 24 54Z', fill: '#C9A9B8' },
    ],
    face: (mood) => [
      cheeks(32, 88, 81, '#FFA9C6'),
      { d: 'M20 76L6 73M20 84L7 87M100 76L114 73M100 84L113 87', stroke: MOCHI.edge, width: 3 },
      ...eyes(mood, [{ x: 42, y: 67 }, { x: 78, y: 67 }]),
      { d: 'M55 78H65L60 83.6Z', fill: '#E0507F', stroke: '#E0507F', width: 2 },
      ...(mood === 'happy' || mood === 'blink'
        ? [{ d: 'M49 86Q54.6 92 60 85Q65.4 92 71 86', stroke: MOCHI.edge, width: 3.6 } satisfies Shape]
        : mouth(mood, 60, 87, 9, MOCHI.edge)),
    ],
  },
  'pingu-penguin': {
    ink: PINGU,
    body: (cheer) => [
      { d: 'M34 148C26 148 24 141 32 139H50C58 141 56 148 50 148ZM70 148C62 148 62 141 70 139H88C96 141 94 148 86 148Z', ...line({ ...PINGU, edge: '#8E4B00' }, PINGU.shade) },
      cheer
        ? { d: 'M28 96C12 90 2 72 7 62C18 62 34 76 38 90ZM92 96C108 90 118 72 113 62C102 62 86 76 82 90Z', ...line(PINGU) }
        : { d: 'M26 88C12 98 6 118 12 128C24 128 36 114 38 98ZM94 88C108 98 114 118 108 128C96 128 84 114 82 98Z', ...line(PINGU) },
      { d: 'M60 22C88 22 102 46 102 82C102 122 88 144 60 144C32 144 18 122 18 82C18 46 32 22 60 22Z', ...line(PINGU) },
      { d: 'M60 50C68 38 92 42 92 66C92 80 88 88 86 96C90 124 80 140 60 140C40 140 30 124 34 96C32 88 28 80 28 66C28 42 52 38 60 50Z', fill: PINGU.belly },
      { d: 'M23 98C42 108 78 108 97 98L98 107C80 119 40 119 22 107Z', ...line({ ...PINGU, edge: '#8E1F38' }, '#F0566E', 3.4) },
      { d: 'M80 108L92 130L78 133L70 113Z', ...line({ ...PINGU, edge: '#8E1F38' }, '#F87C8F', 3.4) },
    ],
    face: (mood) => [
      cheeks(37, 83, 78, '#FFB2BE'),
      ...eyes(mood, [{ x: 45, y: 65 }, { x: 75, y: 65 }]),
      mood === 'celebrate' || mood === 'surprised'
        ? { d: 'M48 76C54 71 66 71 72 76C70 88 64 93 60 93C56 93 50 88 48 76Z', ...line({ ...PINGU, edge: '#8E4B00' }, PINGU.shade, 3.4) }
        : { d: 'M48 76C54 71 66 71 72 76C68 83 63 86 60 86C57 86 52 83 48 76Z', ...line({ ...PINGU, edge: '#8E4B00' }, PINGU.shade, 3.4) },
    ],
  },
  'bubo-owl': {
    ink: BUBO,
    body: (cheer) => [
      { d: 'M36 148V140M46 149V140M56 148V140M66 148V140M76 149V140M86 148V140', stroke: '#8E4B00', width: 8 },
      { d: 'M36 147V140M46 148V140M56 147V140M66 147V140M76 148V140M86 147V140', stroke: BUBO.shade, width: 4 },
      cheer
        ? { d: 'M28 96C10 88 -2 66 4 56C18 58 36 74 40 90ZM92 96C110 88 122 66 116 56C102 58 84 74 80 90Z', ...line(BUBO, '#7A58C6') }
        : { d: 'M28 80C12 92 8 118 18 130C32 126 40 110 40 92ZM92 80C108 92 112 118 102 130C88 126 80 110 80 92Z', ...line(BUBO, '#7A58C6') },
      { d: 'M20 52L14 14C30 17 42 24 50 31C56 29.4 64 29.4 70 31C78 24 90 17 106 14L100 52C104 64 104 80 102 96C98 126 84 143 60 143C36 143 22 126 18 96C16 80 16 64 20 52Z', ...line(BUBO) },
      { d: 'M60 96C78 96 86 106 84 118C81 132 72 139 60 139C48 139 39 132 36 118C34 106 42 96 60 96Z', fill: BUBO.belly },
      { d: 'M46 110Q50 116 54 110M66 110Q70 116 74 110M56 121Q60 127 64 121', stroke: '#B79BEA', width: 3.6 },
      { d: circle(40, 66, 21) + circle(80, 66, 21), ...line(BUBO, '#FFF4C9') },
    ],
    face: (mood) => [
      ...eyes(mood, [{ x: 43, y: 66 }, { x: 77, y: 66 }]),
      { d: 'M53 76C56 72 64 72 67 76C66 85 62 90 60 91C58 90 54 85 53 76Z', ...line({ ...BUBO, edge: '#8E4B00' }, BUBO.shade, 3.4) },
      cheeks(27, 93, 91, '#F09AC9', 5.4),
    ],
  },
  'draco-rainbow': {
    ink: DRACO,
    body: (cheer) => [
      { d: 'M82 142C102 148 116 136 114 120L120 116L108 106L102 120C100 130 92 132 82 126Z', ...line(DRACO) },
      {
        d: cheer
          ? 'M34 100C20 100 4 84 2 62C14 62 18 68 22 74C26 68 34 70 40 84ZM86 100C100 100 116 84 118 62C106 62 102 68 98 74C94 68 86 70 80 84Z'
          : 'M34 108C18 108 4 96 1 78C12 77 17 82 21 88C26 82 34 84 40 94ZM86 108C102 108 116 96 119 78C108 77 103 82 99 88C94 82 86 84 80 94Z',
        ...line({ ...DRACO, edge: '#93387C' }, '#FF9FDB'),
      },
      ...feet(DRACO, 'front', 0),
      ...torso(DRACO, 'front'),
      { d: 'M45 119H75M44 129H76', stroke: '#E0B843', width: 3.4 },
      ...arms(DRACO, 'front', cheer ? 'celebrate' : 'happy', 0),
      { d: 'M36 38C28 32 24 20 27 9C38 12 48 20 51 32ZM84 38C92 32 96 20 93 9C82 12 72 20 69 32Z', ...line({ ...DRACO, edge: '#8A5A00' }, '#FFD04A') },
      { d: 'M60 28C82 28 94 42 95 60C101 66 103 74 100 83C95 97 78 104 60 104C42 104 25 97 20 83C17 74 19 66 25 60C26 42 38 28 60 28Z', ...line(DRACO) },
      { d: 'M60 70C78 70 92 74 94 82C92 94 76 100 60 100C44 100 28 94 26 82C28 74 42 70 60 70Z', fill: '#C8EEFF' },
      { d: 'M54 30L60 17L66 30C62 33 58 33 54 30Z', ...line({ ...DRACO, edge: '#93387C' }, '#FF9FDB', 3.4) },
    ],
    face: (mood) => [
      cheeks(31, 89, 73, '#FFA6C9'),
      ...eyes(mood, [{ x: 42, y: 58 }, { x: 78, y: 58 }]),
      { d: ellipse(54, 77, 2.2, 1.8) + ellipse(66, 77, 2.2, 1.8), fill: DRACO.edge },
      ...mouth(mood, 60, 84, 11, DRACO.edge),
    ],
  },
  'bip-robot': {
    ink: BIP,
    body: (cheer) => [
      { d: 'M60 28V12', stroke: BIP.edge, width: 5 },
      { d: circle(60, 9, 7.4), ...line(BIP, '#FFCB3D', 3.6) },
      { d: 'M46 136V146M74 136V146', stroke: BIP.edge, width: 11 },
      { d: box(32, 142, 24, 9, 4.5) + box(64, 142, 24, 9, 4.5), ...line(BIP, '#F2654F', 3.6) },
      cheer
        ? { d: 'M34 112C22 108 12 98 13 88M86 112C98 108 108 98 107 88', stroke: BIP.edge, width: 11 }
        : { d: 'M34 110C24 112 18 120 19 128M86 110C96 112 102 120 101 128', stroke: BIP.edge, width: 11 },
      { d: cheer ? circle(12, 85, 8) + circle(108, 85, 8) : circle(18, 130, 8) + circle(102, 130, 8), ...line(BIP, '#F2654F', 3.6) },
      { d: box(32, 96, 56, 42, 13), ...line(BIP) },
      { d: box(41, 106, 38, 23, 8), fill: BIP.belly },
      { d: heart(60, 117.6, 8.4), fill: '#F2566E', stroke: '#8E1F38', width: 2.6 },
      { d: box(6, 54, 14, 26, 6) + box(100, 54, 14, 26, 6), ...line(BIP, '#F2654F', 3.6) },
      { d: box(15, 27, 90, 76, 25), ...line(BIP) },
      { d: 'M28 40C31 36 36 34 42 34', stroke: '#E4FBFF', width: 4.4 },
      { d: box(25, 43, 70, 47, 18), fill: '#1F2F4A', stroke: BIP.edge, width: 3.4 },
    ],
    face: (mood) => {
      const glow = '#7CF5E0';
      const eye = (x: number): Shape =>
        mood === 'celebrate'
          ? { d: `M${x - 7} 66Q${x} 53 ${x + 7} 66`, stroke: glow, width: 5 }
          : mood === 'blink'
            ? { d: `M${x - 7} 62H${x + 7}`, stroke: glow, width: 5 }
            : { d: ellipse(x, 62, mood === 'surprised' ? 8.4 : 6.6, mood === 'surprised' ? 9.6 : 7.8), fill: glow };
      const smile: Shape =
        mood === 'surprised'
          ? { d: ellipse(60, 78, 4.4, 4.8), fill: glow }
          : { d: `M${mood === 'curious' ? 55 : 51} 75Q60 ${mood === 'celebrate' ? 86 : 82} ${mood === 'curious' ? 67 : 69} 75`, stroke: glow, width: 4 };
      return [eye(43), eye(77), smile];
    },
  },
};

export function friendShapes(id: FriendId, mood: Mood = 'happy'): Shape[] {
  const { body, face } = FRIENDS[id];
  return [...body(mood === 'celebrate'), ...face(mood)];
}
