# Math Play — Implementation Plan

Kids-friendly, ad-free, 100% offline educational math mini-game for **KiddoPlay** (kids under 5 on **iPad & iPhone**), inspired by *Math Kids (RV AppStudios)* — designed to feel like an interactive toybox rather than a worksheet.

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Math Play` (`id: 'math-play'`), registered in `src/core/registry.ts` |
| **Target Age & Tone** | Kids under 5 (2.5–5 yrs); **100% non-reader, zero spoken tutorials** — everything is visually intuitive. Active profile mascot (**Dino, Bunny, Fox**) cheers, eats, fishes, and dances alongside the child |
| **Math Scope & Range** | **Numbers 1–10** (gradual curve starting at 1–5, expanding to 6–10; Parent Gate can also lock max number to `1–5` for younger toddlers). Covers **Counting**, **Compare (More/Less/Equal)**, **Visual Addition (≤ 10)**, **Visual Subtraction (≤ 10)**, **Sequence / Missing Number**, and **Number Tracing & Writing (0–9 + 10)** |
| **Navigation Structure** | **Hybrid World + Stage Map**: **6 themed Worlds** unlocked from the start so kids can freely explore favorite activities, each containing **5 progressive stages (30 stages total)** + a **🎲 Surprise Mix** button that shuffles activities |
| **Writing & Tracing (`✏️`)** | **World 6 (Magic Board)** teaches writing `0–9` (+ `10`) across 3 progressive tiers: (1) full dotted path + animated guiding star, (2) light ghost + start/end dots, (3) freehand canvas with tolerant offline recognizer & 💡 dotted-guide reveal. **Worlds 1–5** default to playful tap/drag/fish answers + an optional **✏️ Pick & Trace** toggle: once the child picks the right answer, a big dotted tracing card pops up to trace that number and lock in the win! |
| **Fun Retry & Scaffolding** | **Zero Game Over, zero lost lives**. Miss #1 = funny *boing* wobble + mascot silly bounce + wrong choice gently dims. Miss #2 = **automatic visual count-along** (items bounce 1-by-1 with rising musical notes & floating count badges) + subtle golden shimmer on the right answer so the child always succeeds and celebrates. Stage always awards **1–3 ⭐** |
| **Pacing & Rewards** | **5 questions per stage** (~1–2 min). Every correct answer gives an immediate **interactive toy micro-reward** (mascot eats & dances, fish leaps, train zooms, rocket launches) + star flying to the 5-slot bar. Completing a stage pops a **3-tap Surprise Egg / Piñata** unlocking a new collectible sticker |
| **Sticker Diorama** | **Interactive Sticker World** with **3 scenic backdrops** (*Sunny Meadow, Coral Ocean, Starry Space*) — kids drag & place unlocked stickers anywhere, and tapping placed stickers makes them bounce/wiggle with cute SFX (saved per profile) |
| **Audio & Voice** | Rich procedural **Web Audio SFX** (ascending xylophone count notes, playful *boing*, splash, train toot, fanfare) + **optional ultra-short TTS** (`speechSynthesis`) **ONLY** for counting numbers (`"Satu, Dua..."` / `"One, Two..."`) and 1-word cheers (`"Hebat!"` / `"Yay!"`) — **no spoken instructions**. Default **Bahasa Indonesia (`id-ID`)**, toggleable `ID / EN / Off` in Parent Gate |
| **Parent Gate & Report** | Toggle TTS language (`ID / EN / Off`), Max Number cap (`1–5` vs `1–10`), `✏️` Pick & Trace availability, Unlock All Stages / Stickers, plus a **Mini Report Card** showing per-skill practice & mastery for the active profile |
| **Devices & Orientation** | Responsive for both **iPad Landscape** (finger + Apple Pencil via Pointer Events) and **iPhone Portrait**; tracing board minimum `220×220px` (up to `340×340px` on iPad) |

---

## 2. File Map

### New Files (`src/games/math-play/`)
1. `types.ts` — World/stage definitions, question & toy schemas, tracing stroke/guidance types, sticker definitions, diorama state, and runtime state/events.
2. `levels.ts` — 6 Worlds × 5 Stages = 30 handcrafted stage configs (math rules, number bounds, toy themes, tracing guidance tiers, Surprise Mix generator).
3. `questions.ts` — Pure TypeScript question generator (`generateStageQuestions`) with deterministic seed option for tests, duplicate avoidance, `maxNumber` (`5` vs `10`) clamping, and distractor generation tailored for toddlers.
4. `tracing.ts` — Pure TypeScript digit stroke geometry (`0–9` multi-stroke normalized paths), guided corridor progress tracker (generous tolerance for small fingers), and tolerant offline freehand digit recognizer (resampled directional template matching + geometric heuristics for toddler strokes).
5. `tracing.test.ts` — Vitest unit tests for guided stroke progression, multi-stroke digits (`4, 5, 7`), generous toddler corridor tolerance, and freehand recognition for `0–9`.
6. `engine.ts` — Pure TypeScript session state machine (no DOM): 5-question stage loop, Pick & Trace sub-phase, Miss #1 dim / Miss #2 visual count-along scaffolding, star grading (`1–3⭐`), Surprise Egg 3-tap hatch, and Parent Report stat deltas.
7. `engine.test.ts` — Vitest unit tests covering all 6 world question types, `maxNumber = 5` vs `10`, escalating retry scaffolding, guaranteed completion, star thresholds, Pick & Trace flow, and egg hatch reward selection.
8. `stickers.ts` — 36 charming procedural SVG stickers across 3 themes (Meadow, Ocean, Space) + 3 diorama backdrop renderers + cute sound types per sticker.
9. `speech.ts` — Lightweight offline `speechSynthesis` wrapper for short number vocalization (`0–10`) and 1-word cheers in `id-ID` and `en-US` with safe fallback (silent no-op if unsupported/muted/Off, never blocks SFX).
10. `scenes.ts` — Rich procedural SVG/DOM interactive toy scene renderers for all 6 worlds (Counting Basket/Feed/Balloons, Compare Seesaw/Picnic, Addition Train/Pond/Bakery, Subtraction Fishing/Chomp/Balloons, Sequence Train Bridge, and Mascot reactions) + interactive count-along tap bindings.
11. `TracingBoard.ts` — Reusable high-DPI Canvas/SVG Pointer Events component (`touch-action: none`) for both World 6 stages and Worlds 1–5 Pick & Trace popups: dotted guide lines, animated guiding star/rocket along current stroke, rainbow paint trail, particle sparkles, 2-box support for `10`, clear button, and 💡 hint reveal.
12. `StickerWorldModal.ts` — Interactive Sticker Diorama screen: 3 switchable backdrops, unlocked sticker tray, pointer drag-and-drop placement, tap-to-dance/sound animation, and remove/clear helpers.
13. `MathMapView.ts` — Visual non-reader World & Stage picker: 6 colorful world cards (each showing 5 stage dots/pills + star count), **🎲 Surprise Mix** button, and **⭐ Sticker World** button with "new sticker" sparkle badge.
14. `MathPlayView.ts` — Main gameplay screen: top 5-star progress bar, optional `✏️` Pick & Trace toggle, mascot buddy reacting live, interactive toy stage, choice/tracing area, micro-reward celebration animations, 3-tap Surprise Egg/Piñata overlay, and Next / Replay / Sticker World buttons.
15. `index.ts` — Exports `mathPlayGame: MiniGameDefinition`.

### Existing Files to Update
- [src/core/types.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/types.ts) — Add `MathPlaySkillId`, `MathPlayVoiceLang`, `MathPlayStickerPlacement`, `MathPlaySkillStats`, `MathPlayProgress`, `MathPlaySettings`; add `mathPlay: MathPlayProgress` to `ProfileData` and `mathPlaySettings: MathPlaySettings` to `AppStorageState`.
- [src/core/storage.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.ts) — Bump `CURRENT_VERSION` (`6 → 7`), add defaults/sanitizers preserving all v6 profile data, add store methods (`recordMathPlayStage`, `placeMathSticker`, `removeMathSticker`, `setMathPlaySettings`, `unlockAllMathStages`, `unlockAllMathStickers`).
- [src/core/storage.test.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.test.ts) — Add tests for `MathPlayProgress` persistence, v6 → v7 migration, sticker placement persistence, skill report accumulation, and Parent Gate helpers.
- [src/core/audio.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/audio.ts) — Add math/toy Web Audio SFX: `playCountNote(step)` (ascending C-major xylophone `1..10`), `playGentleBoing()`, `playEggCrack(tapIndex)`, `playPinataBurst()`, `playFishSplash()`, `playTrainToot()`, `playTraceSparkle(progress)`, `playStickerBoop(variant)`.
- [src/ui/icons.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/icons.ts) — Add `renderMathPlayCardArtSvg()` (colorful `1 2 3` blocks, rainbow pencil, counting apples, smiling star).
- [src/core/registry.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/registry.ts) — Register `mathPlayGame` in `MINI_GAMES`.
- [src/ui/ParentGateModal.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/ParentGateModal.ts) & [src/main.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/main.ts) — Pass `totalMathPlayLevels` & `allMathStickerIds`; add Math Play settings section (Voice `ID/EN/Off`, Max Number `1–5` / `1–10`, `✏️` Writing Toggle, Unlock All Stages/Stickers, and **Mini Report Card** per skill).
- [src/styles/main.css](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/styles/main.css) — Add responsive `.mp-*` styles (iPad Landscape & iPhone Portrait layouts, bouncy animations, seesaw tilt, floating balloons, fishing pond waves, tracing board framing, egg crack shake, sticker diorama canvas).

---

## 3. Core Technical Spec

### A. Storage Contract (`src/core/types.ts` & `storage.ts`)
```ts
export type MathPlaySkillId =
  | 'counting'
  | 'compare'
  | 'addition'
  | 'subtraction'
  | 'sequence'
  | 'tracing';

