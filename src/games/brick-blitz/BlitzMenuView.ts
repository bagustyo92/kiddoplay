import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { BrickBlitzMode, BrickBlitzRunCheckpoint, ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { BLITZ_ICONS, renderSegmentCrestSvg } from './icons';
import { SEGMENTS, getSegmentDef } from './segments';
import { getSegmentTheme } from './themes';
import {
  LEVELS_PER_SEGMENT,
  MAX_BRICK_BLITZ_STARS,
  TOTAL_BRICK_BLITZ_LEVELS,
  TOTAL_SEGMENTS,
} from './types';

export interface BlitzStartConfig {
  mode: BrickBlitzMode;
  segmentIndex: number;
  levelInSegment: number;
  fromCheckpoint?: BrickBlitzRunCheckpoint;
}

export interface BlitzMenuOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onStartRun: (config: BlitzStartConfig) => void;
  onOpenArmory: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export interface BlitzMenuHandle {
  unmount: () => void;
  refresh: () => void;
}

const CHAMFER_GEAR_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <polygon points="10,2 14,2 15,5 18,6 20.5,4.5 22,7.5 19.8,10 19.8,14 22,16.5 20.5,19.5 18,18 15,19 14,22 10,22 9,19 6,18 3.5,19.5 2,16.5 4.2,14 4.2,10 2,7.5 3.5,4.5 6,6 9,5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/>
  <polygon points="12,8 15.5,10 15.5,14 12,16 8.5,14 8.5,10" fill="currentColor"/>
</svg>`;

const TITLE_MARK_SVG = `<svg viewBox="0 0 28 28" aria-hidden="true">
  <polygon points="7,2 21,2 26,7 26,21 21,26 7,26 2,21 2,7" fill="#1F5E4B" stroke="var(--bb-emblem-stroke, #247347)" stroke-width="2.2"/>
  <rect x="6" y="7" width="7" height="4" fill="#5CE070"/>
  <rect x="15" y="7" width="7" height="4" fill="#FFD43B"/>
  <rect x="6" y="13" width="16" height="3.5" fill="#DCE7F0"/>
  <polygon points="8,20 20,20 22,22 20,24 8,24 6,22" fill="#FF8C32"/>
</svg>`;

function formatNum(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString('en-US');
}

function sumSegmentStars(starsByLevel: Record<number, number>, segmentIndex: number): number {
  const startId = segmentIndex * LEVELS_PER_SEGMENT + 1;
  let total = 0;
  for (let i = 0; i < LEVELS_PER_SEGMENT; i++) {
    total += starsByLevel[startId + i] ?? 0;
  }
  return total;
}

function countSegmentLevelsCleared(
  starsByLevel: Record<number, number>,
  segmentIndex: number
): number {
  const startId = segmentIndex * LEVELS_PER_SEGMENT + 1;
  let count = 0;
  for (let i = 0; i < LEVELS_PER_SEGMENT; i++) {
    if ((starsByLevel[startId + i] ?? 0) > 0) count++;
  }
  return count;
}

export function mountBlitzMenuView(opts: BlitzMenuOptions): BlitzMenuHandle {
  const { container, profileId, onStartRun, onOpenArmory, onExitToHub, onOpenParentGate } = opts;

  let unmounted = false;

  const render = () => {
    if (unmounted) return;
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const bb = state.profiles[profileId].brickBlitz;
    const settings = state.brickBlitzSettings;

    const totalStars = Object.values(bb.starsByLevel).reduce((sum, n) => sum + n, 0);
    const starPct = Math.round((totalStars / MAX_BRICK_BLITZ_STARS) * 100);
    const continueSegIdx = Math.max(0, Math.min(TOTAL_SEGMENTS - 1, bb.highestUnlockedSegment - 1));
    const continueSeg = getSegmentDef(continueSegIdx);
    const checkpoint = bb.checkpoint;

    const hasRecords =
      bb.totalBricksSmashed > 0 ||
      bb.bestCampaignScore > 0 ||
      bb.bestIronmanScore > 0 ||
      bb.bestIronmanLevel > 0 ||
      totalStars > 0;

    const prevScroll = container.querySelector<HTMLElement>('.bb-menu-scroll')?.scrollTop ?? 0;

    const checkpointBannerHtml = checkpoint
      ? (() => {
          const cpSeg = getSegmentDef(checkpoint.segmentIndex);
          const maxH = checkpoint.mode === 'ironman' ? 1 : 3;
          const heartsHtml = Array.from({ length: maxH }, (_, i) =>
            `<span class="bb-heart-icon ${i < checkpoint.hearts ? 'is-full' : 'is-empty'}">${
              i < checkpoint.hearts ? BLITZ_ICONS.heartFull : BLITZ_ICONS.heartEmpty
            }</span>`
          ).join('');
          return `
            <section class="bb-resume-banner" aria-label="Saved Break Checkpoint">
              <div class="bb-resume-info">
                <div class="bb-resume-kicker">
                  <span class="bb-inline-icon">${BLITZ_ICONS.resume}</span>
                  <span>${checkpoint.mode === 'ironman' ? 'Ironman' : 'Campaign'}</span>
                </div>
                <strong class="bb-resume-title">
                  Seg ${cpSeg.number} &middot; Lv ${checkpoint.levelInSegment + 1}
                </strong>
                <div class="bb-resume-meta">
                  <span class="bb-hearts-row" aria-label="${checkpoint.hearts} of ${maxH} hearts">${heartsHtml}</span>
                  <span>${formatNum(checkpoint.score)}</span>
                  ${checkpoint.nextLaunchBalls > 1 ? `<span>+${checkpoint.nextLaunchBalls - 1} Ball</span>` : ''}
                </div>
              </div>
              <div class="bb-resume-actions">
                <button type="button" class="bb-btn bb-btn-accent" data-action="resume-checkpoint">
                  <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
                  <span>Resume</span>
                </button>
                <button type="button" class="bb-icon-btn" data-action="discard-checkpoint" aria-label="Discard Saved Run">
                  ${BLITZ_ICONS.close}
                </button>
              </div>
            </section>
          `;
        })()
      : '';

    container.innerHTML = `
      <div class="screen bb-screen bb-menu-screen">
        <header class="bb-topbar">
          <div class="bb-topbar-left">
            <button
              type="button"
              class="bb-icon-btn"
              data-action="back-hub"
              aria-label="Back to KiddoPlay Hub"
            >
              ${BLITZ_ICONS.back}
            </button>
            <div
              class="bb-profile-chip"
              role="img"
              style="--bb-avatar-border:${profileDef.borderColor}; --bb-avatar-bg:${profileDef.softBg};"
              aria-label="${profileDef.label}"
            >
              ${renderAvatarSvg(profileId)}
            </div>
          </div>

          <div class="bb-brand-mark">
            <span class="bb-brand-emblem">${TITLE_MARK_SVG}</span>
            <h1 class="bb-brand-title">Brick Blitz</h1>
          </div>

          <div class="bb-topbar-right">
            <button
              type="button"
              class="bb-btn bb-btn-surface bb-armory-btn"
              data-action="open-armory"
              aria-label="Open Vault Armory"
            >
              <span class="bb-inline-icon">${BLITZ_ICONS.armory}</span>
              <span class="bb-armory-label">Armory</span>
            </button>
            <button
              type="button"
              class="bb-icon-btn"
              data-action="toggle-mute"
              aria-label="${state.audio.muted ? 'Unmute Sound' : 'Mute Sound'}"
              aria-pressed="${state.audio.muted ? 'true' : 'false'}"
            >
              ${state.audio.muted ? BLITZ_ICONS.soundOff : BLITZ_ICONS.soundOn}
            </button>
            <button
              type="button"
              class="bb-icon-btn"
              data-action="open-parent-gate"
              aria-label="Parent Settings"
            >
              ${CHAMFER_GEAR_SVG}
            </button>
          </div>
        </header>

        <main class="bb-menu-scroll">
          <div class="bb-menu-inner">
            ${checkpointBannerHtml}

            <section class="bb-modes-grid" aria-label="Game Modes">
              <article class="bb-mode-hero">
                <div class="bb-mode-head">
                  <div class="bb-mode-title-row">
                    <span class="bb-inline-icon bb-emerald-icon">${BLITZ_ICONS.campaign}</span>
                    <h2>Campaign</h2>
                  </div>
                  <div class="bb-star-counter" aria-label="${totalStars} of ${MAX_BRICK_BLITZ_STARS} stars earned">
                    <span class="bb-inline-icon bb-accent-icon">${BLITZ_ICONS.starFull}</span>
                    <strong>${totalStars}</strong>
                    <span class="bb-muted">/${MAX_BRICK_BLITZ_STARS}</span>
                  </div>
                </div>

                <div class="bb-rule-pills" aria-label="Campaign Rules">
                  <span class="bb-rule-pill">
                    <span class="bb-heart-icon is-full">${BLITZ_ICONS.heartFull}</span>
                    <span>3</span>
                  </span>
                  <span class="bb-rule-pill">8 Worlds</span>
                  <span class="bb-rule-pill">10 Lv</span>
                </div>

                <div class="bb-progress-block">
                  <div class="bb-progress-labels">
                    <span>Seg ${bb.highestUnlockedSegment}/${TOTAL_SEGMENTS}</span>
                    <strong>${starPct}%</strong>
                  </div>
                  <div class="bb-progress-track" role="progressbar" aria-valuenow="${totalStars}" aria-valuemin="0" aria-valuemax="${MAX_BRICK_BLITZ_STARS}">
                    <span class="bb-progress-fill" style="width:${starPct}%;"></span>
                  </div>
                </div>

                <div class="bb-mode-footer">
                  <button
                    type="button"
                    class="bb-btn bb-btn-primary"
                    data-start-seg="${continueSegIdx}"
                  >
                    <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
                    <span>Play Seg ${continueSeg.number}</span>
                  </button>
                  ${
                    settings.kidsAssist
                      ? `<span class="bb-assist-tag">
                          <span class="bb-inline-icon">${BLITZ_ICONS.kidsAssist}</span>
                          <span>Kids Assist</span>
                        </span>`
                      : ''
                  }
                </div>
              </article>

              <article class="bb-mode-ironman">
                <div class="bb-mode-head">
                  <div class="bb-mode-title-row">
                    <span class="bb-inline-icon bb-crimson-icon">${BLITZ_ICONS.ironman}</span>
                    <h2>Ironman</h2>
                  </div>
                  <span class="bb-ironman-rule">
                    <span class="bb-heart-icon is-full">${BLITZ_ICONS.heartFull}</span>
                    <span>1</span>
                  </span>
                </div>

                <div class="bb-ironman-best">
                  ${
                    bb.bestIronmanLevel > 0 || bb.bestIronmanScore > 0
                      ? `
                        <div class="bb-stat-pair">
                          <span class="bb-stat-k">Best</span>
                          <strong>Lv ${bb.bestIronmanLevel}/${TOTAL_BRICK_BLITZ_LEVELS}</strong>
                        </div>
                        <div class="bb-stat-pair">
                          <span class="bb-stat-k">Score</span>
                          <strong>${formatNum(bb.bestIronmanScore)}</strong>
                        </div>
                      `
                      : `<div class="bb-rule-pills">
                          <span class="bb-rule-pill is-danger">Lv 1-${TOTAL_BRICK_BLITZ_LEVELS}</span>
                          <span class="bb-rule-pill is-danger">1 Life</span>
                        </div>`
                  }
                </div>

                <div class="bb-mode-footer">
                  <button
                    type="button"
                    class="bb-btn bb-btn-danger"
                    data-action="start-ironman"
                  >
                    <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
                    <span>Play</span>
                  </button>
                </div>
              </article>
            </section>

            <section class="bb-segments-section" aria-label="Campaign Segments">
              <div class="bb-section-head">
                <h2>Worlds</h2>
                <span class="bb-section-sub">${bb.highestUnlockedSegment}/${TOTAL_SEGMENTS}</span>
              </div>

              <div class="bb-segments-grid">
                ${SEGMENTS.map((seg) => {
                  const theme = getSegmentTheme(seg.index);
                  const unlocked = seg.number <= bb.highestUnlockedSegment;
                  const segStars = sumSegmentStars(bb.starsByLevel, seg.index);
                  const clearedCount = countSegmentLevelsCleared(bb.starsByLevel, seg.index);
                  const bestScore = bb.bestScoreBySegment[seg.number] ?? 0;

                  return `
                    <article
                      class="bb-seg-card ${unlocked ? 'is-unlocked' : 'is-locked'}"
                      style="--seg-primary:${theme.primary}; --seg-border:${theme.border}; --seg-accent:${theme.accent};"
                    >
                      <div class="bb-seg-state-bar" aria-hidden="true"></div>
                      <div class="bb-seg-top">
                        <div class="bb-seg-crest">${renderSegmentCrestSvg(seg.index)}</div>
                        <div class="bb-seg-heading">
                          <span class="bb-seg-num">Seg ${seg.number}</span>
                          <h3 class="bb-seg-name">${seg.name}</h3>
                        </div>
                      </div>

                      <div class="bb-seg-metrics">
                        <span class="bb-seg-stars" aria-label="${segStars} of 30 stars">
                          <span class="bb-inline-icon bb-accent-icon">${BLITZ_ICONS.starFull}</span>
                          <strong>${segStars}</strong>/30
                        </span>
                        ${
                          bestScore > 0
                            ? `<span class="bb-seg-best">${formatNum(bestScore)}</span>`
                            : clearedCount > 0
                              ? `<span class="bb-seg-best">${clearedCount}/10</span>`
                              : ''
                        }
                      </div>

                      <div class="bb-seg-action">
                        ${
                          unlocked
                            ? `
                              <button
                                type="button"
                                class="bb-btn bb-seg-play-btn"
                                data-start-seg="${seg.index}"
                              >
                                <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
                                <span>Play</span>
                              </button>
                            `
                            : `
                              <button
                                type="button"
                                class="bb-btn bb-seg-play-btn is-locked"
                                disabled
                              >
                                <span class="bb-inline-icon">${BLITZ_ICONS.lock}</span>
                                <span>Seg ${seg.number - 1}</span>
                              </button>
                            `
                        }
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </section>

            <section class="bb-records-strip" aria-label="Hall of Records">
              <div class="bb-records-head">
                <span class="bb-inline-icon bb-accent-icon">${BLITZ_ICONS.trophy}</span>
                <h2>Records</h2>
              </div>
              ${
                hasRecords
                  ? `
                    <dl class="bb-records-grid">
                      <div class="bb-record-item">
                        <dt>Campaign</dt>
                        <dd>${formatNum(bb.bestCampaignScore)}</dd>
                      </div>
                      <div class="bb-record-item">
                        <dt>Ironman</dt>
                        <dd>${bb.bestIronmanLevel > 0 ? `Lv ${bb.bestIronmanLevel}` : '0'}</dd>
                      </div>
                      <div class="bb-record-item">
                        <dt>Max Balls</dt>
                        <dd>${bb.maxSimultaneousBalls > 0 ? formatNum(bb.maxSimultaneousBalls) : '0'}</dd>
                      </div>
                      <div class="bb-record-item">
                        <dt>Bricks</dt>
                        <dd>${formatNum(bb.totalBricksSmashed)}</dd>
                      </div>
                    </dl>
                  `
                  : `<p class="bb-records-empty">No records yet.</p>`
              }
            </section>
          </div>
        </main>
      </div>
    `;

    const scrollEl = container.querySelector<HTMLElement>('.bb-menu-scroll');
    if (scrollEl && prevScroll > 0) {
      scrollEl.scrollTop = prevScroll;
    }

    container.querySelector('[data-action="back-hub"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('[data-action="open-armory"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenArmory();
    });

    container.querySelector('[data-action="toggle-mute"]')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('[data-action="open-parent-gate"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelector('[data-action="resume-checkpoint"]')?.addEventListener('click', () => {
      const cp = appStore.getProfile(profileId).brickBlitz.checkpoint;
      if (!cp) return;
      audioManager.unlock();
      audioManager.playTap();
      onStartRun({
        mode: cp.mode,
        segmentIndex: cp.segmentIndex,
        levelInSegment: cp.levelInSegment,
        fromCheckpoint: cp,
      });
    });

    container.querySelector('[data-action="discard-checkpoint"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      appStore.clearBrickBlitzCheckpoint(profileId);
    });

    container.querySelector('[data-action="start-ironman"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onStartRun({
        mode: 'ironman',
        segmentIndex: 0,
        levelInSegment: 0,
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-start-seg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const segIdx = Number(btn.dataset.startSeg);
        if (!Number.isInteger(segIdx) || segIdx < 0 || segIdx >= TOTAL_SEGMENTS) return;
        audioManager.unlock();
        audioManager.playTap();
        onStartRun({
          mode: 'campaign',
          segmentIndex: segIdx,
          levelInSegment: 0,
        });
      });
    });
  };

  const unsubscribe = appStore.subscribe(() => {
    render();
  });

  render();

  return {
    unmount() {
      unmounted = true;
      unsubscribe();
    },
    refresh() {
      render();
    },
  };
}
