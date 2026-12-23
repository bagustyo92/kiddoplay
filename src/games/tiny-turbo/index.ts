import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { openTurboGarageModal } from './GarageModal';
import { renderTinyTurboCardArtSvg } from './icons';
import { TOTAL_TURBO_LEVELS } from './levels';
import { mountTurboMap } from './TurboMapView';
import { mountTurboPlayView } from './TurboPlayView';

export const tinyTurboGame: MiniGameDefinition = {
  id: 'tiny-turbo',
  title: 'Tiny Turbo',
  accentColor: '#C62F2F',
  cardGradient: 'linear-gradient(180deg, #F1F1EC 0%, #E0E1D9 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.turbo.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_TURBO_LEVELS * 3 };
  },
  renderCardArtSvg: renderTinyTurboCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeGarage: (() => void) | null = null;

    const clearCurrent = () => {
      closeGarage?.();
      closeGarage = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const openGarage = (onAfterClose?: () => void) => {
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      closeGarage?.();
      closeGarage = openTurboGarageModal(ctx.profileId, () => {
        closeGarage = null;
        if (onAfterClose) {
          onAfterClose();
        } else if (opener && ctx.container.contains(opener)) {
          opener.focus();
        } else {
          ctx.container.querySelector<HTMLElement>('[data-act="garage"]')?.focus();
        }
      });
    };

    const showMap = () => {
      clearCurrent();
      cleanupCurrent = mountTurboMap({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectLevel: (levelId) => showPlay(levelId),
        onOpenGarage: () => openGarage(),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number) => {
      clearCurrent();
      cleanupCurrent = mountTurboPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        levelId,
        onBackToMap: () => showMap(),
        onNextLevel: (nextId) => showPlay(nextId),
        onReplay: () => showPlay(levelId),
        onOpenGarage: (onAfterClose) => openGarage(onAfterClose),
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
