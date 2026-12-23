import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderPixelPalsCardArtSvg } from './icons';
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
  accentColor: '#2A9D8F',
  cardGradient: 'linear-gradient(180deg, #F3EFE8 0%, #CFE9E4 100%)',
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

    const closed = (opener: string) => () => {
      closeModal = null;
      ctx.container.querySelector<HTMLElement>(opener)?.focus({ preventScroll: true });
    };

    const openMuseum = (worldId: WorldId) => {
      closeModal?.();
      closeModal = openMuseumModal(ctx.profileId, worldId, closed('.pp-museum-btn'));
    };

    const openBrushes = () => {
      closeModal?.();
      closeModal = openBrushModal(ctx.profileId, closed('.pp-brush-btn'));
    };

    const showShelf = (worldId: WorldId | null = null, levelId: number | null = null) => {
      clearCurrent();
      cleanupCurrent = mountPixelWorldShelfView({
        container: ctx.container,
        profileId: ctx.profileId,
        initialWorldId: worldId,
        initialLevelId: levelId,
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
        onBackToMap: (worldId) => showShelf(worldId, levelId),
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
