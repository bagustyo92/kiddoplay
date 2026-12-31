import { getActiveHubBannerGame, getUnseenNewGames } from '../core/announcements';
import { analytics } from '../core/analytics';
import type { GameLaunchSource } from '../core/analytics/types';
import { audioManager } from '../core/audio';
import { getProfileDef } from '../core/profiles';
import { appStore } from '../core/storage';
import type { MiniGameDefinition, ProfileData, ProfileId } from '../core/types';
import { getShelves } from './categories';
import type { ShelfId } from './categories';
import { ART_TOOLS, KIDS_ICONS, SHELF_EMBLEMS, renderAvatarSvg } from './icons';
import { MAX_NEW_MARKS, bindShellControls, renderShellControls } from './ProfilePicker';

export interface HubViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  games: readonly MiniGameDefinition[];
  onLaunchGame: (game: MiniGameDefinition, fromSource?: GameLaunchSource) => void;
  onSwitchProfile: () => void;
  onOpenParentGate: () => void;
}

const BANNER_LAUNCH_DELAY_MS = 680;

/** Mixes two hex colours. CSS color-mix() is missing on the older iPads children inherit. */
function mixHex(from: string, to: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * amount))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Every accentColor keeps 3:1 against the page through its edge, in both themes. */
function boxPaint(accent: string): string {
  return [
    `--box:${accent}`,
    `--box-edge:${mixHex(accent, '#1B2233', 0.5)}`,
    `--box-night:${mixHex(accent, '#20263A', 0.3)}`,
  ].join(';');
}

function renderBox(game: MiniGameDefinition, shelfId: ShelfId, index: number): string {
  const stars = `
    <span class="kp-stars">
      <span class="kp-star">${KIDS_ICONS.star}</span>
      <span><b data-earned></b>/<span data-total></span></span>
    </span>
  `;
  const go = `<span class="kp-go">${KIDS_ICONS.play}</span>`;
  const foot: Record<ShelfId, string> = {
    action: `${stars}<span class="kp-checkers"></span>`,
    puzzle: stars,
    art: `<span class="kp-tool">${ART_TOOLS[index % ART_TOOLS.length]}</span>${stars}${go}`,
    world: `${stars}${go}`,
  };
  return `
    <li class="kp-cell">
      <button
        class="kp-box"
        type="button"
        data-game-id="${game.id}"
        style="${boxPaint(game.accentColor)}"
      >
        <span class="kp-box-art">${game.renderCardArtSvg()}</span>
        <span class="kp-box-foot">${foot[shelfId]}</span>
        <span class="kp-gift" hidden>${KIDS_ICONS.gift}</span>
      </button>
    </li>
  `;
}

function renderBanner(game: MiniGameDefinition): string {
  return `
    <div class="kp-banner">
      <button class="kp-banner-main" type="button" aria-label="New game: ${game.title}">
        <span class="kp-banner-thumb">${game.renderCardArtSvg()}</span>
        <span class="kp-banner-text">
          <span class="kp-banner-kicker">New</span>
          <strong>${game.title}</strong>
        </span>
        <span class="kp-go">${KIDS_ICONS.play}</span>
      </button>
      <button class="kp-banner-dismiss" type="button" aria-label="Hide new game">
        ${KIDS_ICONS.cross}
      </button>
    </div>
  `;
}

/** A mark on 14 cards means nothing, so past the limit only the banner's game keeps it. */
function getMarkedGameIds(
  games: readonly MiniGameDefinition[],
  profile: ProfileData,
  bannerGame: MiniGameDefinition | null
): Set<string> {
  const unseen = getUnseenNewGames(games, profile);
  if (unseen.length <= MAX_NEW_MARKS) return new Set(unseen.map((game) => game.id));
  return new Set(bannerGame ? [bannerGame.id] : []);
}

