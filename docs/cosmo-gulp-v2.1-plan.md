# Cosmo Gulp v2.1: Living City, Competitive Rivals, Mechanics & Cosmetics Plan

Classification: INTERNAL

Status: **Implemented & verified 2026-12-31 (S1: keep Cozy/kidsAssist defaults as-is while decoupling Arcade/Turbo override; S2: full rollout across all 5 chapters; S3: uncommitted on `feat/cosmo-gulp` ready for PR commit).**
Extends [cosmo-gulp-v2-plan.md](./cosmo-gulp-v2-plan.md) based on post-Stage-1 playtest feedback and `/grilling` Round 1.
Style contract: [DESIGN.md](../DESIGN.md).

---

## 1. Playtest Feedback & Root Causes Verified in Code

| Playtest Feedback | Root Cause in Current v2 Stage 1 Code | File Reference |
|---|---|---|
| Map feels empty & barren at high levels | `restock()` only fires during an emergency scarcity check (`left < missing * 2 + 100`), stops once goal XP is reached (including Mega Sweep), never runs in Free Sweep, and neither `Traffic` nor `Walkers` ever respawn swallowed entities. | `engine.ts` (`restock`), `traffic.ts` |
| Objects feel clustered by level | `DISTRICT_MAPS` places Downtown (`LV 8-9`) strictly along the north rows, Parks (`LV 1-2`) around spawn, and Parking in fixed corners — creating large single-tier zones. | `cityLayout.ts`, `levels.ts` |
| Camera is too far / too high at high levels | `FollowCamera.wanted()` scales `deep = 19 * grown^0.57` and `wide = 16.5 * grown^0.63` with `pitch` up to `1.0 rad` (~57°). At LV 10, camera rises to 72–151 units, shrinking objects to ants and pushing LV 10 triangles to 60.5k (over the 35k budget). | `renderer.ts` (`FollowCamera`) |
| Too few rivals in a match | Part 1 spawns only 4 rivals (`3` in Cozy!) on a 134×134 city. GPU shader uniform array `MAX_HOLES` is also hardcoded to `8`. | `catalog.ts`, `levels.ts`, `models.ts` |
| Rivals don't scale to player level / too easy to win | Two causes: (1) `RIVAL_RULES` nerfs rival XP to 50% (Cozy) / 72% (Arcade) and speed to 80–89%; (2) **Bug**: `kidsAssist` defaults to `true` in `storage.ts`, and `engine.ts` sets `this.gentle = difficulty === 'cozy' \|\| kidsAssist`, silently disabling rival hunting/eating even when the user switches to Arcade or Turbo! | `engine.ts`, `storage.ts` |
| Alien pilot looks too small | `size = min(r * 0.42, 0.34 + r * 0.25)` shrinks the pilot's relative ratio as the hole grows (only ~14% of hole diameter at LV 10), making both the pilot and the `#1` crown hard to read. | `models.ts` (`poseCrew`) |

---

## 2. Locked Decisions (`/grilling` Round 1)

