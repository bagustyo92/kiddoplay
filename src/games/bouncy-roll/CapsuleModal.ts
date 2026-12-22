import { audioManager } from '../../core/audio';
import { appStore, ROLL_CAPSULE_COST } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { CONTROL_ICONS, marblePictureHtml, OBJECT_ICONS } from './icons';
import { ALL_BALL_SKIN_IDS, BALL_SKINS, getBallSkinById, paintBallSkinCanvas } from './skins';
import type { BallSkinDef } from './types';

/** Seconds the preview marble rolls along the wooden groove before settling cleanly to rest. */
const ROLL_DURATION = 4.5;

function swatchHtml(skin: BallSkinDef, unlocked: boolean, selected: boolean): string {
  const label = unlocked ? skin.name : `${skin.name}, locked`;
  return `
    <button
      class="br-swatch"
      type="button"
      data-ball-skin="${skin.id}"
      aria-label="${label}"
      ${unlocked ? `aria-pressed="${String(selected)}"` : 'disabled'}
    >
      <span class="br-swatch-pic">${marblePictureHtml(skin.id, 56)}</span>
      <span class="br-swatch-lock" ${unlocked ? 'hidden' : ''}>${CONTROL_ICONS.lock}</span>
      <span class="br-swatch-check" ${unlocked ? '' : 'hidden'}>${CONTROL_ICONS.check}</span>
    </button>`;
}

