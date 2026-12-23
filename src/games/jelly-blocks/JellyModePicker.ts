import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { CONTROL_ICONS, modeSceneSvg, OBJECT_ICONS, speedSvg, timerSvg } from './icons';
import { TIMER_PRESETS } from './pieces';
import { mountStudio } from './studio';
import type { JellyBlocksMode, SpeedPreset, TimerPreset } from './types';

export interface JellyModePickerOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialSpeed: SpeedPreset;
  initialTimer: TimerPreset;
  /** Set when the child comes back from a round: that game's button gets the focus again. */
  returnFrom?: JellyBlocksMode;
  onStartMode: (opts: { mode: JellyBlocksMode; speedPreset: SpeedPreset; timerPreset: TimerPreset }) => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const SPEEDS: ReadonlyArray<readonly [SpeedPreset, string]> = [
  ['slow', 'Slow'],
  ['medium', 'Medium'],
  ['fast', 'Fast'],
];

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const choice = (attr: string, value: string | number, label: string, inner: string): string => `
  <button class="jb-choice" type="button" data-${attr}="${value}" aria-label="${label}" aria-pressed="false">${inner}</button>`;

function gameHtml(mode: JellyBlocksMode, label: string, choicesLabel: string, choices: string): string {
  return `
    <section class="jb-game jb-game-${mode}" aria-label="${label}">
      <div class="jb-game-scene">${modeSceneSvg(mode)}</div>
      <div class="jb-game-tally">
        <span class="jb-stars" role="img"></span>
        <span class="jb-best" role="img" hidden><span class="jb-best-icon">${OBJECT_ICONS.crown}</span><b></b></span>
      </div>
      <button class="jb-btn jb-btn-main jb-go" type="button" data-start-mode="${mode}" aria-label="Play ${label}">${CONTROL_ICONS.play}</button>
      <div class="jb-choices" role="group" aria-label="${choicesLabel}">${choices}</div>
    </section>`;
}

export function mountJellyModePicker({
  container,
  profileId,
  initialSpeed,
  initialTimer,
  returnFrom,
  onStartMode,
  onExitToHub,
  onOpenParentGate,
}: JellyModePickerOptions): () => void {
  let speedPreset = initialSpeed;
  let timerPreset = initialTimer;

  container.innerHTML = `
    <div class="jb-root jb-menu">
      <canvas class="jb-studio" aria-hidden="true"></canvas>
      <header class="jb-bar">
        <button class="jb-btn" type="button" data-act="home" aria-label="All games">${CONTROL_ICONS.home}</button>
        <h1 class="jb-title">Jelly Blocks</h1>
        <button class="jb-btn" type="button" data-act="sound" aria-label="Sound"></button>
        <button class="jb-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="jb-games">
        ${gameHtml(
          'falling',
          'Falling jelly',
          'Speed',
          SPEEDS.map(([id, label]) => choice('speed', id, label, `<span class="jb-animal">${speedSvg(id)}</span>`)).join('')
        )}
        ${gameHtml(
          'placement',
          'Jelly tray',
          'Time',
          TIMER_PRESETS.map((sec) =>
            choice('timer', sec, clock(sec), `<span class="jb-timer">${timerSvg(sec / 180)}</span><span class="jb-time">${clock(sec)}</span>`)
          ).join('')
        )}
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');

  const syncChoices = () => {
    container.querySelectorAll<HTMLElement>('.jb-choice').forEach((btn) => {
      const on = btn.dataset.speed === speedPreset || btn.dataset.timer === String(timerPreset);
      btn.setAttribute('aria-pressed', String(on));
    });
  };

  const syncStore = () => {
    const state = appStore.getState();
    const prog = state.profiles[profileId].jellyBlocks;
    soundBtn.innerHTML = state.audio.muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!state.audio.muted));
    const tally = (mode: JellyBlocksMode, earned: number, best: number) => {
      const stars = find<HTMLElement>(`.jb-game-${mode} .jb-stars`);
      stars.setAttribute('aria-label', `${earned} of 3 stars`);
      stars.innerHTML = [1, 2, 3].map((n) => (n <= earned ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow)).join('');
      const bestEl = find<HTMLElement>(`.jb-game-${mode} .jb-best`);
      bestEl.hidden = best <= 0;
      bestEl.setAttribute('aria-label', `Best ${best}`);
      bestEl.querySelector('b')!.textContent = String(best);
    };
    tally('falling', prog.starsFalling, prog.bestScoreFalling);
    tally('placement', prog.starsPlacement, prog.bestScorePlacement);
  };

  const tap = (selector: string, action: (btn: HTMLButtonElement) => void) => {
    container.querySelectorAll<HTMLButtonElement>(selector).forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        action(btn);
      });
    });
  };

  tap('[data-act="home"]', onExitToHub);
  tap('[data-act="parent"]', onOpenParentGate);
  tap('[data-speed]', (btn) => {
    speedPreset = btn.dataset.speed as SpeedPreset;
    syncChoices();
  });
  tap('[data-timer]', (btn) => {
    timerPreset = Number(btn.dataset.timer) as TimerPreset;
    syncChoices();
  });
  tap('[data-start-mode]', (btn) => {
    onStartMode({ mode: btn.dataset.startMode as JellyBlocksMode, speedPreset, timerPreset });
  });
  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  syncChoices();
  syncStore();
  const closeStudio = mountStudio(find<HTMLCanvasElement>('.jb-studio'), find<HTMLElement>('.jb-menu'));
  if (returnFrom) find<HTMLElement>(`[data-start-mode="${returnFrom}"]`).focus({ preventScroll: true });

  const unsubStore = appStore.subscribe(syncStore);

  return () => {
    unsubStore();
    closeStudio();
  };
}
