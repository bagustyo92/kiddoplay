import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { LogicWorldId, ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { getLogicWorld, getStagesForWorld, LOGIC_WORLDS, TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { resolveLabel } from './types';

export interface LogicMapViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialWorldId: LogicWorldId | null;
  onSelectWorldChange: (worldId: LogicWorldId | null) => void;
  onPlayStage: (stageId: number) => void;
  onPlayMixAdventure: () => void;
  onOpenIsland: () => void;
  onOpenTrophies: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export function mountLogicMapView(opts: LogicMapViewOptions): () => void {
  let selectedWorldId: LogicWorldId | null = opts.initialWorldId;

  opts.container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'll-screen ll-map-screen';
  opts.container.appendChild(root);

  const render = () => {
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const progress = state.profiles[opts.profileId].logicLand;
    const totalStars = Object.values(progress.starsByStage).reduce((s, n) => s + n, 0);
    const maxStars = TOTAL_LOGIC_LAND_STAGES * 3;
    const unseenToys = progress.unseenToyIds.length;
    const unseenAch = progress.unseenAchievementIds.length;
    const isMuted = state.audio.muted;

    if (!selectedWorldId) {
      // ---- 9-World Explorer Hub ----
      root.innerHTML = `
        <header class="ll-topbar">
          <div class="ll-topbar-left">
            <button type="button" class="icon-btn ll-hub-btn" aria-label="Home">${ICONS.home}</button>
            <div class="ll-profile-pill">
              <span class="ll-mini-avatar">${renderAvatarSvg(opts.profileId)}</span>
              <span class="ll-star-badge">★ ${totalStars}/${maxStars}</span>
            </div>
          </div>

          <div class="ll-topbar-center">
            <span class="ll-brand-title">Logic Land</span>
          </div>

          <div class="ll-topbar-right">
            <button type="button" class="ll-nav-pill ll-island-pill" aria-label="Wonder Island">
              <span>🏝️</span>
              <span class="ll-pill-num">${progress.unlockedToyIds.length}/36</span>
              ${unseenToys > 0 ? `<span class="ll-notify-dot">${unseenToys}</span>` : ''}
            </button>
            <button type="button" class="ll-nav-pill ll-trophy-pill" aria-label="Trophies">
              <span>🏆</span>
              <span class="ll-pill-num">${progress.unlockedAchievementIds.length}</span>
              ${unseenAch > 0 ? `<span class="ll-notify-dot">${unseenAch}</span>` : ''}
            </button>
            <button type="button" class="icon-btn ll-mute-btn" aria-label="Toggle Sound">
              ${isMuted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button type="button" class="icon-btn ll-gear-btn" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </header>

        <main class="ll-map-body">
          <button type="button" class="ll-mix-banner">
            <span class="ll-mix-dice">🎲</span>
            <div class="ll-mix-copy">
              <strong>${lang === 'en' ? 'Mix Adventure!' : 'Petualangan Mix!'}</strong>
              <span>${lang === 'en' ? '5 Surprise Puzzles across all 9 Worlds' : '5 Puzzle Kejutan dari 9 Dunia'}</span>
            </div>
            <span class="ll-mix-go">▶</span>
          </button>

          <div class="ll-world-grid">
            ${LOGIC_WORLDS.map((world) => {
              const stages = getStagesForWorld(world.id);
              const worldStars = stages.reduce((sum, s) => sum + (progress.starsByStage[s.stageId] ?? 0), 0);
              const clearedCount = stages.filter((s) => (progress.starsByStage[s.stageId] ?? 0) >= 1).length;
              const unlockedStage = progress.unlockedStageByWorld[world.id] ?? 1;
              const crowned = clearedCount >= 10;
              const label = resolveLabel(world.title, lang);
              return `
                <button
                  type="button"
                  class="ll-world-card ${crowned ? 'is-crowned' : ''}"
                  data-world-id="${world.id}"
                  style="--world-grad: ${world.gradient}; --world-accent: ${world.accentColor};"
                >
                  ${crowned ? `<span class="ll-world-crown" aria-label="Mastered">👑</span>` : ''}
                  <div class="ll-world-icon">${world.icon}</div>
                  ${label ? `<div class="ll-world-name">${label}</div>` : ''}
                  <div class="ll-world-meta">
                    <span class="ll-world-stars">★ ${worldStars}/30</span>
                  </div>
                  <div class="ll-stage-dots" aria-hidden="true">
                    ${stages
                      .map((s) => {
                        const earned = progress.starsByStage[s.stageId] ?? 0;
                        const unlocked = s.stageNumber <= unlockedStage;
                        return `<span class="ll-stage-dot ${earned >= 3 ? 'is-gold' : earned >= 1 ? 'is-done' : unlocked ? 'is-open' : ''}"></span>`;
                      })
                      .join('')}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </main>
      `;

      root.querySelector('.ll-hub-btn')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onExitToHub();
      });
      root.querySelector('.ll-mix-banner')?.addEventListener('click', () => {
        audioManager.playPowerUp();
        opts.onPlayMixAdventure();
      });
      root.querySelector('.ll-island-pill')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onOpenIsland();
      });
      root.querySelector('.ll-trophy-pill')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onOpenTrophies();
      });
      root.querySelector('.ll-mute-btn')?.addEventListener('click', () => {
        appStore.toggleMute();
        if (!appStore.getState().audio.muted) audioManager.playTap();
      });
      root.querySelector('.ll-gear-btn')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onOpenParentGate();
      });
      root.querySelectorAll<HTMLButtonElement>('[data-world-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioManager.playTap();
          selectedWorldId = btn.dataset.worldId as LogicWorldId;
          opts.onSelectWorldChange(selectedWorldId);
          render();
        });
      });
    } else {
      // ---- Selected World: 10 Progressive Stages ----
      const world = getLogicWorld(selectedWorldId);
      const stages = getStagesForWorld(world.id);
      const unlockedMax = progress.unlockedStageByWorld[world.id] ?? 1;
      const worldStars = stages.reduce((sum, s) => sum + (progress.starsByStage[s.stageId] ?? 0), 0);
      const worldName = resolveLabel(world.title, lang === 'off' ? 'id' : lang);

      root.innerHTML = `
        <header class="ll-topbar ll-world-topbar" style="--world-grad: ${world.gradient}">
          <div class="ll-topbar-left">
            <button type="button" class="icon-btn ll-back-worlds-btn" aria-label="All Worlds">${ICONS.back}</button>
            <div class="ll-world-header-pill">
              <span class="ll-wh-icon">${world.icon}</span>
              <strong>${worldName}</strong>
            </div>
          </div>

          <div class="ll-topbar-right">
            <div class="ll-star-badge">★ ${worldStars}/30</div>
            <button type="button" class="ll-nav-pill ll-island-pill" aria-label="Wonder Island">
              <span>🏝️</span>
              ${unseenToys > 0 ? `<span class="ll-notify-dot">${unseenToys}</span>` : ''}
            </button>
            <button type="button" class="icon-btn ll-mute-btn" aria-label="Toggle Sound">
              ${isMuted ? ICONS.soundOff : ICONS.soundOn}
            </button>
          </div>
        </header>

        <main class="ll-stage-list-body" style="--world-soft: ${world.softBg}; --world-accent: ${world.accentColor};">
          <div class="ll-stage-grid">
            ${stages
              .map((stage) => {
                const stars = progress.starsByStage[stage.stageId] ?? 0;
                const unlocked = stage.stageNumber <= unlockedMax;
                const isNext = stage.stageNumber === unlockedMax && stars === 0;
                const tierIcon = stage.tier === 1 ? '🌱' : stage.tier === 2 ? '⭐' : '🚀';
                const stageName = resolveLabel(stage.title, lang);
                return `
                  <button
                    type="button"
                    class="ll-stage-card ${unlocked ? 'is-open' : 'is-locked'} ${isNext ? 'is-frontier' : ''} ${stars >= 3 ? 'is-perfect' : ''}"
                    data-stage-id="${stage.stageId}"
                    ${unlocked ? '' : 'disabled'}
                  >
                    <div class="ll-stage-top-row">
                      <span class="ll-stage-num">${stage.stageNumber}</span>
                      <span class="ll-stage-tier">${tierIcon}</span>
                    </div>
                    <div class="ll-stage-icon">${unlocked ? stage.icon : '🔒'}</div>
                    ${stageName ? `<div class="ll-stage-title">${stageName}</div>` : ''}
                    <div class="ll-stage-stars">
                      ${[1, 2, 3]
                        .map((i) => `<span class="ll-mini-star ${stars >= i ? 'is-lit' : ''}">★</span>`)
                        .join('')}
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </main>
      `;

      root.querySelector('.ll-back-worlds-btn')?.addEventListener('click', () => {
        audioManager.playTap();
        selectedWorldId = null;
        opts.onSelectWorldChange(null);
        render();
      });
      root.querySelector('.ll-island-pill')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onOpenIsland();
      });
      root.querySelector('.ll-mute-btn')?.addEventListener('click', () => {
        appStore.toggleMute();
        if (!appStore.getState().audio.muted) audioManager.playTap();
      });
      root.querySelectorAll<HTMLButtonElement>('[data-stage-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sid = Number(btn.dataset.stageId);
          audioManager.playTap();
          opts.onPlayStage(sid);
        });
      });
    }
  };

  const unsubscribe = appStore.subscribe(() => render());
  render();

  return () => {
    unsubscribe();
    root.remove();
  };
}
