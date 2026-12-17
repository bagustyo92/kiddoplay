import type { DiscoveryAvatarMood } from '../types';

export type HumanBodyOrganId =
  | 'mouth'
  | 'esophagus'
  | 'stomach'
  | 'small-intestine'
  | 'large-intestine';

export type HumanBodyFoodId = 'broccoli' | 'apple' | 'burger' | 'chicken' | 'milk';

export type FoodCategory = 'healthy' | 'greasy';

export type HumanBodyPhase = 'puzzle' | 'digestion';

export type DigestionPosture = 'sit' | 'run';

export type DigestionStage =
  | 'idle'
  | 'mouth'
  | 'esophagus'
  | 'stomach'
  | 'small-intestine'
  | 'large-intestine'
  | 'done';

export interface HumanBodyOrganDef {
  id: HumanBodyOrganId;
  order: number;
  icon: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  meshColor: number;
  glowColor: number;
}

export interface HumanBodyFoodDef {
  id: HumanBodyFoodId;
  icon: string;
  labelId: string;
  labelEn: string;
  category: FoodCategory;
  colorHex: string;
  primaryColor: number;
  accentColor: number;
  mouthDuration: number;
  esophagusDuration: number;
  stomachDuration: number;
  smallIntestineDuration: number;
  largeIntestineDuration: number;
  churnTapsRequired: number;
  vitaminBurstCount: number;
  greaseBubbleCount: number;
}

export const HUMAN_BODY_ORGANS: readonly HumanBodyOrganDef[] = [
  {
    id: 'mouth',
    order: 1,
    icon: '👄',
    labelId: 'Mulut & Gigi',
    labelEn: 'Mouth & Teeth',
    colorHex: '#FB7185',
    meshColor: 0xfb7185,
    glowColor: 0xfda4af,
  },
  {
    id: 'esophagus',
    order: 2,
    icon: '🥤',
    labelId: 'Kerongkongan',
    labelEn: 'Esophagus',
    colorHex: '#F472B6',
    meshColor: 0xf9a8d4,
    glowColor: 0xfbcfe8,
  },
  {
    id: 'stomach',
    order: 3,
    icon: '🫘',
    labelId: 'Lambung',
    labelEn: 'Stomach',
    colorHex: '#EC4899',
    meshColor: 0xf472b6,
    glowColor: 0xf9a8d4,
  },
  {
    id: 'small-intestine',
    order: 4,
    icon: '🧶',
    labelId: 'Usus Halus',
    labelEn: 'Small Intestine',
    colorHex: '#FB923C',
    meshColor: 0xfdba74,
    glowColor: 0xfed7aa,
  },
  {
    id: 'large-intestine',
    order: 5,
    icon: '➰',
    labelId: 'Usus Besar',
    labelEn: 'Large Intestine',
    colorHex: '#10B981',
    meshColor: 0x34d399,
    glowColor: 0x6ee7b7,
  },
];

export const HUMAN_BODY_ORGAN_IDS: readonly HumanBodyOrganId[] = HUMAN_BODY_ORGANS.map(
  (o) => o.id
);

