import type { ProfileId } from '../../core/types';

export type IceBonkArenaId =
  | 'toybox-stadium'
  | 'pinewood-pond'
  | 'candy-carnival'
  | 'polar-igloo'
  | 'starlight-dome';

export type IceBonkAmbienceId = 'sunny' | 'sunset' | 'aurora' | 'snowy';

export type IceBonkSkaterId =
  | 'pip'
  | 'bibi'
  | 'foxy'
  | 'bubu'
  | 'koko'
  | 'mimi'
  | 'pogo'
  | 'robo'
  | 'yeti'
  | 'rexy';

export type IceBonkGoalieId = 'wally' | 'frosty' | 'ollie' | 'santa' | 'tux' | 'bobo';

export type IceBonkMode = 'quick-1p' | 'cup-1p' | 'versus-2p' | 'cpu-demo';

export type IceBonkTeamController = '1p' | '2p' | 'cpu';

export type IceBonkRule = 'classic' | 'bonk-battle';

export type IceBonkDifficulty = 'easy' | 'normal' | 'pro';

export type IceBonkDuration = 60 | 90 | 120;

/** 0 = Blue (Left / Bottom in 2P Portrait), 1 = Red (Right / Top in 2P Portrait) */
export type IceBonkTeam = 0 | 1;

export type IceBonkPowerUpKind = 'rocket' | 'jumbo' | 'freeze' | 'turbo';

export type IceBonkPhase = 'countdown' | 'playing' | 'goal' | 'overtime' | 'finished';

export type IceBonkCameraMode = 'fans-1p' | 'topdown-2p';

/**
 * Shared physics and 3D world geometry contract (1 unit = 1 meter).
 * Both engine.ts and 3D renderers read these constants so visuals never drift from hitboxes.
 */
export const RINK_HALF_W = 10.0;
export const RINK_HALF_H = 6.0;
export const RINK_CORNER_R = 2.35;
export const GOAL_HALF_WIDTH = 2.2;
export const GOAL_DEPTH = 1.25;
export const CREASE_RADIUS = 2.35;
export const SKATER_RADIUS = 0.56;
export const GOALIE_BASE_RADIUS = 0.5;
export const PUCK_BASE_RADIUS = 0.28;
export const PUCK_JUMBO_MULT = 1.72;
export const POWERUP_RADIUS = 0.58;
export const MAX_CHARGE_TIME = 0.78;
export const MAX_BONK_CHARGE_TIME = 0.8;
export const BONK_BATTLE_MAX_SHIELDS = 5;
export const BONK_BATTLE_TARGET_STARS = 3;
export const MAX_ICE_BONK_STARS = 24;

export interface IceBonkPlayerInput {
  /** Normalized movement vector in rink space: +X is right, +Z is down (toward near boards). */
  moveX: number;
  moveZ: number;
  actionDown: boolean;
  actionJustPressed: boolean;
  actionJustReleased: boolean;
  /** Optional world-space drag target for 1-Finger Kids Assist. */
  assistTargetX?: number;
  assistTargetZ?: number;
  assistActive?: boolean;
}

export interface IceBonkSkaterState {
  team: IceBonkTeam;
  id: IceBonkSkaterId;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hasPuck: boolean;
  charging: boolean;
  chargeTime: number;
  chargeRatio: number;
  aimAngle: number;
  bonkCharging: boolean;
  bonkChargeTime: number;
  bonkChargeRatio: number;
  bonkAimAngle: number;
  dashTimer: number;
  dashCooldown: number;
  dashPower: number;
  dashHit: boolean;
  whiffTimer: number;
  dizzyTimer: number;
  heavyKnockdown: boolean;
  invulnTimer: number;
  sitDownTimer: number;
  shields: number;
  maxShields: number;
  turboTimer: number;
  rocketReady: boolean;
  onFire: boolean;
  consecutiveGoals: number;
  stridePhase: number;
  squash: number;
  celebrateHop: number;
}

export interface IceBonkGoalieState {
  team: IceBonkTeam;
  id: IceBonkGoalieId;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  radius: number;
  frozenTimer: number;
  saveFlashTimer: number;
  hopPhase: number;
}

export interface IceBonkPuckState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  spin: number;
  radius: number;
  ownerTeam: IceBonkTeam | null;
  lastTouchTeam: IceBonkTeam | null;
  pickupCooldown: number;
  isFire: boolean;
  isRocket: boolean;
  jumboTimer: number;
  speed: number;
}

export interface IceBonkPowerUpState {
  active: boolean;
  kind: IceBonkPowerUpKind;
  x: number;
  z: number;
  bobPhase: number;
  ttl: number;
  nextSpawnTimer: number;
}

