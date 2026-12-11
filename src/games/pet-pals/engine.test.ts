import { describe, expect, it } from 'vitest';
import {
  ALL_PET_ACCESSORY_IDS,
  formatPetLabel,
  getFoodSpec,
  PET_PALS_ACCESSORIES,
  PET_PALS_FOODS,
  PET_PALS_PETS,
  PET_PALS_TOOLS,
} from './catalog';
import { PetPalsEngine } from './engine';
import type { PetEngineEvent } from './types';

describe('PetPalsEngine', () => {
  it('defines 6 handcrafted pets (Mochi & Bobo starter), 14 foods, 16 accessories, and optional ID/EN labels', () => {
    expect(PET_PALS_PETS.length).toBe(6);
    expect(PET_PALS_PETS.filter((p) => p.unlockAtStars === 0).map((p) => p.id)).toEqual([
      'mochi',
      'bobo',
    ]);
    expect(PET_PALS_FOODS.length).toBe(14);
    expect(PET_PALS_ACCESSORIES.length).toBe(16);
    expect(ALL_PET_ACCESSORY_IDS.length).toBe(16);
    expect(PET_PALS_TOOLS.length).toBeGreaterThanOrEqual(14);

    // Icon-only by default returns empty label string; ID/EN return localized strings
    const carrot = getFoodSpec('carrot');
    expect(formatPetLabel(carrot.label, 'off')).toBe('');
    expect(formatPetLabel(carrot.label, 'id')).toBe('Wortel');
    expect(formatPetLabel(carrot.label, 'en')).toBe('Carrot');
  });

  it('completes the Bath & Fluff sequence (dirt -> wet -> soap + sneeze -> rinse -> dry -> fluffy) and awards a care heart', () => {
    const engine = new PetPalsEngine('mochi', { hat: null, face: null, neck: null }, 'off', 7);
    const events: PetEngineEvent[] = [];

    expect(engine.state.station).toBe('bath');
    expect(engine.getSuggestedTool()).toBe('hand');

    // 1. Clean all dirt/leaves/twigs with hand tool
    for (const spot of engine.state.dirtSpots) {
      const sx = engine.state.petX + spot.ox;
      const sy = engine.state.petY + spot.oy;
      for (let i = 0; i < 4; i++) {
        engine.handlePointerDown(sx, sy, events);
      }
    }
    expect(engine.state.dirtSpots.every((d) => d.progress >= 1)).toBe(true);
    expect(engine.getSuggestedTool()).toBe('shower');

    // 2. Spray with shower to wet fur
    engine.setBathTool('shower');
    for (let i = 0; i < 6; i++) {
      engine.handlePointerDown(engine.state.petX, engine.state.petY, events);
    }
    expect(engine.state.wetness).toBeGreaterThan(0.55);
    expect(engine.getSuggestedTool()).toBe('soap');

    // 3. Scrub with soap -> stacks foam AND rubbing near nose triggers cute sneeze easter egg!
    engine.setBathTool('soap');
    engine.handlePointerDown(engine.state.petX, engine.state.petY - 22, events);
    expect(events.some((e) => e.type === 'pet_voice' && e.mood === 'sneeze')).toBe(true);
    for (let i = 0; i < 8; i++) {
      engine.handlePointerDown(engine.state.petX + (i - 4) * 12, engine.state.petY + 10, events);
    }
    expect(engine.state.bathHasBeenSoaped).toBe(true);
    expect(engine.state.soapBubbles.length).toBeGreaterThanOrEqual(6);
    expect(engine.getSuggestedTool()).toBe('shower');

    // 4. Rinse soap bubbles with shower
    engine.setBathTool('shower');
    for (let pass = 0; pass < 4; pass++) {
      for (const fb of [...engine.state.soapBubbles]) {
        engine.handlePointerDown(engine.state.petX + fb.ox, engine.state.petY + fb.oy, events);
      }
    }
    expect(engine.state.soapBubbles.length).toBe(0);
    expect(engine.getSuggestedTool()).toBe('towel');

    // 5. Dry with towel & fluff with hairdryer
    engine.setBathTool('towel');
    for (let i = 0; i < 6; i++) {
      engine.handlePointerDown(engine.state.petX, engine.state.petY, events);
    }
    engine.setBathTool('dryer');
    for (let i = 0; i < 6; i++) {
      engine.handlePointerDown(engine.state.petX, engine.state.petY, events);
    }

    expect(engine.state.bathDone).toBe(true);
    expect(engine.state.fluffiness).toBe(1);
    expect(engine.state.careHearts).toBe(1);
    expect(events.some((e) => e.type === 'station_complete' && e.station === 'bath')).toBe(true);
  });

  it('packs & feeds Healthy Bento with counting requests and triggers sticky-teeth link when sweets are eaten', () => {
    const engine = new PetPalsEngine('bobo', { hat: null, face: null, neck: null }, 'id', 11);
    const events: PetEngineEvent[] = [];

    engine.setStation('bento');
    expect(engine.state.bentoRequest.length).toBeGreaterThanOrEqual(2);

    // Pack 3 healthy foods + 1 cheeky sweet donut
    expect(engine.addFoodToBento('onigiri', events)).toBe(true);
    expect(engine.addFoodToBento('broccoli', events)).toBe(true);
    expect(engine.addFoodToBento('milk', events)).toBe(true);
    expect(engine.addFoodToBento('donut', events)).toBe(true);
    expect(engine.state.bentoPhase).toBe('feeding');
    expect(engine.state.bentoHadSweet).toBe(true);

    // Feed all 4 bites
    for (let i = 0; i < 4; i++) {
      expect(engine.feedNextBentoBite(events)).toBe(true);
    }

    expect(engine.state.bentoDone).toBe(true);
    expect(engine.state.bentoPhase).toBe('full');
    expect(engine.state.stickyTeeth).toBe(true);
    expect(engine.state.needs.care).toBe(true);
    expect(events.some((e) => e.type === 'sticky_teeth')).toBe(true);
    expect(events.some((e) => e.type === 'station_complete' && e.station === 'bento')).toBe(true);
  });

  it('brushes away sugar-bugs in Sparkle Care (clearing stickyTeeth), heals ouchie, and triggers full 3-heart care cycle celebration', () => {
    const engine = new PetPalsEngine('dodo', { hat: null, face: null, neck: null }, 'en', 21);
    const events: PetEngineEvent[] = [];

    // Station 1: Bento with sweet -> 1 care heart + stickyTeeth
    engine.setStation('bento');
    engine.addFoodToBento('toast', events);
    engine.addFoodToBento('egg', events);
    engine.addFoodToBento('banana', events);
    engine.addFoodToBento('candy', events);
    for (let i = 0; i < 4; i++) engine.feedNextBentoBite(events);
    expect(engine.state.careHearts).toBe(1);
    expect(engine.state.stickyTeeth).toBe(true);

    // Station 2: Sparkle Smile & Gentle Care -> clears stickyTeeth -> 2 care hearts
    engine.setStation('care');
    engine.setCareTool('toothbrush');
    for (const bug of engine.state.toothBugs) {
      for (let i = 0; i < 4; i++) {
        engine.handlePointerDown(engine.state.petX + bug.ox, engine.state.petY + bug.oy, events);
      }
    }
    expect(engine.state.stickyTeeth).toBe(false);

    engine.setCareTool('cloth');
    for (const sm of engine.state.cheekSmudges) {
      for (let i = 0; i < 4; i++) {
        engine.handlePointerDown(engine.state.petX + sm.ox, engine.state.petY + sm.oy, events);
      }
    }

    engine.setCareTool('bandaid');
    engine.handlePointerDown(engine.state.petX + 66, engine.state.petY - 46, events);
    expect(engine.state.ouchieHealed).toBe(true);
    expect(engine.state.careDone).toBe(true);
    expect(engine.state.careHearts).toBe(2);

    // Station 3: Play & Nap -> bounce ball + dim lamp cuddle -> 3 care hearts -> Cycle Celebration!
    engine.setStation('play');
    engine.setPlayTool('ball', events);
    engine.handlePointerDown(320, 260, events);
    expect(engine.state.playBall.active).toBe(true);
    engine.step(0.04, events);

    engine.setPlayTool('lamp', events);
    expect(engine.state.lampDimmed).toBe(true);
    for (let i = 0; i < 10; i++) {
      engine.handlePointerDown(engine.state.petX, engine.state.petY, events);
    }

    expect(engine.state.playDone).toBe(true);
    expect(engine.state.careHearts).toBe(3);
    expect(events.some((e) => e.type === 'care_cycle_complete' && e.petId === 'dodo')).toBe(true);

    // Fresh cycle resets hearts cleanly for endless replay
    engine.startFreshCycleAfterCelebration();
    expect(engine.state.careHearts).toBe(0);
    expect(engine.state.bathDone).toBe(false);
  });
});
