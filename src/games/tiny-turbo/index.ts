import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderTinyTurboCardArtSvg } from '../../ui/icons';
import { openTurboGarageModal } from './GarageModal';
import { TOTAL_TURBO_LEVELS } from './levels';
import { mountTurboMap } from './TurboMapView';
import { mountTurboPlayView } from './TurboPlayView';

export const tinyTurboGame: MiniGameDefinition = {
  id: 'tiny-turbo',
  title: 'Tiny Turbo',
  accentColor: '#FF5E5B',
  cardGradient: 'linear-gradient(180deg, #FFE49E 0%, #FF8E6E 100%)',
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

    const openGarage = () => {
      closeGarage?.();
      closeGarage = openTurboGarageModal(ctx.profileId, () => {
        closeGarage = null;
      });
    };

    const showMap = () => {
      clearCurrent();
      cleanupCurrent = mountTurboMap({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectLevel: (levelId) => showPlay(levelId),
        onOpenGarage: openGarage,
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
        onOpenGarage: openGarage,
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
