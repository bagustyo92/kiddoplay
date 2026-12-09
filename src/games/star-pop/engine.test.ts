import { describe, expect, it } from 'vitest';
import { StarPopEngine } from './engine';
import { getShipById, getShotStyleById, STAR_POP_SHIPS, STAR_POP_SHOTS } from './hangar';
import { STAR_POP_LEVELS, STAR_POP_WORLDS, TOTAL_STAR_POP_LEVELS } from './levels';

const IDLE_INPUT = { active: false, targetX: 0, targetY: 0 };

describe('StarPopEngine 2.0', () => {
  it('defines 20 stages across 5 worlds with 10 ships, 4 shots, packed multi-wave stages, and a boss on every stage', () => {
    expect(STAR_POP_WORLDS.length).toBe(5);
    expect(TOTAL_STAR_POP_LEVELS).toBe(20);
    expect(STAR_POP_SHIPS.length).toBe(10);
    expect(STAR_POP_SHOTS.length).toBe(4);

    // Every world has 3 escalating Mini-Boss stages + 1 Giant World Boss stage (4, 8, 12, 16, 20)
    expect(STAR_POP_LEVELS.filter((l) => l.boss.isGiant).map((l) => l.id)).toEqual([
      4, 8, 12, 16, 20,
    ]);
    const uniqueBossKinds = new Set(STAR_POP_LEVELS.map((l) => l.boss.kind));
    expect(uniqueBossKinds.size).toBe(10);

    // Every stage has 5-6 lively waves with 10+ enemies and active shooting from Stage 1!
    for (const stage of STAR_POP_LEVELS) {
      expect(stage.waves.length).toBeGreaterThanOrEqual(5);
      for (const wave of stage.waves) {
        expect(wave.count).toBeGreaterThanOrEqual(10);
        expect(wave.shoots).toBe(true);
      }
    }
  });

  it('spawns dense choreographed formations immediately on Stage 1 and auto-chains next wave without empty downtime', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));

    // Step 0.25s -> Wave 1 spawns 12 enemies immediately!
    for (let i = 0; i < 10; i++) {
      engine.step(0.03, IDLE_INPUT);
    }
    expect(engine.state.waveIndex).toBe(1);
    expect(engine.state.enemies.length).toBeGreaterThanOrEqual(10);

    // Reduce Wave 1 down to 2 enemies -> Wave 2 auto-chains automatically!
    engine.state.enemies = engine.state.enemies.slice(0, 2);
    for (let i = 0; i < 20; i++) {
      engine.step(0.03, IDLE_INPUT);
    }
    expect(engine.state.waveIndex).toBe(2);
    expect(engine.state.enemies.length).toBeGreaterThanOrEqual(10);
  });

  it('applies unique ship perks (Extra Heart, Start Lv 2, Shield Plus, Graze 2x)', () => {
    const dinoShip = new StarPopEngine(1, getShipById('dino-shuttle'), getShotStyleById('starlight'));
    expect(dinoShip.state.maxHearts).toBe(6);
    expect(dinoShip.state.hearts).toBe(6);

    const crownShip = new StarPopEngine(1, getShipById('crown-cruiser'), getShotStyleById('starlight'));
    expect(crownShip.state.player.weaponLevel).toBe(2);

    const unicornShip = new StarPopEngine(1, getShipById('unicorn-jet'), getShotStyleById('starlight'));
    expect(unicornShip.state.player.shieldTimer).toBeGreaterThanOrEqual(3.5);

    // Starfish Fighter earns 20 pts per graze instead of 10!
    const starfishShip = new StarPopEngine(
      1,
      getShipById('starfish-fighter'),
      getShotStyleById('starlight')
    );
    starfishShip.state.player.invulnTimer = 0;
    starfishShip.state.enemyBullets.push({
      id: 777,
      x: starfishShip.state.player.x + 30,
      y: starfishShip.state.player.y,
      vx: 0,
      vy: 150,
      radius: 11,
      color: '#FF5D8F',
      ringColor: '#D90429',
      shape: 'orb',
      age: 0,
      grazed: false,
    });
    const evs = starfishShip.step(0.016, IDLE_INPUT);
    expect(evs.some((e) => e.type === 'graze')).toBe(true);
    expect(starfishShip.state.score).toBe(20);
  });

  it('supports 4 varied player weapon types, soft-scaled DPS, and swapping without a free level bump', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    expect(engine.state.player.weaponLevel).toBe(1);

    // Pick up a different weapon type -> swaps cleanly WITHOUT granting a free Lv 2!
    engine.state.pickups.push({
      id: 901,
      kind: 'weapon',
      weaponType: 'rainbow',
      x: engine.state.player.x,
      y: engine.state.player.y,
      vx: 0,
      vy: 0,
      radius: 26,
      value: 80,
      age: 0,
    });
    const switchEvents = engine.step(0.016, IDLE_INPUT);
    expect(
      switchEvents.some(
        (e) =>
          e.type === 'powerup' &&
          e.kind === 'weapon' &&
          e.weaponType === 'rainbow' &&
          e.switchedWeapon
      )
    ).toBe(true);
    expect(engine.state.player.weaponType).toBe('rainbow');
    expect(engine.state.player.weaponLevel).toBe(1);

    // Picking up the SAME weapon type upgrades to Lv 2!
    engine.state.pickups.push({
      id: 902,
      kind: 'weapon',
      weaponType: 'rainbow',
      x: engine.state.player.x,
      y: engine.state.player.y,
      vx: 0,
      vy: 0,
      radius: 26,
      value: 80,
      age: 0,
    });
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.player.weaponLevel).toBe(2);

    for (let i = 0; i < 15; i++) {
      engine.step(0.025, IDLE_INPUT);
    }
    const rainbowBullets = engine.state.playerBullets.filter((b) => b.kind === 'rainbow');
    expect(rainbowBullets.some((b) => b.pierceLeft > 0)).toBe(true);
    // Soft-scaled per-bullet damage (< 1.0 at Lv 2 so DPS scales fairly instead of 6x!)
    expect(rainbowBullets[0].damage).toBeLessThan(0.8);
  });

  it('gives regular enemies multi-hit durability and bosses substantial HP pools', () => {
    const stage1 = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    for (let i = 0; i < 10; i++) {
      stage1.step(0.03, IDLE_INPUT);
    }
    expect(stage1.state.enemies.every((e) => e.maxHp >= 4)).toBe(true);
    expect(stage1.state.stage.boss.maxHp).toBeGreaterThanOrEqual(100);

    const stage20 = new StarPopEngine(20, getShipById('star-rocket'), getShotStyleById('starlight'));
    expect(stage20.state.stage.boss.maxHp).toBeGreaterThanOrEqual(400);
  });

  it('pops Split Orbs into 4 diagonal neon stars and fires Prism Drone mini-lasers', () => {
    const engine = new StarPopEngine(17, getShipById('star-rocket'), getShotStyleById('starlight'));

    // Split Orb bursts into 4 diagonal stars when splitTimer hits 0
    engine.state.enemyBullets.push({
      id: 601,
      x: 300,
      y: 350,
      vx: 0,
      vy: 140,
      radius: 16,
      color: '#FFD93D',
      ringColor: '#E85D04',
      shape: 'split',
      age: 0,
      grazed: false,
      splitTimer: 0.02,
    });
    engine.step(0.04, IDLE_INPUT);
    expect(engine.state.enemyBullets.length).toBe(4);
    expect(engine.state.enemyBullets.every((b) => b.shape === 'star')).toBe(true);

    // Prism Drone charges and creates an enemy mini-laser telegraph!
    engine.state.enemies.push({
      id: 602,
      kind: 'prism-drone',
      archetype: 'mini-laser',
      motionMode: 'grid-hover',
      x: 300,
      y: 180,
      startX: 300,
      startY: 180,
      homeX: 300,
      homeY: 180,
      orbitAngle: 0,
      orbitRadius: 0,
      orbitCenterX: 300,
      orbitCenterY: 180,
      entryTimer: 1,
      entryDuration: 1,
      entryDelay: 0,
      vx: 0,
      vy: 0,
      radius: 26,
      hp: 4,
      maxHp: 4,
      age: 0,
      phase: 0,
      diveState: 'none',
      diveTimer: 0,
      diveTargetX: 300,
      shoots: true,
      fireCooldown: 0.01,
      fireInterval: 2.2,
      bulletSpeed: 220,
      chargeTimer: 0,
      burstRemaining: 0,
      burstDelay: 0,
      attackFlash: 0,
      hitFlash: 0,
    });
    let sawWarn = false;
    for (let i = 0; i < 20; i++) {
      const evs = engine.step(0.03, IDLE_INPUT);
      if (evs.some((e) => e.type === 'boss_laser_warn')) sawWarn = true;
    }
    expect(sawWarn).toBe(true);
    expect(engine.state.laserBeams.some((l) => l.owner === 'enemy')).toBe(true);
  });

  it('uses 5 Hearts with Soft Retry in normal mode and Endless Hearts in Toddler Mode', () => {
    const normal = new StarPopEngine(
      1,
      getShipById('star-rocket'),
      getShotStyleById('starlight'),
      0.72,
      false
    );
    let sawRetry = false;
    for (let hit = 0; hit < 5; hit++) {
      normal.state.player.invulnTimer = 0;
      normal.state.enemyBullets.push({
        id: 900 + hit,
        x: normal.state.player.x,
        y: normal.state.player.y,
        vx: 0,
        vy: 150,
        radius: 12,
        color: '#FF5D8F',
        ringColor: '#D90429',
        shape: 'orb',
        age: 0,
        grazed: false,
      });
      const evs = normal.step(0.016, IDLE_INPUT);
      if (evs.some((e) => e.type === 'stage_retry')) sawRetry = true;
    }
    expect(normal.state.hearts).toBe(0);
    expect(normal.state.stagePhase).toBe('retry');
    expect(sawRetry).toBe(true);

    const toddler = new StarPopEngine(
      1,
      getShipById('star-rocket'),
      getShotStyleById('starlight'),
      0.72,
      true
    );
    toddler.state.player.invulnTimer = 0;
    toddler.state.enemyBullets.push({
      id: 950,
      x: toddler.state.player.x,
      y: toddler.state.player.y,
      vx: 0,
      vy: 150,
      radius: 12,
      color: '#FF5D8F',
      ringColor: '#D90429',
      shape: 'orb',
      age: 0,
      grazed: false,
    });
    toddler.step(0.016, IDLE_INPUT);
    expect(toddler.state.hearts).toBe(5);
    expect(toddler.state.stagePhase).toBe('waves');
  });

  it('summons Stage 20 Grand Final Boss Empress Nova with multi-directional patterns, twin lasers, Phase 2, and victory clear', () => {
    const engine = new StarPopEngine(20, getShipById('galaxy-phoenix'), getShotStyleById('rainbow'));
    engine.state.waveIndex = engine.state.stage.waves.length;
    engine.state.enemies = [];

    const enterEvents = engine.step(0.016, IDLE_INPUT);
    expect(enterEvents.some((e) => e.type === 'boss_enter' && e.isGiant)).toBe(true);
    const boss = engine.state.boss!;
    expect(boss.def.kind).toBe('empress-nova');
    boss.entering = false;
    boss.y = boss.targetY;

    let sawLaserWarn = false;
    let sawLaserFire = false;
    let sawMultiBullets = false;
    for (let i = 0; i < 320; i++) {
      engine.state.player.invulnTimer = 2;
      const evs = engine.step(0.04, IDLE_INPUT);
      if (evs.some((e) => e.type === 'boss_laser_warn')) sawLaserWarn = true;
      if (evs.some((e) => e.type === 'boss_laser_fire')) sawLaserFire = true;
      if (engine.state.enemyBullets.length >= 8) sawMultiBullets = true;
    }
    expect(sawMultiBullets).toBe(true);
    expect(sawLaserWarn).toBe(true);
    expect(sawLaserFire).toBe(true);

    boss.hp = Math.floor(boss.maxHp * 0.4);
    const p2Events = engine.step(0.016, IDLE_INPUT);
    expect(p2Events.some((e) => e.type === 'boss_phase2')).toBe(true);

    boss.hp = 1;
    engine.state.playerBullets.push({
      id: 888,
      kind: 'rainbow',
      x: boss.x,
      y: boss.y,
      baseX: boss.x,
      vx: 0,
      vy: -500,
      age: 0,
      wavePhase: 0,
      waveAmp: 0,
      radius: 12,
      damage: 2,
      pierceLeft: 0,
      splashRadius: 0,
      homingTurnRate: 0,
      colorIndex: 0,
    });
    const popEvents = engine.step(0.016, IDLE_INPUT);
    expect(popEvents.some((e) => e.type === 'boss_pop')).toBe(true);

    let cleared = false;
    for (let i = 0; i < 80; i++) {
      const evs = engine.step(0.04, IDLE_INPUT);
      if (evs.some((e) => e.type === 'stage_clear')) {
        cleared = true;
        break;
      }
    }
    expect(cleared).toBe(true);
    expect(engine.state.starsEarned).toBeGreaterThanOrEqual(1);
  });
});
