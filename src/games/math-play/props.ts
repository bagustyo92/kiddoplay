import { at, box, disc, line, mix, shine, solid, tone } from './draw';

/**
 * Classroom furniture and materials. Every prop stands on y = 0 with x = 0 at its middle, so the map
 * corners and the play table place the same drawing at any size. Wood and wall colours are CSS
 * variables because the classroom has a day and a bedtime version.
 */
const WOOD = 'var(--mp-wood)';
const WOOD_LT = 'var(--mp-wood-lt)';
const WOOD_DK = 'var(--mp-wood-dk)';
const WOOD_INK = 'var(--mp-wood-ink)';

const paint = (color: string) => ({
  base: color,
  light: mix(color, '#ffffff', 0.32),
  dark: mix(color, '#1d1a2b', 0.2),
  ink: mix(color, '#1d1420', 0.62),
});

const PETALS = ['#EE5A6F', '#FFC83D', '#F48FB8', '#8E7BE0', '#FF9A3D'];

function flower(x: number, y: number, color: string, size = 1): string {
  const ink = mix(color, '#1d1420', 0.55);
  return at(
    x,
    y,
    `<path d="M0-11C3.4-11 5.4-8.4 4.8-5.6C7.4-7.2 10.8-5.8 11.4-2.6C12 .6 9.8 3 7 3C9 5.2 8.6 8.6 6 10.2C3.2 12 0 10.6-.6 7.8C-1.6 10.4-5 11.4-7.4 9.4C-10 7.4-9.8 4-7.6 2.4C-10.4 2.2-12.2-.8-11.2-3.8C-10.2-6.6-6.8-7.6-4.6-5.8C-5-8.6-3.2-11 0-11Z" fill="${color}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>${disc(0, 0, 3.6, '#FFF0B8', ink, 1.6)}`,
    size
  );
}

const STALKS: ReadonlyArray<ReadonlyArray<readonly [x: number, y: number]>> = [
  [[0, -44]],
  [[-13, -36], [12, -50]],
  [[-17, -32], [1, -54], [18, -34]],
  [[-23, -28], [-11, -54], [9, -36], [21, -58]],
  [[-26, -28], [-15, -52], [0, -32], [13, -56], [26, -32]],
];

/** Window box plant with exactly `count` flowers, or a bare sprout while the stage is locked. */
export function sillPlant(count: number, inBloom: boolean): string {
  if (!inBloom) {
    return (
      line('M0 2C0-6 0-10 1-16', '#3F7D33', 3.4) +
      solid('M1-14C-3-23-12-25-18-22C-16-14-8-10 1-14Z', '#8CC663', '#2F5F26') +
      solid('M1-15C4-24 12-28 19-26C18-17 10-11 1-15Z', '#A5D67C', '#2F5F26')
    );
  }
  const spots = STALKS[count - 1];
  const stems = spots.map(([x, y]) => line(`M${x * 0.3} 2C${x * 0.4} ${y * 0.4} ${x} ${y * 0.6} ${x} ${y}`, '#3F7D33', 3)).join('');
  const leaves =
    solid('M-2-6C-10-15-20-14-25-9C-20-3-10-1-2-6Z', '#7DBB55', '#2F5F26') +
    solid('M2-6C8-17 19-16 25-10C20-3 10-1 2-6Z', '#97CE6C', '#2F5F26');
  return stems + leaves + spots.map(([x, y], i) => flower(x, y, PETALS[(i + count) % PETALS.length], count > 3 ? 0.82 : 0.92)).join('');
}

