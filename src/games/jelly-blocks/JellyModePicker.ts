import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { TIMER_PRESETS } from './pieces';
import type { JellyBlocksMode, SpeedPreset, TimerPreset } from './types';

export interface JellyModePickerOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialSpeed: SpeedPreset;
  initialTimer: TimerPreset;
  onStartMode: (opts: { mode: JellyBlocksMode; speedPreset: SpeedPreset; timerPreset: TimerPreset }) => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

function renderFallingModeArtSvg(): string {
  return `<svg viewBox="0 0 220 132" aria-hidden="true">
    <rect x="34" y="10" width="152" height="114" rx="20" fill="#FFFFFF" opacity="0.72" stroke="#79C9F2" stroke-width="3.5"/>
    <!-- Falling arrow trails -->
    <path d="M96 22 V36 M110 18 V36 M124 22 V36" stroke="#B388FF" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="3 5"/>
    <!-- Falling T piece -->
    <g transform="translate(74, 38)">
      <rect x="0" y="0" width="24" height="24" rx="7" fill="#B388FF" stroke="#6C3AC7" stroke-width="2.2"/>
      <rect x="24" y="0" width="24" height="24" rx="7" fill="#B388FF" stroke="#6C3AC7" stroke-width="2.2"/>
      <rect x="48" y="0" width="24" height="24" rx="7" fill="#B388FF" stroke="#6C3AC7" stroke-width="2.2"/>
      <rect x="24" y="24" width="24" height="24" rx="7" fill="#B388FF" stroke="#6C3AC7" stroke-width="2.2"/>
      <circle cx="32" cy="11" r="2.2" fill="#2B2D42"/>
      <circle cx="40" cy="11" r="2.2" fill="#2B2D42"/>
      <path d="M33 16 Q36 19 39 16" fill="none" stroke="#2B2D42" stroke-width="1.8" stroke-linecap="round"/>
    </g>
    <!-- Bottom stacked jelly row -->
    <rect x="48" y="92" width="24" height="24" rx="7" fill="#FF6B8B" stroke="#C92A54" stroke-width="2.2"/>
    <rect x="74" y="92" width="24" height="24" rx="7" fill="#4ED986" stroke="#1D8F4B" stroke-width="2.2"/>
    <rect x="124" y="92" width="24" height="24" rx="7" fill="#4FC3F7" stroke="#1477AE" stroke-width="2.2"/>
    <rect x="150" y="92" width="24" height="24" rx="7" fill="#FFD93D" stroke="#C69100" stroke-width="2.2"/>
  </svg>`;
}

