import type { PictureDef } from '../types';

/**
 * World 4 — Candy Land (6 pictures, 14×14 → 20×20).
 * Symmetric: icecream. Layer Reveal: donut, lollipop, castle.
 */
export const CANDY_PICTURES: PictureDef[] = [
  {
    id: 'candy-icecream',
    name: 'Ice Cream Cone',
    palette: {
      B: '#E2F5FF', // pastel sky
      R: '#FF4569', // bright cherry
      P: '#FF8FAB', // strawberry scoop
      M: '#6CE5CE', // mint scoop
      V: '#FFF1A8', // vanilla scoop
      C: '#E59F52', // waffle cone
      D: '#A66224', // cone stripes
    },
    rows: [
      'BBBBBBRRBBBBBB',
      'BBBBBBRRBBBBBB',
      'BBBBBRRRRBBBBB',
      'BBBBPPPPPPBBBB',
      'BBBPPPPPPPPBBB',
      'BBMMMMMMMMMMBB',
      'BBMMMMMMMMMMBB',
      'BBVVVVVVVVVVBB',
      'BBBCCCCCCCCBBB',
      'BBBCDCDDCDCBBB',
      'BBBBCCCCCCBBBB',
      'BBBBBCDDCBBBBB',
      'BBBBBBCCBBBBBB',
      'BBBBBBBBBBBBBB',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          'BBBBBBBRBBBBBB',
          'BBBBBBBRBBBBBB',
          'BBBBBRRRRRBBBB',
          'BBBBPPPPPPBBBB',
          'BBBPPDPPPDPBBB',
          'BBMMMMMMMMMMBB',
          'BBMMMMMMMMMMBB',
          'BBVVVVVVVVVVBB',
          'BBBCCCCCCCCBBB',
          'BBBCDCDDCDCBBB',
          'BBBBCCCCCCBBBB',
          'BBBBBCDDCBBBBB',
          'BBBBBBCCBBBBBB',
          'BBBBBBBBBBBBBB',
        ],
      ],
    },
  },
  {
    id: 'candy-donut',
    name: 'Sprinkle Donut',
    palette: {
      B: '#BCE5FF', // pastel blue background
      T: '#E3A45B', // golden baked dough
      P: '#FF75A8', // strawberry icing
      W: '#FFFFFF', // icing highlight
      Y: '#FFE047', // yellow sprinkles
      M: '#4CE0B3', // mint sprinkles
      K: '#2C2438', // cute eyes
    },
    rows: [
      'BBBBBBBBBBBBBBB',
      'BBBBBBTTTBBBBBB',
      'BBBBTTTTTTTBBBB',
      'BBBTPPPPPPPBBBB',
      'BBTPPPPPPPPPTBB',
      'BTTPPPPPPPPPTBB',
      'BTTPPPBBBPPPTBB',
      'BTTPPBBBBBPPTTB',
      'BTTPPPBBBPPPTTB',
      'BTTPPPPPPPPPTTB',
      'BBTTPPPPPPPTTBB',
      'BBBTTTTTTTTTBBB',
      'BBBBTTTTTTTBBBB',
      'BBBBBBTTTBBBBBB',
      'BBBBBBBBBBBBBBB',
    ],
    layer: [
      '...............',
      '...............',
      '...............',
      '.....WW..Y.....',
      '....W....YY....',
      '...M.......M...',
      '....Y.....M....',
      '...K.......K...',
      '....M.....Y....',
      '.....Y...M.....',
      '......KKK......',
      '...............',
      '...............',
      '...............',
      '...............',
    ],
    alive: {
      motion: 'pulse',
      frames: [
        [
          '...............',
          '...............',
          '...............',
          '.....WW..Y.....',
          '....W....YY....',
          '...M.......M...',
          '....Y.....M....',
          '...P.......P...',
          '....M.....Y....',
          '.....Y...M.....',
          '......KKK......',
          '...............',
          '...............',
          '...............',
          '...............',
        ],
      ],
    },
  },
  {
    id: 'candy-cupcake',
    name: 'Sweet Cupcake',
    palette: {
      S: '#FFE6BD', // warm cream bg
      R: '#FF4769', // cherry on top
      P: '#FF85B3', // strawberry frosting
      L: '#C48CFF', // lavender frosting swirl
      W: '#FFFFFF', // glossy shine
      Y: '#FFD93D', // star sprinkles
      B: '#4EA8DE', // wrapper blue
      K: '#29243A', // cute eyes
    },
    rows: [
      'SSSSSSSRRSSSSSSS',
      'SSSSSSRRRRSSSSSS',
      'SSSSSSSPPPSSSSSS',
      'SSSSSPPWPPPSSSSS',
      'SSSSLPPPPPPLSSSS',
      'SSSLLLYPPYLLLSSS',
      'SSLLLLLLLLLLLLSS',
      'SSPPYPPPPPPLPPSS',
      'SSPPPPPPPPPPPPSS',
      'SSBBBBBBBBBBBBSS',
      'SSBBWBBWBBWBBBSS',
      'SSSBBKBBBBKBBSSS',
      'SSSBBWBBBBWBBSSS',
      'SSSSBBKKKKBBSSSS',
      'SSSSBBBBBBBBSSSS',
      'SSSSSSSSSSSSSSSS',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'SSSSSSSRRSSSSSSS',
          'SSSSSSRRRRSSSSSS',
          'SSSSSSSPPPSSSSSS',
          'SSSSSPPWPPPSSSSS',
          'SSSSLPPPPPPLSSSS',
          'SSSLLLYPPYLLLSSS',
          'SSLLLLLLLLLLLLSS',
          'SSPPYPPPPPPLPPSS',
          'SSPPPPPPPPPPPPSS',
          'SSBBBBBBBBBBBBSS',
          'SSBBWBBWBBWBBBSS',
          'SSSBBBBBBBBBBSSS',
          'SSSBBWBBBBWBBSSS',
          'SSSSBBKKKKBBSSSS',
          'SSSSBBBBBBBBSSSS',
          'SSSSSSSSSSSSSSSS',
        ],
      ],
    },
  },
  {
    id: 'candy-lollipop',
    name: 'Rainbow Lollipop',
    palette: {
      S: '#BFEAFF', // pastel sky
      G: '#72E08E', // mint meadow
      W: '#FFFFFF', // clouds & stick
      R: '#FF4E6A', // red candy swirl
      O: '#FF9E2C', // orange swirl
      Y: '#FFE14D', // yellow swirl
      P: '#9B5DE5', // purple swirl
      B: '#38A3FF', // blue ribbon bow
    },
    rows: [
      'SSWWSSSSSSSSSSSS',
      'SWWWWSSSSSSSSSSS',
      'SSSSSSSSSSSSWWSS',
      'SSSSSSSSSSSWWWWS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSS',
      'SSSSSSSWWSSSSSSS',
      'SSSSSSSWWSSSSSSS',
      'SSSSSSSWWSSSSSSS',
      'GGSSSSSWWSSSSSGG',
      'GGGGGGSWWSGGGGGG',
      'GGGGGGGWWGGGGGGG',
      'GGGGGGGGGGGGGGGG',
    ],
    layer: [
      '................',
      '.....RRRRRR.....',
      '...RROOOOOORR...',
      '..ROOYYYYYYOOR..',
      '..ROYPPPPPPYOR..',
      '.ROYPPRRRRPPYOR.',
      '.ROYPRROORRYOR..',
      '.ROYPROYYORYOR..',
      '..ROYPPRRPPYOR..',
      '..ROOYYYYYYOOR..',
      '...RROOOOOORR...',
      '.....BBWWBB.....',
      '....BBBBBBBB....',
      '.....BB..BB.....',
      '................',
      '................',
      '................',
    ],
    alive: {
      motion: 'spin',
      frames: [
        [
          '................',
          '.....OOOOOO.....',
          '...OOYYYYYYOO...',
          '..OYYPPPPPPYYO..',
          '..OYPRRRRRRPYO..',
          '.OYPRROOOORRYO..',
          '.OYPROOYYOORYO..',
          '.OYPROYPPYORYO..',
          '..OYPRROORRYO...',
          '..OYYPPPPPPYYO..',
          '...OOYYYYYYOO...',
          '.....BBWWBB.....',
          '....BBBBBBBB....',
          '.....BB..BB.....',
          '................',
          '................',
          '................',
        ],
      ],
    },
  },
  {
    id: 'candy-cake',
    name: 'Birthday Cake',
    palette: {
      S: '#FFD1E8', // party pink bg
      Y: '#FFD93D', // glowing candle flames
      R: '#FF4762', // strawberries & candles
      W: '#FFFFFF', // whipped cream
      P: '#FF85B3', // pink sponge
      B: '#48BFE3', // blue frosting trim
      C: '#8A4F2D', // chocolate layer
      K: '#292233', // happy eyes
    },
    rows: [
      'SSSSYSSSYSSSYSSSS',
      'SSSSYSSSYSSSYSSSS',
      'SSSSRSSSRSSSRSSSS',
      'SSSSRSSSRSSSRSSSS',
      'SSSWWWWWWWWWWWSSS',
      'SSWWWRWWWRWWWWWSS',
      'SSPPPPPPPPPPPPPSS',
      'SSPPKPPPPPPPKPPSS',
      'SSPPPPPKKKPPPPPSS',
      'SSBBBBBBBBBBBBBSS',
      'SWWWWWWWWWWWWWWW.',
      'SWCCCCCCCCCCCCCWS',
      'SWCCCCCCCCCCCCCWS',
      'SWPPPPPPPPPPPPPWS',
      'SWBBBBBBBBBBBBBWS',
      'SSWWWWWWWWWWWWWSS',
      'SSSSSSSSSSSSSSSSS',
    ],
    alive: {
      motion: 'pulse',
      frames: [
        [
          'SSSYSSSSYSSSSYSSS',
          'SSSSYSSSYSSSYSSSS',
          'SSSSRSSSRSSSRSSSS',
          'SSSSRSSSRSSSRSSSS',
          'SSSWWWWWWWWWWWSSS',
          'SSWWWRWWWRWWWWWSS',
          'SSPPPPPPPPPPPPPSS',
          'SSPPPPPPPPPPPPPSS',
          'SSPPPPPKKKPPPPPSS',
          'SSBBBBBBBBBBBBBSS',
          'SWWWWWWWWWWWWWWW.',
          'SWCCCCCCCCCCCCCWS',
          'SWCCCCCCCCCCCCCWS',
          'SWPPPPPPPPPPPPPWS',
          'SWBBBBBBBBBBBBBWS',
          'SSWWWWWWWWWWWWWSS',
          'SSSSSSSSSSSSSSSSS',
        ],
      ],
    },
  },
  {
    id: 'candy-castle',
    name: 'Candy Castle',
    palette: {
      S: '#BBE9FF', // pastel sky
      G: '#6EE090', // mint lawn
      P: '#FF8AB8', // pink castle walls
      L: '#FFF2CC', // cream stone towers
      R: '#F24968', // berry roofs & flags
      B: '#53B3FF', // sky blue turrets
      C: '#824B2C', // chocolate door
      Y: '#FFD93D', // glowing windows & stars
      W: '#FFFFFF', // clouds & sugar frosting
    },
    rows: [
      'SSSSSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSSS',
      'SSSSSSSSSRRSSSSSSSSS',
      'SSSSSSSSRRRRSSSSSSSS',
      'SSRRSSSRRRRRRSSSRRSS',
      'SRRRRSSLLLLLLSSRRRRS',
      'BBBBBBBLLLLLLBBBBBBB',
      'SSBBBBBLLLLLLBBBBBSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'SSLLLLLPPPPPPPLLLLSS',
      'GGLLLLLPPPPPPPLLLLGG',
      'GGGGGGGGGGGGGGGGGGGG',
      'GGGGGGGGGGGGGGGGGGGG',
      'GGGGGGGGGGGGGGGGGGGG',
    ],
    layer: [
      '.........RR.........',
      '....WW...R....WW....',
      '...WWWW..R...WWWW...',
      '...R.............R..',
      '...R.............R..',
      '....................',
      '.......WWWWWW.......',
      '....Y....YY....Y....',
      '....Y....YY....Y....',
      '.........WW.........',
      '...YY...WWWW...YY...',
      '...YY..CCCCCC..YY...',
      '.......CCCCCC.......',
      '...W...CCYYCC...W...',
      '...W...CCCCCC...W...',
      '.......CCCCCC.......',
      '.......CCCCCC.......',
      '....YYYY....YYYY....',
      '....................',
      '....................',
    ],
    alive: {
      motion: 'pulse',
      frames: [
        [
          '........RR..........',
          '.....WW..R.....WW...',
          '....WWWW.R....WWWW..',
          '..R.............R...',
          '...R.............R..',
          '....................',
          '.......WWWWWW.......',
          '....W....WW....W....',
          '....Y....YY....Y....',
          '.........WW.........',
          '...YY...WWWW...YY...',
          '...YY..CCCCCC..YY...',
          '.......CCCCCC.......',
          '...W...CCWWCC...W...',
          '...W...CCCCCC...W...',
          '.......CCCCCC.......',
          '.......CCCCCC.......',
          '....YYYY....YYYY....',
          '....................',
          '....................',
        ],
      ],
    },
  },
];
