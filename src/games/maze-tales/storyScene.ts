import type { ProfileId } from '../../core/types';
import { getChapterTheme } from './chapters';
import { alertBadge } from './critterArt';
import { propShapes, starShapes } from './propArt';
import { paintScenery, standingLine } from './scenery';
import { circle, ellipse, heart, placed, poly, star, type Shape } from './shapes';
import { SpriteCache } from './sprites';
import type { ChapterId, EpisodeConfig, PropId } from './types';

export interface StoryBeat {
  profileId: ProfileId;
  hatId: string;
  episode: EpisodeConfig;
  mode: 'intro' | 'outro';
  /** 0..1 inside the beat. */
  progress: number;
  time: number;
  /** Whether the chapter's mischief maker peeks into the opening. */
  critter?: boolean;
}

const RAINBOW = ['#FF6B7F', '#FFB73D', '#FFE057', '#5FCB6E', '#5AA9F5', '#A77BF0'];

const thought = (prop: PropId): Shape[] => [
  { d: ellipse(0, -6, 23, 19), fill: '#FFFDF6', stroke: '#5A4030', width: 1.8 },
  { d: circle(-6, 17, 4) + circle(-10, 24, 2.4), fill: '#FFFDF6', stroke: '#5A4030', width: 1.8 },
  ...placed(propShapes(prop), 0, -6, 0.62),
];

const halo = (): Shape[] => [
  { d: star(0, 0, 26, 0.76, 14), fill: '#FFF0A0', alpha: 0.75 },
  { d: star(0, 0, 20, 0.8, 14), fill: '#FFFADC', alpha: 0.9 },
];

const nextMark = (): Shape[] => [
  { d: poly([-9, -14], [12, 0], [-9, 14], [-3, 0]), fill: '#FFC92E', stroke: '#855000', width: 3.4 },
];

const loveHeart = (): Shape[] => [{ d: heart(0, 0, 17), fill: '#FF6F92', stroke: '#8E1C39', width: 3.2 }];

/**
 * The little wordless play before and after every maze. Also runs the album theatre and the
 * picture on the victory page. Landscape and cast are bitmaps; a frame only places them.
 */
export class StoryStage {
  private sprites: SpriteCache;
  private backdrop: HTMLCanvasElement | null = null;
  private backdropKey = '';

  constructor(
    private readonly dpr: number,
    private readonly night: boolean,
    /** Reduced motion: the same story in still pictures. */
    private readonly calm: boolean
  ) {
    this.sprites = new SpriteCache(dpr, false);
  }

  private landscape(w: number, h: number, chapterId: ChapterId): HTMLCanvasElement {
    const key = `${w} ${h} ${chapterId}`;
    if (this.backdrop && this.backdropKey === key) return this.backdrop;
    if (this.backdropKey && !this.backdropKey.startsWith(`${w} ${h} `)) this.sprites.release();
    const canvas = this.backdrop ?? document.createElement('canvas');
    canvas.width = Math.round(w * this.dpr);
    canvas.height = Math.round(h * this.dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(this.dpr, this.dpr);
      paintScenery(ctx, w, h, chapterId, this.night);
    }
    this.backdrop = canvas;
    this.backdropKey = key;
    return canvas;
  }

  /** Paints the whole frame, opaque. `ctx` must be scaled to CSS pixels. */
  paint(ctx: CanvasRenderingContext2D, w: number, h: number, beat: StoryBeat): void {
    ctx.drawImage(this.landscape(w, h, beat.episode.chapterId), 0, 0, w, h);
    const p = Math.max(0, Math.min(1, beat.progress));
    if (beat.mode === 'intro') this.opening(ctx, w, h, beat, p);
    else this.ending(ctx, w, h, beat, p);
  }

