import { box, circle, ellipse, heart, placed, poly, star, type Shape } from './shapes';
import type { GateColor, PropId } from './types';

/** Story things on a 48 unit square around 0,0, so they can be placed, spun and scaled freely. */
export const PROP_BOX = '-26 -26 52 52';

const W = 2.8;
const SHINE = '#FFFFFF';
const FACE = '#2A1C22';

const part = (d: string, fill: string, stroke?: string, width = W): Shape => ({ d, fill, ...(stroke ? { stroke, width } : {}) });
const stroke = (d: string, color: string, width = W): Shape => ({ d, stroke: color, width });

/** A tiny face, for the things a toddler would call "him". */
const smile = (x: number, y: number, k = 1): Shape[] => [
  part(ellipse(x - 5 * k, y, 1.7 * k, 2.1 * k) + ellipse(x + 5 * k, y, 1.7 * k, 2.1 * k), FACE),
  stroke(`M${x - 2.6 * k} ${y + 3 * k}Q${x} ${y + 5.8 * k} ${x + 2.6 * k} ${y + 3 * k}`, FACE, 1.7 * k),
];

export const starShapes = (r = 21): Shape[] => [
  part(star(0, 1.4, r, 0.54), '#FFC92E', '#9A5B00', 3),
  part(star(-1, -0.4, r * 0.66, 0.56), '#FFE07A'),
  stroke(`M${-r * 0.36} ${-r * 0.2}L${-r * 0.12} ${-r * 0.48}`, SHINE, 2.4),
];

const cloudShapes = (fill: string, light: string, edge: string): Shape[] => [
  part('M-15 14C-25 13 -25 -1 -15 -2C-15 -13 0 -17 5 -8C13 -13 23 -5 18 2C25 5 23 14 14 14Z', fill, edge),
  stroke('M-9 -5C-7 -9 -3 -10.4 0 -9', light, 2.8),
  part(ellipse(-10, 7, 2.6, 1.8) + ellipse(12, 7, 2.6, 1.8), '#FF8FA8'),
  ...smile(1, 3.6, 1.05),
];

const honeycomb = (x: number, y: number, r: number) =>
  poly(...[0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r] as const));

