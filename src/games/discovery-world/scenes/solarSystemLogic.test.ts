import { describe, expect, it } from 'vitest';
import { DISCOVERY_STARS } from '../catalog';
import {
  createSolarSystemLogic,
  ECLIPSE_TOLERANCE_STANDARD,
  ECLIPSE_TOLERANCE_TODDLER,
  getMoonIllumination,
  getMoonPhaseInfo,
  getPlanetById,
  getSeasonFromOrbitAngle,
  isMoonInSolarEclipse,
  normalizeAngle,
  SOLAR_PLANETS,
  SOLAR_STAR_IDS,
} from './solarSystemLogic';

describe('solarSystemLogic', () => {
  it('defines all 8 planets in exact order with strictly increasing orbits and ring flags', () => {
    expect(SOLAR_PLANETS.map((p) => p.id)).toEqual([
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);

    expect(SOLAR_PLANETS.map((p) => p.labelId)).toEqual([
      'Merkurius',
      'Venus',
      'Bumi',
      'Mars',
      'Jupiter',
      'Saturnus',
      'Uranus',
      'Neptunus',
    ]);

    for (let i = 0; i < SOLAR_PLANETS.length; i++) {
      const planet = SOLAR_PLANETS[i];
      expect(planet.order).toBe(i);
      expect(planet.traitId.length).toBeGreaterThan(8);
      expect(planet.traitEn.length).toBeGreaterThan(8);
      expect(planet.visualRadius).toBeGreaterThan(0);
      expect(planet.orbitSpeed).toBeGreaterThan(0);
      if (i > 0) {
        expect(planet.orbitRadius).toBeGreaterThan(SOLAR_PLANETS[i - 1].orbitRadius);
      }
    }

    expect(getPlanetById('saturn')?.hasRing).toBe(true);
    expect(getPlanetById('uranus')?.hasRing).toBe(true);
    expect(getPlanetById('earth')?.hasRing).toBe(false);
    expect(getPlanetById('jupiter')?.hasRing).toBe(false);
  });

  it('uses exact catalog star IDs for Zone 2 (Solar System)', () => {
    const zone2StarIds = new Set(
      DISCOVERY_STARS.filter((s) => s.zoneId === 'solar-system').map((s) => s.id)
    );
    expect(Object.values(SOLAR_STAR_IDS).sort()).toEqual(Array.from(zone2StarIds).sort());
  });

  it('validates planet placement slots, supports toddler auto-snap, awards solar-planets, and resets cleanly', () => {
    const logic = createSolarSystemLogic();

    // Without toddlerAssist, omitting slot rejects with needs-slot
    const noSlot = logic.placePlanet('mercury', undefined, false);
    expect(noSlot).toEqual({
      placed: false,
      reason: 'needs-slot',
      newlyAwardedStars: [],
    });

    // Wrong explicit slot is rejected even when toddlerAssist is on
    const wrongSlot = logic.placePlanet('earth', 0, true);
    expect(wrongSlot).toEqual({
      placed: false,
      reason: 'wrong-slot',
      newlyAwardedStars: [],
    });

    // Exact explicit slot succeeds when toddlerAssist is false
    const exactEarth = logic.placePlanet('earth', 2, false);
    expect(exactEarth).toEqual({
      placed: true,
      slotIndex: 2,
      newlyAwardedStars: [],
    });

    // Duplicate placement is rejected
    const dupEarth = logic.placePlanet('earth', 2, false);
    expect(dupEarth.placed).toBe(false);
    expect(dupEarth.reason).toBe('already-placed');

    // Auto-match 1-tap from tray when toddlerAssist is true
    const autoMercury = logic.placePlanet('mercury', undefined, true);
    expect(autoMercury).toEqual({
      placed: true,
      slotIndex: 0,
      newlyAwardedStars: [],
    });

    // Place remaining 6 planets
    const remaining = ['venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const;
    for (let i = 0; i < remaining.length; i++) {
      const res = logic.placePlanet(remaining[i], undefined, true);
      expect(res.placed).toBe(true);
      if (i < remaining.length - 1) {
        expect(res.newlyAwardedStars).toEqual([]);
      } else {
        expect(res.newlyAwardedStars).toEqual([SOLAR_STAR_IDS.planets]);
      }
    }

    expect(logic.getSnapshot().placedPlanets).toHaveLength(8);
    expect(logic.getSnapshot().earnedStars).toContain(SOLAR_STAR_IDS.planets);

    // Resetting clears placements and inspections for replay while keeping earned stars
    logic.resetPlanets();
    const afterReset = logic.getSnapshot();
    expect(afterReset.placedPlanets).toEqual([]);
    expect(afterReset.inspectedPlanets).toEqual([]);
    expect(afterReset.earnedStars).toContain(SOLAR_STAR_IDS.planets);

    // Re-arranging all 8 does not duplicate the already-earned star
    for (const p of SOLAR_PLANETS) {
      const r = logic.placePlanet(p.id, p.order, false);
      expect(r.placed).toBe(true);
      expect(r.newlyAwardedStars).toEqual([]);
    }
  });

  it('tracks inspected planets and awards exp-planet-secrets after tapping all 8 placed planets', () => {
    const logic = createSolarSystemLogic();

    // Cannot inspect an unplaced planet
    const unplaced = logic.inspectPlanet('mars');
    expect(unplaced.inspected).toBe(false);
    expect(unplaced.reason).toBe('not-placed');

    for (const p of SOLAR_PLANETS) {
      logic.placePlanet(p.id, undefined, true);
    }

    for (let i = 0; i < SOLAR_PLANETS.length - 1; i++) {
      const res = logic.inspectPlanet(SOLAR_PLANETS[i].id);
      expect(res.inspected).toBe(true);
      expect(res.newlyAwardedStars).toEqual([]);
    }

    // Re-inspecting already inspected planet doesn't trigger early completion
    const repeat = logic.inspectPlanet('mercury');
    expect(repeat.inspected).toBe(true);
    expect(repeat.newlyAwardedStars).toEqual([]);

    // 8th unique planet awards exp-planet-secrets
    const finalInspect = logic.inspectPlanet(SOLAR_PLANETS[7].id);
    expect(finalInspect.inspected).toBe(true);
    expect(finalInspect.newlyAwardedStars).toEqual([SOLAR_STAR_IDS.planetSecrets]);
    expect(logic.getSnapshot().inspectedPlanets).toHaveLength(8);
  });

  it('tracks cumulative Earth spin and awards solar-day-night at >= 180 degrees', () => {
    const logic = createSolarSystemLogic();

    const r1 = logic.rotateEarth(Math.PI * 0.45);
    expect(r1.newlyAwardedStars).toEqual([]);

    // Rotating in the opposite direction still adds cumulative exploration distance
    const r2 = logic.rotateEarth(-Math.PI * 0.45);
    expect(r2.newlyAwardedStars).toEqual([]);
    expect(r2.cumulativeEarthRotationRad).toBeCloseTo(Math.PI * 0.9, 5);
    expect(r2.earthRotationAngle).toBeCloseTo(0, 5);

    const r3 = logic.rotateEarth(Math.PI * 0.15);
    expect(r3.cumulativeEarthRotationRad).toBeGreaterThanOrEqual(Math.PI);
    expect(r3.newlyAwardedStars).toEqual([SOLAR_STAR_IDS.dayNight]);

    // Subsequent rotations don't re-award
    const r4 = logic.rotateEarth(Math.PI);
    expect(r4.newlyAwardedStars).toEqual([]);
  });

  it('maps earthOrbitAngle smoothly to 4 seasons and awards solar-seasons when all 4 visited', () => {
    expect(getSeasonFromOrbitAngle(0.1)).toBe('spring');
    expect(getSeasonFromOrbitAngle(Math.PI * 0.5 + 0.1)).toBe('summer');
    expect(getSeasonFromOrbitAngle(Math.PI + 0.1)).toBe('autumn');
    expect(getSeasonFromOrbitAngle(Math.PI * 1.5 + 0.1)).toBe('winter');
    expect(getSeasonFromOrbitAngle(-0.2)).toBe('winter');
    expect(normalizeAngle(-Math.PI * 0.5)).toBeCloseTo(Math.PI * 1.5, 6);

    const logic = createSolarSystemLogic();
    expect(logic.getSnapshot().visitedSeasons).toEqual([]);

    // Entering earth-lab records initial season ('spring')
    logic.setMode('earth-lab', true);
    expect(logic.getSnapshot().visitedSeasons).toEqual(['spring']);

    const s2 = logic.advanceSeason();
    expect(s2.season).toBe('summer');
    expect(s2.newlyAwardedStars).toEqual([]);

    const s3 = logic.advanceSeason();
    expect(s3.season).toBe('autumn');
    expect(s3.newlyAwardedStars).toEqual([]);

    const s4 = logic.advanceSeason();
    expect(s4.season).toBe('winter');
    expect(s4.newlyAwardedStars).toEqual([SOLAR_STAR_IDS.seasons]);
    expect(logic.getSnapshot().visitedSeasons).toHaveLength(4);
  });

  it('computes moon illumination, phase labels, and awards exp-moon-phases across 4 buckets', () => {
    expect(getMoonIllumination(0)).toBeCloseTo(0, 6);
    expect(getMoonIllumination(Math.PI * 0.5)).toBeCloseTo(0.5, 6);
    expect(getMoonIllumination(Math.PI)).toBeCloseTo(1, 6);
    expect(getMoonIllumination(Math.PI * 1.5)).toBeCloseTo(0.5, 6);

    expect(getMoonPhaseInfo(0)).toMatchObject({
      bucket: 'new',
      labelId: 'Bulan Baru',
      labelEn: 'New Moon',
    });
    expect(getMoonPhaseInfo(Math.PI * 0.25)).toMatchObject({
      bucket: 'crescent',
      labelId: 'Sabit Muda',
      labelEn: 'Waxing Crescent',
    });
    expect(getMoonPhaseInfo(Math.PI * 0.5)).toMatchObject({
      bucket: 'quarter',
      labelId: 'Bulan Separuh',
      labelEn: 'First Quarter',
    });
    expect(getMoonPhaseInfo(Math.PI)).toMatchObject({
      bucket: 'full',
      labelId: 'Bulan Purnama',
      labelEn: 'Full Moon',
    });
    expect(getMoonPhaseInfo(Math.PI * 1.75)).toMatchObject({
      bucket: 'crescent',
      labelId: 'Sabit Tua',
      labelEn: 'Waning Crescent',
    });

    const logic = createSolarSystemLogic();
    const crescent = logic.setMoonOrbitAngle(Math.PI * 0.25, false);
    expect(crescent.phaseInfo.majorBucket).toBe('crescent');
    expect(crescent.newlyAwardedStars).toEqual([]);

    const quarter = logic.setMoonOrbitAngle(Math.PI * 0.5, false);
    expect(quarter.phaseInfo.majorBucket).toBe('quarter');
    expect(quarter.newlyAwardedStars).toEqual([]);

    // Gibbous doesn't complete the 4 major buckets yet
    const gibbous = logic.setMoonOrbitAngle(Math.PI * 0.75, false);
    expect(gibbous.phaseInfo.bucket).toBe('gibbous');
    expect(gibbous.newlyAwardedStars).toEqual([]);

    const full = logic.setMoonOrbitAngle(Math.PI, false);
    expect(full.phaseInfo.majorBucket).toBe('full');
    expect(full.newlyAwardedStars).toEqual([]);

    // New Moon at 0 completes all 4 major phase buckets AND triggers Solar Eclipse
    const newMoon = logic.setMoonOrbitAngle(0, false);
    expect(newMoon.phaseInfo.majorBucket).toBe('new');
    expect(newMoon.isSolarEclipse).toBe(true);
    expect(newMoon.newlyAwardedStars).toContain(SOLAR_STAR_IDS.moonPhases);
    expect(newMoon.newlyAwardedStars).toContain(SOLAR_STAR_IDS.solarEclipse);
  });

  it('detects solar eclipse within standard vs toddlerAssist angular tolerances', () => {
    expect(isMoonInSolarEclipse(0, false)).toBe(true);
    expect(isMoonInSolarEclipse(ECLIPSE_TOLERANCE_STANDARD - 0.01, false)).toBe(true);
    expect(isMoonInSolarEclipse(Math.PI * 2 - 0.2, false)).toBe(true);
    expect(isMoonInSolarEclipse(0.28, false)).toBe(false);
    expect(isMoonInSolarEclipse(0.28, true)).toBe(true);
    expect(isMoonInSolarEclipse(ECLIPSE_TOLERANCE_TODDLER + 0.02, true)).toBe(false);
    expect(isMoonInSolarEclipse(Math.PI, true)).toBe(false);

    const logic = createSolarSystemLogic({
      initialEarnedStarIds: [SOLAR_STAR_IDS.planets],
    });
    expect(logic.getSnapshot().earnedStars).toEqual([SOLAR_STAR_IDS.planets]);

    // Slightly outside standard tolerance, inside toddler tolerance
    const near = logic.setMoonOrbitAngle(0.3, false);
    expect(near.isSolarEclipse).toBe(false);
    expect(near.newlyAwardedStars).not.toContain(SOLAR_STAR_IDS.solarEclipse);

    const withAssist = logic.setMoonOrbitAngle(Math.PI * 2 - 0.3, true);
    expect(withAssist.isSolarEclipse).toBe(true);
    expect(withAssist.newlyAwardedStars).toContain(SOLAR_STAR_IDS.solarEclipse);
  });
});