  private opening(ctx: CanvasRenderingContext2D, w: number, h: number, beat: StoryBeat, p: number): void {
    const { episode, profileId, hatId, critter = true } = beat;
    const { story } = episode;
    const theme = getChapterTheme(episode.chapterId);
    const time = this.calm ? 0 : beat.time;
    const unit = Math.min(w, h);
    const k = unit * 0.0027;
    const ground = standingLine(w, h);
    const heroX = w * 0.23;
    const friendX = w * 0.5;
    const action = story.introAction;
    const surprise = story.introMood === 'intro_surprise';

    if (action === 'rainbow-fades') this.rainbow(ctx, w * 0.5, ground - k * 30, unit * 0.44, 1, 0.3 + 0.6 * (1 - p));
    if (action === 'wind-blow') {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(2.5, unit * 0.011);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const y = ground - unit * (0.62 - i * 0.15);
        const x = w * (-0.1 + ((p * 1.4 + i * 0.27) % 1) * 0.85);
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + w * 0.08, y - unit * 0.03, x + w * 0.15, y + unit * 0.02, x + w * 0.22, y - unit * 0.01);
        ctx.bezierCurveTo(x + w * 0.27, y - unit * 0.05, x + w * 0.2, y - unit * 0.08, x + w * 0.19, y - unit * 0.045);
      }
      ctx.stroke();
    }

    const ease = Math.min(1, Math.max(0, (p - 0.18) / 0.75));
    const travels = action === 'wind-blow' || action === 'item-rolls' || action === 'trail-sparkles';
    const from = w * 0.68;
    const to = w * 0.86;
    const propX = travels ? from + (to - from) * ease : to - w * 0.03;
    const shake = action === 'rocket-shakes' ? Math.sin(time * 30) * k * 2 : 0;
    const bounce =
      action === 'item-rolls' ? -Math.abs(Math.sin(ease * Math.PI * 3)) * k * 46 : Math.sin(time * 5) * k * 5;
    const propY = ground - k * 34 + bounce;
    const propK = k * 1.15;

    this.sprites.thing(ctx, 'halo', propK * 1.2, halo, propX, propY);
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      const x = friendX + k * 62 + (propX - friendX - k * 92) * t;
      this.sprites.thing(ctx, 'dust', k * 0.3, () => starShapes(), x, ground - k * 6 + Math.sin(t * 6.28 + time * 4) * k * 5);
    }
    this.sprites.prop(ctx, story.focusProp, propK, propX + shake, propY);

    const heroStep = p > 0.55 && !this.calm ? ((Math.floor(time * 7) % 2) + 1) as 1 | 2 : 0;
    this.sprites.hero(ctx, profileId, hatId, 'right', p > 0.38 && surprise ? 'surprised' : 'curious', heroStep, k, heroX, ground);
    this.sprites.friend(ctx, theme.friendId, p > 0.3 && surprise ? 'surprised' : 'curious', k, friendX, ground + k * 3);

    const pop = this.calm ? 1 : Math.min(1, p * 2.8);
    if (pop > 0.05) this.sprites.thing(ctx, `thought ${story.focusProp}`, k * 1.35, () => thought(story.focusProp), friendX + k * 26, ground - k * 196, pop);

    if (p > 0.45) this.sprites.thing(ctx, 'cue', k * 0.75, () => starShapes(), heroX, ground - k * 184 + Math.sin(time * 6) * k * 4);

    if (critter && p > 0.25) {
      const peek = this.calm ? 1 : Math.min(1, (p - 0.25) / 0.35);
      const x = w + k * (46 - peek * 58);
      const y = ground - k * 128;
      this.sprites.critter(ctx, theme.critterKind, 'chase', this.calm ? 0 : ((Math.floor(time * 6) % 2) as 0 | 1), episode.episodeNum === 5, k * 1.15, x, y);
      if (p > 0.5) this.sprites.thing(ctx, 'alert', k * 1.05, alertBadge, x - k * 34, y - k * 40);
    }

    if (action === 'dark-dim') {
      ctx.fillStyle = `rgba(18,12,48,${(0.1 + 0.22 * Math.sin(p * Math.PI)).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private ending(ctx: CanvasRenderingContext2D, w: number, h: number, beat: StoryBeat, p: number): void {
    const { episode, profileId, hatId } = beat;
    const { story } = episode;
    const theme = getChapterTheme(episode.chapterId);
    const time = this.calm ? 0 : beat.time;
    const unit = Math.min(w, h);
    const k = unit * 0.0027;
    const ground = standingLine(w, h);
    const outro = story.outroAction;

    if (outro === 'rainbow-burst') this.rainbow(ctx, w * 0.5, ground - k * 20, unit * 0.47, this.calm ? 1 : Math.min(1, p * 1.6), 1);

    const jump = this.calm ? 0 : Math.abs(Math.sin(time * 6)) * k * 22;
    this.sprites.hero(ctx, profileId, hatId, 'front', 'celebrate', 0, k, w * 0.27, ground - jump);
    this.sprites.friend(ctx, theme.friendId, 'celebrate', k, w * 0.71, ground - jump * 0.8);

    const rise = outro === 'launch' && !this.calm ? p * h * 0.42 : 0;
    const rewardY = ground - k * 58 - rise - Math.sin(time * 5) * k * 5;
    const rewardK = k * 1.3;
    this.sprites.thing(ctx, 'halo', rewardK * 1.2, halo, w * 0.49, rewardY);
    this.sprites.prop(ctx, story.rewardProp, rewardK, w * 0.49, rewardY);

    if (outro === 'hug' || outro === 'party') {
      for (let i = 0; i < 3; i++) {
        this.sprites.thing(ctx, 'heart', k * 0.62, loveHeart, w * 0.49 + (i - 1) * k * 48, ground - k * (150 + (i % 2) * 26) - p * k * 16);
      }
    }
    if (outro === 'party') {
      for (let i = 0; i < 18; i++) {
        const x = (i * 97 + time * 26) % w;
        const y = (i * 53 + p * h * 0.8) % (ground - k * 30);
        ctx.fillStyle = RAINBOW[i % RAINBOW.length];
        const flat = 0.4 + 0.6 * Math.abs(Math.sin(time * 4 + i));
        ctx.fillRect(x, y, k * 7, k * 5 * flat);
      }
    }

    const tease = story.cliffhangerAction === 'none' ? 0 : Math.max(0, (p - 0.5) / 0.5);
    if (tease > 0 && story.cliffhangerProp) {
      const x = w * (0.76 + (this.calm ? 1 : tease) * 0.08);
      const y = ground - k * 218 - (this.calm ? 0 : Math.abs(Math.sin(tease * Math.PI * 2)) * k * 22);
      const before = ctx.globalAlpha;
      ctx.globalAlpha = before * Math.min(1, tease * 2);
      this.sprites.thing(ctx, 'halo', k * 1.35, halo, x, y);
      this.sprites.prop(ctx, story.cliffhangerProp, k, x, y);
      this.sprites.thing(ctx, 'next', k * 0.8, nextMark, x + k * 42, y);
      ctx.globalAlpha = before;
    }
  }

  private rainbow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, drawn: number, alpha: number): void {
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * alpha;
    ctx.lineCap = 'butt';
    ctx.lineWidth = r * 0.068;
    for (let i = 0; i < RAINBOW.length; i++) {
      ctx.strokeStyle = RAINBOW[i];
      ctx.beginPath();
      ctx.arc(x, y, r * (1 - i * 0.066), Math.PI, Math.PI * (1 + drawn));
      ctx.stroke();
    }
    ctx.globalAlpha = before;
  }

  release(): void {
    this.sprites.release();
    if (this.backdrop) {
      this.backdrop.width = 0;
      this.backdrop.height = 0;
    }
    this.backdrop = null;
    this.backdropKey = '';
  }
}