const PROPS: Record<PropId, () => Shape[]> = {
  seed: () => [
    part('M0 -20C13 -9 15 6 9 14C4 20 -4 20 -9 14C-15 6 -13 -9 0 -20Z', '#D08A43', '#6B3A12'),
    stroke('M-3 -9C-8 -2 -8 5 -5 10', '#F2BE7D', 3),
    stroke('M3 -12C7 -5 8 3 6 9', '#A5662A', 2.2),
  ],
  'watering-can': () => [
    stroke('M9 -10C24 -14 25 9 10 10', '#17618C', 5.4),
    stroke('M9 -10C24 -14 25 9 10 10', '#58BDEB', 2),
    part('M-11 3L-21 -10L-17 -13L-6 -4Z', '#3FA6DB', '#17618C'),
    part('M-24 -9L-15 -17L-13 -13L-21 -6Z', '#FFD35A', '#8A5A00', 2.4),
    part('M-11 -8H12L14 14C14 18 -13 18 -13 14Z', '#58BDEB', '#17618C'),
    part(ellipse(0.5, -8, 11.5, 3.4), '#2F8FC4', '#17618C'),
    part(heart(1, 5, 5), '#FFFFFF'),
    part(circle(-22, 1, 1.9) + circle(-17, 6, 1.9), '#58BDEB'),
  ],
  sprout: () => [
    part('M-15 13C-13 5 13 5 15 13C15 19 -15 19 -15 13Z', '#A9693B', '#5E3214'),
    stroke('M0 9C0 2 0 -4 1 -9', '#2C7A35', 4),
    part('M1 -6C-4 -18 -16 -18 -20 -15C-18 -6 -9 -1 1 -6Z', '#6CCB57', '#2C7A35'),
    part('M1 -9C4 -21 16 -22 20 -19C19 -9 11 -3 1 -9Z', '#8ADB68', '#2C7A35'),
    stroke('M-14 -12L-5 -8M15 -16L6 -11', '#2C7A35', 1.8),
  ],
  'giant-carrot': () => [
    part('M5 -11C1 -20 6 -25 10 -21C13 -26 20 -23 17 -17C23 -17 24 -11 18 -9C15 -7 9 -7 5 -11Z', '#5DBB46', '#236B26'),
    part('M-2 -13C7 -16 16 -7 13 2C8 12 -10 21 -20 20C-22 11 -13 -8 -2 -13Z', '#FF8A35', '#9B3E05'),
    stroke('M-4 -5L2 -1M3 7L-3 3M-11 6L-6 9', '#D9620F', 2.6),
    stroke('M-1 -9C-6 -6 -9 -2 -11 2', '#FFC08A', 2.6),
  ],
  'picnic-basket': () => [
    stroke('M-14 -2C-13 -23 13 -23 14 -2', '#6B3A12', 6),
    stroke('M-14 -2C-13 -23 13 -23 14 -2', '#D99A55', 2.6),
    part('M-19 -2H19L15 16C15 18 -15 18 -15 16Z', '#DDA05A', '#6B3A12'),
    stroke('M-15 6H15M-9 0L-7 16M0 0V16M9 0L7 16', '#B0732F', 2.2),
    part('M-20 -5H20V1C15 7 11 1 7 5C3 8 -2 1 -6 5C-11 8 -16 2 -20 2Z', '#F2566E', '#8E1F38'),
    part(circle(-11, -1, 1.8) + circle(0, -1, 1.8) + circle(11, -1, 1.8), '#FFFFFF'),
  ],
  'flower-star': () => [
    part([0, 1, 2, 3, 4].map((i) => circle(Math.sin(i * 1.2566) * 11, -Math.cos(i * 1.2566) * 11, 9)).join(''), '#FF9CC4', '#A23366'),
    part([0, 1, 2, 3, 4].map((i) => circle(Math.sin(i * 1.2566) * 9, -Math.cos(i * 1.2566) * 9, 7)).join(''), '#FFB6D3'),
    part(circle(0, 0, 8), '#FFD23F', '#9A5B00', 2.6),
    ...smile(0, -1, 0.72),
  ],
  bee: () => [
    part(ellipse(-5, -12, 8, 9) + ellipse(8, -13, 8, 9), '#E4F6FF', '#4C7FA3', 2.4),
    part('M-20 4L-24 8L-18 9Z', '#3F2814', '#3F2814', 2),
    part('M-19 5C-19 -6 -7 -10 2 -10C14 -10 21 -3 21 5C21 14 13 18 2 18C-9 18 -19 15 -19 5Z', '#FFCB33', '#4A2B12'),
    part('M-9 -7C-5 -9 -2 -9.8 0 -9.9C-3 0 -3 9 0 17.8C-4 17.8 -7 17 -9 16C-12 8 -12 0 -9 -7Z', '#4A2B12'),
    part(circle(13, 2.6, 2.6), FACE),
    part(circle(14, 1.6, 0.9), SHINE),
    stroke('M10 9Q14 12.4 17 8', FACE, 2),
    part(ellipse(8, 8.4, 2.4, 1.7), '#FF9A5C'),
  ],
  'honey-jar': () => [
    part('M-14 -7C-21 -1 -20 18 -12 19H12C20 18 21 -1 14 -7Z', '#FFB92E', '#8A5000'),
    part('M-15 -7C-14 -1 -9 2 -7 -1C-5 -4 -3 5 0 5C4 5 3 -4 7 -2C10 0 14 -2 15 -7Z', '#FFE08A'),
    part(box(-16, -17, 32, 10, 4), '#FFF1CC', '#8A5000'),
    part(box(-9, 4, 18, 11, 4), '#FFF6DE', '#8A5000', 2),
    part(honeycomb(0, 9.4, 4), '#FFB92E'),
  ],
  'berry-bunch': () => [
    stroke('M0 -8C0 -14 3 -18 8 -20', '#2C7A35', 3.4),
    part('M2 -13C-6 -22 -16 -20 -18 -14C-12 -9 -4 -8 2 -13Z', '#6CCB57', '#2C7A35'),
    part(circle(-9, 1, 9.4), '#6A74E8', '#2E2F86'),
    part(circle(10, 0, 9.4), '#7F5DE0', '#3A2286'),
    part(circle(0, 11, 9.4), '#5C8CF0', '#23428F'),
    part(circle(-12, -2, 2.4) + circle(7, -3, 2.4) + circle(-3, 8, 2.4), '#D7DEFF'),
  ],
  beehive: () => [
    part('M0 -21C9 -21 11 -15 11 -13C18 -12 18 -4 16 -3C23 -1 23 8 19 9C21 15 15 19 9 19H-9C-15 19 -21 15 -19 9C-23 8 -23 -1 -16 -3C-18 -4 -18 -12 -11 -13C-11 -15 -9 -21 0 -21Z', '#FFC44A', '#8A5000'),
    stroke('M-10 -12.6Q0 -8 10 -12.6M-15 -3Q0 2.4 15 -3M-18 9Q0 14 18 9', '#C98216', 2.6),
    part(ellipse(0, 6, 6, 6.6), '#5E3511', '#8A5000', 2),
    stroke('M-9 -15C-6 -18 -3 -18.6 0 -18.6', '#FFE9AE', 2.4),
  ],
  'honey-cake': () => [
    part('M-20 -4L20 -4L18 17C18 19 -18 19 -18 17Z', '#E59B45', '#7A430B'),
    stroke('M-18 8H18', '#FFF1CC', 4),
    part('M-21 -6C-21 -13 21 -13 21 -6C21 0 16 -1 14 3C12 7 8 5 7 1C5 -2 2 0 1 5C-1 9 -5 7 -6 2C-8 -2 -11 0 -12 3C-15 6 -21 0 -21 -6Z', '#FFD05C', '#8A5000'),
    part(circle(0, -15, 5.4), '#EF3E57', '#8E1530', 2.4),
    stroke('M1 -20C3 -23 5 -24 8 -24', '#2C7A35', 2.2),
  ],
  'bubble-orb': () => [
    part(circle(0, 0, 19.4), '#BDEEFF', '#2389B8'),
    part('M-17 4C-12 15 9 19 17 5C16 13 8 18.6 0 18.6C-9 18.6 -15 13 -17 4Z', '#84D6F5'),
    stroke('M-12 -5C-10 -11 -5 -13.6 0 -14', SHINE, 4),
    part(circle(8, -8, 2.6), SHINE),
    stroke('M-8 9C-3 13 4 13 9 9', '#FFB5DA', 2.6),
  ],
  'sea-shell': () => [
    part('M-6 14L-9 20H9L6 14Z', '#FFB28A', '#9E3F4F'),
    part('M0 -19C5 -21 10 -18 11 -15C17 -15 20 -9 19 -5C24 0 20 9 6 16H-6C-20 9 -24 0 -19 -5C-20 -9 -17 -15 -11 -15C-10 -18 -5 -21 0 -19Z', '#FF9FB0', '#9E3F4F'),
    stroke('M0 14V-14M-4 14L-11 -9M4 14L11 -9M-6 13L-16 -1M6 13L16 -1', '#D9657C', 2.4),
    stroke('M-9 -13C-7 -15 -5 -16 -3 -16', '#FFE0E4', 2.4),
  ],
  pearl: () => [
    part('M-21 5C-20 19 20 19 21 5C14 9 -14 9 -21 5Z', '#7AC8E8', '#1F6C95'),
    part('M-21 3C-22 -17 -10 -20 0 -20C10 -20 22 -17 21 3C13 -3 -13 -3 -21 3Z', '#A8E2F6', '#1F6C95'),
    stroke('M-12 -12L-9 -3M0 -16V-4M12 -12L9 -3', '#5AAFD3', 2.4),
    part(circle(0, 3, 7.6), '#FFF6FB', '#A7658C', 2.4),
    part(circle(-2.6, 0.6, 2.2), SHINE),
    part('M-3 8C0 9.6 4 8 5.4 5C5 9 0 10.6 -3 8Z', '#FFC9E2'),
  ],
  'coral-crown': () => [
    part('M-19 14L-22 -9L-11 0L-7 -17L0 -3L7 -17L11 0L22 -9L19 14C10 18 -10 18 -19 14Z', '#FF7F92', '#97283F'),
    part(circle(-22, -11, 3.4) + circle(-7, -19, 3.4) + circle(7, -19, 3.4) + circle(22, -11, 3.4), '#FFE07A', '#97283F', 2),
    stroke('M-17 9C-8 12.6 8 12.6 17 9', '#FFC0C6', 3),
    part(circle(0, 4, 3.6), '#8BE8F0', '#1F6C95', 2),
  ],
  'mama-whale': () => [
    stroke('M4 -13C3 -20 -2 -23 -6 -21M4 -13C5 -20 10 -23 14 -21', '#2C9ACB', 3.4),
    part('M-14 5C-22 3 -25 -4 -24 -10C-19 -10 -15 -8 -13 -4C-10 -9 -5 -9 -2 -7C-3 -2 -7 2 -12 3Z', '#2C9ACB', '#155F8C'),
    part('M4 -13C16 -13 23 -4 23 5C23 15 13 19 2 19C-9 19 -17 12 -16 3C-14 2 -10 1 -9 -3C-7 -9 -3 -13 4 -13Z', '#4FBCE8', '#155F8C'),
    part('M22 9C19 16 11 18 2 18C-6 18 -12 14 -14 9C-4 13 12 13 22 9Z', '#E8FAFF'),
    part(circle(11, 1, 2.5), FACE),
    part(circle(11.8, 0.2, 0.9), SHINE),
    stroke('M13 7Q17 8 19 5', FACE, 2),
    part(ellipse(6, 6, 2.6, 1.8), '#FF9EB4'),
    part('M3 -13L-3 -18L-3 -9ZM3 -13L9 -18L9 -9Z', '#FF86B8', '#A62C64', 2),
  ],
  donut: () => [
    part(circle(0, 1, 20) , '#E2A35B', '#7A430B'),
    part('M0 -19C12 -19 20 -10 20 0C20 5 16 6 14 10C11 15 7 12 3 15C-1 18 -5 15 -8 13C-13 11 -13 7 -17 6C-20 4 -20 -1 -19 -4C-17 -13 -9 -19 0 -19Z', '#FF86B4', '#A12C5D'),
    part(circle(0, 0, 6.6), '#FFF4DC', '#A12C5D'),
    stroke('M-12 -5L-9 -9M9 -11L12 -8M12 2V6M-8 8L-5 10M-1 -13H3', '#FFF6A8', 3),
    stroke('M-13 2V-1M4 10L7 8', '#8BE8F0', 3),
  ],
  cherry: () => [
    stroke('M-8 4C-6 -8 0 -15 9 -19M9 6C10 -4 11 -12 9 -19', '#3D7A35', 3.2),
    part('M9 -19C2 -26 -8 -24 -10 -19C-5 -14 3 -14 9 -19Z', '#6CCB57', '#2C7A35', 2.4),
    part(circle(-9, 9, 9.6), '#EF3E57', '#8E1530'),
    part(circle(10, 10, 9.6), '#F7596E', '#8E1530'),
    part(circle(-12, 6, 2.5) + circle(7, 7, 2.5), '#FFC4CC'),
  ],
  'candy-cane': () => [
    stroke('M-4 20V-7C-4 -21 15 -21 15 -7V-4', '#9C1F39', 13),
    stroke('M-4 20V-7C-4 -21 15 -21 15 -7V-4', '#FFFFFF', 7.6),
    stroke('M-7 17L-1 13M-7 9L-1 5M-7 1L-1 -3M-6 -10L0 -10M1 -18L4 -12.6M11 -17L9 -12M18 -8H12', '#F0445E', 3.8),
    part('M-4 6L-17 0V13ZM-4 6L9 0V13Z', '#5DBB46', '#236B26', 2.4),
    part(circle(-4, 6.4, 3.4), '#8ADB68', '#236B26', 2),
  ],
  'birthday-candle': () => [
    part(box(-6, -6, 12, 26, 3), '#7CC8F5', '#1C5F94'),
    stroke('M-5 2L5 -3M-5 10L5 5M-5 17L5 12', '#FFFFFF', 3),
    stroke('M0 -6V-10', '#5E3214', 2.4),
    part('M0 -24C7 -17 7 -9 0 -9C-7 -9 -7 -17 0 -24Z', '#FFB52E', '#B04A00', 2.4),
    part('M0 -17C3 -14 3 -11 0 -11C-3 -11 -3 -14 0 -17Z', '#FFF3B0'),
  ],
  'birthday-cake': () => [
    stroke('M-8 -9V-15M0 -10V-17M8 -9V-15', '#58A8E8', 4),
    part('M-8 -22C-5 -19 -5 -16 -8 -16C-11 -16 -11 -19 -8 -22ZM0 -24C3 -21 3 -18 0 -18C-3 -18 -3 -21 0 -24ZM8 -22C11 -19 11 -16 8 -16C5 -16 5 -19 8 -22Z', '#FFB52E', '#B04A00', 1.8),
    part('M-20 1H20V16C20 19 -20 19 -20 16Z', '#FFD9A0', '#8A4A17'),
    part('M-14 -10H14V2H-14Z', '#FFF4DC', '#8A4A17'),
    part('M-15 -10H15V-5C11 -1 9 -6 5 -3C1 0 -2 -6 -6 -3C-10 0 -12 -4 -15 -5ZM-21 1H21V6C17 11 13 5 9 8C5 11 1 5 -3 8C-8 11 -12 5 -16 8C-19 9 -21 8 -21 6Z', '#FF86B4', '#A12C5D', 2.4),
    part(circle(-12, 14, 2) + circle(0, 14, 2) + circle(12, 14, 2), '#58A8E8'),
  ],
  'winter-hat': () => [
    part(star(0, -15, 8.6, 0.78, 9), '#FFFFFF', '#24548F', 2.4),
    part('M-17 8C-18 -7 -10 -13 0 -13C10 -13 18 -7 17 8Z', '#57A5EE', '#24548F'),
    stroke('M-15 -1L-9 -6L-3 0L3 -6L9 0L15 -5', '#FFFFFF', 3),
    part(box(-21, 5, 42, 12, 6), '#FF7B8E', '#9C2C46'),
    stroke('M-12 8V14M-4 8V14M4 8V14M12 8V14', '#D9506A', 2.2),
  ],
  snowflake: () => {
    const arm = 'M0 0V-19M0 -12L-6 -17M0 -12L6 -17M0 -5L-5 -9M0 -5L5 -9';
    const flake = [0, 1, 2, 3, 4, 5].flatMap((i) => placed([stroke(arm, '#1D6FA3', 6.4)], 0, 0, 1, 1, (i * Math.PI) / 3));
    const top = [0, 1, 2, 3, 4, 5].flatMap((i) => placed([stroke(arm, '#C5F0FF', 2.8)], 0, 0, 1, 1, (i * Math.PI) / 3));
    return [...flake, ...top, part(circle(0, 0, 4), '#FFFFFF')];
  },
  'snow-scarf': () => [
    part('M6 -2L20 14L11 22L-3 4Z', '#E2445E', '#8E1F38'),
    part('M-4 0L-16 17L-6 22L6 4Z', '#F87C8F', '#8E1F38'),
    part('M-20 -12C-16 -20 16 -20 20 -12C23 -5 14 5 0 5C-14 5 -23 -5 -20 -12Z', '#F87C8F', '#8E1F38'),
    stroke('M-15 -13C-9 -8 9 -8 15 -13', '#8E1F38', 2.4),
    stroke('M-14 -4L-10 1M-4 -5V3M7 -4L9 2', '#FFFFFF', 3.2),
    stroke('M-13 12L-4 16.4M9 16L15 10', '#FFFFFF', 3.2),
  ],
  sled: () => [
    stroke('M-21 13H15C23 13 23 2 17 2', '#24548F', 4.4),
    stroke('M-11 12V3M7 12V3', '#24548F', 4),
    part(box(-20, -5, 38, 9, 4), '#F2566E', '#8E1F38'),
    stroke('M-15 -1H13', '#FFB3BE', 2.4),
    stroke('M18 -1C24 -7 21 -15 15 -17', '#B0732F', 2.8),
    part(box(-13, -17, 15, 12, 2.4), '#FFD35A', '#8A5A00', 2.4),
    stroke('M-5.5 -17V-5M-13 -11H2', '#4DA552', 3),
  ],
  snowman: () => [
    stroke('M-14 6L-22 -1M14 6L22 -1', '#6B3A12', 3),
    part(circle(0, 10, 12), '#FFFFFF', '#2F6D9C'),
    part(circle(0, -7, 9.6), '#FFFFFF', '#2F6D9C'),
    part('M-9 1C-4 5 4 5 9 1L10 5C4 9 -4 9 -10 5Z', '#F0566E', '#8E1F38', 2),
    part('M-10 -14H10M-6.6 -14V-22H6.6V-14Z', '#3C4F7C', '#1C2A4C'),
    part(circle(-3.6, -8, 1.6) + circle(3.6, -8, 1.6) + circle(0, 11, 1.5) + circle(0, 16, 1.5), FACE),
    part('M-0.6 -5.6L8 -3.6L-0.6 -2.6Z', '#FF8A35', '#9B3E05', 1.4),
  ],
  firefly: () => [
    { d: circle(0, 6, 15), fill: '#FFF07A', alpha: 0.42 },
    part(ellipse(-9, -7, 8, 6) + ellipse(9, -7, 8, 6), '#D9F3FF', '#3B6A9C', 2.2),
    part('M0 -5C8 -5 9 3 9 8C9 15 5 18 0 18C-5 18 -9 15 -9 8C-9 3 -8 -5 0 -5Z', '#FFE34D', '#8A5A00'),
    part('M0 -16C6 -16 8 -11 8 -8C8 -3 4 -1 0 -1C-4 -1 -8 -3 -8 -8C-8 -11 -6 -16 0 -16Z', '#6A5ACD', '#2E2466'),
    stroke('M-3 -16L-6 -21M3 -16L6 -21', '#2E2466', 2.2),
    part(circle(-3, -9, 1.7) + circle(3, -9, 1.7), SHINE),
    stroke('M-8 8H8M-7 13H7', '#D9A400', 2.2),
  ],
  lantern: () => [
    { d: circle(0, 4, 21), fill: '#FFE97A', alpha: 0.35 },
    stroke('M-7 -13C-7 -23 7 -23 7 -13', '#5A3A1A', 3.4),
    part('M-10 -8L-6 -14H6L10 -8Z', '#C9803A', '#5A3A1A'),
    part(box(-11, -8, 22, 22, 5), '#FFF3B8', '#5A3A1A'),
    part('M0 -5C6 1 6 10 0 10C-6 10 -6 1 0 -5Z', '#FFB52E', '#D96A00', 2),
    part('M0 2C3 5 3 9 0 9C-3 9 -3 5 0 2Z', '#FFF7D0'),
    part(box(-13, 13, 26, 6, 3), '#C9803A', '#5A3A1A'),
  ],
  crystal: () => [
    part('M-7 18L-19 4L-13 -8L-3 2Z', '#8FB8FF', '#3A3F9C'),
    part('M7 18L20 6L15 -5L4 4Z', '#F0A4F5', '#7A2E92'),
    part('M0 -22L10 -7L7 18H-7L-10 -7Z', '#B79CFF', '#4A2A9E'),
    part('M0 -22L-10 -7L-1 -4Z', '#E3D8FF'),
    part('M-1 -4L10 -7L7 18H0Z', '#9676F0'),
    stroke('M-6 1V10', SHINE, 2.4),
  ],
  'moon-key': () => [
    stroke('M3 0H21M16 1V9M21 1V8', '#8A5A00', 7.4),
    stroke('M3 0H21M16 1V8M21 1V7', '#FFD95C', 2.8),
    part('M-4 -13C-15 -15 -22 -8 -22 1C-22 10 -14 16 -5 13C-12 10 -14 5 -14 0C-14 -5 -11 -10 -4 -13Z', '#FFE48A', '#8A5A00'),
    part(star(-5, 0, 7, 0.5), '#FFD23F', '#8A5A00', 2.2),
  ],
  'star-nest': () => [
    part(star(-9, -7, 8.6, 0.54, 5, -0.25), '#FFE07A', '#9A5B00', 2.4),
    part(star(9, -7, 8.6, 0.54, 5, 0.25), '#FFE07A', '#9A5B00', 2.4),
    part(star(0, -10, 10.6), '#FFC92E', '#9A5B00', 2.6),
    ...smile(0, -10, 0.62),
    part('M-22 0C-12 7 12 7 22 0C22 13 13 19 0 19C-13 19 -22 13 -22 0Z', '#A9693B', '#5E3214'),
    stroke('M-17 7L-6 11M-11 4L4 13M2 8L15 5M4 15L17 9M-13 13L-4 16', '#D99A55', 2.4),
  ],
  'cloud-red': () => cloudShapes('#FF7F86', '#FFC4C6', '#9A2438'),
  'cloud-yellow': () => cloudShapes('#FFD34D', '#FFF0B8', '#8A5A00'),
  'cloud-blue': () => cloudShapes('#6DBDF7', '#CDEBFF', '#1C5F94'),
  'cloud-purple': () => cloudShapes('#B08BF0', '#E2D3FF', '#50299A'),
  'rainbow-arch': () => [
    stroke('M-17 12A17 17 0 0 1 17 12', '#54408F', 15),
    stroke('M-21 12A21 21 0 0 1 21 12', '#FF6B7F', 3.8),
    stroke('M-17.4 12A17.4 17.4 0 0 1 17.4 12', '#FFB73D', 3.8),
    stroke('M-13.8 12A13.8 13.8 0 0 1 13.8 12', '#5FCB6E', 3.8),
    stroke('M-11 12A11 11 0 0 1 11 12', '#5AA9F5', 2.6),
    part('M-22 18C-27 17 -26 9 -20 9C-18 4 -9 5 -9 11C-5 12 -5 18 -10 18ZM10 18C5 18 5 12 9 11C9 5 18 4 20 9C26 9 27 17 22 18Z', '#FFFFFF', '#5B79BE', 2.4),
  ],
  battery: () => [
    part(box(-5, -22, 10, 7, 2), '#C9D2E3', '#2F3E63'),
    part(box(-12, -17, 24, 37, 6), '#5FCB6E', '#1F6B35'),
    part('M-10.6 -10V-12C-10.6 -14 -9 -15.6 -7 -15.6H7C9 -15.6 10.6 -14 10.6 -12V-10Z', '#3F4F7A'),
    part('M3 -7L-7 5H-1L-3 15L7 2H1Z', '#FFE34D', '#8A5A00', 2.2),
  ],
  wrench: () => [
    part(
      'M8 -20C2 -20 -3 -14 -1 -7L-19 10C-23 14 -21 20 -16 21C-14 21.4 -12 21 -10 19L7 1C14 3 21 -2 21 -9L14 -4L8 -7L6 -13L12 -19Z',
      '#B9C6DE',
      '#2F3E63'
    ),
    part(circle(-15, 15, 2.4), '#2F3E63'),
    stroke('M-13 8L1 -5', '#EDF3FC', 2.8),
  ],
  'star-fuel': () => [
    part(box(-13, -13, 26, 33, 7), '#6C7BEA', '#2C3391'),
    part(box(-6, -21, 12, 9, 3), '#FFD35A', '#8A5A00'),
    stroke('M-9 -7V12', '#B4BDFB', 2.8),
    part(star(1, 4, 9.6), '#FFE07A', '#9A5B00', 2.4),
  ],
  'rocket-nose': () => [
    part('M0 -23C11 -13 16 0 16 10H-16C-16 0 -11 -13 0 -23Z', '#F2654F', '#8C2417'),
    stroke('M-9 -1C-8 -7 -5 -12 -2 -15', '#FFC0B4', 3),
    part(box(-19, 8, 38, 9, 4), '#E9EEF7', '#2F3E63'),
    part(circle(-11, 12.6, 1.6) + circle(0, 12.6, 1.6) + circle(11, 12.6, 1.6), '#2F3E63'),
  ],
  'rocket-ship': () => [
    part('M-5 16C-7 21 -2 25 0 26C2 25 7 21 5 16Z', '#FFB52E', '#B04A00', 2.2),
    part('M-8 4L-18 13L-15 18L-6 13ZM8 4L18 13L15 18L6 13Z', '#F2654F', '#8C2417'),
    part('M0 -24C10 -15 12 -3 8 14H-8C-12 -3 -10 -15 0 -24Z', '#EEF2F8', '#2F3E63'),
    part('M0 -24C5 -19.6 7.6 -15 9 -10H-9C-7.6 -15 -5 -19.6 0 -24Z', '#F2654F', '#8C2417'),
    part(circle(0, -2, 5.4), '#46BDEB', '#14618F', 2.4),
    part(circle(-1.8, -3.8, 1.6), '#E4F8FF'),
    stroke('M-5 9H5', '#C9D2E3', 2.6),
  ],
  'gold-star': () => starShapes(),
};

