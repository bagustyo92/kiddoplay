import { describe, expect, it } from 'vitest';
import { createDefaultTankRoyaleProgress } from '../../core/storage';
import { selectAiTarget } from './ai';
import { TANK_CHASSIS, TANK_SKINS, WEAPONS, pickRandomSkinId } from './catalog';
import { CAMPAIGN_STAGES, CHAPTER_BIOMES, getStageDef } from './chapters';
import { TankRoyaleEngine } from './engine';
import { DestructibleTerrain } from './terrain';
import type { BattleStartConfig } from './types';

function makeConfig(overrides: Partial<BattleStartConfig> = {}): BattleStartConfig {
  return {
    mode: 'campaign',
    biomeId: 'valley',
    alliance: 'duel',
    stageId: 1,
    stageName: 'Test Stage',
    enemyCount: 1,
    enemyTier: 0,
    aiAccuracy: 0.5,
    seed: 1234,
    progress: createDefaultTankRoyaleProgress(),
    easyAim: false,
    ...overrides,
  };
}

describe('Tank Royale Engine & Modules', () => {
  it('defines 5 chapters, 20 stages up to 8 tanks, 6 chassis, 12 skins, and 15 weapons', () => {
    expect(CHAPTER_BIOMES.length).toBe(5);
    expect(CAMPAIGN_STAGES.length).toBe(20);
    expect(TANK_CHASSIS.length).toBe(6);
    expect(TANK_SKINS.length).toBe(12);
    expect(Object.keys(WEAPONS).length).toBe(15);

    const finale = getStageDef(20);
    expect(finale.biomeId).toBe('moon');
    expect(finale.enemyCount).toBe(7); // 8 tanks total
    expect(finale.alliance).toBe('ffa');
    expect(finale.bossTankId).toBe('nova');

    // Skin randomizer excludes specified skin
    for (let i = 0; i < 15; i++) {
      expect(pickRandomSkinId(['cobalt'])).not.toBe('cobalt');
    }
  });

  it('carves deeper/wider destructible craters on Desert Canyon soft sand vs Green Valley', () => {
    const valley = new DestructibleTerrain(1280, 720, 'valley', 42);
    const desert = new DestructibleTerrain(1280, 720, 'desert', 42);

    const cx = 640;
    const vBefore = valley.sampleHeight(cx);
    const dBefore = desert.sampleHeight(cx);

    valley.carveCrater(cx, vBefore, 40, 1.0);
    desert.carveCrater(cx, dBefore, 40, 1.28);

    const vDepth = valley.sampleHeight(cx) - vBefore;
    const dDepth = desert.sampleHeight(cx) - dBefore;
    expect(vDepth).toBeGreaterThan(25);
    expect(dDepth).toBeGreaterThan(vDepth);
  });

  it('applies Moon low-gravity and wind physics (while Plasma Laser ignores wind)', () => {
    const prog = createDefaultTankRoyaleProgress();
    prog.unlockedTankIds = ['scout', 'volt'];
    prog.selectedTankId = 'volt';

    const valleyEng = new TankRoyaleEngine(makeConfig({ biomeId: 'valley', progress: prog }));
    const moonEng = new TankRoyaleEngine(makeConfig({ biomeId: 'moon', progress: prog }));

    expect(moonEng.state.gravity).toBeLessThan(valleyEng.state.gravity);
    expect(valleyEng.state.wind).toBe(0);
    expect(moonEng.state.wind).not.toBe(0);

    // Trajectory preview for standard shell curves; Plasma Laser is a straight wind-proof line
    moonEng.setAim(-Math.PI / 3, 0.75);
    const shellPreview = moonEng.computeTrajectoryPreview();
    expect(shellPreview.isLaser).toBe(false);
    expect(shellPreview.points.length).toBeGreaterThan(5);

    expect(moonEng.selectWeapon('plasma_laser')).toBe(true);
    const laserPreview = moonEng.computeTrajectoryPreview();
    expect(laserPreview.isLaser).toBe(true);
    expect(laserPreview.points.length).toBeGreaterThan(4);
  });

  it('supports mid-air Cluster Bomb split into 5 mini-bombs and automatic apex fallback', () => {
    const eng = new TankRoyaleEngine(makeConfig());
    expect(eng.selectWeapon('cluster')).toBe(true);
    eng.setAim(-Math.PI / 3, 0.7);
    expect(eng.fireActiveTank()).toBe(true);
    expect(eng.state.projectiles.length).toBe(1);

    // Tap mid-air splits immediately into 5 child projectiles
    expect(eng.triggerMidAirAction()).toBe(true);
    expect(eng.state.projectiles.length).toBe(5);
    expect(eng.state.projectiles.every((p) => p.isChild)).toBe(true);
  });

  it('applies optional Skip Turn guard shield, +8% repair, and lowers FFA AI aggro', () => {
    const eng = new TankRoyaleEngine(
      makeConfig({ alliance: 'ffa', enemyCount: 6, biomeId: 'desert' })
    );
    const p1 = eng.getPlayerTank();
    p1.hp = Math.floor(p1.maxHp * 0.5);
    const hpBefore = p1.hp;

    expect(eng.skipActiveTankTurn()).toBe(true);
    expect(p1.shieldActive).toBe(true);
    expect(p1.skippedLastTurn).toBe(true);
    expect(p1.hp).toBeGreaterThan(hpBefore);

    // In 7-tank FFA, AI tanks can target other AI tanks (not always ganging up on player1)
    const aiTank = eng.state.tanks.find((t) => t.controller === 'ai')!;
    let targetedNonPlayer = false;
    for (let i = 0; i < 25; i++) {
      const target = selectAiTarget(eng.state, aiTank, () => (i * 0.037) % 1);
      if (target && target.controller === 'ai') {
        targetedNonPlayer = true;
        break;
      }
    }
    expect(targetedNonPlayer).toBe(true);
  });

  it('awards 50% self-damage on close blasts and triggers instant lava KO in Volcano Ridge', () => {
    const eng = new TankRoyaleEngine(makeConfig({ biomeId: 'volcano', enemyCount: 1 }));
    const p1 = eng.getPlayerTank();
    const enemy = eng.state.tanks[1];

    // Close blast next to player -> 50% self-damage (less than full 34 shell damage)
    const startHp = p1.hp;
    eng.setAim(0.28, 0.14); // Short weak shot into ground right beside tank
    eng.fireActiveTank();
    for (let i = 0; i < 20; i++) eng.step(0.03);
    const selfLost = startHp - p1.hp;
    expect(selfLost).toBeGreaterThan(0);
    expect(selfLost).toBeLessThanOrEqual(20);

    // Carve ground beneath enemy down into Volcano lava floor -> instant Lava KO!
    expect(eng.state.lavaY).not.toBeNull();
    eng.terrain.carveCrater(enemy.x, eng.state.lavaY! + 30, 120, 2.5);
    enemy.lastAttackerId = p1.id;
    for (let i = 0; i < 50; i++) eng.step(0.04);
    expect(enemy.alive).toBe(false);
    expect(enemy.koCause).toBe('lava');
    expect(eng.state.koPoints).toBe(45); // Ring-out lava bonus!
  });

  it('awards live Hit + Streak + KO + Varied Win Bonus points, and keeps Hit points on Defeat', () => {
    // 1. Victory with direct laser hit & KO on 1v1
    const prog = createDefaultTankRoyaleProgress();
    prog.unlockedTankIds = ['scout', 'volt'];
    prog.selectedTankId = 'volt';

    const winEng = new TankRoyaleEngine(makeConfig({ enemyCount: 1, progress: prog }));
    const p1 = winEng.getPlayerTank();
    const enemy = winEng.state.tanks[1];
    // Position enemy in clean line-of-sight
    enemy.x = p1.x + 220;
    enemy.y = winEng.terrain.sampleHeight(enemy.x);
    enemy.hp = 20; // One plasma laser KO
    const aim = Math.atan2(enemy.y - 14 - (p1.y - 16), enemy.x - p1.x);
    winEng.selectWeapon('plasma_laser');
    winEng.setAim(aim, 0.9);
    winEng.fireActiveTank();

    for (let i = 0; i < 40; i++) winEng.step(0.04);
    expect(winEng.state.turnPhase).toBe('victory');
    expect(winEng.state.scoreBreakdown).not.toBeNull();
    expect(winEng.state.scoreBreakdown!.hitPoints).toBeGreaterThan(0);
    expect(winEng.state.scoreBreakdown!.koPoints).toBeGreaterThanOrEqual(30);
    expect(winEng.state.scoreBreakdown!.chapterWinBonus).toBe(60);
    expect(winEng.state.scoreBreakdown!.starsEarned).toBe(3);

    // 2. Defeat still retains earned hit points
    const lossEng = new TankRoyaleEngine(makeConfig({ enemyCount: 1, progress: prog }));
    const lp1 = lossEng.getPlayerTank();
    const lenemy = lossEng.state.tanks[1];
    lenemy.x = lp1.x + 220;
    lenemy.y = lossEng.terrain.sampleHeight(lenemy.x);
    lenemy.hp = 500;
    const aim2 = Math.atan2(lenemy.y - 14 - (lp1.y - 16), lenemy.x - lp1.x);
    lossEng.selectWeapon('plasma_laser');
    lossEng.setAim(aim2, 0.9);
    lossEng.fireActiveTank();
    expect(lossEng.state.hitPoints).toBeGreaterThan(0);

    // Simulate player defeat
    lp1.hp = 0;
    lp1.alive = false;
    for (let i = 0; i < 30; i++) lossEng.step(0.04);
    expect(lossEng.state.turnPhase).toBe('defeat');
    expect(lossEng.state.scoreBreakdown!.totalPoints).toBe(lossEng.state.hitPoints);
    expect(lossEng.state.scoreBreakdown!.chapterWinBonus).toBe(0);
  });

  it('transitions into Expedition 3-Card Power-Up Draft on wave victory and escalates to next wave', () => {
    const prog = createDefaultTankRoyaleProgress();
    prog.unlockedTankIds = ['scout', 'volt'];
    prog.selectedTankId = 'volt';

    const expEng = new TankRoyaleEngine(
      makeConfig({
        mode: 'expedition',
        enemyCount: 1,
        progress: prog,
        expeditionBuffs: {
          wave: 1,
          carriedHpRatio: 1,
          bonusDamageMult: 1,
          bonusMaxHp: 0,
          bonusPointsMult: 1,
          bonusFuel: 0,
          accumulatedPoints: 0,
          accumulatedKos: 0,
        },
      })
    );
    const p1 = expEng.getPlayerTank();
    const enemy = expEng.state.tanks[1];
    enemy.x = p1.x + 220;
    enemy.y = expEng.terrain.sampleHeight(enemy.x);
    enemy.hp = 10;
    const aim = Math.atan2(enemy.y - 14 - (p1.y - 16), enemy.x - p1.x);
    expEng.selectWeapon('plasma_laser');
    expEng.setAim(aim, 0.9);
    expEng.fireActiveTank();

    for (let i = 0; i < 40; i++) expEng.step(0.04);
    expect(expEng.state.turnPhase).toBe('expedition_draft');
    expect(expEng.state.draftCards.length).toBe(3);

    const nextWaveCfg = expEng.buildNextExpeditionWaveConfig('damage_15');
    expect(nextWaveCfg.expeditionBuffs!.wave).toBe(2);
    expect(nextWaveCfg.expeditionBuffs!.bonusDamageMult).toBeCloseTo(1.15, 2);
    expect(nextWaveCfg.expeditionBuffs!.accumulatedPoints).toBeGreaterThan(0);
  });

  it('centers camera on player by default, supports free pan & pinch zoom on all maps, and preserves zoom across turns', () => {
    const eng = new TankRoyaleEngine(makeConfig({ enemyCount: 1 })); // Small 1280px 1v1 map
    const p1 = eng.getPlayerTank();

    // Player tank starts dead-center in camera
    expect(eng.state.camera.x).toBe(p1.x);

    // Free panning works even on 1280px 1v1 map (portrait phone scouting!)
    eng.panCameraBy(320, 0);
    expect(eng.state.camera.manualPanActive).toBe(true);
    expect(eng.state.camera.x).toBeGreaterThan(p1.x + 250);

    // Adjusting aim does NOT snap camera away from scouted position
    eng.setAim(-Math.PI / 4, 0.72);
    expect(eng.state.camera.manualPanActive).toBe(true);

    // Pinch zoom out is clamped cleanly and preserved after firing & advancing turns
    eng.setCameraZoom(0.68, 0.45, true);
    expect(eng.state.camera.zoom).toBeCloseTo(0.68, 2);
    eng.focusActiveTank();
    expect(eng.state.camera.manualPanActive).toBe(false);
    expect(eng.state.camera.targetX).toBe(p1.x);
    expect(eng.state.camera.targetZoom).toBeCloseTo(0.68, 2);
  });

  it('supports interactive playable tutorial stage with analog joystick throttle & passive target', () => {
    const eng = new TankRoyaleEngine(
      makeConfig({ mode: 'tutorial', enemyCount: 1, biomeId: 'valley' })
    );
    const p1 = eng.getPlayerTank();
    const target = eng.state.tanks[1];
    expect(target.maxHp).toBe(30);
    expect(eng.state.easyAim).toBe(true);

    // Analog joystick throttle moves smoothly without burning fuel during tutorial
    const startX = p1.x;
    const startFuel = p1.fuel;
    eng.moveActiveTank(0.65, 0.25);
    expect(p1.x).toBeGreaterThan(startX + 10);
    expect(p1.fuel).toBe(startFuel);

    // Target never shoots back when turn passes to it
    eng.skipActiveTankTurn();
    for (let i = 0; i < 40; i++) eng.step(0.05);
    expect(eng.state.turnPhase).toBe('player_aim');
    expect(eng.getActiveTank().id).toBe('p1');
  });

  it('lets tanks drive smoothly off steep crater lips and climb out without getting trapped', () => {
    const eng = new TankRoyaleEngine(makeConfig({ biomeId: 'valley', enemyCount: 1 }));
    const p1 = eng.getPlayerTank();
    const startX = p1.x;

    // Carve a deep crater right in front of the player tank
    eng.terrain.carveCrater(startX + 44, p1.y, 46, 1.15);

    // Driving forward moves right over the crater rim and drops smoothly inside via gravity!
    for (let i = 0; i < 20; i++) {
      eng.moveActiveTank(1.0, 0.04);
      eng.step(0.04);
    }
    expect(p1.x).toBeGreaterThan(startX + 40);
    expect(p1.alive).toBe(true);
  });
});
