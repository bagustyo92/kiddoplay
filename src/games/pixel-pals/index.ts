import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderPixelPalsCardArtSvg } from '../../ui/icons';
import { openBrushModal } from './BrushModal';
import { openMuseumModal } from './MuseumModal';
import { mountPixelPlayView } from './PixelPlayView';
import { mountPixelWorldShelfView } from './PixelWorldShelfView';
import { TOTAL_PIXEL_LEVELS } from './levels';
import type { WorldId } from './types';
import { pixelWorldMusic } from './worldMusic';

export const pixelPalsGame: MiniGameDefinition = {
  id: 'pixel-pals',
  title: 'Pixel Pals',
  accentColor: '#FF5D8F',
  cardGradient: 'linear-gradient(180deg, #FFE4F1 0%, #FFB3D1 52%, #AEE8FF 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.pixelPals.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_PIXEL_LEVELS * 3 };
  },
  renderCardArtSvg: renderPixelPalsCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeModal: (() => void) | null = null;

    const clearCurrent = () => {
      closeModal?.();
      closeModal = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const openMuseum = (worldId: WorldId) => {
      closeModal?.();
      closeModal = openMuseumModal(ctx.profileId, worldId, () => {
        closeModal = null;
      });
    };

    const openBrushes = () => {
      closeModal?.();
      closeModal = openBrushModal(ctx.profileId, () => {
        closeModal = null;
      });
    };

    const showShelf = (worldId: WorldId | null = null) => {
      clearCurrent();
      cleanupCurrent = mountPixelWorldShelfView({
        container: ctx.container,
        profileId: ctx.profileId,
        initialWorldId: worldId,
        onSelectLevel: (levelId) => showPlay(levelId, false),
        onOpenMuseum: openMuseum,
        onOpenBrushes: openBrushes,
        onExitToHub: () => {
          pixelWorldMusic.stop();
          ctx.onExitToHub();
        },
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number, freshStart = false) => {
      clearCurrent();
      cleanupCurrent = mountPixelPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        levelId,
        freshStart,
        onBackToMap: (worldId) => showShelf(worldId),
        onNextLevel: (nextId) => showPlay(nextId, false),
        onReplay: () => showPlay(levelId, true),
        onOpenBrushes: openBrushes,
      });
    };

    showShelf(null);

    return {
      unmount() {
        clearCurrent();
        pixelWorldMusic.stop();
      },
    };
  },
};