/** Pot with a leafy plant, for the play table. */
export const pottedPlant = (): string =>
  line('M0-44C-2-62-10-76-20-84M0-44C2-66 6-84 4-100M0-44C6-60 16-70 28-74', '#3F7D33', 4) +
  solid('M-18-82C-34-84-44-96-42-110C-28-110-16-100-18-82Z', '#7DBB55', '#2F5F26', line('M-22-88C-28-94-32-100-36-104', '#2F5F26', 1.8)) +
  solid('M4-96C-6-108-4-124 6-132C16-122 16-106 4-96Z', '#97CE6C', '#2F5F26', line('M5-102C6-110 6-118 6-124', '#2F5F26', 1.8)) +
  solid('M26-74C26-90 38-100 52-98C52-84 42-72 26-74Z', '#7DBB55', '#2F5F26', line('M31-79C37-86 42-90 47-93', '#2F5F26', 1.8)) +
  solid('M-3-52C-20-56-34-48-36-36C-22-32-8-38-3-52Z', '#97CE6C', '#2F5F26') +
  solid('M4-54C18-60 34-52 36-40C24-34 8-40 4-54Z', '#7DBB55', '#2F5F26') +
  solid('M-22-36H22L17-3C16.6-1 15-0 13 0H-13C-15 0-16.6-1-17-3Z', '#D9703F', '#7A3214', tone('M10-36H22L17-3C16.6-1 15 0 13 0H4Z', '#BD5829')) +
  solid('M-26-46H26V-34H-26Z', '#E88552', '#7A3214', tone('M12-46H26V-34H12Z', '#CC6635'));

export const wateringCan = (): string =>
  line('M18-44C44-52 48-16 20-12', '#1F5E72', 8) +
  line('M18-44C44-52 48-16 20-12', '#4FB0C9', 3.4) +
  solid('M-22-22L-50-46L-44-52L-20-38Z', '#4FB0C9', '#1F5E72') +
  solid('M-58-46L-42-60L-38-55L-53-41Z', '#8FD8E6', '#1F5E72') +
  solid('M-22-44H20L24-4C24-1.6 22.4 0 20 0H-22C-24.4 0-26-1.6-26-4Z', '#63BFD6', '#1F5E72', tone('M8-44H20L24-4C24-1.6 22.4 0 20 0H6Z', '#439FB8'), shine('M-18-34L-20-12', 3.4)) +
  solid('M-24-50H22V-42H-24Z', '#8FD8E6', '#1F5E72');

function cube(size: number, color: string): string {
  const c = paint(color);
  const h = size / 2;
  const lift = size * 0.2;
  return (
    solid(`M${-h} ${-size}L${-h + lift} ${-size - lift}H${h + lift}L${h} ${-size}Z`, c.light, c.ink) +
    solid(`M${h} ${-size}L${h + lift} ${-size - lift}V${-lift}L${h} 0Z`, c.dark, c.ink) +
    solid(`M${-h} ${-size}H${h}V0H${-h}Z`, c.base, c.ink, shine(`M${-h + 5} ${-size + 6}V${-size * 0.45}`, 2.6, 0.45))
  );
}

/** The Montessori pink tower: one shape, five sizes. */
export const pinkTower = (): string => {
  let y = 0;
  return [38, 31, 24, 17, 11]
    .map((size) => {
      const block = at(0, y, cube(size, '#F07FA6'));
      y -= size;
      return block;
    })
    .join('');
};

/** Knobbed cylinders, small to large. */
export const cylinders = (): string =>
  [
    [-45, 11, 20, '#EE5A4F'],
    [-20, 13, 27, '#FFC83D'],
    [9, 15, 34, '#5AAE61'],
    [42, 17, 41, '#4A90D0'],
  ]
    .map(([x, r, h, color]) => {
      const c = paint(color as string);
      const rx = r as number;
      const top = -(h as number);
      const lid = rx * 0.3;
      return at(
        x as number,
        -4,
        solid(`M${-rx} ${top}V0C${-rx} ${lid * 1.4} ${rx} ${lid * 1.4} ${rx} 0V${top}C${rx} ${top + lid * 1.4} ${-rx} ${top + lid * 1.4} ${-rx} ${top}Z`, c.base, c.ink, shine(`M${-rx + 5} ${top + 9}V-6`, 2.8, 0.5)) +
          `<ellipse cx="0" cy="${top}" rx="${rx}" ry="${lid}" fill="${c.light}" stroke="${c.ink}" stroke-width="2.2"/>` +
          line(`M0 ${top}V${top - 6}`, c.ink, 3) +
          disc(0, top - 9, 4, WOOD_LT, WOOD_INK, 2)
      );
    })
    .join('');

