# Maze Tales — Implementation Plan

Wordless visual-storybook maze adventure mini-game for **KiddoPlay** (Mini-Game #6), inspired by *Maze for Kids* (`hu.crabs.kidmaze`), built 100% offline with procedural 2D Illustrated Storybook Canvas art and Adaptive Procedural Web Audio (zero external assets, non-reader UI, iPad Landscape & iPhone Portrait).

---

## 1. Locked Design Decisions

| Area | Decision |
| --- | --- |
| **Title & ID** | `Maze Tales` (`id: 'maze-tales'`), registered in `src/core/registry.ts` |
| **Story Structure** | **Hybrid Episodic**: Active profile (**Dino / Bunny / Fox**) is the hero helping a new animal friend in each of **8 Chapters × 5 Connected Episodes = 40 Levels** |
| **Visual Storytelling** | **2D Illustrated Storybook** (Canvas 2D + 2.5D depth/shadows). **3–4s Live Animated Canvas Vignette** at episode start (1-tap skip) zooming smoothly out into the maze; celebration + 2s visual cliffhanger at finish linking to the next episode. Replay plays cutscene (skippable), **🎲 Shuffle Maze** swaps corridors immediately, **🎬** button replays story anytime |
| **8 Chapters & Friends** | 1. **Sunny Garden** (Pip Bunny — giant carrot) · 2. **Honey Woods** (Barnaby Bear — honey cake) · 3. **Bubble Reef** (Lulu Whale — find Mama Whale) · 4. **Candy Village** (Chef Mochi Cat — birthday cake) · 5. **Snowy Peak** (Pingu Penguin — lost hat & sledding) · 6. **Firefly Hollow** (Bubo Owl — star nest) · 7. **Cloud Kingdom** (Draco Rainbow Dragon — light the rainbow) · 8. **Starry Space** (Bip Robot — build rocket home) |
| **Maze & Mechanics** | Full-screen chunky corridors (`5×5` → max `11×11` / `9×11` adaptive) with **Pac-Man escape loops**, **100% mathematically verified solvable**. Curated seed first time + **🎲 Shuffle Maze**. **Full Toybox**: bonus stars, required story items, color portals, syrup puddles, boost pads, slippery ice runs, button switches & bridges, soft firefly lantern fog, color keys & gates, **Pac-Man Chasers** across all 40 episodes (Ep 1 Wanderer → Ep 2 Direct Chaser → Ep 3–4 Chaser + Ambusher → Ep 5 Crowned Mini-Boss with telegraphed dash), **Rainbow Power Stars** (fleeing blue critters + pop into `zZz` nap!), and **Classic Arcade catch** (poof back to Start; all unlocked gates/keys/stars/items stay preserved!) |
| **Controls & Helpers** | **Smart Finger-Follow/Drag + Tap-to-Go** with smooth **Corner Assist** + **🕹️ D-Pad toggle** in HUD (persisted) + keyboard arrows/WASD. Breadcrumb footprints, automatic dead-end dimming, **✨ Guide Butterfly** (5–6 optimal steps ahead using full state-space BFS), and automatic gentle peek after ~12s idle when `Toddler Assist` is ON |
| **Adaptive Story Music** | **Procedural Web Audio Sequencer** sharing `AudioManager`'s unlocked `AudioContext` — 8 distinct musical worlds adapting to story mood (`intro` → `explore` → `chase` → `rainbow_power` → `near_goal` → `outro`/`cliffhanger`). **Default ON** inside Maze Tales (suspends global lullaby while active, respects global Mute + 🎵 HUD/Parent Gate toggle) |
| **Progression & Rewards** | **All 8 Chapters open at Episode 1**, episodes unlock `1 → 5` per chapter. **Stress-free 3⭐** (finish = 1⭐ + unlock next episode; side-branch bonus collectibles = 2–3⭐). **Interactive Story Album** (40 animated episode stickers + jingles + **▶️ Watch Full Story** mini-movie per completed chapter) + **8 Chapter Reward Hats** gifted on Episode 5 |
| **Parent Gate** | `Toddler Assist` toggle (default ON: ~35% slower chasers, longer Rainbow Power, auto-peek butterfly), `Compact Mazes` toggle (caps grid at `7×7` for ages 2–3, default OFF), `Story Music` toggle (default ON), `Peaceful Mode (No Chasers)` toggle (default OFF), plus `Unlock All 40 Episodes` & `Unlock All 8 Hats` |

---

## 2. File Map

### Core Updates
- [src/core/types.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/types.ts) — Add `MazeTalesProgress` on `ProfileData` and `mazeTalesToddlerAssist`, `mazeTalesCompactMazes`, `mazeTalesStoryMusic` on `AppStorageState`.
- [src/core/storage.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.ts) — Bump `CURRENT_VERSION` (`6 → 7`), sanitize `mazeTales` & settings, add store actions (`recordMazeTalesRun`, `setMazeTalesHat`, `setMazeTalesDpad`, `setMazeTalesToddlerAssist`, `setMazeTalesCompactMazes`, `setMazeTalesStoryMusic`, `unlockAllMazeTalesEpisodes`, `unlockAllMazeTalesHats`).
- [src/core/storage.test.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/storage.test.ts) — Add unit tests for v6→v7 migration, Maze Tales episode progression, hat unlocks, toggles, and profile reset.
- [src/core/audio.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/audio.ts) — Add `suspendGlobalMusic(suspended)`, `getSharedContext()`, `isMuted()`, `isSfxEnabled()`, and Maze Tales procedural SFX (`playFootstep`, `playPortalWhoosh`, `playKeyPickup`, `playGateUnlock`, `playSwitchPress`, `playFireflyChime`, `playStoryBeat`, `playStickerPop`).

### New Game Module (`src/games/maze-tales/`)
1. `types.ts` — Data contracts for chapters, episodes, cutscenes, grid topology, mechanics, simulation state, and events.
2. `hats.ts` — 8 Chapter Reward Hats (metadata, SVG icon previews, Canvas 2D hat renderer).
3. `chapters.ts` — 8 Storybook Chapter themes + 40 curated episodic levels with continuous 5-episode visual narratives and progressive mechanic tweaks.
4. `generator.ts` — Deterministic Mulberry32 seeded maze builder with constructive cut-edge placement for Keys/Gates & Switches/Bridges, Portals, Ice, Syrup, Boosts, Guards, Bonus Stars, full state-space solvability verifier, and optimal state-space BFS hint pathfinder.
5. `engine.ts` — Pure TypeScript simulation (finger-follow + corner assist, tap-to-go pathing, D-Pad/keyboard, ice glide, boost/syrup, portal warp, key→gate magic unlock, switch→bridge, lantern fog, sleepy guards boing, dead-end dimming, butterfly hint, cutscene state machine).
6. `engine.test.ts` — Comprehensive Vitest suite verifying all 40 episodes + shuffled seeds + compact mode are 100% solvable, plus simulation mechanics (keys/gates, switches/bridges, portals, ice, guards, lantern fog, dead-end dimming, hint pathfinding, stars).
7. `storyMusic.ts` — Adaptive Procedural Web Audio music engine with 8 world themes, mood transitions, and episode jingles.
8. `illustrations.ts` — Procedural Canvas 2D storybook art helpers (3 hero profiles + 8 animal friends + 30+ story props + themed animated live cutscene vignette renderer).
9. `renderer.ts` — Full 2D Illustrated Storybook Canvas renderer (2.5D themed walls, floor textures, ambient particles, mechanics, footsteps, dead-end dimming, magic beams, guide butterfly, seamless intro/outro vignette zoom transitions).
10. `StoryAlbumModal.ts` — 8-page Interactive Mini-Theater Sticker Album (40 stickers with live Canvas animation + episode jingle + Watch Full Story 5-episode mini-movie).
11. `HatClosetModal.ts` — 1-tap visual Hat Wardrobe modal showing the hero wearing unlocked chapter gifts.
12. `MazeMapView.ts` — Storybook Chapter Shelf & 5-episode illustrated chapter path spread.
13. `MazePlayView.ts` — Gameplay screen (Canvas, smart touch drag + tap-to-go, optional D-Pad, keyboard, non-reader HUD, Victory & Hat Ceremony overlay).
14. `index.ts` — Exports `mazeTalesGame: MiniGameDefinition`.

### Hub & UI Wiring
- [src/ui/icons.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/icons.ts) — Add `renderMazeTalesCardArtSvg()` and icons (`book`, `dice`, `film`, `sparkle`, `musicOn`, `musicOff`, `dpad`).
- [src/core/registry.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/core/registry.ts) — Register `mazeTalesGame` in `MINI_GAMES`.
- [src/ui/ParentGateModal.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/ui/ParentGateModal.ts) & [src/main.ts](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/main.ts) — Add Maze Tales controls in Parent Gate.
- [src/styles/main.css](file:///Users/mekari/orca/workspaces/mini-games/anchovy/src/styles/main.css) — Responsive `.mt-*` styles for iPad Landscape & iPhone Portrait.
