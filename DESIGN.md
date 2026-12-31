# KiddoPlay Design Direction

Classification: INTERNAL

Read this before touching any UI. It holds the direction; the `antislop` skills are the filter on top of it.

## Soul

KiddoPlay is a real toybox on a sunny floor. Children aged 2 to 5 open it by themselves and cannot read yet, so every control is an object they already know. Parents enter a separate, quiet room behind the math gate.

- **Reads as:** cheerful, warm, hand-made, sturdy. Not sterile, not neon, not a pastel blur.
- **Reference bar:** `src/games/brick-blitz/` (menu, armory modal, icons). Match its craft and brightness, never its palette or its chamfer motif.
- **Light is the default theme.** Dark is the same toybox at bedtime: warm and low, never black, never purple neon.

## Dials

| Surface | Energy | Rhythm | Motion | Motif (the one repeated idea) |
|---|---|---|---|---|
| Shell (profile picker, hub) | 2 | 3 | 2 | Wooden toy shelf: each shelf is a plank the games stand on |
| Parent Control Center | 1 | 2 | 1 | Quiet settings sheet: rows, one teal accent, no illustration |
| `snake-journey` | 2 | 2 | 2 | Leaf: leaf-shaped nodes, vine path |
| `star-pop` | 3 | 2 | 2 | Cockpit dial: round gauges with tick marks |
| `bouncy-roll` | 2 | 2 | 2 | Wooden marble run: grooved rails and pegs |
| `tiny-turbo` | 3 | 2 | 3 | Race paddock: checkered edge, number roundels |
| `tank-royale` | 3 | 2 | 2 | Riveted tin toy: corner rivets, stamped plates |
| `brick-blitz` | 2 | 2 | 1 | Chamfered vault (done; the arena itself is 3/3/3) |
| `jelly-blocks` | 2 | 2 | 2 | Cake tray: scalloped edge, piped icing |
| `math-play` | 2 | 2 | 2 | Birch number tiles on a felt board |
| `maze-tales` | 2 | 3 | 2 | Storybook plate: page corners, ribbon bookmark |
| `logic-land` | 2 | 3 | 2 | Board game: square tiles, pawn marker |
| `pixel-pals` | 2 | 2 | 2 | Pegboard studio: paint pots, stepped pixel corners |
| `magic-trace` | 2 | 2 | 2 | Desk: ruled paper, crayon tray |
| `pet-pals` | 2 | 2 | 2 | Nursery felt: stitched edge |
| `discovery-world` | 2 | 2 | 2 | Specimen card: punched tag, pinned label |
| `ice-bonk` | 2 | 2 | 2 | Arena scoreboard and rink boards (live 3D rink is 3/2/3) |
| `cosmo-gulp` | 2 | 2 | 2 | Toy observatory: brass porthole rims, orbit-arc gauges (live 3D world is 3/2/3) |

If two games could swap skins without anyone noticing, one of them is wrong.

## Palettes

Every pair below was computed: ink and muted text at 4.5:1 or more on page and surface, line and primary at 3:1 or more, text on primary and accent at 4.5:1 or more, in both modes. If you add or change a colour that carries text or an edge, compute it with `~/.claude/skills/antislop-human/contrast-check.py`.

`Line` is the edge of an interactive thing. Decorative dividers may be softer. The accent is for one key moment per screen.

