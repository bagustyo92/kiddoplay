import { GUIDE_LOOKS, guideParts } from './artwork';
import { BrushBox, brushColor, strokeAlong } from './brushes';
import { ALL_CHARACTER_GUIDE_IDS, ALL_MAGIC_BRUSH_IDS } from './cosmetics';
import { GIFT } from './icons';
import { INK, canvasOf, mark, mix, paintCut, paintShapes, pathOf, slab, solid } from './shapes';
import type { CharacterGuideId, MagicBrushId } from './types';

const dpr = () => Math.min(2, window.devicePixelRatio || 1);

/** A crayon whose barrel is filled with the very ink it leaves on paper. */
export function crayonImage(id: MagicBrushId, px: number): HTMLCanvasElement {
  const scale = (px * dpr()) / 100;
  const color = brushColor(id);
  return canvasOf(px * dpr(), px * dpr(), (ctx) => {
    ctx.scale(scale, scale);
    ctx.translate(50, 50);
    ctx.rotate(-0.72);
    ctx.scale(0.88, 0.88);
    ctx.translate(-51, -50);
    paintShapes(ctx, [
      solid('M28 34.500L0 45C-5 47 -5 53 0 55L28 65.500Z', mix(color, '#ffffff', 0.18), 2, 3),
      solid(slab(24, 32, 82, 36, 5), '#ffffff', 0, 3),
    ]);
    ctx.save();
    ctx.clip(pathOf(slab(25.5, 33.5, 79, 33, 4)));
    const box = new BrushBox(scale * 0.88);
    strokeAlong(ctx, box, id, 36, [
      { x: 4, y: 50 },
      { x: 60, y: 50 },
      { x: 126, y: 50 },
    ]);
    box.release();
    ctx.restore();
    paintShapes(ctx, [
      mark(slab(33, 33.4, 7, 33.2, 0.5) + slab(90, 33.4, 7, 33.2, 0.5), mix(color, INK, 0.45)),
      { d: slab(24, 32, 82, 36, 5), stroke: mix(color, INK, 0.62), width: 3 },
      { d: 'M46 38.5H84', stroke: '#ffffff', width: 3.4, alpha: 0.6 },
    ]);
  });
}

/** One wavy line of ink, as the brush would draw it. */
export function swatchImage(id: MagicBrushId, width: number, height: number): HTMLCanvasElement {
  const k = dpr();
  return canvasOf(width * k, height * k, (ctx) => {
    ctx.scale(k, k);
    const box = new BrushBox(k);
    const thick = height * 0.36;
    const points = Array.from({ length: 41 }, (_, i) => ({
      x: thick + ((width - thick * 2) * i) / 40,
      y: height / 2 - Math.sin((i / 40) * Math.PI * 2) * (height / 2 - thick * 0.72),
    }));
    strokeAlong(ctx, box, id, thick, points);
    box.release();
  });
}

export function guideImage(id: CharacterGuideId, px: number): HTMLCanvasElement {
  const look = GUIDE_LOOKS[id];
  const shapes = guideParts(id).flatMap((p) => p.shapes);
  return canvasOf(px * dpr(), px * dpr(), (ctx) => {
    const scale = (px * dpr()) / (look.reach * 2 + 14);
    ctx.scale(scale, scale);
    ctx.translate(look.reach + 7 - look.x, look.reach + 7 - look.y);
    paintCut(ctx, shapes, '#ffffff', 3.4);
    paintShapes(ctx, shapes);
  });
}

const giftImage = (px: number): HTMLCanvasElement =>
  canvasOf(px * dpr(), px * dpr(), (ctx) => {
    ctx.scale((px * dpr()) / 100, (px * dpr()) / 100);
    paintShapes(ctx, GIFT);
  });

const TOOL_PX = 60;
const tools = new Map<string, HTMLCanvasElement>();

function kept(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
  let image = tools.get(key);
  if (!image) tools.set(key, (image = make()));
  return image;
}

/**
 * Tray pictures live as long as the game is open: every screen has the same tray, and only
 * one screen is up at a time, so the same canvas moves from tray to tray.
 */
export const trayCrayon = (id: MagicBrushId): HTMLCanvasElement => kept(id, () => crayonImage(id, TOOL_PX));
export const trayGuide = (id: CharacterGuideId): HTMLCanvasElement => kept(id, () => guideImage(id, TOOL_PX));

/** Jobs that paint the trays ahead of time. */
export const trayChores = (): (() => void)[] => [
  ...ALL_MAGIC_BRUSH_IDS.map((id) => () => void trayCrayon(id)),
  ...ALL_CHARACTER_GUIDE_IDS.map((id) => () => void trayGuide(id)),
];

export const releaseTools = (): void => tools.clear();

export interface ToolButton {
  id: string;
  sync(unlocked: boolean, selected: boolean): void;
}

interface ToolOptions {
  id: string;
  kind: 'brush' | 'guide';
  label: string;
  image: () => HTMLCanvasElement;
  /** Returns false when the tool is still a present; the button then shakes its head. */
  onPick: () => boolean;
}

/** One crayon or guide in a tray. A tool that is not won yet lies there as a present. */
export function toolButton(tray: HTMLElement, { id, kind, label, image, onPick }: ToolOptions): ToolButton {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `mgc-tool mgc-tool--${kind}`;
  btn.dataset[kind] = id;
  tray.append(btn);
  let shown: boolean | null = null;
  btn.addEventListener('click', () => {
    if (onPick()) return;
    btn.classList.remove('is-no');
    void btn.offsetWidth;
    btn.classList.add('is-no');
  });
  return {
    id,
    sync(unlocked, selected) {
      if (shown !== unlocked) {
        shown = unlocked;
        btn.replaceChildren(unlocked ? image() : giftImage(TOOL_PX));
        btn.setAttribute('aria-label', unlocked ? label : `${label}, locked`);
        btn.classList.toggle('is-locked', !unlocked);
      }
      btn.classList.toggle('is-on', selected);
      btn.setAttribute('aria-pressed', String(selected));
    },
  };
}
