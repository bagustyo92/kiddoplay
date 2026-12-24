import { describe, expect, it } from 'vitest';
import { getGoalieDef, getSkaterDef } from './catalog';
import {
  computeAiInput,
  createEmptyInput,
  createInitialState,
  isPointInsideRink,
  stepIceBonk,
} from './engine';
import {
  BONK_BATTLE_MAX_SHIELDS,
  BONK_BATTLE_TARGET_STARS,
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  GOALIE_BASE_RADIUS,
  MAX_BONK_CHARGE_TIME,
  MAX_CHARGE_TIME,
  PUCK_BASE_RADIUS,
  PUCK_JUMBO_MULT,
  RINK_CORNER_R,
  RINK_HALF_H,
  RINK_HALF_W,
  SKATER_RADIUS,
  type IceBonkMatchConfig,
  type IceBonkState,
} from './types';

function makeConfig(overrides: Partial<IceBonkMatchConfig> = {}): IceBonkMatchConfig {
  return {
    mode: 'quick-1p',
    rule: 'classic',
    arenaId: 'toybox-stadium',
    ambienceId: 'sunny',
    difficulty: 'normal',
    durationSec: 90,
    powerUpsEnabled: true,
    kidsAssist: false,
    p1Skater: 'pip',
    p1Goalie: 'wally',
    p2Skater: 'bibi',
    p2Goalie: 'frosty',
    ...overrides,
  };
}

function makePlayingState(overrides: Partial<IceBonkMatchConfig> = {}): IceBonkState {
  const state = createInitialState(makeConfig(overrides));
  state.phase = 'playing';
  state.phaseTimer = 0;
  return state;
}

