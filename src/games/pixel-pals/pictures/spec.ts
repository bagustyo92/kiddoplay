/**
 * Authoring spec for every Pixel Pals picture. `pictures.test.ts` validates each picture against this.
 *
 * - size: exact [width, height] of the ASCII map
 * - colors: [min, max] number of palette colors
 * - symmetric: every row (base, layer, frames) must be a palindrome (Mirror twist)
 * - layer: picture must define a `layer` overlay (Layer Reveal twist)
 * - gradient: palette must contain close shade families (Gradient twist)
 */
export interface PictureSpec {
  size: [number, number];
  colors: [number, number];
  symmetric?: boolean;
  layer?: boolean;
  gradient?: boolean;
}

export const PICTURE_SPECS: Record<string, PictureSpec> = {
  // World 1 — Sunny Farm
  'farm-apple': { size: [8, 8], colors: [3, 4] },
  'farm-chick': { size: [9, 9], colors: [3, 4] },
  'farm-cow': { size: [10, 10], colors: [4, 5] },
  'farm-tractor': { size: [11, 11], colors: [4, 5] },
  'farm-sunflower': { size: [12, 12], colors: [4, 5] },
  'farm-barn': { size: [14, 14], colors: [5, 6] },
  // World 2 — Ocean Splash
  'ocean-fish': { size: [10, 10], colors: [4, 5] },
  'ocean-crab': { size: [11, 11], colors: [4, 5] },
  'ocean-octopus': { size: [12, 12], colors: [5, 6] },
  'ocean-whale': { size: [13, 13], colors: [5, 6] },
  'ocean-sailboat': { size: [14, 14], colors: [5, 6] },
  'ocean-mermaid': { size: [16, 16], colors: [6, 7] },
  // World 3 — Jungle Friends
  'jungle-monkey': { size: [12, 12], colors: [5, 6], symmetric: true },
  'jungle-banana': { size: [13, 13], colors: [5, 6] },
  'jungle-butterfly': { size: [14, 14], colors: [6, 7], symmetric: true },
  'jungle-lion': { size: [15, 15], colors: [6, 7] },
  'jungle-frog': { size: [16, 16], colors: [6, 7], symmetric: true },
  'jungle-elephant': { size: [18, 18], colors: [7, 8], symmetric: true },
  // World 4 — Candy Land
  'candy-icecream': { size: [14, 14], colors: [6, 7], symmetric: true },
  'candy-donut': { size: [15, 15], colors: [6, 7], layer: true },
  'candy-cupcake': { size: [16, 16], colors: [7, 8] },
  'candy-lollipop': { size: [16, 17], colors: [7, 8], layer: true },
  'candy-cake': { size: [17, 17], colors: [7, 8] },
  'candy-castle': { size: [20, 20], colors: [8, 9], layer: true },
  // World 5 — Snowy Fun
  'snow-penguin': { size: [16, 16], colors: [7, 8], gradient: true },
  'snow-snowman': { size: [17, 17], colors: [7, 8], layer: true },
  'snow-polarbear': { size: [18, 18], colors: [8, 9], gradient: true },
  'snow-reindeer': { size: [18, 18], colors: [8, 9], symmetric: true },
  'snow-gift': { size: [18, 18], colors: [8, 9] },
  'snow-icedragon': { size: [20, 22], colors: [9, 10], gradient: true },
  // World 6 — Space Adventure
  'space-rocket': { size: [18, 20], colors: [8, 9], symmetric: true },
  'space-planet': { size: [19, 19], colors: [9, 10], gradient: true },
  'space-alien': { size: [19, 20], colors: [9, 10] },
  'space-astronaut': { size: [20, 21], colors: [9, 10], layer: true },
  'space-ufo': { size: [20, 20], colors: [9, 10] },
  'space-robot': { size: [20, 24], colors: [10, 10], symmetric: true, gradient: true },
};

/** Hard caps so cells always stay finger-sized without zoom. */
export const MAX_GRID_WIDTH = 20;
export const MAX_GRID_HEIGHT = 24;