| Surface | Mode | Page | Surface | Ink | Muted | Line | Primary / on | Accent / on |
|---|---|---|---|---|---|---|---|---|
| `shell` | Light | `#FFF4DE` | `#FFFFFF` | `#23324A` | `#55637A` | `#857250` | `#1B7F45` / `#FFFFFF` | `#F5B727` / `#23324A` |
| `shell` | Dark | `#20263A` | `#2D3650` | `#FFF3DC` | `#C6CADB` | `#8590B3` | `#6BD596` / `#10261A` | `#FFC94D` / `#23263A` |
| `parent` | Light | `#F3F5F7` | `#FFFFFF` | `#1C2733` | `#55626F` | `#75828F` | `#1F6F8B` / `#FFFFFF` | `#1F6F8B` / `#FFFFFF` |
| `parent` | Dark | `#171C22` | `#222A33` | `#E8EDF2` | `#AAB6C2` | `#788796` | `#6CC3DE` / `#0C2530` | `#6CC3DE` / `#0C2530` |
| `snake-journey` | Light | `#E6F3D3` | `#FFFDF4` | `#23391F` | `#4A5F43` | `#66814F` | `#2F7D32` / `#FFFFFF` | `#F2B33D` / `#23391F` |
| `snake-journey` | Dark | `#14251D` | `#213A2D` | `#F3F7DF` | `#B9CBB0` | `#7A9F84` | `#8FD16A` / `#12240F` | `#FFD966` / `#2A2408` |
| `star-pop` | Light | `#EAF0FB` | `#FFFFFF` | `#1D2750` | `#505C85` | `#6F7BA6` | `#C7352B` / `#FFFFFF` | `#F7B32B` / `#1D2750` |
| `star-pop` | Dark | `#141A33` | `#212A4D` | `#F2F4FF` | `#B7BFE0` | `#7C88B8` | `#FF8A73` / `#33100A` | `#FFC65C` / `#2B1F05` |
| `bouncy-roll` | Light | `#E4F2F7` | `#FFFAF0` | `#3B2A1A` | `#6B5540` | `#96764F` | `#A8551C` / `#FFFFFF` | `#3BA7C9` / `#16262D` |
| `bouncy-roll` | Dark | `#1F1A17` | `#33291F` | `#FBEFDD` | `#D2BFA6` | `#9C8465` | `#F0A35A` / `#2E1804` | `#6CC7E2` / `#0F262E` |
| `tiny-turbo` | Light | `#F1F1EC` | `#FFFFFF` | `#22262B` | `#565D66` | `#7A818A` | `#C62F2F` / `#FFFFFF` | `#FFC72C` / `#22262B` |
| `tiny-turbo` | Dark | `#1C1F24` | `#2A2F36` | `#F4F5F2` | `#B9BFC7` | `#808995` | `#FF8378` / `#350B08` | `#FFD35C` / `#2A2106` |
| `tank-royale` | Light | `#F0EAD6` | `#FFFCF2` | `#2F3320` | `#5B5F45` | `#7D8060` | `#54682A` / `#FFFFFF` | `#E07B1F` / `#241503` |
| `tank-royale` | Dark | `#1E2118` | `#2E3324` | `#F3F0DE` | `#C2C3A6` | `#8A8E6D` | `#B5CB7A` / `#1D240E` | `#FFA24D` / `#2C1602` |
| `brick-blitz` | Light | `#FFF9EE` | `#FFFFFF` | `#1B2A3D` | `#4E6278` | `#6F859B` | `#218838` / `#FFFFFF` | `#FFD43B` / `#1B2A3D` |
| `brick-blitz` | Dark | `#1A2430` | `#263444` | `#F6F1E4` | `#B9C6D4` | `#7F94AA` | `#69D083` / `#0E2614` | `#FFD75E` / `#2A2106` |
| `jelly-blocks` | Light | `#FFF0EE` | `#FFFFFF` | `#4A1F33` | `#7A4F62` | `#A4708A` | `#B8326B` / `#FFFFFF` | `#3FBFA8` / `#0E2B26` |
| `jelly-blocks` | Dark | `#2A1A24` | `#3F2836` | `#FFEFF3` | `#DDBECB` | `#A67C92` | `#FF9DBD` / `#3D0E22` | `#6FDCC6` / `#0E2B26` |
| `math-play` | Light | `#F7EFDF` | `#FFFFFF` | `#2E3B36` | `#5A6760` | `#7F8573` | `#2D6E5E` / `#FFFFFF` | `#F0A92E` / `#2E2108` |
| `math-play` | Dark | `#1F2E29` | `#293C35` | `#F5F1E2` | `#BCCBC2` | `#7F998C` | `#8AD3BC` / `#0F2A22` | `#FFCB66` / `#2E2108` |
| `maze-tales` | Light | `#F6EAD0` | `#FFFAEC` | `#3E2A1B` | `#6E5641` | `#927551` | `#8A3B2E` / `#FFFFFF` | `#C9952B` / `#2A1C04` |
| `maze-tales` | Dark | `#231C2B` | `#352B40` | `#F7EBD3` | `#CDBDB5` | `#94829A` | `#F0A48C` / `#3A130A` | `#E6BC5C` / `#2B1F05` |
| `logic-land` | Light | `#EAF4EE` | `#FFFFFF` | `#1F2F46` | `#51627A` | `#71839B` | `#2459B5` / `#FFFFFF` | `#FFC23D` / `#1F2F46` |
| `logic-land` | Dark | `#17233A` | `#243450` | `#F1F5FF` | `#B8C5DE` | `#7B8DB0` | `#8FB8FF` / `#0D2147` | `#FFD16B` / `#2A2106` |
| `pixel-pals` | Light | `#F3EFE8` | `#FFFFFF` | `#2D2A32` | `#625C6B` | `#847D8E` | `#0F766E` / `#FFFFFF` | `#EE6C4D` / `#2B0F07` |
| `pixel-pals` | Dark | `#211F27` | `#322F3B` | `#F5F2EC` | `#C2BCCB` | `#8A8397` | `#5CCFC2` / `#07302B` | `#FF9A7D` / `#35120A` |
| `magic-trace` | Light | `#FFF8E7` | `#FFFFFF` | `#2C3560` | `#5D658A` | `#8187A6` | `#3D4FB8` / `#FFFFFF` | `#F28C38` / `#2E1603` |
| `magic-trace` | Dark | `#22253A` | `#32364F` | `#F8F1DF` | `#C5C7DA` | `#878CAB` | `#A9B6FF` / `#141B45` | `#FFAE66` / `#2E1603` |
| `pet-pals` | Light | `#FBEFE6` | `#FFFFFF` | `#4A2F2A` | `#7A5B54` | `#A17A6E` | `#B4483C` / `#FFFFFF` | `#7CC4B0` / `#12302A` |
| `pet-pals` | Dark | `#2B2124` | `#403135` | `#FCEFE6` | `#DCC3BC` | `#A88883` | `#FFA798` / `#3E120B` | `#92D9C6` / `#12302A` |
| `discovery-world` | Light | `#EDF3F1` | `#FFFFFF` | `#1E2F33` | `#50646A` | `#718589` | `#0E6F78` / `#FFFFFF` | `#E9A23B` / `#2B1B04` |
| `discovery-world` | Dark | `#152226` | `#22343A` | `#EDF5F3` | `#B3C7CA` | `#75908F` | `#66CBD2` / `#06292D` | `#F7BE66` / `#2B1B04` |
| `ice-bonk` | Light | `#EAF4FA` | `#FFFFFF` | `#15293E` | `#46617B` | `#5B7A96` | `#0D6499` / `#FFFFFF` | `#D63A32` / `#FFFFFF` |
| `ice-bonk` | Dark | `#15202E` | `#203145` | `#EFF6FC` | `#B5C9DC` | `#7392B0` | `#6AC4F5` / `#0C2233` | `#FF8C7A` / `#330D09` |
| `cosmo-gulp` | Light | `#ECF6F3` | `#FFFFFF` | `#142D30` | `#426165` | `#53767B` | `#0D6A73` / `#FFFFFF` | `#C44A14` / `#FFFFFF` |
| `cosmo-gulp` | Dark | `#132226` | `#1E3338` | `#ECF8F5` | `#B2CDD1` | `#759BA0` | `#65CED4` / `#082428` | `#FF9A66` / `#2B1104` |

