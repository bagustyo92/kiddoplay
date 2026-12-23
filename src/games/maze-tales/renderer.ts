import type { Mood, Step } from './castArt';
import { alertBadge, dashMark, napShapes, puzzledBadge } from './critterArt';
import { cellKey } from './generator';
import { paintMaze } from './mazeArt';
import {
  bridgeShapes,
  butterflyShapes,
  gateShapes,
  keyShapes,
  pawShapes,
  portalRing,
  portalSwirl,
  powerAura,
  powerStar,
  propShapes,
  starShapes,
  switchShapes,
} from './propArt';
import { paintScenery } from './scenery';
import { circle, ellipse, mix, placed, star, type Shape } from './shapes';
import { SpriteCache, type Facing } from './sprites';
import { StoryStage, type StoryBeat } from './storyScene';
import type { AmbientKind, Direction, GeneratedMaze, MazeChaser, MazeRuntimeState } from './types';

const RAINBOW = ['#FF5E7E', '#FFB52E', '#FFE34D', '#5FCB6E', '#46B4F0', '#A77BF0'];

const FACING: Record<Direction, Facing> = { up: 'back', down: 'front', left: 'left', right: 'right' };
const TURN: Record<Direction, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const STRIDE: readonly Step[] = [1, 0, 2, 0];

/** Same paper and ink as --mz-surface and --mz-line in styles.css. */
const PAGE = {
  light: { paper: '#FFFAEC', line: '#927551', mount: '#8A3B2E', mountEdge: '#4E1A12', stitch: '#F0B9A6', wash: '#F6EAD0' },
  dark: { paper: '#352B40', line: '#94829A', mount: '#B9604E', mountEdge: '#4A1D14', stitch: '#F6CDBE', wash: '#231C2B' },
};

const DRIFT: Record<AmbientKind, Shape[]> = {
  petals: [{ d: 'M-7 2C-6 -6 3 -9 8 -5C7 3 0 8 -7 2Z', fill: '#FFB3D2', stroke: '#C8588E', width: 1.4 }],
  pollen: [{ d: circle(0, 0, 5), fill: '#FFE48A', stroke: '#C98216', width: 1.4 }],
  bubbles: [{ d: circle(0, 0, 8), stroke: '#FFFFFF', width: 1.8 }, { d: 'M-4 -3C-3 -5 -1 -6 1 -6', stroke: '#FFFFFF', width: 2 }],
  sprinkles: [{ d: 'M-5 3L5 -3', stroke: '#8A2354', width: 6 }, { d: 'M-5 3L5 -3', stroke: '#FFE27A', width: 3.4 }],
  snow: [{ d: circle(0, 0, 5), fill: '#FFFFFF', stroke: '#9CC6E8', width: 1.2 }],
  fireflies: [{ d: circle(0, 0, 11), fill: '#FFEF7A', alpha: 0.3 }, { d: circle(0, 0, 4), fill: '#FFF6B8' }],
  sparkles: [{ d: star(0, 0, 9, 0.36, 4), fill: '#FFFFFF' }],
  stars: [{ d: star(0, 0, 9, 0.36, 4), fill: '#FFF1B0' }],
};

const cushion = (ready: boolean, night: boolean): Shape[] => [
  ...(ready ? [{ d: star(0, 4, 25, 0.8, 12), fill: night ? '#EDC65A' : '#FFE681', alpha: 0.85 }] : []),
  { d: ellipse(0, 11, 20, 11), fill: ready ? '#F2B93B' : '#A9A0B4', stroke: ready ? '#855000' : '#5C5168', width: 2.4 },
  { d: ellipse(0, 8, 16.6, 7.6), fill: ready ? '#FFDC78' : '#C9C2D2' },
];

const spark = (): Shape[] => [{ d: star(0, 0, 12, 0.42, 4), fill: '#FFF6C4', stroke: '#D9A21B', width: 2.4 }];

const glimpse = (shy: boolean): Shape[] => [
  { d: ellipse(-9, 0, 6.4, 7.4) + ellipse(9, 0, 6.4, 7.4), fill: shy ? '#B9D9FF' : '#FFF38C' },
  { d: circle(-8, 1, 2.6) + circle(8, 1, 2.6), fill: '#2A1C22' },
];

export interface BoardMetrics {
  originX: number;
  originY: number;
  cellSize: number;
  boardW: number;
  boardH: number;
}

