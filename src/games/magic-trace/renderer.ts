import {
  GUIDE_LOOKS,
  actorArt,
  balloonShapes,
  guideParts,
  paperStarShapes,
  pictureOf,
  plumpStar,
} from './artwork';
import { BrushBox, InkStroke } from './brushes';
import { RAINBOW_STOPS } from './cosmetics';
import {
  MAGIC_REVEAL_BRUSH_RADIUS,
  MAGIC_REVEAL_THRESHOLD,
  getGuidePose,
  getIdleDemoPoint,
  type MagicTraceEngineState,
} from './engine';
import { PAPER, paintGrain, paintScene, paintSheet, type PaperInk } from './paper';
import {
  canvasOf,
  mix,
  oval,
  paintCut,
  paintPencil,
  paintShapes,
  pathOf,
  readable,
  seeded,
  slab,
  solid,
  type Shape,
} from './shapes';
import { LivePicture, livePicture } from './stage';
import type { CharacterGuideId, MagicBrushId, Point2D } from './types';

type Ctx = CanvasRenderingContext2D;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'star' | 'scrap' | 'ring';
  rot: number;
  vrot: number;
}

interface Arrow {
  x: number;
  y: number;
  angle: number;
  /** Position on the stroke, in checkpoints. */
  at: number;
}

const FONT = "Fredoka, ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";