export const weights = (): string =>
  [
    [-30, 16, 34],
    [4, 13, 26],
    [31, 10, 19],
  ]
    .map(([x, r, h]) =>
      at(
        x,
        0,
        solid(`M${-r * 0.42} ${-h}V${-h - 5}C${-r * 0.8} ${-h - 13} ${r * 0.8} ${-h - 13} ${r * 0.42} ${-h - 5}V${-h}Z`, '#F3C04B', '#7F5200') +
          solid(`M${-r} ${-h + 4}Q${-r} ${-h} ${-r + 4} ${-h}H${r - 4}Q${r} ${-h} ${r} ${-h + 4}V-3Q${r} 0 ${r - 3} 0H${-r + 3}Q${-r} 0 ${-r}-3Z`, '#E5A42B', '#7F5200', tone(`M${r * 0.3} ${-h}H${r - 4}Q${r} ${-h} ${r} ${-h + 4}V-3Q${r} 0 ${r - 3} 0H${r * 0.3}Z`, '#C98715'), shine(`M${-r + 5} ${-h + 7}V-8`, 2.8))
      )
    )
    .join('');

const wheel = (x: number, y: number, r: number): string =>
  disc(x, y, r, '#E5433D', '#5E1520', 2.6) + disc(x, y, r * 0.42, '#FFD35C', '#5E1520', 2);

/** Wooden steam engine facing left, the way the wagons follow it. */
export const engine = (): string =>
  solid('M-34-46H-22V-60H-34Z', '#3A4A5A', '#141E28') +
  solid('M-40-68H-16L-20-58H-36Z', '#536779', '#141E28') +
  solid('M-42-46H8V-16H-42C-47-16-50-22-50-31C-50-40-47-46-42-46Z', '#3E9BD0', '#123F5C', tone('M-50-28H8V-16H-42C-46-16-49-20-50-28Z', '#2B7FB3'), shine('M-40-39H-14', 3.2)) +
  line('M-12-46V-16', '#FFD35C', 4) +
  solid('M4-66H36V-16H4Z', '#E5433D', '#5E1520', tone('M26-66H36V-16H26Z', '#C22F33')) +
  solid('M11-56H28V-38H11Z', '#CDEFF7', '#5E1520') +
  solid('M-2-74H42V-65H-2Z', '#FFD35C', '#7F5200') +
  solid('M-50-18H40V-10H-50Z', '#FFD35C', '#7F5200') +
  solid('M-50-16L-62-3H-46L-42-10Z', '#E5433D', '#5E1520') +
  disc(-50, -31, 5, '#FFF3C4', '#123F5C', 2.2) +
  wheel(-32, -7, 9.6) +
  wheel(-8, -7, 9.6) +
  wheel(22, -10, 13);

const WAGON_PAINT = ['#5AAE61', '#F2A33A', '#4A90D0', '#E46A8C', '#8E7BE0'];

/** Flat wagon. The number tile that rides on it is a real button. */
export function wagon(index: number, width = 66): string {
  const c = paint(WAGON_PAINT[index % WAGON_PAINT.length]);
  const h = width / 2;
  return (
    line(`M${-h - 9}-14H${-h}`, WOOD_INK, 4) +
    solid(`M${-h}-24H${h}V-12Q${h}-10 ${h - 3}-10H${-h + 3}Q${-h}-10 ${-h}-12Z`, c.base, c.ink, tone(`M${-h}-16H${h}V-10H${-h}Z`, c.dark)) +
    wheel(-h * 0.56, -6, 8.4) +
    wheel(h * 0.56, -6, 8.4)
  );
}

