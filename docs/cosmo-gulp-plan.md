# Cosmo Gulp (Game #16): Master Design, Optimization & Multi-Agent Plan

> **v1 plan.** The overhaul is in [cosmo-gulp-v2-plan.md](./cosmo-gulp-v2-plan.md), which wins wherever the two differ.

A joyful, 60 FPS **3D eat-the-world arcade adventure** for **KiddoPlay**, informed by primary-source research on *Hole.io* (see [docs/hole-io-research.md](./hole-io-research.md)) and reimagined as an original, zero-occlusion **Alien Warp-Ring** toybox built with **Three.js**, **pre-baked static PNG texture atlases**, a **boot-once reusable low-poly geometry library**, **active-zone lite physics**, and **100% procedural Web Audio**.

Playable across iPhone, iPad, and Desktop, completely offline via KiddoPlay's PWA cache, designed for young children (ages 2 to 5 via `Cozy` / `Kids Assist`) while offering real arcade depth (combos, tactical Magnet Surge, Golden Relic hunting, and smart AI Rivals via `Arcade` and `Turbo`) for older kids and adults.

---

## 1. Anti-Slop Direction (`DURING` Mode) & Visual Identity

> **Design Read**: Reading this as a chapter-based 3D eat-the-world arcade toy inside KiddoPlay for ages 2 to 5 and older siblings/parents, in a warm hand-made Toy Observatory & Brass Porthole visual language, dial **ENERGY 3 / RHYTHM 2 / MOTION 3** on the live 3D playfield, size-up bursts, and Mega Sweep finales, paired with **ENERGY 2 / RHYTHM 2 / MOTION 1** on menus, chapter maps, Alien Hangar, and modals so controls remain calm, chunky, and immediately readable.

### Core Anti-Slop Rules Enforced From Line 1
1. **Identity Motif (R-20, R-30)**: **Toy Observatory & Brass Porthole**. Panels, chapter plaques, and HUD gauges use sturdy rounded porthole-inspired framing (`14px` cards, `10px` small controls, `20px` modals), a crisp `2px` border, tactile `0 3px 0` pressable bottom edge, subtle curved orbit-gauge arcs, and brass/enamel corner rivets. Distinct from `star-pop` (cockpit dials), `ice-bonk` (rink scoreboard), `brick-blitz` (chamfered vault), and `tank-royale` (tin plates).
2. **Zero Emoji Slop (R-04, `DESIGN.md`)**: Zero Unicode emojis or generic icon-library strokes anywhere in Hub card art, chapter badges, HUD meters, difficulty chips, or Hangar slots. Every icon is custom geometric SVG in `src/games/cosmo-gulp/icons.ts` (`viewBox="0 0 32 32"` for controls, `0 0 48 48` for emblems, filled silhouette + darker outline + max 1 highlight, passing the 3-year-old silhouette test).
3. **Verified Light & Dark Palette (R-01, R-21, R-25, R-29)**:
   Every pair below was computed with `antislop-human/contrast-check.py` (Ink & Muted >= 4.5:1 on Page & Surface; Line, Primary, Accent & Focus `#2B8BC6` >= 3.0:1; On-Primary & On-Accent >= 4.5:1):

| Mode | Page | Surface | Ink | Muted | Line | Primary / On | Accent / On |
|---|---|---|---|---|---|---|---|
| **Light** (default) | `#ECF6F3` | `#FFFFFF` | `#142D30` (13.15:1) | `#426165` (6.09:1) | `#53767B` (4.49:1) | `#0D6A73` / `#FFFFFF` (6.31:1) | `#C44A14` / `#FFFFFF` (4.84:1) |
| **Dark** (bedtime) | `#132226` | `#1E3338` | `#ECF8F5` (15.03:1) | `#B2CDD1` (9.77:1) | `#759BA0` (5.41:1) | `#65CED4` / `#082428` (8.76:1) | `#FF9A66` / `#2B1104` (8.50:1) |

   - **Color Purpose (R-31)**: `#0D6A73` cosmic teal anchors navigation, observatory frames, and the Alien Warp-Ring chrome without touching generic AI blue-purple gradients; `#C44A14` solar tangerine is reserved as the single focal accent (Play CTA, active Magnet Surge ready state, Size-Up celebration highlight); `#ECF6F3` warm mint-cream keeps the sunny toybox lively rather than sterile flat white.
4. **Typography (R-06, `DESIGN.md`)**: Self-hosted `Fredoka` (`--kp-font-kids`, weights 500/600/700). Non-reader friendly HUD (icon + number or 1 to 2 words max; titles 1 to 3 words; zero text tutorial paragraphs).
5. **Dose Caps & Accessibility (R-03, R-10, R-12, R-13, R-19, R-32, R-39)**:
   - Zero stacked glassmorphism across HUD; opaque crisp porthole surfaces with at most 1 modal scrim backdrop.
   - Zero glow spam; only 1 luminous focus effect per live playfield (the active **Alien Warp-Ring** energy halo / active **Magnet Surge** pulse).
   - Touch targets >= `52px` on primary play controls (`>= 44px` on secondary buttons) with clear gaps across `390x844`, `1024x768`, and `1440x900`.
   - Full keyboard support (`Tab`, `Enter`/`Space`, `Escape` closing modals and returning focus, visible `#2B8BC6` focus ring, `cursor: pointer` on enabled interactive elements).
   - `prefers-reduced-motion: reduce` stops decorative ambient bobbing, snowfall/pollen drift, and menu transitions while preserving core gameplay feedback.
