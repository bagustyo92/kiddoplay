import type { ProfileId, TinyTurboDifficulty } from '../../core/types';

/* ==========================================================================
 * RENDERER CONTRACT (implemented by renderer.ts in the next phase)
 *
 *   export class TinyTurboRenderer implements TurboRendererLike {
 *     constructor(canvas: HTMLCanvasElement, initialState: TurboRaceState, cosmetics: TurboRendererCosmetics)
 *   }
 *
 * - The play view owns the loop: `events = stepRace(state, dt, input)` then
 *   `renderer.render(state, dt, events)` every frame.
 * - Everything the renderer needs lives on `TurboRaceState` (all positions are
 *   track-space `(s, u, h)`; convert with `toWorld(state.track, s, u, h)` /
 *   `sampleTrackAt(state.track, s)` from engine.ts).
 * - Static geometry (road ribbon, guardrails, tunnels, ramps, boost pads) can be
 *   built once from `initialState.track` + `initialState.level`.
 * - Track coordinate conventions (see TurboTrackSample):
 *     forward(yaw) = (sin yaw, 0, cos yaw)  -> mesh.rotation.y = yaw for a +Z-forward model
 *     right        = (-cos yaw, 0, sin yaw)  (+u = driver's right)
 *     curvature > 0 = right-hand turn, bank > 0 = road tilts down to the right
 * ========================================================================== */

export interface TurboRendererCosmetics {
  carId: string;
  paintId: string;
  trailId: string;
  driverId: TurboDriverId;
}

