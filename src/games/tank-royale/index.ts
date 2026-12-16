import { appStore } from '../../core/storage';
import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderTankRoyaleCardArtSvg } from '../../ui/icons';
import { TOTAL_TANK_ROYALE_STAGES } from './chapters';
import { openTankGarageModal } from './GarageModal';
import { mountTankBattleView } from './TankBattleView';
import { mountTankMenuView } from './TankMenuView';
import type { BattleStartConfig } from './types';

export const tankRoyaleGame: MiniGameDefinition = {
  id: 'tank-royale',
  title: 'Tank Royale',
  accentColor: '#FF6B35',
  cardGradient: 'linear-gradient(145deg, #2D9CDB 0%, #56CCF2 46%, #45C968 100%)',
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
      closeGarage?.();
      closeGarage = openTankGarageModal(ctx.profileId, () => {
        closeGarage = null;
      });
    };

    const startTutorial = () => {
      const progress = appStore.getProfile(ctx.profileId).tankRoyale;
      showBattle({
        mode: 'tutorial',
        biomeId: 'valley',
        alliance: 'duel',
        stageId: null,
        stageName: '🎓 Tutorial',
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
