import type {
  PetAccessorySlot,
  PetEquippedAccessories,
  PetId,
  PetLabelLang,
  PetStationId,
} from '../../core/types';

export interface LocalizedLabel {
  id: string;
  en: string;
}

export interface PetSpec {
  id: PetId;
  name: string;
  emoji: string;
  unlockAtStars: number;
  bodyColor: string;
  secondaryColor: string;
  bellyColor: string;
  earInnerColor: string;
  cheekColor: string;
  accentColor: string;
  favoriteFoodId: string;
  speciesLabel: LocalizedLabel;
}

export type FoodCategory = 'main' | 'protein' | 'produce' | 'drink' | 'sweet';

export interface FoodItemSpec {
  id: string;
  category: FoodCategory;
  emoji: string;
  color: string;
  accent: string;
  label: LocalizedLabel;
}

export interface PetAccessorySpec {
  id: string;
  slot: PetAccessorySlot;
  emoji: string;
  primaryColor: string;
  secondaryColor: string;
  label: LocalizedLabel;
}

export type BathToolId = 'hand' | 'shower' | 'soap' | 'towel' | 'dryer' | 'brush';
export type CareToolId = 'toothbrush' | 'cloth' | 'bandaid' | 'stethoscope';
export type PlayToolId = 'ball' | 'bubbles' | 'lamp' | 'petting';

export type ActiveToolId = BathToolId | CareToolId | PlayToolId;

export interface ToolSpec {
  id: ActiveToolId;
  station: PetStationId;
  emoji: string;
  color: string;
  label: LocalizedLabel;
}

export interface DirtSpot {
  id: number;
  kind: 'mud' | 'leaf' | 'twig';
  ox: number; // offset from pet center
  oy: number;
  radius: number;
  rotation: number;
  progress: number; // 0 = dirty, 1 = clean
}

export interface FoamBubble {
  id: number;
  ox: number;
  oy: number;
  radius: number;
  phase: number;
}

export interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hue: number;
  age: number;
}

export interface BentoSlotItem {
  slotIndex: number; // 0..3
  foodId: string;
  eaten: boolean;
}

export interface BentoRequestItem {
  foodId: string;
  targetCount: number;
  currentCount: number;
}

export interface ToothBug {
  id: number;
  ox: number; // offset in zoomed-in mouth coordinates
  oy: number;
  color: string;
  phase: number;
  progress: number; // 0 = dirty, 1 = sparkling clean
}

export interface CheekSmudge {
  id: number;
  ox: number;
  oy: number;
  radius: number;
  progress: number; // 0..1
}

export interface PlayBallState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  color: string;
}

export interface PetParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  shape: 'circle' | 'heart' | 'star' | 'droplet' | 'crumb' | 'zzz' | 'confetti' | 'note';
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
}

export type PetMood =
  | 'happy'
  | 'excited'
  | 'giggle'
  | 'sneeze'
  | 'chewing'
  | 'sleepy'
  | 'sleeping'
  | 'curious'
  | 'sparkle';

export type PetEngineEvent =
  | { type: 'pet_voice'; petId: PetId; mood: 'happy' | 'giggle' | 'sneeze' | 'sleepy' | 'yum' }
  | { type: 'bubble_pop' }
  | { type: 'water_splash' }
  | { type: 'soap_squish' }
  | { type: 'munch' }
  | { type: 'brush_scrub' }
  | { type: 'hairdryer_puff' }
  | { type: 'heartbeat' }
  | { type: 'slot_snap'; foodId: string }
  | { type: 'sticky_teeth' }
  | { type: 'station_complete'; station: PetStationId; careHearts: number }
  | { type: 'care_cycle_complete'; petId: PetId };

export interface PetPalsState {
  stageWidth: number;
  stageHeight: number;
  petId: PetId;
  station: PetStationId;
  labelLang: PetLabelLang;
  equipped: PetEquippedAccessories;
  elapsed: number;
  idleTimer: number;

  // Pet animation & expression state
  petX: number;
  petY: number;
  petOffsetX: number;
  petOffsetY: number;
  petScaleX: number;
  petScaleY: number;
  petHopVelY: number;
  mood: PetMood;
  moodTimer: number;
  blinkTimer: number;
  isBlinking: boolean;
  chewTimer: number;
  sneezeCooldown: number;
  sfxCooldown: number;

  // Pointer & gaze state
  cursorX: number;
  cursorY: number;
  cursorActive: boolean;

  // Care cycle & needs
  careHearts: number; // 0..3 -> triggers Celebration + 3-Tap Surprise Gift at 3!
  completedStationsThisCycle: PetStationId[];
  needs: Record<PetStationId, boolean>;
  stickyTeeth: boolean;

  // Station 1: Bath & Fluff
  bathTool: BathToolId;
  dirtSpots: DirtSpot[];
  wetness: number; // 0..1
  soapBubbles: FoamBubble[];
  fluffiness: number; // 0..1 (1 = super poofy fluffy after drying!)
  bathHasBeenSoaped: boolean;
  bathDone: boolean;

  // Station 2: Healthy Bento Kitchen
  bentoSlots: (BentoSlotItem | null)[];
  bentoRequest: BentoRequestItem[];
  bentoPhase: 'packing' | 'feeding' | 'full';
  bentoHadSweet: boolean;
  bentoDone: boolean;

  // Station 3: Sparkle Smile & Gentle Care
  careTool: CareToolId;
  toothBugs: ToothBug[];
  cheekSmudges: CheekSmudge[];
  ouchieHealed: boolean;
  heartChecked: boolean;
  careDone: boolean;

  // Station 4: Play, Nap & Dress-Up
  playTool: PlayToolId;
  lampDimmed: boolean;
  sleepProgress: number; // 0..1
  playProgress: number; // 0..1
  playBall: PlayBallState;
  playDone: boolean;

  // Shared ambient entities
  floatingBubbles: FloatingBubble[];
  particles: PetParticle[];
}