const propCache = new Map<PropId, Shape[]>();

export function propShapes(id: PropId): Shape[] {
  let shapes = propCache.get(id);
  if (!shapes) {
    shapes = PROPS[id]();
    propCache.set(id, shapes);
  }
  return shapes;
}

export const GATE_INK: Record<GateColor, { main: string; light: string; edge: string }> = {
  gold: { main: '#FFC52E', light: '#FFEBA6', edge: '#855000' },
  coral: { main: '#FF6F86', light: '#FFD0D7', edge: '#8E1C39' },
  aqua: { main: '#3FBCEB', light: '#C9F1FF', edge: '#0F5C85' },
  violet: { main: '#A77BF0', light: '#E6D8FF', edge: '#4B2394' },
};

/** Each colour also has its own sign, so a key can be matched to its gate without telling colours apart. */
export function emblem(color: GateColor, r: number): string {
  if (color === 'gold') return star(0, 0, r * 1.12, 0.62, 8);
  if (color === 'coral') return heart(0, 0, r);
  if (color === 'aqua') return `M0 ${-r * 1.2}C${r * 1.1} ${-r * 0.1} ${r * 0.95} ${r} 0 ${r}C${-r * 0.95} ${r} ${-r * 1.1} ${-r * 0.1} 0 ${-r * 1.2}Z`;
  return `M${r * 0.35} ${-r}C${-r * 1.1} ${-r * 1.1} ${-r * 1.4} ${r * 0.9} ${r * 0.2} ${r}C${r * 0.75} ${r} ${r} ${r * 0.7} ${r} ${r * 0.5}C${-r * 0.1} ${r * 0.55} ${-r * 0.3} ${-r * 0.4} ${r * 0.35} ${-r}Z`;
}

