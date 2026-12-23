import type { MiniGameContext, MiniGameDefinition, MiniGameHandle } from '../../core/types';
import { renderJellyBlocksCardArtSvg } from './icons';
import { mountJellyModePicker } from './JellyModePicker';
import { mountJellyPlayView } from './JellyPlayView';
import type { JellyBlocksMode, SpeedPreset, TimerPreset } from './types';

export const TOTAL_JELLY_STARS = 6;

export const jellyBlocksGame: MiniGameDefinition = {
  id: 'jelly-blocks',
  title: 'Jelly Blocks',
  accentColor: '#FF7EB6',
  cardGradient: 'linear-gradient(180deg, #FFECEE 0%, #FFDBE5 100%)',
  getStarsSummary(profile) {
    const jb = profile.jellyBlocks;
    return {
      earned: jb.starsFalling + jb.starsPlacement,
      total: TOTAL_JELLY_STARS,
    };
  },
  renderCardArtSvg: renderJellyBlocksCardArtSvg,
  mount(ctx: MiniGameContext): MiniGameHandle {
    let cleanupCurrent: (() => void) | null = null;
    let lastSpeed: SpeedPreset = 'medium';
    let lastTimer: TimerPreset = 120;

    const clearCurrent = () => {
      cleanupCurrent?.();
      cleanupCurrent = null;
    };

    const showPicker = (returnFrom?: JellyBlocksMode) => {
      clearCurrent();
      cleanupCurrent = mountJellyModePicker({
        container: ctx.container,
        profileId: ctx.profileId,
        initialSpeed: lastSpeed,
        initialTimer: lastTimer,
        returnFrom,
        onStartMode: ({ mode, speedPreset, timerPreset }) => {
          lastSpeed = speedPreset;
          lastTimer = timerPreset;
          showPlay(mode, speedPreset, timerPreset);
        },
        onExitToHub: ctx.onExitToHub,
        onOpenParentGate: ctx.onOpenParentGate,
      });
    };

    const showPlay = (mode: JellyBlocksMode, speedPreset: SpeedPreset, timerPreset: TimerPreset) => {
      clearCurrent();
      cleanupCurrent = mountJellyPlayView({
        container: ctx.container,
        profileId: ctx.profileId,
        mode,
        speedPreset,
        timerPreset,
        onBackToPicker: () => showPicker(mode),
        onReplay: () => showPlay(mode, speedPreset, timerPreset),
      });
    };

    showPicker();

    return {
      unmount() {
        clearCurrent();
      },
    };
  },
};
