import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetAccessorySlot, PetId, PetStationId, ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import {
  ALL_PET_ACCESSORY_IDS,
  formatPetLabel,
  getAccessorySpec,
  getPetSpec,
  PET_PALS_ACCESSORIES,
  PET_PALS_FOODS,
  PET_PALS_PETS,
  PET_PALS_TOOLS,
  STATION_META,
} from './catalog';
import { PetPalsEngine } from './engine';
import { petPalsMusic } from './music';
import {
  capturePetPolaroidDataUrl,
  computePetStageViewport,
  renderPetPalsScene,
  screenToPetStage,
  type PetStageViewport,
} from './renderer';
import type { BathToolId, CareToolId, PetEngineEvent, PlayToolId } from './types';

export interface PetPalsViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STATIONS: readonly PetStationId[] = ['bath', 'bento', 'care', 'play'];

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

  container.innerHTML = `
    <div class="pp-studio-screen">
      <header class="pp-topbar">
        <div class="pp-topbar-left">
          <button class="icon-btn pp-home-btn" type="button" aria-label="Home">
            ${ICONS.home}
          </button>
          <button class="icon-btn pp-mute-btn" type="button" aria-label="Sound">
            ${initialAppState.audio.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
          <button class="icon-btn pp-parent-btn" type="button" aria-label="Parent Settings">
            ${ICONS.gear}
          </button>
        </div>

        <div class="pp-pet-strip" role="tablist" aria-label="Pets"></div>

        <div class="pp-topbar-right">
          <div class="pp-care-hearts" aria-label="Care Hearts"></div>
          <button class="pp-action-pill pp-wardrobe-btn" type="button" aria-label="Dress Up">
            <span>🎀</span>
            <span class="pp-badge pp-wardrobe-badge" hidden></span>
          </button>
          <button class="pp-action-pill pp-camera-btn" type="button" aria-label="Take Photo">
            <span>📸</span>
          </button>
          <button class="pp-action-pill pp-album-btn" type="button" aria-label="Photo Album">
            <span>🖼️</span>
            <span class="pp-badge pp-album-count" hidden></span>
          </button>
        </div>
      </header>

      <main class="pp-stage-wrap">
        <canvas class="pp-canvas"></canvas>
        <div class="pp-flash-veil"></div>
        <div class="pp-toast-host"></div>
      </main>

      <footer class="pp-dock">
        <div class="pp-context-tray"></div>
        <nav class="pp-station-tabs" aria-label="Stations"></nav>
      </footer>

      <div class="pp-modal-host"></div>
    </div>
  `;

  const screenEl = container.querySelector<HTMLElement>('.pp-studio-screen')!;
  const stageWrap = container.querySelector<HTMLElement>('.pp-stage-wrap')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.pp-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const petStripEl = container.querySelector<HTMLElement>('.pp-pet-strip')!;
  const heartsEl = container.querySelector<HTMLElement>('.pp-care-hearts')!;
  const wardrobeBtn = container.querySelector<HTMLButtonElement>('.pp-wardrobe-btn')!;
  const wardrobeBadge = container.querySelector<HTMLElement>('.pp-wardrobe-badge')!;
  const cameraBtn = container.querySelector<HTMLButtonElement>('.pp-camera-btn')!;
  const albumBtn = container.querySelector<HTMLButtonElement>('.pp-album-btn')!;
  const albumCountEl = container.querySelector<HTMLElement>('.pp-album-count')!;
  const flashVeil = container.querySelector<HTMLElement>('.pp-flash-veil')!;
  const toastHost = container.querySelector<HTMLElement>('.pp-toast-host')!;
  const contextTray = container.querySelector<HTMLElement>('.pp-context-tray')!;
  const stationTabs = container.querySelector<HTMLElement>('.pp-station-tabs')!;
  const modalHost = container.querySelector<HTMLElement>('.pp-modal-host')!;
  const homeBtn = container.querySelector<HTMLButtonElement>('.pp-home-btn')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('.pp-mute-btn')!;
  const parentBtn = container.querySelector<HTMLButtonElement>('.pp-parent-btn')!;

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
  let lastSuggestedKey = '';

  const showToast = (html: string) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastHost.innerHTML = `<div class="pp-toast">${html}</div>`;
    toastTimer = window.setTimeout(() => {
      if (!unmounted) toastHost.innerHTML = '';
    }, 1700);
  };

  const getProg = () => appStore.getProfile(profileId).petPals;
  const getSettings = () => appStore.getState().petPalsSettings;

  const syncMusicRoom = () => {
    const mode =
      engine.state.station === 'play' && engine.state.lampDimmed
        ? 'lullaby'
        : engine.state.station;
    petPalsMusic.setMode(mode);
    petPalsMusic.sync();
  };

  const renderTopBars = () => {
    const prog = getProg();
    const s = engine.state;

    // 6-Pet Switcher Strip
    petStripEl.innerHTML = PET_PALS_PETS.map((pet) => {
      const unlocked = prog.unlockedPetIds.includes(pet.id);
      const selected = s.petId === pet.id;
      const stars = prog.starsByPet[pet.id] ?? 0;
      return `
        <button
          type="button"
          class="pp-pet-chip ${selected ? 'active' : ''} ${unlocked ? '' : 'locked'}"
          data-pet-id="${pet.id}"
          aria-label="${pet.name}"
          aria-selected="${selected}"
        >
          <span class="pp-pet-emoji">${pet.emoji}</span>
          ${
            unlocked
              ? `<span class="pp-pet-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`
              : `<span class="pp-pet-lock">🔒${pet.unlockAtStars}⭐</span>`
          }
        </button>
      `;
    }).join('');

    petStripEl.querySelectorAll<HTMLButtonElement>('[data-pet-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const pid = btn.dataset.petId as PetId;
        const currentProg = getProg();
        if (!currentProg.unlockedPetIds.includes(pid)) {
          const pet = getPetSpec(pid);
          audioManager.playTap();
          showToast(`🔒 ${pet.emoji} ${pet.unlockAtStars} ⭐`);
          return;
        }
        if (pid === engine.state.petId) {
          audioManager.playPetVoice(pid, 'happy');
          return;
        }
        appStore.selectPetPal(profileId, pid);
        engine.setPet(pid, currentProg.equippedByPet[pid]);
        audioManager.playPetVoice(pid, 'happy');
        renderAllUi();
      });
    });

    // 3-Heart Care Happiness Meter
    heartsEl.innerHTML = [1, 2, 3]
      .map(
        (n) =>
          `<span class="pp-care-heart ${s.careHearts >= n ? 'filled' : ''}">${
            s.careHearts >= n ? '💖' : '🤍'
          }</span>`
      )
      .join('');

    // Wardrobe unseen badge
    if (prog.unseenAccessoryIds.length > 0) {
      wardrobeBadge.hidden = false;
      wardrobeBadge.textContent = String(prog.unseenAccessoryIds.length);
    } else {
      wardrobeBadge.hidden = true;
    }

    // Polaroid Album count badge
    if (prog.photos.length > 0) {
      albumCountEl.hidden = false;
      albumCountEl.textContent = String(prog.photos.length);
    } else {
      albumCountEl.hidden = true;
    }
  };

  const renderStationTabs = () => {
    const s = engine.state;
    const lang = getSettings().labelLang;
    stationTabs.innerHTML = STATIONS.map((stId) => {
      const meta = STATION_META[stId];
      const active = s.station === stId;
      const done = s.completedStationsThisCycle.includes(stId);
      const urgent = stId === 'care' && s.stickyTeeth;
      const label = formatPetLabel(meta.label, lang);
      return `
        <button
          type="button"
          class="pp-station-btn ${active ? 'active' : ''} ${done ? 'done' : ''} ${urgent ? 'urgent' : ''}"
          data-station="${stId}"
          style="--st-accent: ${meta.accent}"
          aria-label="${meta.label.en}"
        >
          <span class="pp-st-emoji">${meta.emoji}</span>
          ${label ? `<span class="pp-st-label">${label}</span>` : ''}
          ${
            urgent
              ? '<span class="pp-st-dot urgent">🦷</span>'
              : done
                ? '<span class="pp-st-dot done">✓</span>'
                : s.needs[stId]
                  ? '<span class="pp-st-dot need"></span>'
                  : ''
          }
        </button>
      `;
    }).join('');

    stationTabs.querySelectorAll<HTMLButtonElement>('[data-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const stId = btn.dataset.station as PetStationId;
        engine.setStation(stId);
        audioManager.playTap();
        syncMusicRoom();
        renderAllUi();
      });
    });
  };

  const renderContextTray = () => {
    const s = engine.state;
    const lang = getSettings().labelLang;

    if (s.station === 'bento') {
      const hasBites = s.bentoSlots.some((sl) => sl !== null && !sl.eaten);
      const requestedIds = new Set(
        s.bentoRequest.filter((r) => r.currentCount < r.targetCount).map((r) => r.foodId)
      );
      contextTray.innerHTML = `
        <div class="pp-tray-scroll pp-food-tray">
          ${
            hasBites
              ? `<button type="button" class="pp-tool-btn pp-feed-btn ${s.bentoPhase === 'feeding' ? 'suggested' : ''}" data-feed-bento="1">
                  <span class="pp-tool-emoji">😋</span>
                  ${lang !== 'off' ? `<span class="pp-tool-label">${lang === 'en' ? 'Feed!' : 'Suapi!'}</span>` : ''}
                </button>`
              : ''
          }
          ${PET_PALS_FOODS.map((food) => {
            const label = formatPetLabel(food.label, lang);
            const isSuggested = s.bentoPhase === 'packing' && requestedIds.has(food.id);
            const isSweet = food.category === 'sweet';
            return `
              <button
                type="button"
                class="pp-tool-btn pp-food-btn ${isSuggested ? 'suggested' : ''} ${isSweet ? 'sweet' : ''}"
                data-food-id="${food.id}"
                style="--tool-bg: ${food.color}"
                aria-label="${food.label.en}"
              >
                <span class="pp-tool-emoji">${food.emoji}</span>
                ${label ? `<span class="pp-tool-label">${label}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      `;

      contextTray.querySelector<HTMLButtonElement>('[data-feed-bento]')?.addEventListener('click', () => {
        audioManager.unlock();
        const evs: PetEngineEvent[] = [];
        if (engine.feedNextBentoBite(evs)) {
          processEngineEvents(evs);
          renderAllUi();
        }
      });

      contextTray.querySelectorAll<HTMLButtonElement>('[data-food-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioManager.unlock();
          const fid = btn.dataset.foodId!;
          const evs: PetEngineEvent[] = [];
          if (engine.addFoodToBento(fid, evs)) {
            processEngineEvents(evs);
            renderContextTray();
          } else if (engine.state.bentoPhase === 'feeding') {
            if (engine.feedNextBentoBite(evs)) {
              processEngineEvents(evs);
              renderAllUi();
            }
          }
        });
      });
      return;
    }

    const stationTools = PET_PALS_TOOLS.filter((t) => t.station === s.station);
    const activeId =
      s.station === 'bath'
        ? s.bathTool
        : s.station === 'care'
          ? s.careTool
          : s.playTool;
    const suggested = engine.getSuggestedTool();
    lastSuggestedKey = `${s.station}:${suggested ?? ''}:${activeId}:${s.lampDimmed}`;

    contextTray.innerHTML = `
      <div class="pp-tray-scroll">
        ${stationTools
          .map((tool) => {
            const isSelected =
              tool.id === 'lamp' ? s.lampDimmed : activeId === tool.id;
            const isSuggested = suggested === tool.id && !isSelected;
            const label = formatPetLabel(tool.label, lang);
            return `
              <button
                type="button"
                class="pp-tool-btn ${isSelected ? 'active' : ''} ${isSuggested ? 'suggested' : ''}"
                data-tool-id="${tool.id}"
                style="--tool-bg: ${tool.color}"
                aria-label="${tool.label.en}"
              >
                <span class="pp-tool-emoji">${tool.emoji}</span>
                ${label ? `<span class="pp-tool-label">${label}</span>` : ''}
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    contextTray.querySelectorAll<HTMLButtonElement>('[data-tool-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const tid = btn.dataset.toolId!;
        audioManager.playTap();
        const evs: PetEngineEvent[] = [];
        if (s.station === 'bath') {
          engine.setBathTool(tid as BathToolId);
        } else if (s.station === 'care') {
          engine.setCareTool(tid as CareToolId);
        } else {
          engine.setPlayTool(tid as PlayToolId, evs);
          syncMusicRoom();
        }
        processEngineEvents(evs);
        renderContextTray();
      });
    });
  };

  const renderAllUi = () => {
    renderTopBars();
    renderStationTabs();
    renderContextTray();
  };

  const openWardrobeModal = () => {
    appStore.markPetAccessoriesSeen(profileId);
    renderTopBars();

    let activeSlot: PetAccessorySlot = 'hat';

    const drawModal = () => {
      const prog = getProg();
      const petId = engine.state.petId;
      const pet = getPetSpec(petId);
      const eq = prog.equippedByPet[petId];
      const lang = getSettings().labelLang;
      const items = PET_PALS_ACCESSORIES.filter((a) => a.slot === activeSlot);

      modalHost.innerHTML = `
        <div class="pp-modal-backdrop">
          <div class="pp-modal-card pp-wardrobe-card" role="dialog" aria-modal="true" aria-label="Wardrobe">
            <div class="pp-modal-head">
              <div class="pp-modal-title">🎀 ${pet.emoji} ${pet.name}</div>
              <button type="button" class="modal-close-btn pp-close-modal" aria-label="Close">✕</button>
            </div>
            <div class="pp-slot-tabs">
              <button type="button" class="pp-slot-tab ${activeSlot === 'hat' ? 'active' : ''}" data-slot="hat">👒</button>
              <button type="button" class="pp-slot-tab ${activeSlot === 'face' ? 'active' : ''}" data-slot="face">🕶️</button>
              <button type="button" class="pp-slot-tab ${activeSlot === 'neck' ? 'active' : ''}" data-slot="neck">🧣</button>
            </div>
            <div class="pp-acc-grid">
              <button type="button" class="pp-acc-card ${eq[activeSlot] === null ? 'equipped' : ''}" data-acc-id="">
                <span class="pp-acc-emoji">🚫</span>
                ${lang !== 'off' ? `<span class="pp-acc-lbl">${lang === 'en' ? 'None' : 'Lepas'}</span>` : ''}
              </button>
              ${items
                .map((acc) => {
                  const unlocked = prog.unlockedAccessoryIds.includes(acc.id);
                  const equipped = eq[activeSlot] === acc.id;
                  const lbl = formatPetLabel(acc.label, lang);
                  return `
                    <button
                      type="button"
                      class="pp-acc-card ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}"
                      data-acc-id="${acc.id}"
                      style="--acc-tint: ${acc.primaryColor}"
                    >
                      <span class="pp-acc-emoji">${unlocked ? acc.emoji : '🎁'}</span>
                      ${lbl ? `<span class="pp-acc-lbl">${unlocked ? lbl : '🔒'}</span>` : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;

      modalHost.querySelector('.pp-close-modal')?.addEventListener('click', () => {
        audioManager.playTap();
        modalHost.innerHTML = '';
      });
      modalHost.querySelector('.pp-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) modalHost.innerHTML = '';
      });
      modalHost.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioManager.playTap();
          activeSlot = btn.dataset.slot as PetAccessorySlot;
          drawModal();
        });
      });
      modalHost.querySelectorAll<HTMLButtonElement>('[data-acc-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const aid = btn.dataset.accId || null;
          if (aid && !getProg().unlockedAccessoryIds.includes(aid)) {
            audioManager.playTap();
            showToast('🎁 💖 💖 💖');
            return;
          }
          appStore.equipPetAccessory(profileId, petId, activeSlot, aid);
          engine.setEquipped(getProg().equippedByPet[petId]);
          audioManager.playSlotSnap();
          drawModal();
        });
      });
    };

    drawModal();
  };

  const openAlbumModal = () => {
    const drawModal = () => {
      const photos = getProg().photos;
      modalHost.innerHTML = `
        <div class="pp-modal-backdrop">
          <div class="pp-modal-card pp-album-card" role="dialog" aria-modal="true" aria-label="Polaroid Album">
            <div class="pp-modal-head">
              <div class="pp-modal-title">📸 🖼️ (${photos.length})</div>
              <button type="button" class="modal-close-btn pp-close-modal" aria-label="Close">✕</button>
            </div>
            ${
              photos.length === 0
                ? `<div class="pp-album-empty">
                    <div class="pp-empty-icon">📸✨</div>
                    <button type="button" class="pill-btn pp-snap-now-btn">📸</button>
                  </div>`
                : `<div class="pp-polaroid-grid">
                    ${photos
                      .map(
                        (ph, idx) => `
                        <div class="pp-polaroid-item" style="--tilt: ${(idx % 2 === 0 ? -1 : 1) * (1.2 + (idx % 3) * 0.7)}deg">
                          <img src="${ph.dataUrl}" alt="${ph.petId}" class="pp-polaroid-img" data-boop-pet="${ph.petId}" />
                          <button type="button" class="pp-photo-del" data-del-photo="${ph.id}" aria-label="Delete Photo">✕</button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      `;

      modalHost.querySelector('.pp-close-modal')?.addEventListener('click', () => {
        audioManager.playTap();
        modalHost.innerHTML = '';
      });
      modalHost.querySelector('.pp-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) modalHost.innerHTML = '';
      });
      modalHost.querySelector('.pp-snap-now-btn')?.addEventListener('click', () => {
        modalHost.innerHTML = '';
        takePolaroidPhoto();
      });
      modalHost.querySelectorAll<HTMLElement>('[data-boop-pet]').forEach((img) => {
        img.addEventListener('click', () => {
          const pid = img.dataset.boopPet as PetId;
          audioManager.playPetVoice(pid, 'giggle');
          img.classList.remove('boop');
          void img.offsetWidth;
          img.classList.add('boop');
        });
      });
      modalHost.querySelectorAll<HTMLButtonElement>('[data-del-photo]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          audioManager.playTap();
          appStore.deletePetPhoto(profileId, btn.dataset.delPhoto!);
          renderTopBars();
          drawModal();
        });
      });
    };

    drawModal();
  };

  const openCareCelebrationModal = (
    petId: PetId,
    reward: {
      petStars: number;
      totalStarsEarned: number;
      newlyUnlockedPetIds: PetId[];
      unlockedAccessoryId: string | null;
    }
  ) => {
    celebrationOpen = true;
    const pet = getPetSpec(petId);
    const unlockedAcc = reward.unlockedAccessoryId
      ? getAccessorySpec(reward.unlockedAccessoryId)
      : null;
    let giftTaps = 0;
    const balloons = ['#FF758F', '#FFD166', '#80ED99', '#7CC6E8', '#C77DFF'];

    audioManager.playVictory();
    for (let i = 0; i < reward.petStars; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStar(i);
      }, 220 + i * 180);
    }

    const drawCelebration = () => {
      const opened = giftTaps >= 3 || !unlockedAcc;
      modalHost.innerHTML = `
        <div class="pp-modal-backdrop pp-celebrate-backdrop">
          <div class="pp-balloons-row">
            ${balloons
              .map(
                (color, idx) =>
                  `<button type="button" class="pp-balloon" data-balloon="${idx}" style="--b-color:${color}; --b-delay:${idx * 0.25}s">🎈</button>`
              )
              .join('')}
          </div>
          <div class="pp-modal-card pp-celebrate-card" role="dialog" aria-modal="true" aria-label="Celebration">
            <div class="pp-celeb-pet">${pet.emoji} ✨</div>
            <div class="pp-celeb-stars">
              ${[1, 2, 3]
                .map((n) => `<span class="pp-celeb-star">${reward.petStars >= n ? ICONS.starFilled : ICONS.starEmpty}</span>`)
                .join('')}
            </div>

            ${
              reward.newlyUnlockedPetIds.length > 0
                ? `<div class="pp-new-pet-banner">
                    🎉 ${reward.newlyUnlockedPetIds.map((id) => `${getPetSpec(id).emoji} ${getPetSpec(id).name}`).join(' & ')}!
                  </div>`
                : ''
            }

            ${
              unlockedAcc && !opened
                ? `<div class="pp-gift-zone">
                    <button type="button" class="pp-gift-box tap-${giftTaps}" data-tap-gift="1">
                      <span class="pp-gift-emoji">🎁</span>
                      <span class="pp-gift-pips">${'⭐'.repeat(giftTaps)}${'○'.repeat(3 - giftTaps)}</span>
                    </button>
                  </div>`
                : unlockedAcc && opened
                  ? `<div class="pp-gift-reveal">
                      <div class="pp-reveal-badge">${unlockedAcc.emoji}</div>
                      <button type="button" class="pill-btn pp-wear-now-btn" data-wear-acc="${unlockedAcc.id}">
                        🎀 ${unlockedAcc.emoji}
                      </button>
                    </div>`
                  : ''
            }

            <div class="pp-celeb-actions">
              <button type="button" class="big-circle-btn next pp-continue-btn" aria-label="Keep Playing">
                ${ICONS.play}
              </button>
            </div>
          </div>
        </div>
      `;

      modalHost.querySelectorAll<HTMLButtonElement>('[data-balloon]').forEach((b) => {
        b.addEventListener('click', () => {
          audioManager.playBubblePop();
          b.classList.add('popped');
        });
      });

      modalHost.querySelector<HTMLButtonElement>('[data-tap-gift]')?.addEventListener('click', () => {
        giftTaps++;
        if (giftTaps < 3) {
          audioManager.playChestKnock(giftTaps - 1);
        } else {
          audioManager.playChestKnock(2);
          audioManager.playAchievementUnlock();
        }
        drawCelebration();
      });

      modalHost.querySelector<HTMLButtonElement>('[data-wear-acc]')?.addEventListener('click', () => {
        if (!unlockedAcc) return;
        appStore.equipPetAccessory(profileId, petId, unlockedAcc.slot, unlockedAcc.id);
        engine.setEquipped(getProg().equippedByPet[petId]);
        audioManager.playSlotSnap();
        showToast(`🎀 ${unlockedAcc.emoji} ✨`);
      });

      modalHost.querySelector<HTMLButtonElement>('.pp-continue-btn')?.addEventListener('click', () => {
        audioManager.playTap();
        celebrationOpen = false;
        modalHost.innerHTML = '';
        engine.startFreshCycleAfterCelebration();
        renderAllUi();
      });
    };

    drawCelebration();
  };

  const takePolaroidPhoto = () => {
    audioManager.unlock();
    audioManager.playCameraShutter();
    flashVeil.classList.remove('flashing');
    void flashVeil.offsetWidth;
    flashVeil.classList.add('flashing');

    const dataUrl = capturePetPolaroidDataUrl(engine.state);
    if (dataUrl) {
      appStore.savePetPhoto(profileId, {
        id: `snap-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        petId: engine.state.petId,
        station: engine.state.station,
        dataUrl,
        createdAt: Date.now(),
      });
      renderTopBars();
      showToast('📸 🖼️ ✨');
    }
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
        showToast('🦷 🪥 ✨');
        renderStationTabs();
      } else if (ev.type === 'station_complete') {
        audioManager.playStar(ev.careHearts - 1);
        const stMeta = STATION_META[ev.station];
        showToast(`${stMeta.emoji} 💖`);
        renderTopBars();
        renderStationTabs();
      } else if (ev.type === 'care_cycle_complete' && !celebrationOpen) {
        const reward = appStore.recordPetCareCycle(
          profileId,
          ev.petId,
          ALL_PET_ACCESSORY_IDS
        );
        renderTopBars();
        window.setTimeout(() => {
          if (!unmounted) openCareCelebrationModal(ev.petId, reward);
        }, 550);
      }
    }
  };

  const syncCanvasSize = () => {
    const rect = stageWrap.getBoundingClientRect();
    const nextW = Math.max(200, Math.round(rect.width || canvas.clientWidth || window.innerWidth));
    const nextH = Math.max(180, Math.round(rect.height || canvas.clientHeight || 360));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetPixW = Math.round(nextW * dpr);
    const targetPixH = Math.round(nextH * dpr);
    if (
      nextW === viewWidth &&
      nextH === viewHeight &&
      dpr === lastDpr &&
      canvas.width === targetPixW &&
      canvas.height === targetPixH
    ) {
      return;
    }
    viewWidth = nextW;
    viewHeight = nextH;
    lastDpr = dpr;
    canvas.width = targetPixW;
    canvas.height = targetPixH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      // Ignore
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
  window.addEventListener('orientationchange', syncCanvasSize);
  window.visualViewport?.addEventListener('resize', syncCanvasSize);

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => syncCanvasSize())
      : null;
  resizeObserver?.observe(stageWrap);

  homeBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onExitToHub();
  });

  muteBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    muteBtn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
    petPalsMusic.sync();
  });

  parentBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenParentGate();
  });

  wardrobeBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    openWardrobeModal();
  });

  cameraBtn.addEventListener('click', takePolaroidPhoto);

  albumBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    openAlbumModal();
  });

  const unsubStore = appStore.subscribe((next) => {
    muteBtn.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
    engine.setLabelLang(next.petPalsSettings.labelLang);
    const nextProg = next.profiles[profileId].petPals;
    engine.setEquipped(nextProg.equippedByPet[engine.state.petId]);
    petPalsMusic.sync();
    renderAllUi();
  });

  // Populate topbar & dock FIRST, then measure stageWrap so initial frame NEVER stretches!
  renderAllUi();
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

    // Keep suggested tool highlight synced dynamically as steps finish!
    if (engine.state.station !== 'bento') {
      const sug = engine.getSuggestedTool();
      const activeId =
        engine.state.station === 'bath'
          ? engine.state.bathTool
          : engine.state.station === 'care'
            ? engine.state.careTool
            : engine.state.playTool;
      const nextKey = `${engine.state.station}:${sug ?? ''}:${activeId}:${engine.state.lampDimmed}`;
      if (nextKey !== lastSuggestedKey) {
        renderContextTray();
      }
    }

    // Guard every frame against Fold unfold, iPad rotation, or dock height changes!
    syncCanvasSize();
    lastVp = renderPetPalsScene(ctx, engine.state, viewWidth, viewHeight);
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    petPalsMusic.stop();
    unsubStore();
    resizeObserver?.disconnect();
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerEnd);
    canvas.removeEventListener('pointercancel', onPointerEnd);
    window.removeEventListener('resize', syncCanvasSize);
    window.removeEventListener('orientationchange', syncCanvasSize);
    window.visualViewport?.removeEventListener('resize', syncCanvasSize);
    screenEl.remove();
  };
}
