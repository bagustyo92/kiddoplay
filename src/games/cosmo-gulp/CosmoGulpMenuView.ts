import { audioManager } from '../../core/audio';
import {
  appStore,
  COSMO_GULP_CHAPTER_IDS,
  getCosmoGulpTotalStars,
  TOTAL_COSMO_GULP_LEVELS,
} from '../../core/storage';
import type { CosmoGulpDifficulty, ProfileId } from '../../core/types';
import {
  COSMO_GULP_BURSTS,
  COSMO_GULP_CHAPTERS,
  COSMO_GULP_PILOTS,
  COSMO_GULP_RINGS,
  COSMO_GULP_TRAILS,
  COSMO_GULP_VORTICES,
  getPartsForChapter,
} from './catalog';
import { openHangarModal } from './HangarModal';
import {
  CG_ICONS,
  getChapterEmblemSvg,
  renderPilotPortraitSvg,
} from './icons';
import {
  MAX_COSMO_GULP_STARS,
  type CosmoGulpBurstId,
  type CosmoGulpChapterId,
  type CosmoGulpMatchConfig,
  type CosmoGulpPilotId,
  type CosmoGulpRingId,
  type CosmoGulpTrailId,
  type CosmoGulpVortexId,
  type PropArchetypeId,
  type StageGoal,
} from './types';

export interface CosmoGulpMenuOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onStartMatch: (config: CosmoGulpMatchConfig) => void;
  onStartTutorial: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export interface CosmoGulpMenuHandle {
  unmount: () => void;
  refresh: () => void;
}

const AMBIENCE_LABELS: Record<string, string> = {
  morning: 'Morning',
  sunset: 'Sunset',
  tropical: 'Tropical',
  twilight: 'Twilight',
  aurora: 'Aurora',
};

const DIFFICULTIES: readonly { id: CosmoGulpDifficulty; label: string }[] = [
  { id: 'cozy', label: 'Cozy' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'turbo', label: 'Turbo' },
];

function hasAffordableHangarItem(profileId: ProfileId): boolean {
  const prog = appStore.getProfile(profileId).cosmoGulp;
  const coins = prog.coinBank;
  return (
    COSMO_GULP_PILOTS.some((item) => !prog.unlockedPilotIds.includes(item.id) && coins >= item.cost) ||
    COSMO_GULP_RINGS.some((item) => !prog.unlockedRingIds.includes(item.id) && coins >= item.cost) ||
    COSMO_GULP_TRAILS.some((item) => !prog.unlockedTrailIds.includes(item.id) && coins >= item.cost) ||
    COSMO_GULP_VORTICES.some((item) => !prog.unlockedVortexIds.includes(item.id) && coins >= item.cost) ||
    COSMO_GULP_BURSTS.some((item) => !prog.unlockedBurstIds.includes(item.id) && coins >= item.cost)
  );
}

