import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { BrushBox, InkStroke } from './brushes';
import { getMagicTraceSheet } from './catalog';
import { MAGIC_BRUSHES, getBrushDef } from './cosmetics';
import { MGC_ICONS } from './icons';
import { PAPER, paintSheet } from './paper';
import { stickerImage } from './stage';
import { toolButton, trayCrayon } from './tools';
import type { MagicBrushId, Point2D } from './types';

export interface FreeDrawViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onBackToShelf: () => void;
}

interface FreeStroke {
  brushId: MagicBrushId;
  tint?: string;
  sizeNorm: number;
  points: Point2D[];
}

interface PlacedSticker {
  id: number;
  artworkId: string;
  sfxVariant: number;
  x: number;
  y: number;
  /** 1 when touched, falls to 0 while the sticker bounces. */
  boop: number;
}

const PAINTS = [
  { color: '#EF4444', name: 'Red' },
  { color: '#FB923C', name: 'Orange' },
  { color: '#FACC15', name: 'Yellow' },
  { color: '#22C55E', name: 'Green' },
  { color: '#38BDF8', name: 'Blue' },
  { color: '#6366F1', name: 'Purple' },
  { color: '#EC4899', name: 'Pink' },
  { color: '#334155', name: 'Black' },
];

const STARTER_STAMPS = ['shape-star', 'shape-heart', 'draw-rainbow'];
const STAMP_PX = 68;

/** Follows the finger through the middles of its points, so that corners come out round. */
class Pen {
  private readonly ink: InkStroke;
  private midX: number;
  private midY: number;

  constructor(
    ctx: CanvasRenderingContext2D,
    box: BrushBox,
    stroke: FreeStroke,
    width: number,
    private lastX: number,
    private lastY: number
  ) {
    this.ink = new InkStroke(ctx, box, stroke.brushId, width, lastX, lastY, stroke.tint);
    this.midX = lastX;
    this.midY = lastY;
  }

  to(x: number, y: number): void {
    const mx = (this.lastX + x) / 2;
    const my = (this.lastY + y) / 2;
    const steps = Math.max(1, Math.ceil(Math.hypot(mx - this.midX, my - this.midY) / 5));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      this.ink.to(
        u * u * this.midX + 2 * u * t * this.lastX + t * t * mx,
        u * u * this.midY + 2 * u * t * this.lastY + t * t * my
      );
    }
    this.midX = mx;
    this.midY = my;
    this.lastX = x;
    this.lastY = y;
  }

  tip(ctx: CanvasRenderingContext2D): void {
    this.ink.tip(ctx);
  }

  end(): void {
    this.ink.to(this.lastX, this.lastY);
    this.ink.end();
  }
}

