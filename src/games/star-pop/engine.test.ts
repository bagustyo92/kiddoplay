import { describe, expect, it, vi } from 'vitest';
import { StarPopEngine } from './engine';
import { getShipById, getShotStyleById, STAR_POP_SHIPS, STAR_POP_SHOTS } from './hangar';
import { SHOT_LABEL, shotIconSvg } from './icons';
import { STAR_POP_LEVELS, STAR_POP_WORLDS, TOTAL_STAR_POP_LEVELS } from './levels';
import type { ShotStyleId } from './types';

const IDLE_INPUT = { active: false, targetX: 0, targetY: 0 };

describe('StarPopEngine 2.0', () => {
  it('defines 20 stages across 5 worlds with 10 ships, 7 shots, packed multi-wave stages, and a boss on every stage', () => {
    expect(STAR_POP_WORLDS.length).toBe(5);
    expect(TOTAL_STAR_POP_LEVELS).toBe(20);
    expect(STAR_POP_SHIPS.length).toBe(10);
    expect(STAR_POP_SHOTS.length).toBe(7);
    expect(STAR_POP_SHOTS.map((s) => s.id)).toEqual([
      'starlight',
      'bubble',
      'rainbow',
      'heart',
      'lightning',
      'boomerang',
      'firework',
    ]);
    expect(SHOT_LABEL.lightning).toBe('Chain');
    expect(SHOT_LABEL.boomerang).toBe('Boomerang');
    expect(SHOT_LABEL.firework).toBe('Firework');
    for (const id of ['lightning', 'boomerang', 'firework'] as const) {
      const svg = shotIconSvg(id);
      expect(svg).toContain('<svg');
      expect(svg).toContain('stroke=');
    }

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

  it('upgrades weapon level on ANY weapon capsule up to Lv 5 SUPER, preserves level on hit, and activates Star Fever Overdrive', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    expect(engine.state.player.weaponLevel).toBe(1);
    // Wave 1 no longer hardcodes a guaranteed weapon capsule in static level data
    expect(engine.state.stage.waves[0].guaranteedPowerUp).toBeUndefined();

    // Pick up a DIFFERENT weapon type -> switches weapon AND levels up to Lv 2!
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
    expect(engine.state.player.weaponLevel).toBe(2);

    // Upgrade all the way to Lv 5 SUPER across mixed weapon capsules!
    for (let i = 0; i < 3; i++) {
      engine.state.pickups.push({
        id: 902 + i,
        kind: 'weapon',
        weaponType: i === 2 ? 'starlight' : 'rainbow',
        x: engine.state.player.x,
        y: engine.state.player.y,
        vx: 0,
        vy: 0,
        radius: 26,
        value: 80,
        age: 0,
      });
      engine.step(0.016, IDLE_INPUT);
    }
    expect(engine.state.player.weaponLevel).toBe(5);
    expect(engine.state.player.weaponType).toBe('starlight');

    // Lv 5 SUPER Starlight fires 7 golden stars per volley!
    engine.state.playerBullets = [];
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.02, IDLE_INPUT);
    expect(engine.state.playerBullets.length).toBeGreaterThanOrEqual(7);

    // Taking a hit preserves weaponLevel (never downgrades!)
    engine.state.player.invulnTimer = 0;
    engine.state.enemyBullets.push({
      id: 920,
      x: engine.state.player.x,
      y: engine.state.player.y,
      vx: 0,
      vy: 120,
      radius: 12,
      color: '#FF5D8F',
      ringColor: '#D90429',
      shape: 'orb',
      age: 0,
      grazed: false,
    });
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.player.weaponLevel).toBe(5);

    // Picking up another weapon capsule at Lv 5 boosts Fever Charge and triggers Star Fever Overdrive!
    engine.state.feverCharge = 80;
    engine.state.pickups.push({
      id: 930,
      kind: 'weapon',
      weaponType: 'starlight',
      x: engine.state.player.x,
      y: engine.state.player.y,
      vx: 0,
      vy: 0,
      radius: 26,
      value: 80,
      age: 0,
    });
    const feverEvents = engine.step(0.016, IDLE_INPUT);
    expect(feverEvents.some((e) => e.type === 'fever_start')).toBe(true);
    expect(engine.state.feverTimer).toBeGreaterThan(4.5);

    // During Star Fever, twin homing mini-missiles launch automatically!
    engine.state.playerBullets = [];
    for (let i = 0; i < 16; i++) {
      engine.step(0.03, IDLE_INPUT);
    }
    expect(engine.state.playerBullets.some((b) => b.isFeverShot)).toBe(true);
  });

  it('uses kid-friendly balanced enemy/boss durability and compressed Hangar unlock milestones', () => {
    const stage1 = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    for (let i = 0; i < 10; i++) {
      stage1.step(0.03, IDLE_INPUT);
    }
    expect(stage1.state.enemies.every((e) => e.maxHp >= 3 && e.maxHp <= 8)).toBe(true);
    expect(stage1.state.stage.boss.maxHp).toBeGreaterThanOrEqual(90);
    expect(stage1.state.stage.boss.maxHp).toBeLessThanOrEqual(110);

    const stage20 = new StarPopEngine(20, getShipById('star-rocket'), getShotStyleById('starlight'));
    expect(stage20.state.stage.boss.maxHp).toBeGreaterThanOrEqual(370);
    expect(stage20.state.stage.boss.maxHp).toBeLessThanOrEqual(410);

    // Compressed Hangar unlock progression (ships 0..28, shots 0..8)
    expect(STAR_POP_SHIPS[STAR_POP_SHIPS.length - 1].unlockAtStars).toBeLessThanOrEqual(30);
    expect(STAR_POP_SHOTS.map((s) => s.unlockAtStars)).toEqual([0, 1, 2, 3, 4, 6, 8]);
    expect(STAR_POP_SHOTS[STAR_POP_SHOTS.length - 1].unlockAtStars).toBeLessThanOrEqual(8);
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

  it('keeps all 4 existing weapon mechanics and damage unchanged', () => {
    const fireOnce = (styleId: ShotStyleId, level: number) => {
      const eng = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById(styleId));
      eng.state.player.weaponLevel = level;
      eng.state.player.fireCooldown = 0.001;
      eng.state.playerBullets = [];
      eng.step(0.016, IDLE_INPUT);
      return eng.state.playerBullets;
    };

    const star1 = fireOnce('starlight', 1);
    expect(star1).toHaveLength(1);
    expect(star1[0].damage).toBeCloseTo(1.05, 3);
    expect(star1[0].vy).toBeCloseTo(-810, 1);
    expect(fireOnce('starlight', 5)).toHaveLength(7);

    const bubble1 = fireOnce('bubble', 1);
    expect(bubble1).toHaveLength(1);
    expect(bubble1[0].damage).toBeCloseTo(1.3, 3);
    expect(bubble1[0].splashRadius).toBe(52);
    expect(bubble1[0].waveAmp).toBe(21);

    const rainbow1 = fireOnce('rainbow', 1);
    expect(rainbow1).toHaveLength(1);
    expect(rainbow1[0].damage).toBeCloseTo(0.92, 3);
    expect(rainbow1[0].pierceLeft).toBe(1);
    expect(rainbow1[0].vy).toBeCloseTo(-1050, 1);

    const heart1 = fireOnce('heart', 1);
    expect(heart1).toHaveLength(1);
    expect(heart1[0].damage).toBeCloseTo(1.28, 3);
    expect(heart1[0].homingTurnRate).toBeCloseTo(5.75, 2);
    expect(fireOnce('heart', 5)).toHaveLength(7);
  });

  it('chains lightning bolts across nearby enemies, sparks on bosses, and fades lightning arcs', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('lightning'));
    engine.state.waveDelayTimer = 99;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(1);
    expect(engine.state.playerBullets[0].chainJumps).toBe(1);

    // Lv 5 SUPER fires 3 bolts with 4 chain jumps
    engine.state.playerBullets = [];
    engine.state.player.weaponLevel = 5;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(3);
    expect(engine.state.playerBullets.every((b) => b.chainJumps === 4)).toBe(true);

    // Chain hits across 2 close enemies, skips 1 far enemy (>210px)
    const makeEnemy = (id: number, x: number, y: number, hp: number) => ({
      id,
      kind: 'balloon-cloud' as const,
      archetype: 'none' as const,
      motionMode: 'grid-hover' as const,
      x,
      y,
      startX: x,
      startY: y,
      homeX: x,
      homeY: y,
      orbitAngle: 0,
      orbitRadius: 0,
      orbitCenterX: x,
      orbitCenterY: y,
      entryTimer: 1,
      entryDuration: 1,
      entryDelay: 0,
      vx: 0,
      vy: 0,
      radius: 26,
      hp,
      maxHp: hp,
      age: 0,
      phase: 0,
      diveState: 'none' as const,
      diveTimer: 0,
      diveTargetX: x,
      shoots: false,
      fireCooldown: 99,
      fireInterval: 99,
      bulletSpeed: 160,
      chargeTimer: 0,
      burstRemaining: 0,
      burstDelay: 0,
      attackFlash: 0,
      hitFlash: 0,
    });

    engine.state.enemies = [
      makeEnemy(10, 300, 300, 10),
      makeEnemy(11, 420, 300, 10), // 120px away -> chained
      makeEnemy(12, 540, 300, 0.5), // 120px from #11 -> chained and popped!
      makeEnemy(13, 600, 620, 10), // >210px away -> untouched
    ];
    engine.state.playerBullets = [
      {
        id: 500,
        kind: 'lightning',
        x: 300,
        y: 300,
        baseX: 300,
        vx: 0,
        vy: -960,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 11,
        damage: 2,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        chainJumps: 3,
        chainRange: 210,
      },
    ];
    engine.state.player.fireCooldown = 10;
    engine.step(0.016, IDLE_INPUT);

    expect(engine.state.lightningArcs.length).toBe(2);
    expect(engine.state.enemies.find((e) => e.id === 10)?.hp).toBeCloseTo(8, 2);
    expect(engine.state.enemies.find((e) => e.id === 11)?.hp).toBeCloseTo(8.7, 2);
    expect(engine.state.enemies.find((e) => e.id === 12)).toBeUndefined();
    expect(engine.state.enemies.find((e) => e.id === 13)?.hp).toBe(10);

    // Arcs fade out after ~0.22s
    for (let i = 0; i < 12; i++) engine.step(0.025, IDLE_INPUT);
    expect(engine.state.lightningArcs).toHaveLength(0);

    // Against boss with no nearby adds, creates visual spark arcs and bonus zap damage
    engine.state.enemies = [];
    engine.state.waveIndex = engine.state.stage.waves.length;
    engine.step(0.016, IDLE_INPUT);
    const boss = engine.state.boss!;
    boss.entering = false;
    boss.y = boss.targetY;
    const hpBefore = boss.hp;
    engine.state.playerBullets = [
      {
        id: 501,
        kind: 'lightning',
        x: boss.x,
        y: boss.y,
        baseX: boss.x,
        vx: 0,
        vy: -960,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 11,
        damage: 2,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        chainJumps: 2,
        chainRange: 240,
      },
    ];
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.lightningArcs.length).toBeGreaterThanOrEqual(1);
    expect(boss.hp).toBeLessThan(hpBefore - 2);
  });

  it('launches curved spinning moon boomerangs that sweep outward/inward and pierce multiple enemies', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('boomerang'));
    engine.state.waveDelayTimer = 99;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(1);
    expect(engine.state.playerBullets[0].pierceLeft).toBe(2);

    // Lv 5 SUPER fires 5 boomerangs with pierceLeft 4
    engine.state.playerBullets = [];
    engine.state.player.weaponLevel = 5;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(5);
    expect(engine.state.playerBullets.every((b) => b.pierceLeft === 4)).toBe(true);

    // Track single boomerang curve: sweeps outward horizontally, slows vertically near apex, then returns inward
    engine.state.player.fireCooldown = 99;
    const baseX = engine.state.player.x;
    engine.state.playerBullets = [
      {
        id: 610,
        kind: 'boomerang',
        x: baseX,
        y: 800,
        baseX,
        vx: 240,
        vy: -840,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 12,
        damage: 1,
        pierceLeft: 2,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        boomerangArc: 130,
        boomerangInitialVy: -840,
        spinSpeed: 14,
      },
    ];
    let maxOffset = 0;
    for (let i = 0; i < 18; i++) {
      engine.step(0.03, IDLE_INPUT);
      const b = engine.state.playerBullets[0];
      maxOffset = Math.max(maxOffset, Math.abs(b.x - baseX));
    }
    expect(maxOffset).toBeGreaterThan(100);
    const afterOutward = engine.state.playerBullets[0];
    expect(afterOutward.vy).toBeGreaterThan(-840);

    for (let i = 0; i < 22; i++) engine.step(0.03, IDLE_INPUT);
    const returning = engine.state.playerBullets[0];
    expect(Math.abs(returning.x - baseX)).toBeLessThan(maxOffset * 0.65);

    // Pierces through two stacked enemies in one pass without consuming early
    engine.state.elapsed = 0;
    engine.state.playerBullets = [
      {
        id: 611,
        kind: 'boomerang',
        x: 300,
        y: 320,
        baseX: 300,
        vx: 0,
        vy: -500,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 13,
        damage: 1,
        pierceLeft: 2,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
      },
    ];
    engine.state.enemies = [
      {
        id: 30,
        kind: 'balloon-cloud',
        archetype: 'none',
        motionMode: 'grid-hover',
        x: 300,
        y: 315,
        startX: 300,
        startY: 315,
        homeX: 300,
        homeY: 315,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: 300,
        orbitCenterY: 315,
        entryTimer: 1,
        entryDuration: 1,
        entryDelay: 0,
        vx: 0,
        vy: 0,
        radius: 26,
        hp: 5,
        maxHp: 5,
        age: 0,
        phase: 0,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: 300,
        shoots: false,
        fireCooldown: 99,
        fireInterval: 99,
        bulletSpeed: 160,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
      },
      {
        id: 31,
        kind: 'balloon-cloud',
        archetype: 'none',
        motionMode: 'grid-hover',
        x: 300,
        y: 315,
        startX: 300,
        startY: 315,
        homeX: 300,
        homeY: 315,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: 300,
        orbitCenterY: 315,
        entryTimer: 1,
        entryDuration: 1,
        entryDelay: 0,
        vx: 0,
        vy: 0,
        radius: 26,
        hp: 5,
        maxHp: 5,
        age: 0,
        phase: 0,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: 300,
        shoots: false,
        fireCooldown: 99,
        fireInterval: 99,
        bulletSpeed: 160,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
      },
    ];
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.enemies[0].hp).toBe(4);
    expect(engine.state.enemies[1].hp).toBe(4);
    expect(engine.state.playerBullets).toHaveLength(1);
    expect(engine.state.playerBullets[0].pierceLeft).toBe(0);
  });

  it('detonates firework rockets on hit or fuse/altitude into radiating shrapnel fragments', () => {
    const engine = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('firework'));
    engine.state.waveDelayTimer = 99;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(1);
    expect(engine.state.playerBullets[0].fireworkShrapnel).toBe(4);

    // Lv 5 SUPER fires 3 rockets with 8 shrapnel each
    engine.state.playerBullets = [];
    engine.state.player.weaponLevel = 5;
    engine.state.player.fireCooldown = 0.001;
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(3);
    expect(engine.state.playerBullets.every((b) => b.fireworkShrapnel === 8)).toBe(true);

    // Direct hit on enemy spawns confetti ring + 6 radiating shrapnel projectiles
    engine.state.player.fireCooldown = 99;
    engine.state.enemies = [
      {
        id: 40,
        kind: 'balloon-cloud',
        archetype: 'none',
        motionMode: 'grid-hover',
        x: 300,
        y: 350,
        startX: 300,
        startY: 350,
        homeX: 300,
        homeY: 350,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: 300,
        orbitCenterY: 350,
        entryTimer: 1,
        entryDuration: 1,
        entryDelay: 0,
        vx: 0,
        vy: 0,
        radius: 26,
        hp: 10,
        maxHp: 10,
        age: 0,
        phase: 0,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: 300,
        shoots: false,
        fireCooldown: 99,
        fireInterval: 99,
        bulletSpeed: 160,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
      },
      {
        id: 41,
        kind: 'balloon-cloud',
        archetype: 'none',
        motionMode: 'grid-hover',
        x: 380,
        y: 350,
        startX: 380,
        startY: 350,
        homeX: 380,
        homeY: 350,
        orbitAngle: 0,
        orbitRadius: 0,
        orbitCenterX: 380,
        orbitCenterY: 350,
        entryTimer: 1,
        entryDuration: 1,
        entryDelay: 0,
        vx: 0,
        vy: 0,
        radius: 26,
        hp: 10,
        maxHp: 10,
        age: 0,
        phase: 0,
        diveState: 'none',
        diveTimer: 0,
        diveTargetX: 380,
        shoots: false,
        fireCooldown: 99,
        fireInterval: 99,
        bulletSpeed: 160,
        chargeTimer: 0,
        burstRemaining: 0,
        burstDelay: 0,
        attackFlash: 0,
        hitFlash: 0,
      },
    ];
    engine.state.playerBullets = [
      {
        id: 700,
        kind: 'firework',
        x: 300,
        y: 350,
        baseX: 300,
        vx: 0,
        vy: -690,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 11,
        damage: 1.5,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        fuseTimer: 0.7,
        fireworkShrapnel: 6,
      },
    ];
    engine.step(0.016, IDLE_INPUT);
    expect(engine.state.enemies[0].hp).toBeCloseTo(8.5, 2);
    expect(engine.state.playerBullets).toHaveLength(6);
    expect(engine.state.playerBullets.every((b) => b.isShrapnel)).toBe(true);
    expect(engine.state.particles.some((p) => p.shape === 'ring')).toBe(true);

    // Fuse airburst works too, and shrapnel expires cleanly without recursively detonating
    engine.state.enemies = [];
    engine.state.playerBullets = [
      {
        id: 701,
        kind: 'firework',
        x: 320,
        y: 420,
        baseX: 320,
        vx: 0,
        vy: -690,
        age: 0,
        wavePhase: 0,
        waveAmp: 0,
        radius: 11,
        damage: 1.2,
        pierceLeft: 0,
        splashRadius: 0,
        homingTurnRate: 0,
        colorIndex: 0,
        fuseTimer: 0.01,
        fireworkShrapnel: 5,
      },
    ];
    engine.step(0.02, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(5);
    expect(engine.state.playerBullets.every((b) => b.isShrapnel)).toBe(true);

    for (let i = 0; i < 25; i++) engine.step(0.025, IDLE_INPUT);
    expect(engine.state.playerBullets).toHaveLength(0);
  });

  it('randomizes carrier placement, entry patterns, carousel/figure-8 directions, and wave 1 drop plan', () => {
    const carrierIndices = new Set<number>();
    const wave1HasCarrier = new Set<boolean>();
    const entrySignatures = new Set<string>();
    const carouselCarrierRoles = new Set<string>();
    const carouselDirs = new Set<number>();
    const fig8Dirs = new Set<number>();
    const crossLeadSides = new Set<boolean>();
    const pinataWaves = new Set<number>();
    const pinataHomeXs = new Set<number>();

    for (let run = 0; run < 40; run++) {
      // Natural Wave 1 drop plan randomness
      const natural = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
      for (let i = 0; i < 10; i++) natural.step(0.03, IDLE_INPUT);
      wave1HasCarrier.add(natural.state.enemies.some((e) => Boolean(e.dropPowerUp)));
      entrySignatures.add(
        natural.state.enemies
          .slice(0, 6)
          .map((e) => `${Math.sign(e.startX)}:${e.startY < 0 ? 'T' : 'S'}`)
          .join(',')
      );

      // Forced carrier on twin-flank-grid to inspect slot distribution
      const forced = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
      (forced.state.stage.waves[0] as { guaranteedPowerUp?: string }).guaranteedPowerUp = 'weapon';
      for (let i = 0; i < 10; i++) forced.step(0.03, IDLE_INPUT);
      const idx = forced.state.enemies.findIndex((e) => Boolean(e.dropPowerUp));
      if (idx >= 0) carrierIndices.add(idx);
      delete (forced.state.stage.waves[0] as { guaranteedPowerUp?: string }).guaranteedPowerUp;

      // Captain-escort / carousel randomness (Stage 2 wave index 3)
      const stage2 = new StarPopEngine(2, getShipById('star-rocket'), getShotStyleById('starlight'));
      stage2.state.waveIndex = 3;
      (stage2.state.stage.waves[3] as { guaranteedPowerUp?: string }).guaranteedPowerUp = 'shield';
      stage2.state.waveDelayTimer = 0.01;
      stage2.step(0.02, IDLE_INPUT);
      const cCarrier = stage2.state.enemies.find((e) => Boolean(e.dropPowerUp));
      if (cCarrier) carouselCarrierRoles.add(cCarrier.isCaptain ? 'captain' : 'escort');
      const escort = stage2.state.enemies.find((e) => e.motionMode === 'carousel');
      if (escort?.orbitDir) carouselDirs.add(escort.orbitDir);
      delete (stage2.state.stage.waves[3] as { guaranteedPowerUp?: string }).guaranteedPowerUp;

      // Figure-8 direction (Stage 2 wave index 1)
      const fig = new StarPopEngine(2, getShipById('star-rocket'), getShotStyleById('starlight'));
      fig.state.waveIndex = 1;
      fig.state.waveDelayTimer = 0.01;
      fig.step(0.02, IDLE_INPUT);
      const fEnemy = fig.state.enemies.find((e) => e.motionMode === 'figure-8');
      if (fEnemy?.orbitDir) fig8Dirs.add(fEnemy.orbitDir);

      // Cross-sweep lead side (Stage 1 wave index 1)
      const cross = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
      cross.state.waveIndex = 1;
      cross.state.waveDelayTimer = 0.01;
      cross.step(0.02, IDLE_INPUT);
      if (cross.state.enemies[0]) crossLeadSides.add(cross.state.enemies[0].startX < 0);

      // Bonus Piñata wave & horizontal X randomness
      const pin = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
      for (let w = 0; w < pin.state.stage.waves.length; w++) {
        pin.state.enemies = [];
        pin.state.waveDelayTimer = 0.01;
        pin.step(0.02, IDLE_INPUT);
        const pi = pin.state.enemies.find((e) => e.kind === 'bonus-pinata');
        if (pi) {
          pinataWaves.add(w);
          pinataHomeXs.add(Math.round(pi.homeX / 30));
        }
      }
    }

    expect(carrierIndices.size).toBeGreaterThanOrEqual(4);
    expect(wave1HasCarrier.size).toBe(2); // sometimes present, sometimes absent
    expect(entrySignatures.size).toBeGreaterThanOrEqual(3);
    expect(carouselCarrierRoles.has('captain')).toBe(true);
    expect(carouselCarrierRoles.has('escort')).toBe(true);
    expect(carouselDirs.has(1) && carouselDirs.has(-1)).toBe(true);
    expect(fig8Dirs.has(1) && fig8Dirs.has(-1)).toBe(true);
    expect(crossLeadSides.has(true) && crossLeadSides.has(false)).toBe(true);
    expect(pinataWaves.size).toBeGreaterThanOrEqual(2);
    expect(pinataHomeXs.size).toBeGreaterThanOrEqual(3);
  });

  it('guarantees stage weapon/utility pity budget before boss, spawns sky capsules, and randomizes boss drops', () => {
    // Even if player clears waves without hitting any unmarked random drops, pity budget spawns >=2 weapon + >=1 utility pickups before Boss
    const pity = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    pity.state.player.fireCooldown = 999;
    let weaponPickupsSeen = 0;
    let utilityPickupsSeen = 0;
    const seenPickupIds = new Set<number>();

    for (let w = 0; w <= pity.state.stage.waves.length; w++) {
      pity.state.enemies = [];
      pity.state.waveDelayTimer = 0.01;
      pity.step(0.02, IDLE_INPUT);
      for (const pk of pity.state.pickups) {
        if (seenPickupIds.has(pk.id)) continue;
        seenPickupIds.add(pk.id);
        if (pk.kind === 'weapon') weaponPickupsSeen++;
        else if (pk.kind !== 'star') utilityPickupsSeen++;
      }
    }
    expect(pity.state.stagePhase).toBe('boss');
    expect(weaponPickupsSeen).toBeGreaterThanOrEqual(2);
    expect(utilityPickupsSeen).toBeGreaterThanOrEqual(1);

    // Free-floating sky capsules spawn gently from top during 'waves' phase (max 2)
    const sky = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
    sky.state.player.fireCooldown = 999;
    sky.state.waveDelayTimer = 999;
    const skyYs: number[] = [];
    const skyXs: number[] = [];
    let skyCount = 0;
    const seenSky = new Set<number>();
    for (let i = 0; i < 800; i++) {
      sky.step(0.04, IDLE_INPUT);
      for (const pk of sky.state.pickups) {
        if (pk.kind !== 'star' && !seenSky.has(pk.id)) {
          seenSky.add(pk.id);
          skyCount++;
          skyYs.push(pk.y);
          skyXs.push(pk.x);
        }
      }
    }
    expect(skyCount).toBe(2);
    expect(skyYs.every((y) => y < 0)).toBe(true);
    expect(skyXs.every((x) => x >= 44 && x <= sky.state.arenaWidth - 44)).toBe(true);

    // Boss helper drops use jittered cooldown (8.5..15s) and can pick from all 7 weapons randomly
    const rngSpy = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      const bossEng = new StarPopEngine(1, getShipById('star-rocket'), getShotStyleById('starlight'));
      bossEng.state.waveIndex = bossEng.state.stage.waves.length;
      bossEng.state.enemies = [];
      bossEng.step(0.016, IDLE_INPUT);
      const boss = bossEng.state.boss!;
      expect(boss.dropHelperCooldown).toBeGreaterThanOrEqual(8.5);
      expect(boss.dropHelperCooldown).toBeLessThanOrEqual(15.01);
      boss.entering = false;
      boss.y = boss.targetY;
      boss.dropHelperCooldown = 0.01;
      rngSpy.mockReturnValue(0.95); // weapon path picks firework at index 6
      bossEng.state.player.weaponLevel = 1;
      bossEng.state.pickups = [];
      // Force weapon branch (<0.68) with fourth mock call picking firework (0.95)
      rngSpy
        .mockReturnValueOnce(0.5)
        .mockReturnValueOnce(0.5)
        .mockReturnValueOnce(0.1)
        .mockReturnValueOnce(0.95);
      bossEng.step(0.02, IDLE_INPUT);
      const drop = bossEng.state.pickups.find((p) => p.kind === 'weapon');
      expect(drop?.weaponType).toBe('firework');
    } finally {
      rngSpy.mockRestore();
    }
  });
});