function renderPlacementModeArtSvg(): string {
  return `<svg viewBox="0 0 220 132" aria-hidden="true">
    <rect x="34" y="10" width="152" height="114" rx="20" fill="#FFFFFF" opacity="0.72" stroke="#FF98B9" stroke-width="3.5"/>
    <!-- 4x3 mini grid preview -->
    <g transform="translate(52, 22)">
      <rect x="0" y="0" width="24" height="24" rx="6" fill="#F1F6FA"/>
      <rect x="28" y="0" width="24" height="24" rx="6" fill="#4ED986" stroke="#1D8F4B" stroke-width="2"/>
      <rect x="56" y="0" width="24" height="24" rx="6" fill="#F1F6FA"/>
      <rect x="84" y="0" width="24" height="24" rx="6" fill="#4FC3F7" stroke="#1477AE" stroke-width="2"/>

      <rect x="0" y="28" width="24" height="24" rx="6" fill="#FF9F43" stroke="#C8620B" stroke-width="2"/>
      <rect x="28" y="28" width="24" height="24" rx="6" fill="#FFF3B0" stroke="#FFB703" stroke-width="2.2" stroke-dasharray="4 3"/>
      <rect x="56" y="28" width="24" height="24" rx="6" fill="#FFF3B0" stroke="#FFB703" stroke-width="2.2" stroke-dasharray="4 3"/>
      <rect x="84" y="28" width="24" height="24" rx="6" fill="#4FC3F7" stroke="#1477AE" stroke-width="2"/>

      <rect x="0" y="56" width="24" height="24" rx="6" fill="#FF9F43" stroke="#C8620B" stroke-width="2"/>
      <rect x="28" y="56" width="24" height="24" rx="6" fill="#FF6B8B" stroke="#C92A54" stroke-width="2"/>
      <rect x="56" y="56" width="24" height="24" rx="6" fill="#F1F6FA"/>
      <rect x="84" y="56" width="24" height="24" rx="6" fill="#F1F6FA"/>
    </g>
    <!-- Floating dragged candy block + timer badge -->
    <g transform="translate(102, 64) rotate(-8)">
      <rect x="0" y="0" width="26" height="26" rx="7" fill="#FFD93D" stroke="#C69100" stroke-width="2.4"/>
      <rect x="26" y="0" width="26" height="26" rx="7" fill="#FFD93D" stroke="#C69100" stroke-width="2.4"/>
      <circle cx="9" cy="12" r="2.2" fill="#2B2D42"/>
      <circle cx="17" cy="12" r="2.2" fill="#2B2D42"/>
      <path d="M10 17 Q13 20 16 17" fill="none" stroke="#2B2D42" stroke-width="1.8" stroke-linecap="round"/>
    </g>
    <g transform="translate(174, 24)">
      <circle cx="0" cy="0" r="16" fill="#FFF8E1" stroke="#FF9F43" stroke-width="3"/>
      <path d="M0 -8 V0 L6 4" fill="none" stroke="#D96B16" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

function renderStarsRow(earned: number): string {
  return [1, 2, 3]
    .map((n) => `<span class="jb-mini-star">${n <= earned ? ICONS.starFilled : ICONS.starEmpty}</span>`)
    .join('');
}

function formatTimerLabel(seconds: TimerPreset): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function mountJellyModePicker({
  container,
  profileId,
  initialSpeed,
  initialTimer,
  onStartMode,
  onExitToHub,
  onOpenParentGate,
}: JellyModePickerOptions): () => void {
  let selectedSpeed: SpeedPreset = initialSpeed;
  let selectedTimer: TimerPreset = initialTimer;

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const prog = state.profiles[profileId].jellyBlocks;

    container.innerHTML = `
      <div class="screen jb-picker-screen">
        <div class="top-bar">
          <div class="top-actions">
            <button class="icon-btn back-btn" type="button" aria-label="Back to Hub">
              ${ICONS.home}
            </button>
            <div
              class="avatar-pill jb-avatar-static"
              style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};"
              aria-label="${profileDef.label}"
            >
              <span class="avatar-pill-icon">${renderAvatarSvg(profileId)}</span>
            </div>
          </div>

          <div class="top-actions">
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="jb-picker-body">
          <div class="jb-mode-grid">
            <!-- Card 1: Falling Mode -->
            <div class="jb-mode-card jb-mode-falling">
              <div class="jb-mode-header">
                <div class="jb-stars-row" aria-label="Stars earned">${renderStarsRow(prog.starsFalling)}</div>
                ${
                  prog.bestScoreFalling > 0
                    ? `<div class="jb-best-pill"><span class="jb-crown-icon">${ICONS.crown}</span><span>${prog.bestScoreFalling}</span></div>`
                    : ''
                }
              </div>

              <div class="jb-mode-art">${renderFallingModeArtSvg()}</div>

              <div class="jb-preset-row" role="group" aria-label="Falling Speed">
                <button
                  class="jb-preset-pill ${selectedSpeed === 'slow' ? 'active' : ''}"
                  type="button"
                  data-speed="slow"
                  aria-label="Slow speed"
                >🐢</button>
                <button
                  class="jb-preset-pill ${selectedSpeed === 'medium' ? 'active' : ''}"
                  type="button"
                  data-speed="medium"
                  aria-label="Medium speed"
                >🐰</button>
                <button
                  class="jb-preset-pill ${selectedSpeed === 'fast' ? 'active' : ''}"
                  type="button"
                  data-speed="fast"
                  aria-label="Fast speed"
                >🐆</button>
              </div>

              <button class="jb-play-btn jb-play-falling" type="button" data-start-mode="falling" aria-label="Play Falling Mode">
                <span class="jb-play-icon">${ICONS.play}</span>
              </button>
            </div>

            <!-- Card 2: Placement Mode -->
            <div class="jb-mode-card jb-mode-placement">
              <div class="jb-mode-header">
                <div class="jb-stars-row" aria-label="Stars earned">${renderStarsRow(prog.starsPlacement)}</div>
                ${
                  prog.bestScorePlacement > 0
                    ? `<div class="jb-best-pill"><span class="jb-crown-icon">${ICONS.crown}</span><span>${prog.bestScorePlacement}</span></div>`
                    : ''
                }
              </div>

              <div class="jb-mode-art">${renderPlacementModeArtSvg()}</div>

              <div class="jb-preset-row" role="group" aria-label="Countdown Timer">
                ${TIMER_PRESETS.map(
                  (sec) => `
                  <button
                    class="jb-preset-pill jb-timer-pill ${selectedTimer === sec ? 'active' : ''}"
                    type="button"
                    data-timer="${sec}"
                    aria-label="${formatTimerLabel(sec)} timer"
                  >⏱ ${formatTimerLabel(sec)}</button>`
                ).join('')}
              </div>

              <button class="jb-play-btn jb-play-placement" type="button" data-start-mode="placement" aria-label="Play Placement Mode">
                <span class="jb-play-icon">${ICONS.play}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('.back-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        selectedSpeed = btn.dataset.speed as SpeedPreset;
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        selectedTimer = Number(btn.dataset.timer) as TimerPreset;
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-start-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const mode = btn.dataset.startMode as JellyBlocksMode;
        onStartMode({
          mode,
          speedPreset: selectedSpeed,
          timerPreset: selectedTimer,
        });
      });
    });
  };

  render();
  const unsub = appStore.subscribe(() => render());
  return () => unsub();
}
