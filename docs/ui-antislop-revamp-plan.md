# KiddoPlay UI & In-Game Art Revamp Plan

Classification: INTERNAL

Master execution plan for upgrading all 14 KiddoPlay mini-games, shell, and Parent Control Center under `DESIGN.md` and the `antislop` rules, without modifying any game engine logic, physics, scoring, levels, hitboxes, or save schemas.

## Why In-Game Art Is Mandatory

Comparing `snake-journey` before and after (`e344abb`) shows why UI chrome alone is only half the transformation:

- **Before (`snake-journey`):** stacked circles for the snake body, simple circles with tiny stems for fruit, flat polka-dot green floor, pill badges.
- **After (`snake-journey`):** one continuous tapered body with shading, pattern, blinking eyes, darting tongue, and fitted hats (`snakeArt.ts`); hand-crafted outlined apples, berries, pears, bananas, mushrooms, pinatas, and power bubbles cached as high-DPI sprites with warm dark-mode rims (`props.ts`, `sprites.ts`); organic layered ground scenery per world (`ground.ts`); shape-coded threat badges; single art source shared across playfield, wardrobe, map, summary, and hub card.

Every game revamp (starting with Wave 1B for the four Wave 1 action games, and built in from day one for Wave 2 and Wave 3) must deliver **both** UI/chrome revamp **and** this living in-game asset standard.

## Hard Boundaries (Every Wave)

- **Never touch:** `engine.ts`, `*.test.ts`, level/catalog/skin/garage/chapter data, scoring, physics, hitboxes, `src/core/storage.ts`, `src/core/types.ts`, `src/styles/game-kit.css`, `src/ui/icons/legacy.ts`.
- **Single-game ownership:** Each agent edits only `src/games/<id>/`.
- **Verify live:** `pnpm test`, `pnpm build`, zero static hygiene issues (no emoji, no em dash, no legacy kit imports), Puppeteer click-through + visual screenshot inspection in light & dark at `390x844`, `1024x768`, and `1440x900`.
- **Keep dev server up:** Maintain `npx vite --host --port 5191 --strictPort` after every wave for phone verification.

---

## Completed Foundation

### Pilot (Done)
- Split `main.css` and `icons.ts` into per-game modules (`fa95e40`).
- Added `DESIGN.md`, light/dark theme tokens, and self-hosted offline Fredoka + Plus Jakarta Sans fonts (`bbbb671`).
- Rebuilt profile picker and toy-shelf hub (`aa18b9c`), Parent Control Center (`0c1775f`), and **Snake Journey** full UI + in-game art (`e344abb`).

### Wave 1A: Chrome, Maps, Modals, Icons, Dark Mode (Done)
- **Star Pop** (`dcb1dbd`, `e74175e`): cockpit-dial star chart map, Hangar modal, HUD, hub card, dark mode.
- **Bouncy Roll** (`c7f1704`): wooden marble-run map, Capsule modal, HUD, hub card, dark mode.
- **Tiny Turbo** (`102a09b`): race paddock map & number roundels, Garage modal, HUD, hub card, dark mode.
- **Tank Royale** (`d09041a`): riveted tin-toy menu, Garage modal, battle HUD, bespoke weapon/biome/chassis icons, hub card, dark mode.
- **Brick Blitz** (`363f7a3`): dark mode tokens, Fredoka offline font, contrast fixes (in-game arena already meets reference craft bar).

---

## Wave 1B: In-Game Asset Craft Upgrade (4 Parallel Agents)

Elevates the live gameplay visuals of the 4 Wave 1 games to match `snake-journey` (`props.ts` / `sprites.ts` / `ground.ts` / `snakeArt.ts`), keeping all existing UI chrome, maps, modals, and `engine.ts` hitboxes intact.