export function rails(d: string): string {
  return (
    `<path d="${d}" fill="none" stroke="${WOOD_INK}" stroke-width="17"/>` +
    `<path d="${d}" fill="none" stroke="${WOOD}" stroke-width="12"/>` +
    `<path d="${d}" fill="none" stroke="${WOOD_DK}" stroke-width="12" stroke-dasharray="3 14"/>` +
    `<path d="${d}" fill="none" stroke="${WOOD_LT}" stroke-width="4"/>`
  );
}

export function backpack(color: string): string {
  const c = paint(color);
  return (
    line('M-8-66C-8-78 8-78 8-66', c.ink, 4) +
    solid('M-24-44C-24-60-14-68 0-68C14-68 24-60 24-44V-8C24-3 21 0 16 0H-16C-21 0-24-3-24-8Z', c.base, c.ink, tone('M12-65C20-62 24-54 24-44V-8C24-3 21 0 16 0H8C14-18 16-44 12-65Z', c.dark), shine('M-16-46C-16-54-11-59-5-60', 3)) +
    solid('M-16-30H16V-8C16-6 14.6-5 13-5H-13C-14.6-5-16-6-16-8Z', c.light, c.ink) +
    line('M-16-22H16', c.ink, 2.4) +
    solid('M-4-26H4V-17H-4Z', '#FFD35C', '#7F5200')
  );
}

export const fishNet = (): string =>
  line('M6-34L40-104', WOOD_INK, 9) +
  line('M6-34L40-104', WOOD, 4) +
  '<path d="M-34-40C-36-12-20 0-6 0C10 0 22-12 14-30Z" fill="#E9FBFF" fill-opacity=".72" stroke="#3E7F92" stroke-width="2.4"/>' +
  line('M-28-24L-4-1M-32-36L10-6M-20-38L15-18M10-31L-16-2M-4-34L-28-14M-18-38L-33-26', '#3E7F92', 1.6) +
  '<ellipse cx="-10" cy="-36" rx="25" ry="8" transform="rotate(12 -10 -36)" fill="none" stroke="#1F5E72" stroke-width="5"/>';

export const fishBowl = (): string =>
  '<path d="M-30-74H30C44-62 52-48 52-34C52-12 36 0 0 0C-36 0-52-12-52-34C-52-48-44-62-30-74Z" fill="var(--mp-glass)"/>' +
  tone('M-49-50C-30-56-14-44 2-50C18-56 34-46 49-50C51-45 52-40 52-34C52-12 36 0 0 0C-36 0-52-12-52-34C-52-40-51-45-49-50Z', '#4FB6CF') +
  tone('M-44-14C-26-22 20-24 45-13C38-4 24 0 0 0C-24 0-37-4-44-14Z', '#F2D493') +
  line('M-28-10C-34-22-24-28-30-40M-20-9C-16-20-24-26-19-34', '#3F8F56', 4) +
  at(14, -32, solid('M-16 0C-12-9 2-10 9-2L18-9C16-3 16 4 18 9L9 3C2 10-12 9-16 0Z', '#F9793A', '#8A3A0C', tone('M-5-7C-2-3-2 4-5 7L1 7C4 3 4-3 1-7Z', '#FFF3DC')) + disc(-10, -1.6, 1.8, '#232B30'), 0.92) +
  '<path d="M-30-74H30C44-62 52-48 52-34C52-12 36 0 0 0C-36 0-52-12-52-34C-52-48-44-62-30-74Z" fill="none" stroke="#1F5E72" stroke-width="2.8"/>' +
  '<path d="M-34-76H34" stroke="#1F5E72" stroke-width="6" stroke-linecap="round"/>' +
  shine('M-40-46C-40-34-37-24-30-17', 4);