export function openCapsuleModal(profileId: ProfileId, onClose: () => void): () => void {
  const getProg = () => appStore.getProfile(profileId).roll;
  const initProg = getProg();

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop br-root br-scrim';
  overlay.innerHTML = `
    <div class="br-dialog br-capsule" role="dialog" aria-modal="true" aria-labelledby="br-capsule-title" tabindex="-1">
      <div class="br-capsule-head">
        <span class="br-capsule-emblem">${OBJECT_ICONS.capsule}</span>
        <h2 id="br-capsule-title">Marbles</h2>
        <span class="br-capsule-count" aria-live="polite"></span>
        <button class="br-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>

      <div class="br-capsule-showcase">
        <div class="br-stage-wrap">
          <canvas class="br-capsule-stage" role="img"></canvas>
          <div class="br-burst" role="status" hidden></div>
        </div>

        <div class="br-dispenser">
          <div class="br-dispenser-meter">
            <div class="br-rail-track br-dispenser-track">
              <div class="br-rail-fill br-dispenser-fill"></div>
            </div>
            <div class="br-dispenser-bank">
              <span class="br-mini-coin">${OBJECT_ICONS.coin}</span>
              <span class="br-bank-num"></span>
            </div>
          </div>
          <button class="br-btn br-spin-btn" type="button" data-act="spin">
            <span class="br-spin-capsule">${OBJECT_ICONS.capsule}</span>
            <span class="br-spin-cost">
              <span class="br-mini-coin">${OBJECT_ICONS.coin}</span>
              <span>${ROLL_CAPSULE_COST}</span>
            </span>
          </button>
        </div>
      </div>

      <div class="br-swatches" role="group" aria-label="Marble collection">
        ${BALL_SKINS.map((skin) =>
          swatchHtml(
            skin,
            initProg.unlockedSkinIds.includes(skin.id),
            initProg.selectedSkinId === skin.id
          )
        ).join('')}
      </div>

      <button class="br-btn br-btn-big br-btn-main br-capsule-done" type="button" data-act="done" aria-label="Done">
        ${CONTROL_ICONS.check}
      </button>
    </div>
  `;

  const dialog = overlay.querySelector<HTMLElement>('.br-dialog')!;
  const stage = overlay.querySelector<HTMLCanvasElement>('.br-capsule-stage')!;
  const burstEl = overlay.querySelector<HTMLElement>('.br-burst')!;
  const countEl = overlay.querySelector<HTMLElement>('.br-capsule-count')!;
  const fillEl = overlay.querySelector<HTMLElement>('.br-dispenser-fill')!;
  const bankNumEl = overlay.querySelector<HTMLElement>('.br-bank-num')!;
  const spinBtn = overlay.querySelector<HTMLButtonElement>('[data-act="spin"]')!;
  const doneBtn = overlay.querySelector<HTMLButtonElement>('[data-act="done"]')!;
  const swatchesEl = overlay.querySelector<HTMLElement>('.br-swatches')!;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let closed = false;
  let rafId = 0;
  let startedAt = performance.now();
  let texSkinId = '';
  let cachedW = 0;
  let cachedH = 0;
  let cachedDark: boolean | null = null;
  let bgCanvas: HTMLCanvasElement | null = null;
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 256;
  texCanvas.height = 128;

  const ensureBg = (w: number, h: number, dpr: number, dark: boolean) => {
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (bgCanvas && cachedW === pxW && cachedH === pxH && cachedDark === dark) return;
    cachedW = pxW;
    cachedH = pxH;
    cachedDark = dark;
    stage.width = pxW;
    stage.height = pxH;

    bgCanvas = document.createElement('canvas');
    bgCanvas.width = pxW;
    bgCanvas.height = pxH;
    const ctx = bgCanvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Warm wooden marble-run trough stage backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (dark) {
      grad.addColorStop(0, '#2B221B');
      grad.addColorStop(1, '#3D2F23');
    } else {
      grad.addColorStop(0, '#E4F2F7');
      grad.addColorStop(0.55, '#F4EAD7');
      grad.addColorStop(1, '#EAD6B7');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Grooved wooden track shelf running across the bottom half
    const railTop = h * 0.56;
    const railH = h * 0.34;
    ctx.fillStyle = dark ? '#7E593B' : '#DFAB6C';
    ctx.fillRect(0, railTop, w, railH);

    // Recessed darker wood groove in the middle of the wooden beam
    ctx.fillStyle = dark ? '#543822' : '#B87E40';
    ctx.fillRect(0, railTop + railH * 0.24, w, railH * 0.46);

    // Top sunlit shoulder highlight & carved rim lines
    ctx.fillStyle = dark ? '#A37A54' : '#F6D7A6';
    ctx.fillRect(0, railTop + 2, w, 4);
    ctx.fillStyle = dark ? '#26180D' : '#6E4420';
    ctx.fillRect(0, railTop, w, 2.5);
    ctx.fillRect(0, railTop + railH - 2, w, 2.5);

    // Four turned wooden pegs pinning the trough rails
    const pegSpots = [w * 0.12, w * 0.28, w * 0.72, w * 0.88];
    for (const px of pegSpots) {
      const py = railTop + railH * 0.82;
      ctx.fillStyle = dark ? '#26180D' : '#6E4420';
      ctx.beginPath();
      ctx.arc(px, py + 1.5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark ? '#C79B6E' : '#F3D09B';
      ctx.strokeStyle = dark ? '#26180D' : '#5A3314';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  const paintStage = (easedSec: number, settlePhase: number) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const ctx = stage.getContext('2d');
    if (!ctx || !w || !h) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const dark = getTheme() === 'dark';
    ensureBg(w, h, dpr, dark);

    const skinId = getProg().selectedSkinId;
    if (skinId !== texSkinId) {
      texSkinId = skinId;
      paintBallSkinCanvas(texCanvas, skinId);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const r = Math.min(w * 0.22, h * 0.34, 44);
    const cx = w * 0.5;
    // Gentle vertical hop right after picking a skin, settling smoothly onto the wooden groove.
    const hop = Math.max(0, 1 - settlePhase * 1.4) * Math.abs(Math.sin(easedSec * 5.2)) * 9;
    const cy = h * 0.52 - hop;

    // Grounded contact shadow in the wooden groove
    ctx.fillStyle = dark ? 'rgba(10, 6, 3, 0.48)' : 'rgba(66, 38, 15, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.72, r * (0.98 - hop * 0.02), r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clipped rolling marble using the real equirectangular skin texture
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const drawW = r * 4;
    const drawH = r * 2;
    const scrollPx = ((easedSec * 52) % texCanvas.width) * (drawW / texCanvas.width);
    ctx.drawImage(texCanvas, cx - r - scrollPx, cy - r, drawW, drawH);
    ctx.drawImage(texCanvas, cx - r - scrollPx + drawW, cy - r, drawW, drawH);

    // 3D sphere shading
    const shade = ctx.createRadialGradient(
      cx - r * 0.32,
      cy - r * 0.34,
      r * 0.1,
      cx,
      cy,
      r * 1.04
    );
    shade.addColorStop(0, 'rgba(255,255,255,0.46)');
    shade.addColorStop(0.55, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(30,18,8,0.38)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Crisp glossy highlight arc
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.32, cy - r * 0.36, r * 0.24, r * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Bold toybox outline matching the hub card & map
    ctx.strokeStyle = dark ? '#1E140B' : '#3B2A1A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  };

  const frame = (now: number) => {
    if (closed) return;
    const elapsed = (now - startedAt) / 1000;
    const t = Math.min(elapsed, ROLL_DURATION);
    // Smooth quadratic deceleration so the marble rolls to a natural wooden-track rest.
    const eased = t - (t * t) / (2 * ROLL_DURATION);
    paintStage(eased, t / ROLL_DURATION);
    if (elapsed < ROLL_DURATION) {
      rafId = requestAnimationFrame(frame);
    }
  };

  const rollPreview = () => {
    cancelAnimationFrame(rafId);
    startedAt = performance.now();
    if (motionQuery.matches) {
      paintStage(0.35, 1);
    } else {
      rafId = requestAnimationFrame(frame);
    }
  };

  const showBurst = (kind: 'none' | 'unlock' | 'all', skinName = '') => {
    if (kind === 'none') {
      burstEl.hidden = true;
      burstEl.innerHTML = '';
      return;
    }
    burstEl.hidden = false;
    burstEl.innerHTML =
      kind === 'unlock'
        ? `<span class="br-burst-icon">${OBJECT_ICONS.star}</span><span>${skinName}</span>`
        : `<span class="br-burst-icon">${OBJECT_ICONS.trophy}</span><span>All Open!</span>`;
  };

  const syncUi = (freshSkinId?: string) => {
    const prog = getProg();
    const skin = getBallSkinById(prog.selectedSkinId);
    const canSpin = prog.coinBank >= ROLL_CAPSULE_COST;
    const pct = Math.min(100, Math.round((prog.coinBank / ROLL_CAPSULE_COST) * 100));

    countEl.textContent = `${prog.unlockedSkinIds.length} / ${BALL_SKINS.length}`;
    stage.setAttribute('aria-label', `${skin.name} marble preview`);

    fillEl.style.width = `${pct}%`;
    bankNumEl.textContent = `${prog.coinBank} / ${ROLL_CAPSULE_COST}`;

    spinBtn.disabled = !canSpin;
    spinBtn.classList.toggle('br-btn-main', canSpin);
    spinBtn.setAttribute(
      'aria-label',
      canSpin
        ? `Open marble capsule for ${ROLL_CAPSULE_COST} coins`
        : `Need ${ROLL_CAPSULE_COST} coins to open capsule, you have ${prog.coinBank}`
    );

    swatchesEl.querySelectorAll<HTMLButtonElement>('.br-swatch').forEach((btn) => {
      const id = btn.dataset.ballSkin!;
      const item = getBallSkinById(id);
      const unlocked = prog.unlockedSkinIds.includes(id);
      const selected = prog.selectedSkinId === id;

      btn.disabled = !unlocked;
      btn.setAttribute('aria-label', unlocked ? item.name : `${item.name}, locked`);
      if (unlocked) {
        btn.setAttribute('aria-pressed', String(selected));
      } else {
        btn.removeAttribute('aria-pressed');
      }
      btn.querySelector<HTMLElement>('.br-swatch-lock')!.hidden = unlocked;
      btn.querySelector<HTMLElement>('.br-swatch-check')!.hidden = !unlocked;
      btn.classList.toggle('is-fresh', Boolean(freshSkinId && freshSkinId === id));
    });
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    releaseFocus();
    unsubscribeTheme();
    observer.disconnect();
    overlay.remove();
    onClose();
  };

  const closeWithTap = () => {
    audioManager.playTap();
    close();
  };

  overlay.addEventListener('click', (e) => {
    const target = e.target as Element;
    if (target === overlay || target.closest('[data-act="close"]') || target.closest('[data-act="done"]')) {
      closeWithTap();
      return;
    }

    if (target.closest('[data-act="spin"]')) {
      if (spinBtn.disabled) return;
      const result = appStore.openRollCapsule(profileId, ALL_BALL_SKIN_IDS);
      if (!result) return;
      audioManager.playCapsulePop();
      if (result.unlockedSkinId) {
        const unlockedSkin = getBallSkinById(result.unlockedSkinId);
        syncUi(result.unlockedSkinId);
        showBurst('unlock', unlockedSkin.name);
        if (spinBtn.disabled) {
          swatchesEl.querySelector<HTMLButtonElement>(`[data-ball-skin="${result.unlockedSkinId}"]`)?.focus();
        }
      } else {
        syncUi();
        showBurst('all');
        if (spinBtn.disabled) doneBtn.focus();
      }
      rollPreview();
      return;
    }

    const swatch = target.closest<HTMLButtonElement>('.br-swatch:not(:disabled)');
    if (swatch) {
      const skinId = swatch.dataset.ballSkin!;
      appStore.setRollSkin(profileId, skinId);
      audioManager.playCoin(3);
      showBurst('none');
      syncUi();
      rollPreview();
    }
  });

  document.body.appendChild(overlay);
  syncUi();
  rollPreview();

  const releaseFocus = holdFocus(dialog, closeWithTap);
  const unsubscribeTheme = subscribeTheme(() => {
    cachedDark = null;
    rollPreview();
  });
  const observer = new ResizeObserver(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (Math.round(stage.clientWidth * dpr) !== cachedW) rollPreview();
  });
  observer.observe(stage);

  return close;
}
