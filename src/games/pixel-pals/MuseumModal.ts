import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme } from '../../ui/theme';
import { paintFramed, playFramed } from './framed';
import { CONTROL_ICONS } from './icons';
import { LEVELS_PER_WORLD, TOTAL_PIXEL_LEVELS, WORLD_THEMES, getWorldLevels } from './levels';
import { getPicture } from './pictures';
import { FRAME, STOPWATCH, TOOLS, TROPHY, WORLD_KITS, wallVars } from './props';
import { objectSvg } from './shapes';
import { releaseCanvases } from './sprites';
import type { LevelDef, WorldId } from './types';
import { formatTime, holdFocus, prefersCalm, starsHtml } from './ui';

export function openMuseumModal(profileId: ProfileId, initialWorldId: WorldId, onClose: () => void): () => void {
  const prog = appStore.getProfile(profileId).pixelPals;
  const dark = getTheme() === 'dark';
  const calm = prefersCalm();
  const starsOf = (level: LevelDef) => prog.starsByLevel[level.levelId] ?? 0;
  const frameOf = (level: LevelDef) => (starsOf(level) === 3 ? 'gold' : 'wood');

  let world = initialWorldId;
  let closed = false;
  let stopSpotlight = () => {};

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop pp-veil';
  overlay.innerHTML = `
    <div class="pp-card pp-museum" role="dialog" aria-modal="true" aria-label="Museum" tabindex="-1">
      <div class="pp-card-head">
        <span class="pp-ico">${objectSvg(FRAME)}</span>
        <b>${Object.keys(prog.starsByLevel).length}/${TOTAL_PIXEL_LEVELS}</b>
        <button class="pp-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="pp-tabs" role="group" aria-label="Worlds">
        ${WORLD_THEMES.map((w) => {
          const done = getWorldLevels(w.id).filter((l) => starsOf(l) >= 1).length;
          return `<button class="pp-tab" type="button" data-world="${w.id}" aria-label="${w.title}">
            ${objectSvg(WORLD_KITS[w.id].emblem)}<b>${done}/${LEVELS_PER_WORLD}</b>
          </button>`;
        }).join('')}
      </div>
      <div class="pp-hall pp-wall">
        <div class="pp-spot"></div>
        <div class="pp-hang"></div>
      </div>
    </div>`;

  const hall = overlay.querySelector<HTMLElement>('.pp-hall')!;
  const spot = overlay.querySelector<HTMLElement>('.pp-spot')!;
  const hang = overlay.querySelector<HTMLElement>('.pp-hang')!;

  const showSpotlight = (level: LevelDef | null) => {
    stopSpotlight();
    releaseCanvases(spot);
    const time = level && prog.bestTimeByLevel[level.levelId];
    spot.innerHTML = `
      <span class="pp-lamp" aria-hidden="true"><i></i></span>
      ${
        level
          ? `<button class="pp-spot-picture" type="button" data-act="song" aria-label="Play its song"><canvas width="440" height="440" aria-hidden="true"></canvas></button>
             <div class="pp-spot-label">
               ${starsHtml(starsOf(level))}
               <span class="pp-fact" role="group" aria-label="Best score"><span class="pp-ico">${objectSvg(TROPHY)}</span><b>${prog.bestScoreByLevel[level.levelId] ?? 0}</b></span>
               ${time !== undefined ? `<span class="pp-fact" role="group" aria-label="Best time"><span class="pp-ico">${objectSvg(STOPWATCH)}</span><b>${formatTime(time!)}</b></span>` : ''}
             </div>`
          : `<span class="pp-spot-picture"><canvas width="440" height="440" aria-hidden="true"></canvas><span class="pp-spot-brush" aria-hidden="true">${objectSvg(TOOLS.classic)}</span></span>`
      }`;
    const canvas = spot.querySelector('canvas')!;
    if (level) {
      stopSpotlight = playFramed(canvas, getPicture(level.pictureId), frameOf(level), dark, calm);
    } else {
      stopSpotlight = () => {};
      paintFramed(canvas, getPicture(getWorldLevels(world)[0].pictureId), { showing: 'empty', frame: 'plain', dark });
    }
    hang.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.level) === level?.levelId));
    });
  };

  const showWorld = (next: WorldId) => {
    world = next;
    const levels = getWorldLevels(world);
    hall.setAttribute('style', wallVars(world));
    overlay.querySelectorAll<HTMLElement>('.pp-tab').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(Number(tab.dataset.world) === world));
    });
    releaseCanvases(hang);
    hang.innerHTML = levels
      .map((level) => {
        const stars = starsOf(level);
        return `<button class="pp-hang-picture" type="button" data-level="${level.levelId}" ${stars ? '' : 'disabled'} aria-label="Picture ${level.index}">
          <canvas width="200" height="200" aria-hidden="true"></canvas>
          ${starsHtml(stars)}
        </button>`;
      })
      .join('');
    hang.querySelectorAll('canvas').forEach((canvas, i) => {
      const done = starsOf(levels[i]) >= 1;
      paintFramed(canvas, getPicture(levels[i].pictureId), {
        showing: done ? 'done' : 'empty',
        frame: done ? frameOf(levels[i]) : 'plain',
        dark,
      });
    });
    showSpotlight(levels.find((l) => starsOf(l) >= 1) ?? null);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    stopSpotlight();
    freeFocus();
    releaseCanvases(overlay);
    overlay.remove();
    onClose();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      close();
      return;
    }
    const btn = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    audioManager.unlock();
    const { act, world: worldId, level } = btn.dataset;
    if (act === 'close') {
      audioManager.playTap();
      close();
    } else if (act === 'song') {
      audioManager.playPictureJingle(world);
    } else if (worldId) {
      audioManager.playTap();
      showWorld(Number(worldId) as WorldId);
    } else if (level) {
      audioManager.playPictureJingle(world);
      showSpotlight(getWorldLevels(world).find((l) => l.levelId === Number(level)) ?? null);
    }
  });

  document.body.appendChild(overlay);
  showWorld(world);
  const freeFocus = holdFocus(overlay.querySelector<HTMLElement>('.pp-card')!, () => {
    audioManager.playTap();
    close();
  });
  return close;
}
