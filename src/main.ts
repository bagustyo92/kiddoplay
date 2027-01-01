import { analytics } from './core/analytics';
import type { GameLaunchSource } from './core/analytics/types';
import { audioManager } from './core/audio';
import { pwaUpdater } from './core/pwaUpdater';
import { MINI_GAMES } from './core/registry';
import { appStore } from './core/storage';
import type { MiniGameDefinition, MiniGameHandle, ProfileId } from './core/types';
import { TOTAL_ROLL_LEVELS } from './games/bouncy-roll/levels';
import { ALL_BALL_SKIN_IDS } from './games/bouncy-roll/skins';
import { ALL_DISCOVERY_COSMETIC_IDS, ALL_DISCOVERY_STAR_IDS } from './games/discovery-world/catalog';
import { TOTAL_LOGIC_LAND_STAGES } from './games/logic-land/catalog';
import { ALL_WONDER_TOY_IDS } from './games/logic-land/island';
import { TOTAL_MAGIC_TRACE_SHEETS } from './games/magic-trace/catalog';
import { ALL_CHARACTER_GUIDE_IDS, ALL_MAGIC_BRUSH_IDS } from './games/magic-trace/cosmetics';
import { ALL_MATH_STICKER_IDS } from './games/math-play/stickers';
import { ALL_MAZE_HAT_IDS } from './games/maze-tales/hats';
import { ALL_PET_ACCESSORY_IDS } from './games/pet-pals/catalog';
import { ALL_PIXEL_EFFECT_IDS } from './games/pixel-pals/effects';
import { TOTAL_PIXEL_LEVELS } from './games/pixel-pals/levels';
import { TOTAL_SNAKE_LEVELS } from './games/snake-journey/levels';
import { TOTAL_STAR_POP_LEVELS } from './games/star-pop/levels';
import { TOTAL_TANK_ROYALE_STAGES } from './games/tank-royale/chapters';
import { ALL_TURBO_CAR_IDS } from './games/tiny-turbo/garage';
import { TOTAL_TURBO_LEVELS } from './games/tiny-turbo/levels';
import './styles/main.css';
import { mountHubView } from './ui/HubView';
import { openParentGateModal } from './ui/ParentGateModal';
import { mountProfilePicker } from './ui/ProfilePicker';
import { initTheme } from './ui/theme';

// Follow OS light/dark color-scheme automatically on launch and live changes.
initTheme();

// Initialize offline-first GA4 analytics (lazy-loaded only when online on allowed host).
// Runs before the updater so an update applied by the last reload is recorded.
analytics.init();
analytics.observePwaUpdates(pwaUpdater);

// Register offline Service Worker in prompt mode so updates never force surprise reloads
pwaUpdater.init();

// Sync audio settings with saved state
audioManager.applySettings(appStore.getState().audio);
appStore.subscribe((state) => audioManager.applySettings(state.audio));

// Unlock Web Audio cleanly on first touch on iOS Safari
const unlockOnce = () => {
  audioManager.unlock();
  window.removeEventListener('pointerdown', unlockOnce);
  window.removeEventListener('touchstart', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce, { passive: true });
window.addEventListener('touchstart', unlockOnce, { passive: true });

// Canvas text does not trigger a font download by itself, so request the game font up front.
void document.fonts.load("700 16px 'Fredoka'");

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app root element');
}

let cleanupView: (() => void) | null = null;
let activeGameHandle: MiniGameHandle | null = null;
let activeGameId: string | null = null;
let closeParentGate: (() => void) | null = null;

function clearCurrentView(exitReason: 'hub' | 'switch' = 'hub'): void {
  if (activeGameId) {
    analytics.endGameSession(exitReason);
  }
  activeGameHandle?.unmount();
  activeGameHandle = null;
  activeGameId = null;
  cleanupView?.();
  cleanupView = null;
  root!.dataset.surface = 'shell';
}

function openParentSettings(): void {
  closeParentGate?.();
  analytics.pauseGameSession();
  analytics.trackParentGate('open', activeGameId);
  closeParentGate = openParentGateModal({
    profileId: appStore.getState().activeProfileId,
    activeGameId,
    totalSnakeLevels: TOTAL_SNAKE_LEVELS,
    totalStarPopLevels: TOTAL_STAR_POP_LEVELS,
    totalRollLevels: TOTAL_ROLL_LEVELS,
    allRollSkinIds: ALL_BALL_SKIN_IDS,
    totalTurboLevels: TOTAL_TURBO_LEVELS,
    allTurboCarIds: ALL_TURBO_CAR_IDS,
    allMathStickerIds: ALL_MATH_STICKER_IDS,
    allMazeHatIds: ALL_MAZE_HAT_IDS,
    totalPixelLevels: TOTAL_PIXEL_LEVELS,
    allPixelEffectIds: ALL_PIXEL_EFFECT_IDS,
    totalMagicTraceSheets: TOTAL_MAGIC_TRACE_SHEETS,
    allMagicTraceBrushIds: ALL_MAGIC_BRUSH_IDS,
    allMagicTraceGuideIds: ALL_CHARACTER_GUIDE_IDS,
    totalLogicLandStages: TOTAL_LOGIC_LAND_STAGES,
    allLogicLandToyIds: ALL_WONDER_TOY_IDS,
    allPetAccessoryIds: ALL_PET_ACCESSORY_IDS,
    totalTankRoyaleStages: TOTAL_TANK_ROYALE_STAGES,
    allDiscoveryStarIds: ALL_DISCOVERY_STAR_IDS,
    allDiscoveryCosmeticIds: ALL_DISCOVERY_COSMETIC_IDS,
    onClose: () => {
      closeParentGate = null;
      analytics.resumeGameSession();
      activeGameHandle?.refresh?.();
    },
  });
}

function showProfilePicker(): void {
  clearCurrentView('hub');
  cleanupView = mountProfilePicker({
    container: root!,
    onSelectProfile: (profileId) => {
      appStore.setActiveProfile(profileId);
      analytics.trackProfileSelect(profileId);
      showHub(profileId);
    },
    onOpenParentGate: openParentSettings,
  });
}

function showHub(profileId: ProfileId): void {
  clearCurrentView('hub');
  cleanupView = mountHubView({
    container: root!,
    profileId,
    games: MINI_GAMES,
    onLaunchGame: (game, fromSource) => launchGame(profileId, game, fromSource),
    onSwitchProfile: () => showProfilePicker(),
    onOpenParentGate: openParentSettings,
  });
}

function launchGame(
  profileId: ProfileId,
  game: MiniGameDefinition,
  fromSource: GameLaunchSource = 'hub'
): void {
  clearCurrentView('switch');
  activeGameId = game.id;
  root!.dataset.surface = 'game';
  appStore.markGameSeen(profileId, game.id);
  analytics.startGameSession(game.id, profileId, fromSource);
  activeGameHandle = game.mount({
    container: root!,
    profileId,
    onExitToHub: () => showHub(profileId),
    onOpenParentGate: openParentSettings,
  });
}

// Always greet with the 3-animal profile picker so siblings can tap their own character!
showProfilePicker();
