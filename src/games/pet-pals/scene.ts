import type { Brush, StageBrush } from './brush';
import { drawParticles } from './effects';
import { feelingOf } from './faces';
import { ballShapes, drawItem, plasterShapes } from './itemArt';
import { drawPet } from './petArt';
import type { Bounds } from './rooms';
import {
  BENTO_BOX,
  drawBentoBox,
  drawBrushReminder,
  drawBubble,
  drawBug,
  drawDirt,
  drawDuckling,
  drawFoam,
  drawHeldTool,
  drawQuilt,
  drawScratch,
  drawSmudge,
  drawThought,
  drawThoughtDot,
  drawTub,
  drawTwinkle,
} from './stationArt';
import type { PetPalsState } from './types';

const clamp = (v: number, reach: number) => Math.max(-reach, Math.min(reach, v));

const PET_SCALE = { bath: 1.04, bento: 0.92, care: 1.24, play: 1.04 } as const;

function pet(b: Brush, s: PetPalsState, still: boolean): void {
  const t = still ? 0 : s.elapsed;
  const x = s.petX + s.petOffsetX;
  const y = s.petY + s.petOffsetY;
  const watchesBall = !s.cursorActive && s.station === 'play' && s.playBall.active;
  const lookX = s.cursorActive ? s.cursorX : watchesBall ? s.playBall.x : s.petX;
  const lookY = s.cursorActive ? s.cursorY : watchesBall ? s.playBall.y : s.petY - 24;
  const breath = Math.sin(t * 2.7) * 0.02;
  const scale = PET_SCALE[s.station];
  b.push(x, y, 0, s.petScaleX * scale * (1 + breath), s.petScaleY * scale * (1 - breath));
  drawPet(b, {
    petId: s.petId,
    feeling: feelingOf(s),
    blinking: s.isBlinking && !still,
    gazeX: clamp((lookX - x) / 48, 5) * 0.5,
    gazeY: clamp((lookY - (y - 38)) / 48, 4) * 0.5,
    time: t,
    beat: s.elapsed,
    wetness: s.station === 'bath' ? s.wetness : 0,
    fluffiness: s.fluffiness,
    teeth: s.station !== 'care' ? null : s.toothBugs.some((bug) => bug.progress < 1) ? 'dirty' : 'clean',
    equipped: s.equipped,
  });
  b.pop();
}

function bath(b: Brush, s: PetPalsState, t: number): void {
  const x = s.petX + s.petOffsetX;
  const y = s.petY + s.petOffsetY;
  for (const spot of s.dirtSpots) {
    if (spot.progress >= 1) continue;
    const left = 1 - spot.progress;
    b.push(x + spot.ox, y + spot.oy, spot.rotation, left);
    b.fade(left);
    drawDirt(b, spot.kind, spot.radius);
    b.pop();
  }
  for (const foam of s.soapBubbles) {
    b.push(x + foam.ox, y + foam.oy + Math.sin(t * 4 + foam.phase) * 2);
    drawFoam(b, foam.radius);
    b.pop();
  }
  b.push(400, 434);
  drawTub(b);
  b.pop();
  b.push(554, 370 + Math.sin(t * 4) * 2.5);
  drawDuckling(b);
  b.pop();
}

const SLOT_HINTS = ['onigiri', 'fish', 'broccoli', 'milk'];

/** One picture per wanted bite, so that a child who cannot read numbers can count them. */
function wish(b: Brush, { bentoPhase, bentoRequest }: PetPalsState): void {
  drawThought(b);
  if (bentoPhase === 'full') {
    b.push(-32, -8, -0.08);
    drawItem(b, 'heart', 60);
    b.pop();
    b.push(34, -8, 0.1);
    drawItem(b, 'star', 60);
    b.pop();
    return;
  }
  const bites = bentoRequest.flatMap((want) =>
    Array.from({ length: want.targetCount }, (_, i) => ({ id: want.foodId, packed: i < want.currentCount }))
  );
  const columns = bites.length > 3 ? 2 : bites.length;
  const rows = Math.ceil(bites.length / columns);
  const size = columns === 2 ? 45 : 54;
  bites.forEach(({ id, packed }, i) => {
    const x = ((i % columns) - (columns - 1) / 2) * (size + 4);
    const y = -8 + (Math.floor(i / columns) - (rows - 1) / 2) * 43;
    b.push(x, y);
    if (packed) b.fade(0.4);
    drawItem(b, id, size);
    b.pop();
    if (packed) {
      b.push(x + size * 0.2, y + size * 0.14);
      drawItem(b, 'tick', 30);
      b.pop();
    }
  });
}