export const HUMAN_BODY_FOODS: readonly HumanBodyFoodDef[] = [
  {
    id: 'broccoli',
    icon: '🥦',
    labelId: 'Brokoli',
    labelEn: 'Broccoli',
    category: 'healthy',
    colorHex: '#22C55E',
    primaryColor: 0x22c55e,
    accentColor: 0xfde047,
    mouthDuration: 1.35,
    esophagusDuration: 1.15,
    stomachDuration: 2.3,
    smallIntestineDuration: 1.5,
    largeIntestineDuration: 1.35,
    churnTapsRequired: 3,
    vitaminBurstCount: 12,
    greaseBubbleCount: 0,
  },
  {
    id: 'apple',
    icon: '🍎',
    labelId: 'Apel',
    labelEn: 'Apple',
    category: 'healthy',
    colorHex: '#EF4444',
    primaryColor: 0xef4444,
    accentColor: 0xfef08a,
    mouthDuration: 1.4,
    esophagusDuration: 1.15,
    stomachDuration: 2.4,
    smallIntestineDuration: 1.5,
    largeIntestineDuration: 1.35,
    churnTapsRequired: 3,
    vitaminBurstCount: 10,
    greaseBubbleCount: 0,
  },
  {
    id: 'burger',
    icon: '🍔',
    labelId: 'Burger',
    labelEn: 'Burger',
    category: 'greasy',
    colorHex: '#F97316',
    primaryColor: 0xf59e0b,
    accentColor: 0xfacc15,
    mouthDuration: 1.5,
    esophagusDuration: 1.25,
    stomachDuration: 5.0,
    smallIntestineDuration: 1.9,
    largeIntestineDuration: 1.7,
    churnTapsRequired: 6,
    vitaminBurstCount: 3,
    greaseBubbleCount: 8,
  },
  {
    id: 'chicken',
    icon: '🍗',
    labelId: 'Ayam Goreng',
    labelEn: 'Fried Chicken',
    category: 'greasy',
    colorHex: '#EA580C',
    primaryColor: 0xea580c,
    accentColor: 0xfde047,
    mouthDuration: 1.5,
    esophagusDuration: 1.3,
    stomachDuration: 5.4,
    smallIntestineDuration: 2.0,
    largeIntestineDuration: 1.8,
    churnTapsRequired: 6,
    vitaminBurstCount: 3,
    greaseBubbleCount: 10,
  },
  {
    id: 'milk',
    icon: '🥛',
    labelId: 'Susu',
    labelEn: 'Milk',
    category: 'healthy',
    colorHex: '#38BDF8',
    primaryColor: 0xf8fafc,
    accentColor: 0x38bdf8,
    mouthDuration: 1.1,
    esophagusDuration: 0.95,
    stomachDuration: 1.8,
    smallIntestineDuration: 1.35,
    largeIntestineDuration: 1.2,
    churnTapsRequired: 2,
    vitaminBurstCount: 9,
    greaseBubbleCount: 0,
  },
];

export const HUMAN_BODY_STAR_IDS = {
  PUZZLE: 'body-puzzle',
  HEALTHY: 'body-healthy',
  JOURNEY: 'body-journey',
  BROCCOLI_POWER: 'exp-broccoli-power',
  BURGER_COMPARE: 'exp-burger-compare',
  EAT_RUNNING: 'exp-eat-running',
} as const;

export const RUNNING_UPSET_SPEED_MULTIPLIER = 0.15;
export const DONE_HOLD_DURATION = 1.8;
export const IDLE_CUE_THRESHOLD = 4.0;

const ACTIVE_DIGESTION_STAGES: readonly DigestionStage[] = [
  'mouth',
  'esophagus',
  'stomach',
  'small-intestine',
  'large-intestine',
];

const UPSET_SENSITIVE_STAGES: readonly DigestionStage[] = [
  'mouth',
  'esophagus',
  'stomach',
];

export type HumanBodyEvent =
  | { type: 'organ-selected'; organId: HumanBodyOrganId | null }
  | { type: 'organ-placed'; organId: HumanBodyOrganId; remainingCount: number }
  | { type: 'organ-mismatch'; organId: HumanBodyOrganId; targetId: HumanBodyOrganId }
  | { type: 'puzzle-completed' }
  | { type: 'puzzle-reset' }
  | { type: 'posture-changed'; posture: DigestionPosture; isTummyUpset: boolean }
  | { type: 'food-started'; foodId: HumanBodyFoodId }
  | {
      type: 'stage-changed';
      from: DigestionStage;
      to: DigestionStage;
      foodId: HumanBodyFoodId;
    }
  | {
      type: 'stomach-churned';
      foodId: HumanBodyFoodId;
      progress: number;
      isGreasy: boolean;
      isTummyUpset: boolean;
    }
  | { type: 'vitamin-burst'; foodId: HumanBodyFoodId }
  | { type: 'grease-bubble'; foodId: HumanBodyFoodId }
  | { type: 'tummy-upset-bubble'; foodId: HumanBodyFoodId }
  | { type: 'digestion-completed'; foodId: HumanBodyFoodId; category: FoodCategory }
  | { type: 'star-earned'; starId: string };

export interface HumanBodyState {
  phase: HumanBodyPhase;
  placedOrgans: HumanBodyOrganId[];
  selectedOrgan: HumanBodyOrganId | null;
  posture: DigestionPosture;
  activeFood: HumanBodyFoodId | null;
  stage: DigestionStage;
  stageProgress: number;
  stomachChurnTaps: number;
  isTummyUpset: boolean;
  wasUpsetDuringJourney: boolean;
  vitaminStarsCount: number;
  greaseBubblesCount: number;
  gasBubblesCount: number;
  completedFoods: HumanBodyFoodId[];
  earnedStarIds: string[];
  avatarMood: DiscoveryAvatarMood;
  idleTimer: number;
  doneTimer: number;
  celebrateMoodTimer: number;
  churnBoostTimer: number;
  ambientEffectTimer: number;
}

