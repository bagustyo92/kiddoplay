import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, TankRoyaleId, TankRoyaleUpgradeKey } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import {
  GLOBAL_UPGRADES,
  TANK_CHASSIS,
  TANK_SKINS,
  getGlobalUpgradeCost,
  getSpecialUpgradeCost,
  getTankChassis,
  getTankSkin,
  getWeaponDef,
  pickRandomSkinId,
} from './catalog';
import { holdFocus } from './dialog';
import {
  CHASSIS_ICONS,
  CONTROL_ICONS,
  OBJECT_ICONS,
  UPGRADE_ICONS,
  WEAPON_ICONS,
} from './icons';
import { drawWorkshopTank, renderTankPreviewSvg } from './renderer';

/** Seconds the workshop preview tank gently rolls & salutes after opening or switching, before resting. */
const PREVIEW_SETTLE = 4.5;

function renderPips(level: number): string {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="tr-pip ${i <= level ? 'is-filled' : ''}" aria-hidden="true"></span>`;
  }
  return html;
}

export function openTankGarageModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop tr-root tr-scrim';

  overlay.innerHTML = `
    <div class="tr-dialog tr-garage" role="dialog" aria-modal="true" aria-labelledby="tr-garage-title" tabindex="-1">
      <div class="tr-garage-head">
        <span class="tr-garage-emblem">${OBJECT_ICONS.wrench}</span>
        <h2 id="tr-garage-title">Garage</h2>
        <div class="tr-bank-plate" role="img" data-el="bank">
          <span class="tr-ico-sm">${OBJECT_ICONS.coin}</span>
          <strong data-el="bank-num">0</strong>
        </div>
        <button class="tr-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>

      <div class="tr-garage-body">
        <section class="tr-workshop-bay" aria-label="Tank preview">
          <canvas class="tr-garage-stage" role="img"></canvas>
          <div class="tr-workshop-meta">
            <div class="tr-workshop-title-row">
              <div class="tr-workshop-name">
                <span class="tr-ico-md" data-el="chassis-icon"></span>
                <strong data-el="chassis-name"></strong>
              </div>
              <button class="tr-btn tr-btn-label" type="button" data-action="random-skin" aria-label="Random paint">
                <span class="tr-ico-sm">${OBJECT_ICONS.paintRoller}</span>
                <span>Paint</span>
              </button>
            </div>
            <div class="tr-workshop-stats" data-el="stats"></div>
            <div class="tr-skin-grid" role="group" aria-label="Tank paint" data-el="skins">
              ${TANK_SKINS.map(
                (skin) => `
                  <button
                    type="button"
                    class="tr-skin-swatch"
                    data-skin="${skin.id}"
                    aria-label="${skin.name}"
                    aria-pressed="false"
                  >
                    <span class="tr-skin-cap" style="--sw-hi:${skin.bodyHighlight};--sw-main:${skin.bodyMain};--sw-stripe:${skin.stripeColor}"></span>
                    <span class="tr-skin-check">${CONTROL_ICONS.check}</span>
                  </button>
                `
              ).join('')}
            </div>
          </div>
        </section>

        <section class="tr-garage-group" aria-label="Tank chassis">
          <div class="tr-tank-grid" data-el="chassis-grid"></div>
        </section>

        <section class="tr-garage-group" aria-label="Upgrades">
          <div class="tr-upg-list" data-el="upg-list"></div>
        </section>
      </div>

      <div class="tr-garage-foot">
        <button class="tr-btn tr-btn-big tr-btn-main tr-garage-done" type="button" data-act="done" aria-label="Done">
          ${CONTROL_ICONS.check}
        </button>
      </div>
    </div>
  `;

  const dialog = overlay.querySelector<HTMLElement>('.tr-dialog')!;
  const stage = overlay.querySelector<HTMLCanvasElement>('.tr-garage-stage')!;
  const bankEl = overlay.querySelector<HTMLElement>('[data-el="bank"]')!;
  const bankNumEl = overlay.querySelector<HTMLElement>('[data-el="bank-num"]')!;
  const chassisIconEl = overlay.querySelector<HTMLElement>('[data-el="chassis-icon"]')!;
  const chassisNameEl = overlay.querySelector<HTMLElement>('[data-el="chassis-name"]')!;
  const statsEl = overlay.querySelector<HTMLElement>('[data-el="stats"]')!;
  const chassisGridEl = overlay.querySelector<HTMLElement>('[data-el="chassis-grid"]')!;
  const upgListEl = overlay.querySelector<HTMLElement>('[data-el="upg-list"]')!;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let closed = false;
  let rafId = 0;
  let startedAt = performance.now();
  let lastPreviewKey = '';

  const paintStage = (seconds: number) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const ctx = stage.getContext('2d');
    if (!ctx || !w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (stage.width !== pxW || stage.height !== pxH) {
      stage.width = pxW;
      stage.height = pxH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const prog = appStore.getProfile(profileId).tankRoyale;
    drawWorkshopTank(
      ctx,
      prog.selectedTankId,
      prog.selectedSkinId,
      w,
      h,
      seconds,
      getTheme() === 'dark',
      motionQuery.matches
    );
  };

  const frame = (now: number) => {
    if (closed) return;
    const seconds = (now - startedAt) / 1000;
    paintStage(Math.min(seconds, PREVIEW_SETTLE));
    if (seconds < PREVIEW_SETTLE) {
      rafId = requestAnimationFrame(frame);
    }
  };

  const kickPreview = () => {
    cancelAnimationFrame(rafId);
    startedAt = performance.now();
    if (motionQuery.matches) {
      paintStage(PREVIEW_SETTLE);
    } else {
      rafId = requestAnimationFrame(frame);
    }
  };

  const sync = () => {
    const progress = appStore.getProfile(profileId).tankRoyale;
    const selectedChassis = getTankChassis(progress.selectedTankId);
    const selectedSkin = getTankSkin(progress.selectedSkinId);
    const specLv = progress.specialLevelByTank[selectedChassis.id] ?? 1;
    const specCost = getSpecialUpgradeCost(specLv);
    const sp1 = getWeaponDef(selectedChassis.specialWeapons[0]);
    const sp2 = getWeaponDef(selectedChassis.specialWeapons[1]);
    const armorLv = progress.globalUpgrades.armor ?? 1;
    const engineLv = progress.globalUpgrades.engine ?? 1;
    const effectiveHp = selectedChassis.baseHp + (armorLv - 1) * 22;
    const effectiveFuel = selectedChassis.baseFuel + (engineLv - 1) * 20;

    bankNumEl.textContent = String(progress.pointBank);
    bankEl.setAttribute('aria-label', `${progress.pointBank} coins`);
    stage.setAttribute('aria-label', `${selectedChassis.name} tank in ${selectedSkin.name} paint`);

    chassisIconEl.innerHTML = CHASSIS_ICONS[selectedChassis.id];
    chassisNameEl.textContent = selectedChassis.name;
    statsEl.innerHTML = `
      <span class="tr-stat-chip" role="img" aria-label="${effectiveHp} health">
        <span class="tr-ico-xs">${OBJECT_ICONS.heart}</span><span>${effectiveHp}</span>
      </span>
      <span class="tr-stat-chip" role="img" aria-label="${effectiveFuel} fuel">
        <span class="tr-ico-xs">${OBJECT_ICONS.fuel}</span><span>${effectiveFuel}</span>
      </span>
      <span class="tr-stat-chip" role="img" aria-label="Special weapons level ${specLv}">
        <span class="tr-ico-xs">${WEAPON_ICONS[sp1.id]}</span>
        <span class="tr-ico-xs">${WEAPON_ICONS[sp2.id]}</span>
        <span>Lv.${specLv}</span>
      </span>
    `;

    overlay.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach((btn) => {
      const on = btn.dataset.skin === progress.selectedSkinId;
      btn.setAttribute('aria-pressed', String(on));
    });

    // Preserve focused button identity across dynamic sub-list updates
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusKey = focused?.dataset.tank
      ? `[data-tank="${focused.dataset.tank}"]`
      : focused?.dataset.upgrade
        ? `[data-upgrade="${focused.dataset.upgrade}"]`
        : focused?.dataset.action === 'upgrade-special'
          ? '[data-action="upgrade-special"]'
          : null;

    chassisGridEl.innerHTML = TANK_CHASSIS.map((tank) => {
      const owned = progress.unlockedTankIds.includes(tank.id);
      const equipped = progress.selectedTankId === tank.id;
      const canAfford = progress.pointBank >= tank.unlockCost;
      const locked = !owned && !canAfford;
      const previewSkin = equipped ? progress.selectedSkinId : tank.defaultSkinId;
      const s1 = getWeaponDef(tank.specialWeapons[0]);
      const s2 = getWeaponDef(tank.specialWeapons[1]);
      const label = equipped
        ? `${tank.name}, equipped`
        : owned
          ? `Select ${tank.name}`
          : canAfford
            ? `Unlock ${tank.name} for ${tank.unlockCost} coins`
            : `${tank.name}, locked, costs ${tank.unlockCost} coins`;

      return `
        <button
          type="button"
          class="tr-tank-card ${equipped ? 'is-equipped' : ''} ${owned ? 'is-owned' : canAfford ? 'is-affordable' : 'is-locked'}"
          data-tank="${tank.id}"
          aria-label="${label}"
          ${owned ? `aria-pressed="${equipped}"` : ''}
          ${locked ? 'disabled' : ''}
        >
          <span class="tr-tank-card-art">${renderTankPreviewSvg(tank.id, previewSkin)}</span>
          <span class="tr-tank-card-head">
            <span class="tr-tank-card-name">${tank.name}</span>
            <span class="tr-tank-card-specs">
              <span class="tr-ico-xs">${WEAPON_ICONS[s1.id]}</span>
              <span class="tr-ico-xs">${WEAPON_ICONS[s2.id]}</span>
            </span>
          </span>
          <span class="tr-tank-card-state">
            ${
              equipped
                ? `<span class="tr-tag tr-tag-primary"><span class="tr-ico-tiny">${CONTROL_ICONS.check}</span><span>Active</span></span>`
                : owned
                  ? `<span class="tr-tag tr-tag-muted">Use</span>`
                  : `<span class="tr-tag ${canAfford ? 'tr-tag-accent' : 'tr-tag-locked'}">${locked ? `<span class="tr-ico-tiny">${CONTROL_ICONS.lock}</span>` : ''}<span class="tr-ico-tiny">${OBJECT_ICONS.coin}</span><span>${tank.unlockCost}</span></span>`
            }
          </span>
        </button>
      `;
    }).join('');

    const canBuySpecial = specCost !== null && progress.pointBank >= specCost;
    upgListEl.innerHTML = `
      <div class="tr-upg-row is-special-upg">
        <div class="tr-upg-meta">
          <div class="tr-upg-name">
            <span class="tr-ico-sm">${WEAPON_ICONS[sp1.id]}</span>
            <span class="tr-ico-sm">${WEAPON_ICONS[sp2.id]}</span>
            <span>Special</span>
            <span class="tr-lv-tag">Lv.${specLv}</span>
          </div>
          <div class="tr-pips" role="img" aria-label="Level ${specLv} of 5">${renderPips(specLv)}</div>
        </div>
        <button
          type="button"
          class="tr-upg-btn ${canBuySpecial ? 'can-buy' : ''}"
          data-action="upgrade-special"
          aria-label="${specCost === null ? 'Special max level' : `Upgrade special for ${specCost} coins`}"
          ${!canBuySpecial ? 'disabled' : ''}
        >
          ${specCost === null ? 'MAX' : `<span class="tr-ico-xs">${OBJECT_ICONS.coin}</span><span>${specCost}</span>`}
        </button>
      </div>
      ${GLOBAL_UPGRADES.map((upg) => {
        const lv = progress.globalUpgrades[upg.key] ?? 1;
        const cost = getGlobalUpgradeCost(upg.key, lv);
        const canBuy = cost !== null && progress.pointBank >= cost;
        return `
          <div class="tr-upg-row">
            <div class="tr-upg-meta">
              <div class="tr-upg-name">
                <span class="tr-ico-sm">${UPGRADE_ICONS[upg.key]}</span>
                <span>${upg.name}</span>
                <span class="tr-lv-tag">Lv.${lv}</span>
              </div>
              <div class="tr-pips" role="img" aria-label="${upg.name} level ${lv} of 5">${renderPips(lv)}</div>
            </div>
            <button
              type="button"
              class="tr-upg-btn ${canBuy ? 'can-buy' : ''}"
              data-upgrade="${upg.key}"
              aria-label="${cost === null ? `${upg.name} max level` : `Upgrade ${upg.name} for ${cost} coins`}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${cost === null ? 'MAX' : `<span class="tr-ico-xs">${OBJECT_ICONS.coin}</span><span>${cost}</span>`}
            </button>
          </div>
        `;
      }).join('')}
    `;

    if (focusKey) {
      const nextEl = overlay.querySelector<HTMLButtonElement>(focusKey);
      if (nextEl && !nextEl.disabled) {
        nextEl.focus({ preventScroll: true });
      } else {
        dialog.focus({ preventScroll: true });
      }
    }

    const previewKey = `${progress.selectedTankId}:${progress.selectedSkinId}`;
    if (previewKey !== lastPreviewKey) {
      lastPreviewKey = previewKey;
      kickPreview();
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    releaseFocus();
    unsubscribeStore();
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

    if (target.closest('[data-action="random-skin"]')) {
      audioManager.playTap();
      const cur = appStore.getProfile(profileId).tankRoyale;
      const nextSkin = pickRandomSkinId([cur.selectedSkinId]);
      appStore.setTankRoyaleSkin(profileId, nextSkin);
      return;
    }

    const skinBtn = target.closest<HTMLButtonElement>('[data-skin]');
    if (skinBtn && skinBtn.dataset.skin) {
      audioManager.playTap();
      appStore.setTankRoyaleSkin(profileId, skinBtn.dataset.skin);
      return;
    }

    const tankBtn = target.closest<HTMLButtonElement>('[data-tank]:not(:disabled)');
    if (tankBtn && tankBtn.dataset.tank) {
      const tankId = tankBtn.dataset.tank as TankRoyaleId;
      const chassis = getTankChassis(tankId);
      const cur = appStore.getProfile(profileId).tankRoyale;
      if (cur.unlockedTankIds.includes(tankId)) {
        audioManager.playTap();
        appStore.selectTankRoyaleTank(profileId, tankId);
      } else if (cur.pointBank >= chassis.unlockCost) {
        if (appStore.buyTankRoyaleTank(profileId, tankId, chassis.unlockCost)) {
          audioManager.playStar(1);
        }
      }
      return;
    }

    if (target.closest('[data-action="upgrade-special"]:not(:disabled)')) {
      const cur = appStore.getProfile(profileId).tankRoyale;
      const lv = cur.specialLevelByTank[cur.selectedTankId] ?? 1;
      const cost = getSpecialUpgradeCost(lv);
      if (cost !== null && appStore.upgradeTankRoyaleSpecial(profileId, cur.selectedTankId, cost)) {
        audioManager.playComboChime(lv + 1);
      }
      return;
    }

    const upgBtn = target.closest<HTMLButtonElement>('[data-upgrade]:not(:disabled)');
    if (upgBtn && upgBtn.dataset.upgrade) {
      const key = upgBtn.dataset.upgrade as TankRoyaleUpgradeKey;
      const cur = appStore.getProfile(profileId).tankRoyale;
      const lv = cur.globalUpgrades[key] ?? 1;
      const cost = getGlobalUpgradeCost(key, lv);
      if (cost !== null && appStore.upgradeTankRoyaleGlobal(profileId, key, cost)) {
        audioManager.playComboChime(lv + 1);
      }
    }
  });

  document.body.appendChild(overlay);
  sync();
  const releaseFocus = holdFocus(dialog, closeWithTap);
  const unsubscribeStore = appStore.subscribe(() => {
    if (!closed) sync();
  });
  const unsubscribeTheme = subscribeTheme(() => {
    if (!closed) paintStage(PREVIEW_SETTLE);
  });
  const observer = new ResizeObserver(() => {
    if (!closed) paintStage(PREVIEW_SETTLE);
  });
  observer.observe(stage);

  return close;
}
