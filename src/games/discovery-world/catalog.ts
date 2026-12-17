import { DEFAULT_DISCOVERY_COSMETICS, DISCOVERY_STAR_MILESTONE_COSMETICS } from '../../core/storage';
import type { DiscoveryLabelLang, DiscoveryZoneId } from '../../core/types';
import type {
  DiscoveryCosmeticDef,
  DiscoveryStarDef,
  DiscoveryVehiclePaintPalette,
  DiscoveryZoneDef,
} from './types';

export const TOTAL_DISCOVERY_STARS = 24;

export const DISCOVERY_ZONES: readonly DiscoveryZoneDef[] = [
  {
    id: 'human-body',
    icon: '🫀',
    labelId: 'Tubuh Manusia',
    labelEn: 'Human Body',
    accent: '#FF6B8B',
    gradient: 'linear-gradient(135deg, #FF8FA3 0%, #FF5D8F 100%)',
  },
  {
    id: 'solar-system',
    icon: '🪐',
    labelId: 'Tata Surya',
    labelEn: 'Solar System',
    accent: '#6C63FF',
    gradient: 'linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)',
  },
  {
    id: 'space-station',
    icon: '🚀',
    labelId: 'Stasiun Angkasa',
    labelEn: 'Life in Space',
    accent: '#0EA5E9',
    gradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
  },
  {
    id: 'construction',
    icon: '🚜',
    labelId: 'Dunia Konstruksi',
    labelEn: 'Construction World',
    accent: '#F59E0B',
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #EA580C 100%)',
  },
];

