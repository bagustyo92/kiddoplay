import type { ProfileId } from '../../core/types';
import { getChapterTheme } from './chapters';
import { drawMazeHatOnCanvas } from './hats';
import type {
  ChapterTheme,
  ChaserMode,
  ChaserRole,
  CritterKind,
  Direction,
  EpisodeConfig,
  FriendId,
  PropId,
} from './types';

export type FaceEmotion = 'happy' | 'curious' | 'surprised' | 'celebrate';

export interface DrawHeroOptions {
  hatId?: string;
  facing?: Direction;
  emotion?: FaceEmotion;
  walkCycle?: number;
  time?: number;
  scale?: number;
}

/**
 * Draws the active KiddoPlay profile hero (Dino, Bunny, or Fox) on Canvas 2D
 * with storybook outlines, rosy cheeks, animated eyes, walk bob, and equipped hat!
 */
export function drawHeroOnCanvas(
  ctx: CanvasRenderingContext2D,
  profileId: ProfileId,
  x: number,
  y: number,
  radius: number,
  opts: DrawHeroOptions = {}
): void {
  const {
    hatId = 'none',
    facing = 'right',
    emotion = 'happy',
    walkCycle = 0,
    time = 0,
    scale = 1,
  } = opts;

  ctx.save();
  const hop = Math.abs(Math.sin(walkCycle)) * radius * 0.14;
  const tilt = Math.sin(walkCycle) * 0.07;
  ctx.translate(x, y - hop);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 30, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.88 + hop * 0.7, radius * 0.78, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  const lookX = facing === 'right' ? 1.8 : facing === 'left' ? -1.8 : 0;
  const lookY = facing === 'down' ? 1.4 : facing === 'up' ? -1.4 : 0;
  const s = radius / 24;
  ctx.scale(s, s);

  if (profileId === 'dino') {
    // Dino yellow/orange top spikes
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#C98A00';
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.lineTo(-9, -25);
    ctx.lineTo(-4, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF9A44';
    ctx.strokeStyle = '#C85E0B';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(0, -28);
    ctx.lineTo(4, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#C98A00';
    ctx.beginPath();
    ctx.moveTo(4, -17);
    ctx.lineTo(9, -25);
    ctx.lineTo(14, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#52C472';
    ctx.strokeStyle = '#237A3E';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 1, 21, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly/chin patch
    ctx.fillStyle = '#B7F7CA';
    ctx.beginPath();
    ctx.ellipse(0, 10, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (profileId === 'bunny') {
    // Tall ears
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#D94B8B';
    ctx.lineWidth = 2.6;

    ctx.save();
    ctx.translate(-9, -20);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.8, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFB3D2';
    ctx.beginPath();
    ctx.ellipse(0, 1, 2.8, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(9, -20);
    ctx.rotate(0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.8, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFB3D2';
    ctx.beginPath();
    ctx.ellipse(0, 1, 2.8, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#D94B8B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 2, 19.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Fox ears
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#FF9A44';
    ctx.strokeStyle = '#C45B0B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-16, -24);
    ctx.lineTo(-3, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(16, -24);
    ctx.lineTo(3, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE0B5';
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-13, -18);
    ctx.lineTo(-6, -12);
    ctx.closePath();
    ctx.moveTo(14, -7);
    ctx.lineTo(13, -18);
    ctx.lineTo(6, -12);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#FF9A44';
    ctx.strokeStyle = '#C45B0B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 1, 20.5, 18.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream cheek mask
    ctx.fillStyle = '#FFF7EB';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.quadraticCurveTo(-8, -2, 0, 10);
    ctx.quadraticCurveTo(8, -2, 18, 2);
    ctx.quadraticCurveTo(15, 18, 0, 19);
    ctx.quadraticCurveTo(-15, 18, -18, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Cheeks
  ctx.fillStyle = 'rgba(255, 128, 160, 0.7)';
  ctx.beginPath();
  ctx.ellipse(-12.5, 5, 4, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(12.5, 5, 4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blinking every ~3.8s or happy ^ ^ on celebrate!)
  const blinking = emotion !== 'surprised' && Math.sin(time * 1.7) > 0.965;
  if (emotion === 'celebrate') {
    ctx.strokeStyle = '#233240';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-7.5, -2, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.5, -2, 4.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (blinking) {
    ctx.strokeStyle = '#233240';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.lineTo(-4, -3);
    ctx.moveTo(4, -3);
    ctx.lineTo(11, -3);
    ctx.stroke();
  } else {
    const eyeR = emotion === 'surprised' ? 5.6 : 4.8;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#233240';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-7.5, -3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.5, -3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#233240';
    ctx.beginPath();
    ctx.arc(-7.5 + lookX * 0.65, -3 + lookY * 0.65, eyeR * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7.5 + lookX * 0.65, -3 + lookY * 0.65, eyeR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.2 + lookX * 0.4, -4.6 + lookY * 0.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8.8 + lookX * 0.4, -4.6 + lookY * 0.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose & Mouth
  if (profileId === 'bunny') {
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.ellipse(0, 3.5, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (profileId === 'fox') {
    ctx.fillStyle = '#233240';
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 3.6, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#233240';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  if (emotion === 'surprised') {
    ctx.fillStyle = '#FF6B8A';
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 3.8, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'curious') {
    ctx.beginPath();
    ctx.arc(0, 9, 3.2, 0.2, Math.PI * 0.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.quadraticCurveTo(0, 14, 6, 8);
    ctx.stroke();
  }

  // Draw Chapter Reward Hat cleanly on top!
  if (hatId && hatId !== 'none') {
    drawMazeHatOnCanvas(ctx, hatId, 0, -2, 21, time);
  }

  ctx.restore();
}

/**
 * Draws one of the 8 adorable Storybook Animal Friends on Canvas 2D!
 */
export function drawFriendOnCanvas(
  ctx: CanvasRenderingContext2D,
  friendId: FriendId,
  x: number,
  y: number,
  radius: number,
  time: number,
  emotion: FaceEmotion = 'happy'
): void {
  ctx.save();
  const bob = Math.sin(time * 4.2) * radius * 0.08;
  ctx.translate(x, y + bob);
  const s = radius / 24;
  ctx.scale(s, s);

  // Soft shadow
  ctx.fillStyle = 'rgba(20, 30, 50, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 21, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawCuteEyes = (eyeY = -2, spread = 7.2) => {
    if (emotion === 'celebrate') {
      ctx.strokeStyle = '#233240';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-spread, eyeY + 1, 3.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(spread, eyeY + 1, 3.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#233240';
      ctx.beginPath();
      ctx.arc(-spread, eyeY, 3.6, 0, Math.PI * 2);
      ctx.arc(spread, eyeY, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-spread + 1.2, eyeY - 1.2, 1.3, 0, Math.PI * 2);
      ctx.arc(spread + 1.2, eyeY - 1.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 130, 160, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-spread - 4.5, eyeY + 5, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(spread + 4.5, eyeY + 5, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  switch (friendId) {
    case 'pip-bunny': {
      // Cream garden bunny with floppy ear & green bandana
      ctx.fillStyle = '#FFF5E1';
      ctx.strokeStyle = '#B87A4B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(-9, -18, 5, 12, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(10, -15, 5, 11, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFC2D1';
      ctx.beginPath();
      ctx.ellipse(-9, -17, 2.3, 7, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF5E1';
      ctx.beginPath();
      ctx.arc(0, 1, 18.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute green garden scarf
      ctx.fillStyle = '#52C472';
      ctx.beginPath();
      ctx.ellipse(0, 16, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(-2, 6.8);
      ctx.fillStyle = '#FF7597';
      ctx.beginPath();
      ctx.ellipse(0, 3.5, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6E4226';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4.5, 8);
      ctx.quadraticCurveTo(0, 12.5, 4.5, 8);
      ctx.stroke();
      break;
    }

    case 'barnaby-bear': {
      ctx.fillStyle = '#C98A4B';
      ctx.strokeStyle = '#7A491E';
      ctx.lineWidth = 2.6;
      // Round bear ears
      ctx.beginPath();
      ctx.arc(-13, -14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE2B3';
      ctx.beginPath();
      ctx.arc(-13, -14, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(13, -14, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Bear head
      ctx.fillStyle = '#C98A4B';
      ctx.beginPath();
      ctx.arc(0, 1, 19.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream muzzle
      ctx.fillStyle = '#FFF1D0';
      ctx.beginPath();
      ctx.ellipse(0, 6.5, 9.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(-4, 7.2);
      ctx.fillStyle = '#4A2C12';
      ctx.beginPath();
      ctx.ellipse(0, 3.5, 3.8, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4A2C12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4.5, 8.5);
      ctx.quadraticCurveTo(0, 12.5, 4.5, 8.5);
      ctx.stroke();
      break;
    }

    case 'lulu-whale': {
      // Water spout!
      ctx.strokeStyle = '#B8F3FF';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(-5, -26, -11, -23);
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(5, -26, 11, -23);
      ctx.stroke();

      // Cute tail fluke
      ctx.fillStyle = '#4EC5F1';
      ctx.strokeStyle = '#1875A8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(15, 2);
      ctx.quadraticCurveTo(24, -8, 26, -3);
      ctx.quadraticCurveTo(22, 4, 26, 10);
      ctx.quadraticCurveTo(18, 10, 14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Round baby whale body
      ctx.beginPath();
      ctx.ellipse(-1, 2, 19.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft cream belly
      ctx.fillStyle = '#E6FAFF';
      ctx.beginPath();
      ctx.ellipse(-3, 10, 14, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(-1, 6.5);
      ctx.strokeStyle = '#1875A8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, 6.5);
      ctx.quadraticCurveTo(-1, 11, 5, 6.5);
      ctx.stroke();
      break;
    }

    case 'mochi-cat': {
      // Pointy cat ears
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#C94A82';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-16, -5);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-3, -13);
      ctx.closePath();
      ctx.moveTo(16, -5);
      ctx.lineTo(14, -22);
      ctx.lineTo(3, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Kitty head
      ctx.beginPath();
      ctx.ellipse(0, 2, 19.5, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute pastel spot
      ctx.fillStyle = '#FFD1E6';
      ctx.beginPath();
      ctx.arc(-10, -8, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Pink chef bow
      ctx.fillStyle = '#FF5E9C';
      ctx.beginPath();
      ctx.arc(10, -14, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Whiskers
      ctx.strokeStyle = '#C94A82';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15, 2);
      ctx.lineTo(-22, 0);
      ctx.moveTo(-15, 5);
      ctx.lineTo(-22, 6);
      ctx.moveTo(15, 2);
      ctx.lineTo(22, 0);
      ctx.moveTo(15, 5);
      ctx.lineTo(22, 6);
      ctx.stroke();

      drawCuteEyes(-1, 6.8);
      ctx.fillStyle = '#FF5E9C';
      ctx.beginPath();
      ctx.arc(0, 4, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8F2958';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 7.5);
      ctx.quadraticCurveTo(0, 11, 4, 7.5);
      ctx.stroke();
      break;
    }

    case 'pingu-penguin': {
      // Flippers
      ctx.fillStyle = '#334E73';
      ctx.strokeStyle = '#1C2E47';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-18, 4, 5.5, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(18, 4, 5.5, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Round penguin body/head
      ctx.beginPath();
      ctx.ellipse(0, 1, 18.5, 19.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White snowy face/belly heart
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 5, 13.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(-2, 6.5);
      // Orange beak
      ctx.fillStyle = '#FF9F1C';
      ctx.strokeStyle = '#C76900';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(5, 3);
      ctx.lineTo(0, 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bubo-owl': {
      // Ear tufts
      ctx.fillStyle = '#8E6CD8';
      ctx.strokeStyle = '#4B2E91';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-15, -10);
      ctx.lineTo(-17, -22);
      ctx.lineTo(-6, -15);
      ctx.closePath();
      ctx.moveTo(15, -10);
      ctx.lineTo(17, -22);
      ctx.lineTo(6, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Round owl body
      ctx.beginPath();
      ctx.ellipse(0, 1, 19, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft cream belly
      ctx.fillStyle = '#EDE4FF';
      ctx.beginPath();
      ctx.ellipse(0, 10, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big owlet eye rings!
      ctx.fillStyle = '#FFF8CC';
      ctx.strokeStyle = '#4B2E91';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-7.5, -3, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7.5, -3, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCuteEyes(-3, 7.5);
      // Cute golden beak
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.moveTo(-3.8, 2);
      ctx.lineTo(3.8, 2);
      ctx.lineTo(0, 7.5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'draco-rainbow': {
      // Flapping mini pastel wings
      const flap = Math.sin(time * 9) * 0.25;
      ctx.fillStyle = '#FF9CE3';
      ctx.strokeStyle = '#B84499';
      ctx.lineWidth = 2.2;
      ctx.save();
      ctx.translate(-15, 1);
      ctx.rotate(-0.4 + flap);
      ctx.beginPath();
      ctx.ellipse(-6, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(15, 1);
      ctx.rotate(0.4 - flap);
      ctx.beginPath();
      ctx.ellipse(6, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Mini horns
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#C98A00';
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.lineTo(-13, -23);
      ctx.lineTo(-4, -17);
      ctx.closePath();
      ctx.moveTo(10, -14);
      ctx.lineTo(13, -23);
      ctx.lineTo(4, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sky-lavender baby dragon head
      ctx.fillStyle = '#89D4FF';
      ctx.strokeStyle = '#2B79B8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 1, 18.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rainbow belly stripe
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.ellipse(0, 11, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(-2, 6.8);
      ctx.strokeStyle = '#1E5B8E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-5, 6);
      ctx.quadraticCurveTo(0, 10.5, 5, 6);
      ctx.stroke();
      break;
    }

    case 'bip-robot': {
      // Antenna
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, -24);
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.arc(0, -25, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute rounded robot head
      ctx.fillStyle = '#7CE8FF';
      ctx.strokeStyle = '#1E5F8A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-19, -15, 38, 32, 11);
      ctx.fill();
      ctx.stroke();

      // Dark glowing visor face
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-14, -9, 28, 17, 7);
      ctx.fill();

      // Glowing cyan happy eyes
      ctx.fillStyle = '#5EEAD4';
      if (emotion === 'celebrate') {
        ctx.strokeStyle = '#5EEAD4';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(-6, -1, 3.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6, -1, 3.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-6, -1.5, 3.5, 0, Math.PI * 2);
        ctx.arc(6, -1.5, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#5EEAD4';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.quadraticCurveTo(0, 7, 4, 4);
      ctx.stroke();

      // Heart chest badge
      ctx.fillStyle = '#FF6B8A';
      ctx.beginPath();
      ctx.arc(0, 12.5, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws a storybook star path centered at (0,0).
 */
export function traceStarPath(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Draws any of the 42 storybook props cleanly on Canvas 2D with bold kid-friendly silhouettes!
 */
export function drawPropOnCanvas(
  ctx: CanvasRenderingContext2D,
  prop: PropId,
  x: number,
  y: number,
  size: number,
  time = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 32;
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (prop) {
    case 'seed':
      ctx.fillStyle = '#B87333';
      ctx.strokeStyle = '#6B3E13';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.quadraticCurveTo(11, 2, 0, 13);
      ctx.quadraticCurveTo(-11, 2, 0, -13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE08D';
      ctx.beginPath();
      ctx.ellipse(-2.5, -1, 2.2, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'watering-can':
      ctx.fillStyle = '#4DABF7';
      ctx.strokeStyle = '#1864AB';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-10, -4, 17, 15, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(15, -7);
      ctx.lineTo(16, -2);
      ctx.lineTo(7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-8, -3, 6, Math.PI * 0.6, Math.PI * 1.9);
      ctx.stroke();
      break;

    case 'sprout':
      ctx.strokeStyle = '#2B8A3E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(0, 2, 0, -4);
      ctx.stroke();
      ctx.fillStyle = '#69DB7C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-7, -5, 7.5, 4.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(7, -5, 7.5, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'giant-carrot':
      ctx.fillStyle = '#40C057';
      ctx.strokeStyle = '#2B8A3E';
      ctx.lineWidth = 2;
      for (const [lx, ly, ry, rot] of [
        [-4, -12, 7, -0.4],
        [0, -13, 8, 0],
        [4, -12, 7, 0.4],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(lx, ly, 3.5, ry, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FF7A2F';
      ctx.strokeStyle = '#C04A0D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-9, -7);
      ctx.lineTo(9, -7);
      ctx.lineTo(0, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFD8A8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -1);
      ctx.lineTo(3, -1);
      ctx.moveTo(-2, 5);
      ctx.lineTo(2, 5);
      ctx.stroke();
      break;

    case 'picnic-basket':
      ctx.strokeStyle = '#9C5A21';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, -3, 10, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#E09F5A';
      ctx.beginPath();
      ctx.roundRect(-13, -3, 26, 15, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF6B6B';
      ctx.fillRect(-13, -3, 26, 4.5);
      break;

    case 'flower-star':
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + time * 0.6;
        ctx.fillStyle = '#FF9EC7';
        ctx.strokeStyle = '#C94A82';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'bee':
      ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-4, -8, 5, 7, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4, -8, 5, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#4A2C12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A2C12';
      ctx.fillRect(-5, -6, 3.2, 14);
      ctx.fillRect(1.5, -6, 3.2, 14);
      break;

    case 'honey-jar':
      ctx.fillStyle = '#F59F00';
      ctx.strokeStyle = '#9C5A00';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-11, -5, 22, 18, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF3BF';
      ctx.beginPath();
      ctx.roundRect(-8, -11, 16, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.ellipse(-3, 2, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'berry-bunch':
      ctx.fillStyle = '#40C057';
      ctx.beginPath();
      ctx.ellipse(0, -10, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [bx, by] of [
        [-5, -2],
        [5, -2],
        [0, 3],
        [-4, 8],
        [4, 8],
      ]) {
        ctx.fillStyle = '#845EF7';
        ctx.strokeStyle = '#4C2A9E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;

    case 'beehive':
      ctx.fillStyle = '#FCC419';
      ctx.strokeStyle = '#B87600';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -7, 9, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 7, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A2C12';
      ctx.beginPath();
      ctx.arc(0, 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'honey-cake':
    case 'birthday-cake': {
      ctx.fillStyle = prop === 'honey-cake' ? '#F5B041' : '#FF85B3';
      ctx.strokeStyle = prop === 'honey-cake' ? '#9C5A00' : '#B82E66';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-13, -2, 26, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF9DB';
      ctx.beginPath();
      ctx.roundRect(-13, -5, 26, 7, 3.5);
      ctx.fill();
      ctx.stroke();
      // Candle!
      ctx.fillStyle = '#4DABF7';
      ctx.fillRect(-2, -13, 4, 8);
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.ellipse(0, -15.5, 2.8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bubble-orb':
      ctx.fillStyle = 'rgba(130, 232, 255, 0.72)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4.5, -4.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'sea-shell':
      ctx.fillStyle = '#FF9EBB';
      ctx.strokeStyle = '#C94270';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 3, 12, Math.PI, 0);
      ctx.lineTo(6, 11);
      ctx.lineTo(-6, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'pearl':
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = '#5CC8FF';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F7FF';
      ctx.beginPath();
      ctx.arc(-3.5, -3.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'coral-crown':
      ctx.fillStyle = '#FF6B9D';
      ctx.strokeStyle = '#B82E62';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, 9);
      ctx.lineTo(-9, -7);
      ctx.lineTo(-3, 0);
      ctx.lineTo(0, -10);
      ctx.lineTo(3, 0);
      ctx.lineTo(9, -7);
      ctx.lineTo(12, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'mama-whale':
      ctx.fillStyle = '#2B93D1';
      ctx.strokeStyle = '#125380';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-1, 2, 14, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DFF7FF';
      ctx.beginPath();
      ctx.ellipse(-2, 7, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6B8A';
      ctx.beginPath();
      ctx.arc(0, -10, 4, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'donut':
      ctx.fillStyle = '#F5B971';
      ctx.strokeStyle = '#B56E22';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF7EB6';
      ctx.beginPath();
      ctx.arc(0, 0, 10.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF7FA';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'cherry':
      ctx.strokeStyle = '#2B8A3E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.quadraticCurveTo(-2, -10, 3, -12);
      ctx.moveTo(6, 4);
      ctx.quadraticCurveTo(4, -7, 3, -12);
      ctx.stroke();
      ctx.fillStyle = '#FF3B5C';
      ctx.strokeStyle = '#A61B34';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-6, 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, 7, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'candy-cane':
      ctx.strokeStyle = '#FF4D6D';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(2, 12);
      ctx.lineTo(2, -4);
      ctx.arc(-4, -4, 6, 0, Math.PI, true);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;

    case 'birthday-candle':
      ctx.fillStyle = '#60A5FA';
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-4.5, -4, 9, 16, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.ellipse(0, -9, 4.2, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'winter-hat':
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2C6BB5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -11, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5CA9FF';
      ctx.beginPath();
      ctx.arc(0, 4, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF6B8A';
      ctx.beginPath();
      ctx.roundRect(-13, 2, 26, 6, 3);
      ctx.fill();
      ctx.stroke();
      break;

    case 'snowflake':
      ctx.strokeStyle = '#60B6FF';
      ctx.lineWidth = 2.8;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + time * 0.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'snow-scarf':
      ctx.fillStyle = '#FF5E7E';
      ctx.strokeStyle = '#B8294A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-12, -6, 24, 9, 4.5);
      ctx.roundRect(2, 0, 8, 13, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.fillRect(-6, -6, 4, 9);
      break;

    case 'sled':
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-13, 8);
      ctx.lineTo(10, 8);
      ctx.quadraticCurveTo(15, 8, 14, 2);
      ctx.stroke();
      ctx.fillStyle = '#FF595E';
      ctx.strokeStyle = '#A61F2B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-12, -2, 22, 6, 3);
      ctx.fill();
      ctx.stroke();
      break;

    case 'snowman':
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 6, 8.5, 0, Math.PI * 2);
      ctx.arc(0, -5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF7A2F';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(7, -3);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
      break;

    case 'firefly': {
      const pulse = 0.8 + 0.25 * Math.sin(time * 7);
      ctx.fillStyle = `rgba(255, 244, 128, ${0.35 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF380';
      ctx.strokeStyle = '#D98B00';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'lantern':
      ctx.fillStyle = 'rgba(255, 238, 120, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 1, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#8F5700';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-8, -7, 16, 17, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5F3DC4';
      ctx.fillRect(-10, -10, 20, 4);
      ctx.fillRect(-10, 9, 20, 4);
      break;

    case 'crystal':
      ctx.fillStyle = '#67E8F9';
      ctx.strokeStyle = '#0891B2';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, -2);
      ctx.lineTo(0, 13);
      ctx.lineTo(-9, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'moon-key':
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#C98A00';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-5, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(1, -2.2, 12, 4.4);
      ctx.fillRect(8, 2, 3, 4.5);
      break;

    case 'star-nest':
      ctx.fillStyle = '#C98A4B';
      ctx.strokeStyle = '#7A491E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#C98A00';
      ctx.save();
      ctx.translate(0, -4);
      traceStarPath(ctx, 8.5, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;

    case 'cloud-red':
    case 'cloud-yellow':
    case 'cloud-blue':
    case 'cloud-purple': {
      const col =
        prop === 'cloud-red'
          ? '#FF6B8A'
          : prop === 'cloud-yellow'
            ? '#FFD93D'
            : prop === 'cloud-blue'
              ? '#60A5FA'
              : '#C084FC';
      ctx.fillStyle = col;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-7, 2, 7, 0, Math.PI * 2);
      ctx.arc(0, -3, 8.5, 0, Math.PI * 2);
      ctx.arc(7, 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'rainbow-arch': {
      const cols = ['#FF5E7E', '#FFD93D', '#4ADE80', '#60A5FA', '#C084FC'];
      cols.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 7, 13 - idx * 2.2, Math.PI, 0);
        ctx.stroke();
      });
      break;
    }

    case 'battery':
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-8, -9, 16, 21, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-4, -13, 8, 4);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(1, -5);
      ctx.lineTo(-4, 2);
      ctx.lineTo(0, 2);
      ctx.lineTo(-1, 8);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      break;

    case 'wrench':
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.lineTo(7, -7);
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(8, -8, 6, 0.7, Math.PI * 2 - 0.5);
      ctx.fill();
      ctx.stroke();
      break;

    case 'star-fuel':
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-9, -8, 18, 19, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD93D';
      ctx.save();
      ctx.translate(0, 1);
      traceStarPath(ctx, 6.5, 3);
      ctx.fill();
      ctx.restore();
      break;

    case 'rocket-nose':
      ctx.fillStyle = '#FF5E7E';
      ctx.strokeStyle = '#B8294A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.quadraticCurveTo(11, -1, 10, 10);
      ctx.lineTo(-10, 10);
      ctx.quadraticCurveTo(-11, -1, 0, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'rocket-ship':
      // Flame
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.lineTo(0, 17 + Math.sin(time * 20) * 2);
      ctx.lineTo(4, 10);
      ctx.closePath();
      ctx.fill();
      // Fins
      ctx.fillStyle = '#FF5E7E';
      ctx.strokeStyle = '#A61B3A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 3);
      ctx.lineTo(-13, 11);
      ctx.lineTo(-6, 10);
      ctx.closePath();
      ctx.moveTo(7, 3);
      ctx.lineTo(13, 11);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Body
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(10, -4, 7, 10);
      ctx.lineTo(-7, 10);
      ctx.quadraticCurveTo(-10, -4, 0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'gold-star':
    default:
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#D98B00';
      ctx.lineWidth = 2.2;
      traceStarPath(ctx, 12.5, 5.8);
      ctx.fill();
      ctx.stroke();
      break;
  }

  ctx.restore();
}

export interface DrawCritterOptions {
  role?: ChaserRole;
  mode?: ChaserMode;
  time?: number;
  alertTimer?: number;
  confusedTimer?: number;
  dashTelegraph?: number;
  /** Flashing white/blue warning during the final 1.5s of Rainbow Power mode */
  fleeEndingFlash?: boolean;
}

/**
 * Draws one of the 8 world-themed mischievous Pac-Man critters with full
 * expressive states: cheeky patrol/chase, Crowned Mini-Boss (+ dash telegraph!),
 * scared pale-blue fleeing (o_o), and napping (zZz) at home!
 */
export function drawCritterOnCanvas(
  ctx: CanvasRenderingContext2D,
  kind: CritterKind,
  x: number,
  y: number,
  radius: number,
  opts: DrawCritterOptions = {}
): void {
  const {
    role = 'chaser',
    mode = 'chase',
    time = 0,
    alertTimer = 0,
    confusedTimer = 0,
    dashTelegraph = 0,
    fleeEndingFlash = false,
  } = opts;

  const isBoss = role === 'boss';
  const isScared = mode === 'flee';
  const isNapping = mode === 'napping';
  const telegraphing = dashTelegraph > 0 && !isScared && !isNapping;

  ctx.save();
  const wobbleX = telegraphing ? Math.sin(time * 48) * radius * 0.14 : 0;
  const bobY = isNapping
    ? Math.sin(time * 2.2) * radius * 0.04
    : Math.sin(time * (isScared ? 14 : 7)) * radius * 0.1;

  ctx.translate(x + wobbleX, y + bobY);
  const scaleMult = isBoss ? 1.24 : 1.0;
  const s = (radius / 18) * scaleMult;
  ctx.scale(s, s);
  if (isNapping) ctx.globalAlpha = 0.72;

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 30, 55, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss dash telegraph warning halo!
  if (telegraphing) {
    ctx.fillStyle = 'rgba(255, 180, 50, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, 19 + Math.sin(time * 36) * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scared Pac-Man pale-blue / white-flash override
  const scaredBody = fleeEndingFlash && Math.floor(time * 12) % 2 === 0 ? '#E0F2FE' : '#60A5FA';
  const scaredStroke = '#1D4ED8';

  const bodyFill = (normal: string) => (isScared ? scaredBody : normal);
  const bodyStroke = (normal: string) => (isScared ? scaredStroke : normal);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.3;

  switch (kind) {
    case 'caterpillar': {
      ctx.fillStyle = bodyFill('#8CE928');
      ctx.strokeStyle = bodyStroke('#356E00');
      for (const [cx, cy, cr] of [
        [-10, 3, 6.8],
        [-2, 0, 8],
        [7, 1, 9],
      ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Cute antennae
      ctx.beginPath();
      ctx.moveTo(4, -7);
      ctx.lineTo(1, -13);
      ctx.moveTo(10, -7);
      ctx.lineTo(13, -13);
      ctx.stroke();
      break;
    }

    case 'bee': {
      // Fluttering wings
      const flap = Math.sin(time * 24) * 0.2;
      ctx.fillStyle = 'rgba(224, 246, 255, 0.88)';
      ctx.strokeStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 5.5, 7, -0.35 + flap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(6, -10, 5.5, 7, 0.35 - flap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyFill('#FFD93D');
      ctx.strokeStyle = bodyStroke('#5A3921');
      ctx.beginPath();
      ctx.ellipse(0, 1, 14.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isScared) {
        ctx.fillStyle = '#5A3921';
        ctx.fillRect(-5, -9, 3.2, 20);
        ctx.fillRect(2, -9, 3.2, 20);
      }
      break;
    }

    case 'crab': {
      ctx.fillStyle = bodyFill('#FF6B6B');
      ctx.strokeStyle = bodyStroke('#A61B2B');
      // Claws
      ctx.beginPath();
      ctx.arc(-12, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shell
      ctx.beginPath();
      ctx.ellipse(0, 2, 14, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'donut-monster': {
      ctx.fillStyle = bodyFill('#F5B971');
      ctx.strokeStyle = bodyStroke('#A85B14');
      ctx.beginPath();
      ctx.arc(0, 1, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyFill('#FF7EB6');
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();

      // Donut hole
      ctx.fillStyle = '#FFF7FA';
      ctx.beginPath();
      ctx.arc(0, 6, 3.6, 0, Math.PI * 2);
      ctx.fill();
      if (!isScared) {
        ctx.fillStyle = '#FFD93D';
        ctx.fillRect(-8, -7, 4, 2);
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(4, -8, 4, 2);
      }
      break;
    }

    case 'snowball': {
      ctx.fillStyle = bodyFill('#E6F5FF');
      ctx.strokeStyle = bodyStroke('#3B82F6');
      ctx.beginPath();
      ctx.arc(0, 1, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cheeky frosty tuft
      ctx.beginPath();
      ctx.arc(-5, -11, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, -12, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bat': {
      const wing = Math.sin(time * 16) * 2.5;
      ctx.fillStyle = bodyFill('#7C3AED');
      ctx.strokeStyle = bodyStroke('#3B1685');
      // Left & right cute bat wings
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(-19, -9 + wing, -18, 4 + wing);
      ctx.quadraticCurveTo(-13, 6, -8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.quadraticCurveTo(19, -9 + wing, 18, 4 + wing);
      ctx.quadraticCurveTo(13, 6, 8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Round bat head + ears
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.lineTo(-10, -16);
      ctx.lineTo(-2, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, -6);
      ctx.lineTo(10, -16);
      ctx.lineTo(2, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 1, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'storm-cloud': {
      ctx.fillStyle = bodyFill('#A5B4FC');
      ctx.strokeStyle = bodyStroke('#4338CA');
      for (const [cx, cy, cr] of [
        [-8, 3, 7.5],
        [0, -3, 9.5],
        [8, 3, 7.5],
      ] as const) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (!isScared) {
        ctx.fillStyle = '#FFD93D';
        ctx.beginPath();
        ctx.moveTo(2, 9);
        ctx.lineTo(-2, 15);
        ctx.lineTo(1, 15);
        ctx.lineTo(-1, 20);
        ctx.lineTo(5, 13);
        ctx.lineTo(2, 13);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'mini-ufo': {
      // Glass dome
      ctx.fillStyle = bodyFill('#A5F3FC');
      ctx.strokeStyle = bodyStroke('#0E7490');
      ctx.beginPath();
      ctx.arc(0, -3, 8.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Saucer rim
      ctx.fillStyle = bodyFill('#C084FC');
      ctx.strokeStyle = bodyStroke('#6B21A8');
      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isScared) {
        ctx.fillStyle = '#FDE047';
        for (const lx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.arc(lx, 2.5, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
  }

  // Expressive Eyes & Mouth!
  const eyeY = kind === 'mini-ufo' ? -5.5 : -1.5;
  const eyeSpread = kind === 'caterpillar' ? 3.5 : 5;
  const eyeOffsetX = kind === 'caterpillar' ? 6.5 : 0;

  if (isNapping) {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - eyeSpread, eyeY, 2.8, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + eyeSpread, eyeY, 2.8, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Cute floating zZz!
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.4;
    ctx.font = '900 10px ui-rounded, sans-serif';
    const zLift = ((time * 12) % 10);
    ctx.strokeText('z', 9, -11 - zLift);
    ctx.fillText('z', 9, -11 - zLift);
    ctx.strokeText('Z', 14, -18 - zLift * 0.7);
    ctx.fillText('Z', 14, -18 - zLift * 0.7);
  } else if (isScared) {
    // Classic Pac-Man wide scared eyes + wavy mouth!
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - eyeSpread, eyeY, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + eyeSpread, eyeY, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.arc(eyeOffsetX - eyeSpread, eyeY, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + eyeSpread, eyeY, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Wavy scared mouth
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeOffsetX - 5, eyeY + 6);
    ctx.lineTo(eyeOffsetX - 2.5, eyeY + 4);
    ctx.lineTo(eyeOffsetX, eyeY + 6);
    ctx.lineTo(eyeOffsetX + 2.5, eyeY + 4);
    ctx.lineTo(eyeOffsetX + 5, eyeY + 6);
    ctx.stroke();
  } else {
    // Playful cheeky eyes (glowing golden for bat!)
    ctx.fillStyle = kind === 'bat' ? '#FFF380' : '#FFFFFF';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - eyeSpread, eyeY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + eyeSpread, eyeY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(eyeOffsetX - eyeSpread, eyeY, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + eyeSpread, eyeY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Cheeky mischievous little eyebrows when chasing!
    if (mode === 'chase') {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeOffsetX - eyeSpread - 3, eyeY - 4.5);
      ctx.lineTo(eyeOffsetX - eyeSpread + 2.5, eyeY - 3);
      ctx.moveTo(eyeOffsetX + eyeSpread + 3, eyeY - 4.5);
      ctx.lineTo(eyeOffsetX + eyeSpread - 2.5, eyeY - 3);
      ctx.stroke();
    }

    // Playful grin
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeOffsetX - 3.5, eyeY + 5);
    ctx.quadraticCurveTo(eyeOffsetX, eyeY + 7.5, eyeOffsetX + 3.5, eyeY + 5);
    ctx.stroke();
  }

  // Mini-Boss Golden Crown!
  if (isBoss && !isScared && !isNapping) {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7, -13);
    ctx.lineTo(-6, -21);
    ctx.lineTo(-1.5, -16.5);
    ctx.lineTo(0, -22.5);
    ctx.lineTo(1.5, -16.5);
    ctx.lineTo(6, -21);
    ctx.lineTo(7, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Floating "!" Alert or "?" Confused badge
  if (alertTimer > 0 && !isScared && !isNapping) {
    ctx.fillStyle = '#FF595E';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.font = '900 13px ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 0, isBoss ? -25 : -17);
    ctx.fillText('!', 0, isBoss ? -25 : -17);
  } else if (confusedTimer > 0 && !isScared && !isNapping) {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.font = '900 12px ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('?', 0, -17);
    ctx.fillText('?', 0, -17);
  }

  ctx.restore();
}

export interface StoryVignetteOptions {
  profileId: ProfileId;
  hatId: string;
  episode: EpisodeConfig;
  mode: 'intro' | 'outro';
  /** Normalized progress 0..1 inside the intro or outro beat */
  progress: number;
  time: number;
  alpha?: number;
  /** Whether the chapter's mischievous critter peeks out in the intro scene */
  showCritterCameo?: boolean;
}

/**
 * Renders the wordless, expressive Animated Live Storybook Vignette!
 * Used BOTH for live intro/outro cutscenes in gameplay AND for the Story Album Interactive Mini-Theater!
 */
export function drawStoryVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: StoryVignetteOptions
): void {
  const {
    profileId,
    hatId,
    episode,
    mode,
    progress,
    time,
    alpha = 1,
    showCritterCameo = true,
  } = opts;
  const theme: ChapterTheme = getChapterTheme(episode.chapterId);
  const p = Math.max(0, Math.min(1, progress));

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1. Storybook Sky Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, theme.palette.skyTop);
  skyGrad.addColorStop(1, theme.palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Decorative hills / sea floor / clouds
  ctx.fillStyle = theme.palette.floorLight;
  ctx.beginPath();
  ctx.ellipse(w * 0.28, h * 0.96, w * 0.52, h * 0.32, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.78, h * 0.98, w * 0.52, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle sparkles / clouds / stars in sky
  for (let i = 0; i < 8; i++) {
    const sx = ((i * 173 + time * 18) % (w + 60)) - 30;
    const sy = h * (0.12 + (i % 4) * 0.11) + Math.sin(time * 2 + i) * 6;
    ctx.fillStyle =
      theme.id === 6 || theme.id === 8 ? 'rgba(255, 245, 160, 0.55)' : 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + (i % 3) * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const unit = Math.min(w, h);
  const charR = unit * 0.135;
  const groundY = h * 0.68;

  if (mode === 'intro') {
    const action = episode.story.introAction;
    const heroX = w * 0.28;
    const friendX = w * 0.5;
    const propStart = w * 0.56;
    const propEnd = w * 0.84;

    const heroEmotion: FaceEmotion =
      p > 0.38 && episode.story.introMood === 'intro_surprise' ? 'surprised' : 'curious';
    const friendEmotion: FaceEmotion =
      p > 0.3 && episode.story.introMood === 'intro_surprise' ? 'surprised' : 'curious';

    // Action-specific environmental cue (pure visual storytelling!)
    if (action === 'wind-blow') {
      // Animated swirling wind lines blowing the prop away!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = Math.max(3, unit * 0.012);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const wy = h * (0.32 + i * 0.12);
        const shift = ((p * 1.4 + i * 0.25) % 1) * w * 0.7;
        ctx.beginPath();
        ctx.moveTo(w * 0.15 + shift, wy);
        ctx.quadraticCurveTo(w * 0.25 + shift, wy - 14, w * 0.35 + shift, wy);
        ctx.stroke();
      }
    } else if (action === 'rainbow-fades') {
      // Giant fading pastel rainbow arching across the sky
      const fade = 0.25 + 0.5 * (1 - p);
      const rCols = ['#FF5E7E', '#FFD93D', '#4ADE80', '#60A5FA', '#C084FC'];
      ctx.save();
      ctx.globalAlpha *= fade;
      rCols.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = unit * 0.025;
        ctx.beginPath();
        ctx.arc(w * 0.5, groundY, unit * (0.42 - idx * 0.03), Math.PI, 0);
        ctx.stroke();
      });
      ctx.restore();
    } else if (action === 'dark-dim') {
      // Soft twilight veil pulsing with fireflies
      ctx.fillStyle = `rgba(18, 12, 48, ${0.15 + 0.25 * Math.sin(p * Math.PI)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Draw Hero & Friend reacting!
    drawHeroOnCanvas(ctx, profileId, heroX, groundY, charR, {
      hatId,
      facing: 'right',
      emotion: heroEmotion,
      walkCycle: p > 0.55 ? time * 11 : 0,
      time,
    });
    drawFriendOnCanvas(ctx, theme.friendId, friendX, groundY + charR * 0.06, charR * 0.92, time, friendEmotion);

    // Thought bubble above Friend showing what they need!
    const bubbleScale = Math.min(1, p * 2.8);
    if (bubbleScale > 0.05) {
      const bx = friendX + charR * 0.1;
      const by = groundY - charR * 1.78;
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(bubbleScale, bubbleScale);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = theme.palette.accentColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, charR * 0.78, charR * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little thought dots
      ctx.beginPath();
      ctx.arc(-charR * 0.16, charR * 0.78, charR * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-charR * 0.06, charR * 1.05, charR * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawPropOnCanvas(ctx, episode.story.focusProp, 0, 0, charR * 0.85, time);
      ctx.restore();
    }

    // Animated Focus Prop moving / sparkling into the maze right!
    const propEase = Math.min(1, Math.max(0, (p - 0.18) / 0.75));
    const propX =
      action === 'wind-blow' || action === 'item-rolls' || action === 'trail-sparkles'
        ? propStart + (propEnd - propStart) * propEase
        : propEnd - charR * 0.2;
    const propBounce =
      action === 'item-rolls'
        ? -Math.abs(Math.sin(propEase * Math.PI * 3)) * charR * 0.9
        : Math.sin(time * 5) * charR * 0.18;
    const propY = groundY - charR * 0.1 + propBounce;

    // Sparkling breadcrumb trail leading to prop
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      const tx = friendX + charR * 0.8 + (propX - friendX - charR * 0.9) * t;
      const ty = groundY + Math.sin(t * Math.PI * 2 + time * 4) * 8;
      ctx.fillStyle = '#FFD93D';
      ctx.beginPath();
      ctx.arc(tx, ty, unit * 0.013 * (0.6 + 0.4 * Math.sin(time * 8 + i)), 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing halo behind target prop
    ctx.fillStyle = 'rgba(255, 240, 150, 0.45)';
    ctx.beginPath();
    ctx.arc(propX, propY, charR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    drawPropOnCanvas(ctx, episode.story.focusProp, propX, propY, charR * 1.15, time);

    // Mischievous Critter Cameo peeking out playfully on the right (pure visual hint!)
    if (showCritterCameo && p > 0.25) {
      const peek = Math.min(1, (p - 0.25) / 0.35);
      const critterX = w * (1.06 - peek * 0.14);
      const critterY = groundY - charR * 1.08;
      drawCritterOnCanvas(ctx, theme.critterKind, critterX, critterY, charR * 0.62, {
        role: episode.episodeNum === 5 ? 'boss' : 'chaser',
        mode: 'chase',
        time,
        alertTimer: p > 0.5 ? 1 : 0,
      });
    }

    // Exclamation / sparkle cue above Hero when excited to help
    if (p > 0.45) {
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#C98A00';
      ctx.lineWidth = 2.5;
      ctx.save();
      ctx.translate(heroX, groundY - charR * 1.55);
      traceStarPath(ctx, charR * 0.32, charR * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // ---- OUTRO CELEBRATION + EPISODIC CLIFFHANGER ----
    const cliffPhase = episode.story.cliffhangerAction !== 'none' ? Math.max(0, (p - 0.5) / 0.5) : 0;

    // Special chapter finale effects!
    if (episode.story.outroAction === 'rainbow-burst') {
      const rCols = ['#FF5E7E', '#FFD93D', '#4ADE80', '#60A5FA', '#C084FC'];
      rCols.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = unit * 0.032;
        ctx.beginPath();
        ctx.arc(w * 0.5, groundY + charR * 0.2, unit * (0.45 - idx * 0.034), Math.PI, Math.PI + Math.PI * Math.min(1, p * 1.6));
        ctx.stroke();
      });
    } else if (episode.story.outroAction === 'party') {
      // Confetti pieces raining happily!
      const cCols = ['#FF5E7E', '#FFD93D', '#4ADE80', '#60A5FA', '#C084FC'];
      for (let i = 0; i < 18; i++) {
        const cx = ((i * 97 + time * 40) % w);
        const cy = ((i * 53 + p * h * 0.9) % h);
        ctx.fillStyle = cCols[i % cCols.length];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * 4 + i);
        ctx.fillRect(-5, -3, 10, 6);
        ctx.restore();
      }
    }

    const heroX = w * 0.36;
    const friendX = w * 0.62;
    const jump = Math.abs(Math.sin(time * 9)) * charR * 0.35;

    drawHeroOnCanvas(ctx, profileId, heroX, groundY - jump, charR, {
      hatId,
      facing: 'right',
      emotion: 'celebrate',
      time,
    });
    drawFriendOnCanvas(ctx, theme.friendId, friendX, groundY - jump * 0.85, charR * 0.95, time, 'celebrate');

    // Floating hearts on hug / party!
    if (episode.story.outroAction === 'hug' || episode.story.outroAction === 'party') {
      for (let i = 0; i < 3; i++) {
        const hx = w * 0.49 + (i - 1) * charR * 0.65;
        const hy = groundY - charR * (1.35 + i * 0.25) - p * 22;
        ctx.fillStyle = '#FF5E8A';
        ctx.beginPath();
        ctx.arc(hx - 4, hy, 5, 0, Math.PI * 2);
        ctx.arc(hx + 4, hy, 5, 0, Math.PI * 2);
        ctx.moveTo(hx - 9, hy + 1);
        ctx.lineTo(hx, hy + 11);
        ctx.lineTo(hx + 9, hy + 1);
        ctx.fill();
      }
    }

    // Center reward prop (or launching rocket!)
    const rewardY =
      episode.story.outroAction === 'launch'
        ? groundY - charR * 0.8 - p * h * 0.55
        : groundY - charR * 0.95 - Math.sin(time * 6) * 6;
    drawPropOnCanvas(ctx, episode.story.rewardProp, w * 0.49, rewardY, charR * 1.15, time);

    // Visual Cliffhanger for Episodes 1..4 linking right into the next episode!
    if (cliffPhase > 0 && episode.story.cliffhangerProp) {
      const cx = w * (0.74 + cliffPhase * 0.14);
      const cy = h * 0.34 - Math.abs(Math.sin(cliffPhase * Math.PI * 2)) * charR * 0.45;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, cliffPhase * 2);
      ctx.fillStyle = 'rgba(255, 245, 160, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, charR * 0.65, 0, Math.PI * 2);
      ctx.fill();
      drawPropOnCanvas(ctx, episode.story.cliffhangerProp, cx, cy, charR * 0.92, time);
      // Forward sparkle arrow cue ->
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = '#C98A00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + charR * 0.65, cy - 8);
      ctx.lineTo(cx + charR * 0.95, cy);
      ctx.lineTo(cx + charR * 0.65, cy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Renders a small cute SVG badge for any of the 8 Animal Friends (used in Chapter Cards & Album).
 */
export function renderFriendMiniSvg(friendId: FriendId): string {
  switch (friendId) {
    case 'pip-bunny':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <ellipse cx="29" cy="21" rx="7" ry="16" transform="rotate(-14 29 21)" fill="#FFF5E1" stroke="#B87A4B" stroke-width="3"/>
        <ellipse cx="52" cy="24" rx="7" ry="15" transform="rotate(26 52 24)" fill="#FFF5E1" stroke="#B87A4B" stroke-width="3"/>
        <circle cx="40" cy="46" r="23" fill="#FFF5E1" stroke="#B87A4B" stroke-width="3.2"/>
        <circle cx="32" cy="42" r="3.8" fill="#233240"/><circle cx="48" cy="42" r="3.8" fill="#233240"/>
        <ellipse cx="40" cy="49" rx="4" ry="2.6" fill="#FF7597"/>
        <path d="M33 54 Q40 60 47 54" fill="none" stroke="#6E4226" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case 'barnaby-bear':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="22" cy="24" r="10" fill="#C98A4B" stroke="#7A491E" stroke-width="3"/>
        <circle cx="58" cy="24" r="10" fill="#C98A4B" stroke="#7A491E" stroke-width="3"/>
        <circle cx="40" cy="44" r="24" fill="#C98A4B" stroke="#7A491E" stroke-width="3.2"/>
        <ellipse cx="40" cy="51" rx="12" ry="9" fill="#FFF1D0"/>
        <circle cx="31" cy="39" r="3.8" fill="#233240"/><circle cx="49" cy="39" r="3.8" fill="#233240"/>
        <ellipse cx="40" cy="47" rx="4.5" ry="3" fill="#4A2C12"/>
      </svg>`;
    case 'lulu-whale':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M40 24 Q33 10 25 14 M40 24 Q47 10 55 14" fill="none" stroke="#B8F3FF" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="38" cy="46" rx="25" ry="20" fill="#4EC5F1" stroke="#1875A8" stroke-width="3.2"/>
        <ellipse cx="36" cy="56" rx="17" ry="8" fill="#E6FAFF"/>
        <circle cx="29" cy="43" r="3.8" fill="#233240"/><circle cx="45" cy="43" r="3.8" fill="#233240"/>
        <path d="M31 51 Q37 56 43 51" fill="none" stroke="#1875A8" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case 'mochi-cat':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M18 39 L22 15 L36 28 Z M62 39 L58 15 L44 28 Z" fill="#FFFDF9" stroke="#C94A82" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="40" cy="46" rx="24" ry="21" fill="#FFFDF9" stroke="#C94A82" stroke-width="3.2"/>
        <circle cx="52" cy="25" r="6" fill="#FF5E9C"/>
        <circle cx="31" cy="43" r="3.8" fill="#233240"/><circle cx="49" cy="43" r="3.8" fill="#233240"/>
        <circle cx="40" cy="49" r="3" fill="#FF5E9C"/>
      </svg>`;
    case 'pingu-penguin':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <ellipse cx="40" cy="44" rx="23" ry="24" fill="#334E73" stroke="#1C2E47" stroke-width="3.2"/>
        <ellipse cx="40" cy="49" rx="16.5" ry="16.5" fill="#FFFFFF"/>
        <circle cx="31" cy="41" r="3.8" fill="#233240"/><circle cx="49" cy="41" r="3.8" fill="#233240"/>
        <path d="M34 47 L46 47 L40 55 Z" fill="#FF9F1C" stroke="#C76900" stroke-width="2" stroke-linejoin="round"/>
      </svg>`;
    case 'bubo-owl':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M20 34 L18 16 L32 26 Z M60 34 L62 16 L48 26 Z" fill="#8E6CD8" stroke="#4B2E91" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="40" cy="45" r="23" fill="#8E6CD8" stroke="#4B2E91" stroke-width="3.2"/>
        <circle cx="31" cy="41" r="9" fill="#FFF8CC" stroke="#4B2E91" stroke-width="2.2"/>
        <circle cx="49" cy="41" r="9" fill="#FFF8CC" stroke="#4B2E91" stroke-width="2.2"/>
        <circle cx="31" cy="41" r="4" fill="#233240"/><circle cx="49" cy="41" r="4" fill="#233240"/>
        <path d="M36 48 L44 48 L40 55 Z" fill="#FFD93D"/>
      </svg>`;
    case 'draco-rainbow':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M25 27 L21 13 L34 22 Z M55 27 L59 13 L46 22 Z" fill="#FFD93D" stroke="#C98A00" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="17" cy="46" rx="10" ry="6" transform="rotate(-18 17 46)" fill="#FF9CE3" stroke="#B84499" stroke-width="2.5"/>
        <ellipse cx="63" cy="46" rx="10" ry="6" transform="rotate(18 63 46)" fill="#FF9CE3" stroke="#B84499" stroke-width="2.5"/>
        <circle cx="40" cy="44" r="22" fill="#89D4FF" stroke="#2B79B8" stroke-width="3.2"/>
        <circle cx="32" cy="41" r="3.8" fill="#233240"/><circle cx="48" cy="41" r="3.8" fill="#233240"/>
        <path d="M34 50 Q40 55 46 50" fill="none" stroke="#1E5B8E" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case 'bip-robot':
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <line x1="40" y1="24" x2="40" y2="12" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="40" cy="11" r="5.5" fill="#FFD93D" stroke="#C98A00" stroke-width="2.2"/>
        <rect x="16" y="24" width="48" height="40" rx="13" fill="#7CE8FF" stroke="#1E5F8A" stroke-width="3.2"/>
        <rect x="23" y="32" width="34" height="20" rx="8" fill="#1E293B"/>
        <circle cx="33" cy="41" r="4" fill="#5EEAD4"/><circle cx="47" cy="41" r="4" fill="#5EEAD4"/>
        <path d="M35 47 Q40 51 45 47" fill="none" stroke="#5EEAD4" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
  }
}
