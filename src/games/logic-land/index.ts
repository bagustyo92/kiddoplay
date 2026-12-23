import { appStore } from '../../core/storage';
import type { LogicWorldId, MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { openPictureSheet } from './glyphs';
import { renderLogicLandCardArtSvg } from './icons';
import { TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { mountLogicMapView } from './LogicMapView';
import { mountLogicPlayView } from './LogicPlayView';
import { logicLandMusic } from './music';
import { openTrophyRoomModal } from './TrophyRoomModal';
import { openWonderIslandModal } from './WonderIslandModal';

export const logicLandGame: MiniGameDefinition = {
  id: 'logic-land',
  title: 'Logic Land',
  accentColor: '#2F66C8',
  cardGradient: 'linear-gradient(180deg, #D3EEDF 0%, #BFE3D0 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.logicLand.starsByStage).reduce((sum, s) => sum + s, 0);
    return {
      earned,
      total: TOTAL_LOGIC_LAND_STAGES * 3,
    };
  },
  renderCardArtSvg: renderLogicLandCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupView: (() => void) | null = null;
    let closeModal: (() => void) | null = null;
    let activeWorldId: LogicWorldId | null = null;
    let pawnWorldId: LogicWorldId | null = null;
    const closePictureSheet = openPictureSheet();

    const settings0 = appStore.getState().logicLandSettings;
    logicLandMusic.start(null, settings0.bgmEnabled);
    const unsubMusic = appStore.subscribe((st) => {
      logicLandMusic.setEnabled(st.logicLandSettings.bgmEnabled);
    });

    const clearCurrent = () => {
      closeModal?.();
      closeModal = null;
      cleanupView?.();
      cleanupView = null;
      ctx.container.innerHTML = '';
    };

    const openIsland = (highlightToyId: string | null = null) => {
      closeModal?.();
      closeModal = openWonderIslandModal({
        profileId: ctx.profileId,
        highlightToyId,
        onClose: () => {
          closeModal = null;
        },
      });
    };

    const openTrophies = () => {
      closeModal?.();
      closeModal = openTrophyRoomModal({
        profileId: ctx.profileId,
        onClose: () => {
          closeModal = null;
        },
      });
    };

    const showMap = () => {
      clearCurrent();
      logicLandMusic.setContext(activeWorldId, false);
      cleanupView = mountLogicMapView({
        container: ctx.container,
        profileId: ctx.profileId,
        initialWorldId: activeWorldId,
        pawnWorldId,
        onSelectWorldChange: (w) => {
          activeWorldId = w;
          pawnWorldId = w ?? pawnWorldId;
          logicLandMusic.setContext(w, false);
        },
        onPlayStage: (stageId) => showPlay(stageId),
        onPlayMixAdventure: () => showPlay(null),
        onOpenIsland: () => openIsland(null),
        onOpenTrophies: () => openTrophies(),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (stageId: number | null) => {
      clearCurrent();
      cleanupView = mountLogicPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        stageId,
        onBackToMap: () => showMap(),
        onPlayStage: (nextStageId) => showPlay(nextStageId),
        onPlayMixAdventure: () => showPlay(null),
        onOpenIslandWithToy: (toyId) => {
          showMap();
          openIsland(toyId);
        },
      });
    };

    showMap();

    return {
      unmount() {
        unsubMusic();
        logicLandMusic.stop();
        clearCurrent();
        closePictureSheet();
      },
    };
  },
};