6. **Hub Card Art & Visual Assets Concept (R-23 Confirmation)**:
   - **Hub Card SVG (`renderCosmoGulpCardArtSvg`)**: Bright sunlit toy town corner seen from a 3/4 angle, featuring a glowing teal-and-gold **Alien Warp-Ring** flat on the grass with a cheerful tiny green **Alien Pilot** hovering on a mini scooter at its back rim; a colorful red toy car and striped lamppost tilt playfully into the swirling portal while a golden star pops upward. Zero emojis.
   - **New `DESIGN.md` Row**: Register `cosmo-gulp` (`cg-` prefix, Energy 2 / Rhythm 2 / Motion 2 on chrome, 3 / 2 / 3 in live 3D world, motif "Toy observatory: brass porthole rims, orbit-arc gauges") and its verified palette row upon implementation.

---

## 2. Core Mechanic: Zero-Occlusion Alien Warp-Ring & Active-Zone Lite Physics

### Zero-Occlusion Protagonist Design
Instead of an anonymous black hole (avoiding *Hole.io* / *Donut County* cloning) or a giant opaque UFO dome that hides the map beneath it:
- **Flat Alien Warp-Ring**: A crisp, stylized alien teleporter ring glides flat along the terrain (`y = 0.03`). Its interior displays a lightweight layered swirl shader/texture while remaining clean and flat so the player has **100% unobstructed sightlines to the land and props** even at giant Titan scale.
- **Rim-Rider Alien Buddy**: A cute, expressive low-poly **Alien Pilot** rides a tiny hover-scooter mounted along the **outer rear rim** of the ring. The buddy banks into turns, waves its antennae on combo streaks, and hops with confetti on Size-Ups. Its visual scale stays compact relative to the camera so it never blocks oncoming props.

### Visible, Juicy Active-Zone Lite Physics (60 FPS Safe)
Rather than running a heavy full-world 3D rigidbody physics engine over 400+ objects:
- **Sleeping World (`InstancedMesh`)**: Distant props stay static inside batched `InstancedMesh` buffers with **0 per-frame physics cost**.
- **Active-Zone Promotion (`<= 32` simultaneous dynamic props)**: Using an $O(1)$ **2D Spatial Hash Grid**, any prop entering the ring's interaction halo (or hit by a rolling/falling neighbor!) is temporarily promoted into a pre-allocated **Lite-Physics Slot**:
  - **Fits Inside Ring (`prop.footprint <= ring.swallowRadius`)**: The prop visibly **wobbles, tips toward the center with angular velocity, nudges adjacent small props (domino/scattering chain!), and spirals downward** into the warp ring with a squash-and-pop particle flash before returning its slot to the pool.
  - **Too Big (`prop.footprint > ring.swallowRadius`)**: Gives a solid, rubbery **recoil tilt (*boing!*)** + brief warm amber pulse along the ring edge and gently deflects the ring around it, giving instant physical readability without frustrating hard snags.
  - **Interactive Moving Props**: Rolling balls, hay bales, donuts, toy cars, and domino stacks carry simple 2D velocity + roll-angle updates so knocking one into a cluster triggers genuine physical chain reactions.

### Exponential Growth Curve & Dynamic Camera
- **5 Clear Growth Tiers** within each Part:
  - **Tier 1 (Scout Ring)**: Micro toys (cones, flowers, apples, seashells, cupcakes, mini-crystals).
  - **Tier 2 (Cruiser Ring)**: Street props (fences, benches, barrels, umbrellas, traffic signs, mini-carts). Unlocks **Zone 2 Energy Gate**!
  - **Tier 3 (Hauler Ring)**: Vehicles & greenery (toy cars, tractors, boats, food stalls, trees, small cottages).
  - **Tier 4 (Titan Ring)**: Large buildings & rides (townhouses, barns, pier arcades, carousel tents, mono-stations). Unlocks **Zone 3 Landmark**!
  - **Tier 5 (Mega Gulp)**: Towering Chapter Landmarks (Clocktower, Windmill & Barn, Ferris Wheel, Cake Carousel, Spaceport Tower) + **Mega Sweep Victory Lap**!
- **Dynamic 3/4 Overhead Camera**: Smoothly pulls higher and wider (`critically damped lerp`) as ring radius grows, dramatizing the *Katamari* / *Hole.io* scale illusion as buildings shrink to miniature toys. Adapts FOV cleanly between Portrait (`390x844`) and Landscape (`1024x768` / `1440x900`).

---

## 3. Longer Lifespan Without Boredom: 3-Phase Unfolding Stages & All-Ages Depth