Focus ring: `#2B8BC6` (`--kp-focus`) everywhere; it holds 3:1 on all rows above.

World or level colours inside a game (each snake world, each brick segment) are content, not chrome. They may add hues, but the HUD, buttons, and modals stay on the row above.

## Type

- **Fredoka** (`--kp-font-kids`): shell and all games, DOM and canvas. Reason: round, wide-open letterforms that match the numerals children learn. Weights 500, 600, 700; nothing above 700 exists.
- **Plus Jakarta Sans** (`--kp-font-parent`): Parent Control Center only. Reason: an adult voice that tells a parent at a glance they have left the play area.
- Both are self-hosted in `public/fonts/` and cached offline. Never load a font from the network.

## Shape and depth

- Radius: 10px for small controls, 14px for buttons and cards, 20px for modals. A full circle is for things that are round in life (a wheel, a ball, a dial). No pill on everything.
- Edges: 2px solid. Pressable things sit on a hard 3px bottom edge (`0 3px 0`) and sink when pressed.
- Blurred shadow: only for something that really floats above the page (a modal). No glow, except one luminous object per playfield.
- One container per group. No card inside a card.

## Icons

- viewBox `0 0 32 32` for controls, `0 0 48 48` for emblems. Filled silhouette first, one darker outline (2 to 2.5 units), at most one highlight.
- Silhouette test: filled solid black at 32px, can a three-year-old name it? If not, redraw it. Do not add a word to fix it.
- Colour through `currentColor` or CSS variables wherever the icon sits on a themed surface, so it works in both themes.
- No emoji, no Unicode symbol standing in for an icon (including the cross, tick, star, and arrow characters), no icon-library look.
- Inner SVG is `aria-hidden="true"`; the button carries `aria-label`.

## In-game art (playfield and entities)

A game revamp is not finished when only the menu, map, and HUD change. Everything inside the playfield (characters, enemies, vehicles, pickups, obstacles, projectiles, and world ground or backdrop) must reach the same hand-made toybox bar set by `src/games/snake-journey/` (`snakeArt.ts`, `props.ts`, `sprites.ts`, `ground.ts`).

