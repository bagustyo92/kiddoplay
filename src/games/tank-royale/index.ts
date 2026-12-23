import { appStore } from '../../core/storage';
import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderTankRoyaleCardArtSvg } from './icons';
import { TOTAL_TANK_ROYALE_STAGES } from './chapters';
import { openTankGarageModal } from './GarageModal';
import { mountTankBattleView } from './TankBattleView';
import { mountTankMenuView } from './TankMenuView';
import type { BattleStartConfig } from './types';

export const tankRoyaleGame: MiniGameDefinition = {
  id: 'tank-royale',
  title: 'Tank Royale',
  accentColor: '#8DA64B',
  cardGradient: 'linear-gradient(180deg, #C5E9F5 0%, #8BB86D 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.tankRoyale.starsByStage).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_TANK_ROYALE_STAGES * 3 };
  },
  renderCardArtSvg: renderTankRoyaleCardArtSvg,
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
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      closeGarage?.();
      closeGarage = openTankGarageModal(ctx.profileId, () => {
        closeGarage = null;
        if (opener && opener.isConnected) {
          opener.focus();
        } else {
          ctx.container.querySelector<HTMLElement>('[data-action="garage"]')?.focus();
        }
      });
    };

    const startTutorial = () => {
      const progress = appStore.getProfile(ctx.profileId).tankRoyale;
      showBattle({
        mode: 'tutorial',
        biomeId: 'valley',
        alliance: 'duel',
        stageId: null,
        stageName: 'Tutorial',
        enemyCount: 1,
        enemyTier: 0,
        aiAccuracy: 0.4,
        seed: 777,
        progress,
        easyAim: true,
      });
    };

    const showMenu = () => {
      clearCurrent();
      cleanupCurrent = mountTankMenuView({
        container: ctx.container,
        profileId: ctx.profileId,
        onStartBattle: (cfg) => showBattle(cfg),
        onStartTutorial: startTutorial,
        onOpenGarage: openGarage,
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showBattle = (config: BattleStartConfig) => {
      clearCurrent();
      cleanupCurrent = mountTankBattleView({
        container: ctx.container,
        profileId: ctx.profileId,
        config,
        onBackToMenu: () => showMenu(),
        onStartNextBattle: (nextCfg) => showBattle(nextCfg),
        onOpenGarage: openGarage,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    // First time entering Tank Royale -> launch straight into the skippable Interactive Playable Tutorial (+100 coins)!
    if (!appStore.getProfile(ctx.profileId).tankRoyale.cameraTutorialSeen) {
      startTutorial();
    } else {
      showMenu();
    }

    return {
      unmount() {
        clearCurrent();
      },
    };
  },
};