/** A blank sheet for free drawing, with every crayon won so far and the stickers as stamps. */
export function mountFreeDrawView({ container, profileId, onBackToShelf }: FreeDrawViewOptions): () => void {
  const strokes: FreeStroke[] = [];
  const stickers: PlacedSticker[] = [];
  const history: ('stroke' | 'sticker')[] = [];
  const stickerArt = new Map<string, HTMLCanvasElement>();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let active: FreeStroke | null = null;
  let pen: Pen | null = null;
  let color = PAINTS[0].color;
  let chunky = false;
  let stampId: string | null = null;
  let drawerOpen = false;
  let stampKey = '';
  let nextStickerId = 1;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let box = new BrushBox(1);
  let time = 0;
  let stale = true;
  let lastFrameMs = performance.now();
  let lastNoteMs = 0;
  let noteStep = 0;
  let rafId: number | null = null;

  container.innerHTML = `
    <div class="mgc-root mgc-desk mgc-freedraw">
      <header class="mgc-bar">
        <button class="mgc-btn" type="button" data-do="back" aria-label="Back to sheets">${MGC_ICONS.back}</button>
        <span class="mgc-gap"></span>
        <button class="mgc-btn" type="button" data-do="size" aria-label="Big brush">${MGC_ICONS.sizeSmall}</button>
        <button class="mgc-btn" type="button" data-do="stamps" aria-label="Stamps">${MGC_ICONS.stamp}</button>
        <button class="mgc-btn" type="button" data-do="undo" aria-label="Undo">${MGC_ICONS.undo}</button>
        <button class="mgc-btn" type="button" data-do="clear" aria-label="Clean sheet">${MGC_ICONS.eraser}</button>
      </header>
      <main class="mgc-work mgc-work--free">
        <div class="mgc-pad">
          <canvas aria-hidden="true"></canvas>
          <canvas aria-hidden="true"></canvas>
          <canvas role="img" aria-label="Free Draw"></canvas>
          <div class="mgc-stamps" role="group" aria-label="Stamps" hidden></div>
        </div>
        <aside class="mgc-tray mgc-tray--free">
          <div class="mgc-tools mgc-tools--brush" role="group" aria-label="Brushes"></div>
          <div class="mgc-paints" role="group" aria-label="Colours">
            ${PAINTS.map(
              (p) =>
                `<button class="mgc-paint" type="button" data-color="${p.color}" style="--mgc-paint: ${p.color}" aria-label="${p.name}"></button>`
            ).join('')}
          </div>
        </aside>
      </main>
    </div>
  `;

  const root = container.querySelector<HTMLElement>('.mgc-freedraw')!;
  const pad = root.querySelector<HTMLElement>('.mgc-pad')!;
  const layers = Array.from(pad.querySelectorAll('canvas'));
  const [paperCtx, inkCtx, topCtx] = layers.map((c) => c.getContext('2d')!);
  const top = layers[2];
  const drawer = root.querySelector<HTMLElement>('.mgc-stamps')!;
  const sizeBtn = root.querySelector<HTMLButtonElement>('[data-do="size"]')!;
  const stampBtn = root.querySelector<HTMLButtonElement>('[data-do="stamps"]')!;
  const paints = Array.from(root.querySelectorAll<HTMLButtonElement>('.mgc-paint'));

  const progress = () => appStore.getProfile(profileId).magicTrace;

  const brushes = MAGIC_BRUSHES.map((b) =>
    toolButton(root.querySelector('.mgc-tools--brush')!, {
      id: b.id,
      kind: 'brush',
      label: b.label,
      image: () => trayCrayon(b.id),
      onPick: () => {
        const unlocked = progress().unlockedBrushIds.includes(b.id);
        if (unlocked) {
          audioManager.playTap();
          stampId = null;
          drawerOpen = false;
          appStore.setMagicTraceBrush(profileId, b.id);
          sync();
        } else {
          audioManager.playWrongBoop();
        }
        return unlocked;
      },
    })
  );

  const art = (artworkId: string): HTMLCanvasElement => {
    let image = stickerArt.get(artworkId);
    if (!image) {
      image = stickerImage(artworkId, Math.round(stickerSize() * 1.18 * dpr));
      stickerArt.set(artworkId, image);
    }
    return image;
  };

  /** Three starter stamps, then one for every different picture the child has finished. */
  const fillDrawer = () => {
    const seen = new Set<string>();
    const sheets = [...new Set([...STARTER_STAMPS, ...progress().completedSheetIds])]
      .map((id) => getMagicTraceSheet(id))
      .filter((s) => !seen.has(s.artworkId) && seen.add(s.artworkId));
    const key = sheets.map((s) => s.id).join();
    if (key !== stampKey) {
      stampKey = key;
      drawer.replaceChildren(
        ...sheets.map((s) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mgc-stamp';
          btn.dataset.stamp = s.id;
          btn.setAttribute('aria-label', s.title);
          btn.append(stickerImage(s.artworkId, STAMP_PX * Math.min(2, window.devicePixelRatio || 1)));
          return btn;
        })
      );
    }
    drawer.querySelectorAll<HTMLElement>('.mgc-stamp').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.stamp === stampId));
    });
  };

  const sync = () => {
    const mt = progress();
    sizeBtn.innerHTML = chunky ? MGC_ICONS.sizeBig : MGC_ICONS.sizeSmall;
    sizeBtn.setAttribute('aria-pressed', String(chunky));
    stampBtn.setAttribute('aria-pressed', String(drawerOpen || stampId !== null));
    for (const b of brushes) {
      b.sync(mt.unlockedBrushIds.includes(b.id), stampId === null && mt.selectedBrushId === b.id);
    }
    const useful = getBrushDef(mt.selectedBrushId).tintable && stampId === null;
    for (const p of paints) {
      p.disabled = !useful;
      p.setAttribute('aria-pressed', String(useful && p.dataset.color === color));
    }
    if (drawerOpen) fillDrawer();
    drawer.hidden = !drawerOpen;
  };

  const stickerSize = () => Math.max(66, Math.min(112, Math.min(width, height) * 0.22));

  const penFor = (stroke: FreeStroke): Pen => {
    const thick = Math.max(10, stroke.sizeNorm * Math.min(width, height));
    return new Pen(inkCtx, box, stroke, thick, stroke.points[0].x * width, stroke.points[0].y * height);
  };

  const repaintInk = () => {
    inkCtx.clearRect(0, 0, width, height);
    for (const stroke of strokes) {
      const p = penFor(stroke);
      for (let i = 1; i < stroke.points.length; i++) p.to(stroke.points[i].x * width, stroke.points[i].y * height);
      if (stroke === active) pen = p;
      else p.end();
    }
    stale = true;
  };

  const resize = () => {
    const w = Math.max(260, Math.floor(pad.clientWidth || 480));
    const h = Math.max(220, Math.floor(pad.clientHeight || 360));
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (w === width && h === height && ratio === dpr) return;
    width = w;
    height = h;
    dpr = ratio;
    for (const canvas of layers) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    box.release();
    box = new BrushBox(dpr);
    stickerArt.clear();
    paintSheet(paperCtx, width, height, 'plain', PAPER[getTheme()]);
    repaintInk();
  };

  const toNormalized = (e: PointerEvent): Point2D => {
    const rect = top.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  /** The sticker on top wins. */
  const stickerAt = (pt: Point2D): PlacedSticker | undefined =>
    [...stickers].reverse().find((s) => Math.hypot(pt.x - s.x, pt.y - s.y) <= 0.085);

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    const pt = toNormalized(e);

    if (drawerOpen) {
      drawerOpen = false;
      sync();
    }

    if (stampId) {
      const sheet = getMagicTraceSheet(stampId);
      stickers.push({
        id: nextStickerId++,
        artworkId: sheet.artworkId,
        sfxVariant: sheet.sfxVariant,
        x: pt.x,
        y: pt.y,
        boop: 1,
      });
      history.push('sticker');
      audioManager.playMagicStickerBoop(sheet.sfxVariant);
      return;
    }

    const touched = stickerAt(pt);
    if (touched) {
      touched.boop = 1;
      audioManager.playMagicStickerBoop(touched.sfxVariant);
    }

    try {
      top.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer
    }

    const brush = getBrushDef(progress().selectedBrushId);
    pen?.end();
    active = {
      brushId: brush.id,
      tint: brush.tintable ? color : undefined,
      sizeNorm: chunky ? 0.068 : 0.04,
      points: [pt],
    };
    strokes.push(active);
    history.push('stroke');
    pen = penFor(active);
    audioManager.playTraceNote(noteStep++);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!active) return;
    e.preventDefault();
    const pt = toNormalized(e);
    const prev = active.points[active.points.length - 1];
    if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.008) return;
    active.points.push(pt);
    pen?.to(pt.x * width, pt.y * height);
    const now = performance.now();
    if (now - lastNoteMs >= 110) {
      lastNoteMs = now;
      audioManager.playTraceNote(noteStep++);
    }
  };

  const onPointerUp = () => {
    pen?.end();
    pen = null;
    active = null;
    stale = true;
  };

  const onClick = (e: MouseEvent) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-do], [data-color], [data-stamp]');
    if (!btn) return;
    const { color: paint, stamp } = btn.dataset;
    const action = btn.dataset.do;
    if (stamp) {
      audioManager.playMagicStickerBoop(getMagicTraceSheet(stamp).sfxVariant);
      stampId = stampId === stamp ? null : stamp;
      drawerOpen = false;
      sync();
      stampBtn.focus({ preventScroll: true });
      return;
    }
    if (action === 'clear') {
      audioManager.playRevealWhoosh();
      strokes.length = 0;
      stickers.length = 0;
      history.length = 0;
      repaintInk();
      return;
    }
    audioManager.playTap();
    if (paint) {
      color = paint;
    } else if (action === 'back') {
      onBackToShelf();
      return;
    } else if (action === 'size') {
      chunky = !chunky;
    } else if (action === 'stamps') {
      if (stampId && !drawerOpen) stampId = null;
      else drawerOpen = !drawerOpen;
    } else if (action === 'undo') {
      const last = history.pop();
      if (last === 'stroke') {
        strokes.pop();
        repaintInk();
      } else if (last === 'sticker') {
        stickers.pop();
        stale = true;
      }
    }
    sync();
  };

  top.addEventListener('pointerdown', onPointerDown);
  top.addEventListener('pointermove', onPointerMove);
  top.addEventListener('pointerup', onPointerUp);
  top.addEventListener('pointercancel', onPointerUp);
  root.addEventListener('click', onClick);

  sync();
  resize();

  const observer = new ResizeObserver(resize);
  observer.observe(pad);
  const unsubStore = appStore.subscribe(sync);
  const unsubTheme = subscribeTheme((mode) => paintSheet(paperCtx, width, height, 'plain', PAPER[mode]));

  const drawTop = (dt: number) => {
    topCtx.clearRect(0, 0, width, height);
    pen?.tip(topCtx);
    const size = stickerSize() * 1.18;
    for (const s of stickers) {
      s.boop = Math.max(0, s.boop - dt * 2.4);
      const k = size * (s.boop > 0 ? 1 + Math.sin(s.boop * Math.PI) * 0.28 : 1);
      topCtx.save();
      topCtx.translate(s.x * width, s.y * height);
      if (!still) topCtx.rotate(Math.sin((time + s.id) * 2.2) * 0.06);
      topCtx.drawImage(art(s.artworkId), -k / 2, -k / 2, k, k);
      topCtx.restore();
    }
  };

  const frame = (now: number) => {
    const dt = Math.min(0.06, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    time += dt;
    const lively = pen !== null || (still ? stickers.some((s) => s.boop > 0) : stickers.length > 0);
    if (lively || stale) {
      stale = false;
      drawTop(dt);
    }
    rafId = window.requestAnimationFrame(frame);
  };
  rafId = window.requestAnimationFrame(frame);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    observer.disconnect();
    unsubStore();
    unsubTheme();
    box.release();
    stickerArt.clear();
    for (const canvas of layers) {
      canvas.width = 0;
      canvas.height = 0;
    }
    top.removeEventListener('pointerdown', onPointerDown);
    top.removeEventListener('pointermove', onPointerMove);
    top.removeEventListener('pointerup', onPointerUp);
    top.removeEventListener('pointercancel', onPointerUp);
    root.removeEventListener('click', onClick);
  };
}