export interface TurboRendererLike {
  render(state: TurboRaceState, dt: number, events: readonly TurboRaceEvent[]): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/* ---------------------------------- Drivers & Worlds ---------------------------------- */

/** Animal driver heads: the 3 sibling profiles + 3 extra AI-only animals. */
export type TurboDriverId = ProfileId | 'bear' | 'panda' | 'cat';

export type TurboWorldId = 'sunny' | 'beach' | 'candy' | 'neon';

export type TurboSceneryKind = 'hills' | 'beach' | 'candy' | 'neon';

export type TurboTunnelStyle = 'rainbow' | 'ocean' | 'candy' | 'neon';

export interface TurboWorldTheme {
  id: TurboWorldId;
  name: string;
  worldNumber: number;
  emoji: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  groundColor: string;
  groundAccent: string;
  roadColor: string;
  roadStripe: string;
  roadEdge: string;
  curbA: string;
  curbB: string;
  guardrailA: string;
  guardrailB: string;
  guardrailPost: string;
  boostPadColor: string;
  rampColor: string;
  rampStripe: string;
  tunnelStyle: TurboTunnelStyle;
  tunnelColors: readonly string[];
  sceneryKind: TurboSceneryKind;
  sceneryColors: readonly string[];
  /** Three.js hex colors */
  ambientLight: number;
  sunLight: number;
  ambientIntensity: number;
  sunIntensity: number;
  /** Emissive glow strength for neon details (0 = none) */
  glow: number;
  cardBg: string;
  cardBorder: string;
  cardInk: string;
}

/* ---------------------------------- Garage ---------------------------------- */

export type TurboCarId = 'classic' | 'fire-truck' | 'monster-truck' | 'police' | 'ice-cream' | 'rocket';

export type TurboCarShape = 'kart' | 'fire_truck' | 'monster' | 'police' | 'van' | 'rocket';

export interface TurboCarDef {
  id: TurboCarId;
  name: string;
  emoji: string;
  /** Coin price (0 = free / unlocked from start) */
  price: number;
  shape: TurboCarShape;
  /** Fixed detail color (ladder, siren, cone, fins...) independent of paint */
  detailColor: string;
  previewBg: string;
  borderColor: string;
}

export type TurboPaintId =
  | 'sunny-red'
  | 'sky-blue'
  | 'mint-green'
  | 'bubblegum-pink'
  | 'lemon-yellow'
  | 'galaxy-purple';

export interface TurboPaintDef {
  id: TurboPaintId;
  name: string;
  body: string;
  accent: string;
  trim: string;
}

export type TurboTrailId = 'rainbow' | 'bubbles' | 'stars' | 'sparks';

export interface TurboTrailDef {
  id: TurboTrailId;
  name: string;
  emoji: string;
  kind: 'ribbon' | 'bubbles' | 'stars' | 'sparks';
  colors: readonly string[];
}

/* ---------------------------------- Level definitions ---------------------------------- */

/**
 * One piece of the point-to-point track recipe. Spans are laid end-to-end along
 * arc length `s` (horizontal). Curvature is smoothed across span joins.
 */
export interface TurboTrackSpan {
  length: number;
  /** Total heading change over the span in degrees (+ = right turn, - = left turn). */
  turn?: number;
  /** Elevation change over the span (eased with smoothstep). */
  rise?: number;
  /** Road half-width reached at the end of the span (eased). Defaults to previous. */
  halfWidth?: number;
}

export interface TurboBoostPadDef {
  id: string;
  s: number;
  u: number;
  width: number;
  length: number;
}

export interface TurboRampDef {
  id: string;
  /** s of the ramp's low (entry) edge */
  s: number;
  u: number;
  width: number;
  length: number;
  height: number;
  launchVy: number;
}

export interface TurboTunnelDef {
  id: string;
  sStart: number;
  sEnd: number;
  style: TurboTunnelStyle;
}

export type TurboPropKind = 'foam_cone' | 'beach_ball';

export interface TurboPropDef {
  id: string;
  s: number;
  u: number;
  kind: TurboPropKind;
}

export type TurboGooVariant = 'water' | 'strawberry' | 'neon';

export interface TurboGooDef {
  id: string;
  s: number;
  u: number;
  /** Along-track length */
  length: number;
  /** Lateral width */
  width: number;
  variant: TurboGooVariant;
}

export type TurboHazardKind =
  | 'spin_gate'
  | 'slide_bumper'
  | 'rolling_ball'
  | 'roadblock'
  | 'smash_hammer';

export type TurboOpenEdgeSide = 'left' | 'right' | 'both';

export interface TurboOpenEdgeDef {
  id: string;
  sStart: number;
  sEnd: number;
  side: TurboOpenEdgeSide;
}

export type TurboRescueReason = 'roadblock' | 'hammer' | 'fall';

/** Visual flavor for hazards (pure cosmetic hint for the renderer). */
export type TurboHazardVariant = 'foam' | 'beach' | 'neon' | 'star' | 'candy';

export interface TurboHazardDef {
  id: string;
  kind: TurboHazardKind;
  variant: TurboHazardVariant;
  s: number;
  /** Center lateral position */
  u: number;
  /** Lateral travel amplitude (slide_bumper / rolling_ball). Ignored by spin_gate. */
  amplitude: number;
  /** spin_gate: rad/s; slide_bumper & rolling_ball: oscillation rad/s */
  speed: number;
  phase: number;
  /** spin_gate: arm half-length; slide_bumper: half lateral width; rolling_ball: radius */
  size: number;
}

export interface TurboCoinDef {
  id: string;
  s: number;
  u: number;
  /** Height above road (higher for airborne coin arcs over ramps) */
  h: number;
}

export type TurboBossKind = 'monster_king' | 'shark_buggy' | 'cupcake_dozer' | 'astro_rocket';

export type TurboBossDropKind = 'foam_cone' | 'rolling_ball' | 'goo_puddle' | 'star_ball';

export interface TurboBossDef {
  kind: TurboBossKind;
  name: string;
  emoji: string;
  /** Base kart body used for the boss (decorated + crowned by the renderer via bossKind) */
  carId: TurboCarId;
  paintId: TurboPaintId;
  dropKind: TurboBossDropKind;
}

export interface TurboLevelConfig {
  id: number;
  name: string;
  worldId: TurboWorldId;
  /** 1..4 */
  worldIndex: number;
  /** 1..4 within the world (4 = boss race) */
  stageInWorld: number;
  isBoss: boolean;
  boss: TurboBossDef | null;
  /** Starting road half-width */
  halfWidth: number;
  spans: readonly TurboTrackSpan[];
  /** Base AI speed scale for this stage (rubber-banding applied on top) */
  aiSpeedScale: number;
  boostPads: readonly TurboBoostPadDef[];
  ramps: readonly TurboRampDef[];
  tunnels: readonly TurboTunnelDef[];
  props: readonly TurboPropDef[];
  goos: readonly TurboGooDef[];
  hazards: readonly TurboHazardDef[];
  openEdges: readonly TurboOpenEdgeDef[];
  coins: readonly TurboCoinDef[];
}

/* ---------------------------------- Track runtime ---------------------------------- */

/** Pre-baked uniform arc-length lookup table (step = 2 units). */
export interface TurboTrack {
  length: number;
  step: number;
  count: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  yaw: Float64Array;
  /** dy/ds */
  slope: Float64Array;
  curvature: Float64Array;
  halfWidth: Float64Array;
  bank: Float64Array;
}

export interface TurboTrackSample {
  s: number;
  /** Road centerline world position */
  x: number;
  y: number;
  z: number;
  /** Unit tangent (includes slope) */
  tx: number;
  ty: number;
  tz: number;
  /** Horizontal unit right vector (+u direction) */
  rx: number;
  ry: number;
  rz: number;
  /** rotation.y for a +Z-forward model */
  yaw: number;
  /** Nose-up pitch angle (radians) */
  pitch: number;
  /** Roll of the road surface (radians, + = right side lower) */
  bank: number;
  /** Signed curvature 1/units (+ = right turn) */
  curvature: number;
  halfWidth: number;
}

export interface TurboVec3 {
  x: number;
  y: number;
  z: number;
}

/* ---------------------------------- Race runtime ---------------------------------- */

export interface TurboInput {
  /** Relative horizontal drag since last frame, normalized by viewport min-dimension (+ = right). */
  steerDelta: number;
  /** Keyboard steer axis -1..1 (+ = right). */
  steerAxis: number;
  /** Pointer/ArrowUp held (only matters when toddlerAssist is OFF). */
  throttleHeld: boolean;
  /** Turbo button / Space pressed this frame (edge-triggered is fine; ignored until charge = 100). */
  turboPressed: boolean;
}

export type TurboRacePhase = 'countdown' | 'racing' | 'finished';

export interface TurboRacer {
  /** 'player' | 'rival-1' | 'rival-2' | 'rival-3' | 'boss' */
  id: string;
  isPlayer: boolean;
  isBoss: boolean;
  bossKind: TurboBossKind | null;
  driverId: TurboDriverId;
  carId: string;
  paintId: string;
  trailId: string;
  /** Mesh scale (1, or 1.35 for bosses) */
  scale: number;

