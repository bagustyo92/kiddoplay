import type { AppStorageState, ProfileData, ProfileDef, ProfileId } from '../../core/types';

/** Level counts and collectible ids that only main.ts knows, passed in when the gate opens. */
export interface GameTotals {
  totalSnakeLevels: number;
  totalStarPopLevels: number;
  totalRollLevels: number;
  allRollSkinIds: readonly string[];
  totalTurboLevels: number;
  allTurboCarIds: readonly string[];
  allMathStickerIds: readonly string[];
  allMazeHatIds: readonly string[];
  totalPixelLevels: number;
  allPixelEffectIds: readonly string[];
  totalMagicTraceSheets: number;
  allMagicTraceBrushIds: readonly string[];
  allMagicTraceGuideIds: readonly string[];
  totalLogicLandStages: number;
  allLogicLandToyIds: readonly string[];
  allPetAccessoryIds: readonly string[];
  totalTankRoyaleStages: number;
  allDiscoveryStarIds: readonly string[];
  allDiscoveryCosmeticIds: readonly string[];
}

export interface PanelContext {
  state: AppStorageState;
  /** The child picked in the panel header, not the app's active profile. */
  child: ProfileDef;
  progress: ProfileData;
}

export interface SwitchSetting {
  kind: 'switch';
  id: string;
  label: string;
  hint?: string;
  read: (state: AppStorageState) => boolean;
  write: (on: boolean) => void;
}

export interface ChoiceOption {
  value: string;
  label: string;
  /** Read out after the label when the label is an abbreviation. */
  spoken?: string;
  /** Replaces the setting's own hint while this option is selected. */
  hint?: string;
}

export interface ChoiceSetting {
  kind: 'choice';
  id: string;
  label: string;
  hint?: string;
  options: readonly ChoiceOption[];
  read: (state: AppStorageState) => string;
  write: (value: string) => void;
}

export type Setting = SwitchSetting | ChoiceSetting;

export interface Fact {
  label: string;
  read: (progress: ProfileData) => string;
}

export interface SkillStat {
  answered: number;
  firstTryCorrect: number;
}

export interface SkillReport {
  skills: ReadonlyArray<{ label: string; read: (progress: ProfileData) => SkillStat | undefined }>;
}

export interface Unlock {
  label: string;
  detail?: string;
  isDone: (progress: ProfileData) => boolean;
  run: (profileId: ProfileId) => void;
}

export interface GamePanelDef {
  settings: readonly Setting[];
  /** Name for the hub card's star count when one star means something specific. */
  starsLabel?: string;
  facts: readonly Fact[];
  report?: SkillReport;
  unlocks: readonly Unlock[];
}

export interface PanelView {
  node: HTMLElement;
  heading: HTMLElement;
  sync: (ctx: PanelContext) => void;
  destroy?: () => void;
}