export function pillar(kind: 'cylinder' | 'cubes' | 'arch', height: number, color: string): string {
  const c = paint(color);
  if (kind === 'cylinder') {
    return solid(`M-13 ${-height}H13V0H-13Z`, c.base, c.ink, tone(`M4 ${-height}H13V0H4Z`, c.dark), shine(`M-7 ${-height + 8}V-10`, 3, 0.5));
  }
  if (kind === 'cubes') {
    const half = height / 2;
    const d = paint(mix(color, '#FFC83D', 0.75));
    return (
      solid(`M-16 ${-half}H16V0H-16Z`, c.base, c.ink, tone(`M6 ${-half}H16V0H6Z`, c.dark)) +
      solid(`M-16 ${-height}H16V${-half}H-16Z`, d.base, d.ink, tone(`M6 ${-height}H16V${-half}H6Z`, d.dark))
    );
  }
  return solid(
    `M-30 ${-height}H30V0H16V${-height * 0.42}C16 ${-height * 0.86}-16 ${-height * 0.86}-16 ${-height * 0.42}V0H-30Z`,
    c.base,
    c.ink,
    tone(`M20 ${-height}H30V0H20Z`, c.dark),
    shine(`M-23 ${-height + 8}V-12`, 3, 0.45)
  );
}

/** Three loose building blocks for the play table. */
export const blockStack = (): string =>
  at(-26, 0, cube(40, '#4A90D0')) + at(22, 0, pillar('cylinder', 34, '#5AAE61')) + at(-26, -40, solid('M-20 0L0-32L20 0Z', '#E5433D', '#5E1520', tone('M0-32L20 0H6Z', '#C22F33')));

export const paperBoat = (): string =>
  solid('M0-30L16-12H-14Z', '#FFFDF4', '#4A5560', tone('M0-30L16-12H4Z', '#DDE3E8')) +
  solid('M-28-13L-2-13L28-13L17 0H-17Z', '#FFFDF4', '#4A5560', tone('M4-13H28L17 0H8Z', '#DDE3E8'));

