import { appStore, getCosmoGulpTotalStars } from '../../core/storage';
import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { mountCosmoGulpMenuView, type CosmoGulpMenuHandle } from './CosmoGulpMenuView';
import { mountCosmoGulpPlayView, type CosmoGulpPlayHandle } from './CosmoGulpPlayView';
import { renderCosmoGulpCardArtSvg } from './icons';
import {
  MAX_COSMO_GULP_STARS,
  type CosmoGulpBurstId,
  type CosmoGulpMatchConfig,
  type CosmoGulpPilotId,
  type CosmoGulpRingId,
  type CosmoGulpTrailId,
  type CosmoGulpVortexId,
} from './types';

function makeTutorialConfig(profileId: MiniGameContext['profileId']): CosmoGulpMatchConfig {
  const progress = appStore.getProfile(profileId).cosmoGulp;
  return {
    mode: 'tutorial',
    chapterId: 'sunny-toytown',
    partIndex: 1,
    levelId: 0,
    difficulty: 'cozy',
    seed: 1600,
    pilotId: progress.selectedPilotId as CosmoGulpPilotId,
    ringId: progress.selectedRingId as CosmoGulpRingId,
    trailId: progress.selectedTrailId as CosmoGulpTrailId,
    vortexId: progress.selectedVortexId as CosmoGulpVortexId,
    burstId: progress.selectedBurstId as CosmoGulpBurstId,
    kidsAssist: true,
  };
}

export const cosmoGulpGame: MiniGameDefinition = {
  id: 'cosmo-gulp',
  title: 'Cosmo Gulp',
  accentColor: '#0D6A73',
  cardGradient: 'linear-gradient(145deg, #D5EFEA 0%, #ECF6F3 100%)',
  getStarsSummary(profile) {
    return {
      earned: getCosmoGulpTotalStars(profile.cosmoGulp),
      total: MAX_COSMO_GULP_STARS,
    };
  },
  renderCardArtSvg: renderCosmoGulpCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let menuHandle: CosmoGulpMenuHandle | null = null;
    let playHandle: CosmoGulpPlayHandle | null = null;

    const clearCurrent = () => {
      menuHandle?.unmount();
      menuHandle = null;
      playHandle?.unmount();
      playHandle = null;
    };

    const showMenu = () => {
      clearCurrent();
      menuHandle = mountCosmoGulpMenuView({
        container: ctx.container,
        profileId: ctx.profileId,
        onStartMatch: (config) => showPlay(config),
        onStartTutorial: () => showPlay(makeTutorialConfig(ctx.profileId)),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (config: CosmoGulpMatchConfig) => {
      clearCurrent();
      playHandle = mountCosmoGulpPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        config,
        onBackToMenu: showMenu,
        onStartMatch: (nextConfig) => showPlay(nextConfig),
      });
    };

    // First entry launches directly into the skippable zero-text playable tutorial.
    if (!appStore.getProfile(ctx.profileId).cosmoGulp.tutorialSeen) {
      showPlay(makeTutorialConfig(ctx.profileId));
    } else {
      showMenu();
    }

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