- **Unified silhouettes, not cobbled primitives.** Never leave a character, vehicle, cloud, or enemy looking like stacked bare circles, raw untextured boxes, or basic cones. Draw one cohesive silhouette with shading, specular shine, darker outer outline (2D) or bevelled/textured toy geometry (3D), and small expressive details (blinking eyes, banking tilt, spinning wheels, swaying antennae).
- **Hand-crafted small items.** Every coin, fruit, star, gem, crate, power-up, obstacle, and projectile gets proper illustrated art (2D: 48-unit multi-layer vector shapes cached into high-DPI `SpriteCache` bitmaps with a subtle warm rim in dark mode; 3D: canvas-painted textures with embossed rims, stripes, wood grain, or decals instead of flat single-colour materials).
- **Living world ground and backdrops.** Replace flat fills and repeating polka-dot grids with layered, seeded world scenery (grass tufts, blossoms, pebbles, strata, clouds, constellations, grandstands, wood grain) cached offscreen where static, adapted cleanly for both light and dark modes.
- **Single source of truth.** The character, ship, marble, car, or tank shown in the hub card, map marker, customization preview, and summary must be drawn by the same art module as the live playfield.
- **Strict collision contract.** Visual craft never alters where `engine.ts` places an object or how big its hitbox counts.

## Words

| Slot | Limit |
|---|---|
| Kids button or HUD | Icon only, or 1 to 2 words, or symbol plus number |
| Kids modal or shelf title | 1 to 3 words, no subtitle |
| Tutorial | None. Show a ghost hand, a dotted path, or an arrow |
| Parent row | Short label, plus at most one short line when the effect is not obvious |

No em dash in any text. No invented numbers.

## Theme contract

- `<html data-theme="light|dark">` is set by `src/ui/theme.ts`. DOM styles key off `:root[data-theme='dark'] .your-root`. Canvas and Three.js read `getTheme()` when a view mounts and use `subscribeTheme()`.
- The toggle lives in the top bar of the profile picker and hub.
- A game defines its tokens on its own root class, both modes, and uses only those tokens. Do not read the old `--ink`, `--white`, or `--bg-*` variables: they stay light in both themes for games not yet revamped.
- Playfields that need dark to be readable (`star-pop`, `brick-blitz`) keep a dark arena in both themes. Everything around it follows the theme.

## File ownership

- A game owns `src/games/<id>/` only: `icons.ts` (all its icons plus hub card art) and `styles.css` (own prefix only).
- `src/styles/game-kit.css` and `src/ui/icons/legacy.ts` are shared and frozen. Leaving them is part of a game's revamp: copy the layout you need under your own prefix, never edit them.
- Modal roots keep the class `modal-backdrop` next to the prefixed one: `BlitzPlayView.ts` looks for it to pause.

| Game | Prefix | Note |
|---|---|---|
| `snake-journey` | `sj-` | leaves `journey-*`, `play-*`, `victory-*`, `wardrobe-*` in the kit |
| `star-pop` | `sp-` | leaves the same kit classes |
| `bouncy-roll` | `br-` | leaves the same kit classes |
| `tiny-turbo` | `tt-` | owns its prefix, but Tank Royale borrows its map classes today |
| `tank-royale` | `tr-` | stop using `tt-*` |
| `jelly-blocks` | `jb-` | |
| `math-play` | `mp-` | |
| `maze-tales` | `mz-` | was `mt-`, which Magic Trace also uses |
| `magic-trace` | `mgc-` | was `mt-` |
| `pixel-pals` | `pp-` | |
| `pet-pals` | `pet-` | was `pp-`, which Pixel Pals also uses |
| `logic-land` | `ll-` | |
| `discovery-world` | `dw-` | |
| `brick-blitz` | `bb-` | add dark tokens only |
| `ice-bonk` | `ib-` | |
| `cosmo-gulp` | `cg-` | |

## Never touch

`engine.ts`, `*.test.ts`, level data, scoring, physics, hitboxes, `src/core/storage.ts`, `src/core/types.ts`. Renderers may change how a thing looks, never where the engine says it is or how big it counts.

## Done means

Checked in a running app, light and dark, at 390x844, 1024x768, and 1440x900: no horizontal overflow, targets 44px or more (52px for toddler play controls) with a gap between them, Tab order and focus ring work, Escape closes every modal and focus returns to the button that opened it, no console errors, `pnpm test` and `pnpm build` green. Idle loops stop under `prefers-reduced-motion`, including canvas ones.