export type IceBonkEvent =
  | {
      type: 'skate_carve';
      team: IceBonkTeam;
      x: number;
      z: number;
      angle: number;
      intensity: number;
    }
  | {
      type: 'stick_clack';
      team: IceBonkTeam;
      power: number;
      isRocket: boolean;
      x: number;
      z: number;
    }
  | {
      type: 'charge_start';
      team: IceBonkTeam;
    }
  | {
      type: 'charge_max';
      team: IceBonkTeam;
      kind: 'shot' | 'bonk';
    }
  | {
      type: 'bonk';
      attacker: IceBonkTeam;
      victim: IceBonkTeam;
      x: number;
      z: number;
      power: number;
      severity: 'light' | 'heavy';
      shieldBroken: boolean;
    }
  | {
      type: 'board_hit';
      x: number;
      z: number;
      intensity: number;
    }
  | {
      type: 'post_ding';
      x: number;
      z: number;
      intensity: number;
    }
  | {
      type: 'goalie_save';
      team: IceBonkTeam;
      x: number;
      z: number;
      power: number;
    }
  | {
      type: 'goal';
      scoringTeam: IceBonkTeam;
      ownGoal: boolean;
      onFire: boolean;
      x: number;
      z: number;
    }
  | {
      type: 'powerup_spawn';
      kind: IceBonkPowerUpKind;
      x: number;
      z: number;
    }
  | {
      type: 'powerup_pickup';
      team: IceBonkTeam;
      kind: IceBonkPowerUpKind;
      x: number;
      z: number;
    }
  | {
      type: 'countdown_tick';
      value: number;
    }
  | {
      type: 'overtime_start';
    }
  | {
      type: 'match_end';
      winner: IceBonkTeam;
    };

export interface IceBonkMatchConfig {
  mode: IceBonkMode;
  rule: IceBonkRule;
  arenaId: IceBonkArenaId;
  ambienceId: IceBonkAmbienceId;
  difficulty: IceBonkDifficulty;
  durationSec: IceBonkDuration;
  powerUpsEnabled: boolean;
  kidsAssist: boolean;
  cupRound?: number;
  p1Skater: IceBonkSkaterId;
  p1Goalie: IceBonkGoalieId;
  p2Skater: IceBonkSkaterId;
  p2Goalie: IceBonkGoalieId;
}

export interface IceBonkMatchStats {
  goalsP1: number;
  goalsP2: number;
  bonksP1: number;
  bonksP2: number;
  savesP1: number;
  savesP2: number;
  powerUpsP1: number;
  powerUpsP2: number;
  bestStreakP1: number;
}

export interface IceBonkState {
  config: IceBonkMatchConfig;
  phase: IceBonkPhase;
  phaseTimer: number;
  countdownLastTick: number;
  timeRemaining: number;
  elapsed: number;
  isOvertime: boolean;
  scores: [number, number];
  bonkStars: [number, number];
  skaters: [IceBonkSkaterState, IceBonkSkaterState];
  goalies: [IceBonkGoalieState, IceBonkGoalieState];
  puck: IceBonkPuckState;
  powerUp: IceBonkPowerUpState;
  lastScoringTeam: IceBonkTeam | null;
  winner: IceBonkTeam | null;
  stats: IceBonkMatchStats;
  events: IceBonkEvent[];
}

export interface IceBonkSkaterDef {
  id: IceBonkSkaterId;
  name: string;
  tagline: string;
  species: 'chibi' | 'fox' | 'bunny' | 'bear' | 'cat' | 'penguin' | 'robot' | 'yeti' | 'dino';
  /** 1..5 display bars */
  speedBar: number;
  shotBar: number;
  bonkBar: number;
  /** Physical multipliers derived from bars */
  maxSpeed: number;
  accel: number;
  shotPower: number;
  bonkForce: number;
  weight: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  unlockCupRound: number;
  unlockStars: number;
}

export interface IceBonkGoalieDef {
  id: IceBonkGoalieId;
  name: string;
  tagline: string;
  species: 'walrus' | 'snowman' | 'octopus' | 'santa' | 'knight' | 'panda';
  widthMult: number;
  reflexSpeed: number;
  reboundSoftness: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  unlockCupRound: number;
  unlockStars: number;
}

export interface IceBonkArenaDef {
  id: IceBonkArenaId;
  name: string;
  iceTextureFile: string;
  boardColor: string;
  trimColor: string;
  floorAccent: string;
  cupRound: number;
}

export interface IceBonkAmbienceDef {
  id: IceBonkAmbienceId;
  name: string;
  skyTextureFile: string;
  fogHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  dirHex: string;
  dirIntensity: number;
  fillHex: string;
  fillIntensity: number;
  hasSnowfall: boolean;
  hasAurora: boolean;
  hasLanternGlow: boolean;
}

export interface IceBonkCupRoundDef {
  round: number;
  arenaId: IceBonkArenaId;
  ambienceId: IceBonkAmbienceId;
  rivalSkater: IceBonkSkaterId;
  rivalGoalie: IceBonkGoalieId;
  difficulty: IceBonkDifficulty;
  title: string;
  isBoss: boolean;
}

export interface IceBonkMenuCallbacks {
  container: HTMLElement;
  profileId: ProfileId;
  onStartMatch: (config: IceBonkMatchConfig) => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}
