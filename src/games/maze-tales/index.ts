import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderMazeTalesCardArtSvg } from '../../ui/icons';
import { TOTAL_MAZE_LEVELS } from './chapters';
import { openMazeHatClosetModal } from './HatClosetModal';
import { mountMazeMapView } from './MazeMapView';
import { mountMazePlayView } from './MazePlayView';
import { openStoryAlbumModal } from './StoryAlbumModal';
import { storyMusic } from './storyMusic';
import type { ChapterId } from './types';

export const mazeTalesGame: MiniGameDefinition = {
  id: 'maze-tales',
  title: 'Maze Tales',
  accentColor: '#3AA64B',
  cardGradient: 'linear-gradient(180deg, #D5F8BA 0%, #58C870 100%)',
  getStarsSummary(profile) {
    const earned = Object.values(profile.mazeTales.starsByLevel).reduce((sum, n) => sum + n, 0);
    return { earned, total: TOTAL_MAZE_LEVELS * 3 };
  },
  renderCardArtSvg: renderMazeTalesCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let closeModal: (() => void) | null = null;

    const clearCurrent = () => {
      closeModal?.();
      closeModal = null;
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const openAlbum = (chapterId: ChapterId) => {
      closeModal?.();
      closeModal = openStoryAlbumModal(ctx.profileId, chapterId, () => {
        closeModal = null;
      });
    };

    const openCloset = () => {
      closeModal?.();
      closeModal = openMazeHatClosetModal(ctx.profileId, () => {
        closeModal = null;
      });
    };

    const showMap = (chapterId: ChapterId | null = null) => {
      clearCurrent();
      cleanupCurrent = mountMazeMapView({
        container: ctx.container,
        profileId: ctx.profileId,
        initialChapterId: chapterId,
        onSelectEpisode: (levelId) => showPlay(levelId),
        onOpenAlbum: openAlbum,
        onOpenCloset: openCloset,
        onExitToHub: () => {
          storyMusic.stop();
          ctx.onExitToHub();
        },
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (levelId: number) => {
      clearCurrent();
      cleanupCurrent = mountMazePlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        levelId,
        onBackToMap: (chapterId) => showMap(chapterId),
        onNextLevel: (nextId) => showPlay(nextId),
        onReplay: () => showPlay(levelId),
        onOpenCloset: openCloset,
      });
    };

    showMap(null);

    return {
      unmount() {
        clearCurrent();
        storyMusic.stop();
      },
    };
  },
};
