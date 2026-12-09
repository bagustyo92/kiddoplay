import type { PictureDef } from '../types';

/**
 * World 1 — Sunny Farm (6 pictures, 8×8 → 14×14).
 * '.' = empty cell, other chars = palette keys.
 */
export const FARM_PICTURES: PictureDef[] = [
  {
    id: 'farm-apple',
    name: 'Apple',
    palette: {
      R: '#E8413C', // apple red
      G: '#4CB944', // leaf green
      B: '#7A4A26', // stem brown
      W: '#FFE2DC', // shine
    },
    rows: [
      '....BG..',
      '...BGG..',
      '.RRBRRR.',
      'RWRRRRRR',
      'RWRRRRRR',
      'RRRRRRRR',
      '.RRRRRR.',
      '..RR.RR.',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          '....BG..',
          '...BGG..',
          '.RRBRRR.',
          'RWRRRRRR',
          'RRBRRBRR',
          'RRRRRRRR',
          '.RRBBRR.',
          '..RR.RR.',
        ],
      ],
    },
  },
  {
    id: 'farm-chick',
    name: 'Chick',
    palette: {
      Y: '#FFD93D', // fluffy yellow
      O: '#FF8A2B', // beak & feet orange
      K: '#2C2A35', // eyes
      W: '#FFF4B8', // belly highlight
    },
    rows: [
      '...YYY...',
      '..YYYYY..',
      '.YKYKYYY.',
      'OOYYYYYY.',
      '.YYYYYYYY',
      '.YYWWYYYY',
      '..YWWYYY.',
      '...O..O..',
      '..OO.OO..',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          '...YYY...',
          '..YYYYY..',
          '.YYYYYYY.',
          'OOYYYYYY.',
          'YYYYYYYYY',
          '.YYWWYYYY',
          '..YWWYYY.',
          '...O..O..',
          '..OO.OO..',
        ],
      ],
    },
  },
  {
    id: 'farm-cow',
    name: 'Cow',
    palette: {
      W: '#FFFDF7', // cream white
      K: '#32303A', // cow spots & eyes
      P: '#FF9EB5', // pink snout
      B: '#C98A4B', // little horns
      G: '#6BCB77', // grass
    },
    rows: [
      '.BB....BB.',
      'WWBBBBBBWW',
      'WKKWWWWKKW',
      '.WWKWWKWW.',
      '.WWWWWWWW.',
      '.WPPPPPPW.',
      '.PPKPPKPP.',
      '..PPPPPP..',
      'GWWKKWWWWG',
      'GGGGGGGGGG',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          '.BB....BB.',
          'WWBBBBBBWW',
          'WKKWWWWKKW',
          '.WWWWWWWW.',
          '.WWWWWWWW.',
          '.WPPPPPPW.',
          '.PPKPPKPP.',
          '..PPPPPP..',
          'GWWKKWWWWG',
          'GGGGGGGGGG',
        ],
      ],
    },
  },
  {
    id: 'farm-tractor',
    name: 'Tractor',
    palette: {
      S: '#BFEBFF', // sky blue
      R: '#E63946', // tractor red
      Y: '#FFD166', // wheel hubs & headlight
      K: '#2F3640', // tires & exhaust
      G: '#58B957', // grass ground
    },
    rows: [
      'SSSSSSSSSSS',
      'SSRRRRRSSSS',
      'SSRSSSRSKSS',
      'SSRSSSRSKSS',
      'SSRRRRRRKSS',
      'SRRRRRRRRYS',
      'SKKKRRRRRRS',
      'KKYKKRRRKKK',
      'KKYKKRRRKYK',
      'SKKKSSSSKKK',
      'GGGGGGGGGGG',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'SSSSSSSKSSS',
          'SSRRRRRSSSS',
          'SSRSSSRSKSS',
          'SSRSSSRSKSS',
          'SSRRRRRRKSS',
          'SRRRRRRRRYS',
          'SKKKRRRRRRS',
          'KKYKKRRRKKK',
          'KKYKKRRRKYK',
          'SKKKSSSSKKK',
          'GGGGGGGGGGG',
        ],
      ],
    },
  },
  {
    id: 'farm-sunflower',
    name: 'Sunflower',
    palette: {
      S: '#BCEBFF', // sky
      Y: '#FFD93D', // bright petals
      O: '#F48C06', // inner petals
      B: '#6B3E26', // seed center
      G: '#43AA47', // stem & leaves
    },
    rows: [
      'SSSSYYYYSSSS',
      'SSYYOOOOYYSS',
      'SYYOBBBBOYY.',
      'SYOBBBBBBOYS',
      'SYOBBBBBBOYS',
      'SYYOBBBBOYYS',
      'SSYYOOOOYYSS',
      'SSSSYYYYSSSS',
      'SSGGGSSGGGSS',
      'SSSGGGGGGSSS',
      'SSSSSGGSSSSS',
      'GGGGGGGGGGGG',
    ],
    alive: {
      motion: 'sway',
      frames: [
        [
          'SSSSYYYYSSSS',
          'SSYYOOOOYYSS',
          'SYYOBBBBOYYS',
          'SYOBYBBYBOYS',
          'SYOBBBBBBOYS',
          'SYYOBYYBOYYS',
          'SSYYOOOOYYSS',
          'SSSSYYYYSSSS',
          'SSGGGSSGGGSS',
          'SSSGGGGGGSSS',
          'SSSSSGGSSSSS',
          'GGGGGGGGGGGG',
        ],
      ],
    },
  },
  {
    id: 'farm-barn',
    name: 'Red Barn',
    palette: {
      S: '#AEE4FF', // sky blue
      R: '#D9383A', // barn red
      W: '#FFFDF8', // barn trim & clouds
      B: '#7A4A26', // roof & door frame
      Y: '#FFD93D', // sun & little chick
      G: '#52B755', // farm meadow
    },
    rows: [
      'SSWWSSSSSSYYYS',
      'SWWWWSSSSSYYYS',
      'SSSSSSBBSSSSSS',
      'SSSSBBRRBBSSSS',
      'SSBBWRRRRWBBS.',
      '.BRRWRRWRWRRB.',
      'BBRRRRRRRRRRBB',
      'SSRRRRRRRRRRSS',
      'SSRRWWWWWWWRSS',
      'SSRRWBBBBWWRSS',
      'SSRRWBWWBWWRSS',
      'SSRRWBBBBWWRSS',
      'GGYYWWWWWWGGGG',
      'GGGGGGGGGGGGGG',
    ],
    alive: {
      motion: 'pulse',
      frames: [
        [
          'SSSWWSSSSSYYYS',
          'SSWWWWSSSSYYYS',
          'SSSSSSBBSSSSSS',
          'SSSSBBRRBBSSSS',
          'SSBBWRRRRWBBS.',
          '.BRRWRRWRWRRB.',
          'BBRRRRRRRRRRBB',
          'SSRRRRRRRRRRSS',
          'SSRRWWWWWWWRSS',
          'SSRRWBBBBWWRSS',
          'SSRRWBYYBWWRSS',
          'SSRRWBBBBWWRSS',
          'GGGYYWWWWWGGGG',
          'GGGGGGGGGGGGGG',
        ],
      ],
    },
  },
];