export const DISCOVERY_STARS: readonly DiscoveryStarDef[] = [
  // -------------------------------------------------------------------------
  // Zone 1: Human Body (6 stars: 3 main + 3 experiments)
  // -------------------------------------------------------------------------
  {
    id: 'body-puzzle',
    zoneId: 'human-body',
    isExperiment: false,
    icon: '🧩',
    labelId: 'Puzzle 5 Organ',
    labelEn: '5-Organ Puzzle',
    factId: 'Makanan berjalan berurutan dari mulut, kerongkongan, lambung, hingga usus.',
    factEn: 'Food travels in order from mouth to esophagus, stomach, and intestines.',
    stampColor: '#FF6B8B',
  },
  {
    id: 'body-healthy',
    zoneId: 'human-body',
    isExperiment: false,
    icon: '🍎',
    labelId: 'Makan Sehat',
    labelEn: 'Healthy Meal',
    factId: 'Sayur dan buah memberi vitamin untuk membantu tubuh bergerak lincah.',
    factEn: 'Fruits and veggies pack quick vitamins that help your body stay energetic.',
    stampColor: '#22C55E',
  },
  {
    id: 'body-journey',
    zoneId: 'human-body',
    isExperiment: false,
    icon: '✨',
    labelId: 'Perjalanan Pencernaan',
    labelEn: 'Full Digestion',
    factId: 'Usus halus menyerap sari makanan sebelum sisa makanan keluar lewat usus besar.',
    factEn: 'The small intestine absorbs nutrients before waste exits the large intestine.',
    stampColor: '#F59E0B',
  },
  {
    id: 'exp-broccoli-power',
    zoneId: 'human-body',
    isExperiment: true,
    icon: '🥦',
    labelId: 'Tenaga Brokoli',
    labelEn: 'Broccoli Power',
    factId: 'Serat brokoli dicerna lambung dengan cepat dan menghasilkan banyak bintang energi!',
    factEn: 'Broccoli fiber digests smoothly and bursts with bright vitamin energy stars!',
    stampColor: '#10B981',
  },
  {
    id: 'exp-burger-compare',
    zoneId: 'human-body',
    isExperiment: true,
    icon: '🍔',
    labelId: 'Burger vs Brokoli',
    labelEn: 'Burger vs Broccoli',
    factId: 'Makanan berminyak membuat lambung perlu usaha ekstra untuk mencerna dibanding sayur.',
    factEn: 'Greasy meals take extra stomach churning compared to fresh crunchy veggies.',
    stampColor: '#FB923C',
  },
  {
    id: 'exp-eat-running',
    zoneId: 'human-body',
    isExperiment: true,
    icon: '🏃',
    labelId: 'Makan Sambil Lari',
    labelEn: 'Eat While Running',
    factId: 'Duduk tenang membantu lambung mencerna tanpa guncangan dan gelembung gas!',
    factEn: 'Sitting calmly lets your stomach churn smoothly without bumpy gas bubbles!',
    stampColor: '#EC4899',
  },

  // -------------------------------------------------------------------------
  // Zone 2: Solar System (6 stars: 3 main + 3 experiments)
  // -------------------------------------------------------------------------
  {
    id: 'solar-planets',
    zoneId: 'solar-system',
    isExperiment: false,
    icon: '🪐',
    labelId: 'Susun 8 Planet',
    labelEn: 'Arrange 8 Planets',
    factId: 'Delapan planet mengelilingi Matahari di jalur orbitnya masing-masing.',
    factEn: 'Eight unique planets travel around the Sun along their own orbit tracks.',
    stampColor: '#6366F1',
  },
  {
    id: 'solar-day-night',
    zoneId: 'solar-system',
    isExperiment: false,
    icon: '🌗',
    labelId: 'Siang dan Malam',
    labelEn: 'Day & Night',
    factId: 'Bumi berputar pada porosnya sehingga sisi yang menghadap Matahari menjadi siang.',
    factEn: 'Earth spins on its axis so the side facing the Sun lights up in daytime.',
    stampColor: '#F59E0B',
  },
  {
    id: 'solar-seasons',
    zoneId: 'solar-system',
    isExperiment: false,
    icon: '🍂',
    labelId: 'Empat Musim',
    labelEn: 'Four Seasons',
    factId: 'Kemiringan Bumi saat mengitari Matahari menciptakan musim semi, panas, gugur, dan salju.',
    factEn: "Earth's tilted orbit around the Sun brings spring, summer, autumn, and winter.",
    stampColor: '#14B8A6',
  },
  {
    id: 'exp-moon-phases',
    zoneId: 'solar-system',
    isExperiment: true,
    icon: '🌙',
    labelId: 'Siklus Fase Bulan',
    labelEn: 'Moon Phases',
    factId: 'Bentuk Bulan tampak berubah dari sabit hingga purnama karena pantulan cahaya Matahari.',
    factEn: 'The Moon looks like crescent, half, or full depending on sunlight angles.',
    stampColor: '#8B5CF6',
  },
  {
    id: 'exp-solar-eclipse',
    zoneId: 'solar-system',
    isExperiment: true,
    icon: '🌑',
    labelId: 'Gerhana Matahari',
    labelEn: 'Solar Eclipse',
    factId: 'Saat Bulan tepat di antara Matahari dan Bumi, bayangan Bulan menyentuh Bumi!',
    factEn: 'When the Moon lines up between Sun and Earth, it casts a cool shadow spot!',
    stampColor: '#F43F5E',
  },
  {
    id: 'exp-planet-secrets',
    zoneId: 'solar-system',
    isExperiment: true,
    icon: '🔭',
    labelId: 'Rahasia 8 Planet',
    labelEn: 'Planet Secrets',
    factId: 'Saturnus punya cincin es megah, sedangkan Mars berwarna merah berdebu.',
    factEn: 'Saturn wears shimmering icy rings while dusty red Mars glows like rust.',
    stampColor: '#3B82F6',
  },

  // -------------------------------------------------------------------------
  // Zone 3: Space Station (6 stars: 3 main + 3 experiments)
  // -------------------------------------------------------------------------
  {
    id: 'space-core-routine',
    zoneId: 'space-station',
    isExperiment: false,
    icon: '🛏️',
    labelId: 'Rutinitas Kabin Inti',
    labelEn: 'Core Routine',
    factId: 'Astronot mengikat kantung tidur dan memakai tali elastis saat berlari di nol gravitasi.',
    factEn: 'Astronauts buckle into vertical sleep bags and bungee treadmills in zero-G.',
    stampColor: '#0EA5E9',
  },
  {
    id: 'space-manned-work',
    zoneId: 'space-station',
    isExperiment: false,
    icon: '📡',
    labelId: 'Kendali Wahana',
    labelEn: 'Capsule Work',
    factId: 'Panel kendali stasiun angkasa mengirim sinyal radar ke satelit di orbit.',
    factEn: 'Spacecraft control panels beam radar signals out to orbiting satellites.',
    stampColor: '#6366F1',
  },
  {
    id: 'space-cargo-mission',
    zoneId: 'space-station',
    isExperiment: false,
    icon: '🛰️',
    labelId: 'Misi Kargo & Satelit',
    labelEn: 'Cargo & Satellite',
    factId: 'Peti logistik melayang ringan dan satelit kecil membuka sayap suryanya di angkasa.',
    factEn: 'Supply crates float weightlessly and mini-satellites unfold solar wings outside.',
    stampColor: '#14B8A6',
  },
  {
    id: 'exp-water-bubbles',
    zoneId: 'space-station',
    isExperiment: true,
    icon: '💧',
    labelId: 'Bola Air Zero-G Menyatu',
    labelEn: 'Merging Water Spheres',
    factId: 'Di nol gravitasi, tetesan air membentuk bola melayang dan menyatu jadi bola raksasa!',
    factEn: 'In zero gravity, water droplets form floating spheres and merge into one giant orb!',
    stampColor: '#38BDF8',
  },
  {
    id: 'exp-floating-food',
    zoneId: 'space-station',
    isExperiment: true,
    icon: '🍪',
    labelId: 'Tangkap Makanan Melayang',
    labelEn: 'Catch Floating Food',
    factId: 'Tanpa gravitasi, camilan astronot melayang bebas di udara hingga ditangkap!',
    factEn: 'Without gravity pulling down, space snacks drift right through the cabin air!',
    stampColor: '#F59E0B',
  },
  {
    id: 'exp-cupola-earth',
    zoneId: 'space-station',
    isExperiment: true,
    icon: '🌍',
    labelId: 'Bumi dari Cupola',
    labelEn: 'Earth from Cupola',
    factId: 'Dari jendela kubah Cupola, Bumi biru berkilau dengan awan putih dan aurora.',
    factEn: 'From the panoramic Cupola window, blue Earth glows with swirling clouds and aurora.',
    stampColor: '#22C55E',
  },

  // -------------------------------------------------------------------------
  // Zone 4: Construction World (6 stars: 3 main + 3 experiments)
  // -------------------------------------------------------------------------
  {
    id: 'build-excavator',
    zoneId: 'construction',
    isExperiment: false,
    icon: '🚜',
    labelId: 'Runtuhkan Gedung Tua',
    labelEn: 'Excavator Clear',
    factId: 'Ekskavator memakai lengan berengsel dan keruk kuat untuk merobohkan bangunan miring.',
    factEn: 'An excavator swings its jointed arm and bucket to safely clear cracked walls.',
    stampColor: '#F59E0B',
  },
  {
    id: 'build-bulldozer',
    zoneId: 'construction',
    isExperiment: false,
    icon: '🚧',
    labelId: 'Ratakan Lahan',
    labelEn: 'Bulldozer Level',
    factId: 'Bilah lebar buldoser mendorong batu dan gundukan tanah hingga lahan rata.',
    factEn: 'A wide bulldozer blade pushes rocks and mounds aside to level the building pad.',
    stampColor: '#EA580C',
  },
  {
    id: 'build-crane',
    zoneId: 'construction',
    isExperiment: false,
    icon: '🏗️',
    labelId: 'Bangun dengan Crane',
    labelEn: 'Tower Crane Build',
    factId: 'Derek menara mengangkat balok berat ke atas dengan kabel baja dan kait magnet.',
    factEn: 'A tower crane lifts heavy building blocks high with steel cables and a hook.',
    stampColor: '#0284C7',
  },
  {
    id: 'exp-foundation-test',
    zoneId: 'construction',
    isExperiment: true,
    icon: '🧱',
    labelId: 'Uji Fondasi Rata vs Miring',
    labelEn: 'Flat vs Uneven Pad',
    factId: 'Bangunan goyang di tanah berbatu, tetapi berdiri kokoh di atas fondasi yang rata!',
    factEn: 'Blocks wobble on rocky dirt, yet lock rock-solid once the ground is flattened!',
    stampColor: '#10B981',
  },
  {
    id: 'exp-crane-load',
    zoneId: 'construction',
    isExperiment: true,
    icon: '⚖️',
    labelId: 'Uji Beban Ringan vs Berat',
    labelEn: 'Crane Load Balance',
    factId: 'Pemberat di belakang crane menyeimbangkan beban balok besi yang sangat berat.',
    factEn: 'The rear counterweight balances the crane boom when lifting heavy steel beams.',
    stampColor: '#8B5CF6',
  },
  {
    id: 'exp-three-projects',
    zoneId: 'construction',
    isExperiment: true,
    icon: '🎡',
    labelId: 'Bangun 3 Proyek Kota',
    labelEn: '3 City Landmarks',
    factId: 'Setiap proyek kota butuh pembongkaran, perataan lahan, lalu perakitan landmark!',
    factEn: 'Every city landmark takes clearing, leveling, and careful crane assembly!',
    stampColor: '#EC4899',
  },
];