describe('Ice Bonk Engine', () => {
  describe('Initial state and countdown', () => {
    it('creates valid initial state with expected positions and radii', () => {
      const state = createInitialState(makeConfig());
      expect(state.phase).toBe('countdown');
      expect(state.timeRemaining).toBe(90);
      expect(state.scores).toEqual([0, 0]);
      expect(state.bonkStars).toEqual([0, 0]);
      expect(state.puck.x).toBe(0);
      expect(state.puck.z).toBe(0);
      expect(state.puck.radius).toBe(PUCK_BASE_RADIUS);
      expect(state.skaters[0].x).toBeLessThan(0);
      expect(state.skaters[1].x).toBeGreaterThan(0);
      expect(state.skaters[0].bonkCharging).toBe(false);
      expect(state.skaters[0].bonkChargeTime).toBe(0);
      expect(state.skaters[0].bonkChargeRatio).toBe(0);
      expect(state.skaters[0].bonkAimAngle).toBe(0);
      expect(state.skaters[1].bonkAimAngle).toBe(Math.PI);
      expect(state.skaters[0].dashPower).toBe(0);
      expect(state.skaters[0].dashHit).toBe(false);
      expect(state.skaters[0].whiffTimer).toBe(0);
      expect(state.skaters[0].heavyKnockdown).toBe(false);
      expect(state.goalies[0].radius).toBeCloseTo(
        GOALIE_BASE_RADIUS * getGoalieDef('wally').widthMult
      );
      expect(state.goalies[1].radius).toBeCloseTo(
        GOALIE_BASE_RADIUS * getGoalieDef('frosty').widthMult
      );
    });

    it('emits 3-2-1 countdown ticks and transitions to playing phase', () => {
      const state = createInitialState(makeConfig());
      const ticks: number[] = [];
      for (let i = 0; i < 160; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput());
        for (const ev of state.events) {
          if (ev.type === 'countdown_tick') ticks.push(ev.value);
        }
        if (state.phase === 'playing') break;
      }
      expect(ticks).toEqual([3, 2, 1]);
      expect(state.phase).toBe('playing');
      expect(state.timeRemaining).toBe(90);
    });

    it('clamps huge dt safely and clears events each step', () => {
      const state = makePlayingState();
      state.events.push({ type: 'overtime_start' });
      stepIceBonk(state, 10, createEmptyInput(), createEmptyInput());
      expect(state.timeRemaining).toBeCloseTo(89.95, 4);
      expect(state.events.some((e) => e.type === 'overtime_start')).toBe(false);
    });
  });

  describe('Rink geometry and containment', () => {
    it('evaluates rounded-rectangle rink points accurately', () => {
      expect(isPointInsideRink(0, 0)).toBe(true);
      expect(isPointInsideRink(RINK_HALF_W - 0.1, 0)).toBe(true);
      expect(isPointInsideRink(RINK_HALF_W + 0.1, 0)).toBe(false);
      // Far outside the rounded corner arc
      expect(isPointInsideRink(RINK_HALF_W - 0.2, RINK_HALF_H - 0.2)).toBe(false);
      // Center of top-right corner circle
      expect(
        isPointInsideRink(RINK_HALF_W - RINK_CORNER_R, RINK_HALF_H - RINK_CORNER_R)
      ).toBe(true);
      // Margin shrinks valid area
      expect(isPointInsideRink(RINK_HALF_W - 0.3, 0, SKATER_RADIUS)).toBe(false);
      expect(isPointInsideRink(Number.NaN, 0)).toBe(false);
    });

    it('keeps skater constrained inside rounded corner boards', () => {
      const state = makePlayingState();
      state.skaters[0].x = RINK_HALF_W - 1.0;
      state.skaters[0].z = RINK_HALF_H - 1.0;
      const input = { ...createEmptyInput(), moveX: 1, moveZ: 1 };
      for (let i = 0; i < 60; i += 1) {
        stepIceBonk(state, 1 / 60, input, createEmptyInput());
        expect(
          isPointInsideRink(state.skaters[0].x, state.skaters[0].z, SKATER_RADIUS - 1e-3)
        ).toBe(true);
      }
    });

    it('keeps high-speed puck from tunneling through boards or corners', () => {
      const state = makePlayingState();
      state.puck.x = 5;
      state.puck.z = 2;
      state.puck.vx = 38;
      state.puck.vz = 34;
      let sawBoardHit = false;
      for (let i = 0; i < 120; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'board_hit')) sawBoardHit = true;
        expect(Math.abs(state.puck.x)).toBeLessThanOrEqual(RINK_HALF_W + GOAL_DEPTH);
        expect(Math.abs(state.puck.z)).toBeLessThanOrEqual(RINK_HALF_H - PUCK_BASE_RADIUS + 0.02);
      }
      expect(sawBoardHit).toBe(true);
    });

    it('bounces puck off solid goalposts and emits post_ding', () => {
      const state = makePlayingState();
      state.goalies[1].x = 4;
      state.goalies[1].z = 0;
      state.goalies[1].frozenTimer = 5;
      state.puck.x = RINK_HALF_W - 2.2;
      state.puck.z = GOAL_HALF_WIDTH;
      state.puck.vx = 18;
      state.puck.vz = 0;

      let dings = 0;
      for (let i = 0; i < 20; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'post_ding')) dings += 1;
      }
      expect(dings).toBeGreaterThanOrEqual(1);
      expect(state.scores[0]).toBe(0);
      expect(state.puck.vx).toBeLessThan(0);
    });
  });

  describe('Own-goal soft rebound guard', () => {
    it('deflects defender wall rebound away from own goal mouth', () => {
      const state = makePlayingState();
      state.goalies[0].frozenTimer = 10;
      state.goalies[0].z = 1.5;
      state.skaters[0].x = 2;
      state.skaters[0].z = 2;
      state.skaters[1].x = 6;
      state.skaters[1].z = 2;

      // Team 0 shoots into their own top board angled straight toward (-10, 0)
      state.puck.x = -6.0;
      state.puck.z = -RINK_HALF_H + PUCK_BASE_RADIUS + 0.05;
      state.puck.vx = -7.5;
      state.puck.vz = -10.5;
      state.puck.lastTouchTeam = 0;

      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      const tToGoal = (-RINK_HALF_W - state.puck.x) / state.puck.vx;
      const projectedZ = state.puck.z + state.puck.vz * tToGoal;
      expect(Math.abs(projectedZ)).toBeGreaterThan(GOAL_HALF_WIDTH);

      for (let i = 0; i < 119; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      }
      expect(state.scores[1]).toBe(0);
    });
  });

  describe('Slapshot charge, pickup, and goal scoring', () => {
    it('slows skater to ~48% while charging and fires stronger shot on release', () => {
      const state = makePlayingState();
      const s0 = state.skaters[0];
      s0.x = 0;
      s0.z = 0;
      s0.hasPuck = true;
      s0.facing = 0;
      s0.aimAngle = 0;
      state.puck.ownerTeam = 0;

      const baseMax = getSkaterDef(s0.id).maxSpeed;
      let shotMaxEvents = 0;
      for (let i = 0; i < Math.ceil((MAX_CHARGE_TIME + 0.05) * 60); i += 1) {
        stepIceBonk(
          state,
          1 / 60,
          { ...createEmptyInput(), moveX: 1, actionDown: true, actionJustPressed: i === 0 },
          createEmptyInput()
        );
        for (const ev of state.events) {
          if (ev.type === 'charge_max' && ev.team === 0 && ev.kind === 'shot') {
            shotMaxEvents += 1;
          }
        }
      }
      expect(s0.charging).toBe(true);
      expect(s0.chargeRatio).toBeCloseTo(1, 2);
      expect(shotMaxEvents).toBe(1);
      expect(Math.hypot(s0.vx, s0.vz)).toBeLessThanOrEqual(baseMax * 0.49);

      // Move team 1 goalie out of way so shot flies cleanly
      state.goalies[1].z = 1.6;
      state.goalies[1].frozenTimer = 5;

      stepIceBonk(
        state,
        1 / 60,
        { ...createEmptyInput(), actionDown: false, actionJustReleased: true },
        createEmptyInput()
      );
      expect(s0.hasPuck).toBe(false);
      expect(s0.charging).toBe(false);
      expect(state.puck.ownerTeam).toBeNull();
      expect(state.puck.speed).toBeGreaterThan(22);
      const clack = state.events.find((e) => e.type === 'stick_clack');
      expect(clack).toBeDefined();
      if (clack && clack.type === 'stick_clack') {
        expect(clack.power).toBeCloseTo(1, 2);
      }
    });

    it('supports same-frame tap press and release wrist shot', () => {
      const state = makePlayingState();
      const s0 = state.skaters[0];
      s0.x = 0;
      s0.z = 0;
      s0.hasPuck = true;
      s0.facing = 0;
      state.puck.ownerTeam = 0;

      stepIceBonk(
        state,
        1 / 60,
        {
          ...createEmptyInput(),
          actionDown: false,
          actionJustPressed: true,
          actionJustReleased: true,
        },
        createEmptyInput()
      );
      expect(s0.hasPuck).toBe(false);
      expect(state.puck.speed).toBeGreaterThan(13);
    });

    it('scores goal, enables On Fire on 2-goal streak, and resets after celebration', () => {
      const state = makePlayingState();
      state.goalies[1].z = 1.6;
      state.goalies[1].frozenTimer = 5;

      // Score goal #1 for Team 0
      state.puck.x = RINK_HALF_W - 0.5;
      state.puck.z = 0;
      state.puck.vx = 18;
      state.puck.vz = 0;
      state.puck.lastTouchTeam = 0;

      let sawGoal = false;
      for (let i = 0; i < 5; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'goal' && e.scoringTeam === 0)) {
          sawGoal = true;
          break;
        }
      }
      expect(sawGoal).toBe(true);
      expect(state.scores[0]).toBe(1);
      expect(state.phase).toBe('goal');
      expect(state.skaters[0].onFire).toBe(false);

      // Advance past goal phase to countdown reset
      for (let i = 0; i < 120; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.phase === 'countdown') break;
      }
      expect(state.phase).toBe('countdown');
      expect(state.puck.x).toBe(0);

      // Force playing and score goal #2 for Team 0 -> On Fire!
      state.phase = 'playing';
      state.goalies[1].z = 1.6;
      state.goalies[1].frozenTimer = 5;
      state.puck.x = RINK_HALF_W - 0.3;
      state.puck.z = 0;
      state.puck.vx = 18;
      state.puck.vz = 0;
      state.puck.lastTouchTeam = 0;

      for (let i = 0; i < 5; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'goal')) break;
      }
      expect(state.scores[0]).toBe(2);
      expect(state.skaters[0].onFire).toBe(true);
      expect(state.stats.bestStreakP1).toBe(2);
    });
  });

  describe('Goalie saves', () => {
    it('deflects incoming shot outward and never backward into own net', () => {
      const state = makePlayingState();
      state.goalies[1].x = RINK_HALF_W - 0.92;
      state.goalies[1].z = 0;
      state.puck.x = RINK_HALF_W - 2.3;
      state.puck.z = 0;
      state.puck.vx = 20;
      state.puck.vz = 0;
      state.puck.lastTouchTeam = 0;

      let saved = false;
      for (let i = 0; i < 15; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'goalie_save' && e.team === 1)) {
          saved = true;
          break;
        }
      }
      expect(saved).toBe(true);
      expect(state.puck.vx).toBeLessThan(0);
      expect(state.stats.savesP2).toBe(1);
      expect(state.scores[0]).toBe(0);
    });
  });

  describe('Dash Boing, Comic Bonk, and Bonk Battle', () => {
    it('knocks puck loose, applies dizzy + invuln to prevent stunlock', () => {
      const state = makePlayingState();
      const s0 = state.skaters[0];
      const s1 = state.skaters[1];
      s0.x = -1.2;
      s0.z = 0;
      s0.facing = 0;
      s1.x = 0.0;
      s1.z = 0;
      s1.hasPuck = true;
      state.puck.ownerTeam = 1;

      // P1 triggers tap Light Bonk into P2
      stepIceBonk(
        state,
        1 / 60,
        { ...createEmptyInput(), moveX: 1, actionJustPressed: true, actionDown: true },
        createEmptyInput()
      );
      let bonkEvent = state.events.find((e) => e.type === 'bonk');
      for (let i = 0; i < 10 && !bonkEvent; i += 1) {
        stepIceBonk(state, 1 / 60, { ...createEmptyInput(), moveX: 1 }, createEmptyInput());
        bonkEvent = state.events.find((e) => e.type === 'bonk');
      }

      expect(bonkEvent).toBeDefined();
      if (bonkEvent && bonkEvent.type === 'bonk') {
        expect(bonkEvent.severity).toBe('light');
        expect(bonkEvent.power).toBe(0);
      }
      expect(s1.hasPuck).toBe(false);
      expect(s1.heavyKnockdown).toBe(false);
      expect(s1.dizzyTimer).toBeCloseTo(0.45, 2);
      expect(s1.invulnTimer).toBeCloseTo(0.9, 2);
      expect(s0.dashHit).toBe(true);
      expect(state.stats.bonksP1).toBe(1);

      // Re-colliding while invulnerable cannot trigger a second bonk
      s0.dashCooldown = 0;
      s0.x = s1.x - SKATER_RADIUS * 1.5;
      s0.z = s1.z;
      s0.dashTimer = 0.2;
      s0.vx = 14;
      stepIceBonk(state, 1 / 60, { ...createEmptyInput(), moveX: 1 }, createEmptyInput());
      expect(state.events.some((e) => e.type === 'bonk')).toBe(false);
    });

    it('tracks shields, sit-down, goal shield damage, and 3-star win in Bonk Battle', () => {
      const state = makePlayingState({ rule: 'bonk-battle' });
      expect(state.skaters[0].shields).toBe(BONK_BATTLE_MAX_SHIELDS);
      expect(state.skaters[1].shields).toBe(BONK_BATTLE_MAX_SHIELDS);

      // Give P1 2 stars already and lower P2 shield to 1
      state.bonkStars[0] = BONK_BATTLE_TARGET_STARS - 1;
      state.skaters[1].shields = 1;
      state.skaters[0].x = -0.9;
      state.skaters[0].z = 0;
      state.skaters[0].dashTimer = 0.2;
      state.skaters[0].vx = 15;
      state.skaters[1].x = 0.0;
      state.skaters[1].z = 0;

      stepIceBonk(state, 1 / 60, { ...createEmptyInput(), moveX: 1 }, createEmptyInput());
      const bonkEv = state.events.find((e) => e.type === 'bonk');
      expect(bonkEv).toBeDefined();
      if (bonkEv && bonkEv.type === 'bonk') {
        expect(bonkEv.shieldBroken).toBe(true);
      }
      expect(state.skaters[1].sitDownTimer).toBeGreaterThan(1.5);
      expect(state.bonkStars[0]).toBe(BONK_BATTLE_TARGET_STARS);
      expect(state.phase).toBe('finished');
      expect(state.winner).toBe(0);
      expect(state.events.some((e) => e.type === 'match_end' && e.winner === 0)).toBe(true);

      // Verify goal removes 2 shields
      const goalState = makePlayingState({ rule: 'bonk-battle' });
      goalState.goalies[1].z = 1.6;
      goalState.goalies[1].frozenTimer = 5;
      goalState.puck.x = RINK_HALF_W - 0.3;
      goalState.puck.z = 0;
      goalState.puck.vx = 18;
      goalState.puck.lastTouchTeam = 0;
      for (let i = 0; i < 5; i += 1) {
        stepIceBonk(goalState, 1 / 60, createEmptyInput(), createEmptyInput());
        if (goalState.phase === 'goal') break;
      }
      expect(goalState.skaters[1].shields).toBe(BONK_BATTLE_MAX_SHIELDS - 2);
    });

    it('supports tap Light Bonk with short stumble and no heavy knockdown', () => {
      const state = makePlayingState();
      const s0 = state.skaters[0];
      const s1 = state.skaters[1];
      s0.x = -1.25;
      s0.z = 0;
      s0.facing = 0;
      s1.x = 0;
      s1.z = 0;
      state.puck.x = 5;
      state.puck.z = 4;

      stepIceBonk(
        state,
        1 / 60,
        {
          ...createEmptyInput(),
          moveX: 1,
          actionDown: false,
          actionJustPressed: true,
          actionJustReleased: true,
        },
        createEmptyInput()
      );
      expect(s0.dashTimer).toBeCloseTo(0.2, 2);
      expect(s0.dashCooldown).toBeCloseTo(0.48, 2);
      expect(s0.dashPower).toBe(0);

      let bonkEv = state.events.find((e) => e.type === 'bonk');
      for (let i = 0; i < 8 && !bonkEv; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        bonkEv = state.events.find((e) => e.type === 'bonk');
      }
      expect(bonkEv).toBeDefined();
      if (bonkEv && bonkEv.type === 'bonk') {
        expect(bonkEv.severity).toBe('light');
        expect(bonkEv.power).toBe(0);
      }
      expect(s1.heavyKnockdown).toBe(false);
      expect(s1.dizzyTimer).toBeCloseTo(0.45, 2);
      expect(s1.invulnTimer).toBeCloseTo(0.9, 2);
    });

    it('charges full-power Mega Bonk with slowdown, charge_max, heavy knockdown, and 2-shield break', () => {
      const state = makePlayingState({ rule: 'bonk-battle' });
      const s0 = state.skaters[0];
      const s1 = state.skaters[1];
      s0.x = -3.0;
      s0.z = 0;
      s0.facing = 0;
      s1.x = 2.0;
      s1.z = 0;
      state.puck.x = 0;
      state.puck.z = 5.2;

      const baseMax = getSkaterDef(s0.id).maxSpeed;
      let sawChargeStart = false;
      let bonkMaxCount = 0;
      for (let i = 0; i < Math.ceil((MAX_BONK_CHARGE_TIME + 0.05) * 60); i += 1) {
        // Keep rival slightly ahead and move right to test 56% speed cap
        s1.x = s0.x + 4.5;
        stepIceBonk(
          state,
          1 / 60,
          { ...createEmptyInput(), moveX: 1, actionDown: true, actionJustPressed: i === 0 },
          createEmptyInput()
        );
        for (const ev of state.events) {
          if (ev.type === 'charge_start' && ev.team === 0) sawChargeStart = true;
          if (ev.type === 'charge_max' && ev.team === 0 && ev.kind === 'bonk') bonkMaxCount += 1;
        }
      }

      expect(sawChargeStart).toBe(true);
      expect(bonkMaxCount).toBe(1);
      expect(s0.bonkCharging).toBe(true);
      expect(s0.bonkChargeRatio).toBeCloseTo(1, 2);
      expect(Math.hypot(s0.vx, s0.vz)).toBeLessThanOrEqual(baseMax * 0.57);

      // Position victim directly in front of the full-power lunge
      s1.x = s0.x + 1.3;
      s1.z = s0.z;
      stepIceBonk(
        state,
        1 / 60,
        { ...createEmptyInput(), moveX: 1, actionDown: false, actionJustReleased: true },
        createEmptyInput()
      );
      expect(s0.bonkCharging).toBe(false);
      expect(s0.dashPower).toBeCloseTo(1, 2);
      expect(s0.dashTimer).toBeCloseTo(0.3, 2);
      expect(s0.dashCooldown).toBeCloseTo(0.95, 2);

      let bonkEv = state.events.find((e) => e.type === 'bonk');
      for (let i = 0; i < 6 && !bonkEv; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        bonkEv = state.events.find((e) => e.type === 'bonk');
      }

      expect(bonkEv).toBeDefined();
      if (bonkEv && bonkEv.type === 'bonk') {
        expect(bonkEv.severity).toBe('heavy');
        expect(bonkEv.power).toBeCloseTo(1, 2);
      }
      expect(s1.heavyKnockdown).toBe(true);
      expect(s1.dizzyTimer).toBeCloseTo(1.75, 2);
      expect(s1.invulnTimer).toBeCloseTo(1.75 + 1.45, 2);
      expect(s1.shields).toBe(BONK_BATTLE_MAX_SHIELDS - 2);

      // Verify heavyKnockdown clears once dizzyTimer reaches 0
      for (let i = 0; i < 120; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (s1.dizzyTimer <= 0) break;
      }
      expect(s1.dizzyTimer).toBe(0);
      expect(s1.heavyKnockdown).toBe(false);
    });

    it('holds full charge indefinitely until released, applies whiff on miss, and disables whiff in kidsAssist', () => {
      const normalState = makePlayingState({ kidsAssist: false });
      const s0 = normalState.skaters[0];
      normalState.skaters[1].x = 8;
      normalState.skaters[1].z = 4;
      normalState.puck.x = 7;
      normalState.puck.z = -4;
      s0.x = -2;
      s0.z = 0;
      s0.facing = 0;

      // Hold well past MAX_BONK_CHARGE_TIME + 1.5s: must stay locked at full power and never auto-release
      for (let i = 0; i < 150; i += 1) {
        stepIceBonk(
          normalState,
          1 / 60,
          { ...createEmptyInput(), actionDown: true, actionJustPressed: i === 0 },
          createEmptyInput()
        );
      }
      expect(s0.bonkCharging).toBe(true);
      expect(s0.bonkChargeRatio).toBeCloseTo(1, 2);
      expect(s0.dashTimer).toBe(0);

      // Releasing executes the full-power lunge
      stepIceBonk(
        normalState,
        1 / 60,
        { ...createEmptyInput(), actionDown: false, actionJustReleased: true },
        createEmptyInput()
      );
      expect(s0.dashTimer).toBeGreaterThan(0);
      expect(s0.bonkCharging).toBe(false);
      expect(s0.dashPower).toBeCloseTo(1, 2);

      // Verify shot charge also holds indefinitely at max power until released
      const shotState = makePlayingState();
      const ss0 = shotState.skaters[0];
      ss0.x = 0;
      ss0.z = 0;
      ss0.hasPuck = true;
      ss0.facing = 0;
      shotState.puck.ownerTeam = 0;
      for (let i = 0; i < 150; i += 1) {
        stepIceBonk(
          shotState,
          1 / 60,
          { ...createEmptyInput(), actionDown: true, actionJustPressed: i === 0 },
          createEmptyInput()
        );
      }
      expect(ss0.charging).toBe(true);
      expect(ss0.chargeRatio).toBeCloseTo(1, 2);
      expect(ss0.hasPuck).toBe(true);
      stepIceBonk(
        shotState,
        1 / 60,
        { ...createEmptyInput(), actionDown: false, actionJustReleased: true },
        createEmptyInput()
      );
      expect(ss0.hasPuck).toBe(false);
      expect(shotState.puck.speed).toBeGreaterThan(22);

      // Let the bonk lunge miss and end
      for (let i = 0; i < 30; i += 1) {
        stepIceBonk(normalState, 1 / 60, createEmptyInput(), createEmptyInput());
        if (s0.whiffTimer > 0) break;
      }
      expect(s0.whiffTimer).toBeGreaterThan(0.3);
      expect(s0.dashPower).toBe(0);
      expect(s0.dashHit).toBe(false);

      // Attempting to charge bonk while whiffing is blocked
      stepIceBonk(
        normalState,
        1 / 60,
        { ...createEmptyInput(), actionDown: true, actionJustPressed: true },
        createEmptyInput()
      );
      expect(s0.bonkCharging).toBe(false);

      // In kidsAssist mode, missed heavy lunge has no whiff recovery
      const kidsState = makePlayingState({ kidsAssist: true });
      const ks0 = kidsState.skaters[0];
      kidsState.skaters[1].x = 8;
      kidsState.skaters[1].z = 4;
      kidsState.puck.x = 7;
      kidsState.puck.z = -4;
      ks0.x = -2;
      ks0.z = 0;
      ks0.facing = 0;
      for (let i = 0; i < Math.ceil((MAX_BONK_CHARGE_TIME + 0.05) * 60); i += 1) {
        stepIceBonk(
          kidsState,
          1 / 60,
          { ...createEmptyInput(), actionDown: true, actionJustPressed: i === 0 },
          createEmptyInput()
        );
      }
      stepIceBonk(
        kidsState,
        1 / 60,
        { ...createEmptyInput(), actionDown: false, actionJustReleased: true },
        createEmptyInput()
      );
      for (let i = 0; i < 30; i += 1) {
        stepIceBonk(kidsState, 1 / 60, createEmptyInput(), createEmptyInput());
      }
      expect(ks0.whiffTimer).toBe(0);
    });

    it('cancels rival shot/bonk charge on interrupt and cancels bonk charge on puck pickup', () => {
      const state = makePlayingState();
      const s0 = state.skaters[0];
      const s1 = state.skaters[1];
      s0.x = -1.2;
      s0.z = 0;
      s0.facing = 0;
      s1.x = 0.0;
      s1.z = 0;
      s1.facing = Math.PI;
      state.puck.x = 6;
      state.puck.z = 4;

      // Rival starts charging a bonk
      stepIceBonk(
        state,
        1 / 60,
        createEmptyInput(),
        { ...createEmptyInput(), actionDown: true, actionJustPressed: true }
      );
      expect(s1.bonkCharging).toBe(true);

      // P1 interrupts with a tap bonk while P2 holds charge
      stepIceBonk(
        state,
        1 / 60,
        {
          ...createEmptyInput(),
          moveX: 1,
          actionDown: false,
          actionJustPressed: true,
          actionJustReleased: true,
        },
        { ...createEmptyInput(), actionDown: true }
      );
      for (let i = 0; i < 6; i += 1) {
        stepIceBonk(
          state,
          1 / 60,
          createEmptyInput(),
          { ...createEmptyInput(), actionDown: true }
        );
        if (s1.dizzyTimer > 0) break;
      }
      expect(s1.dizzyTimer).toBeGreaterThan(0);
      expect(s1.bonkCharging).toBe(false);
      expect(s1.bonkChargeTime).toBe(0);
      expect(s1.bonkChargeRatio).toBe(0);

      // Verify picking up puck while bonkCharging cancels bonkCharging cleanly
      const pickupState = makePlayingState();
      const ps0 = pickupState.skaters[0];
      pickupState.skaters[1].x = 7;
      pickupState.skaters[1].z = 3;
      ps0.x = -2;
      ps0.z = 0;
      ps0.facing = 0;
      pickupState.puck.x = 2;
      pickupState.puck.z = 4;
      stepIceBonk(
        pickupState,
        1 / 60,
        { ...createEmptyInput(), actionDown: true, actionJustPressed: true },
        createEmptyInput()
      );
      expect(ps0.bonkCharging).toBe(true);
      pickupState.puck.x = ps0.x + 0.1;
      pickupState.puck.z = ps0.z;
      pickupState.puck.pickupCooldown = 0;
      stepIceBonk(
        pickupState,
        1 / 60,
        { ...createEmptyInput(), actionDown: false },
        createEmptyInput()
      );
      expect(ps0.hasPuck).toBe(true);
      expect(ps0.bonkCharging).toBe(false);
      expect(ps0.bonkChargeTime).toBe(0);
      expect(ps0.bonkChargeRatio).toBe(0);
    });
  });

  describe('Power-ups', () => {
    it('spawns deterministically and applies rocket, jumbo, freeze, and turbo effects', () => {
      const state = makePlayingState({ powerUpsEnabled: true });
      const kindsSeen: string[] = [];

      // Verify first spawn happens around 9s
      for (let i = 0; i < 600; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        for (const ev of state.events) {
          if (ev.type === 'powerup_spawn') kindsSeen.push(ev.kind);
        }
        if (state.powerUp.active) break;
      }
      expect(state.powerUp.active).toBe(true);
      expect(kindsSeen[0]).toBe('rocket');

      // Pick up rocket
      state.skaters[0].x = state.powerUp.x;
      state.skaters[0].z = state.powerUp.z;
      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(state.skaters[0].rocketReady).toBe(true);
      expect(state.stats.powerUpsP1).toBe(1);

      // Fire rocket shot and verify multiplier + consumption
      state.skaters[0].hasPuck = true;
      state.skaters[0].facing = 0;
      state.skaters[0].aimAngle = 0;
      state.puck.ownerTeam = 0;
      stepIceBonk(
        state,
        1 / 60,
        { ...createEmptyInput(), actionJustPressed: true, actionJustReleased: true },
        createEmptyInput()
      );
      expect(state.skaters[0].rocketReady).toBe(false);
      expect(state.puck.isRocket).toBe(true);
      expect(state.puck.speed).toBeGreaterThan(18);

      // Test jumbo pickup
      state.powerUp.active = true;
      state.powerUp.kind = 'jumbo';
      state.powerUp.ttl = 10;
      state.powerUp.x = 0;
      state.powerUp.z = 0;
      state.skaters[0].x = 0;
      state.skaters[0].z = 0;
      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(state.puck.jumboTimer).toBeGreaterThan(6);
      expect(state.puck.radius).toBeCloseTo(PUCK_BASE_RADIUS * PUCK_JUMBO_MULT);

      // Test freeze pickup
      state.powerUp.active = true;
      state.powerUp.kind = 'freeze';
      state.powerUp.ttl = 10;
      state.powerUp.x = 0;
      state.powerUp.z = 0;
      state.skaters[0].x = 0;
      state.skaters[0].z = 0;
      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(state.goalies[1].frozenTimer).toBeGreaterThan(3.5);

      // Test turbo pickup
      state.powerUp.active = true;
      state.powerUp.kind = 'turbo';
      state.powerUp.ttl = 10;
      state.powerUp.x = 0;
      state.powerUp.z = 0;
      state.skaters[0].x = 0;
      state.skaters[0].z = 0;
      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(state.skaters[0].turboTimer).toBeGreaterThan(4.5);
    });
  });

  describe('Sudden Death Overtime', () => {
    it('enters overtime on tied clock expiration and ends immediately after next goal', () => {
      const state = makePlayingState();
      state.timeRemaining = 0.01;
      state.scores = [2, 2];

      stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(state.isOvertime).toBe(true);
      expect(state.phase).toBe('overtime');
      expect(state.events.some((e) => e.type === 'overtime_start')).toBe(true);

      for (let i = 0; i < 80; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.phase === 'playing') break;
      }
      expect(state.phase).toBe('playing');

      // Next goal ends match after brief celebration
      state.goalies[0].z = 1.6;
      state.goalies[0].frozenTimer = 5;
      state.puck.x = -RINK_HALF_W + 0.3;
      state.puck.z = 0;
      state.puck.vx = -18;
      state.puck.lastTouchTeam = 1;
      for (let i = 0; i < 120; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.phase === 'finished') break;
      }
      expect(state.phase).toBe('finished');
      expect(state.winner).toBe(1);
      expect(state.scores).toEqual([2, 3]);
    });
  });

  describe('1-Finger Kids Assist and AI', () => {
    it('steers skater smoothly toward assist target and stops inside deadzone', () => {
      const state = makePlayingState({ kidsAssist: true });
      state.skaters[0].x = -2;
      state.skaters[0].z = 0;
      state.puck.x = 5;
      state.puck.z = 4;

      stepIceBonk(
        state,
        1 / 60,
        {
          ...createEmptyInput(),
          assistActive: true,
          assistTargetX: 2,
          assistTargetZ: 0,
        },
        createEmptyInput()
      );
      expect(state.skaters[0].vx).toBeGreaterThan(0);

      // Inside 0.35m deadzone, should not accelerate
      state.skaters[0].vx = 0;
      state.skaters[0].vz = 0;
      stepIceBonk(
        state,
        1 / 60,
        {
          ...createEmptyInput(),
          assistActive: true,
          assistTargetX: state.skaters[0].x + 0.15,
          assistTargetZ: state.skaters[0].z,
        },
        createEmptyInput()
      );
      expect(Math.hypot(state.skaters[0].vx, state.skaters[0].vz)).toBe(0);
    });

    it('produces gentler throttle on easy AI than normal and pro, and never grants kidsAssist auto-bonk to AI', () => {
      const easyState = makePlayingState({ difficulty: 'easy' });
      const normalState = makePlayingState({ difficulty: 'normal' });
      const proState = makePlayingState({ difficulty: 'pro' });
      const easyIn = computeAiInput(easyState, 1, 1 / 60);
      const normalIn = computeAiInput(normalState, 1, 1 / 60);
      const proIn = computeAiInput(proState, 1, 1 / 60);
      const easySpeed = Math.hypot(easyIn.moveX, easyIn.moveZ);
      const normalSpeed = Math.hypot(normalIn.moveX, normalIn.moveZ);
      const proSpeed = Math.hypot(proIn.moveX, proIn.moveZ);
      expect(easySpeed).toBeLessThan(normalSpeed);
      expect(normalSpeed).toBeLessThan(proSpeed);
      expect(easySpeed).toBeLessThanOrEqual(0.56);

      // Verify kidsAssist does not give AI passive contact auto-bonks against P1
      const assistState = makePlayingState({ difficulty: 'easy', kidsAssist: true });
      const p1 = assistState.skaters[0];
      const ai = assistState.skaters[1];
      p1.x = 0;
      p1.z = 0;
      p1.hasPuck = true;
      assistState.puck.ownerTeam = 0;
      ai.x = SKATER_RADIUS * 1.8;
      ai.z = 0;
      ai.vx = -3.0;
      stepIceBonk(assistState, 1 / 60, createEmptyInput(), createEmptyInput());
      expect(assistState.events.some((e) => e.type === 'bonk' && e.attacker === 1)).toBe(false);
      expect(p1.hasPuck).toBe(true);
    });

    it('lets crisp corner shots score past a centered goalie in the widened goal mouth', () => {
      const state = makePlayingState({ mode: 'versus-2p' });
      state.skaters[0].x = -5;
      state.skaters[1].x = 5;
      state.goalies[1].x = RINK_HALF_W - 0.92;
      state.goalies[1].z = 0;

      // Fast corner slapshot aimed inside the far post from mid-slot
      state.puck.x = RINK_HALF_W - 5.2;
      state.puck.z = 1.45;
      state.puck.vx = 23.5;
      state.puck.vz = 0.6;
      state.puck.lastTouchTeam = 0;

      let scored = false;
      for (let i = 0; i < 35; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        if (state.events.some((e) => e.type === 'goal' && e.scoringTeam === 0)) {
          scored = true;
          break;
        }
      }
      expect(GOAL_HALF_WIDTH).toBeGreaterThanOrEqual(2.1);
      expect(scored).toBe(true);
      expect(state.scores[0]).toBe(1);
    });

    it('runs a 600-frame AI-vs-AI simulation with zero NaN and bounded entities', () => {
      const state = makePlayingState({
        mode: 'versus-2p',
        difficulty: 'pro',
        powerUpsEnabled: true,
      });

      for (let i = 0; i < 600; i += 1) {
        const in1 = computeAiInput(state, 0, 1 / 60);
        const in2 = computeAiInput(state, 1, 1 / 60);
        stepIceBonk(state, 1 / 60, in1, in2);

        for (const s of state.skaters) {
          expect(Number.isFinite(s.x)).toBe(true);
          expect(Number.isFinite(s.z)).toBe(true);
          expect(Number.isFinite(s.vx)).toBe(true);
          expect(Number.isFinite(s.vz)).toBe(true);
          expect(isPointInsideRink(s.x, s.z, SKATER_RADIUS - 0.02)).toBe(true);
        }
        for (const g of state.goalies) {
          expect(Number.isFinite(g.x)).toBe(true);
          expect(Number.isFinite(g.z)).toBe(true);
          expect(Math.abs(g.z)).toBeLessThanOrEqual(GOAL_HALF_WIDTH);
        }
        expect(Number.isFinite(state.puck.x)).toBe(true);
        expect(Number.isFinite(state.puck.z)).toBe(true);
        expect(Number.isFinite(state.puck.vx)).toBe(true);
        expect(Number.isFinite(state.puck.vz)).toBe(true);
        expect(Math.abs(state.puck.x)).toBeLessThanOrEqual(RINK_HALF_W + GOAL_DEPTH + 0.05);
        expect(Math.abs(state.puck.z)).toBeLessThanOrEqual(RINK_HALF_H + 0.05);
      }
    });

    it('drives both teams automatically in cpu-demo mode for 120 frames with zero NaN', () => {
      const state = makePlayingState({
        mode: 'cpu-demo',
        difficulty: 'normal',
        powerUpsEnabled: true,
      });
      const startX0 = state.skaters[0].x;
      const startX1 = state.skaters[1].x;

      for (let i = 0; i < 120; i += 1) {
        stepIceBonk(state, 1 / 60, createEmptyInput(), createEmptyInput());
        for (const s of state.skaters) {
          expect(Number.isFinite(s.x)).toBe(true);
          expect(Number.isFinite(s.z)).toBe(true);
          expect(Number.isFinite(s.vx)).toBe(true);
          expect(Number.isFinite(s.vz)).toBe(true);
          expect(isPointInsideRink(s.x, s.z, SKATER_RADIUS - 0.02)).toBe(true);
        }
        expect(Number.isFinite(state.puck.x)).toBe(true);
        expect(Number.isFinite(state.puck.z)).toBe(true);
      }

      expect(Math.hypot(state.skaters[0].x - startX0, state.skaters[0].z)).toBeGreaterThan(0.5);
      expect(Math.hypot(state.skaters[1].x - startX1, state.skaters[1].z)).toBeGreaterThan(0.5);
    });
  });
});