Each Campaign Part targets **2.5 to 4 minutes** of evolving gameplay so players never hit an abrupt 2-minute cutoff right when they become giant:

### 3-Phase Unfolding Stage Architecture
1. **Phase 1: Starter Pocket (~0:00 to 0:45)**: Player spawns in a rich micro-prop zone surrounded by a glowing **Energy Gate / Toy Bridge**. Quick sweeping climbs rapidly to **Size Tier 2**, triggering a celebratory chime and lowering the gate into the main map!
2. **Phase 2: Main Plaza + Mid-Stage Event (~0:45 to 2:15)**: Opens up streets, rolling toys, interactive chapter gimmicks, and rival paths. Midway through Phase 2, a lively **Mid-Stage Event** triggers (e.g., *Piñata Crate Drop*, *Runaway Toy Convoy*, or *Golden Star Shower*) to break monotony and spike combo energy. Reaching **Size Tier 4** unlocks the Grand Landmark pedestal!
3. **Phase 3: Giant Landmark Finale + "Mega Sweep" Victory Lap (~2:15 to 3:30)**: Swallowing the Chapter's signature Giant Landmark triggers a triumphant fanfare and launches a **15 to 20 second "Mega Sweep" Victory Lap** (instant max Magnet Surge + fast glide + upbeat finale riff) where the player revels in devouring the remaining skyline for huge bonus points and 3-Star mastery!

### All-Ages Depth Suite (`Cozy` / `Arcade` / `Turbo`)
Players can switch challenge tier right on the Stage Launch bar (and parents can lock `Kids Assist` inside Parent Gate):
- **Combo Multiplier (`x1` -> `x5`)**: Chaining swallows within a rolling window ramps score multiplier and ascends harmonic chime pitch.
- **Magnet Surge Bar**: Fills via swallows & combos. When full, grants `4.5s` of expanded pull radius, `+25%` glide speed, and extra music percussion. Auto-triggers in `Cozy`; triggered manually on demand in `Arcade` & `Turbo` via 1 big Surge button (or `Space`) for tactical routing.
- **3 Hidden Golden Relics per Part**: Playful shiny souvenirs tucked inside breakable crates or landmark corners (gives older players exploration & replay incentive).
- **Smart Friendly Alien Rivals**: Appears in **Part 3 of every Chapter** and in **Rival Scramble** mode. 3 to 5 color-coded AI Alien Rings farm clusters and chase big props. Getting bumped by a bigger rival never kills or locks you out: it causes a comical bouncy spin + knocks loose 3 collectible stars (which you can grab back!), while swallowing a smaller rival yields a massive Growth Burst!
- **3-Star Mastery (60 Campaign Stars + 10 Bonus Stars = `70` Total Stars on Hub)**:
  - `1 Star`: Clear the Part's main objective (always achievable in `Cozy` with zero timer fail!).
  - `2 Stars`: Hit the Part's Score/Mass target.
  - `3 Stars`: High mastery score/combo OR collect all 3 Golden Relics + Mega Sweep clear.
  - Plus `5` Rival Scramble victory stars (1 per chapter) and `5` Chapter Relic Mastery stars.

---

## 4. Controls & Zero-Text Interactive Tutorial (Tank Royale Reference)

### Pure Tap-and-Drag Steering (Zero Floating Joystick UI)
- **Touch (Phone & Tablet)**: **Tap and drag anywhere** on the playfield. The drag vector relative to the touch-down anchor steers the Alien Warp-Ring smoothly in 360 degrees (analog speed proportional to drag distance up to max speed; releasing smoothly coasts to a stop). **No floating joystick rings or on-screen directional pads** cluttering the playfield!
- **Desktop**: Left-click and drag anywhere on the canvas (identical feel to touch) OR direct `WASD` / Arrow Key steering.
- **Magnet Surge Input**:
  - `Cozy` mode: **100% automatic** when the orbit gauge fills (strictly 1-input play for toddlers).
  - `Arcade` & `Turbo` modes: A single tactile bottom-right **Surge Porthole Button** (`>= 64px` diameter, lights up in Solar Tangerine when ready) or `Space` key.
- **Non-Verbal Readiness Cues**: Swallowable props within approach distance gently wiggle with a subtle highlight rim; oversized props stay matte and give a rubbery *boing!* bounce on contact.

