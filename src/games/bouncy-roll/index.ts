import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderBouncyRollCardArtSvg } from '../../ui/icons';
import { openCapsuleModal } from './CapsuleModal';
import { TOTAL_ROLL_LEVELS } from './levels';
import { mountRollMap } from './RollMapView';
import { mountRollPlayView } from './RollPlayView';

export const bouncyRollGame: MiniGameDefinition = {
  id: 'bouncy-roll',
  title: 'Bouncy Roll',
  accentColor: '#4FC3F7',
  cardGradient: 'linear-gradient(180deg, #C9F2FF 0%, #7CD6FF 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.roll.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_ROLL_LEVELS * 3 };
  },
  renderCardArtSvg: renderBouncyRollCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeCapsule: (() => void) | null = null;

    const clearCurrent = () => {
      closeCapsule?.();
      closeCapsule = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const openCapsule = () => {
      closeCapsule?.();
      closeCapsule = openCapsuleModal(ctx.profileId, () => {
        closeCapsule = null;
      });
    };

    const showMap = () => {
      clearCurrent();
      cleanupCurrent = mountRollMap({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectLevel: (levelId) => showPlay(levelId),
        onOpenCapsuleModal: openCapsule,
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number) => {
      clearCurrent();
      cleanupCurrent = mountRollPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        levelId,
        onBackToMap: () => showMap(),
        onNextLevel: (nextId) => showPlay(nextId),
        onReplay: () => showPlay(levelId),
        onOpenCapsuleModal: openCapsule,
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
