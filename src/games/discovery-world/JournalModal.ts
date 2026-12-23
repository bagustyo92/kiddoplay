import { appStore } from '../../core/storage';
import type { DiscoveryLabelLang, DiscoveryZoneId, ProfileId } from '../../core/types';
import {
  DISCOVERY_EXPERIMENTS,
  DISCOVERY_ZONES,
  TOTAL_DISCOVERY_STARS,
  getLocalizedLabel,
  getZoneStars,
} from './catalog';
import { escapeHtml, holdFocus } from './dialog';
import { CONTROLS, drawIcon, drawStarIcon, drawing } from './icons';
import type { DiscoveryAudioBridge, DiscoveryStarDef, DiscoveryZoneDef } from './types';

export interface DiscoveryJournalModalOptions {
  profileId: ProfileId;
  audio: DiscoveryAudioBridge;
  onJumpToZone: (zoneId: DiscoveryZoneId) => void;
  onClose: () => void;
}

function specimenCard(exp: DiscoveryStarDef, found: boolean, lang: DiscoveryLabelLang): string {
  if (!found) {
    const tryText = getLocalizedLabel(lang, 'Coba!', 'Try!');
    return `
      <li class="dw-slot">
        <span class="dw-slot-shape">${drawStarIcon(exp)}</span>
        <button type="button" class="dw-go" data-jump-zone="${exp.zoneId}" aria-label="Try ${escapeHtml(exp.labelEn)}">
          ${CONTROLS.play}${tryText ? `<span>${escapeHtml(tryText)}</span>` : ''}
        </button>
      </li>
    `;
  }
  const title = getLocalizedLabel(lang, exp.labelId, exp.labelEn);
  const fact = getLocalizedLabel(lang, exp.factId, exp.factEn);
  return `
    <li class="dw-specimen" style="--dw-pin: ${exp.stampColor};">
      <span class="dw-specimen-art">${drawStarIcon(exp)}</span>
      <span class="dw-specimen-star">${drawing('star')}</span>
      ${title ? `<h4>${escapeHtml(title)}</h4><p>${escapeHtml(fact)}</p>` : ''}
    </li>
  `;
}

function drawer(zone: DiscoveryZoneDef, earned: ReadonlySet<string>, lang: DiscoveryLabelLang): string {
  const stars = getZoneStars(zone.id);
  const title = getLocalizedLabel(lang, zone.labelId, zone.labelEn);
  const tags = stars
    .filter((s) => !s.isExperiment)
    .map((star) => {
      const won = earned.has(star.id);
      return `
        <li class="dw-pip${won ? ' is-won' : ''}" aria-label="${escapeHtml(star.labelEn)}${won ? ', done' : ''}">
          ${drawStarIcon(star)}${drawing(won ? 'star' : 'starEmpty')}
        </li>
      `;
    })
    .join('');
  return `
    <section class="dw-drawer-row" aria-label="${escapeHtml(zone.labelEn)}">
      <header class="dw-drawer-head">
        <span class="dw-plate">
          ${drawIcon(zone.icon)}
          ${title ? `<h3>${escapeHtml(title)}</h3>` : ''}
          <span class="dw-plate-count">${stars.filter((s) => earned.has(s.id)).length}/${stars.length}</span>
        </span>
        <ul class="dw-pips">${tags}</ul>
      </header>
      <ul class="dw-specimens">
        ${stars
          .filter((s) => s.isExperiment)
          .map((exp) => specimenCard(exp, earned.has(exp.id), lang))
          .join('')}
      </ul>
    </section>
  `;
}

export function openDiscoveryJournalModal({
  profileId,
  audio,
  onJumpToZone,
  onClose,
}: DiscoveryJournalModalOptions): () => void {
  appStore.markDiscoveryJournalSeen(profileId);

  const state = appStore.getState();
  const progress = state.profiles[profileId].discoveryWorld;
  const lang = state.discoveryWorldSettings.labelLang;
  const earned = new Set(progress.earnedStarIds);
  const found = DISCOVERY_EXPERIMENTS.filter((exp) => earned.has(exp.id)).length;
  const title = getLocalizedLabel(lang, 'Jurnal Penemuan', 'Discovery Journal');

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop dw-overlay';
  overlay.innerHTML = `
    <div class="dw-cabinet dw-journal" role="dialog" aria-modal="true" aria-label="Discovery Journal" tabindex="-1">
      <header class="dw-cabinet-head">
        <span class="dw-cabinet-icon">${drawing('notebook')}</span>
        ${title ? `<h2>${escapeHtml(title)}</h2>` : ''}
        <span class="dw-tally">${drawing('flask')}${found}/${DISCOVERY_EXPERIMENTS.length}</span>
        <span class="dw-tally">${drawing('star')}${progress.earnedStarIds.length}/${TOTAL_DISCOVERY_STARS}</span>
        <button type="button" class="dw-key dw-close" aria-label="Close">${CONTROLS.close}</button>
      </header>
      <div class="dw-cabinet-body">
        ${DISCOVERY_ZONES.map((zone) => drawer(zone, earned, lang)).join('')}
      </div>
    </div>
  `;

  let closed = false;
  let releaseFocus = (): void => undefined;
  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    overlay.remove();
    onClose();
  };
  const tapClose = () => {
    audio.playUiTap();
    close();
  };

  overlay.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === overlay || target.closest('.dw-close')) {
      tapClose();
      return;
    }
    const zoneId = target.closest<HTMLElement>('[data-jump-zone]')?.dataset.jumpZone;
    if (!zoneId) return;
    audio.playUiTap();
    close();
    onJumpToZone(zoneId as DiscoveryZoneId);
  });

  document.body.appendChild(overlay);
  releaseFocus = holdFocus(overlay.querySelector<HTMLElement>('.dw-cabinet')!, tapClose);
  return close;
}
