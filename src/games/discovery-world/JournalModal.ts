import { appStore } from '../../core/storage';
import type { DiscoveryZoneId, ProfileId } from '../../core/types';
import {
  DISCOVERY_EXPERIMENTS,
  DISCOVERY_ZONES,
  TOTAL_DISCOVERY_STARS,
  getLocalizedLabel,
  getZoneStars,
} from './catalog';
import type { DiscoveryAudioBridge } from './types';

export interface DiscoveryJournalModalOptions {
  profileId: ProfileId;
  audio: DiscoveryAudioBridge;
  onJumpToZone: (zoneId: DiscoveryZoneId) => void;
  onClose: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openDiscoveryJournalModal({
  profileId,
  audio,
  onJumpToZone,
  onClose,
}: DiscoveryJournalModalOptions): () => void {
  // Clear unseen experiment badge dots immediately on open
  appStore.markDiscoveryJournalSeen(profileId);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop dw-modal-backdrop';

  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', handleKeyDown);
    overlay.remove();
    onClose();
  };

  const handleKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      audio.playUiTap();
      close();
    }
  };

  const render = () => {
    const state = appStore.getState();
    const progress = state.profiles[profileId].discoveryWorld;
    const settings = state.discoveryWorldSettings;
    const lang = settings.labelLang;
    const earnedSet = new Set(progress.earnedStarIds);

    const totalEarnedStars = progress.earnedStarIds.length;
    const discoveredExperiments = DISCOVERY_EXPERIMENTS.filter((exp) => earnedSet.has(exp.id)).length;
    const titleText = getLocalizedLabel(lang, 'Jurnal Penemuan', 'Discovery Journal');
    const tryText = getLocalizedLabel(lang, 'Coba!', 'Try!');
    const mysteryText = getLocalizedLabel(lang, 'Eksperimen Rahasia', 'Mystery Experiment');

    const zoneSectionsHtml = DISCOVERY_ZONES.map((zone) => {
      const zoneStars = getZoneStars(zone.id);
      const mainStars = zoneStars.filter((s) => !s.isExperiment);
      const experiments = zoneStars.filter((s) => s.isExperiment);
      const zoneEarned = zoneStars.filter((s) => earnedSet.has(s.id)).length;
      const zoneTitle = getLocalizedLabel(lang, zone.labelId, zone.labelEn);

      const mainPipsHtml = mainStars
        .map((star) => {
          const isEarned = earnedSet.has(star.id);
          const starLabel = getLocalizedLabel(lang, star.labelId, star.labelEn);
          return `
            <span
              class="dw-journal-main-pip ${isEarned ? 'is-earned' : ''}"
              title="${escapeHtml(starLabel || star.labelEn)}"
              aria-label="${escapeHtml(starLabel || star.labelEn)}"
            >
              <span class="dw-journal-pip-icon">${star.icon}</span>
              <span class="dw-journal-pip-star">${isEarned ? '★' : '☆'}</span>
            </span>
          `;
        })
        .join('');

      const cardsHtml = experiments
        .map((exp) => {
          const isEarned = earnedSet.has(exp.id);
          const expTitle = getLocalizedLabel(lang, exp.labelId, exp.labelEn);
          const expFact = getLocalizedLabel(lang, exp.factId, exp.factEn);

          if (isEarned) {
            return `
              <article
                class="dw-exp-card is-discovered"
                style="--dw-stamp-color: ${exp.stampColor};"
              >
                <span class="dw-exp-stamp" aria-hidden="true">✓</span>
                <div class="dw-exp-icon-wrap">
                  <span class="dw-exp-icon">${exp.icon}</span>
                </div>
                ${
                  lang !== 'off'
                    ? `
                      <h4 class="dw-exp-title">${escapeHtml(expTitle)}</h4>
                      <p class="dw-exp-fact">${escapeHtml(expFact)}</p>
                    `
                    : `<span class="dw-exp-stars-only" aria-hidden="true">⭐</span>`
                }
              </article>
            `;
          }

          return `
            <article class="dw-exp-card is-mystery" style="--dw-zone-accent: ${zone.accent};">
              <div class="dw-exp-mystery-badge" aria-hidden="true">?</div>
              <div class="dw-exp-icon-wrap is-locked">
                <span class="dw-exp-icon">${exp.icon}</span>
              </div>
              ${
                lang !== 'off'
                  ? `<h4 class="dw-exp-title is-mystery-title">${escapeHtml(mysteryText)}</h4>`
                  : ''
              }
              <button
                type="button"
                class="dw-exp-jump-btn"
                data-jump-zone="${zone.id}"
                style="--dw-zone-accent: ${zone.accent};"
                aria-label="${escapeHtml(zone.labelEn)}"
              >
                <span aria-hidden="true">▶</span>
                ${tryText ? `<span>${escapeHtml(tryText)}</span>` : ''}
              </button>
            </article>
          `;
        })
        .join('');

      return `
        <section class="dw-journal-zone" style="--dw-zone-accent: ${zone.accent};">
          <div class="dw-journal-zone-head">
            <div class="dw-journal-zone-title">
              <span class="dw-journal-zone-icon" style="background: ${zone.gradient};">${zone.icon}</span>
              ${zoneTitle ? `<h3>${escapeHtml(zoneTitle)}</h3>` : ''}
              <span class="dw-journal-zone-stars">⭐ ${zoneEarned}/6</span>
            </div>
            <div class="dw-journal-main-pips" aria-label="Main Activity Stars">
              ${mainPipsHtml}
            </div>
          </div>
          <div class="dw-exp-grid">
            ${cardsHtml}
          </div>
        </section>
      `;
    }).join('');

    overlay.innerHTML = `
      <div class="modal-card dw-modal-card dw-journal-card" role="dialog" aria-modal="true" aria-label="Discovery Journal">
        <div class="dw-modal-header">
          <div class="dw-modal-title-group">
            <span class="dw-modal-badge-icon" aria-hidden="true">📓</span>
            ${titleText ? `<h2>${escapeHtml(titleText)}</h2>` : ''}
          </div>
          <div class="dw-modal-header-right">
            <span class="dw-progress-chip dw-chip-exp">🔬 ${discoveredExperiments}/${DISCOVERY_EXPERIMENTS.length}</span>
            <span class="dw-progress-chip dw-chip-star">⭐ ${totalEarnedStars}/${TOTAL_DISCOVERY_STARS}</span>
            <button type="button" class="modal-close-btn dw-modal-close" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="dw-journal-body">
          ${zoneSectionsHtml}
        </div>
      </div>
    `;

    overlay.querySelector('.dw-modal-close')?.addEventListener('click', () => {
      audio.playUiTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-jump-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const zoneId = btn.dataset.jumpZone as DiscoveryZoneId | undefined;
        if (!zoneId) return;
        audio.playUiTap();
        close();
        onJumpToZone(zoneId);
      });
    });
  };

  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) {
      audio.playUiTap();
      close();
    }
  });

  window.addEventListener('keydown', handleKeyDown);
  document.body.appendChild(overlay);
  render();

  return close;
}
