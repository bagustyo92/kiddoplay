import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderMathPlayCardArtSvg } from '../../ui/icons';
import { TOTAL_MATH_STARS } from './levels';
import { mountMathMapView } from './MathMapView';
import { mountMathPlayView } from './MathPlayView';
import { openStickerWorldModal } from './StickerWorldModal';

export const mathPlayGame: MiniGameDefinition = {
  id: 'math-play',
  title: 'Math Play',
  accentColor: '#EC4899',
  cardGradient: 'linear-gradient(155deg, #FFF5CC 0%, #FFD6EC 52%, #C9EEFF 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.mathPlay.starsByStage).reduce((sum, s) => sum + s, 0);
    return { earned, total: TOTAL_MATH_STARS };
  },
  renderCardArtSvg: renderMathPlayCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupView: (() => void) | null = null;
    let closeStickerModal: (() => void) | null = null;

    const clearView = () => {
      cleanupView?.();
      cleanupView = null;
    };

    const openStickers = (highlightStickerId?: string | null) => {
      closeStickerModal?.();
      closeStickerModal = openStickerWorldModal({
        profileId: ctx.profileId,
        highlightStickerId,
        onClose: () => {
          closeStickerModal = null;
        },
      });
    };

    const showMap = () => {
      clearView();
      cleanupView = mountMathMapView({
        container: ctx.container,
        profileId: ctx.profileId,
        onSelectStage: (stageId) => showPlay(stageId),
        onOpenStickerWorld: () => openStickers(null),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (stageId: number | null) => {
      clearView();
      cleanupView = mountMathPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        stageId,
        onBackToMap: () => showMap(),
        onPlayStage: (nextStageId) => showPlay(nextStageId),
        onOpenStickerWorld: (highlightId) => openStickers(highlightId),
      });
    };

    showMap();

    return {
      unmount() {
        closeStickerModal?.();
        closeStickerModal = null;
        clearView();
      },
    };
  },
};