  /** Track position */
  s: number;
  u: number;
  /** Height above road surface */
  h: number;
  vy: number;
  airborne: boolean;
  onRampId: string | null;

  /** Forward speed (units/s) */
  speed: number;
  lateralVel: number;
  targetU: number;
  bounceVel: number;

  /** Visual body yaw offset relative to the track heading (radians; drift + steer). */
  yawOffset: number;
  /** Visual body roll lean (radians, + = lean right). */
  roll: number;
  /** Spin-out rotation (radians, animates 0 -> 2π during a spin-boing). */
  spin: number;
  /** -1..1 eased drift amount (+ = drifting through a right turn) */
  driftAmount: number;
  drifting: boolean;
  /** Landing squash-and-stretch: 1 = normal, < 1 squashed */
  squash: number;

  spinTimer: number;
  invulnTimer: number;
  boostTimer: number;
  turboTimer: number;
  inGooId: string | null;
  gooStickTimer: number;
  lastBoostPadId: string | null;

  /** Cloud Rescue state (> 0 means currently lifted & carried back by rainbow cloud) */
  rescueTimer: number;
  rescueDuration: number;
  rescueStartS: number;
  rescueStartU: number;
  rescueTargetS: number;
  rescueTargetU: number;
  rescueReason: TurboRescueReason | null;

  /** 0..1 progress to finish line */
  progress: number;
  /** Live 1-based race position */
  place: number;
  finished: boolean;
  finishTime: number | null;
  finishPlace: number | null;

  /* AI-only tuning (ignored for player) */
  baseFactor: number;
  rubberFactor: number;
  laneU: number;
  laneTimer: number;
  avoidSkill: number;
  lastAvoidId: string | null;
  /** AI mini-turbo surge timer (> 0 shows exhaust burst) */
  aiTurboTimer: number;
  aiTurboCooldown: number;
  /** Boss only: seconds until next drop */
  dropTimer: number;
}

export interface TurboCoinRuntime {
  id: string;
  s: number;
  u: number;
  h: number;
  collected: boolean;
  /** 0..1 collect pop animation (advances after collection) */
  collectAnim: number;
}

export interface TurboBoostPadRuntime extends TurboBoostPadDef {
  /** 0..1 flash after someone drives over */
  flash: number;
}

export interface TurboRampRuntime extends TurboRampDef {
  flash: number;
}

export interface TurboPropRuntime {
  id: string;
  kind: TurboPropKind;
  s: number;
  u: number;
  h: number;
  vs: number;
  vu: number;
  vh: number;
  rotX: number;
  rotZ: number;
  spinVel: number;
  scattered: boolean;
  /** Seconds since scatter (renderer can fade) */
  scatterTime: number;
  /** Fully gone (hide) */
  gone: boolean;
  /** Dropped by a boss */
  dropped: boolean;
  /** > 0: still telegraphing (harmless, blinking) */
  telegraph: number;
}

export interface TurboGooRuntime extends TurboGooDef {
  dropped: boolean;
  telegraph: number;
  /** 0..1 splash wobble after someone drives through */
  splash: number;
  gone: boolean;
}

export interface TurboHazardRuntime extends TurboHazardDef {
  /** Base lateral center (u oscillates around it) */
  baseU: number;
  /** spin_gate: bar angle; rolling_ball: roll angle; smash_hammer: swing cycle angle */
  angle: number;
  /** smash_hammer only: 0 = raised, 0.55..0.82 = warning drop, >= 0.82 = slammed on road */
  slamState: number;
  dropped: boolean;
  telegraph: number;
  /** Seconds alive (dropped hazards expire) */
  life: number;
  /** 0..1 flash after a hit */
  hitFlash: number;
  gone: boolean;
  /** Along-track drift speed (dropped balls roll slowly backward) */
  vs: number;
}

export interface TurboRaceResult {
  place: number;
  stars: number;
  coins: number;
  timeSec: number;
  isBossStage: boolean;
  /** Whether the player qualified to unlock the next stage (Top 3 normal / 1st boss / always in toddler) */
  passed: boolean;
  /** Minimum finishing place needed to pass (4 in toddler, 3 normal, 1 boss) */
  requiredPlace: number;
}

export interface TurboRaceState {
  level: TurboLevelConfig;
  track: TurboTrack;
  profileId: ProfileId;
  difficulty: TinyTurboDifficulty;
  /** True when difficulty === 'toddler' */
  toddlerAssist: boolean;

