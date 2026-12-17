export type SolarSystemMode = 'planets' | 'earth-lab';

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export type EarthSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export type MoonMajorPhaseBucket = 'new' | 'crescent' | 'quarter' | 'full';
export type MoonPhaseBucket = MoonMajorPhaseBucket | 'gibbous';

export interface PlanetDef {
  id: PlanetId;
  order: number;
  icon: string;
  labelId: string;
  labelEn: string;
  traitId: string;
  traitEn: string;
  orbitRadius: number;
  visualRadius: number;
  orbitSpeed: number;
  colorHex: number;
  accentCss: string;
  hasRing: boolean;
  ringTiltRad: number;
  initialAngle: number;
}

export const SOLAR_STAR_IDS = {
  planets: 'solar-planets',
  dayNight: 'solar-day-night',
  seasons: 'solar-seasons',
  moonPhases: 'exp-moon-phases',
  solarEclipse: 'exp-solar-eclipse',
  planetSecrets: 'exp-planet-secrets',
} as const;

export const ECLIPSE_TOLERANCE_STANDARD = 0.24;
export const ECLIPSE_TOLERANCE_TODDLER = 0.34;
export const DAY_NIGHT_ROTATION_THRESHOLD_RAD = Math.PI;

export const SOLAR_PLANETS: readonly PlanetDef[] = [
  {
    id: 'mercury',
    order: 0,
    icon: '🪨',
    labelId: 'Merkurius',
    labelEn: 'Mercury',
    traitId: 'Planet terkecil penuh kawah yang paling dekat dengan Matahari!',
    traitEn: 'Tiny cratered planet closest to the glowing Sun!',
    orbitRadius: 2.55,
    visualRadius: 0.24,
    orbitSpeed: 1.05,
    colorHex: 0xa8a29e,
    accentCss: '#A8A29E',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 0.4,
  },
  {
    id: 'venus',
    order: 1,
    icon: '🟡',
    labelId: 'Venus',
    labelEn: 'Venus',
    traitId: 'Diselimuti awan emas tebal yang berkilau paling terang!',
    traitEn: 'Wrapped in thick golden clouds that shine super bright!',
    orbitRadius: 3.35,
    visualRadius: 0.36,
    orbitSpeed: 0.78,
    colorHex: 0xfbbf24,
    accentCss: '#FBBF24',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 1.75,
  },
  {
    id: 'earth',
    order: 2,
    icon: '🌍',
    labelId: 'Bumi',
    labelEn: 'Earth',
    traitId: 'Rumah kita dengan lautan biru, benua hijau, dan awan putih!',
    traitEn: 'Our blue-and-green home planet with oceans and clouds!',
    orbitRadius: 4.25,
    visualRadius: 0.4,
    orbitSpeed: 0.6,
    colorHex: 0x38bdf8,
    accentCss: '#38BDF8',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 3.05,
  },
  {
    id: 'mars',
    order: 3,
    icon: '🔴',
    labelId: 'Mars',
    labelEn: 'Mars',
    traitId: 'Planet merah berdebu dengan ngarai panjang dan gunung tinggi!',
    traitEn: 'Dusty red planet with giant canyons and towering volcanoes!',
    orbitRadius: 5.15,
    visualRadius: 0.31,
    orbitSpeed: 0.48,
    colorHex: 0xef4444,
    accentCss: '#EF4444',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 4.35,
  },
  {
    id: 'jupiter',
    order: 4,
    icon: '🟠',
    labelId: 'Jupiter',
    labelEn: 'Jupiter',
    traitId: 'Planet raksasa terbesar dengan badai Bintik Merah!',
    traitEn: 'Biggest giant planet with a swirling Great Red Spot storm!',
    orbitRadius: 6.45,
    visualRadius: 0.76,
    orbitSpeed: 0.3,
    colorHex: 0xfb923c,
    accentCss: '#FB923C',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 0.95,
  },
  {
    id: 'saturn',
    order: 5,
    icon: '🪐',
    labelId: 'Saturnus',
    labelEn: 'Saturn',
    traitId: 'Memakai cincin es dan debu berkilau yang sangat megah!',
    traitEn: 'Wears magnificent shimmering rings made of ice and dust!',
    orbitRadius: 8.4,
    visualRadius: 0.64,
    orbitSpeed: 0.22,
    colorHex: 0xfde047,
    accentCss: '#EAB308',
    hasRing: true,
    ringTiltRad: 0.4,
    initialAngle: 2.35,
  },
  {
    id: 'uranus',
    order: 6,
    icon: '🩵',
    labelId: 'Uranus',
    labelEn: 'Uranus',
    traitId: 'Raksasa es biru muda yang berputar miring dengan cincin tipis!',
    traitEn: 'Icy pale-cyan giant spinning sideways with a tilted ring!',
    orbitRadius: 10.15,
    visualRadius: 0.48,
    orbitSpeed: 0.16,
    colorHex: 0x22d3ee,
    accentCss: '#22D3EE',
    hasRing: true,
    ringTiltRad: 1.35,
    initialAngle: 3.85,
  },
  {
    id: 'neptune',
    order: 7,
    icon: '🔵',
    labelId: 'Neptunus',
    labelEn: 'Neptune',
    traitId: 'Planet biru paling jauh dengan angin badai super kencang!',
    traitEn: 'Deep azure outer world swept by supersonic stormy winds!',
    orbitRadius: 11.55,
    visualRadius: 0.46,
    orbitSpeed: 0.12,
    colorHex: 0x3b82f6,
    accentCss: '#3B82F6',
    hasRing: false,
    ringTiltRad: 0,
    initialAngle: 5.35,
  },
];

