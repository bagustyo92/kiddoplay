import type { MiniGameDefinition } from './types';
import { bouncyRollGame } from '../games/bouncy-roll';
import { brickBlitzGame } from '../games/brick-blitz';
import { discoveryWorldGame } from '../games/discovery-world';
import { iceBonkGame } from '../games/ice-bonk';
import { cosmoGulpGame } from '../games/cosmo-gulp';
import { jellyBlocksGame } from '../games/jelly-blocks';
import { logicLandGame } from '../games/logic-land';
import { magicTraceGame } from '../games/magic-trace';
import { mathPlayGame } from '../games/math-play';
import { mazeTalesGame } from '../games/maze-tales';
import { petPalsGame } from '../games/pet-pals';
import { pixelPalsGame } from '../games/pixel-pals';
import { snakeJourneyGame } from '../games/snake-journey';
import { starPopGame } from '../games/star-pop';
import { tankRoyaleGame } from '../games/tank-royale';
import { tinyTurboGame } from '../games/tiny-turbo';

/**
 * Drop-in Mini-Game Registry.
 * To add Mini-Game #10+ later, create a module under src/games/<name>/
 * exporting a MiniGameDefinition and append it to this array.
 */
export const MINI_GAMES: readonly MiniGameDefinition[] = [
  snakeJourneyGame,
  starPopGame,
  bouncyRollGame,
  jellyBlocksGame,
  tinyTurboGame,
  mathPlayGame,
  mazeTalesGame,
  pixelPalsGame,
  magicTraceGame,
  logicLandGame,
  petPalsGame,
  tankRoyaleGame,
  discoveryWorldGame,
  brickBlitzGame,
  iceBonkGame,
  cosmoGulpGame,
];
