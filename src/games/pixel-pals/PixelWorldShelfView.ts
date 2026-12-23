import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { PIXEL_EFFECTS } from './effects';
import { paintFramed, type Showing } from './framed';
import { CONTROL_ICONS } from './icons';
import { LEVELS_PER_WORLD, TOTAL_PIXEL_LEVELS, WORLD_THEMES, getWorldLevels } from './levels';
import type { FrameKind } from './pegs';
import { getPicture } from './pictures';
import { CROWN, FRAME, PADLOCK, STAR, TOOLS, TWISTS, WORLD_KITS, wallVars } from './props';
import { objectSvg } from './shapes';
import { releaseCanvases } from './sprites';
import type { LevelDef, WorldId } from './types';
import { starsHtml } from './ui';
import { pixelWorldMusic } from './worldMusic';

export interface PixelWorldShelfOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialWorldId: WorldId | null;
  /** The picture the child comes back from, so the keyboard carries on there. */
  initialLevelId: number | null;
  onSelectLevel: (levelId: number) => void;
  onOpenMuseum: (worldId: WorldId) => void;
  onOpenBrushes: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

type Progress = ReturnType<typeof appStore.getProfile>['pixelPals'];

export function mountPixelWorldShelfView({
  container,
  profileId,
  initialWorldId,
  initialLevelId,
  onSelectLevel,
  onOpenMuseum,
  onOpenBrushes,
  onExitToHub,
  onOpenParentGate,
}: PixelWorldShelfOptions): () => void {
  let world = initialWorldId;
  const progress = () => appStore.getProfile(profileId).pixelPals;

  container.innerHTML = `
    <div class="pp-root pp-studio">
      <header class="pp-bar">
        <div class="pp-bar-who">
          <button class="pp-btn" type="button" data-act="back"></button>
          <span class="pp-avatar" aria-hidden="true">${renderAvatarSvg(profileId)}</span>
          <span class="pp-count" role="group" aria-label="Stars"><span class="pp-ico">${objectSvg(STAR)}</span><b data-count="stars"></b></span>
        </div>
        <div class="pp-bar-doors">
          <button class="pp-door pp-museum-btn" type="button" data-act="museum" aria-label="Museum"><span class="pp-ico">${objectSvg(FRAME)}</span><b data-count="museum"></b></button>
          <button class="pp-door pp-brush-btn" type="button" data-act="brush" aria-label="Brushes"><span class="pp-ico" data-tool></span><b data-count="brushes"></b></button>
        </div>
        <div class="pp-bar-sound">
          <button class="pp-btn" type="button" data-act="music" aria-label="Music"></button>
          <button class="pp-btn" type="button" data-act="sound" aria-label="Sound"></button>
          <button class="pp-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
        </div>
      </header>
      <main class="pp-room"></main>
    </div>
  `;

  const root = container.querySelector<HTMLElement>('.pp-studio')!;
  const room = container.querySelector<HTMLElement>('.pp-room')!;
  const act = (name: string) => container.querySelector<HTMLButtonElement>(`[data-act="${name}"]`)!;
  const count = (name: string, text: string) => {
    container.querySelector<HTMLElement>(`[data-count="${name}"]`)!.textContent = text;
  };

  const renderRoom = () => {
    const prog = progress();
    releaseCanvases(room);
    root.classList.toggle('pp-wall', world !== null);
    root.setAttribute('style', world === null ? '' : wallVars(world));
    room.innerHTML = world === null ? shelfHtml(prog) : galleryHtml(world, prog);
    room.scrollTop = 0;
    const dark = getTheme() === 'dark';
    room.querySelectorAll<HTMLCanvasElement>('canvas').forEach((canvas) => {
      const { pic, showing, frame, level } = canvas.dataset;
      paintFramed(canvas, getPicture(pic!), {
        showing: showing as Showing,
        frame: frame as FrameKind,
        dark,
        progress: level ? prog.snapshotsByLevel[Number(level)] : null,
      });
    });
    const back = act('back');
    back.innerHTML = world === null ? CONTROL_ICONS.home : CONTROL_ICONS.back;
    back.setAttribute('aria-label', world === null ? 'Home' : 'Worlds');
  };

  const toggle = (name: string, on: boolean, icons: readonly [on: string, off: string]) => {
    const btn = act(name);
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = on ? icons[0] : icons[1];
  };

  const syncBar = () => {
    const state = appStore.getState();
    const prog = progress();
    const stars = Object.values(prog.starsByLevel);
    count('stars', `${stars.reduce((sum, n) => sum + n, 0)}/${TOTAL_PIXEL_LEVELS * 3}`);
    count('museum', `${stars.length}/${TOTAL_PIXEL_LEVELS}`);
    count('brushes', `${prog.unlockedEffectIds.length}/${PIXEL_EFFECTS.length}`);
    container.querySelector('[data-tool]')!.innerHTML = objectSvg(TOOLS[prog.selectedEffectId as keyof typeof TOOLS] ?? TOOLS.classic);
    toggle('music', state.pixelPalsWorldMusic, [CONTROL_ICONS.musicOn, CONTROL_ICONS.musicOff]);
    toggle('sound', !state.audio.muted, [CONTROL_ICONS.soundOn, CONTROL_ICONS.soundOff]);
  };

  const enter = (next: WorldId | null) => {
    const from = world;
    world = next;
    pixelWorldMusic.setWorld(next ?? 1);
    renderRoom();
    const target = room.querySelector<HTMLElement>(next === null ? `[data-world="${from}"]` : '.is-next') ?? room.querySelector<HTMLElement>('[data-level]');
    target?.focus({ preventScroll: true });
  };

  const actions: Record<string, () => void> = {
    back: () => (world === null ? onExitToHub() : enter(null)),
    museum: () => onOpenMuseum(world ?? 1),
    brush: onOpenBrushes,
    parent: onOpenParentGate,
    music: () => {
      const next = !appStore.getState().pixelPalsWorldMusic;
      appStore.setPixelPalsWorldMusic(next);
      pixelWorldMusic.setEnabled(next);
    },
  };

  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    audioManager.unlock();
    const { act: name, world: worldId, level } = btn.dataset;
    if (name === 'sound') {
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      pixelWorldMusic.setEnabled(appStore.getState().pixelPalsWorldMusic);
      if (!muted) audioManager.playTap();
      return;
    }
    if (btn.classList.contains('is-locked')) {
      audioManager.playWrongBoop();
      return;
    }
    audioManager.playTap();
    if (name) actions[name]();
    else if (worldId) enter(Number(worldId) as WorldId);
    else if (level) onSelectLevel(Number(level));
  });

  pixelWorldMusic.start(world ?? 1, appStore.getState().pixelPalsWorldMusic);
  renderRoom();
  syncBar();
  if (initialLevelId !== null) {
    room.querySelector<HTMLElement>(`[data-level="${initialLevelId}"]`)?.focus({ preventScroll: true });
  }

  let shown = progress();
  const unsubStore = appStore.subscribe(() => {
    pixelWorldMusic.setEnabled(appStore.getState().pixelPalsWorldMusic);
    syncBar();
    const prog = progress();
    const stale =
      prog.starsByLevel !== shown.starsByLevel ||
      prog.snapshotsByLevel !== shown.snapshotsByLevel ||
      prog.highestUnlockedLevel !== shown.highestUnlockedLevel;
    shown = prog;
    if (stale) renderRoom();
  });
  const unsubTheme = subscribeTheme(renderRoom);

  return () => {
    unsubStore();
    unsubTheme();
    releaseCanvases(room);
  };
}

