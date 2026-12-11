# Logic Land — Implementation Plan

Kid-friendly, ad-free, 100% offline **multi-subject visual puzzle & discovery academy** for **KiddoPlay** (Mini-Game #10), inspired by *LogicLike: Kids Learning Games* (`id1565113819`). Built with Vanilla TypeScript, procedural SVG/DOM interactive playboards, real synthesized Web Audio musical instruments & SFX (zero TTS), responsive iPad Landscape & iPhone Portrait layouts, and long-run progression across **9 Worlds × 10 Stages = 90 Stages (450+ dynamic puzzles, 270 ⭐)**.

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Logic Land` (`id: 'logic-land'`), registered in `src/core/registry.ts` as Mini-Game #10; stars the child's active KiddoPlay profile buddy (**Dino / Bunny / Fox**) |
| **Target Age & Curve** | **Progressive 3–7 years (Visual-First)**: Stages 1–3 toddler-friendly (zero reading), Stages 4–7 preschool/kindergarten, Stages 8–10 early elementary brainiacs |
| **Audio & Labels** | **100% Procedural Web Audio SFX (Zero TTS)** with real synthesized instruments for *Music* + gentle optional **procedural BGM** (auto-paused during World 7 *Music*). Primary visual iconography + short optional label badges toggleable **`ID / EN / Icon-Only`** in Parent Gate (default `ID`) |
| **Long-Run Structure** | **9 Worlds × 10 Stages × 5 Puzzles = 90 Stages (270 ⭐)** + **🎲 Mix Adventure**. All 9 Worlds open at Stage 1; Stages 1 → 10 unlock progressively per World. Curated stage rules with fresh seeded variations on replay |
| **9 Topics** | `Numbers`, `Letters`, `Colors`, `Shapes`, `Logic`, `Art`, `Music`, `Natural World`, `Countries` (15 iconic countries featuring Indonesia prominently) |
| **Tactile Interactions** | **Multi-Tactile Mix**: Tap Choice (patterns, odd-one-out, shadows, matrices, balance scales, twins, audio prompts), Drag/Tap-to-Bucket Sorting, Drag/Tap Ordering Ladders, Interactive Paint-Mixing Cauldron, Playable Rainbow Xylophone & Drum Echo, Mirror Symmetry & Pixel Mosaic Grids, Mini Picture Sudoku (3×3 & 4×4), and Slot Builders (Words, Tangram Silhouettes, Country Flags) — every drag mechanic supports 1-tap fallback for toddlers |
| **Mistakes & Hints** | **Zero Game Over + Smart Visual Scaffolding (1–3 ⭐)**: Miss #1 → gentle boing & wrong item dims; Miss #2 → visual logic hint pulse/highlight/audio replay. Stage always awards 1–3 ⭐ based on first-try accuracy |
| **Celebrations & Achievements** | Per-puzzle sparkle + buddy hop + flying star; Stage Clear confetti + fireworks + sequential 1–3 ⭐ + tappable pop balloons + buddy dance; **27 Achievements** with gleaming slide-down Achievement Toast banners + dedicated **🏆 Trophy Room** |
| **Meta-Progression** | **Interactive Wonder Island (36 Animated SVG Toys, 4 per World)** unlocked via a **3-Tap Surprise Chest** every 2 stage completions; draggable & tappable with unique procedural SFX/animations |
| **Parent Gate** | Label Language (`ID / EN / Icon-Only`), Assist Mode (`Toddler Assist / Standard`), Logic Land BGM toggle, Quick Unlock (All 90 Stages & All 36 Island Toys), and a **9-World Mini Report Card** per profile |

---

## 2. File Architecture

### Core Updates
- `src/core/types.ts` — Add `LogicWorldId`, `LogicLabelLang`, `LogicIslandPlacement`, `LogicWorldStats`, `LogicLandProgress`, `LogicLandSettings`; extend `ProfileData` and `AppStorageState`.
- `src/core/storage.ts` — Bump `CURRENT_VERSION` (`10 → 11`), add defaults/sanitizers, backward-compatible migration from v1–v10, and Logic Land store methods.
- `src/core/storage.test.ts` — Add tests for v10 → v11 migration, Logic Land stage/star/streak/chest/achievement/island persistence, and Parent Gate helpers.
- `src/core/audio.ts` — Add procedural synthesized Web Audio instruments (`piano`, `xylophone`, `drum`, `guitar`, `trumpet`, `bell`), `playAchievementUnlock()`, `playMixSplash()`, `playSlotSnap()`, and `playToyBoop()`.
- `src/ui/icons.ts` — Add `renderLogicLandCardArtSvg()`.
- `src/core/registry.ts` — Append `logicLandGame` to `MINI_GAMES`.
- `src/ui/ParentGateModal.ts` & `src/main.ts` — Wire Logic Land Parent Gate controls & 9-World Mini Report Card.
- `src/styles/main.css` — Add responsive `.ll-*` styles for iPad Landscape & iPhone Portrait.

### New Game Module (`src/games/logic-land/`)
1. `types.ts` — World/stage metadata, 8 tactile puzzle schemas, visual token descriptors, achievement definitions, Wonder Island toy schemas, and engine runtime state.
2. `artwork.ts` — Rich procedural SVG illustration library: geometric shapes, animals, foods, nature icons, musical instruments, textures, 15 crisp SVG country flags, 15 iconic world landmarks (including Borobudur, Eiffel, Fuji, Pyramid, Liberty, Pisa, etc.), tangram pieces, balance scales, and silhouettes.
3. `catalog.ts` — The 9 Worlds metadata, 90 curated Stage definitions (10 per World, Tier 1→3), localized `ID / EN` short label dictionaries, and 15 Countries + Nature + Letters vocabularies.
4. `generators.ts` — Seeded deterministic pure TypeScript puzzle generators producing 5 varied puzzles for any of the 90 stages + `generateMixAdventurePuzzles()`.
5. `achievements.ts` — 27 Achievement definitions (18 general/streak/milestone + 9 World Master Crowns) and pure evaluator `evaluateNewAchievements()`.
6. `island.ts` — 36 Interactive Wonder Island toy definitions (4 per World) with procedural SVG art, animation style, sound motif, and scenic Wonder Island backdrop SVG.
7. `music.ts` — Gentle procedural storybook BGM controller (`logicLandMusic`) that suspends global lullaby and automatically mutes during World 7 (*Music*) or when disabled in Parent Gate.
8. `engine.ts` — Pure TypeScript session state machine (no DOM): handles all 8 tactile puzzle types, escalating visual hints, first-try streak tracking, 1–3 ⭐ grading, and per-world stat deltas.
9. `engine.test.ts` — Comprehensive Vitest suite validating all 90 stages generate valid solvable puzzles, Mix Adventure, all 8 interaction engines, escalating hint scaffolding, achievement evaluation, and deterministic seeding.
10. `LogicMapView.ts` — Visual 9-World Explorer Hub + Stage 1–10 selector drawer, **🎲 Mix Adventure** card, **🏝️ Wonder Island** button (with new-toy badge), and **🏆 Trophies** button (with new-medal badge).
11. `LogicPlayView.ts` — Main multi-tactile gameplay screen supporting all 8 interactive boards, live buddy reactions, escalating visual hints, floating Achievement Toasts, Stage Clear fireworks/balloons celebration, and 3-Tap Surprise Chest modal.
12. `WonderIslandModal.ts` — Interactive Wonder Island diorama modal: drag & drop unlocked toys onto the island, tap toys for animations & procedural sounds (including playable Piano & Xylophone!), and clear/rearrange controls.
13. `TrophyRoomModal.ts` — Gleaming Achievements & 9 World Master Crowns showcase where kids can tap unlocked medals to sparkle and celebrate.
14. `index.ts` — Exports `logicLandGame: MiniGameDefinition`.

---

## 3. Verification Plan
1. `pnpm test` — All existing 127 tests + new `logic-land/engine.test.ts` + updated `storage.test.ts` pass.
2. `pnpm build` — `tsc --noEmit && vite build` compiles cleanly with zero TypeScript or bundler errors.
3. Interactive smoke check across key flows (9-World Map, multi-tactile puzzles including Music Xylophone & Countries, Achievements, Wonder Island, Parent Gate).