export function getOrganDef(organId: HumanBodyOrganId): HumanBodyOrganDef {
  return HUMAN_BODY_ORGANS.find((o) => o.id === organId) ?? HUMAN_BODY_ORGANS[0];
}

export function getFoodDef(foodId: HumanBodyFoodId): HumanBodyFoodDef {
  return HUMAN_BODY_FOODS.find((f) => f.id === foodId) ?? HUMAN_BODY_FOODS[0];
}

export function getStageDuration(food: HumanBodyFoodDef, stage: DigestionStage): number {
  switch (stage) {
    case 'mouth':
      return food.mouthDuration;
    case 'esophagus':
      return food.esophagusDuration;
    case 'stomach':
      return food.stomachDuration;
    case 'small-intestine':
      return food.smallIntestineDuration;
    case 'large-intestine':
      return food.largeIntestineDuration;
    default:
      return 0;
  }
}

export function getNextStage(stage: DigestionStage): DigestionStage {
  switch (stage) {
    case 'mouth':
      return 'esophagus';
    case 'esophagus':
      return 'stomach';
    case 'stomach':
      return 'small-intestine';
    case 'small-intestine':
      return 'large-intestine';
    case 'large-intestine':
      return 'done';
    default:
      return 'idle';
  }
}

export function getDigestionPathProgress(
  stage: DigestionStage,
  stageProgress: number
): number {
  const p = Math.max(0, Math.min(1, stageProgress));
  switch (stage) {
    case 'idle':
      return 0;
    case 'mouth':
      return 0.14 * p;
    case 'esophagus':
      return 0.14 + 0.22 * p;
    case 'stomach':
      return 0.36 + 0.20 * p;
    case 'small-intestine':
      return 0.56 + 0.24 * p;
    case 'large-intestine':
      return 0.80 + 0.20 * p;
    case 'done':
      return 1;
  }
}

export function computeAvatarMood(state: HumanBodyState): DiscoveryAvatarMood {
  if (state.isTummyUpset) return 'oops';
  if (state.stage === 'done') return 'excited';
  if (state.stage === 'mouth') return 'chew';
  if (state.stage === 'small-intestine') return 'excited';
  if (state.churnBoostTimer > 0 || state.celebrateMoodTimer > 0) return 'excited';
  return 'happy';
}

export class HumanBodyLogic {
  public state: HumanBodyState;

  constructor(initialEarnedStarIds: readonly string[] = []) {
    this.state = {
      phase: 'puzzle',
      placedOrgans: [],
      selectedOrgan: null,
      posture: 'sit',
      activeFood: null,
      stage: 'idle',
      stageProgress: 0,
      stomachChurnTaps: 0,
      isTummyUpset: false,
      wasUpsetDuringJourney: false,
      vitaminStarsCount: 0,
      greaseBubblesCount: 0,
      gasBubblesCount: 0,
      completedFoods: [],
      earnedStarIds: Array.from(new Set(initialEarnedStarIds)),
      avatarMood: 'happy',
      idleTimer: 0,
      doneTimer: 0,
      celebrateMoodTimer: 0,
      churnBoostTimer: 0,
      ambientEffectTimer: 0,
    };
  }

  getNextUnplacedOrgan(): HumanBodyOrganId | null {
    for (const id of HUMAN_BODY_ORGAN_IDS) {
      if (!this.state.placedOrgans.includes(id)) {
        return id;
      }
    }
    return null;
  }

  getRemainingOrgans(): HumanBodyOrganDef[] {
    return HUMAN_BODY_ORGANS.filter((o) => !this.state.placedOrgans.includes(o.id));
  }

  isOrganPlaced(organId: HumanBodyOrganId): boolean {
    return this.state.placedOrgans.includes(organId);
  }

  isDigesting(): boolean {
    return ACTIVE_DIGESTION_STAGES.includes(this.state.stage);
  }

  isIdleCueActive(): boolean {
    return (
      this.state.phase === 'puzzle' &&
      this.state.idleTimer >= IDLE_CUE_THRESHOLD &&
      this.state.placedOrgans.length < HUMAN_BODY_ORGAN_IDS.length
    );
  }