interface Drift {
  x: number;
  y: number;
  vx: number;
  vy: number;
  k: number;
  phase: number;
}

const canvasOf = (w: number, h: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas;
};

const drop = (canvas: HTMLCanvasElement | null): void => {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
};

/** Fog resolution, in pixels per cell. It is blurred on purpose. */
const FOG = 12;

export interface RenderOptions {
  hasDpad: boolean;
  dragTarget: { x: number; y: number } | null;
}

export class MazeCanvasRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private metrics: BoardMetrics = { originX: 0, originY: 0, cellSize: 48, boardW: 240, boardH: 240 };

  private sprites: SpriteCache | null = null;
  private stage: StoryStage | null = null;
  private scene: HTMLCanvasElement | null = null;
  private sceneMaze: GeneratedMaze | null = null;
  private sceneDpad = false;
  private dimmed = 0;
  private chores: Array<() => void> = [];
  private frozen = false;

  private fogFrame: HTMLCanvasElement | null = null;
  private fogBase: HTMLCanvasElement | null = null;
  private fogHole: HTMLCanvasElement | null = null;
  private glow: HTMLCanvasElement | null = null;
  private litCount = -1;

  private readonly drift: Drift[] = Array.from({ length: 16 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 4) * 0.005),
    vy: 0.015 + (i % 3) * 0.008,
    k: 0.7 + (i % 4) * 0.2,
    phase: i * 0.9,
  }));

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private night: boolean,
    private calm: boolean
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.forget();
  }

  setLook(night: boolean, calm: boolean): void {
    if (night === this.night && calm === this.calm) return;
    this.night = night;
    this.calm = calm;
    this.forget();
  }

  /** Converts viewport client coordinates into continuous maze cell coordinates. */
  clientToCell(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.metrics.originX) / this.metrics.cellSize,
      y: (clientY - rect.top - this.metrics.originY) / this.metrics.cellSize,
    };
  }

  private measure(cols: number, rows: number, hasDpad: boolean): void {
    const { width, height } = this;
    const portrait = height > width * 1.05;
    const topSafe = Math.min(94, Math.max(66, height * 0.122));
    // The tools move to the bottom edge at the same width in styles.css.
    const tray = width < 640 ? 78 : 0;
    const bottomSafe = tray + (hasDpad ? (portrait ? Math.min(188, height * 0.25) : Math.min(176, height * 0.24)) : Math.max(24, height * 0.04));
    const sidePad = Math.max(16, width * 0.03);
    const availW = Math.max(120, width - sidePad * 2);
    const availH = Math.max(120, height - topSafe - bottomSafe);
    const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    const boardW = cellSize * cols;
    const boardH = cellSize * rows;
    this.metrics = {
      originX: Math.round((width - boardW) / 2),
      originY: Math.round(topSafe + (availH - boardH) / 2),
      cellSize,
      boardW,
      boardH,
    };
  }

  private onDark(state: MazeRuntimeState): boolean {
    return this.night || state.theme.wallStyle === 'crystal-cave' || state.theme.wallStyle === 'space-hull';
  }

  /** Paints page, plate, floor and walls into one bitmap. Once per level, size, theme or pad. */
  private buildScene(state: MazeRuntimeState, hasDpad: boolean): void {
    this.measure(state.maze.cols, state.maze.rows, hasDpad);
    const { width: w, height: h, dpr } = this;
    const { originX, originY, cellSize: cs, boardW, boardH } = this.metrics;
    const scene = this.scene ?? canvasOf(w * dpr, h * dpr);
    const c = scene.getContext('2d', { alpha: false });
    if (!c) return;
    const ink = PAGE[this.night ? 'dark' : 'light'];
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintScenery(c, w, h, state.theme.id, this.night);
    c.globalAlpha = this.night ? 0.34 : 0.3;
    c.fillStyle = ink.wash;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;

    const pad = Math.min(cs * 0.17 + 13, Math.max(11, originX - 4));
    const x = originX - pad;
    const y = originY - pad;
    const bw = boardW + pad * 2;
    const bh = boardH + pad * 2;
    const sheet = (dx: number, dy: number, fill: string, line: string) => {
      c.beginPath();
      c.roundRect(x + dx, y + dy, bw, bh, 12);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = line;
      c.lineWidth = 2;
      c.stroke();
    };
    sheet(0, 7, mix(ink.paper, ink.line, 0.55), ink.line);
    sheet(0, 3.5, mix(ink.paper, ink.line, 0.25), ink.line);
    sheet(0, 0, ink.paper, ink.line);
    const m = Math.min(46, pad * 1.75);
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + bw, y, -1, 1], [x, y + bh, 1, -1], [x + bw, y + bh, -1, -1]]) {
      c.save();
      c.translate(cx, cy);
      c.scale(sx, sy);
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-3, 3);
      c.quadraticCurveTo(-3, -3, 3, -3);
      c.lineTo(m, -3);
      c.lineTo(-3, m);
      c.closePath();
      c.fillStyle = ink.mount;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = ink.mountEdge;
      c.stroke();
      c.beginPath();
      c.moveTo(m - 8, 1);
      c.lineTo(1, m - 8);
      c.setLineDash([3, 4]);
      c.lineCap = 'round';
      c.lineWidth = 1.6;
      c.strokeStyle = ink.stitch;
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    c.save();
    c.translate(originX, originY);
    paintMaze(c, state.maze, state.theme, cs, this.night);
    c.restore();

    this.scene = scene;
    this.sceneMaze = state.maze;
    this.sceneDpad = hasDpad;
    this.dimmed = 0;
    this.litCount = -1;
    if (state.maze.lanternFog) this.buildFog(state);
    this.sprites?.release();
    this.sprites = new SpriteCache(dpr, this.onDark(state));
    this.chores = this.planSprites(state);
  }

  /** Sprites of the first seconds, drawn one per intro frame so that play starts without a hitch. */
  private planSprites(state: MazeRuntimeState): Array<() => void> {
    const { maze, theme, episode, profileId, hatId } = state;
    const scrap = canvasOf(1, 1).getContext('2d');
    const sprites = this.sprites;
    if (!scrap || !sprites) return [];
    const cs = this.metrics.cellSize;
    const jobs: Array<() => void> = [];
    for (const facing of ['right', 'front'] as const) {
      for (const step of [0, 1, 2] as const) jobs.push(() => sprites.hero(scrap, profileId, hatId, facing, 'happy', step, cs * 0.0063, 0, 0));
    }
    for (const chaser of maze.chasers) jobs.push(() => sprites.critter(scrap, chaser.kind, 'patrol', 0, chaser.role === 'boss', cs * 0.0118, 0, 0));
    if (episode.episodeNum === 5) jobs.push(() => sprites.friend(scrap, theme.friendId, 'happy', cs * 0.0052, 0, 0));
    return jobs;
  }

  render(state: MazeRuntimeState, opts: RenderOptions): void {
    if (state.phase !== 'victory') this.frozen = false;
    else if (this.frozen) return;

    const ctx = this.ctx;
    const { width: w, height: h, dpr } = this;
    const zoom = state.cameraZoom;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;

    const stale = this.sceneMaze !== state.maze || this.sceneDpad !== opts.hasDpad || !this.scene;
    const story = zoom < 0.999;
    if (story) {
      const first = !this.stage;
      this.stage ??= new StoryStage(dpr, this.night, this.calm);
      this.stage.paint(ctx, w, h, this.beat(state));
      // The first picture is on screen before the maze behind it is prepared.
      if (stale && (zoom > 0.02 || !first)) this.buildScene(state, opts.hasDpad);
      else this.chores.shift()?.();
      if (state.phase === 'victory') this.frozen = true;
      if (zoom <= 0.02 || !this.scene) return;
    } else {
      if (stale) this.buildScene(state, opts.hasDpad);
      this.chores.shift()?.();
      if (this.stage) {
        this.stage.release();
        this.stage = null;
      }
    }

    ctx.save();
    if (story) {
      if (!this.calm) {
        const scale = 0.84 + 0.16 * zoom;
        ctx.translate((w / 2) * (1 - scale), (h / 2) * (1 - scale));
        ctx.scale(scale, scale);
      }
      ctx.globalAlpha = zoom;
    }
    this.paintBoard(ctx, state, opts.dragTarget, story ? zoom : 1);
    ctx.restore();
  }

  private beat(state: MazeRuntimeState): StoryBeat {
    const intro = state.phase === 'intro';
    return {
      profileId: state.profileId,
      hatId: state.hatId,
      episode: state.episode,
      mode: intro ? 'intro' : 'outro',
      progress: intro ? state.phaseTime / 2.6 : state.phase === 'victory' ? 1 : state.phaseTime / 2.5,
      time: state.elapsed,
      critter: !state.peacefulMode,
    };
  }

  /** Dead ends the child has already looked into get a soft shade, painted into the scene once. */
  private shadeDeadEnds(state: MazeRuntimeState): void {
    if (state.dimmedDeadEnds.size === this.dimmed || !this.scene) return;
    const c = this.scene.getContext('2d', { alpha: false });
    if (!c) return;
    const { originX, originY, cellSize: cs } = this.metrics;
    const inset = cs * 0.14;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = this.onDark(state) ? 'rgba(8,4,24,0.34)' : state.theme.palette.dimColor;
    let i = 0;
    for (const key of state.dimmedDeadEnds) {
      if (i++ < this.dimmed) continue;
      const comma = key.indexOf(',');
      const col = Number(key.slice(0, comma));
      const row = Number(key.slice(comma + 1));
      const { walls } = state.maze.cells[row][col];
      const l = walls.left ? inset : 0;
      const r = walls.right ? inset : 0;
      const t = walls.up ? inset * 1.35 : 0;
      const b = walls.down ? inset * 1.25 : 0;
      c.fillRect(originX + col * cs + l, originY + row * cs + t, cs - l - r, cs - t - b);
    }
    this.dimmed = state.dimmedDeadEnds.size;
  }

  private paintBoard(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, dragTarget: RenderOptions['dragTarget'], alpha: number): void {
    const { scene, sprites } = this;
    if (!scene || !sprites) return;
    const { maze, theme } = state;
    const { originX: ox, originY: oy, cellSize: cs } = this.metrics;
    const still = this.calm;
    const time = still ? 0 : state.elapsed;
    const k = cs / 48;
    const night = this.onDark(state);
    this.shadeDeadEnds(state);
    ctx.drawImage(scene, 0, 0, this.width, this.height);
    if (!still) this.paintDrift(ctx, state, sprites);

    for (const fp of state.footprints) {
      ctx.globalAlpha = alpha * fp.alpha * 0.8;
      sprites.thing(ctx, 'paw', k * 0.62, () => pawShapes(night ? '#D9CBF2' : mix(theme.palette.wallBorder, '#FFFFFF', 0.2)), ox + fp.x * cs, oy + (fp.y + 0.2) * cs);
    }
    ctx.globalAlpha = alpha;

    if (state.tapQueue.length > 0) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ox + state.playerX * cs, oy + state.playerY * cs);
      for (const wp of state.tapQueue) ctx.lineTo(ox + (wp.c + 0.5) * cs, oy + (wp.r + 0.5) * cs);
      ctx.strokeStyle = '#855000';
      ctx.lineWidth = Math.max(5, cs * 0.17);
      ctx.setLineDash([0.1, cs * 0.3]);
      ctx.stroke();
      ctx.strokeStyle = '#FFD75A';
      ctx.lineWidth = Math.max(3, cs * 0.11);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (dragTarget && state.phase === 'playing') {
      const x = ox + Math.max(0.2, Math.min(maze.cols - 0.2, dragTarget.x)) * cs;
      const y = oy + Math.max(0.2, Math.min(maze.rows - 0.2, dragTarget.y)) * cs;
      sprites.thing(ctx, 'spark', k * 1.1, spark, x, y);
    }

    for (const portal of maze.portals) {
      for (const end of [portal.a, portal.b]) {
        const x = ox + (end.c + 0.5) * cs;
        const y = oy + (end.r + 0.5) * cs;
        sprites.thing(ctx, `ring ${portal.color}`, k * 0.84, () => portalRing(portal.color), x, y);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 2.4);
        sprites.thing(ctx, `swirl ${portal.color}`, k * 0.84, () => portalSwirl(portal.color), 0, 0);
        ctx.restore();
      }
    }

    this.paintGoal(ctx, state, sprites, time);

    for (const b of maze.bonuses) {
      if (b.collected) continue;
      const bob = Math.sin(time * 4.5 + b.id * 1.4) * cs * 0.045;
      sprites.prop(ctx, b.prop, k * 0.56, ox + (b.cell.c + 0.5) * cs, oy + (b.cell.r + 0.5) * cs + bob);
    }
    for (const ff of maze.fireflies) {
      if (ff.collected) continue;
      const x = ox + (ff.cell.c + 0.5) * cs + Math.cos(time * 3 + ff.id) * cs * 0.07;
      sprites.prop(ctx, 'firefly', k * 0.64, x, oy + (ff.cell.r + 0.5) * cs + Math.sin(time * 4 + ff.id) * cs * 0.07);
    }
    for (const ps of maze.powerStars) {
      if (ps.collected) continue;
      const x = ox + (ps.cell.c + 0.5) * cs;
      const y = oy + (ps.cell.r + 0.5) * cs;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 1.6 + ps.id);
      sprites.thing(ctx, 'aura', k * 0.78, powerAura, 0, 0, still ? 1 : 0.95 + 0.07 * Math.sin(time * 6));
      ctx.restore();
      sprites.thing(ctx, 'power', k * 0.78, powerStar, x, y);
    }
    for (const kg of maze.keyGates) {
      if (kg.unlocked) continue;
      sprites.thing(ctx, `key ${kg.color}`, k * 0.74, () => keyShapes(kg.color), ox + (kg.keyCell.c + 0.5) * cs, oy + (kg.keyCell.r + 0.5) * cs - Math.sin(time * 4) * cs * 0.05);
      const upright = kg.gateFrom.c !== kg.gateTo.c;
      sprites.thing(ctx, `gate ${kg.color} ${upright}`, k * 0.98, () => gateShapes(kg.color, upright), ox + ((kg.gateFrom.c + kg.gateTo.c) / 2 + 0.5) * cs, oy + ((kg.gateFrom.r + kg.gateTo.r) / 2 + 0.5) * cs);
    }
    for (const sb of maze.switchBridges) {
      const upright = sb.bridgeFrom.c !== sb.bridgeTo.c;
      sprites.thing(ctx, `switch ${sb.color} ${sb.activated}`, k * 0.8, () => switchShapes(sb.color, sb.activated), ox + (sb.switchCell.c + 0.5) * cs, oy + (sb.switchCell.r + 0.5) * cs);
      // The plank bridge lies along the way through, across the gap it closes.
      sprites.thing(ctx, `bridge ${sb.color} ${upright} ${sb.activated}`, k * (sb.activated ? 0.9 : 0.98), () => bridgeShapes(sb.color, sb.activated ? !upright : upright, sb.activated), ox + ((sb.bridgeFrom.c + sb.bridgeTo.c) / 2 + 0.5) * cs, oy + ((sb.bridgeFrom.r + sb.bridgeTo.r) / 2 + 0.5) * cs);
    }

    const warn = state.rainbowTimer > 0 && state.rainbowTimer < 1.5 && Math.floor(state.elapsed * 5) % 2 === 0;
    for (const chaser of maze.chasers) this.paintCritter(ctx, chaser, sprites, time, warn);
    this.paintHero(ctx, state, sprites, time, alpha);

    if (maze.lanternFog) this.paintFog(ctx, state, sprites, alpha);

    for (const beam of state.beams) {
      const fx = ox + beam.fromX * cs;
      const fy = oy + beam.fromY * cs;
      const x = ox + (beam.fromX + (beam.toX - beam.fromX) * beam.progress) * cs;
      const y = oy + (beam.fromY + (beam.toY - beam.fromY) * beam.progress) * cs;
      ctx.globalAlpha = alpha * (1 - beam.progress * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(5, cs * 0.16);
      ctx.stroke();
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = Math.max(3, cs * 0.09);
      ctx.stroke();
      sprites.thing(ctx, 'spark', k * 1.1, spark, x, y);
    }
    for (const burst of state.bursts) {
      const p = burst.age / burst.maxAge;
      const x = ox + burst.x * cs;
      const y = oy + burst.y * cs - p * cs * 0.45;
      ctx.globalAlpha = alpha * (1 - p);
      const reach = cs * (0.24 + p * 0.5);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.0472 + 0.3;
        sprites.thing(ctx, 'dust', k * 0.24, () => starShapes(), x + Math.cos(a) * reach, y + Math.sin(a) * reach);
      }
      if (burst.prop) sprites.prop(ctx, burst.prop, k * 0.56, x, y);
    }
    ctx.globalAlpha = alpha;

    if (state.butterfly.active) this.paintButterfly(ctx, state, sprites, time, alpha);
  }

  private paintGoal(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, sprites: SpriteCache, time: number): void {
    const { maze, episode, theme } = state;
    const { originX: ox, originY: oy, cellSize: cs } = this.metrics;
    const k = cs / 48;
    const x = ox + (maze.goal.c + 0.5) * cs;
    const y = oy + (maze.goal.r + 0.5) * cs;
    const wanted = maze.requiredItem && !maze.requiredItem.collected ? maze.requiredItem : null;
    const pulse = 1 + 0.05 * Math.sin(time * 4.5);
    sprites.thing(ctx, `cushion ${!wanted}`, k * 0.92, () => cushion(!wanted, this.night), x, y, wanted ? 1 : pulse);
    const lift = Math.sin(time * 4) * cs * 0.03;
    if (episode.episodeNum === 5) {
      sprites.friend(ctx, theme.friendId, wanted ? 'curious' : 'happy', k * 0.25, x - cs * 0.18, y + cs * 0.28);
      sprites.prop(ctx, episode.goalProp, k * 0.52, x + cs * 0.2, y + cs * 0.1 - lift);
    } else {
      sprites.prop(ctx, episode.goalProp, k * 0.74, x, y - cs * 0.04 - lift);
    }
    if (!wanted) return;

    const bubble = (): Shape[] => [
      { d: circle(0, 0, 21), fill: '#FFFDF6', stroke: '#5A4030', width: 2.6 },
      { d: circle(-13, 19, 3.4), fill: '#FFFDF6', stroke: '#5A4030', width: 2.2 },
      ...placed(propShapes(wanted.prop), 0, 0, 0.66),
    ];
    sprites.thing(ctx, `wish ${wanted.prop}`, k * 0.56, bubble, x + cs * 0.28, y - cs * 0.36, state.goalNudgeTimer > 0 ? 1.28 : 1);

    const ix = ox + (wanted.cell.c + 0.5) * cs;
    const iy = oy + (wanted.cell.r + 0.5) * cs;
    sprites.thing(ctx, `cushion ${true}`, k * 0.78, () => cushion(true, this.night), ix, iy, pulse);
    sprites.prop(ctx, wanted.prop, k * 0.68, ix, iy - cs * 0.04 - Math.sin(time * 5) * cs * 0.04);
  }

  private paintCritter(ctx: CanvasRenderingContext2D, ch: MazeChaser, sprites: SpriteCache, time: number, warn: boolean): void {
    const { originX: ox, originY: oy, cellSize: cs } = this.metrics;
    const k = cs / 48;
    const t = time + ch.id * 0.7;
    const napping = ch.mode === 'napping';
    const shiver = ch.dashTelegraph > 0 ? Math.sin(time * 40) * cs * 0.035 : 0;
    const x = ox + ch.x * cs + shiver;
    const y = oy + ch.y * cs - (napping ? 0 : Math.abs(Math.sin(t * 6)) * cs * 0.05);
    const mode = ch.mode === 'flee' && warn ? 'patrol' : ch.mode;
    const step = napping || this.calm ? 0 : ((Math.floor(t * 6) % 2) as 0 | 1);
    sprites.critter(ctx, ch.kind, mode, step, ch.role === 'boss', cs * 0.0118, x, y);
    if (napping) {
      sprites.thing(ctx, 'nap', k * 0.62, napShapes, x + cs * 0.3, y - cs * 0.34 + Math.sin(t * 2) * cs * 0.04);
    } else if (ch.alertTimer > 0) {
      sprites.thing(ctx, 'alert', k * 0.66, alertBadge, x + cs * 0.24, y - cs * 0.42);
    } else if (ch.confusedTimer > 0) {
      sprites.thing(ctx, 'puzzled', k * 0.66, puzzledBadge, x + cs * 0.24, y - cs * 0.42);
    }
    if (ch.dashTelegraph > 0 && ch.dashDir) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(TURN[ch.dashDir]);
      sprites.thing(ctx, 'dash', k * 0.7, dashMark, cs * 0.52, 0);
      ctx.restore();
    }
  }

  private paintHero(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, sprites: SpriteCache, time: number, alpha: number): void {
    const { originX: ox, originY: oy, cellSize: cs } = this.metrics;
    const x = ox + state.playerX * cs;
    const y = oy + state.playerY * cs;
    if (state.rainbowTimer > 0) {
      const left = Math.max(0, Math.min(1, state.rainbowTimer / Math.max(1, state.rainbowMaxDuration)));
      const from = -Math.PI / 2;
      ctx.fillStyle = 'rgba(255,247,190,0.55)';
      ctx.beginPath();
      ctx.arc(x, y, cs * 0.47, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(5, cs * 0.14);
      ctx.strokeStyle = '#4B2A66';
      ctx.beginPath();
      ctx.arc(x, y, cs * 0.47, from, from + Math.PI * 2 * left);
      ctx.stroke();
      ctx.lineWidth = Math.max(3, cs * 0.085);
      const band = (Math.PI * 2) / RAINBOW.length;
      for (let i = 0; i < RAINBOW.length && i * band < Math.PI * 2 * left; i++) {
        ctx.strokeStyle = RAINBOW[i];
        ctx.beginPath();
        ctx.arc(x, y, cs * 0.47, from + i * band, from + Math.min((i + 1) * band, Math.PI * 2 * left));
        ctx.stroke();
      }
    } else if (state.boostTimer > 0) {
      ctx.fillStyle = 'rgba(139,226,122,0.55)';
      ctx.beginPath();
      ctx.arc(x, y, cs * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    const step = state.isMoving ? STRIDE[Math.floor(state.walkCycle / 1.6) % 4] : 0;
    let mood: Mood = state.boingTimer > 0 ? 'surprised' : state.rainbowTimer > 0 || state.nearGoal ? 'celebrate' : 'happy';
    if (mood === 'happy' && !state.isMoving && !this.calm && state.elapsed % 3.4 < 0.14) mood = 'blink';
    const facing = FACING[state.facing];
    const stretch = state.boingTimer > 0 && !this.calm ? 1 + Math.sin(state.boingTimer * 28) * 0.14 : 1;
    const breathe = state.isMoving ? 0 : Math.sin(time * 3) * cs * 0.012;
    if (state.invulnTimer > 0 && Math.floor(state.elapsed * 6) % 2 === 0) ctx.globalAlpha = alpha * 0.6;
    ctx.fillStyle = 'rgba(30,14,30,0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + cs * 0.36, cs * 0.25, cs * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    sprites.hero(ctx, state.profileId, state.hatId, facing, facing === 'back' ? 'happy' : mood, step, cs * 0.0063, x, y + cs * 0.4 - breathe, stretch);
    ctx.globalAlpha = alpha;
  }

  private buildFog(state: MazeRuntimeState): void {
    const { cols, rows } = state.maze;
    const w = (cols + 1) * FOG;
    const h = (rows + 1) * FOG;
    this.fogFrame ??= canvasOf(w, h);
    this.fogBase ??= canvasOf(w, h);
    for (const layer of [this.fogFrame, this.fogBase]) {
      layer.width = w;
      layer.height = h;
    }
    const soft = (size: number, stops: ReadonlyArray<readonly [number, string]>): HTMLCanvasElement => {
      const canvas = canvasOf(size * 2, size * 2);
      const c = canvas.getContext('2d');
      if (c) {
        const g = c.createRadialGradient(size, size, 0, size, size, size);
        for (const [at, color] of stops) g.addColorStop(at, color);
        c.fillStyle = g;
        c.fillRect(0, 0, size * 2, size * 2);
      }
      return canvas;
    };
    this.fogHole ??= soft(48, [[0, '#000'], [0.82, '#000'], [1, 'rgba(0,0,0,0)']]);
    this.glow ??= soft(64, [[0, 'rgba(255,238,140,0.34)'], [0.5, 'rgba(255,226,120,0.16)'], [1, 'rgba(255,226,120,0)']]);
  }

  /** Twilight over cells the lantern has not reached; walked ground stays readable, the goal glimmers. */
  private paintFog(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, sprites: SpriteCache, alpha: number): void {
    const { fogFrame, fogBase, fogHole, glow } = this;
    const base = fogBase?.getContext('2d');
    const frame = fogFrame?.getContext('2d');
    if (!fogFrame || !fogBase || !fogHole || !glow || !base || !frame) return;
    const { originX: ox, originY: oy, cellSize: cs, boardW, boardH } = this.metrics;
    const half = FOG / 2;

    if (state.litCells.size !== this.litCount) {
      this.litCount = state.litCells.size;
      base.globalCompositeOperation = 'source-over';
      base.clearRect(0, 0, fogBase.width, fogBase.height);
      base.fillStyle = 'rgba(17,9,46,0.74)';
      base.fillRect(half - 1, half - 1, fogBase.width - FOG + 2, fogBase.height - FOG + 2);
      base.globalCompositeOperation = 'destination-out';
      const { goal } = state.maze;
      const goalLit = state.litCells.has(cellKey(goal.c, goal.r));
      base.fillStyle = 'rgba(0,0,0,0.76)';
      for (const key of state.litCells) {
        const comma = key.indexOf(',');
        base.fillRect(half + Number(key.slice(0, comma)) * FOG, half + Number(key.slice(comma + 1)) * FOG, FOG, FOG);
      }
      if (!goalLit) {
        base.fillStyle = 'rgba(0,0,0,0.6)';
        base.fillRect(half + goal.c * FOG, half + goal.r * FOG, FOG, FOG);
      }
    }
    frame.globalCompositeOperation = 'source-over';
    frame.clearRect(0, 0, fogFrame.width, fogFrame.height);
    frame.drawImage(fogBase, 0, 0);
    frame.globalCompositeOperation = 'destination-out';
    // Fireflies widen the lantern, so the hole is scaled to the current radius.
    const reach = state.lanternRadius * FOG * 1.12;
    frame.drawImage(fogHole, half + state.playerX * FOG - reach, half + state.playerY * FOG - reach, reach * 2, reach * 2);
    ctx.drawImage(fogFrame, ox - cs / 2, oy - cs / 2, boardW + cs, boardH + cs);
    const r = cs * state.lanternRadius;
    ctx.drawImage(glow, ox + state.playerX * cs - r, oy + state.playerY * cs - r, r * 2, r * 2);

    for (const ch of state.maze.chasers) {
      if (ch.mode === 'napping') continue;
      const away = Math.hypot(ch.x - state.playerX, ch.y - state.playerY);
      if (away <= state.lanternRadius * 0.9 || away >= 4.8) continue;
      const shy = ch.mode === 'flee';
      sprites.thing(ctx, `glimpse ${shy}`, (cs / 48) * 0.62, () => glimpse(shy), ox + ch.x * cs, oy + ch.y * cs - cs * 0.04);
    }
    ctx.globalAlpha = alpha;
  }

  private paintButterfly(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, sprites: SpriteCache, time: number, alpha: number): void {
    const { originX: ox, originY: oy, cellSize: cs } = this.metrics;
    const k = Math.max(0.6, cs / 48);
    const { path, x, y } = state.butterfly;
    for (let i = 1; i < path.length; i++) {
      ctx.globalAlpha = alpha * (this.calm ? 1 : 0.86 + 0.14 * Math.sin(time * 7 - i * 0.8));
      sprites.thing(ctx, 'spark', k * 0.76, spark, ox + (path[i].c + 0.5) * cs, oy + (path[i].r + 0.5) * cs);
    }
    ctx.globalAlpha = alpha;
    const closed = !this.calm && Math.floor(time * 9) % 2 === 1;
    sprites.thing(ctx, `butterfly ${closed}`, k * 0.92, () => butterflyShapes(closed), ox + x * cs, oy + y * cs + Math.sin(time * 5) * cs * 0.07);
  }

  /** Petals, snow or bubbles on the page around the plate; never over the maze, where they look like things to pick up. */
  private paintDrift(ctx: CanvasRenderingContext2D, state: MazeRuntimeState, sprites: SpriteCache): void {
    const { width: w, height: h } = this;
    const { originX, originY, boardW, boardH } = this.metrics;
    const kind = state.theme.ambient;
    const up = kind === 'bubbles' ? -1.5 : 1;
    const t = state.elapsed;
    for (const p of this.drift) {
      const x = ((((p.x + p.vx * t) % 1) + 1) % 1) * w + Math.sin(t * 2.2 + p.phase) * 8;
      const y = ((((p.y + p.vy * up * t) % 1) + 1) % 1) * h;
      if (x > originX - 26 && x < originX + boardW + 26 && y > originY - 26 && y < originY + boardH + 34) continue;
      sprites.thing(ctx, `drift ${kind}`, 1, () => DRIFT[kind], x, y, p.k);
    }
  }

  private forget(): void {
    this.sprites?.release();
    this.sprites = null;
    this.stage?.release();
    this.stage = null;
    drop(this.scene);
    this.scene = null;
    this.sceneMaze = null;
    this.chores = [];
    this.frozen = false;
  }

  release(): void {
    this.forget();
    for (const layer of [this.fogFrame, this.fogBase, this.fogHole, this.glow, this.canvas]) drop(layer);
    this.fogFrame = this.fogBase = this.fogHole = this.glow = null;
  }
}
