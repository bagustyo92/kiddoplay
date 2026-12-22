import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { openHangarModal } from './HangarModal';
import { renderStarPopCardArtSvg } from './icons';
import { TOTAL_STAR_POP_LEVELS } from './levels';
import { mountStarPopMap } from './StarPopMapView';
import { mountStarPopPlayView } from './StarPopPlayView';

export const starPopGame: MiniGameDefinition = {
  id: 'star-pop',
  title: 'Star Pop',
  accentColor: '#647EE0',
  cardGradient: 'linear-gradient(180deg, #141C42 0%, #2D468A 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.starPop.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_STAR_POP_LEVELS * 3 };
  },
  renderCardArtSvg: renderStarPopCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeHangar: (() => void) | null = null;

    const clearCurrent = () => {
      closeHangar?.();
      closeHangar = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const showMap = () => {
      clearCurrent();
      cleanupCurrent = mountStarPopMap({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectLevel: (levelId) => showPlay(levelId),
        onOpenHangar: () => {
          closeHangar?.();
          closeHangar = openHangarModal(ctx.profileId, () => {
            closeHangar = null;
            ctx.container.querySelector<HTMLElement>('[data-act="hangar"]')?.focus();
          });
        },
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number) => {
      clearCurrent();
      cleanupCurrent = mountStarPopPlayView({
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