  private awardStar(starId: string, events: HumanBodyEvent[]): boolean {
    if (this.state.earnedStarIds.includes(starId)) {
      return false;
    }
    this.state.earnedStarIds.push(starId);
    events.push({ type: 'star-earned', starId });
    return true;
  }

  private syncMood(): void {
    this.state.avatarMood = computeAvatarMood(this.state);
  }

  selectOrgan(organId: HumanBodyOrganId | null): HumanBodyEvent[] {
    if (this.state.phase !== 'puzzle') return [];
    if (organId !== null && this.state.placedOrgans.includes(organId)) {
      return [];
    }
    this.state.selectedOrgan = organId;
    this.state.idleTimer = 0;
    return [{ type: 'organ-selected', organId }];
  }

  placeOrgan(
    organId: HumanBodyOrganId,
    targetSocketId?: HumanBodyOrganId
  ): { placed: boolean; events: HumanBodyEvent[] } {
    const events: HumanBodyEvent[] = [];
    if (this.state.phase !== 'puzzle') {
      return { placed: false, events };
    }
    if (this.state.placedOrgans.includes(organId)) {
      return { placed: false, events };
    }
    this.state.idleTimer = 0;

    if (targetSocketId !== undefined && targetSocketId !== organId) {
      events.push({ type: 'organ-mismatch', organId, targetId: targetSocketId });
      return { placed: false, events };
    }

    this.state.placedOrgans.push(organId);
    if (this.state.selectedOrgan === organId) {
      this.state.selectedOrgan = null;
    }
    this.state.celebrateMoodTimer = 0.7;

    const remainingCount = HUMAN_BODY_ORGAN_IDS.length - this.state.placedOrgans.length;
    events.push({ type: 'organ-placed', organId, remainingCount });

    if (remainingCount === 0) {
      this.state.phase = 'digestion';
      this.state.selectedOrgan = null;
      this.state.celebrateMoodTimer = 1.6;
      this.awardStar(HUMAN_BODY_STAR_IDS.PUZZLE, events);
      events.push({ type: 'puzzle-completed' });
    }

    this.syncMood();
    return { placed: true, events };
  }

  resetPuzzle(): HumanBodyEvent[] {
    this.state.phase = 'puzzle';
    this.state.placedOrgans = [];
    this.state.selectedOrgan = null;
    this.state.activeFood = null;
    this.state.stage = 'idle';
    this.state.stageProgress = 0;
    this.state.stomachChurnTaps = 0;
    this.state.isTummyUpset = false;
    this.state.wasUpsetDuringJourney = false;
    this.state.idleTimer = 0;
    this.state.doneTimer = 0;
    this.state.celebrateMoodTimer = 0;
    this.state.churnBoostTimer = 0;
    this.state.ambientEffectTimer = 0;
    this.syncMood();
    return [{ type: 'puzzle-reset' }];
  }

  jumpToDigestion(): boolean {
    if (!this.state.earnedStarIds.includes(HUMAN_BODY_STAR_IDS.PUZZLE)) {
      return false;
    }
    this.state.placedOrgans = [...HUMAN_BODY_ORGAN_IDS];
    this.state.selectedOrgan = null;
    this.state.phase = 'digestion';
    this.state.idleTimer = 0;
    this.syncMood();
    return true;
  }

  setPosture(posture: DigestionPosture): HumanBodyEvent[] {
    const events: HumanBodyEvent[] = [];
    if (this.state.posture === posture) return events;

    this.state.posture = posture;
    if (posture === 'run') {
      if (
        this.state.activeFood &&
        UPSET_SENSITIVE_STAGES.includes(this.state.stage)
      ) {
        this.state.isTummyUpset = true;
        this.state.wasUpsetDuringJourney = true;
        this.state.gasBubblesCount += 2;
        events.push({ type: 'tummy-upset-bubble', foodId: this.state.activeFood });
        this.awardStar(HUMAN_BODY_STAR_IDS.EAT_RUNNING, events);
      }
    } else {
      this.state.isTummyUpset = false;
    }

    this.syncMood();
    events.push({
      type: 'posture-changed',
      posture: this.state.posture,
      isTummyUpset: this.state.isTummyUpset,
    });
    return events;
  }

  togglePosture(): HumanBodyEvent[] {
    return this.setPosture(this.state.posture === 'sit' ? 'run' : 'sit');
  }