function formatCompactScore(score: number): string {
  if (score >= 100000) return `${Math.round(score / 1000)}k`;
  if (score >= 1000) return `${(score / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(score);
}

const TOY_ICONS: Partial<Record<PropArchetypeId, string>> = {
  'toy-block': CG_ICONS.toyBlock,
  'toy-ball': CG_ICONS.toyBall,
  duck: CG_ICONS.duck,
  cupcake: CG_ICONS.cupcake,
  'gift-box': CG_ICONS.giftBox,
};

/** Picture of a part's goal, the short value under it, and the sentence a screen reader hears. */
function describeGoal(goal: StageGoal, chapterIndex: number): { icon: string; value: string; spoken: string } {
  switch (goal.kind) {
    case 'level':
      return { icon: CG_ICONS.goalLevel, value: `LV${goal.target}`, spoken: `reach level ${goal.target}` };
    case 'collect':
      return {
        icon: TOY_ICONS[goal.archetype] ?? CG_ICONS.giftBox,
        value: `x${goal.target}`,
        spoken: `collect ${goal.target} toys`,
      };
    case 'lead':
      return { icon: CG_ICONS.crown, value: '#1', spoken: 'be number 1' };
    case 'landmark':
      return { icon: getChapterEmblemSvg(chapterIndex), value: '', spoken: 'eat the landmark' };
  }
}

function renderStarPips(earned: number): string {
  let html = '';
  for (let i = 1; i <= 3; i++) {
    html += `<span class="cg-part-star">${i <= earned ? CG_ICONS.star : CG_ICONS.starHollow}</span>`;
  }
  return html;
}

export function mountCosmoGulpMenuView(opts: CosmoGulpMenuOptions): CosmoGulpMenuHandle {
  const { container, profileId, onStartMatch, onStartTutorial, onExitToHub, onOpenParentGate } = opts;

  let unmounted = false;
  let closeHangar: (() => void) | null = null;

  const root = document.createElement('div');
  root.className = 'cg-root cg-menu';
  root.innerHTML = `
    <header class="cg-topbar">
      <div class="cg-topbar-brand">
        <button type="button" class="cg-btn cg-icon-btn" data-action="back" aria-label="Back to hub">
          ${CG_ICONS.back}
        </button>
        <div class="cg-title-group">
          <span class="cg-brand-porthole" aria-hidden="true">${CG_ICONS.chapter1}</span>
          <h1 class="cg-title">Cosmo Gulp</h1>
        </div>
      </div>

      <div class="cg-topbar-actions">
        <div class="cg-stat-pill cg-star-pill" data-el="stars" role="img" aria-label="0 of 70 stars">
          <span class="cg-ico-sm">${CG_ICONS.star}</span>
          <strong data-el="stars-num">0/${MAX_COSMO_GULP_STARS}</strong>
        </div>

        <div class="cg-stat-pill cg-coin-pill" data-el="coins" role="img" aria-label="0 Cosmic Coins">
          <span class="cg-ico-sm">${CG_ICONS.coin}</span>
          <strong data-el="coins-num">0</strong>
        </div>

        <button type="button" class="cg-btn cg-hangar-btn" data-action="hangar" aria-label="Open Alien Hangar">
          <span class="cg-hangar-pilot" data-el="pilot-mini"></span>
          <span class="cg-hangar-label">Hangar</span>
          <span class="cg-afford-dot" data-el="afford-dot" hidden aria-hidden="true"></span>
        </button>

        <button type="button" class="cg-btn cg-icon-btn" data-action="tutorial" aria-label="Play tutorial">
          ${CG_ICONS.tutorial}
        </button>

        <button type="button" class="cg-btn cg-icon-btn" data-action="sound" aria-label="Toggle sound" aria-pressed="true"></button>

        <button type="button" class="cg-btn cg-icon-btn" data-action="parent" aria-label="Parent settings">
          ${CG_ICONS.parentGate}
        </button>
      </div>
    </header>

    <div class="cg-menu-scroll">
      <div class="cg-menu-inner">
        <section class="cg-challenge-bar" aria-label="Challenge mode">
          <div class="cg-diff-group" role="radiogroup" aria-label="Challenge level">
            ${DIFFICULTIES.map(
              (diff) => `
                <button
                  type="button"
                  role="radio"
                  class="cg-btn cg-diff-btn"
                  data-diff="${diff.id}"
                  aria-checked="false"
                >${diff.label}</button>
              `
            ).join('')}
          </div>
          <span class="cg-assist-tag" data-el="assist-tag" hidden>
            <span class="cg-ico-xs">${CG_ICONS.check}</span>
            <span>Kids Assist</span>
          </span>
        </section>

        <main class="cg-chapter-grid" data-el="chapters" aria-label="Chapters"></main>
      </div>
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const starsEl = root.querySelector<HTMLElement>('[data-el="stars"]')!;
  const starsNum = root.querySelector<HTMLElement>('[data-el="stars-num"]')!;
  const coinsEl = root.querySelector<HTMLElement>('[data-el="coins"]')!;
  const coinsNum = root.querySelector<HTMLElement>('[data-el="coins-num"]')!;
  const pilotMini = root.querySelector<HTMLElement>('[data-el="pilot-mini"]')!;
  const affordDot = root.querySelector<HTMLElement>('[data-el="afford-dot"]')!;
  const soundBtn = root.querySelector<HTMLButtonElement>('[data-action="sound"]')!;
  const assistTag = root.querySelector<HTMLElement>('[data-el="assist-tag"]')!;
  const chaptersEl = root.querySelector<HTMLElement>('[data-el="chapters"]')!;

  const buildMatchConfig = (
    mode: CosmoGulpMatchConfig['mode'],
    chapterId: CosmoGulpChapterId,
    partIndex: 1 | 2 | 3 | 4,
    levelId: number,
    seed: number
  ): CosmoGulpMatchConfig => {
    const progress = appStore.getProfile(profileId).cosmoGulp;
    const settings = appStore.getState().cosmoGulpSettings;
    return {
      mode,
      chapterId,
      partIndex,
      levelId,
      difficulty: progress.selectedDifficulty,
      seed,
      pilotId: progress.selectedPilotId as CosmoGulpPilotId,
      ringId: progress.selectedRingId as CosmoGulpRingId,
      trailId: progress.selectedTrailId as CosmoGulpTrailId,
      vortexId: progress.selectedVortexId as CosmoGulpVortexId,
      burstId: progress.selectedBurstId as CosmoGulpBurstId,
      kidsAssist: settings.kidsAssist,
    };
  };

  const syncSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CG_ICONS.soundOff : CG_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  };

  const render = () => {
    if (unmounted) return;
    const progress = appStore.getProfile(profileId).cosmoGulp;
    const settings = appStore.getState().cosmoGulpSettings;
    const totalStars = getCosmoGulpTotalStars(progress);

    starsNum.textContent = `${totalStars}/${MAX_COSMO_GULP_STARS}`;
    starsEl.setAttribute('aria-label', `${totalStars} of ${MAX_COSMO_GULP_STARS} stars`);
    coinsNum.textContent = String(progress.coinBank);
    coinsEl.setAttribute('aria-label', `${progress.coinBank} Cosmic Coins`);
    pilotMini.innerHTML = renderPilotPortraitSvg(progress.selectedPilotId as CosmoGulpPilotId);
    affordDot.hidden = !hasAffordableHangarItem(profileId);
    assistTag.hidden = !settings.kidsAssist;

    syncSound();

    root.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
      const selected = btn.dataset.diff === progress.selectedDifficulty;
      btn.setAttribute('aria-checked', String(selected));
      btn.classList.toggle('is-active', selected);
    });

    const parentUnlockedAll = progress.highestUnlockedLevel >= TOTAL_COSMO_GULP_LEVELS;

    chaptersEl.innerHTML = COSMO_GULP_CHAPTERS.map((chapter) => {
      const parts = getPartsForChapter(chapter.id);
      const chapterStars = parts.reduce((sum, p) => sum + (progress.starsByLevel[p.levelId] ?? 0), 0);
      const chapterRelics = parts.reduce((sum, p) => sum + (progress.relicsByLevel[p.levelId] ?? 0), 0);
      const part4 = parts[3];
      const extrasUnlocked =
        (progress.starsByLevel[part4.levelId] ?? 0) >= 1 ||
        progress.highestUnlockedLevel > part4.levelId ||
        parentUnlockedAll;
      const rivalWon = progress.wonRivalChapters.includes(chapter.id);
      const relicMaster = progress.relicMasterChapters.includes(chapter.id);
      const ambienceLabel = AMBIENCE_LABELS[chapter.ambienceId] ?? chapter.ambienceId;

      return `
        <article
          class="cg-chapter-card cg-chapter-${chapter.index}"
          style="--cg-ch-accent: ${chapter.accentHex};"
          aria-labelledby="cg-ch-title-${chapter.index}"
        >
          <span class="cg-rivet cg-rivet-tl" aria-hidden="true"></span>
          <span class="cg-rivet cg-rivet-tr" aria-hidden="true"></span>
          <div class="cg-chapter-stripe" aria-hidden="true"></div>

          <header class="cg-chapter-head">
            <span class="cg-chapter-emblem">${getChapterEmblemSvg(chapter.index)}</span>
            <div class="cg-chapter-meta">
              <h2 id="cg-ch-title-${chapter.index}" class="cg-chapter-name">${chapter.name}</h2>
              <span class="cg-ambience-tag">${ambienceLabel}</span>
            </div>
            <div class="cg-chapter-score">
              <span class="cg-ch-stars" role="img" aria-label="${chapterStars} of 12 stars">
                <span class="cg-ico-xs">${CG_ICONS.star}</span>
                <span>${chapterStars}/12</span>
              </span>
              ${
                relicMaster
                  ? `<span class="cg-ch-relic-badge" aria-label="Relic master">${CG_ICONS.relic}</span>`
                  : chapterRelics > 0
                    ? `<span class="cg-ch-relics" aria-label="${chapterRelics} of 12 relics"><span class="cg-ico-xs">${CG_ICONS.relic}</span><span>${chapterRelics}</span></span>`
                    : ''
              }
            </div>
          </header>

          <div class="cg-parts-row" role="group" aria-label="${chapter.name} parts">
            ${parts
              .map((part) => {
                const earned = progress.starsByLevel[part.levelId] ?? 0;
                const bestScore = progress.highScoresByLevel[part.levelId] ?? 0;
                const relics = progress.relicsByLevel[part.levelId] ?? 0;
                const unlocked = part.levelId <= progress.highestUnlockedLevel;
                const isNext = unlocked && earned === 0 && part.levelId === progress.highestUnlockedLevel;
                const goal = describeGoal(part.goal, chapter.index);
                const label = unlocked
                  ? `${chapter.name} Part ${part.partIndex}, ${goal.spoken}, ${part.rivalCount} rivals, ${earned} of 3 stars${bestScore > 0 ? `, best score ${bestScore.toLocaleString()}` : ''}${relics > 0 ? `, ${relics} relics` : ''}`
                  : `${chapter.name} Part ${part.partIndex}, locked, ${goal.spoken}, ${part.rivalCount} rivals`;

                return `
                  <button
                    type="button"
                    class="cg-btn cg-part-btn ${isNext ? 'is-next' : ''} ${earned >= 3 ? 'is-mastered' : ''} ${unlocked ? '' : 'is-locked'}"
                    data-level-id="${part.levelId}"
                    data-chapter-id="${chapter.id}"
                    data-part-index="${part.partIndex}"
                    data-seed="${part.seed}"
                    aria-label="${label}"
                    ${unlocked ? '' : 'disabled'}
                  >
                    <span class="cg-part-num">${unlocked ? part.partIndex : `<span class="cg-ico-xs">${CG_ICONS.lock}</span>`}</span>
                    <span class="cg-part-goal" aria-hidden="true">
                      <span class="cg-part-goal-icon">${goal.icon}</span>
                      ${goal.value ? `<span>${goal.value}</span>` : ''}
                    </span>
                    <span class="cg-part-rivals" aria-hidden="true">
                      <span class="cg-ico-xs">${CG_ICONS.alien}</span>${part.rivalCount}
                    </span>
                    <span class="cg-part-stars" aria-hidden="true">${renderStarPips(earned)}</span>
                    ${
                      bestScore > 0
                        ? `<span class="cg-part-best" aria-hidden="true">
                            <span class="cg-ico-2xs">${CG_ICONS.trophy}</span>
                            <span>${formatCompactScore(bestScore)}</span>
                          </span>`
                        : ''
                    }
                  </button>
                `;
              })
              .join('')}
          </div>

          ${
            extrasUnlocked
              ? `
                <div class="cg-extra-modes" role="group" aria-label="${chapter.name} extra modes">
                  <button
                    type="button"
                    class="cg-btn cg-extra-btn"
                    data-mode="free-sweep"
                    data-chapter-id="${chapter.id}"
                    data-seed="${part4.seed + 501}"
                    aria-label="Free Sweep in ${chapter.name}"
                  >
                    <span class="cg-ico-sm">${CG_ICONS.freeSweep}</span>
                    <span>Free Sweep</span>
                  </button>
                  <button
                    type="button"
                    class="cg-btn cg-extra-btn ${rivalWon ? 'is-won' : ''}"
                    data-mode="rival-scramble"
                    data-chapter-id="${chapter.id}"
                    data-seed="${part4.seed + 907}"
                    aria-label="Rival Scramble in ${chapter.name}${rivalWon ? ', won' : ''}"
                  >
                    <span class="cg-ico-sm">${rivalWon ? CG_ICONS.crown : CG_ICONS.lastStanding}</span>
                    <span>Rival Scramble</span>
                  </button>
                </div>
              `
              : ''
          }
        </article>
      `;
    }).join('');
  };

  root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onExitToHub();
  });

  root.querySelector('[data-action="hangar"]')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    closeHangar?.();
    closeHangar = openHangarModal({
      profileId,
      onClose: () => {
        closeHangar = null;
      },
      onChanged: () => render(),
      onTap: () => audioManager.playTap(),
      onPurchase: () => audioManager.playComboChime(4),
    });
  });

  root.querySelector('[data-action="tutorial"]')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onStartTutorial();
  });

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    syncSound();
    if (!muted) audioManager.playTap();
  });

  root.querySelector('[data-action="parent"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onOpenParentGate();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      const diff = btn.dataset.diff as CosmoGulpDifficulty;
      appStore.setCosmoGulpDifficulty(profileId, diff);
      render();
    });
  });

  chaptersEl.addEventListener('click', (e) => {
    const partBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-level-id]');
    if (partBtn && !partBtn.disabled) {
      audioManager.unlock();
      audioManager.playTap();
      const levelId = Number(partBtn.dataset.levelId);
      const chapterId = partBtn.dataset.chapterId as CosmoGulpChapterId;
      const partIndex = Number(partBtn.dataset.partIndex) as 1 | 2 | 3 | 4;
      const seed = Number(partBtn.dataset.seed);
      onStartMatch(buildMatchConfig('campaign', chapterId, partIndex, levelId, seed));
      return;
    }

    const extraBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-mode]');
    if (extraBtn && !extraBtn.disabled) {
      audioManager.unlock();
      audioManager.playTap();
      const mode = extraBtn.dataset.mode as 'free-sweep' | 'rival-scramble';
      const chapterId = extraBtn.dataset.chapterId as CosmoGulpChapterId;
      const seed = Number(extraBtn.dataset.seed);
      if (!COSMO_GULP_CHAPTER_IDS.includes(chapterId)) return;
      onStartMatch(buildMatchConfig(mode, chapterId, 4, 0, seed));
    }
  });

  render();

  return {
    unmount() {
      unmounted = true;
      closeHangar?.();
      closeHangar = null;
    },
    refresh() {
      render();
    },
  };
}