const { x: BOX_X, y: BOX_Y, w: BOX_W, h: BOX_H, slot: SLOT, gap: SLOT_GAP, pad: BOX_PAD, top: BOX_TOP, deep: SLOT_H } = BENTO_BOX;
const slotX = (i: number) => BOX_X + BOX_PAD + i * (SLOT + SLOT_GAP) + SLOT / 2;
const SLOT_Y = BOX_Y + BOX_TOP + SLOT_H / 2;

function lunchBox(b: Brush, s: PetPalsState, next: number): void {
  b.push(BOX_X + BOX_W / 2, BOX_Y + BOX_H / 2);
  drawBentoBox(b);
  b.pop();
  s.bentoSlots.forEach((item, i) => {
    if (i === next || item?.eaten) return;
    b.push(slotX(i), SLOT_Y);
    if (item) {
      drawItem(b, item.foodId, 84);
    } else {
      b.fade(0.24);
      drawItem(b, SLOT_HINTS[i], 62);
    }
    b.pop();
  });
}

function bento(b: StageBrush, s: PetPalsState, t: number): void {
  b.push(510, 212);
  drawThoughtDot(b, 7);
  b.pop();
  b.push(528, 194);
  drawThoughtDot(b, 11);
  b.pop();
  const packed = s.bentoRequest.reduce((sum, want) => sum + want.currentCount, 0);
  b.push(612, 148 + Math.sin(t * 2.4) * 4);
  b.group('wish', [s.bentoRequest, s.bentoPhase, packed], [-114, -76, 228, 134], () => wish(b, s));
  b.pop();

  const next = s.bentoPhase === 'feeding' ? s.bentoSlots.findIndex((item) => item && !item.eaten) : -1;
  b.group(
    'lunch box',
    [next, ...s.bentoSlots, ...s.bentoSlots.map((item) => item?.eaten)],
    [BOX_X - 8, BOX_Y - 8, BOX_W + 16, BOX_H + 16],
    () => lunchBox(b, s, next)
  );
  if (next < 0) return;
  b.push(slotX(next), SLOT_Y, 0, 1 + Math.sin(t * 6) * 0.06);
  drawItem(b, s.bentoSlots[next]!.foodId, 84);
  b.pop();
  b.push(slotX(next) + 20, SLOT_Y + SLOT_H / 2 - 4 + Math.sin(t * 5) * 6);
  drawItem(b, 'point', 58);
  b.pop();
}

function care(b: Brush, s: PetPalsState, t: number): void {
  const x = s.petX + s.petOffsetX;
  const y = s.petY + s.petOffsetY;
  for (const bug of s.toothBugs) {
    if (bug.progress >= 1) continue;
    const left = 1 - bug.progress;
    b.push(x + bug.ox + Math.sin(t * 7 + bug.phase) * 3, y + bug.oy + Math.cos(t * 6 + bug.phase) * 2, 0, 0.45 + left * 0.65);
    b.fade(left);
    drawBug(b, bug.color);
    b.pop();
  }
  if (s.toothBugs.every((bug) => bug.progress >= 1)) {
    for (const [dx, dy, k] of [[-34, 12, 1], [36, 24, 0.85]] as const) {
      b.push(x + dx, y + dy, 0, k * (1 + Math.sin(t * 7) * 0.28));
      drawTwinkle(b);
      b.pop();
    }
  }
  for (const smudge of s.cheekSmudges) {
    if (smudge.progress >= 1) continue;
    const left = 1 - smudge.progress;
    b.push(x + smudge.ox, y + smudge.oy);
    b.fade(left);
    drawSmudge(b, smudge.radius * left + 4);
    b.pop();
  }
  b.push(x + 66, y - 46, -0.35);
  if (s.ouchieHealed) b.piece('plaster', [-27, -27, 54, 54], plasterShapes, { rim: 'dark' });
  else drawScratch(b);
  b.pop();
  if (s.heartChecked || s.careTool === 'stethoscope') {
    b.push(x, y + 94, 0, s.heartChecked ? 1 + Math.sin(t * 7) * 0.14 : 1);
    if (!s.heartChecked) b.fade(0.4);
    drawItem(b, 'heart', 46);
    b.pop();
  }
}

