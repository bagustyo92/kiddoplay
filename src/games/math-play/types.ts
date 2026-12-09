import type { MathPlayBackdropId, MathPlaySkillId } from '../../core/types';

export type MathWorldId = 1 | 2 | 3 | 4 | 5 | 6;

export type ToyVisualId =
  | 'apple'
  | 'strawberry'
  | 'cupcake'
  | 'duck'
  | 'fish'
  | 'balloon'
  | 'star'
  | 'frog'
  | 'donut'
  | 'carrot';

export type CountingVariant = 'garden-tap' | 'balloon-pop' | 'feed-mascot';
export type CompareMode = 'more' | 'less' | 'make-equal';
export type AdditionScene = 'fruits' | 'train' | 'ducks' | 'bakery';
export type SubtractionScene = 'chomp' | 'fishing' | 'balloons' | 'frogs';
export type SequenceScene = 'train' | 'stones';
export type TracingGuidance = 'full-guide' | 'light-guide' | 'freehand';

export interface CountingChoiceQuestion {
  id: string;
  skill: 'counting';
  variant: 'garden-tap' | 'balloon-pop';
  toy: ToyVisualId;
  count: number;
  choices: number[];
  answer: number;
}

export interface CountingFeedQuestion {
  id: string;
  skill: 'counting';
  variant: 'feed-mascot';
  toy: ToyVisualId;
  targetCount: number;
  answer: number;
}

export interface ComparePickQuestion {
  id: string;
  skill: 'compare';
  mode: 'more' | 'less';
  toy: ToyVisualId;
  leftCount: number;
  rightCount: number;
  correctSide: 'left' | 'right';
}

export interface CompareEqualQuestion {
  id: string;
  skill: 'compare';
  mode: 'make-equal';
  toy: ToyVisualId;
  targetCount: number;
  startCount: number;
  answer: number;
}

export interface AdditionQuestion {
  id: string;
  skill: 'addition';
  scene: AdditionScene;
  toyA: ToyVisualId;
  toyB: ToyVisualId;
  left: number;
  right: number;
  choices: number[];
  answer: number;
}

export interface SubtractionQuestion {
  id: string;
  skill: 'subtraction';
  scene: SubtractionScene;
  toy: ToyVisualId;
  start: number;
  removed: number;
  choices: number[];
  answer: number;
}

export interface SequenceQuestion {
  id: string;
  skill: 'sequence';
  scene: SequenceScene;
  items: Array<number | null>;
  missingIndex: number;
  choices: number[];
  answer: number;
}

export interface TracingQuestion {
  id: string;
  skill: 'tracing';
  guidance: TracingGuidance;
  targetNumber: number;
  showVisualDots: boolean;
  promptType: 'digit' | 'count-and-write';
  toy: ToyVisualId;
}

export type MathQuestion =
  | CountingChoiceQuestion
  | CountingFeedQuestion
  | ComparePickQuestion
  | CompareEqualQuestion
  | AdditionQuestion
  | SubtractionQuestion
  | SequenceQuestion
  | TracingQuestion;

export interface MathStageDef {
  stageId: number; // 1..30
  worldId: MathWorldId;
  stageInWorld: number; // 1..5
  skill: MathPlaySkillId;
  minNum: number;
  maxNum: number;
  /** Optional stage-specific sub-mode recipe */
  recipe:
    | { kind: 'counting'; variants: CountingVariant[]; toys: ToyVisualId[] }
    | { kind: 'compare'; modes: CompareMode[]; minGap: number; toys: ToyVisualId[] }
    | { kind: 'addition'; scenes: AdditionScene[]; maxSum: number }
    | { kind: 'subtraction'; scenes: SubtractionScene[]; maxRemoved: number; maxStart: number }
    | { kind: 'sequence'; scenes: SequenceScene[]; gapPosition: 'end' | 'middle' | 'any' }
    | {
        kind: 'tracing';
        guidance: TracingGuidance;
        digits: number[];
        countAndWriteChance: number;
      };
}

export interface MathWorldDef {
  id: MathWorldId;
  skill: MathPlaySkillId;
  title: string;
  accent: string;
  gradient: string;
  iconBg: string;
  stages: MathStageDef[];
}

export interface Point2D {
  x: number;
  y: number;
}

export interface DigitPathDef {
  digit: number;
  strokes: Point2D[][];
}

export interface StickerDef {
  id: string;
  theme: MathPlayBackdropId;
  label: string;
  boopVariant: number;
  renderSvg: () => string;
}

export type SessionPhase =
  | 'answering'
  | 'pick-trace'
  | 'celebrate-q'
  | 'egg-hatch'
  | 'stage-complete'
  | 'stage-failed';

export type MascotMood = 'happy' | 'curious' | 'excited' | 'eating' | 'cheering' | 'oops';
