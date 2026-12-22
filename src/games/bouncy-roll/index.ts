import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { openCapsuleModal } from './CapsuleModal';
import { renderBouncyRollCardArtSvg } from './icons';
import { TOTAL_ROLL_LEVELS } from './levels';
import { mountRollMap } from './RollMapView';
import { mountRollPlayView } from './RollPlayView';

export const bouncyRollGame: MiniGameDefinition = {
  id: 'bouncy-roll',
  title: 'Bouncy Roll',
  accentColor: '#3BA7C9',
  cardGradient: 'linear-gradient(180deg, #E4F2F7 0%, #B8E2F0 100%)',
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
      const returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      closeCapsule?.();
      closeCapsule = openCapsuleModal(ctx.profileId, () => {
        closeCapsule = null;
        if (returnFocusTo?.isConnected) {
          returnFocusTo.focus({ preventScroll: true });
        } else {
          ctx.container.querySelector<HTMLElement>('[data-act="capsule"]')?.focus({ preventScroll: true });
        }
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
