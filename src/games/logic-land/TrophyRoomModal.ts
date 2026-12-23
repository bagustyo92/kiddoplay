import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { LOGIC_ACHIEVEMENTS } from './achievements';
import { holdFocus } from './dialog';
import { picture, plainTitle, shared } from './glyphs';
import { c, l, p } from './glyphs/pen';
import { CONTROLS } from './icons';
import { resolveLabel, type LogicAchievementDef } from './types';
import { worldCrest } from './worlds';

export interface TrophyRoomModalOptions {
  profileId: ProfileId;
  onClose: () => void;
}

const medal = (won: boolean): string => {
  const [one, two, rim, disc, edge] = won ? ['#4E8AE0', '#F0584E', '#FFC23D', '#FFF3D0', '#8F6200'] : ['#A9B6CC', '#C3CDDD', '#B4C0D3', '#DCE3EE', '#5F7090'];
  return shared(
    `medal/${won}`,
    p('M24 2 H44 L58 34 L38 42 Z', one, edge, 3.4) + p('M76 2 H56 L42 34 L62 42 Z', two, edge, 3.4) + c(50, 62, 36, rim, edge) + c(50, 62, 27, disc, edge, 3) + (won ? l('M22 50 C26 40 32 35 40 32', '#FFF3C4', 4) : '')
  );
};

export function openTrophyRoomModal({ profileId, onClose }: TrophyRoomModalOptions): () => void {
  const fresh = new Set(appStore.getProfile(profileId).logicLand.unseenAchievementIds);
  appStore.markLogicAchievementsSeen(profileId);

  const opener = document.activeElement as HTMLElement | null;
  const state = appStore.getState();
  const lang = state.logicLandSettings.labelLang === 'off' ? 'id' : state.logicLandSettings.labelLang;
  const owned = new Set(state.profiles[profileId].logicLand.unlockedAchievementIds);

  const trophy = (a: LogicAchievementDef): string => {
    const won = owned.has(a.id);
    const title = plainTitle(resolveLabel(a.title, lang)).replace('★', lang === 'en' ? ' Stars' : ' Bintang');
    const art = a.worldId
      ? `${picture('👑', { silhouette: !won })}<span class="ll-trophy-crest">${worldCrest(a.worldId)}</span>`
      : `${medal(won)}<span class="ll-trophy-emblem">${picture(a.icon, { silhouette: !won })}</span>`;
    return `
      <button type="button" class="ll-trophy ${won ? 'is-won' : 'is-shut'} ${fresh.has(a.id) ? 'is-fresh' : ''}" data-ach-id="${a.id}" aria-label="${title}. ${resolveLabel(a.description, lang)}">
        <span class="ll-trophy-art ${a.worldId ? 'is-crown' : ''}">${art}</span>
        <span class="ll-trophy-name">${title}</span>
      </button>`;
  };

  const shelves = (title: string, items: readonly LogicAchievementDef[]): string => `
    <section><h3>${title}</h3><div class="ll-shelves">${items.map(trophy).join('')}</div></section>`;

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop ll-root ll-veil';
  overlay.innerHTML = `
    <div class="ll-sheet ll-trophies" role="dialog" aria-modal="true" aria-label="Trophies" tabindex="-1">
      <header class="ll-sheet-bar">
        <span class="ll-sheet-art">${picture('🏆')}</span>
        <h2>${lang === 'en' ? 'Trophy Room' : 'Ruang Piala'}</h2>
        <span class="ll-count"><b>${owned.size}</b><small>/${LOGIC_ACHIEVEMENTS.length}</small></span>
        <button type="button" class="ll-btn ll-close-btn" aria-label="Close">${CONTROLS.close}</button>
      </header>
      <div class="ll-trophy-room">
        ${shelves(lang === 'en' ? 'Crowns' : 'Mahkota', LOGIC_ACHIEVEMENTS.filter((a) => a.category === 'crown'))}
        ${shelves(lang === 'en' ? 'Medals' : 'Medali', LOGIC_ACHIEVEMENTS.filter((a) => a.category !== 'crown'))}
      </div>
    </div>`;

  let closed = false;
  let releaseFocus: () => void = () => {};
  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    overlay.remove();
    onClose();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>('.ll-trophy-pill')?.focus({ preventScroll: true });
  };
  const closeWithTap = () => {
    audioManager.playTap();
    close();
  };

  overlay.querySelector('.ll-close-btn')!.addEventListener('click', closeWithTap);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  overlay.querySelectorAll<HTMLButtonElement>('.ll-trophy').forEach((el) => {
    const won = el.classList.contains('is-won');
    el.addEventListener('click', () => {
      if (won) audioManager.playAchievementUnlock();
      else audioManager.playGentleBoing();
      const cls = won ? 'is-popping' : 'is-wobble';
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    });
  });

  document.body.appendChild(overlay);
  releaseFocus = holdFocus(overlay.querySelector<HTMLElement>('.ll-trophies')!, closeWithTap);

  return close;
}
