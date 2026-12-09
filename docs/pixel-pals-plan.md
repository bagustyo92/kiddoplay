# Pixel Pals — Implementation Plan

Kid-friendly **color-by-number pixel art** mini-game for **KiddoPlay** (Mini-Game #8), inspired by *Pixel Art Coloring by Number* (`com.super4.pixelart.coloring.number`). Built 100% offline with hand-authored ASCII pixel maps, procedural Canvas 2D effects and procedural Web Audio (zero external assets, non-reader friendly, iPad Landscape & iPhone Portrait).

Design goal: **fun, straightforward, varied every level** — not too easy, not too hard, keeps kids focused while progressing.

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Pixel Pals` (`id: 'pixel-pals'`), registered in `src/core/registry.ts` |
| **Number Legibility** | Each cell shows its **number + faint tint of the target color**, so non-readers can match by color. `Hint Tint` toggle in Parent Gate (default ON); OFF = pure numbers on grey |
| **Art Source** | **Hand-authored ASCII pixel maps in TS** (e.g. `'..RR..'` + palette legend). 2–3 extra animation frames/part overlays per picture for the “comes alive” celebration |
| **Grid Size** | **No zoom/pan.** Cells always finger-sized. Grid grows gradually **8×8 → ~24×24** (iPhone portrait capped ~16×20 by layout-fit; maps authored within limits) |
| **Painting Input** | **Tap + drag sweep**: dragging paints every matching cell under the finger; non-matching cells are skipped silently |
| **Wrong Color** | Tap on a non-matching cell → **not filled**, cell wiggles + soft “boop”, **combo streak resets**, counts as 1 mistake (drag-skips never count as mistakes) |
| **Color Order** | **Free order.** Finishing a color → swatch pops ✅ + chime + **Color Clear** bonus |
| **Selected Color Highlight** | Cells of selected number get darker/textured grey backdrop (like the original app). Each swatch has a **progress ring** showing remaining cells |
| **Structure** | **6 Worlds × 6 Pictures = 36 Levels.** Picture #6 of each world = **Boss** (bigger, two twists, special animation) |
| **Worlds** | 1. 🌻 **Sunny Farm** · 2. 🐠 **Ocean Splash** · 3. 🌳 **Jungle Friends** · 4. 🍭 **Candy Land** · 5. ❄️ **Snowy Fun** · 6. 🚀 **Space Adventure** (picture list in §3) |
| **Level Twists** | 🎨 Classic · 🌟 Sparkle Hunt · 🔮 Mystery Picture · 🪞 Mirror · 🧩 Layer Reveal · 🌈 Gradient · 👾 Boss (2 twists combined). Introduced one per world (§3) |
| **Power-Ups** | Combo meter fills on correct streaks → full = 1 random power-up (hold max **2**): 🪣 **Bucket** (fill connected same-number region) · ➖ **Row Roller** (all matching cells in a row) · 💥 **Paint Bomb** (3×3 area, each cell its correct color) · 🌈 **Rainbow Burst** (rare: finish one random remaining color). Power-up fills still award normal per-cell points |
| **Scoring** | **No visible timer during play** (no panic). Live score counter + juicy combo meter. Formula in §4. Time shown only on Results screen |
| **Stars** | ⭐ = complete (always ≥1) · ⭐⭐ = ≥55% of theoretical max score · ⭐⭐⭐ = ≥80%. Personal best score & time saved per picture |
| **Hints** | Idle ~8s → remaining cells of selected color pulse gently (`Auto Hint Idle`, default ON). Selected color exhausted → next swatch with remaining cells wiggles. 🔍 **Magnifier** button highlights remaining cells (free, but −50 accuracy bonus per use) |
| **Victory Celebration** | 1) Numbers fade, grid lines dissolve, shimmer sweep reveals clean pixel art · 2) **Picture comes alive** (2–3 frame per-picture animation: blink, tail wag, swim, rocket launch, flower bloom) · 3) Pixel confetti + fireworks + active profile hero (Dino/Bunny/Fox) dances in · 4) Results: score counts up, stars drop one by one “ding-ding-DING”, time + “New Record!” |
| **Audio** | **Melodic painting** (each painted cell plays the next pentatonic note → long drags sound like a xylophone run), swatch pop, Color Clear chime, power-up whoosh, wrong boop, sparkle bling, victory jingle + star fanfare. **6 light chiptune world music loops** (`World Music` toggle). 100% procedural Web Audio |
| **Rewards & Meta** | 🖼️ **Museum / Gallery** of finished pictures in frames (tap → replays alive animation + sound). **Gold frame** for 3⭐ pictures. 🖌️ **6 Paint Effects** (Classic default + 1 unlocked per world-boss cleared for worlds 1–5): Glitter, Stars, Bubbles, Rainbow, Cute Flames — changes paint particles |
| **Progression** | Next picture unlocks on completing previous. Next world unlocks after previous world's Boss. **No star gates.** Free replay to chase stars/records |
| **Resume** | Mid-picture progress auto-saved per picture (painted cells, score, combo, elapsed time, mistakes, held power-ups). Timer paused while away. 🔄 Restart in pause menu |
| **Level Map** | **World Shelf** (6 world cards) → **World Gallery** (grid of 6 photo frames). Locked/unfinished = grey silhouette (or “?” for Mystery), finished = full color + stars + gold frame if 3⭐ |
| **HUD Layout** | **iPad landscape**: canvas left-center (max size), vertical swatch palette right (2 columns if many colors). **iPhone portrait**: canvas top, horizontal scrollable palette bottom. **Top bar**: ⬅️ back · score · combo meter · 2 power-up slots · 🔍 hint |
| **Parent Gate** | `Hint Tint` (ON) · `World Music` (ON) · `Auto Hint Idle` (ON) · `Unlock All Levels` · `Unlock All Brushes` |

---

## 2. Twist Mechanics (detail)

| Twist | Behavior |
| --- | --- |
| 🎨 **Classic** | Plain color-by-number |
| 🌟 **Sparkle Hunt** | 3–5 hidden sparkle cells (deterministic per level). Fully hidden until painted. Painting one → bling + +100 + sparkle burst; counter `🌟 2/4` in HUD |
| 🔮 **Mystery Picture** | Map thumbnail/silhouette shows “?”; painted cells render as soft monochrome until **50%** painted, then a “reveal” whoosh colors everything painted so far |
| 🪞 **Mirror** | Picture is horizontally symmetric. Only left half (incl. center column if odd) is paintable; each paint mirrors to the right with a magic trail. Right half shown with ghost numbers |
| 🧩 **Layer Reveal** | Two stages: Stage 1 = background layer; on completion a pop-in animation adds the foreground character layer (new cells + possibly new colors) |
| 🌈 **Gradient** | Palette contains close shades (light/mid/dark of a hue); swatches order by shade and show subtle shade-step markers |
| 👾 **Boss** | Largest picture in world, combines 2 previously introduced twists, extended alive animation |

---

## 3. Worlds, Pictures & Twist Rollout

Grid sizes are indicative; final maps authored within limits and verified by tests.

| World | Pictures (1–5) | Boss (6) | Twists introduced / used | Grid range |
| --- | --- | --- | --- | --- |
| 1. 🌻 Sunny Farm | Apple, Chick, Cow, Tractor, Sunflower | Barn + animals | Classic, Sparkle | 8×8 → 12×12 |
| 2. 🐠 Ocean Splash | Fish, Crab, Octopus, Whale, Sailboat | Mermaid | + Mystery | 10×10 → 14×14 |
| 3. 🌳 Jungle Friends | Monkey, Banana, Butterfly, Lion, Frog | Elephant | + Mirror | 12×12 → 16×16 |
| 4. 🍭 Candy Land | Ice Cream, Donut, Cupcake, Lollipop, Birthday Cake | Candy Castle | + Layer Reveal | 14×14 → 18×18 |
| 5. ❄️ Snowy Fun | Penguin, Snowman, Polar Bear, Reindeer, Gift Box | Cute Ice Dragon | + Gradient | 16×16 → 20×20 |
| 6. 🚀 Space Adventure | Rocket, Planet, Alien, Astronaut, UFO | Giant Robot | Mix of all | 18×18 → 24×24 |

Palette size also grows: **3–4 colors** (World 1) → **8–10 colors** (World 6).

---

## 4. Scoring Formula

```
cellPoints   = Σ over filled cells: 10 × comboMultiplier
                 comboMultiplier = x1 (streak < 10), x2 (streak ≥ 10), x3 (streak ≥ 25)
colorClear   = +50 per color finished
sparkle      = +100 per sparkle cell found
parTime      = totalCells × 0.5s + colorCount × 3s
timeBonus    = max(0, parTime − elapsed) × 5   (per whole second)
accuracy     = max(0, 300 − mistakes × 30 − magnifierUses × 50)
total        = cellPoints + colorClear + sparkle + timeBonus + accuracy
maxScore     = theoretical perfect run (all cells in one unbroken streak, all bonuses, elapsed ≈ 40% of par)
stars        = 1 (complete) | 2 (total ≥ 55% max) | 3 (total ≥ 80% max)
```

- Streak increments per correctly filled cell (tap, drag or power-up); mistakes reset it to 0.
- Combo meter for power-ups fills separately on streak (e.g. every 30 correct cells → 1 power-up), capped at 2 held.
- Thresholds/constants live in one `scoring.ts` and are validated by tests simulating **perfect**, **focused-casual** and **sloppy** runs on every level (3⭐ achievable; casual ≈ 2⭐; sloppy still ⭐).

---

## 5. File Map

### Core Updates
- [src/core/types.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/types.ts) — Add `PixelPalsProgress` on `ProfileData` (per-picture best score/time/stars, in-progress snapshot, unlocked/selected paint effect) and `pixelPalsHintTint`, `pixelPalsWorldMusic`, `pixelPalsAutoHint` on `AppStorageState`.
- [src/core/storage.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.ts) — Bump `CURRENT_VERSION` (`8 → 9`), sanitize `pixelPals` & settings, add store actions (`recordPixelPalsRun`, `savePixelPalsSnapshot`, `clearPixelPalsSnapshot`, `setPixelPalsEffect`, `setPixelPalsHintTint`, `setPixelPalsWorldMusic`, `setPixelPalsAutoHint`, `unlockAllPixelPalsLevels`, `unlockAllPixelPalsEffects`).
- [src/core/storage.test.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.test.ts) — v8→v9 migration, progression unlocks, snapshot save/clear, effect unlocks, toggles, profile reset.
- [src/core/audio.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/audio.ts) — Pixel Pals SFX (`playPaintNote(step)`, `playWrongBoop`, `playColorClear`, `playSparkle`, `playPowerUpGet`, `playPowerUpUse`, `playRevealWhoosh`, `playStarDing(i)`, `playPictureJingle`).

### New Game Module (`src/games/pixel-pals/`)
1. `types.ts` — Data contracts: palette, picture map, frames, twists, level, world, board state, power-ups, events, snapshot.
2. `pictures/` — ASCII pixel maps + palettes + alive-animation frames, one file per world (`farm.ts`, `ocean.ts`, `jungle.ts`, `candy.ts`, `snow.ts`, `space.ts`).
3. `levels.ts` — 6 world themes (colors, music key, background) + 36 level definitions (picture, twists, sparkle seeds).
4. `parser.ts` — ASCII map → numbered cell grid; palette numbering; mirror/layer/gradient validation.
5. `scoring.ts` — Constants, combo multiplier, par time, live score, max score, star thresholds.
6. `engine.ts` — Pure TS simulation: select color, tap/drag paint, wrong taps, combo/streak, power-up meter & effects (bucket flood fill, row, 3×3 bomb, rainbow), sparkle, mystery reveal, mirror, layer stages, hints/idle, completion, snapshot serialize/restore.
7. `engine.test.ts` — All 36 maps parse & respect grid limits; mirror maps symmetric; layer stages valid; power-ups correct; scoring simulations (perfect/casual/sloppy) hit intended star bands; snapshot round-trip.
8. `effects.ts` — Paint effect particles (6 brushes), confetti, pixel fireworks, shimmer sweep.
9. `worldMusic.ts` — Procedural chiptune loops for 6 worlds.
10. `renderer.ts` — Canvas 2D board renderer: tinted/numbered cells, selected highlight, wiggle, hint pulse, mirror ghosting, mystery monochrome, alive animation playback, hero dance.
11. `PixelWorldShelfView.ts` — World Shelf + World Gallery (6 frames, silhouettes, stars, gold frames).
12. `PixelPlayView.ts` — Gameplay screen: canvas, pointer tap/drag, palette with progress rings, top bar HUD, pause/restart, victory sequence & results.
13. `MuseumModal.ts` — Gallery of finished pictures (tap to animate).
14. `BrushModal.ts` — 1-tap Paint Effect picker.
15. `index.ts` — Exports `pixelPalsGame: MiniGameDefinition`.

### Hub & UI Wiring
- [src/ui/icons.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/icons.ts) — `renderPixelPalsCardArtSvg()` + icons (`brush`, `magnifier`, `bucket`, `bomb`, `roller`, `rainbow`, `museum`).
- [src/core/registry.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/registry.ts) — Register `pixelPalsGame` in `MINI_GAMES`.
- [src/ui/ParentGateModal.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/ParentGateModal.ts) & [src/main.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/main.ts) — Pixel Pals controls in Parent Gate.
- [src/styles/main.css](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/styles/main.css) — Responsive `.pp-*` styles for iPad Landscape & iPhone Portrait.
- [README.md](file:///Users/mekari/orca/workspaces/mini-games/anchovy/README.md) — Add Pixel Pals to highlights.

---

## 6. Build Order

1. Types, parser, scoring, engine + tests (pure logic first, verify star bands).
2. Author 36 ASCII pictures + alive frames; tests validate all maps.
3. Storage v9 migration + store actions + tests.
4. Renderer, effects, audio SFX, world music.
5. Play view (input, HUD, palette, victory sequence), World Shelf/Gallery, Museum, Brush modal.
6. Hub wiring, Parent Gate, icons, CSS, README.
7. `pnpm test` + `pnpm build` green; manual playtest on iPad landscape & iPhone portrait viewport.

---

## 7. Verification

- `pnpm test` — engine, parser, scoring simulations, storage migration all pass.
- `pnpm build` — `tsc --noEmit` clean + Vite build succeeds.
- Manual: drag-paint feel, melodic notes, wrong-tap wiggle, each twist in its intro level, each power-up, resume after leaving mid-picture, victory sequence, museum, brush unlock, Parent Gate toggles, both orientations.