  feedFood(foodId: HumanBodyFoodId): { started: boolean; events: HumanBodyEvent[] } {
    const events: HumanBodyEvent[] = [];
    if (this.state.phase !== 'digestion') {
      return { started: false, events };
    }
    if (this.isDigesting()) {
      return { started: false, events };
    }

    this.state.activeFood = foodId;
    this.state.stage = 'mouth';
    this.state.stageProgress = 0;
    this.state.stomachChurnTaps = 0;
    this.state.doneTimer = 0;
    this.state.idleTimer = 0;
    this.state.churnBoostTimer = 0;
    this.state.ambientEffectTimer = 0;
    this.state.vitaminStarsCount = 0;
    this.state.greaseBubblesCount = 0;
    this.state.gasBubblesCount = 0;

    if (this.state.posture === 'run') {
      this.state.isTummyUpset = true;
      this.state.wasUpsetDuringJourney = true;
      this.state.gasBubblesCount = 2;
      events.push({ type: 'food-started', foodId });
      events.push({ type: 'tummy-upset-bubble', foodId });
      this.awardStar(HUMAN_BODY_STAR_IDS.EAT_RUNNING, events);
    } else {
      this.state.isTummyUpset = false;
      this.state.wasUpsetDuringJourney = false;
      events.push({ type: 'food-started', foodId });
    }

    this.syncMood();
    return { started: true, events };
  }

  churnStomach(): HumanBodyEvent[] {
    const events: HumanBodyEvent[] = [];
    if (
      this.state.phase !== 'digestion' ||
      this.state.stage !== 'stomach' ||
      !this.state.activeFood
    ) {
      return events;
    }

    const food = getFoodDef(this.state.activeFood);
    this.state.stomachChurnTaps += 1;
    this.state.churnBoostTimer = 0.45;

    if (this.state.isTummyUpset) {
      this.state.stageProgress = Math.min(0.98, this.state.stageProgress + 0.04);
      this.state.gasBubblesCount += 1;
      events.push({
        type: 'stomach-churned',
        foodId: food.id,
        progress: this.state.stageProgress,
        isGreasy: food.category === 'greasy',
        isTummyUpset: true,
      });
      events.push({ type: 'tummy-upset-bubble', foodId: food.id });
      this.syncMood();
      return events;
    }

    const tapIncrement = 1 / food.churnTapsRequired;
    this.state.stageProgress = Math.min(1, this.state.stageProgress + tapIncrement);

    if (food.category === 'greasy') {
      this.state.greaseBubblesCount += 2;
      events.push({ type: 'grease-bubble', foodId: food.id });
    } else {
      this.state.vitaminStarsCount += 2;
      events.push({ type: 'vitamin-burst', foodId: food.id });
    }

    events.push({
      type: 'stomach-churned',
      foodId: food.id,
      progress: this.state.stageProgress,
      isGreasy: food.category === 'greasy',
      isTummyUpset: false,
    });

    if (this.state.stageProgress >= 1) {
      this.advanceStage(events);
    }

    this.syncMood();
    return events;
  }

  private advanceStage(events: HumanBodyEvent[]): void {
    const foodId = this.state.activeFood;
    if (!foodId) return;

    const from = this.state.stage;
    const to = getNextStage(from);
    this.state.stage = to;
    this.state.stageProgress = to === 'done' ? 1 : 0;
    this.state.ambientEffectTimer = 0;

    if (!UPSET_SENSITIVE_STAGES.includes(to)) {
      this.state.isTummyUpset = false;
    }

    events.push({ type: 'stage-changed', from, to, foodId });

    const food = getFoodDef(foodId);
    if (to === 'small-intestine') {
      this.state.vitaminStarsCount += food.vitaminBurstCount;
      events.push({ type: 'vitamin-burst', foodId });
    } else if (to === 'stomach' && food.category === 'greasy') {
      this.state.greaseBubblesCount += Math.ceil(food.greaseBubbleCount * 0.5);
      events.push({ type: 'grease-bubble', foodId });
    } else if (to === 'done') {
      this.state.doneTimer = 0;
      this.completeDigestion(food, events);
    }
  }

