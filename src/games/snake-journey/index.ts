import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderSnakeCardArtSvg } from './icons';
import { mountJourneyMap } from './JourneyMapView';
import { TOTAL_SNAKE_LEVELS } from './levels';
import { mountSnakePlayView } from './SnakePlayView';
import { openWardrobeModal } from './WardrobeModal';

export const snakeJourneyGame: MiniGameDefinition = {
  id: 'snake-journey',
  title: 'Snake Journey',
  accentColor: '#52C472',
  cardGradient: 'linear-gradient(180deg, #C8F7DC 0%, #7EE09B 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.snake.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_SNAKE_LEVELS * 3 };
  },
  renderCardArtSvg: renderSnakeCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeWardrobe: (() => void) | null = null;

    const clearCurrent = () => {
      closeWardrobe?.();
      closeWardrobe = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const showMap = () => {
      clearCurrent();
      cleanupCurrent = mountJourneyMap({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectLevel: (levelId) => showPlay(levelId),
        onOpenWardrobe: () => {
          closeWardrobe?.();
          closeWardrobe = openWardrobeModal(ctx.profileId, () => {
            closeWardrobe = null;
            ctx.container.querySelector<HTMLElement>('[data-act="outfits"]')?.focus();
          });
        },
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number) => {
      clearCurrent();
      cleanupCurrent = mountSnakePlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        levelId,
        onBackToMap: () => showMap(),
        onNextLevel: (nextId) => showPlay(nextId),
        onReplay: () => showPlay(levelId),
      });
    };

    showMap();

    return {
      unmount() {
        clearCurrent();
      },
    };
  },
};