export function keyShapes(color: GateColor): Shape[] {
  const { main, light, edge } = GATE_INK[color];
  return [
    stroke('M4 0H20M13 1V8M19 1V7', edge, 8.6),
    stroke('M4 0H20M13 1V7.4M19 1V6.4', main, 3.4),
    part(circle(-9, 0, 13), main, edge, 3),
    part(circle(-9, 0, 8.6), light),
    ...placed([part(emblem(color, 5.4), edge)], -9, 0),
  ];
}

/** Lies across the opening: long side horizontal, turned a quarter for gates in a row. */
export function gateShapes(color: GateColor, upright: boolean): Shape[] {
  const { main, light, edge } = GATE_INK[color];
  const posts = [-17, -8.5, 8.5, 17];
  const bars = posts.map((p) => (upright ? box(-5, p - 3.2, 10, 6.4, 2.6) : box(p - 3.2, -11, 6.4, 20, 3))).join('');
  const rail = upright ? box(-3, -23, 6, 46, 3) : box(-23, -4.6, 46, 6.4, 3);
  return [
    part(rail, main, edge, 2.4),
    part(bars, main, edge, 2.4),
    part(circle(0, 0, 9.4), light, edge, 2.8),
    part(emblem(color, 5), edge),
  ];
}

export function switchShapes(color: GateColor, pressed: boolean): Shape[] {
  const { main, light, edge } = GATE_INK[color];
  return [
    part(ellipse(0, 6, 19, 12), '#F1E3C8', '#6B4A2A', 2.8),
    ...(pressed
      ? [part(ellipse(0, 4.6, 13, 7.4), light, edge, 2.6)]
      : [part('M-13 4C-13 -4 -13 -4 -13 -5C-13 -16 13 -16 13 -5V4C13 13 -13 13 -13 4Z', main, edge, 2.8), part(ellipse(0, -5, 12, 7), light)]),
    ...placed([part(emblem(color, 5.2), edge)], 0, pressed ? 4.6 : -5, 1, 0.74),
  ];
}