export type MathPlayVoiceLang = 'id' | 'en' | 'off';

export interface MathPlayStickerPlacement {
  instanceId: string;
  stickerId: string;
  backdropId: 'meadow' | 'ocean' | 'space';
  xPct: number; // 8..92
  yPct: number; // 12..88
}

export interface MathPlaySkillStats {
  answered: number;
  firstTryCorrect: number;
}

export interface MathPlayProgress {
  /** Highest stage unlocked per world (1..5), all 6 worlds start at stage 1 unlocked */
  unlockedStageByWorld: Record<number, number>;
  /** Stage ID (1..30) -> stars (1..3) */
  starsByStage: Record<number, number>;
  unlockedStickerIds: string[];
  stickerPlacements: MathPlayStickerPlacement[];
  /** Whether the child currently toggled ✏️ Pick & Trace on for Worlds 1-5 */
  pickAndTraceEnabled: boolean;
  /** Cumulative stats for Parent Gate Mini Report Card */
  statsBySkill: Record<MathPlaySkillId, MathPlaySkillStats>;
  totalEggsHatched: number;
}

export interface MathPlaySettings {
  voiceLang: MathPlayVoiceLang;     // default 'id'
  maxNumber: 5 | 10;                // default 10
  allowWritingToggle: boolean;      // default true
}
```
- **Hub Star Summary**: `earned / 90` (30 stages × 3 stars).
- **Backward Compatibility**: Existing `v6` localStorage data migrates cleanly to `v7` without touching Snake, Star Pop, Bouncy Roll, Jelly Blocks, or Tiny Turbo progress.

---

### B. 6 Worlds × 5 Stages = 30 Stages (`levels.ts`)

All 6 Worlds have **Stage 1 unlocked immediately** (so kids never get blocked on a skill they aren't ready for); finishing Stage `k` in a world unlocks Stage `k+1` in that world.

| World | Theme & Mascot Toy | Skill | Stage 1 | Stage 2 | Stage 3 | Stage 4 | Stage 5 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1 (1–5)** | **Kebun Hitung** (Garden Fruits, Balloons & Feed Mascot) | `counting` | Count 1–3 (tap items) | Count 1–5 (pop balloon) | Feed Mascot 1–5 berries | Count 4–8 (mixed toys) | Count 5–10 (garden party) |
| **2 (6–10)** | **Pesta Timbangan** (Seesaw & Picnic Plates) | `compare` | Which is MORE (1–4, big gap) | Which is MORE (1–6) | Which is LESS (1–6) | Make EQUAL (drag items, 1–5) | Mixed More / Less / Equal (1–10) |
| **3 (11–15)** | **Kereta Tambah** (Train Cars, Duck Pond & Bakery) | `addition` | Visual Add (sum ≤ 4) | Visual Add (sum ≤ 5) | Visual Add + equation (sum ≤ 7) | Visual Add (sum ≤ 9) | Bakery Add Party (sum ≤ 10) |
| **4 (16–20)** | **Kolam Pancing Kurang** (Fishing Pond & Mascot Chomp) | `subtraction` | Take away 1 (from ≤ 5) | Mascot Chomps (from ≤ 5) | Fish Pond Subtract (from ≤ 7) | Floating Balloons (from ≤ 9) | Fishing Finale (from ≤ 10) |
| **5 (21–25)** | **Jembatan Urutan** (Number Train & River Stones) | `sequence` | Fill end `1, 2, [?]` (1–5) | Fill middle `2, [?], 4` (1–5) | Bridge Stones (3–8) | Train Cars (5–10) | Mixed Missing Number (1–10) |
| **6 (26–30)** | **Papan Ajaib** (Rocket & Rainbow Brush Tracing) | `tracing` | Full Dotted Guide `1–5` | Full Dotted Guide `6–9, 0` | Light Guide `1–5` | Light Guide `6–10` | Freehand + Visual Count & Write `1–10` |

- **Parent Gate `maxNumber = 5` Cap**: Automatically clamps generated numbers/sums in Worlds 1–5 to `≤ 5` and keeps World 6 focused on `0–5` without breaking any stage!
- **🎲 Surprise Mix**: Generates a fresh 5-question stage pulling 1 playful toy question from across the unlocked/available worlds (still rewards a Surprise Egg on completion!).

---

### C. Interactive Toy Mechanics (Non-Reader Visual Intuition)

Every question is playable with zero reading:
1. **Interactive Tap-to-Count on ALL Counting / Add / Sub Scenes**: Tapping any fruit, duck, cupcake, or fish makes it bounce, rings an ascending marimba note (`Do → Re → Mi...`), pops a temporary number badge (`1, 2, 3...`), and optionally speaks the number (`"Satu!"`). Kids learn 1-to-1 correspondence physically!
2. **World 1 — Counting**:
   - *Garden Tap*: Fruits sit on a sunlit meadow; choices are floating colorful balloons/tiles below. Correct tap pops balloons into confetti and fruits jump into mascot's basket.
   - *Feed the Mascot*: Mascot holds up a glowing thought-bubble with a target number (e.g. `3` berries); child taps berries one-by-one into mascot's open mouth until reaching `3`, then mascot does a happy belly dance!
3. **World 2 — Compare (Seesaw)**:
   - Two large animated picnic trays on a tilting **Seesaw**.
   - *More* prompts show a big glowing `⬆️` / crown icon above the seesaw; *Less* shows a tiny feather/down badge; *Make Equal* lets the child tap a `+` basket to drop extra cupcakes onto the lighter side until the seesaw levels out with a rainbow arc!
4. **World 3 — Addition**:
   - Two distinct visual groups (e.g. `2` red apples + `3` green apples, or two colorful train cars with passengers) physically **slide & merge together** when the stage opens, showing a clean visual equation (`2 + 3 = ?`) underneath. Correct answer triggers train whistle & zoom!
5. **World 4 — Subtraction (Fishing & Chomp)**:
   - Starts with `A` items (e.g. `5` berries or `5` balloons), then plays a super clear 0.7s animation of `B` items being **chomped by the mascot** (*nyam-nyam!* leaving cute faint outlines) or **floating away**, leaving `A - B` bright items.
   - Answer choices are **swimming numbered fish** in a sparkling pond (tapping the right fish casts mascot's fishing line and reels the fish jumping into a bucket with water splashes!).
6. **World 5 — Sequence (Bridge / Train)**:
   - 4 colorful train cars or river stepping stones with one empty glowing `?` slot (e.g. `3, 4, [?], 6`). Child taps or drags the matching wooden number block into the gap → the block clicks in and the train zooms across with rainbow smoke!
7. **World 6 — Magic Board (Tracing & Writing)**:
   - Large rainbow blackboard/storybook pad showing the digit + matching visual dots/stars next to it (so `3` also shows `⭐⭐⭐` to connect symbol ↔ quantity).
   - Tracing along the dotted stroke moves a cute **Rocket / Star Brush** leaving a glowing rainbow trail and playing rising sparkle chimes.

---

### D. Guided Tracing & Freehand Recognition (`tracing.ts` & `TracingBoard.ts`)

#### 1. Canonical Digit Paths (`0–9`)
- Each digit is defined in normalized `[0..1, 0..1]` coordinates as `strokes: Point[][]` (1 stroke for `0, 1, 2, 3, 6, 8, 9`; 2 strokes for `4, 5, 7`, following natural preschool handwriting stroke order).
- For **`10`**, `TracingBoard` renders two side-by-side boxes (`[ 1 ][ 0 ]`) and automatically advances focus from box 1 → box 2 with a mini chime!

#### 2. Guided Tracing Mode (`full-guide` & `light-guide`, plus `✏️` Pick & Trace)
- Each stroke is sampled into `N = 24` checkpoints along its polyline.
- As the child drags (finger or Apple Pencil via `PointerEvent`), any point within a **generous corridor radius (`0.16` normalized ≈ `36–50px`)** of the next upcoming checkpoints advances `progressIndex` smoothly (no need to stay pixel-perfect, and lifting the finger mid-stroke keeps progress instead of resetting!).
- When `progressIndex` reaches `>= 88%` of the stroke, the stroke snaps complete with a celebratory sparkle sweep and advances to the next stroke (or triggers the win animation).
- **Animated Guide**: A gentle pulsing green start dot + slowly gliding star shows where to begin and which direction to move — zero text needed.

#### 3. Freehand Mode (`freehand` in Stage 30)
- Child draws freely on the pad; after lifting the pen (`~650ms` idle pause, or tapping a big green ✓ button), the offline recognizer scores the drawn stroke(s) against normalized multi-template variants of `0–9` (accounting for common toddler variations: open vs closed `4`, straight vs hooked `1`, looped vs straight `2`, single-stroke `8`, etc.) using:
  1. Resampled directional point-cloud distance (`$1` / `$P`-inspired invariant matching)
  2. Aspect ratio, start/end quadrant, and closure heuristics (e.g. `0` closed loop, `1` narrow vertical)
- **Tolerant Acceptance**: If the target digit ranks #1 OR within a forgiving similarity margin of the #1 candidate, accept it with celebration!
- **Auto-Scaffolding**: A **💡 Hint** button is always available to overlay the dotted tracing guide; if 2 freehand attempts don't match, the dotted guide automatically fades in gently so the child can trace it and win happily.

---

### E. Fun Retry, Micro-Rewards, Surprise Egg & Sticker Diorama

1. **Fun Retry Escalation (`engine.ts`)**:
   - **Miss #1**: Wrong button/fish does a rubbery wobble + `playGentleBoing()`; mascot hops with a playful curious expression; that wrong option fades to 35% opacity and becomes non-clickable.
   - **Miss #2**: Triggers **Auto Count-Along** — the scene highlights remaining/relevant objects 1-by-1 (`320ms` cadence) with ascending xylophone notes + pop-up badges `1, 2, 3...`, and adds a soft golden pulse ring around the correct answer.
   - **Star Award**: `0–1` total misses across 5 questions → **3⭐**, `2–4` misses → **2⭐**, `5+` misses → **1⭐** (always celebrates!).
2. **Surprise Egg / Piñata (End of Stage)**:
   - After Question 5 fills the 5-star bar, a giant colorful polka-dot **Surprise Egg** drops onto center stage.
   - Tap 1: Egg wobbles & cracks (`playEggCrack(1)`).
   - Tap 2: Bigger shake + golden light beams leak out (`playEggCrack(2)`).
   - Tap 3: **BOOM!** (`playPinataBurst()` + confetti rain) → reveals a newly unlocked animated Sticker (or a bonus Golden Star Trophy if all 36 stickers are already collected) with direct buttons: **Stick It in Diorama**, **Next Stage ▶**, or **Replay ↻**.
3. **Interactive Sticker Diorama (`StickerWorldModal.ts`)**:
   - **36 Procedural SVG Stickers** (12 Meadow: dino baby, bunny, fox, butterfly, strawberry, rainbow, sun, flower, bee, mushroom, tree, cupcake; 12 Ocean: clownfish, octopus, whale, crab, starfish, turtle, seahorse, shell, submarine, coral, jellyfish, dolphin; 12 Space: rocket, astronaut, planet, UFO, comet, moon, alien buddy, star, satellite, telescope, crystal, meteor).
   - **3 Backdrops**: Sunny Meadow, Coral Ocean, Starry Space (switchable via 3 big picture tabs).
   - Drag any unlocked sticker from the bottom tray onto the scene, reposition freely, or tap any placed sticker to make it jump/spin + play a cute boop/chime! Persisted per profile in `localStorage`.

---

### F. Audio & Short TTS (`audio.ts` + `speech.ts`)

- **Web Audio SFX** (always active when SFX enabled):
  - `playCountNote(n)`: C-major/pentatonic ascending marimba notes (`n = 1..10`) so counting feels musical.
  - `playGentleBoing()`: soft pitch-bend rubber boing (never harsh buzzer!).
  - `playTraceSparkle(pct)`: soft crystalline glockenspiel notes rising as the child traces a digit.
  - `playEggCrack(step)` & `playPinataBurst()`: rising pop cracks into cheerful chord cascade.
  - `playFishSplash()`, `playTrainToot()`, `playStickerBoop(variant)`: toy-specific playful sounds.
- **Short TTS (`speech.ts`)**:
  - Uses `window.speechSynthesis` strictly for:
    - Numbers `0–10`: ID (`"Nol", "Satu", "Dua", ..., "Sepuluh"`) / EN (`"Zero", "One", "Two", ..., "Ten"`).
    - 1-word celebrations: ID (`"Hebat!", "Keren!", "Pintar!", "Yeay!"`) / EN (`"Yay!", "Awesome!", "Super!", "Great!"`).
  - **Zero sentences or verbal tutorials.**
  - Cancels stale utterances before speaking (`speechSynthesis.cancel()`) so rapid tapping never queues laggy audio.
  - Respects global mute, `sfxEnabled`, and Parent Gate `voiceLang` (`id` | `en` | `off`).

---

### G. Parent Gate & Mini Report Card (`ParentGateModal.ts`)

Inside the existing Parent Gate (protected by the parent math check), add a **Math Play** section:
- **Voice Numbers**: Segmented toggle `ID (Satu, Dua)` | `EN (One, Two)` | `Off (SFX Only)`
- **Number Range**: `Easy (1–5)` | `Normal (1–10)`
- **Writing Mode (`✏️`)**: Toggle to show/hide the Pick & Trace button in Worlds 1–5
- **Quick Unlock**: `Unlock All 30 Stages` + `Unlock All 36 Stickers`
- **Mini Report Card** (for active profile): 6 compact skill rows (`Counting`, `Compare`, `Addition`, `Subtraction`, `Sequence`, `Tracing`) showing total answered & first-try accuracy bar so parents can spot strengths at a glance.

---

## 4. Implementation Order & Verification Plan

### Build Sequence
1. **Core State & Audio**: Update `src/core/types.ts`, `src/core/storage.ts` (v6→v7), `src/core/audio.ts`, and `src/games/math-play/speech.ts` + `storage.test.ts`.
2. **Pure Logic & Math/Tracing Engines**: Build `types.ts`, `levels.ts`, `questions.ts`, `tracing.ts`, `engine.ts`, `stickers.ts` + comprehensive Vitest suites (`engine.test.ts`, `tracing.test.ts`).
3. **Interactive UI & Toy Scenes**: Build `scenes.ts`, `TracingBoard.ts`, `StickerWorldModal.ts`, `MathMapView.ts`, `MathPlayView.ts`, `index.ts`.
4. **Hub, Parent Gate & Responsive CSS**: Wire `registry.ts`, `icons.ts`, `ParentGateModal.ts`, `main.ts`, and `.mp-*` styles in `src/styles/main.css`.

### Verification Checklist
- `pnpm test` — All existing tests + new `engine.test.ts`, `tracing.test.ts`, and updated `storage.test.ts` pass.
- `pnpm build` — Clean `tsc --noEmit` + Vite PWA production build with zero errors.
- Manual/Browser check (iPad Landscape & iPhone Portrait viewports):
  - All 6 Worlds + Surprise Mix load and play smoothly without any text instructions needed.
  - Tap-to-count ascending notes & Miss #1 / Miss #2 visual scaffolding work as specified.
  - `✏️` Pick & Trace works for single-digit (`1–9`) and two-digit (`10`) answers; World 6 progresses cleanly from dotted guide to freehand + 💡 hint.
  - 3-tap Surprise Egg unlocks a sticker and places/persists it in the interactive Sticker Diorama.
  - Parent Gate toggles (`ID/EN/Off`, `1–5` vs `1–10`, `✏️` toggle) and Mini Report Card update live and persist across reloads.