/** A gloved hand; its fingertip is the point (50, 8). */
const HAND: Shape[] = [
  solid('M34 78H74V96H34Z', '#4d6df0', 0, 4),
  { d: 'M36 84H72', stroke: '#c9d5ff', width: 3.4 },
  solid(
    'M43 14C43 5 57 5 57 14V40C60 36 68 37 69 42C73 40 78 42 78 47C82 46 85 49 85 53V64C85 74 78 81 68 81H46C38 81 33 77 29 70L20 55C17 49 25 44 30 49L43 61Z',
    '#ffffff',
    2.4,
    4
  ),
  { d: 'M57 41V54M69 44V55M78 49V57', stroke: '#8d8aa8', width: 2.6 },
];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class MagicTraceRenderer {
  private size = 0;
  private dpr = 1;
  private time = 0;
  private paper: PaperInk;
  private box = new BrushBox(1);

  private state: MagicTraceEngineState | null = null;
  private paths: Point2D[][] = [];
  private brush: MagicBrushId | null = null;
  private guide: CharacterGuideId | null = null;

  /** Sheet of paper, then the same sheet with the lanes of the current stroke on it. */
  private sheet: HTMLCanvasElement | null = null;
  private board: HTMLCanvasElement | null = null;
  private boardStroke = -1;
  private arrows: Arrow[] = [];

  private ink: HTMLCanvasElement | null = null;
  private inkCtx: Ctx | null = null;
  private stroke: InkStroke | null = null;
  private strokeNo = 0;
  /** How far the ink has run along the current stroke, in checkpoints. */
  private inkAt = 0;

  /** The finished page, and the part of it the child has rubbed free. */
  private painted: HTMLCanvasElement | null = null;
  /** The finished page without its picture, which dances on top. */
  private stage: HTMLCanvasElement | null = null;
  private partying = false;
  private revealed: HTMLCanvasElement | null = null;
  private revealedPoints = 0;
  private dab: HTMLCanvasElement | null = null;
  private scrap: HTMLCanvasElement | null = null;

  private guideArt: LivePicture | null = null;
  private hero: LivePicture | null = null;
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly particles: Particle[] = [];
  private fontReady = false;

  private guideX = 0;
  private guideY = 0;
  private guideKnown = false;
  private facing = 1;
  private hopX = 0;
  private hopY = 0;
  private hop = 1;

  constructor(
    dark: boolean,
    /** Reduced motion: nothing moves unless the child moves it. */
    private readonly still: boolean
  ) {
    this.paper = PAPER[dark ? 'dark' : 'light'];
    // Until Fredoka is there the numbers use the next font; then they are painted once more.
    void document.fonts.load(`700 20px ${FONT}`).then(() => {
      this.fontReady = true;
    });
  }

  setDark(dark: boolean): void {
    this.paper = PAPER[dark ? 'dark' : 'light'];
    this.forget();
  }

  resize(size: number, dpr: number): void {
    if (size === this.size && dpr === this.dpr) return;
    const k = this.size ? size / this.size : 1;
    this.size = size;
    this.dpr = dpr;
    this.guideX *= k;
    this.guideY *= k;
    this.box.release();
    this.box = new BrushBox(dpr);
    this.sprites.clear();
    this.guide = null;
    this.forget();
  }

  resetEffects(): void {
    this.particles.length = 0;
  }

  release(): void {
    this.box.release();
    this.sprites.clear();
    this.particles.length = 0;
    this.forget();
    this.state = null;
    this.guideArt = null;
    this.guide = null;
  }

  /** Throws away everything painted; the next frame paints again what it needs. */
  private forget(): void {
    this.sheet = null;
    this.board = null;
    this.boardStroke = -1;
    this.ink = null;
    this.inkCtx = null;
    this.stroke = null;
    this.painted = null;
    this.stage = null;
    this.partying = false;
    this.revealed = null;
    this.revealedPoints = 0;
    this.dab = null;
    this.scrap = null;
    this.hero = null;
    this.sprites.clear();
  }

  /* ---- effects ---- */

  spawnSparkles(pt: Point2D, count = 7, color?: string): void {
    if (this.still) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 120;
      const life = 0.4 + Math.random() * 0.35;
      this.particles.push({
        x: pt.x * this.size,
        y: pt.y * this.size,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life,
        maxLife: life,
        color: color ?? RAINBOW_STOPS[Math.floor(Math.random() * RAINBOW_STOPS.length)],
        size: 13 + Math.random() * 11,
        kind: 'star',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  spawnConfetti(count = 48): void {
    if (this.still) return;
    const size = this.size;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 140 + Math.random() * 240;
      const life = 1.2 + Math.random() * 0.9;
      this.particles.push({
        x: size * (0.25 + Math.random() * 0.5),
        y: size * (0.55 + Math.random() * 0.2),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life,
        maxLife: life,
        color: RAINBOW_STOPS[i % RAINBOW_STOPS.length],
        size: 8 + Math.random() * 7,
        kind: 'scrap',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  spawnPopBurst(pt: Point2D, color: string): void {
    this.spawnSparkles(pt, 14, color);
    this.particles.push({
      x: pt.x * this.size,
      y: pt.y * this.size,
      vx: 0,
      vy: 0,
      life: 0.38,
      maxLife: 0.38,
      color,
      size: this.size * 0.06,
      kind: 'ring',
      rot: 0,
      vrot: 0,
    });
  }

  private stepEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }
      if (p.kind === 'scrap') {
        p.vy += 280 * dt;
        p.vx *= 0.985;
      } else if (p.kind === 'star') {
        p.vy += 120 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
  }

  /* ---- frame ---- */

  render(ctx: Ctx, state: MagicTraceEngineState, brush: MagicBrushId, guide: CharacterGuideId, elapsed: number): void {
    const dt = Math.max(0, Math.min(0.1, elapsed));
    this.time += dt;
    this.stepEffects(dt);
    this.follow(state, brush, guide);
    this.runInk(state, dt);

    if (state.phase === 'tracing') {
      this.drawTracing(ctx, state, dt);
      this.prepare(state, dt);
    } else if (state.phase === 'magic-reveal') {
      this.drawReveal(ctx, state);
      this.prepare(state, dt);
    } else {
      this.drawCelebration(ctx, state);
    }

    const demo = getIdleDemoPoint(state);
    if (demo) this.drawHand(ctx, demo, state);
    this.drawParticles(ctx);
  }

  private quiet = 0;

  /** Paints the pages to come while the child is not drawing, one per frame, so that finishing never stutters. */
  private prepare(state: MagicTraceEngineState, dt: number): void {
    this.quiet = state.isPointerDown ? 0 : this.quiet + dt;
    if (this.quiet < 0.3) return;
    if (state.sheet.revealMode === 'magic-paint' && !this.painted) this.painted = this.page(state, true);
    else if (!this.hero) this.hero = livePicture(state.sheet.artworkId, (this.size * this.dpr) / 100);
    else this.stage ??= this.page(state, false);
  }

  private follow(state: MagicTraceEngineState, brush: MagicBrushId, guide: CharacterGuideId): void {
    if (state !== this.state) {
      this.state = state;
      this.paths =
        state.sheet.mode === 'dots'
          ? [[...(state.sheet.dots ?? []), ...(state.sheet.closeDotsLoop && state.sheet.dots ? [state.sheet.dots[0]] : [])]]
          : state.strokesCheckpoints;
      this.boardStroke = -1;
      this.strokeNo = 0;
      this.inkAt = 0;
      this.stroke = null;
      this.revealedPoints = 0;
      this.revealed = null;
      this.stage = null;
      this.partying = false;
      this.guideKnown = false;
      this.hop = 1;
      this.inkCtx?.clearRect(0, 0, this.size, this.size);
    }
    if (brush !== this.brush || !this.ink) {
      this.brush = brush;
      this.sprites.delete('card');
      this.repaintInk();
      if (this.pinned && this.stage) this.drawKeepsake(this.stage.getContext('2d')!, 1);
    }
    if (guide !== this.guide || !this.guideArt) {
      this.guide = guide;
      const reach = GUIDE_LOOKS[guide].reach;
      this.guideArt = new LivePicture(guideParts(guide), (this.guideSize() * this.dpr) / (reach * 2), 3.4);
    }
  }

  private layer(paint?: (ctx: Ctx) => void): HTMLCanvasElement {
    return canvasOf(this.size * this.dpr, this.size * this.dpr, (ctx) => {
      ctx.scale(this.dpr, this.dpr);
      paint?.(ctx);
    });
  }

  private sprite(key: string, w: number, h: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
    let image = this.sprites.get(key);
    if (!image) {
      image = canvasOf(w * this.dpr, h * this.dpr, (ctx) => {
        ctx.scale(this.dpr, this.dpr);
        paint(ctx);
      });
      this.sprites.set(key, image);
    }
    return image;
  }

  /** A 100 unit drawing as a sprite `px` wide, with its white cut edge when `cut` is set. */
  private drawing(key: string, px: number, shapes: () => readonly Shape[], cut = 0): HTMLCanvasElement {
    return this.sprite(key, px, px, (ctx) => {
      const pad = cut + 4;
      ctx.scale(px / (100 + pad * 2), px / (100 + pad * 2));
      ctx.translate(pad, pad);
      if (cut) paintCut(ctx, shapes(), '#ffffff', cut);
      paintShapes(ctx, shapes());
    });
  }

  private get track(): number {
    const size = this.size;
    return this.state?.trackWidth === 'standard' ? Math.max(16, size * 0.064) : Math.max(22, size * 0.088);
  }

  private guideSize(): number {
    return this.state?.sheet.mode === 'dots' ? Math.max(46, this.size * 0.115) : Math.max(48, this.track * 1.6);
  }

  /* ---- ink ---- */

  private get inkWidth(): number {
    return this.track * (this.state?.sheet.mode === 'dots' ? 0.66 : 0.9);
  }

  private openStroke(): void {
    const p = this.paths[this.strokeNo]?.[0];
    if (!p || !this.inkCtx || !this.brush) return;
    this.stroke = new InkStroke(
      this.inkCtx,
      this.box,
      this.brush,
      this.inkWidth,
      p.x * this.size,
      p.y * this.size,
      undefined,
      this.strokeNo + 3
    );
  }

  /** Moves the pen from `from` to `to` (checkpoint positions) through every checkpoint between. */
  private inkTo(from: number, to: number): void {
    const pts = this.paths[this.strokeNo];
    if (!pts || to <= from) return;
    if (!this.stroke) this.openStroke();
    const size = this.size;
    for (let i = Math.floor(from) + 1; i <= Math.min(pts.length - 1, Math.floor(to)); i++) {
      this.stroke?.to(pts[i].x * size, pts[i].y * size);
    }
    const rest = to - Math.floor(to);
    const a = pts[Math.floor(to)];
    const b = pts[Math.floor(to) + 1];
    if (rest > 0 && a && b) this.stroke?.to(lerp(a.x, b.x, rest) * size, lerp(a.y, b.y, rest) * size);
  }

  private closeStroke(): void {
    const pts = this.paths[this.strokeNo];
    if (!pts) return;
    this.inkTo(this.inkAt, pts.length - 1);
    this.stroke?.end();
    this.stroke = null;
    this.strokeNo += 1;
    this.inkAt = 0;
  }

  /** After a new brush or a new size: the whole line once more, in one go. */
  private repaintInk(): void {
    if (!this.ink) {
      this.ink = this.layer();
      this.inkCtx = this.ink.getContext('2d');
      this.inkCtx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    } else {
      this.inkCtx?.clearRect(0, 0, this.size, this.size);
    }
    const stroke = this.strokeNo;
    const at = this.inkAt;
    this.stroke = null;
    for (this.strokeNo = 0; this.strokeNo < stroke; ) {
      this.inkAt = 0;
      this.closeStroke();
    }
    this.inkAt = at;
    this.inkTo(0, at);
  }

  private runInk(state: MagicTraceEngineState, dt: number): void {
    const dots = state.sheet.mode === 'dots';
    const done = state.phase !== 'tracing';
    const stroke = done ? this.paths.length : dots ? 0 : state.strokeIndex;
    while (this.strokeNo < stroke) {
      const end = this.paths[this.strokeNo].at(-1)!;
      this.closeStroke();
      this.hopX = end.x * this.size;
      this.hopY = end.y * this.size;
      this.hop = this.still ? 1 : 0;
    }
    if (done) return;
    const cursor = dots ? Math.max(0, state.connectedDots - 1) : state.cursor;
    if (cursor <= this.inkAt) return;
    const gap = cursor - this.inkAt;
    const step = this.still ? gap : gap * Math.min(1, dt * (dots ? 13 : 20)) + dt * (dots ? 3 : 14);
    const next = Math.min(cursor, this.inkAt + step);
    this.inkTo(this.inkAt, next);
    this.inkAt = next;
  }

  /* ---- tracing ---- */

  private paperSheet(state: MagicTraceEngineState): HTMLCanvasElement {
    this.sheet ??= this.layer((ctx) => {
      const size = this.size;
      const category = state.sheet.category;
      const letters = category === 'uppercase' || category === 'lowercase' || category === 'numbers';
      paintSheet(ctx, size, size, letters ? 'ruled' : 'plain', this.paper);
      if (category === 'drawings' || category === 'dots') {
        // A light sketch of what the lines will become.
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(this.sketch(state), 0, 0, size, size);
        ctx.restore();
      }
    });
    return this.sheet;
  }

  /** Pencil lines on white, to be multiplied onto paper and ink. */
  private sketch(state: MagicTraceEngineState): HTMLCanvasElement {
    return this.sprite('sketch', this.size, this.size, (ctx) => {
      ctx.scale(this.size / 100, this.size / 100);
      const parts = pictureOf(state.sheet.artworkId).parts;
      for (const part of parts) paintPencil(ctx, part.shapes, this.paper.pencil, '#ffffff');
    });
  }

  private trace(ctx: Ctx, pts: readonly Point2D[]): void {
    const size = this.size;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x * size, p.y * size) : ctx.moveTo(p.x * size, p.y * size)));
    ctx.stroke();
  }

  private bakeBoard(state: MagicTraceEngineState): void {
    const size = this.size;
    const paper = this.paper;
    const w = this.track;
    const active = state.sheet.mode === 'dots' ? -1 : state.strokeIndex;
    this.boardStroke = active;
    this.board ??= this.layer();
    const ctx = this.board.getContext('2d')!;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.drawImage(this.paperSheet(state), 0, 0, size, size);
    this.arrows = [];
    if (active < 0) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = active + 1; i < this.paths.length; i++) {
      ctx.strokeStyle = mix(paper.pencil, paper.base, 0.85);
      ctx.lineWidth = w;
      this.trace(ctx, this.paths[i]);
    }
    for (let i = active + 1; i < this.paths.length; i++) {
      ctx.strokeStyle = paper.pencil;
      ctx.lineWidth = Math.max(2, w * 0.07);
      ctx.setLineDash([w * 0.16, w * 0.24]);
      this.trace(ctx, this.paths[i]);
      ctx.setLineDash([]);
    }

    const pts = this.paths[active];
    if (!pts?.length) return;
    const accent = readable(state.sheet.accent, paper.lane, 3.2);
    ctx.strokeStyle = mix(state.sheet.accent, paper.base, 0.66);
    ctx.lineWidth = w * 1.5;
    this.trace(ctx, pts);
    ctx.strokeStyle = accent;
    ctx.lineWidth = w * 1.16;
    this.trace(ctx, pts);
    ctx.strokeStyle = paper.lane;
    ctx.lineWidth = w * 1.02;
    this.trace(ctx, pts);
    ctx.strokeStyle = mix(accent, paper.lane, 0.45);
    ctx.lineWidth = Math.max(3, w * 0.1);
    ctx.setLineDash([w * 0.02, w * 0.26]);
    this.trace(ctx, pts);
    ctx.setLineDash([]);

    this.placeArrows(pts, w);
    this.placeActors(ctx, state, active);
  }

  private placeArrows(pts: readonly Point2D[], w: number): void {
    const size = this.size;
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) * size;
    const lead = this.guideSize() * 0.72 + w * 0.42;
    const tail = w * 0.95;
    const room = total - lead - tail;
    const count = Math.max(1, Math.min(6, Math.round(room / (w * 1.75)) + 1));
    let run = 0;
    let k = 0;
    for (let i = 1; i < pts.length && k < count; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y) * size;
      while (k < count) {
        const want = count === 1 ? total * 0.55 : lead + (room * k) / (count - 1);
        if (run + len < want) break;
        const t = len ? (want - run) / len : 0;
        const n = pts[Math.min(pts.length - 1, i + 1)];
        this.arrows.push({
          x: lerp(a.x, b.x, t) * size,
          y: lerp(a.y, b.y, t) * size,
          angle: Math.atan2(n.y - a.y, n.x - a.x),
          at: i - 1 + t,
        });
        k++;
      }
      run += len;
    }
  }

  /** Who the line starts from and where it is going. Beside the path, never on the engine's points. */
  private placeActors(ctx: Ctx, state: MagicTraceEngineState, active: number): void {
    const size = this.size;
    const { sheet } = state;
    const pts = this.paths[active];
    const end = pts[pts.length - 1];
    const last = active === this.paths.length - 1;
    const story = sheet.category === 'prewriting' && sheet.startActor && sheet.endActor;
    if (story) {
      const s = this.paths[0][0];
      const n = this.paths[0][1];
      const len = Math.hypot(n.x - s.x, n.y - s.y) || 1;
      const px = size * 0.135;
      const inside = (v: number) => Math.max(0.076, Math.min(0.924, v)) * size - px / 2;
      const image = this.drawing('from', px, () => pictureOf(actorArt(sheet.startActor!)).parts.flatMap((p) => p.shapes), 4);
      ctx.drawImage(image, inside(s.x - ((n.x - s.x) / len) * 0.1), inside(s.y - ((n.y - s.y) / len) * 0.1), px, px);
    }
    if (story && last) {
      const px = size * 0.19;
      const image = this.drawing('goal', px, () => pictureOf(actorArt(sheet.endActor!)).parts.flatMap((p) => p.shapes), 4);
      ctx.drawImage(image, end.x * size - px / 2, end.y * size - px / 2, px, px);
    } else {
      const px = this.track * 1.12;
      const image = this.drawing('star', px, () => plumpStar('#ffc933', 38), 0);
      ctx.drawImage(image, end.x * size - px / 2, end.y * size - px / 2, px, px);
    }
  }

  private drawTracing(ctx: Ctx, state: MagicTraceEngineState, dt: number): void {
    const size = this.size;
    const dots = state.sheet.mode === 'dots';
    if (!this.board || this.boardStroke !== (dots ? -1 : state.strokeIndex)) this.bakeBoard(state);
    ctx.drawImage(this.board!, 0, 0, size, size);

    if (dots) this.drawDots(ctx, state);
    else {
      ctx.drawImage(this.ink!, 0, 0, size, size);
      this.stroke?.tip(ctx);
      this.drawArrows(ctx, state);
    }
    this.drawGuide(ctx, state, dt);
  }

  private arrowSprite(state: MagicTraceEngineState): HTMLCanvasElement {
    const px = this.track * 0.72;
    return this.sprite('arrow', px, px, (ctx) => {
      const k = px / 100;
      ctx.scale(k, k);
      ctx.lineJoin = 'round';
      const d = pathOf('M30 18L78 50L30 82L42 50Z');
      ctx.strokeStyle = this.paper.lane;
      ctx.lineWidth = 26;
      ctx.stroke(d);
      const c = readable(state.sheet.accent, this.paper.lane, 4);
      ctx.fillStyle = c;
      ctx.strokeStyle = c;
      ctx.lineWidth = 10;
      ctx.stroke(d);
      ctx.fill(d);
    });
  }

  /** A ripple runs from the guide to the goal, so the way to go is visible without words. */
  private drawArrows(ctx: Ctx, state: MagicTraceEngineState): void {
    const image = this.arrowSprite(state);
    const px = this.track * 0.72;
    for (let i = 0; i < this.arrows.length; i++) {
      const a = this.arrows[i];
      if (a.at < this.inkAt + 1.6) continue;
      const wave = this.still ? 0 : Math.max(0, Math.sin(this.time * 3.4 - i * 0.85));
      const k = (1 + wave * wave * 0.42) * px;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);
      ctx.drawImage(image, -k / 2, -k / 2, k, k);
      ctx.restore();
    }
  }

  private drawGuide(ctx: Ctx, state: MagicTraceEngineState, dt: number): void {
    const pose = getGuidePose(state);
    if (!pose || !this.guideArt || !this.guide) return;
    const size = this.size;
    const box = this.guideSize();
    const dots = state.sheet.mode === 'dots';
    let x = pose.x * size;
    let y = pose.y * size;

    if (dots) {
      const off = this.dotRadius * 1.5;
      const inside = (v: number) => Math.max(box * 0.56, Math.min(size - box * 0.56, v));
      const tx = inside(x + (x > size * 0.72 ? -off : off));
      const ty = inside(y - off);
      const k = this.guideKnown && !this.still ? Math.min(1, dt * 9) : 1;
      x = lerp(this.guideX, tx, k);
      y = lerp(this.guideY, ty, k);
    } else {
      const pts = this.paths[this.strokeNo];
      const a = pts[Math.floor(this.inkAt)];
      const b = pts[Math.min(pts.length - 1, Math.floor(this.inkAt) + 1)];
      const t = this.inkAt % 1;
      x = lerp(a.x, b.x, t) * size;
      y = lerp(a.y, b.y, t) * size;
    }
    this.guideX = x;
    this.guideY = y;
    this.guideKnown = true;

    if (this.hop < 1 && !dots) {
      this.hop = Math.min(1, this.hop + dt * 3.4);
      const k = 1 - (1 - this.hop) ** 3;
      x = lerp(this.hopX, x, k);
      y = lerp(this.hopY, y, k) - Math.sin(this.hop * Math.PI) * size * 0.07;
    }

    const waiting = !state.isPointerDown && !this.still;
    if (!dots && !state.isPointerDown) {
      ctx.strokeStyle = this.ringColor(state);
      ctx.lineWidth = Math.max(3, size * 0.007);
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, box * (waiting ? 0.66 + Math.sin(this.time * 5) * 0.06 : 0.66), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const look = GUIDE_LOOKS[this.guide];
    const c = Math.cos(pose.angle);
    if (Math.abs(c) > 0.25) this.facing = c < 0 ? -1 : 1;
    const k = box / (look.reach * 2);
    ctx.save();
    ctx.translate(x, y - (waiting ? Math.abs(Math.sin(this.time * 4)) * box * 0.09 : 0));
    if (look.turns) ctx.rotate(pose.angle + Math.PI / 2);
    else if (state.isPointerDown && !this.still) ctx.rotate(Math.sin(this.time * 13) * 0.07);
    ctx.scale(look.turns ? k : k * this.facing, k);
    ctx.translate(-look.x, -look.y);
    this.guideArt.draw(ctx, this.time, this.still);
    ctx.restore();
  }

  private ring = '';
  private ringFor = '';
  private ringColor(state: MagicTraceEngineState): string {
    const key = state.sheet.accent + this.paper.base;
    if (this.ringFor !== key) {
      this.ringFor = key;
      this.ring = readable(state.sheet.accent, this.paper.base, 3);
    }
    return this.ring;
  }

  /* ---- connect the dots ---- */

  private get dotRadius(): number {
    return Math.max(17, this.size * 0.045);
  }

  private dot(kind: 'todo' | 'next', n: number, state: MagicTraceEngineState): HTMLCanvasElement {
    const px = this.dotRadius * 2.6;
    return this.sprite(`dot ${kind} ${n} ${this.fontReady}`, px, px, (ctx) => {
      const r = this.dotRadius;
      const strong = readable(state.sheet.accent, '#ffffff', 4.6);
      ctx.translate(px / 2, px / 2);
      ctx.fillStyle = kind === 'next' ? strong : '#ffffff';
      ctx.strokeStyle = kind === 'next' ? '#ffffff' : this.paper.pencil;
      ctx.lineWidth = kind === 'next' ? 4 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, kind === 'next' ? r * 1.08 : r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (kind === 'next') {
        ctx.strokeStyle = strong;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.08 + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = kind === 'next' ? '#ffffff' : '#474d78';
      ctx.font = `700 ${Math.round(r * 1.12)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n), 0, r * 0.06);
    });
  }

  private drawDots(ctx: Ctx, state: MagicTraceEngineState): void {
    const size = this.size;
    const dots = state.sheet.dots ?? [];
    const next = state.connectedDots;
    const from = dots[next - 1];
    const to = dots[next];
    if (from && to) {
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const len = Math.hypot(to.x - from.x, to.y - from.y) * size;
      ctx.save();
      ctx.translate(from.x * size, from.y * size);
      ctx.rotate(angle);
      const image = this.arrowSprite(state);
      const px = this.track * 0.62;
      const count = Math.max(1, Math.floor(len / (px * 1.15)) - 1);
      for (let i = 0; i < count; i++) {
        const wave = this.still ? 0 : Math.max(0, Math.sin(this.time * 3.4 - i * 0.85));
        const k = px * (0.86 + wave * wave * 0.36);
        ctx.drawImage(image, ((i + 1) / (count + 1)) * len - k / 2, -k / 2, k, k);
      }
      ctx.restore();
      if (state.isPointerDown && state.activePointer) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = this.ringColor(state);
        ctx.lineCap = 'round';
        ctx.lineWidth = this.track * 0.4;
        ctx.beginPath();
        ctx.moveTo(from.x * size, from.y * size);
        ctx.lineTo(state.activePointer.x * size, state.activePointer.y * size);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.drawImage(this.ink!, 0, 0, size, size);
    this.stroke?.tip(ctx);

    const px = this.dotRadius * 2.6;
    for (let i = dots.length - 1; i >= 0; i--) {
      const x = dots[i].x * size;
      const y = dots[i].y * size;
      if (i < next) {
        const s = this.dotRadius * 2.2;
        ctx.drawImage(this.drawing('done', s, () => plumpStar('#ffc933', 40)), x - s / 2, y - s / 2, s, s);
        continue;
      }
      if (i === next && !this.still) {
        const beat = (this.time * 0.9) % 1;
        ctx.globalAlpha = (1 - beat) * 0.7;
        ctx.strokeStyle = this.ringColor(state);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, this.dotRadius * (1.1 + beat * 0.9), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const k = i === next && !this.still ? px * (1 + Math.sin(this.time * 6) * 0.05) : px;
      ctx.drawImage(this.dot(i === next ? 'next' : 'todo', i + 1, state), x - k / 2, y - k / 2, k, k);
    }
  }

  /* ---- rubbing the colours free ---- */

  private page(state: MagicTraceEngineState, withPicture: boolean): HTMLCanvasElement {
    return this.layer((ctx) => {
      const size = this.size;
      const picture = pictureOf(state.sheet.artworkId);
      paintSheet(ctx, size, size, 'plain', this.paper);
      ctx.save();
      ctx.scale(size / 100, size / 100);
      paintScene(ctx, picture.scene, this.paper);
      if (withPicture) for (const part of picture.parts) paintShapes(ctx, part.shapes);
      ctx.restore();
      paintGrain(ctx, size * this.dpr, size * this.dpr);
    });
  }

  private drawReveal(ctx: Ctx, state: MagicTraceEngineState): void {
    const size = this.size;
    if (!this.painted) this.painted = this.page(state, true);
    if (!this.revealed) {
      this.revealed = this.layer((c) => {
        paintSheet(c, size, size, 'plain', this.paper);
        c.globalAlpha = 0.5;
        c.drawImage(this.ink!, 0, 0, size, size);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'multiply';
        c.drawImage(this.sketch(state), 0, 0, size, size);
        c.globalCompositeOperation = 'source-over';
      });
      this.revealedPoints = 0;
    }
    for (; this.revealedPoints < state.revealBrushPoints.length; this.revealedPoints++) {
      this.rub(state.revealBrushPoints[this.revealedPoints]);
    }
    ctx.drawImage(this.revealed, 0, 0, size, size);
    this.drawProgress(ctx, state.revealProgress / MAGIC_REVEAL_THRESHOLD);
  }

  /** Copies one brush dab of the finished page onto the pencil page. */
  private rub(p: Point2D): void {
    const r = MAGIC_REVEAL_BRUSH_RADIUS * this.size * 1.12;
    const px = Math.ceil(r * 2 * this.dpr);
    this.dab ??= canvasOf(px, px, (ctx) => {
      ctx.translate(px / 2, px / 2);
      ctx.scale(px / 200, px / 200);
      const rnd = seeded(17);
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * Math.PI * 2;
        const far = 82 + rnd() * 12;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * far, Math.sin(a) * far, 4 + rnd() * 8, 2 + rnd() * 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    this.scrap ??= canvasOf(px, px, () => undefined);
    const ctx = this.scrap.getContext('2d')!;
    const x = Math.round(p.x * this.size * this.dpr - px / 2);
    const y = Math.round(p.y * this.size * this.dpr - px / 2);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.dab, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(this.painted!, -x, -y);
    const out = this.revealed!.getContext('2d')!;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.globalAlpha = 1;
    out.drawImage(this.scrap, x, y);
  }

  private drawProgress(ctx: Ctx, share: number): void {
    const size = this.size;
    const w = size * 0.56;
    const h = Math.max(20, size * 0.05);
    const x = (size - w) / 2;
    const y = size * 0.035;
    const pad = h * 0.2;
    const empty = this.sprite('bar', w + 8, h + 10, (c) => {
      c.translate(4, 3);
      c.fillStyle = '#474d78';
      c.fill(pathOf(slab(0, 3, w, h, h * 0.36)));
      c.fillStyle = '#ffffff';
      c.fill(pathOf(slab(0, 0, w, h, h * 0.36)));
      c.strokeStyle = '#474d78';
      c.lineWidth = 2.4;
      c.stroke(pathOf(slab(0, 0, w, h, h * 0.36)));
    });
    ctx.drawImage(empty, x - 4, y - 3, w + 8, h + 10);
    const inner = w - pad * 2;
    const full = this.sprite('bar full', inner, h - pad * 2, (c) => {
      const tall = h - pad * 2;
      const pen = new InkStroke(c, this.box, 'rainbow', tall, tall / 2, tall / 2);
      pen.to(inner - tall / 2, tall / 2);
      pen.end();
    });
    const k = Math.max(0.09, Math.min(1, share));
    ctx.drawImage(full, 0, 0, full.width * k, full.height, x + pad, y + pad, inner * k, h - pad * 2);
  }

  /* ---- the picture comes alive ---- */

  private drawCelebration(ctx: Ctx, state: MagicTraceEngineState): void {
    const size = this.size;
    const hero = (this.hero ??= livePicture(state.sheet.artworkId, (size * this.dpr) / 100));
    const stage = (this.stage ??= this.page(state, false));
    if (!this.partying) {
      this.partying = true;
      this.pinned = false;
      this.painted = null;
      this.revealed = null;
      this.board = null;
      this.boardStroke = -1;
      this.scrap = null;
      this.sprites.delete('card');
    }
    ctx.drawImage(stage, 0, 0, size, size);

    const t = state.celebrateTime;
    const instant = state.sheet.revealMode === 'instant';
    const pop = this.still || t >= 0.42 ? 1 : 0.62 + 0.46 * Math.sin((t / 0.42) * Math.PI * 0.63);
    const k = (size / 100) * pop * (instant ? 0.86 : 0.94);
    const bounce = this.still ? 0 : Math.sin(this.time * 3.8) * 1.4;
    ctx.save();
    ctx.translate(size * (instant ? 0.53 : 0.5), size * (instant ? 0.55 : 0.51));
    if (!this.still) ctx.rotate(Math.sin(this.time * 2.6) * 0.035);
    ctx.scale(k, k);
    ctx.translate(-50, -50 + bounce);
    hero.draw(ctx, this.time, this.still);
    ctx.restore();

    if (instant && !this.pinned) {
      this.drawKeepsake(ctx, pop);
      if (pop === 1) {
        // From now on it is part of the page.
        this.drawKeepsake(stage.getContext('2d')!, 1);
        this.pinned = true;
      }
    }
    this.drawBalloons(ctx, state);
  }

  private pinned = false;

  /** The line the child just made, on a small card in the corner. */
  private drawKeepsake(ctx: Ctx, pop: number): void {
    const size = this.size;
    const w = size * 0.27;
    const card = this.sprite('card', w + 12, w + 20, (c) => {
      c.fillStyle = 'rgba(60, 45, 70, 0.28)';
      c.fillRect(8, 13, w, w);
      c.fillStyle = '#ffffff';
      c.fillRect(6, 10, w, w);
      c.save();
      c.translate(6, 10);
      c.scale(0.92, 0.92);
      c.translate(w * 0.043, w * 0.043);
      c.beginPath();
      c.rect(0, 0, w, w);
      c.clip();
      paintSheet(c, w, w, 'ruled', PAPER.light);
      c.restore();
      c.drawImage(this.ink!, 6 + w * 0.04, 10 + w * 0.04, w * 0.92, w * 0.92);
      c.fillStyle = 'rgba(242, 140, 56, 0.82)';
      c.fillRect(w * 0.34, 1, w * 0.36, 17);
    });
    ctx.save();
    ctx.translate(size * 0.19, size * 0.2);
    ctx.rotate(-0.09);
    ctx.scale(pop, pop);
    ctx.drawImage(card, -w / 2 - 6, -w / 2 - 10, w + 12, w + 20);
    ctx.restore();
  }

  private drawBalloons(ctx: Ctx, state: MagicTraceEngineState): void {
    const size = this.size;
    for (const b of state.balloons) {
      const x = (b.x + Math.sin(state.celebrateTime * 2.2 + b.wobblePhase) * 0.03) * size;
      const y = b.y * size;
      const r = size * 0.074;
      if (b.popped) {
        if (b.popAnim >= 1) continue;
        ctx.globalAlpha = 1 - b.popAnim;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, r * (1 + b.popAnim * 1.1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      if (y > size * 1.25) continue;
      const balloon = b.shape === 'balloon';
      const w = r * (balloon ? 2.3 : 2.9);
      const h = balloon ? r * 3.7 : w;
      const image = this.sprite(`${b.shape}${b.color}`, w, h, (c) => {
        const shapes = balloon ? balloonShapes(b.color) : paperStarShapes(b.color);
        c.scale(h / 100, h / 100);
        c.translate((w / h) * 50 - 50, 0);
        if (balloon) {
          c.translate(3, 3);
          c.scale(0.94, 0.94);
        }
        paintCut(c, shapes, '#ffffff', 2.6);
        paintShapes(c, shapes);
      });
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(state.celebrateTime * (balloon ? 1.8 : 3) + b.wobblePhase) * (balloon ? 0.08 : 0.25));
      ctx.drawImage(image, -w / 2, balloon ? -h * 0.42 : -h * 0.52, w, h);
      ctx.restore();
    }
  }

  /* ---- on top of everything ---- */

  private drawHand(ctx: Ctx, demo: Point2D, state: MagicTraceEngineState): void {
    const size = this.size;
    let { x, y } = demo;
    if (this.still) {
      const pose = getGuidePose(state);
      if (pose) ({ x, y } = pose);
    }
    x *= size;
    y *= size;
    const px = Math.max(54, size * 0.15);
    const image = this.sprite('hand', px, px, (c) => {
      c.scale(px / 108, px / 108);
      c.translate(4, 4);
      paintShapes(c, HAND);
    });
    ctx.fillStyle = 'rgba(255, 201, 51, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, size * (this.still ? 0.045 : 0.04 + Math.abs(Math.sin(this.time * 4)) * 0.014), 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(image, x - px * 0.5, y - px * 0.1, px, px);
  }

  private spark(color: string): HTMLCanvasElement {
    return this.sprite(`spark${color}`, 24, 24, (c) => {
      c.scale(0.24, 0.24);
      c.lineJoin = 'round';
      const d = pathOf('M50 4L61 39L96 50L61 61L50 96L39 61L4 50L39 39Z');
      c.fillStyle = color;
      c.fill(d);
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fill(pathOf(oval(50, 50, 10)));
    });
  }

  private drawParticles(ctx: Ctx): void {
    if (!this.particles.length) return;
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.kind === 'scrap' ? Math.min(1, alpha * 2.5) : alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 5 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 1.7), 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      const c = Math.cos(p.rot) * this.dpr;
      const s = Math.sin(p.rot) * this.dpr;
      ctx.setTransform(c, s, -s, c, p.x * this.dpr, p.y * this.dpr);
      if (p.kind === 'scrap') {
        // Paper scraps flutter: the sine squeezes them as if they turned over.
        const h = p.size * (0.2 + 0.5 * Math.abs(Math.sin(p.rot * 1.7 + p.size)));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -h / 2, p.size, h);
      } else {
        ctx.drawImage(this.spark(p.color), -p.size / 2, -p.size / 2, p.size, p.size);
      }
    }
    ctx.restore();
  }
}