/** The gap a switch closes, and the plank bridge that closes it. */
export function bridgeShapes(color: GateColor, upright: boolean, ready: boolean): Shape[] {
  const { main, light, edge } = GATE_INK[color];
  if (!ready) {
    return [
      part(upright ? box(-6.6, -21, 13.2, 42, 6) : box(-21, -6.6, 42, 13.2, 6), '#2F4F7D', edge, 2.6),
      stroke(upright ? 'M-2.4 -13Q2.4 -10.4 -2.4 -8M2.4 8Q-2.4 10.6 2.4 13' : 'M-14 0Q-11 -3.4 -8 0M8 0Q11 -3.4 14 0', '#8CC2F0', 2),
      part(circle(0, 0, 7.4), light, edge, 2.4),
      part(emblem(color, 4), edge),
    ];
  }
  const planks = [-13.4, -4.4, 4.6].map((p) => (upright ? box(-11, p, 22, 8, 2) : box(p, -11, 8, 22, 2))).join('');
  return [
    part(planks, '#E3AC68', '#6B3A12', 2.2),
    stroke(upright ? 'M-9 -17V17M9 -17V17' : 'M-17 -9H17M-17 9H17', edge, 5.2),
    stroke(upright ? 'M-9 -17V17M9 -17V17' : 'M-17 -9H17M-17 9H17', main, 2.2),
  ];
}