const canvasHtml = (level: LevelDef, side: number, showing: Showing, frame: FrameKind, resume = false): string =>
  `<canvas width="${side}" height="${side}" data-pic="${level.pictureId}" data-showing="${showing}" data-frame="${frame}"${
    resume ? ` data-level="${level.levelId}"` : ''
  } aria-hidden="true"></canvas>`;

const ico = (name: string, art: string): string => `<span class="${name}" aria-hidden="true">${art}</span>`;

/** A shelf unit with one bay per world. */
function shelfHtml(prog: Progress): string {
  const bays = WORLD_THEMES.map((w) => {
    const levels = getWorldLevels(w.id);
    const boss = levels[LEVELS_PER_WORLD - 1];
    const starsOf = (l: LevelDef) => prog.starsByLevel[l.levelId] ?? 0;
    const unlocked = prog.highestUnlockedLevel >= levels[0].levelId;
    const bossDone = starsOf(boss) >= 1;
    const stars = levels.reduce((sum, l) => sum + starsOf(l), 0);
    const kit = WORLD_KITS[w.id];
    const front = bossDone ? boss : levels[0];
    const showing: Showing = starsOf(front) >= 1 ? 'done' : 'sketch';
    return `
      <button class="pp-bay pp-wall ${unlocked ? '' : 'is-locked'}" type="button" data-world="${w.id}" style="${wallVars(w.id)}"
        aria-label="${w.title}, ${unlocked ? `${stars} of ${LEVELS_PER_WORLD * 3} stars` : 'locked'}">
        <span class="pp-bay-scene">
          ${ico('pp-bay-emblem', objectSvg(kit.emblem))}
          <span class="pp-bay-picture">
            ${unlocked ? canvasHtml(front, 264, showing, bossDone ? 'gold' : 'wood') : ''}
            ${bossDone ? ico('pp-crown', objectSvg(CROWN)) : ''}
          </span>
          ${ico('pp-bay-props', kit.props.map((p) => objectSvg(p)).join(''))}
          ${unlocked ? '' : ico('pp-blind', objectSvg(PADLOCK))}
        </span>
        <span class="pp-rail">
          <span class="pp-row-pegs">${levels.map((l) => `<i data-stars="${starsOf(l)}"></i>`).join('')}</span>
          <span class="pp-rail-stars">${objectSvg(STAR)}<b>${stars}/${LEVELS_PER_WORLD * 3}</b></span>
        </span>
      </button>`;
  });
  return `<div class="pp-cabinet">${bays.join('')}</div>`;
}