  phase: TurboRacePhase;
  /** Total simulated seconds (incl. countdown) */
  time: number;
  /** Seconds since GO */
  raceTime: number;
  /** Seconds remaining in countdown (3 -> 0) */
  countdownTimer: number;
  /** Lights: 3 (red), 2 (yellow), 1 (green-ready), 0 (GO / racing) */
  countdownValue: number;

  startS: number;
  finishS: number;

  /** Applied internally to dt (0.3 during the 0.5s finish slow-mo, else 1) */
  timeScale: number;
  /** Real-time seconds left in finish slow-mo */
  slowMoTimer: number;
  /** Accumulated hazard animation clock (scaled by hazardTimeScale) */
  hazardClock: number;
  /** 0.5 with toddler assist, else 1 */
  hazardTimeScale: number;

  player: TurboRacer;
  rivals: TurboRacer[];
  /** Racer ids in current race order (1st first) */
  standings: string[];

  coins: TurboCoinRuntime[];
  boostPads: TurboBoostPadRuntime[];
  ramps: TurboRampRuntime[];
  tunnels: readonly TurboTunnelDef[];
  props: TurboPropRuntime[];
  goos: TurboGooRuntime[];
  hazards: TurboHazardRuntime[];
  openEdges: readonly TurboOpenEdgeDef[];

  coinsCollected: number;
  totalCoins: number;
  /** 0..100 */
  turboCharge: number;
  turboReady: boolean;

  result: TurboRaceResult | null;

  /* internal bookkeeping */
  rngState: number;
  lastCountdownBeat: number;
  driftSparkTimer: number;
  wallCooldown: number;
  bumpCooldowns: Record<string, number>;
  dropCounter: number;
}

export type TurboRaceEvent =
  | { type: 'countdown'; value: number }
  | { type: 'go' }
  | { type: 'coin'; coinId: string; total: number; s: number; u: number; h: number }
  | { type: 'boost'; racerId: string; padId: string; s: number; u: number }
  | { type: 'ramp'; racerId: string; rampId: string; s: number; u: number }
  | { type: 'land'; racerId: string; s: number; u: number; impact: number }
  | { type: 'bump'; racerId: string; otherId: string; s: number; u: number }
  | { type: 'wall_bounce'; racerId: string; side: -1 | 1; s: number; u: number }
  | { type: 'prop_hit'; racerId: string; propId: string; kind: TurboPropKind; s: number; u: number }
  | { type: 'goo'; racerId: string; gooId: string; variant: TurboGooVariant; s: number; u: number }
  | {
      type: 'hazard_hit';
      racerId: string;
      hazardId: string;
      kind: TurboHazardKind;
      s: number;
      u: number;
    }
  | { type: 'drift_spark'; racerId: string; side: -1 | 1; s: number; u: number }
  | { type: 'turbo_ready' }
  | { type: 'turbo_start'; racerId: string }
  | { type: 'turbo_end'; racerId: string }
  | {
      type: 'boss_drop';
      bossId: string;
      dropKind: TurboBossDropKind;
      entityIds: string[];
      s: number;
      u: number;
    }
  | {
      type: 'cloud_rescue';
      racerId: string;
      reason: TurboRescueReason;
      fromS: number;
      toS: number;
      u: number;
    }
  | { type: 'shield_break'; racerId: string; hazardId: string; s: number; u: number }
  | { type: 'coin_drop'; racerId: string; lost: number; s: number; u: number }
  | { type: 'ai_turbo'; racerId: string; s: number; u: number }
  | { type: 'overtake'; place: number; passedId: string }
  | { type: 'rival_finish'; racerId: string; place: number }
  | {
      type: 'finish';
      place: number;
      stars: number;
      coins: number;
      timeSec: number;
      passed: boolean;
      requiredPlace: number;
    };