/** Still ring of the doorway. The renderer spins `portalSwirl` inside it. */
export function portalRing(color: GateColor): Shape[] {
  const { main, light, edge } = GATE_INK[color];
  return [
    part(ellipse(0, 0, 21.4, 21.4), edge),
    part(circle(0, 0, 18.6), main),
    part(circle(0, 0, 14.6), light),
    part([0, 1, 2, 3, 4, 5].map((i) => circle(Math.cos(i * 1.0472) * 16.6, Math.sin(i * 1.0472) * 16.6, 1.8)).join(''), '#FFFFFF'),
  ];
}

export function portalSwirl(color: GateColor): Shape[] {
  const { main, edge } = GATE_INK[color];
  return [
    stroke('M12 0C12 9 2 13 -5 8C-10 4 -8 -4 -2 -5C3 -5 4 1 0 2', edge, 3.6),
    stroke('M-12 0C-12 -9 -2 -13 5 -8', main, 3.6),
  ];
}

export const boostShapes = (): Shape[] => [
  part(circle(0, 0, 18), '#8BE27A', '#1F6B2B', 2.8),
  part(circle(0, 0, 13.6), '#D7F9C8'),
  part('M4 -12L-8 3H-1L-4 13L8 -3H1Z', '#FFC92E', '#8A5000', 2.6),
];