export const ALL_DISCOVERY_STAR_IDS: readonly string[] = DISCOVERY_STARS.map((s) => s.id);

export const DISCOVERY_EXPERIMENTS: readonly DiscoveryStarDef[] = DISCOVERY_STARS.filter(
  (s) => s.isExperiment
);

/**
 * 16 Explorer Wardrobe items:
 * - 4 starter defaults (unlockStars: 0)
 * - 12 milestone unlockables at 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24 stars
 *   matching DISCOVERY_STAR_MILESTONE_COSMETICS in src/core/storage.ts.
 */
export const DISCOVERY_COSMETICS: readonly DiscoveryCosmeticDef[] = [
  // Headwear (1 default + 4 unlockables)
  {
    id: DEFAULT_DISCOVERY_COSMETICS.head,
    slot: 'head',
    unlockStars: 0,
    icon: '🙂',
    labelId: 'Topi Bawaan',
    labelEn: 'Classic Look',
    primaryColor: '#60A5FA',
    secondaryColor: '#FDE68A',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[0], // 'head-astro-star' (2★)
    slot: 'head',
    unlockStars: 2,
    icon: '🌟',
    labelId: 'Bando Bintang Astro',
    labelEn: 'Astro Star Headband',
    primaryColor: '#FACC15',
    secondaryColor: '#38BDF8',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[3], // 'head-gold-hardhat' (8★)
    slot: 'head',
    unlockStars: 8,
    icon: '⛑️',
    labelId: 'Helm Proyek Emas',
    labelEn: 'Golden Hard-Hat',
    primaryColor: '#F59E0B',
    secondaryColor: '#FEF08A',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[6], // 'head-explorer-cap' (14★)
    slot: 'head',
    unlockStars: 14,
    icon: '🧢',
    labelId: 'Topi Penjelajah',
    labelEn: 'Explorer Cap',
    primaryColor: '#14B8A6',
    secondaryColor: '#FDBA74',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[9], // 'head-crown-scientist' (20★)
    slot: 'head',
    unlockStars: 20,
    icon: '👑',
    labelId: 'Mahkota Ilmuwan',
    labelEn: 'Scientist Crown',
    primaryColor: '#FBBF24',
    secondaryColor: '#A855F7',
  },

  // Outfits (1 default + 3 unlockables)
  {
    id: DEFAULT_DISCOVERY_COSMETICS.outfit,
    slot: 'outfit',
    unlockStars: 0,
    icon: '👕',
    labelId: 'Seragam Zona',
    labelEn: 'Zone Outfit',
    primaryColor: '#60A5FA',
    secondaryColor: '#FFFFFF',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[1], // 'outfit-rainbow-lab' (4★)
    slot: 'outfit',
    unlockStars: 4,
    icon: '🥼',
    labelId: 'Jas Lab Pelangi',
    labelEn: 'Rainbow Lab Coat',
    primaryColor: '#FF6B8B',
    secondaryColor: '#38BDF8',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[4], // 'outfit-galaxy-suit' (10★)
    slot: 'outfit',
    unlockStars: 10,
    icon: '👩‍🚀',
    labelId: 'Kostum Galaksi',
    labelEn: 'Galaxy Suit',
    primaryColor: '#6366F1',
    secondaryColor: '#22D3EE',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[8], // 'outfit-neon-vest' (18★)
    slot: 'outfit',
    unlockStars: 18,
    icon: '🦺',
    labelId: 'Rompi Neon Sains',
    labelEn: 'Neon Explorer Vest',
    primaryColor: '#84CC16',
    secondaryColor: '#FB923C',
  },

  // Mini-Bot Buddies (1 default + 3 unlockables)
  {
    id: DEFAULT_DISCOVERY_COSMETICS.buddy,
    slot: 'buddy',
    unlockStars: 0,
    icon: '🤖',
    labelId: 'Mini-Bot Biru',
    labelEn: 'Sky Mini-Bot',
    primaryColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[2], // 'buddy-mint-bot' (6★)
    slot: 'buddy',
    unlockStars: 6,
    icon: '💚',
    labelId: 'Mini-Bot Mint',
    labelEn: 'Mint Mini-Bot',
    primaryColor: '#34D399',
    secondaryColor: '#D1FAE5',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[7], // 'buddy-sunny-bot' (16★)
    slot: 'buddy',
    unlockStars: 16,
    icon: '🌞',
    labelId: 'Mini-Bot Mentari',
    labelEn: 'Sunny Mini-Bot',
    primaryColor: '#FBBF24',
    secondaryColor: '#FEF3C7',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[11], // 'buddy-star-bot' (24★)
    slot: 'buddy',
    unlockStars: 24,
    icon: '✨',
    labelId: 'Mini-Bot Bintang',
    labelEn: 'Starry Mini-Bot',
    primaryColor: '#A855F7',
    secondaryColor: '#FDE047',
  },

  // Construction Vehicle Paints (1 default + 2 unlockables)
  {
    id: DEFAULT_DISCOVERY_COSMETICS.vehiclePaint,
    slot: 'vehiclePaint',
    unlockStars: 0,
    icon: '🚧',
    labelId: 'Cat Kuning Proyek',
    labelEn: 'Classic Yellow Paint',
    primaryColor: '#FFB703',
    secondaryColor: '#334155',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[5], // 'paint-firetruck' (12★)
    slot: 'vehiclePaint',
    unlockStars: 12,
    icon: '🚒',
    labelId: 'Cat Merah Pemadam',
    labelEn: 'Firetruck Red Paint',
    primaryColor: '#EF4444',
    secondaryColor: '#FACC15',
  },
  {
    id: DISCOVERY_STAR_MILESTONE_COSMETICS[10], // 'paint-galaxy' (22★)
    slot: 'vehiclePaint',
    unlockStars: 22,
    icon: '🌌',
    labelId: 'Cat Galaksi Ungu',
    labelEn: 'Galaxy Violet Paint',
    primaryColor: '#7C3AED',
    secondaryColor: '#38BDF8',
  },
];

