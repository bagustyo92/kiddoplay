import { describe, expect, it } from 'vitest';
import { getZoneStars } from '../catalog';
import {
  DONE_HOLD_DURATION,
  getDigestionPathProgress,
  HUMAN_BODY_FOODS,
  HUMAN_BODY_ORGAN_IDS,
  HUMAN_BODY_ORGANS,
  HUMAN_BODY_STAR_IDS,
  HumanBodyLogic,
  IDLE_CUE_THRESHOLD,
} from './humanBodyLogic';

describe('HumanBodyLogic', () => {
  it('defines the 5 organs in anatomical order, 5 foods, and all 6 catalog star IDs', () => {
    expect(HUMAN_BODY_ORGAN_IDS).toEqual([
      'mouth',
      'esophagus',
      'stomach',
      'small-intestine',
      'large-intestine',
    ]);
    expect(HUMAN_BODY_ORGANS.map((o) => o.order)).toEqual([1, 2, 3, 4, 5]);
    expect(HUMAN_BODY_FOODS.map((f) => f.id)).toEqual([
      'broccoli',
      'apple',
      'burger',
      'chicken',
      'milk',
    ]);

    const catalogZoneStars = getZoneStars('human-body').map((s) => s.id);
    expect(Object.values(HUMAN_BODY_STAR_IDS).sort()).toEqual([...catalogZoneStars].sort());
  });

  it('completes the 5-organ puzzle via 1-tap and socket matching, awarding body-puzzle', () => {
    const logic = new HumanBodyLogic();
    expect(logic.state.phase).toBe('puzzle');
    expect(logic.getNextUnplacedOrgan()).toBe('mouth');
    expect(logic.getRemainingOrgans()).toHaveLength(5);

    // Mismatched socket rejects gently without placing
    const mismatch = logic.placeOrgan('stomach', 'mouth');
    expect(mismatch.placed).toBe(false);
    expect(mismatch.events).toEqual([
      { type: 'organ-mismatch', organId: 'stomach', targetId: 'mouth' },
    ]);
    expect(logic.state.placedOrgans).toHaveLength(0);

    // Idle cue activates after IDLE_CUE_THRESHOLD
    logic.tick(IDLE_CUE_THRESHOLD + 0.1);
    expect(logic.isIdleCueActive()).toBe(true);

    // Placing first 4 organs keeps phase in 'puzzle' and resets idle timer
    expect(logic.placeOrgan('stomach', 'stomach').placed).toBe(true);
    expect(logic.isIdleCueActive()).toBe(false);
    expect(logic.getNextUnplacedOrgan()).toBe('mouth');

    // Duplicate placement is ignored
    expect(logic.placeOrgan('stomach').placed).toBe(false);

    expect(logic.placeOrgan('mouth').placed).toBe(true);
    expect(logic.placeOrgan('esophagus').placed).toBe(true);
    expect(logic.placeOrgan('small-intestine').placed).toBe(true);
    expect(logic.state.phase).toBe('puzzle');

    // 5th organ completes puzzle, awards 'body-puzzle', and enters 'digestion'
    const last = logic.placeOrgan('large-intestine', 'large-intestine');
    expect(last.placed).toBe(true);
    expect(logic.state.phase).toBe('digestion');
    expect(logic.state.earnedStarIds).toContain('body-puzzle');
    expect(last.events.some((e) => e.type === 'puzzle-completed')).toBe(true);
    expect(last.events.some((e) => e.type === 'star-earned' && e.starId === 'body-puzzle')).toBe(
      true
    );
  });

  it('supports puzzle reset anytime while preserving stars and jumpToDigestion when already earned', () => {
    const logic = new HumanBodyLogic();
    expect(logic.jumpToDigestion()).toBe(false);

    for (const id of HUMAN_BODY_ORGAN_IDS) {
      logic.placeOrgan(id);
    }
    expect(logic.state.phase).toBe('digestion');

    logic.feedFood('apple');
    expect(logic.isDigesting()).toBe(true);

    const resetEvents = logic.resetPuzzle();
    expect(resetEvents).toEqual([{ type: 'puzzle-reset' }]);
    expect(logic.state.phase).toBe('puzzle');
    expect(logic.state.placedOrgans).toEqual([]);
    expect(logic.state.activeFood).toBeNull();
    expect(logic.state.stage).toBe('idle');
    expect(logic.state.earnedStarIds).toContain('body-puzzle');

    // Since body-puzzle is already earned, returning players can jump straight back to digestion
    expect(logic.jumpToDigestion()).toBe(true);
    expect(logic.state.phase).toBe('digestion');
    expect(logic.state.placedOrgans).toEqual([...HUMAN_BODY_ORGAN_IDS]);
  });

  it('runs full healthy digestion journey across all 5 stages and awards body-healthy, body-journey, exp-broccoli-power', () => {
    const logic = new HumanBodyLogic(['body-puzzle']);
    logic.jumpToDigestion();

    const start = logic.feedFood('broccoli');
    expect(start.started).toBe(true);
    expect(logic.state.stage).toBe('mouth');
    expect(logic.state.avatarMood).toBe('chew');
    expect(getDigestionPathProgress('idle', 0)).toBe(0);

    // Cannot feed another food while actively digesting
    expect(logic.feedFood('burger').started).toBe(false);

    const observedStages = new Set<string>([logic.state.stage]);
    const allEvents = [...start.events];
    let prevPath = 0;

    for (let i = 0; i < 120 && logic.state.stage !== 'done'; i++) {
      const evs = logic.tick(0.1);
      allEvents.push(...evs);
      observedStages.add(logic.state.stage);
      const nextPath = getDigestionPathProgress(logic.state.stage, logic.state.stageProgress);
      expect(nextPath).toBeGreaterThanOrEqual(prevPath);
      prevPath = nextPath;
    }

    expect(logic.state.stage).toBe('done');
    expect(logic.state.avatarMood).toBe('excited');
    expect(prevPath).toBe(1);
    expect(observedStages).toEqual(
      new Set(['mouth', 'esophagus', 'stomach', 'small-intestine', 'large-intestine', 'done'])
    );
    expect(logic.state.earnedStarIds).toEqual(
      expect.arrayContaining(['body-healthy', 'body-journey', 'exp-broccoli-power'])
    );
    expect(allEvents.some((e) => e.type === 'digestion-completed')).toBe(true);

    // Holds 'done' briefly then transitions back to 'idle'
    logic.tick(DONE_HOLD_DURATION + 0.05);
    expect(logic.state.stage).toBe('idle');
    expect(logic.state.activeFood).toBeNull();
  });

  it('requires more stomach churning for greasy foods and awards exp-burger-compare after healthy + greasy digestion', () => {
    const logic = new HumanBodyLogic(['body-puzzle']);
    logic.jumpToDigestion();

    // Digest milk (healthy, fast, should NOT grant exp-broccoli-power)
    logic.feedFood('milk');
    logic.tick(10);
    expect(logic.state.stage).toBe('done');
    expect(logic.state.earnedStarIds).toContain('body-healthy');
    expect(logic.state.earnedStarIds).not.toContain('exp-broccoli-power');
    expect(logic.state.earnedStarIds).not.toContain('exp-burger-compare');

    // Digest burger (greasy, spawns grease bubbles, takes 6 churn taps in stomach)
    logic.feedFood('burger');
    logic.tick(2.8); // through mouth (1.5) + esophagus (1.25) -> into stomach
    expect(logic.state.stage).toBe('stomach');

    const churn1 = logic.churnStomach();
    expect(churn1.some((e) => e.type === 'grease-bubble')).toBe(true);
    expect(logic.state.stage).toBe('stomach');

    // Greasy burger needs 6 taps total (still in stomach after 3 taps!)
    logic.churnStomach();
    logic.churnStomach();
    expect(logic.state.stage).toBe('stomach');

    // Complete remaining stomach churning + intestines
    for (let i = 0; i < 4; i++) {
      logic.churnStomach();
    }
    expect(logic.state.stage).toBe('small-intestine');

    logic.tick(5);
    expect(logic.state.stage).toBe('done');
    expect(logic.state.earnedStarIds).toContain('exp-burger-compare');
  });

  it('triggers eating-while-running upset tummy, slows digestion, and recovers when switching back to sit', () => {
    const logic = new HumanBodyLogic(['body-puzzle']);
    logic.jumpToDigestion();

    // Case 1: feed while already running
    const postureEvs = logic.setPosture('run');
    expect(postureEvs).toEqual([
      { type: 'posture-changed', posture: 'run', isTummyUpset: false },
    ]);

    const feedEvs = logic.feedFood('apple');
    expect(feedEvs.started).toBe(true);
    expect(logic.state.isTummyUpset).toBe(true);
    expect(logic.state.avatarMood).toBe('oops');
    expect(logic.state.earnedStarIds).toContain('exp-eat-running');
    expect(feedEvs.events.some((e) => e.type === 'tummy-upset-bubble')).toBe(true);

    // Digestion is slowed dramatically while running (1.4s mouth takes >9s instead of 1.4s)
    logic.tick(1.5);
    expect(logic.state.stage).toBe('mouth');
    expect(logic.state.stageProgress).toBeLessThan(0.25);

    // Switching back to 'sit' calms the tummy and restores fast digestion
    const calmEvs = logic.setPosture('sit');
    expect(logic.state.isTummyUpset).toBe(false);
    expect(logic.state.avatarMood).toBe('chew');
    expect(calmEvs).toEqual([
      { type: 'posture-changed', posture: 'sit', isTummyUpset: false },
    ]);

    // Finishes apple journey after calming, but was upset earlier so exp-broccoli-power stays locked until a calm feed
    logic.tick(10);
    expect(logic.state.stage).toBe('done');
    expect(logic.state.earnedStarIds).not.toContain('exp-broccoli-power');

    // Fresh calm apple feed earns exp-broccoli-power
    logic.feedFood('apple');
    logic.tick(10);
    expect(logic.state.earnedStarIds).toContain('exp-broccoli-power');
  });

  it('triggers exp-eat-running if toggled to run while food is already in stomach', () => {
    const logic = new HumanBodyLogic(['body-puzzle']);
    logic.jumpToDigestion();

    logic.feedFood('chicken');
    logic.tick(3.0); // past mouth (1.5) and esophagus (1.3) -> into stomach
    expect(logic.state.stage).toBe('stomach');
    expect(logic.state.isTummyUpset).toBe(false);

    const toggleEvs = logic.togglePosture();
    expect(logic.state.posture).toBe('run');
    expect(logic.state.isTummyUpset).toBe(true);
    expect(logic.state.avatarMood).toBe('oops');
    expect(logic.state.earnedStarIds).toContain('exp-eat-running');
    expect(toggleEvs.some((e) => e.type === 'tummy-upset-bubble')).toBe(true);

    // Stomach churning while upset emits upset bubble and advances very little
    const upsetChurn = logic.churnStomach();
    expect(upsetChurn.some((e) => e.type === 'tummy-upset-bubble')).toBe(true);
    expect(logic.state.stage).toBe('stomach');
  });

  it('handles organ selection, ignores selecting placed organs, and earns all 6 stars idempotently', () => {
    const logic = new HumanBodyLogic();

    expect(logic.selectOrgan('stomach')).toEqual([
      { type: 'organ-selected', organId: 'stomach' },
    ]);
    expect(logic.state.selectedOrgan).toBe('stomach');

    logic.placeOrgan('stomach');
    expect(logic.state.selectedOrgan).toBeNull();
    expect(logic.selectOrgan('stomach')).toEqual([]);

    for (const id of HUMAN_BODY_ORGAN_IDS) {
      logic.placeOrgan(id);
    }

    // 1) Calm broccoli -> body-puzzle, body-healthy, body-journey, exp-broccoli-power
    logic.feedFood('broccoli');
    logic.tick(12);

    // 2) Second calm broccoli -> no duplicate star-earned events
    const repeatEvents: string[] = [];
    repeatEvents.push(
      ...logic
        .feedFood('broccoli')
        .events.filter((e) => e.type === 'star-earned')
        .map((e) => e.starId)
    );
    repeatEvents.push(
      ...logic
        .tick(12)
        .filter((e) => e.type === 'star-earned')
        .map((e) => e.starId)
    );
    expect(repeatEvents).toEqual([]);

    // 3) Fried chicken -> exp-burger-compare
    logic.feedFood('chicken');
    logic.tick(15);

    // 4) Toggle run during esophagus -> exp-eat-running
    logic.feedFood('apple');
    logic.tick(1.6);
    expect(logic.state.stage).toBe('esophagus');
    logic.setPosture('run');
    expect(logic.state.isTummyUpset).toBe(true);
    expect(logic.state.earnedStarIds).toHaveLength(6);
    expect(new Set(logic.state.earnedStarIds)).toEqual(
      new Set([
        'body-puzzle',
        'body-healthy',
        'body-journey',
        'exp-broccoli-power',
        'exp-burger-compare',
        'exp-eat-running',
      ])
    );

    // Toggling run in small-intestine or large-intestine does NOT upset the tummy
    logic.setPosture('sit');
    logic.tick(3.8);
    expect(logic.state.stage).toBe('small-intestine');
    logic.setPosture('run');
    expect(logic.state.isTummyUpset).toBe(false);

    logic.tick(1.2);
    expect(logic.state.stage).toBe('large-intestine');
    logic.setPosture('sit');
    logic.setPosture('run');
    expect(logic.state.isTummyUpset).toBe(false);
  });
});