/** One world's wall with its six pictures. */
function galleryHtml(worldId: WorldId, prog: Progress): string {
  const levels = getWorldLevels(worldId);
  const stars = levels.reduce((sum, l) => sum + (prog.starsByLevel[l.levelId] ?? 0), 0);
  const kit = WORLD_KITS[worldId];
  const pictures = levels.map((level) => {
    const unlocked = level.levelId <= prog.highestUnlockedLevel;
    const earned = prog.starsByLevel[level.levelId] ?? 0;
    const done = earned >= 1;
    const started = unlocked && Boolean(prog.snapshotsByLevel[level.levelId]);
    const showing: Showing = !unlocked ? 'empty' : done ? 'done' : level.twists.includes('mystery') ? 'mystery' : 'sketch';
    const twists = level.twists.filter((t) => t !== 'classic');
    const badge = !unlocked
      ? ico('pp-lock', objectSvg(PADLOCK))
      : started
        ? ico('pp-go is-started', objectSvg(TOOLS.classic))
        : done
          ? ''
          : ico('pp-go', CONTROL_ICONS.play);
    const status = !unlocked ? 'locked' : done ? `${earned} of 3 stars` : started ? 'started' : 'new';
    return `
      <button class="pp-picture ${unlocked && !done ? 'is-next' : ''}" type="button" data-level="${level.levelId}" ${unlocked ? '' : 'disabled'}
        aria-label="Picture ${level.index}, ${status}">
        <span class="pp-picture-art">
          ${canvasHtml(level, 320, showing, !unlocked ? 'plain' : earned === 3 ? 'gold' : 'wood', started)}
          ${level.isBoss ? ico('pp-crown', objectSvg(CROWN)) : ''}
          ${badge}
        </span>
        <span class="pp-plaque">
          <b>${level.index}</b>
          ${twists.length ? ico('pp-plaque-twists', twists.map((t) => objectSvg(TWISTS[t])).join('')) : ''}
          ${starsHtml(earned)}
        </span>
      </button>`;
  });
  return `
    <div class="pp-gallery">
      <div class="pp-sign" aria-hidden="true">
        ${ico('pp-sign-emblem', objectSvg(kit.emblem))}
        <b>${worldId}</b>
        <span class="pp-rail-stars">${objectSvg(STAR)}<b>${stars}/${LEVELS_PER_WORLD * 3}</b></span>
      </div>
      <div class="pp-hung">${pictures.join('')}</div>
    </div>`;
}
