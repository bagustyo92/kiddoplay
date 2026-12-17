import type * as THREE from 'three';
import type {
  DiscoveryCosmeticSlot,
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
  DiscoveryZoneId,
  ProfileId,
} from '../../core/types';

/** Active 3D screen in Discovery World ('hub' diorama or one of the 4 open worlds). */
export type DiscoveryScreenId = 'hub' | DiscoveryZoneId;

/** Expressive facial moods rendered onto the child avatar's rounded face decal. */
export type DiscoveryAvatarMood = 'happy' | 'excited' | 'sleepy' | 'oops' | 'chew';

/** Zone-specific avatar attire mode (auto-switches outfits unless overridden by cosmetics). */
export type DiscoveryAvatarZoneMode = 'casual' | 'space' | 'construction';

/** Metadata for each of the 4 open exploration worlds. */
export interface DiscoveryZoneDef {
  id: DiscoveryZoneId;
  icon: string;
  labelId: string;
  labelEn: string;
  accent: string;
  gradient: string;
}

/** Definition for one of the 24 Discovery World stars (12 main + 12 science experiments). */
export interface DiscoveryStarDef {
  id: string;
  zoneId: DiscoveryZoneId;
  isExperiment: boolean;
  icon: string;
  labelId: string;
  labelEn: string;
  factId: string;
  factEn: string;
  stampColor: string;
}

/** Definition for a cosmetic item in the Explorer Wardrobe (4 defaults + 12 unlockables). */
export interface DiscoveryCosmeticDef {
  id: string;
  slot: DiscoveryCosmeticSlot;
  unlockStars: number;
  icon: string;
  labelId: string;
  labelEn: string;
  primaryColor: string;
  secondaryColor: string;
}

/** Color palette applied to Construction World vehicles based on equipped vehiclePaint cosmetic. */
export interface DiscoveryVehiclePaintPalette {
  id: string;
  primary: number;
  secondary: number;
  accent: number;
  trim: number;
}

/** Icon-driven HUD button descriptor declared by active 3D scenes. */
export interface DiscoveryHudButton {
  id: string;
  icon: string;
  labelId: string;
  labelEn: string;
  active?: boolean;
  accent?: string;
  pulse?: boolean;
  disabled?: boolean;
  badge?: string;
}

/** Optional live Moon Phase / Solar Eclipse HUD indicator for the Solar System zoom lab. */
export interface DiscoveryMoonPhaseHud {
  phaseIndex: number;
  illumination: number;
  labelId: string;
  labelEn: string;
  isEclipse?: boolean;
}

/** Optional status progress pill displayed in the top HUD area. */
export interface DiscoveryStatusPillHud {
  icon: string;
  labelId: string;
  labelEn: string;
  progress?: number;
  max?: number;
  accent?: string;
}

/** Full HUD layout snapshot pushed from the active 3D scene to DiscoveryWorldView. */
export interface DiscoveryHudState {
  zoneId: DiscoveryScreenId;
  /** Top-center mode or module tabs (e.g., Solar System 2 modes, Space Station 3 modules, Construction 3 vehicles). */
  modeTabs?: DiscoveryHudButton[];
  /** Bottom tray items (organs, foods, planets, construction actions/experiments). */
  trayItems?: DiscoveryHudButton[];
  /** Secondary toggle buttons (e.g., Sit vs Run in Human Body, Foundation/Load test in Construction). */
  toggleButtons?: DiscoveryHudButton[];
  /** Big right-side primary action button (e.g., Dig/Push/Hook-Drop in Construction or Spin/Release). */
  primaryAction?: DiscoveryHudButton | null;
  /** Whether the floating virtual steering joystick is active (true in Construction World). */
  showJoystick?: boolean;
  /** Progress/status indicator pill. */
  statusPill?: DiscoveryStatusPillHud | null;
  /** Optional 1-line kid/parent hint shown only when labelLang !== 'off'. */
  hintText?: { id: string; en: string } | null;
  /** Optional crisp Moon Phase / Solar Eclipse pip for Solar System Lab. */
  moonPhase?: DiscoveryMoonPhaseHud | null;
}

/** Normalized pointer event forwarded from the canvas host into the active 3D scene. */
export interface DiscoveryPointerEvent {
  clientX: number;
  clientY: number;
  ndcX: number;
  ndcY: number;
  dx: number;
  dy: number;
  pointerId: number;
  isTap?: boolean;
}

/** Procedural Web Audio SFX bridge provided by the shell to every 3D scene (zero TTS). */
export interface DiscoveryAudioBridge {
  playPop(): void;
  playSnap(): void;
  playStarChime(): void;
  playExperimentDiscover(): void;
  playChew(): void;
  playGurgle(): void;
  playBurp(): void;
  playBubbleMerge(): void;
  playThruster(): void;
  playPlanetChime(index: number): void;
  playEclipseAwe(): void;
  playExcavatorDig(): void;
  playRockPush(): void;
  playCraneLift(): void;
  playCrashSafe(): void;
  playCelebration(): void;
  playUiTap(): void;
  playHatchWhoosh(): void;
  playSleepLullaby(): void;
}

/** Host capabilities passed to each 3D scene on mount. */
export interface DiscoverySceneContext {
  profileId: ProfileId;
  getProgress: () => DiscoveryWorldProgress;
  getSettings: () => DiscoveryWorldSettings;
  audio: DiscoveryAudioBridge;
  /** Records star earned in storage; triggers celebration toast + audio when newly earned. Returns true if new. */
  awardStar: (starId: string) => boolean;
  /** Records completion of a multi-stage Construction project ID. */
  completeProject: (projectId: string) => void;
  /** Requests smooth scene navigation to hub or one of the 4 zones. */
  navigateTo: (screen: DiscoveryScreenId) => void;
  /** Pushes updated HUD buttons/toggles/tray items to the HTML overlay. */
  updateHud: (hud: DiscoveryHudState) => void;
  /** Displays a brief, icon-first floating callout toast over the 3D viewport. */
  showCallout: (icon: string, labelId: string, labelEn: string, accent?: string) => void;
  /** Returns true when the viewport is currently in portrait orientation (e.g. iPhone Portrait). */
  isPortrait: () => boolean;
}

/** Unified lifecycle contract implemented by Diorama Hub and all 4 3D exploration worlds. */
export interface DiscoverySceneController {
  readonly id: DiscoveryScreenId;
  mount(scene: THREE.Scene, camera: THREE.PerspectiveCamera, ctx: DiscoverySceneContext): void;
  update(dt: number, elapsed: number): void;
  onResize(width: number, height: number, isPortrait: boolean): void;
  onPointerDown(ev: DiscoveryPointerEvent): void;
  onPointerMove(ev: DiscoveryPointerEvent): void;
  onPointerUp(ev: DiscoveryPointerEvent): void;
  onHudAction(actionId: string, payload?: unknown): void;
  onJoystick?(dx: number, dy: number, active: boolean): void;
  onSettingsChange?(settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress): void;
  dispose(): void;
}
