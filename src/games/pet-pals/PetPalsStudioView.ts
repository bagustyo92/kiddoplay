import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetId, ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { accessorySvg } from './accessoryArt';
import { openAlbum } from './AlbumModal';
import { ALL_PET_ACCESSORY_IDS, getPetSpec, PET_PALS_PETS } from './catalog';
import { openCelebration, type CareReward } from './CelebrationModal';
import type { PetOverlay } from './dialog';
import { mountDock } from './dock';
import { PetPalsEngine } from './engine';
import { CONTROL_ICONS } from './icons';
import { itemSvg, stationSvg } from './itemArt';
import { petPalsMusic } from './music';
import { paintFace } from './portrait';
import {
  capturePetPolaroidDataUrl,
  computePetStageViewport,
  PetStage,
  screenToPetStage,
  type PetStageViewport,
} from './renderer';
import type { BathToolId, CareToolId, PetEngineEvent, PlayToolId } from './types';
import { openWardrobe } from './WardrobeModal';

export interface PetPalsViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export function mountPetPalsStudioView({
  container,
  profileId,
  onExitToHub,
  onOpenParentGate,
}: PetPalsViewOptions): () => void {
  const initialAppState = appStore.getState();
  const initialProg = initialAppState.profiles[profileId].petPals;
  const initialPetId = initialProg.selectedPetId;
  const initialEquipped = initialProg.equippedByPet[initialPetId];

  const engine = new PetPalsEngine(
    initialPetId,
    initialEquipped,
    initialAppState.petPalsSettings.labelLang,
    Date.now() % 100000
  );

  petPalsMusic.start('bath');

  const stars = `<span class="pet-chip-stars">${CONTROL_ICONS.star.repeat(3)}</span>`;
  container.innerHTML = `
    <div class="pet-root">
      <header class="pet-bar">
        <div class="pet-bar-group">
          <button class="pet-btn pet-home" type="button" aria-label="Home">${CONTROL_ICONS.home}</button>
          <button class="pet-btn pet-mute" type="button" aria-label="Sound"></button>
          <button class="pet-btn pet-parent" type="button" aria-label="Parent Settings">${CONTROL_ICONS.gear}</button>
        </div>
        <div class="pet-chips" role="group" aria-label="Pets">
          ${PET_PALS_PETS.map(
            (pet) => `
            <button type="button" class="pet-chip" data-pet-id="${pet.id}">
              <canvas width="112" height="112"></canvas>
              ${stars}
              <span class="pet-chip-lock">${CONTROL_ICONS.lock}${pet.unlockAtStars}${CONTROL_ICONS.star}</span>
            </button>`
          ).join('')}
        </div>
        <div class="pet-bar-group">
          <button class="pet-btn pet-btn--art pet-open-wardrobe" type="button" aria-label="Dress Up">
            ${itemSvg('bow')}<span class="pet-count" hidden></span>
          </button>
          <button class="pet-btn pet-btn--art pet-camera" type="button" aria-label="Take Photo">${itemSvg('camera')}</button>
          <button class="pet-btn pet-btn--art pet-open-album" type="button" aria-label="Photo Album">
            ${itemSvg('photo')}<span class="pet-count" hidden></span>
          </button>
        </div>
      </header>

      <main class="pet-stage">
        <canvas class="pet-canvas"></canvas>
        <div class="pet-hearts" role="img">${`<span>${CONTROL_ICONS.heart}</span>`.repeat(3)}</div>
        <div class="pet-flash"></div>
      </main>

      <footer class="pet-dock">
        <div class="pet-tray"></div>
        <nav class="pet-tabs" aria-label="Stations"></nav>
      </footer>

      <div class="pet-modals"></div>
      <div class="pet-toasts" aria-hidden="true"></div>
    </div>
  `;

  const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
  const root = find('.pet-root');
  const stageWrap = find('.pet-stage');
  const canvas = find<HTMLCanvasElement>('.pet-canvas');
  const ctx = canvas.getContext('2d')!;
  const chips = [...container.querySelectorAll<HTMLButtonElement>('.pet-chip')];
  const heartsEl = find('.pet-hearts');
  const wardrobeCount = find('.pet-open-wardrobe .pet-count');
  const albumCount = find('.pet-open-album .pet-count');
  const muteBtn = find<HTMLButtonElement>('.pet-mute');
  const flash = find('.pet-flash');
  const toastHost = find('.pet-toasts');
  const modalHost = find('.pet-modals');

  const stage = new PetStage();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const look = { dark: getTheme() === 'dark', still: motionQuery.matches };

  let viewWidth = 0;
  let viewHeight = 0;
  let lastDpr = 0;
  let lastVp: PetStageViewport = computePetStageViewport(800, 560);
  let rafId = 0;
  let lastTime = performance.now();
  let unmounted = false;
  let activePointerId: number | null = null;
  let celebrationOpen = false;
  let toastTimer: number | null = null;
  let overlay: PetOverlay | null = null;
  let chipsToPaint = [...chips];

  const getProg = () => appStore.getProfile(profileId).petPals;

  const showToast = (html: string) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastHost.innerHTML = `<div class="pet-toast">${html}</div>`;
    toastTimer = window.setTimeout(() => {
      if (!unmounted) toastHost.innerHTML = '';
    }, 1700);
  };
  const pictures = (...ids: string[]) => ids.map(itemSvg).join('');

  const syncMusicRoom = () => {
    const { station, lampDimmed } = engine.state;
    petPalsMusic.setMode(station === 'play' && lampDimmed ? 'lullaby' : station);
    petPalsMusic.sync();
  };

  const syncBar = () => {
    const prog = getProg();
    for (const chip of chips) {
      const { id, name, unlockAtStars } = getPetSpec(chip.dataset.petId as PetId);
      const unlocked = prog.unlockedPetIds.includes(id);
      const earned = prog.starsByPet[id] ?? 0;
      chip.classList.toggle('is-locked', !unlocked);
      chip.setAttribute('aria-pressed', String(engine.state.petId === id));
      chip.setAttribute('aria-label', unlocked ? `${name}, ${earned} of 3 stars` : `${name}, needs ${unlockAtStars} stars`);
      chip.querySelectorAll('.pet-chip-stars svg').forEach((star, i) => star.classList.toggle('is-won', i < earned));
    }
    const { careHearts } = engine.state;
    heartsEl.setAttribute('aria-label', `${careHearts} of 3 hearts`);
    heartsEl.querySelectorAll('span').forEach((heart, i) => heart.classList.toggle('is-full', i < careHearts));
    for (const [el, count] of [[wardrobeCount, prog.unseenAccessoryIds.length], [albumCount, prog.photos.length]] as const) {
      el.hidden = count === 0;
      el.textContent = String(count);
    }
  };

  const syncMute = (muted: boolean) => {
    if (muteBtn.getAttribute('aria-pressed') === String(muted)) return;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
  };

  const syncDock = () => dock.sync(appStore.getState().petPalsSettings.labelLang, look.dark);
  const syncAll = () => {
    syncBar();
    syncDock();
  };

  const openCareCelebration = (petId: PetId, reward: CareReward) => {
    celebrationOpen = true;
    overlay?.close();
    overlay = openCelebration(modalHost, profileId, petId, reward, {
      onWear: ({ id, slot }) => {
        appStore.equipPetAccessory(profileId, petId, slot, id);
        engine.setEquipped(getProg().equippedByPet[petId]);
        audioManager.playSlotSnap();
        showToast(itemSvg('bow') + accessorySvg(id) + itemSvg('star'));
      },
      onContinue: () => {
        overlay = null;
        celebrationOpen = false;
        engine.startFreshCycleAfterCelebration();
        syncAll();
      },
    });
  };

  const processEngineEvents = (events: PetEngineEvent[]) => {
    for (const ev of events) {
      if (ev.type === 'pet_voice') {
        audioManager.playPetVoice(ev.petId, ev.mood);
      } else if (ev.type === 'bubble_pop') {
        audioManager.playBubblePop();
      } else if (ev.type === 'water_splash') {
        audioManager.playWaterSplash();
      } else if (ev.type === 'soap_squish') {
        audioManager.playSoapSquish();
      } else if (ev.type === 'munch') {
        audioManager.playCrunchyMunch();
      } else if (ev.type === 'brush_scrub') {
        audioManager.playBrushScrub();
      } else if (ev.type === 'hairdryer_puff') {
        audioManager.playHairdryerPuff();
      } else if (ev.type === 'heartbeat') {
        audioManager.playHeartbeat();
      } else if (ev.type === 'slot_snap') {
        audioManager.playSlotSnap();
      } else if (ev.type === 'sticky_teeth') {
        showToast(pictures('tooth', 'toothbrush', 'star'));
        syncDock();
      } else if (ev.type === 'station_complete') {
        audioManager.playStar(ev.careHearts - 1);
        showToast(stationSvg(ev.station) + itemSvg('heart'));
        syncAll();
      } else if (ev.type === 'care_cycle_complete' && !celebrationOpen) {
        const reward = appStore.recordPetCareCycle(profileId, ev.petId, ALL_PET_ACCESSORY_IDS);
        syncBar();
        window.setTimeout(() => {
          if (!unmounted) openCareCelebration(ev.petId, reward);
        }, 550);
      }
    }
  };

  const dock = mountDock(find('.pet-tray'), find('.pet-tabs'), engine, {
    onStation: (id) => {
      audioManager.unlock();
      engine.setStation(id);
      audioManager.playTap();
      syncMusicRoom();
      syncAll();
    },
    onTool: (id) => {
      audioManager.unlock();
      audioManager.playTap();
      const evs: PetEngineEvent[] = [];
      if (engine.state.station === 'bath') {
        engine.setBathTool(id as BathToolId);
      } else if (engine.state.station === 'care') {
        engine.setCareTool(id as CareToolId);
      } else {
        engine.setPlayTool(id as PlayToolId, evs);
        syncMusicRoom();
      }
      processEngineEvents(evs);
      syncDock();
    },
    onFood: (id) => {
      audioManager.unlock();
      const evs: PetEngineEvent[] = [];
      if (
        engine.addFoodToBento(id, evs) ||
        (engine.state.bentoPhase === 'feeding' && engine.feedNextBentoBite(evs))
      ) {
        processEngineEvents(evs);
        syncAll();
      }
    },
    onFeed: () => {
      audioManager.unlock();
      const evs: PetEngineEvent[] = [];
      if (engine.feedNextBentoBite(evs)) {
        processEngineEvents(evs);
        syncAll();
      }
    },
  });

  const onChip = (chip: HTMLButtonElement) => {
    audioManager.unlock();
    const id = chip.dataset.petId as PetId;
    const prog = getProg();
    if (!prog.unlockedPetIds.includes(id)) {
      audioManager.playTap();
      showToast(`${CONTROL_ICONS.lock}<b>${getPetSpec(id).unlockAtStars}</b>${itemSvg('star')}`);
      return;
    }
    if (id !== engine.state.petId) {
      appStore.selectPetPal(profileId, id);
      engine.setPet(id, prog.equippedByPet[id]);
      syncAll();
    }
    audioManager.playPetVoice(id, 'happy');
  };
  chips.forEach((chip) => chip.addEventListener('click', () => onChip(chip)));

  const takePolaroidPhoto = () => {
    audioManager.unlock();
    audioManager.playCameraShutter();
    flash.classList.remove('is-on');
    void flash.offsetWidth;
    flash.classList.add('is-on');

    const dataUrl = capturePetPolaroidDataUrl(engine.state);
    if (dataUrl) {
      appStore.savePetPhoto(profileId, {
        id: `snap-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        petId: engine.state.petId,
        station: engine.state.station,
        dataUrl,
        createdAt: Date.now(),
      });
      syncBar();
      showToast(pictures('camera', 'photo'));
    }
  };

  const syncCanvasSize = () => {
    const rect = stageWrap.getBoundingClientRect();
    const nextW = Math.max(200, Math.round(rect.width || canvas.clientWidth || window.innerWidth));
    const nextH = Math.max(180, Math.round(rect.height || canvas.clientHeight || 360));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (nextW === viewWidth && nextH === viewHeight && dpr === lastDpr) return;
    viewWidth = nextW;
    viewHeight = nextH;
    lastDpr = dpr;
    canvas.width = Math.round(nextW * dpr);
    canvas.height = Math.round(nextH * dpr);
    draw();
  };

  const draw = () => {
    ctx.setTransform(lastDpr, 0, 0, lastDpr, 0, 0);
    lastVp = stage.draw(ctx, engine.state, viewWidth, viewHeight, lastDpr, look);
  };

  const getStageCoords = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return screenToPetStage(e.clientX - rect.left, e.clientY - rect.top, lastVp);
  };

  const onPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // The pointer can be gone already; the tap still counts.
    }
    const pt = getStageCoords(e);
    const evs: PetEngineEvent[] = [];
    engine.handlePointerDown(pt.x, pt.y, evs);
    processEngineEvents(evs);
  };

  const onPointerMove = (e: PointerEvent) => {
    const pt = getStageCoords(e);
    const isDown = e.pointerId === activePointerId;
    const evs: PetEngineEvent[] = [];
    engine.handlePointerMove(pt.x, pt.y, isDown, evs);
    processEngineEvents(evs);
  };

  const onPointerEnd = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    engine.handlePointerUp();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  window.addEventListener('resize', syncCanvasSize);
  // Covers tray height, rotation and Fold changes without reading the layout every frame.
  const resizeObserver = new ResizeObserver(syncCanvasSize);
  resizeObserver.observe(stageWrap);

  find('.pet-home').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onExitToHub();
  });

  muteBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    syncMute(muted);
    petPalsMusic.sync();
  });

  find('.pet-parent').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenParentGate();
  });

  const onClose = () => {
    overlay = null;
  };

  find('.pet-open-wardrobe').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    appStore.markPetAccessoriesSeen(profileId);
    syncBar();
    const { petId } = engine.state;
    overlay = openWardrobe(modalHost, profileId, petId, {
      onEquip: () => engine.setEquipped(getProg().equippedByPet[petId]),
      onLocked: () => showToast(pictures('gift', 'heart', 'heart', 'heart')),
      onClose,
    });
  });

  find('.pet-camera').addEventListener('click', takePolaroidPhoto);

  find('.pet-open-album').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    overlay = openAlbum(modalHost, profileId, { onTakePhoto: takePolaroidPhoto, onChange: syncBar, onClose });
  });

  const unsubStore = appStore.subscribe((next) => {
    syncMute(next.audio.muted);
    engine.setLabelLang(next.petPalsSettings.labelLang);
    engine.setEquipped(next.profiles[profileId].petPals.equippedByPet[engine.state.petId]);
    petPalsMusic.sync();
    syncAll();
  });
  const unsubTheme = subscribeTheme((mode) => {
    look.dark = mode === 'dark';
    chipsToPaint = [...chips];
    syncDock();
  });
  const onMotionChange = () => {
    look.still = motionQuery.matches;
  };
  motionQuery.addEventListener('change', onMotionChange);

  syncMute(initialAppState.audio.muted);
  // The bars are filled before the stage is measured, so the first frame has its final size.
  syncAll();
  syncCanvasSize();

  const loop = (now: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const evs: PetEngineEvent[] = [];
    engine.step(dt, evs);
    if (evs.length > 0) {
      processEngineEvents(evs);
    }
    if (dock.isStale()) syncDock();

    draw();
    overlay?.draw(look.still ? 0 : now / 1000, look.dark);
    // One face per frame keeps the opening free of a long task.
    const chip = chipsToPaint.shift();
    if (chip) paintFace(chip.querySelector('canvas')!, chip.dataset.petId as PetId, look.dark);
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    petPalsMusic.stop();
    unsubStore();
    unsubTheme();
    motionQuery.removeEventListener('change', onMotionChange);
    resizeObserver.disconnect();
    window.removeEventListener('resize', syncCanvasSize);
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    overlay?.close();
    stage.dispose();
    canvas.width = canvas.height = 0;
    root.remove();
  };
}
