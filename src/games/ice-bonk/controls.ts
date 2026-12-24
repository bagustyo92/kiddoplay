import { iconBonk, iconShoot } from './icons';
import type { IceBonkMode, IceBonkPlayerInput } from './types';

interface StickTouchState {
  pointerId: number | null;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  zoneEl: HTMLElement | null;
  baseEl: HTMLElement | null;
  knobEl: HTMLElement | null;
}

interface ButtonTouchState {
  pointerId: number | null;
  down: boolean;
  justPressed: boolean;
  justReleased: boolean;
  zoneEl: HTMLElement | null;
  btnEl: HTMLButtonElement | null;
  ringEl: SVGCircleElement | null;
  iconEl: HTMLElement | null;
  labelEl: HTMLElement | null;
  lastHasPuck: boolean | null;
  lastChargeInt: number;
  lastLabel: string;
  lastActive: boolean;
}

export interface IceBonkControlsOptions {
  screenToRink: (clientX: number, clientY: number) => { x: number; z: number } | null;
}

const STICK_MAX_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * 36;

function createStickState(): StickTouchState {
  return {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    zoneEl: null,
    baseEl: null,
    knobEl: null,
  };
}

function createButtonState(): ButtonTouchState {
  return {
    pointerId: null,
    down: false,
    justPressed: false,
    justReleased: false,
    zoneEl: null,
    btnEl: null,
    ringEl: null,
    iconEl: null,
    labelEl: null,
    lastHasPuck: null,
    lastChargeInt: -1,
    lastLabel: '',
    lastActive: false,
  };
}

function renderActionButtonHtml(team: 0 | 1): string {
  const teamCls = team === 0 ? 'ib-action-btn--p1' : 'ib-action-btn--p2';
  const aria = team === 0 ? 'Blue action: shoot or bonk' : 'Red action: shoot or bonk';
  return `<button type="button" class="ib-action-btn ${teamCls}" data-ib-btn="${team}" aria-label="${aria}">
    <svg class="ib-charge-ring" viewBox="0 0 82 82" aria-hidden="true">
      <circle class="ib-charge-track" cx="41" cy="41" r="36" fill="none" stroke-width="6.5"/>
      <circle class="ib-charge-fill" cx="41" cy="41" r="36" fill="none" stroke-width="6.5"
        stroke-dasharray="${RING_CIRCUMFERENCE.toFixed(2)}"
        stroke-dashoffset="${RING_CIRCUMFERENCE.toFixed(2)}"/>
    </svg>
    <span class="ib-action-icon" data-ib-icon>${iconBonk()}</span>
    <span class="ib-action-label" data-ib-label>Bonk</span>
  </button>`;
}

function renderStickHtml(team: 0 | 1): string {
  const teamCls = team === 0 ? 'ib-stick--p1' : 'ib-stick--p2';
  return `<div class="ib-stick ${teamCls}" data-ib-stick="${team}" aria-hidden="true">
    <div class="ib-stick-knob" data-ib-knob></div>
  </div>`;
}

/**
 * Multi-touch pointer-ID isolated virtual controls + 1-Finger Kids Assist + Desktop Keyboard.
 * Supports 1P Stand Fans POV, 2P Landscape, and 2P Portrait (P2 top bar rotated 180 deg).
 */
export class IceBonkControls {
  private readonly overlayEl: HTMLElement;
  private readonly screenToRink: IceBonkControlsOptions['screenToRink'];

  private mode: IceBonkMode = 'quick-1p';
  private portrait2P = false;
  private rotated1P = false;
  private kidsAssist = false;
  private layoutKey = '';
  private enabled = true;

  private readonly keys = new Set<string>();
  private keyP1Down = false;
  private keyP1JustPressed = false;
  private keyP1JustReleased = false;
  private keyP2Down = false;
  private keyP2JustPressed = false;
  private keyP2JustReleased = false;

  private readonly sticks: [StickTouchState, StickTouchState] = [
    createStickState(),
    createStickState(),
  ];
  private readonly buttons: [ButtonTouchState, ButtonTouchState] = [
    createButtonState(),
    createButtonState(),
  ];

