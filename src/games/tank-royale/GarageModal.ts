import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, TankRoyaleId, TankRoyaleUpgradeKey } from '../../core/types';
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
import { renderTankPreviewSvg } from './renderer';

export function openTankGarageModal(
  profileId: ProfileId,
  onClose: () => void
): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop tr-modal-backdrop';

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    unsub();
    overlay.remove();
    onClose();
  };

  const render = () => {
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

    overlay.innerHTML = `
      <div class="modal-card tr-garage-card" role="dialog" aria-modal="true" aria-label="Tank Garage">
        <div class="tr-garage-header">
          <div class="tr-garage-title">🚜 Garage</div>
          <div class="tr-garage-header-right">
            <div class="tr-point-pill">🪙 <strong>${progress.pointBank}</strong></div>
            <button class="modal-close-btn tr-close-btn" type="button" aria-label="Close">✕</button>
          </div>
        </div>

        <div class="tr-garage-scroll">
          <!-- Hero Tank Preview + Paint Swatches -->
          <div class="tr-showcase">
            <div class="tr-showcase-art">
              ${renderTankPreviewSvg(selectedChassis.id, selectedSkin.id)}
            </div>
            <div class="tr-showcase-info">
              <div class="tr-showcase-name-row">
                <span class="tr-showcase-name">${selectedChassis.icon} ${selectedChassis.name}</span>
                <button class="tr-rand-btn" type="button" data-action="random-skin">🎲 Paint</button>
              </div>
              <div class="tr-showcase-stats">
                <span>❤️ ${effectiveHp}</span>
                <span>⛽ ${effectiveFuel}</span>
                <span>${sp1.icon} ${sp2.icon} Lv.${specLv}</span>
              </div>
              <div class="tr-skin-grid">
                ${TANK_SKINS.map(
                  (skin) => `
                  <button
                    type="button"
                    class="tr-skin-swatch ${skin.id === progress.selectedSkinId ? 'is-active' : ''}"
                    data-skin="${skin.id}"
                    title="${skin.name}"
                    style="background: linear-gradient(135deg, ${skin.bodyHighlight} 0%, ${skin.bodyMain} 55%, ${skin.stripeColor} 100%);"
                  ></button>
                `
                ).join('')}
              </div>
            </div>
          </div>

          <!-- 6 Tank Chassis Picker -->
          <div class="tr-section">
            <div class="tr-tank-grid">
              ${TANK_CHASSIS.map((tank) => {
                const owned = progress.unlockedTankIds.includes(tank.id);
                const equipped = progress.selectedTankId === tank.id;
                const canAfford = progress.pointBank >= tank.unlockCost;
                const previewSkin = equipped ? progress.selectedSkinId : tank.defaultSkinId;
                const s1 = getWeaponDef(tank.specialWeapons[0]);
                const s2 = getWeaponDef(tank.specialWeapons[1]);
                return `
                  <button
                    type="button"
                    class="tr-tank-card ${equipped ? 'is-equipped' : ''} ${owned ? 'is-owned' : canAfford ? 'is-affordable' : 'is-locked'}"
                    data-tank="${tank.id}"
                  >
                    <div class="tr-tank-card-svg">${renderTankPreviewSvg(tank.id, previewSkin)}</div>
                    <div class="tr-tank-card-name">${tank.name} ${s1.icon}${s2.icon}</div>
                    <div class="tr-tank-card-cta">
                      ${
                        equipped
                          ? '<span class="tr-badge-equipped">✓</span>'
                          : owned
                            ? '<span class="tr-badge-select">USE</span>'
                            : `<span class="tr-badge-buy ${canAfford ? 'can-buy' : ''}">🪙 ${tank.unlockCost}</span>`
                      }
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Visual Icon-First Upgrades (Special + 4 Global Garage Stats) -->
          <div class="tr-section">
            <div class="tr-upg-list">
              <div class="tr-upg-row is-special-upg">
                <div class="tr-upg-meta">
                  <div class="tr-upg-name">${sp1.icon}${sp2.icon} Special <span class="tr-lv-tag">Lv.${specLv}</span></div>
                  <div class="tr-pips">${renderPips(specLv)}</div>
                </div>
                <button
                  type="button"
                  class="tr-upg-btn ${specCost !== null && progress.pointBank >= specCost ? 'can-buy' : ''}"
                  data-action="upgrade-special"
                  ${specCost === null || progress.pointBank < specCost ? 'disabled' : ''}
                >
                  ${specCost === null ? 'MAX' : `🪙 ${specCost}`}
                </button>
              </div>

              ${GLOBAL_UPGRADES.map((upg) => {
                const lv = progress.globalUpgrades[upg.key] ?? 1;
                const cost = getGlobalUpgradeCost(upg.key, lv);
                const canBuy = cost !== null && progress.pointBank >= cost;
                return `
                  <div class="tr-upg-row">
                    <div class="tr-upg-meta">
                      <div class="tr-upg-name">${upg.icon} ${upg.name} <span class="tr-lv-tag">Lv.${lv}</span></div>
                      <div class="tr-pips">${renderPips(lv)}</div>
                    </div>
                    <button
                      type="button"
                      class="tr-upg-btn ${canBuy ? 'can-buy' : ''}"
                      data-upgrade="${upg.key}"
                      ${!canBuy ? 'disabled' : ''}
                    >
                      ${cost === null ? 'MAX' : `🪙 ${cost}`}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('.tr-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelector('[data-action="random-skin"]')?.addEventListener('click', () => {
      audioManager.playTap();
      const nextSkin = pickRandomSkinId([progress.selectedSkinId]);
      appStore.setTankRoyaleSkin(profileId, nextSkin);
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skinId = btn.dataset.skin;
        if (!skinId) return;
        audioManager.playTap();
        appStore.setTankRoyaleSkin(profileId, skinId);
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-tank]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tankId = btn.dataset.tank as TankRoyaleId;
        const chassis = getTankChassis(tankId);
        const cur = appStore.getProfile(profileId).tankRoyale;
        if (cur.unlockedTankIds.includes(tankId)) {
          audioManager.playTap();
          appStore.selectTankRoyaleTank(profileId, tankId);
        } else if (cur.pointBank >= chassis.unlockCost) {
          if (appStore.buyTankRoyaleTank(profileId, tankId, chassis.unlockCost)) {
            audioManager.playStar(1);
          }
        } else {
          audioManager.playTap();
        }
      });
    });

    overlay.querySelector('[data-action="upgrade-special"]')?.addEventListener('click', () => {
      const cur = appStore.getProfile(profileId).tankRoyale;
      const lv = cur.specialLevelByTank[cur.selectedTankId] ?? 1;
      const cost = getSpecialUpgradeCost(lv);
      if (cost !== null && appStore.upgradeTankRoyaleSpecial(profileId, cur.selectedTankId, cost)) {
        audioManager.playComboChime(lv + 1);
      }
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.upgrade as TankRoyaleUpgradeKey;
        const cur = appStore.getProfile(profileId).tankRoyale;
        const lv = cur.globalUpgrades[key] ?? 1;
        const cost = getGlobalUpgradeCost(key, lv);
        if (cost !== null && appStore.upgradeTankRoyaleGlobal(profileId, key, cost)) {
          audioManager.playComboChime(lv + 1);
        }
      });
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      audioManager.playTap();
      close();
    }
  });

  const unsub = appStore.subscribe(() => {
    if (!closed) render();
  });

  render();
  document.body.appendChild(overlay);
  return close;
}

function renderPips(level: number): string {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="tr-pip ${i <= level ? 'is-filled' : ''}"></span>`;
  }
  return html;
}