export const ALL_DISCOVERY_COSMETIC_IDS: readonly string[] = DISCOVERY_COSMETICS.map((c) => c.id);

const VEHICLE_PAINT_PALETTES: Record<string, DiscoveryVehiclePaintPalette> = {
  'default-paint': {
    id: 'default-paint',
    primary: 0xffb703,
    secondary: 0x334155,
    accent: 0xff6b35,
    trim: 0xf8fafc,
  },
  'paint-firetruck': {
    id: 'paint-firetruck',
    primary: 0xef4444,
    secondary: 0x1e293b,
    accent: 0xfacc15,
    trim: 0xffffff,
  },
  'paint-galaxy': {
    id: 'paint-galaxy',
    primary: 0x7c3aed,
    secondary: 0x1e1b4b,
    accent: 0x38bdf8,
    trim: 0xfde047,
  },
};

export function getZoneById(zoneId: DiscoveryZoneId): DiscoveryZoneDef {
  return DISCOVERY_ZONES.find((z) => z.id === zoneId) ?? DISCOVERY_ZONES[0];
}

export function getStarById(starId: string): DiscoveryStarDef | undefined {
  return DISCOVERY_STARS.find((s) => s.id === starId);
}

export function getZoneStars(zoneId: DiscoveryZoneId): DiscoveryStarDef[] {
  return DISCOVERY_STARS.filter((s) => s.zoneId === zoneId);
}

export function getCosmeticById(cosmeticId: string): DiscoveryCosmeticDef | undefined {
  return DISCOVERY_COSMETICS.find((c) => c.id === cosmeticId);
}

export function getVehiclePaintPalette(paintId: string): DiscoveryVehiclePaintPalette {
  return VEHICLE_PAINT_PALETTES[paintId] ?? VEHICLE_PAINT_PALETTES['default-paint'];
}

export function getLocalizedLabel(lang: DiscoveryLabelLang, idText: string, enText: string): string {
  if (lang === 'off') return '';
  return lang === 'en' ? enText : idText;
}
