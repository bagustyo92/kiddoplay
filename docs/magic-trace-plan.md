# Magic Trace — Implementation Plan

Kid-friendly **guided tracing, drawing & fine-motor play studio** mini-game for **KiddoPlay** (Mini-Game #9), inspired by *ABC Tracing Preschool Games 2+* (`com.gamesforkids.preschoolworksheets.alphabets`). Built 100% offline with procedural Canvas 2D brushes, animated illustrations, and procedural Web Audio SFX (zero external assets, zero robotic TTS, non-reader intuitive UI, responsive iPad Landscape & iPhone Portrait).

Design goal: **abundant variety (~114 guided sheets + Free Draw), zero-tutorial intuition, satisfying micro-achievements, and long-term sticker & magic-brush hooks** that turn writing/drawing motor practice into joyful play.

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Magic Trace` (`id: 'magic-trace'`), registered in `src/core/registry.ts` as Mini-Game #9 |
| **Target Age & Curve** | Progressive **3–6 years**: forgiving wide finger tracks for toddlers in early categories, scaling smoothly through shapes, uppercase/lowercase letters, numbers, multi-stroke drawings, and connect-the-dots |
| **Core Tracing Mechanic** | **Magnetic Snap-to-Path**: fingers near the active stroke snap cleanly along the track with a moving Character Guide. Lifting a finger or drifting outside **never erases progress** and **never plays a harsh error sound**; the resume point simply pulses gently |
| **Zero-Tutorial Cues** | Active stroke glows brightly with a pulsing start node, subtle directional chevrons, and a waving Character Guide. After **3 seconds of idle**, a glowing demo hand/sparkle glides smoothly along the active stroke (or toward the next dot) to demonstrate visually |
| **Multi-Stroke Order** | **Sequential Spotlight**: only the current stroke is brightly lit; upcoming strokes stay softly dimmed. Completing a stroke triggers a chime + sparkle burst and immediately illuminates the next stroke |
| **Content Pillars (~114 Sheets)** | 6 guided categories (**114 unique sheets**) + 1 bonus **Free Draw** sandbox (§2):<br>1. 〰️ **Pre-Writing Lines & Patterns** (16)<br>2. 🔤 **Uppercase A–Z** (26)<br>3. 🔡 **Lowercase a–z** (26)<br>4. 🔢 **Numbers 0–9** (10)<br>5. 🎨 **Shapes & Trace-to-Draw** (24: 8 shapes + 16 multi-stroke drawings)<br>6. ✨ **Connect-the-Dots** (12) |
| **Audio** | **100% Procedural Web Audio SFX + gentle optional melody** — **NO TTS / Google voice**. Pitch-climbing marimba/xylophone notes while tracing, stroke-complete chimes, magic-scrub shimmer, celebration fanfare, balloon pops, chest knock/pop, and cute sticker sound motifs |
| **Navigation & Flow** | **Hybrid Open + Auto-Flow**: all 6 categories and all 114 sheets are unlocked from the start (no frustration walls). Completed items display a star/stamp badge. Every celebration screen features a large pulsing **Next** button (sequential flow), **Replay**, and **🎲 Surprise** (random uncompleted/fresh sheet) |
| **Celebration & Magic Paint Reveal** | **Hybrid**:<br>• **Pre-Writing, A–Z, a–z, 0–9** → **Instant Comes-Alive**: finished trace reveals a colorful dancing companion illustration + confetti + fanfare + 4–5 tappable pop balloons/stars.<br>• **Shapes, Trace-to-Draw, Connect-the-Dots** → **Magic Paint Reveal** first: outline locks in and kids rub/scrub the canvas for 3–5 seconds to magically paint the hidden colors in (auto-completes at ~72% coverage), then bursts into Comes-Alive animation + confetti + fanfare + pop balloons |
| **Surprise Chest Cadence** | Triggers automatically every **4 completed sheets** — **any completion counts** (new or replayed favorites!). Kid taps the wiggling chest 3× to pop open a new Magic Brush or Character Guide (once all 12 unlockables are collected, chests award a festive **Mini Party** confetti/fireworks burst) |
| **Magic Brushes (8)** | 1 starter + 7 chest unlocks: 🌈 **Rainbow** (starter), ✨ **Starlight**, 🖍️ **Crayon**, 🍬 **Candy Stripe**, 🫧 **Soap Bubbles**, 🔥 **Rocket Flame**, 🌸 **Blossom**, ⚡ **Galaxy Neon** — switchable 1-tap from the side/bottom quick-bar |
| **Character Guides (6)** | 1 starter + 5 chest unlocks: ⭐ **Shooting Star** (starter), 🐝 **Buzzy Bee**, 🚀 **Tiny Rocket**, 🚂 **Mini Train**, 🦋 **Butterfly**, 🚗 **Zippy Car** — rides right at the child's fingertip along the stroke |
| **Living Sticker Album** | Dedicated album modal grouped by the 6 categories (`X / 114 ⭐`). Completed items appear as colorful stickers that dance & play a unique procedural SFX on tap; uncollected items appear as dotted silhouettes that jump directly into tracing when tapped |
| **Bonus Mode: Free Draw** | Creative sandbox canvas where kids freely doodle with all unlocked **Magic Brushes**, pick vibrant ink colors (for colorable brushes), stamp unlocked **Living Stickers** onto the canvas (tappable to bounce + SFX), undo, or 1-tap clear |
| **Parent Gate** | `Track Width` toggle (**Toddler Wide** default vs **Standard Tighter**) · `Unlock All Brushes & Guides` button (easy iPad ↔ iPhone sync) · respects global Audio settings & Profile Reset |
| **Responsive Layout** | **iPad Landscape**: large centered artboard canvas, vertical 1-tap Brush & Guide quick-bar on the right, compact icon top HUD. **iPhone Portrait**: full-width square/tall artboard top-center, horizontal Brush & Guide strip at bottom. `touch-action: none`, zero scroll bounce |

---

## 2. Content Catalog Breakdown (114 Guided Sheets + Free Draw)

All coordinates are authored in normalized `[0..1, 0..1]` artboard space with canonical early-childhood stroke directions (top-to-bottom, left-to-right, counter-clockwise circles).

| # | Category | Count | Reveal Mode | Contents |
| --- | --- | --- | --- | --- |
| 1 | 〰️ **Lines & Paths** *(Pre-Writing)* | **16** | Instant Comes-Alive | 1. Vertical drop (Raindrop → Puddle) · 2. Horizontal road (Car → Garage) · 3. Diagonal slide (Star → Cloud) · 4. Double straight (Twin Rockets) · 5. Cross `+` (Windmill) · 6. X-cross (Treasure X) · 7. Gentle rainbow arch (Butterfly → Flower) · 8. Bowl curve (Boat → Island) · 9. Rolling hills (Bunny → Carrot) · 10. Ocean waves (Fish → Coral) · 11. Sharp zig-zag (Bee → Hive) · 12. Tall mountains (Train → Station) · 13. Loop-de-loop (Airplane → Cloud) · 14. Castle battlements (Knight → Castle) · 15. Snail spiral (Snail → Leaf) · 16. Winding river (Duck → Pond) |
| 2 | 🔤 **Uppercase A–Z** | **26** | Instant Comes-Alive | All 26 letters `A`–`Z` with canonical 1–4 stroke paths. Each triggers a colorful dancing companion icon on completion (Apple, Bee, Cat, Dino, Elephant, Fish, Giraffe, House, Ice Cream, Jellyfish, Kite, Lion, Moon, Nest, Octopus, Penguin, Queen Crown, Rocket, Sun, Train, Umbrella, Van, Whale, Xylophone, Yacht, Zebra) |
| 3 | 🔡 **Lowercase a–z** | **26** | Instant Comes-Alive | All 26 letters `a`–`z` with rounded preschool handwriting strokes (1–2 strokes each) + animated buddy badge celebration |
| 4 | 🔢 **Numbers 0–9** | **10** | Instant Comes-Alive | Digits `0`–`9` (reusing & refining canonical preschool paths). Celebration pops `N` cheerful countable objects (stars/fruits/balloons) one by one with ascending marimba notes (`0` shows an empty magic hat popping confetti!) |
| 5 | 🎨 **Shapes & Drawings** | **24** | **Magic Paint Reveal** | **8 Basic Shapes**: Circle, Square, Triangle, Star, Heart, Crescent Moon, Diamond, Fluffy Cloud.<br>**16 Step-by-Step Drawings** (2–5 strokes each): Smiling Sun, Cozy House, Happy Fish, Butterfly, Little Car, Space Rocket, Daisy Flower, Ice Cream Cone, Cute Cat, Sailboat, Pine Tree, Baby Dino, Rainbow & Clouds, Royal Crown, Birthday Cupcake, Ladybug |
| 6 | ✨ **Connect-the-Dots** | **12** | **Magic Paint Reveal** | 4 to 12 sequentially pulsing dots (supports both **drag-through** and **tap-next-dot**): Starfish (5), Crown (6), Sailboat (6), Ice Cream (7), House (7), Heart (8), Pine Tree (8), Fish (9), Rocket (9), Butterfly (10), Crescent Moon (10), Baby Dino (12) |
| + | 🖌️ **Free Draw** *(Bonus)* | Sandbox | — | Blank warm storybook canvas + unlocked Magic Brushes + color swatches + Living Sticker stamper + Undo / Clear |

---

## 3. Core Mechanics & Pure Engine Design

### A. Magnetic Snap-to-Path (`engine.ts`)
- Each stroke polyline is resampled into uniform arc-length checkpoints (`24–40` points based on stroke length so short bars and long spirals have consistent finger density).
- **Tolerance Corridor**:
  - `toddler` (default): `0.165` normalized radius (~46–56px on iPad/iPhone)
  - `standard`: `0.105` normalized radius (~28–36px)
- **Anti-Skip Lookahead**: checks only `[cursor .. cursor + 5]` upcoming checkpoints per pointer event. This allows fast toddler swipes while preventing accidental short-circuiting across self-intersecting loops (like `8`, `S`, spirals, or star points).
- **Progress Preservation**: lifting the finger (`pointerup`) or moving outside the corridor pauses smoothly without resetting `cursor`. The next target checkpoint + Character Guide immediately pulse to invite the finger back.
- **Stroke Completion**: completes cleanly at ≥90% checkpoints reached (snaps final tail cleanly so kids never get stuck on the last 2 pixels), plays a bright chime + sparkles, and advances `strokeIndex` to spotlight the next stroke.

### B. Connect-the-Dots Mode
- Active target dot (`nextDotIndex`) pulses with a bright halo and sparkles; already-connected segments glow in the active Magic Brush style.
- **Dual Input**: works via **dragging continuously** from dot to dot *or* **tapping** the pulsing next dot — completely frustration-free for 3-year-olds while still rewarding smooth line-drawing for 5–6-year-olds.
- Connecting the final dot closes the outline and transitions smoothly into **Magic Paint Reveal**.

### C. Magic Paint Reveal (Shapes, Drawings & Connect-the-Dots)
- Once tracing finishes on a `revealMode: 'magic-paint'` sheet, the colored procedural artwork is rendered onto an offscreen canvas and masked behind a soft pastel silhouette + dashed outline.
- A lightweight `10×10` coverage grid (only cells intersecting the artwork's bounding region count) tracks where the child rubs/wipes their finger with a wide magic paintbrush (`radius ~0.16`).
- Each newly painted cell emits sparkles and soft shimmer/marimba tones.
- Once **≥72%** of target cells are uncovered, the remaining mask dissolves in a sparkling sweep and launches the **Comes-Alive Celebration** (artwork dances/animates + confetti + fanfare + 4–5 tappable pop balloons).

### D. Surprise Chest & Unlock Progression
- Every completed sheet calls `recordMagicTraceCompletion(profileId, sheetId, allUnlockableIds)`:
  - Adds `sheetId` to `completedSheetIds` (unique set for Living Sticker Album & star summary `earned / 114`).
  - Increments `totalCompletions` and `chestProgress` (`0..3 → 4`).
  - When `chestProgress >= 4`: resets `chestProgress = 0`, selects the next locked item from a curated alternating brush/guide unlock sequence (`bee → sparkles → rocket → crayon → train → candy → butterfly → bubbles → car → flame → blossom → neon`), unlocks it, and returns `{ chestTriggered: true, unlockedReward }` so the UI opens `ChestModal`!
  - If all 12 rewards are already unlocked, still sets `chestTriggered: true, unlockedReward: null` to celebrate with a **Mini Party Chest**.

### E. Procedural Web Audio SFX (`src/core/audio.ts`)
Zero external files and zero Web Speech API / TTS. New methods on `AudioManager`:
- `playTraceNote(stepIndex)` — warm ascending pentatonic xylophone/marimba note while dragging along a stroke (throttled smoothly by distance).
- `playTraceStrokeDone(strokeIndex)` — bright dual-note sparkle chime when a stroke or dot finishes.
- `playMagicScrub(stepIndex)` — gentle harp/shimmer sparkle during Magic Paint Reveal scrubbing.
- `playTraceCelebrate()` — joyful upbeat fanfare arpeggio when a sheet comes alive.
- `playBalloonPop(index)` — playful pitch-varied bubble/balloon pop when tapping celebration balloons.
- `playChestKnock(tapIndex)` — wooden knock + rising pitch anticipation (taps 1 & 2) → triumphant chest-open chord (tap 3).
- `playStickerBoop(variantIndex)` — 6 cute procedural sound motifs (bouncy boing, bird chirp, chime ding, bubbly splash, rocket whoosh, happy horn) mapped deterministically to stickers in the Living Sticker Album & Free Draw.

---

## 4. Storage & Core Integration

### `src/core/types.ts`
Add:
- `MagicTraceTrackWidth = 'toddler' | 'standard'`
- `MagicTraceProgress` on `ProfileData`:
  ```ts
  export interface MagicTraceProgress {
    /** Unique completed sheet IDs (up to 114) */
    completedSheetIds: string[];
    /** Total completions including replays (drives engagement & chest cadence) */
    totalCompletions: number;
    /** Current counter toward next Surprise Chest (0..3) */
    chestProgress: number;
    /** Unlocked Magic Brush IDs ('rainbow' unlocked by default) */
    unlockedBrushIds: string[];
    /** Currently equipped Magic Brush ID */
    selectedBrushId: string;
    /** Unlocked Character Guide IDs ('star' unlocked by default) */
    unlockedGuideIds: string[];
    /** Currently equipped Character Guide ID */
    selectedGuideId: string;
    /** Newly unlocked sticker IDs not yet viewed in Living Sticker Album */
    unseenStickerIds: string[];
  }
  ```
- `magicTraceTrackWidth: MagicTraceTrackWidth` on `AppStorageState` (default `'toddler'`).

### `src/core/storage.ts` & `src/core/storage.test.ts`
- Bump `CURRENT_VERSION` from `9 → 10`.
- Sanitize `profile.magicTrace` and `state.magicTraceTrackWidth` cleanly on load/migration.
- Add store actions:
  - `recordMagicTraceCompletion(profileId, sheetId, unlockOrder)` → returns `{ isNewSheet, chestTriggered, unlockedReward }`
  - `setMagicTraceBrush(profileId, brushId)`
  - `setMagicTraceGuide(profileId, guideId)`
  - `markMagicTraceStickersSeen(profileId)`
  - `setMagicTraceTrackWidth(width)`
  - `unlockAllMagicTraceRewards(profileId, allBrushIds, allGuideIds)`
- Add v9→v10 migration, chest cadence (new + replay), unlock order, track width toggle, unlock-all, and profile reset tests in `src/core/storage.test.ts`.

---

## 5. File Map

### Core & Hub Wiring
- [src/core/types.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/types.ts) — `MagicTraceProgress`, `MagicTraceTrackWidth`, `ProfileData.magicTrace`, `AppStorageState.magicTraceTrackWidth`.
- [src/core/storage.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.ts) — v10 migration, defaults (`'rainbow'`, `'star'`), and Magic Trace store methods.
- [src/core/storage.test.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.test.ts) — Unit tests for Magic Trace persistence & migration.
- [src/core/audio.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/audio.ts) — 7 procedural Web Audio SFX methods for tracing, reveal, chest, balloons, and stickers.
- [src/core/registry.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/registry.ts) — Register `magicTraceGame` as Mini-Game #9.
- [src/ui/icons.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/icons.ts) — `renderMagicTraceCardArtSvg()` + category/UI icons.
- [src/ui/ParentGateModal.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/ParentGateModal.ts) & [src/main.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/main.ts) — Wire `Track Width` toggle & `Unlock All Brushes & Guides` button.
- [src/styles/main.css](file:///Users/mekari/Documents/personal_project/mini-games/src/styles/main.css) — Responsive `.mt-*` styles for iPad Landscape & iPhone Portrait.
- [README.md](file:///Users/mekari/Documents/personal_project/mini-games/README.md) — Document Mini-Game #9: Magic Trace.

### New Game Module (`src/games/magic-trace/`)
1. `types.ts` — Data contracts for sheets, categories, strokes, dots, brushes, guides, engine state, and celebration balloons.
2. `cosmetics.ts` — 8 Magic Brushes & 6 Character Guides metadata, ordered chest unlock list, and procedural Canvas 2D stroke/guide renderers.
3. `artwork.ts` — Procedural Canvas 2D animated illustrations & "comes-alive" scenes for all 114 sheets + Living Sticker thumbnails.
4. `catalog/prewriting.ts` — 16 pre-writing lines & story-path sheets.
5. `catalog/uppercase.ts` — 26 uppercase `A–Z` canonical stroke sheets.
6. `catalog/lowercase.ts` — 26 lowercase `a–z` canonical stroke sheets.
7. `catalog/numbers.ts` — 10 `0–9` stroke sheets with countable celebration objects.
8. `catalog/drawings.ts` — 24 sheets (8 basic shapes + 16 multi-stroke drawings) with Magic Paint Reveal.
9. `catalog/dots.ts` — 12 Connect-the-Dots sheets (4–12 dots) with Magic Paint Reveal.
10. `catalog/index.ts` — Category definitions, `MAGIC_TRACE_SHEETS` (114 total), lookup, sequential Next, and Surprise picker helpers.
11. `engine.ts` — Pure TS tracing, connect-the-dots, magic paint reveal coverage, idle hint timer, and balloon-pop state engine.
12. `engine.test.ts` — Catalog integrity checks for all 114 sheets + tracing/snap/tolerance/connect-the-dots/magic-reveal/flow unit tests.
13. `renderer.ts` — HiDPI Canvas 2D renderer for tracing tracks, directional chevrons, Character Guides, Magic Brushes, idle demo animation, Magic Paint Reveal mask compositing, and Comes-Alive celebration + confetti + balloons.
14. `TraceShelfView.ts` — Visual Category Tabs + Sheet Grid + Free Draw / Surprise / Album / Chest Progress header.
15. `TracePlayView.ts` — Interactive gameplay view with pointer drag/tap handling, 1-tap Brush & Guide quick-bar, Celebration actions (Next / Replay / Surprise), and Surprise Chest trigger.
16. `FreeDrawView.ts` — Creative Free Draw sandbox with Magic Brushes, color swatches, Living Sticker stamper, Undo & Clear.
17. `ChestModal.ts` — 3-tap interactive Surprise Chest reward modal with instant equip.
18. `StickerAlbumModal.ts` — Living Sticker Album modal (tap collected stickers to dance + SFX, tap uncollected silhouettes to jump & trace).
19. `index.ts` — Exports `magicTraceGame: MiniGameDefinition` (`getStarsSummary` returns `{ earned: completedSheetIds.length, total: 114 }`).

---

## 6. Build Order

1. **Core State & Audio**: Update `src/core/types.ts`, `src/core/storage.ts` (v10 + actions), `src/core/storage.test.ts`, and `src/core/audio.ts`.
2. **Types, Cosmetics & 114-Sheet Catalog**: Create `types.ts`, `cosmetics.ts`, and `catalog/*` (`prewriting`, `uppercase`, `lowercase`, `numbers`, `drawings`, `dots`, `index`).
3. **Pure Engine & Tests**: Create `engine.ts` and `engine.test.ts`; run `pnpm test` until 100% green (validates all 114 sheets + every mechanic).
4. **Procedural Artwork & Canvas Renderer**: Create `artwork.ts` and `renderer.ts` (tracks, 8 Magic Brushes, 6 Character Guides, idle demo hand, Magic Paint Reveal mask, Comes-Alive animations, confetti & pop balloons).
5. **Views & Modals**: Create `TraceShelfView.ts`, `TracePlayView.ts`, `FreeDrawView.ts`, `ChestModal.ts`, `StickerAlbumModal.ts`, and `index.ts`.
6. **Hub, Parent Gate & Styling**: Update `src/ui/icons.ts`, `src/core/registry.ts`, `src/ui/ParentGateModal.ts`, `src/main.ts`, `src/styles/main.css`, and `README.md`.
7. **Verification**: Run `pnpm test` + `pnpm build` (`tsc --noEmit && vite build`), and do a visual playtest across iPad Landscape & iPhone Portrait viewports.

---

## 7. Verification Plan

- **Automated Tests (`pnpm test`)**:
  - Storage v9→v10 migration, chest triggers every 4 completions (new & replay), brush/guide equip & unlock-all, track width toggle, profile reset.
  - All 114 catalog sheets pass geometry & metadata validation (valid `[0..1]` bounds, non-empty strokes/dots, valid artwork IDs, unique IDs).
  - Magnetic snap-to-path progression, finger-lift preservation, loop-skip protection, `toddler` vs `standard` corridor tolerances, sequential spotlight stroke switching, Connect-the-Dots tap & drag paths, Magic Paint Reveal 72% completion threshold, and Next/Surprise navigation.
- **Typecheck & Production Build (`pnpm build`)**: Zero TypeScript errors, clean Vite PWA bundle.
- **Manual Playtest Checklist**:
  - Zero-tutorial readability: start pulse, directional chevrons, Character Guide riding finger, 3s idle demo animation.
  - All 6 categories + Free Draw sandbox feel smooth with touch/mouse on both **iPad Landscape** and **iPhone Portrait**.
  - Magic Paint Reveal on Shapes/Drawings/Dots transitions cleanly into Comes-Alive + confetti + pop balloons + pulsing Next button.
  - Surprise Chest pops every 4 completions and immediately equips new Magic Brush / Character Guide.
  - Living Sticker Album dances + plays procedural SFX on tap, and uncollected silhouettes jump directly to that sheet.
  - Parent Gate toggles (`Track Width` & `Unlock All Brushes & Guides`) apply immediately.
