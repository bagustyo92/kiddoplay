import { box, circle, star, svgOf, type Shape } from './shapes';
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

/** `side` faces right; the renderer mirrors it for left. */
export type HatView = 'front' | 'side' | 'back';

const SHINE = 'rgba(255,255,255,0.7)';

function sunHat(view: HatView): Shape[] {
  const x = view === 'side' ? 16 : 9;
  const shapes: Shape[] = [
    { d: 'M-40 1C-40 -8 -20 -11 0 -11C20 -11 40 -8 40 1C40 10 22 13 0 13C-22 13 -40 10 -40 1Z', fill: '#EFB93F', stroke: '#7E500C', width: 3.6 },
    { d: 'M-33 5C-20 10 20 10 33 5', stroke: '#C98F1F', width: 2.4 },
    { d: 'M-23 -1C-24 -24 -14 -33 0 -33C14 -33 24 -24 23 -1C13 5 -13 5 -23 -1Z', fill: '#FFDC78', stroke: '#7E500C', width: 3.6 },
    { d: 'M-15 -20C-13 -26 -8 -28.6 -3 -29', stroke: '#FFF5CF', width: 3.4 },
    { d: 'M-22.6 -9C-12 -3.4 12 -3.4 22.6 -9L23 -1C13 5 -13 5 -23 -1Z', fill: '#4DA552', stroke: '#21602B', width: 2.6 },
  ];
  if (view === 'back') {
    return [...shapes, { d: 'M0 -2L-8 9L-1 7L4 12L4 0Z', fill: '#4DA552', stroke: '#21602B', width: 2.4 }];
  }
  return [
    ...shapes,
    { d: `M${x + 5} -21C${x + 6} -30 ${x + 13} -33 ${x + 15} -31C${x + 21} -32 ${x + 21} -25 ${x + 13} -19Z`, fill: '#5DBB46', stroke: '#21602B', width: 2.4 },
    { d: `M${x + 2} -20C${x + 8} -26 ${x + 17} -19 ${x + 13} -12C${x + 8} -5 ${x - 3} 2 ${x - 7} 1C${x - 9} -2 ${x - 4} -14 ${x + 2} -20Z`, fill: '#FF8A35', stroke: '#9B3E05', width: 2.8 },
    { d: `M${x + 1} -13L${x + 6} -10M${x - 3} -6L${x + 1} -3.6`, stroke: '#C9560C', width: 2 },
  ];
}

function beeCap(view: HatView): Shape[] {
  const lean = view === 'side' ? 7 : 0;
  const tip = (x: number, y: number): Shape[] => [
    { d: circle(x, y, 6.6), fill: '#FFC928', stroke: '#4A2B12', width: 3 },
    { d: circle(x - 2, y - 2.2, 1.7), fill: '#FFF3C4' },
  ];
  return [
    { d: `M-9 -26C-10 -38 -15 -43 ${-19 + lean} -46M9 -26C10 -38 15 -43 ${19 + lean} -46`, stroke: '#4A2B12', width: 4 },
    ...tip(-20 + lean, -48),
    ...tip(20 + lean, -48),
    { d: 'M-28 3C-30 -21 -16 -31 0 -31C16 -31 30 -21 28 3C16 11 -16 11 -28 3Z', fill: '#FFC928', stroke: '#4A2B12', width: 3.6 },
    { d: 'M-27.6 -12C-14 -5.6 14 -5.6 27.6 -12L26 -20C13 -14.6 -13 -14.6 -26 -20Z', fill: '#5B3718' },
    { d: 'M-28 3C-16 11 16 11 28 3L28.4 -3C15 4 -15 4 -28.4 -3Z', fill: '#5B3718', stroke: '#4A2B12', width: 2 },
    { d: 'M-14 -24.6C-10 -27 -6 -27.8 -2 -28', stroke: '#FFF3C4', width: 3.2 },
  ];
}

