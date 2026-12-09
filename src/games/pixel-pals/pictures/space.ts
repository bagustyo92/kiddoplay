import type { PictureDef } from '../types';

/**
 * World 6 — Space Adventure (6 pictures, 18×20 → 20×24).
 * Symmetric: rocket, robot. Gradient: planet, robot. Layer: astronaut.
 */
export const SPACE_PICTURES: PictureDef[] = [
  {
    id: 'space-rocket',
    name: 'Space Rocket',
    palette: {
      N: '#1A1C4C', // deep cosmos navy
      S: '#FFE66D', // twinkling stars & flame core
      W: '#F2F6FF', // rocket body white
      R: '#FF475C', // nose cone & tail fins
      B: '#38C6FF', // round window
      G: '#8999B8', // metallic trim
      O: '#FF8822', // rocket thruster orange
      P: '#9E6BFF', // cosmic sparkles
    },
    rows: [
      'NSNNNNNNRRNNNNNNSN',
      'NNNNNNNRRRRNNNNNNN',
      'NNNNNNRRRRRRNNNNNN',
      'NNPNNRRRRRRRRNNPNN',
      'NNNNNWWWWWWWWNNNNN',
      'NNNNNWWGGGGWWNNNNN',
      'NNNNWWGBBBBGWWNNNN',
      'NNNNWWGBBBBGWWNNNN',
      'NNNNWWGBBBBGWWNNNN',
      'NNNNNWWGGGGWWNNNNN',
      'NSNNNWWWWWWWWNNNSN',
      'NNNNNWWWWWWWWNNNNN',
      'NNNRRWWWWWWWWRRNNN',
      'NNRRRWWWWWWWWRRRNN',
      'NNRRRRGGGGGGRRRRNN',
      'NNRRRGGGGGGGGRRRNN',
      'NNPNNNOOOOOONNNPNN',
      'NNNNNNOOSSOONNNNNN',
      'NNNNNNNOSSONNNNNNN',
      'NSNNNNNNOONNNNNNSN',
    ],
    alive: {
      motion: 'launch',
      frames: [
        [
          'NSNNNNNNRRNNNNNNSN',
          'NNNNNNNRRRRNNNNNNN',
          'NNNNNNRRRRRRNNNNNN',
          'NNPNNRRRRRRRRNNPNN',
          'NNNNNWWWWWWWWNNNNN',
          'NNNNNWWGGGGWWNNNNN',
          'NNNNWWGBBBBGGWNNNN',
          'NNNNWWGBBBBGGWNNNN',
          'NNNNWWGBBBBGGWNNNN',
          'NNNNNWWGGGGWWNNNNN',
          'NSNNNWWWWWWWWNNNSN',
          'NNNNNWWWWWWWWNNNNN',
          'NNNRRWWWWWWWWRRNNN',
          'NNRRRWWWWWWWWRRRNN',
          'NNRRRRGGGGGGRRRRNN',
          'NNRRRGGGGGGGGRRRNN',
          'NNPNNNOOSSOONNNPNN',
          'NNNNNOOSSSSOONNNNN',
          'NNNNNNOOSSOONNNNNN',
          'NSNNNNNNOONNNNNNSN',
        ],
      ],
    },
  },
  {
    id: 'space-planet',
    name: 'Ringed Planet',
    palette: {
      N: '#171642', // deep space
      D: '#2D2B7A', // nebula indigo
      V: '#604BB8', // deep violet planet
      P: '#9872E8', // mid purple planet
      L: '#C9ADFF', // light lavender planet
      M: '#FF78B4', // rosy cheeks & stripe
      Y: '#FFE05C', // bright golden ring & stars
      O: '#F29932', // warm ring shade
      W: '#FFFFFF', // star sparkles & shine
    },
    rows: [
      'NNWNNNNNNNNNNNNNNYN',
      'NNNNDDDDDDDDDDNNNNN',
      'NNDDDDNNNNNNDDDDNNN',
      'NDDNNNNLLLLNNNNDDNN',
      'NNNNNLLLLLLLLNNNNNN',
      'NNNNLLWLLLLLLLNNNNN',
      'NNNLLLLPPPPPPPLNNNN',
      'NNNLLPPNPPNPPPLNNYN',
      'NNNPPPPMPPPPMPPPNYO',
      'NNPPPPPPMMMMPPPYOYO',
      'NYYPPPPVVVVVVVYOOON',
      'YYOYOOVVVVVVVYOONNN',
      'NOOYYYYYYYYYOOONNNN',
      'NNNNOVVVVVVVOONNNNN',
      'NNNNNNVVVVVVNNNNNNN',
      'NNWNNNNNNNNNNNDDNNN',
      'NNNNDDDDDDDDDDDDNNN',
      'NNYNNNNNNNNNNNNNNWN',
      'NNNNNNNNNNNNNNNNNNN',
    ],
    alive: {
      motion: 'spin',
      frames: [
        [
          'NNYNNNNNNNNNNNNNNWN',
          'NNNNDDDDDDDDDDNNNNN',
          'NNDDDDNNNNNNDDDDNNN',
          'NDDNNNNLLLLNNNNDDNN',
          'NNNNNLLLLLLLLNNNNNN',
          'NNNNLLWLLLLLLLNNNNN',
          'NNNLLLLPPPPPPPLNNNN',
          'NNNLLPPPPPPPPPPLNYN',
          'NNNPPPPMPPPPMPPPNYO',
          'NNPPPPPPMMMMPPPYOYO',
          'NYYPPPPVVVVVVVYOOON',
          'YYOYOOVVVVVVVYOONNN',
          'NOOYYYYYYYYYOOONNNN',
          'NNNNOVVVVVVVOONNNNN',
          'NNNNNNVVVVVVNNNNNNN',
          'NNWNNNNNNNNNNNDDNNN',
          'NNNNDDDDDDDDDDDDNNN',
          'NNWNNNNNNNNNNNNNNYN',
          'NNNNNNNNNNNNNNNNNNN',
        ],
      ],
    },
  },
  {
    id: 'space-alien',
    name: 'Friendly Alien',
    palette: {
      N: '#202E75', // bright cosmic blue
      G: '#4FE068', // alien lime green
      D: '#229446', // alien dark green
      L: '#B9FF9C', // highlight lime
      W: '#FFFFFF', // big cute eye whites
      K: '#141522', // pupils
      P: '#FF6AA8', // happy smile & heart
      B: '#38A8FF', // spacesuit blue
      Y: '#FFD93D', // stars & belt buckle
      M: '#9AA8C7', // moon surface
    },
    rows: [
      'NYNNNNNNNDNNNNNNNYN',
      'NNNNNDNNNGNNNDNNNNN',
      'NNNNNGNNNGNNNGNNNNN',
      'NNNNNNGGGGGGGNNNNNN',
      'NNNNNGGGLLLGGGNNNNN',
      'NNNNGGWWWGWWWGGNNNN',
      'NNNNGGWKWGWKWGNNNNN',
      'NNNNGGGWWKWWGGGNNNN',
      'NNNNGGGGGGGGGGGNNNN',
      'NNNNNGGPPPPPGGNNNNN',
      'NNNNNNGGGGGGGNNNNNN',
      'NNNGGBBBBBBBBBGGNNN',
      'NNGGGBBBPPBBBBGGGNN',
      'NNNNNBBBBBBBBBBNNNN',
      'NNNNNBBYYYYYYBBNNNN',
      'NNNNNBBBBBBBBBBNNNN',
      'NNNNNDDDNNNNDDDNNNN',
      'MMMMMDDDMMMMDDDMMMM',
      'MMMMMMMMMMMMMMMMMMM',
      'MMMMMMMMMMMMMMMMMMM',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'NYNNNNNNNDNNNNNNNYN',
          'NNNNNDNNNGNNNDNNNNN',
          'NNNNNGNNNGNNNGNNNNN',
          'NNNNNNGGGGGGGNNNNNN',
          'NNNNNGGGLLLGGGNNNNN',
          'NNNNGGGGGGGGGGGNNNN',
          'NNNNGGKKGGKKGGNNNNN',
          'NNNNGGGGGKKGGGGNNNN',
          'NNNNGGGGGGGGGGGNNNN',
          'NNNNNGGPPPPPGGNNNNN',
          'NNNNNNGGGGGGGNNNNNN',
          'NGGGGBBBBBBBBBGGGNN',
          'NNNNNBBBPPBBBBNNNNN',
          'NNNNNBBBBBBBBBBNNNN',
          'NNNNNBBYYYYYYBBNNNN',
          'NNNNNBBBBBBBBBBNNNN',
          'NNNNNDDDNNNNDDDNNNN',
          'MMMMMDDDMMMMDDDMMMM',
          'MMMMMMMMMMMMMMMMMMM',
          'MMMMMMMMMMMMMMMMMMM',
        ],
      ],
    },
  },
  {
    id: 'space-astronaut',
    name: 'Space Astronaut',
    palette: {
      N: '#1A1E52', // deep space
      P: '#6C4BC4', // nebula clouds
      Y: '#FFD93D', // stars & chest badge
      M: '#8B97B8', // moon ground
      W: '#FFFFFF', // spacesuit white
      G: '#C5D0E6', // suit shadow
      B: '#2E9BFF', // helmet visor blue
      C: '#8AE8FF', // visor reflection
      R: '#FF4B5E', // suit stripes & boots
    },
    rows: [
      'NYNNNNNNPPPPNNNNNNYN',
      'NNNNNNPPPPPPPPNNNNNN',
      'NNNNNPPPPPPPPPPNNNNN',
      'NNYNNNPPPPPPPPNNNNNN',
      'NNNNNNNNPPPPNNNNNNYN',
      'NNNNNNNNNNNNNNNNNNNN',
      'NNNNNNNNNNNNNNNNNNNN',
      'NNNNNNNNNNNNNNNNNNNN',
      'NNPPNNNNNNNNNNNNYNNN',
      'NPPPPNNNNNNNNNNNNNNN',
      'NNPPNNNNNNNNNNNNNNNN',
      'NNNNNNNNNNNNNNNNPPNN',
      'NNNNNNNNNNNNNNNPPPPN',
      'NNNNNNNNNNNNNNNNPPNN',
      'NYNNNNNNNNNNNNNNNNNN',
      'NNNNNNNNNNNNNNNNNYNN',
      'NNNNNNNNNNNNNNNNNNNN',
      'MMNNNNNNNNNNNNNNNNMM',
      'MMMMMNNNNNNNNNNMMMMM',
      'MMMMMMMMMMMMMMMMMMMM',
      'MMMMMMMMMMMMMMMMMMMM',
    ],
    layer: [
      '....................',
      '.......WWWWWW.......',
      '.....WWWWWWWWWW.....',
      '....WWBBBBBBBBWW....',
      '....WBBCCBBBBBBW....',
      '....WBBCCBBBBBBW....',
      '....WBBBBBBBBBBW....',
      '....WWBBBBBBBBWW....',
      '.....WWWWWWWWWW.....',
      '.....RRRRRRRRRR.....',
      '...WWWWWWWWWWWWWW...',
      '..WWWGWWYYYYWWGWWW..',
      '..WWRGWWYYYYWWGRWW..',
      '..WWWGWWWWWWWWGWWW..',
      '....GGWWWWWWWWGG....',
      '.....WWWRRRRWWW.....',
      '.....WWWW..WWWW.....',
      '.....WWWG..GWWW.....',
      '.....RRRR..RRRR.....',
      '....RRRRR..RRRRR....',
      '....................',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          '....................',
          '.......WWWWWW.......',
          '.....WWWWWWWWWW.....',
          '....WWBBBBBBBBWW....',
          '....WBBBBCCBBBBW....',
          '....WBBBBCCBBBBW....',
          '....WBBBBBBBBBBW....',
          '....WWBBBBBBBBWW....',
          '.....WWWWWWWWWW.....',
          '.....RRRRRRRRRR.....',
          '..WWWWWWWWWWWWWWWW..',
          '..WWWGWWYYYYWWGWWW..',
          '..WWRGWWYYYYWWGRWW..',
          '....GGWWWWWWWWGG....',
          '....GGWWWWWWWWGG....',
          '.....WWWRRRRWWW.....',
          '.....WWWW..WWWW.....',
          '.....WWWG..GWWW.....',
          '.....RRRR..RRRR.....',
          '....RRRRR..RRRRR....',
          '....................',
        ],
      ],
    },
  },
  {
    id: 'space-ufo',
    name: 'Flying Saucer',
    palette: {
      N: '#191C4D', // deep space
      Y: '#FFE055', // stars & glowing saucer lamps
      C: '#7AE8FF', // glass dome & beam edges
      G: '#4FDF68', // little green alien inside
      S: '#C4D0E3', // metallic silver saucer
      M: '#6B7B9C', // saucer shadow
      P: '#B362FF', // purple hull band
      R: '#FF5270', // blinking red lights
      T: '#2BDAA8', // glowing tractor beam
    },
    rows: [
      'NYNNNNNNNNNNNNNNNNYN',
      'NNNNNNNCCCCCCNNNNNNN',
      'NNNNNNCCCCCCCCNNNNNN',
      'NNNNNCCGGGGGGCCNNNNN',
      'NNNNCCGGNGGNGGCCNNNN',
      'NNNNCCGGGGGGGGCCNNNN',
      'NNSSSSSSSSSSSSSSSSNN',
      'NSSSSSPPPPPPPPSSSSSN',
      'SSRYSSRYSSRYSSRYSSSS',
      'NMMMMMMMMMMMMMMMMMMN',
      'NNMMMMMMMMMMMMMMMMNN',
      'NNNNNNCCCCCCCCNNNNNN',
      'NNNNNCCTTTTTTCCNNNNN',
      'NNNNNCCTTTTTTCCNNNNN',
      'NNNNCCTTTTTTTTCCNNNN',
      'NNNNCCTTTTTTTTCCNNNN',
      'NNNCCTTTTTTTTTTCCNNN',
      'NYNCCTTTTTTTTTTCCNYN',
      'NNCCTTTTTTTTTTTTCCNN',
      'NNNNNNNNNNNNNNNNNNNN',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          'NYNNNNNNNNNNNNNNNNYN',
          'NNNNNNNCCCCCCNNNNNNN',
          'NNNNNNCCCCCCCCNNNNNN',
          'NNNNNCCGGGGGGCCNNNNN',
          'NNNNCCGGGGGGGGCCNNNN',
          'NNNNCCGGGGGGGGCCNNNN',
          'NNSSSSSSSSSSSSSSSSNN',
          'NSSSSSPPPPPPPPSSSSSN',
          'SSYRSSYRSSYRSSYRSSSS',
          'NMMMMMMMMMMMMMMMMMMN',
          'NNMMMMMMMMMMMMMMMMNN',
          'NNNNNNCCCCCCCCNNNNNN',
          'NNNNNCCTTTTTTCCNNNNN',
          'NNNNNCCTTTTTTCCNNNNN',
          'NNNNCCTTTTTTTTCCNNNN',
          'NNNNCCTTTTTTTTCCNNNN',
          'NNNCCTTTTTTTTTTCCNNN',
          'NYNCCTTTTTTTTTTCCNYN',
          'NNCCTTTTTTTTTTTTCCNN',
          'NNNNNNNNNNNNNNNNNNNN',
        ],
      ],
    },
  },
  {
    id: 'space-robot',
    name: 'Giant Space Robot',
    palette: {
      N: '#171A4A', // deep space
      V: '#393385', // cosmic indigo
      S: '#E0E8F6', // bright silver armor
      M: '#A6B7D4', // mid steel armor
      D: '#64789E', // dark steel joints
      B: '#38A6FF', // electric blue armor
      C: '#8BEBFF', // glowing cyan visor
      R: '#FF4B68', // chest heart & antenna
      Y: '#FFD93D', // eyes, stars & buckle
      O: '#FF8A2B', // jet boot flames
    },
    rows: [
      'NYNNNNNNNRRNNNNNNNYN',
      'NVVNNNNNNSSNNNNNNVVN',
      'NVVVNNNNSSSSNNNNVVVN',
      'NNNNNNMMMMMMMMNNNNNN',
      'NNNNNMMSSSSSSMMNNNNN',
      'NNNNBBCCCCCCCCBBNNNN',
      'NNNNBBCYYCCYYCBBNNNN',
      'NNNNBBCCCCCCCCBBNNNN',
      'NNNNNMMSSSSSSMMNNNNN',
      'NNNNNNNDDDDDDNNNNNNN',
      'NNNBBSSSSSSSSSSBBNNN',
      'NNBBBBSSRRRRSSBBBBNN',
      'NNBMMBSRRRRRRSBMMBNN',
      'NNBMMBSSRRRRSSBMMBNN',
      'NNBMMBMMSSSSMMBMMBNN',
      'NNDDDBMMYYYYMMBDDDNN',
      'NNSSSBMMMMMMMMBSSSNN',
      'NNNNNDDMMMMMMDDNNNNN',
      'NNNNNBBBBNNBBBBNNNNN',
      'NNNNNBBBBNNBBBBNNNNN',
      'NNNNNDDDDNNDDDDNNNNN',
      'NNNNNROORNNROORNNNNN',
      'NNNNNNOOONNOOONNNNNN',
      'NVVVNNYYNNNNYYNNVVVN',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'NYNNNNNNNYYNNNNNNNYN',
          'NVVNNNNNNSSNNNNNNVVN',
          'NVVVNNNNSSSSNNNNVVVN',
          'NNNNNNMMMMMMMMNNNNNN',
          'NNNNNMMSSSSSSMMNNNNN',
          'NNNNBBCCCCCCCCBBNNNN',
          'NNNNBBCCCCCCCCBBNNNN',
          'NNNNBBCCCCCCCCBBNNNN',
          'NNNNNMMSSSSSSMMNNNNN',
          'NNNNNNNDDDDDDNNNNNNN',
          'NNNBBSSSSSSSSSSBBNNN',
          'NNBBBBSSYYYYSSBBBBNN',
          'NNBMMBSYYYYYYSBMMBNN',
          'NNBMMBSSYYYYSSBMMBNN',
          'NNBMMBMMSSSSMMBMMBNN',
          'NNDDDBMMYYYYMMBDDDNN',
          'NNSSSBMMMMMMMMBSSSNN',
          'NNNNNDDMMMMMMDDNNNNN',
          'NNNNNBBBBNNBBBBNNNNN',
          'NNNNNBBBBNNBBBBNNNNN',
          'NNNNNDDDDNNDDDDNNNNN',
          'NNNNNOYYONNOYYONNNNN',
          'NNNNNOOOONNOOOONNNNN',
          'NVVVNNYYNNNNYYNNVVVN',
        ],
      ],
    },
  },
];
