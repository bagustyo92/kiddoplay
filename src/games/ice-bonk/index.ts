import { getIceBonkTotalStars } from '../../core/storage';
import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { mountIceBonkMenuView, type IceBonkMenuHandle } from './IceBonkMenuView';
import { mountIceBonkPlayView, type IceBonkPlayHandle } from './IceBonkPlayView';
import { renderIceBonkCardArtSvg } from './icons';
import { MAX_ICE_BONK_STARS, type IceBonkMatchConfig } from './types';

export const iceBonkGame: MiniGameDefinition = {
  id: 'ice-bonk',
  title: 'Ice Bonk',
  accentColor: '#0D6499',
  cardGradient: 'linear-gradient(145deg, #D5EAF7 0%, #EAF4FA 100%)',
  getStarsSummary(profile) {
    return {
      earned: getIceBonkTotalStars(profile.iceBonk),
      total: MAX_ICE_BONK_STARS,
    };
  },
  renderCardArtSvg: renderIceBonkCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let menuHandle: IceBonkMenuHandle | null = null;
    let playHandle: IceBonkPlayHandle | null = null;

    const clearCurrent = () => {
      menuHandle?.unmount();
      menuHandle = null;
      playHandle?.unmount();
      playHandle = null;
    };

    const showMenu = () => {
      clearCurrent();
      menuHandle = mountIceBonkMenuView({
        container: ctx.container,
        profileId: ctx.profileId,
        onStartMatch: (config) => showPlay(config),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (config: IceBonkMatchConfig) => {
      clearCurrent();
      playHandle = mountIceBonkPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        config,
        onBackToMenu: showMenu,
        onStartMatch: (nextConfig) => showPlay(nextConfig),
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