| Game | Renderer Type | Current Primitive Tells | In-Game Asset Upgrade Scope |
|---|---|---|---|
| `star-pop` | 2D Canvas | Stacked white-circle clouds, flat navy sky with sparse dots, simple triangle rocket & basic geometric enemies/gems/shots | New `art.ts` + `sprites.ts` + `backdrop.ts`: cached layered world backdrops (nebula clouds, ringed planets, horizon landmarks for all 5 worlds); unified smooth-hull ships with cockpit glass, rivets, banking tilt, and animated thruster plumes (shared with Hangar via `SvgPen`); expressive multi-layer illustrated enemies & bosses (shaded fluffy clouds with brows/reactions, toy saucer drones, crystal comets, armoured bosses); outlined high-DPI sprite cache for every shot, gem, star coin, weapon capsule, and pickup. |
| `bouncy-roll` | Three.js 3D | Flat yellow disc coins, raw pink octahedron gems, single-colour oval balloons on plain cubes, stacked bare spheres for clouds, plain checkerboard track & raw box/cylinder obstacles | Upgrade `renderer.ts` + new `textures.ts` / `props3d.ts`: wood-grain grooved marble-run track & painted peg-bolted side rails matching the wooden marble-run motif; embossed metallic star-stamped gold coins with bevel rims; faceted glossy jewel pickups; striped multi-panel hot-air balloons with woven baskets & ropes; sculpted multi-puff clouds; lacquered toy bowling pins & crowned King Pin; striped wooden mallet hammers, coiled spring bumpers, and painted toy gates. |
| `tiny-turbo` | Three.js 3D | Stacked untextured coloured boxes for karts, raw sphere+cone primitive animal drivers, bare 3-beam start gantry, cone-on-cylinder trees, plain grey asphalt & bare hills | Upgrade `renderer.ts` + new `textures.ts` / `kartArt.ts`: bevelled/tapered toy karts with painted racing stripes, number roundels (`1`-`4`), detailed wheel rims/treads, sculpted windshields with gloss, chrome exhausts, glowing headlamp/taillamp lenses; expressive sculpted animal drivers with painted eyes/helmets/goggles/ears; grained asphalt track with subtle wear & crisp rumble curbs; checkered truss start/finish gantry with racing banners & lensed lights; textured layered toy trees, striped balloons, embossed star coins, and detailed world roadside props. |
| `tank-royale` | 2D Canvas | Flat brown terrain with thin double green top line, solid flat teal sky with faint grey blobs, generic rounded-rectangle tanks on plain dark ovals, basic dot projectiles & crates | New `tankArt.ts` + `scenery.ts` + `sprites.ts`: riveted tin-toy tanks with articulated caterpillar treads & spinning bogie wheels, sloped stamped hulls, corner rivets, decals, wind-swaying antennae, distinct expressive turrets for all 6 chassis, and scorched damage states (shared with Garage turntable); illustrated subterranean terrain strata (pebbles, roots, sandstone, ice crystals, magma veins) clipped to exact `DestructibleTerrain` silhouette + surface grass tufts/flowers/rocks & scorched blast craters; layered parallax hills & painted sky clouds; outlined toy ordnance, parachute supply crates, and comic-layered blast puffs. |

*(Brick Blitz's playfield arena is already the reference craft bar in `DESIGN.md` and needs no Wave 1B rework.)*

---

## Wave 2: Puzzles & Brain Shelf (4 Parallel Agents: Full UI + In-Game Art Together)

Each game ships in one cohesive pass: `DESIGN.md` palette (Light & Dark), unique motif, bespoke SVG icons, illustrated map/picker, modals, hub card art, **and** full in-game playfield asset craft.

| Game | Prefix / Dial | Motif | In-Game Asset Craft Focus |
|---|---|---|---|
| `jelly-blocks` | `jb-` / 2-2-2 | Cake tray: scalloped edge, piped icing | Scalloped baking-tray board with parchment lining; glossy translucent jelly cubes with squash-and-stretch wobble, specular highlights, cute faces on combos, piped icing accents, sugar-sprinkle line-clear bursts, and warm bakery dark mode. |
| `math-play` | `mp-` / 2-2-2 | Birch number tiles on a felt board | Textured warm birch-wood number tiles & stitched green/slate felt board; hand-crafted outlined counting objects, animals, and storybook scene props (`scenes.ts`) replacing flat primitives; tactile chalk/crayon tracing board; illustrated sticker world collectibles. |
| `maze-tales` | `mz-` / 2-3-2 | Storybook plate: page corners, ribbon bookmark | Illustrated storybook maze walls (hedges, stone bricks, ice walls, castle corridors) and textured ground tiles per chapter; unified expressive character art with fitted hats (shared with Hat Closet); crafted key/treasure/lantern pickups and rich chapter plate illustrations. |
| `logic-land` | `ll-` / 2-3-2 | Board game: square tiles, pawn marker | Hand-crafted wooden/cardboard tabletop puzzle tiles, tactile carved pawn/token pieces, bespoke illustrated puzzle card art (`artwork.ts`) with zero emoji or crude geometry, living illustrated Wonder Island buildings (`island.ts`), and engraved brass/wood trophies. |

---

## Wave 3: Art Studio & Worlds Shelf (4 Parallel Agents: Full UI + In-Game Art Together)

| Game | Prefix / Dial | Motif | In-Game Asset Craft Focus |
|---|---|---|---|
| `pixel-pals` | `pp-` / 2-2-2 | Pegboard studio: paint pots, stepped pixel corners | Tactile wooden pegboard studio frame with raised plastic/wooden peg bevels when painted, sculpted paint pots & real bristle/roller/stamp brush artwork, lively splash/confetti particle sprites, and framed gallery museum plaques. |
| `magic-trace` | `mgc-` / 2-2-2 | Desk: ruled paper, crayon tray | Warm paper-grain drawing sheet on a wooden craft desk, tangible wax crayons/markers/glitter pens sitting in a tray, expressive outlined storybook trace templates (`artwork.ts`) that come alive on completion, and richly illustrated stickers. |
| `pet-pals` | `pet-` / 2-2-2 | Nursery felt: stitched edge | Full `snakeArt.ts`-grade organic pet body renderer replacing stacked circles: cohesive animated silhouettes, fur/scale shading, blinking eyes, wagging tails, expressive hunger/sleep/joy faces, fitted accessories, crafted toy/food/soap/brush props, and cozy stitched nursery room backdrop in light & bedtime dark modes. |
| `discovery-world` | `dw-` / 2-2-2 | Specimen card: punched tag, pinned label | Canvas-painted surface textures and toy-diorama craft across all 3D scenes (cratered planets & banded gas giants in Solar System, painted steel/caution-striped Construction machinery, detailed Space Station modules, friendly illustrated Human Body organs), bedtime lighting support, and crisp specimen journal cards. |
