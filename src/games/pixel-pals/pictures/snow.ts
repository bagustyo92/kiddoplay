import type { PictureDef } from '../types';

/**
 * World 5 — Snowy Fun (6 pictures, 16×16 → 20×22).
 * Gradient: penguin, polarbear, icedragon. Layer: snowman. Symmetric: reindeer.
 */
export const SNOW_PICTURES: PictureDef[] = [
  {
    id: 'snow-penguin',
    name: 'Baby Penguin',
    palette: {
      I: '#E0F4FF', // frosty pale sky
      B: '#9BD5F7', // mid ice blue
      D: '#58A8DE', // deep glacier blue
      N: '#253552', // penguin dark feathers
      W: '#FFFFFF', // snow & fluffy belly
      O: '#FF8C24', // beak & feet
      R: '#F0485A', // cozy red scarf
      K: '#161C2B', // eyes
    },
    rows: [
      'IIIIIIIIIIIIIIII',
      'IIIIIINNNNIIIIII',
      'IIIINNNNNNNNIIII',
      'IIINNNNNNNNNNIII',
      'IIINNWWNNWWNNIII',
      'IIINWKWNWKWNIIII',
      'IIINNWWOOOWNNIII',
      'IIINNNNOONNNNIII',
      'IIINRRRRRRRRNIII',
      'IINNRRWWWWWNNRII',
      'IINNWWWWWWWWNNRI',
      'IINNWWWWWWWWNNII',
      'BBNNWWWWWWWWNNBB',
      'BBBNNWWWWWWNNBBB',
      'DDDOOODDDDOOODDD',
      'DDDDDDDDDDDDDDDD',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          'IIIIIIIIIIIIIIII',
          'IIIIIINNNNIIIIII',
          'IIIINNNNNNNNIIII',
          'IIINNNNNNNNNNIII',
          'IIINNWWNNWWNNIII',
          'IIINWWWNWWWNIIII',
          'IIINNWWOOOWNNIII',
          'IIINNNNOONNNNIII',
          'IIINRRRRRRRRNIII',
          'IINNRRWWWWWNNRII',
          'IINNWWWWWWWWNNRI',
          'IINNWWWWWWWWNNII',
          'BBNNWWWWWWWWNNBB',
          'BBBNNWWWWWWNNBBB',
          'DDDOOODDDDOOODDD',
          'DDDDDDDDDDDDDDDD',
        ],
      ],
    },
  },
  {
    id: 'snow-snowman',
    name: 'Happy Snowman',
    palette: {
      S: '#4F9BE0', // winter sky
      G: '#B8DCFF', // snowy hills
      W: '#FFFFFF', // snowman snowballs
      K: '#26293B', // top hat, eyes, buttons
      R: '#EC4254', // warm scarf & hat ribbon
      O: '#FF8822', // carrot nose
      B: '#7D4B28', // twig arms
    },
    rows: [
      'SSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSS',
      'SSSSSSWWWWWSSSSSS',
      'SSSSSWWWWWWWSSSSS',
      'SSSSSWWWWWWWSSSSS',
      'SSSSSWWWWWWWSSSSS',
      'SSSSSSWWWWWSSSSSS',
      'SSSSWWWWWWWWWSSSS',
      'SSSWWWWWWWWWWWSSS',
      'SSSWWWWWWWWWWWSSS',
      'SSSSWWWWWWWWWSSSS',
      'GGSWWWWWWWWWWWGGG',
      'GGWWWWWWWWWWWWWGG',
      'GGGGWWWWWWWWWGGGG',
      'GGGGGGGGGGGGGGGGG',
    ],
    layer: [
      '......KKKKK......',
      '......KKKKK......',
      '......RRRRR......',
      '....KKKKKKKKK....',
      '..W...........W..',
      '......K...K......',
      '........OOO......',
      '......K.K.K......',
      '.....RRRRRRR.....',
      '..B....RRR....B..',
      '.BBB....K....BBB.',
      '........K........',
      '........K........',
      '.................',
      '.................',
      '.................',
      '.................',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          '......KKKKK......',
          '......KKKKK......',
          '......RRRRR......',
          '....KKKKKKKKK....',
          '....W.......W....',
          '......W...W......',
          '........OOO......',
          '......K.K.K......',
          '.....RRRRRRR.....',
          '.B.....RRR.....B.',
          '..BB....K....BB..',
          '........K........',
          '........K........',
          '.................',
          '.................',
          '.................',
          '.................',
        ],
      ],
    },
  },
  {
    id: 'snow-polarbear',
    name: 'Polar Bear',
    palette: {
      S: '#C7EAFF', // frosty sky
      I: '#95D2F8', // icy air gradient
      D: '#55A8E0', // glacier ice floor
      W: '#FFFFFF', // bright polar fur
      F: '#DEEBF7', // soft fur shading
      K: '#222938', // eyes & nose
      R: '#F04A5E', // winter beanie & scarf
      Y: '#FFD93D', // pom-pom & scarf stripes
    },
    rows: [
      'SSSSSSSSYYSSSSSSSS',
      'SSSSSSSRRRRSSSSSSS',
      'SSSSSSRRRRRRSSSSSS',
      'SSWWSSYYYYYYSSWWSS',
      'SWFFWWWWWWWWWWFFWS',
      'SWFWWWWWWWWWWWWFWS',
      'SSWWWWKWWWWKWWWWSS',
      'SSWWWWWWWWWWWWWWSS',
      'SSWWWWWFFFFWWWWWSS',
      'SSWWWWFFKKFFWWWWSS',
      'SSSWWWWWFFWWWWWSSS',
      'IIISRRRRYYRRRRSI..',
      'IIWWWRRYYYYRRWWWII',
      'IWWFFWWWWWWWWFFWWI',
      'IWWFWWWWWWWWWWFWWI',
      'DDWWFFWWWWWWFFWWDD',
      'DDDDWWWWWWWWWWDDDD',
      'DDDDDDDDDDDDDDDDDD',
    ],
    alive: {
      motion: 'wiggle',
      frames: [
        [
          'SSSSSSSSYYSSSSSSSS',
          'SSSSSSSRRRRSSSSSSS',
          'SSSSSSRRRRRRSSSSSS',
          'SSWWSSYYYYYYSSWWSS',
          'SWFFWWWWWWWWWWFFWS',
          'SWFWWWWWWWWWWWWFWS',
          'SSWWWWWWWWWWWWWWSS',
          'SSWWWWWWWWWWWWWWSS',
          'SSWWWWWFFFFWWWWWSS',
          'SSWWWWFFKKFFWWWWSS',
          'SSSWWWWWFFWWWWWSSS',
          'IIISRRRRYYRRRRSI..',
          'IIWWWRRYYYYRRWWWII',
          'IWWFFWWWWWWWWFFWWI',
          'IWWFWWWWWWWWWWFWWI',
          'DDWWFFWWWWWWFFWWDD',
          'DDDDWWWWWWWWWWDDDD',
          'DDDDDDDDDDDDDDDDDD',
        ],
      ],
    },
  },
  {
    id: 'snow-reindeer',
    name: 'Happy Reindeer',
    palette: {
      S: '#3B59A6', // winter twilight sky
      Y: '#FFE055', // stars & collar bell
      A: '#6B3F20', // antlers
      B: '#B3703B', // reindeer fur
      T: '#F3CB9B', // soft muzzle & ears
      W: '#FFFFFF', // eye whites & snow
      K: '#20202C', // pupils
      R: '#FF384C', // glowing red nose
      G: '#33B568', // cozy green scarf
    },
    rows: [
      'SYSAASSSSSSSSAASYS',
      'SSSAASSSSSSSSAASSS',
      'SSAAASSSSSSSSAAASS',
      'SSSSAAASSSSAAASSSS',
      'SSBBSSAA..AASSBBSS',
      'SBTBBBBBBBBBBBBTBS',
      'SSBBBBBBBBBBBBBBSS',
      'SSBBBWKBBBBKWBBBSS',
      'SSBBBWWBBBBWWBBBSS',
      'SSBBBBTTTTTTBBBBSS',
      'SSBBBTTTRRTTTBBBSS',
      'SSSBBTTTRRTTTBBSSS',
      'SSSSBBTTTTTTBBSSSS',
      'SSSSSGGGGGGGGSSSSS',
      'SSSSGGGYYYYGGGSSSS',
      'SSSBBBGGYYGGBBBSSS',
      'WWBBBBBBBBBBBBBBWW',
      'WWWWWWWWWWWWWWWWWW',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'SYSAASSSSSSSSAASYS',
          'SSSAASSSSSSSSAASSS',
          'SSAAASSSSSSSSAAASS',
          'SSSSAAASSSSAAASSSS',
          'SSBBSSAA..AASSBBSS',
          'SBTBBBBBBBBBBBBTBS',
          'SSBBBBBBBBBBBBBBSS',
          'SSBBBKKBBBBKKBBBSS',
          'SSBBBBBBBBBBBBBBSS',
          'SSBBBBTTTTTTBBBBSS',
          'SSBBBTTTYYTTTBBBSS',
          'SSSBBTTTYYTTTBBSSS',
          'SSSSBBTTTTTTBBSSSS',
          'SSSSSGGGGGGGGSSSSS',
          'SSSSGGGYYYYGGGSSSS',
          'SSSBBBGGYYGGBBBSSS',
          'WWBBBBBBBBBBBBBBWW',
          'WWWWWWWWWWWWWWWWWW',
        ],
      ],
    },
  },
  {
    id: 'snow-gift',
    name: 'Surprise Gift',
    palette: {
      S: '#AEE2FF', // frosty sky
      W: '#FFFFFF', // snow & sparkles
      R: '#EE3E56', // festive red box
      P: '#FF8AA8', // pink polka dots
      Y: '#FFD93D', // bright gold ribbon
      O: '#F28B18', // bow shade
      G: '#3EB86A', // holly leaves
      K: '#242336', // cute eyes & smile
    },
    rows: [
      'SWSSSSSSYYSSSSSSWS',
      'SSSSSYYYOOYYYSSSSS',
      'SSSSYOYOOOOYOYSSSS',
      'SSSSSSYYYYYYSSSSSS',
      'SSGGGRRRYYRRRGGGSS',
      'SSRRRRRRYYRRRRRRSS',
      'SSRRRRRRYYRRRRRRSS',
      'SSSRRRRRYYRRRRRSSS',
      'SSSRPRRRYYRRRPRSSS',
      'SSSRRRRRYYRRRRRSSS',
      'SSSRKRRRYYRRRKRRSS',
      'SSSYYYYYYYYYYYYSSS',
      'SSSOOOOOOOOOOOOSS.',
      'SSSRRRRRYYRRRRRSSS',
      'SSSRPRRRYYRRRPRSSS',
      'SSSRRRRRYYRRRRRSSS',
      'WWWRRRRRYYRRRRRWWW',
      'WWWWWWWWWWWWWWWWWW',
    ],
    alive: {
      motion: 'bounce',
      frames: [
        [
          'SWSSSSSSYYSSSSSSWS',
          'SSSSSYYYOOYYYSSSSS',
          'SSSSYOYOOOOYOYSSSS',
          'SSSSSSYYYYYYSSSSSS',
          'SSGGGRRRYYRRRGGGSS',
          'SSRRRRRRYYRRRRRRSS',
          'SSRRRRRRYYRRRRRRSS',
          'SSSRRRRRYYRRRRRSSS',
          'SSSRPRRRYYRRRPRSSS',
          'SSSRRRRRYYRRRRRSSS',
          'SSSRRRRRYYRRRRRRSS',
          'SSSYYYYYYYYYYYYSSS',
          'SSSOOOOOOOOOOOOSS.',
          'SSSRRRRRYYRRRRRSSS',
          'SSSRPRRRYYRRRPRSSS',
          'SSSRRRRRYYRRRRRSSS',
          'WWWRRRRRYYRRRRRWWW',
          'WWWWWWWWWWWWWWWWWW',
        ],
      ],
    },
  },
  {
    id: 'snow-icedragon',
    name: 'Cute Ice Dragon',
    palette: {
      S: '#DBF4FF', // frosty sky
      A: '#A3DDFB', // icy wing light
      B: '#62B7EC', // baby dragon blue
      C: '#3184C9', // dragon horn & shade
      D: '#1A5290', // deep crystal crest
      W: '#FFFFFF', // snow belly & sparkle
      K: '#1B2034', // big sparkling eyes
      P: '#FF8EB2', // rosy cheeks
      Y: '#FFE156', // magic snow stars
    },
    rows: [
      'SSYSSSSSSSSSSSSSSYSS',
      'SSSSSSCCSSSSCCSSSSSS',
      'SSSSSCCDSSSSDDCCSSSS',
      'SSSSSSDBBBBBBDSSSSSS',
      'SSSSSBBBBBBBBBBSSSSS',
      'SSSSBBBBBBBBBBBBSSSS',
      'SSSSBBWKBBBBWKBBSSSS',
      'SSSSBBKKBBBBKKBBSSSS',
      'SSSSBPBBBBBBBBPBSSSS',
      'SSSSSBBBBBBBBBBSSSSS',
      'SAASSCCBBBBBBCCSSAAS',
      'SAAABBBWWWWWWBBBAAAS',
      'SAAABBBWWWWWWBBBAAAS',
      'SSAAABBWWWWWWBBAAASS',
      'SSSACBBWWWWWWBBCASSS',
      'SSSSDBBWWWWWWBBDSSSS',
      'SSSSDBBBBBBBBBBDSSSS',
      'SSSSDCBBBBBBBBCDSSSS',
      'SSSSCCBBCCCCBBCCSSSS',
      'WWWWCCBBSSSSBBCCWWWW',
      'WWWWWWWWWWWWWWWWWWWW',
      'WWWWWWWWWWWWWWWWWWWW',
    ],
    alive: {
      motion: 'float',
      frames: [
        [
          'SSYSSSSSSSSSSSSSSYSS',
          'SSSSSSCCSSSSCCSSSSSS',
          'SSSSSCCDSSSSDDCCSSSS',
          'SSSSSSDBBBBBBDSSSSSS',
          'SSSSSBBBBBBBBBBSSSSS',
          'SSSSBBBBBBBBBBBBSSSS',
          'SSSSBBBBBBBBBBBBSSSS',
          'SSSSBBKKBBBBKKBBSSSS',
          'SSSSBPBBBBBBBBPBSSSS',
          'SSSSSBBBBBBBBBBSSSSS',
          'AAASSCCBBBBBBCCSSAAA',
          'AAAABBBWWWWWWBBBAAAA',
          'SSAAABBWWWWWWBBAAASS',
          'SSSSABBWWWWWWBBASSSS',
          'SSSSCCBWWWWWWBCCSSSS',
          'SSSSDBBWWWWWWBBDSSSS',
          'SSSSDBBBBBBBBBBDSSSS',
          'SSSSDCBBBBBBBBCDSSSS',
          'SSSSCCBBCCCCBBCCSSSS',
          'WWWWCCBBSSSSBBCCWWWW',
          'WWWWWWWWWWWWWWWWWWWW',
          'WWWWWWWWWWWWWWWWWWWW',
        ],
      ],
    },
  },
];