1. **Anti-Empty City (Q1 = A):** Off-camera cooldown respawn + smart tier respawn across all modes (including Free Sweep & Mega Sweep), covering static props, moving traffic, and walkers.
2. **Even Level Distribution (Q2 = A):** Mixed-tier city blocks — blocks retain visual identity (park, shops, homes, parking, downtown) while blending small (`LV 1–3`), medium (`LV 4–6`), and large (`LV 7–9`) objects across the entire map.
3. **High-Level Camera (Q3 = B):** Closer, soft-capped 3/4 view from `LV 4+` (~30–35% closer at LV 6–10) with a smooth `+10–15%` dynamic pullback during Turbo or Mega Sweep.
4. **Match Population (Q4 = A):** 8–12 active rivals per match (`MAX_HOLES` raised to `16`).
5. **Competitive Rival Scaling (Q5 = A):** Dynamic Bracket + Fair Growth so every match maintains Ace rivals (equal/`+1`), Peer rivals (equal), and Prey rivals (`-1`/`-2`), plus respawns that keep pace with the match.
6. **New Gameplay Mechanics (Q6):**
   - **Included:** `#1` King Crown & Bounty (with larger, level-scaling alien pilot), `#2` Off-Screen Radar Arrows (including edible-cluster assist!), `#4` Combo Fever (`5x` Golden Frenzy), `#5` Golden Loot Convoy / Mini UFO.
   - **Excluded (per user):** `#3` Giant Boost / Freeze Pulse (skipped so leveling doesn't become too fast).
7. **New Cosmetics & Evolution (Q7 — All Included):**
   - `#1` Hole Interior / Vortex Themes (new Hangar tab, 6 themes)
   - `#2` Gulp Burst FX (new Hangar tab, 6 styles)
   - `#3` Dynamic In-Match Evolution (LV 5 & LV 8 visual aura tiers, `#1` Crown glow, reactive pilot expressions)

---

## 3. Detailed System Specifications

### 3.1 Living Respawn System (Anti-Empty City)

**Goal:** The city always feels bustling and alive at every level, with zero jarring pop-in directly under the player's eyes and zero extra GPU allocations.

- **Per-Prop Cooldown Table:** Track `respawnAt: Float32Array` per prop in `engine.ts` (reuses existing prop pool — zero runtime allocations).
  - Small props (`LV 1–2`): `14–20s` cooldown.
  - Medium props (`LV 3–5`, parked vehicles): `20–28s` cooldown.
  - Large buildings (`LV 6–9`): `32–44s` cooldown.
  - Moving traffic vehicles (`traffic.ts`): `12–16s` cooldown, re-entering their lane loop at the furthest off-camera point with clear bumper gap.
  - Walkers (`traffic.ts`): `16–22s` cooldown, returning to an off-camera sidewalk/park spot.
  - **Never respawned:** `landmark`, `golden-relic`, or collecting-stage signature toys (those keep their dedicated parade wave logic).
- **Off-Camera Gate:** Pass the renderer's current visible world bounds (`viewBounds: { minX, maxX, minZ, maxZ }` padded by `+5` units) into `engine.step(input)` (with a safe distance fallback `24 + player.radius * 3` for headless tests). A cooled-down prop only respawns when its target spot is **outside** the camera view and not overlapping any active hole or solid prop.
- **Smart Tier & Slot Shuffling:**
  - To prevent memorized static layouts and avoid respawning only tiny LV 1 cones when the player is LV 8, respawn checks group eligible spots by footprint class (`small`, `medium`, `large`) and **shuffle available compatible anchor spots** (respecting footprint fit and ground features) when bringing props back.
  - Priority weighting favors props in `[player.level - 3, player.level]` so high-level play constantly sees fresh cars, shops, houses, and towers ready to devour, while still keeping enough `LV 1–3` street props for combo chains and smaller rivals.
- **All Modes Covered:** Runs continuously in Campaign (including during Mega Sweep), Rival Scramble, and Free Sweep.

### 3.2 Mixed-Tier City Blocks

**Goal:** Eliminate "all LV 1 here, all LV 9 far north" grouping while preserving readable, charming toy-city architecture.

- **Rebalanced `DISTRICT_MAPS`:** Scatter Parks, Shops, Homes, Parking, and Downtown blocks more evenly across the 5×5 grid (only keeping Landmark Plaza near upper-center and spawn Park guaranteed dense with ≥28 `LV 1–2` edible props).
- **Every Block Blends 3 Tiers:**
  - **Park blocks:** `LV 1–2` flowers, toys, ducks, figures + `LV 3–4` benches, slides, trees, balloon carts + perimeter `LV 4–6` kiosks, parked cars, and a fountain.
  - **Homes blocks:** `LV 1–2` mailboxes, bins, bushes, cones + `LV 4–5` driveway cars/vans + `LV 6` cottages/townhouses + 1 `LV 7–8` corner apartment/shop on ~50% of home blocks.
  - **Shops blocks:** `LV 1–3` street props & cafe tables + `LV 4–6` delivery vans, kiosks, parked cars + `LV 7` shops/cafes + occasional `LV 8` mid-rise office.
  - **Parking blocks:** `LV 1–3` cones, bollards, lamps, scooters + `LV 4–6` cars, vans, trucks, buses + `LV 4` ticket kiosk + `LV 6–7` flanking shop/townhouse strip.
  - **Downtown blocks:** `LV 8–9` offices, apartments, towers + ground-level `LV 1–3` street clutter, `LV 4–5` taxis/kiosks, and `LV 6` pocket-plaza fountains so even mid-level players can weave through downtown avenues profitably.

### 3.3 Closer 3/4 Camera & Dynamic Pullback

**Goal:** Make big holes and tall buildings feel chunky, massive, and satisfying up close while pulling LV 10 triangles back under the 35,000 budget.

- **New Soft-Capped Zoom Curve (`renderer.ts`):**
  - Replace aggressive unbounded power scaling (`grown ** 0.57` / `0.63`) with a decelerating logarithmic/capped curve starting after `LV 3`:
    - `LV 1`: unchanged crisp close-up (`deep ≈ 19`, `wide ≈ 16.5`).
    - `LV 4`: ~10% closer than current.
    - `LV 6`: ~25% closer than current.
    - `LV 10`: ~33% closer than current (soft cap around `deep ≈ 37`, `wide ≈ 35`), so the hole occupies a commanding hero share of the screen and skyscrapers loom impressively before dropping into the pit.
- **Warmer 3/4 Pitch:** Adjust pitch interpolation from `0.88..1.0 rad` (50°–57°) to `0.80..0.90 rad` (46°–51.5°) so buildings show rich 3D facades even at high levels instead of flattening into rooftops.
- **Dynamic Pullback:** Smoothly ease an extra `+12%` camera distance when `player.turboTimer > 0` or `state.phase === 4` (Mega Sweep), easing smoothly back afterward via the existing critically damped `follow()`.
- **Performance Win:** Narrower ground footprint at `LV 6–10` automatically reduces visible frustum blocks and keeps LV 10 triangle counts **≤ 35,000** in both portrait and landscape.

### 3.4 Competitive Rivals Overhaul (8–12 Holes + Dynamic Bracket)

**Goal:** Constant encounters, meaningful leaderboard battles, and genuine danger/opportunity across every match.

- **Capacity & Identity:**
  - Bump `MAX_HOLES` in `models.ts` from `8` to `16` (shader uniforms `uHole[16]`, `uRim[16]`, `uLight[16]`, `uDark[16]`, `uAccent[16]`, crew `BatchedMesh` capacity `16 * 3 + 1`). Still 1 draw call per layer!
  - Expand `RIVAL_NAMES` from 7 to **16** playful names (`Zork, Mimi, Pebble, Fizz, Orbit, Tumbo, Kip, Pip, Bramble, Nova, Sprout, Cosmo, Pippa, Ziggy, Tater, Glimmer`) and mix pilot/ring/vortex combos so rivals look distinct.
- **Rival Counts per Stage:**
  - Part 1: `8` rivals (Cozy: `6`)
  - Part 2: `9` rivals (Cozy: `7`)
  - Part 3: `10` rivals (Cozy: `8`)
  - Part 4: `12` rivals (Cozy: `8`)
  - Rival Scramble: `12` rivals
- **Fix `kidsAssist` Override Bug:**
  - Decouple `kidsAssist` from forcing `gentle = true` on `arcade` and `turbo`.
  - `gentle` (never eaten, untimed, safe bounce) applies strictly to `difficulty === 'cozy'` and `mode === 'tutorial'`.
  - `kidsAssist` (opt-in from Parent Settings, default `false`) provides kid-friendly helpers (extra combo window, auto-trigger Surge, stronger edible-cluster radar highlight) without silently neutering Arcade/Turbo difficulty.
- **Fair Growth & Dynamic Bracket (`engine.ts` & `rivals.ts`):**
  - Updated `RIVAL_RULES`:
    - `cozy`: `growth: 0.85`, `speed: 0.88`, `capAbovePlayer: 1` (rivals still climb levels so score race feels real, while player remains safe from death).
    - `arcade`: `growth: 1.0`, `speed: 0.95`, `capAbovePlayer: 2`.
    - `turbo`: `growth: 1.12`, `speed: 1.01`, `capAbovePlayer: MAX_HOLE_LEVEL`.
  - **Dynamic Bracket Regulator** (evaluated every 0.5s):
    - Classifies active rivals relative to `player.level`:
      - **Ace tier (`1–2` rivals in Arcade, `2–3` in Turbo):** Target `player.level` to `player.level + 1` (up to `+2` in Turbo). Gets modest catch-up XP boost when behind player so there's always a rival threatening `#1`.
      - **Peer tier (`3–4` rivals):** Target `player.level`. Competes head-to-head on blocks & power-ups.
      - **Prey tier (`3–5` rivals):** Soft-throttled slightly below `player.level - 1` so there are always juicy smaller rivals to hunt and chomp!
    - **Smart Respawn Level:** When a rival is eaten and returns after 3s, it respawns at `clamp(player.level - 1 or -2, 1, MAX_HOLE_LEVEL - 1)` based on its assigned bracket slot instead of getting stuck at LV 1 late-game.
    - **Smarter Hunting & Avoidance:** Rivals actively contest Golden Loot Convoys, power-ups, and the `#1` Crown holder when big enough; `CALM_SEC` trimmed to `12s` in Arcade / `8s` in Turbo so early tension kicks in quickly without spawn-camping.

### 3.5 New Gameplay Mechanics

#### A. King Crown & Bounty + Larger Level-Scaling Alien Pilot
- **Pilot Scale (`models.ts`):** Increase pilot scale formula from `min(r * 0.42, 0.34 + r * 0.25)` to `clamp(0.55 + r * 0.40, 0.72, r * 0.58)` (still strictly anchored outside the far rim at `reach = r + band * 1.15 + size * 0.52`, guaranteeing **zero hole occlusion** at every level!).
- **King Crown:** Enlarge the `#1` leader's 3D Crown (`size * 1.15`) with a gentle bob, warm golden emissive tint, and a subtle pulsing golden halo ring around the leader's rim so everyone immediately spots who holds `#1`.
- **Crown Bounty:** Eating the current `#1` crowned rival awards a **Crown Bounty**: `+1.75x` normal chomp XP, `+500` bonus score, `+15` direct Cosmic Coins (with coin burst particles), and a dedicated `BOUNTY!` floating popup + fanfare SFX.

#### B. Off-Screen Radar Arrows (Edge Pointers)
- **Purpose:** With a closer camera and a 5×5 living city, players always have clear spatial awareness of (1) where juicy edible clusters still are, (2) where `#1` is, (3) nearby danger, and (4) objectives.
- **Implementation:** Lightweight pooled HTML/SVG edge markers (max **4 simultaneous pointers**, updated via CSS `transform` only when active — zero layout thrash) positioned along a safe inset ellipse inside the viewport:
  1. **Edible Cluster Assist (Teal/Green Arrow):** Always points toward the richest off-screen cluster of objects edible at `player.level` (or nearest signature toy / Golden Relic when nearby), dimming automatically when plenty of edible items are already on screen!
  2. **King `#1` Pointer (Gold Crown Arrow):** Points to the `#1` crowned rival whenever the player is not `#1` and the leader is off-screen.
  3. **Danger Warning (Red Spiked Arrow):** Appears only when a bigger rival (`rival.level > player.level`) is within `22` units off-screen and heading toward the player.
  4. **Special Objective (Amber Star / UFO Arrow):** Points to an active **Golden Loot Convoy / UFO** or the **Landmark** once `player.level >= 8`.
- **Accessibility:** Distinct shapes + icons (not color alone) so color-blind users and young kids read them instantly; respects `reducedMotion`.

#### C. Combo Fever (`5x` Golden Frenzy)
- **Trigger:** Reaching `combo === 5` (`17+` chained bites) activates **Combo Fever** for as long as the combo timer stays alive (`comboTimer` stays refreshed by eating).
- **Gameplay Effects:**
  - `+15%` suction pull radius & `+8%` movement speed (feels snappy and exhilarating without breaking level pacing).
  - Every bite during Fever grants `+1` bonus Cosmic Coin (capped at a balanced per-match coin limit to preserve Hangar economy).
- **Visual & Audio Juice:** Warm golden shimmer along the hole's outer rim, tiny trailing gold sparks, subtle `FEVER x5!` badge glow on the combo pill, and an energetic hi-hat/arpeggio accent layer in `music.ts`.

#### D. Golden Loot Convoy / Mini UFO
- **Cadence:** Spawns once every `45–55s` after `elapsed >= 35s` and `player.level >= 3` (at most 1 active at a time).
- **Appearance & Path:**
  - Chapters 1–3: Shiny metallic-gold **Armored Coin Truck** with flashing beacon driving along a fast perimeter/cross-city lane loop (`speed ≈ 7.8`).
  - Chapters 4–5 (and alternating bonus in Ch 1–3 late game): Hovering **Golden Mini UFO** gliding smoothly along road corridors leaving a star trail.
- **Rules & Reward:**
  - Edible at `min(player.level, max(3, player.level - 1))` (so it's always chaseable once unlocked, and rivals of equal/higher level also try to intercept it!).
  - Despawns cleanly after `25s` if nobody catches it.
  - Swallowing it triggers a dramatic burst: **8 collectible golden coins/cupcakes** flying outward, `+12` direct Cosmic Coins, high score bonus, and `JACKPOT!` popup + chime SFX.

### 3.6 New Cosmetics & In-Match Visual Evolution

#### A. Slot 4 — Hole Interior / Vortex Themes (6 Items)
Rendered directly inside `PIT_FRAG` in `models.ts` via a uniform `uVortex[MAX_HOLES]` (style index + color params) — **0 extra draw calls**, **0 extra texture files**!

| ID | Name | Cost | Visual Style inside the Pit |
|---|---|---|---|
| `cosmic-nebula` | Cosmic Nebula | Free (default) | Deep indigo star swirl with teal nebula rim |
| `solar-flare` | Solar Flare | Free | Warm amber/orange swirling corona vortex |
| `molten-lava` | Molten Core | 120 coins | Glowing magma cracks & rising ember swirls |
| `candy-portal` | Candy Swirl | 180 coins | Pastel pink/mint spiral stripes & sugar sparkles |
| `cyber-grid` | Cyber Grid | 240 coins | Crisp glowing cyan perspective wireframe tunnel |
| `ocean-abyss` | Ocean Abyss | 300 coins | Bioluminescent turquoise caustic ripples & bubbles |

#### B. Slot 5 — Gulp Burst FX (6 Items)
Triggered via `FxPool` in `renderer.ts` whenever the player swallows a large prop (`LV >= 5`), rival hole, Golden UFO/Convoy, or Landmark — **0 extra draw calls** (extends existing `FX_CELL` atlas cells).

| ID | Name | Cost | Burst Particle Style |
|---|---|---|---|
| `classic-star` | Starburst | Free (default) | Golden stars + crisp puff |
| `confetti-pop` | Confetti Pop | Free | Multi-color spinning confetti ribbons |
| `pixel-cubes` | Pixel Cubes | 110 coins | Chunky bright arcade voxel squares |
| `bubble-pop` | Bubble Pop | 160 coins | Iridescent floating soap bubbles + aqua ringlet |
| `lightning-zap` | Volt Zap | 230 coins | Crackling electric bolts + bright flash ripple |
| `rainbow-nova` | Rainbow Nova | 320 coins | Prismatic double-ring shockwave + star cascade |

#### C. Dynamic In-Match Evolution (Automatic, Free for Everyone)
- **Level Tiers:**
  - `LV 1–4`: Clean signature rim + pit theme.
  - `LV 5–7`: Animated orbiting energy pips / inner rim glow pulse.
  - `LV 8–10`: Radiant outer cosmic aura shimmer + deeper pit parallax.
- **Crown Aura:** Holding `#1` adds the prominent 3D Crown + golden rim highlight.
- **Reactive Pilot Faces (`assets.ts` + `models.ts`):** Paint 3 facial states per pilot in the existing procedural pilot-face atlas (`normal`, `happy/chomp`, `wide-eyed/danger`) and swap UV offset live when the pilot is cheering/eating a big object or fleeing a nearby larger rival!

#### D. Hangar & Storage Updates
- Add `unlockedVortexIds`, `selectedVortexId`, `unlockedBurstIds`, `selectedBurstId` to `CosmoGulpProgress` in `src/core/types.ts` and `src/core/storage.ts` with backwards-compatible sanitization defaults (no save-version migration breakage).
- Update `HangarModal.ts` to 5 clean, compact, scrollable/wrap-safe tabs (`Pilots`, `Rings`, `Trails`, `Vortex`, `Bursts`) with SVG previews in `icons.ts` and a 5-slot mini loadout bar.

---

## 4. Stage 1 Polish Backlog Rolled Into v2.1

1. **Pause Music Cleanly:** Call `audio.setPaused(true/false)` when pausing/resuming or opening settings so BGM never keeps playing behind the pause overlay.
2. **Display Best Score:** Surface saved `highScoresByLevel[levelId]` on stage cards in `CosmoGulpMenuView.ts` and show a `NEW BEST!` badge on the end-of-match summary.
3. **Surge Button Visibility:** Resolved cleanly by fixing the `kidsAssist` override bug so Arcade & Turbo players immediately get the manual Surge button.

---

## 5. Sub-Agent Assignment & Model Allocation

Every agent owns a strict disjoint set of files to prevent merge conflicts. All visual/UI agents must load `antislop`, `antislop-ui`, and `antislop-human`, and follow [DESIGN.md](../DESIGN.md).

| # | Agent Role | Model Tier | Owned Files | Key Deliverables |
|---|---|---|---|---|
| **0** | **Coordinator & Contracts** | Main session (`Gemini Neon (High)`) | `src/core/types.ts`, `src/core/storage.ts`, `src/games/cosmo-gulp/types.ts`, `catalog.ts`, `index.ts`, `docs/cosmo-gulp-v2.1-plan.md` | Shared types, storage schema (vortex/burst + `kidsAssist` default), expanded `RIVAL_NAMES` & rival counts, integration, final build & tests. |
| **1** | **Engine, Respawn & Rival AI Engineer** | `pro` | `cityLayout.ts`, `levels.ts`, `engine.ts`, `rivals.ts`, `traffic.ts`, `engine.test.ts`, `pacing.test.ts` | Mixed-tier blocks, off-camera cooldown & smart-tier respawn (props + traffic + walkers), Dynamic Bracket + Fair Growth AI, Crown Bounty, Combo Fever, Golden Loot Convoy/UFO, radar target telemetry, updated unit & pacing tests. |
| **2** | **3D Art & Hole/Vortex Renderer** | `pro` | `models.ts`, `renderer.ts`, `assets.ts`, `popups.ts`, `art/vehicles.ts` (or `art/pickups.ts` for UFO/Gold Truck) | `MAX_HOLES = 16`, closer 3/4 soft-capped camera + Turbo/Mega-Sweep pullback, larger level-scaling pilot + prominent Crown, 6 procedural `PIT_FRAG` Vortex themes, 6 Gulp Burst FX styles, LV 5/8 evolution aura, reactive pilot faces, Golden Truck / Mini UFO 3D models, camera `viewBounds` export. |
| **3** | **HUD, Radar Arrows & Hangar UI** | `inherit` (or `flash` for CSS/SVG polish) | `CosmoGulpPlayView.ts`, `CosmoGulpMenuView.ts`, `HangarModal.ts`, `icons.ts`, `styles.css` | Pooled Off-Screen Radar Arrows (edible cluster, `#1` crown, danger, UFO/landmark), Combo Fever HUD state, 5-tab Hangar modal + SVG previews for Vortex & Bursts, Best Score display, pause-music wiring, responsive portrait/landscape & WCAG AA contrast check. |
| **4** | **Sound & Music Designer** | `flash` | `audio.ts`, `music.ts` | Pause/resume BGM gating, Crown Bounty fanfare, Combo Fever percussion/arpeggio layer, Golden UFO/Convoy approach shimmer & jackpot chime, subtle radar danger ping. |
| **5** | **QA & Performance Verifier** | `pro` | Read-only (no source edits — verification script & report only) | Full browser + headless verification: respawn density at LV 6–10, camera framing (portrait & landscape), 8–12 rival pacing & challenge across Cozy/Arcade/Turbo, triangle budget (`<= 35,000` at LV 10), zero WebGL warnings, 5-tab Hangar & radar visual inspection. |

### Execution Waves
1. **Wave 0 (Coordinator):** Optional checkpoint commit of current v2 Stage 1 on `feat/cosmo-gulp` → update shared contracts (`types.ts`, `storage.ts`, `catalog.ts`).
2. **Wave 1 (Parallel — Agents 1, 2, 3, 4):** Build engine/AI/respawn, 3D models/camera/vortex/bursts, HUD/radar/Hangar, and audio in parallel against the locked Wave 0 contract.
3. **Wave 2 (Coordinator Integration):** Wire `CosmoGulpPlayView` ↔ `engine` ↔ `renderer` (`viewBounds`, radar targets, selected vortex/burst, pause audio), run `tsc`, `pnpm test`, `pnpm build`.
4. **Wave 3 (Agent 5 QA):** Measure FPS, LV 10 triangle budget, respawn density, rival competitiveness, portrait/landscape screenshots, and fix any findings before handing over to the user for playtesting.

---

## 6. Verification & Success Criteria

- **Zero Empty Map:** After 120s of aggressive play at LV 6–9 (and in Free Sweep), ≥65% of off-camera blocks remain actively populated with mixed-tier objects and active traffic.
- **Camera Framing & Budget:** At LV 10, hole radius reads prominently on both `390x844` portrait and `1280x720` landscape, and rendered triangles stay **≤ 35,000** (down from 60,500) with **0 WebGL warnings**.
- **Rival Challenge:** In automated Arcade simulations (20 runs), player encounters a rival every ≤8 seconds on average, `#1` lead changes happen organically, and win rate is competitive (not a 100% stomp). In Cozy, player never loses a level.
- **No Occlusion:** Even with the larger level-scaling alien pilot & Crown, the pilot remains 100% outside the far rim of the hole at every level `LV 1..10`.
- **All Tests & Build Green:** `pnpm test` (including updated pacing & respawn/bracket tests) and `pnpm build` pass cleanly.

---

## 7. Open Sign-Off Items (Before Starting Code)

- [x] **S1 — Default Difficulty & `kidsAssist`:** Keep defaults as-is (`cozy`, `kidsAssist: true`), while fixing the bug where `kidsAssist` forced `gentle = true` on `arcade`/`turbo`.
- [x] **S2 — Rollout Scope:** Full v2.1 + Chapters 2–5 together (all 5 landmarks, 5 chapter ground themes, all 20 parts, Free Sweep, Rival Scramble, Tutorial).
- [x] **S3 — Git Checkpoint:** Hold commit until the whole implementation is verified and ready for PR.