export function mountHubView({
  container,
  profileId,
  games,
  onLaunchGame,
  onSwitchProfile,
  onOpenParentGate,
}: HubViewOptions): () => void {
  const shelves = getShelves(games);
  let launchTimer: number | null = null;
  let isRedirecting = false;
  let shownBannerId: string | null = null;

  container.innerHTML = `
    <div class="kp-screen kp-hub">
      <header class="kp-topbar">
        <button class="kp-ctl kp-player" type="button" aria-label="Switch player">
          ${renderAvatarSvg(profileId)}
        </button>
        <h1 class="kp-sr">${getProfileDef(profileId).label}'s games</h1>
        ${renderShellControls()}
      </header>

      <nav class="kp-dock" aria-label="Shelves">
        ${shelves
          .map(
            (shelf) => `
              <button
                class="kp-dock-btn kp-paint-${shelf.id}"
                type="button"
                data-shelf="${shelf.id}"
                aria-label="${shelf.label}"
              >${SHELF_EMBLEMS[shelf.id]}</button>
            `
          )
          .join('')}
      </nav>

      <main class="kp-hub-scroll">
        <div class="kp-hub-inner">
          <div class="kp-banner-slot"></div>
          ${shelves
            .map(
              (shelf) => `
                <section
                  class="kp-shelf kp-shelf-${shelf.id} kp-paint-${shelf.id}"
                  data-shelf-section="${shelf.id}"
                  aria-labelledby="kp-shelf-${shelf.id}"
                >
                  <h2 class="kp-shelf-head" id="kp-shelf-${shelf.id}">
                    <span class="kp-sign">${SHELF_EMBLEMS[shelf.id]}</span>
                    <span class="kp-sr">${shelf.label}</span>
                  </h2>
                  <ul class="kp-row" role="list">
                    ${shelf.games.map((game, i) => renderBox(game, shelf.id, i)).join('')}
                  </ul>
                </section>
              `
            )
            .join('')}
        </div>
      </main>
    </div>
  `;

  const scroller = container.querySelector<HTMLElement>('.kp-hub-scroll')!;
  const bannerSlot = container.querySelector<HTMLElement>('.kp-banner-slot')!;
  const boxes = Array.from(container.querySelectorAll<HTMLButtonElement>('.kp-box'));
  const dockButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('.kp-dock-btn'));
  const sections = Array.from(container.querySelectorAll<HTMLElement>('[data-shelf-section]'));

  const scrollBehavior = (): ScrollBehavior =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  const clearLaunchTimer = () => {
    if (launchTimer !== null) {
      window.clearTimeout(launchTimer);
      launchTimer = null;
    }
    isRedirecting = false;
    boxes.forEach((box) => box.classList.remove('is-spotlit'));
  };

  const openBannerGame = (game: MiniGameDefinition) => {
    if (isRedirecting) return;
    audioManager.unlock();
    audioManager.playPowerUp();
    analytics.trackHubAnnouncement(game.id, profileId, 'click');

    const box = boxes.find((candidate) => candidate.dataset.gameId === game.id);
    if (!box) {
      onLaunchGame(game, 'announcement_banner');
      return;
    }
    isRedirecting = true;
    box.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    box.classList.add('is-spotlit');
    launchTimer = window.setTimeout(() => {
      launchTimer = null;
      isRedirecting = false;
      onLaunchGame(game, 'announcement_banner');
    }, BANNER_LAUNCH_DELAY_MS);
  };

  const showBanner = (game: MiniGameDefinition | null) => {
    if ((game?.id ?? null) === shownBannerId) return;
    shownBannerId = game?.id ?? null;
    const hadFocus = bannerSlot.contains(document.activeElement);
    bannerSlot.innerHTML = game ? renderBanner(game) : '';

    const dismissBtn = bannerSlot.querySelector<HTMLButtonElement>('.kp-banner-dismiss');
    if (game) {
      bannerSlot
        .querySelector('.kp-banner-main')
        ?.addEventListener('click', () => openBannerGame(game));
      dismissBtn?.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        appStore.dismissGameAnnouncement(profileId, game.id);
      });
    }
    if (hadFocus) (dismissBtn ?? boxes[0])?.focus({ preventScroll: true });
  };

  // Patches the mounted nodes, so scroll position, focus and the button a modal returns to survive.
  const update = () => {
    const profile = appStore.getState().profiles[profileId];
    const bannerGame = getActiveHubBannerGame(games, profile);
    const marked = getMarkedGameIds(games, profile, bannerGame);

    boxes.forEach((box) => {
      const game = games.find((candidate) => candidate.id === box.dataset.gameId);
      if (!game) return;
      const { earned, total } = game.getStarsSummary(profile);
      const isNew = marked.has(game.id);
      box.querySelector('[data-earned]')!.textContent = String(earned);
      box.querySelector('[data-total]')!.textContent = String(total);
      box.querySelector<HTMLElement>('.kp-gift')!.hidden = !isNew;
      box.setAttribute(
        'aria-label',
        `${game.title}${isNew ? ', new' : ''}, ${earned} of ${total} stars`
      );
    });
    showBanner(bannerGame);
  };

  const markShelf = (shelfId: string | undefined) => {
    dockButtons.forEach((btn) => {
      if (btn.dataset.shelf === shelfId) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    });
  };

  // The last shelves can be too short to reach the top, so a tapped shelf stays marked
  // until the player scrolls by hand.
  let isPinned = false;
  const unpin = () => {
    isPinned = false;
  };
  const markVisibleShelf = () => {
    if (isPinned) return;
    const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
    const line = scroller.scrollTop + scroller.clientHeight * 0.4;
    const passed = sections.filter((section) => section.offsetTop <= line);
    const current = atEnd ? sections[sections.length - 1] : (passed.pop() ?? sections[0]);
    markShelf(current?.dataset.shelfSection);
  };

  dockButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const section = sections.find((el) => el.dataset.shelfSection === btn.dataset.shelf);
      if (!section) return;
      audioManager.unlock();
      audioManager.playTap();
      isPinned = true;
      markShelf(btn.dataset.shelf);
      const breathingRoom = 16;
      scroller.scrollTo({ top: section.offsetTop - breathingRoom, behavior: scrollBehavior() });
    });
  });
  scroller.addEventListener('scroll', markVisibleShelf, { passive: true });
  scroller.addEventListener('wheel', unpin, { passive: true });
  scroller.addEventListener('touchmove', unpin, { passive: true });
  scroller.addEventListener('focusin', unpin);
  scroller.addEventListener('keydown', unpin);

  container.querySelector('.kp-player')?.addEventListener('click', () => {
    clearLaunchTimer();
    audioManager.unlock();
    audioManager.playTap();
    onSwitchProfile();
  });

  boxes.forEach((box) => {
    box.addEventListener('click', () => {
      clearLaunchTimer();
      audioManager.unlock();
      audioManager.playTap();
      const game = games.find((candidate) => candidate.id === box.dataset.gameId);
      if (game) onLaunchGame(game, 'hub');
    });
  });

  update();
  markVisibleShelf();
  const unbindControls = bindShellControls(container, () => {
    clearLaunchTimer();
    onOpenParentGate();
  });
  const unsub = appStore.subscribe(update);

  return () => {
    clearLaunchTimer();
    unbindControls();
    unsub();
  };
}