  // 1-Finger Kids Assist drag-to-skate state
  private assistPointerId: number | null = null;
  private assistActive = false;
  private assistTargetX = 0;
  private assistTargetZ = 0;
  private assistJustReleased = false;
  private assistEl: HTMLElement | null = null;
  private assistDotEl: HTMLElement | null = null;

  constructor(overlayEl: HTMLElement, opts: IceBonkControlsOptions) {
    this.overlayEl = overlayEl;
    this.screenToRink = opts.screenToRink;

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.overlayEl.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerEnd);
    window.addEventListener('pointercancel', this.handlePointerEnd);
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    this.overlayEl.classList.toggle('is-disabled', !enabled);
    if (!enabled) {
      this.resetInputs();
    }
  }

  setLayout(
    mode: IceBonkMode,
    portrait2P: boolean,
    kidsAssist: boolean,
    rotated1P = false
  ): void {
    const is2P = mode === 'versus-2p';
    const nextAssist = !is2P && kidsAssist;
    const nextPortrait = is2P && portrait2P;
    const nextRotated1P = !is2P && rotated1P;
    this.rotated1P = nextRotated1P;
    const key = `${is2P ? '2p' : '1p'}|${nextPortrait ? 'port' : 'land'}|${nextAssist ? 'assist' : 'std'}`;
    if (key === this.layoutKey) return;

    this.mode = mode;
    this.portrait2P = nextPortrait;
    this.kidsAssist = nextAssist;
    this.layoutKey = key;
    this.resetInputs();

    this.overlayEl.classList.toggle('ib-controls--2p-portrait', nextPortrait);
    this.overlayEl.classList.toggle('ib-controls--2p-landscape', is2P && !nextPortrait);
    this.overlayEl.classList.toggle('ib-controls--1p', !is2P);

    if (nextAssist) {
      this.overlayEl.innerHTML = `
        <div class="ib-assist-zone" data-ib-assist aria-hidden="true">
          <div class="ib-assist-dot" data-ib-assist-dot></div>
        </div>
        <div class="ib-touch-zone ib-touch-zone--assist-btn" data-ib-btn-zone="0">
          ${renderActionButtonHtml(0)}
        </div>
      `;
    } else if (nextPortrait) {
      this.overlayEl.innerHTML = `
        <div class="ib-ctrl-band ib-ctrl-band--top" data-team="1">
          <div class="ib-touch-zone ib-touch-zone--band-stick" data-ib-stick-zone="1">
            ${renderStickHtml(1)}
          </div>
          <div class="ib-touch-zone ib-touch-zone--band-btn" data-ib-btn-zone="1">
            ${renderActionButtonHtml(1)}
          </div>
        </div>
        <div class="ib-ctrl-band ib-ctrl-band--bottom" data-team="0">
          <div class="ib-touch-zone ib-touch-zone--band-stick" data-ib-stick-zone="0">
            ${renderStickHtml(0)}
          </div>
          <div class="ib-touch-zone ib-touch-zone--band-btn" data-ib-btn-zone="0">
            ${renderActionButtonHtml(0)}
          </div>
        </div>
      `;
    } else if (is2P) {
      this.overlayEl.innerHTML = `
        <div class="ib-touch-zone ib-touch-zone--2p-p1-stick" data-ib-stick-zone="0">
          ${renderStickHtml(0)}
        </div>
        <div class="ib-touch-zone ib-touch-zone--2p-p1-btn" data-ib-btn-zone="0">
          ${renderActionButtonHtml(0)}
        </div>
        <div class="ib-touch-zone ib-touch-zone--2p-p2-btn" data-ib-btn-zone="1">
          ${renderActionButtonHtml(1)}
        </div>
        <div class="ib-touch-zone ib-touch-zone--2p-p2-stick" data-ib-stick-zone="1">
          ${renderStickHtml(1)}
        </div>
      `;
    } else {
      this.overlayEl.innerHTML = `
        <div class="ib-touch-zone ib-touch-zone--1p-stick" data-ib-stick-zone="0">
          ${renderStickHtml(0)}
        </div>
        <div class="ib-touch-zone ib-touch-zone--1p-btn" data-ib-btn-zone="0">
          ${renderActionButtonHtml(0)}
        </div>
      `;
    }

    this.bindDomRefs();
  }

  private bindDomRefs(): void {
    this.assistEl = this.overlayEl.querySelector<HTMLElement>('[data-ib-assist]');
    this.assistDotEl = this.overlayEl.querySelector<HTMLElement>('[data-ib-assist-dot]');

    for (let t = 0; t < 2; t++) {
      const stick = this.sticks[t];
      stick.zoneEl = this.overlayEl.querySelector<HTMLElement>(`[data-ib-stick-zone="${t}"]`);
      stick.baseEl = this.overlayEl.querySelector<HTMLElement>(`[data-ib-stick="${t}"]`);
      stick.knobEl = stick.baseEl?.querySelector<HTMLElement>('[data-ib-knob]') ?? null;

      const btn = this.buttons[t];
      btn.zoneEl = this.overlayEl.querySelector<HTMLElement>(`[data-ib-btn-zone="${t}"]`);
      btn.btnEl = this.overlayEl.querySelector<HTMLButtonElement>(`[data-ib-btn="${t}"]`);
      btn.ringEl = btn.btnEl?.querySelector<SVGCircleElement>('.ib-charge-fill') ?? null;
      btn.iconEl = btn.btnEl?.querySelector<HTMLElement>('[data-ib-icon]') ?? null;
      btn.labelEl = btn.btnEl?.querySelector<HTMLElement>('[data-ib-label]') ?? null;
      btn.lastHasPuck = null;
      btn.lastChargeInt = -1;
      btn.lastLabel = '';
      btn.lastActive = false;
    }
  }

  resetInputs(): void {
    this.keys.clear();
    this.keyP1Down = false;
    this.keyP1JustPressed = false;
    this.keyP1JustReleased = false;
    this.keyP2Down = false;
    this.keyP2JustPressed = false;
    this.keyP2JustReleased = false;

    this.assistPointerId = null;
    this.assistActive = false;
    this.assistJustReleased = false;
    if (this.assistDotEl) {
      this.assistDotEl.classList.remove('is-visible');
    }

    for (let t = 0; t < 2; t++) {
      const s = this.sticks[t];
      s.pointerId = null;
      s.dx = 0;
      s.dy = 0;
      if (s.knobEl) s.knobEl.style.transform = 'translate3d(0px, 0px, 0px)';
      if (s.baseEl) s.baseEl.classList.remove('is-active');

      const b = this.buttons[t];
      b.pointerId = null;
      b.down = false;
      b.justPressed = false;
      b.justReleased = false;
      if (b.btnEl) {
        b.btnEl.classList.remove('is-pressed', 'is-charging', 'is-max');
      }
      b.lastActive = false;
      b.lastChargeInt = -1;
      b.lastLabel = '';
    }
  }

  /** Returns floating controls to their default corners after a viewport/orientation resize. */
  resetPositions(): void {
    this.resetInputs();
    for (let t = 0; t < 2; t++) {
      const sEl = this.sticks[t].baseEl;
      if (sEl) {
        sEl.classList.remove('is-floating');
        sEl.style.left = '';
        sEl.style.top = '';
      }
      const bEl = this.buttons[t].btnEl;
      if (bEl) {
        bEl.classList.remove('is-floating');
        bEl.style.left = '';
        bEl.style.top = '';
      }
    }
  }

  sample(
    p1HasPuck: boolean,
    p1PowerRatio: number,
    p2HasPuck: boolean,
    p2PowerRatio: number
  ): [IceBonkPlayerInput, IceBonkPlayerInput] {
    const p1 = this.buildTeamInput(0, p1HasPuck, p1PowerRatio);
    const p2 = this.buildTeamInput(1, p2HasPuck, p2PowerRatio);

    this.keyP1JustPressed = false;
    this.keyP1JustReleased = false;
    this.keyP2JustPressed = false;
    this.keyP2JustReleased = false;
    this.assistJustReleased = false;

    for (let t = 0; t < 2; t++) {
      this.buttons[t].justPressed = false;
      this.buttons[t].justReleased = false;
    }

    return [p1, p2];
  }

  private buildTeamInput(
    team: 0 | 1,
    hasPuck: boolean,
    chargeRatio: number
  ): IceBonkPlayerInput {
    const stick = this.sticks[team];
    const btn = this.buttons[team];

    let sx = 0;
    let sy = 0;

    if (this.mode === 'versus-2p') {
      if (team === 0) {
        if (this.keys.has('KeyA')) sx -= 1;
        if (this.keys.has('KeyD')) sx += 1;
        if (this.keys.has('KeyW')) sy -= 1;
        if (this.keys.has('KeyS')) sy += 1;
      } else {
        if (this.keys.has('ArrowLeft')) sx -= 1;
        if (this.keys.has('ArrowRight')) sx += 1;
        if (this.keys.has('ArrowUp')) sy -= 1;
        if (this.keys.has('ArrowDown')) sy += 1;
      }
    } else if (team === 0) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) sx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) sx += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) sy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) sy += 1;
    }

    if (stick.pointerId !== null) {
      sx += stick.dx / STICK_MAX_RADIUS;
      sy += stick.dy / STICK_MAX_RADIUS;
    }

    // Clamp combined vector length to <= 1.0
    const len = Math.hypot(sx, sy);
    if (len > 1) {
      sx /= len;
      sy /= len;
    }

    // Map screen vector (sx right, sy down) to rink coords.
    // In 2P Portrait, camera rotates 90 deg: P1 attacks UP (+X), screen right is +Z.
    const moveX = this.portrait2P ? -sy : sx;
    const moveZ = this.portrait2P ? sx : sy;

    const kDown = team === 0 ? this.keyP1Down : this.keyP2Down;
    const kPressed = team === 0 ? this.keyP1JustPressed : this.keyP2JustPressed;
    const kReleased = team === 0 ? this.keyP1JustReleased : this.keyP2JustReleased;

    const actionDown = btn.down || kDown;
    const actionJustPressed = btn.justPressed || kPressed;
    const actionJustReleased =
      btn.justReleased || kReleased || (team === 0 && this.assistJustReleased);

    this.syncButtonVisual(btn, hasPuck, chargeRatio, actionDown);

    const out: IceBonkPlayerInput = {
      moveX,
      moveZ,
      actionDown,
      actionJustPressed,
      actionJustReleased,
    };

    if (team === 0 && this.kidsAssist && this.assistActive) {
      out.assistActive = true;
      out.assistTargetX = this.assistTargetX;
      out.assistTargetZ = this.assistTargetZ;
    }

    return out;
  }

  private syncButtonVisual(
    btn: ButtonTouchState,
    hasPuck: boolean,
    powerRatio: number,
    active: boolean
  ): void {
    if (!btn.btnEl) return;

    if (btn.lastHasPuck !== hasPuck) {
      btn.lastHasPuck = hasPuck;
      if (btn.iconEl) btn.iconEl.innerHTML = hasPuck ? iconShoot() : iconBonk();
      btn.btnEl.classList.toggle('has-puck', hasPuck);
    }

    const clamped = Math.max(0, Math.min(1, powerRatio));
    const isCharging = clamped > 0.05;
    const isMax = clamped >= 0.94;
    const nextLabel = isMax
      ? 'MAX!'
      : clamped > 0.15
        ? 'Power'
        : hasPuck
          ? 'Shoot'
          : 'Bonk';

    if (btn.lastLabel !== nextLabel && btn.labelEl) {
      btn.lastLabel = nextLabel;
      btn.labelEl.textContent = nextLabel;
    }

    const chargeInt = Math.round(clamped * 100);
    if (btn.lastChargeInt !== chargeInt) {
      btn.lastChargeInt = chargeInt;
      if (btn.ringEl) {
        const offset = RING_CIRCUMFERENCE * (1 - clamped);
        btn.ringEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
        btn.ringEl.classList.toggle('is-max', isMax);
      }
      btn.btnEl.classList.toggle('is-charging', isCharging);
      btn.btnEl.classList.toggle('is-max', isMax);
    }

    if (btn.lastActive !== active) {
      btn.lastActive = active;
      btn.btnEl.classList.toggle('is-pressed', active);
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;

    const code = e.code;
    const isGameKey =
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'KeyF' ||
      (this.mode === 'versus-2p' &&
        (code === 'Enter' || code === 'KeyM' || code === 'ShiftRight'));

    if (!isGameKey) return;

    const active = document.activeElement;
    if (active instanceof HTMLButtonElement && active.closest('.modal-backdrop')) {
      return;
    }
    if (code === 'Enter' && active instanceof HTMLButtonElement && active.closest('.ib-hud')) {
      return;
    }

    e.preventDefault();
    this.keys.add(code);

    if (e.repeat) return;

    if (code === 'Space' || code === 'KeyF') {
      if (!this.keyP1Down) this.keyP1JustPressed = true;
      this.keyP1Down = true;
    } else if (
      this.mode === 'versus-2p' &&
      (code === 'Enter' || code === 'KeyM' || code === 'ShiftRight')
    ) {
      if (!this.keyP2Down) this.keyP2JustPressed = true;
      this.keyP2Down = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);

    if (code === 'Space' || code === 'KeyF') {
      if (this.keyP1Down) {
        const stillHeld = this.keys.has('Space') || this.keys.has('KeyF');
        if (!stillHeld) {
          this.keyP1Down = false;
          this.keyP1JustReleased = true;
        }
      }
    } else if (code === 'Enter' || code === 'KeyM' || code === 'ShiftRight') {
      if (this.keyP2Down) {
        const stillHeld =
          this.keys.has('Enter') || this.keys.has('KeyM') || this.keys.has('ShiftRight');
        if (!stillHeld) {
          this.keyP2Down = false;
          this.keyP2JustReleased = true;
        }
      }
    }
  };

  private handleWindowBlur = (): void => {
    this.resetInputs();
  };

  private positionInZone(
    zoneEl: HTMLElement | null,
    ctrlEl: HTMLElement | null,
    team: 0 | 1,
    clientX: number,
    clientY: number
  ): void {
    if (!zoneEl || !ctrlEl) return;
    const zoneW = zoneEl.clientWidth;
    const zoneH = zoneEl.clientHeight;
    if (zoneW <= 0 || zoneH <= 0) return;

    const rect = zoneEl.getBoundingClientRect();
    let lx: number;
    let ly: number;

    if (this.rotated1P) {
      // 1P rotated 90 deg CW: local +X maps to +clientY, local +Y maps to -clientX.
      lx = clientY - rect.top;
      ly = rect.right - clientX;
    } else if (this.portrait2P && team === 1) {
      // P2 top band rotated 180 deg: local +X maps to -clientX, local +Y maps to -clientY.
      lx = rect.right - clientX;
      ly = rect.bottom - clientY;
    } else {
      lx = clientX - rect.left;
      ly = clientY - rect.top;
    }

    const halfW = (ctrlEl.offsetWidth || 82) * 0.5;
    const halfH = (ctrlEl.offsetHeight || 82) * 0.5;
    const pad = 6;
    const minX = Math.min(zoneW * 0.5, halfW + pad);
    const maxX = Math.max(zoneW * 0.5, zoneW - halfW - pad);
    const minY = Math.min(zoneH * 0.5, halfH + pad);
    const maxY = Math.max(zoneH * 0.5, zoneH - halfH - pad);

    const cx = Math.max(minX, Math.min(maxX, lx));
    const cy = Math.max(minY, Math.min(maxY, ly));

    ctrlEl.classList.add('is-floating');
    // Position top-left directly so centering is instant with zero transform-transition jump.
    ctrlEl.style.left = `${(cx - halfW).toFixed(1)}px`;
    ctrlEl.style.top = `${(cy - halfH).toFixed(1)}px`;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.enabled) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // 1. Action button OR anywhere inside its bounded adaptive button zone.
    const btnZoneEl = target.closest<HTMLElement>('[data-ib-btn-zone]');
    const directBtnEl = target.closest<HTMLButtonElement>('[data-ib-btn]');
    if (btnZoneEl || directBtnEl) {
      e.preventDefault();
      const rawTeam = directBtnEl?.dataset.ibBtn ?? btnZoneEl?.dataset.ibBtnZone;
      const team: 0 | 1 = Number(rawTeam) === 1 ? 1 : 0;
      const btn = this.buttons[team];
      if (btn.pointerId === null) {
        this.positionInZone(btn.zoneEl, btn.btnEl, team, e.clientX, e.clientY);
        btn.pointerId = e.pointerId;
        btn.down = true;
        btn.justPressed = true;
      }
      return;
    }

    // 2. Analog stick OR anywhere inside its bounded adaptive stick zone.
    const stickZoneEl = target.closest<HTMLElement>('[data-ib-stick-zone]');
    const directStickEl = target.closest<HTMLElement>('[data-ib-stick]');
    if (stickZoneEl || directStickEl) {
      e.preventDefault();
      const rawTeam = directStickEl?.dataset.ibStick ?? stickZoneEl?.dataset.ibStickZone;
      const team: 0 | 1 = Number(rawTeam) === 1 ? 1 : 0;
      const stick = this.sticks[team];
      if (stick.pointerId === null && stick.baseEl) {
        this.positionInZone(stick.zoneEl, stick.baseEl, team, e.clientX, e.clientY);
        const rect = stick.baseEl.getBoundingClientRect();
        stick.pointerId = e.pointerId;
        stick.originX = rect.left + rect.width / 2;
        stick.originY = rect.top + rect.height / 2;
        stick.baseEl.classList.add('is-active');
        this.updateStickPosition(team, e.clientX, e.clientY);
      }
      return;
    }

    if (this.kidsAssist && target.closest('[data-ib-assist]') && this.assistPointerId === null) {
      e.preventDefault();
      this.assistPointerId = e.pointerId;
      this.updateAssistTarget(e.clientX, e.clientY);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.enabled) return;

    for (let t = 0; t < 2; t++) {
      if (this.sticks[t].pointerId === e.pointerId) {
        this.updateStickPosition(t as 0 | 1, e.clientX, e.clientY);
        return;
      }
    }

    if (this.assistPointerId === e.pointerId) {
      this.updateAssistTarget(e.clientX, e.clientY);
    }
  };

  private handlePointerEnd = (e: PointerEvent): void => {
    for (let t = 0; t < 2; t++) {
      const stick = this.sticks[t];
      if (stick.pointerId === e.pointerId) {
        stick.pointerId = null;
        stick.dx = 0;
        stick.dy = 0;
        if (stick.knobEl) stick.knobEl.style.transform = 'translate3d(0px, 0px, 0px)';
        if (stick.baseEl) stick.baseEl.classList.remove('is-active');
      }

      const btn = this.buttons[t];
      if (btn.pointerId === e.pointerId) {
        btn.pointerId = null;
        if (btn.down) {
          btn.down = false;
          btn.justReleased = true;
        }
      }
    }

    if (this.assistPointerId === e.pointerId) {
      this.assistPointerId = null;
      this.assistActive = false;
      this.assistJustReleased = true;
      if (this.assistDotEl) {
        this.assistDotEl.classList.remove('is-visible');
      }
    }
  };

  private updateStickPosition(team: 0 | 1, clientX: number, clientY: number): void {
    const stick = this.sticks[team];
    const rawDx = clientX - stick.originX;
    const rawDy = clientY - stick.originY;
    // When 1P play view is CSS-rotated 90 deg CW on a portrait phone,
    // local +X (rightward toward Red goal) maps to +clientY, local +Y maps to -clientX.
    let dx = this.rotated1P ? rawDy : rawDx;
    let dy = this.rotated1P ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX_RADIUS) {
      const scale = STICK_MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }
    stick.dx = dx;
    stick.dy = dy;

    if (stick.knobEl) {
      // P2's top bar is rotated 180 deg in 2P Portrait, so invert local translate so knob follows thumb.
      const invert = this.portrait2P && team === 1 ? -1 : 1;
      stick.knobEl.style.transform = `translate3d(${(dx * invert).toFixed(1)}px, ${(dy * invert).toFixed(1)}px, 0px)`;
    }
  }

  private updateAssistTarget(clientX: number, clientY: number): void {
    const world = this.screenToRink(clientX, clientY);
    if (world) {
      this.assistTargetX = world.x;
      this.assistTargetZ = world.z;
      this.assistActive = true;
    }
    if (this.assistEl && this.assistDotEl) {
      const rect = this.assistEl.getBoundingClientRect();
      const lx = this.rotated1P ? clientY - rect.top : clientX - rect.left;
      const ly = this.rotated1P ? rect.right - clientX : clientY - rect.top;
      this.assistDotEl.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0px)`;
      this.assistDotEl.classList.add('is-visible');
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.overlayEl.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerEnd);
    window.removeEventListener('pointercancel', this.handlePointerEnd);
    this.overlayEl.innerHTML = '';
  }
}
