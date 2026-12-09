import type { PictureDef } from '../types';

/**
 * World 2 — Ocean Splash (6 pictures, 10×10 → 16×16).
 */
export const OCEAN_PICTURES: PictureDef[] = [
  {
    id: 'ocean-fish',
    name: 'Clownfish',
    palette: {
      B: '#6DD3FF', // ocean blue
      O: '#FF7B29', // fish orange
      W: '#FFFFFF', // stripes & bubbles
      K: '#262B38', // eye
      Y: '#FFE066', // fins
    },
    rows: [
      'BBBBBBWBBB',
      'BBBBWBBBBB',
      'BBBBYYYBBB',
      'BBBOOWOOBB',
      'OBOOOWOKOB',
      'OOOWOOWKOB',
      'OBOOOWOOOB',
      'BBBOOWOOBB',
      'BBBBYYYBBB',
      'BBBBBBBBBB',
    ],
    alive: {
      motion: 'swim',
      frames: [
        [
          'BBBBWBBBBB',
          'BBBBBBWBBB',
          'BBBBYYYBBB',
          'BBBOOWOOBB',
          'BBOOOWOOOB',
          'OOOWOOWOOB',
          'BBOOOWOOOB',
          'BBBOOWOOBB',
          'BBBBYYYBBB',
          'BBBBBBBBBB',
        ],
      ],
    },
  },
  {
    id: 'ocean-crab',
    name: 'Happy Crab',
    palette: {
      S: '#F9E0A2', // warm beach sand
      R: '#EF4747', // bright crab red
      O: '#FF8A5B', // belly coral
      W: '#FFFFFF', // eye whites
      K: '#262630', // pupils
    },
    rows: [
      '.RR.....RR.',
      'R.RR...RR.R',
      'RRRR...RRRR',
      '.RR.W.W.RR.',
      '..RRKWKRR..',
      '.RRRRRRRRR.',
      'RRROOOOORRR',
      'R.ROOOOOR.R',
      'R..RRRRR..R',
      'S.R.R.R.R.S',
      'SSSSSSSSSSS',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          '..RR...RR..',
          '.R.RR.RR.R.',
          '.RRRR.RRRR.',
          '.RR.W.W.RR.',
          '..RRKWKRR..',
          '.RRRRRRRRR.',
          'RRROOOOORRR',
          'R.ROOOOOR.R',
          'R..RRRRR..R',
          'S.R.R.R.R.S',
          'SSSSSSSSSSS',
        ],
      ],
    },
  },
  {
    id: 'ocean-octopus',
    name: 'Octopus',
    palette: {
      B: '#7AD7F0', // water
      P: '#9B5DE5', // purple body
      L: '#D4A5FF', // lavender highlight
      W: '#FFFFFF', // eyes & bubbles
      K: '#242038', // pupils
      C: '#FF70A6', // rosy cheeks
    },
    rows: [
      'BBWBBBBBBBBB',
      'BBBBPPPPBBBB',
      'BBPPPLLLPPBB',
      'BPPPLLLLPPPB',
      'BPPPPPPPPPPB',
      'BPPWKPPKWPPB',
      'BPPCPPPPCPPB',
      'BBPPPPPPPPBB',
      'BPBPPBBPPBPB',
      'PBBPBBBBPBBP',
      'PBPPBBBBPPBP',
      'BBBBBBBBBBBB',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          'BBBBBBBBBWBB',
          'BBBBPPPPBBBB',
          'BBPPPLLLPPBB',
          'BPPPLLLLPPPB',
          'BPPPPPPPPPPB',
          'BPPKKPPKKPPB',
          'BPPCPPPPCPPB',
          'BBPPPPPPPPBB',
          'PBBPPBBPPBBP',
          'BPBPBBBBPBPB',
          'BBPPBBBBPPBB',
          'BBBBBBBBBBBB',
        ],
      ],
    },
  },
  {
    id: 'ocean-whale',
    name: 'Friendly Whale',
    palette: {
      S: '#B8ECFF', // light sky
      W: '#FFFFFF', // splash & belly
      B: '#3A86FF', // whale blue
      D: '#1D4E9E', // deep sea waves
      K: '#1B2234', // eye
      P: '#FF8FAB', // cheek
    },
    rows: [
      'SSSSWWWWWSSSS',
      'SSSWSSWSSWSSS',
      'SSSSSSWSSSSSS',
      'SSSSBBBBBBSSS',
      'SSBBBBBBBBBSB',
      'SBBKBBBBBBB.B',
      'SBBKBBBBBBBB.',
      'SBPPBBBBBBBBB',
      'SBWWWWWWBBBB.',
      'SSWWWWWWBBBSS',
      'DDWWWWWWBDDDD',
      'DDDDDDDDDDDDD',
      'DDDDDDDDDDDDD',
    ],
    alive: {
      motion: 'swim',
      frames: [
        [
          'SSSWWWWWWSSSS',
          'SSWSSSWSSSWSS',
          'SSSSSSWSSSSSS',
          'SSSSBBBBBBSSS',
          'SSBBBBBBBBBSS',
          'SBBBBBBBBBB.B',
          'SBBKBBBBBBBB.',
          'SBPPBBBBBBBB.',
          'SBWWWWWWBBBB.',
          'SSWWWWWWBBBSS',
          'DDWWWWWWBDDDD',
          'DDDDDDDDDDDDD',
          'DDDDDDDDDDDDD',
        ],
      ],
    },
  },
  {
    id: 'ocean-sailboat',
    name: 'Sailboat',
    palette: {
      S: '#BCEBFF', // sky
      Y: '#FFD93D', // sun
      W: '#FFFFFF', // main sail
      R: '#FF595E', // flag & stripe
      N: '#8D5524', // wooden hull
      D: '#247BA0', // ocean sea
    },
    rows: [
      'SYYSSSSSSSSSSS',
      'SYYSSSSRRRSSSS',
      'SSSSSSSNRRSSSS',
      'SSSSSSWNSSSSSS',
      'SSSSSWWNWSSSSS',
      'SSSSWWWNWWSSSS',
      'SSSWWWWNWWWSSS',
      'SSRRRRRNWWWWSS',
      'SWWWWWWNWWWWW.',
      'SSSSSSSNSSSSSS',
      'SSNNNNNNNNNNSS',
      'SSSNWWWWWWNNSS',
      'DDDDNNNNNNDDDD',
      'DDDDDDDDDDDDDD',
    ],
    alive: {
      motion: 'sway',
      frames: [
        [
          'SYYSSSSSSSSSSS',
          'SYYSSSSSRRRSSS',
          'SSSSSSSNRRRSSS',
          'SSSSSSWNSSSSSS',
          'SSSSSWWNWSSSSS',
          'SSSSWWWNWWSSSS',
          'SSSWWWWNWWWSSS',
          'SSRRRRRNWWWWSS',
          'SWWWWWWNWWWWW.',
          'SSSSSSSNSSSSSS',
          'SSNNNNNNNNNNSS',
          'SSSNWWWWWWNNSS',
          'DDDDNNNNNNDDDD',
          'DDDDDDDDDDDDDD',
        ],
      ],
    },
  },
  {
    id: 'ocean-mermaid',
    name: 'Mermaid',
    palette: {
      B: '#72D5FF', // sea backdrop
      R: '#FF6B6B', // coral red hair
      P: '#FFD6BA', // warm peach skin
      K: '#262436', // eyes
      M: '#9B5DE5', // seashell top
      T: '#2EC4B6', // teal mermaid tail
      Y: '#FFE066', // crown & bubbles
    },
    rows: [
      'BBBBBBYYYYBBBBBB',
      'BBBBBRRRRRRBBBBB',
      'BBBBRRRRRRRRBBBB',
      'BBBRRRPPPPRRRBBB',
      'BBBRRPKPPKPRRBBB',
      'BBBRRPPPPPPRRBBB',
      'BBBRRRPPPPRRRBBB',
      'BBRRRRMMMMPPRRBB',
      'BBRRPPPMMMMPPRBB',
      'BBRBPPTTTTPPBBRB',
      'BBBBBBTTTTTBBBBB',
      'BBBBBBTTTTTTBBBB',
      'BBBBBBBTTTTTTBBB',
      'BBBBBBYYTTTTTTBB',
      'BBBBBBBBBTTTTYBB',
      'BBBBBBBBTTTTTTBB',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          'BBYBBBYYYYBBYBBB',
          'BBBBBRRRRRRBBBBB',
          'BBBBRRRRRRRRBBBB',
          'BBBRRRPPPPRRRBBB',
          'BBBRRPPPPPPPRBBB',
          'BBBRRPPPPPPRRBBB',
          'BBBRRRPPPPRRRBBB',
          'BBRRRRMMMMPPRRBB',
          'BBRRPPPMMMMPPRBB',
          'BBRBPPTTTTPPBBRB',
          'BBBBBBTTTTTBBBBB',
          'BBBBBBTTTTTTBBBB',
          'BBBBBBBTTTTTTBBB',
          'BBBBBBBBTTTTTTBB',
          'BBBBBBBBBTTTYTBB',
          'BBBBBBBBTTTTTTBB',
        ],
      ],
    },
  },
];
