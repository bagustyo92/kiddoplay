import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { openBlitzArmoryModal } from './BlitzArmoryModal';
import { mountBlitzMenuView, type BlitzMenuHandle, type BlitzStartConfig } from './BlitzMenuView';
import { mountBlitzPlayView, type BlitzPlayHandle } from './BlitzPlayView';
import { renderBrickBlitzCardArtSvg } from './icons';
import { MAX_BRICK_BLITZ_STARS } from './types';

export const brickBlitzGame: MiniGameDefinition = {
  id: 'brick-blitz',
  title: 'Brick Blitz',
  accentColor: '#2F9E44',
  cardGradient: 'linear-gradient(145deg, #DCFCE7 0%, #BAE6FD 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.brickBlitz.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: MAX_BRICK_BLITZ_STARS };
  },
  renderCardArtSvg: renderBrickBlitzCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let menuHandle: BlitzMenuHandle | null = null;
    let playHandle: BlitzPlayHandle | null = null;
    let closeArmory: (() => void) | null = null;

    const clearCurrent = () => {
      closeArmory?.();
      closeArmory = null;
      menuHandle?.unmount();
      menuHandle = null;
      playHandle?.unmount();
      playHandle = null;
    };

    const openArmory = () => {
      closeArmory?.();
      closeArmory = openBlitzArmoryModal(ctx.profileId, () => {
        closeArmory = null;
      });
    };

    const showMenu = () => {
      clearCurrent();
      menuHandle = mountBlitzMenuView({
        container: ctx.container,
        profileId: ctx.profileId,
        onStartRun: (config) => showPlay(config),
        onOpenArmory: openArmory,
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (startConfig: BlitzStartConfig) => {
      clearCurrent();
      playHandle = mountBlitzPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        startConfig,
        onBackToMenu: showMenu,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    showMenu();

    return {
      unmount() {
        clearCurrent();
      },
      refresh() {
        menuHandle?.refresh();
        playHandle?.refresh();
      },
    };
  },
};