function tiara(view: HatView): Shape[] {
  const edge = '#12688F';
  const x = view === 'side' ? 8 : 0;
  return [
    {
      d: `M-28 4L${-27 + x * 0.6} -17L${-14 + x} -8L${x} -30L${14 + x} -8L${27 + x * 0.2} -17L28 4C16 12 -16 12 -28 4Z`,
      fill: '#7FE4F7',
      stroke: edge,
      width: 3.4,
    },
    { d: 'M-27 -2C-15 6 15 6 27 -2', stroke: '#C9F6FF', width: 3 },
    { d: circle(-27 + x * 0.6, -19, 4.6) + circle(27 + x * 0.2, -19, 4.6), fill: '#FFF7EE', stroke: edge, width: 2.6 },
    { d: circle(x, -33, 6), fill: '#FFF7EE', stroke: edge, width: 2.8 },
    view === 'back'
      ? { d: 'M-10 -4.6C-4 -2.6 4 -2.6 10 -4.6', stroke: '#4FBFDB', width: 3.4 }
      : { d: star(x, -8, 9.4), fill: '#FF86B8', stroke: '#A62C64', width: 2.6 },
    { d: circle(x - 2, -35, 1.7), fill: '#FFFFFF' },
  ];
}

function toque(view: HatView): Shape[] {
  const x = view === 'side' ? 13 : 9;
  const shapes: Shape[] = [
    {
      d: 'M-21 -9C-34 -12 -36 -30 -22 -33C-20 -45 -4 -49 3 -41C13 -48 30 -40 26 -28C36 -23 32 -10 21 -9L22 3C12 9 -12 9 -22 3Z',
      fill: '#FFFDF8',
      stroke: '#A8487A',
      width: 3.6,
    },
    { d: 'M-10 -12C-12 -18 -11 -22 -8 -26M4 -11V-22M14 -13C17 -17 17 -21 15 -25', stroke: '#E3C3D3', width: 2.8 },
    { d: 'M-21.6 -9C-10 -3.6 10 -3.6 21.6 -9L22 3C12 9 -12 9 -22 3Z', fill: '#FF8FBA', stroke: '#A8487A', width: 3 },
  ];
  if (view === 'back') return shapes;
  return [
    ...shapes,
    { d: `M${x} -30C${x + 1} -37 ${x + 5} -40 ${x + 10} -41`, stroke: '#3D7A35', width: 2.8 },
    { d: circle(x - 1, -26, 6.6), fill: '#EF3E57', stroke: '#8E1530', width: 2.8 },
    { d: circle(x - 3.2, -28.4, 1.8), fill: SHINE },
  ];
}

function beanie(): Shape[] {
  return [
    { d: star(0, -37, 11, 0.76, 9), fill: '#FFFFFF', stroke: '#24548F', width: 3 },
    { d: 'M-26 -1C-28 -23 -15 -32 0 -32C15 -32 28 -23 26 -1C14 6 -14 6 -26 -1Z', fill: '#57A5EE', stroke: '#24548F', width: 3.6 },
    { d: 'M-25 -13L-17 -19L-8.6 -12L0 -19L8.6 -12L17 -19L25 -13', stroke: '#FFFFFF', width: 3.6 },
    { d: 'M-30 -4C-14 4 14 4 30 -4C33 -2 33 6 30 8C14 15 -14 15 -30 8C-33 6 -33 -2 -30 -4Z', fill: '#FF7B8E', stroke: '#9C2C46', width: 3.4 },
    { d: 'M-20 2V9M-10 4.4V11.4M0 5V12M10 4.4V11.4M20 2V9', stroke: '#D9506A', width: 2.4 },
  ];
}

function wizardHat(view: HatView): Shape[] {
  const gold = '#FFD84A';
  const cone =
    view === 'side'
      ? 'M-24 0C-24 -18 -26 -36 -36 -46C-42 -52 -40 -59 -33 -57C-14 -54 8 -32 24 0C13 6 -13 6 -24 0Z'
      : 'M-24 0C-17 -20 -12 -40 4 -52C10 -57 20 -54 22 -47C15 -48 12 -44 13 -38C16 -24 20 -10 24 0C13 6 -13 6 -24 0Z';
  return [
    { d: 'M-39 2C-39 -6 -20 -9 0 -9C20 -9 39 -6 39 2C39 10 22 13 0 13C-22 13 -39 10 -39 2Z', fill: '#6D43BE', stroke: '#35186F', width: 3.6 },
    { d: cone, fill: '#8E61E6', stroke: '#35186F', width: 3.6 },
    { d: 'M-22 -7C-12 -1.6 12 -1.6 22 -7L24 0C13 6 -13 6 -24 0Z', fill: gold, stroke: '#8A5A00', width: 2.6 },
    ...(view === 'back'
      ? [{ d: star(-6, -20, 4.6) + star(7, -14, 3.6), fill: gold } satisfies Shape]
      : [{ d: star(view === 'side' ? -3 : 0, -23, 8.4), fill: gold, stroke: '#8A5A00', width: 2 } satisfies Shape]),
  ];
}

