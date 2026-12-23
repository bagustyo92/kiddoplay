import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MathPlayProgress, ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { CORNER_H, CORNER_SLOTS, CORNER_W, cornerScene, shelfScene } from './corners';
import { CONTROL_ICONS, dieSvg, OBJECT_ICONS } from './icons';
import { MATH_WORLDS, TOTAL_MATH_STARS } from './levels';
import { MATH_STICKERS } from './stickers';
import { renderToySvg, toySheet } from './toys';
import type { MathStageDef, MathWorldDef } from './types';

export interface MathMapViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectStage: (stageId: number | null) => void; // null = Surprise Mix
  onOpenStickerWorld: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STARS = [1, 2, 3] as const;

const starsOf = (world: MathWorldDef, mp: MathPlayProgress) =>
  world.stages.reduce((sum, st) => sum + (mp.starsByStage[st.stageId] ?? 0), 0);

export function mountMathMapView({
  container,
  profileId,
  onSelectStage,
  onOpenStickerWorld,
  onExitToHub,
  onOpenParentGate,
}: MathMapViewOptions): () => void {
  const progress = () => appStore.getState().profiles[profileId].mathPlay;

  container.innerHTML = `
    <div class="mp-root mp-map">
      ${toySheet()}
      <header class="mp-topbar">
        <button class="mp-btn" type="button" data-act="home" aria-label="All games">${CONTROL_ICONS.home}</button>
        <h1 class="mp-title">Math Play</h1>
        <span class="mp-total" role="img"><span class="mp-star">${OBJECT_ICONS.star}</span><span class="mp-total-num"></span></span>
        <button class="mp-btn mp-btn-wide" type="button" data-act="stickers"></button>
        <button class="mp-btn" type="button" data-act="sound" aria-label="Sound"></button>
        <button class="mp-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="mp-classroom">
        <div class="mp-shelf">
          ${shelfScene()}
          <button type="button" class="mp-mix" data-act="mix" aria-label="Surprise Mix">
            <span class="mp-mix-die">${dieSvg()}</span>
            <span class="mp-mix-toys" aria-hidden="true">${renderToySvg('apple')}${renderToySvg('fish')}${renderToySvg('star')}</span>
            <span class="mp-mix-play">${CONTROL_ICONS.play}</span>
          </button>
        </div>
        <div class="mp-corners"></div>
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const cornersEl = find<HTMLElement>('.mp-corners');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const stickersBtn = find<HTMLButtonElement>('[data-act="stickers"]');
  const totalEl = find<HTMLElement>('.mp-total');

  const stageHtml = (stage: MathStageDef, world: MathWorldDef, mp: MathPlayProgress, friendAt: number | null): string => {
    const open = stage.stageInWorld <= (mp.unlockedStageByWorld[world.id] ?? 1);
    const stars = mp.starsByStage[stage.stageId] ?? 0;
    const isNext = open && stars === 0 && stage.stageInWorld === (mp.unlockedStageByWorld[world.id] ?? 1);
    const slot = CORNER_SLOTS[world.id][stage.stageInWorld - 1];
    const place = `left:${((slot.x / CORNER_W) * 100).toFixed(2)}%;top:${((slot.y / CORNER_H) * 100).toFixed(2)}%;--turn:${slot.turn ?? 0}deg`;
    const label = `${world.title} ${stage.stageInWorld}, ${open ? `${stars} of 3 stars` : 'locked'}`;
    return `
      <button type="button" class="mp-spot ${open ? '' : 'is-locked'} ${isNext ? 'is-next' : ''}" data-stage-id="${stage.stageId}"
        style="${place}" ${open ? '' : 'disabled'} aria-label="${label}">
        <span class="mp-tile">
          ${
            open
              ? `<b class="mp-num">${stage.stageInWorld}</b>
                 <span class="mp-pips" aria-hidden="true">${STARS.map((n) => (n <= stars ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow)).join('')}</span>`
              : `<span class="mp-lock">${CONTROL_ICONS.lock}</span>`
          }
        </span>
        ${isNext ? `<span class="mp-go" aria-hidden="true">${CONTROL_ICONS.play}</span>` : ''}
        ${friendAt === stage.stageId ? `<span class="mp-friend" aria-hidden="true">${renderAvatarSvg(profileId)}</span>` : ''}
      </button>`;
  };

  let shownKey = '';
  const showCorners = () => {
    const mp = progress();
    const key = JSON.stringify([mp.unlockedStageByWorld, mp.starsByStage]);
    if (key === shownKey) return;
    shownKey = key;
    // The child's friend waits at the first corner that still has a new stage to try.
    const waiting = MATH_WORLDS.flatMap((w) => w.stages).find(
      (st) => st.stageInWorld === (mp.unlockedStageByWorld[st.worldId] ?? 1) && !mp.starsByStage[st.stageId]
    );
    cornersEl.innerHTML = MATH_WORLDS.map((world) => {
      const earned = starsOf(world, mp);
      return `
        <section class="mp-corner" data-corner="${world.id}" aria-labelledby="mp-corner-${world.id}">
          ${cornerScene(world.id, mp.unlockedStageByWorld[world.id] ?? 1)}
          <div class="mp-sign-board">
            <h2 id="mp-corner-${world.id}">${world.title}</h2>
            <span class="mp-sign-stars" role="img" aria-label="${earned} of 15 stars"><span class="mp-star">${OBJECT_ICONS.star}</span>${earned}/15</span>
          </div>
          ${world.stages.map((st) => stageHtml(st, world, mp, waiting?.stageId ?? null)).join('')}
        </section>`;
    }).join('');
  };

  const showBar = () => {
    const mp = progress();
    const { muted } = appStore.getState().audio;
    const total = Object.values(mp.starsByStage).reduce((sum, s) => sum + s, 0);
    const owned = mp.unlockedStickerIds.length;
    const fresh = mp.unseenStickerIds.length > 0;
    find<HTMLElement>('.mp-total-num').textContent = `${total}/${TOTAL_MATH_STARS}`;
    totalEl.setAttribute('aria-label', `${total} of ${TOTAL_MATH_STARS} stars`);
    stickersBtn.innerHTML = `${CONTROL_ICONS.board}<span>${owned}/${MATH_STICKERS.length}</span>${fresh ? `<span class="mp-fresh">${OBJECT_ICONS.star}</span>` : ''}`;
    stickersBtn.setAttribute('aria-label', `Sticker World, ${owned} of ${MATH_STICKERS.length}${fresh ? ', new sticker' : ''}`);
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const onTap = (act: string, action: () => void) =>
    find(`[data-act="${act}"]`).addEventListener('click', () => {
      audioManager.playTap();
      action();
    });
  onTap('home', onExitToHub);
  onTap('stickers', onOpenStickerWorld);
  onTap('parent', onOpenParentGate);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  find('[data-act="mix"]').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playCorrectPop();
    onSelectStage(null);
  });

  cornersEl.addEventListener('click', (e) => {
    const spot = (e.target as Element).closest<HTMLButtonElement>('.mp-spot:not(:disabled)');
    const id = Number(spot?.dataset.stageId);
    if (!spot || !Number.isFinite(id)) return;
    audioManager.unlock();
    audioManager.playTap();
    onSelectStage(id);
  });

  showBar();
  showCorners();
  return appStore.subscribe(() => {
    showBar();
    showCorners();
  });
}