export const SEASON_ORDER: readonly EarthSeason[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_INFO: Record<
  EarthSeason,
  { icon: string; labelId: string; labelEn: string; order: number; accent: string }
> = {
  spring: {
    icon: '🌸',
    labelId: 'Musim Semi',
    labelEn: 'Spring',
    order: 0,
    accent: '#F472B6',
  },
  summer: {
    icon: '☀️',
    labelId: 'Musim Panas',
    labelEn: 'Summer',
    order: 1,
    accent: '#F59E0B',
  },
  autumn: {
    icon: '🍂',
    labelId: 'Musim Gugur',
    labelEn: 'Autumn',
    order: 2,
    accent: '#EA580C',
  },
  winter: {
    icon: '❄️',
    labelId: 'Musim Salju',
    labelEn: 'Winter',
    order: 3,
    accent: '#38BDF8',
  },
};

export interface MoonPhaseInfo {
  phaseIndex: number;
  illumination: number;
  bucket: MoonPhaseBucket;
  majorBucket: MoonMajorPhaseBucket | null;
  labelId: string;
  labelEn: string;
}

export interface PlacePlanetResult {
  placed: boolean;
  reason?: 'unknown-planet' | 'already-placed' | 'wrong-slot' | 'needs-slot';
  slotIndex?: number;
  newlyAwardedStars: string[];
}

export interface InspectPlanetResult {
  inspected: boolean;
  reason?: 'unknown-planet' | 'not-placed';
  newlyAwardedStars: string[];
}

export interface SolarSystemSnapshot {
  mode: SolarSystemMode;
  placedPlanets: PlanetId[];
  inspectedPlanets: PlanetId[];
  selectedPlanetId: PlanetId | null;
  earthRotationAngle: number;
  cumulativeEarthRotationRad: number;
  earthOrbitAngle: number;
  currentSeason: EarthSeason;
  visitedSeasons: EarthSeason[];
  moonOrbitAngle: number;
  moonPhase: MoonPhaseInfo;
  visitedMoonPhases: MoonMajorPhaseBucket[];
  isSolarEclipse: boolean;
  earnedStars: string[];
}

const TAU = Math.PI * 2;

export function normalizeAngle(angleRad: number): number {
  const mod = angleRad % TAU;
  return mod < 0 ? mod + TAU : mod;
}

export function getPlanetById(planetId: string): PlanetDef | undefined {
  return SOLAR_PLANETS.find((p) => p.id === planetId);
}

export function getSeasonProgressFromOrbitAngle(orbitAngleRad: number): number {
  return normalizeAngle(orbitAngleRad) / TAU;
}

export function getSeasonFromOrbitAngle(orbitAngleRad: number): EarthSeason {
  const p = getSeasonProgressFromOrbitAngle(orbitAngleRad);
  if (p >= 0.75) return 'winter';
  if (p >= 0.5) return 'autumn';
  if (p >= 0.25) return 'summer';
  return 'spring';
}

export function getOrbitAngleForSeason(season: EarthSeason): number {
  const idx = SEASON_ORDER.indexOf(season);
  const safeIdx = idx >= 0 ? idx : 0;
  return (safeIdx + 0.5) * (Math.PI * 0.5);
}

export function getNextSeason(season: EarthSeason): EarthSeason {
  const idx = SEASON_ORDER.indexOf(season);
  return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
}

/**
 * Moon illumination [0..1] where moonOrbitAngle = 0 is directly between Sun and Earth
 * (New Moon / Solar Eclipse alignment) and moonOrbitAngle = PI is Full Moon.
 */
export function getMoonIllumination(moonOrbitAngleRad: number): number {
  const raw = (1 - Math.cos(moonOrbitAngleRad)) * 0.5;
  return Math.max(0, Math.min(1, raw));
}

export function getMoonPhaseInfo(moonOrbitAngleRad: number): MoonPhaseInfo {
  const ang = normalizeAngle(moonOrbitAngleRad);
  const illumination = getMoonIllumination(ang);
  const eighth = Math.PI / 8;

  if (ang < eighth || ang >= 15 * eighth) {
    return {
      phaseIndex: 0,
      illumination,
      bucket: 'new',
      majorBucket: 'new',
      labelId: 'Bulan Baru',
      labelEn: 'New Moon',
    };
  }
  if (ang < 3 * eighth) {
    return {
      phaseIndex: 1,
      illumination,
      bucket: 'crescent',
      majorBucket: 'crescent',
      labelId: 'Sabit Muda',
      labelEn: 'Waxing Crescent',
    };
  }
  if (ang < 5 * eighth) {
    return {
      phaseIndex: 2,
      illumination,
      bucket: 'quarter',
      majorBucket: 'quarter',
      labelId: 'Bulan Separuh',
      labelEn: 'First Quarter',
    };
  }
  if (ang < 7 * eighth) {
    return {
      phaseIndex: 3,
      illumination,
      bucket: 'gibbous',
      majorBucket: null,
      labelId: 'Bulan Cembung',
      labelEn: 'Waxing Gibbous',
    };
  }
  if (ang < 9 * eighth) {
    return {
      phaseIndex: 4,
      illumination,
      bucket: 'full',
      majorBucket: 'full',
      labelId: 'Bulan Purnama',
      labelEn: 'Full Moon',
    };
  }
  if (ang < 11 * eighth) {
    return {
      phaseIndex: 5,
      illumination,
      bucket: 'gibbous',
      majorBucket: null,
      labelId: 'Cembung Tua',
      labelEn: 'Waning Gibbous',
    };
  }
  if (ang < 13 * eighth) {
    return {
      phaseIndex: 6,
      illumination,
      bucket: 'quarter',
      majorBucket: 'quarter',
      labelId: 'Separuh Akhir',
      labelEn: 'Last Quarter',
    };
  }
  return {
    phaseIndex: 7,
    illumination,
    bucket: 'crescent',
    majorBucket: 'crescent',
    labelId: 'Sabit Tua',
    labelEn: 'Waning Crescent',
  };
}

export function isMoonInSolarEclipse(moonOrbitAngleRad: number, toddlerAssist: boolean): boolean {
  const ang = normalizeAngle(moonOrbitAngleRad);
  const angularDist = Math.min(ang, TAU - ang);
  const tolerance = toddlerAssist ? ECLIPSE_TOLERANCE_TODDLER : ECLIPSE_TOLERANCE_STANDARD;
  return angularDist <= tolerance;
}

export interface CreateSolarSystemLogicOptions {
  initialEarnedStarIds?: readonly string[];
  initialMode?: SolarSystemMode;
  toddlerAssist?: boolean;
}

export class SolarSystemLogic {
  private mode: SolarSystemMode;
  private readonly placedPlanets = new Set<PlanetId>();
  private readonly inspectedPlanets = new Set<PlanetId>();
  private selectedPlanetId: PlanetId | null = null;

  private earthRotationAngle = 0;
  private cumulativeEarthRotationRad = 0;
  private earthOrbitAngle = Math.PI * 0.25; // Starts clearly in Spring
  private readonly visitedSeasons = new Set<EarthSeason>();

  private moonOrbitAngle = Math.PI * 0.25; // Starts at Waxing Crescent (not immediately eclipsing)
  private readonly visitedMoonPhases = new Set<MoonMajorPhaseBucket>();
  private isSolarEclipse = false;

  private readonly earnedStars = new Set<string>();

  constructor(options: CreateSolarSystemLogicOptions = {}) {
    this.mode = options.initialMode ?? 'planets';
    if (options.initialEarnedStarIds) {
      for (const starId of options.initialEarnedStarIds) {
        this.earnedStars.add(starId);
      }
    }
    this.isSolarEclipse = isMoonInSolarEclipse(
      this.moonOrbitAngle,
      options.toddlerAssist ?? true
    );
    if (this.mode === 'earth-lab') {
      this.recordCurrentLabObservations(options.toddlerAssist ?? true);
    }
  }

  private awardStarIfNew(starId: string, out: string[]): void {
    if (!this.earnedStars.has(starId)) {
      this.earnedStars.add(starId);
      out.push(starId);
    }
  }

  private recordCurrentLabObservations(toddlerAssist: boolean): string[] {
    const newlyAwarded: string[] = [];

    const season = getSeasonFromOrbitAngle(this.earthOrbitAngle);
    this.visitedSeasons.add(season);
    if (this.visitedSeasons.size >= 4) {
      this.awardStarIfNew(SOLAR_STAR_IDS.seasons, newlyAwarded);
    }

    const phase = getMoonPhaseInfo(this.moonOrbitAngle);
    if (phase.majorBucket) {
      this.visitedMoonPhases.add(phase.majorBucket);
      if (this.visitedMoonPhases.size >= 4) {
        this.awardStarIfNew(SOLAR_STAR_IDS.moonPhases, newlyAwarded);
      }
    }

    this.isSolarEclipse = isMoonInSolarEclipse(this.moonOrbitAngle, toddlerAssist);
    if (this.isSolarEclipse) {
      this.awardStarIfNew(SOLAR_STAR_IDS.solarEclipse, newlyAwarded);
    }

    return newlyAwarded;
  }

  setMode(mode: SolarSystemMode, toddlerAssist = true): string[] {
    this.mode = mode;
    if (mode === 'earth-lab') {
      return this.recordCurrentLabObservations(toddlerAssist);
    }
    return [];
  }

  selectPlanet(planetId: PlanetId | null): void {
    if (planetId === null) {
      this.selectedPlanetId = null;
      return;
    }
    if (this.placedPlanets.has(planetId)) {
      this.selectedPlanetId = null;
      return;
    }
    this.selectedPlanetId = planetId;
  }

  placePlanet(
    planetId: PlanetId,
    targetSlotIndex?: number,
    toddlerAssist = true
  ): PlacePlanetResult {
    const planet = getPlanetById(planetId);
    if (!planet) {
      return { placed: false, reason: 'unknown-planet', newlyAwardedStars: [] };
    }
    if (this.placedPlanets.has(planetId)) {
      return { placed: false, reason: 'already-placed', newlyAwardedStars: [] };
    }

    if (targetSlotIndex === undefined) {
      if (!toddlerAssist) {
        return { placed: false, reason: 'needs-slot', newlyAwardedStars: [] };
      }
    } else if (targetSlotIndex !== planet.order) {
      return { placed: false, reason: 'wrong-slot', newlyAwardedStars: [] };
    }

    this.placedPlanets.add(planetId);
    if (this.selectedPlanetId === planetId) {
      this.selectedPlanetId = null;
    }

    const newlyAwardedStars: string[] = [];
    if (this.placedPlanets.size >= SOLAR_PLANETS.length) {
      this.awardStarIfNew(SOLAR_STAR_IDS.planets, newlyAwardedStars);
    }

    return {
      placed: true,
      slotIndex: planet.order,
      newlyAwardedStars,
    };
  }

  inspectPlanet(planetId: PlanetId): InspectPlanetResult {
    const planet = getPlanetById(planetId);
    if (!planet) {
      return { inspected: false, reason: 'unknown-planet', newlyAwardedStars: [] };
    }
    if (!this.placedPlanets.has(planetId)) {
      return { inspected: false, reason: 'not-placed', newlyAwardedStars: [] };
    }

    this.inspectedPlanets.add(planetId);
    const newlyAwardedStars: string[] = [];
    if (this.inspectedPlanets.size >= SOLAR_PLANETS.length) {
      this.awardStarIfNew(SOLAR_STAR_IDS.planetSecrets, newlyAwardedStars);
    }

    return { inspected: true, newlyAwardedStars };
  }

  resetPlanets(): void {
    this.placedPlanets.clear();
    this.inspectedPlanets.clear();
    this.selectedPlanetId = null;
  }

  rotateEarth(deltaRad: number): {
    earthRotationAngle: number;
    cumulativeEarthRotationRad: number;
    newlyAwardedStars: string[];
  } {
    if (!Number.isFinite(deltaRad)) {
      return {
        earthRotationAngle: this.earthRotationAngle,
        cumulativeEarthRotationRad: this.cumulativeEarthRotationRad,
        newlyAwardedStars: [],
      };
    }

    this.earthRotationAngle = normalizeAngle(this.earthRotationAngle + deltaRad);
    this.cumulativeEarthRotationRad += Math.abs(deltaRad);

    const newlyAwardedStars: string[] = [];
    if (this.cumulativeEarthRotationRad >= DAY_NIGHT_ROTATION_THRESHOLD_RAD) {
      this.awardStarIfNew(SOLAR_STAR_IDS.dayNight, newlyAwardedStars);
    }

    return {
      earthRotationAngle: this.earthRotationAngle,
      cumulativeEarthRotationRad: this.cumulativeEarthRotationRad,
      newlyAwardedStars,
    };
  }

  setEarthOrbitAngle(angleRad: number): {
    season: EarthSeason;
    earthOrbitAngle: number;
    newlyAwardedStars: string[];
  } {
    if (!Number.isFinite(angleRad)) {
      return {
        season: getSeasonFromOrbitAngle(this.earthOrbitAngle),
        earthOrbitAngle: this.earthOrbitAngle,
        newlyAwardedStars: [],
      };
    }

    this.earthOrbitAngle = normalizeAngle(angleRad);
    const season = getSeasonFromOrbitAngle(this.earthOrbitAngle);
    this.visitedSeasons.add(season);

    const newlyAwardedStars: string[] = [];
    if (this.visitedSeasons.size >= 4) {
      this.awardStarIfNew(SOLAR_STAR_IDS.seasons, newlyAwardedStars);
    }

    return {
      season,
      earthOrbitAngle: this.earthOrbitAngle,
      newlyAwardedStars,
    };
  }

  advanceEarthOrbit(deltaRad: number): {
    season: EarthSeason;
    earthOrbitAngle: number;
    newlyAwardedStars: string[];
  } {
    return this.setEarthOrbitAngle(this.earthOrbitAngle + deltaRad);
  }

  advanceSeason(): {
    season: EarthSeason;
    earthOrbitAngle: number;
    newlyAwardedStars: string[];
  } {
    const current = getSeasonFromOrbitAngle(this.earthOrbitAngle);
    const next = getNextSeason(current);
    return this.setEarthOrbitAngle(getOrbitAngleForSeason(next));
  }

  setMoonOrbitAngle(
    angleRad: number,
    toddlerAssist = true
  ): {
    moonOrbitAngle: number;
    phaseInfo: MoonPhaseInfo;
    isSolarEclipse: boolean;
    newlyAwardedStars: string[];
  } {
    if (!Number.isFinite(angleRad)) {
      return {
        moonOrbitAngle: this.moonOrbitAngle,
        phaseInfo: getMoonPhaseInfo(this.moonOrbitAngle),
        isSolarEclipse: this.isSolarEclipse,
        newlyAwardedStars: [],
      };
    }

    this.moonOrbitAngle = normalizeAngle(angleRad);
    const phaseInfo = getMoonPhaseInfo(this.moonOrbitAngle);
    const newlyAwardedStars: string[] = [];

    if (phaseInfo.majorBucket) {
      this.visitedMoonPhases.add(phaseInfo.majorBucket);
      if (this.visitedMoonPhases.size >= 4) {
        this.awardStarIfNew(SOLAR_STAR_IDS.moonPhases, newlyAwardedStars);
      }
    }

    this.isSolarEclipse = isMoonInSolarEclipse(this.moonOrbitAngle, toddlerAssist);
    if (this.isSolarEclipse) {
      this.awardStarIfNew(SOLAR_STAR_IDS.solarEclipse, newlyAwardedStars);
    }

    return {
      moonOrbitAngle: this.moonOrbitAngle,
      phaseInfo,
      isSolarEclipse: this.isSolarEclipse,
      newlyAwardedStars,
    };
  }

  advanceMoonOrbit(
    deltaRad: number,
    toddlerAssist = true
  ): {
    moonOrbitAngle: number;
    phaseInfo: MoonPhaseInfo;
    isSolarEclipse: boolean;
    newlyAwardedStars: string[];
  } {
    return this.setMoonOrbitAngle(this.moonOrbitAngle + deltaRad, toddlerAssist);
  }

  syncToddlerAssist(toddlerAssist: boolean): {
    isSolarEclipse: boolean;
    newlyAwardedStars: string[];
  } {
    this.isSolarEclipse = isMoonInSolarEclipse(this.moonOrbitAngle, toddlerAssist);
    const newlyAwardedStars: string[] = [];
    if (this.mode === 'earth-lab' && this.isSolarEclipse) {
      this.awardStarIfNew(SOLAR_STAR_IDS.solarEclipse, newlyAwardedStars);
    }
    return {
      isSolarEclipse: this.isSolarEclipse,
      newlyAwardedStars,
    };
  }

  getSnapshot(): SolarSystemSnapshot {
    const placedPlanets = SOLAR_PLANETS.filter((p) => this.placedPlanets.has(p.id)).map(
      (p) => p.id
    );
    const inspectedPlanets = SOLAR_PLANETS.filter((p) => this.inspectedPlanets.has(p.id)).map(
      (p) => p.id
    );
    return {
      mode: this.mode,
      placedPlanets,
      inspectedPlanets,
      selectedPlanetId: this.selectedPlanetId,
      earthRotationAngle: this.earthRotationAngle,
      cumulativeEarthRotationRad: this.cumulativeEarthRotationRad,
      earthOrbitAngle: this.earthOrbitAngle,
      currentSeason: getSeasonFromOrbitAngle(this.earthOrbitAngle),
      visitedSeasons: Array.from(this.visitedSeasons),
      moonOrbitAngle: this.moonOrbitAngle,
      moonPhase: getMoonPhaseInfo(this.moonOrbitAngle),
      visitedMoonPhases: Array.from(this.visitedMoonPhases),
      isSolarEclipse: this.isSolarEclipse,
      earnedStars: Array.from(this.earnedStars),
    };
  }
}

export function createSolarSystemLogic(
  options: CreateSolarSystemLogicOptions = {}
): SolarSystemLogic {
  return new SolarSystemLogic(options);
}
