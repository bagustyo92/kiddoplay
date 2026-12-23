import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderMagicTraceCardArtSvg } from './icons';
import { mountFreeDrawView } from './FreeDrawView';
import { openStickerAlbumModal } from './StickerAlbumModal';
import { mountTracePlayView } from './TracePlayView';
import { mountTraceShelfView } from './TraceShelfView';
import { TOTAL_MAGIC_TRACE_SHEETS, getMagicTraceSheet } from './catalog';
import { releaseTools } from './tools';
import type { MagicTraceCategoryId } from './types';

export const magicTraceGame: MiniGameDefinition = {
  id: 'magic-trace',
  title: 'Magic Trace',
  accentColor: '#3D4FB8',
  cardGradient: 'linear-gradient(180deg, #FFFAEB 0%, #E7C08C 100%)',
  getStarsSummary(profile) {
    return {
      earned: profile.magicTrace.completedSheetIds.length,
      total: TOTAL_MAGIC_TRACE_SHEETS,
    };
  },
  renderCardArtSvg: renderMagicTraceCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeModal: (() => void) | null = null;
    let activeCategory: MagicTraceCategoryId = 'prewriting';

    const clearCurrent = () => {
      closeModal?.();
      closeModal = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const openAlbum = () => {
      closeModal?.();
      closeModal = openStickerAlbumModal({
        profileId: ctx.profileId,
        initialCategory: activeCategory,
        onJumpToSheet: (sheetId) => {
          activeCategory = getMagicTraceSheet(sheetId).category;
          showPlay(sheetId);
        },
        onClose: () => {
          closeModal = null;
        },
      });
    };

    const showShelf = () => {
      clearCurrent();
      cleanupCurrent = mountTraceShelfView({
        container: ctx.container,
        profileId: ctx.profileId,
        initialCategory: activeCategory,
        onSelectCategory: (cat) => {
          activeCategory = cat;
        },
        onSelectSheet: (sheetId) => {
          activeCategory = getMagicTraceSheet(sheetId).category;
          showPlay(sheetId);
        },
        onOpenFreeDraw: () => showFreeDraw(),
        onOpenAlbum: () => openAlbum(),
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (sheetId: string) => {
      clearCurrent();
      activeCategory = getMagicTraceSheet(sheetId).category;
      cleanupCurrent = mountTracePlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        sheetId,
        onBackToShelf: () => showShelf(),
        onSelectSheet: (nextId) => showPlay(nextId),
      });
    };

    const showFreeDraw = () => {
      clearCurrent();
      cleanupCurrent = mountFreeDrawView({
        container: ctx.container,
        profileId: ctx.profileId,
        onBackToShelf: () => showShelf(),
      });
    };

    showShelf();

    return {
      unmount() {
        clearCurrent();
        releaseTools();
      },
    };
  },
};