/** Chalk stick lying down. */
export function chalk(color: string, length = 26): string {
  return `<path d="M${-length / 2}-4H${length / 2}" stroke="#23332E" stroke-width="9" stroke-linecap="round"/><path d="M${-length / 2}-4H${length / 2}" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;
}

export const chalkJar = (): string =>
  [
    [-14, -12, '#FFFDF4'],
    [-4, -4, '#F7C64A'],
    [6, 5, '#F48FB8'],
    [15, 13, '#7FCDE6'],
  ]
    .map(([x, turn, color]) => at(x as number, -30, `<path d="M0 0V-36" stroke="#23332E" stroke-width="13" stroke-linecap="round"/><path d="M0 0V-36" stroke="${color}" stroke-width="8.4" stroke-linecap="round"/>`, 1, turn as number))
    .join('') +
  solid('M-25-46H25L21-4C20.6-1.4 19 0 16.6 0H-16.6C-19 0-20.6-1.4-21-4Z', '#E46A8C', '#6E1F3C', tone('M10-46H25L21-4C20.6-1.4 19 0 16.6 0H8Z', '#C94E74'), shine('M-17-36L-14-12', 3.4)) +
  line('M-24-34H24', '#FFE1EA', 4);

export const eraser = (): string =>
  solid('M-26-14H26V0H-26Z', '#5A6B78', '#1E2A33', line('M-18-8V-2M-8-8V-2M2-8V-2M12-8V-2', '#8A9BA8', 2)) +
  solid('M-26-24Q-26-27-23-27H23Q26-27 26-24V-13H-26Z', WOOD, WOOD_INK, tone('M-26-18H26V-13H-26Z', WOOD_DK));

export const globe = (): string =>
  solid('M-20 0C-20-8-10-11 0-11C10-11 20-8 20 0Z', WOOD, WOOD_INK) +
  line('M0-10V-18', WOOD_INK, 5) +
  line('M-26-66C-36-38-16-14 14-20', WOOD_INK, 6) +
  line('M-26-66C-36-38-16-14 14-20', WOOD_LT, 2.4) +
  disc(0, -46, 26, '#5DBBDC', '#1C4F68', 2.6) +
  tone('M-16-62C-8-66 0-64 2-58C2-52-6-52-8-46C-10-40-18-42-22-48C-22-54-20-58-16-62ZM8-46C16-50 24-46 25-42C24-34 18-26 10-23C6-28 10-34 6-38C3-41 4-44 8-46ZM-8-26C-4-28 0-26 0-22C-4-21-7-22-8-26Z', '#7DC05A') +
  shine('M10-66C16-63 20-59 22-54', 3.4);

/** Counting frame: ten beads a rod, the top rows pushed over. */
export const abacus = (): string => {
  const rod = (y: number, color: string, left: number): string =>
    line(`M-38 ${y}H38`, '#7C8790', 2.6) +
    Array.from({ length: 5 }, (_, i) => {
      const x = i < left ? -31 + i * 11 : 31 - (4 - i) * 11;
      return `<ellipse cx="${x}" cy="${y}" rx="5" ry="7" fill="${color}" stroke="${mix(color, '#1d1420', 0.6)}" stroke-width="2"/>`;
    }).join('');
  return (
    solid('M-48-78H-38V0H-48ZM38-78H48V0H38Z', WOOD, WOOD_INK) +
    rod(-60, '#E5433D', 3) +
    rod(-40, '#FFC83D', 2) +
    rod(-20, '#4A90D0', 4) +
    solid('M-52-84H52V-74H-52ZM-52-6H52V4H-52Z', WOOD_LT, WOOD_INK)
  );
};

export function books(): string {
  const lay = (y: number, w: number, h: number, x: number, color: string): string => {
    const c = paint(color);
    return (
      box(x - w / 2, y - h, w, h, 4, c.base, c.ink) +
      tone(`M${x + w / 2 - 20} ${y - h + 3.2}H${x + w / 2}V${y - 3.2}H${x + w / 2 - 20}Z`, '#FFF6E0') +
      line(`M${x + w / 2 - 18} ${y - h / 2}H${x + w / 2 - 2}`, '#CDB88C', 1.6) +
      line(`M${x - w / 2 + 10} ${y - h + 2}V${y - 2}M${x - w / 2 + 16} ${y - h + 2}V${y - 2}`, c.light, 2.2)
    );
  };
  return lay(0, 74, 16, 0, '#4A90D0') + lay(-16, 62, 14, 4, '#F2A33A') + lay(-30, 68, 15, -3, '#5AAE61');
}

export const pencilCup = (): string =>
  [
    [-12, -10, '#FFC83D'],
    [0, 2, '#E5433D'],
    [12, 11, '#4A90D0'],
  ]
    .map(([x, turn, color]) => {
      const c = paint(color as string);
      return at(x as number, -28, solid('M-5 0V-38L0-50L5-38V0Z', c.base, c.ink, tone('M-5-38L0-50L5-38Z', '#F6E3BE'), tone('M-1.8-46L0-50L1.8-46Z', c.ink)), 1, turn as number);
    })
    .join('') +
  solid('M-21-40H21L18-4C17.8-1.4 16.4 0 14 0H-14C-16.4 0-17.8-1.4-18-4Z', '#6CC4B0', '#1E574B', tone('M8-40H21L18-4C17.8-1.4 16.4 0 14 0H6Z', '#4DA793'), shine('M-14-32L-12-10', 3.2));

export const wallClock = (): string =>
  disc(0, 0, 31, WOOD, WOOD_INK, 2.8) +
  disc(0, 0, 24, 'var(--mp-paper)', WOOD_INK, 2.2) +
  line('M0-19V-16M0 19V16M-19 0H-16M19 0H16', '#4A5560', 3) +
  line('M0 0V-13M0 0L9 6', '#2E3B36', 3.6) +
  disc(0, 0, 2.8, '#E5433D');