const TWINKLES = [[300, 58, 0.9, 0], [322, 128, 0.6, 1.7], [492, 58, 0.8, 3.1], [566, 122, 0.6, 4.4], [612, 62, 0.9, 5.2], [40, 296, 0.6, 2.3], [770, 150, 0.7, 0.8]] as const;

function nightSky(b: Brush, t: number): void {
  for (const [x, y, k, phase] of TWINKLES) {
    b.push(x, y, 0, k);
    b.fade(0.62 + Math.sin(t * 1.4 + phase) * 0.3);
    drawTwinkle(b);
    b.pop();
  }
}

function play(b: Brush, s: PetPalsState): void {
  if (s.lampDimmed && s.sleepProgress > 0.1) {
    b.push(s.petX, s.petY + 58 + (1 - s.sleepProgress) * 90);
    drawQuilt(b);
    b.pop();
  }
  const ball = s.playBall;
  if (ball.active) {
    b.push(ball.x, ball.y, ball.rotation, ball.radius / 24);
    b.piece(`ball ${ball.color}`, [-27, -27, 54, 54], () => ballShapes(ball.color), { rim: 'dark' });
    b.pop();
  }
}

function idleHint(b: Brush, s: PetPalsState, t: number): void {
  if (s.idleTimer < 3.8 || s.cursorActive) return;
  if (s.station === 'bento' && s.bentoPhase !== 'packing') return;
  if (s.station === 'bath' && s.bathDone) return;
  if (s.station === 'care' && s.careDone) return;
  if (s.station === 'play' && s.playDone) return;
  const swing = Math.sin(t * 4.2) * 34;
  b.push((s.station === 'bento' ? 400 + swing * 0.5 : s.petX + swing) + 6, s.petY + Math.cos(t * 4.2) * 14 + 20);
  drawItem(b, 'point', 62);
  b.pop();
}

function heldTool(b: Brush, s: PetPalsState, t: number): void {
  if (!s.cursorActive || s.station === 'bento') return;
  const tool = s.station === 'bath' ? s.bathTool : s.station === 'care' ? s.careTool : s.playTool;
  b.push(s.cursorX, s.cursorY, Math.sin(t * 16) * 0.14);
  drawHeldTool(b, tool, 58);
  b.pop();
}

/** Everything in front of the room. The caller has already moved the context to stage units. */
export function drawScene(b: StageBrush, s: PetPalsState, at: Bounds, still: boolean): void {
  const { ctx } = b;
  const t = still ? 0 : s.elapsed;
  if (s.station === 'play' && s.lampDimmed) nightSky(b, t);
  pet(b, s, still);
  if (s.station === 'bath') bath(b, s, t);
  else if (s.station === 'bento') bento(b, s, t);
  else if (s.station === 'care') care(b, s, t);
  else play(b, s);

  if (s.station === 'play' && s.lampDimmed) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1e2352';
    ctx.fillRect(at.minX, at.minY, at.maxX - at.minX, at.maxY - at.minY);
    ctx.restore();
  }
  for (const bubble of s.floatingBubbles) {
    b.push(bubble.x, bubble.y);
    drawBubble(b, bubble.hue, bubble.radius);
    b.pop();
  }
  drawParticles(ctx, s.particles);
  if (s.stickyTeeth && s.station !== 'care') {
    b.push(186, 148 + Math.sin(t * 3.5) * 4);
    drawBrushReminder(b);
    b.pop();
  }
  idleHint(b, s, t);
  heldTool(b, s, t);
}