export const pawShapes = (color: string): Shape[] => [
  part(ellipse(0, 3, 5, 4.2) + circle(-5.4, -2.6, 2.1) + circle(-1.9, -5.2, 2.2) + circle(1.9, -5.2, 2.2) + circle(5.4, -2.6, 2.1), color),
];

const RAINBOW = ['#FF5E7E', '#FFB52E', '#FFE34D', '#5FCB6E', '#46B4F0', '#A77BF0'];

export const powerAura = (): Shape[] =>
  RAINBOW.map((c, i) => part(ellipse(Math.cos(i * 1.0472) * 13, Math.sin(i * 1.0472) * 13, 8.6, 8.6), c, '#5A3473', 2));

export const powerStar = (): Shape[] => [
  part(star(0, 0.6, 17, 0.54), '#FFFBEA', '#8A4A00', 3),
  ...smile(0, -0.6, 0.86),
  part(ellipse(-7, 3, 1.9, 1.3) + ellipse(7, 3, 1.9, 1.3), '#FF9CB4'),
];

/** Open and half closed wings. */
export function butterflyShapes(closed: boolean): Shape[] {
  const k = closed ? 0.5 : 1;
  const wings = placed(
    [
      part('M0 0C-6 -18 -22 -20 -23 -9C-24 0 -12 4 0 1Z', '#FF8FC4', '#97286B', 2.6),
      part('M0 1C-9 2 -18 8 -14 15C-9 21 -1 12 0 3Z', '#FFC83D', '#97286B', 2.6),
      part(circle(-14, -9, 3.2), '#FFE3F1'),
    ],
    0,
    0,
    k,
    1
  );
  const other = placed(wings, 0, 0, -1, 1);
  return [
    ...wings,
    ...other,
    part(ellipse(0, 1, 2.6, 9.4), '#5A2C6B', '#3C1A4A', 1.6),
    stroke('M-1 -8C-2 -13 -5 -15 -7 -15M1 -8C2 -13 5 -15 7 -15', '#3C1A4A', 2),
  ];
}