function rainbowHalo(): Shape[] {
  const arc = (r: number) => `M${-r} 2A${r} ${r} 0 0 1 ${r} 2`;
  const puff = (x: number): Shape => ({
    d: `M${x - 11} 9C${x - 18} 7 ${x - 16} -2 ${x - 9} -2C${x - 8} -10 ${x + 4} -11 ${x + 6} -4C${x + 15} -6 ${x + 18} 6 ${x + 10} 9Z`,
    fill: '#FFFFFF',
    stroke: '#6D8FC9',
    width: 3,
  });
  return [
    { d: arc(25), stroke: '#3E4E8F', width: 22 },
    { d: arc(32), stroke: '#FF6B7F', width: 5.4 },
    { d: arc(27), stroke: '#FFB73D', width: 5.4 },
    { d: arc(22.4), stroke: '#5FCB6E', width: 5 },
    { d: arc(18), stroke: '#5AA9F5', width: 4.6 },
    puff(-26),
    puff(26),
  ];
}

function astroHelmet(view: HatView): Shape[] {
  const edge = '#2F3E63';
  const shell: Shape[] = [
    { d: 'M0 -31V-42', stroke: edge, width: 4 },
    { d: circle(0, -45, 5.6), fill: '#FFC928', stroke: edge, width: 3 },
    { d: 'M-30 5C-34 -20 -18 -33 0 -33C18 -33 34 -20 30 5C16 12 -16 12 -30 5Z', fill: '#EEF2F8', stroke: edge, width: 3.6 },
  ];
  const rim: Shape = { d: 'M-31 1C-16 9 16 9 31 1C34 3 34 9 31 11C16 18 -16 18 -31 11C-34 9 -34 3 -31 1Z', fill: '#F2654F', stroke: '#8C2417', width: 3 };
  if (view === 'back') return [...shell, { d: box(-10, -21, 20, 14, 4), fill: '#C9D2E3', stroke: edge, width: 2.6 }, rim];
  const x = view === 'side' ? 7 : 0;
  return [
    ...shell,
    { d: `M${-20 + x} -16C${-20 + x} -24 ${20 + x * 0.6} -24 ${20 + x * 0.6} -16C${20 + x * 0.6} -5 ${-20 + x} -5 ${-20 + x} -16Z`, fill: '#46BDEB', stroke: '#14618F', width: 3 },
    { d: `M${-13 + x} -17C${-10 + x} -19 ${-6 + x} -19.6 ${-2 + x} -19.6`, stroke: '#E4F8FF', width: 3 },
    rim,
  ];
}

/**
 * The hat for one facing, around the point where its brim meets the head. One unit is one unit
 * of the 120-wide figures in castArt.ts.
 */
export function hatShapes(hatId: string, view: HatView = 'front'): Shape[] {
  switch (hatId) {
    case 'carrot-crown':
      return sunHat(view);
    case 'honey-beret':
      return beeCap(view);
    case 'bubble-tiara':
      return tiara(view);
    case 'chef-toque':
      return toque(view);
    case 'pom-beanie':
      return beanie();
    case 'star-wizard':
      return wizardHat(view);
    case 'rainbow-halo':
      return rainbowHalo();
    case 'astro-helmet':
      return astroHelmet(view);
    default:
      return [];
  }
}

/** Hat on its own, for shelves and gifts. Locked hats are one flat silhouette. */
export function hatSvg(hatId: string, locked = false): string {
  const shapes = hatShapes(hatId);
  const flat = '#A08D7A';
  return svgOf(
    locked ? shapes.map((s) => ({ ...s, fill: s.fill && flat, stroke: flat, alpha: undefined })) : shapes,
    '-44 -62 88 88'
  );
}