  private completeDigestion(food: HumanBodyFoodDef, events: HumanBodyEvent[]): void {
    if (!this.state.completedFoods.includes(food.id)) {
      this.state.completedFoods.push(food.id);
    }

    this.awardStar(HUMAN_BODY_STAR_IDS.JOURNEY, events);

    if (food.category === 'healthy') {
      this.awardStar(HUMAN_BODY_STAR_IDS.HEALTHY, events);
    }

    if (
      (food.id === 'broccoli' || food.id === 'apple') &&
      this.state.posture === 'sit' &&
      !this.state.wasUpsetDuringJourney
    ) {
      this.awardStar(HUMAN_BODY_STAR_IDS.BROCCOLI_POWER, events);
    }

    const hasHealthy = this.state.completedFoods.some(
      (id) => getFoodDef(id).category === 'healthy'
    );
    const hasGreasy = this.state.completedFoods.some(
      (id) => getFoodDef(id).category === 'greasy'
    );
    if (hasHealthy && hasGreasy) {
      this.awardStar(HUMAN_BODY_STAR_IDS.BURGER_COMPARE, events);
    }

    events.push({
      type: 'digestion-completed',
      foodId: food.id,
      category: food.category,
    });
  }

  tick(dt: number): HumanBodyEvent[] {
    const events: HumanBodyEvent[] = [];
    const safeDt = Math.max(0, dt);
    if (safeDt === 0) return events;

    if (this.state.celebrateMoodTimer > 0) {
      this.state.celebrateMoodTimer = Math.max(0, this.state.celebrateMoodTimer - safeDt);
    }
    if (this.state.churnBoostTimer > 0) {
      this.state.churnBoostTimer = Math.max(0, this.state.churnBoostTimer - safeDt);
    }

    if (this.state.phase === 'puzzle') {
      this.state.idleTimer += safeDt;
      this.syncMood();
      return events;
    }

    if (this.state.stage === 'idle') {
      this.state.idleTimer += safeDt;
      this.syncMood();
      return events;
    }

    if (this.state.stage === 'done') {
      this.state.doneTimer += safeDt;
      if (this.state.doneTimer >= DONE_HOLD_DURATION) {
        this.state.stage = 'idle';
        this.state.activeFood = null;
        this.state.stageProgress = 0;
        this.state.doneTimer = 0;
        this.state.isTummyUpset = false;
      }
      this.syncMood();
      return events;
    }

    const foodId = this.state.activeFood;
    if (!foodId) {
      this.syncMood();
      return events;
    }

    const food = getFoodDef(foodId);

    // Emit periodic visual cues during active stages
    this.state.ambientEffectTimer += safeDt;
    if (this.state.isTummyUpset && this.state.ambientEffectTimer >= 0.6) {
      this.state.ambientEffectTimer = 0;
      this.state.gasBubblesCount += 1;
      events.push({ type: 'tummy-upset-bubble', foodId });
    } else if (
      !this.state.isTummyUpset &&
      this.state.stage === 'stomach' &&
      this.state.ambientEffectTimer >= 0.75
    ) {
      this.state.ambientEffectTimer = 0;
      if (food.category === 'greasy') {
        this.state.greaseBubblesCount += 1;
        events.push({ type: 'grease-bubble', foodId });
      } else {
        this.state.vitaminStarsCount += 1;
        events.push({ type: 'vitamin-burst', foodId });
      }
    } else if (
      this.state.stage === 'small-intestine' &&
      this.state.ambientEffectTimer >= 0.55
    ) {
      this.state.ambientEffectTimer = 0;
      this.state.vitaminStarsCount += food.category === 'healthy' ? 2 : 1;
      events.push({ type: 'vitamin-burst', foodId });
    }

    // Advance digestion smoothly across stages, consuming remaining dt cleanly
    let remainingDt = safeDt;
    let safety = 0;
    while (remainingDt > 1e-6 && this.isDigesting() && safety < 10) {
      safety += 1;
      const stageDuration = getStageDuration(food, this.state.stage);
      if (stageDuration <= 0) {
        this.advanceStage(events);
        continue;
      }

      const speedMult = this.state.isTummyUpset ? RUNNING_UPSET_SPEED_MULTIPLIER : 1;
      const progressPerSec = speedMult / stageDuration;
      const neededProgress = 1 - this.state.stageProgress;
      const timeNeeded = neededProgress / progressPerSec;

      if (remainingDt >= timeNeeded) {
        remainingDt -= timeNeeded;
        this.state.stageProgress = 1;
        this.advanceStage(events);
      } else {
        this.state.stageProgress += remainingDt * progressPerSec;
        remainingDt = 0;
      }
    }

    this.syncMood();
    return events;
  }
}
