import { audioManager } from '../../core/audio';
import { appStore, ROLL_CAPSULE_COST } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { ALL_BALL_SKIN_IDS, BALL_SKINS, getBallSkinById, paintBallSkinCanvas } from './skins';

export function openCapsuleModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  let rafId: number | null = null;
  let justUnlockedId: string | null = null;
  let celebrationParty = false;

  const close = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    const prog = appStore.getProfile(profileId).roll;
    const capsuleReady = prog.coinBank >= ROLL_CAPSULE_COST;
    const bankPct = Math.min(100, Math.round((prog.coinBank / ROLL_CAPSULE_COST) * 100));
    const allUnlocked = prog.unlockedSkinIds.length >= BALL_SKINS.length;
    const selectedSkin = getBallSkinById(prog.selectedSkinId);

    overlay.innerHTML = `
      <div class="modal-card capsule-modal-card" role="dialog" aria-modal="true" aria-label="Ball Skins and Surprise Capsule">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="inline-star" style="width:34px;height:34px;">${ICONS.ballCloset}</span>
            <span class="ball-count-badge">${prog.unlockedSkinIds.length} / ${BALL_SKINS.length}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="ball-preview-stage ${justUnlockedId || celebrationParty ? 'celebrating' : ''}">
          <canvas class="ball-preview-canvas"></canvas>
          ${justUnlockedId ? `<div class="new-skin-burst">✨ ${selectedSkin.name}! ✨</div>` : ''}
          ${celebrationParty ? `<div class="new-skin-burst">🎉 ⭐ 🎉</div>` : ''}
        </div>

        <div class="capsule-machine-box ${capsuleReady ? 'ready' : ''}">
          <button
            class="capsule-pop-btn ${capsuleReady ? 'ready' : ''}"
            type="button"
            aria-label="Open Surprise Capsule"
          >
            <span class="capsule-big-svg">${ICONS.capsule}</span>
          </button>
          <div class="capsule-bank-info">
            <div class="capsule-bar-track">
              <div class="capsule-bar-fill" style="width:${bankPct}%"></div>
            </div>
            <div class="capsule-bank-row">
              <span class="inline-star">${ICONS.coin}</span>
              <span class="capsule-bank-num">${prog.coinBank} / ${ROLL_CAPSULE_COST}</span>
              ${
                capsuleReady
                  ? `<span class="capsule-tap-badge">${allUnlocked ? '🎉' : '🎁 !'}</span>`
                  : ''
              }
            </div>
          </div>
        </div>

        <div class="ball-swatch-grid">
          ${BALL_SKINS.map((skin) => {
            const unlocked = prog.unlockedSkinIds.includes(skin.id);
            const selected = prog.selectedSkinId === skin.id;
            const isFresh = justUnlockedId === skin.id;
            return `
              <button
                class="wardrobe-swatch ball-swatch ${selected ? 'selected' : ''} ${
                  unlocked ? '' : 'locked'
                } ${isFresh ? 'fresh-pop' : ''}"
                type="button"
                data-ball-skin="${skin.id}"
                ${unlocked ? '' : 'disabled'}
                aria-label="${skin.name}"
              >
                <span class="swatch-dot" style="background: ${skin.previewBg}; border-color: ${skin.borderColor};"></span>
                ${unlocked ? '' : `<span class="swatch-lock">${ICONS.lock}</span>`}
              </button>
            `;
          }).join('')}
        </div>

        <div style="display:flex;justify-content:center;">
          <button class="pill-btn done-btn" type="button" style="min-width:160px;">✓</button>
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', close);
    overlay.querySelector('.done-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelector<HTMLButtonElement>('.capsule-pop-btn')?.addEventListener('click', () => {
      const currentBank = appStore.getProfile(profileId).roll.coinBank;
      if (currentBank < ROLL_CAPSULE_COST) {
        audioManager.playBumperBoing();
        const btn = overlay.querySelector<HTMLElement>('.capsule-pop-btn');
        btn?.classList.remove('nudge');
        void btn?.offsetWidth;
        btn?.classList.add('nudge');
        return;
      }

      const result = appStore.openRollCapsule(profileId, ALL_BALL_SKIN_IDS);
      if (!result) return;
      audioManager.playCapsulePop();
      if (result.unlockedSkinId) {
        justUnlockedId = result.unlockedSkinId;
        celebrationParty = false;
      } else {
        justUnlockedId = null;
        celebrationParty = true;
      }
      render();
    });

    overlay
      .querySelectorAll<HTMLButtonElement>('[data-ball-skin]:not([disabled])')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const skinId = btn.dataset.ballSkin!;
          justUnlockedId = null;
          celebrationParty = false;
          appStore.setRollSkin(profileId, skinId);
          audioManager.playCoin(3);
          render();
        });
      });

    const canvas = overlay.querySelector<HTMLCanvasElement>('.ball-preview-canvas');
    if (canvas) {
      startSpinningBallPreview(canvas, prog.selectedSkinId);
    }
  };

  const startSpinningBallPreview = (canvas: HTMLCanvasElement, skinId: string) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Offscreen skin strip painted once for silky rolling 2D sphere preview (zero extra WebGL context!)
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 256;
    texCanvas.height = 128;
    paintBallSkinCanvas(texCanvas, skinId);

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || 300);
    const h = Math.max(120, rect.height || 130);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const skin = getBallSkinById(skinId);
    let t = 0;

    const drawFrame = () => {
      t += 0.032;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const bounce = Math.abs(Math.sin(t * 1.9)) * 7;
      const cy = h * 0.52 - bounce;
      const r = Math.min(w, h) * 0.36;

      // Ground shadow shrinks as ball bounces
      ctx.fillStyle = 'rgba(30, 50, 75, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, h * 0.87, r * (1.05 - bounce * 0.025), r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle stars orbiting around the ball
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.9 + (i * Math.PI * 2) / 6;
        const sx = cx + Math.cos(ang) * (r * 1.55);
        const sy = h * 0.5 + Math.sin(ang) * (r * 0.65);
        ctx.fillStyle = skin.sparkleColors[i % skin.sparkleColors.length];
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + Math.sin(t * 3 + i) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clipped spinning sphere using procedural skin canvas
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      const scrollX = ((t * 55) % texCanvas.width);
      const drawW = r * 4;
      const drawH = r * 2;
      const offsetPx = (scrollX / texCanvas.width) * drawW;
      ctx.drawImage(texCanvas, cx - r - offsetPx, cy - r, drawW, drawH);
      ctx.drawImage(texCanvas, cx - r - offsetPx + drawW, cy - r, drawW, drawH);

      // 3D sphere shading & glossy top highlight
      const shade = ctx.createRadialGradient(
        cx - r * 0.32,
        cy - r * 0.32,
        r * 0.12,
        cx,
        cy,
        r * 1.05
      );
      shade.addColorStop(0, 'rgba(255,255,255,0.48)');
      shade.addColorStop(0.55, 'rgba(255,255,255,0)');
      shade.addColorStop(1, 'rgba(20,30,55,0.34)');
      ctx.fillStyle = shade;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();

      // Crisp glossy rim
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();
  return close;
}