### First-Launch Playable Zero-Text Tutorial (Modeled on `src/games/tank-royale/`)
Following the proven `TankBattleView.ts` spotlight pattern (`cg-spot-layer`, animated custom SVG ghost hand + dashed drag trail, step progress dots, Skip button, persisted via `progress.tutorialSeen` and replayable anytime from the Menu's Tutorial button):
- **Auto-Launched Once on First Entry** (skippable immediately via the top-right Skip button -> jumps cleanly to Chapter 1 Part 1):
  - **Step 1 (Tap & Drag)**: Animated ghost hand drags across the open canvas along a dashed teal-gold arrow toward a cluster of 6 tiny toy cones. Advances automatically once the player drags and gulps 4 cones!
  - **Step 2 (Grow & Tip-In)**: Ring visibly expands to Tier 2; spotlight chevron highlights a bright red toy car. Guiding the ring under it demonstrates the wobble-and-tip physics!
  - **Step 3 (Surge & House Gulp)**: Orbit gauge hits 100%; ghost hand taps/guides into a mini toy cottage -> triggers a celebratory pop, awards **`+100` Cosmic Coins**, marks `tutorialSeen = true`, and offers instant 1-tap launch into Chapter 1 Part 1!

---

## 5. Five Chapters x Four Parts (20 Levels), Distinct Ambiences & Extra Modes

Every Chapter transforms **lighting, sky dome, ground art, ambient particle system, music genre, and signature interactive toys**. Each Chapter follows a zero-filler **4-Part Escalation**:
- **Part 1 (Explore)**: Meet the world's starter pocket, ambience, and core prop hierarchy.
- **Part 2 (Toy Twist)**: Introduces the Chapter's signature interactive physics toy + Mid-Stage Event.
- **Part 3 (Rival Rush)**: 3 friendly Alien Rivals enter the arena for a lively growth scramble.
- **Part 4 (Landmark Finale)**: Full multi-zone grand plaza culminating in swallowing the Chapter's Boss Landmark + Mega Sweep!

| Ch | Chapter Name | Ambience (Lighting, Sky, Particles & Music) | Signature Interactive Toys | Part 4 Giant Landmark |
|---|---|---|---|---|
| **1** | **Sunny Toytown** | Crisp sunlit morning (`#8ED6F8` sky), warm white sunlight, gentle floating leaf/cloud motes, upbeat **marimba & xylophone** groove | **Domino Block Towers** (tip one -> cascade chain!) & **Bouncy Rubber Balls** | **Grand Toy Clocktower** |
| **2** | **Golden Farmstead** | Warm golden-hour sunset (`#F8B878` sky), amber directional light, drifting dandelion pollen, lively **acoustic pluck & banjo** bounce | **Rolling Hay Bales** (bowl over fences!) & **Popcorn Silos** (burst into mini-popcorn!) | **Giant Red Barn & Spinning Windmill** |
| **3** | **Coral Boardwalk** | Bright tropical midday (`#5AC8E8` sky), shimmering coastal water edge, gliding paper seagulls, sunny **steel-drum & ukulele** island rhythm | **Bouncing Beach Balls**, **Spinning Beach Umbrellas** & **Sandcastle Mounds** | **Giant Boardwalk Ferris Wheel & Lighthouse** |
| **4** | **Candy Carnival** | Cozy twilight lantern glow (`#3B355C` warm dusk sky + warm golden festoon lights), floating confetti ribbons, cheerful **carousel calliope synth** | **Piñata Crates** (pop into 8 bonus mini-sweets!) & **Rolling Giant Donuts** | **Giant Frosting Cake Carousel** |
| **5** | **Starlight Metro** | Crisp aurora night (`#12243A` sky + emerald/cyan aurora bands), luminous cyan & amber skyline beacons, drifting stardust, energetic **retro-synthwave** pulse | **Gravity Boost Pads** (speed zip!) & **Energy Crystal Clusters** (instant Surge charge!) | **Giant Orbital Spaceport Tower** |

### Unlockable Extra Modes (Per Chapter)
Clearing Part 4 of any Chapter unlocks two replayable modes on that Chapter's card (and Parent Gate can unlock all chapters/modes):
1. **`Free Sweep` (Relaxed Sandbox)**: Full Chapter map unlocked from second 1, zero timer, relaxed ambience, pure satisfying clearing & Mega-size exploration.
2. **`Rival Scramble` (Arcade Arena)**: 3-minute competitive high-energy match against 5 scaling AI Alien Rivals with live crown marker, combo multipliers, and leaderboard trophy!

### Cosmetic Alien Hangar (Purely Cosmetic, Unlocked via Stars & Cosmic Coins)
- **6 Alien Pilots**: **Zib** (classic green twin-antennae, free), **Luma** (star-visor teal alien, free), **Bloop** (round jelly cyclops, 80 coins), **Kiki** (cat-eared astro critter, 140 coins), **Boto** (chunky tin toy-bot, 220 coins), **Nova** (crowned cosmic star-alien, Chapter 5 clear or 320 coins).
- **6 Warp-Ring Chassis**: **Brass Observatory** (free), **Mint Saucer** (free), **Farmhouse Hoop** (100 coins), **Coral Reef Ring** (160 coins), **Candy Swirl Rim** (240 coins), **Aurora Halo** (320 coins).
- **6 Vortex Swirl Trails**: **Teal Ripple** (free), **Solar Spark** (free), **Meadow Petals** (90 coins), **Ocean Bubbles** (150 coins), **Confetti Twist** (220 coins), **Starlight Comet** (300 coins).

---

## 6. Reusable Asset Pool & 60 FPS Mobile Web Optimization Architecture

Specifically engineered so worlds look varied and lively **without rebuilding geometries/textures on the fly** and without lagging mobile browsers:

### A. Pre-Baked Static Texture Atlases (`public/assets/cosmo-gulp/`)
Generated **once** by a deterministic zero-dependency Node script (`scripts/bake-cosmo-gulp-assets.mjs`, matching the proven `bake-ice-bonk-assets.mjs` PNG encoder) and committed to the repo (`< 350 KB` total, automatically offline-cached by `vite-plugin-pwa`):
- `props-atlas.png` (`512x512` PNG): Modular albedo tile sheet (window grids, wooden planks, roof shingles, candy stripes, neon panels, barn slats, sand/stone noise, toy paint decals).
- `ground-{toytown,farm,boardwalk,carnival,metro}.png` (`512x512` PNGs, ~25-40 KB each): Crisp painted stylized world plazas, footpaths, park lawns, cobblestone/boardwalk decks, and energy gate markings.
- `vortex-atlas.png` (`256x256` PNG): Crisp concentric alien swirl pattern + soft blob contact shadow + particle sprite sheet (star, sparkle, puff, confetti, petal, ripple).
- `sky-{morning,sunset,tropical,twilight,aurora}.png` (`256x256` PNGs): Smooth chapter sky dome gradients & subtle horizon details.

### B. Boot-Once Shared Reusable Geometry Library (`assetPool.ts`)
- Built **once on game mount** and cached in memory across all 20 Parts + Tutorial + Extra Modes (**zero `BufferGeometry` reconstruction between levels!**):
  - **~28 Modular Low-Poly Archetypes** grouped by Tier:
    - *Micro (Tier 1)*: Traffic Cone, Flower Bush, Crate/Gift Box, Bollard, Fruit/Cupcake, Crystal Shard, Toy Ball.
    - *Small-Mid (Tier 2)*: Fence Segment, Park Bench, Streetlamp, Hay Bale, Beach Umbrella, Gumball Stand, Barrel/Bin.
    - *Large (Tier 3)*: Compact Car, Truck/Tractor, Pine/Palm/Lollipop Tree, Market Stall, Cottage/Townhouse, Speed Pad, Piñata Crate.
    - *Titan (Tier 4)*: Apartment Block, Barn Section, Pier Arcade, Monorail Car, Office Tower.
    - *Landmarks (Tier 5)*: Composed from reusable modular Landmark segments + 5 chapter toppers!
- **Seeded Randomized Style & Color Variation (Zero Monotony)**:
  - Each `InstancedMesh` archetype renders with a white/neutral base material + `props-atlas.png` UV regions, and every spawned instance applies a deterministic **seeded per-instance color tint (`setColorAt`)**, subtle scale variation (`0.9x` to `1.15x`), yaw rotation, and modular variant pairing (e.g., 6 car paints, 4 roof/canopy hues, alternating window patterns).
  - Switching Parts simply resets instance transform matrices & color buffers inside the **already-allocated `InstancedMesh` pools**, making level transitions near-instant (`< 50ms`) with zero GC spikes!

### C. Hard 3D WebGL & CPU Performance Budgets
| Metric | Hard Cap | Implementation Strategy |
|---|---|---|
| **Shadow Maps** | **0 real-time shadow maps** | `renderer.shadowMap.enabled = false`. Static props use painted ground contact shading; dynamic/moving props & Alien Rings use a pooled flat blob shadow `InstancedMesh` (`y = 0.015`). |
| **Draw Calls / Frame** | **`<= 45` draw calls** | All static world props share ~28 `InstancedMesh` batches; active physics props (`<= 32`), particles (`<= 120`), ambient motes (`<= 60`), and contact shadows are each batched/pooled. |
| **Triangles / Frame** | **`<= 18,000` tris** | Chunky stylized low-poly geometry (6 to 12 segments max), zero high-subdivision spheres. |
| **Active Lights** | **`<= 3` lights** | 1 `HemisphereLight` + 1 `DirectionalLight` + 1 subtle ambience accent tint. |
| **Materials** | **Lambert / Basic only** | `MeshLambertMaterial` for props/toys, `MeshBasicMaterial` for sky dome, ring swirl, and particles. Zero heavy PBR `MeshStandardMaterial` + envMaps. |
| **Spatial Queries** | **$O(1)$ 2D Spatial Hash** | Fixed cell grid (`cellSize = 4` units) updated only for moving/active props; ring proximity checks inspect only overlapping cells (`9` to `25` cells max). |
| **Per-Frame Allocations** | **Zero `new` in `update()`** | Pre-allocated scratch `Vector3` / `Quaternion` / `Matrix4` / `Color` + fixed typed arrays for active physics slots & particle pools. |
| **Adaptive DPR Guard** | **Max `1.75` mobile / `2.0` desktop** | Rolling 60-frame timer steps pixel ratio down (`1.75 -> 1.35 -> 1.0`) and trims ambient particles by 50% if frame time exceeds `22ms` for `1.5s`. |
| **Context Lifecycle** | **1 shared `WebGLRenderer`** | Tracked via `DisposalRegistry`; full GPU buffer/texture disposal on exit to Hub + clean recovery on `webglcontextlost`. |

---

## 7. Procedural Web Audio & Adaptive Chapter Music (`audio.ts` & `music.ts`)

100% offline procedural Web Audio API sharing KiddoPlay's `AudioManager` settings (`muted`, `sfxEnabled`, `musicEnabled`) plus `cosmoGulpSettings.bgmEnabled`:
- **Reactive Gameplay Foley (`audio.ts`)**:
  - **Melodic Ascending Gulp**: Crisp marimba/bubble pop whose pitch steps up a pentatonic scale across active combo streaks (resetting cleanly after a gap), scaled slightly deeper for massive buildings!
  - **Rubbery Oversized Boing**: Playful low-mid pitch-bent sine *boing!* when bumping a too-big building.
  - **Domino / Rolling Clack**: Short filtered wooden tap on chain collisions.
  - **Piñata Burst & Golden Relic Chime**: Confetti crackle + bright sparkling triad arpeggio.
  - **Size-Up Fanfare & Gate Open**: Warm brass-synth rising chord + shimmering portal chime when crossing Size Tiers or unlocking Zone 2/3.
  - **Magnet Surge & Mega Sweep**: Filtered cosmic swirl whoosh + energetic octave flourish.
- **5 Distinct Adaptive Chapter Loops & Ambience Beds (`music.ts`)**:
  - Each of the 5 Chapters has a dedicated 8-bar procedural loop in its own musical voice (Toytown marimba, Farmstead acoustic banjo pluck, Boardwalk steel-drum, Carnival calliope, Metro retro-synth).
  - **Dynamic Layering**: Tier 1-2 plays the breezy base groove; Tier 3+ adds a bouncy bassline; active Combo `x3+` or Magnet Surge / Mega Sweep layers crisp hi-hat/bell sparkle! Softly ducks `-6 dB` during Size-Up fanfares and pauses cleanly when backgrounded or muted.

---

## 8. File Architecture & KiddoPlay Core Integration

### New Files Owned by `cosmo-gulp`
```text
scripts/
  bake-cosmo-gulp-assets.mjs       # Deterministic zero-dep Node PNG baker (run once, assets committed)
public/assets/cosmo-gulp/          # Pre-baked static PNG textures & atlases (< 350 KB, PWA cached)
  props-atlas.png
  vortex-atlas.png
  ground-{toytown,farm,boardwalk,carnival,metro}.png
  sky-{morning,sunset,tropical,twilight,aurora}.png
src/games/cosmo-gulp/
  index.ts                         # MiniGameDefinition export ('cosmo-gulp', 70 Stars summary)
  types.ts                         # Core contracts: state, chapters, parts, physics, cosmetics, events
  catalog.ts                       # 5 Chapters, 20 Parts metadata, 6 Pilots, 6 Rings, 6 Trails
  spatialHash.ts                   # Fast zero-alloc 2D spatial hash grid for prop & rival queries
  levels.ts                        # Deterministic seeded 3-phase map generator for 20 Parts + Tutorial + Extra Modes
  engine.ts                        # Pure 60Hz simulation: tap-drag steering, active-zone lite physics, growth, Surge, AI Rivals
  engine.test.ts                   # Comprehensive Vitest suite (40+ tests: growth, spatial hash, physics, 3-phase gates, rivals, stars)
  assets.ts                        # Static PNG TextureLoader cache + fallback + DisposalRegistry
  assetPool.ts                     # Boot-once ~28 reusable low-poly geometries + InstancedMesh batch manager + seeded color/style tinting
  models.ts                        # Alien Warp-Ring + Rim-Rider Alien Buddy (6 pilots, 6 rings, 6 trails) + Energy Gates + Landmarks
  ambiences.ts                     # 5 Chapter ambience rigs (sky dome, lighting, water/aurora accents, ambient particle pools)
  renderer.ts                      # WebGLRenderer orchestrator, dynamic zoom-out camera, active physics sync, blob shadows, adaptive DPR
  audio.ts                         # Procedural Web Audio reactive SFX (pentatonic gulp, boing, domino, fanfares, Surge)
  music.ts                         # 5 Chapter adaptive procedural music loops + ambience beds
  controls.ts                      # Pure tap-and-drag steering (zero floating joystick) + Mouse drag + WASD/Arrows + Surge trigger
  icons.ts                         # Custom geometric SVG icons + Hub card art (zero emojis)
  HangarModal.ts                   # Cosmetic Alien Hangar modal (6 Pilots, 6 Rings, 6 Trails)
  CosmoGulpMenuView.ts             # Chapter map, 4-Part selector, Difficulty (Cozy/Arcade/Turbo), Free Sweep, Rival Scramble, Tutorial
  CosmoGulpPlayView.ts             # Live 3D viewport, Observatory HUD, Tank-Royale-style Zero-Text Tutorial overlay, Pause & Victory overlays
  styles.css                       # Scoped `cg-*` styles, Light/Dark verified tokens, responsive 3-state breakpoints
```

### Minimal Core KiddoPlay Touchpoints
1. [src/core/types.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/types.ts): Add `CosmoGulpProgress`, `CosmoGulpSettings`, and attach fields to `ProfileData` and `AppStorageState`.
2. [src/core/storage.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.ts) & [src/core/storage.test.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/storage.test.ts): Bump `CURRENT_VERSION` (`17 -> 18`), add backward-compatible sanitization/migration, mutators (`recordCosmoGulpRun`, `markCosmoGulpTutorialSeen`, `unlockCosmoGulpCosmetic`, `setCosmoGulpCosmetics`, `setCosmoGulpSettings`, `unlockAllCosmoGulp`), and storage unit tests.
3. [src/core/registry.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/core/registry.ts): Register `cosmoGulpGame` as Mini-Game #16.
4. [src/ui/categories.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/categories.ts): Add `'cosmo-gulp'` to the `'action'` (*Action and Speed*) shelf.
5. [src/styles/main.css](file:///Users/mekari/Documents/personal_project/mini-games/src/styles/main.css): `@import '../games/cosmo-gulp/styles.css';`.
6. [src/ui/parent/games.ts](file:///Users/mekari/Documents/personal_project/mini-games/src/ui/parent/games.ts): Add Cosmo Gulp Parent Gate card (**Kids Assist / Cozy Lock**, **Chapter Music BGM**, **Unlock All Chapters & Hangar**).
7. [DESIGN.md](file:///Users/mekari/Documents/personal_project/mini-games/DESIGN.md): Add `cosmo-gulp` dials, motif, prefix (`cg-`), and verified Light/Dark palette row.

---

## 9. Multi-Agent Execution, Assignment & Model Allocation Plan

Implementation executes in **3 structured phases** using **5 specialized parallel subagents + 1 QA verification subagent**, with **strict non-overlapping file ownership** and model tiers matched to task complexity and effort:

### Phase 1: Locked TypeScript Contracts & Core Integration (Coordinator)
- **Owner**: **Coordinator (`pro` / High)**
- **Files**: `src/games/cosmo-gulp/types.ts`, `src/games/cosmo-gulp/catalog.ts`, `src/core/types.ts`, `src/core/storage.ts`, `src/core/storage.test.ts`, `src/core/registry.ts`, `src/ui/categories.ts`, `src/styles/main.css`, `src/ui/parent/games.ts`, `DESIGN.md`.
- **Goal**: Lock all shared data structures, prop archetype IDs, audio event enums, cosmetic IDs, and storage APIs first so all Phase 2 subagents build cleanly in parallel with zero merge conflicts.

### Phase 2: Parallel Specialist Implementation (5 Subagents in Parallel)

| # | Subagent Role | Owned Files | Effort & Model Tier | Assignment Scope & Why This Model Tier |
|---|---|---|---|---|
| **1** | **Pre-Bake Asset & Reusable Pool Engineer** | `scripts/bake-cosmo-gulp-assets.mjs`, `public/assets/cosmo-gulp/*.png`, `src/games/cosmo-gulp/assets.ts`, `src/games/cosmo-gulp/assetPool.ts` | **Medium Effort -> `flash`** | Deterministic offline PNG atlas baking (pure Node `zlib` encoder, `< 350 KB` total), texture loader/cache + fallback, and the boot-once ~28 reusable low-poly geometry + `InstancedMesh` variation pool (`setColorAt`, scale/rotation/style randomization). Well-scoped visual-data pipeline ideal for fast iteration. |
| **2** | **Core Game Engine & Lite-Physics Engineer** | `src/games/cosmo-gulp/spatialHash.ts`, `src/games/cosmo-gulp/levels.ts`, `src/games/cosmo-gulp/engine.ts`, `src/games/cosmo-gulp/engine.test.ts` | **High Effort -> `pro`** | Complex deterministic 60 Hz simulation: $O(1)$ spatial hash, active-zone tip-and-sink + neighbor domino impulse physics, 3-phase unfolding zone gates, Mid-Stage Events, Mega Sweep finale, combo/Surge economy, smart AI Rivals, seeded 20-Part + Tutorial + Extra Mode layouts, and 40+ Vitest unit tests. Requires strong algorithmic and mathematical precision. |
| **3** | **3D Art Style, Ambience & Renderer Engineer** | `src/games/cosmo-gulp/models.ts`, `src/games/cosmo-gulp/ambiences.ts`, `src/games/cosmo-gulp/renderer.ts` | **High Effort -> `pro`** | High-craft Three.js visual direction: zero-occlusion Alien Warp-Ring + expressive Rim-Rider Alien Buddy (6 pilots, 6 rings, 6 trails), 5 distinct Chapter ambience rigs (lighting, sky domes, aurora/water accents, ambient motes), dynamic 3/4 zoom-out camera, active physics mesh sync, blob shadow decals, adaptive DPR guard (`<= 45` draw calls, 0 shadow maps), and leak-free `DisposalRegistry`. |
| **4** | **Sound & Adaptive Music Engine Engineer** | `src/games/cosmo-gulp/audio.ts`, `src/games/cosmo-gulp/music.ts` | **Medium Effort -> `flash`** | Self-contained 100% procedural Web Audio synthesis: pentatonic ascending gulp chimes, rubbery boing, domino clack, piñata pop, size-up & landmark fanfares, Magnet Surge swirl, plus 5 distinct adaptive Chapter BGM loops & ambience soundbeds respecting global/game mute settings. Clean audio-only domain with zero DOM/Three.js coupling. |
| **5** | **UI, Controls, Zero-Text Tutorial & Anti-Slop Engineer** | `src/games/cosmo-gulp/icons.ts`, `src/games/cosmo-gulp/controls.ts`, `src/games/cosmo-gulp/HangarModal.ts`, `src/games/cosmo-gulp/CosmoGulpMenuView.ts`, `src/games/cosmo-gulp/CosmoGulpPlayView.ts`, `src/games/cosmo-gulp/styles.css`, `src/games/cosmo-gulp/index.ts` | **High Effort -> `pro`** | Strict `antislop` (`DURING`) & `DESIGN.md` craftsmanship: Toy Observatory Porthole UI, custom geometric SVGs + Hub card art (zero emojis), pure tap-and-drag steering (zero floating joystick), Tank-Royale-style 3-step zero-text interactive tutorial, Light/Dark WCAG AA contrast, 3-state responsive reflow, keyboard/focus accessibility (R-32, R-39), and `prefers-reduced-motion` support. |

### Phase 3: Integration, Build Verification & Anti-Slop Delivery Gate
- **Owner**: **Coordinator (`pro`) + QA & Performance Verification Subagent (`flash` / Medium)**
- **Tasks**:
  1. Wire and type-check all cross-module interfaces (`pnpm test` across full repo + new `engine.test.ts` and `storage.test.ts`, plus `pnpm build` verifying clean TypeScript compile and PWA precache size).
  2. Run live browser verification in both **Light** and **Dark** themes across **`390x844` (Phone Portrait)**, **`1024x768` (iPad Landscape)**, and **`1440x900` (Desktop)**:
     - Verify first-launch Zero-Text Tutorial (ghost hand drag -> step dots -> skip/complete -> `+100` coins).
     - Verify pure tap-and-drag steering (no floating joystick), active-zone tipping physics, Phase 1 -> 2 -> 3 gate unfolding, Giant Landmark & Mega Sweep, and smooth camera zoom-out.
     - Verify all 5 Chapter ambiences switch cleanly with zero GPU geometry leaks and stay within WebGL budget (`<= 45` draw calls, `0` shadow maps, stable 60 FPS).
     - Click through every interactive control (Chapter cards, Parts 1-4, `Cozy`/`Arcade`/`Turbo`, `Free Sweep`, `Rival Scramble`, Tutorial replay, Hangar tabs & unlocks, Pause/Escape focus return, Parent Gate toggles) with **0 console errors** and **0 horizontal overflow**.
     - Verify `prefers-reduced-motion: reduce` halts decorative loops.
     - Deliver the complete element-by-element **Anti-Slop Delivery Gate** evidence report.

---

## 10. Sign-Off Checklist (No Implementation Until Confirmed)

Before writing a single line of implementation code, please confirm or adjust:
- [ ] **Title, Shelf & Motif**: **Cosmo Gulp** (`cosmo-gulp`, prefix `cg-`, Action & Speed shelf, `70` Stars), **Toy Observatory & Brass Porthole** motif, verified Cosmic Teal & Solar Tangerine Light/Dark palette
- [ ] **Hub Card Art Concept (R-23)**: Sunlit 3/4 toytown corner with flat glowing teal-gold Alien Warp-Ring, tiny green Alien Pilot hovering at the back rim, red toy car & striped lamppost tilting into the swirl, golden star popping up (zero emojis)
- [ ] **Protagonist & Physics**: Zero-occlusion **Alien Warp-Ring + Rim-Rider Alien Buddy**, active-zone lite tipping/domino/spiral physics + rubbery *boing!* on oversized props
- [ ] **Controls & Tutorial**: Pure **tap-and-drag** anywhere (zero floating joystick) + Mouse drag / `WASD` + **Tank-Royale-style 3-step Zero-Text Interactive Tutorial** on first launch
- [ ] **Content & Lifespan**: **5 Chapters x 4 Parts (20 Levels)** with distinct ambiences, 3-Phase Unfolding Zones (~2.5-4 min/Part) + Mid-Stage Events + Giant Mega Sweep + unlockable `Free Sweep` & `Rival Scramble` + Cosmetic Alien Hangar (6 Pilots, 6 Rings, 6 Trails)
- [ ] **Optimization**: Pre-baked PNG atlases (`< 350 KB`, PWA cached) + boot-once ~28 reusable low-poly geometries + seeded `InstancedMesh` color/style randomization + 0 shadow maps + `<= 45` draw calls + adaptive DPR
- [ ] **Multi-Agent Team**: Coordinator (`pro`) + 5 Parallel Specialists (Assets/Pool `flash`, Engine/Physics `pro`, 3D Art/Ambience `pro`, Audio/Music `flash`, UI/Controls/Tutorial/Antislop `pro`) + QA Verification (`flash`)
