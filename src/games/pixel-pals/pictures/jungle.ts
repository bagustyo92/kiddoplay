import type { PictureDef } from '../types';

/**
 * World 3 — Jungle Friends (6 pictures, 12×12 → 18×18).
 * Symmetric (Mirror): monkey, butterfly, frog, elephant.
 */
export const JUNGLE_PICTURES: PictureDef[] = [
  {
    id: 'jungle-monkey',
    name: 'Cheeky Monkey',
    palette: {
      G: '#8AE082', // jungle leaf backdrop
      B: '#8C5230', // monkey brown
      T: '#F5C994', // tan face & belly
      K: '#2B2118', // eyes & smile
      P: '#FF8FAB', // rosy cheeks
      Y: '#FFD93D', // jungle flowers
    },
    rows: [
      'GGGBBBBBBGGG',
      'GGBBBBBBBBGG',
      'BTBBTTTTBBTB',
      'BTBTTTTTTBTB',
      'BTBTKTTKTBTB',
      'GGTTTTTTTTGG',
      'GGTPTTTTPTGG',
      'GGBTTKKTTBGG',
      'GGGBBBBBBGGG',
      'GGBBBTTBBBGG',
      'GBBTTTTTTBBG',
      'GYBBBBBBBBYG',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'GGGBBBBBBGGG',
          'GGBBBBBBBBGG',
          'BTBBTTTTBBTB',
          'BTBTTTTTTBTB',
          'BTBTTTTTTBTB',
          'GGTTTTTTTTGG',
          'GGTPTTTTPTGG',
          'GGBTTKKTTBGG',
          'GGGBBBBBBGGG',
          'GGBBBTTBBBGG',
          'GBBTTTTTTBBG',
          'GYBBBBBBBBYG',
        ],
      ],
    },
  },
  {
    id: 'jungle-banana',
    name: 'Sunny Banana',
    palette: {
      S: '#C8F4FF', // sky
      G: '#3BB273', // jungle palm leaves
      Y: '#FFE14D', // bright banana yellow
      O: '#F4A216', // warm banana shade
      B: '#6E4222', // stem & tip
      K: '#26232E', // happy eyes
    },
    rows: [
      'GGGSSSSSSSGGG',
      'GGGGSSSSSGGGG',
      'SSGGSSSSSBBSS',
      'SSSSSSSBBYSSS',
      'SSSSSSYYYYYSS',
      'SSSSSYYYYYOSS',
      'SSSSYYKYKYYOS',
      'SSSYYYYYYYYOS',
      'SSYYYYYYOOOSS',
      'SBYYYYYOOSSSS',
      'SSBBYOOSSSSSS',
      'GGSSSSSSSSSGG',
      'GGGGGGGGGGGGG',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          'GGGSSSSSSSGGG',
          'GGGGSSSSSGGGG',
          'SSGGSSSSSBBSS',
          'SSSSSSSBBYSSS',
          'SSSSSSYYYYYSS',
          'SSSSSYYYYYOSS',
          'SSSSYYYYYYYOS',
          'SSSYYYYYYYYOS',
          'SSYYYYYYOOOSS',
          'SBYYYYYOOSSSS',
          'SSBBYOOSSSSSS',
          'GGSSSSSSSSSGG',
          'GGGGGGGGGGGGG',
        ],
      ],
    },
  },
  {
    id: 'jungle-butterfly',
    name: 'Butterfly',
    palette: {
      S: '#D9F6FF', // bright sky
      K: '#2E263D', // body & antennae
      M: '#FF5D8F', // pink upper wings
      O: '#FF9F1C', // orange wing fill
      Y: '#FFE066', // sunny spots
      P: '#8E5CE6', // purple lower wings
    },
    rows: [
      'SSSSKSSSSKSSSS',
      'SSSSSKSSKSSSSS',
      'SMMMSSKKSSMMMS',
      'SMMOOOKKOOOMMS',
      'SMOYYOKKOYYOMS',
      'SMOOOOKKOOOOMS',
      'SSMMMKKKKMMMSS',
      'SSSPPPKKPPPSSS',
      'SSPPYPKKPYPPSS',
      'SSPPPPKKPPPPSS',
      'SSSPPPKKPPPSSS',
      'SSSSPPKKPPSSSS',
      'SSSSSSKKSSSSSS',
      'SSSSSSSSSSSSSS',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          'SSSSKSSSSKSSSS',
          'SSSSSKSSKSSSSS',
          'SSMMSSKKSSMMSS',
          'SSMOOKKKKOOMSS',
          'SSMYOKKKKOYMSS',
          'SSMOOKKKKOOMSS',
          'SSMMMKKKKMMMSS',
          'SSSPPPKKPPPSSS',
          'SSPPYPKKPYPPSS',
          'SSPPPPKKPPPPSS',
          'SSSPPPKKPPPSSS',
          'SSSSPPKKPPSSSS',
          'SSSSSSKKSSSSSS',
          'SSSSSSSSSSSSSS',
        ],
      ],
    },
  },
  {
    id: 'jungle-lion',
    name: 'Little Lion',
    palette: {
      S: '#CFF2FF', // sky
      M: '#E87A24', // fluffy orange mane
      B: '#9E4718', // deep mane accent
      Y: '#FFD447', // golden lion face
      W: '#FFF4D2', // cute muzzle
      K: '#2A2226', // eyes & nose
      G: '#52BE64', // savanna grass
    },
    rows: [
      'SSSSSMMMMMSSSSS',
      'SSSMMBBBBBMMSSS',
      'SSMBBMMMMMBBMSS',
      'SMBMYYYYYYYMBMS',
      'SMMYYKYYYKYMMMS',
      'SMMYYYYYYYYYMMS',
      'SMMYYWWKWWYYMMS',
      'SMMYYWWWWWYYMMS',
      'SSMBBYYYYYBBMSS',
      'SSSMMBBBBBMMSSS',
      'SSSSSMMMMMSSSSS',
      'SSSSYYYYYYYSSSS',
      'SSSYYYYYYYYYSSS',
      'GGGYWWYYYWWYGGG',
      'GGGGGGGGGGGGGGG',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          'SSSSSMMMMMSSSSS',
          'SSSMMBBBBBMMSSS',
          'SSMBBMMMMMBBMSS',
          'SMBMYYYYYYYMBMS',
          'SMMYYYYYYYYYMMS',
          'SMMYYYYYYYYYMMS',
          'SMMYYWWKWWYYMMS',
          'SMMYYWWKWWYYMMS',
          'SSMBBYYYYYBBMSS',
          'SSSMMBBBBBMMSSS',
          'SSSSSMMMMMSSSSS',
          'SSSSYYYYYYYSSSS',
          'SSSYYYYYYYYYSSS',
          'GGGYWWYYYWWYGGG',
          'GGGGGGGGGGGGGGG',
        ],
      ],
    },
  },
  {
    id: 'jungle-frog',
    name: 'Happy Frog',
    palette: {
      W: '#76D4F5', // pond water
      G: '#4AC952', // frog green
      D: '#247F34', // lily pad & outline
      L: '#CBF79C', // light frog belly
      E: '#FFFFFF', // big eye whites
      K: '#232833', // pupils & smile
      P: '#FF7EA8', // rosy cheeks & lotus
    },
    rows: [
      'WWWWWWWWWWWWWWWW',
      'WWWGGGWWWWGGGWWW',
      'WWGEEEGWWGEEEGWW',
      'WWGEKEGWWGEKEGWW',
      'WWGEEEGGGGEEEGWW',
      'WWWGGGGGGGGGGWWW',
      'WWGPGGGGGGGGPGWW',
      'WWGGGKKKKKKGGGWW',
      'WWWGGGGGGGGGGWWW',
      'WWGGLLLLLLLLGGWW',
      'WWGGLLLLLLLLGGWW',
      'WGGGLLLLLLLLGGGW',
      'WDDGGGGGGGGGGDDW',
      'DDDPDDDDDDDDPDDD',
      'WDDDDDDDDDDDDDDW',
      'WWWWWWWWWWWWWWWW',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'WWWWWWWWWWWWWWWW',
          'WWWGGGWWWWGGGWWW',
          'WWGGGGGWWGGGGGWW',
          'WWGKKKGWWGKKKGWW',
          'WWGGGGGGGGGGGGWW',
          'WWWGGGGGGGGGGWWW',
          'WWGPGGGGGGGGPGWW',
          'WWGGGKKKKKKGGGWW',
          'WWWGGGGGGGGGGWWW',
          'WWGGLLLLLLLLGGWW',
          'WWGGLLLLLLLLGGWW',
          'WGGGLLLLLLLLGGGW',
          'WDDGGGGGGGGGGDDW',
          'DDDPDDDDDDDDPDDD',
          'WDDDDDDDDDDDDDDW',
          'WWWWWWWWWWWWWWWW',
        ],
      ],
    },
  },
  {
    id: 'jungle-elephant',
    name: 'Baby Elephant',
    palette: {
      S: '#C2ECFF', // sunny sky
      B: '#8CA7C9', // baby elephant blue-grey
      D: '#557094', // shade / outline
      P: '#FFB0C6', // pink inner ears & cheeks
      W: '#FFFFFF', // eyes & tusks
      K: '#232A38', // pupils
      Y: '#FFD93D', // little crown
      G: '#53C462', // jungle grass
    },
    rows: [
      'SSSSSSYSYYSYSSSSSS',
      'SSSSSSYYYYYYSSSSSS',
      'SSDDDDBBBBBBDDDDSS',
      'SDPPBBBBBBBBBBPPDS',
      'SDPPBBBBBBBBBBPPDS',
      'SDPPBBWBBBBWBBPPDS',
      'SDPPBBKBBBBKBBPPDS',
      'SDPPBPPBBBBPPBPPDS',
      'SDPPBBBBBBBBBBPPDS',
      'SSDDDBWWBBWWBDDDSS',
      'SSSSDBBWBBWBBDSSSS',
      'SSSSDBBBBBBBBDSSSS',
      'SSSSDBBBDDBBBDSSSS',
      'SSSSDBBBDDBBBDSSSS',
      'SSSSDBBBDDBBBDSSSS',
      'GGGGDDDDSSDDDDGGGG',
      'GGGGGGGGGGGGGGGGGG',
      'GGGGGGGGGGGGGGGGGG',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'SSSSSSYSYYSYSSSSSS',
          'SSSSSSYYYYYYSSSSSS',
          'SSDDDDBBBBBBDDDDSS',
          'SDPPBBBBBBBBBBPPDS',
          'SDPPBBBBBBBBBBPPDS',
          'SDPPBBBBBBBBBBPPDS',
          'SDPPBBKBBBBKBBPPDS',
          'SDPPBPPBBBBPPBPPDS',
          'SDPPBBBBBBBBBBPPDS',
          'SSDDDBWWBBWWBDDDSS',
          'SSSSDBBWBBWBBDBSSS',
          'SSSSDBBBBBBBBDBSSS',
          'SSSSDBBBDBBBBDBSSS',
          'SSSSDBBBDBBBBDBSSS',
          'SSSSDBBBDDBBBDBSSS',
          'GGGGDDDDSSDDDDGGGG',
          'GGGGGGGGGGGGGGGGGG',
          'GGGGGGGGGGGGGGGGGG',
        ],
      ],
    },
  },
];
